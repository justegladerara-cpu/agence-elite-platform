-- Veille emploi (sources, collectes, offres externes), candidatures externes, consentement Talent Pool,
-- dossiers candidats, flyers et textes sociaux, automatisations, tests avancés. Ajouts uniquement (aucune suppression).

CREATE TABLE IF NOT EXISTS sources_veille (
      id TEXT PRIMARY KEY, nom TEXT NOT NULL, url TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'site_emploi',
      pays TEXT NOT NULL DEFAULT 'CG', secteurs TEXT NOT NULL DEFAULT '[]',
      methode TEXT NOT NULL CHECK (methode IN ('rss','jsonld','liens','api_reliefweb')),
      config TEXT NOT NULL DEFAULT '{}', frequence_heures INTEGER NOT NULL DEFAULT 24,
      statut TEXT NOT NULL DEFAULT 'a_verifier' CHECK (statut IN ('active','suspendue','a_verifier')),
      conditions TEXT, publication_auto INTEGER NOT NULL DEFAULT 0,
      derniere_collecte TEXT, derniere_reussite TEXT, nb_offres INTEGER NOT NULL DEFAULT 0, nb_nouveautes INTEGER NOT NULL DEFAULT 0,
      nb_doublons INTEGER NOT NULL DEFAULT 0, nb_erreurs INTEGER NOT NULL DEFAULT 0, derniere_erreur TEXT,
      verrou TEXT, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS collectes (
      id TEXT PRIMARY KEY, source_id TEXT NOT NULL, declencheur TEXT NOT NULL DEFAULT 'planifie', debut TEXT NOT NULL, fin TEXT,
      statut TEXT NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours','reussie','partielle','echec')),
      trouvees INTEGER NOT NULL DEFAULT 0, nouvelles INTEGER NOT NULL DEFAULT 0, mises_a_jour INTEGER NOT NULL DEFAULT 0,
      doublons INTEGER NOT NULL DEFAULT 0, erreurs INTEGER NOT NULL DEFAULT 0, journal TEXT NOT NULL DEFAULT '[]');

CREATE INDEX IF NOT EXISTS collectes_source ON collectes(source_id, debut);

CREATE TABLE IF NOT EXISTS offres_externes (
      id TEXT PRIMARY KEY, source_id TEXT NOT NULL, url_origine TEXT NOT NULL, empreinte TEXT NOT NULL,
      titre TEXT NOT NULL, entreprise TEXT, ville TEXT, pays TEXT, secteur TEXT, metier TEXT, resume TEXT,
      contrat TEXT, experience TEXT, formation TEXT, competences TEXT NOT NULL DEFAULT '[]',
      publiee_le TEXT, date_limite TEXT, salaire TEXT, teletravail TEXT, detectee_le TEXT NOT NULL, vue_le TEXT NOT NULL,
      maj_le TEXT NOT NULL,
      statut TEXT NOT NULL DEFAULT 'detectee' CHECK (statut IN ('detectee','verification','validee','publiee','masquee','expiree','rejetee')),
      mode_candidature TEXT NOT NULL DEFAULT 'externe' CHECK (mode_candidature IN ('externe','elite')),
      doublon_de TEXT, sources_vues TEXT NOT NULL DEFAULT '[]', motif TEXT);

CREATE UNIQUE INDEX IF NOT EXISTS offres_externes_url ON offres_externes(url_origine);
CREATE INDEX IF NOT EXISTS offres_externes_empreinte ON offres_externes(empreinte);
CREATE INDEX IF NOT EXISTS offres_externes_statut ON offres_externes(statut, detectee_le);

CREATE TABLE IF NOT EXISTS offres_externes_historique (
      id TEXT PRIMARY KEY, offre_id TEXT NOT NULL, action TEXT NOT NULL, acteur_id TEXT, detail TEXT, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS oeh_offre ON offres_externes_historique(offre_id, cree_le);

CREATE TABLE IF NOT EXISTS candidatures_externes (
      id TEXT PRIMARY KEY, offre_externe_id TEXT NOT NULL, candidat_id TEXT NOT NULL, cv_fichier_id TEXT, message TEXT,
      statut TEXT NOT NULL CHECK (statut IN ('enregistree','a_realiser_externe','transmise')),
      transmise_le TEXT, transmise_par TEXT, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL, UNIQUE (offre_externe_id, candidat_id));

CREATE TABLE IF NOT EXISTS consentements (
      id TEXT PRIMARY KEY, utilisateur_id TEXT NOT NULL, nature TEXT NOT NULL, version TEXT NOT NULL, texte TEXT NOT NULL,
      accorde INTEGER NOT NULL, cree_le TEXT NOT NULL, agent TEXT);

CREATE INDEX IF NOT EXISTS consentements_utilisateur ON consentements(utilisateur_id, nature, cree_le);

ALTER TABLE profils_candidats ADD COLUMN talent_pool INTEGER NOT NULL DEFAULT 0;
ALTER TABLE profils_candidats ADD COLUMN talent_pool_version TEXT;
ALTER TABLE profils_candidats ADD COLUMN certifications TEXT NOT NULL DEFAULT '[]';
ALTER TABLE profils_candidats ADD COLUMN metier TEXT;
ALTER TABLE profils_candidats ADD COLUMN secteur TEXT;
ALTER TABLE profils_candidats ADD COLUMN notifications_offres INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS talent_tags (
      candidat_id TEXT NOT NULL, tag TEXT NOT NULL, ajoute_par TEXT, cree_le TEXT NOT NULL, PRIMARY KEY (candidat_id, tag));

CREATE TABLE IF NOT EXISTS talent_notes (
      id TEXT PRIMARY KEY, candidat_id TEXT NOT NULL, auteur_id TEXT NOT NULL, texte TEXT NOT NULL, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS dossiers (
      id TEXT PRIMARY KEY, titre TEXT NOT NULL, offre_id TEXT, offre_externe_id TEXT, cree_par TEXT NOT NULL,
      candidats TEXT NOT NULL DEFAULT '[]', options TEXT NOT NULL DEFAULT '{}', anonyme INTEGER NOT NULL DEFAULT 1,
      destinataire TEXT, statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon','genere','transmis')),
      transmis_le TEXT, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS presentations (
      id TEXT PRIMARY KEY, dossier_id TEXT NOT NULL, candidat_id TEXT NOT NULL, destinataire TEXT, nominative INTEGER NOT NULL,
      acteur_id TEXT NOT NULL, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS supports_offres (
      id TEXT PRIMARY KEY, offre_id TEXT NOT NULL, nature TEXT NOT NULL, format TEXT NOT NULL, fichier_id TEXT, texte TEXT,
      maj_par TEXT, maj_le TEXT NOT NULL, UNIQUE (offre_id, nature, format));

ALTER TABLE questions ADD COLUMN format TEXT;
ALTER TABLE questions ADD COLUMN competence TEXT;
ALTER TABLE questions ADD COLUMN difficulte TEXT;
ALTER TABLE tests ADD COLUMN niveau TEXT;
ALTER TABLE tests ADD COLUMN tentatives_max INTEGER NOT NULL DEFAULT 1;
ALTER TABLE tests ADD COLUMN nb_questions INTEGER;
ALTER TABLE passages ADD COLUMN anomalies TEXT NOT NULL DEFAULT '[]';

INSERT OR IGNORE INTO parametres (cle, valeur) VALUES
  ('auto_notifier_admin_offre', 'true'), ('auto_alerte_collecte', 'true'), ('auto_expirer_offres', 'true'),
  ('auto_suggerer_candidats', 'true'), ('auto_rappel_profil', 'true'), ('auto_offres_candidats', 'true'),
  ('match_poids', '{"competences":35,"tests":20,"experience":15,"formation":10,"localisation":10,"langues":5,"metier":5}');
