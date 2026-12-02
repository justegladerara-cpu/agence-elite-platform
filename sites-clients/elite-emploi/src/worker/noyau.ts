// Outils communs du serveur : base, réponses, erreurs, sessions, mots de passe, journal, notifications.
export interface Env {
  DB: D1Database
  FICHIERS: KVNamespace
  ASSETS?: { fetch: (r: Request) => Promise<Response> }
  VERSION?: string
  RELIEFWEB_APPNAME?: string
}

export type Role = 'candidat' | 'recruteur' | 'admin'
export interface Utilisateur {
  id: string
  email: string
  nom: string
  role: Role
  statut: string
  telephone: string | null
  mdp_a_changer: number
}

export interface Ctx {
  env: Env
  req: Request
  url: URL
  params: Record<string, string>
  user: Utilisateur | null
  corps: () => Promise<any>
}

export class ErreurHttp extends Error {
  constructor(public statut: number, message: string) {
    super(message)
  }
}
export const refuser = (m = "Vous n'avez pas accès à cette action.") => new ErreurHttp(403, m)
export const introuvable = (m = 'Élément introuvable.') => new ErreurHttp(404, m)
export const invalide = (m: string) => new ErreurHttp(400, m)

export const maintenant = () => new Date().toISOString()
export const uid = () => crypto.randomUUID()

export function json(data: unknown, statut = 200, entetes: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status: statut,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...entetes },
  })
}

// ---------- Base ----------
export async function tous<T = any>(env: Env, sql: string, ...p: unknown[]): Promise<T[]> {
  const r = await env.DB.prepare(sql).bind(...p.map(nul)).all<T>()
  return (r.results ?? []) as T[]
}
export async function un<T = any>(env: Env, sql: string, ...p: unknown[]): Promise<T | null> {
  return ((await env.DB.prepare(sql).bind(...p.map(nul)).first<T>()) ?? null) as T | null
}
export async function exec(env: Env, sql: string, ...p: unknown[]) {
  return env.DB.prepare(sql).bind(...p.map(nul)).run()
}
function nul(v: unknown) {
  if (v === undefined) return null
  if (typeof v === 'boolean') return v ? 1 : 0
  return v
}
export function lireJson<T>(v: unknown, defaut: T): T {
  if (typeof v !== 'string') return defaut
  try {
    return JSON.parse(v) as T
  } catch {
    return defaut
  }
}

// ---------- Validation ----------
export function texte(v: unknown, nom: string, { requis = false, max = 5000, min = 0 } = {}): string | null {
  if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
    if (requis) throw invalide(`${nom} est obligatoire.`)
    return null
  }
  if (typeof v !== 'string' && typeof v !== 'number') throw invalide(`${nom} n'est pas valide.`)
  const s = String(v).trim()
  if (s.length > max) throw invalide(`${nom} est trop long (${max} caractères au plus).`)
  if (s.length < min) throw invalide(`${nom} est trop court (${min} caractères au moins).`)
  return s
}
export function entier(v: unknown, nom: string, { min = -1e12, max = 1e12 } = {}): number | null {
  if (v === undefined || v === null || v === '') return null
  const n = Number(v)
  if (!Number.isFinite(n)) throw invalide(`${nom} doit être un nombre.`)
  const r = Math.round(n)
  if (r < min || r > max) throw invalide(`${nom} doit être entre ${min} et ${max}.`)
  return r
}
export function choix<T extends string>(v: unknown, nom: string, valeurs: readonly T[] | Record<T, unknown>, defaut?: T): T {
  const liste = (Array.isArray(valeurs) ? valeurs : Object.keys(valeurs)) as T[]
  if ((v === undefined || v === null || v === '') && defaut !== undefined) return defaut
  if (!liste.includes(v as T)) throw invalide(`${nom} n'est pas valide.`)
  return v as T
}
export function listeTextes(v: unknown, nom: string, max = 40, longueur = 80): string[] {
  if (v === undefined || v === null) return []
  if (!Array.isArray(v)) throw invalide(`${nom} n'est pas valide.`)
  const r = [...new Set(v.map((x) => String(x).trim()).filter(Boolean))]
  if (r.length > max) throw invalide(`${nom} : ${max} éléments au plus.`)
  return r.map((x) => x.slice(0, longueur))
}
export function email(v: unknown): string {
  const s = texte(v, "L'e-mail", { requis: true, max: 200 })!.toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw invalide("L'adresse e-mail n'est pas valide.")
  return s
}

// ---------- Mots de passe et jetons ----------
const enc = new TextEncoder()
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

export async function hacherMotDePasse(mdp: string, sel?: string) {
  const s = sel ?? hex(crypto.getRandomValues(new Uint8Array(16)))
  const cle = await crypto.subtle.importKey('raw', enc.encode(mdp), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(s), iterations: 100_000 }, cle, 256)
  return { hash: hex(bits), sel: s }
}
export async function verifierMotDePasse(mdp: string, hash: string, sel: string) {
  const r = await hacherMotDePasse(mdp, sel)
  if (r.hash.length !== hash.length) return false
  let d = 0
  for (let i = 0; i < hash.length; i++) d |= r.hash.charCodeAt(i) ^ hash.charCodeAt(i)
  return d === 0
}
export function controlerMotDePasse(mdp: unknown) {
  if (typeof mdp !== 'string' || mdp.length < 8) throw invalide('Le mot de passe doit contenir au moins 8 caractères.')
  if (mdp.length > 200) throw invalide('Le mot de passe est trop long.')
  if (!/[A-Za-z]/.test(mdp) || !/[0-9]/.test(mdp)) throw invalide('Le mot de passe doit contenir des lettres et des chiffres.')
  return mdp
}
export function jetonAleatoire() {
  return hex(crypto.getRandomValues(new Uint8Array(24)))
}
export async function empreinte(t: string) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(t)))
}

// ---------- Sessions ----------
export const COOKIE = 'ee_session'
const DUREE_SESSION_J = 30

export async function ouvrirSession(env: Env, userId: string, agent: string | null) {
  const jeton = jetonAleatoire()
  const expire = new Date(Date.now() + DUREE_SESSION_J * 86400_000).toISOString()
  await exec(env, 'INSERT INTO sessions (id, utilisateur_id, expire_le, cree_le, agent) VALUES (?,?,?,?,?)', await empreinte(jeton), userId, expire, maintenant(), agent?.slice(0, 200))
  await exec(env, 'UPDATE utilisateurs SET derniere_connexion = ? WHERE id = ?', maintenant(), userId)
  return `${COOKIE}=${jeton}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DUREE_SESSION_J * 86400}`
}
export const cookieFermeture = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`

export function lireCookie(req: Request, nom: string) {
  const c = req.headers.get('cookie') ?? ''
  for (const part of c.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === nom) return v.join('=')
  }
  return null
}

export async function utilisateurSession(env: Env, req: Request): Promise<Utilisateur | null> {
  const jeton = lireCookie(req, COOKIE)
  if (!jeton || jeton.length > 100) return null
  const u = await un<Utilisateur & { expire_le: string }>(
    env,
    `SELECT u.id, u.email, u.nom, u.role, u.statut, u.telephone, u.mdp_a_changer, s.expire_le
     FROM sessions s JOIN utilisateurs u ON u.id = s.utilisateur_id WHERE s.id = ?`,
    await empreinte(jeton),
  )
  if (!u || u.expire_le < maintenant() || u.statut !== 'actif') return null
  const { expire_le: _e, ...reste } = u
  return reste
}

export async function fermerSession(env: Env, req: Request) {
  const jeton = lireCookie(req, COOKIE)
  if (jeton) await exec(env, 'DELETE FROM sessions WHERE id = ?', await empreinte(jeton))
}

// Limite les essais (connexion, inscription) : au plus `max` par fenêtre de `minutes`.
export async function limiter(env: Env, cle: string, max: number, minutes: number) {
  const depuis = new Date(Date.now() - minutes * 60_000).toISOString()
  const n = (await un<{ n: number }>(env, 'SELECT COUNT(*) AS n FROM tentatives WHERE cle = ? AND cree_le > ?', cle, depuis))?.n ?? 0
  if (n >= max) throw new ErreurHttp(429, 'Trop de tentatives. Patientez quelques minutes puis réessayez.')
  await exec(env, 'INSERT INTO tentatives (cle, cree_le) VALUES (?, ?)', cle, maintenant())
}

// ---------- Droits ----------
export function exigerConnexion(c: Ctx): Utilisateur {
  if (!c.user) throw new ErreurHttp(401, 'Connectez-vous pour continuer.')
  return c.user
}
export function exigerRole(c: Ctx, ...roles: Role[]): Utilisateur {
  const u = exigerConnexion(c)
  if (!roles.includes(u.role)) throw refuser()
  return u
}

// ---------- Journal et notifications ----------
export async function journaliser(env: Env, acteur: string | null, action: string, cibleType?: string, cibleId?: string, detail?: unknown) {
  await exec(
    env,
    'INSERT INTO journal (id, acteur_id, action, cible_type, cible_id, detail, cree_le) VALUES (?,?,?,?,?,?,?)',
    uid(),
    acteur,
    action,
    cibleType,
    cibleId,
    detail === undefined ? null : JSON.stringify(detail).slice(0, 2000),
    maintenant(),
  )
}

export async function notifier(env: Env, destinataires: string[], type: string, titre: string, texteNotif?: string, lien?: string) {
  const ids = [...new Set(destinataires.filter(Boolean))]
  if (!ids.length) return
  const t = maintenant()
  await env.DB.batch(
    ids.map((id) =>
      env.DB.prepare('INSERT INTO notifications (id, utilisateur_id, type, titre, texte, lien, lue, cree_le) VALUES (?,?,?,?,?,?,0,?)').bind(
        uid(),
        id,
        type,
        titre.slice(0, 200),
        texteNotif?.slice(0, 500) ?? null,
        lien ?? null,
        t,
      ),
    ),
  )
}

// Numéros de référence : préfixe, année et compteur (EE-2026-0001 pour une offre, CA-2026-00001 pour une candidature,
// MR-2026-001 pour une mission). Le compteur est incrémenté de façon atomique par la base.
export async function prochainNumero(env: Env, prefixe: 'EE' | 'CA' | 'MR', largeur: number) {
  const cle = `${prefixe}-${new Date().toISOString().slice(0, 4)}`
  const r = await un<{ valeur: number }>(env, 'INSERT INTO compteurs (cle, valeur) VALUES (?, 1) ON CONFLICT(cle) DO UPDATE SET valeur = valeur + 1 RETURNING valeur', cle)
  return `${cle}-${String(r?.valeur ?? 1).padStart(largeur, '0')}`
}
