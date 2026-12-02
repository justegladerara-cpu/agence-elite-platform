-- Activation de la veille sur l'ACPE (Agence congolaise pour l'emploi), demandée par le propriétaire le 02/12/2026.
-- Relevé du 02/12/2026 par la vérification automatique : robots.txt autorise tout ; liste paginée
-- /offres-emplois?page=N (12 annonces par page, plus récentes d'abord) ; annonces /details-offre-emplois/<n°>
-- présentées en fiche « libellé : valeur ». Elite Emploi n'affiche que le titre, l'employeur, la ville, le contrat,
-- la date limite et un résumé court qu'il rédige lui-même, avec le lien vers l'annonce d'origine (candidature sur l'ACPE).
-- Mise à jour de lignes uniquement (aucune suppression).
UPDATE sources_veille SET
  config = '{"motif_liens":"^/details-offre-emplois/\\d+$","pages":10,"max":120,"analyse":"fiche","nom_court":"l’ACPE","observation":"Organisme public. robots.txt : tout autorisé. Liste paginée ?page=N, 12 annonces par page. Fiches lues une seule fois ; résumé rédigé par Elite Emploi, lien vers l’annonce d’origine."}',
  conditions = 'Service public de l’emploi : annonces publiques, robots.txt sans restriction (relevé du 02/12/2026). Reprise limitée au titre, à l’employeur, au lieu, au contrat, à la date limite et à un résumé rédigé par Elite Emploi, avec lien vers l’annonce d’origine où se fait la candidature. Au plus 40 requêtes par collecte, identifiant EliteEmploiVeille. À retirer sur simple demande de l’ACPE.',
  statut = 'active', publication_auto = 1, frequence_heures = 0,
  maj_le = '2026-12-02T07:00:00.000Z'
WHERE id = 'src-acpe';

UPDATE sources_veille SET statut = 'suspendue',
  config = '{"motif_liens":"","max":20,"observation":"02/12/2026 : la page de recherche répond 403 (accès refusé) au robot. Elite Emploi ne contourne pas ce refus : collecte impossible sans accord ou flux fourni par le site."}',
  maj_le = '2026-12-02T07:00:00.000Z'
WHERE id = 'src-emploi-cg';

UPDATE sources_veille SET statut = 'suspendue',
  config = '{"motif_liens":"","max":10,"observation":"02/12/2026 : le domaine n’héberge plus de site d’offres (page de parking de l’hébergeur)."}',
  maj_le = '2026-12-02T07:00:00.000Z'
WHERE id = 'src-emploi-congo';
