-- Affiche d'une offre (fichier statique du site) et publication de l'offre de stage « Chargé(e) d'accueil (H/F) »,
-- 2 postes, pour le compte d'un client d'Agence Elite (centre de formation). Ajouts uniquement.
ALTER TABLE offres ADD COLUMN affiche TEXT;

INSERT OR IGNORE INTO offres (id, entreprise_id, titre, slug, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, salaire_min, salaire_max, devise, niveau_etudes, experience_min, tests_requis, statut, a_la_une, publiee_le, cree_le, maj_le, affiche)
VALUES ('offre-charge-accueil-2026-12', 'ent-agence-elite', 'Chargé(e) d''accueil (H/F) – Stage', 'charge-accueil-stage', 'Enseignement et formation',
'Agence Elite recrute, pour le compte de son client, un centre de formation, 2 chargé(e)s d''accueil en stage (H/F). Stage sur place, horaires standards, gratification de 50 000 FCFA par mois.

Postulez en priorité sur Elite Emploi (bouton « Postuler »), ou envoyez votre CV à recrutement@agence-elite.fr.',
'Accueillir et orienter les visiteurs, les apprenants et les partenaires
Répondre au téléphone et aux demandes d''information
Tenir le registre des visites et aider aux inscriptions
Garder l''espace d''accueil propre et organisé',
'Étudiant(e), jeune diplômé(e) ou en recherche de stage
Bonne présentation, sourire et sens du contact
Bon français, à l''oral comme à l''écrit
Organisé(e), ponctuel(le) et discret(e)',
'["Accueil","Relation client","Communication orale","Organisation","Ponctualité"]', 'CG', NULL, 'stage', 'non', 50000, 50000, 'XAF', NULL, 0, '[]', 'publiee', 1,
'2026-12-02T17:30:00.000Z', '2026-12-02T17:30:00.000Z', '2026-12-02T17:30:00.000Z', '/affiches/charge-accueil-a4.jpg');

-- Sur le site, seule la marque Agence Elite apparaît (l'identification juridique reste dans les PDF).
UPDATE entreprises SET description = replace(description, 'Agence Elite (GROUPE 7M SERVICES SARL)', 'Agence Elite') WHERE id = 'ent-agence-elite';
