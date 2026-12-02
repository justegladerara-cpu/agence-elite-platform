-- QR Point, version finale (2026-12-02). Décision de Juste : une seule offre, 25 000 FCFA pour 12 mois, tout compris.
-- Ajout ou remplacement contrôlé seulement, rien n'est effacé :
--   1. Offre unique : toutes les fonctions QR Point sont permises à tout établissement QR Point (plus de Free/Premium).
--      Les tables d'offres (sprint 1) restent pour l'historique ; l'encaissement de 25 000 F est suivi par Agence Elite.
--   2. Équipe : un établissement QR Point peut voir et gérer ses membres (droits membres.lire / membres.gerer ajoutés
--      à la liste blanche). Un membre n'a jamais plus que les droits QR Point, quel que soit son rôle.
--   3. Nouveaux blocs de page mobile : galerie photos, vidéo, horaires, adresse et carte, questions, coupon.
--      blocs_page_qr_verifies garde exactement le même contrôle pour les blocs existants (The Dream, Hôtel 2i…).

-- ---------------------------------------------------------------------------
-- 1. Offre unique
-- ---------------------------------------------------------------------------
update public.qrpoint_plans set nom = 'QR Point', limites = '{"qr_codes": 2000, "campagnes": 200}'::jsonb where id = 'free';
update public.qrpoint_fonctions set plan_min = 'free', etat = 'disponible';
update public.qrpoint_fonctions set libelle = 'Créateur de pages complet : galerie, vidéo, horaires, carte, questions, coupon'
  where id = 'pages.createur';
update public.qrpoint_fonctions set libelle = 'Plusieurs établissements et une équipe' where id = 'equipe';
update public.qrpoint_fonctions set libelle = 'Rapport des statistiques à imprimer ou en PDF' where id = 'rapports.pdf';

-- ---------------------------------------------------------------------------
-- 2. Équipe
-- ---------------------------------------------------------------------------
insert into public.solution_permissions_autorisees (solution_id, permission_id)
select 'qrpoint', p.id from public.permissions p where p.id in ('membres.lire', 'membres.gerer')
on conflict do nothing;
-- Le module « Membres » (socle, sans licence) est proposé à QR Point et allumé pour les établissements QR Point.
insert into public.solution_modules (solution_id, module_id, par_defaut)
select 'qrpoint', 'membres', true where exists (select 1 from public.modules where id = 'membres')
on conflict (solution_id, module_id) do nothing;
insert into public.etablissement_modules (etablissement_id, module_id, actif, active_le, source)
select e.id, 'membres', true, now(), 'inclus'
from public.etablissements e
where e.solution_id = 'qrpoint' and e.statut <> 'archive' and exists (select 1 from public.modules where id = 'membres')
on conflict (etablissement_id, module_id) do update set actif = true;

-- ---------------------------------------------------------------------------
-- 3. Nouveaux blocs de page mobile
-- ---------------------------------------------------------------------------
-- L'ancien contrôle garde son nom d'origine sous un autre nom et traite toujours les blocs existants, un par un.
alter function public.blocs_page_qr_verifies(jsonb) rename to blocs_page_qr_verifies_base;
revoke execute on function public.blocs_page_qr_verifies_base(jsonb) from public, anon, authenticated;

create function public.blocs_page_qr_verifies(p jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  b jsonb;
  r jsonb := '[]'::jsonb;
  v jsonb;
  t text;
  x jsonb;
  liste jsonb;
  une jsonb;
  k text;
  lien_https constant text := '^https?://[^[:space:]/?#.][^[:space:]]*$';
begin
  if p is null or jsonb_typeof(p) <> 'array' then
    raise exception 'Page invalide';
  end if;
  if jsonb_array_length(p) > 25 then
    raise exception 'Pas plus de 25 blocs sur la page';
  end if;
  for b in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(b) <> 'object' then
      raise exception 'Bloc invalide';
    end if;
    t := b ->> 'type';
    if t is null or t not in ('galerie', 'video', 'horaires', 'carte', 'faq', 'coupon') then
      -- Blocs existants : même contrôle qu'avant.
      r := r || public.blocs_page_qr_verifies_base(jsonb_build_array(b));
      continue;
    end if;
    v := jsonb_build_object('type', t);
    -- Titre et texte communs (mêmes limites que les autres blocs).
    if jsonb_typeof(b -> 'titre') = 'string' and btrim(b ->> 'titre') <> '' then
      if length(b ->> 'titre') > 80 then raise exception 'Texte trop long dans un bloc (80 caractères au plus)'; end if;
      v := v || jsonb_build_object('titre', btrim(b ->> 'titre'));
    end if;
    if jsonb_typeof(b -> 'texte') = 'string' and btrim(b ->> 'texte') <> '' then
      if length(b ->> 'texte') > 600 then raise exception 'Texte trop long dans un bloc (600 caractères au plus)'; end if;
      v := v || jsonb_build_object('texte', btrim(b ->> 'texte'));
    end if;

    if t = 'galerie' then
      -- Photos réduites par l'écran (JPEG ou PNG en data:), 6 au plus, 150 000 caractères chacune au plus.
      liste := '[]'::jsonb;
      if jsonb_typeof(b -> 'photos') = 'array' then
        if jsonb_array_length(b -> 'photos') > 6 then raise exception 'Galerie : 6 photos au plus'; end if;
        for x in select value from jsonb_array_elements(b -> 'photos') loop
          if jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$' then
            raise exception 'Galerie : photo invalide';
          end if;
          if length(x #>> '{}') > 150000 then raise exception 'Galerie : photo trop lourde'; end if;
          liste := liste || jsonb_build_array(x);
        end loop;
      end if;
      v := v || jsonb_build_object('photos', liste);

    elsif t = 'video' then
      if coalesce(btrim(b ->> 'lien'), '') !~ lien_https or length(b ->> 'lien') > 300 then
        raise exception 'Vidéo : collez le lien de la vidéo (il commence par https://)';
      end if;
      v := v || jsonb_build_object('lien', btrim(b ->> 'lien'));

    elsif t = 'horaires' then
      liste := '[]'::jsonb;
      if jsonb_typeof(b -> 'lignes') = 'array' then
        if jsonb_array_length(b -> 'lignes') > 14 then raise exception 'Horaires : 14 lignes au plus'; end if;
        for x in select value from jsonb_array_elements(b -> 'lignes') loop
          if jsonb_typeof(x) <> 'object' then raise exception 'Horaires : ligne invalide'; end if;
          if coalesce(length(x ->> 'jour'), 0) > 30 or coalesce(length(x ->> 'heures'), 0) > 40 then
            raise exception 'Horaires : texte trop long (30 caractères pour le jour, 40 pour les heures)';
          end if;
          if jsonb_typeof(x -> 'jour') = 'string' and btrim(x ->> 'jour') <> '' then
            liste := liste || jsonb_build_array(jsonb_build_object('jour', btrim(x ->> 'jour'),
              'heures', coalesce(nullif(btrim(case when jsonb_typeof(x -> 'heures') = 'string' then x ->> 'heures' end), ''), 'Fermé')));
          end if;
        end loop;
      end if;
      v := v || jsonb_build_object('lignes', liste);

    elsif t = 'carte' then
      if jsonb_typeof(b -> 'adresse') <> 'string' or btrim(b ->> 'adresse') = '' then
        raise exception 'Adresse : écrivez l''adresse ou le quartier';
      end if;
      if length(b ->> 'adresse') > 200 then raise exception 'Adresse : 200 caractères au plus'; end if;
      v := v || jsonb_build_object('adresse', btrim(b ->> 'adresse'));
      if jsonb_typeof(b -> 'lien') = 'string' and btrim(b ->> 'lien') <> '' then
        if btrim(b ->> 'lien') !~ lien_https or length(b ->> 'lien') > 300 then
          raise exception 'Adresse : le lien de la carte doit commencer par https://';
        end if;
        v := v || jsonb_build_object('lien', btrim(b ->> 'lien'));
      end if;

    elsif t = 'faq' then
      liste := '[]'::jsonb;
      if jsonb_typeof(b -> 'questions') = 'array' then
        if jsonb_array_length(b -> 'questions') > 20 then raise exception 'Questions : 20 au plus'; end if;
        for x in select value from jsonb_array_elements(b -> 'questions') loop
          if jsonb_typeof(x) <> 'object' then raise exception 'Questions : ligne invalide'; end if;
          if coalesce(length(x ->> 'q'), 0) > 160 or coalesce(length(x ->> 'r'), 0) > 600 then
            raise exception 'Questions : texte trop long (160 caractères pour la question, 600 pour la réponse)';
          end if;
          if jsonb_typeof(x -> 'q') = 'string' and btrim(x ->> 'q') <> '' then
            une := jsonb_build_object('q', btrim(x ->> 'q'));
            if jsonb_typeof(x -> 'r') = 'string' and btrim(x ->> 'r') <> '' then
              une := une || jsonb_build_object('r', btrim(x ->> 'r'));
            end if;
            liste := liste || jsonb_build_array(une);
          end if;
        end loop;
      end if;
      v := v || jsonb_build_object('questions', liste);

    elsif t = 'coupon' then
      foreach k in array array['code', 'validite'] loop
        if jsonb_typeof(b -> k) = 'string' and btrim(b ->> k) <> '' then
          if length(b ->> k) > (case k when 'code' then 30 else 60 end) then
            raise exception 'Coupon : texte trop long (30 caractères pour le code, 60 pour la validité)';
          end if;
          v := v || jsonb_build_object(k, btrim(b ->> k));
        end if;
      end loop;
      if v ? 'code' and (v ->> 'code') !~ '^[[:alnum:] _-]+$' then
        raise exception 'Coupon : le code ne contient que des lettres, des chiffres, des espaces et des tirets';
      end if;
      if not v ? 'titre' then raise exception 'Coupon : écrivez l''offre (ex. -10 %% sur la première visite)'; end if;
    end if;
    r := r || jsonb_build_array(v);
  end loop;
  if (select count(*) from jsonb_array_elements(r) y where y ->> 'type' = 'formulaire') > 1 then
    raise exception 'Un seul formulaire par page';
  end if;
  return r;
end
$$;
revoke execute on function public.blocs_page_qr_verifies(jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
