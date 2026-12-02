# QR Point

Produit autonome d'Agence Elite : QR codes, pages mobiles, avis des clients et statistiques de scans, **pour tous
les métiers** (commerce, salon, hôtel, entreprise, église, restaurant…). Gratuit pour les établissements qui créent
leur espace.

## Où il s'ouvre
- `https://qr-point.agence-elite.fr` (à brancher plus tard, avec l'accord de Juste : domaine personnalisé du projet
  **Cloudflare Pages `agence-elite-saas`**, le même que `saas.agence-elite.fr` ; DNS dans Cloudflare). Pas le Worker
  `agence-elite-platform` (sa construction est rouge sur les branches et il ne porte pas la production).
  L'ancienne forme `qrpoint.` est aussi reconnue.
- Toute adresse de la plateforme suivie de `/qrpoint` (ex. aperçu de branche `…/qrpoint`). Choix fait dans
  `src/main.jsx` avec `estQrPoint()` (`src/qrpoint/marque.js`) ; ailleurs, la plateforme démarre comme avant.
- Un compte « QR Point seulement » qui se connecte sur `saas.agence-elite.fr` voit un écran « Ouvrir QR Point »
  (`src/qrpoint/VersQrPoint.jsx`). Ce n'est pas la protection : la base lui refuse déjà tout le reste.

## Logo et fichiers de marque (un seul endroit : `public/qr-point/`)
Tous tirés du logo officiel fourni par Juste (PNG transparent 2172×724), recadrés et réduits sans déformation :

| Fichier | Taille | Usage |
|---|---|---|
| `logo-qr-point.png` | 1200×345 | logo complet (connexion, grands écrans) |
| `logo-qr-point-480.png` | 480×138 | logo complet petit (menu, barre mobile) |
| `symbole-qr-point.png` | 512×460 | symbole seul (menu réduit) |
| `icone-64.png` | 64×64 | symbole minuscule (signature des pages clients) |
| `favicon.ico`, `favicon-16.png`, `favicon-32.png` | 16–48 | onglet du navigateur |
| `apple-touch-icon.png` | 180×180 | écran d'accueil iPhone (fond blanc) |
| `icone-192.png`, `icone-512.png`, `icone-512-masquable.png` | 192/512 | application installable (PWA) |
| `partage-1200x630.png` | 1200×630 | aperçu quand on partage le lien |
| `manifest.webmanifest` | — | application installable « QR Point » |

- Chemins et tailles déclarés une seule fois dans `LOGOS_QRPOINT` / `ICONES_QRPOINT` (`src/qrpoint/marque.js`).
- Composant `LogoQrPoint` (`src/qrpoint/Signature.jsx`) : `variante="horizontal" | "symbole"`, une hauteur, la largeur
  suit les proportions. Le « QR » du logo est couleur encre : toujours sur fond clair (pas de version sombre inventée).
- `appliquerTeteQrPoint()` change le titre de l'onglet, les icônes, le manifeste, la couleur du navigateur et les
  balises de partage quand QR Point est ouvert.

## Identité visuelle
Jetons dans `src/qrpoint/qrpoint.css` (sous `.qp-app, .qp-porte`, rien de global), couleurs prises dans le logo :
encre `#1c0b46`, violet `#5a17d0`, magenta `#a614e3`. Les écrans repris de la plateforme suivent grâce à ces jetons.
Menu latéral réductible (ordinateur, préférence gardée dans le navigateur), tiroir sur téléphone et tablette.
Les pages vues par les clients (`#/q`, `#/avis`, `#/menu`) gardent les couleurs de l'établissement ; seule une petite
signature « Fait avec QR Point · Agence Elite » apparaît en bas.

## Sécurité : tout est interdit sauf une liste blanche (dans la base)
- `solutions.liste_blanche = true` pour `qrpoint` ; droits permis dans `solution_permissions_autorisees` :
  `caisse.menu_qr` (QR codes, pages, statistiques, inscrits), `etablissement.lire`, `etablissement.modifier`
  (nom, logo, téléphone, couleur).
- `a_permission()` (le contrôle central utilisé par toutes les fonctions et règles RLS) refuse tout autre droit sur un
  établissement QR Point, quels que soient le rôle et les droits ajustés. Donc caisse, ventes, factures, devis, bons de
  livraison, clôtures, tickets Z, paiements, articles, stock, clients/fournisseurs, comptabilité, RH, équipe, modules :
  refusés, même par appel direct à l'API, et aussi depuis `saas.agence-elite.fr`.
- Avis : lisibles et marquables « lus » avec `caisse.menu_qr`, seulement sur QR Point (ailleurs, rien ne change).
- Personne ne peut modifier la liste blanche (lecture seule, écriture retirée à `anon` et `authenticated`).

## Corrections de l'audit pré-production (2026-11-30)
- **Limites de taille dans la base** (trigger `qrpoint_limiter_ecriture`, établissements QR Point seulement) : logo
  300 Ko au plus, ligne de fiche 450 Ko, établissement 8 Ko, paramètres 20 Ko, QR code et menu 10 Ko, événement 4 Ko
  (500 par jour), 3 points de vente au plus. Valable pour l'écran, l'API et les écritures directes. Profils de tous les
  comptes (`profils_limiter_taille`) : textes 120 caractères, photo 300 Ko, vérifiés seulement quand la valeur change.
- **Menu des articles et QR des tables** refusés par la base sur QR Point (et le type « Menu » n'est plus proposé).
- **Signature** « Fait avec QR Point » : seulement si `jeton_qrpoint(jeton)` répond vrai (établissement QR Point).
  Jamais sur les pages des clients Agence Elite (The Dream, Hôtel 2i…). Erreur ou doute = pas de signature.
- **E-mail de confirmation** : `emailRedirectTo` = la porte QR Point (`qr-point…/` ou `…/qrpoint`). L'adresse doit être
  permise dans Supabase › Authentication › URL Configuration (`https://*.agence-elite.fr/**` la couvre).
- **Aperçu WhatsApp et réseaux sociaux sans JavaScript** : fonctions Cloudflare Pages `functions/index.js` (« / ») et
  `functions/qrpoint.js` (« /qrpoint ») → `serveur/qrpoint/tete.js` remplace le titre, la description, l'image de
  partage (`/qr-point/partage-1200x630.png`), les icônes et le manifeste dans la page HTML, seulement pour QR Point.
  Toute autre adresse reçoit la page sans changement.

## Passage vers une offre Agence Elite
`qrpoint_passer_a_offre(etablissement, offre, formule, echeance, montant, note)` : **super admin seulement**.
Même compte, même établissement, mêmes QR codes, pages, avis, statistiques et inscrits. L'établissement prend la
solution de l'offre, la licence gratuite est terminée et la nouvelle posée par `attribuer_licence` (tracé dans
`licence_evenements`, motif « Passage QR Point → … »). Le verrou « solution non modifiable » ne s'ouvre que pendant
cette fonction, et seulement de QR Point vers une solution normale. Le client ne peut jamais le faire lui-même.

## Pages mobiles : bloc « Liste avec prix »
Tarifs, services ou menu écrit à la main (parties, lignes nom / prix en texte libre / détail), car le catalogue
d'articles n'est pas ouvert sur QR Point. Vérifié par `blocs_page_qr_verifies` (20 parties, 60 lignes par partie).
Sur QR Point, le bloc « Menu » (articles) n'est pas proposé ; ailleurs, les deux existent.

## Base (migration `20261130000100_qr_point.sql`, pas encore appliquée)
Solution `qrpoint`, offre `qrpoint-gratuit` (0 XAF, sans fin), `qrpoint_creer_espace(p jsonb)` (3 espaces au plus par
personne), liste blanche, `a_permission` restreint, passage vers une offre, avis, bloc « liste ». Rien ne change pour
les établissements existants. Base d'abord, site ensuite (le bloc « liste » a besoin de la migration).

## Comptes créés par Agence Elite (migration `20261130000200_qr_point_comptes.sql`, pas encore appliquée)
Plus d'inscription libre : seul le super admin crée les comptes QR Point depuis le CRM (« Comptes et accès », onglet
QR Point), avec un mot de passe provisoire à changer à la première connexion. Détail : [QR_POINT_COMPTES.md](QR_POINT_COMPTES.md).

## Page d'accueil publique (vitrine, 2026-11-30, branche `claude/qr-point-landing`)
- Un visiteur sans session qui ouvre QR Point arrive sur la vitrine (`src/qrpoint/vitrine/Vitrine.jsx`, chargée à part,
  jamais lors d'un scan `#/q/…`). Sections : parcours client, QR modifiable, fonctionnalités, créateur de pages,
  statistiques, avis, fidélisation, solutions par métier, tarifs, questions, appel final, pied de page.
- Ancres = routes (`#/fonctionnalites`, `#/createur`, `#/statistiques`, `#/solutions`, `#/tarifs`, `#/faq`) : un lien
  partagé ouvre la bonne section. Connexion : `#/connexion`. Routes privées sans session (`#/tableau`…) : connexion.
- **Pas d'inscription libre** : « Commencer gratuitement » et « Demander Premium » mènent à `#/demande-acces`
  (formulaire contrôlé qui prépare un e-mail vers contact@agence-elite.fr ; aucune écriture en base pour l'instant).
  Pages `#/contact`, `#/conditions`, `#/confidentialite`.
- Offres Free (0 FCFA) et Premium (5 000 FCFA/mois) décrites une seule fois dans `src/qrpoint/offres.js` ; chaque
  fonction a un état `disponible` ou `bientot` (toujours affiché « Bientôt »). Les chiffres des maquettes sont marqués
  « Données d'exemple ». Les QR dessinés sont de vrais QR (moteur `svgQr`) qui mènent à QR Point.
- La vitrine s'affiche sans attendre la base quand aucune session n'est gardée (`sessionProbable()`).
- CSS sous `.qpl` uniquement (test). Tests : `tests/qr_point_vitrine.test.jsx`.

## Tests
`tests/qr_point.test.js` (création, liste blanche, refus en appel direct, lecture des tables, escalade, isolation,
comptes classiques intacts, passage d'offre, verrou), `tests/qr_point_ecrans.test.js` (adresse, logos, bloc liste).
`tests/qr_point_limites.test.js` (limites de taille, menu et tables refusés, profils, clients classiques intacts,
signature par jeton, tables de gestion remplies et invisibles, balayage de toutes les fonctions de la base) et
`tests/qr_point_corrections.test.jsx` (signature, retour après l'e-mail, en-tête de partage serveur, type « Menu »).

## Page d'accueil en ligne et prix unique (2026-12-02)
Décision de Juste : **une seule offre, 25 000 FCFA pour 12 mois**, paiement annuel unique (espèces contre reçu ou
Mobile Money, rien en ligne), même prix pour tous les métiers, renouvellement 25 000 FCFA. Les offres Free (0 F) et
Premium (5 000 F/mois) de la PR #109 sont retirées ; le mot « Gratuit » est retiré de l'écran de connexion, de la
création d'établissement, des réglages et de l'aperçu de partage (`DESCRIPTION_QRPOINT`). Source unique du prix :
`src/qrpoint/offres.js`. La base garde l'offre technique `qrpoint-gratuit` (aucune migration) : l'encaissement et
l'échéance sont suivis par Agence Elite, et le compte est suspendu dans le CRM si le renouvellement n'est pas payé.
Page raccourcie (méthode « offre » : problème → solution, QR modifiable, offre empilée, réassurance, 6 questions) : environ 5 400 px au lieu de 12 000 sur ordinateur. Les sprints 1 à 8 (PR #110 à #117) sont repris ensuite dans la même offre (voir « Offre unique et version finale »).
## Statistiques avancées (sprint 2, migration 20261201000200, non appliquée)

- `qrpoint_statistiques(etab, p)` (lecture seule) : période (`jours` ou `debut`/`fin`), filtre `qr_code_id` / `campagne_id`.
  Renvoie total, visiteurs différents, période d'avant, jours, heures, jours de la semaine, appareils, 10 meilleurs QR.
  Avec Premium (ou hors QR Point) : pays, villes, sources, campagnes. Free : 30 jours au plus ; Premium : 366 jours.
- `qrpoint_historique_scans(etab, p)` : liste des scans (5 000 au plus), Premium seulement, sans identifiant de visiteur.
- Écran `src/qrpoint/Statistiques.jsx` (page « Statistiques » de QR Point). Tant que la base n'a pas la fonction, l'ancien
  écran s'affiche.
- Pays et ville ne sont connus que pour les scans passés par le lien court `/m/<jeton>`. Les QR imprimés aujourd'hui
  encodent `#/q/<jeton>` : décision à prendre pour faire encoder le lien court aux nouveaux QR de QR Point.

## Créateur de pages (sprint 3, sans migration)

- 7 modèles par métier (`src/qrpoint/modelesPages.js`), seulement avec les blocs existants : la base les accepte
  sans mise à jour (testé avec `enregistrer_page_qr`). Boutons WhatsApp / Appel ajoutés seulement si le téléphone de
  l'établissement est connu. Rappel à l'écran tant qu'il reste des textes « Exemple ». Modèles : QR Point seulement.
- Glisser-déposer (poignée ⠿) et copie d'un bloc dans `ConstructeurPageQr` (aussi pour les offres Agence Elite :
  ajout seulement, les flèches restent).
- Nouveaux blocs (galerie, vidéo, horaires, carte, FAQ, coupon) : pas encore faits (« Bientôt »).

## Lien court pour les nouveaux QR et mode code (sprint 4, migration 20261201000300, non appliquée)

- Sur `qr-point.agence-elite.fr`, un QR téléchargé ou imprimé contient `https://qr-point.agence-elite.fr/m/<jeton>`
  (`lienQrImprime`). Ailleurs (The Dream, aperçus `/qrpoint`), on garde `#/q/<jeton>`. Les anciens QR marchent toujours.
- Mode code (Premium) : table `pages_qr_code`, `enregistrer_code_page_qr`, `code_page_qr_refus` (refuse script,
  on…=, javascript:, iframe, form, meta, link, base, @import, expression). `page_qr_publique` est maintenant une
  enveloppe : l'ancienne fonction s'appelle `page_qr_publique_blocs` (corps inchangé) et la nouvelle ajoute `code`.
- Affichage : `src/public/SectionCode.jsx`, iframe `sandbox` sans `allow-scripts` + CSP `default-src 'none'`.

## Page vitrine (sprint 5, migration 20261201000400, non appliquée)

- `qrpoint_vitrines` (une par établissement), `enregistrer_vitrine_qrpoint`, `vitrine_qrpoint(adresse)` (anon, lecture).
- Adresse publique `#/p/<adresse>` (3 à 40 caractères, mots réservés refusés). QR Wi-Fi jamais montrés.
- Écrans : `src/qrpoint/MaVitrine.jsx` (menu « Ma page vitrine »), `src/public/VitrinePublique.jsx`. Offerte en Free.

## Avis malins et Mes clients (sprint 6, migration 20261201000500, non appliquée)

- `qrpoint_lien_avis_google(jeton)` (anon, lecture) : lien du QR « Avis Google » actif de l'établissement, seulement
  pour QR Point. Sur la page d'avis, après l'envoi, bouton « Laisser un avis sur Google » proposé à tout le monde,
  quelle que soit la note (corrigé le 2026-12-02 : règles de Google, pas de tri des avis). `laisser_suggestion` n'est pas modifiée.
- « Mes clients » (`src/qrpoint/Clients.jsx`, sans migration) : inscriptions regroupées par numéro ou e-mail, filtres,
  export CSV, message WhatsApp tout prêt envoyé à la main client par client (aucun envoi automatique).

## Carte de fidélité (sprint 7, migration 20261201000600, non appliquée)

- Tables `qrpoint_fidelite_reglages`, `qrpoint_cartes`, `qrpoint_cartes_journal` (séparées du module `fidelite_*`).
- `qrpoint_regler_fidelite`, `qrpoint_tamponner` (par l'équipe, 1 tampon par heure sauf « forcer »),
  `qrpoint_donner_recompense`, `carte_fidelite_qrpoint(jeton)` (anon : prénom et tampons, jamais le numéro).
- Premium sur QR Point ; offres Agence Elite : permis avec le droit QR. Écrans : `src/qrpoint/Fidelite.jsx`,
  `src/public/CarteFidelite.jsx` (`#/carte/<jeton>`).

## Sprint 8 : outils pour les entreprises (2026-12-01, aucune migration)

- **Comparer mes établissements** (`src/qrpoint/Comparaison.jsx`) : dans Statistiques, quand le compte a plus d'un
  établissement, un tableau met côte à côte scans, part du total, visiteurs différents, scans par jour, évolution et
  QR le plus scanné, sur la même période. Pas de nouvelle fonction en base : `qrpoint_statistiques` est appelée pour
  chaque établissement (la base vérifie le droit et la limite de l'offre de chacun). Le filtre QR code / campagne ne
  s'applique qu'à l'établissement ouvert.
- **Rapport imprimable** (Premium) : bouton « Imprimer le rapport (ou PDF) ». Le navigateur imprime ou enregistre en
  PDF ; pendant l'impression (`body.qp-impression-rapport`), le menu, les filtres et la liste des scans sont cachés et
  un en-tête (établissement, période, date) apparaît.
- Offre Premium : « Rapport des statistiques à imprimer ou en PDF » passe à « disponible ». « Plusieurs
  établissements et une équipe » reste « bientôt ».
- Tests : `tests/qr_point_business_ecran.test.jsx`.

## Offre unique et version finale (2026-12-02)
Demande de Juste : « tout ce qui est mentionné Bientôt, rends-le prêt et mets en ligne la version finale ».
- Les sprints 1 à 8 (PR #110 à #117) sont repris dans la PR de la page d'accueil, avec le prix unique.
- Migration `20261201000150_qr_point_marque.sql` : table `qrpoint_marque`, `qrpoint_regler_signature` (droit QR,
  QR Point seulement), `qrpoint_signature_visible` ; `jeton_qrpoint`, `vitrine_qrpoint` et `carte_fidelite_qrpoint`
  suivent le réglage. Écran : Réglages › « Votre marque seule ».
- Migration `20261202000100_qr_point_version_finale.sql` :
  1. offre unique : toutes les fonctions `qrpoint_fonctions` passent à `plan_min = 'free'`, `etat = 'disponible'` ;
     l'offre `free` s'appelle « QR Point » (limites 2 000 QR codes, 200 campagnes). Le verrou par fonction reste
     (`qrpoint_permise_de`) si une fonction devait un jour être réservée ; les tests le vérifient.
  2. équipe : `membres.lire` et `membres.gerer` ajoutés à la liste blanche QR Point, module socle `membres` proposé
     et allumé pour les établissements QR Point. Écran `src/qrpoint/Equipe.jsx` (menu « Équipe ») : identifiant +
     mot de passe provisoire (`creer_membre_sans_email`), rôles gérant / responsable, couper ou rouvrir l'accès.
  3. blocs de page : `blocs_page_qr_verifies` renommée `blocs_page_qr_verifies_base` (inchangée, toujours utilisée
     pour les anciens blocs) et nouvelle `blocs_page_qr_verifies` qui ajoute galerie (6 photos réduites en data:,
     150 000 caractères chacune), vidéo (lien https, aperçu YouTube, jamais d'iframe : la CSP les refuse),
     horaires, adresse et carte (lien Google Maps ou recherche sur l'adresse), questions, coupon.
- Avis Google : le bouton est proposé à tout le monde après l'envoi, quelle que soit la note (plus de tri).
- Tests : `tests/qr_point_version_finale.test.js` (base) et `tests/qr_point_version_finale_ecran.test.jsx`.

## Inscription des commerces, suivi des paiements et accueil « résultats » (2026-12-02)
- **#/inscription** (page à part, sans compte) : fiche du commerce + dépôt du menu (photos ou PDF ≤ 5 Mo), du logo et de
  6 photos au plus (12 fichiers). Numéro de dossier `QP-XXXXXX`. Rien n'est activé automatiquement.
- **Admin** : saas.agence-elite.fr/#/editeur/qrpoint (super admin). Onglet « Inscriptions » : fichiers, statut (reçue,
  en préparation, aperçu envoyé, payée, active, refusée), note interne. Onglet « Clients et paiements » : enregistrer un
  paiement (numéro `QP-AAAA-NNNN`), reçu `AE-REC-…` et facture payée `AE-FAC-…` imprimables en PDF, message WhatsApp,
  échéance des 12 mois, clients à renouveler (30 jours) et expirés. Un paiement s'annule (motif), ne se supprime pas.
- Base : migration `20261202000200_qr_point_inscriptions.sql` (tables fermées à anon et aux clients ; seules
  `qrpoint_inscrire` et `qrpoint_inscription_fichier` sont ouvertes à anon, avec anti-abus).
- Accueil : résultats d'abord (section « Ce que vous obtenez »), emplacement vidéo (mettre le fichier dans
  `public/qrpoint/` et son chemin dans `VIDEO_QRPOINT`, contenu.js), garantie « vous voyez votre page avant de payer ».
