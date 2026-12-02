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
(comptes, vérification des entreprises, validation des offres, veille emploi, Talent Pool, Elite Match, dossiers
candidats, journal d'audit, paramètres et automatisations).

- Technique : un Worker Cloudflare (`src/worker`, API) + le site React (`src/client`), base **D1** `elite-emploi`,
  fichiers (CV, logos) dans le KV `elite-emploi-fichiers`. Aucun lien avec la base Supabase de la plateforme.
- Base : `migrations/*.sql`, appliquées par `deploiement/publier.mjs` à chaque publication (jamais de suppression ;
  une migration publiée ne se modifie plus, on en ajoute une).
- Publication : fusion sur `main` → Workers Builds du projet `agence-elite-platform` → `scripts/publier_sites_clients.mjs`
  → `npm run cf:deploy` (construction, D1/KV, migrations, Worker, domaine, tâche planifiée). `publier.mjs` retire les
  variables `WRANGLER_CI_*` (sinon wrangler publierait sous le nom de la plateforme). Rapport sans secret sur
  `elite-emploi-sonde.justegladerara.workers.dev`, vérification par le workflow « Elite Emploi en ligne » qui pousse son
  rapport sur la branche `rapports-elite-emploi`.
- Compte administrateur de départ : `direction@agence-elite.fr`, mot de passe provisoire remis au propriétaire,
  changement obligatoire à la première connexion.
- Local : `npm ci`, `npm test` (API), `npm run build`, `npm run dev` (http://127.0.0.1:8787), `npm run e2e`
  (parcours complet dans Chromium : 18 étapes candidat / entreprise / admin / veille / Talent Pool / sécurité / mobile),
  `node outils/audit-responsive.mjs` (47 pages × 10 largeurs de 320 à 1920 px, débordements et erreurs).

### Modules ajoutés le 02/12/2026

- **Veille emploi** (Administration → Veille emploi ; `src/worker/veille.ts`, `routes-veille.ts`). Sources
  (`sources_veille`) avec méthode `liens` (page de liste + annonces), `jsonld` (JobPosting), `rss` ou `api_reliefweb`.
  Une source n'est collectée qu'**active**, et ne peut être activée qu'avec ses conditions d'utilisation documentées.
  Le robot (`EliteEmploiVeille/1.0`) lit `robots.txt`, limite à 40–45 requêtes par collecte, réessaie 3 fois, ne
  contourne aucune protection (un 401/403 arrête la collecte). Verrou par source (15 min), journal par collecte
  (`collectes`), historique par offre (`offres_externes_historique`). Déduplication : même adresse, même empreinte
  (titre + entreprise + ville), ou titre proche (≥ 75 %) pour la même entreprise et la même ville sur 60 jours.
  Statuts : détectée, vérification, validée, publiée, masquée, expirée, rejetée ; publication directe réglable par
  source. Ajout manuel d'une offre par l'équipe (source technique `src-manuelle`). Sources de départ (migration 0005),
  toutes « à vérifier » : ACPE, Emploi.cg, Emploi-Congo.com, ReliefWeb (exige un `appname` approuvé), GoAfricaOnline
  (suspendue : page anti-robot, non contournée). Migration 0007 (02/12) : **ACPE active**, publication directe,
  10 pages de liste par passage (`pages`, `analyse: "fiche"` : résumé rédigé par Elite Emploi, annonces échues
  gardées « expirées ») ; Emploi.cg suspendue (403 au robot) ; Emploi-Congo.com suspendue (domaine parqué).
- **Offres externes publiques** : badge « Offre externe », source, lien vers l'annonce d'origine, page `/offres/externe/:id`.
  Candidature « sur le site d'origine » (statut `a_realiser_externe`) ou « via Elite Emploi » si l'équipe l'a prévu
  (statut `enregistree`, puis `transmise` seulement quand un admin le marque après envoi réel). Page légale `/legal/veille`.
- **Sourcing (migration 0009, 02/12)** — `routes-sourcing.ts` :
  - Offres repérées : rubriques détaillées (`offres_externes.details` : description, missions, profil, avantages,
    dossier ; e-mails et téléphones retirés), `nb_postes`, `verifiee_le`. Le robot relit 15 offres publiées par passage
    (plus de 3 jours) : rubriques, date limite, retrait (404 → expirée). ACPE en `candidature: "elite"` : bouton
    « Postuler avec Elite Emploi » (l'entreprise reste le recruteur, aucun mandat affiché) ; étapes `candidatures_externes.etape`
    (reçue → en étude → présélectionnée → présentée → entretien → retenue / non retenue), visibles par le candidat.
  - Répertoire `repertoire_entreprises` : fiches créées par `majRepertoire` (chaque passage du robot) à partir des
    entreprises des offres, regroupées par nom normalisé (formes juridiques, « Congo » ignorés) ; pages `/repertoire`
    et `/repertoire/:slug`. Coordonnées affichées seulement sur une fiche « vérifiée » par l'équipe. Aucun
    enrichissement web automatique (pas d'API de recherche) : complétude calculée, saisie par l'équipe.
  - Demandes de recrutement (`demandes_recrutement`, `demandes_historique`) : formulaire entreprise, analyse
    automatique explicable (compétences relevées, niveau, tests recommandés, vivier compatible ≥ 60, offres
    comparables, stratégie), validation par l'entreprise, pilotage admin (statut, chargé, honoraires et facturation,
    notes internes, messages visibles ou non).
  - Dossiers partagés dans l'espace entreprise (`dossiers.entreprise_id`, `demande_id`) avec rubriques et anonymat du
    dossier ; retours par profil (`dossiers_retours` : retenu, entretien, informations, refus, recruté, commentaire),
    notifiés et inscrits dans l'historique de la demande.
- **Talent Pool** (`routes-talents.ts`) : uniquement les candidats ayant coché l'accord (facultatif, décoché, daté,
  versionné, révocable ; table `consentements`, colonnes `profils_candidats.talent_pool*`). Recherche et filtres,
  étiquettes (`talent_tags`), notes internes (`talent_notes`). Réservé à l'administration.
- **Elite Match** (`match.ts`) : score sur 100 expliqué critère par critère (compétences, tests, expérience, formation,
  localisation, langues, métier), poids réglables (`parametres.match_poids`), critères sans information non comptés.
- **Dossiers candidats** (`dossiers`, `presentations`) : anonymes par défaut, champs choisis, page imprimable (PDF par
  le navigateur), retrait d'un candidat, transmission notée à la main (aucun envoi automatique). Un candidat qui retire
  son accord disparaît des dossiers.
- **Supports d'offres** (`supports_offres`, fichiers de nature `flyer`) : flyers 1080×1080, 1080×1350, 1080×1920 et
  1200×627 avec QR code (dessinés dans le navigateur), textes Facebook / Instagram / LinkedIn / WhatsApp modifiables.
  Aucune publication automatique sur les réseaux.
- **Elite Skills avancé** : réponses chiffrées avec tolérance (`questions.format = 'numerique'`), compétence et
  difficulté par question, niveau du test, banque de questions (`tests.nb_questions` tirées au sort), rapport par
  compétence, signalement des sorties de page et copier-coller (`passages.anomalies`). Quatre tests (migration 0006,
  générée par `outils/generer-tests-avances.mjs`) : Excel avancé, Comptabilité SYSCOHADA, HSE industriel, Raisonnement
  numérique.
- **Tâche planifiée** : cron `7,37 * * * *` (deux fois par heure) → `planifie()` dans `src/worker/index.ts` : expiration
  des offres, collecte de la source active la plus en retard (une par passage), puis automatisations
  (`automatisationsCandidats`) : suggestions de profils compatibles (score ≥ 70) aux admins, alertes aux candidats
  consentants, rappel de profil incomplet (au plus tous les 14 jours, vers 9 h). Chaque automatisation se coupe dans
  Administration → Paramètres.
- **Variables** : `RELIEFWEB_APPNAME` (facultative, nom d'application ReliefWeb approuvé ; sinon champ `appname` de la
  source). Aucune autre clé n'est nécessaire.
- **Limites connues** : les sources « liens » demandent le motif des liens d'annonces avant activation ; une collecte lit
  au plus 25 à 40 annonces ; les flyers utilisent la police du navigateur ; la tentative maximale par test
  (`tests.tentatives_max`) n'est pas appliquée (la règle existante « un passage tous les 30 jours » reste en vigueur).
