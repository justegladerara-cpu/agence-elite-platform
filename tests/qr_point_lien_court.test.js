// Lien court /m/<jeton> (fonction Cloudflare Pages) : redirection immédiate pour les QR qui mènent à un site, sinon
// la page habituelle #/q/<jeton>. Aucune erreur ne peut bloquer un client : tout problème = page habituelle.
import { readFileSync } from 'node:fs';
import { describe, expect, test, vi } from 'vitest';
import { pageHabituelle, servirLienCourt, sourceScan, visiteurScan } from '../serveur/qrpoint/redirection.js';

const JETON = 'abcdef0123456789abcd';
const requete = (url, entetes = {}, cf = {}) => ({ url, headers: new Headers(entetes), cf });
const contexte = (url, entetes, cf, jeton = JETON) => ({ request: requete(url, entetes, cf), params: { jeton } });
const reponseRpc = (corps, ok = true) => vi.fn(async () => ({ ok, json: async () => corps }));

describe('servirLienCourt', () => {
  test('QR « lien » : redirection 302 vers la destination, pays / ville / source envoyés, jamais l’IP', async () => {
    const appel = reponseRpc({ action: 'redirection', type: 'lien', nom: 'Insta', cible: 'https://instagram.com/awa', contenu: {}, utm: false });
    const r = await servirLienCourt(contexte(`https://qr-point.agence-elite.fr/m/${JETON}`,
      { 'user-agent': 'Mozilla/5.0 (iPhone)', referer: 'https://l.facebook.com/', 'cf-connecting-ip': '1.2.3.4' },
      { country: 'CG', city: 'Pointe-Noire' }), appel);
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('https://instagram.com/awa');
    expect(r.headers.get('cache-control')).toBe('no-store');
    const corps = JSON.parse(appel.mock.calls[0][1].body);
    expect(corps).toMatchObject({ p_jeton: JETON, p_appareil: 'mobile', p_pays: 'CG', p_ville: 'Pointe-Noire', p_source: 'facebook' });
    expect(appel.mock.calls[0][0]).toMatch(/\/rest\/v1\/rpc\/qr_redirection$/);
    expect(JSON.stringify(corps)).not.toContain('1.2.3.4');
    expect(r.headers.get('set-cookie')).toMatch(/^qpv=[a-f0-9]{32};.*HttpOnly/);
  });

  test('WhatsApp : lien wa.me ; UTM ajoutées si demandées', async () => {
    let r = await servirLienCourt(contexte(`https://qr-point.agence-elite.fr/m/${JETON}`), reponseRpc({ action: 'redirection', type: 'whatsapp', contenu: { numero: '242061234567', message: 'Bonjour' } }));
    expect(r.headers.get('location')).toBe('https://wa.me/242061234567?text=Bonjour');
    r = await servirLienCourt(contexte(`https://qr-point.agence-elite.fr/m/${JETON}`), reponseRpc({ action: 'redirection', type: 'avis', nom: 'Avis', cible: 'https://g.page/r/x', utm: true }));
    expect(r.headers.get('location')).toMatch(/^https:\/\/g\.page\/r\/x\?utm_source=qr/);
  });

  test('page mobile, base pas à jour, erreur réseau, réponse bizarre : la page habituelle', async () => {
    const attendu = `https://qr-point.agence-elite.fr/#/q/${JETON}`;
    for (const appel of [
      reponseRpc({ action: 'page' }),
      reponseRpc({ message: 'Could not find the function' }, false),
      vi.fn(async () => { throw new Error('réseau'); }),
      reponseRpc({ action: 'redirection', type: 'lien', cible: 'javascript:alert(1)' }),
      reponseRpc(null),
    ]) {
      const r = await servirLienCourt(contexte(`https://qr-point.agence-elite.fr/m/${JETON}`), appel);
      expect(r.status).toBe(302);
      expect(r.headers.get('location')).toBe(attendu);
    }
  });

  test('jeton invalide : accueil, sans appeler la base', async () => {
    const appel = reponseRpc({});
    const r = await servirLienCourt(contexte('https://qr-point.agence-elite.fr/m/xyz', {}, {}, '../etc'), appel);
    expect(r.headers.get('location')).toBe('https://qr-point.agence-elite.fr/');
    expect(appel).not.toHaveBeenCalled();
  });

  test('cookie visiteur existant réutilisé, pas de nouveau cookie', async () => {
    const appel = reponseRpc({ action: 'page' });
    const id = 'f'.repeat(32);
    const r = await servirLienCourt(contexte(`https://saas.agence-elite.fr/m/${JETON}`, { cookie: `a=1; qpv=${id}` }), appel);
    expect(JSON.parse(appel.mock.calls[0][1].body).p_visiteur).toBe(id);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect(r.headers.get('location')).toBe(`https://saas.agence-elite.fr/#/q/${JETON}`);
  });
});

describe('outils', () => {
  test('source : paramètre, site d’origine, direct, autre', () => {
    const u = (q = '') => new URL(`https://qr-point.agence-elite.fr/m/${JETON}${q}`);
    expect(sourceScan(u('?src=instagram'))).toBe('instagram');
    expect(sourceScan(u('?utm_source=tiktok'))).toBe('tiktok');
    expect(sourceScan(u(), '')).toBe('direct');
    expect(sourceScan(u(), 'https://www.google.cd/')).toBe('google');
    expect(sourceScan(u(), 'https://web.whatsapp.com/')).toBe('whatsapp');
    expect(sourceScan(u(), 'https://exemple.test/')).toBe('autre');
    expect(sourceScan(u('?src=inventee'), '')).toBe('direct');
  });

  test('visiteur et page habituelle', () => {
    expect(visiteurScan('qpv=' + 'a'.repeat(32))).toEqual({ id: 'a'.repeat(32), nouveau: false });
    expect(visiteurScan('').id).toMatch(/^[a-f0-9]{32}$/);
    expect(pageHabituelle(new URL('https://x.test/m/1'), JETON)).toBe(`https://x.test/#/q/${JETON}`);
  });

  test('la fonction Cloudflare existe et sert seulement GET', () => {
    const f = readFileSync('functions/m/[jeton].js', 'utf8');
    expect(f).toMatch(/onRequestGet/);
    expect(f).not.toMatch(/onRequestPost|onRequest =/);
  });
});
