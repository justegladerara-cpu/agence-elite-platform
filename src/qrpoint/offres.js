// QR Point : une seule offre (décision de Juste, 2026-12-02) : 25 000 FCFA pour 12 mois, paiement annuel unique,
// même prix pour tous les métiers, renouvellement 25 000 FCFA. Plus d'offre gratuite ni de Premium mensuel.
// La page d'accueil et la demande d'accès lisent cette liste : aucune condition de prix éparpillée ailleurs.
// « etat » d'une fonction : 'disponible' (marche aujourd'hui) ou 'bientot' (en préparation, jamais présentée comme
// déjà là). Rien ici ne débloque un droit : la base reste le vrai verrou.

export const DEVISE_QRPOINT = 'FCFA';

export const OFFRES_QRPOINT = {
  annuel: {
    id: 'annuel',
    nom: 'QR Point',
    prix: 25000,
    periode: 'pour 12 mois',
    phrase: 'Une seule offre, le même prix pour tous les métiers. Paiement une fois par an, renouvellement 25 000 FCFA.',
    action: 'Demander mon accès',
    fonctions: [
      { texte: 'Votre espace et vos premiers QR codes préparés par l’équipe Agence Elite', etat: 'disponible' },
      { texte: 'QR codes modifiables après impression, rangés par campagne', etat: 'disponible' },
      { texte: '9 sortes de QR : lien, avis Google, WhatsApp, appel, SMS, e-mail, fiche contact, Wi-Fi, page mobile', etat: 'disponible' },
      { texte: 'Pages mobiles à vos couleurs : 7 modèles par métier, menu ou tarifs, galerie, vidéo, horaires, carte, questions, coupon', etat: 'disponible' },
      { texte: 'Page vitrine : un seul lien pour vos contacts, liens et QR codes', etat: 'disponible' },
      { texte: 'Couleurs, formes, cadre et logo sur le QR, PNG, SVG et PDF', etat: 'disponible' },
      { texte: 'Statistiques complètes : jours, heures, pays, villes, sources, un an d’historique, rapport à imprimer', etat: 'disponible' },
      { texte: 'Avis des clients, avis Google en un geste, fichier de vos clients avec message WhatsApp tout prêt', etat: 'disponible' },
      { texte: 'Carte de fidélité à tampons sur le téléphone du client', etat: 'disponible' },
      { texte: 'Jusqu’à 3 établissements, comparés entre eux, et une équipe avec ses propres accès', etat: 'disponible' },
      { texte: 'Votre marque seule : sans la mention « Fait avec QR Point »', etat: 'disponible' },
    ],
  },
};

// L'offre unique, pour les écrans qui n'en montrent qu'une.
export const OFFRE_QRPOINT = OFFRES_QRPOINT.annuel;

export function prixQrPoint(offre) {
  const o = typeof offre === 'string' ? OFFRES_QRPOINT[offre] : offre;
  if (!o) return '';
  return `${new Intl.NumberFormat('fr-FR').format(o.prix).replace(/ | /g, ' ')} ${DEVISE_QRPOINT}`;
}

// Fonctions encore en préparation : jamais montrées sans le mot « Bientôt ».
export const estBientot = (fonction) => fonction?.etat === 'bientot';
