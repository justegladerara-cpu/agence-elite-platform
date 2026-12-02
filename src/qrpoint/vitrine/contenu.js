// Textes de la page d'accueil de QR Point (vitrine). En français simple : lu au Congo, en Afrique francophone, en
// France et ailleurs. Un mot technique est évité ou expliqué.

export const CONTACT_QRPOINT = {
  email: 'contact@agence-elite.fr',
};

// Sections de la page (id de route = ancre). L'ordre est celui du menu.
export const SECTIONS_VITRINE = [
  { id: 'comment', libelle: 'Comment ça marche' },
  { id: 'tarifs', libelle: 'L’offre' },
  { id: 'faq', libelle: 'Questions' },
];

// Le chemin d'un client, du QR imprimé jusqu'au retour.
export const PARCOURS = [
  { titre: 'Vous créez le QR code', texte: 'En deux minutes : un lien, votre WhatsApp, vos avis Google ou une page à vous.', icone: 'qr' },
  { titre: 'Vous l’imprimez', texte: 'Sur la table, le comptoir, la vitrine, un flyer ou une carte de visite. PNG ou SVG, net à toutes les tailles.', icone: 'imprimer' },
  { titre: 'Le client scanne', texte: 'Avec l’appareil photo de son téléphone. Rien à installer.', icone: 'telephone' },
  { titre: 'Une belle page s’ouvre', texte: 'À vos couleurs, avec votre logo, rapide même avec peu de réseau.', icone: 'editeur' },
  { titre: 'Il agit', texte: 'Il vous écrit sur WhatsApp, vous appelle, voit vos prix ou se connecte au Wi-Fi.', icone: 'message' },
  { titre: 'Il donne son avis', texte: 'Une note, un petit mot, ses coordonnées s’il le veut bien.', icone: 'etoile' },
  { titre: 'Vous voyez les chiffres', texte: 'Combien de scans, quel jour, à quelle heure, sur quel téléphone.', icone: 'graphique' },
  { titre: 'Il revient', texte: 'Vous changez l’offre du QR quand vous voulez et vous recontactez les clients inscrits.', icone: 'repeter' },
];

// Le même QR code, trois destinations dans la semaine (section « QR modifiable »).
export const DESTINATIONS = [
  { jour: 'Lundi', titre: 'Le menu du jour', adresse: 'votre-page/menu', couleur: '#5a17d0', lignes: ['Poulet braisé · 4 500', 'Poisson salé · 3 500', 'Jus de gingembre · 1 000'] },
  { jour: 'Vendredi', titre: 'La promo du week-end', adresse: 'votre-page/promo', couleur: '#a614e3', lignes: ['-20 % sur les boissons', 'De 18 h à 21 h', 'Montrez cette page'] },
  { jour: 'Dimanche', titre: 'Votre avis compte', adresse: 'g.page/votre-avis', couleur: '#1c0b46', lignes: ['★★★★★', 'Merci pour votre visite', 'Laissez un mot sur Google'] },
];

// Blocs du créateur de pages : ceux qui existent aujourd'hui dans QR Point.
export const BLOCS_DISPONIBLES = ['En-tête', 'Texte', 'Bouton', 'Liste avec prix', 'Inscription des clients', 'Réseaux sociaux', 'Code Wi-Fi'];
export const BLOCS_BIENTOT = ['Galerie', 'Vidéo', 'Horaires', 'Carte', 'FAQ', 'Coupon'];

export const SOLUTIONS = [
  {
    id: 'restaurants', nom: 'Restaurants et bars', icone: 'cuisine',
    phrase: 'Le menu sur la table, les avis après le repas.',
    points: ['Menu et prix sur une page, changés en une minute', 'QR « Laissez un avis » sur l’addition', 'Code Wi-Fi sans le répéter à chaque client', 'Promo du jour sans réimprimer'],
  },
  {
    id: 'hotels', nom: 'Hôtels', icone: 'lit',
    phrase: 'Toutes les informations dans la chambre, sans papier.',
    points: ['Wi-Fi, horaires du petit-déjeuner, services', 'WhatsApp de la réception en un geste', 'Avis des clients avant leur départ', 'Une page par service : spa, restaurant, navette'],
  },
  {
    id: 'boutiques', nom: 'Boutiques', icone: 'panier',
    phrase: 'La vitrine qui vend même quand vous êtes fermé.',
    points: ['Catalogue et prix sur le téléphone du client', 'Commande ou question par WhatsApp', 'Inscription des clients pour les nouveautés', 'Lien vers Instagram, Facebook, TikTok'],
  },
  {
    id: 'salons', nom: 'Salons de beauté', icone: 'etoile',
    phrase: 'Les tarifs clairs, les rendez-vous par WhatsApp.',
    points: ['Liste des prestations avec prix', 'Prise de rendez-vous par WhatsApp', 'Photos de vos réalisations sur Instagram', 'Avis après chaque prestation'],
  },
  {
    id: 'entreprises', nom: 'Entreprises', icone: 'valise',
    phrase: 'Vos coordonnées enregistrées en un scan.',
    points: ['Carte de visite avec fiche contact', 'Plaquette et site web sur un QR', 'Accueil des visiteurs : Wi-Fi, plan, contacts', 'Suivi des scans par support imprimé'],
  },
  {
    id: 'evenements', nom: 'Événements', icone: 'calendrier',
    phrase: 'Le programme à jour jusqu’à la dernière minute.',
    points: ['Programme modifiable sans réimprimer', 'Inscription des participants', 'Contact des organisateurs par WhatsApp', 'Avis à la sortie'],
  },
  {
    id: 'services', nom: 'Artisans et services', icone: 'cle',
    phrase: 'Un QR sur la voiture, le chantier, la facture.',
    points: ['Appel ou WhatsApp en un geste', 'Liste des services et des prix', 'Avis Google des clients satisfaits', 'Une page simple à vos couleurs'],
  },
];

export const FAQ = [
  { q: 'Combien coûte QR Point ?', r: '25 000 FCFA pour 12 mois, payés en une fois. Le même prix pour tous les métiers, sans abonnement mensuel. Le renouvellement coûte 25 000 FCFA par an.' },
  { q: 'Je ne suis pas à l’aise avec l’informatique. C’est pour moi ?', r: 'Oui. Notre équipe prépare votre espace, votre page et vos premiers QR codes. Ensuite, changer un prix se fait depuis votre téléphone, en remplissant une case.' },
  { q: 'Mes clients doivent-ils installer une application ?', r: 'Non. Ils scannent avec l’appareil photo de leur téléphone et la page s’ouvre.' },
  { q: 'Et si mes prix ou mon menu changent ?', r: 'Vous les changez dans votre espace, autant de fois que vous voulez. Le QR code déjà imprimé reste le même : pas besoin de réimprimer.' },
  { q: 'Comment payer et obtenir mon accès ?', r: 'Faites une demande. L’équipe Agence Elite vous contacte, vous montre QR Point, vous payez en espèces contre reçu ou par Mobile Money, et tout est prêt sous 48 heures. Aucun paiement en ligne.' },
  { q: 'Que se passe-t-il au bout des 12 mois ?', r: 'Nous vous prévenons avant l’échéance. Le renouvellement coûte 25 000 FCFA. Sans renouvellement, votre accès est suspendu, mais rien n’est effacé.' },
];
