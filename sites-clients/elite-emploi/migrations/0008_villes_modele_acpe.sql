-- Annonces ACPE dont le lieu ou l'employeur était resté au texte du modèle (« [Ville] », « [Nom…] ») :
-- valeur effacée et résumé ajusté. Mise à jour de lignes uniquement.
UPDATE offres_externes SET resume = replace(resume, ' à ' || ville, ' au Congo'), ville = NULL
WHERE source_id = 'src-acpe' AND ville LIKE '[%';
UPDATE offres_externes SET resume = replace(resume, ', pour ' || entreprise, ''), entreprise = NULL
WHERE source_id = 'src-acpe' AND entreprise LIKE '[%';
