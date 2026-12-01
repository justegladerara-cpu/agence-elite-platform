-- Socle d'Elite Emploi : comptes, sessions, profils, entreprises, offres, candidatures, tests, entretiens, talents, messages.
CREATE TABLE IF NOT EXISTS utilisateurs (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, sel TEXT NOT NULL,
      nom TEXT NOT NULL, telephone TEXT, role TEXT NOT NULL CHECK (role IN ('candidat','recruteur','admin')),
      statut TEXT NOT NULL DEFAULT 'actif' CHECK (statut IN ('actif','suspendu')),
      mdp_a_changer INTEGER NOT NULL DEFAULT 0, cree_le TEXT NOT NULL, derniere_connexion TEXT);

CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, utilisateur_id TEXT NOT NULL, expire_le TEXT NOT NULL, cree_le TEXT NOT NULL, agent TEXT);

CREATE INDEX IF NOT EXISTS sessions_utilisateur ON sessions(utilisateur_id);

CREATE TABLE IF NOT EXISTS jetons (
      id TEXT PRIMARY KEY, nature TEXT NOT NULL, utilisateur_id TEXT, entreprise_id TEXT, email TEXT, role TEXT,
      expire_le TEXT NOT NULL, utilise_le TEXT, cree_par TEXT, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS tentatives (cle TEXT NOT NULL, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS tentatives_cle ON tentatives(cle, cree_le);

CREATE TABLE IF NOT EXISTS profils_candidats (
      utilisateur_id TEXT PRIMARY KEY, titre TEXT, resume TEXT, pays TEXT, ville TEXT, disponibilite TEXT,
      pretentions INTEGER, devise TEXT, mobilite TEXT, experience_annees INTEGER, niveau_etudes TEXT,
      visibilite TEXT NOT NULL DEFAULT 'recruteurs' CHECK (visibilite IN ('privee','recruteurs')),
      cv_fichier_id TEXT, competences TEXT NOT NULL DEFAULT '[]', langues TEXT NOT NULL DEFAULT '[]',
      linkedin TEXT, maj_le TEXT);

CREATE TABLE IF NOT EXISTS experiences (
      id TEXT PRIMARY KEY, utilisateur_id TEXT NOT NULL, poste TEXT NOT NULL, entreprise TEXT, lieu TEXT,
      debut TEXT, fin TEXT, description TEXT, ordre INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS formations (
      id TEXT PRIMARY KEY, utilisateur_id TEXT NOT NULL, diplome TEXT NOT NULL, etablissement TEXT,
      debut TEXT, fin TEXT, description TEXT, ordre INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS fichiers (
      id TEXT PRIMARY KEY, proprietaire_id TEXT NOT NULL, nature TEXT NOT NULL, nom TEXT NOT NULL, type TEXT NOT NULL,
      taille INTEGER NOT NULL, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS entreprises (
      id TEXT PRIMARY KEY, nom TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, secteur TEXT, taille TEXT, pays TEXT, ville TEXT,
      site TEXT, description TEXT, logo_fichier_id TEXT, nature TEXT NOT NULL DEFAULT 'entreprise',
      statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente','verifiee','suspendue')),
      cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS entreprise_membres (
      entreprise_id TEXT NOT NULL, utilisateur_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('proprietaire','recruteur','lecteur')), cree_le TEXT NOT NULL,
      PRIMARY KEY (entreprise_id, utilisateur_id));

CREATE INDEX IF NOT EXISTS membres_utilisateur ON entreprise_membres(utilisateur_id);

CREATE TABLE IF NOT EXISTS offres (
      id TEXT PRIMARY KEY, entreprise_id TEXT NOT NULL, auteur_id TEXT, titre TEXT NOT NULL, slug TEXT NOT NULL,
      metier TEXT, description TEXT NOT NULL DEFAULT '', missions TEXT, profil TEXT, competences TEXT NOT NULL DEFAULT '[]',
      pays TEXT, ville TEXT, contrat TEXT, teletravail TEXT NOT NULL DEFAULT 'non', salaire_min INTEGER, salaire_max INTEGER,
      devise TEXT, experience_min INTEGER, niveau_etudes TEXT, tests_requis TEXT NOT NULL DEFAULT '[]', confidentielle INTEGER NOT NULL DEFAULT 0,
      statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon','en_validation','publiee','fermee','refusee','archivee')),
      motif_refus TEXT, a_la_une INTEGER NOT NULL DEFAULT 0, vues INTEGER NOT NULL DEFAULT 0,
      publiee_le TEXT, expire_le TEXT, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS offres_statut ON offres(statut, publiee_le);

CREATE INDEX IF NOT EXISTS offres_entreprise ON offres(entreprise_id);

CREATE TABLE IF NOT EXISTS candidatures (
      id TEXT PRIMARY KEY, offre_id TEXT NOT NULL, candidat_id TEXT NOT NULL, message TEXT, cv_fichier_id TEXT,
      etape TEXT NOT NULL DEFAULT 'nouvelle', score INTEGER, source TEXT, origine TEXT NOT NULL DEFAULT 'candidature',
      cree_le TEXT NOT NULL, maj_le TEXT NOT NULL, UNIQUE (offre_id, candidat_id));

CREATE INDEX IF NOT EXISTS candidatures_candidat ON candidatures(candidat_id);

CREATE TABLE IF NOT EXISTS evenements (
      id TEXT PRIMARY KEY, candidature_id TEXT NOT NULL, auteur_id TEXT, type TEXT NOT NULL, detail TEXT,
      visible_candidat INTEGER NOT NULL DEFAULT 0, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS evenements_candidature ON evenements(candidature_id, cree_le);

CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY, candidature_id TEXT NOT NULL, auteur_id TEXT NOT NULL, texte TEXT NOT NULL, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS tests (
      id TEXT PRIMARY KEY, entreprise_id TEXT, auteur_id TEXT, slug TEXT, titre TEXT NOT NULL, categorie TEXT,
      description TEXT, consignes TEXT, duree_minutes INTEGER NOT NULL DEFAULT 15, seuil INTEGER NOT NULL DEFAULT 60,
      statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon','publie','archive')),
      melanger INTEGER NOT NULL DEFAULT 1, public INTEGER NOT NULL DEFAULT 0, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY, test_id TEXT NOT NULL, ordre INTEGER NOT NULL DEFAULT 0,
      type TEXT NOT NULL CHECK (type IN ('choix_unique','choix_multiple','vrai_faux','texte')),
      enonce TEXT NOT NULL, options TEXT NOT NULL DEFAULT '[]', bonnes TEXT NOT NULL DEFAULT '[]',
      points INTEGER NOT NULL DEFAULT 1, explication TEXT);

CREATE INDEX IF NOT EXISTS questions_test ON questions(test_id, ordre);

CREATE TABLE IF NOT EXISTS passages (
      id TEXT PRIMARY KEY, test_id TEXT NOT NULL, candidat_id TEXT NOT NULL, assignation_id TEXT,
      debut TEXT NOT NULL, fin_prevue TEXT NOT NULL, termine_le TEXT, ordre TEXT NOT NULL, reponses TEXT,
      points INTEGER, points_max INTEGER, pourcentage INTEGER, reussi INTEGER,
      statut TEXT NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours','termine','a_corriger')),
      detail TEXT);

CREATE INDEX IF NOT EXISTS passages_candidat ON passages(candidat_id, test_id);

CREATE TABLE IF NOT EXISTS assignations (
      id TEXT PRIMARY KEY, test_id TEXT NOT NULL, candidat_id TEXT NOT NULL, candidature_id TEXT, assigne_par TEXT,
      date_limite TEXT, statut TEXT NOT NULL DEFAULT 'a_faire' CHECK (statut IN ('a_faire','termine','annule')),
      passage_id TEXT, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS assignations_candidat ON assignations(candidat_id);

CREATE TABLE IF NOT EXISTS entretiens (
      id TEXT PRIMARY KEY, candidature_id TEXT NOT NULL, organisateur_id TEXT NOT NULL, titre TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('visio','telephone','presentiel')), debut TEXT NOT NULL,
      duree_minutes INTEGER NOT NULL DEFAULT 45, lieu TEXT, lien TEXT, participants TEXT NOT NULL DEFAULT '[]',
      statut TEXT NOT NULL DEFAULT 'planifie' CHECK (statut IN ('planifie','confirme','decline','termine','annule')),
      message_candidat TEXT, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS evaluations (
      id TEXT PRIMARY KEY, entretien_id TEXT, candidature_id TEXT NOT NULL, evaluateur_id TEXT NOT NULL,
      criteres TEXT NOT NULL DEFAULT '[]', note_globale REAL, recommandation TEXT, commentaire TEXT, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS viviers (
      id TEXT PRIMARY KEY, entreprise_id TEXT NOT NULL, nom TEXT NOT NULL, description TEXT, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS vivier_membres (
      vivier_id TEXT NOT NULL, candidat_id TEXT NOT NULL, ajoute_par TEXT, note TEXT, cree_le TEXT NOT NULL,
      PRIMARY KEY (vivier_id, candidat_id));

CREATE TABLE IF NOT EXISTS favoris (
      utilisateur_id TEXT NOT NULL, nature TEXT NOT NULL, cible_id TEXT NOT NULL, cree_le TEXT NOT NULL,
      PRIMARY KEY (utilisateur_id, nature, cible_id));

CREATE TABLE IF NOT EXISTS alertes (
      id TEXT PRIMARY KEY, candidat_id TEXT NOT NULL, mots_cles TEXT, pays TEXT, ville TEXT, contrat TEXT,
      active INTEGER NOT NULL DEFAULT 1, cree_le TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY, candidature_id TEXT NOT NULL UNIQUE, maj_le TEXT NOT NULL,
      lu_candidat TEXT, lu_entreprise TEXT);

CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL, auteur_id TEXT NOT NULL, texte TEXT NOT NULL, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS messages_conversation ON messages(conversation_id, cree_le);

CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY, utilisateur_id TEXT NOT NULL, type TEXT NOT NULL, titre TEXT NOT NULL, texte TEXT,
      lien TEXT, lue INTEGER NOT NULL DEFAULT 0, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS notifications_utilisateur ON notifications(utilisateur_id, lue, cree_le);

CREATE TABLE IF NOT EXISTS journal (
      id TEXT PRIMARY KEY, acteur_id TEXT, action TEXT NOT NULL, cible_type TEXT, cible_id TEXT, detail TEXT, cree_le TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS journal_date ON journal(cree_le);

CREATE TABLE IF NOT EXISTS parametres (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL);
