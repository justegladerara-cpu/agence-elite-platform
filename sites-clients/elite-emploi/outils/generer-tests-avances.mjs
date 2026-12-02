// Génère migrations/0006_tests_avances.sql à partir de donnees/tests-avances.json (bibliothèque Elite Skills avancée).
// Un fichier déjà appliqué en ligne ne se modifie jamais : pour d'autres tests, écrire une nouvelle migration.
import { readFileSync, writeFileSync } from 'node:fs'
const tests = JSON.parse(readFileSync(new URL('../donnees/tests-avances.json', import.meta.url)))
const s = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
const t = '2026-12-02T00:00:00.000Z'
const ae = 'ent-agence-elite'
const l = ["-- Bibliothèque Elite Skills avancée (générée par outils/generer-tests-avances.mjs) : banques de questions,"]
l.push('-- niveaux de difficulté, compétences et réponses chiffrées corrigées automatiquement.')
for (const test of tests) {
  const id = `test-${test.slug}`
  l.push(`INSERT OR IGNORE INTO tests (id, entreprise_id, slug, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, niveau, nb_questions, cree_le, maj_le) VALUES (${[id, ae, test.slug, test.titre, test.categorie, test.description, `${test.nb_questions} questions tirées au sort parmi ${test.questions.length}. Pour les réponses chiffrées, écrivez seulement le nombre (virgule ou point acceptés). Le chrono démarre dès que vous commencez et continue même si vous fermez la page.`, test.duree_minutes, 60, 'publie', 1, 1, test.niveau, test.nb_questions, t, t].map(s).join(', ')});`)
  const rows = test.questions.map((q, i) => {
    let type, format = null, options, bonnes
    if (q.num !== undefined) [type, format, options, bonnes] = ['texte', 'numerique', [], [String(q.num), String(q.tol ?? 0)]]
    else if (q.vf !== undefined) [type, options, bonnes] = ['vrai_faux', [{ id: 'v', texte: 'Vrai' }, { id: 'f', texte: 'Faux' }], [q.vf ? 'v' : 'f']]
    else [type, options, bonnes] = ['choix_unique', q.c.map((texte, j) => ({ id: `o${j}`, texte })), [`o${q.b}`]]
    return `(${[`${id}-q${i + 1}`, id, i, type, q.q, JSON.stringify(options), JSON.stringify(bonnes), 1, format, q.comp, q.diff].map(s).join(', ')})`
  })
  l.push(`INSERT OR IGNORE INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, format, competence, difficulte) VALUES\n${rows.join(',\n')};`)
}
writeFileSync(new URL('../migrations/0006_tests_avances.sql', import.meta.url), l.join('\n') + '\n')
console.log('ok', tests.length, 'tests')
