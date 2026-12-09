// « Mes documents » : règles partagées par l'écran et les tests (mêmes limites que la base).
export const COFFRE_DOCUMENTS = 'documents-clients';
export const TAILLE_MAX_DOCUMENT = 20 * 1024 * 1024;

export const TYPES_DOCUMENTS = [
  ['facture', 'Facture'],
  ['recu', 'Reçu'],
  ['devis', 'Devis'],
  ['contrat', 'Contrat'],
  ['bilan', 'Bilan'],
  ['autre', 'Autre'],
];

const EXTENSIONS = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg' };

export const libelleType = (type) => TYPES_DOCUMENTS.find(([id]) => id === type)?.[1] ?? 'Autre';

// Message simple si le fichier ne convient pas, sinon chaîne vide.
export function controlerFichier(fichier) {
  if (!EXTENSIONS[fichier?.type]) return 'Ce fichier n’est pas accepté : mettez un PDF (ou une photo JPG / PNG).';
  if (fichier.size > TAILLE_MAX_DOCUMENT) return 'Fichier trop lourd : 20 Mo au plus.';
  if (!fichier.size) return 'Ce fichier est vide.';
  return '';
}

// « <etablissement_id>/<32 caractères au hasard>.pdf » : le dossier de l'établissement décide qui peut lire.
export function cheminDocument(etablissementId, fichier, hasard = () => crypto.randomUUID()) {
  return `${etablissementId}/${hasard().replace(/-/g, '')}.${EXTENSIONS[fichier.type]}`;
}

// Qui voit l'écran : le super admin d'Agence Elite, le patron (dirigeant) et le gérant. Jamais la caisse.
export function voitMesDocuments(espace) {
  return espace?.roleEditeur === 'super_admin' || ['gerant', 'dirigeant'].includes(espace?.etablissement?.role);
}
