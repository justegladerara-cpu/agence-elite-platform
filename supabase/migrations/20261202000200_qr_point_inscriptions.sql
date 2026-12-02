-- QR Point : inscription des commerces (2026-12-02, idée de Juste). Page à part (#/inscription), sans compte :
-- le commerçant remplit sa fiche et dépose son menu (photos ou PDF), son logo et quelques photos. Il reçoit un numéro
-- de dossier. RIEN n'est activé automatiquement : Agence Elite prépare la page, envoie l'aperçu, encaisse 25 000 FCFA
-- et active l'accès à la main. Statuts : reçue → en préparation → aperçu envoyé → payée → active (ou refusée).
-- Ajout seulement. Aucune lecture possible par anon ou par un client : seul le super admin voit les dossiers.

create table public.qrpoint_inscriptions (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique check (numero ~ '^QP-[0-9A-Z]{6}$'),
  etablissement text not null check (length(etablissement) between 2 and 80),
  metier text check (metier is null or length(metier) <= 40),
  ville text check (ville is null or length(ville) <= 80),
  adresse text check (adresse is null or length(adresse) <= 200),
  nom text not null check (length(nom) between 2 and 80),
  telephone text not null check (length(telephone) <= 25),
  email text check (email is null or length(email) <= 120),
  message text check (message is null or length(message) <= 1000),
  statut text not null default 'recue' check (statut in ('recue', 'preparation', 'apercu', 'payee', 'active', 'refusee')),
  note_admin text check (note_admin is null or length(note_admin) <= 1000),
  -- Jeton de dépôt des fichiers : donné une seule fois au navigateur qui a envoyé la fiche, valable 24 heures.
  jeton_depot text not null unique check (jeton_depot ~ '^[a-f0-9]{32}$'),
  empreinte text not null check (empreinte ~ '^[a-f0-9]{32}$'),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  modifie_par uuid references auth.users(id) on delete restrict
);
create index qrpoint_inscriptions_statut_idx on public.qrpoint_inscriptions (statut, cree_le desc);
create index qrpoint_inscriptions_empreinte_idx on public.qrpoint_inscriptions (empreinte, cree_le desc);
create trigger qrpoint_inscriptions_modifie_le before update on public.qrpoint_inscriptions
  for each row execute function public.fixer_modifie_le();
alter table public.qrpoint_inscriptions enable row level security;
revoke all on public.qrpoint_inscriptions from anon, authenticated;

create table public.qrpoint_inscription_fichiers (
  id uuid primary key default gen_random_uuid(),
  inscription_id uuid not null references public.qrpoint_inscriptions(id) on delete restrict,
  sorte text not null check (sorte in ('menu', 'logo', 'photo')),
  nom text not null check (length(nom) between 1 and 120),
  type_mime text not null check (type_mime in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  taille integer not null check (taille > 0),
  -- Le fichier lui-même, en data: (base64). 7 000 000 caractères au plus (environ 5 Mo).
  contenu text not null check (length(contenu) <= 7000000),
  cree_le timestamptz not null default now()
);
create index qrpoint_inscription_fichiers_idx on public.qrpoint_inscription_fichiers (inscription_id, cree_le);
alter table public.qrpoint_inscription_fichiers enable row level security;
revoke all on public.qrpoint_inscription_fichiers from anon, authenticated;

-- 1. Le commerçant envoie sa fiche (sans compte). Renvoie le numéro de dossier et le jeton de dépôt des fichiers.
create function public.qrpoint_inscrire(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_etab text := nullif(btrim(coalesce(p ->> 'etablissement', '')), '');
  v_nom text := nullif(btrim(coalesce(p ->> 'nom', '')), '');
  v_metier text := nullif(left(btrim(coalesce(p ->> 'metier', '')), 40), '');
  v_ville text := nullif(left(btrim(coalesce(p ->> 'ville', '')), 80), '');
  v_adresse text := nullif(left(btrim(coalesce(p ->> 'adresse', '')), 200), '');
  v_tel text := nullif(left(btrim(coalesce(p ->> 'telephone', '')), 25), '');
  v_chiffres text := regexp_replace(coalesce(p ->> 'telephone', ''), '\D', '', 'g');
  v_email text := nullif(lower(left(btrim(coalesce(p ->> 'email', '')), 120)), '');
  v_message text := nullif(left(btrim(coalesce(p ->> 'message', '')), 1000), '');
  v_empreinte text;
  v_numero text;
  v_jeton text := replace(gen_random_uuid()::text, '-', '');
begin
  if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text) > 6000 then
    raise exception 'Inscription invalide';
  end if;
  if coalesce(p ->> 'site', '') <> '' then
    raise exception 'Inscription invalide';
  end if;
  if v_etab is null or length(v_etab) < 2 or length(v_etab) > 80 then
    raise exception 'Écrivez le nom de votre commerce';
  end if;
  if v_nom is null or length(v_nom) < 2 or length(v_nom) > 80 then
    raise exception 'Écrivez votre nom';
  end if;
  if v_tel is null or length(v_chiffres) < 8 then
    raise exception 'Écrivez votre numéro WhatsApp (avec l''indicatif, ex. +242 06 123 45 67)';
  end if;
  if v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Cette adresse e-mail paraît fausse';
  end if;
  v_empreinte := md5(v_chiffres);
  -- Anti-abus : 3 inscriptions par numéro et par jour, 60 par heure au total.
  if (select count(*) from public.qrpoint_inscriptions i where i.empreinte = v_empreinte and i.cree_le > now() - interval '1 day') >= 3
     or (select count(*) from public.qrpoint_inscriptions i where i.cree_le > now() - interval '1 hour') >= 60 then
    raise exception 'Nous avons déjà reçu votre inscription. Nous vous écrivons bientôt sur WhatsApp.' using errcode = '54000';
  end if;
  loop
    v_numero := 'QP-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 6));
    exit when length(v_numero) = 9 and v_numero ~ '^QP-[0-9A-Z]{6}$'
      and not exists (select 1 from public.qrpoint_inscriptions where numero = v_numero);
  end loop;
  insert into public.qrpoint_inscriptions (numero, etablissement, metier, ville, adresse, nom, telephone, email, message, jeton_depot, empreinte)
  values (v_numero, v_etab, v_metier, v_ville, v_adresse, v_nom, v_tel, v_email, v_message, v_jeton, v_empreinte);
  return jsonb_build_object('numero', v_numero, 'jeton', v_jeton);
end
$$;
revoke execute on function public.qrpoint_inscrire(jsonb) from public;
grant execute on function public.qrpoint_inscrire(jsonb) to anon, authenticated;

-- 2. Dépôt d'un fichier avec le jeton (24 heures, dossier encore « reçu ») : 12 fichiers et 25 Mo au plus par dossier.
create function public.qrpoint_inscription_fichier(p_jeton text, p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.qrpoint_inscriptions%rowtype;
  v_sorte text := coalesce(p ->> 'sorte', '');
  v_nom text := nullif(left(btrim(coalesce(p ->> 'nom', '')), 120), '');
  v_contenu text := coalesce(p ->> 'contenu', '');
  v_type text;
  v_taille integer;
begin
  select * into i from public.qrpoint_inscriptions
  where jeton_depot = lower(btrim(coalesce(p_jeton, ''))) and statut = 'recue' and cree_le > now() - interval '24 hours';
  if not found then
    raise exception 'Dépôt fermé : renvoyez votre inscription ou envoyez vos fichiers sur WhatsApp';
  end if;
  if v_sorte not in ('menu', 'logo', 'photo') then
    raise exception 'Fichier invalide';
  end if;
  v_type := substring(v_contenu from '^data:([a-z/]+);base64,');
  if v_type is null or v_type not in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
     or v_contenu !~ '^data:[a-z/]+;base64,[A-Za-z0-9+/]+=*$' then
    raise exception 'Envoyez une photo (JPEG, PNG, WebP) ou un PDF';
  end if;
  if length(v_contenu) > 7000000 then
    raise exception 'Fichier trop lourd (5 Mo au plus)';
  end if;
  if (select count(*) from public.qrpoint_inscription_fichiers f where f.inscription_id = i.id) >= 12 then
    raise exception '12 fichiers au plus';
  end if;
  if (select coalesce(sum(length(f.contenu)), 0) from public.qrpoint_inscription_fichiers f where f.inscription_id = i.id) + length(v_contenu) > 35000000 then
    raise exception 'Trop de fichiers lourds : envoyez le reste sur WhatsApp';
  end if;
  v_taille := (length(v_contenu) - length(split_part(v_contenu, ',', 1)) - 1) * 3 / 4;
  insert into public.qrpoint_inscription_fichiers (inscription_id, sorte, nom, type_mime, taille, contenu)
  values (i.id, v_sorte, coalesce(v_nom, v_sorte), v_type, greatest(v_taille, 1), v_contenu);
  return jsonb_build_object('ok', true);
end
$$;
revoke execute on function public.qrpoint_inscription_fichier(text, jsonb) from public;
grant execute on function public.qrpoint_inscription_fichier(text, jsonb) to anon, authenticated;

-- 3. Super admin : liste des dossiers (sans le contenu des fichiers), un fichier, changement de statut.
create function public.qrpoint_admin_inscriptions(p_statut text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(d) - 'empreinte' - 'jeton_depot' || jsonb_build_object('fichiers', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'sorte', f.sorte, 'nom', f.nom, 'type_mime', f.type_mime, 'taille', f.taille, 'cree_le', f.cree_le) order by f.cree_le)
      from public.qrpoint_inscription_fichiers f where f.inscription_id = d.id), '[]'::jsonb)) order by d.cree_le desc)
    from (select * from public.qrpoint_inscriptions
          where p_statut is null or statut = p_statut
          order by cree_le desc limit 500) d), '[]'::jsonb);
end
$$;
revoke execute on function public.qrpoint_admin_inscriptions(text) from public, anon;
grant execute on function public.qrpoint_admin_inscriptions(text) to authenticated;

create function public.qrpoint_admin_inscription_fichier(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f public.qrpoint_inscription_fichiers%rowtype;
begin
  perform public.exiger_super_admin();
  select * into f from public.qrpoint_inscription_fichiers where id = p_id;
  if not found then
    raise exception 'Fichier introuvable';
  end if;
  return jsonb_build_object('nom', f.nom, 'type_mime', f.type_mime, 'contenu', f.contenu);
end
$$;
revoke execute on function public.qrpoint_admin_inscription_fichier(uuid) from public, anon;
grant execute on function public.qrpoint_admin_inscription_fichier(uuid) to authenticated;

create function public.qrpoint_admin_statut_inscription(p_id uuid, p_statut text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  if p_statut not in ('recue', 'preparation', 'apercu', 'payee', 'active', 'refusee') then
    raise exception 'Statut inconnu';
  end if;
  update public.qrpoint_inscriptions
  set statut = p_statut, note_admin = nullif(left(btrim(coalesce(p_note, '')), 1000), ''), modifie_par = auth.uid()
  where id = p_id;
  if not found then
    raise exception 'Inscription introuvable';
  end if;
end
$$;
revoke execute on function public.qrpoint_admin_statut_inscription(uuid, text, text) from public, anon;
grant execute on function public.qrpoint_admin_statut_inscription(uuid, text, text) to authenticated;

-- 4. Suivi des clients qui ont payé (demande de Juste, 02/12) : chaque paiement reçoit un numéro, qui sert au reçu et à
-- la facture « payée » (AE-REC-QP-2026-0001 / AE-FAC-QP-2026-0001), imprimés depuis l'écran d'administration.
-- L'abonnement court 12 mois à partir de la date de début : l'écran montre les échéances et les renouvellements.
-- Un paiement ne se supprime pas : il s'annule (motif gardé), le numéro n'est jamais réutilisé.
create table public.qrpoint_paiements (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique check (numero ~ '^QP-[0-9]{4}-[0-9]{4}$'),
  inscription_id uuid references public.qrpoint_inscriptions(id) on delete restrict,
  etablissement text not null check (length(etablissement) between 2 and 80),
  contact text check (contact is null or length(contact) <= 80),
  telephone text check (telephone is null or length(telephone) <= 25),
  objet text not null default 'QR Point : offre tout compris, 12 mois' check (length(objet) between 2 and 160),
  montant integer not null check (montant > 0 and montant <= 10000000),
  mode text not null check (mode in ('especes', 'mobile_money', 'virement', 'autre')),
  reference text check (reference is null or length(reference) <= 80),
  paye_le date not null,
  debut date not null,
  fin date not null check (fin >= debut),
  note text check (note is null or length(note) <= 500),
  annule boolean not null default false,
  motif_annulation text check (motif_annulation is null or length(motif_annulation) <= 300),
  cree_par uuid references auth.users(id) on delete restrict,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index qrpoint_paiements_fin_idx on public.qrpoint_paiements (fin desc);
create trigger qrpoint_paiements_modifie_le before update on public.qrpoint_paiements
  for each row execute function public.fixer_modifie_le();
alter table public.qrpoint_paiements enable row level security;
revoke all on public.qrpoint_paiements from anon, authenticated;

create function public.qrpoint_admin_enregistrer_paiement(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inscription public.qrpoint_inscriptions%rowtype;
  v_etab text := nullif(btrim(coalesce(p ->> 'etablissement', '')), '');
  v_montant integer;
  v_mode text := coalesce(p ->> 'mode', '');
  v_paye date;
  v_debut date;
  v_annee text;
  v_numero text;
  v_ligne public.qrpoint_paiements%rowtype;
begin
  perform public.exiger_super_admin();
  if jsonb_typeof(p) is distinct from 'object' then
    raise exception 'Paiement invalide';
  end if;
  if nullif(p ->> 'inscription_id', '') is not null then
    select * into v_inscription from public.qrpoint_inscriptions where id = (p ->> 'inscription_id')::uuid for update;
    if not found then
      raise exception 'Inscription introuvable';
    end if;
    v_etab := coalesce(v_etab, v_inscription.etablissement);
  end if;
  if v_etab is null or length(v_etab) < 2 or length(v_etab) > 80 then
    raise exception 'Écrivez le nom du commerce';
  end if;
  begin
    v_montant := (p ->> 'montant')::integer;
  exception when others then
    raise exception 'Montant invalide';
  end;
  if v_montant is null or v_montant <= 0 or v_montant > 10000000 then
    raise exception 'Montant invalide';
  end if;
  if v_mode not in ('especes', 'mobile_money', 'virement', 'autre') then
    raise exception 'Choisissez le mode de paiement';
  end if;
  v_paye := coalesce(nullif(p ->> 'paye_le', '')::date, (now() at time zone 'Africa/Brazzaville')::date);
  v_debut := coalesce(nullif(p ->> 'debut', '')::date, v_paye);
  -- Numéro à la suite, par année de paiement ; le verrou évite deux numéros identiques.
  lock table public.qrpoint_paiements in share row exclusive mode;
  v_annee := to_char(v_paye, 'YYYY');
  select 'QP-' || v_annee || '-' || lpad((coalesce(max(right(numero, 4)::integer), 0) + 1)::text, 4, '0') into v_numero
  from public.qrpoint_paiements where numero like 'QP-' || v_annee || '-%';
  insert into public.qrpoint_paiements (numero, inscription_id, etablissement, contact, telephone, objet, montant, mode, reference,
    paye_le, debut, fin, note, cree_par)
  values (v_numero, v_inscription.id, v_etab,
    coalesce(nullif(left(btrim(coalesce(p ->> 'contact', '')), 80), ''), v_inscription.nom),
    coalesce(nullif(left(btrim(coalesce(p ->> 'telephone', '')), 25), ''), v_inscription.telephone),
    coalesce(nullif(left(btrim(coalesce(p ->> 'objet', '')), 160), ''), 'QR Point : offre tout compris, 12 mois'),
    v_montant, v_mode, nullif(left(btrim(coalesce(p ->> 'reference', '')), 80), ''),
    v_paye, v_debut, (v_debut + interval '12 months' - interval '1 day')::date,
    nullif(left(btrim(coalesce(p ->> 'note', '')), 500), ''), auth.uid())
  returning * into v_ligne;
  if v_inscription.id is not null and v_inscription.statut in ('recue', 'preparation', 'apercu') then
    update public.qrpoint_inscriptions set statut = 'payee', modifie_par = auth.uid() where id = v_inscription.id;
  end if;
  return to_jsonb(v_ligne);
end
$$;
revoke execute on function public.qrpoint_admin_enregistrer_paiement(jsonb) from public, anon;
grant execute on function public.qrpoint_admin_enregistrer_paiement(jsonb) to authenticated;

create function public.qrpoint_admin_paiements()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.paye_le desc, x.numero desc)
    from (select * from public.qrpoint_paiements order by paye_le desc limit 1000) x), '[]'::jsonb);
end
$$;
revoke execute on function public.qrpoint_admin_paiements() from public, anon;
grant execute on function public.qrpoint_admin_paiements() to authenticated;

create function public.qrpoint_admin_annuler_paiement(p_id uuid, p_motif text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_super_admin();
  if nullif(btrim(coalesce(p_motif, '')), '') is null then
    raise exception 'Écrivez le motif de l''annulation';
  end if;
  update public.qrpoint_paiements set annule = true, motif_annulation = left(btrim(p_motif), 300)
  where id = p_id and not annule;
  if not found then
    raise exception 'Paiement introuvable ou déjà annulé';
  end if;
end
$$;
revoke execute on function public.qrpoint_admin_annuler_paiement(uuid, text) from public, anon;
grant execute on function public.qrpoint_admin_annuler_paiement(uuid, text) to authenticated;

notify pgrst, 'reload schema';
