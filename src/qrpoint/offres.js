// QR Point : les deux offres (Free et Premium) au même endroit. La page d'accueil, les écrans et plus tard la base
// lisent cette liste : aucune condition de prix éparpillée ailleurs dans le site.
// « etat » d'une fonction : 'disponible' (marche aujourd'hui) ou 'bientot' (en préparation, jamais présentée comme
// déjà là). Rien ici ne débloque un droit : la base reste le vrai verrou.

export const DEVISE_QRPOINT = 'FCFA';

export const OFFRES_QRPOINT = {
  free: {
    id: 'free',
    nom: 'Free',
    prix: 0,
    periode: 'pour toujours',
    phrase: 'Pour découvrir QR Point et commencer avec vos QR codes.',
    action: 'Commencer gratuitement',
    fonctions: [
      { texte: 'QR codes modifiables après impression', etat: 'disponible' },
      { texte: '9 sortes de QR : lien, avis Google, WhatsApp, appel, SMS, e-mail, fiche contact, Wi-Fi, page mobile', etat: 'disponible' },
      { texte: 'Pages mobiles à vos couleurs : 7 modèles par métier, blocs à glisser-déposer', etat: 'disponible' },
      { texte: 'Couleurs, formes, cadre et logo sur le QR, PNG et SVG', etat: 'disponible' },
      { texte: 'Page vitrine : un seul lien pour vos contacts, liens et QR codes', etat: 'disponible' },
      { texte: 'Scans par jour, par heure et par appareil', etat: 'disponible' },
      { texte: 'Avis des clients et clients inscrits (export CSV)', etat: 'disponible' },
      { texte: 'Petite signature « Fait avec QR Point » sur vos pages', etat: 'disponible' },
    ],
  },
  premium: {
    id: 'premium',
    nom: 'Premium',
    prix: 5000,
    periode: 'par mois',
    phrase: 'Une seule offre payante. Toutes les fonctions pour les professionnels.',
    action: 'Demander Premium',
    fonctions: [
      { texte: 'Tout ce qui est dans Free', etat: 'disponible' },
      { texte: 'Aide prioritaire par l’équipe Agence Elite', etat: 'disponible' },
      { texte: 'Statistiques avancées : pays, ville, source, campagnes, un an d’historique, export des scans', etat: 'disponible' },
      { texte: 'Mode code : votre propre HTML et CSS, dans un cadre sûr', etat: 'disponible' },
      { texte: 'Carte de fidélité à tampons sur le téléphone du client', etat: 'disponible' },
      { texte: 'Créateur de pages complet : galerie, vidéo, horaires, carte, FAQ, coupon', etat: 'bientot' },
      { texte: 'Campagnes pour ranger vos QR et comparer leurs scans', etat: 'disponible' },
      { texte: 'Sans la signature QR Point (votre marque seule)', etat: 'bientot' },
      { texte: 'Plusieurs établissements et une équipe', etat: 'bientot' },
      { texte: 'Rapport des statistiques à imprimer ou en PDF', etat: 'disponible' },
    ],
  },
};

export function prixQrPoint(offre) {
  const o = typeof offre === 'string' ? OFFRES_QRPOINT[offre] : offre;
  if (!o) return '';
  return `${new Intl.NumberFormat('fr-FR').format(o.prix).replace(/ | /g, ' ')} ${DEVISE_QRPOINT}`;
}

// Fonctions encore en préparation : jamais montrées sans le mot « Bientôt ».
export const estBientot = (fonction) => fonction?.etat === 'bientot';
