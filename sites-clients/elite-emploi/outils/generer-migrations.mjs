// Génère migrations/0002_donnees_depart.sql (bibliothèque de tests, compte Agence Elite, offre reprise).
// À ne relancer que pour une NOUVELLE migration : un fichier déjà appliqué en ligne ne se modifie jamais.
import { readFileSync, writeFileSync } from 'node:fs'
const tests = JSON.parse(readFileSync(new URL('../donnees/tests-bibliotheque.json', import.meta.url)))
const offres = JSON.parse(readFileSync(new URL('../donnees/offres-reprises.json', import.meta.url)))
const s = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const t = '2026-12-01T00:00:00.000Z'
const ae = 'ent-agence-elite'
const l = ['-- Données de départ d\'Elite Emploi (générées par outils/generer-migrations.mjs).']
l.push(`INSERT OR IGNORE INTO entreprises (id, nom, slug, secteur, taille, pays, ville, site, description, nature, statut, cree_le) VALUES (${[ae, 'Agence Elite', 'agence-elite', 'Services aux entreprises', '11 à 50', 'CG', 'Pointe-Noire', 'https://www.agence-elite.fr', "Agence Elite (GROUPE 7M SERVICES SARL) accompagne les entreprises au Congo et à l'international : recrutement, mise à disposition de personnel, formation, services industriels et solutions digitales.", 'plateforme', 'verifiee', t].map(s).join(', ')});`)
l.push(`INSERT OR IGNORE INTO parametres (cle, valeur) VALUES ('validation_offres', 'true'), ('contact_email', 'contact@agence-elite.fr'), ('contact_telephone', '+242 05 522 29 68');`)
for (const test of tests) {
  const id = `test-${test.slug}`
  l.push(`INSERT OR IGNORE INTO tests (id, entreprise_id, slug, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, cree_le, maj_le) VALUES (${[id, ae, test.slug, test.titre, test.categorie, test.description, 'Une seule bonne réponse par question. Le chrono démarre dès que vous commencez et continue même si vous fermez la page.', test.duree_minutes, 60, 'publie', 1, 1, t, t].map(s).join(', ')});`)
  const rows = test.questions.map((q, i) => `(${[`${id}-q${i + 1}`, id, i, 'choix_unique', q.q, JSON.stringify(q.c.map((texte, j) => ({ id: `o${j}`, texte }))), JSON.stringify([`o${q.b}`]), 1].map(s).join(', ')})`)
  l.push(`INSERT OR IGNORE INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points) VALUES\n${rows.join(',\n')};`)
}
const testsSecretariat = ['accueil-secretariat', 'word-courrier', 'francais-pro'].map((x) => `test-${x}`)
offres.forEach((o, i) => {
  const id = `offre-reprise-${i + 1}`
  l.push(`INSERT OR IGNORE INTO offres (id, entreprise_id, titre, slug, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, devise, niveau_etudes, experience_min, tests_requis, statut, a_la_une, publiee_le, expire_le, cree_le, maj_le) VALUES (${[id, ae, o.titre, 'secretaire-de-direction', o.metier, o.description, o.missions, o.profil, JSON.stringify(['Secrétariat', 'Accueil', 'Word', 'Excel', 'Rédaction', 'Organisation']), o.pays, o.ville, o.contrat, 'non', o.devise ?? 'XAF', 'bac2', 2, JSON.stringify(testsSecretariat), 'publiee', o.a_la_une ? 1 : 0, o.publiee_le, o.expire_le, o.publiee_le, t].map(s).join(', ')});`)
})
writeFileSync(new URL('../migrations/0002_donnees_depart.sql', import.meta.url), l.join('\n') + '\n')
console.log('ok', l.length)
