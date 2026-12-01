# Sites clients rattachés

Un **site client** est une application réalisée par Agence Elite pour un client et hébergée **à part** (son propre
Worker Cloudflare, sa propre base). Exemple : **Express Congo** (fret France → Congo : site public, devis, suivi,
logiciel de gestion des agences), code dans **ce dépôt**, dossier `sites-clients/express-congo`.

Les sites clients sont rangés dans `sites-clients/<site>/` : chacun a son `package.json`, ses tests et son propre
Worker Cloudflare. Ils sont exclus des tests de la plateforme (`vitest.config.js`) et vérifiés par leur propre
workflow (`.github/workflows/<site>.yml`). Le build de la plateforme ne les touche pas.

## Ce que fait le Super Admin (menu « Sites clients », `#/editeur/sites`)

- État du site : comptes, sessions ouvertes, expéditions, devis, moyens de paiement, démo publique, dernière activité.
- **Comptes et rôles** : créer un compte (rôle + agence) → un lien d'activation à transmettre (72 h, usage unique ;
  la personne choisit son mot de passe, le Super Admin ne le connaît jamais) ; changer le rôle ou l'agence ;
  désactiver / réactiver (accès coupé immédiatement) ; créer un lien de nouveau mot de passe ; fermer les sessions.
- **Accès** : ouvrir ou fermer la démonstration publique (comptes fictifs dont le mot de passe est affiché).
- **Journal** : 60 dernières actions du site, sans contenu personnel. Les actions faites depuis la plateforme
  apparaissent comme « adresse (plateforme) ».
- **Ouvrir la gestion** : ouvre le logiciel du site, connecté en administrateur, avec un lien valable 60 secondes.

Réservé au rôle `super_admin` (le menu est masqué aux autres, et le site refuse de toute façon).

## Sécurité : aucun secret partagé

1. L'écran appelle `https://<site>/api/plateforme/<chemin>/` depuis le navigateur avec le **jeton de session
   Supabase** de la personne connectée (`api.jeton()`).
2. Le site n'accepte que les origines de la plateforme (`saas.agence-elite.fr`, `*.agence-elite.fr`,
   `agence-elite-saas.pages.dev`, `agence-elite-platform.justegladerara.workers.dev`).
3. Le site appelle la fonction **`est_super_admin()`** de la base de production avec ce jeton et la clé
   *publishable* (publique) : seule la base décide. Aucune clé `service_role`, aucune migration, aucun secret.
4. La CSP de la plateforme (`public/_headers`, `connect-src`) autorise l'adresse du site ; un test le vérifie.

## Ajouter un site

1. Le site expose `/api/plateforme/{etat,comptes,journal,acces,session}/` avec le contrôle ci-dessus
   (modèle : `sites-clients/express-congo/src/server/platform.ts`).
2. Ajouter l'entrée dans `src/noyau/sites.js` et son adresse dans `connect-src` de `public/_headers`.
3. `npm test` (test `tests/sites_clients.test.jsx`), `npm run build`.

## Publication automatique

Les sites clients sont publiés **par la publication Cloudflare de la plateforme** : `wrangler.jsonc` (champ
`build.command`) lance `scripts/publier_sites_clients.mjs` juste avant de publier la plateforme. Dans Cloudflare
Workers Builds, sur `main`, avec le jeton fourni par Cloudflare, le script fait pour chaque `sites-clients/<site>/`
qui a un script `cf:deploy` : `npm ci` puis `npm run cf:deploy` (Worker du même nom que dans son `wrangler.jsonc`).

- Ailleurs (poste local, CI GitHub, Cloudflare Pages, autres branches) : rien.
- Une erreur d'un site est affichée dans le journal de build (`[sites-clients] … ÉCHEC`) et **ne bloque jamais**
  la plateforme.
- Vérifier : le connecteur Cloudflare (`workers_get_worker_code express-congo`) ne doit plus montrer « Hello world ».
- Coût : quelques minutes de plus sur chaque build de la plateforme.

## Elite Emploi (`sites-clients/elite-emploi`, emploi.agence-elite.fr)

Plateforme de recrutement d'Agence Elite : site public des offres, espace candidat (profil, CV, candidatures, tests
chronométrés, entretiens, alertes), espace entreprise (offres, suivi des candidatures en colonnes, fiche candidat avec
score d'adéquation, notes, évaluations, entretiens, studio de tests, talents et viviers, équipe) et administration
(comptes, vérification des entreprises, validation des offres, journal d'audit, paramètres).

- Technique : un Worker Cloudflare (`src/worker`, API) + le site React (`src/client`), base **D1** `elite-emploi`,
  fichiers (CV, logos) dans le KV `elite-emploi-fichiers`. Aucun lien avec la base Supabase de la plateforme.
- Base : `migrations/*.sql`, appliquées par `deploiement/publier.mjs` à chaque publication (jamais de suppression ;
  une migration publiée ne se modifie plus, on en ajoute une).
- Publication : fusion sur `main` → workflow GitHub « Elite Emploi en ligne » (secrets de dépôt Cloudflare) → `npm run publier` (construction, D1/KV, migrations,
  Worker, domaine). Rapport sans secret sur `elite-emploi-sonde.justegladerara.workers.dev`, vérification par le
  workflow « Elite Emploi en ligne » qui pousse son rapport sur la branche `rapports-elite-emploi`.
- Compte administrateur de départ : `direction@agence-elite.fr`, mot de passe provisoire remis au propriétaire,
  changement obligatoire à la première connexion.
- Local : `npm ci`, `npm test` (API), `npm run build`, `npm run dev` (http://127.0.0.1:8787), `npm run e2e`
  (parcours complet dans Chromium : 15 étapes candidat / entreprise / admin / sécurité / mobile).
