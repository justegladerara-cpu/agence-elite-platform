-- Premier administrateur (mot de passe provisoire remis au propriétaire, à changer à la première connexion).
INSERT INTO utilisateurs (id, email, hash, sel, nom, role, statut, mdp_a_changer, cree_le)
SELECT 'admin-initial', 'direction@agence-elite.fr', 'a8f928687200e711307cf60056e02244fad51d969372cf8bf96f1a5c9dfc3b49', '34ab4f2740031155b10d84cd2957027b', 'Direction Agence Elite', 'admin', 'actif', 1, '2026-12-01T00:00:00.000Z'
WHERE NOT EXISTS (SELECT 1 FROM utilisateurs WHERE role = 'admin');
