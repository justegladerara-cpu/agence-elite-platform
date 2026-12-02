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
# Sources de veille : code de réponse des pages de liste (aucune annonce n'est lue ici).
UA='EliteEmploiVeille/1.0 (+https://emploi.agence-elite.fr/legal/veille)'
for u in https://www.acpe.cg/offres-emplois https://www.emploi.cg/recherche-jobs-congo-brazzaville; do
  echo "$u $(curl -gsSL -o /dev/null -w '%{http_code}' --max-time 25 -A "$UA" "$u")" >> "$SORTIE/sources.txt"
done
# Offres repérées publiées en ligne : total et dernières annonces.
curl -s --max-time 20 'https://emploi.agence-elite.fr/api/offres-externes' > "$SORTIE/offres-externes.json" || true
# État du robot de veille (dernière collecte de chaque source active), lu dans /api/sante.
echo "robot : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/sante | grep -o '"veille":.*' | cut -c1-600)" >> "$SORTIE/controles.txt"
echo "offres repérées publiées : $(grep -o '"total":[0-9]*' "$SORTIE/offres-externes.json" | head -1 | cut -d: -f2)" >> "$SORTIE/controles.txt"
echo "offres avec rubriques détaillées : $(grep -o '"details":{"[a-z]' "$SORTIE/offres-externes.json" | wc -l)" >> "$SORTIE/controles.txt"
echo "offres « Postuler avec Elite Emploi » : $(grep -o '"mode_candidature":"elite"' "$SORTIE/offres-externes.json" | wc -l)" >> "$SORTIE/controles.txt"
echo "entreprises au répertoire : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/repertoire | grep -o '"total":[0-9]*' | head -1 | cut -d: -f2)" >> "$SORTIE/controles.txt"
# Contrôles rapides du site en ligne (codes HTTP uniquement).
for chemin in / /offres /api/offres /api/catalogue-tests /api/offres-externes /legal/veille /admin/veille /api/admin/veille/sources /connexion /espace /robots.txt /repertoire /api/repertoire /recruteur/demandes /api/recruteur/demandes /api/admin/demandes /admin/repertoire /api/offres/charge-accueil-stage /offres/charge-accueil-stage /affiches/charge-accueil-a4.jpg /documents/conditions-generales-utilisation.pdf; do
  echo "$chemin $(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://emploi.agence-elite.fr$chemin")" >> "$SORTIE/controles.txt"
done
echo "offre stage : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/offres/charge-accueil-stage | grep -o '"reference":"[^"]*"\|"etat_recrutement":"[^"]*"\|"nb_postes":[0-9]*\|"offre_verifiee":[a-z]*' | tr '\n' ' ')" >> "$SORTIE/controles.txt"
ref=$(curl -s --max-time 20 https://emploi.agence-elite.fr/api/offres/charge-accueil-stage | grep -o '"reference":"EE-[^"]*"' | head -1 | cut -d'"' -f4)
[ -n "$ref" ] && echo "lien court /o/$ref : $(curl -s -o /dev/null -w '%{http_code} → %{redirect_url}' --max-time 20 "https://emploi.agence-elite.fr/o/$ref")" >> "$SORTIE/controles.txt"
echo "accueil : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/accueil | grep -o '"chiffres":{[^}]*}')" >> "$SORTIE/controles.txt"
echo "tests publics : $(curl -s --max-time 20 https://emploi.agence-elite.fr/api/catalogue-tests | grep -o '"id":' | wc -l)" >> "$SORTIE/controles.txt"
if [ -x "$(dirname "$0")/parcours.sh" ]; then "$(dirname "$0")/parcours.sh" "$SORTIE" || true; fi
ls -la "$SORTIE"
