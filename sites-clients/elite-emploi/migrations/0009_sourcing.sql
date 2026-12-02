-- Plateforme de sourcing : fiches d'offres détaillées, répertoire des entreprises au Congo, demandes de recrutement
-- des entreprises (missions), dossiers partagés avec l'entreprise et ses retours. Ajouts uniquement.

-- Offres repérées : rubriques détaillées (missions, profil, dossier, avantages…), nombre de postes, dernière vérification.
ALTER TABLE offres_externes ADD COLUMN details TEXT NOT NULL DEFAULT '{}';
ALTER TABLE offres_externes ADD COLUMN nb_postes INTEGER;
ALTER TABLE offres_externes ADD COLUMN verifiee_le TEXT;
ALTER TABLE offres_externes ADD COLUMN repertoire_id TEXT;
CREATE INDEX IF NOT EXISTS offres_externes_verif ON offres_externes(statut, verifiee_le);
CREATE INDEX IF NOT EXISTS offres_externes_repertoire ON offres_externes(repertoire_id, statut);

-- Les candidats postulent avec Elite Emploi sur les offres ACPE (dossier reçu et étudié par l'équipe).
UPDATE offres_externes SET mode_candidature = 'elite' WHERE source_id = 'src-acpe';
UPDATE sources_veille SET config = json_set(config, '$.candidature', 'elite', '$.max', 160) WHERE id = 'src-acpe';

-- Répertoire des entreprises présentes au Congo (alimenté par les offres détectées, complété par l'équipe).
CREATE TABLE IF NOT EXISTS repertoire_entreprises (
      id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, nom TEXT NOT NULL, nom_normalise TEXT NOT NULL UNIQUE,
      nom_commercial TEXT, secteur TEXT, activites TEXT, presentation TEXT, site TEXT, page_carriere TEXT,
      ville TEXT, villes TEXT NOT NULL DEFAULT '[]', adresse TEXT, telephone_public TEXT, email_recrutement TEXT,
      logo_fichier_id TEXT, sources TEXT NOT NULL DEFAULT '[]', metiers TEXT NOT NULL DEFAULT '[]', competences TEXT NOT NULL DEFAULT '[]',
      nb_offres INTEGER NOT NULL DEFAULT 0, nb_offres_actives INTEGER NOT NULL DEFAULT 0, premiere_offre_le TEXT, derniere_offre_le TEXT,
      relation TEXT NOT NULL DEFAULT 'aucune' CHECK (relation IN ('aucune','prospect','contactee','cliente','partenaire')),
      entreprise_id TEXT, statut TEXT NOT NULL DEFAULT 'detectee' CHECK (statut IN ('detectee','verifiee','masquee')),
      completude INTEGER NOT NULL DEFAULT 0, enrichie_le TEXT, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS repertoire_statut ON repertoire_entreprises(statut, nb_offres_actives);
CREATE INDEX IF NOT EXISTS repertoire_relation ON repertoire_entreprises(relation);

-- Demandes de recrutement des entreprises (missions de sourcing, recrutement, intérim, mise à disposition…).
CREATE TABLE IF NOT EXISTS demandes_recrutement (
      id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, entreprise_id TEXT NOT NULL, auteur_id TEXT NOT NULL,
      titre TEXT NOT NULL, nb_postes INTEGER NOT NULL DEFAULT 1,
      prestation TEXT NOT NULL DEFAULT 'recrutement' CHECK (prestation IN ('recrutement','interim','mise_a_disposition','sourcing','preselection','evaluation')),
      contrat TEXT, description TEXT, missions TEXT, profil TEXT,
      competences_obligatoires TEXT NOT NULL DEFAULT '[]', competences_souhaitees TEXT NOT NULL DEFAULT '[]',
      formation TEXT, experience_min INTEGER, langues TEXT NOT NULL DEFAULT '[]', ville TEXT, pays TEXT NOT NULL DEFAULT 'CG',
      budget TEXT, avantages TEXT, date_souhaitee TEXT,
      urgence TEXT NOT NULL DEFAULT 'normale' CHECK (urgence IN ('faible','normale','haute','critique')),
      fichier_id TEXT, analyse TEXT NOT NULL DEFAULT '{}',
      statut TEXT NOT NULL DEFAULT 'soumise' CHECK (statut IN ('soumise','analysee','validee','en_cours','presentee','pourvue','suspendue','annulee')),
      responsable_id TEXT, honoraires INTEGER, honoraires_statut TEXT NOT NULL DEFAULT 'non_defini' CHECK (honoraires_statut IN ('non_defini','devis','accepte','facture','paye')),
      notes_internes TEXT, profils_places INTEGER NOT NULL DEFAULT 0,
      validee_le TEXT, cloturee_le TEXT, cree_le TEXT NOT NULL, maj_le TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS demandes_entreprise ON demandes_recrutement(entreprise_id, cree_le);
CREATE INDEX IF NOT EXISTS demandes_statut ON demandes_recrutement(statut, maj_le);

CREATE TABLE IF NOT EXISTS demandes_historique (
      id TEXT PRIMARY KEY, demande_id TEXT NOT NULL, acteur_id TEXT, action TEXT NOT NULL, detail TEXT,
      visible_entreprise INTEGER NOT NULL DEFAULT 1, cree_le TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS dh_demande ON demandes_historique(demande_id, cree_le);

-- Dossiers partagés avec une entreprise cliente, et ses retours sur chaque profil présenté.
ALTER TABLE dossiers ADD COLUMN entreprise_id TEXT;
ALTER TABLE dossiers ADD COLUMN demande_id TEXT;
CREATE INDEX IF NOT EXISTS dossiers_entreprise ON dossiers(entreprise_id, statut);

CREATE TABLE IF NOT EXISTS dossiers_retours (
      id TEXT PRIMARY KEY, dossier_id TEXT NOT NULL, candidat_id TEXT NOT NULL, auteur_id TEXT NOT NULL,
      decision TEXT NOT NULL CHECK (decision IN ('retenu','entretien','informations','refuse','commentaire','recrute')),
      commentaire TEXT, cree_le TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS retours_dossier ON dossiers_retours(dossier_id, cree_le);

-- Suivi des candidatures reçues sur les offres repérées (étapes de sourcing d'Elite Emploi).
ALTER TABLE candidatures_externes ADD COLUMN etape TEXT NOT NULL DEFAULT 'recue';
ALTER TABLE candidatures_externes ADD COLUMN note_interne TEXT;
CREATE INDEX IF NOT EXISTS ce_etape ON candidatures_externes(etape, maj_le);
