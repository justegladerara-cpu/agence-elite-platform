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
    case "$v$s" in *"$COMMIT"*) break;; esac
    sleep 30
  done
fi
curl -sS --max-time 20 https://elite-emploi-sonde.justegladerara.workers.dev/ > "$SORTIE/sonde.json" 2>&1 || true
curl -sS --max-time 20 -D "$SORTIE/site-entetes.txt" https://emploi.agence-elite.fr/ -o "$SORTIE/site-accueil.html" 2>&1 || true
curl -sS --max-time 20 https://emploi.agence-elite.fr/api/sante > "$SORTIE/site-sante.json" 2>&1 || true
# Offres publiques de l'ancienne version (base du CRM, clé publique) : pour les reprendre.
CLE=sb_publishable_IsrXE3PY3c3HFTfy6zGkyw_wGyYPXzA
curl -sS --max-time 20 "https://mylgnsuoppplmfaanyze.supabase.co/rest/v1/emploi_offres?select=*" \
  -H "apikey: $CLE" -H "Authorization: Bearer $CLE" > "$SORTIE/anciennes-offres.json" 2>&1 || true
if [ -x "$(dirname "$0")/parcours.sh" ]; then "$(dirname "$0")/parcours.sh" "$SORTIE" || true; fi
ls -la "$SORTIE"
