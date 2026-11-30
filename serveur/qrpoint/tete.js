// QR Point : en-tête HTML (titre, description, image de partage, icônes) envoyé PAR LE SERVEUR.
// WhatsApp, Facebook, LinkedIn ou Telegram lisent la page sans exécuter JavaScript : sans ce passage, ils verraient le
// titre de la plateforme (« Solution Commerce · Agence Elite »). Utilisé par les fonctions Cloudflare Pages
// functions/index.js (qr-point.agence-elite.fr/) et functions/qrpoint.js (…/qrpoint). Partout ailleurs, la page
// reste exactement la même.
import {
  COULEUR_QRPOINT, DESCRIPTION_QRPOINT, EDITEUR_QRPOINT, ICONES_QRPOINT, NOM_QRPOINT, estQrPoint,
} from '../../src/qrpoint/marque.js';

export const TITRE_PARTAGE_QRPOINT = `${NOM_QRPOINT} · QR codes et avis des clients`;

const echapper = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Remplace, dans la page index.html, le titre, la couleur, les icônes et le manifeste de la plateforme par ceux de
// QR Point, et ajoute les balises de partage (Open Graph, Twitter). « origine » : https://qr-point.agence-elite.fr
// (ou l'adresse de l'aperçu), pour que l'image de partage ait une adresse complète.
export function teteQrPoint(html, origine, chemin = '/') {
  const url = `${origine}${chemin}`;
  const image = `${origine}${ICONES_QRPOINT.partage}`;
  const balises = [
    `<meta name="description" content="${echapper(DESCRIPTION_QRPOINT)}" />`,
    `<meta name="theme-color" content="${echapper(COULEUR_QRPOINT)}" />`,
    `<meta name="application-name" content="${echapper(NOM_QRPOINT)}" />`,
    `<meta name="apple-mobile-web-app-title" content="${echapper(NOM_QRPOINT)}" />`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${ICONES_QRPOINT.favicon32}" />`,
    `<link rel="icon" type="image/png" sizes="16x16" href="${ICONES_QRPOINT.favicon16}" />`,
    `<link rel="apple-touch-icon" href="${ICONES_QRPOINT.apple}" />`,
    `<link rel="manifest" href="${ICONES_QRPOINT.manifeste}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${echapper(`${NOM_QRPOINT} · ${EDITEUR_QRPOINT}`)}" />`,
    `<meta property="og:title" content="${echapper(TITRE_PARTAGE_QRPOINT)}" />`,
    `<meta property="og:description" content="${echapper(DESCRIPTION_QRPOINT)}" />`,
    `<meta property="og:url" content="${echapper(url)}" />`,
    `<meta property="og:image" content="${echapper(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${echapper(`Logo ${NOM_QRPOINT}`)}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${echapper(TITRE_PARTAGE_QRPOINT)}" />`,
    `<meta name="twitter:description" content="${echapper(DESCRIPTION_QRPOINT)}" />`,
    `<meta name="twitter:image" content="${echapper(image)}" />`,
  ].join('\n    ');
  return html
    // Balises de la plateforme remplacées (une seule version de chaque dans la page).
    .replace(/<meta\s+name="theme-color"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="(icon|manifest|apple-touch-icon)"[^>]*>\s*/gi, '')
    .replace(/<meta\s+(property="og:|name="twitter:)[^>]*>\s*/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${echapper(TITRE_PARTAGE_QRPOINT)}</title>`)
    .replace(/<html lang="[^"]*"/i, '<html lang="fr" data-produit="qrpoint"')
    .replace(/<\/head>/i, `    ${balises}\n  </head>`);
}

// Fonction Cloudflare Pages : la page demandée est-elle QR Point ? Si oui, la page HTML reçoit l'en-tête QR Point ;
// sinon (saas.agence-elite.fr, adresses des clients…), la réponse passe telle quelle, sans être lue.
export async function servirTeteQrPoint({ request, next }) {
  const reponse = await next();
  const adresse = new URL(request.url);
  if (!estQrPoint(adresse) || request.method !== 'GET') return reponse;
  if (!(reponse.headers.get('content-type') ?? '').includes('text/html')) return reponse;
  const html = await reponse.text();
  const chemin = /^\/qrpoint(\/|$)/i.test(adresse.pathname) ? '/qrpoint' : '/';
  const entetes = new Headers(reponse.headers);
  entetes.delete('content-length');
  entetes.delete('etag');
  return new Response(teteQrPoint(html, adresse.origin, chemin), { status: reponse.status, statusText: reponse.statusText, headers: entetes });
}
