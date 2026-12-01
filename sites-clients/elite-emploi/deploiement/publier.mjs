// Sonde de publication : vérifie ce que le jeton Workers Builds permet (D1, KV, domaines), sans toucher au site en ligne.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const env = process.env;
const acc = env.CLOUDFLARE_ACCOUNT_ID;
const api = 'https://api.cloudflare.com/client/v4';
const rapport = { date: new Date().toISOString(), commit: env.WORKERS_CI_COMMIT_SHA ?? null, etapes: [] };
const h = { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
async function appel(nom, chemin, init = {}) {
  try {
    const r = await fetch(api + chemin, { ...init, headers: h });
    const j = await r.json().catch(() => ({}));
    rapport.etapes.push({ nom, statut: r.status, ok: j.success, erreurs: (j.errors ?? []).map((e) => `${e.code} ${e.message}`) });
    return j;
  } catch (e) { rapport.etapes.push({ nom, erreur: e.message }); return {}; }
}
const domaines = await appel('domaines', `/accounts/${acc}/workers/domains`);
rapport.domaines = (domaines.result ?? []).map((d) => ({ hote: d.hostname, worker: d.service, env: d.environment }));
const scripts = await appel('workers', `/accounts/${acc}/workers/scripts`);
rapport.workers = (scripts.result ?? []).map((s) => s.id);
let d1 = await appel('d1-liste', `/accounts/${acc}/d1/database?name=elite-emploi`);
let base = (d1.result ?? []).find((b) => b.name === 'elite-emploi');
if (!base) { const c = await appel('d1-creation', `/accounts/${acc}/d1/database`, { method: 'POST', body: JSON.stringify({ name: 'elite-emploi' }) }); base = c.result; }
rapport.d1 = base?.uuid ?? null;
let kv = await appel('kv-liste', `/accounts/${acc}/storage/kv/namespaces?per_page=100`);
let espace = (kv.result ?? []).find((n) => n.title === 'elite-emploi-fichiers');
if (!espace) { const c = await appel('kv-creation', `/accounts/${acc}/storage/kv/namespaces`, { method: 'POST', body: JSON.stringify({ title: 'elite-emploi-fichiers' }) }); espace = c.result; }
rapport.kv = espace?.id ?? null;
const r2 = await appel('r2-liste', `/accounts/${acc}/r2/buckets`);
rapport.r2 = (r2.result?.buckets ?? []).map((b) => b.name);
const sub = await appel('sous-domaine', `/accounts/${acc}/workers/subdomain`);
rapport.sousDomaine = sub.result?.subdomain ?? null;

const dossier = mkdtempSync(join(tmpdir(), 'sonde-'));
writeFileSync(join(dossier, 'index.js'), `const RAPPORT = ${JSON.stringify(rapport)};
export default { async fetch(req, env) {
  const t = {};
  try { t.d1 = await env.DB.prepare('select 1 as un').first(); } catch (e) { t.d1 = String(e); }
  try { await env.FICHIERS.put('sonde', 'ok'); t.kv = await env.FICHIERS.get('sonde'); } catch (e) { t.kv = String(e); }
  return Response.json({ RAPPORT, t });
} };`);
const conf = { name: 'elite-emploi-sonde', main: 'index.js', compatibility_date: '2026-10-01', workers_dev: true, preview_urls: false };
if (rapport.d1) conf.d1_databases = [{ binding: 'DB', database_name: 'elite-emploi', database_id: rapport.d1 }];
if (rapport.kv) conf.kv_namespaces = [{ binding: 'FICHIERS', id: rapport.kv }];
writeFileSync(join(dossier, 'wrangler.json'), JSON.stringify(conf));
const r = spawnSync('npx', ['--yes', 'wrangler@4.149.0', 'deploy', '--no-bundle'], { cwd: dossier, encoding: 'utf8', timeout: 240_000, env });
console.log(r.stdout, r.stderr);
process.exit(r.status ?? 1);
