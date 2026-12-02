-- Sources de veille de départ, toutes « à vérifier » : aucune n'est collectée tant qu'un administrateur n'a pas
-- documenté ses conditions d'utilisation et ne l'a pas activée (Administration → Veille emploi → Sources).
-- Observations relevées le 02/12/2026 par la vérification automatique (robots.txt et page d'accueil des offres).
INSERT OR IGNORE INTO sources_veille (id, nom, url, type, pays, secteurs, methode, config, frequence_heures, statut, conditions, publication_auto, cree_le, maj_le) VALUES
('src-acpe', 'ACPE — Agence congolaise pour l''emploi', 'https://www.acpe.cg/offres-emplois', 'institution', 'CG', '[]', 'liens',
 '{"motif_liens":"","max":25,"observation":"robots.txt autorise tout (Disallow vide). Organisme public. Les annonces sont affichées par composant dynamique et classées par département (/offres-emplois-departement/1 à 13) : le motif des liens d’annonces reste à relever sur le site avant activation. Lire les mentions légales avant d’activer."}',
 24, 'a_verifier', NULL, 0, '2026-12-02T00:00:00.000Z', '2026-12-02T00:00:00.000Z'),
('src-emploi-cg', 'Emploi.cg', 'https://www.emploi.cg/', 'site_emploi', 'CG', '[]', 'liens',
 '{"motif_liens":"","max":20,"observation":"robots.txt : Allow / et Content-Signal search=yes, ai-train=no, use=reference. Usage compatible avec un titre, un court extrait et un lien vers l’annonce d’origine, à confirmer dans les conditions du site. Motif des liens d’annonces à relever."}',
 24, 'a_verifier', NULL, 0, '2026-12-02T00:00:00.000Z', '2026-12-02T00:00:00.000Z'),
('src-emploi-congo', 'Emploi-Congo.com', 'https://www.emploi-congo.com/', 'site_emploi', 'CG', '[]', 'liens',
 '{"motif_liens":"","max":10,"observation":"robots.txt : tout autorisé sauf calendrier et livre d’or, Crawl-delay 60 s (respecté : au plus 10 annonces par collecte). Motif des liens et conditions à vérifier."}',
 24, 'a_verifier', NULL, 0, '2026-12-02T00:00:00.000Z', '2026-12-02T00:00:00.000Z'),
('src-reliefweb', 'ReliefWeb (ONU) — offres au Congo', 'https://api.reliefweb.int/v2/jobs', 'api', 'CG', '[]', 'api_reliefweb',
 '{"pays_iso3":"COG","max":50,"observation":"API publique officielle. Exige un nom d’application approuvé par ReliefWeb (champ appname, ou variable RELIEFWEB_APPNAME). Conditions : citer ReliefWeb et la source, lien vers l’annonce."}',
 12, 'a_verifier', NULL, 0, '2026-12-02T00:00:00.000Z', '2026-12-02T00:00:00.000Z'),
('src-goafrica', 'GoAfricaOnline — Emploi Congo', 'https://www.goafricaonline.com/cg/emploi', 'site_emploi', 'CG', '[]', 'liens',
 '{"motif_liens":"/cg/emploi/job-\\d+","max":15,"observation":"Le site répond par une page de contrôle anti-robot (code 403). Elite Emploi ne contourne pas ces protections : collecte impossible sans accord ou flux fourni par le site."}',
 24, 'suspendue', NULL, 0, '2026-12-02T00:00:00.000Z', '2026-12-02T00:00:00.000Z');

-- Source technique des offres externes saisies à la main par l'équipe (jamais collectée par le robot).
INSERT OR IGNORE INTO sources_veille (id, nom, url, type, pays, secteurs, methode, config, frequence_heures, statut, conditions, publication_auto, cree_le, maj_le) VALUES
('src-manuelle', 'Saisie manuelle (équipe Agence Elite)', 'https://emploi.agence-elite.fr/', 'manuelle', 'CG', '[]', 'liens', '{"observation":"Offres ajoutées à la main par l’équipe, avec le lien de l’annonce d’origine."}', 24, 'suspendue', 'Saisie par l’équipe à partir d’annonces publiques, avec lien vers l’annonce d’origine.', 0, '2026-12-02T00:00:00.000Z', '2026-12-02T00:00:00.000Z');
