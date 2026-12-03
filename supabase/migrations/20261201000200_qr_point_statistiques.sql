-- QR Point, sprint 2 (2026-12-01) : statistiques avancées.
-- Ajoute seulement des fonctions de LECTURE (rien n'est modifié dans les données) :
--   * qrpoint_statistiques(etab, p) : scans sur une période choisie, visiteurs uniques, comparaison avec la période
--     d'avant, jours, heures, jours de la semaine, appareils, QR codes les plus scannés ; avec Premium (ou hors QR
--     Point) : pays, villes, sources et campagnes. Filtre possible sur un QR code ou une campagne.
--   * qrpoint_historique_scans(etab, p) : la liste des scans (pour l'écran et l'export CSV). Aucune donnée
--     personnelle : ni adresse IP, ni position GPS, ni identifiant de visiteur.
-- Free : 30 derniers jours au plus. Premium : jusqu'à 366 jours. Pour les offres Agence Elite (The Dream…), tout est
-- permis avec le droit QR, comme pour les campagnes : rien ne change dans leurs écrans actuels.
-- Dépend de 20261201000100_qr_point_premium.sql (qrpoint_fonctions, qr_campagnes, colonnes pays/ville/source).

update public.qrpoint_fonctions set etat = 'disponible', libelle = 'Pays, ville, source, campagnes, historique sur un an'
where id = 'stats.avancees';

-- Vrai si les statistiques avancées sont ouvertes : QR Point Premium, ou toute autre solution.
create function public.qr_stats_avancees_permises(p_etablissement_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.solution_restreinte(p_etablissement_id) or public.qrpoint_permise_de(p_etablissement_id, 'stats.avancees')
$$;
revoke execute on function public.qr_stats_avancees_permises(uuid) from public, anon, authenticated;

-- Période demandée, ramenée aux limites de l'offre. Renvoie debut, fin (dates locales, incluses) et 'limitee'.
create function public.qr_periode_stats(p_etablissement_id uuid, p jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_aujourdhui date := public.date_locale(p_etablissement_id);
  v_max integer := case when public.qr_stats_avancees_permises(p_etablissement_id) then 366 else 30 end;
  v_fin date;
  v_debut date;
  v_limitee boolean := false;
begin
  begin
    v_fin := least(coalesce(nullif(p ->> 'fin', '')::date, v_aujourdhui), v_aujourdhui);
    -- « jours » : les N derniers jours selon la date du lieu de l'établissement (pas celle du téléphone).
    v_debut := coalesce(nullif(p ->> 'debut', '')::date,
      v_fin - (least(greatest(coalesce(nullif(p ->> 'jours', '')::integer, 30), 1), 366) - 1));
  exception when others then
    raise exception 'Dates incorrectes' using errcode = '22007';
  end;
  if v_debut > v_fin then
    v_debut := v_fin;
  end if;
  if v_debut < v_aujourdhui - (v_max - 1) then
    v_debut := v_aujourdhui - (v_max - 1);
    v_limitee := true;
    if v_fin < v_debut then v_fin := v_debut; end if;
  end if;
  return jsonb_build_object('debut', v_debut, 'fin', v_fin, 'jours', v_fin - v_debut + 1, 'limitee', v_limitee,
    'max_jours', v_max);
end
$$;
revoke execute on function public.qr_periode_stats(uuid, jsonb) from public, anon, authenticated;

create function public.qrpoint_statistiques(p_etablissement_id uuid, p jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tz text := coalesce((select e.fuseau from public.etablissements e where e.id = p_etablissement_id), 'UTC');
  v_periode jsonb;
  v_debut date;
  v_fin date;
  v_jours integer;
  v_qr uuid;
  v_campagne uuid;
  v_avancees boolean;
  v_res jsonb;
begin
  if auth.uid() is null or not public.lecture_autorisee(p_etablissement_id, 'caisse.menu_qr') then
    raise exception 'Permission refusée : caisse.menu_qr' using errcode = '42501';
  end if;
  p := coalesce(p, '{}'::jsonb);
  begin
    v_qr := nullif(p ->> 'qr_code_id', '')::uuid;
    v_campagne := nullif(p ->> 'campagne_id', '')::uuid;
  exception when others then
    raise exception 'Filtre incorrect' using errcode = '22023';
  end;
  v_avancees := public.qr_stats_avancees_permises(p_etablissement_id);
  v_periode := public.qr_periode_stats(p_etablissement_id, p);
  v_debut := (v_periode ->> 'debut')::date;
  v_fin := (v_periode ->> 'fin')::date;
  v_jours := (v_periode ->> 'jours')::integer;

  with tous as (
    select s.qr_code_id, s.emplacement_id, s.appareil, s.visiteur, s.pays, s.ville, s.source,
      (s.scanne_le at time zone v_tz) moment, q.campagne_id
    from public.qr_scans s
    left join public.qr_codes q on q.id = s.qr_code_id
    where s.etablissement_id = p_etablissement_id
      -- Marge d'un jour de chaque côté (fuseau), puis filtre exact sur la date locale.
      and s.scanne_le >= (v_debut - v_jours - 1)::timestamp at time zone 'UTC'
      and s.scanne_le < (v_fin + 2)::timestamp at time zone 'UTC'
      and (v_qr is null or s.qr_code_id = v_qr)
      and (v_campagne is null or q.campagne_id = v_campagne)
  ), scans as (
    select * from tous where moment::date between v_debut and v_fin
  ), avant as (
    select * from tous where moment::date between v_debut - v_jours and v_debut - 1
  )
  select jsonb_build_object(
    'periode', v_periode,
    'avancees', v_avancees,
    'total', (select count(*) from scans),
    'uniques', (select count(distinct coalesce(visiteur, md5(moment::text))) from scans),
    'precedent', jsonb_build_object(
      'total', (select count(*) from avant),
      'uniques', (select count(distinct coalesce(visiteur, md5(moment::text))) from avant)),
    'jours', (select jsonb_agg(jsonb_build_object('jour', j::date,
        'scans', (select count(*) from scans s where s.moment::date = j::date),
        'uniques', (select count(distinct s.visiteur) from scans s where s.moment::date = j::date)) order by j)
      from generate_series(v_debut::timestamp, v_fin::timestamp, interval '1 day') j),
    'heures', (select jsonb_agg(jsonb_build_object('heure', h,
        'scans', (select count(*) from scans s where extract(hour from s.moment) = h)) order by h)
      from generate_series(0, 23) h),
    -- 1 = lundi … 7 = dimanche
    'semaine', (select jsonb_agg(jsonb_build_object('jour', d,
        'scans', (select count(*) from scans s where extract(isodow from s.moment) = d)) order by d)
      from generate_series(1, 7) d),
    'appareils', (select jsonb_build_object(
        'mobile', count(*) filter (where appareil = 'mobile'), 'tablette', count(*) filter (where appareil = 'tablette'),
        'ordinateur', count(*) filter (where appareil = 'ordinateur'),
        'inconnu', count(*) filter (where appareil is null or appareil not in ('mobile', 'tablette', 'ordinateur')))
      from scans),
    'codes', coalesce((select jsonb_agg(x order by (x ->> 'scans')::integer desc, x ->> 'nom') from (
        select jsonb_build_object('id', q.id, 'nom', q.nom, 'type', q.type, 'campagne_id', q.campagne_id,
          'scans', count(*), 'uniques', count(distinct s.visiteur)) x
        from scans s join public.qr_codes q on q.id = s.qr_code_id
        group by q.id, q.nom, q.type, q.campagne_id
        order by count(*) desc, q.nom
        limit 10) t), '[]'::jsonb),
    'pays', case when v_avancees then coalesce((select jsonb_agg(jsonb_build_object('pays', t.pays, 'scans', t.n) order by t.n desc, t.pays) from (
        select coalesce(s.pays, '??') pays, count(*) n from scans s group by 1 order by 2 desc, 1 limit 15) t), '[]'::jsonb) end,
    'villes', case when v_avancees then coalesce((select jsonb_agg(jsonb_build_object('ville', t.ville, 'pays', t.pays, 'scans', t.n) order by t.n desc, t.ville) from (
        select s.ville, s.pays, count(*) n from scans s where s.ville is not null group by 1, 2 order by 3 desc, 1 limit 15) t), '[]'::jsonb) end,
    'sources', case when v_avancees then coalesce((select jsonb_agg(jsonb_build_object('source', t.source, 'scans', t.n) order by t.n desc, t.source) from (
        select coalesce(s.source, 'inconnue') source, count(*) n from scans s group by 1) t), '[]'::jsonb) end,
    'campagnes', case when v_avancees then coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nom', c.nom, 'couleur', c.couleur,
          'archivee', c.archivee,
          'qr_codes', (select count(*) from public.qr_codes q where q.campagne_id = c.id),
          'scans', (select count(*) from scans s where s.campagne_id = c.id),
          'uniques', (select count(distinct s.visiteur) from scans s where s.campagne_id = c.id),
          'precedent', (select count(*) from avant a where a.campagne_id = c.id)) order by c.archivee, c.nom)
        from public.qr_campagnes c where c.etablissement_id = p_etablissement_id), '[]'::jsonb) end
  ) into v_res;
  return v_res;
end
$$;
revoke execute on function public.qrpoint_statistiques(uuid, jsonb) from public, anon;
grant execute on function public.qrpoint_statistiques(uuid, jsonb) to authenticated;

-- Liste des scans (les plus récents d'abord, 5 000 au plus). Réservée aux statistiques avancées.
create function public.qrpoint_historique_scans(p_etablissement_id uuid, p jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tz text := coalesce((select e.fuseau from public.etablissements e where e.id = p_etablissement_id), 'UTC');
  v_periode jsonb;
  v_debut date;
  v_fin date;
  v_qr uuid;
  v_campagne uuid;
  v_limite integer;
begin
  if auth.uid() is null or not public.lecture_autorisee(p_etablissement_id, 'caisse.menu_qr') then
    raise exception 'Permission refusée : caisse.menu_qr' using errcode = '42501';
  end if;
  if not public.qr_stats_avancees_permises(p_etablissement_id) then
    raise exception 'L’historique des scans fait partie de QR Point Premium' using errcode = '42501';
  end if;
  p := coalesce(p, '{}'::jsonb);
  begin
    v_qr := nullif(p ->> 'qr_code_id', '')::uuid;
    v_campagne := nullif(p ->> 'campagne_id', '')::uuid;
    v_limite := least(greatest(coalesce(nullif(p ->> 'limite', '')::integer, 500), 1), 5000);
  exception when others then
    raise exception 'Filtre incorrect' using errcode = '22023';
  end;
  v_periode := public.qr_periode_stats(p_etablissement_id, p);
  v_debut := (v_periode ->> 'debut')::date;
  v_fin := (v_periode ->> 'fin')::date;
  return jsonb_build_object('periode', v_periode, 'scans', coalesce((
    select jsonb_agg(t.ligne order by t.moment desc) from (
      select (s.scanne_le at time zone v_tz) moment, jsonb_build_object(
        'moment', to_char(s.scanne_le at time zone v_tz, 'YYYY-MM-DD HH24:MI'),
        'qr', coalesce(q.nom, e.libelle), 'type', coalesce(q.type, 'table'),
        'campagne', c.nom, 'appareil', coalesce(s.appareil, 'inconnu'),
        'pays', s.pays, 'ville', s.ville, 'source', s.source) ligne
      from public.qr_scans s
      left join public.qr_codes q on q.id = s.qr_code_id
      left join public.emplacements_qr e on e.id = s.emplacement_id
      left join public.qr_campagnes c on c.id = q.campagne_id
      where s.etablissement_id = p_etablissement_id
        and s.scanne_le >= (v_debut - 1)::timestamp at time zone 'UTC'
        and s.scanne_le < (v_fin + 2)::timestamp at time zone 'UTC'
        and (s.scanne_le at time zone v_tz)::date between v_debut and v_fin
        and (v_qr is null or s.qr_code_id = v_qr)
        and (v_campagne is null or q.campagne_id = v_campagne)
      order by s.scanne_le desc
      limit v_limite) t), '[]'::jsonb));
end
$$;
revoke execute on function public.qrpoint_historique_scans(uuid, jsonb) from public, anon;
grant execute on function public.qrpoint_historique_scans(uuid, jsonb) to authenticated;
