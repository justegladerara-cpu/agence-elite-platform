// QR Point : produit autonome d'Agence Elite (QR codes, pages mobiles, avis, statistiques de scans).
// Il s'ouvre sur qrpoint.agence-elite.fr, ou sur n'importe quelle adresse de la plateforme suivie de /qrpoint
// (copie de test). Même base et mêmes tables que la plateforme : les QR codes déjà imprimés ne changent pas.
export const NOM_QRPOINT = 'QR Point';
export const EDITEUR_QRPOINT = 'Agence Elite';
export const SITE_QRPOINT = 'https://qrpoint.agence-elite.fr';
// Droit qui ouvre un établissement dans QR Point : gérer les QR codes.
export const DROIT_QRPOINT = 'caisse.menu_qr';

export function estQrPoint(lieu = typeof window !== 'undefined' ? window.location : null) {
  if (!lieu) return false;
  return /^qrpoint\./i.test(lieu.hostname ?? '') || /^\/qrpoint(\/|$)/i.test(lieu.pathname ?? '');
}

// Contexte de connexion réduit aux établissements où la personne gère les QR codes.
export function contexteQrPoint(contexte) {
  const etablissements = (contexte?.etablissements ?? []).filter((e) => (e.permissions ?? []).includes(DROIT_QRPOINT));
  return { ...contexte, etablissements };
}
