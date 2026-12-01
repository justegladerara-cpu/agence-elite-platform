QR POINT — DOCUMENTATION GÉNÉRALE DU PRODUIT
=============================================
Mise à jour : 2026-12-01 (branche claude/qr-point-sprint8). Ce fichier décrit le produit et son architecture.
L'état du travail en cours, les PR et la reprise sont dans brain.txt (même dossier).
Docs du dépôt à lire aussi : CLAUDE.md, docs/QR_POINT.md (détail sprint par sprint), docs/HANDOFF_CLAUDE_CODE.md,
docs/DEPLOIEMENT.md, docs/SOP/README.md.


A. PRÉSENTATION
---------------
Nom : QR Point (édité par Agence Elite).
Ce que c'est : un service en ligne pour créer et gérer des QR codes « dynamiques » (on peut changer la destination
après impression), voir qui les scanne, et donner au client final une page mobile (menu, liens, avis, inscription,
carte de fidélité).
Problème résolu : un commerçant imprime un QR une fois et peut ensuite changer ce qu'il ouvre, savoir s'il est
scanné, récolter avis et contacts, fidéliser — sans développeur.
Public cible : commerces, restaurants, bars, hôtels, salons, d'abord en Afrique centrale (Congo-Brazzaville, FCFA),
interface en français très simple. Vision : SaaS international.
Positionnement : alternative simple à Taap.it / QR Code Generator, adaptée au marché local (WhatsApp, FCFA).
Modèle économique (décidé par Juste) : deux offres seulement, Free et Premium (voir C).
Objectif long terme : QR Point autonome à grande échelle, tout en restant dans la plateforme Agence Elite.

QR Point n'est PAS une application séparée : c'est une « solution » (id 'qrpoint') de la plateforme multi-client
Agence Elite (Client -> Établissement -> modules). Il partage la base Supabase de production avec les autres
solutions (Commerce/caisse : The Dream, Hôtel 2i…) et avec le projet STP2i (objets stp2i_*).


B. FONCTIONS DU PRODUIT
-----------------------
Légende : [EN LIGNE] = en production (vérifié le 2026-11-30) ; [CODÉ] = codé et testé sur les branches
claude/qr-point-*, PAS en production (PR non fusionnées, migrations non appliquées) ; [BIENTÔT] = pas fait,
affiché « Bientôt » dans les offres.

- Création et gestion de QR codes (lien, WhatsApp, Wi-Fi, menu, avis, page mobile…) ............ [EN LIGNE]
- QR dynamiques : la cible se change sans réimprimer (page #/q/<jeton>, le scan est compté) ...... [EN LIGNE]
- Style des QR (couleurs, logo), téléchargement, impression .................................. [EN LIGNE]
- Pages mobiles avec blocs (créateur de pages) ............................................... [EN LIGNE]
- Avis clients (#/avis/<jeton>) et inscription de contacts depuis les pages ................... [EN LIGNE]
- Comptes QR Point créés uniquement par le super admin du CRM (pas d'inscription libre) ........ [EN LIGNE]
- Page d'accueil publique de QR Point (offres, demande d'accès, pages légales) ................. [CODÉ] PR #109
- Offres Free/Premium, limite de QR configurable, demandes d'accès en base ..................... [CODÉ] sprint 1
- Campagnes (ranger les QR, couleur), favoris, recherche ...................................... [CODÉ] sprint 1
- Lien court /m/<jeton> (Cloudflare Function) avec pays/ville/source du scan ................... [CODÉ] sprint 1
- Statistiques : période, visiteurs uniques, comparaison, heures, jours, appareils, top QR ...... [CODÉ] sprint 2
  Premium : pays, villes, sources, campagnes, 1 an d'historique, export CSV
- Créateur de pages : 7 modèles par métier, glisser-déposer, copier un bloc ................... [CODÉ] sprint 3
- Nouveaux QR QR Point imprimés avec le lien court /m/ (seulement sur l'hôte qr-point.*) ........ [CODÉ] sprint 4
- Mode code HTML/CSS dans un cadre isolé sans JavaScript (Premium) ............................ [CODÉ] sprint 4
- Page vitrine publique #/p/<adresse> (présentation, contacts, liens, QR choisis) ............... [CODÉ] sprint 5
- Lien vers avis Google + écran « Mes clients » (contacts regroupés, message WhatsApp prêt) ..... [CODÉ] sprint 6
  ATTENTION : non conforme aux règles Google en l'état, voir brain.txt §F (P0).
- Carte de fidélité à tampons #/carte/<jeton> (Premium) ....................................... [CODÉ] sprint 7
- Comparer ses établissements (dans Statistiques) ............................................. [CODÉ] sprint 8
- Rapport des statistiques à imprimer / PDF (Premium) ......................................... [CODÉ] sprint 8
- Multi-établissements : un compte QR Point peut en avoir jusqu'à 3 (sélecteur dans le menu) .... [EN LIGNE]
- Nouveaux blocs (galerie, vidéo, horaires, carte, FAQ, coupon) .............................. [BIENTÔT]
- « Sans la signature QR Point », « Plusieurs établissements et une équipe » (Premium) .......... [BIENTÔT]
- Onglet CRM pour lire les demandes d'accès (autre dépôt agence-elite-crm) ..................... [BIENTÔT]
- Paiement réel ............................................................................... [NON, interdit sans Juste]
- Dossiers de QR : il n'y a pas de dossiers ; le rangement se fait par campagnes et favoris.


C. TARIFICATION PRÉVUE
----------------------
  Offre     Prix              Limite
  Free      0 FCFA            100 QR codes
  Premium   5 000 FCFA/mois   2 000 QR codes
Prix et formule à deux offres : décision de Juste. Les limites 100/2000 sont un choix technique anti-abus (pas encore
confirmé par Juste) et restent configurables en base (table qrpoint_plans), sans toucher au code.
Liste des fonctions par offre : src/qrpoint/offres.js (chaque ligne 'disponible' ou 'bientot').
Aucun paiement réel ne doit être activé sans validation de Juste. Un Premium expiré redevient Free ; il ne bloque
jamais un QR déjà imprimé.


D. ARCHITECTURE TECHNIQUE (constatée dans le code)
--------------------------------------------------
Frontend : React 19 + Vite 7, routage par hash (#/...). Entrée src/main.jsx -> src/App.jsx.
  QR Point : src/qrpoint/QrPointApp.jsx (menu, pages, routes publiques #/p/ et #/carte/), écrans dans src/qrpoint/,
  page d'accueil publique dans src/qrpoint/vitrine/, pages clients publiques dans src/public/ (QrPublic, AvisPublic,
  MenuPublic, VitrinePublique, CarteFidelite, SectionCode). Écrans QR partagés avec la caisse : src/modules/caisse/
  (QrCodes.jsx, ConstructeurPageQr.jsx, PagesMobiles…). Noyau : src/noyau/ (espace.jsx, qrContenus.js, pageQr.js).
Backend : Supabase (Postgres + Auth + RLS), aucune API maison sauf les Cloudflare Functions ci-dessous.
  Logique métier en fonctions SQL « security definer » appelées en RPC.
  Helpers de droits : a_permission, exiger_permission, lecture_autorisee, solution_restreinte,
  qrpoint_permise_de(etab, fonction), qrpoint_limite_de, numero_qr, date_locale.
  Règle Premium : not solution_restreinte(etab) or qrpoint_permise_de(etab, '<fonction>') (les offres Agence Elite
  hors QR Point gardent tout).
Base : projet Supabase de production xrlfedosaqtffraadmgk (partagé avec STP2i). Migrations : supabase/migrations/.
  Tables QR existantes (en ligne) : qr_codes, qr_scans, pages_qr, + tables des migrations 20261130000100/200.
  Tables ajoutées par les sprints (pas en ligne) : qrpoint_plans, qrpoint_fonctions, qrpoint_abonnements,
  qrpoint_abonnements_journal, qrpoint_demandes, qr_campagnes, pages_qr_code, qrpoint_vitrines,
  qrpoint_fidelite_reglages, qrpoint_cartes, qrpoint_cartes_journal ; colonnes qr_codes.campagne_id/favori,
  qr_scans.pays/ville/source. Détail par migration : brain.txt §E.
  RPC publiques (anon) ajoutées : qrpoint_demander_acces, qr_redirection, vitrine_qrpoint, qrpoint_lien_avis_google,
  carte_fidelite_qrpoint. Liste attendue des fonctions anon : tests/audit_offensif.test.js.
Auth : Supabase Auth. Comptes QR Point créés par le CRM super admin (pas d'inscription libre).
Storage : logos (Supabase Storage déjà utilisé par la plateforme) ; aucun nouveau bucket créé par les sprints.
Hébergement : Cloudflare.
  - Projet Pages « agence-elite-saas » : construit main -> https://saas.agence-elite.fr ; chaque branche a un
    aperçu https://<branche>.agence-elite-saas.pages.dev (ex. claude-qr-point-sprint8.agence-elite-saas.pages.dev).
  - QR Point en ligne : https://qr-point.agence-elite.fr (même build, hôte reconnu par serveur/qrpoint/).
  - Cloudflare Functions (dossier functions/) : qrpoint.js (en-tête /qrpoint), m/[jeton].js (lien court, sprint 1),
    mcp/, api/.
  - Worker « agence-elite-platform » (wrangler.jsonc) : son build « Workers Builds » échoue sur toute branche autre
    que main ; c'est connu et sans lien avec QR Point.
GitHub : dépôt justegladerara-cpu/agence-elite-platform (PUBLIC). CI : workflow « tests » (vitest) et
  « reconstruction-supabase » ; écriture en production seulement par le workflow protégé « Déploiement de la base ».
Tests : Vitest + PGlite (base Postgres en mémoire, tests/helpers/db.js : creerBase, commeRole), jsdom pour les
  écrans, Playwright pour les parcours (scripts/parcours_navigateur.cjs). 23 fichiers tests/qr_point*.
Commandes : npm ci · npm test · npm run build · npm run build:demo (démo locale avec données fictives).
Dépendances clés : react, react-dom, @supabase/supabase-js, qrcode-generator, jsqr ; dev : vite, vitest,
  @electric-sql/pglite, jsdom, playwright, supabase CLI.


E. SÉCURITÉ ET CONTRAINTES
--------------------------
- Isolation des clients : chaque table porte etablissement_id ; lecture par RLS via lecture_autorisee(etab, droit) ;
  écritures uniquement par fonctions security definer qui appellent exiger_permission (droit 'caisse.menu_qr' pour
  QR). Les tables QR Point refusent insert/update/delete direct à authenticated et tout accès à anon.
- Triggers communs : verrouiller_etablissement_id (on ne change pas d'établissement), refuser_suppression.
- Ne jamais désactiver RLS, ne jamais exposer la clé service_role, ne jamais modifier Auth globalement.
- Pages publiques : lecture seule par RPC anon qui ne renvoient que le nécessaire ; QR Wi-Fi jamais montrés en
  public (mot de passe) ; aucune IP ni position GPS stockée ; un même téléphone compté une fois par 30 min.
- Abus : limite de QR par offre ; demandes d'accès avec empreinte anti-répétition ; tampons de fidélité limités à 1
  par heure (sauf forcer par le personnel) ; adresses de vitrine réservées (admin, police, banque…).
- Mode code : la base refuse script/iframe/form/meta/link/base/on…=/javascript:/@import/expression ; le site
  l'affiche dans un iframe sandbox SANS allow-scripts avec une Content-Security-Policy stricte.
- Autres modules : The Dream, Hôtel 2i et STP2i ne doivent jamais être cassés. Changements additifs seulement.
  page_qr_publique a été renommée page_qr_publique_blocs et enveloppée (migration 300) : résultat identique pour
  une page sans code. Les QR déjà imprimés (#/q, #/avis, #/menu) doivent toujours marcher.


F. VISION ET ROADMAP
--------------------
Fait dans le code (à mettre en ligne) : sprints 1 à 8 (voir B).
Ensuite : conformité avis Google (P0), nouveaux blocs de page, Premium sans signature, équipe multi-utilisateur,
onglet CRM des demandes, paiement (après décision de Juste), domaine/branding international.
