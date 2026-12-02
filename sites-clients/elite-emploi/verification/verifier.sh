#!/usr/bin/env bash
# Vérification en ligne d'Elite Emploi depuis GitHub Actions (le conteneur de développement n'atteint pas le site).
# Écrit un rapport dans $SORTIE ; aucune donnée personnelle, aucun secret.
set -u
SORTIE=${SORTIE:-rapport}
mkdir -p "$SORTIE"
ATTENTE=${ATTENTE:-0}
COMMIT=${COMMIT:-}
# Attendre que la nouvelle version soit publiée (Workers Builds prend plusieurs minutes).
if [ "$ATTENTE" -gt 0 ] && [ -n "$COMMIT" ]; then
  fin=$(( $(date +%s) + ATTENTE ))
  while [ "$(date +%s)" -lt "$fin" ]; do
    v=$(curl -fsS --max-time 15 https://emploi.agence-elite.fr/api/sante 2>/dev/null | grep -o "\"version\":\"[^\"]*\"" || true)
    s=$(curl -fsS --max-time 15 https://elite-emploi-sonde.justegladerara.workers.dev/ 2>/dev/null | grep -o "\"commit\":\"[^\"]*\"" || true)
    echo "$(date -u +%T) site=$v sonde=$s"
    case "$v" in *"$COMMIT"*) break;; esac
    sleep 30
  done
fi
curl -sS --max-time 20 https://elite-emploi-sonde.justegladerara.workers.dev/ > "$SORTIE/sonde.json" 2>&1 || true
curl -sS --max-time 20 -D "$SORTIE/site-entetes.txt" https://emploi.agence-elite.fr/ -o "$SORTIE/site-accueil.html" 2>&1 || true
curl -sS --max-time 20 https://emploi.agence-elite.fr/api/sante > "$SORTIE/site-sante.json" 2>&1 || true
# Diagnostic de la publication (adresses *.workers.dev du compte, aucun secret).
for u in https://agence-elite-platform.justegladerara.workers.dev/rapport-elite-emploi.json \
  https://elite-emploi.justegladerara.workers.dev/api/sante https://elite-emploi-sonde.justegladerara.workers.dev/ \
  https://express-congo.justegladerara.workers.dev/ https://sites-clients-rapport.justegladerara.workers.dev/ \
  https://nom-inexistant-test.justegladerara.workers.dev/; do
  echo "== $u" >> "$SORTIE/diagnostic.txt"
  curl -sS --max-time 20 -w '\n[code %{http_code}]\n' "$u" 2>&1 | head -c 3000 >> "$SORTIE/diagnostic.txt"
done
# Étude des sources de veille : liens d'annonces des pages de liste et structure d'une annonce (extraits courts).
UA='EliteEmploiVeille/1.0 (+https://emploi.agence-elite.fr/legal/veille)'
for u in https://www.acpe.cg/offres-emplois "https://www.acpe.cg/offres-emplois?page=2" https://www.emploi.cg/recherche-jobs-congo-brazzaville https://www.emploi.cg/robots.txt; do
  echo "== $u" >> "$SORTIE/sources.txt"
  page=$(curl -gsSL --max-time 25 -A "$UA" -w '\n[code %{http_code}]' "$u" 2>&1)
  echo "$page" | tail -1 >> "$SORTIE/sources.txt"
  echo "$page" | grep -o 'href="[^"]*"' | sort | uniq -c | sort -rn | head -80 >> "$SORTIE/sources.txt"
done
for u in $(curl -gsSL --max-time 25 -A "$UA" https://www.acpe.cg/offres-emplois | grep -o 'href="[^"]*details-offre[^"]*"' | head -2 | sed 's/href="//;s/"$//') \
  $(curl -gsSL --max-time 25 -A "$UA" https://www.emploi.cg/recherche-jobs-congo-brazzaville | grep -o 'href="/offre-emploi-congo-brazzaville/[^"]*"' | head -1 | sed 's|href="|https://www.emploi.cg|;s/"$//'); do
  echo "== ANNONCE $u" >> "$SORTIE/sources.txt"
  curl -gsSL --max-time 25 -A "$UA" "$u" 2>&1 | grep -v '^\s*$' | grep -iE 'ld\+json|JobPosting|<h1|<h2|<title|og:|date|lieu|contrat|limite|entreprise|class="(offre|job|detail)' | head -60 | cut -c1-400 >> "$SORTIE/sources.txt"
done
# Contrôles rapides du site en ligne (codes HTTP uniquement).
for chemin in / /offres /api/offres /api/catalogue-tests /api/offres-externes /legal/veille /admin/veille /api/admin/veille/sources /connexion /espace /robots.txt; do
  echo "$chemin $(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://emploi.agence-elite.fr$chemin")" >> "$SORTIE/controles.txt"
done
echo "tests publics : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/catalogue-tests | grep -o '"id":' | wc -l)" >> "$SORTIE/controles.txt"
if [ -x "$(dirname "$0")/parcours.sh" ]; then "$(dirname "$0")/parcours.sh" "$SORTIE" || true; fi
ls -la "$SORTIE"
