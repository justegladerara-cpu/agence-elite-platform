-- QR Point, sprint 4 (2026-12-01) : mode code. Le gérant écrit une partie de sa page mobile en HTML et CSS.
-- Sécurité (choix : cadre isolé, sans JavaScript) :
--   * la base refuse le JavaScript et ce qui sert à le cacher (<script>, on…=, javascript:, <iframe>, <object>,
--     <embed>, <form>, <meta>, <base>, <link>, @import, expression()) ;
--   * le site affiche ce code dans un cadre isolé (iframe sandbox SANS allow-scripts) avec une règle de sécurité
--     (Content-Security-Policy) qui interdit scripts, formulaires, cadres et connexions ;
--   * réservé à QR Point Premium ; pour les offres Agence Elite, permis avec le droit QR (même règle que les
--     campagnes). Rien ne change pour une page sans code.
-- La section de code s'affiche sous les blocs d'une page déjà allumée : elle ne remplace pas la page.
-- Ne modifie pas le corps de page_qr_publique : l'ancienne fonction est renommée et la nouvelle l'appelle, puis
-- ajoute le code s'il existe.

insert into public.qrpoint_fonctions (id, libelle, plan_min, etat, ordre) values
  ('pages.code', 'Mode code (HTML et CSS) dans un cadre isolé', 'premium', 'disponible', 135);

create table public.pages_qr_code (
  qr_code_id uuid primary key references public.pages_qr(qr_code_id) on delete restrict,
  etablissement_id uuid not null references public.etablissements(id) on delete restrict,
  actif boolean not null default false,
  html text not null default '' check (length(html) <= 50000),
  css text not null default '' check (length(css) <= 20000),
  modifie_par uuid references auth.users(id) on delete restrict,
  modifie_le timestamptz not null default now()
);
create index pages_qr_code_etablissement_idx on public.pages_qr_code(etablissement_id);
alter table public.pages_qr_code enable row level security;
create policy lecture on public.pages_qr_code for select to authenticated
  using (public.lecture_autorisee(etablissement_id, 'caisse.menu_qr'));
revoke all on public.pages_qr_code from anon;
revoke insert, update, delete, truncate on public.pages_qr_code from authenticated;
grant select on public.pages_qr_code to authenticated;
create trigger pages_qr_code_verrou_etablissement before update on public.pages_qr_code
  for each row execute function public.verrouiller_etablissement_id();
create trigger pages_qr_code_sans_suppression before delete on public.pages_qr_code
  for each row execute function public.refuser_suppression();

create function public.code_page_qr_permis(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.solution_restreinte(p_etablissement_id) or public.qrpoint_permise_de(p_etablissement_id, 'pages.code')
$$;
revoke execute on function public.code_page_qr_permis(uuid) from public, anon, authenticated;

-- Raison du refus, ou null si le code est accepté (fonction pure, testée).
create function public.code_page_qr_refus(p_html text, p_css text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(p_html, '') ~* '<\s*/?\s*(script|iframe|frame|frameset|object|embed|applet|form|meta|base|link|portal)\M'
      then 'Ce code contient une balise interdite (script, iframe, form, meta, link…). Seuls le HTML et le CSS sont permis.'
    when coalesce(p_html, '') ~* '<[^>]*[\s/"'']on[a-z]+\s*=' then 'Ce code contient du JavaScript (onclick, onload…). Seuls le HTML et le CSS sont permis.'
    when (coalesce(p_html, '') || coalesce(p_css, '')) ~* '(java|vb)script\s*:' then 'Ce code contient un lien « javascript: ». Il est interdit.'
    when coalesce(p_css, '') ~* '@import|expression\s*\(|behavior\s*:|-moz-binding' then 'Ce CSS contient une règle interdite (@import, expression…).'
    when coalesce(p_css, '') ~* '<\s*/?\s*style' then 'Écrivez le CSS sans la balise <style>.'
    else null
  end
$$;

create function public.enregistrer_code_page_qr(p_qr_code_id uuid, p jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pg public.pages_qr%rowtype;
  v_html text := coalesce(p ->> 'html', '');
  v_css text := coalesce(p ->> 'css', '');
  v_actif boolean := coalesce((p ->> 'actif')::boolean, false);
  v_refus text;
begin
  select * into pg from public.pages_qr where qr_code_id = p_qr_code_id;
  if pg.qr_code_id is null then
    raise exception 'Enregistrez d''abord la page avec ses blocs';
  end if;
  perform public.exiger_permission(pg.etablissement_id, 'caisse.menu_qr');
  if not public.code_page_qr_permis(pg.etablissement_id) then
    raise exception 'Le mode code fait partie de QR Point Premium' using errcode = '42501';
  end if;
  if length(v_html) > 50000 then raise exception 'HTML trop long (50 000 caractères au plus)'; end if;
  if length(v_css) > 20000 then raise exception 'CSS trop long (20 000 caractères au plus)'; end if;
  v_refus := public.code_page_qr_refus(v_html, v_css);
  if v_refus is not null then
    raise exception '%', v_refus;
  end if;
  if v_actif and btrim(v_html) = '' then
    raise exception 'Écrivez du HTML avant d''allumer la section de code';
  end if;
  insert into public.pages_qr_code (qr_code_id, etablissement_id, actif, html, css, modifie_par, modifie_le)
  values (pg.qr_code_id, pg.etablissement_id, v_actif, v_html, v_css, auth.uid(), now())
  on conflict (qr_code_id) do update set actif = excluded.actif, html = excluded.html, css = excluded.css,
    modifie_par = excluded.modifie_par, modifie_le = excluded.modifie_le;
end
$$;
revoke execute on function public.enregistrer_code_page_qr(uuid, jsonb) from public, anon;
grant execute on function public.enregistrer_code_page_qr(uuid, jsonb) to authenticated;

-- Page publique : la même qu'avant, plus { code: { html, css } } si une section de code est allumée et permise.
alter function public.page_qr_publique(public.qr_codes) rename to page_qr_publique_blocs;

create function public.page_qr_publique(q public.qr_codes)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb := public.page_qr_publique_blocs(q);
  c public.pages_qr_code%rowtype;
begin
  if v is null then
    return null;
  end if;
  select * into c from public.pages_qr_code where qr_code_id = q.id and actif;
  if c.qr_code_id is not null and public.code_page_qr_permis(q.etablissement_id)
     and public.code_page_qr_refus(c.html, c.css) is null then
    v := v || jsonb_build_object('code', jsonb_build_object('html', c.html, 'css', c.css));
  end if;
  return v;
end
$$;
revoke execute on function public.page_qr_publique(public.qr_codes) from public, anon, authenticated;

notify pgrst, 'reload schema';
