// Elite Skills avancé : banque de questions tirées au sort, réponses chiffrées, rapport par compétence, surveillance.
import { describe, expect, it } from 'vitest'
import { noter, parCompetence } from '../src/worker/routes-studio'
import { candidat, nouvelEnv } from './outils'

describe('Elite Skills avancé', () => {
  it('corrige une réponse chiffrée avec tolérance', () => {
    const qs = [
      { id: 'a', type: 'texte', format: 'numerique', bonnes: '["2.5","0"]', points: 1, competence: 'Calcul' },
      { id: 'b', type: 'texte', format: 'numerique', bonnes: '["100","5"]', points: 1, competence: 'Calcul' },
      { id: 'c', type: 'texte', format: 'numerique', bonnes: '["7","0"]', points: 1, competence: 'Logique' },
    ]
    const r = noter(qs, { a: '2,5', b: '104', c: '' })
    expect(r.points).toBe(2)
    expect(r.aCorriger).toBe(false)
    const rapport = parCompetence(qs, r.detail)
    expect(rapport).toEqual(expect.arrayContaining([expect.objectContaining({ competence: 'Calcul', pourcentage: 100 }), expect.objectContaining({ competence: 'Logique', pourcentage: 0 })]))
  })

  it('tire 10 questions sur 14 et note seulement celles-ci', async () => {
    const env = nouvelEnv()
    const c = await candidat(env)
    const { id } = await c.ok('POST', '/api/tests/test-raisonnement-numerique/demarrer')
    const p = await c.ok('GET', `/api/passages/${id}`)
    expect(p.questions).toHaveLength(10)
    expect(p.questions.some((q: any) => q.type === 'numerique')).toBe(true)
    // Les bonnes réponses ne sont jamais envoyées au candidat.
    expect(JSON.stringify(p)).not.toContain('bonnes')
    const bonnes = Object.fromEntries((await env.DB.prepare("SELECT id, bonnes, type FROM questions WHERE test_id = 'test-raisonnement-numerique'").all<any>()).results.map((q: any) => [q.id, q.type === 'texte' ? JSON.parse(q.bonnes)[0] : JSON.parse(q.bonnes)]))
    await c.ok('POST', `/api/passages/${id}/anomalie`, { type: 'sortie_onglet' })
    const r = await c.ok('POST', `/api/passages/${id}/terminer`, { reponses: Object.fromEntries(p.questions.map((q: any) => [q.id, bonnes[q.id]])) })
    expect(r.pourcentage).toBe(100)
    const ligne = await env.DB.prepare('SELECT detail, anomalies FROM passages WHERE id = ?').bind(id).first<any>()
    expect(Object.keys(JSON.parse(ligne.detail))).toHaveLength(10)
    expect(JSON.parse(ligne.anomalies)[0].type).toBe('sortie_onglet')
  })
})
