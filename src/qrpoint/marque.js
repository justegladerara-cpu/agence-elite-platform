// QR Point : produit autonome d'Agence Elite (QR codes, pages mobiles, avis, statistiques de scans), pour tous les
// métiers. Il s'ouvre sur qr-point.agence-elite.fr, ou sur n'importe quelle adresse de la plateforme suivie de
// /qrpoint (copie de test). Même base et mêmes tables que la plateforme : les QR codes déjà imprimés ne changent pas.
export const NOM_QRPOINT = 'QR Point';
export const EDITEUR_QRPOINT = 'Agence Elite';
export const SITE_QRPOINT = 'https://qr-point.agence-elite.fr';
export const DESCRIPTION_QRPOINT = 'QR codes, pages mobiles, avis des clients et statistiques de scans. 25 000 FCFA pour 12 mois, pour tous les métiers.';
export const COULEUR_QRPOINT = '#5b2bd9';
// Droit qui ouvre un établissement dans QR Point : gérer les QR codes.
export const DROIT_QRPOINT = 'caisse.menu_qr';

// TOUS les fichiers du logo au même endroit : public/qr-point/ (tirés du logo officiel, proportions gardées, fond
// transparent). Les tailles indiquées sont les vraies tailles des fichiers : jamais déformés.
const DOSSIER = '/qr-point';
export const LOGOS_QRPOINT = {
  // Logo complet (symbole + « QR-Point »), à poser sur un fond clair.
  horizontal: { src: `${DOSSIER}/logo-qr-point.png`, largeur: 1200, hauteur: 345 },
  horizontalPetit: { src: `${DOSSIER}/logo-qr-point-480.png`, largeur: 480, hauteur: 138 },
  // Symbole seul (le QR code violet), pour les petites places (menu réduit, signature, onglet).
  symbole: { src: `${DOSSIER}/symbole-qr-point.png`, largeur: 512, hauteur: 460 },
  symbolePetit: { src: `${DOSSIER}/icone-64.png`, largeur: 64, hauteur: 64 },
};
export const ICONES_QRPOINT = {
  favicon: `${DOSSIER}/favicon.ico`,
  favicon16: `${DOSSIER}/favicon-16.png`,
  favicon32: `${DOSSIER}/favicon-32.png`,
  apple: `${DOSSIER}/apple-touch-icon.png`,
  app192: `${DOSSIER}/icone-192.png`,
  app512: `${DOSSIER}/icone-512.png`,
  masquable: `${DOSSIER}/icone-512-masquable.png`,
  partage: `${DOSSIER}/partage-1200x630.png`,
  manifeste: `${DOSSIER}/manifest.webmanifest`,
};

export function estQrPoint(lieu = typeof window !== 'undefined' ? window.location : null) {
  if (!lieu) return false;
  return /^qr-?point\./i.test(lieu.hostname ?? '') || /^\/qrpoint(\/|$)/i.test(lieu.pathname ?? '');
}

// Adresse de retour après le clic dans l'e-mail de confirmation : la même porte QR Point (qr-point.agence-elite.fr/
// ou …/qrpoint), sans le « #/… » de l'écran en cours. Jamais l'accueil de la plateforme.
export function adresseRetourQrPoint(lieu = typeof window !== 'undefined' ? window.location : null) {
  if (!lieu?.origin) return SITE_QRPOINT;
  const chemin = /^\/qrpoint(\/|$)/i.test(lieu.pathname ?? '') ? '/qrpoint' : '/';
  return `${lieu.origin}${chemin}`;
}

// Contexte de connexion réduit aux établissements où la personne gère les QR codes.
export function contexteQrPoint(contexte) {
  const etablissements = (contexte?.etablissements ?? []).filter((e) => (e.permissions ?? []).includes(DROIT_QRPOINT));
  return { ...contexte, etablissements };
}

// Un compte « QR Point seulement » : tous ses établissements sont sur la solution QR Point. Sur la plateforme de
// gestion, on lui montre le chemin de QR Point (la base lui refuse déjà tout le reste).
export function compteQrPointSeulement(contexte) {
  const liste = contexte?.etablissements ?? [];
  return liste.length > 0 && liste.every((e) => e.solution_id === 'qrpoint');
}

// Onglet du navigateur, icônes, application installable et aperçu de partage aux couleurs de QR Point.
export function appliquerTeteQrPoint(doc = typeof document !== 'undefined' ? document : null, titrePage = '') {
  if (!doc) return;
  doc.title = titrePage ? `${titrePage} · ${NOM_QRPOINT}` : `${NOM_QRPOINT} · QR codes et avis des clients`;
  doc.documentElement.dataset.produit = 'qrpoint';
  const lien = (rel, href, extra = {}) => {
    const cle = `${rel}${extra.sizes ? `-${extra.sizes}` : ''}`;
    let el = doc.head.querySelector(`link[data-qrpoint="${cle}"]`);
    if (!el) {
      doc.head.querySelectorAll(`link[rel="${rel}"]:not([data-qrpoint])`).forEach((x) => x.remove());
      el = doc.createElement('link');
      el.dataset.qrpoint = cle;
      doc.head.appendChild(el);
    }
    el.rel = rel;
    el.href = href;
    Object.entries(extra).forEach(([k, v]) => el.setAttribute(k, v));
  };
  const meta = (attr, nom, contenu) => {
    let el = doc.head.querySelector(`meta[${attr}="${nom}"]`);
    if (!el) {
      el = doc.createElement('meta');
      el.setAttribute(attr, nom);
      doc.head.appendChild(el);
    }
    el.setAttribute('content', contenu);
  };
  lien('icon', ICONES_QRPOINT.favicon32, { type: 'image/png', sizes: '32x32' });
  lien('icon', ICONES_QRPOINT.favicon16, { type: 'image/png', sizes: '16x16' });
  lien('apple-touch-icon', ICONES_QRPOINT.apple);
  lien('manifest', ICONES_QRPOINT.manifeste);
  meta('name', 'theme-color', COULEUR_QRPOINT);
  meta('name', 'description', DESCRIPTION_QRPOINT);
  meta('name', 'application-name', NOM_QRPOINT);
  meta('name', 'apple-mobile-web-app-title', NOM_QRPOINT);
  meta('property', 'og:title', NOM_QRPOINT);
  meta('property', 'og:description', DESCRIPTION_QRPOINT);
  meta('property', 'og:image', `${SITE_QRPOINT}${ICONES_QRPOINT.partage}`);
  meta('property', 'og:url', SITE_QRPOINT);
  meta('property', 'og:type', 'website');
  meta('name', 'twitter:card', 'summary_large_image');
}

// Écran à montrer après la connexion. La base décide (mot de passe provisoire, suspension, établissements) ;
// l'écran ne fait que suivre ce qu'elle répond.
export function etapeQrPoint(contexte, reduit, fiche) {
  if (contexte?.compte?.doit_changer_mot_de_passe) return 'mot-de-passe';
  if (fiche?.statut === 'suspendu' || fiche?.statut === 'supprime') return 'suspendu';
  if (reduit?.etablissements?.length) return 'espace';
  if (fiche?.peut_creer_etablissement) return 'creation';
  return 'sans-acces';
}
