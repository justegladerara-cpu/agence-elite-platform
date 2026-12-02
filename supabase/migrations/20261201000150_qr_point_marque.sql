-- QR Point : « votre marque seule » (2026-12-02, version finale). Un établissement QR Point peut retirer la petite
-- signature « Fait avec QR Point » de ses pages vues par les clients (page mobile, avis, vitrine, carte de fidélité).
-- Ajout seulement : par défaut rien ne change (signature montrée), et les autres solutions n'ont jamais de signature.

create table public.qrpoint_marque (
  etablissement_id uuid primary key references public.etablissements(id) on delete restrict,
  sans_signature boolean not null default false,
  modifie_par uuid references auth.users(id) on delete restrict,
  modifie_le timestamptz not null default now()
);
alter table public.qrpoint_marque enable row level security;
create policy qrpoint_marque_lecture on public.qrpoint_marque for select to authenticated
  using (public.a_permission(etablissement_id, 'caisse.menu_qr') or public.est_super_admin());
revoke insert, update, delete, truncate on public.qrpoint_marque from anon, authenticated;
grant select on public.qrpoint_marque to authenticated;

-- Vrai si la signature doit s'afficher : établissement QR Point (liste blanche) qui ne l'a pas retirée.
create function public.qrpoint_signature_visible(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.etablissements e
    join public.solutions s on s.id = e.solution_id and s.liste_blanche
    where e.id = p_etablissement_id
  ) and not coalesce((select m.sans_signature from public.qrpoint_marque m where m.etablissement_id = p_etablissement_id), false)
$$;
revoke execute on function public.qrpoint_signature_visible(uuid) from public, anon, authenticated;

-- Réglage par l'établissement (droit QR) : montrer ou retirer la signature.
create function public.qrpoint_regler_signature(p_etablissement_id uuid, p_sans_signature boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission(p_etablissement_id, 'caisse.menu_qr');
  if not public.solution_restreinte(p_etablissement_id) then
    raise exception 'Réglage réservé aux établissements QR Point';
  end if;
  insert into public.qrpoint_marque (etablissement_id, sans_signature, modifie_par, modifie_le)
  values (p_etablissement_id, coalesce(p_sans_signature, false), auth.uid(), now())
  on conflict (etablissement_id) do update
    set sans_signature = excluded.sans_signature, modifie_par = excluded.modifie_par, modifie_le = excluded.modifie_le;
  return jsonb_build_object('sans_signature', coalesce(p_sans_signature, false));
end
$$;
revoke execute on function public.qrpoint_regler_signature(uuid, boolean) from public, anon;
grant execute on function public.qrpoint_regler_signature(uuid, boolean) to authenticated;

-- Pages publiques : la signature suit maintenant le réglage (même réponse qu'avant tant que rien n'est réglé).
create or replace function public.jeton_qrpoint(p_jeton text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.qr_codes q
    where q.jeton = lower(btrim(coalesce(p_jeton, ''))) and public.qrpoint_signature_visible(q.etablissement_id)
  ) or exists (
    select 1 from public.emplacements_qr e
    where e.jeton = lower(btrim(coalesce(p_jeton, ''))) and public.qrpoint_signature_visible(e.etablissement_id)
  )
$$;
revoke execute on function public.jeton_qrpoint(text) from public;
grant execute on function public.jeton_qrpoint(text) to anon, authenticated;

notify pgrst, 'reload schema';
