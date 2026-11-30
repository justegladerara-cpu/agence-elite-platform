// Lien court d'un QR code : https://qr-point.agence-elite.fr/m/<jeton> (ou toute adresse de la plateforme + /m/<jeton>).
// Servi par une fonction Cloudflare Pages : pour un QR qui mène à un site (lien, avis Google, WhatsApp) sans page
// mobile, le client est envoyé tout de suite vers la destination, sans charger l'application (rapide même avec peu
// de réseau). Le scan est compté avec le pays et la ville approximative donnés par Cloudflare et la source
// (WhatsApp, Instagram…) quand elle est connue. Jamais de GPS ; l'adresse IP n'est ni gardée ni envoyée à la base.
// Dans tous les autres cas (page mobile, fiche contact, QR en pause, base pas encore à jour, erreur réseau…), le client
// arrive sur la page habituelle « #/q/<jeton> » : rien ne peut être cassé par ce chemin.
// Les QR codes déjà imprimés (« …/#/q/<jeton> ») ne passent pas par ici et ne changent pas.
import { destinationQr, typeAppareil } from '../../src/noyau/qrContenus.js';
import { SUPABASE_CLE_PUBLIQUE, SUPABASE_URL } from '../config.js';

const JETON = /^[a-f0-9]{20}$/;
const COOKIE = 'qpv';
const SOURCES = [
  ['whatsapp', /(^|\.)whatsapp\.(com|net)$|^wa\.me$/],
  ['instagram', /(^|\.)instagram\.com$/],
  ['facebook', /(^|\.)(facebook\.com|fb\.com|messenger\.com)$|^l\.facebook\.com$/],
  ['tiktok', /(^|\.)tiktok\.com$/],
  ['google', /(^|\.)google\.[a-z.]+$/],
];

// Source du scan : paramètre « src » / « utm_source » du lien, sinon le site d'où vient le clic. Un QR scanné avec
// l'appareil photo n'a pas de site d'origine : « direct ». Rien d'inventé.
export function sourceScan(url, referer = '') {
  const demandee = String(url.searchParams.get('src') ?? url.searchParams.get('utm_source') ?? '').toLowerCase();
  for (const [nom] of SOURCES) if (demandee === nom) return nom;
  if (demandee === 'direct') return 'direct';
  let hote = '';
  try {
    hote = referer ? new URL(referer).hostname.toLowerCase() : '';
  } catch {
    hote = '';
  }
  if (!hote) return 'direct';
  if (hote === url.hostname.toLowerCase()) return 'direct';
  for (const [nom, motif] of SOURCES) if (motif.test(hote)) return nom;
  return 'autre';
}

// Identifiant de navigateur tiré au hasard (cookie « qpv ») : un même téléphone n'est compté qu'une fois par 30 min.
export function visiteurScan(cookie = '') {
  const m = /(?:^|;\s*)qpv=([a-f0-9]{32})(?:;|$)/.exec(cookie ?? '');
  if (m) return { id: m[1], nouveau: false };
  const octets = new Uint8Array(16);
  globalThis.crypto.getRandomValues(octets);
  return { id: [...octets].map((o) => o.toString(16).padStart(2, '0')).join(''), nouveau: true };
}

// Page habituelle du QR code, sur le même site (elle marche sur QR Point comme sur la plateforme).
export function pageHabituelle(url, jeton) {
  return `${url.origin}/#/q/${jeton}`;
}

const rediriger = (vers, entetes = {}) => new Response(null, {
  status: 302,
  headers: { Location: vers, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', ...entetes },
});

export async function servirLienCourt({ request, params, env = {} }, recuperer = fetch) {
  const url = new URL(request.url);
  const jeton = String(params?.jeton ?? '').toLowerCase();
  if (!JETON.test(jeton)) return rediriger(`${url.origin}/`);
  const repli = pageHabituelle(url, jeton);
  const visiteur = visiteurScan(request.headers.get('cookie'));
  const cookie = visiteur.nouveau ? { 'Set-Cookie': `${COOKIE}=${visiteur.id}; Max-Age=31536000; Path=/m/; Secure; HttpOnly; SameSite=Lax` } : {};
  const cf = request.cf ?? {};
  const corps = {
    p_jeton: jeton,
    p_appareil: typeAppareil(request.headers.get('user-agent') ?? ''),
    p_visiteur: visiteur.id,
    p_pays: /^[A-Z]{2}$/.test(cf.country ?? '') ? cf.country : null,
    p_ville: typeof cf.city === 'string' ? cf.city.slice(0, 80) : null,
    p_source: sourceScan(url, request.headers.get('referer') ?? ''),
  };
  try {
    const base = env.SUPABASE_URL || SUPABASE_URL;
    const cle = env.SUPABASE_CLE_PUBLIQUE || SUPABASE_CLE_PUBLIQUE;
    const controle = new AbortController();
    const minuterie = setTimeout(() => controle.abort(), 2500);
    const reponse = await recuperer(`${base}/rest/v1/rpc/qr_redirection`, {
      method: 'POST',
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
      signal: controle.signal,
    }).finally(() => clearTimeout(minuterie));
    if (!reponse.ok) return rediriger(repli, cookie);
    const r = await reponse.json();
    if (r?.action !== 'redirection') return rediriger(repli, cookie);
    const cible = destinationQr(r, url.origin);
    // Seulement vers une adresse web : tel:, sms:, mailto: passent par la page habituelle.
    if (!/^https:\/\/|^http:\/\//i.test(cible ?? '')) return rediriger(repli, cookie);
    return rediriger(cible, cookie);
  } catch {
    return rediriger(repli, cookie);
  }
}
