// Client de test : appelle le Worker directement (sans réseau) avec une base SQLite en mémoire.
import { appliquerMigrations, creerD1, creerKV } from '../outils/d1-local.mjs'
import { traiterApi } from '../src/worker/index'
import type { Env } from '../src/worker/noyau'

export function nouvelEnv(): Env {
  const DB = creerD1() as unknown as D1Database & { _db: unknown }
  appliquerMigrations(DB, new URL('../migrations', import.meta.url).pathname)
  return { DB, FICHIERS: creerKV() as unknown as KVNamespace }
}

export class Client {
  cookie = ''
  constructor(public env: Env) {}
  async appel(methode: string, chemin: string, corps?: unknown, entetes: Record<string, string> = {}) {
    const h: Record<string, string> = { 'x-elite': '1', ...entetes }
    if (this.cookie) h.cookie = this.cookie
    let body: BodyInit | undefined
    if (corps instanceof Uint8Array) body = corps
    else if (corps !== undefined) {
      body = JSON.stringify(corps)
      h['content-type'] ??= 'application/json'
    }
    const res = await traiterApi(new Request(`https://emploi.test${chemin}`, { method: methode, headers: h, body }), this.env)
    const sc = res.headers.get('set-cookie')
    if (sc) this.cookie = sc.split(';')[0]
    const type = res.headers.get('content-type') ?? ''
    const data = type.includes('json') ? await res.json() : await res.arrayBuffer()
    return { statut: res.status, data: data as any }
  }
  get = (c: string) => this.appel('GET', c)
  post = (c: string, b: unknown = {}) => this.appel('POST', c, b)
  put = (c: string, b: unknown = {}) => this.appel('PUT', c, b)
  del = (c: string) => this.appel('DELETE', c)
  async ok(methode: 'GET' | 'POST' | 'PUT' | 'DELETE', chemin: string, corps?: unknown) {
    const r = await this.appel(methode, chemin, corps)
    if (r.statut >= 400) throw new Error(`${methode} ${chemin} → ${r.statut} ${JSON.stringify(r.data)}`)
    return r.data
  }
}

export const PDF = new TextEncoder().encode('%PDF-1.4\n% Démo Elite Emploi\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF')

export async function candidat(env: Env, n = 1) {
  const c = new Client(env)
  await c.ok('POST', '/api/auth/inscription', {
    email: `demo.candidat${n}@exemple.test`,
    motDePasse: 'Demo1234x',
    nom: `Démo Candidat ${n}`,
    role: 'candidat',
    pays: 'CG',
    ville: 'Pointe-Noire',
    accepteConditions: true,
  })
  return c
}

export async function deposerCv(c: Client) {
  const r = await c.appel('POST', '/api/fichiers?nature=cv', PDF, { 'content-type': 'application/pdf', 'x-nom-fichier': 'cv-demo.pdf' })
  if (r.statut !== 200) throw new Error(JSON.stringify(r.data))
  return r.data.id as string
}

export async function admin(env: Env) {
  // Le compte administrateur de départ a un mot de passe provisoire inconnu des tests : on le remplace.
  const { hacherMotDePasse } = await import('../src/worker/noyau')
  const { hash, sel } = await hacherMotDePasse('Admin1234x')
  await env.DB.prepare("UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 0 WHERE id = 'admin-initial'").bind(hash, sel).run()
  const c = new Client(env)
  await c.ok('POST', '/api/auth/connexion', { email: 'direction@agence-elite.fr', motDePasse: 'Admin1234x' })
  return c
}

export async function recruteur(env: Env, nom = 'Démo Industrie', n = 1) {
  const c = new Client(env)
  await c.ok('POST', '/api/auth/inscription', {
    email: `demo.recruteur${n}@exemple.test`,
    motDePasse: 'Demo1234x',
    nom: `Démo Recruteur ${n}`,
    role: 'recruteur',
    entreprise: { nom, secteur: 'Industrie', pays: 'CG', ville: 'Pointe-Noire', taille: '51 à 200' },
    accepteConditions: true,
  })
  return c
}
