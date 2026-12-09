# Journal de Claude (manager / architecte)

## 2026-12-09 — Mes documents (PDF remis au client)
- Demande de Juste : un endroit où The Dream voit et télécharge ses PDF (reçus, factures…) ; seul Juste (super admin) ajoute.
- Constaté en production (lecture seule, workflow « Vérifier un établissement ») : The Dream = 1 gérant (patrondream) + employés ; base au niveau de `main` (dernière migration 20261202000200).
- Migration `20261209150000_mes_documents.sql`, écran `src/modules/etablissement/MesDocuments.jsx`, coffre `documents-clients`, doc `docs/MES_DOCUMENTS.md`.

## 2026-10-13 — Dream : une seule caisse, alerte ticket Z, serveurs, Encaisser sur tablette
- Demande de Juste (fil « caissières du Dream ») : caissières après minuit, une seule caisse ouverte, rien chez une autre caissière, suivi en direct, alerte Z non tiré, serveurs choisis à la commande, bouton Encaisser peu visible sur tablette. Réponses : une caisse physique, ouvert 24 h/24, serveur facultatif.
- Constaté en production (lecture seule) : 1 point de vente, fermeture automatique déjà « jamais », une caisse ouverte depuis le 12/10 02:51 UTC sans ticket Z.
- Migration `20261013100133_caisse_unique_serveurs.sql`, écrans Caisse (barre Encaisser, serveur, caisse occupée, factures transmises), Clôture (fermer sans compter, factures sur le Z), Tableau de bord (direct, alerte, serveurs). SOP 83.
- Vérifié : tests dédiés, suite complète, builds, parcours navigateur (dont tablette 768×1024, 1280×800, 1024×700).

## 2026-10-10 — Elite Partners (réseau de partenaires, clés de licence, commissions)
- Demande de Juste (fil « Système d'affiliation ») : affiliés avec leurs licences, liens et espace de connexion ; clés d'activation générées par le super admin (ex. essai 1 mois après installation payée) ; commissions façon MLM : 20 % / 5 % / 2 %, rangs, pas de prime sur l'installation ; nom « Elite Partners ».
- Migration `20261010000123_elite_partners.sql` (9 tables, RLS lecture équipe Agence Elite, écriture par RPC, journal), écran `#/editeur/partenaires`, espace `#/partenaire`, activation `#/activer`, page prospect `#/partenaire/demande/CODE`, garde par ordinateur.
- Vérifié : `npm test` 82 fichiers (dont 18 tests Elite Partners), builds, `parcours_navigateur`, parcours Elite Partners dans Chromium (super admin → partenaire → clés → activation → espace partenaire, bureau et téléphone).

## 2026-10-10 — Publication automatique des sites clients
- Demande de Juste : tout faire sans action de sa part. Aucun accès direct à Cloudflare depuis la session (API bloquée, connecteur sans publication).
- `wrangler.jsonc` : `build.command` → `scripts/publier_sites_clients.mjs`, qui publie `sites-clients/*` avec le jeton de Workers Builds (main uniquement), sans jamais faire échouer la plateforme.
- Vérifié en local : sans Workers Builds → ignoré ; branche ≠ main → ignoré ; échec simulé → « ÉCHEC », sortie 0 ; `wrangler deploy --dry-run` lance bien le script.

## 2026-10-09 — Sites clients rangés dans ce dépôt
- Demande de Juste : les sites clients vivent dans le dépôt de la plateforme. Express Congo déplacé de `agenceelite` vers `sites-clients/express-congo` (146 fichiers suivis, identiques).
- `vitest.config.js` exclut `sites-clients/**` ; workflow `.github/workflows/express-congo.yml` (vérifications + publication si secret `CLOUDFLARE_API_TOKEN`).
- Vérifié : plateforme 53 fichiers / 500 tests, build OK ; Express Congo 34 tests, 15 parcours navigateur, build Cloudflare OK.
- Reste : Worker `express-congo` à créer sur Cloudflare (import de ce dépôt, racine `sites-clients/express-congo`) ou secret `CLOUDFLARE_API_TOKEN` dans ce dépôt.

## 2026-10-09 — Améliorations maximales, lot 1 « Confort transversal » (branche `claude/confort-transversal`)
- Mission de Juste : inventaire, catalogue de propositions, 10 modules et 10 intégrations (plan `docs/AMELIORATIONS/`).
- Lot 1 : recherche universelle Ctrl+K (écrans, créations, données via `recherche_universelle`, migration `20261010000101`, security invoker), bouton « + » de création rapide, raccourcis clavier, thème sombre / contraste / texte / gros boutons par appareil, export CSV et impression de toute liste `DataTable`, export des ventes, application installable (manifeste + icônes), écrans chargés à la demande (fichier principal 897 ko → 433 ko).
- Numérotation `20261010000101+` : la PR #11 (Immobilier) occupe déjà `20261010000001`.
- Vérifié : `npm test` 494/494, `npm run build`, `npm run build:demo`, `parcours_navigateur` et `parcours_restaurant` sur le build du lot (aucune erreur console).
- Audit de l'historique Git devenu public : aucun secret à révoquer ; données clients visibles signalées à Juste.

## 2026-10-09 — Sites clients rattachés : Express Congo géré depuis le Super Admin
- Demande de Juste : mettre Express Congo en ligne et le rattacher à la plateforme pour gérer accès et réglages depuis le compte super admin.
- Menu « Sites clients » (`#/editeur/sites`, super admin seulement) : état, comptes et rôles (création par lien d'activation, rôle, désactivation, lien de mot de passe, fermeture des sessions), démo publique, journal, « Ouvrir la gestion » (lien 60 s).
- Aucun secret ni migration : le site vérifie le jeton de session avec `est_super_admin()` (clé publishable). `api.jeton()` ajouté au client Supabase ; CSP `connect-src` complétée. Doc : `docs/SITES_CLIENTS.md`.
- Vérifié : `npm test` (51 fichiers, 490 tests), `npm run build`, rendu de l'écran avec un faux site (1440 et 390 px, aucune erreur).
- Reste à Juste : publier le Worker `express-congo` sur Cloudflare (voir le README du site) ; tant qu'il n'est pas en ligne, l'écran affiche « Le site ne répond pas ».

## 2026-10-08 — Adresses web des clients (super admin) et connecteur IA
- Demande de Juste : créer facilement des adresses comme thedream.agence-elite.fr depuis le compte super admin, et via l'IA (« Les deux »).
- Page `#/editeur/adresses` (menu « Adresses web », super admin seulement) + action « Créer son adresse web » sur chaque établissement.
- Fonctions Cloudflare Pages : `functions/api/adresses.js` (contrôle `est_super_admin()`), `functions/mcp.js` et `functions/mcp/[[chemin]].js` (connecteur copié dans `serveur/connecteur/`).
- Aucune migration. Correctif de la PR #8 (`lotEnCours` / `lotErreur` dans Articles) repris pour que la CI passe ; sans effet une fois la PR #8 fusionnée.
- Vérifié : `npm test` (tous verts), `npm run build`, `npm run build:demo`, parcours navigateur (aucune erreur console). L'API Cloudflare n'est testée qu'avec une fausse API.
- Reste à Juste : réglages uniques de `docs/DEPLOIEMENT.md` §E (CNAME `*` chez LWS, jeton Cloudflare, 2 secrets, redirection Supabase).

## 2026-10-08 — Finalisation de la PR #4 « The Dream en service » (nouvelle session Claude Code)
- PR #4 fusionnée par Juste (ChatGPT) : `c8b40dc`. Pas de seconde fusion, aucune migration réappliquée, aucune écriture SQL directe.
- Vérifié : résultat de fusion testé en local avant la fusion (465/465, `build`, `build:demo`, parcours Chromium général et Restaurant : tablette et téléphone compris, aucune erreur console).
- CI `main` verte (37725059744) ; Cloudflare Pages + Workers `success` sur `c8b40dc` (37726081940) ; base « up to date » en simulation (37725217791) ; pilote 76/76 + site 7/7 sur saas.agence-elite.fr (37726084336) ; The Dream en lecture seule inchangé (37725544471).
- Constaté : le pilote ne couvre pas le Restaurant ; The Dream reste en solution `commerce` sans Salle ni Cuisine ; catalogue non importé.
- Reste à Juste : décision Salle / Cuisine pour The Dream, accord pour le dry-run puis l'import du catalogue.

## 2026-10-02 — Mission 7 phases (audit, éditeur, équipe, licences, production, pilote, processus)
- 5a21247 : audit offensif, 9 défauts corrigés (TRUNCATE, triggers, séquences, NaN, annulation après clôture, etc.), 30 tests.
- 399f1c2, 619d8c0 : licences (essai 30 jours, mensuel, annuel, acquisition, suspension, grâce 7 jours), invitations et équipe avec garde-fous, mode support compatible Supabase, espace Agence Elite, import d'articles, mise en service, durcissements.
- e5fd86a : préparation production (garde Supabase hébergé, workflows de déploiement et de sauvegarde, `docs/PRODUCTION.md`).
- Pilote fictif à deux établissements et documents de processus client.
- Vérifié : tests complets, build, parcours navigateur éditeur → client → licence → responsable → caissier → mise en service → support.
- Reste à Juste : créer le projet Supabase dédié (coût ou place gratuite), le projet Cloudflare Pages et les secrets ; saisir les prix des offres.
- Notés, non bloquants : `ouvrir_caisse` sans point de vente actif choisit la caisse principale même désactivée ; le rôle client `lecteur` a la même lecture que `dirigeant`.

## 2026-10-02 — Solution Commerce développée directement (Codex en pause)
- b454990 : correctifs de sécurité du socle (invitation sans email, client suspendu, portée `clients_lecture`, sessions support, membres).
- 3133b71 : base Commerce (9 modules, 21 permissions, 10 tables, 19 RPC, immuabilité, audit, tableau de bord) et 21 tests de parcours et d'isolation.
- 956deee : moteur local PGlite dans le navigateur et démo fictive.
- 6298d08 : écrans (caisse, ventes, reçus, articles, stock, Z, contacts, dépenses, tableau de bord, paramètres).
- Vérifié : `npm test` 81/81, `npm run build`, parcours complet dans Chromium (article → vente → reçu → annulation → stock rétabli → Z → dépense → tableau de bord, mobile compris), aucune erreur console.
- Bug trouvé au parcours : ouvrir un formulaire avant la fin du chargement plantait l'écran. Corrigé, et chaque écran a désormais une garde d'erreur.
- Reste : aperçu en ligne et Supabase hébergé (décision et action de Juste).

## 2026-10-02 — Audit du Lot 1 rendu par Codex (commit 3d453b2)
- `npm ci`, `npm test` (43/43), `npm run build` : OK. CI verte, y compris la reconstruction avec la CLI Supabase.
- Tests ciblés écrits par Claude : 3 défauts confirmés.
  - Un compte sans email peut accepter n'importe quelle invitation.
  - Un client suspendu reste modifiable.
  - `clients_lecture` : bug de portée, un membre ne voit pas son client.
- Autres écarts relevés :
  - l'acteur des événements peut être usurpé ;
  - il manque l'ouverture et la fermeture des sessions support ;
  - le super admin lit des données hors du mode support ;
  - un gérant peut ajouter un membre sans invitation ;
  - `permissions_ajustees` n'est pas typé ;
  - le CSS est minifié ;
  - les tâches 002 à 007 sont dans un seul commit.
- Tâche corrective L1-C envoyée dans la PR n°1. Lot 1 non validé.

## 2026-10-01 — Démarrage du Lot 1
- Dépôt initialisé avec la documentation de référence (architecture validée, glossaire, modèle de données, sécurité, décisions, plan du Lot 1) et les règles `AGENTS.md`.
- Choix de test : PGlite et un shim Supabase. J'ai vérifié que PGlite gère les rôles, la RLS, `SET LOCAL ROLE` et les claims JWT via `set_config`, ce qui permet de tester sans Docker.
- Tâche 001 confiée à Codex : fondations et modèle de données.
- Contraintes rappelées : pas de CRM, pas de production Kangourou, pas d'Elite Hôtel, pas de Supabase distant, pas de module métier.

## 2026-10-05 — Tâche 009 : The Dream en service (catalogue relu sur photos, catégories, serveurs)
- Diagnostic : `importer_catalogue` absente en production car `20261003000017` n'a jamais été déployée (dernier déploiement de la base sur 1179483).
- Migration `20261005000001_restaurant_service_categories.sql` : catégories administrables, disponibilité, affectations serveur ↔ table historisées, transferts motivés, statistiques par serveur, tableau de salle enrichi, import v2 dédoublonné.
- Catalogue relu sur les 6 photos agrandies : 228 lignes, 218 vendables, 10 à confirmer, 20 variantes, 29 catégories ; 16 prix de spiritueux corrigés, divergences avec la transcription du propriétaire documentées (photo retenue).
- Écrans Salle (filtres, Mes tables, affectation, service en cours), Serveurs, commande (transfert, épuisé, barre mobile), Articles (Catégories, sélection multiple, rapport d'import).
- Commandes : `npm test` (voir rapport de la PR), `npm run build`, `npm run build:demo`, `node scripts/parcours_navigateur.cjs` et `node scripts/parcours_restaurant.cjs` avec Chromium local (verts, aucune erreur console).
- Non fait faute d'accès : application en production, vérification de The Dream et de `patrondream`, import réel (procédure prête, voir HANDOFF).

## 2026-10-09 — Mission « Améliorations maximales » terminée
- Lots 1 à 12 fusionnés (PR #12, #14 à #24) ; migrations 101 à 110 appliquées par « Déploiement de la base » (sauvegarde vérifiée, simulation, application) avant chaque fusion.
- Lot 11 Comptabilité (M01) et lot 12 Marketing (M03) en Bêta ; 568 tests verts ; parcours navigateur sans erreur console.
- Pilote en production vert sur `a9a1736` (run 37989650607). Rapport : `docs/AMELIORATIONS/RAPPORT_FINAL.md`.
- Demande des 150 fonctions classée (`docs/AMELIORATIONS/DEMANDE_150_2026-10-09.md`) ; construction par lots A à H ensuite.
