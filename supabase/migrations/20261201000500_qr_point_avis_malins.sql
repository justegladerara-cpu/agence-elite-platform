-- QR Point, sprint 6 (2026-12-01, corrigé le 2026-12-02 avant toute mise en ligne) : après l'envoi d'un avis, le
-- client peut aussi laisser un avis Google en un geste : le lien est celui du QR code « Avis Google » de
-- l'établissement. Il est proposé à tout le monde, quelle que soit la note (règles de Google : pas de tri des avis).
-- Seulement pour les établissements QR Point : la page d'avis des offres Agence Elite (The Dream…) ne change pas.
-- Ajout seulement : laisser_suggestion n'est pas modifiée. Lecture seule, sans compte.

create function public.qrpoint_lien_avis_google(p_jeton text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.cible
  from public.qr_codes q
  join public.etablissements e on e.id = q.etablissement_id
  join public.solutions s on s.id = e.solution_id and s.liste_blanche
  join public.qr_codes a on a.etablissement_id = q.etablissement_id and a.type = 'avis' and a.actif and a.cible is not null
  where q.jeton = lower(btrim(coalesce(p_jeton, ''))) and q.actif
  order by a.cree_le
  limit 1
$$;
revoke execute on function public.qrpoint_lien_avis_google(text) from public;
grant execute on function public.qrpoint_lien_avis_google(text) to anon, authenticated;
