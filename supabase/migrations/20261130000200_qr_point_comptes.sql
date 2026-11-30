-- QR Point : comptes créés uniquement par Agence Elite (Juste, 2026-11-30).
--   1. qrpoint_comptes : la fiche administrative d'un compte QR Point (nom, téléphone, entreprise, note, statut).
--   2. qrpoint_journal : journal des gestes d'administration (jamais de mot de passe, de jeton ni de lien).
--   3. qrpoint_admin_creer_compte() : le super admin crée le compte (Supabase Auth, adresse déjà confirmée,
--      AUCUN e-mail envoyé), avec un mot de passe provisoire à changer à la première connexion.
--   4. Première connexion : mécanisme existant comptes_connexion.doit_changer_mot_de_passe + compte_pret() ;
--      tant que le mot de passe n'est pas changé, toutes les fonctions d'accès de la base répondent « non ».
--   5. Fin de l'inscription libre : qrpoint_creer_espace() est réservé aux comptes créés par Agence Elite.
--   6. Suspension réelle : compte_pret() répond « non » (même avec une session encore ouverte), connexion
--      refusée par Supabase Auth (banned_until), sessions supprimées. Réactivation propre. Aucune donnée effacée.
-- Rien ne change pour les comptes qui n'ont pas de fiche QR Point (The Dream, Hôtel 2i, STP2i, équipe…).
-- Aucun réglage global de Supabase Auth n'est modifié.

-- ---------------------------------------------------------------------------
-- 1. Fiche des comptes QR Point
-- ---------------------------------------------------------------------------
create table public.qrpoint_comptes (
  user_id uuid primary key references auth.users(id) on delete restrict,
  nom text not null check (length(nom) between 2 and 120),
  telephone text check (telephone is null or length(telephone) <= 40),
  entreprise text check (entreprise is null or length(entreprise) <= 120),
  note_admin text check (note_admin is null or length(note_admin) <= 1000),
  statut text not null default 'actif' check (statut in ('actif', 'suspendu', 'supprime')),
  motif text check (motif is null or length(motif) <= 300),
  statut_change_le timestamptz,
  statut_change_par uuid references auth.users(id) on delete restrict,
  cree_par uuid not null references auth.users(id) on delete restrict,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create trigger qrpoint_comptes_modifie_le before update on public.qrpoint_comptes
for each row execute function public.fixer_modifie_le();
alter table public.qrpoint_comptes enable row level security;
-- Aucune politique : lecture et écriture seulement par les fonctions ci-dessous (super admin).
revoke all on public.qrpoint_comptes from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Journal d'administration (ajout seulement)
-- ---------------------------------------------------------------------------
create table public.qrpoint_journal (
  id bigint generated always as identity primary key,
  action text not null check (action in ('creation', 'modification', 'suspension', 'reactivation', 'reinitialisation',
    'forcer_changement', 'revocation_sessions', 'suppression', 'activation')),
  user_id uuid references auth.users(id) on delete restrict,
  email text,
  admin_id uuid references auth.users(id) on delete restrict,
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);
create index qrpoint_journal_user_idx on public.qrpoint_journal (user_id, cree_le desc);
alter table public.qrpoint_journal enable row level security;
revoke all on public.qrpoint_journal from anon, authenticated;

create function public.qrpoint_journal_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Le journal QR Point ne se modifie pas';
end
$$;
create trigger qrpoint_journal_immuable before update or delete on public.qrpoint_journal
for each row execute function public.qrpoint_journal_immuable();

create function public.qrpoint_journaliser(p_action text, p_user_id uuid, p_details jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.qrpoint_journal (action, user_id, email, admin_id, details)
  values (p_action, p_user_id, (select email from auth.users where id = p_user_id), auth.uid(), coalesce(p_details, '{}'::jsonb));
end
$$;
revoke execute on function public.qrpoint_journaliser(text, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Compte « prêt » : en plus du mot de passe provisoire, un compte QR Point suspendu ou supprimé n'a plus
--    accès à rien (est_membre, a_permission, mon_contexte… s'appuient sur compte_pret).
-- ---------------------------------------------------------------------------
create or replace function public.compte_pret()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.comptes_connexion
    where user_id = auth.uid() and doit_changer_mot_de_passe
  ) and not exists (
    select 1 from public.qrpoint_comptes
    where user_id = auth.uid() and statut <> 'actif'
  )
$$;

-- Première activation (mot de passe provisoire remplacé) : notée dans le journal.
create function public.qrpoint_noter_activation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.doit_changer_mot_de_passe and not new.doit_changer_mot_de_passe
     and exists (select 1 from public.qrpoint_comptes where user_id = new.user_id) then
    insert into public.qrpoint_journal (action, user_id, email, admin_id, details)
    values ('activation', new.user_id, (select email from auth.users where id = new.user_id), null, '{}'::jsonb);
  end if;
  return new;
end
$$;
revoke execute on function public.qrpoint_noter_activation() from public, anon, authenticated;
create trigger comptes_connexion_qrpoint_activation after update of doit_changer_mot_de_passe on public.comptes_connexion
for each row execute function public.qrpoint_noter_activation();

-- ---------------------------------------------------------------------------
-- Outils internes
-- ---------------------------------------------------------------------------
-- Mot de passe provisoire : 10 à 72 caractères, au moins une lettre et un chiffre, pas un mot de passe connu.
-- Renvoie le message d'erreur, ou null s'il est accepté. Le mot de passe n'est jamais écrit nulle part.
create function public.qrpoint_mot_de_passe_refus(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p is null or length(p) < 10 then 'Mot de passe trop court : 10 caractères au moins'
    when octet_length(p) > 72 then 'Mot de passe trop long : 72 caractères au plus'
    when p !~ '[A-Za-z]' or p !~ '[0-9]' then 'Le mot de passe doit contenir des lettres et des chiffres'
    when p ~ '^(.)\1+$' then 'Mot de passe trop simple'
    when lower(p) = any (array['azerty1234', 'password12', 'motdepasse1', 'qwerty1234', 'azertyuiop1', '1234567890a', 'a1234567890'])
      then 'Mot de passe trop simple'
  end
$$;
revoke execute on function public.qrpoint_mot_de_passe_refus(text) from public, anon, authenticated;

-- Supprime les sessions ouvertes (plus de renouvellement de jeton ; l'accès aux données est déjà coupé par
-- compte_pret). Les tables d'Auth n'existent pas dans les copies de test : rien n'est fait alors.
create function public.qrpoint_revoquer_sessions_interne(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if to_regclass('auth.refresh_tokens') is not null then
    execute 'delete from auth.refresh_tokens where user_id = $1::text' using p_user_id;
  end if;
  if to_regclass('auth.sessions') is not null then
    execute 'delete from auth.sessions where user_id = $1' using p_user_id;
  end if;
end
$$;
revoke execute on function public.qrpoint_revoquer_sessions_interne(uuid) from public, anon, authenticated;

-- Compte QR Point visé par un geste d'administration : jamais soi-même, jamais l'équipe Agence Elite.
create function public.qrpoint_cible(p_user_id uuid)
returns public.qrpoint_comptes
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype;
begin
  perform public.exiger_super_admin();
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'Compte invalide';
  end if;
  if exists (select 1 from public.plateforme_admins where user_id = p_user_id and actif) then
    raise exception 'Ce compte fait partie de l''équipe Agence Elite : il se gère dans Comptes';
  end if;
  select * into c from public.qrpoint_comptes where user_id = p_user_id for update;
  if c.user_id is null then
    raise exception 'Compte QR Point introuvable';
  end if;
  return c;
end
$$;
revoke execute on function public.qrpoint_cible(uuid) from public, anon, authenticated;

-- Création d'un établissement QR Point pour une personne (gratuit, sans fin). Utilisé par la création de
-- compte (super admin) et par qrpoint_creer_espace (compte QR Point actif).
create function public.qrpoint_creer_espace_pour(p_user_id uuid, p jsonb)
returns uuid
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
  if length(v_nom) < 2 then
    raise exception 'Indiquez le nom de l''établissement';
  end if;
  if length(v_nom) > 120 then
    raise exception 'Nom trop long (120 caractères au plus)';
  end if;
  if (select count(*) from public.etablissement_membres em
      join public.etablissements e on e.id = em.etablissement_id
      where em.user_id = p_user_id and e.solution_id = 'qrpoint') >= 3 then
    raise exception 'Ce compte a déjà 3 établissements QR Point. Contactez Agence Elite pour en ajouter.';
  end if;
  insert into public.clients (nom, pays) values (v_nom, v_pays) returning id into v_client;
  insert into public.etablissements (client_id, solution_id, nom, ville)
  values (v_client, 'qrpoint', v_nom, v_ville)
  returning id into v_etab;
  -- La licence gratuite AVANT les modules (un module ne s'allume que s'il est compris dans la licence).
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
  values (v_etab, p_user_id, 'gerant')
  on conflict (etablissement_id, user_id) do update set role_id = 'gerant', actif = true;
  return v_etab;
end
$$;
revoke execute on function public.qrpoint_creer_espace_pour(uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Plus d'inscription libre : seul un compte créé par Agence Elite (et actif) ajoute un établissement.
--    Un compte créé directement par l'API d'inscription de Supabase n'obtient donc rien dans QR Point.
-- ---------------------------------------------------------------------------
create or replace function public.qrpoint_creer_espace(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_etab uuid;
begin
  if auth.uid() is null or not public.compte_pret() then
    raise exception 'Une connexion est requise';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Informations invalides';
  end if;
  if not exists (select 1 from public.qrpoint_comptes where user_id = auth.uid() and statut = 'actif') then
    raise exception 'QR Point est accessible sur création de compte par l''équipe Agence Elite. Contactez Agence Elite.'
      using errcode = '42501';
  end if;
  v_etab := public.qrpoint_creer_espace_pour(auth.uid(), p);
  perform public.partenaires_notifier_editeurs('Nouvel établissement QR Point', btrim(coalesce(p ->> 'nom', '')));
  return jsonb_build_object('etablissement_id', v_etab);
end
$$;
revoke execute on function public.qrpoint_creer_espace(jsonb) from public, anon;
grant execute on function public.qrpoint_creer_espace(jsonb) to authenticated;

-- Ce que l'application QR Point doit savoir du compte connecté (fonctionne aussi avant le changement du
-- mot de passe provisoire). Aucune donnée d'une autre personne.
create function public.qrpoint_mon_compte()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'compte_qrpoint', c.user_id is not null,
    'statut', c.statut,
    'peut_creer_etablissement', coalesce(c.statut = 'actif', false) and public.compte_pret()
  )
  from (select auth.uid() as id) moi
  left join public.qrpoint_comptes c on c.user_id = moi.id
  where moi.id is not null
$$;
revoke execute on function public.qrpoint_mon_compte() from public, anon;
grant execute on function public.qrpoint_mon_compte() to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Administration (super admin seulement, vérifié ici, jamais dans l'écran)
-- ---------------------------------------------------------------------------
create function public.qrpoint_admin_creer_compte(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom text := btrim(coalesce(p ->> 'nom', ''));
  v_email text := lower(btrim(coalesce(p ->> 'email', '')));
  v_tel text := nullif(btrim(coalesce(p ->> 'telephone', '')), '');
  v_entreprise text := nullif(btrim(coalesce(p ->> 'entreprise', '')), '');
  v_note text := nullif(btrim(coalesce(p ->> 'note', '')), '');
  v_mdp text := p ->> 'mot_de_passe';
  v_jours integer;
  v_refus text;
  v_id uuid := gen_random_uuid();
  v_etab uuid;
  v_expire timestamptz;
begin
  perform public.exiger_super_admin();
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Informations invalides';
  end if;
  if jsonb_typeof(p -> 'mot_de_passe') is distinct from 'string' then
    raise exception 'Indiquez le mot de passe provisoire';
  end if;
  if length(v_nom) < 2 or length(v_nom) > 120 then
    raise exception 'Indiquez le nom complet (2 à 120 caractères)';
  end if;
  if length(v_email) > 254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Adresse e-mail invalide';
  end if;
  if v_tel is not null and (length(v_tel) > 40 or v_tel !~ '^[0-9+ ().-]+$') then
    raise exception 'Numéro de téléphone invalide';
  end if;
  if v_entreprise is not null and length(v_entreprise) > 120 then
    raise exception 'Nom de l''entreprise trop long (120 caractères au plus)';
  end if;
  if v_note is not null and length(v_note) > 1000 then
    raise exception 'Note trop longue (1000 caractères au plus)';
  end if;
  v_refus := public.qrpoint_mot_de_passe_refus(v_mdp);
  if v_refus is not null then
    raise exception '%', v_refus;
  end if;
  begin
    v_jours := coalesce((p ->> 'expire_jours')::integer, 14);
  exception when others then
    raise exception 'Durée de validité invalide';
  end;
  if v_jours < 1 or v_jours > 90 then
    raise exception 'Durée de validité : 1 à 90 jours';
  end if;
  -- Deux envois en même temps pour la même adresse : le second attend, puis voit le compte existant.
  perform pg_advisory_xact_lock(hashtext('qrpoint-compte:' || v_email));
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'Un compte existe déjà avec cette adresse';
  end if;
  v_expire := now() + make_interval(days => v_jours);

  -- Compte Supabase Auth : adresse déjà confirmée, mot de passe haché (bcrypt), aucun e-mail envoyé.
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(v_mdp, extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"], "produit": "qrpoint"}'::jsonb,
    jsonb_build_object('nom', v_nom), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', null, now(), now());
  insert into public.comptes_connexion (user_id, identifiant, doit_changer_mot_de_passe, temporaire_expire_le, cree_par)
  values (v_id, null, true, v_expire, auth.uid());
  update public.profils set telephone = v_tel where id = v_id and v_tel is not null;
  insert into public.qrpoint_comptes (user_id, nom, telephone, entreprise, note_admin, cree_par)
  values (v_id, v_nom, v_tel, v_entreprise, v_note, auth.uid());
  if v_entreprise is not null then
    v_etab := public.qrpoint_creer_espace_pour(v_id, jsonb_build_object('nom', v_entreprise));
  end if;
  perform public.qrpoint_journaliser('creation', v_id,
    jsonb_build_object('nom', v_nom, 'entreprise', v_entreprise, 'etablissement_id', v_etab, 'validite_jours', v_jours));
  return jsonb_build_object('user_id', v_id, 'email', v_email, 'nom', v_nom, 'etablissement_id', v_etab, 'expire_le', v_expire);
end
$$;

create function public.qrpoint_admin_comptes()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', q.user_id,
      'nom', q.nom,
      'email', u.email,
      'telephone', q.telephone,
      'entreprise', q.entreprise,
      'note_admin', q.note_admin,
      'statut', q.statut,
      'motif', q.motif,
      'etat', case
        when q.statut = 'supprime' then 'supprime'
        when q.statut = 'suspendu' then 'suspendu'
        when coalesce(c.doit_changer_mot_de_passe, false) and c.temporaire_expire_le is not null and c.temporaire_expire_le < now() then 'activation_expiree'
        when coalesce(c.doit_changer_mot_de_passe, false) then 'mot_de_passe_requis'
        else 'actif' end,
      'temporaire_expire_le', case when coalesce(c.doit_changer_mot_de_passe, false) then c.temporaire_expire_le end,
      'active_le', c.mot_de_passe_change_le,
      'cree_le', q.cree_le,
      'cree_par', (select a.email from auth.users a where a.id = q.cree_par),
      'derniere_connexion', u.last_sign_in_at,
      'statut_change_le', q.statut_change_le,
      'etablissements', (select count(*) from public.etablissement_membres m
        join public.etablissements e on e.id = m.etablissement_id
        where m.user_id = q.user_id and m.actif and e.solution_id = 'qrpoint')
    ) order by q.cree_le desc)
    from public.qrpoint_comptes q
    join auth.users u on u.id = q.user_id
    left join public.comptes_connexion c on c.user_id = q.user_id
  ), '[]'::jsonb);
end
$$;

create function public.qrpoint_admin_journal(p_user_id uuid default null, p_limite integer default 200)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', j.id, 'action', j.action, 'user_id', j.user_id, 'email', j.email,
      'admin', (select a.email from auth.users a where a.id = j.admin_id),
      'details', j.details, 'cree_le', j.cree_le
    ) order by j.cree_le desc, j.id desc)
    from (
      select * from public.qrpoint_journal
      where p_user_id is null or user_id = p_user_id
      order by cree_le desc, id desc
      limit least(greatest(coalesce(p_limite, 200), 1), 1000)
    ) j
  ), '[]'::jsonb);
end
$$;

create function public.qrpoint_admin_modifier(p_user_id uuid, p jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
  v_nom text := coalesce(nullif(btrim(coalesce(p ->> 'nom', '')), ''), c.nom);
  v_tel text := case when p ? 'telephone' then nullif(btrim(coalesce(p ->> 'telephone', '')), '') else c.telephone end;
  v_entreprise text := case when p ? 'entreprise' then nullif(btrim(coalesce(p ->> 'entreprise', '')), '') else c.entreprise end;
  v_note text := case when p ? 'note' then nullif(btrim(coalesce(p ->> 'note', '')), '') else c.note_admin end;
  champs text[] := '{}';
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Informations invalides';
  end if;
  if length(v_nom) < 2 or length(v_nom) > 120 then
    raise exception 'Indiquez le nom complet (2 à 120 caractères)';
  end if;
  if v_tel is not null and (length(v_tel) > 40 or v_tel !~ '^[0-9+ ().-]+$') then
    raise exception 'Numéro de téléphone invalide';
  end if;
  if v_entreprise is not null and length(v_entreprise) > 120 then
    raise exception 'Nom de l''entreprise trop long (120 caractères au plus)';
  end if;
  if v_note is not null and length(v_note) > 1000 then
    raise exception 'Note trop longue (1000 caractères au plus)';
  end if;
  if v_nom is distinct from c.nom then champs := array_append(champs, 'nom'); end if;
  if v_tel is distinct from c.telephone then champs := array_append(champs, 'telephone'); end if;
  if v_entreprise is distinct from c.entreprise then champs := array_append(champs, 'entreprise'); end if;
  if v_note is distinct from c.note_admin then champs := array_append(champs, 'note'); end if;
  if cardinality(champs) = 0 then
    return;
  end if;
  update public.qrpoint_comptes set nom = v_nom, telephone = v_tel, entreprise = v_entreprise, note_admin = v_note
  where user_id = p_user_id;
  perform public.qrpoint_journaliser('modification', p_user_id, jsonb_build_object('champs', to_jsonb(champs)));
end
$$;

create function public.qrpoint_admin_suspendre(p_user_id uuid, p_motif text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
  v_motif text := nullif(left(btrim(coalesce(p_motif, '')), 300), '');
begin
  if c.statut <> 'actif' then
    raise exception 'Ce compte n''est pas actif';
  end if;
  update public.qrpoint_comptes
  set statut = 'suspendu', motif = v_motif, statut_change_le = now(), statut_change_par = auth.uid()
  where user_id = p_user_id;
  -- Supabase Auth refuse la connexion et le renouvellement de session d'un compte « banni ».
  update auth.users set banned_until = now() + interval '100 years', updated_at = now() where id = p_user_id;
  perform public.qrpoint_revoquer_sessions_interne(p_user_id);
  perform public.qrpoint_journaliser('suspension', p_user_id, jsonb_build_object('motif', v_motif));
end
$$;

create function public.qrpoint_admin_reactiver(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
begin
  if c.statut <> 'suspendu' then
    raise exception 'Seul un compte suspendu peut être réactivé';
  end if;
  update public.qrpoint_comptes
  set statut = 'actif', motif = null, statut_change_le = now(), statut_change_par = auth.uid()
  where user_id = p_user_id;
  update auth.users set banned_until = null, updated_at = now() where id = p_user_id;
  perform public.qrpoint_journaliser('reactivation', p_user_id, '{}'::jsonb);
end
$$;

-- Le compte garde son mot de passe actuel, mais doit en choisir un nouveau à sa prochaine connexion.
create function public.qrpoint_admin_forcer_changement(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
begin
  if c.statut = 'supprime' then
    raise exception 'Ce compte est supprimé';
  end if;
  insert into public.comptes_connexion (user_id, cree_par) values (p_user_id, auth.uid())
  on conflict (user_id) do nothing;
  update public.comptes_connexion set doit_changer_mot_de_passe = true, temporaire_expire_le = null where user_id = p_user_id;
  perform public.qrpoint_revoquer_sessions_interne(p_user_id);
  perform public.qrpoint_journaliser('forcer_changement', p_user_id, '{}'::jsonb);
end
$$;

-- Nouveau mot de passe provisoire (l'ancien cesse de marcher), à changer à la prochaine connexion.
create function public.qrpoint_admin_reinitialiser(p_user_id uuid, p_mot_de_passe text, p_expire_jours integer default 14)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
  v_refus text := public.qrpoint_mot_de_passe_refus(p_mot_de_passe);
  v_jours integer := coalesce(p_expire_jours, 14);
  v_expire timestamptz;
begin
  if c.statut = 'supprime' then
    raise exception 'Ce compte est supprimé';
  end if;
  if v_refus is not null then
    raise exception '%', v_refus;
  end if;
  if v_jours < 1 or v_jours > 90 then
    raise exception 'Durée de validité : 1 à 90 jours';
  end if;
  v_expire := now() + make_interval(days => v_jours);
  insert into public.comptes_connexion (user_id, cree_par) values (p_user_id, auth.uid())
  on conflict (user_id) do nothing;
  perform set_config('app.pose_mot_de_passe_temporaire', 'oui', true);
  update auth.users set encrypted_password = extensions.crypt(p_mot_de_passe, extensions.gen_salt('bf')), updated_at = now()
  where id = p_user_id;
  perform set_config('app.pose_mot_de_passe_temporaire', '', true);
  update public.comptes_connexion set doit_changer_mot_de_passe = true, temporaire_expire_le = v_expire where user_id = p_user_id;
  perform public.qrpoint_revoquer_sessions_interne(p_user_id);
  perform public.qrpoint_journaliser('reinitialisation', p_user_id, jsonb_build_object('validite_jours', v_jours));
  return jsonb_build_object('email', (select email from auth.users where id = p_user_id), 'nom', c.nom, 'expire_le', v_expire);
end
$$;

create function public.qrpoint_admin_revoquer_sessions(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
begin
  perform public.qrpoint_revoquer_sessions_interne(c.user_id);
  perform public.qrpoint_journaliser('revocation_sessions', p_user_id, '{}'::jsonb);
end
$$;

-- « Supprimer » = fermer définitivement l'accès, sans effacer aucune donnée (QR codes, avis, statistiques).
-- Il faut retaper l'adresse e-mail du compte.
create function public.qrpoint_admin_supprimer(p_user_id uuid, p_confirmation text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_comptes%rowtype := public.qrpoint_cible(p_user_id);
begin
  if c.statut = 'supprime' then
    raise exception 'Ce compte est déjà supprimé';
  end if;
  if lower(btrim(coalesce(p_confirmation, ''))) is distinct from (select lower(email) from auth.users where id = p_user_id) then
    raise exception 'Pour confirmer, retapez exactement l''adresse e-mail du compte';
  end if;
  update public.qrpoint_comptes
  set statut = 'supprime', statut_change_le = now(), statut_change_par = auth.uid()
  where user_id = p_user_id;
  update auth.users set banned_until = now() + interval '100 years', updated_at = now() where id = p_user_id;
  perform public.qrpoint_revoquer_sessions_interne(p_user_id);
  perform public.qrpoint_journaliser('suppression', p_user_id, '{}'::jsonb);
end
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'qrpoint_admin_creer_compte(jsonb)', 'qrpoint_admin_comptes()', 'qrpoint_admin_journal(uuid, integer)',
    'qrpoint_admin_modifier(uuid, jsonb)', 'qrpoint_admin_suspendre(uuid, text)', 'qrpoint_admin_reactiver(uuid)',
    'qrpoint_admin_forcer_changement(uuid)', 'qrpoint_admin_reinitialiser(uuid, text, integer)',
    'qrpoint_admin_revoquer_sessions(uuid)', 'qrpoint_admin_supprimer(uuid, text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end
$$;
