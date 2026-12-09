-- The Dream : le compte super admin d'Agence Elite (contact@agence-elite.fr) entre directement dans The Dream pour
-- déposer des documents dans « Mes documents ». Demandé par Juste le 2026-12-09 (« je veux me connecter directement
-- dans The Dream et ajouter des documents », « y'a que moi avec l'adresse contact@agence-elite.fr qui peut le faire »).
-- Exécutée UNIQUEMENT par le workflow « Corriger des données » (simulation = tout est annulé ; appliquer = JE CONFIRME).
-- Ajoute ce seul compte comme membre « Lecteur » de The Dream : il ne peut ni vendre, ni ouvrir de caisse, ni rien
-- modifier. Le bouton « Ajouter un document » vient de son rôle super admin (règle de la migration 20261209150000).
-- Aucune vente, aucun stock, aucune caisse, aucun ticket touché. Retour en arrière : passer « actif » à false.
-- Le script s'arrête si l'établissement ou le compte manque, ou si le compte n'est pas super admin.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '60s';

do $$
declare
  etab uuid;
  compte uuid;
  avant text;
begin
  select e.id into etab from public.etablissements e
  where e.id = 'b82a598d-c956-4f00-89f5-5b7bf0f13bf5' and e.nom = 'The Dream Lounge Bar Restaurant';
  if etab is null then raise exception 'Établissement introuvable : arrêt'; end if;

  select u.id into compte from auth.users u where lower(u.email) = 'contact@agence-elite.fr';
  if compte is null then raise exception 'Compte contact@agence-elite.fr introuvable : arrêt'; end if;
  if not exists (select 1 from public.plateforme_admins where user_id = compte and role = 'super_admin' and actif) then
    raise exception 'Ce compte n''est pas super admin actif : arrêt (rien n''est changé)';
  end if;

  select role_id || case when actif then ' (actif)' else ' (inactif)' end into avant
  from public.etablissement_membres where etablissement_id = etab and user_id = compte;
  raise notice 'Avant : %', coalesce(avant, 'pas membre');
  if avant is not null and avant not like 'lecteur%' then
    raise exception 'Le compte est déjà membre avec un autre rôle (%) : arrêt, rien n''est changé', avant;
  end if;

  insert into public.etablissement_membres (etablissement_id, user_id, role_id, actif)
  values (etab, compte, 'lecteur', true)
  on conflict (etablissement_id, user_id) do update set actif = true;

  -- Contrôles : un seul membre de plus au plus, rôle lecteur, aucun autre membre changé.
  if not exists (select 1 from public.etablissement_membres where etablissement_id = etab and user_id = compte and role_id = 'lecteur' and actif) then
    raise exception 'Résultat inattendu : arrêt';
  end if;
  raise notice 'Après : lecteur (actif). Membres actifs de The Dream : %',
    (select count(*) from public.etablissement_membres where etablissement_id = etab and actif);
end
$$;

\if :appliquer
commit;
\echo 'APPLIQUÉ'
\else
rollback;
\echo 'SIMULATION : tout est annulé'
\endif
