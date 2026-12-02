// Publication d'Elite Emploi sur emploi.agence-elite.fr. Lancée sur main par Cloudflare Workers Builds
// (scripts/publier_sites_clients.mjs, jeton fourni par Cloudflare) ou par GitHub Actions si les secrets de dépôt
// CLOUDFLARE_API_TOKEN et CLOUDFLARE_ACCOUNT_ID existent.
//
// Étapes : construction du site → base D1 et espace de fichiers KV (créés au premier passage) → migrations de la
// base (jamais destructives) → publication du Worker → rattachement du domaine emploi.agence-elite.fr →
// vérification. Un rapport sans secret est publié sur le Worker « elite-emploi-sonde » (lu par GitHub Actions).
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

// Workers Builds ajoute des variables WRANGLER_CI_* (dont le nom du Worker relié au dépôt) : sans ce filtre,
// wrangler publierait Elite Emploi à la place de la plateforme. Elles sont retirées pour tous nos appels.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('WRANGLER_CI')))
const variablesRetirees = Object.keys(process.env).filter((k) => k.startsWith('WRANGLER_CI'))
const racine = resolve(import.meta.dirname, '..')
const ACC = env.CLOUDFLARE_ACCOUNT_ID
const API = 'https://api.cloudflare.com/client/v4'
const NOM = 'elite-emploi'
const DOMAINE = 'emploi.agence-elite.fr'
const ZONE = 'agence-elite.fr'
const WRANGLER = 'wrangler@4.149.0'
const rapport = {
  date: new Date().toISOString(),
  commit: env.GITHUB_SHA ?? env.WORKERS_CI_COMMIT_SHA ?? null,
  origine: env.WORKERS_CI === '1' ? 'workers-builds' : env.GITHUB_ACTIONS ? 'github-actions' : 'local',
  node: process.version,
  jetonPresent: Boolean(env.CLOUDFLARE_API_TOKEN),
  comptePresent: Boolean(env.CLOUDFLARE_ACCOUNT_ID),
  variablesRetirees,
  etat: 'démarré',
  etapes: [],
  ok: false,
}
// Dans Workers Builds, le rapport est aussi déposé dans le site de la plateforme (publié juste après) :
// https://agence-elite-platform.justegladerara.workers.dev/rapport-elite-emploi.json (aucun secret).
const RAPPORT_PLATEFORME = env.WORKERS_CI === '1' ? resolve(racine, '..', '..', 'dist', 'rapport-elite-emploi.json') : null
function ecrireRapport() {
  for (const f of [env.RAPPORT_FICHIER, RAPPORT_PLATEFORME]) {
    if (!f) continue
    try {
      mkdirSync(dirname(f), { recursive: true })
      writeFileSync(f, JSON.stringify(rapport, null, 2))
    } catch (e) {
      console.log(`[elite-emploi] rapport non écrit (${e.message})`)
    }
  }
}

const nettoyer = (t) => {
  let s = String(t ?? '')
  for (const c of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']) if (env[c]) s = s.split(env[c]).join('***')
  return s.replace(/[A-Za-z0-9_-]{40,}/g, '***').slice(-1500)
}
const noter = (nom, donnees) => {
  rapport.etapes.push({ nom, ...donnees })
  ecrireRapport()
  console.log(`[elite-emploi] ${nom} : ${JSON.stringify(donnees).slice(0, 400)}`)
}
async function appel(nom, chemin, init = {}) {
  try {
    const r = await fetch(API + chemin, { ...init, headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' } })
    const j = await r.json().catch(() => ({}))
    noter(nom, { statut: r.status, ok: Boolean(j.success), erreurs: (j.errors ?? []).map((e) => `${e.code} ${e.message}`) })
    return j
  } catch (e) {
    noter(nom, { erreur: e.message })
    return {}
  }
}
function lancer(nom, cmd, args, minutes = 8) {
  const r = spawnSync(cmd, args, { cwd: racine, encoding: 'utf8', timeout: minutes * 60_000, maxBuffer: 64 << 20, env: { ...env, CI: 'true' } })
  const sortie = `${r.stdout ?? ''}${r.stderr ?? ''}`
  process.stdout.write(sortie)
  noter(nom, { code: r.status, extrait: r.status === 0 ? undefined : nettoyer(sortie) })
  if (r.status !== 0) throw new Error(`${nom} : échec`)
  return sortie
}

function sonde() {
  // Rapport public minimal (aucun secret, aucune donnée personnelle), lu par la vérification GitHub Actions.
  const dossier = mkdtempSync(join(tmpdir(), 'sonde-'))
  writeFileSync(join(dossier, 'index.js'), `const RAPPORT = ${JSON.stringify(rapport)};\nexport default { fetch: () => Response.json({ RAPPORT }) };\n`)
  writeFileSync(join(dossier, 'wrangler.json'), JSON.stringify({ name: 'elite-emploi-sonde', main: 'index.js', compatibility_date: '2026-10-01', workers_dev: true, preview_urls: false }))
  const r = spawnSync('npx', ['--yes', WRANGLER, 'deploy', '--no-bundle'], { cwd: dossier, encoding: 'utf8', timeout: 180_000, env })
  rapport.sonde = r.status === 0 ? 'publiée' : `non publiée (${r.status ?? r.error?.message}) ${nettoyer(`${r.stdout ?? ''}${r.stderr ?? ''}`).slice(-600)}`
  console.log(`[elite-emploi] rapport : ${rapport.sonde}`)
  ecrireRapport()
}

ecrireRapport()
try {
  if (!env.CLOUDFLARE_API_TOKEN || !ACC) throw new Error('Jeton ou compte Cloudflare absent')
  // Rapport « démarré » publié tout de suite : si une étape bloque, on sait au moins que la publication a commencé.
  sonde()

  // 1. Construction (contrôle des types + site).
  lancer('construction', 'npm', ['run', 'build'], 6)

  // 2. Base D1 et espace de fichiers KV (créés une seule fois, jamais supprimés).
  let base = ((await appel('d1-liste', `/accounts/${ACC}/d1/database?name=${NOM}`)).result ?? []).find((b) => b.name === NOM)
  if (!base) base = (await appel('d1-creation', `/accounts/${ACC}/d1/database`, { method: 'POST', body: JSON.stringify({ name: NOM }) })).result
  if (!base?.uuid) throw new Error('Base D1 indisponible')
  let kv = ((await appel('kv-liste', `/accounts/${ACC}/storage/kv/namespaces?per_page=100`)).result ?? []).find((n) => n.title === `${NOM}-fichiers`)
  if (!kv) kv = (await appel('kv-creation', `/accounts/${ACC}/storage/kv/namespaces`, { method: 'POST', body: JSON.stringify({ title: `${NOM}-fichiers` }) })).result
  if (!kv?.id) throw new Error('Espace de fichiers KV indisponible')

  // 3. Configuration générée (les identifiants ne sont pas des secrets mais restent hors du dépôt).
  const conf = {
    name: NOM,
    main: 'src/worker/index.ts',
    compatibility_date: '2026-10-01',
    workers_dev: true,
    preview_urls: false,
    assets: { directory: './dist', binding: 'ASSETS', not_found_handling: 'single-page-application', run_worker_first: true },
    d1_databases: [{ binding: 'DB', database_name: NOM, database_id: base.uuid, migrations_dir: 'migrations' }],
    kv_namespaces: [{ binding: 'FICHIERS', id: kv.id }],
    vars: { VERSION: rapport.commit ?? 'inconnue' },
    observability: { enabled: true },
    triggers: { crons: ['7,37 * * * *'] },
  }
  writeFileSync(join(racine, 'wrangler.genere.jsonc'), JSON.stringify(conf, null, 2))

  // 4. Migrations (ajouts seulement ; celles déjà appliquées sont ignorées par D1).
  lancer('migrations', 'npx', ['--yes', WRANGLER, 'd1', 'migrations', 'apply', 'DB', '--remote', '-c', 'wrangler.genere.jsonc'], 6)

  // 5. Publication du Worker.
  lancer('publication', 'npx', ['--yes', WRANGLER, 'deploy', '-c', 'wrangler.genere.jsonc'], 6)

  // 6. Domaine : l'ancienne version (Cloudflare Pages) est détachée du domaine, sans être supprimée.
  const zone = ((await appel('zone', `/zones?name=${ZONE}`)).result ?? [])[0]
  const projets = (await appel('pages-liste', `/accounts/${ACC}/pages/projects?per_page=100`)).result ?? []
  for (const p of projets) {
    if ((p.domains ?? []).includes(DOMAINE)) {
      rapport.anciennePages = p.name
      await appel(`pages-detacher-${p.name}`, `/accounts/${ACC}/pages/projects/${p.name}/domains/${DOMAINE}`, { method: 'DELETE' })
    }
  }
  const deja = ((await appel('domaines', `/accounts/${ACC}/workers/domains?hostname=${DOMAINE}`)).result ?? []).find((d) => d.hostname === DOMAINE)
  if (deja?.service === NOM) noter('domaine', { deja: true })
  else {
    const corps = { origins: [{ hostname: DOMAINE, ...(zone?.id ? { zone_id: zone.id } : {}) }], override_scope: true, override_existing_origin: true, override_existing_dns_record: true }
    const r = await appel('domaine-rattachement', `/accounts/${ACC}/workers/scripts/${NOM}/domains/records`, { method: 'PUT', body: JSON.stringify(corps) })
    if (!r.success && zone?.id) await appel('domaine-rattachement-2', `/accounts/${ACC}/workers/domains`, { method: 'PUT', body: JSON.stringify({ environment: 'production', hostname: DOMAINE, service: NOM, zone_id: zone.id }) })
  }

  // 7. Vérification depuis le builder (le certificat peut prendre quelques minutes la première fois).
  for (let i = 0; i < 12; i++) {
    try {
      const s = await (await fetch(`https://${DOMAINE}/api/sante`, { headers: { 'cache-control': 'no-cache' } })).json()
      rapport.sante = s
      if (s.version === conf.vars.VERSION) break
    } catch (e) {
      rapport.sante = { erreur: e.message }
    }
    await new Promise((r) => setTimeout(r, 15_000))
  }
  rapport.ok = rapport.sante?.version === conf.vars.VERSION
  rapport.etat = rapport.ok ? 'en ligne' : 'publié, version en ligne différente'
} catch (e) {
  rapport.erreur = e.message
  rapport.etat = 'échec'
  console.error(`[elite-emploi] ÉCHEC : ${e.message}`)
} finally {
  ecrireRapport()
  if (env.CLOUDFLARE_API_TOKEN && ACC) sonde()
}
process.exit(rapport.ok ? 0 : 1)
