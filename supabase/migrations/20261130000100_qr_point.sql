-- QR Point (2026-11-30) : le module « QR codes et avis » devient un produit autonome d'Agence Elite
-- (qrpoint.agence-elite.fr, écran src/qrpoint/). Il garde les MÊMES tables que la plateforme (qr_codes, pages_qr,
-- qr_scans, inscriptions_qr, suggestions_clients) : les QR codes déjà imprimés (The Dream…) ne changent pas.
-- Cette migration ajoute seulement :
--   1. la solution « qrpoint » (modules caisse + cloture et leurs dépendances, pour les droits QR et avis) ;
--   2. l'offre gratuite « QR Point gratuit » ;
--   3. qrpoint_creer_espace() : une personne connectée crée elle-même son établissement QR Point (gratuit).
-- Rien n'est supprimé ni modifié pour les établissements existants.

insert into public.solutions (id, nom, description, statut, icone, ordre)
values ('qrpoint', 'QR Point', 'QR codes, pages mobiles, avis des clients et statistiques de scans.', 'active', 'qr', 90)
on conflict (id) do nothing;

-- Modules de la solution : caisse (droit caisse.menu_qr = gérer les QR codes) et cloture (droit de lire les avis),
-- avec toutes leurs dépendances (initialiser_etablissement n'allume que les modules listés ici).
insert into public.solution_modules (solution_id, module_id, par_defaut)
with recursive besoin(module_id, niveau) as (
  select m, 0 from unnest(array['caisse', 'cloture']) m
  union
  select d.depend_de, b.niveau + 1
  from besoin b
  join public.module_dependances d on d.module_id = b.module_id
  where b.niveau < 20
)
select distinct 'qrpoint', module_id, true from besoin
where exists (select 1 from public.modules where id = module_id)
on conflict (solution_id, module_id) do nothing;

-- L'offre comprend tous les modules de la solution (la licence refuse un module allumé hors de l'offre).
insert into public.offres (id, solution_id, nom, description, modules, prix_acquisition, prix_mensuel, prix_annuel, devise, offre_essai, actif, ordre)
select 'qrpoint-gratuit', 'qrpoint', 'QR Point gratuit', 'QR codes, pages mobiles, avis et statistiques. Offert par Agence Elite.',
       coalesce(array_agg(module_id order by module_id), '{}'), 0, 0, 0, 'XAF', false, true, 90
from public.solution_modules where solution_id = 'qrpoint' and par_defaut
on conflict (id) do nothing;

-- Comme toutes les solutions : l'assistant est proposé, jamais allumé d'office.
insert into public.solution_modules (solution_id, module_id, par_defaut)
select 'qrpoint', 'assistant', false where exists (select 1 from public.modules where id = 'assistant')
on conflict (solution_id, module_id) do nothing;

-- Création libre d'un espace QR Point : l'entreprise (client), l'établissement, la personne en gérant et une
-- licence gratuite sans fin. Trois espaces au plus par personne (contre les abus).
create or replace function public.qrpoint_creer_espace(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom text := btrim(coalesce(p ->> 'nom', ''));
  v_activite text := nullif(left(btrim(coalesce(p ->> 'activite', '')), 60), '');
  v_ville text := nullif(left(btrim(coalesce(p ->> 'ville', '')), 80), '');
  v_pays text := nullif(left(btrim(coalesce(p ->> 'pays', '')), 60), '');
  v_client uuid;
  v_etab uuid;
begin
  if auth.uid() is null or not public.compte_pret() then
    raise exception 'Une connexion est requise';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Informations invalides';
  end if;
  if length(v_nom) < 2 then
    raise exception 'Indiquez le nom de votre établissement';
  end if;
  if length(v_nom) > 120 then
    raise exception 'Nom trop long (120 caractères au plus)';
  end if;
  if (select count(*) from public.etablissement_membres em
      join public.etablissements e on e.id = em.etablissement_id
      where em.user_id = auth.uid() and e.solution_id = 'qrpoint') >= 3 then
    raise exception 'Vous avez déjà 3 établissements QR Point. Contactez Agence Elite pour en ajouter.';
  end if;

  insert into public.clients (nom, pays) values (v_nom, v_pays) returning id into v_client;
  -- Même suite que initialiser_etablissement, mais la licence gratuite est posée AVANT les modules
  -- (un module ne s'allume que s'il est compris dans la licence).
  insert into public.etablissements (client_id, solution_id, nom, ville)
  values (v_client, 'qrpoint', v_nom, v_ville)
  returning id into v_etab;
  insert into public.licences (etablissement_id, offre_id, formule, debut, echeance, montant, devise, note, cree_par)
  values (v_etab, 'qrpoint-gratuit', 'acquisition', current_date, null, 0, 'XAF',
          'QR Point gratuit' || coalesce(' · ' || v_activite, ''), auth.uid());
  insert into public.etablissement_modules (etablissement_id, module_id, actif, active_le, active_par, source)
  select v_etab, n.module_id, true, now(), auth.uid(), 'inclus'
  from public.niveaux_modules('qrpoint') n
  join public.solution_modules sm on sm.solution_id = 'qrpoint' and sm.module_id = n.module_id and sm.par_defaut
  order by n.niveau desc;
  insert into public.points_de_vente (etablissement_id, nom) values (v_etab, 'Caisse principale');
  insert into public.etablissement_identite (etablissement_id, nom_commercial) values (v_etab, v_nom);
  insert into public.etablissement_membres (etablissement_id, user_id, role_id)
  values (v_etab, auth.uid(), 'gerant')
  on conflict (etablissement_id, user_id) do update set role_id = 'gerant', actif = true;
  perform public.partenaires_notifier_editeurs('Nouvel espace QR Point', v_nom || coalesce(' · ' || v_ville, ''));
  return jsonb_build_object('etablissement_id', v_etab);
end
$$;
revoke execute on function public.qrpoint_creer_espace(jsonb) from public, anon;
grant execute on function public.qrpoint_creer_espace(jsonb) to authenticated;
