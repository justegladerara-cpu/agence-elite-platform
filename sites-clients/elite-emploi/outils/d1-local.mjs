// Base D1 simulée avec node:sqlite (tests et serveur local) + espace KV en mémoire.
import { createRequire } from 'node:module'
// createRequire : Vite ne sait pas encore résoudre « node:sqlite » dans les tests.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

class Instruction {
  constructor(db, sql, params = []) {
    this.db = db
    this.sql = sql
    this.params = params
  }
  bind(...p) {
    // Comme Cloudflare D1 : au plus 100 paramètres par requête.
    if (p.length > 100) throw new Error('D1_ERROR: too many SQL variables')
    return new Instruction(this.db, this.sql, p)
  }
  _st() {
    return this.db.prepare(this.sql)
  }
  async all() {
    return { results: this._st().all(...this.params), success: true }
  }
  async first(col) {
    const r = this._st().get(...this.params)
    if (r === undefined) return null
    return col ? r[col] : { ...r }
  }
  async run() {
    const r = this._st().run(...this.params)
    return { success: true, meta: { changes: Number(r.changes) } }
  }
  _exec() {
    const st = this._st()
    return /^\s*(select|with)/i.test(this.sql) ? { results: st.all(...this.params) } : (st.run(...this.params), { results: [] })
  }
}

export function creerD1(fichier = ':memory:') {
  const db = new DatabaseSync(fichier)
  db.exec('PRAGMA journal_mode = WAL')
  return {
    _db: db,
    prepare: (sql) => new Instruction(db, sql),
    async batch(liste) {
      db.exec('BEGIN')
      try {
        const r = liste.map((i) => i._exec())
        db.exec('COMMIT')
        return r
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
    async exec(sql) {
      db.exec(sql)
    },
  }
}

export function appliquerMigrations(d1, dossier) {
  d1._db.exec('CREATE TABLE IF NOT EXISTS d1_migrations (name TEXT PRIMARY KEY)')
  for (const f of readdirSync(dossier).filter((x) => x.endsWith('.sql')).sort()) {
    if (d1._db.prepare('SELECT 1 FROM d1_migrations WHERE name = ?').get(f)) continue
    d1._db.exec(readFileSync(join(dossier, f), 'utf8'))
    d1._db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').run(f)
  }
}

export function creerKV() {
  const m = new Map()
  return {
    async put(k, v, o) {
      m.set(k, { v: v instanceof ArrayBuffer ? v : new TextEncoder().encode(String(v)).buffer, meta: o?.metadata })
    },
    async get(k, type) {
      const e = m.get(k)
      if (!e) return null
      return type === 'arrayBuffer' ? e.v : new TextDecoder().decode(e.v)
    },
    async delete(k) {
      m.delete(k)
    },
  }
}
