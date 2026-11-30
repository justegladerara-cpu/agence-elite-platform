import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';
import { MODELES_PAGES, blocsModele, resteDesExemples } from '../src/qrpoint/modelesPages.js';
import { deplacerVers, dupliquer, MAX_BLOCS } from '../src/modules/caisse/pageQr.js';

// QR Point, sprint 3 : modèles de pages par métier (acceptés par la base telle qu'elle est, sans migration),
// glisser-déposer et copie d'un bloc.
let db;
let awa;
let qr;
const json = (v) => JSON.stringify(v);
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];

beforeAll(async () => {
  db = await creerBase();
  const sa = (await db.query("insert into auth.users(email) values('sa@modeles.test') returning id")).rows[0].id;
  awa = (await db.query("insert into auth.users(email) values('awa@modeles.test') returning id")).rows[0].id;
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $2)", [awa, sa]);
  const espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  qr = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Avis', type: 'avis', url: 'https://g.page/awa' })]);
});
afterAll(async () => {
  await db?.close();
});

describe('Modèles de pages', () => {
  test('sept métiers, chacun avec un en-tête en premier', () => {
    expect(MODELES_PAGES.map((m) => m.id)).toEqual(['restaurant', 'salon', 'boutique', 'hotel', 'evenement', 'artisan', 'carte']);
    for (const m of MODELES_PAGES) expect(blocsModele(m.id, { nom: 'Chez Awa' })[0]).toMatchObject({ type: 'entete' });
    expect(blocsModele('inconnu')).toBeNull();
  });

  test('sans numéro connu : pas de bouton WhatsApp ni Appel (la page doit toujours s’enregistrer)', () => {
    for (const m of MODELES_PAGES) {
      const actions = blocsModele(m.id).filter((b) => b.type === 'bouton').map((b) => b.action);
      expect(actions.filter((a) => ['whatsapp', 'appel'].includes(a))).toEqual([]);
    }
    const avec = blocsModele('salon', { numero: '+242 06 111 22 33' });
    expect(avec.find((b) => b.action === 'whatsapp').valeur).toBe('242061112233');
  });

  test.each(MODELES_PAGES.map((m) => m.id))('modèle « %s » accepté par la base, avec et sans numéro', async (id) => {
    for (const numero of ['', '00242 06 111 22 33']) {
      const blocs = blocsModele(id, { nom: 'Chez Awa', numero });
      await valeur(awa, 'select enregistrer_page_qr($1, $2::jsonb)', [qr, json({ active: true, couleur: '#5A17D0', blocs })]);
      const enregistree = (await comme(awa, 'select blocs from pages_qr where qr_code_id = $1', [qr]))[0].blocs;
      expect(enregistree.map((b) => b.type)).toEqual(blocs.map((b) => b.type));
    }
  });

  test('rappel tant qu’il reste des « Exemple »', () => {
    expect(resteDesExemples(blocsModele('restaurant'))).toBe(true);
    expect(resteDesExemples([{ type: 'entete', titre: 'Chez Awa', texte: 'Bienvenue' }])).toBe(false);
  });
});

describe('Ranger les blocs', () => {
  const B = ['a', 'b', 'c', 'd'].map((t) => ({ type: 'texte', titre: t }));
  test('glisser-déposer : le bloc prend la place visée', () => {
    expect(deplacerVers(B, 0, 2).map((b) => b.titre)).toEqual(['b', 'c', 'a', 'd']);
    expect(deplacerVers(B, 3, 0).map((b) => b.titre)).toEqual(['d', 'a', 'b', 'c']);
    expect(deplacerVers(B, 1, 1)).toBe(B);
    expect(deplacerVers(B, 1, 9)).toBe(B);
  });
  test('copier : juste après, copie indépendante, jamais le formulaire, jamais plus de 25 blocs', () => {
    const c = dupliquer(B, 1);
    expect(c.map((b) => b.titre)).toEqual(['a', 'b', 'b', 'c', 'd']);
    c[2].titre = 'x';
    expect(B[1].titre).toBe('b');
    const f = [{ type: 'formulaire' }];
    expect(dupliquer(f, 0)).toBe(f);
    const plein = Array.from({ length: MAX_BLOCS }, () => ({ type: 'texte' }));
    expect(dupliquer(plein, 0)).toBe(plein);
  });
});
