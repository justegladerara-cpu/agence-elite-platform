// Elite Match : compatibilité candidat / offre, explicable critère par critère, avec des poids réglables
// (Administration → Paramètres). Le score aide à trier ; il ne décide jamais à la place du recruteur.
import { NIVEAUX_ETUDES } from '../commun/referentiels'
import { Env, lireJson, tous, un } from './noyau'
import { normaliser, similarite } from './veille'

export const POIDS_DEFAUT = { competences: 35, tests: 20, experience: 15, formation: 10, localisation: 10, langues: 5, metier: 5 }
export type Poids = typeof POIDS_DEFAUT
const LIBELLES: Record<keyof Poids, string> = { competences: 'Compétences', tests: 'Tests', experience: 'Expérience', formation: 'Formation', localisation: 'Localisation', langues: 'Langues', metier: 'Métier' }
const ORDRE_NIVEAUX = Object.keys(NIVEAUX_ETUDES)

export interface OffreMatch {
  titre: string
  metier?: string | null
  competences?: string | string[] | null
  tests_requis?: string | null
  experience_min?: number | null
  niveau_etudes?: string | null
  ville?: string | null
  pays?: string | null
  texte?: string | null
}
export interface Critere {
  code: keyof Poids
  libelle: string
  poids: number
  taux: number | null
  points: number
  explication: string
}

export async function lirePoids(env: Env): Promise<Poids> {
  const v = await un<{ valeur: string }>(env, "SELECT valeur FROM parametres WHERE cle = 'match_poids'")
  const p = { ...POIDS_DEFAUT, ...lireJson<Partial<Poids>>(v?.valeur, {}) }
  for (const k of Object.keys(p) as (keyof Poids)[]) p[k] = Math.max(0, Math.min(100, Number(p[k]) || 0))
  return p
}

const LANGUES = ['anglais', 'francais', 'portugais', 'espagnol', 'lingala', 'kituba', 'arabe', 'chinois', 'allemand']

export function evaluer(candidat: any, offre: OffreMatch, poids: Poids): { score: number; criteres: Critere[] } {
  const crit: Critere[] = []
  const ajouter = (code: keyof Poids, taux: number | null, explication: string) => crit.push({ code, libelle: LIBELLES[code], poids: poids[code], taux, points: 0, explication })
  const compOffre = Array.isArray(offre.competences) ? offre.competences : lireJson<string[]>(offre.competences, [])
  const compCand: string[] = lireJson<string[]>(candidat.competences, [])
  const setCand = new Set(compCand.map(normaliser))
  const texteCand = normaliser(`${candidat.titre ?? ''} ${candidat.resume ?? ''} ${compCand.join(' ')} ${candidat.experiences_texte ?? ''}`)
  if (compOffre.length) {
    const communes = compOffre.filter((c) => setCand.has(normaliser(c)) || texteCand.includes(normaliser(c)))
    ajouter('competences', communes.length / compOffre.length, communes.length ? `${communes.length}/${compOffre.length} demandées : ${communes.slice(0, 6).join(', ')}` : `Aucune des ${compOffre.length} compétences demandées`)
  } else ajouter('competences', null, 'L’offre ne liste pas de compétences')

  const tests: { test_id: string; pourcentage: number; categorie: string | null }[] = candidat.tests ?? []
  const requis = lireJson<string[]>(offre.tests_requis, [])
  if (requis.length) {
    const r = requis.map((t) => tests.find((x) => x.test_id === t)?.pourcentage ?? null)
    const faits = r.filter((x) => x !== null) as number[]
    ajouter('tests', faits.length ? faits.reduce((a, b) => a + b, 0) / (100 * requis.length) : 0, faits.length ? `${faits.length}/${requis.length} test(s) demandés passés, moyenne ${Math.round(faits.reduce((a, b) => a + b, 0) / faits.length)} %` : 'Tests demandés non passés')
  } else if (tests.length) {
    const lies = tests.filter((t) => t.categorie && (normaliser(offre.metier).includes(normaliser(t.categorie)) || normaliser(offre.titre).includes(normaliser(t.categorie))))
    const base = lies.length ? lies : tests
    const moy = base.reduce((a, b) => a + b.pourcentage, 0) / base.length
    ajouter('tests', moy / 100, `${base.length} test(s) ${lies.length ? 'liés au métier' : 'réalisés'}, moyenne ${Math.round(moy)} %`)
  } else ajouter('tests', null, 'Aucun test réalisé')

  const annees = Number(candidat.experience_annees ?? 0)
  if (offre.experience_min) ajouter('experience', Math.min(1, annees / offre.experience_min), `${annees} an(s) pour ${offre.experience_min} demandé(s)`)
  else ajouter('experience', candidat.experience_annees != null ? 1 : null, candidat.experience_annees != null ? `${annees} an(s), aucune exigence` : 'Expérience non renseignée')

  const iN = ORDRE_NIVEAUX.indexOf(candidat.niveau_etudes ?? '')
  const iO = ORDRE_NIVEAUX.indexOf(offre.niveau_etudes ?? '')
  if (iO >= 0) ajouter('formation', iN < 0 ? 0 : iN >= iO ? 1 : Math.max(0, 1 - (iO - iN) * 0.34), iN < 0 ? 'Niveau d’études non renseigné' : `${NIVEAUX_ETUDES[candidat.niveau_etudes]} pour ${NIVEAUX_ETUDES[offre.niveau_etudes!]} demandé`)
  else ajouter('formation', null, 'Aucun niveau exigé')

  if (offre.ville || offre.pays) {
    const memeVille = offre.ville && candidat.ville && normaliser(candidat.ville) === normaliser(offre.ville)
    const memePays = offre.pays && candidat.pays === offre.pays
    const mobile = /national|international|oui/i.test(candidat.mobilite ?? '')
    ajouter('localisation', memeVille ? 1 : memePays ? (mobile ? 0.85 : 0.6) : mobile ? 0.5 : 0, memeVille ? `Même ville (${offre.ville})` : memePays ? `Même pays${mobile ? ', mobile' : ''}` : mobile ? 'Autre pays, mobile' : 'Autre localisation')
  } else ajouter('localisation', null, 'Lieu non précisé')

  const texteOffre = normaliser(`${offre.titre} ${offre.texte ?? ''} ${compOffre.join(' ')}`)
  const languesDemandees = LANGUES.filter((l) => texteOffre.includes(l))
  const languesCand = lireJson<any[]>(candidat.langues, []).map((l) => normaliser(typeof l === 'string' ? l : l.langue ?? l.nom ?? ''))
  if (languesDemandees.length) {
    const ok = languesDemandees.filter((l) => languesCand.some((c) => c.includes(l)))
    ajouter('langues', ok.length / languesDemandees.length, `${ok.length}/${languesDemandees.length} langue(s) demandée(s)`)
  } else ajouter('langues', null, 'Aucune langue précisée')

  const s = Math.max(similarite(offre.titre, `${candidat.titre ?? ''} ${candidat.metier ?? ''}`), offre.metier && candidat.metier && offre.metier === candidat.metier ? 1 : 0)
  ajouter('metier', candidat.titre || candidat.metier ? Math.min(1, s * 1.6) : null, candidat.titre ? `Profil « ${candidat.titre} »` : 'Titre du profil non renseigné')

  // Les critères sans information (taux null) sont retirés du calcul ; le score est ramené sur 100.
  const pris = crit.filter((c) => c.taux !== null && c.poids > 0)
  const totalPoids = pris.reduce((a, c) => a + c.poids, 0) || 1
  for (const c of crit) c.points = c.taux === null ? 0 : Math.round((c.poids * c.taux * 100) / totalPoids)
  return { score: Math.min(100, Math.round(pris.reduce((a, c) => a + (c.poids * (c.taux ?? 0)) / totalPoids, 0) * 100)), criteres: crit }
}

// Candidats consentants (Talent Pool), avec ce qu'il faut pour évaluer.
export async function candidatsTalentPool(env: Env, filtre: { ids?: string[]; limite?: number } = {}) {
  if (filtre.ids && filtre.ids.length > 90) {
    const tousLes: any[] = []
    for (let i = 0; i < filtre.ids.length; i += 90) tousLes.push(...(await candidatsTalentPool(env, { ...filtre, ids: filtre.ids.slice(i, i + 90) })))
    return tousLes
  }
  const where = ["u.role = 'candidat'", "u.statut = 'actif'", 'pc.talent_pool = 1']
  const p: unknown[] = []
  if (filtre.ids?.length) (where.push(`u.id IN (${filtre.ids.map(() => '?').join(',')})`), p.push(...filtre.ids))
  const rows = await tous<any>(
    env,
    `SELECT u.id, u.nom, u.email, u.telephone, pc.* FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE ${where.join(' AND ')} ORDER BY pc.maj_le DESC LIMIT ${Math.min(filtre.limite ?? 500, 2000)}`,
    ...p,
  )
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  // D1 limite le nombre de paramètres par requête (100) : lecture par paquets de 50 candidats.
  const passages: any[] = []
  const exps: any[] = []
  for (let i = 0; i < ids.length; i += 50) {
    const paquet = ids.slice(i, i + 50)
    const marque = paquet.map(() => '?').join(',')
    const [pa, ex] = await Promise.all([
      tous<any>(env, `SELECT pa.candidat_id, pa.test_id, MAX(pa.pourcentage) AS pourcentage, t.categorie, t.titre FROM passages pa JOIN tests t ON t.id = pa.test_id WHERE pa.statut = 'termine' AND pa.candidat_id IN (${marque}) GROUP BY pa.candidat_id, pa.test_id`, ...paquet),
      tous<any>(env, `SELECT utilisateur_id, poste, entreprise FROM experiences WHERE utilisateur_id IN (${marque})`, ...paquet),
    ])
    passages.push(...pa)
    exps.push(...ex)
  }
  return rows.map((r) => ({
    ...r,
    tests: passages.filter((x) => x.candidat_id === r.id),
    experiences_texte: exps.filter((x) => x.utilisateur_id === r.id).map((x) => x.poste).join(' '),
  }))
}

export async function offreInterneMatch(env: Env, id: string): Promise<OffreMatch | null> {
  const o = await un<any>(env, 'SELECT * FROM offres WHERE id = ?', id)
  return o ? { ...o, texte: `${o.description} ${o.profil ?? ''}` } : null
}
export async function offreExterneMatch(env: Env, id: string): Promise<OffreMatch | null> {
  const o = await un<any>(env, 'SELECT * FROM offres_externes WHERE id = ?', id)
  if (!o) return null
  const n = /(\d+)\s*(?:an|ans|year)/i.exec(o.experience ?? '')
  return { titre: o.titre, metier: o.metier, competences: o.competences, ville: o.ville, pays: o.pays, experience_min: n ? Number(n[1]) : null, texte: `${o.resume ?? ''} ${o.formation ?? ''}` }
}

export async function classer(env: Env, offre: OffreMatch, seuil = 0, limite = 100) {
  const poids = await lirePoids(env)
  const cands = await candidatsTalentPool(env)
  return cands
    .map((c) => ({ candidat: c, ...evaluer(c, offre, poids) }))
    .filter((x) => x.score >= seuil)
    .sort((a, b) => b.score - a.score)
    .slice(0, limite)
}
