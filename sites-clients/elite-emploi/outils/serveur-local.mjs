// Serveur local : le Worker (API) + le site compilé (dist), avec une base SQLite locale.
// Usage : npm run build && npm run dev   →   http://127.0.0.1:8787
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { appliquerMigrations, creerD1, creerKV } from './d1-local.mjs'

const racine = resolve(import.meta.dirname, '..')
const cache = join(racine, '.local')
mkdirSync(cache, { recursive: true })
const port = Number(process.env.PORT ?? 8787)
const fichierBase = process.env.BASE ?? join(cache, 'elite-emploi.sqlite')

await build({ entryPoints: [join(racine, 'src/worker/index.ts')], bundle: true, format: 'esm', platform: 'neutral', outfile: join(cache, 'worker.mjs'), logLevel: 'error', mainFields: ['module', 'main'] })
const worker = (await import(pathToFileURL(join(cache, 'worker.mjs')).href + `?v=${Date.now()}`)).default

const DB = creerD1(fichierBase)
appliquerMigrations(DB, join(racine, 'migrations'))

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2' }
const dist = join(racine, 'dist')
const ASSETS = {
  async fetch(req) {
    const p = decodeURIComponent(new URL(req.url).pathname)
    let f = join(dist, p)
    if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html')
    if (!existsSync(f)) return new Response('Lancez « npm run build » d’abord.', { status: 503 })
    return new Response(readFileSync(f), { headers: { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' } })
  },
}
const env = { DB, FICHIERS: creerKV(), ASSETS, VERSION: 'local' }

createServer(async (req, res) => {
  try {
    const morceaux = []
    for await (const m of req) morceaux.push(m)
    const corps = morceaux.length ? Buffer.concat(morceaux) : undefined
    const r = await worker.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : corps }), env)
    const h = {}
    r.headers.forEach((v, k) => (k === 'set-cookie' ? (h[k] = [...(h[k] ?? []), v]) : (h[k] = v)))
    res.writeHead(r.status, h)
    res.end(Buffer.from(await r.arrayBuffer()))
  } catch (e) {
    console.error(e)
    res.writeHead(500).end('Erreur')
  }
}).listen(port, '127.0.0.1', () => console.log(`Elite Emploi local : http://127.0.0.1:${port}`))
