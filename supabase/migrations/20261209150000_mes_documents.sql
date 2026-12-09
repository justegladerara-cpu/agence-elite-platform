-- « Mes documents » (2026-12-09) : les documents PDF qu'Agence Elite remet à un client (factures, reçus, devis,
-- contrats, bilans…), rangés par établissement.
--   * Seul le super admin de la plateforme ajoute, remplace ou supprime un document.
--   * Le patron (dirigeant du client) et le gérant de l'établissement voient la liste, ouvrent et téléchargent.
--   * Les autres membres (caissières, employés) ne voient rien.
-- Les fichiers sont dans un coffre privé (bucket Supabase Storage « documents-clients ») : chemin
-- « <etablissement_id>/<nom unique>.<pdf|png|jpg> », ouverts seulement par lien signé de courte durée.
-- Aucun document n'est chargé par cette migration. Rien ne change pour les écrans existants.

-- ---------------------------------------------------------------------------
-- 1. Qui peut voir les documents d'un établissement
-- ---------------------------------------------------------------------------
create or replace function public.documents_client_lisibles(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_etablissement_id is not null and (
    public.est_super_admin()
    or (
      public.compte_pret()
      and exists (select 1 from public.etablissements e where e.id = p_etablissement_id and e.statut <> 'archive')
      -- Pas pour les solutions à liste blanche (QR Point) : elles n'ont que leurs propres écrans.
      and not public.solution_restreinte(p_etablissement_id)
      and (
        public.est_dirigeant((select e.client_id from public.etablissements e where e.id = p_etablissement_id))
        or exists (
          select 1 from public.etablissement_membres em
          where em.etablissement_id = p_etablissement_id and em.user_id = auth.uid() and em.actif and em.role_id = 'gerant'
        )
      )
    )
  )
$$;
revoke execute on function public.documents_client_lisibles(uuid) from public, anon;
grant execute on function public.documents_client_lisibles(uuid) to authenticated;

-- Premier dossier d'un chemin de fichier, lu comme un identifiant d'établissement (null si ce n'en est pas un).
create or replace function public.documents_client_etablissement_du_chemin(p_chemin text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(coalesce(p_chemin, ''), '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then split_part(p_chemin, '/', 1)::uuid
  end
$$;
revoke execute on function public.documents_client_etablissement_du_chemin(text) from public, anon;
grant execute on function public.documents_client_etablissement_du_chemin(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Table des documents
-- ---------------------------------------------------------------------------
create table if not exists public.documents_client (
  id uuid primary key default gen_random_uuid(),
  etablissement_id uuid not null references public.etablissements(id) on delete restrict,
  type text not null check (type in ('facture', 'recu', 'devis', 'contrat', 'bilan', 'autre')),
  titre text not null check (length(btrim(titre)) between 1 and 120),
  date_document date not null,
  chemin text not null unique check (chemin ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{8,80}\.(pdf|png|jpg|jpeg)$'),
  nom_fichier text not null check (length(btrim(nom_fichier)) between 1 and 160 and nom_fichier !~ '[<>/\\]'),
  type_mime text not null check (type_mime in ('application/pdf', 'image/png', 'image/jpeg')),
  taille bigint not null check (taille between 1 and 20971520),
  ajoute_par uuid references auth.users(id) on delete set null,
  ajoute_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (public.documents_client_etablissement_du_chemin(chemin) = etablissement_id)
);
create index if not exists documents_client_etablissement_idx on public.documents_client(etablissement_id, date_document desc);
alter table public.documents_client enable row level security;
drop trigger if exists documents_client_audit on public.documents_client;
create trigger documents_client_audit after insert or update or delete on public.documents_client
for each row execute function public.journaliser_modification();

-- Lecture seulement ; toute écriture passe par les fonctions ci-dessous (super admin).
drop policy if exists lecture on public.documents_client;
create policy lecture on public.documents_client for select to authenticated
using (public.documents_client_lisibles(etablissement_id));
revoke insert, update, delete on public.documents_client from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Coffre privé des fichiers (20 Mo au plus par fichier)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents-clients', 'documents-clients', false, 20971520)
on conflict (id) do nothing;

drop policy if exists documents_clients_lire on storage.objects;
create policy documents_clients_lire on storage.objects for select to authenticated
using (bucket_id = 'documents-clients'
       and public.documents_client_lisibles(public.documents_client_etablissement_du_chemin(name)));

drop policy if exists documents_clients_ajouter on storage.objects;
create policy documents_clients_ajouter on storage.objects for insert to authenticated
with check (bucket_id = 'documents-clients'
            and public.est_super_admin()
            and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{8,80}\.(pdf|png|jpg|jpeg)$'
            and exists (select 1 from public.etablissements e where e.id = public.documents_client_etablissement_du_chemin(name)));

drop policy if exists documents_clients_supprimer on storage.objects;
create policy documents_clients_supprimer on storage.objects for delete to authenticated
using (bucket_id = 'documents-clients' and public.est_super_admin());

-- ---------------------------------------------------------------------------
-- 4. Fonctions (super admin seulement)
-- ---------------------------------------------------------------------------
create or replace function public.exiger_super_admin_documents()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.est_super_admin() then
    raise exception 'Seul le super admin d''Agence Elite peut ajouter ou retirer un document' using errcode = '42501';
  end if;
end
$$;
revoke execute on function public.exiger_super_admin_documents() from public, anon;
grant execute on function public.exiger_super_admin_documents() to authenticated;

-- p : { type, titre, date_document, chemin, nom_fichier, type_mime, taille } ; le fichier est déjà dans le coffre.
create or replace function public.ajouter_document_client(p_etablissement_id uuid, p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_chemin text := btrim(coalesce(p ->> 'chemin', ''));
begin
  perform public.exiger_super_admin_documents();
  if not exists (select 1 from public.etablissements where id = p_etablissement_id) then
    raise exception 'Établissement introuvable';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Document invalide';
  end if;
  if btrim(coalesce(p ->> 'titre', '')) = '' then
    raise exception 'Donnez un titre au document';
  end if;
  if public.documents_client_etablissement_du_chemin(v_chemin) is distinct from p_etablissement_id then
    raise exception 'Fichier mal rangé : il doit être dans le dossier de cet établissement';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'documents-clients' and o.name = v_chemin) then
    raise exception 'Le fichier n''a pas été reçu : envoyez-le de nouveau';
  end if;
  insert into public.documents_client (etablissement_id, type, titre, date_document, chemin, nom_fichier, type_mime, taille, ajoute_par)
  values (
    p_etablissement_id,
    coalesce(nullif(p ->> 'type', ''), 'autre'),
    btrim(p ->> 'titre'),
    coalesce(nullif(p ->> 'date_document', '')::date, current_date),
    v_chemin,
    btrim(coalesce(nullif(p ->> 'nom_fichier', ''), 'document.pdf')),
    coalesce(nullif(p ->> 'type_mime', ''), 'application/pdf'),
    coalesce(nullif(p ->> 'taille', '')::bigint, 0),
    auth.uid()
  )
  returning id into v_id;
  return v_id;
end
$$;
revoke execute on function public.ajouter_document_client(uuid, jsonb) from public, anon;
grant execute on function public.ajouter_document_client(uuid, jsonb) to authenticated;

-- Modifie le titre, le type, la date et, si p.chemin est donné, remplace le fichier.
-- Renvoie l'ancien chemin quand le fichier a été remplacé (à retirer du coffre), sinon null.
create or replace function public.modifier_document_client(p_document_id uuid, p jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.documents_client%rowtype;
  v_chemin text := nullif(btrim(coalesce(p ->> 'chemin', '')), '');
begin
  perform public.exiger_super_admin_documents();
  select * into d from public.documents_client where id = p_document_id for update;
  if d.id is null then
    raise exception 'Document introuvable';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Document invalide';
  end if;
  if v_chemin is not null and v_chemin <> d.chemin then
    if public.documents_client_etablissement_du_chemin(v_chemin) is distinct from d.etablissement_id then
      raise exception 'Fichier mal rangé : il doit être dans le dossier de cet établissement';
    end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'documents-clients' and o.name = v_chemin) then
      raise exception 'Le fichier n''a pas été reçu : envoyez-le de nouveau';
    end if;
  else
    v_chemin := null;
  end if;
  update public.documents_client
  set type = coalesce(nullif(p ->> 'type', ''), type),
      titre = coalesce(nullif(btrim(p ->> 'titre'), ''), titre),
      date_document = coalesce(nullif(p ->> 'date_document', '')::date, date_document),
      chemin = coalesce(v_chemin, chemin),
      nom_fichier = case when v_chemin is null then nom_fichier else btrim(coalesce(nullif(p ->> 'nom_fichier', ''), nom_fichier)) end,
      type_mime = case when v_chemin is null then type_mime else coalesce(nullif(p ->> 'type_mime', ''), type_mime) end,
      taille = case when v_chemin is null then taille else coalesce(nullif(p ->> 'taille', '')::bigint, taille) end,
      modifie_le = now()
  where id = d.id;
  return case when v_chemin is null then null else d.chemin end;
end
$$;
revoke execute on function public.modifier_document_client(uuid, jsonb) from public, anon;
grant execute on function public.modifier_document_client(uuid, jsonb) to authenticated;

-- Supprime la fiche ; renvoie le chemin du fichier à retirer du coffre.
create or replace function public.supprimer_document_client(p_document_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chemin text;
begin
  perform public.exiger_super_admin_documents();
  delete from public.documents_client where id = p_document_id returning chemin into v_chemin;
  if v_chemin is null then
    raise exception 'Document introuvable';
  end if;
  return v_chemin;
end
$$;
revoke execute on function public.supprimer_document_client(uuid) from public, anon;
grant execute on function public.supprimer_document_client(uuid) to authenticated;

notify pgrst, 'reload schema';
