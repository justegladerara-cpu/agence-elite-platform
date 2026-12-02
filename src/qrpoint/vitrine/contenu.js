// Textes de la page d'accueil de QR Point (vitrine). En français simple : lu au Congo, en Afrique francophone, en
// France et ailleurs. Un mot technique est évité ou expliqué.

export const CONTACT_QRPOINT = {
  email: 'contact@agence-elite.fr',
  // Numéro unique d'Agence Elite (appel et WhatsApp), donné par Juste le 02/12/2026.
  telephone: '+242 05 522 29 68',
  whatsapp: '242055222968',
};
export const lienWhatsAppQrPoint = (texte = 'Bonjour, je voudrais des informations sur QR Point.') => `https://wa.me/${CONTACT_QRPOINT.whatsapp}?text=${encodeURIComponent(texte)}`;

// Sections de la page (id de route = ancre). L'ordre est celui du menu.
export const SECTIONS_VITRINE = [
  { id: 'resultats', libelle: 'Résultats' },
  { id: 'video', libelle: 'Vidéo' },
  { id: 'demo', libelle: 'Démo' },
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
export const BLOCS_DISPONIBLES = ['En-tête', 'Texte', 'Bouton', 'Liste avec prix', 'Inscription des clients', 'Réseaux sociaux', 'Code Wi-Fi',
  'Galerie photos', 'Vidéo', 'Horaires', 'Adresse et carte', 'Questions', 'Coupon'];

// Toutes les fonctions, rangées par ce qu'elles apportent au commerçant (section « Fonctions » et fenêtres de détail).
// Seulement ce qui existe dans QR Point (version finale du 2026-12-02).
export const GROUPES_FONCTIONS = [
  {
    id: 'attirer', nom: 'Attirer', phrase: 'Le client voit tout, tout de suite, sur son téléphone.',
    fonctions: [
      { titre: 'QR codes modifiables', icone: 'qr', texte: 'Imprimez une fois. Changez la destination quand vous voulez : le QR collé sur la table reste le même.', details: ['9 sortes de QR : lien, avis Google, WhatsApp, appel, SMS, e-mail, fiche contact, Wi-Fi, page mobile', 'Couleurs, formes, cadre et logo au centre', 'Téléchargement PNG, SVG et PDF, net à toutes les tailles', 'QR mis en pause et repris quand vous voulez'] },
      { titre: 'Pages mobiles à vos couleurs', icone: 'telephone', texte: 'Une belle page qui s’ouvre au scan : menu, tarifs, boutons, réseaux, Wi-Fi.', details: ['7 modèles prêts : restaurant, salon, boutique, hôtel, événement, artisan, carte de visite', 'Blocs à glisser-déposer, copier, ranger', 'Galerie photos, vidéo, horaires, adresse avec itinéraire, questions, coupon', 'Mode code (HTML et CSS) pour un design tout à fait à vous'] },
      { titre: 'Page vitrine', icone: 'globe', texte: 'Un seul lien pour tout : présentation, contacts, liens et QR codes. À mettre dans votre bio Instagram ou WhatsApp.', details: ['Votre adresse à vous', 'Vos boutons WhatsApp, appel, réseaux', 'Les QR codes que vous voulez montrer'] },
    ],
  },
  {
    id: 'vendre', nom: 'Vendre', phrase: 'Chaque scan devient une conversation.',
    fonctions: [
      { titre: 'WhatsApp en un geste', icone: 'message', texte: 'Le client touche le bouton : WhatsApp s’ouvre avec un message déjà écrit. Il n’a plus qu’à envoyer.', details: ['Message tout prêt, écrit par vous', 'Bouton appel, SMS ou e-mail', 'Commande ou rendez-vous par WhatsApp'] },
      { titre: 'Coupons et offre de bienvenue', icone: 'billet', texte: 'Un coupon sur la page : l’offre, son code à copier, sa date de fin. Le client le montre à la caisse.', details: ['Code à copier en un geste', 'Validité affichée', 'À changer à chaque promo, sans réimprimer'] },
      { titre: 'Liens courts suivis', icone: 'lien', texte: 'Un lien court pour WhatsApp, Instagram ou Facebook : vous savez d’où viennent vos clients.', details: ['Source du scan : WhatsApp, Instagram, Facebook…', 'Pays et ville approximative, jamais le GPS', 'Campagnes pour comparer vos supports'] },
    ],
  },
  {
    id: 'fideliser', nom: 'Fidéliser', phrase: 'Un client qui revient vaut plus qu’un nouveau client.',
    fonctions: [
      { titre: 'Carte de fidélité à tampons', icone: 'carte', texte: 'La carte est sur le téléphone du client. Vous tamponnez, il reçoit son cadeau après le nombre de visites que vous choisissez.', details: ['Pas de carton à imprimer ni à perdre', 'C’est vous qui tamponnez : rien n’est donné au hasard', 'Carte envoyée au client sur WhatsApp'] },
      { titre: 'Mes clients', icone: 'contacts', texte: 'Les clients qui laissent leur numéro (avec leur accord), un par personne, avec un message WhatsApp tout prêt.', details: ['Inscription sur votre page : nom, WhatsApp, anniversaire', 'Filtres et export CSV (Excel)', 'Message à envoyer client par client'] },
      { titre: 'Avis des clients et avis Google', icone: 'etoile', texte: 'Une note et un mot, sans nom ni numéro. Puis un bouton pour laisser aussi un avis sur Google.', details: ['Avis lus dans votre espace', 'Sujets : accueil, service, attente, prix…', 'Lien Google proposé à tous, comme Google le demande'] },
    ],
  },
  {
    id: 'piloter', nom: 'Piloter', phrase: 'Vous savez enfin ce qui marche.',
    fonctions: [
      { titre: 'Statistiques complètes', icone: 'graphique', texte: 'Scans par jour, heure, jour de la semaine, appareil, pays, ville, source et campagne. Un an d’historique.', details: ['Comparaison avec la période d’avant', 'Meilleurs QR codes', 'Liste des scans en fichier Excel (CSV)'] },
      { titre: 'Rapport à imprimer', icone: 'imprimer', texte: 'Un rapport propre de vos chiffres, à imprimer ou à enregistrer en PDF.', details: ['Mise en page prête', 'Période de votre choix'] },
      { titre: 'Plusieurs établissements', icone: 'tableau', texte: 'Jusqu’à 3 établissements dans un même espace, comparés entre eux sur la même période.', details: ['Chaque lieu a ses QR, pages et avis', 'Comparaison des scans et des meilleurs QR'] },
    ],
  },
  {
    id: 'equipe', nom: 'Équipe et marque', phrase: 'Votre nom, votre équipe, vos règles.',
    fonctions: [
      { titre: 'Votre équipe', icone: 'membres', texte: 'Ajoutez les personnes qui travaillent avec vous, chacune avec son identifiant. Coupez un accès en un clic.', details: ['Gérant ou responsable', 'Mot de passe provisoire changé à la première connexion', 'Chacun ne voit que QR Point'] },
      { titre: 'Votre marque seule', icone: 'palette', texte: 'Retirez la mention « Fait avec QR Point » : vos clients ne voient que votre nom, votre logo et vos couleurs.', details: ['Une case à cocher dans les réglages', 'Sur la page mobile, les avis, la vitrine et la carte de fidélité'] },
      { titre: 'Préparé par notre équipe', icone: 'fusee', texte: 'Vous envoyez votre logo, vos prix et votre WhatsApp. Nous préparons votre espace et vos premiers QR codes.', details: ['Démonstration sur votre téléphone avant de payer', 'Prêt sous 48 heures après le paiement'] },
    ],
  },
];

// Empilement de l'offre (section « L'offre ») : ce que chaque élément remplace chez le commerçant. Pas de prix inventé.
export const PILE_VALEUR = [
  ['QR codes modifiables (9 sortes)', 'Les menus et affiches à réimprimer à chaque changement de prix'],
  ['Pages mobiles, 7 modèles, 13 sortes de blocs', 'Un site internet à faire construire'],
  ['Page vitrine', 'Une page de présentation pour vos réseaux'],
  ['WhatsApp, appel, coupon en un geste', 'Les questions répétées au comptoir'],
  ['Carte de fidélité à tampons', 'Les cartes en carton qui se perdent'],
  ['Mes clients + messages WhatsApp prêts', 'Le cahier des numéros'],
  ['Avis des clients + avis Google', 'Les boîtes à idées oubliées'],
  ['Statistiques complètes et rapport', 'Deviner ce qui marche'],
  ['3 établissements et une équipe', 'Un outil par lieu, un mot de passe partagé'],
  ['Votre marque seule', 'La pub d’un autre sur votre page'],
];

export const BONUS = [
  { titre: 'Installation faite pour vous', texte: 'Votre espace, votre page et vos premiers QR codes préparés par l’équipe Agence Elite.', icone: 'fusee' },
  { titre: 'Démonstration avant de payer', texte: 'On vous montre QR Point sur votre propre téléphone. Vous décidez ensuite.', icone: 'telephone' },
  { titre: 'Modèle de votre métier', texte: 'Une page de départ déjà pensée pour votre activité : vous changez seulement vos textes et vos prix.', icone: 'editeur' },
];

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
  { q: '25 000 FCFA, c’est cher pour moi.', r: 'C’est moins de 70 FCFA par jour, pour toute l’année. Comparez avec ce que vous coûte une seule réimpression de vos menus ou affiches : utilisez le calculateur plus haut avec vos propres chiffres.' },
  { q: 'Mes clients scannent-ils vraiment ?', r: 'Tous les téléphones récents lisent un QR code avec l’appareil photo. Et vous n’avez pas à deviner : chaque scan est compté dans vos statistiques, jour par jour.' },
  { q: 'Et si le réseau est faible ?', r: 'Les pages sont légères et s’ouvrent vite, même avec peu de réseau. Le QR Wi-Fi, lui, marche sans internet.' },
  { q: 'Puis-je avoir plusieurs QR codes et plusieurs établissements ?', r: 'Oui : autant de QR codes qu’il vous faut (jusqu’à 2 000) et jusqu’à 3 établissements dans le même espace, avec une équipe.' },
  { q: 'Les données de mes clients sont-elles protégées ?', r: 'Oui. Nous ne gardons jamais la position GPS. Les avis sont sans nom ni numéro. Un client ne laisse son numéro que s’il le veut bien.' },
  { q: 'Puis-je enlever la mention « QR Point » de mes pages ?', r: 'Oui, c’est compris : une case dans les réglages, et vos clients ne voient plus que votre marque.' },
];

// Vidéo explicative (motion design, fournie par Agence Elite). Mettre le fichier dans public/qrpoint/ et son chemin
// ici (ex. '/qrpoint/qr-point.mp4') : le lecteur remplace l'animation d'attente. Vide = animation seule.
export const VIDEO_QRPOINT = { mp4: '', affiche: '' };

// Les résultats vendus (pas les fonctions) : ce que le commerçant obtient. Aucun chiffre inventé.
export const RESULTATS = [
  { id: 'commandes', icone: 'telephone', titre: 'Vos clients choisissent plus vite', texte: 'Le menu s’ouvre en un scan, avec les photos et les prix. Moins d’attente, plus de tables servies.', scene: 'menu' },
  { id: 'whatsapp', icone: 'message', titre: 'Plus de messages sur votre WhatsApp', texte: 'Un bouton « Commander sur WhatsApp » sur chaque page : le client vous écrit directement, même de chez lui.', scene: 'whatsapp' },
  { id: 'image', icone: 'etoile', titre: 'L’image d’une grande maison', texte: 'Votre logo, vos couleurs, une page propre : votre commerce paraît sérieux dès le premier scan.', scene: 'marque' },
  { id: 'retour', icone: 'contacts', titre: 'Des clients qui reviennent', texte: 'Carte de fidélité, coupons et avis : vous gardez le contact et vous leur donnez une raison de revenir.', scene: 'fidelite' },
  { id: 'prix', icone: 'billet', titre: 'Fini les menus à réimprimer', texte: 'Un prix change ? Vous le modifiez en une minute. Le QR code collé sur la table reste le même.', scene: 'prix' },
  { id: 'savoir', icone: 'graphique', titre: 'Vous savez ce qui marche', texte: 'Chaque scan est compté : quelle table, quel jour, quelle heure. Vous décidez avec des faits.', scene: 'stats' },
];
