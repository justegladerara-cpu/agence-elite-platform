// Règles métier partagées : appartenance à une entreprise, accès aux candidatures, score d'adéquation, automatisations.
import { ETAPES } from '../commun/referentiels'
import { Ctx, Env, exec, exigerConnexion, introuvable, lireJson, maintenant, notifier, refuser, tous, uid, un, Utilisateur } from './noyau'

export interface Adhesion {
  entreprise_id: string
  role: 'proprietaire' | 'recruteur' | 'lecteur'
  nom: string
  statut: string
}

export async function adhesion(env: Env, userId: string): Promise<Adhesion | null> {
  return un<Adhesion>(
    env,
    `SELECT m.entreprise_id, m.role, e.nom, e.statut FROM entreprise_membres m JOIN entreprises e ON e.id = m.entreprise_id
     WHERE m.utilisateur_id = ? ORDER BY m.cree_le LIMIT 1`,
    userId,
  )
}

// Recruteur rattaché à une entreprise (ou administrateur agissant pour Agence Elite).
export async function exigerRecruteur(c: Ctx, ecriture = false): Promise<{ user: Utilisateur; ent: Adhesion }> {
  const user = exigerConnexion(c)
  if (user.role !== 'recruteur' && user.role !== 'admin') throw refuser()
  let ent = await adhesion(c.env, user.id)
  if (!ent && user.role === 'admin') {
    const ae = await un<{ id: string; nom: string; statut: string }>(c.env, "SELECT id, nom, statut FROM entreprises WHERE nature = 'plateforme' LIMIT 1")
    if (ae) ent = { entreprise_id: ae.id, role: 'proprietaire', nom: ae.nom, statut: ae.statut }
  }
  if (!ent) throw refuser("Votre compte n'est rattaché à aucune entreprise.")
  if (ent.statut === 'suspendue') throw refuser("L'entreprise est suspendue. Contactez Agence Elite.")
  if (ecriture && ent.role === 'lecteur') throw refuser('Votre rôle permet seulement la consultation.')
  return { user, ent }
}

export interface CandidatureAcces {
  id: string
  offre_id: string
  candidat_id: string
  etape: string
  entreprise_id: string
  offre_titre: string
}

// Une candidature est accessible au candidat lui-même, aux membres de l'entreprise de l'offre et aux administrateurs.
export async function candidatureAccessible(c: Ctx, id: string, cote: 'candidat' | 'entreprise' | 'tous' = 'tous') {
  const user = exigerConnexion(c)
  const cand = await un<CandidatureAcces>(
    c.env,
    `SELECT ca.id, ca.offre_id, ca.candidat_id, ca.etape, o.entreprise_id, o.titre AS offre_titre
     FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.id = ?`,
    id,
  )
  if (!cand) throw introuvable('Candidature introuvable.')
  if (cote !== 'entreprise' && cand.candidat_id === user.id) return { cand, cote: 'candidat' as const, user }
  if (cote !== 'candidat') {
    if (user.role === 'admin') return { cand, cote: 'entreprise' as const, user }
    const m = await un(c.env, 'SELECT role FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?', cand.entreprise_id, user.id)
    if (m) return { cand, cote: 'entreprise' as const, user, roleMembre: (m as { role: string }).role }
  }
  throw introuvable('Candidature introuvable.')
}

export async function membresEntreprise(env: Env, entrepriseId: string) {
  return (await tous<{ utilisateur_id: string }>(env, "SELECT utilisateur_id FROM entreprise_membres WHERE entreprise_id = ? AND role <> 'lecteur'", entrepriseId)).map(
    (m) => m.utilisateur_id,
  )
}
export async function administrateurs(env: Env) {
  return (await tous<{ id: string }>(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((u) => u.id)
}

export async function evenement(env: Env, candidatureId: string, auteur: string | null, type: string, detail: string, visibleCandidat = false) {
  await exec(
    env,
    'INSERT INTO evenements (id, candidature_id, auteur_id, type, detail, visible_candidat, cree_le) VALUES (?,?,?,?,?,?,?)',
    uid(),
    candidatureId,
    auteur,
    type,
    detail,
    visibleCandidat ? 1 : 0,
    maintenant(),
  )
}

// ---------- Score d'adéquation (sur 100) ----------
// 40 compétences communes avec l'offre, 35 résultats aux tests demandés, 15 profil complet, 10 expérience demandée.
export interface DetailScore {
  total: number
  competences: number
  tests: number
  profil: number
  experience: number
  communes: string[]
}

const normaliser = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

export async function calculerScore(env: Env, candidatId: string, offre: { competences: string; tests_requis: string; experience_min: number | null }): Promise<DetailScore> {
  const p = await un<any>(env, 'SELECT * FROM profils_candidats WHERE utilisateur_id = ?', candidatId)
  const compOffre = lireJson<string[]>(offre.competences, [])
  const compCand = lireJson<string[]>(p?.competences, [])
  const setCand = new Set(compCand.map(normaliser))
  const communes = compOffre.filter((c) => setCand.has(normaliser(c)))
  const competences = compOffre.length ? Math.round((40 * communes.length) / compOffre.length) : compCand.length ? 25 : 0

  const tests = lireJson<string[]>(offre.tests_requis, [])
  let scoreTests = 0
  if (tests.length) {
    let somme = 0
    for (const t of tests) {
      const r = await un<{ m: number | null }>(env, "SELECT MAX(pourcentage) AS m FROM passages WHERE candidat_id = ? AND test_id = ? AND statut = 'termine'", candidatId, t)
      somme += r?.m ?? 0
    }
    scoreTests = Math.round((35 * somme) / (100 * tests.length))
  } else {
    const r = await un<{ m: number | null }>(env, "SELECT AVG(pourcentage) AS m FROM passages WHERE candidat_id = ? AND statut = 'termine'", candidatId)
    scoreTests = r?.m != null ? Math.round((35 * r.m) / 100) : 0
  }

  let profil = 0
  if (p) {
    if (p.cv_fichier_id) profil += 5
    if (p.titre && p.resume) profil += 4
    if (p.ville && p.pays) profil += 2
    if (compCand.length >= 3) profil += 2
    const exp = await un<{ n: number }>(env, 'SELECT COUNT(*) AS n FROM experiences WHERE utilisateur_id = ?', candidatId)
    if ((exp?.n ?? 0) > 0) profil += 2
  }
  const annees = p?.experience_annees ?? 0
  const experience = offre.experience_min ? (annees >= offre.experience_min ? 10 : Math.round((10 * annees) / offre.experience_min)) : 10
  return { total: Math.min(100, competences + scoreTests + profil + experience), competences, tests: scoreTests, profil, experience, communes }
}

export async function recalculerScore(env: Env, candidatureId: string) {
  const ca = await un<any>(
    env,
    'SELECT ca.candidat_id, o.competences, o.tests_requis, o.experience_min FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.id = ?',
    candidatureId,
  )
  if (!ca) return null
  const s = await calculerScore(env, ca.candidat_id, ca)
  await exec(env, 'UPDATE candidatures SET score = ? WHERE id = ?', s.total, candidatureId)
  return s
}

export async function recalculerScoresCandidat(env: Env, candidatId: string) {
  const ids = await tous<{ id: string }>(env, "SELECT id FROM candidatures WHERE candidat_id = ? AND etape NOT IN ('refusee','retiree','embauche')", candidatId)
  for (const { id } of ids) await recalculerScore(env, id)
}

export const nomEtape = (code: string) => ETAPES.find((e) => e.code === code)?.nom ?? code
export const nomEtapeCandidat = (code: string) => ETAPES.find((e) => e.code === code)?.candidat ?? code

// Une offre publiée déclenche les alertes emploi des candidats.
export async function declencherAlertes(env: Env, offreId: string) {
  const o = await un<any>(env, 'SELECT id, titre, description, metier, pays, ville, contrat FROM offres WHERE id = ?', offreId)
  if (!o) return 0
  const alertes = await tous<any>(env, 'SELECT * FROM alertes WHERE active = 1')
  const corpus = normaliser(`${o.titre} ${o.metier ?? ''} ${o.description ?? ''}`)
  const dest: string[] = []
  for (const a of alertes) {
    if (a.pays && a.pays !== o.pays) continue
    if (a.contrat && a.contrat !== o.contrat) continue
    if (a.ville && normaliser(a.ville) !== normaliser(o.ville ?? '')) continue
    if (a.mots_cles) {
      const mots = normaliser(a.mots_cles).split(/[\s,]+/).filter(Boolean)
      if (mots.length && !mots.some((m: string) => corpus.includes(m))) continue
    }
    dest.push(a.candidat_id)
  }
  await notifier(env, dest, 'alerte', `Nouvelle offre : ${o.titre}`, `${o.ville ?? ''} · correspond à votre alerte emploi`, `/offres/${o.id}`)
  return dest.length
}
