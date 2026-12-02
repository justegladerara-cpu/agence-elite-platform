-- QR Point, sprint 5 (2026-12-01) : page vitrine de l'établissement (un seul lien pour tout : bio Instagram,
-- WhatsApp, carte de visite). Adresse publique « #/p/<adresse> ». Le gérant choisit ce qui s'affiche : présentation,
-- contacts, horaires, liens, et les QR codes qu'il veut montrer. Offerte en Free (avec la petite signature QR Point).
-- Ajouts seulement : aucune table ni fonction existante n'est modifiée.

create table public.qrpoint_vitrines (
  etablissement_id uuid primary key references public.etablissements(id) on delete restrict,
  adresse text not null unique check (adresse ~ '^[a-z0-9](-?[a-z0-9]){2,39}$'),
  actif boolean not null default false,
  titre text check (titre is null or length(titre) <= 80),
  description text check (description is null or length(description) <= 600),
  telephone text check (telephone is null or telephone ~ '^[0-9]{8,15}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{8,15}$'),
  email text check (email is null or (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  lieu text check (lieu is null or length(lieu) <= 200),
  horaires text check (horaires is null or length(horaires) <= 400),
  couleur text check (couleur is null or couleur ~ '^#[0-9A-Fa-f]{6}$'),
  liens jsonb not null default '[]'::jsonb check (jsonb_typeof(liens) = 'array' and jsonb_array_length(liens) <= 12),
  qr_visibles uuid[] not null default '{}' check (cardinality(qr_visibles) <= 20),
  modifie_par uuid references auth.users(id) on delete restrict,
  modifie_le timestamptz not null default now()
);
alter table public.qrpoint_vitrines enable row level security;
create policy lecture on public.qrpoint_vitrines for select to authenticated
  using (public.lecture_autorisee(etablissement_id, 'caisse.menu_qr'));
revoke all on public.qrpoint_vitrines from anon;
revoke insert, update, delete, truncate on public.qrpoint_vitrines from authenticated;
grant select on public.qrpoint_vitrines to authenticated;
create trigger qrpoint_vitrines_verrou_etablissement before update on public.qrpoint_vitrines
  for each row execute function public.verrouiller_etablissement_id();
create trigger qrpoint_vitrines_sans_suppression before delete on public.qrpoint_vitrines
  for each row execute function public.refuser_suppression();

-- Adresses réservées (pages du site, mots qui prêtent à confusion).
create function public.qrpoint_adresse_reservee(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p = any (array['admin', 'administrateur', 'api', 'aide', 'support', 'contact', 'connexion', 'compte', 'qrpoint',
    'qr-point', 'agence-elite', 'agenceelite', 'elite', 'www', 'mail', 'app', 'demo', 'test', 'tarifs', 'premium', 'free',
    'conditions', 'confidentialite', 'securite', 'paiement', 'facture', 'officiel', 'police', 'gouvernement', 'banque'])
$$;

create function public.enregistrer_vitrine_qrpoint(p_etablissement_id uuid, p jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adresse text := lower(btrim(coalesce(p ->> 'adresse', '')));
  v_liens jsonb := '[]'::jsonb;
  v_lien jsonb;
  v_qr uuid[];
  v_tel text := public.numero_qr(nullif(btrim(coalesce(p ->> 'telephone', '')), ''));
  v_wa text := public.numero_qr(nullif(btrim(coalesce(p ->> 'whatsapp', '')), ''));
  v_email text := nullif(lower(btrim(coalesce(p ->> 'email', ''))), '');
  t text;
  v_max integer;
begin
  perform public.exiger_permission(p_etablissement_id, 'caisse.menu_qr');
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Vitrine invalide';
  end if;
  if v_adresse !~ '^[a-z0-9](-?[a-z0-9]){2,39}$' then
    raise exception 'Adresse : 3 à 40 lettres sans accent, chiffres ou tirets (ex. chez-awa)';
  end if;
  if public.qrpoint_adresse_reservee(v_adresse) then
    raise exception 'Cette adresse est réservée, choisissez-en une autre';
  end if;
  if exists (select 1 from public.qrpoint_vitrines v where v.adresse = v_adresse and v.etablissement_id <> p_etablissement_id) then
    raise exception 'Cette adresse est déjà prise, choisissez-en une autre';
  end if;
  if (p ->> 'telephone') is not null and btrim(p ->> 'telephone') <> '' and coalesce(v_tel, '') !~ '^[0-9]{8,15}$' then
    raise exception 'Téléphone invalide, mettez l''indicatif du pays (ex. 242 06 123 45 67)';
  end if;
  if (p ->> 'whatsapp') is not null and btrim(p ->> 'whatsapp') <> '' and coalesce(v_wa, '') !~ '^[0-9]{8,15}$' then
    raise exception 'Numéro WhatsApp invalide, mettez l''indicatif du pays (ex. 242 06 123 45 67)';
  end if;
  if v_email is not null and (length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'E-mail invalide';
  end if;
  foreach t in array array['titre', 'description', 'lieu', 'horaires'] loop
    v_max := (('{"titre": 80, "description": 600, "lieu": 200, "horaires": 400}'::jsonb) ->> t)::integer;
    if length(coalesce(p ->> t, '')) > v_max then
      raise exception 'Texte trop long (% : % caractères au plus)', t, v_max;
    end if;
  end loop;
  if coalesce(p ->> 'couleur', '') <> '' and (p ->> 'couleur') !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'Couleur invalide';
  end if;
  if jsonb_typeof(p -> 'liens') = 'array' then
    if jsonb_array_length(p -> 'liens') > 12 then
      raise exception '12 liens au plus';
    end if;
    for v_lien in select value from jsonb_array_elements(p -> 'liens') loop
      continue when jsonb_typeof(v_lien) <> 'object' or btrim(coalesce(v_lien ->> 'url', '')) = '';
      if btrim(v_lien ->> 'url') !~ '^https?://[^[:space:]/?#.][^[:space:]]*$' or length(v_lien ->> 'url') > 300 then
        raise exception 'Lien « % » : l''adresse doit commencer par https://', coalesce(nullif(btrim(v_lien ->> 'libelle'), ''), v_lien ->> 'url');
      end if;
      if btrim(coalesce(v_lien ->> 'libelle', '')) = '' or length(v_lien ->> 'libelle') > 40 then
        raise exception 'Chaque lien a besoin d''un nom (40 caractères au plus)';
      end if;
      v_liens := v_liens || jsonb_build_array(jsonb_build_object('libelle', btrim(v_lien ->> 'libelle'), 'url', btrim(v_lien ->> 'url')));
    end loop;
  end if;
  -- QR codes montrés : seulement ceux de cet établissement, sans Wi-Fi (le mot de passe ne doit pas être public).
  select coalesce(array_agg(q.id order by x.n), '{}') into v_qr
  from jsonb_array_elements_text(case when jsonb_typeof(p -> 'qr_visibles') = 'array' then p -> 'qr_visibles' else '[]'::jsonb end) with ordinality x(id, n)
  join public.qr_codes q on q.id::text = x.id and q.etablissement_id = p_etablissement_id and q.type <> 'wifi';
  if cardinality(v_qr) > 20 then
    raise exception '20 QR codes au plus sur la vitrine';
  end if;
  insert into public.qrpoint_vitrines (etablissement_id, adresse, actif, titre, description, telephone, whatsapp, email, lieu,
    horaires, couleur, liens, qr_visibles, modifie_par, modifie_le)
  values (p_etablissement_id, v_adresse, coalesce((p ->> 'actif')::boolean, false), nullif(btrim(coalesce(p ->> 'titre', '')), ''),
    nullif(btrim(coalesce(p ->> 'description', '')), ''), v_tel, v_wa, v_email, nullif(btrim(coalesce(p ->> 'lieu', '')), ''),
    nullif(btrim(coalesce(p ->> 'horaires', '')), ''), nullif(p ->> 'couleur', ''), v_liens, v_qr, auth.uid(), now())
  on conflict (etablissement_id) do update set adresse = excluded.adresse, actif = excluded.actif, titre = excluded.titre,
    description = excluded.description, telephone = excluded.telephone, whatsapp = excluded.whatsapp, email = excluded.email,
    lieu = excluded.lieu, horaires = excluded.horaires, couleur = excluded.couleur, liens = excluded.liens,
    qr_visibles = excluded.qr_visibles, modifie_par = excluded.modifie_par, modifie_le = excluded.modifie_le;
  return v_adresse;
end
$$;
revoke execute on function public.enregistrer_vitrine_qrpoint(uuid, jsonb) from public, anon;
grant execute on function public.enregistrer_vitrine_qrpoint(uuid, jsonb) to authenticated;

-- Ce que voit le visiteur (sans compte). Vitrine éteinte ou inconnue : « introuvable ». Rien n'est écrit.
create function public.vitrine_qrpoint(p_adresse text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v public.qrpoint_vitrines%rowtype;
  e public.etablissements%rowtype;
  i public.etablissement_identite%rowtype;
begin
  select * into v from public.qrpoint_vitrines where adresse = lower(btrim(coalesce(p_adresse, ''))) and actif;
  if v.etablissement_id is null then
    raise exception 'Vitrine introuvable';
  end if;
  select * into e from public.etablissements where id = v.etablissement_id;
  select * into i from public.etablissement_identite where etablissement_id = v.etablissement_id;
  return jsonb_build_object(
    'titre', coalesce(v.titre, i.nom_commercial, e.nom),
    'description', v.description, 'telephone', v.telephone, 'whatsapp', v.whatsapp, 'email', v.email,
    'lieu', v.lieu, 'horaires', v.horaires, 'couleur', coalesce(v.couleur, i.couleur_principale), 'logo', i.logo_url,
    'liens', v.liens,
    'signature', exists (select 1 from public.solutions s where s.id = e.solution_id and s.liste_blanche),
    'qr', coalesce((select jsonb_agg(jsonb_build_object('nom', q.nom, 'type', q.type, 'jeton', q.jeton) order by x.n)
      from unnest(v.qr_visibles) with ordinality x(id, n)
      join public.qr_codes q on q.id = x.id and q.etablissement_id = v.etablissement_id and q.actif and q.type <> 'wifi'), '[]'::jsonb));
end
$$;
revoke execute on function public.vitrine_qrpoint(text) from public;
grant execute on function public.vitrine_qrpoint(text) to anon, authenticated;

notify pgrst, 'reload schema';
