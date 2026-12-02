-- Numéros de référence professionnels : offre EE-AAAA-NNNN, candidature CA-AAAA-NNNNN (offres Elite Emploi et offres
-- repérées), mission client MR-AAAA-NNN (demande validée). Compteur par préfixe et par année. Nombre de postes de
-- l'offre (statut « pourvue » quand tous les postes sont recrutés). Ajouts uniquement.
CREATE TABLE IF NOT EXISTS compteurs (cle TEXT PRIMARY KEY, valeur INTEGER NOT NULL);

ALTER TABLE offres ADD COLUMN reference TEXT;
ALTER TABLE offres ADD COLUMN nb_postes INTEGER NOT NULL DEFAULT 1;
ALTER TABLE candidatures ADD COLUMN reference TEXT;
ALTER TABLE candidatures_externes ADD COLUMN reference TEXT;
ALTER TABLE demandes_recrutement ADD COLUMN numero_mission TEXT;

UPDATE offres SET nb_postes = 2 WHERE id = 'offre-charge-accueil-2026-12';

-- Offres existantes : numérotées dans l'ordre de publication (ou de création), année par année.
UPDATE offres SET reference = (
  SELECT 'EE-' || x.annee || '-' || printf('%04d', x.rang) FROM (
    SELECT id, substr(COALESCE(publiee_le, cree_le), 1, 4) AS annee,
           ROW_NUMBER() OVER (PARTITION BY substr(COALESCE(publiee_le, cree_le), 1, 4) ORDER BY COALESCE(publiee_le, cree_le), id) AS rang
    FROM offres) x WHERE x.id = offres.id);

-- Candidatures existantes (les deux tables partagent la même série CA).
UPDATE candidatures SET reference = (
  SELECT 'CA-' || z.annee || '-' || printf('%05d', z.rang) FROM (
    SELECT id, substr(cree_le, 1, 4) AS annee, ROW_NUMBER() OVER (PARTITION BY substr(cree_le, 1, 4) ORDER BY cree_le, id) AS rang
    FROM (SELECT id, cree_le FROM candidatures UNION ALL SELECT id, cree_le FROM candidatures_externes)) z WHERE z.id = candidatures.id);
UPDATE candidatures_externes SET reference = (
  SELECT 'CA-' || z.annee || '-' || printf('%05d', z.rang) FROM (
    SELECT id, substr(cree_le, 1, 4) AS annee, ROW_NUMBER() OVER (PARTITION BY substr(cree_le, 1, 4) ORDER BY cree_le, id) AS rang
    FROM (SELECT id, cree_le FROM candidatures UNION ALL SELECT id, cree_le FROM candidatures_externes)) z WHERE z.id = candidatures_externes.id);

-- Missions : demandes déjà validées par l'entreprise.
UPDATE demandes_recrutement SET numero_mission = (
  SELECT 'MR-' || m.annee || '-' || printf('%03d', m.rang) FROM (
    SELECT id, substr(validee_le, 1, 4) AS annee, ROW_NUMBER() OVER (PARTITION BY substr(validee_le, 1, 4) ORDER BY validee_le, id) AS rang
    FROM demandes_recrutement WHERE validee_le IS NOT NULL) m WHERE m.id = demandes_recrutement.id)
WHERE validee_le IS NOT NULL;

INSERT OR REPLACE INTO compteurs (cle, valeur)
  SELECT substr(reference, 1, 7), MAX(CAST(substr(reference, 9) AS INTEGER)) FROM offres WHERE reference IS NOT NULL GROUP BY substr(reference, 1, 7);
INSERT OR REPLACE INTO compteurs (cle, valeur)
  SELECT substr(reference, 1, 7), MAX(CAST(substr(reference, 9) AS INTEGER))
  FROM (SELECT reference FROM candidatures UNION ALL SELECT reference FROM candidatures_externes) WHERE reference IS NOT NULL GROUP BY substr(reference, 1, 7);
INSERT OR REPLACE INTO compteurs (cle, valeur)
  SELECT substr(numero_mission, 1, 7), MAX(CAST(substr(numero_mission, 9) AS INTEGER)) FROM demandes_recrutement WHERE numero_mission IS NOT NULL GROUP BY substr(numero_mission, 1, 7);

CREATE UNIQUE INDEX IF NOT EXISTS offres_reference ON offres(reference);
CREATE UNIQUE INDEX IF NOT EXISTS candidatures_reference ON candidatures(reference);
CREATE UNIQUE INDEX IF NOT EXISTS candidatures_externes_reference ON candidatures_externes(reference);
CREATE UNIQUE INDEX IF NOT EXISTS demandes_numero_mission ON demandes_recrutement(numero_mission);
