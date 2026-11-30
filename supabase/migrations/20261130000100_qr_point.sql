-- QR Point (2026-11-30) : le module « QR codes et avis » devient un produit autonome d'Agence Elite
-- (qrpoint.agence-elite.fr, écran src/qrpoint/). Il garde les MÊMES tables que la plateforme (qr_codes, pages_qr,
-- qr_scans, inscriptions_qr, suggestions_clients) : les QR codes déjà imprimés (The Dream…) ne changent pas.
-- Cette migration ajoute :
--   1. la solution « qrpoint » et son offre gratuite « QR Point gratuit » ;
--   2. la LISTE BLANCHE : une solution marquée liste_blanche (QR Point) ne donne QUE les droits listés dans
--      solution_permissions_autorisees, quel que soit le rôle (gérant compris). Tout le reste est refusé par la
--      base elle-même (a_permission), donc aussi sur saas.agence-elite.fr, par l'API et par les fonctions RPC ;
--   3. qrpoint_creer_espace() : une personne connectée crée elle-même son établissement QR Point (gratuit) ;
--   4. qrpoint_passer_a_offre() : passage contrôlé vers une offre Agence Elite (super admin seulement, tracé),
--      même compte, même établissement, mêmes QR codes, avis et statistiques ;
--   5. avis lisibles et marquables « lus » avec le droit QR (QR Point seulement) ;
--   6. bloc « liste » des pages mobiles (menu, tarifs, services) sans catalogue d'articles.
-- Les établissements existants (autres solutions) gardent exactement les mêmes droits.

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

-- ---------------------------------------------------------------------------
-- 2. Liste blanche des droits (deny by default)
-- ---------------------------------------------------------------------------
alter table public.solutions add column if not exists liste_blanche boolean not null default false;

create table if not exists public.solution_permissions_autorisees (
  solution_id text not null references public.solutions(id) on delete restrict,
  permission_id text not null references public.permissions(id) on delete restrict,
  primary key (solution_id, permission_id)
);
alter table public.solution_permissions_autorisees enable row level security;
-- Lecture seule pour tous les comptes ; aucune écriture possible hors migration (pas de politique d'écriture).
create policy lecture on public.solution_permissions_autorisees for select to authenticated using (true);
revoke insert, update, delete on public.solution_permissions_autorisees from anon, authenticated;

update public.solutions set liste_blanche = true where id = 'qrpoint';
-- QR Point gratuit : gérer ses QR codes, pages mobiles, statistiques et avis (caisse.menu_qr), voir et modifier
-- les informations publiques de son établissement (nom, logo, couleur). RIEN d'autre.
insert into public.solution_permissions_autorisees (solution_id, permission_id)
select 'qrpoint', p.id from public.permissions p
where p.id in ('caisse.menu_qr', 'etablissement.lire', 'etablissement.modifier')
on conflict do nothing;

-- Vrai si l'établissement est sur une solution en liste blanche (QR Point).
create or replace function public.solution_restreinte(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.etablissements e
    join public.solutions s on s.id = e.solution_id
    where e.id = p_etablissement_id and s.liste_blanche
  )
$$;
revoke execute on function public.solution_restreinte(uuid) from public, anon;
grant execute on function public.solution_restreinte(uuid) to authenticated;

-- Même règle qu'avant (membre actif, module allumé, droit du rôle ou ajusté), plus : sur une solution en liste
-- blanche, le droit doit être dans la liste. Pour toutes les autres solutions, la dernière condition est vraie :
-- rien ne change pour les clients Agence Elite existants.
create or replace function public.a_permission(p_etablissement_id uuid, p_permission_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.compte_pret() and exists (
    select 1
    from public.etablissement_membres em
    join public.permissions p on p.id = p_permission_id
    where em.etablissement_id = p_etablissement_id
      and em.user_id = auth.uid()
      and em.actif
      and public.module_actif(p_etablissement_id, p.module_id)
      and coalesce(
        (em.permissions_ajustees ->> p_permission_id)::boolean,
        exists (
          select 1 from public.role_permissions rp
          where rp.role_id = em.role_id and rp.permission_id = p_permission_id
        )
      )
  ) and (
    not public.solution_restreinte(p_etablissement_id)
    or exists (
      select 1 from public.etablissements e
      join public.solution_permissions_autorisees sp on sp.solution_id = e.solution_id
      where e.id = p_etablissement_id and sp.permission_id = p_permission_id
    )
  )
$$;

-- ---------------------------------------------------------------------------
-- 4. Passage d'un établissement QR Point vers une offre Agence Elite (montée en gamme)
--    Super admin seulement. L'établissement change de solution, une nouvelle licence remplace la licence QR Point
--    (attribuer_licence : historique dans licence_evenements, modules synchronisés). Rien n'est effacé.
-- ---------------------------------------------------------------------------
-- Le verrou « solution non modifiable » garde son effet partout, sauf une seule porte : le passage QR Point →
-- offre Agence Elite, ouvert par qrpoint_passer_a_offre (marqueur local à la transaction) et seulement depuis une
-- solution en liste blanche. Le client (entreprise) ne change jamais.
create or replace function public.verrouiller_rattachement_etablissement() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.client_id <> old.client_id then
    raise exception 'La solution et le client d''un établissement ne peuvent pas être modifiés';
  end if;
  if new.solution_id <> old.solution_id then
    if coalesce(current_setting('app.passage_qrpoint', true), '') = old.id::text
       and exists (select 1 from public.solutions where id = old.solution_id and liste_blanche)
       and not exists (select 1 from public.solutions where id = new.solution_id and liste_blanche) then
      return new;
    end if;
    raise exception 'La solution et le client d''un établissement ne peuvent pas être modifiés';
  end if;
  return new;
end $$;

create or replace function public.qrpoint_passer_a_offre(
  p_etablissement_id uuid, p_offre_id text, p_formule text default 'acquisition', p_echeance date default null,
  p_montant numeric default 0, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  etab public.etablissements%rowtype;
  offre public.offres%rowtype;
  v_licence uuid;
begin
  perform public.exiger_super_admin();
  select * into etab from public.etablissements where id = p_etablissement_id for update;
  if etab.id is null then
    raise exception 'Établissement introuvable';
  end if;
  if not public.solution_restreinte(etab.id) then
    raise exception 'Cet établissement n''est pas sur QR Point';
  end if;
  select * into offre from public.offres where id = p_offre_id;
  if offre.id is null or not offre.actif then
    raise exception 'Offre inconnue ou retirée';
  end if;
  if exists (select 1 from public.solutions where id = offre.solution_id and liste_blanche) then
    raise exception 'Choisissez une offre Agence Elite (pas une offre QR Point)';
  end if;
  perform set_config('app.passage_qrpoint', etab.id::text, true);
  update public.etablissements set solution_id = offre.solution_id where id = etab.id;
  perform set_config('app.passage_qrpoint', '', true);
  v_licence := public.attribuer_licence(etab.id, offre.id, p_formule, current_date, p_echeance, coalesce(p_montant, 0), '{}',
    null, coalesce(nullif(btrim(p_note), ''), 'Passage QR Point → ' || offre.nom));
  return v_licence;
end
$$;
revoke execute on function public.qrpoint_passer_a_offre(uuid, text, text, date, numeric, text) from public, anon;
grant execute on function public.qrpoint_passer_a_offre(uuid, text, text, date, numeric, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Avis : sur QR Point, le droit QR suffit pour les lire et les marquer lus (le droit « clôture » y est refusé).
--    Ailleurs, rien ne change (droit cloture.cloturer, comme avant).
-- ---------------------------------------------------------------------------
create policy lecture_qrpoint on public.suggestions_clients for select to authenticated
  using (public.solution_restreinte(etablissement_id) and public.a_permission(etablissement_id, 'caisse.menu_qr'));

create or replace function public.marquer_suggestion_lue(p_suggestion_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.suggestions_clients%rowtype;
begin
  select * into s from public.suggestions_clients where id = p_suggestion_id for update;
  if s.id is null then raise exception 'Avis introuvable'; end if;
  perform public.exiger_permission(s.etablissement_id,
    case when public.solution_restreinte(s.etablissement_id) then 'caisse.menu_qr' else 'cloture.cloturer' end);
  update public.suggestions_clients set lue = true where id = s.id;
end
$$;

-- ---------------------------------------------------------------------------
-- 6. Pages mobiles : bloc « liste » (même fonction qu'avant, un type de bloc en plus ; les autres blocs sont
--    vérifiés exactement comme dans la migration 20261024060000).
-- ---------------------------------------------------------------------------
create or replace function public.blocs_page_qr_verifies(p jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  b jsonb;
  r jsonb := '[]'::jsonb;
  v jsonb;
  t text;
  cle text;
  limites jsonb := '{"titre": 80, "texte": 600, "libelle": 40, "bouton": 40, "merci": 200, "valeur": 300,
                     "instagram": 300, "facebook": 300, "tiktok": 300, "youtube": 300, "whatsapp": 25,
                     "reseau": 64, "mot_de_passe": 64}'::jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'array' then
    raise exception 'Page invalide';
  end if;
  if jsonb_array_length(p) > 25 then
    raise exception 'Pas plus de 25 blocs sur la page';
  end if;
  for b in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(b) <> 'object' then
      raise exception 'Bloc invalide';
    end if;
    t := b ->> 'type';
    if t is null or t not in ('entete', 'texte', 'bouton', 'menu', 'formulaire', 'reseaux', 'wifi', 'liste') then
      raise exception 'Type de bloc inconnu';
    end if;
    v := jsonb_build_object('type', t);
    foreach cle in array array['titre', 'texte', 'libelle', 'bouton', 'merci', 'valeur'] loop
      if b ? cle and jsonb_typeof(b -> cle) = 'string' and btrim(b ->> cle) <> '' then
        if length(b ->> cle) > (limites ->> cle)::integer then
          raise exception 'Texte trop long dans un bloc (% caractères au plus)', limites ->> cle;
        end if;
        v := v || jsonb_build_object(cle, btrim(b ->> cle));
      end if;
    end loop;
    foreach cle in array array['logo', 'email', 'anniversaire', 'message', 'recherche'] loop
      if jsonb_typeof(b -> cle) = 'boolean' then
        v := v || jsonb_build_object(cle, (b ->> cle)::boolean);
      end if;
    end loop;
    if t = 'bouton' then
      if coalesce(b ->> 'action', '') not in ('destination', 'lien', 'whatsapp', 'appel', 'menu') then
        raise exception 'Bouton : choisissez ce qu''il ouvre';
      end if;
      if not v ? 'libelle' then
        raise exception 'Bouton : écrivez le texte du bouton';
      end if;
      v := v || jsonb_build_object('action', b ->> 'action');
      if b ->> 'action' = 'lien' and coalesce(v ->> 'valeur', '') !~ '^https?://[^[:space:]/?#.][^[:space:]]*$' then
        raise exception 'Bouton « % » : le lien doit commencer par https://', v ->> 'libelle';
      end if;
      if b ->> 'action' in ('whatsapp', 'appel') then
        if coalesce(public.numero_qr(v ->> 'valeur'), '') !~ '^[0-9]{8,15}$' then
          raise exception 'Bouton « % » : numéro invalide, mettez l''indicatif du pays (ex. 242 06 123 45 67)', v ->> 'libelle';
        end if;
        v := v || jsonb_build_object('valeur', public.numero_qr(v ->> 'valeur'));
      elsif b ->> 'action' in ('destination', 'menu') then
        v := v - 'valeur';
      end if;
    end if;
    -- Menu en cartes (migration 20261024060000) : affichage, titre et masquage par rayon, ordre des rayons.
    -- Clé d'un rayon : son identifiant, ou « autres » pour les articles sans rayon.
    if t = 'menu' then
      if b ? 'affichage' then
        if coalesce(b ->> 'affichage', '') not in ('cartes', 'liste') then
          raise exception 'Menu : affichage « cartes » ou « liste »';
        end if;
        v := v || jsonb_build_object('affichage', b ->> 'affichage');
      end if;
      if jsonb_typeof(b -> 'cartes') = 'object' then
        if (select count(*) from jsonb_object_keys(b -> 'cartes')) > 100 then
          raise exception 'Menu : 100 rayons au plus';
        end if;
        declare
          k text;
          c jsonb;
          propre jsonb := '{}'::jsonb;
          une jsonb;
        begin
          for k, c in select key, value from jsonb_each(b -> 'cartes') loop
            if k !~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|autres)$' or jsonb_typeof(c) <> 'object' then
              raise exception 'Menu : rayon inconnu';
            end if;
            une := '{}'::jsonb;
            if jsonb_typeof(c -> 'titre') = 'string' and btrim(c ->> 'titre') <> '' then
              if length(c ->> 'titre') > 60 then
                raise exception 'Menu : titre de carte trop long (60 caractères au plus)';
              end if;
              une := une || jsonb_build_object('titre', btrim(c ->> 'titre'));
            end if;
            if jsonb_typeof(c -> 'cache') = 'boolean' and (c ->> 'cache')::boolean then
              une := une || jsonb_build_object('cache', true);
            end if;
            if une <> '{}'::jsonb then
              propre := propre || jsonb_build_object(k, une);
            end if;
          end loop;
          if propre <> '{}'::jsonb then
            v := v || jsonb_build_object('cartes', propre);
          end if;
        end;
      end if;
      if jsonb_typeof(b -> 'ordre') = 'array' then
        if jsonb_array_length(b -> 'ordre') > 100 or exists (
          select 1 from jsonb_array_elements(b -> 'ordre') x
          where jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|autres)$') then
          raise exception 'Menu : ordre des rayons invalide';
        end if;
        if jsonb_array_length(b -> 'ordre') > 0 then
          v := v || jsonb_build_object('ordre', b -> 'ordre');
        end if;
      end if;
    end if;
    -- Liste (QR Point, 2026-11-30) : menu, tarifs, services… écrits à la main, sans catalogue d'articles.
    -- sections : [{ titre, lignes : [{ nom, prix, detail }] }] ; le prix est un texte libre (« 2 500 F », « dès 10 000 »).
    if t = 'liste' then
      if jsonb_typeof(b -> 'sections') = 'array' then
        if jsonb_array_length(b -> 'sections') > 20 then
          raise exception 'Liste : 20 parties au plus';
        end if;
        declare
          sec jsonb;
          lig jsonb;
          propres jsonb := '[]'::jsonb;
          lignes jsonb;
          une jsonb;
          k text;
          lim jsonb := '{"nom": 80, "prix": 30, "detail": 160}'::jsonb;
        begin
          for sec in select value from jsonb_array_elements(b -> 'sections') loop
            if jsonb_typeof(sec) <> 'object' then
              raise exception 'Liste : partie invalide';
            end if;
            if jsonb_typeof(sec -> 'titre') = 'string' and length(sec ->> 'titre') > 60 then
              raise exception 'Liste : titre de partie trop long (60 caractères au plus)';
            end if;
            lignes := '[]'::jsonb;
            if jsonb_typeof(sec -> 'lignes') = 'array' then
              if jsonb_array_length(sec -> 'lignes') > 60 then
                raise exception 'Liste : 60 lignes au plus par partie';
              end if;
              for lig in select value from jsonb_array_elements(sec -> 'lignes') loop
                if jsonb_typeof(lig) <> 'object' then
                  raise exception 'Liste : ligne invalide';
                end if;
                une := '{}'::jsonb;
                foreach k in array array['nom', 'prix', 'detail'] loop
                  if jsonb_typeof(lig -> k) = 'string' and btrim(lig ->> k) <> '' then
                    if length(lig ->> k) > (lim ->> k)::integer then
                      raise exception 'Liste : texte trop long (% caractères au plus)', lim ->> k;
                    end if;
                    une := une || jsonb_build_object(k, btrim(lig ->> k));
                  end if;
                end loop;
                if une ? 'nom' then
                  lignes := lignes || jsonb_build_array(une);
                end if;
              end loop;
            end if;
            propres := propres || jsonb_build_array(jsonb_build_object('lignes', lignes)
              || case when jsonb_typeof(sec -> 'titre') = 'string' and btrim(sec ->> 'titre') <> ''
                      then jsonb_build_object('titre', btrim(sec ->> 'titre')) else '{}'::jsonb end);
          end loop;
          v := v || jsonb_build_object('sections', propres);
        end;
      else
        v := v || jsonb_build_object('sections', '[]'::jsonb);
      end if;
    end if;
    if t = 'reseaux' then
      foreach cle in array array['instagram', 'facebook', 'tiktok', 'youtube'] loop
        if jsonb_typeof(b -> cle) = 'string' and btrim(b ->> cle) <> '' then
          if length(b ->> cle) > 300 or btrim(b ->> cle) !~ '^https?://[^[:space:]/?#.][^[:space:]]*$' then
            raise exception 'Réseaux sociaux : le lien % doit commencer par https://', initcap(cle);
          end if;
          v := v || jsonb_build_object(cle, btrim(b ->> cle));
        end if;
      end loop;
      if jsonb_typeof(b -> 'whatsapp') = 'string' and btrim(b ->> 'whatsapp') <> '' then
        if coalesce(public.numero_qr(b ->> 'whatsapp'), '') !~ '^[0-9]{8,15}$' then
          raise exception 'Réseaux sociaux : numéro WhatsApp invalide, mettez l''indicatif du pays (ex. 242 06 123 45 67)';
        end if;
        v := v || jsonb_build_object('whatsapp', public.numero_qr(b ->> 'whatsapp'));
      end if;
    end if;
    if t = 'wifi' then
      foreach cle in array array['reseau', 'mot_de_passe'] loop
        if jsonb_typeof(b -> cle) = 'string' and btrim(b ->> cle) <> '' then
          if length(b ->> cle) > 64 then
            raise exception 'Wi-Fi : 64 caractères au plus';
          end if;
          v := v || jsonb_build_object(cle, b ->> cle);
        end if;
      end loop;
      if not v ? 'reseau' then
        raise exception 'Wi-Fi : écrivez le nom du Wi-Fi';
      end if;
    end if;
    r := r || jsonb_build_array(v);
  end loop;
  if (select count(*) from jsonb_array_elements(r) x where x ->> 'type' = 'formulaire') > 1 then
    raise exception 'Un seul formulaire par page';
  end if;
  return r;
end
$$;

-- ---------------------------------------------------------------------------
-- 7. Limites de taille (audit pré-production du 2026-11-30). L'inscription à QR Point est libre et gratuite : la base
--    refuse elle-même les contenus trop lourds, par l'écran, par l'API et par les écritures directes. Ces règles ne
--    s'appliquent qu'aux établissements d'une solution en liste blanche (QR Point) ; les autres clients ne changent pas.
-- ---------------------------------------------------------------------------
-- Poids réel (en octets) d'une image envoyée en « data:image/…;base64,… » ; ailleurs, la longueur du texte.
create or replace function public.taille_image(p text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p is null then 0
    when p ~ '^data:[^,]*;base64,' then (length(substring(p from position(',' in p) + 1)) * 3 / 4)::integer
    else octet_length(p)
  end
$$;
revoke execute on function public.taille_image(text) from public, anon;

create or replace function public.qrpoint_limiter_ecriture()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  j jsonb := to_jsonb(new);
  v_max integer := tg_argv[0]::integer;
  v_etab uuid := coalesce(
    nullif(j ->> 'etablissement_id', '')::uuid,
    case when tg_table_name = 'etablissements' then (j ->> 'id')::uuid end);
begin
  if v_etab is null or not public.solution_restreinte(v_etab) then
    return new;
  end if;
  -- Une ligne réécrite à l'identique (ou déjà là avant ces règles) n'est pas bloquée.
  if tg_op = 'UPDATE' and to_jsonb(old) = j then
    return new;
  end if;
  if tg_table_name = 'etablissement_identite' and public.taille_image(j ->> 'logo_url') > 300 * 1024 then
    raise exception 'Logo trop lourd : 300 Ko au plus. Choisissez une image plus petite.' using errcode = '22001';
  end if;
  if octet_length(j::text) > v_max then
    raise exception 'Contenu trop volumineux (% Ko au plus)', v_max / 1000 using errcode = '22001';
  end if;
  if tg_op = 'INSERT' then
    if tg_table_name = 'points_de_vente'
       and (select count(*) from public.points_de_vente where etablissement_id = v_etab) >= 3 then
      raise exception 'QR Point : 3 points de vente au plus' using errcode = '54000';
    end if;
    if tg_table_name = 'evenements'
       and (select count(*) from public.evenements where etablissement_id = v_etab and cree_le > now() - interval '1 day') >= 500 then
      raise exception 'Trop d''événements aujourd''hui : réessayez demain' using errcode = '54000';
    end if;
    -- Menu tiré des articles et QR codes des tables : ils ont besoin du catalogue, fermé sur QR Point.
    if tg_table_name = 'emplacements_qr' then
      raise exception 'Le menu des articles et les QR codes des tables ne sont pas disponibles sur QR Point : utilisez une page mobile avec une « Liste avec prix »'
        using errcode = '42501';
    end if;
    if tg_table_name = 'qr_codes' and j ->> 'type' = 'menu' then
      raise exception 'Le menu des articles n''est pas disponible sur QR Point : utilisez une page mobile avec une « Liste avec prix »'
        using errcode = '42501';
    end if;
  end if;
  return new;
end
$$;
revoke execute on function public.qrpoint_limiter_ecriture() from public, anon, authenticated;

-- Taille maximale d'une ligne (texte JSON de la ligne, en octets) par table où un compte QR Point peut écrire.
create trigger qrpoint_limite before insert or update on public.etablissement_identite
  for each row execute function public.qrpoint_limiter_ecriture('450000');
create trigger qrpoint_limite before insert or update on public.etablissements
  for each row execute function public.qrpoint_limiter_ecriture('8000');
create trigger qrpoint_limite before insert or update on public.points_de_vente
  for each row execute function public.qrpoint_limiter_ecriture('2000');
create trigger qrpoint_limite before insert or update on public.etablissement_parametres
  for each row execute function public.qrpoint_limiter_ecriture('20000');
create trigger qrpoint_limite before insert on public.evenements
  for each row execute function public.qrpoint_limiter_ecriture('4000');
create trigger qrpoint_limite before insert or update on public.qr_codes
  for each row execute function public.qrpoint_limiter_ecriture('10000');
create trigger qrpoint_limite before insert or update on public.menus_qr
  for each row execute function public.qrpoint_limiter_ecriture('10000');
create trigger qrpoint_limite before insert or update on public.emplacements_qr
  for each row execute function public.qrpoint_limiter_ecriture('2000');

-- Profil de chaque compte (inscription libre) : textes et photo de taille raisonnable. Seule une valeur nouvelle ou
-- modifiée est vérifiée : un profil existant n'est jamais bloqué pour ce qu'il contenait déjà.
create or replace function public.profils_limiter_taille()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n jsonb := to_jsonb(new);
  o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  cle text;
begin
  foreach cle in array array['nom_complet', 'prenom', 'nom', 'nom_affiche', 'initiales', 'telephone', 'fonction', 'langue'] loop
    if n ? cle and (n -> cle) is distinct from (o -> cle) and length(n ->> cle) > 120 then
      raise exception 'Texte trop long dans le profil (120 caractères au plus)' using errcode = '22001';
    end if;
  end loop;
  if n ? 'avatar_url' and (n -> 'avatar_url') is distinct from (o -> 'avatar_url') and public.taille_image(n ->> 'avatar_url') > 300 * 1024 then
    raise exception 'Photo trop lourde : 300 Ko au plus' using errcode = '22001';
  end if;
  if n ? 'preferences' and (n -> 'preferences') is distinct from (o -> 'preferences') and octet_length((n -> 'preferences')::text) > 20000 then
    raise exception 'Préférences trop volumineuses' using errcode = '22001';
  end if;
  return new;
end
$$;
revoke execute on function public.profils_limiter_taille() from public, anon, authenticated;
create trigger profils_limite_taille before insert or update on public.profils
  for each row execute function public.profils_limiter_taille();

-- ---------------------------------------------------------------------------
-- 8. Signature « Fait avec QR Point » : seulement sur les pages publiques d'un établissement QR Point. La page
--    publique demande, avec le jeton du QR code (ou de la table), si l'établissement est sur QR Point. Rien d'autre
--    n'est révélé.
-- ---------------------------------------------------------------------------
create or replace function public.jeton_qrpoint(p_jeton text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.qr_codes q
    where q.jeton = lower(btrim(coalesce(p_jeton, ''))) and public.solution_restreinte(q.etablissement_id)
  ) or exists (
    select 1 from public.emplacements_qr e
    where e.jeton = lower(btrim(coalesce(p_jeton, ''))) and public.solution_restreinte(e.etablissement_id)
  )
$$;
revoke execute on function public.jeton_qrpoint(text) from public;
grant execute on function public.jeton_qrpoint(text) to anon, authenticated;
