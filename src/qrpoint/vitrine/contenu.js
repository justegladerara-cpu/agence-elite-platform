// Textes de la page d'accueil de QR Point (vitrine). En français simple : lu au Congo, en Afrique francophone, en
// France et ailleurs. Un mot technique est évité ou expliqué.

export const CONTACT_QRPOINT = {
  email: 'contact@agence-elite.fr',
};

// Sections de la page (id de route = ancre). L'ordre est celui du menu.
export const SECTIONS_VITRINE = [
  { id: 'fonctionnalites', libelle: 'Fonctionnalités' },
  { id: 'createur', libelle: 'Créateur de pages' },
  { id: 'statistiques', libelle: 'Statistiques' },
  { id: 'solutions', libelle: 'Solutions' },
  { id: 'tarifs', libelle: 'Tarifs' },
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
  { q: 'Qu’est-ce que QR Point ?', r: 'QR Point vous permet de créer des QR codes pour votre activité, une page à vos couleurs qui s’ouvre sur le téléphone du client, de recevoir des avis et de suivre le nombre de scans. C’est un produit d’Agence Elite.' },
  { q: 'Comment marche un QR code modifiable ?', r: 'Le QR code imprimé ne contient pas directement votre lien : il passe par QR Point. Quand vous changez la destination dans votre espace, le même QR imprimé envoie vers la nouvelle adresse. Au passage, le scan est compté.' },
  { q: 'Puis-je changer la destination après l’impression ?', r: 'Oui, autant de fois que vous voulez, pour tous les QR codes suivis (lien, avis Google, WhatsApp, appel, SMS, e-mail, fiche contact, page mobile). Seul le QR Wi-Fi est écrit directement dans le code : pour le changer, il faut le réimprimer.' },
  { q: 'Dois-je savoir coder ?', r: 'Non. Vous remplissez des cases et vous choisissez des blocs. Tout se fait depuis un téléphone ou un ordinateur.' },
  { q: 'Puis-je faire mes propres pages ?', r: 'Oui. Aujourd’hui, vous composez une page mobile avec des blocs (en-tête, texte, boutons, liste avec prix, inscription, réseaux, Wi-Fi), que vous rangez en les faisant glisser, à vos couleurs. Vous pouvez partir d’un modèle par métier (restaurant, salon, boutique, hôtel, événement, artisan, carte de visite). D’autres blocs (galerie, vidéo, horaires, carte, FAQ, coupon) sont en préparation.' },
  { q: 'Puis-je utiliser QR Point gratuitement ?', r: 'Oui. L’offre Free coûte 0 FCFA, sans date de fin. Pour l’instant, les accès sont ouverts par l’équipe Agence Elite : faites une demande, on vous répond rapidement.' },
  { q: 'Que contient Premium ?', r: 'Premium coûte 5 000 FCFA par mois. C’est une seule offre qui réunit toutes les fonctions pour les professionnels. Une partie est déjà là (statistiques avancées, campagnes, aide prioritaire), le reste arrive : la liste est marquée « Bientôt » dans les tarifs. Nous ne facturons rien en ligne pour le moment.' },
  { q: 'QR Point marche-t-il pour les restaurants ?', r: 'Oui : menu et prix sur une page, QR pour les avis, code Wi-Fi, promo du jour. Mais aussi pour les hôtels, boutiques, salons, entreprises, événements, églises et artisans.' },
  { q: 'Puis-je suivre mes scans ?', r: 'Oui. Vous voyez les scans par jour, par heure et par type de téléphone. Avec Premium, vous voyez aussi les pays, les villes, les sources (WhatsApp, Instagram…), vos campagnes et un an d’historique. Nous ne gardons jamais la position GPS de vos clients.' },
  { q: 'Puis-je mettre mon logo ?', r: 'Oui, sur votre page mobile et au milieu de vos QR codes. QR Point vérifie que le QR reste lisible avant le téléchargement.' },
  { q: 'Puis-je gérer plusieurs établissements ?', r: 'Oui : un compte peut avoir jusqu’à 3 établissements, chacun avec ses QR codes, pages et avis. La comparaison entre établissements et le travail en équipe arrivent avec Premium.' },
  { q: 'Puis-je arrêter mon abonnement ?', r: 'Oui, à tout moment, sans frais. Vos QR codes restent actifs avec l’offre Free.' },
];
