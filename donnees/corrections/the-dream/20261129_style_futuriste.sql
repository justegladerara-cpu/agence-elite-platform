-- The Dream : allume le style « Futuriste » (néons, verre fumé, fond animé). Demandé par Juste le 2026-11-29
-- (« Refonte visuelle de The Dream — Futuristic Premium UI »).
-- Exécutée UNIQUEMENT par le workflow « Corriger des données » (simulation = tout est annulé ; appliquer = JE CONFIRME).
-- Un seul réglage d'affichage (etablissement_parametres, module « etablissement », clé « apparence ») : on y ajoute
-- theme = futuriste et effets = complets. Les autres clés (polices, taille du texte, mode nuit/jour…) sont gardées.
-- Aucune vente, aucun stock, aucun compte, aucun ticket touché.
-- Pour revenir en arrière : Paramètres › Apparence › « Noir et or » (un clic), ou remettre theme = dream ici.
-- Le script s'arrête si l'établissement manque ou si la nouvelle version n'est pas allumée.
\set ON_ERROR_STOP on
begin;
set local statement_timeout = '60s';

do $$
declare
  etab uuid;
  avant jsonb;
  apres jsonb;
begin
  select e.id into etab from public.etablissements e
  where e.id = 'b82a598d-c956-4f00-89f5-5b7bf0f13bf5' and e.nom = 'The Dream Lounge Bar Restaurant';
  if etab is null then raise exception 'Établissement introuvable : arrêt'; end if;

  select data into avant from public.etablissement_parametres where etablissement_id = etab and module_id = 'etablissement';
  raise notice 'Réglages établissement avant : %', coalesce(avant, '{}'::jsonb);
  if coalesce((avant ->> 'nouvelle_version')::boolean, false) is not true then
    raise exception 'La nouvelle version n''est pas allumée chez The Dream : arrêt (rien n''est changé)';
  end if;

  update public.etablissement_parametres
  set data = data || jsonb_build_object('apparence',
        coalesce(data -> 'apparence', '{}'::jsonb) || jsonb_build_object('theme', 'futuriste', 'effets', 'complets'))
  where etablissement_id = etab and module_id = 'etablissement';

  select data into apres from public.etablissement_parametres where etablissement_id = etab and module_id = 'etablissement';
  if apres -> 'apparence' ->> 'theme' <> 'futuriste' then
    raise exception 'Résultat inattendu : style pas changé : arrêt';
  end if;
  -- Contrôle : seule la clé « apparence » a changé.
  if (apres - 'apparence') <> (avant - 'apparence') then
    raise exception 'Résultat inattendu : une autre clé que « apparence » a changé : arrêt';
  end if;
  raise notice 'Réglages établissement après : %', apres;
  raise notice 'The Dream : style futuriste allumé.';
end
$$;

\if :appliquer
  commit;
  \echo 'APPLIQUÉ.'
\else
  rollback;
  \echo 'SIMULATION : tout a été annulé, rien n''est écrit.'
\endif
