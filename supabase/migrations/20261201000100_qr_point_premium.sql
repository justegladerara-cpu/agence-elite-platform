-- QR Point Premium, sprint 1 (2026-12-01). Tout est AJOUTÉ : rien n'est modifié ni retiré pour les établissements
-- existants (The Dream, Hôtel 2i, STP2i, plateforme). Aucun paiement réel.
--   1. Offres Free / Premium et liste des fonctions (feature flags) au même endroit, dans la base.
--      Premium = un abonnement QR Point à part : la licence « qrpoint-gratuit » ne change jamais. Quand Premium
--      s'arrête, l'établissement repasse en Free ; ses QR codes ne sont JAMAIS coupés par une date.
--   2. Demandes d'accès envoyées depuis la page d'accueil (sans compte), lues par le super admin.
--   3. Campagnes et favoris pour ranger les QR codes.
--   4. Lien court servi par Cloudflare (/m/<jeton>) : redirection immédiate, pays / ville approximative / source
--      notés avec le scan (jamais de GPS, jamais d'adresse IP gardée).

-- ---------------------------------------------------------------------------
-- 1. Offres et fonctions
-- ---------------------------------------------------------------------------
create table public.qrpoint_plans (
  id text primary key check (id in ('free', 'premium')),
  nom text not null,
  prix_mensuel numeric(14, 2) not null default 0 check (prix_mensuel >= 0),
  devise text not null default 'XAF',
  -- Limites anti-abus (null = pas de limite). Vérifiées par la base.
  limites jsonb not null default '{}'::jsonb check (jsonb_typeof(limites) = 'object'),
  ordre integer not null default 0
);
insert into public.qrpoint_plans (id, nom, prix_mensuel, limites, ordre) values
  ('free', 'Free', 0, '{"qr_codes": 100, "campagnes": 0}', 1),
  ('premium', 'Premium', 5000, '{"qr_codes": 2000, "campagnes": 200}', 2);

create table public.qrpoint_fonctions (
  id text primary key check (id ~ '^[a-z0-9_.-]+$'),
  libelle text not null,
  plan_min text not null references public.qrpoint_plans(id) on delete restrict,
  -- 'bientot' : en préparation, jamais permise tant qu'elle n'est pas passée à 'disponible'.
  etat text not null default 'bientot' check (etat in ('disponible', 'bientot')),
  ordre integer not null default 0
);
insert into public.qrpoint_fonctions (id, libelle, plan_min, etat, ordre) values
  ('qr.dynamiques', 'QR codes modifiables après impression', 'free', 'disponible', 10),
  ('qr.design', 'Couleurs, formes, cadre et logo', 'free', 'disponible', 20),
  ('pages.blocs', 'Pages mobiles avec blocs', 'free', 'disponible', 30),
  ('stats.essentielles', 'Scans par jour, heure et appareil', 'free', 'disponible', 40),
  ('avis', 'Avis des clients', 'free', 'disponible', 50),
  ('inscrits', 'Clients inscrits et export CSV', 'free', 'disponible', 60),
  ('qr.favoris', 'Favoris', 'free', 'disponible', 70),
  ('support.prioritaire', 'Aide prioritaire', 'premium', 'disponible', 100),
  ('qr.campagnes', 'Campagnes', 'premium', 'disponible', 110),
  ('stats.avancees', 'Pays, ville, source, campagnes', 'premium', 'bientot', 120),
  ('pages.createur', 'Créateur de pages complet', 'premium', 'bientot', 130),
  ('marque.blanche', 'Sans la signature QR Point', 'premium', 'bientot', 140),
  ('equipe', 'Plusieurs établissements et équipe', 'premium', 'bientot', 150),
  ('rapports.pdf', 'Rapports PDF et supports à imprimer', 'premium', 'bientot', 160);

alter table public.qrpoint_plans enable row level security;
alter table public.qrpoint_fonctions enable row level security;
-- Catalogue public (affiché sur la page d'accueil), en lecture seule.
create policy qrpoint_plans_lecture on public.qrpoint_plans for select to anon, authenticated using (true);
create policy qrpoint_fonctions_lecture on public.qrpoint_fonctions for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.qrpoint_plans, public.qrpoint_fonctions from anon, authenticated;
grant select on public.qrpoint_plans, public.qrpoint_fonctions to anon, authenticated;

-- Abonnement Premium d'un établissement QR Point (une ligne au plus). Écrit seulement par le super admin.
create table public.qrpoint_abonnements (
  etablissement_id uuid primary key references public.etablissements(id) on delete restrict,
  plan text not null default 'premium' references public.qrpoint_plans(id) on delete restrict check (plan = 'premium'),
  debut date not null default current_date,
  fin date not null,
  montant numeric(14, 2) not null default 0 check (montant >= 0),
  note text check (note is null or length(note) <= 300),
  modifie_par uuid references auth.users(id) on delete restrict,
  modifie_le timestamptz not null default now(),
  check (fin >= debut)
);
alter table public.qrpoint_abonnements enable row level security;
create policy qrpoint_abonnements_lecture on public.qrpoint_abonnements for select to authenticated
  using (public.a_permission(etablissement_id, 'caisse.menu_qr') or public.est_super_admin());
revoke insert, update, delete, truncate on public.qrpoint_abonnements from anon, authenticated;
grant select on public.qrpoint_abonnements to authenticated;

-- Historique des changements d'offre (ajout seulement).
create table public.qrpoint_abonnements_journal (
  id bigint generated always as identity primary key,
  etablissement_id uuid not null references public.etablissements(id) on delete restrict,
  plan text not null references public.qrpoint_plans(id) on delete restrict,
  debut date,
  fin date,
  montant numeric(14, 2),
  note text,
  acteur uuid references auth.users(id) on delete restrict,
  cree_le timestamptz not null default now()
);
create index qrpoint_abonnements_journal_idx on public.qrpoint_abonnements_journal (etablissement_id, cree_le desc);
alter table public.qrpoint_abonnements_journal enable row level security;
revoke all on public.qrpoint_abonnements_journal from anon, authenticated;
create trigger qrpoint_abonnements_journal_immuable before update or delete on public.qrpoint_abonnements_journal
  for each row execute function public.qrpoint_journal_immuable();

-- Offre en cours : 'premium' si un abonnement court encore (date du lieu de l'établissement), sinon 'free'.
-- Usage interne (pas de contrôle d'accès ici) : les fonctions publiques ci-dessous contrôlent.
create function public.qrpoint_plan_de(p_etablissement_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (
    select 1 from public.qrpoint_abonnements a
    where a.etablissement_id = p_etablissement_id and a.fin >= public.date_locale(p_etablissement_id)
  ) then 'premium' else 'free' end
$$;
revoke execute on function public.qrpoint_plan_de(uuid) from public, anon, authenticated;

create function public.qrpoint_permise_de(p_etablissement_id uuid, p_fonction text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select f.etat = 'disponible' and (f.plan_min = 'free' or public.qrpoint_plan_de(p_etablissement_id) = 'premium')
    from public.qrpoint_fonctions f where f.id = p_fonction), false)
$$;
revoke execute on function public.qrpoint_permise_de(uuid, text) from public, anon, authenticated;

create function public.qrpoint_limite_de(p_etablissement_id uuid, p_limite text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select nullif(p.limites ->> p_limite, '')::integer
  from public.qrpoint_plans p where p.id = public.qrpoint_plan_de(p_etablissement_id)
$$;
revoke execute on function public.qrpoint_limite_de(uuid, text) from public, anon, authenticated;

-- Pour l'écran : l'offre de l'établissement, ses limites et chaque fonction (permise ou non, disponible ou bientôt).
create function public.qrpoint_mon_offre(p_etablissement_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_plan text;
begin
  if not public.a_permission(p_etablissement_id, 'caisse.menu_qr') and not public.est_super_admin() then
    raise exception 'Permission refusée' using errcode = '42501';
  end if;
  v_plan := public.qrpoint_plan_de(p_etablissement_id);
  return jsonb_build_object(
    'plan', v_plan,
    'fin', (select a.fin from public.qrpoint_abonnements a where a.etablissement_id = p_etablissement_id),
    'limites', (select p.limites from public.qrpoint_plans p where p.id = v_plan),
    'qr_codes', (select count(*) from public.qr_codes q where q.etablissement_id = p_etablissement_id),
    'fonctions', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'libelle', f.libelle, 'plan_min', f.plan_min, 'etat', f.etat,
        'permise', public.qrpoint_permise_de(p_etablissement_id, f.id)) order by f.ordre)
      from public.qrpoint_fonctions f), '[]'::jsonb));
end
$$;
revoke execute on function public.qrpoint_mon_offre(uuid) from public, anon;
grant execute on function public.qrpoint_mon_offre(uuid) to authenticated;

create function public.qrpoint_fonction_permise(p_etablissement_id uuid, p_fonction text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.a_permission(p_etablissement_id, 'caisse.menu_qr') and not public.est_super_admin() then
    return false;
  end if;
  return public.qrpoint_permise_de(p_etablissement_id, p_fonction);
end
$$;
revoke execute on function public.qrpoint_fonction_permise(uuid, text) from public, anon;
grant execute on function public.qrpoint_fonction_permise(uuid, text) to authenticated;

-- Super admin : passer un établissement QR Point en Premium (jusqu'à une date) ou le remettre en Free.
create function public.qrpoint_admin_definir_offre(p_etablissement_id uuid, p_plan text, p_fin date default null,
  p_montant numeric default 0, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 300), '');
begin
  perform public.exiger_super_admin();
  if not exists (select 1 from public.etablissements e where e.id = p_etablissement_id and e.solution_id = 'qrpoint') then
    raise exception 'Cet établissement n''est pas un établissement QR Point';
  end if;
  if p_plan = 'free' then
    delete from public.qrpoint_abonnements where etablissement_id = p_etablissement_id;
    insert into public.qrpoint_abonnements_journal (etablissement_id, plan, note, acteur)
    values (p_etablissement_id, 'free', v_note, auth.uid());
  elsif p_plan = 'premium' then
    if p_fin is null or p_fin < public.date_locale(p_etablissement_id) then
      raise exception 'Indiquez une date de fin (aujourd''hui ou plus tard)';
    end if;
    if coalesce(p_montant, 0) < 0 then
      raise exception 'Le montant ne peut pas être négatif';
    end if;
    insert into public.qrpoint_abonnements (etablissement_id, plan, debut, fin, montant, note, modifie_par, modifie_le)
    values (p_etablissement_id, 'premium', least(current_date, p_fin), p_fin, coalesce(p_montant, 0), v_note, auth.uid(), now())
    on conflict (etablissement_id) do update
      set fin = excluded.fin, montant = excluded.montant, note = excluded.note,
          modifie_par = excluded.modifie_par, modifie_le = now();
    insert into public.qrpoint_abonnements_journal (etablissement_id, plan, debut, fin, montant, note, acteur)
    values (p_etablissement_id, 'premium', least(current_date, p_fin), p_fin, coalesce(p_montant, 0), v_note, auth.uid());
  else
    raise exception 'Offre inconnue : free ou premium';
  end if;
  return public.qrpoint_mon_offre(p_etablissement_id);
end
$$;
revoke execute on function public.qrpoint_admin_definir_offre(uuid, text, date, numeric, text) from public, anon;
grant execute on function public.qrpoint_admin_definir_offre(uuid, text, date, numeric, text) to authenticated;

-- Limite anti-abus du nombre de QR codes (établissements QR Point seulement, à la création ; rien n'est retiré).
create function public.qrpoint_limite_qr_codes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer;
begin
  if not public.solution_restreinte(new.etablissement_id) then
    return new;
  end if;
  v_max := public.qrpoint_limite_de(new.etablissement_id, 'qr_codes');
  if v_max is not null and (select count(*) from public.qr_codes where etablissement_id = new.etablissement_id) >= v_max then
    raise exception 'Limite atteinte : % QR codes au plus avec votre offre', v_max using errcode = '54000';
  end if;
  return new;
end
$$;
revoke execute on function public.qrpoint_limite_qr_codes() from public, anon, authenticated;
create trigger qrpoint_limite_qr_codes before insert on public.qr_codes
  for each row execute function public.qrpoint_limite_qr_codes();

-- ---------------------------------------------------------------------------
-- 2. Demandes d'accès (page d'accueil, sans compte)
-- ---------------------------------------------------------------------------
create table public.qrpoint_demandes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 2 and 80),
  etablissement text check (etablissement is null or length(etablissement) <= 80),
  metier text check (metier is null or length(metier) <= 40),
  ville text check (ville is null or length(ville) <= 80),
  telephone text check (telephone is null or length(telephone) <= 25),
  email text check (email is null or length(email) <= 120),
  offre text not null default 'free' references public.qrpoint_plans(id) on delete restrict,
  message text check (message is null or length(message) <= 800),
  type text not null default 'acces' check (type in ('acces', 'contact')),
  statut text not null default 'nouvelle' check (statut in ('nouvelle', 'en_cours', 'acceptee', 'refusee', 'archivee')),
  note_admin text check (note_admin is null or length(note_admin) <= 500),
  -- Empreinte du contact (md5 de l'e-mail ou du numéro) : sert seulement à limiter les envois répétés.
  empreinte text not null check (empreinte ~ '^[a-f0-9]{32}$'),
  cree_le timestamptz not null default now(),
  traite_le timestamptz,
  traite_par uuid references auth.users(id) on delete restrict,
  check (telephone is not null or email is not null)
);
create index qrpoint_demandes_statut_idx on public.qrpoint_demandes (statut, cree_le desc);
create index qrpoint_demandes_empreinte_idx on public.qrpoint_demandes (empreinte, cree_le desc);
alter table public.qrpoint_demandes enable row level security;
revoke all on public.qrpoint_demandes from anon, authenticated;

create function public.qrpoint_demander_acces(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := lower(coalesce(p ->> 'type', 'acces'));
  v_nom text := nullif(btrim(coalesce(p ->> 'nom', '')), '');
  v_etab text := nullif(left(btrim(coalesce(p ->> 'etablissement', '')), 80), '');
  v_metier text := nullif(left(btrim(coalesce(p ->> 'metier', '')), 40), '');
  v_ville text := nullif(left(btrim(coalesce(p ->> 'ville', '')), 80), '');
  v_tel text := nullif(left(btrim(coalesce(p ->> 'telephone', '')), 25), '');
  v_chiffres text := regexp_replace(coalesce(p ->> 'telephone', ''), '\D', '', 'g');
  v_email text := nullif(lower(left(btrim(coalesce(p ->> 'email', '')), 120)), '');
  v_offre text := case when p ->> 'offre' = 'premium' then 'premium' else 'free' end;
  v_message text := nullif(left(btrim(coalesce(p ->> 'message', '')), 800), '');
  v_empreinte text;
begin
  if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text) > 4000 then
    raise exception 'Demande invalide';
  end if;
  if t not in ('acces', 'contact') then
    raise exception 'Demande invalide';
  end if;
  if v_nom is null or length(v_nom) < 2 or length(v_nom) > 80 then
    raise exception 'Écrivez votre nom';
  end if;
  if t = 'acces' and v_etab is null then
    raise exception 'Écrivez le nom de votre établissement';
  end if;
  if v_tel is null and v_email is null then
    raise exception 'Donnez au moins un téléphone ou un e-mail';
  end if;
  if v_tel is not null and length(v_chiffres) < 8 then
    raise exception 'Ce numéro paraît trop court';
  end if;
  if v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Cette adresse e-mail paraît fausse';
  end if;
  if t = 'contact' and v_message is null then
    raise exception 'Écrivez votre question';
  end if;
  v_empreinte := md5(coalesce(v_email, v_chiffres));
  -- Anti-abus : 3 demandes par contact et par jour, 120 demandes par heure au total.
  if (select count(*) from public.qrpoint_demandes d where d.empreinte = v_empreinte and d.cree_le > now() - interval '1 day') >= 3
     or (select count(*) from public.qrpoint_demandes d where d.cree_le > now() - interval '1 hour') >= 120 then
    raise exception 'Nous avons déjà reçu votre demande. Nous vous répondons bientôt.' using errcode = '54000';
  end if;
  insert into public.qrpoint_demandes (nom, etablissement, metier, ville, telephone, email, offre, message, type, empreinte)
  values (v_nom, v_etab, v_metier, v_ville, v_tel, v_email, v_offre, v_message, t, v_empreinte);
  return jsonb_build_object('ok', true);
end
$$;
revoke execute on function public.qrpoint_demander_acces(jsonb) from public;
grant execute on function public.qrpoint_demander_acces(jsonb) to anon, authenticated;

create function public.qrpoint_admin_demandes(p_statut text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(d) - 'empreinte' order by d.cree_le desc)
    from (select * from public.qrpoint_demandes
          where p_statut is null or statut = p_statut
          order by cree_le desc limit 500) d), '[]'::jsonb);
end
$$;
revoke execute on function public.qrpoint_admin_demandes(text) from public, anon;
grant execute on function public.qrpoint_admin_demandes(text) to authenticated;

create function public.qrpoint_admin_traiter_demande(p_id uuid, p_statut text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  if p_statut not in ('nouvelle', 'en_cours', 'acceptee', 'refusee', 'archivee') then
    raise exception 'Statut inconnu';
  end if;
  update public.qrpoint_demandes
  set statut = p_statut, note_admin = nullif(left(btrim(coalesce(p_note, '')), 500), ''), traite_le = now(), traite_par = auth.uid()
  where id = p_id;
  if not found then
    raise exception 'Demande introuvable';
  end if;
end
$$;
revoke execute on function public.qrpoint_admin_traiter_demande(uuid, text, text) from public, anon;
grant execute on function public.qrpoint_admin_traiter_demande(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Campagnes et favoris
-- ---------------------------------------------------------------------------
create table public.qr_campagnes (
  id uuid primary key default gen_random_uuid(),
  etablissement_id uuid not null references public.etablissements(id) on delete restrict,
  nom text not null check (length(btrim(nom)) between 1 and 60),
  description text check (description is null or length(description) <= 300),
  couleur text check (couleur is null or couleur ~ '^#[0-9a-fA-F]{6}$'),
  archivee boolean not null default false,
  cree_par uuid references auth.users(id) on delete restrict,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index qr_campagnes_nom on public.qr_campagnes (etablissement_id, lower(btrim(nom)));
create trigger qr_campagnes_modifie_le before update on public.qr_campagnes for each row execute function public.fixer_modifie_le();
alter table public.qr_campagnes enable row level security;
create policy qr_campagnes_lecture on public.qr_campagnes for select to authenticated
  using (public.a_permission(etablissement_id, 'caisse.menu_qr'));
revoke insert, update, delete, truncate on public.qr_campagnes from anon, authenticated;
grant select on public.qr_campagnes to authenticated;

alter table public.qr_codes add column campagne_id uuid references public.qr_campagnes(id) on delete restrict;
alter table public.qr_codes add column favori boolean not null default false;
create index qr_codes_campagne_idx on public.qr_codes (campagne_id) where campagne_id is not null;

-- Une campagne appartient au même établissement que le QR code.
create function public.qr_codes_verifier_campagne()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.campagne_id is not null and not exists (
    select 1 from public.qr_campagnes c where c.id = new.campagne_id and c.etablissement_id = new.etablissement_id) then
    raise exception 'Campagne inconnue pour cet établissement';
  end if;
  return new;
end
$$;
create trigger qr_codes_verifier_campagne before insert or update of campagne_id, etablissement_id on public.qr_codes
  for each row execute function public.qr_codes_verifier_campagne();

-- Campagnes : sur QR Point, réservées à Premium ; ailleurs (offres Agence Elite), permises avec le droit QR.
create function public.qr_campagnes_permises(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.a_permission(p_etablissement_id, 'caisse.menu_qr')
     and (not public.solution_restreinte(p_etablissement_id) or public.qrpoint_permise_de(p_etablissement_id, 'qr.campagnes'))
$$;
revoke execute on function public.qr_campagnes_permises(uuid) from public, anon, authenticated;

create function public.qr_enregistrer_campagne(p_etablissement_id uuid, p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_nom text := btrim(coalesce(p ->> 'nom', ''));
  v_desc text := nullif(left(btrim(coalesce(p ->> 'description', '')), 300), '');
  v_couleur text := nullif(p ->> 'couleur', '');
  v_max integer;
begin
  if not public.a_permission(p_etablissement_id, 'caisse.menu_qr') then
    raise exception 'Permission refusée' using errcode = '42501';
  end if;
  if not public.qr_campagnes_permises(p_etablissement_id) then
    raise exception 'Les campagnes font partie de QR Point Premium' using errcode = '42501';
  end if;
  if length(v_nom) not between 1 and 60 then
    raise exception 'Nom de campagne : 1 à 60 caractères';
  end if;
  if v_couleur is not null and v_couleur !~ '^#[0-9a-fA-F]{6}$' then
    v_couleur := null;
  end if;
  if v_id is null then
    if public.solution_restreinte(p_etablissement_id) then
      v_max := public.qrpoint_limite_de(p_etablissement_id, 'campagnes');
      if v_max is not null and (select count(*) from public.qr_campagnes where etablissement_id = p_etablissement_id) >= v_max then
        raise exception 'Limite atteinte : % campagnes au plus', v_max using errcode = '54000';
      end if;
    end if;
    insert into public.qr_campagnes (etablissement_id, nom, description, couleur, cree_par)
    values (p_etablissement_id, v_nom, v_desc, v_couleur, auth.uid())
    returning id into v_id;
  else
    update public.qr_campagnes
    set nom = v_nom, description = v_desc, couleur = v_couleur,
        archivee = coalesce((p ->> 'archivee')::boolean, archivee)
    where id = v_id and etablissement_id = p_etablissement_id;
    if not found then
      raise exception 'Campagne introuvable';
    end if;
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'Une campagne porte déjà ce nom';
end
$$;
revoke execute on function public.qr_enregistrer_campagne(uuid, jsonb) from public, anon;
grant execute on function public.qr_enregistrer_campagne(uuid, jsonb) to authenticated;

-- Ranger un QR code : campagne (ou aucune) et favori. p_campagne vide = retirer de la campagne.
create function public.qr_ranger(p_qr_code_id uuid, p_campagne_id uuid default null, p_favori boolean default null,
  p_changer_campagne boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_etab uuid;
begin
  select etablissement_id into v_etab from public.qr_codes where id = p_qr_code_id;
  if v_etab is null or not public.a_permission(v_etab, 'caisse.menu_qr') then
    raise exception 'Permission refusée' using errcode = '42501';
  end if;
  if p_changer_campagne and p_campagne_id is not null and not public.qr_campagnes_permises(v_etab) then
    raise exception 'Les campagnes font partie de QR Point Premium' using errcode = '42501';
  end if;
  update public.qr_codes
  set favori = coalesce(p_favori, favori),
      campagne_id = case when p_changer_campagne then p_campagne_id else campagne_id end
  where id = p_qr_code_id;
end
$$;
revoke execute on function public.qr_ranger(uuid, uuid, boolean, boolean) from public, anon;
grant execute on function public.qr_ranger(uuid, uuid, boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Lien court /m/<jeton> et scans enrichis
-- ---------------------------------------------------------------------------
alter table public.qr_scans add column pays text check (pays is null or pays ~ '^[A-Z]{2}$');
alter table public.qr_scans add column ville text check (ville is null or length(ville) <= 80);
alter table public.qr_scans add column source text check (source is null or source in ('whatsapp', 'instagram', 'facebook', 'tiktok', 'google', 'direct', 'autre'));

-- Le serveur Cloudflare pose ces valeurs pour la durée de l'appel ; ce déclencheur les recopie dans le scan.
create function public.qr_scans_origine()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_pays text := upper(nullif(current_setting('qrpoint.pays', true), ''));
  v_ville text := left(nullif(btrim(current_setting('qrpoint.ville', true)), ''), 80);
  v_source text := nullif(current_setting('qrpoint.source', true), '');
begin
  if new.pays is null and v_pays ~ '^[A-Z]{2}$' and v_pays <> 'XX' then new.pays := v_pays; end if;
  if new.ville is null and v_ville is not null then new.ville := v_ville; end if;
  if new.source is null and v_source in ('whatsapp', 'instagram', 'facebook', 'tiktok', 'google', 'direct', 'autre') then
    new.source := v_source;
  end if;
  return new;
end
$$;
create trigger qr_scans_origine before insert on public.qr_scans for each row execute function public.qr_scans_origine();

-- Appelée par le lien court. Pour un QR qui mène directement vers un site (lien, avis Google, WhatsApp) sans page
-- mobile : compte le scan (mêmes règles que ouvrir_qr_code) et donne la destination. Sinon : 'page', SANS compter
-- (la page du site comptera le scan elle-même, une seule fois).
create function public.qr_redirection(p_jeton text, p_appareil text default null, p_visiteur text default null,
  p_pays text default null, p_ville text default null, p_source text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  q public.qr_codes%rowtype;
  r jsonb;
begin
  select * into q from public.qr_codes where jeton = lower(btrim(coalesce(p_jeton, '')));
  if q.id is null or q.type not in ('lien', 'avis', 'whatsapp') or public.page_qr_publique(q) is not null then
    return jsonb_build_object('action', 'page');
  end if;
  perform set_config('qrpoint.pays', coalesce(left(p_pays, 2), ''), true);
  perform set_config('qrpoint.ville', coalesce(left(p_ville, 80), ''), true);
  perform set_config('qrpoint.source', coalesce(left(p_source, 20), ''), true);
  begin
    r := public.ouvrir_qr_code(p_jeton, p_appareil, p_visiteur);
  exception when others then
    -- QR en pause, hors dates… : la page du site affiche le message clair.
    return jsonb_build_object('action', 'page');
  end;
  return jsonb_build_object('action', 'redirection', 'type', r ->> 'type', 'nom', r ->> 'nom', 'cible', r ->> 'cible',
    'contenu', r -> 'contenu', 'utm', r -> 'utm');
end
$$;
revoke execute on function public.qr_redirection(text, text, text, text, text, text) from public;
grant execute on function public.qr_redirection(text, text, text, text, text, text) to anon, authenticated;
