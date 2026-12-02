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
# Étude des sources de veille (robots.txt et structure des pages publiques, extraits courts).
for u in https://www.acpe.cg/offres-emplois-departement/5 https://www.emploi.cg/ https://www.emploi-congo.com/ \
  "https://api.reliefweb.int/v2/jobs?appname=elite-emploi&filter[field]=country.iso3&filter[value]=cog&limit=2"; do
  echo "== $u" >> "$SORTIE/sources.txt"
  curl -gsSL --max-time 25 -A 'EliteEmploiVeille/1.0 (+https://emploi.agence-elite.fr/legal/veille)' -w '\n[code %{http_code}]\n' "$u" 2>&1 | head -c 20000 >> "$SORTIE/sources.txt"
done
# Contrôles rapides du site en ligne (codes HTTP uniquement).
for chemin in / /offres /api/offres /api/catalogue-tests /api/offres-externes /legal/veille /admin/veille /api/admin/veille/sources /connexion /espace /robots.txt; do
  echo "$chemin $(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://emploi.agence-elite.fr$chemin")" >> "$SORTIE/controles.txt"
done
echo "tests publics : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/catalogue-tests | grep -o '"id":' | wc -l)" >> "$SORTIE/controles.txt"
if [ -x "$(dirname "$0")/parcours.sh" ]; then "$(dirname "$0")/parcours.sh" "$SORTIE" || true; fi
ls -la "$SORTIE"
