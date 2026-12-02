// Elite Recruitment Studio : création des tests, passage chronométré par le candidat, correction et analyse.
// Les bonnes réponses ne quittent jamais le serveur côté candidat ; la note est calculée ici.
import { DIFFICULTES, TYPES_QUESTION } from '../commun/referentiels'
import { evenement, exigerRecruteur, membresEntreprise, recalculerScoresCandidat } from './metier'
import {
  choix,
  Ctx,
  entier,
  exec,
  exigerRole,
  introuvable,
  invalide,
  journaliser,
  lireJson,
  maintenant,
  notifier,
  refuser,
  texte,
  tous,
  uid,
  un,
} from './noyau'
import type { Route } from './routeur'

const DELAI_REPASSAGE_J = 30
const MARGE_S = 30

function melanger<T>(t: T[]): T[] {
  const a = [...t]
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

async function testGerable(c: Ctx, id: string, ecriture = false) {
  const { user, ent } = await exigerRecruteur(c, ecriture)
  const t = await un<any>(c.env, 'SELECT * FROM tests WHERE id = ?', id)
  if (!t) throw introuvable('Test introuvable.')
  const proprietaire = t.entreprise_id === ent.entreprise_id
  if (!proprietaire && !t.public) throw introuvable('Test introuvable.')
  if (ecriture && !proprietaire) throw refuser('Ce test appartient à la bibliothèque : dupliquez-le pour le modifier.')
  return { user, ent, t, proprietaire }
}

function lireQuestions(liste: unknown) {
  if (!Array.isArray(liste)) throw invalide('Les questions ne sont pas valides.')
  if (liste.length > 100) throw invalide('100 questions au plus par test.')
  return liste.map((q: any, i: number) => {
    const type = choix(q.type, `Le type de la question ${i + 1}`, TYPES_QUESTION)
    const enonce = texte(q.enonce, `L'énoncé de la question ${i + 1}`, { requis: true, max: 2000 })!
    let options: { id: string; texte: string }[] = []
    let bonnes: string[] = []
    if (type === 'numerique') {
      const v = Number(String(q.bonnes?.[0] ?? '').replace(',', '.'))
      const tol = Math.abs(Number(String(q.bonnes?.[1] ?? '0').replace(',', '.')) || 0)
      if (!Number.isFinite(v)) throw invalide(`Indiquez la valeur attendue (un nombre) de la question ${i + 1}.`)
      bonnes = [String(v), String(tol)]
    } else if (type === 'vrai_faux') {
      options = [
        { id: 'v', texte: 'Vrai' },
        { id: 'f', texte: 'Faux' },
      ]
      bonnes = [q.bonnes?.[0] === 'f' ? 'f' : 'v']
    } else if (type !== 'texte' && type !== 'numerique') {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 8) throw invalide(`La question ${i + 1} doit avoir entre 2 et 8 réponses.`)
      options = q.options.map((o: any, j: number) => ({ id: String(o?.id || `o${j}`).slice(0, 20), texte: texte(o?.texte, `Une réponse de la question ${i + 1}`, { requis: true, max: 500 })! }))
      const ids = new Set(options.map((o) => o.id))
      if (ids.size !== options.length) throw invalide(`Réponses en double à la question ${i + 1}.`)
      bonnes = (Array.isArray(q.bonnes) ? q.bonnes : []).map(String).filter((x: string) => ids.has(x))
      if (!bonnes.length) throw invalide(`Indiquez la bonne réponse de la question ${i + 1}.`)
      if (type === 'choix_unique' && bonnes.length !== 1) throw invalide(`La question ${i + 1} n'accepte qu'une bonne réponse.`)
    }
    return {
      // En base, une réponse chiffrée est une question « texte » au format « numerique » (corrigée automatiquement).
      type: type === 'numerique' ? 'texte' : type,
      format: type === 'numerique' ? 'numerique' : null,
      enonce,
      options,
      bonnes,
      points: entier(q.points, 'Les points', { min: 1, max: 20 }) ?? 1,
      explication: texte(q.explication, "L'explication", { max: 1000 }),
      competence: texte(q.competence, 'La compétence', { max: 60 }),
      difficulte: q.difficulte ? choix(q.difficulte, 'La difficulté', DIFFICULTES) : null,
    }
  })
}

// Note d'un passage. Les questions rédigées sont mises de côté pour une correction à la main.
export function noter(questions: any[], reponses: Record<string, string[] | string>) {
  let points = 0
  let max = 0
  let aCorriger = false
  const detail: Record<string, { obtenu: number | null; max: number }> = {}
  for (const q of questions) {
    max += q.points
    const r = reponses?.[q.id]
    if (q.format === 'numerique') {
      const [attendu, tol] = lireJson<string[]>(q.bonnes, []).map(Number)
      const donne = Number(String(Array.isArray(r) ? r[0] : (r ?? '')).replace(/\s/g, '').replace(',', '.'))
      const ok = r !== undefined && String(r).trim() !== '' && Number.isFinite(donne) && Math.abs(donne - attendu) <= (tol || 0) + 1e-9
      if (ok) points += q.points
      detail[q.id] = { obtenu: ok ? q.points : 0, max: q.points }
      continue
    }
    if (q.type === 'texte') {
      aCorriger = aCorriger || Boolean(r && String(r).trim())
      detail[q.id] = { obtenu: r && String(r).trim() ? null : 0, max: q.points }
      continue
    }
    const bonnes = [...lireJson<string[]>(q.bonnes, [])].sort()
    const donnees = [...(Array.isArray(r) ? r : r ? [r] : [])].map(String).sort()
    const ok = bonnes.length === donnees.length && bonnes.every((b, i) => b === donnees[i])
    if (ok) points += q.points
    detail[q.id] = { obtenu: ok ? q.points : 0, max: q.points }
  }
  return { points, max, aCorriger, detail }
}

async function cloturer(c: Ctx, passage: any) {
  // Seules les questions tirées pour ce passage comptent (tirage aléatoire d'une partie de la banque).
  const tirees = new Set(lireJson<{ q: string }[]>(passage.ordre, []).map((x) => x.q))
  const questions = (await tous<any>(c.env, 'SELECT id, type, format, bonnes, points FROM questions WHERE test_id = ?', passage.test_id)).filter((q) => !tirees.size || tirees.has(q.id))
  const reponses = lireJson<Record<string, any>>(passage.reponses, {})
  const r = noter(questions, reponses)
  const test = await un<any>(c.env, 'SELECT titre, seuil, entreprise_id FROM tests WHERE id = ?', passage.test_id)
  const pct = r.max ? Math.round((100 * r.points) / r.max) : 0
  const t = maintenant()
  await exec(
    c.env,
    'UPDATE passages SET termine_le = ?, points = ?, points_max = ?, pourcentage = ?, reussi = ?, statut = ?, detail = ? WHERE id = ?',
    t,
    r.points,
    r.max,
    pct,
    r.aCorriger ? null : pct >= test.seuil ? 1 : 0,
    r.aCorriger ? 'a_corriger' : 'termine',
    JSON.stringify(r.detail),
    passage.id,
  )
  // Toutes les demandes de ce test en attente pour ce candidat sont satisfaites.
  const demandes = await tous<any>(
    c.env,
    `SELECT a.id, a.candidature_id, o.entreprise_id, o.titre FROM assignations a LEFT JOIN candidatures ca ON ca.id = a.candidature_id LEFT JOIN offres o ON o.id = ca.offre_id
     WHERE a.candidat_id = ? AND a.test_id = ? AND a.statut = 'a_faire'`,
    passage.candidat_id,
    passage.test_id,
  )
  for (const d of demandes) {
    await exec(c.env, "UPDATE assignations SET statut = 'termine', passage_id = ? WHERE id = ?", passage.id, d.id)
    if (d.candidature_id) {
      await evenement(c.env, d.candidature_id, passage.candidat_id, 'test', `Test terminé : ${test.titre}${r.aCorriger ? ' (à corriger)' : ` (${pct} %)`}`, true)
      await notifier(c.env, await membresEntreprise(c.env, d.entreprise_id), 'test', `Test terminé : ${test.titre}`, d.titre, `/recruteur/candidatures/${d.candidature_id}`)
    }
  }
  await recalculerScoresCandidat(c.env, passage.candidat_id)
  return { pourcentage: pct, reussi: r.aCorriger ? null : pct >= test.seuil, aCorriger: r.aCorriger, seuil: test.seuil }
}

async function passageDuCandidat(c: Ctx, id: string) {
  const u = exigerRole(c, 'candidat')
  const p = await un<any>(c.env, 'SELECT * FROM passages WHERE id = ? AND candidat_id = ?', id, u.id)
  if (!p) throw introuvable('Passage introuvable.')
  return { u, p }
}

export const routesStudio: Route[] = [
  // ---------- Studio (entreprise) ----------
  [
    'GET',
    '/api/studio/tests',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      return tous(
        c.env,
        `SELECT t.id, t.titre, t.categorie, t.duree_minutes, t.seuil, t.statut, t.public, t.maj_le, t.niveau, t.nb_questions, (t.entreprise_id = ?) AS proprietaire,
                (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questions,
                (SELECT COUNT(*) FROM passages p JOIN assignations a ON a.passage_id = p.id JOIN candidatures ca ON ca.id = a.candidature_id JOIN offres o ON o.id = ca.offre_id
                  WHERE p.test_id = t.id AND o.entreprise_id = ?) AS passages
         FROM tests t WHERE t.entreprise_id = ? OR (t.public = 1 AND t.statut = 'publie') ORDER BY proprietaire DESC, t.categorie, t.titre`,
        ent.entreprise_id,
        ent.entreprise_id,
        ent.entreprise_id,
      )
    },
  ],
  [
    'POST',
    '/api/studio/tests',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const b = await c.corps()
      const id = uid()
      const t = maintenant()
      await exec(
        c.env,
        'INSERT INTO tests (id, entreprise_id, auteur_id, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        id,
        ent.entreprise_id,
        user.id,
        texte(b.titre, 'Le titre', { requis: true, max: 120, min: 3 }),
        texte(b.categorie, 'La catégorie', { max: 60 }),
        texte(b.description, 'La description', { max: 1000 }),
        texte(b.consignes, 'Les consignes', { max: 2000 }),
        entier(b.duree_minutes, 'La durée', { min: 1, max: 240 }) ?? 15,
        entier(b.seuil, 'Le seuil', { min: 0, max: 100 }) ?? 60,
        'brouillon',
        b.melanger === false ? 0 : 1,
        user.role === 'admin' && b.public ? 1 : 0,
        t,
        t,
      )
      await journaliser(c.env, user.id, 'test.cree', 'test', id)
      return { id }
    },
  ],
  [
    'GET',
    '/api/studio/tests/:id',
    async (c) => {
      const { t, proprietaire } = await testGerable(c, c.params.id)
      const questions = await tous<any>(c.env, 'SELECT * FROM questions WHERE test_id = ? ORDER BY ordre', t.id)
      return {
        ...t,
        proprietaire,
        questions: questions.map((q) => ({ ...q, type: q.format === 'numerique' ? 'numerique' : q.type, options: lireJson(q.options, []), bonnes: proprietaire ? lireJson(q.bonnes, []) : [], explication: proprietaire ? q.explication : null })),
      }
    },
  ],
  [
    'PUT',
    '/api/studio/tests/:id',
    async (c) => {
      const { user, t } = await testGerable(c, c.params.id, true)
      const b = await c.corps()
      const questions = b.questions !== undefined ? lireQuestions(b.questions) : null
      const req = [
        c.env.DB.prepare('UPDATE tests SET titre = ?, categorie = ?, description = ?, consignes = ?, duree_minutes = ?, seuil = ?, melanger = ?, public = ?, niveau = ?, nb_questions = ?, maj_le = ? WHERE id = ?').bind(
          texte(b.titre, 'Le titre', { requis: true, max: 120, min: 3 }),
          texte(b.categorie, 'La catégorie', { max: 60 }),
          texte(b.description, 'La description', { max: 1000 }),
          texte(b.consignes, 'Les consignes', { max: 2000 }),
          entier(b.duree_minutes, 'La durée', { min: 1, max: 240 }) ?? 15,
          entier(b.seuil, 'Le seuil', { min: 0, max: 100 }) ?? 60,
          b.melanger === false ? 0 : 1,
          user.role === 'admin' ? (b.public ? 1 : 0) : t.public,
          b.niveau ? choix(b.niveau, 'Le niveau', DIFFICULTES) : null,
          b.nb_questions ? entier(b.nb_questions, 'Le nombre de questions tirées', { min: 1, max: 100 }) : null,
          maintenant(),
          t.id,
        ),
      ]
      if (questions) {
        const enCours = await un(c.env, "SELECT 1 FROM passages WHERE test_id = ? AND statut = 'en_cours' AND fin_prevue > ?", t.id, maintenant())
        if (enCours) throw invalide('Un candidat passe ce test en ce moment : réessayez plus tard pour modifier les questions.')
        // Les questions gardent leur identifiant quand il est fourni, pour que les anciens résultats restent lisibles.
        const existantes = new Set((await tous<{ id: string }>(c.env, 'SELECT id FROM questions WHERE test_id = ?', t.id)).map((q) => q.id))
        const gardees = new Set<string>()
        questions.forEach((q, i) => {
          const brut = (b.questions as any[])[i]
          const id = brut?.id && existantes.has(String(brut.id)) ? String(brut.id) : uid()
          gardees.add(id)
          req.push(
            c.env.DB.prepare(
              'INSERT INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, explication, format, competence, difficulte) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ordre = excluded.ordre, type = excluded.type, enonce = excluded.enonce, options = excluded.options, bonnes = excluded.bonnes, points = excluded.points, explication = excluded.explication, format = excluded.format, competence = excluded.competence, difficulte = excluded.difficulte',
            ).bind(id, t.id, i, q.type, q.enonce, JSON.stringify(q.options), JSON.stringify(q.bonnes), q.points, q.explication, q.format, q.competence, q.difficulte),
          )
        })
        for (const id of existantes) if (!gardees.has(id)) req.push(c.env.DB.prepare('DELETE FROM questions WHERE id = ?').bind(id))
      }
      await c.env.DB.batch(req)
      await journaliser(c.env, user.id, 'test.modifie', 'test', t.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/studio/tests/:id/statut',
    async (c) => {
      const { user, t } = await testGerable(c, c.params.id, true)
      const b = await c.corps()
      const statut = choix(b.statut, 'Le statut', ['brouillon', 'publie', 'archive'] as const)
      if (statut === 'publie') {
        const n = (await un<{ n: number }>(c.env, 'SELECT COUNT(*) AS n FROM questions WHERE test_id = ?', t.id))?.n ?? 0
        if (n < 1) throw invalide('Ajoutez au moins une question avant de publier le test.')
      }
      await exec(c.env, 'UPDATE tests SET statut = ?, maj_le = ? WHERE id = ?', statut, maintenant(), t.id)
      await journaliser(c.env, user.id, `test.${statut}`, 'test', t.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/studio/tests/:id/dupliquer',
    async (c) => {
      const { user, ent, t, proprietaire } = await testGerable(c, c.params.id)
      if (!proprietaire && user.role !== 'admin') throw refuser('Seuls vos propres tests peuvent être dupliqués avec leurs réponses.')
      const id = uid()
      const n = maintenant()
      const req = [
        c.env.DB.prepare(
          `INSERT INTO tests (id, entreprise_id, auteur_id, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, niveau, nb_questions, cree_le, maj_le)
           SELECT ?, ?, ?, titre || ' (copie)', categorie, description, consignes, duree_minutes, seuil, 'brouillon', melanger, 0, niveau, nb_questions, ?, ? FROM tests WHERE id = ?`,
        ).bind(id, ent.entreprise_id, user.id, n, n, t.id),
      ]
      const qs = await tous<any>(c.env, 'SELECT * FROM questions WHERE test_id = ?', t.id)
      for (const q of qs) req.push(c.env.DB.prepare('INSERT INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, explication, format, competence, difficulte) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(uid(), id, q.ordre, q.type, q.enonce, q.options, q.bonnes, q.points, q.explication, q.format ?? null, q.competence ?? null, q.difficulte ?? null))
      await c.env.DB.batch(req)
      return { id }
    },
  ],
  [
    'GET',
    '/api/studio/tests/:id/resultats',
    async (c) => {
      const { ent, t, user } = await testGerable(c, c.params.id)
      // Les résultats visibles : candidats ayant postulé à une offre de l'entreprise (tous pour l'administrateur).
      const filtre = user.role === 'admin' ? '' : `AND EXISTS (SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = p.candidat_id AND o.entreprise_id = ?)`
      const passages = await tous<any>(
        c.env,
        `SELECT p.id, p.candidat_id, u.nom, p.debut, p.termine_le, p.pourcentage, p.reussi, p.statut, p.detail,
                (julianday(p.termine_le) - julianday(p.debut)) * 1440 AS minutes
         FROM passages p JOIN utilisateurs u ON u.id = p.candidat_id WHERE p.test_id = ? AND p.statut <> 'en_cours' ${filtre} ORDER BY p.termine_le DESC LIMIT 500`,
        t.id,
        ...(user.role === 'admin' ? [] : [ent.entreprise_id]),
      )
      const questions = await tous<any>(c.env, 'SELECT id, ordre, enonce, type, points FROM questions WHERE test_id = ? ORDER BY ordre', t.id)
      const parQuestion = questions.map((q) => {
        let reussis = 0
        let total = 0
        for (const p of passages) {
          const d = lireJson<Record<string, any>>(p.detail, {})[q.id]
          if (!d || d.obtenu === null) continue
          total++
          if (d.obtenu >= d.max) reussis++
        }
        return { ...q, taux: total ? Math.round((100 * reussis) / total) : null, reponses: total }
      })
      const termines = passages.filter((p) => p.statut === 'termine')
      const moyenne = termines.length ? Math.round(termines.reduce((s, p) => s + p.pourcentage, 0) / termines.length) : null
      const reussite = termines.length ? Math.round((100 * termines.filter((p) => p.reussi).length) / termines.length) : null
      const tempsMoyen = termines.length ? Math.round(termines.reduce((s, p) => s + (p.minutes ?? 0), 0) / termines.length) : null
      const repartition = [0, 0, 0, 0, 0]
      for (const p of termines) repartition[Math.min(4, Math.floor((p.pourcentage ?? 0) / 20))]++
      return {
        test: { id: t.id, titre: t.titre, seuil: t.seuil, duree_minutes: t.duree_minutes },
        passages: passages.map(({ detail: _d, ...p }) => ({ ...p, minutes: p.minutes ? Math.round(p.minutes) : null })),
        parQuestion,
        synthese: { passages: passages.length, moyenne, reussite, tempsMoyen, repartition },
      }
    },
  ],
  [
    'GET',
    '/api/studio/passages/:id',
    async (c) => {
      // Copie détaillée d'un passage (pour correction des réponses rédigées et revue).
      const { ent, user } = await exigerRecruteur(c)
      const p = await un<any>(c.env, 'SELECT p.*, t.titre, t.entreprise_id, t.seuil, u.nom FROM passages p JOIN tests t ON t.id = p.test_id JOIN utilisateurs u ON u.id = p.candidat_id WHERE p.id = ?', c.params.id)
      if (!p) throw introuvable()
      const lie = await un(c.env, 'SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ?', p.candidat_id, ent.entreprise_id)
      if (!lie && user.role !== 'admin') throw introuvable()
      const proprietaire = p.entreprise_id === ent.entreprise_id || user.role === 'admin'
      const questions = await tous<any>(c.env, 'SELECT * FROM questions WHERE test_id = ? ORDER BY ordre', p.test_id)
      const reponses = lireJson<Record<string, any>>(p.reponses, {})
      const detail = lireJson<Record<string, any>>(p.detail, {})
      return {
        id: p.id,
        titre: p.titre,
        candidat: p.nom,
        statut: p.statut,
        pourcentage: p.pourcentage,
        reussi: p.reussi,
        debut: p.debut,
        termine_le: p.termine_le,
        peutCorriger: proprietaire,
        anomalies: lireJson(p.anomalies, []),
        parCompetence: parCompetence(questions, detail),
        questions: questions.filter((q) => detail[q.id]).map((q) => ({
          id: q.id,
          type: q.format === 'numerique' ? 'numerique' : q.type,
          competence: q.competence,
          difficulte: q.difficulte,
          enonce: q.enonce,
          points: q.points,
          options: lireJson(q.options, []),
          bonnes: proprietaire ? lireJson(q.bonnes, []) : [],
          reponse: reponses[q.id] ?? null,
          obtenu: detail[q.id]?.obtenu ?? null,
        })),
      }
    },
  ],
  [
    'POST',
    '/api/studio/passages/:id/correction',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const p = await un<any>(c.env, 'SELECT p.*, t.entreprise_id, t.seuil, t.titre FROM passages p JOIN tests t ON t.id = p.test_id WHERE p.id = ?', c.params.id)
      if (!p || (p.entreprise_id !== ent.entreprise_id && user.role !== 'admin')) throw introuvable()
      if (p.statut === 'en_cours') throw invalide("Le candidat n'a pas terminé ce test.")
      const b = await c.corps()
      const detail = lireJson<Record<string, { obtenu: number | null; max: number }>>(p.detail, {})
      for (const [qid, v] of Object.entries(b.points ?? {})) {
        if (!detail[qid]) continue
        detail[qid].obtenu = Math.max(0, Math.min(detail[qid].max, Number(v) || 0))
      }
      const restant = Object.values(detail).some((d) => d.obtenu === null)
      const points = Object.values(detail).reduce((s, d) => s + (d.obtenu ?? 0), 0)
      const max = Object.values(detail).reduce((s, d) => s + d.max, 0)
      const pct = max ? Math.round((100 * points) / max) : 0
      await exec(c.env, 'UPDATE passages SET detail = ?, points = ?, pourcentage = ?, reussi = ?, statut = ? WHERE id = ?', JSON.stringify(detail), points, pct, restant ? null : pct >= p.seuil ? 1 : 0, restant ? 'a_corriger' : 'termine', p.id)
      if (!restant) {
        await recalculerScoresCandidat(c.env, p.candidat_id)
        await notifier(c.env, [p.candidat_id], 'test', `Résultat disponible : ${p.titre}`, `${pct} %`, '/espace/tests')
      }
      await journaliser(c.env, user.id, 'passage.corrige', 'passage', p.id)
      return { pourcentage: pct, termine: !restant }
    },
  ],

  // ---------- Passage par le candidat ----------
  [
    'GET',
    '/api/candidat/tests',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const [assignes, catalogue, historique] = await Promise.all([
        tous(
          c.env,
          `SELECT a.id, a.statut, a.date_limite, t.id AS test_id, t.titre, t.categorie, t.duree_minutes, o.titre AS offre,
                  CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
           FROM assignations a JOIN tests t ON t.id = a.test_id LEFT JOIN candidatures ca ON ca.id = a.candidature_id LEFT JOIN offres o ON o.id = ca.offre_id
           LEFT JOIN entreprises e ON e.id = o.entreprise_id WHERE a.candidat_id = ? AND a.statut = 'a_faire' ORDER BY a.date_limite`,
          u.id,
        ),
        tous(
          c.env,
          `SELECT t.id, t.titre, t.categorie, t.description, t.duree_minutes, t.seuil, (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questions,
                  (SELECT MAX(p.pourcentage) FROM passages p WHERE p.test_id = t.id AND p.candidat_id = ? AND p.statut = 'termine') AS meilleur,
                  (SELECT MAX(p.debut) FROM passages p WHERE p.test_id = t.id AND p.candidat_id = ?) AS dernier
           FROM tests t WHERE t.public = 1 AND t.statut = 'publie' ORDER BY t.categorie, t.titre`,
          u.id,
          u.id,
        ),
        tous(
          c.env,
          `SELECT p.id, p.test_id, t.titre, p.debut, p.termine_le, p.pourcentage, p.reussi, p.statut, p.fin_prevue FROM passages p JOIN tests t ON t.id = p.test_id
           WHERE p.candidat_id = ? ORDER BY p.debut DESC LIMIT 100`,
          u.id,
        ),
      ])
      return { assignes, catalogue, historique, delaiRepassageJours: DELAI_REPASSAGE_J }
    },
  ],
  [
    'POST',
    '/api/tests/:id/demarrer',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const t = await un<any>(c.env, "SELECT * FROM tests WHERE id = ? AND statut = 'publie'", c.params.id)
      if (!t) throw introuvable('Test introuvable.')
      const assignation = await un<any>(c.env, "SELECT id FROM assignations WHERE test_id = ? AND candidat_id = ? AND statut = 'a_faire' ORDER BY cree_le LIMIT 1", t.id, u.id)
      if (!t.public && !assignation) throw introuvable('Test introuvable.')
      const enCours = await un<any>(c.env, "SELECT * FROM passages WHERE test_id = ? AND candidat_id = ? AND statut = 'en_cours' ORDER BY debut DESC LIMIT 1", t.id, u.id)
      if (enCours) {
        if (new Date(enCours.fin_prevue).getTime() + MARGE_S * 1000 > Date.now()) return { id: enCours.id }
        await cloturer(c, enCours)
      }
      if (!assignation) {
        const dernier = await un<any>(c.env, 'SELECT MAX(debut) AS d FROM passages WHERE test_id = ? AND candidat_id = ?', t.id, u.id)
        if (dernier?.d && Date.now() - new Date(dernier.d).getTime() < DELAI_REPASSAGE_J * 86400_000) {
          const date = new Date(new Date(dernier.d).getTime() + DELAI_REPASSAGE_J * 86400_000).toLocaleDateString('fr-FR')
          throw invalide(`Vous avez déjà passé ce test. Vous pourrez le repasser à partir du ${date}.`)
        }
      }
      const questions = await tous<any>(c.env, 'SELECT id, options FROM questions WHERE test_id = ? ORDER BY ordre', t.id)
      if (!questions.length) throw invalide('Ce test ne contient pas encore de questions.')
      let ordreQ = t.melanger || (t.nb_questions && t.nb_questions < questions.length) ? melanger(questions) : questions
      // Banque de questions : chaque candidat reçoit un tirage différent de nb_questions questions.
      if (t.nb_questions && t.nb_questions < ordreQ.length) {
        const gardees = new Set(ordreQ.slice(0, t.nb_questions).map((q) => q.id))
        ordreQ = t.melanger ? ordreQ.slice(0, t.nb_questions) : questions.filter((q) => gardees.has(q.id))
      }
      const ordre = ordreQ.map((q) => ({ q: q.id, o: (t.melanger ? melanger(lireJson<any[]>(q.options, [])) : lireJson<any[]>(q.options, [])).map((o) => o.id) }))
      const id = uid()
      const debut = new Date()
      await exec(
        c.env,
        'INSERT INTO passages (id, test_id, candidat_id, assignation_id, debut, fin_prevue, ordre, reponses, statut) VALUES (?,?,?,?,?,?,?,?,?)',
        id,
        t.id,
        u.id,
        assignation?.id ?? null,
        debut.toISOString(),
        new Date(debut.getTime() + t.duree_minutes * 60_000).toISOString(),
        JSON.stringify(ordre),
        '{}',
        'en_cours',
      )
      return { id }
    },
  ],
  [
    'GET',
    '/api/passages/:id',
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id)
      const t = await un<any>(c.env, 'SELECT id, titre, description, consignes, duree_minutes, seuil FROM tests WHERE id = ?', p.test_id)
      if (p.statut !== 'en_cours') return { id: p.id, test: t, statut: p.statut, pourcentage: p.pourcentage, reussi: p.reussi, termine_le: p.termine_le }
      if (new Date(p.fin_prevue).getTime() + MARGE_S * 1000 < Date.now()) {
        const r = await cloturer(c, p)
        return { id: p.id, test: t, statut: r.aCorriger ? 'a_corriger' : 'termine', pourcentage: r.pourcentage, reussi: r.reussi, expire: true }
      }
      const qs = await tous<any>(c.env, "SELECT id, CASE WHEN format = 'numerique' THEN 'numerique' ELSE type END AS type, enonce, options, points FROM questions WHERE test_id = ?", p.test_id)
      const parId = new Map(qs.map((q) => [q.id, q]))
      const ordre = lireJson<{ q: string; o: string[] }[]>(p.ordre, [])
      const questions = ordre
        .filter((x) => parId.has(x.q))
        .map((x) => {
          const q = parId.get(x.q)
          const opts = new Map(lireJson<any[]>(q.options, []).map((o) => [o.id, o]))
          return { id: q.id, type: q.type, enonce: q.enonce, points: q.points, options: x.o.map((id) => opts.get(id)).filter(Boolean) }
        })
      return {
        id: p.id,
        test: t,
        statut: 'en_cours',
        questions,
        reponses: lireJson(p.reponses, {}),
        restantSecondes: Math.max(0, Math.round((new Date(p.fin_prevue).getTime() - Date.now()) / 1000)),
      }
    },
  ],
  [
    'PUT',
    '/api/passages/:id/reponses',
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id)
      if (p.statut !== 'en_cours') throw invalide('Ce test est terminé.')
      if (new Date(p.fin_prevue).getTime() + MARGE_S * 1000 < Date.now()) throw invalide('Le temps est écoulé.')
      const b = await c.corps()
      const reponses = nettoyerReponses(b.reponses)
      await exec(c.env, 'UPDATE passages SET reponses = ? WHERE id = ?', JSON.stringify(reponses), p.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/passages/:id/anomalie',
    async (c) => {
      // Événements de surveillance (sortie de l'onglet, copier-coller) : signalés au recruteur, jamais bloquants.
      const { p } = await passageDuCandidat(c, c.params.id)
      if (p.statut !== 'en_cours') return { ok: true }
      const type = choix((await c.corps()).type, 'Le type', ['sortie_onglet', 'copier', 'coller', 'plein_ecran_quitte'] as const)
      const liste = lireJson<{ type: string; le: string }[]>(p.anomalies, [])
      if (liste.length < 100) liste.push({ type, le: maintenant() })
      await exec(c.env, 'UPDATE passages SET anomalies = ? WHERE id = ?', JSON.stringify(liste), p.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/passages/:id/terminer',
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id)
      if (p.statut !== 'en_cours') throw invalide('Ce test est déjà terminé.')
      const b = await c.corps()
      // Réponses envoyées après la fin du temps (plus la marge) : on garde seulement celles déjà enregistrées.
      if (b.reponses && new Date(p.fin_prevue).getTime() + MARGE_S * 1000 >= Date.now()) {
        p.reponses = JSON.stringify(nettoyerReponses(b.reponses))
        await exec(c.env, 'UPDATE passages SET reponses = ? WHERE id = ?', p.reponses, p.id)
      }
      return cloturer(c, p)
    },
  ],
]

// Rapport par compétence : points obtenus sur points possibles pour chaque compétence évaluée.
export function parCompetence(questions: any[], detail: Record<string, { obtenu: number | null; max: number }>) {
  const acc = new Map<string, { obtenu: number; max: number; aCorriger: boolean }>()
  for (const q of questions) {
    const d = detail[q.id]
    if (!d) continue
    const cle = q.competence || 'Général'
    const a = acc.get(cle) ?? { obtenu: 0, max: 0, aCorriger: false }
    a.max += d.max
    a.obtenu += d.obtenu ?? 0
    a.aCorriger ||= d.obtenu === null
    acc.set(cle, a)
  }
  return [...acc.entries()].map(([competence, a]) => ({ competence, ...a, pourcentage: a.max ? Math.round((100 * a.obtenu) / a.max) : 0 }))
}

function nettoyerReponses(r: unknown) {
  const out: Record<string, string[] | string> = {}
  if (!r || typeof r !== 'object') return out
  for (const [k, v] of Object.entries(r as Record<string, unknown>).slice(0, 200)) {
    if (Array.isArray(v)) out[k.slice(0, 40)] = v.slice(0, 10).map((x) => String(x).slice(0, 20))
    else if (typeof v === 'string') out[k.slice(0, 40)] = v.slice(0, 4000)
  }
  return out
}
