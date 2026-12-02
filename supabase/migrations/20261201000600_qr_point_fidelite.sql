-- QR Point, sprint 7 (2026-12-01) : carte de fidélité à tampons (QR Point Premium).
-- Le gérant (ou son équipe) donne un tampon depuis son espace en tapant le numéro du client : c'est toujours une
-- personne de l'établissement qui tamponne, jamais le client seul (pas de triche en scannant dix fois).
-- Le client reçoit un lien « #/carte/<jeton> » (par WhatsApp) pour voir ses tampons, sans compte.
-- Un même numéro ne reçoit pas deux tampons en moins d'une heure (sauf si le gérant le force).
-- Tables à part, sans lien avec le module fidélité des offres Agence Elite (fidelite_*) : rien ne change pour eux.

insert into public.qrpoint_fonctions (id, libelle, plan_min, etat, ordre) values
  ('fidelite', 'Carte de fidélité à tampons', 'premium', 'disponible', 115);

create table public.qrpoint_fidelite_reglages (
  etablissement_id uuid primary key references public.etablissements(id) on delete restrict,
  actif boolean not null default true,
  tampons_requis integer not null default 10 check (tampons_requis between 3 and 30),
  recompense text not null default 'Un cadeau offert' check (length(btrim(recompense)) between 1 and 120),
  modifie_par uuid references auth.users(id) on delete restrict,
  modifie_le timestamptz not null default now()
);

create table public.qrpoint_cartes (
  id uuid primary key default gen_random_uuid(),
  etablissement_id uuid not null references public.etablissements(id) on delete restrict,
  jeton text not null unique default left(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 24) check (jeton ~ '^[a-f0-9]{24}$'),
  nom text not null check (length(btrim(nom)) between 1 and 80),
  telephone text not null check (telephone ~ '^[0-9]{8,15}$'),
  tampons integer not null default 0 check (tampons >= 0),
  recompenses integer not null default 0 check (recompenses >= 0),
  dernier_tampon timestamptz,
  cree_le timestamptz not null default now(),
  unique (etablissement_id, telephone)
);
create index qrpoint_cartes_etablissement_idx on public.qrpoint_cartes(etablissement_id, dernier_tampon desc nulls last);

create table public.qrpoint_cartes_journal (
  id uuid primary key default gen_random_uuid(),
  carte_id uuid not null references public.qrpoint_cartes(id) on delete restrict,
  etablissement_id uuid not null references public.etablissements(id) on delete restrict,
  sorte text not null check (sorte in ('tampon', 'recompense')),
  nombre integer not null check (nombre <> 0),
  acteur uuid references auth.users(id) on delete restrict,
  le timestamptz not null default now()
);
create index qrpoint_cartes_journal_carte_idx on public.qrpoint_cartes_journal(carte_id, le desc);

alter table public.qrpoint_fidelite_reglages enable row level security;
alter table public.qrpoint_cartes enable row level security;
alter table public.qrpoint_cartes_journal enable row level security;
create policy lecture on public.qrpoint_fidelite_reglages for select to authenticated using (public.lecture_autorisee(etablissement_id, 'caisse.menu_qr'));
create policy lecture on public.qrpoint_cartes for select to authenticated using (public.lecture_autorisee(etablissement_id, 'caisse.menu_qr'));
create policy lecture on public.qrpoint_cartes_journal for select to authenticated using (public.lecture_autorisee(etablissement_id, 'caisse.menu_qr'));
revoke all on public.qrpoint_fidelite_reglages, public.qrpoint_cartes, public.qrpoint_cartes_journal from anon;
revoke insert, update, delete, truncate on public.qrpoint_fidelite_reglages, public.qrpoint_cartes, public.qrpoint_cartes_journal from authenticated;
grant select on public.qrpoint_fidelite_reglages, public.qrpoint_cartes, public.qrpoint_cartes_journal to authenticated;
create trigger qrpoint_cartes_verrou_etablissement before update on public.qrpoint_cartes
  for each row execute function public.verrouiller_etablissement_id();
create trigger qrpoint_cartes_sans_suppression before delete on public.qrpoint_cartes
  for each row execute function public.refuser_suppression();
create trigger qrpoint_cartes_journal_sans_suppression before delete on public.qrpoint_cartes_journal
  for each row execute function public.refuser_suppression();
create trigger qrpoint_fidelite_reglages_verrou before update on public.qrpoint_fidelite_reglages
  for each row execute function public.verrouiller_etablissement_id();

create function public.qrpoint_fidelite_permise(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.a_permission(p_etablissement_id, 'caisse.menu_qr')
     and (not public.solution_restreinte(p_etablissement_id) or public.qrpoint_permise_de(p_etablissement_id, 'fidelite'))
$$;
revoke execute on function public.qrpoint_fidelite_permise(uuid) from public, anon, authenticated;

create function public.qrpoint_exiger_fidelite(p_etablissement_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission(p_etablissement_id, 'caisse.menu_qr');
  if not public.qrpoint_fidelite_permise(p_etablissement_id) then
    raise exception 'La carte de fidélité fait partie de QR Point Premium' using errcode = '42501';
  end if;
end
$$;
revoke execute on function public.qrpoint_exiger_fidelite(uuid) from public, anon, authenticated;

create function public.qrpoint_regler_fidelite(p_etablissement_id uuid, p jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_requis integer;
  v_recompense text := btrim(coalesce(p ->> 'recompense', ''));
begin
  perform public.qrpoint_exiger_fidelite(p_etablissement_id);
  begin
    v_requis := coalesce(nullif(p ->> 'tampons_requis', '')::integer, 10);
  exception when others then
    raise exception 'Nombre de tampons invalide';
  end;
  if v_requis not between 3 and 30 then
    raise exception 'Entre 3 et 30 tampons pour une récompense';
  end if;
  if length(v_recompense) not between 1 and 120 then
    raise exception 'Écrivez la récompense (120 caractères au plus)';
  end if;
  insert into public.qrpoint_fidelite_reglages (etablissement_id, actif, tampons_requis, recompense, modifie_par, modifie_le)
  values (p_etablissement_id, coalesce((p ->> 'actif')::boolean, true), v_requis, v_recompense, auth.uid(), now())
  on conflict (etablissement_id) do update set actif = excluded.actif, tampons_requis = excluded.tampons_requis,
    recompense = excluded.recompense, modifie_par = excluded.modifie_par, modifie_le = excluded.modifie_le;
end
$$;
revoke execute on function public.qrpoint_regler_fidelite(uuid, jsonb) from public, anon;
grant execute on function public.qrpoint_regler_fidelite(uuid, jsonb) to authenticated;

-- Donner un tampon (crée la carte au premier tampon). Renvoie la carte et si la récompense est prête.
create function public.qrpoint_tamponner(p_etablissement_id uuid, p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.qrpoint_fidelite_reglages%rowtype;
  c public.qrpoint_cartes%rowtype;
  v_tel text := public.numero_qr(nullif(btrim(coalesce(p ->> 'telephone', '')), ''));
  v_nom text := nullif(btrim(coalesce(p ->> 'nom', '')), '');
  v_forcer boolean := coalesce((p ->> 'forcer')::boolean, false);
begin
  perform public.qrpoint_exiger_fidelite(p_etablissement_id);
  select * into r from public.qrpoint_fidelite_reglages where etablissement_id = p_etablissement_id;
  if r.etablissement_id is null or not r.actif then
    raise exception 'Réglez d''abord la carte de fidélité (nombre de tampons et récompense)';
  end if;
  if coalesce(v_tel, '') !~ '^[0-9]{8,15}$' then
    raise exception 'Numéro invalide, mettez l''indicatif du pays (ex. 242 06 123 45 67)';
  end if;
  select * into c from public.qrpoint_cartes where etablissement_id = p_etablissement_id and telephone = v_tel for update;
  if c.id is null then
    if v_nom is null or length(v_nom) > 80 then
      raise exception 'Nouveau client : écrivez son prénom';
    end if;
    insert into public.qrpoint_cartes (etablissement_id, nom, telephone) values (p_etablissement_id, v_nom, v_tel) returning * into c;
  elsif c.dernier_tampon > now() - interval '1 hour' and not v_forcer then
    raise exception 'Ce client a déjà reçu un tampon il y a moins d''une heure' using errcode = 'P0001', hint = 'deja';
  end if;
  update public.qrpoint_cartes set tampons = tampons + 1, dernier_tampon = now(),
    nom = coalesce(v_nom, nom) where id = c.id returning * into c;
  insert into public.qrpoint_cartes_journal (carte_id, etablissement_id, sorte, nombre, acteur) values (c.id, p_etablissement_id, 'tampon', 1, auth.uid());
  return jsonb_build_object('id', c.id, 'jeton', c.jeton, 'nom', c.nom, 'telephone', c.telephone, 'tampons', c.tampons,
    'requis', r.tampons_requis, 'recompense', r.recompense, 'prete', c.tampons >= r.tampons_requis);
end
$$;
revoke execute on function public.qrpoint_tamponner(uuid, jsonb) from public, anon;
grant execute on function public.qrpoint_tamponner(uuid, jsonb) to authenticated;

-- Remettre la récompense : retire le nombre de tampons demandé.
create function public.qrpoint_donner_recompense(p_carte_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_cartes%rowtype;
  r public.qrpoint_fidelite_reglages%rowtype;
begin
  select * into c from public.qrpoint_cartes where id = p_carte_id for update;
  if c.id is null then
    raise exception 'Carte introuvable';
  end if;
  perform public.qrpoint_exiger_fidelite(c.etablissement_id);
  select * into r from public.qrpoint_fidelite_reglages where etablissement_id = c.etablissement_id;
  if c.tampons < r.tampons_requis then
    raise exception 'Pas encore assez de tampons (% sur %)', c.tampons, r.tampons_requis;
  end if;
  update public.qrpoint_cartes set tampons = tampons - r.tampons_requis, recompenses = recompenses + 1 where id = c.id returning * into c;
  insert into public.qrpoint_cartes_journal (carte_id, etablissement_id, sorte, nombre, acteur) values (c.id, c.etablissement_id, 'recompense', -r.tampons_requis, auth.uid());
  return jsonb_build_object('id', c.id, 'tampons', c.tampons, 'recompenses', c.recompenses);
end
$$;
revoke execute on function public.qrpoint_donner_recompense(uuid) from public, anon;
grant execute on function public.qrpoint_donner_recompense(uuid) to authenticated;

-- Ce que voit le client avec son lien (sans compte) : prénom, tampons, récompense. Ni numéro ni historique.
create function public.carte_fidelite_qrpoint(p_jeton text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.qrpoint_cartes%rowtype;
  r public.qrpoint_fidelite_reglages%rowtype;
  e public.etablissements%rowtype;
  i public.etablissement_identite%rowtype;
begin
  select * into c from public.qrpoint_cartes where jeton = lower(btrim(coalesce(p_jeton, '')));
  if c.id is null then
    raise exception 'Carte introuvable';
  end if;
  select * into r from public.qrpoint_fidelite_reglages where etablissement_id = c.etablissement_id;
  select * into e from public.etablissements where id = c.etablissement_id;
  select * into i from public.etablissement_identite where etablissement_id = c.etablissement_id;
  return jsonb_build_object('prenom', split_part(c.nom, ' ', 1), 'tampons', c.tampons, 'recompenses', c.recompenses,
    'requis', coalesce(r.tampons_requis, 10), 'recompense', r.recompense, 'actif', coalesce(r.actif, false),
    'etablissement', coalesce(i.nom_commercial, e.nom), 'logo', i.logo_url, 'couleur', i.couleur_principale,
    'signature', exists (select 1 from public.solutions s where s.id = e.solution_id and s.liste_blanche));
end
$$;
revoke execute on function public.carte_fidelite_qrpoint(text) from public;
grant execute on function public.carte_fidelite_qrpoint(text) to anon, authenticated;

notify pgrst, 'reload schema';
