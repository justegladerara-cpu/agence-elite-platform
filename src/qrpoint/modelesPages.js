// Modèles de pages mobiles par métier (QR Point, sprint 3, 2026-12-01). Seulement des blocs qui existent déjà
// (en-tête, texte, bouton, liste avec prix, inscription, réseaux, Wi-Fi) : la base les accepte telle qu'elle est,
// sans mise à jour. Les lignes d'exemple commencent par « Exemple » pour qu'on pense à les changer.
// Un bouton WhatsApp ou Appel n'est mis que si le numéro de l'établissement est connu (sinon la page ne
// s'enregistrerait pas) ; le bouton « destination » mène là où le QR code mène aujourd'hui.

const ex = (nom, prix, detail = '') => ({ nom: `Exemple : ${nom}`, prix, detail });

const MESSAGE = 'Bonjour ! Je viens de scanner votre QR code.';

export const MODELES_PAGES = [
  {
    id: 'restaurant', nom: 'Restaurant, bar', icone: '🍽️', phrase: 'Menu avec prix, Wi-Fi, avis et inscription aux offres.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom ? `Bienvenue chez ${nom}` : 'Bienvenue !', texte: 'Ouvert tous les jours. Bon appétit !', logo: true },
      { type: 'liste', titre: 'Notre carte', sections: [
        { titre: 'Plats', lignes: [ex('Poulet braisé', '4 500 F', 'Avec alloco ou frites'), ex('Poisson salé', '3 500 F')] },
        { titre: 'Boissons', lignes: [ex('Jus de gingembre', '1 000 F'), ex('Bière', '1 500 F')] },
      ] },
      numero && { type: 'bouton', libelle: 'Commander sur WhatsApp', action: 'whatsapp', valeur: numero, texte: `${MESSAGE} Je voudrais commander.` },
      { type: 'wifi', titre: 'Notre Wi-Fi', reseau: 'Exemple-WiFi', mot_de_passe: '' },
      { type: 'formulaire', titre: 'Recevez nos offres', texte: 'Laissez votre numéro : nous vous prévenons des promotions.', bouton: 'Je m’inscris', merci: 'Merci ! À très bientôt.', anniversaire: true, email: false, message: false },
      { type: 'reseaux', titre: 'Suivez-nous' },
    ],
  },
  {
    id: 'salon', nom: 'Salon de beauté', icone: '💇', phrase: 'Tarifs des prestations et rendez-vous par WhatsApp.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom || 'Votre salon', texte: 'Coiffure, ongles, soins. Sur rendez-vous.', logo: true },
      numero && { type: 'bouton', libelle: 'Prendre rendez-vous', action: 'whatsapp', valeur: numero, texte: `${MESSAGE} Je voudrais prendre rendez-vous.` },
      { type: 'liste', titre: 'Nos tarifs', sections: [
        { titre: 'Coiffure', lignes: [ex('Tresses', 'dès 10 000 F', 'Selon la longueur'), ex('Brushing', '5 000 F')] },
        { titre: 'Ongles', lignes: [ex('Pose gel', '8 000 F')] },
      ] },
      { type: 'texte', titre: 'Horaires', texte: 'Exemple : du lundi au samedi, de 9 h à 19 h.' },
      { type: 'reseaux', titre: 'Nos réalisations' },
      { type: 'formulaire', titre: 'Recevez nos offres', texte: 'Promotions et nouveautés, directement sur votre téléphone.', bouton: 'Je m’inscris', merci: 'Merci !', anniversaire: true, email: false, message: false },
    ],
  },
  {
    id: 'boutique', nom: 'Boutique', icone: '🛍️', phrase: 'Catalogue avec prix, commande par WhatsApp, réseaux.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom || 'Votre boutique', texte: 'Nos nouveautés et nos prix, sur votre téléphone.', logo: true },
      { type: 'liste', titre: 'Nos articles', sections: [
        { titre: 'Nouveautés', lignes: [ex('Robe pagne', '15 000 F', 'Tailles S à XL'), ex('Sac à main', '12 000 F')] },
      ] },
      numero && { type: 'bouton', libelle: 'Commander sur WhatsApp', action: 'whatsapp', valeur: numero, texte: `${MESSAGE} Je voudrais commander.` },
      numero && { type: 'bouton', libelle: 'Nous appeler', action: 'appel', valeur: numero },
      { type: 'reseaux', titre: 'Suivez-nous' },
      { type: 'formulaire', titre: 'Soyez prévenu des nouveautés', texte: 'Laissez votre numéro.', bouton: 'Je m’inscris', merci: 'Merci !', anniversaire: false, email: false, message: false },
    ],
  },
  {
    id: 'hotel', nom: 'Hôtel', icone: '🏨', phrase: 'Wi-Fi, services, réception sur WhatsApp, avis.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom ? `Bienvenue à ${nom}` : 'Bienvenue !', texte: 'Toutes les informations de votre séjour.', logo: true },
      { type: 'wifi', titre: 'Wi-Fi', reseau: 'Exemple-Hotel', mot_de_passe: '' },
      { type: 'texte', titre: 'Petit-déjeuner', texte: 'Exemple : de 6 h 30 à 10 h, au restaurant du rez-de-chaussée.' },
      numero && { type: 'bouton', libelle: 'Écrire à la réception', action: 'whatsapp', valeur: numero, texte: `${MESSAGE} J’ai une question pour la réception.` },
      { type: 'liste', titre: 'Nos services', sections: [
        { titre: '', lignes: [ex('Navette aéroport', '10 000 F'), ex('Blanchisserie', 'sur demande')] },
      ] },
      { type: 'bouton', libelle: 'Donner votre avis', action: 'destination' },
    ],
  },
  {
    id: 'evenement', nom: 'Événement', icone: '🎉', phrase: 'Programme modifiable, inscription, contact.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom || 'Votre événement', texte: 'Exemple : samedi 14 décembre, à partir de 18 h.', logo: true },
      { type: 'liste', titre: 'Programme', sections: [
        { titre: '', lignes: [ex('Accueil', '18 h'), ex('Concert', '20 h'), ex('Soirée dansante', '22 h')] },
      ] },
      { type: 'formulaire', titre: 'Inscrivez-vous', texte: 'Laissez votre nom et votre numéro.', bouton: 'Je m’inscris', merci: 'Merci, à bientôt !', anniversaire: false, email: true, message: false },
      numero && { type: 'bouton', libelle: 'Contacter les organisateurs', action: 'whatsapp', valeur: numero, texte: `${MESSAGE} J’ai une question sur l’événement.` },
      { type: 'reseaux', titre: 'Partagez' },
    ],
  },
  {
    id: 'artisan', nom: 'Artisan, services', icone: '🔧', phrase: 'Appel en un geste, services et prix, avis.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom || 'Votre entreprise', texte: 'Travail soigné, devis gratuit.', logo: true },
      numero && { type: 'bouton', libelle: 'Appeler', action: 'appel', valeur: numero },
      numero && { type: 'bouton', libelle: 'Demander un devis sur WhatsApp', action: 'whatsapp', valeur: numero, texte: `${MESSAGE} Je voudrais un devis.` },
      { type: 'liste', titre: 'Nos services', sections: [
        { titre: '', lignes: [ex('Dépannage', 'dès 10 000 F'), ex('Installation', 'sur devis')] },
      ] },
      { type: 'bouton', libelle: 'Donner votre avis', action: 'destination' },
    ],
  },
  {
    id: 'carte', nom: 'Carte de visite', icone: '💼', phrase: 'Vos coordonnées et vos liens en un scan.',
    blocs: ({ nom, numero }) => [
      { type: 'entete', titre: nom || 'Votre nom', texte: 'Exemple : Directrice commerciale', logo: true },
      numero && { type: 'bouton', libelle: 'Appeler', action: 'appel', valeur: numero },
      numero && { type: 'bouton', libelle: 'WhatsApp', action: 'whatsapp', valeur: numero, texte: 'Bonjour ! J’ai eu votre carte de visite.' },
      { type: 'texte', titre: 'Adresse', texte: 'Exemple : avenue de la Paix, Brazzaville' },
      { type: 'reseaux', titre: 'Retrouvez-moi' },
    ],
  },
];

// Blocs d'un modèle, prêts pour le constructeur (et acceptés par la base). numero : chiffres, indicatif compris.
export function blocsModele(id, { nom = '', numero = '' } = {}) {
  const modele = MODELES_PAGES.find((m) => m.id === id);
  if (!modele) return null;
  const chiffres = String(numero ?? '').replace(/\D/g, '').replace(/^00/, '');
  return modele.blocs({ nom: String(nom ?? '').trim().slice(0, 60), numero: chiffres.length >= 8 && chiffres.length <= 15 ? chiffres : '' }).filter(Boolean);
}

// Encore des lignes « Exemple » dans la page ? (rappel avant d'enregistrer)
export function resteDesExemples(blocs = []) {
  return blocs.some((b) => /^Exemple/.test(b.texte ?? '') || b.reseau?.startsWith?.('Exemple')
    || (b.sections ?? []).some((s) => (s.lignes ?? []).some((l) => /^Exemple/.test(l.nom ?? ''))));
}
