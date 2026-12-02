// Worker Elite Emploi : API (/api/*) sur D1 et KV, puis fichiers du site (React) pour tout le reste.
import { routesAdmin } from './routes-admin'
import { routesCandidat } from './routes-candidat'
import { routesCommunes } from './routes-communs'
import { routesPubliques } from './routes-public'
import { routesRecruteur } from './routes-recruteur'
import { routesStudio } from './routes-studio'
import { automatisationsCandidats, routesTalents } from './routes-talents'
import { routesSourcing } from './routes-sourcing'
import { routesVeille } from './routes-veille'
import { tachesPlanifiees } from './veille'
import { compiler, trouver } from './routeur'
import { Ctx, Env, ErreurHttp, json, utilisateurSession } from './noyau'

const ROUTES = compiler([...routesPubliques, ...routesCandidat, ...routesRecruteur, ...routesStudio, ...routesCommunes, ...routesAdmin, ...routesVeille, ...routesTalents, ...routesSourcing])

const SECURITE: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'strict-transport-security': 'max-age=31536000',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
}

export async function traiterApi(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url)
  if (url.pathname === '/api/sante') {
    let base = 'ok'
    try {
      await env.DB.prepare('SELECT COUNT(*) AS n FROM utilisateurs').first()
    } catch (e) {
      base = `erreur : ${(e as Error).message}`
    }
    // État du robot de veille (sources publiques uniquement : aucune donnée personnelle).
    let veille: unknown = null
    try {
      veille = (
        await env.DB.prepare(
          "SELECT s.id, s.statut, s.derniere_collecte, s.derniere_erreur, c.statut AS dernier_statut, c.nouvelles, c.trouvees, c.erreurs, substr(c.journal, 1, 300) AS journal FROM sources_veille s LEFT JOIN collectes c ON c.id = (SELECT id FROM collectes WHERE source_id = s.id ORDER BY debut DESC LIMIT 1) WHERE s.statut = 'active'",
        ).all()
      ).results
    } catch {}
    return json({ ok: base === 'ok', version: env.VERSION ?? 'locale', base, date: new Date().toISOString(), veille })
  }
  const r = trouver(ROUTES, req.method, url.pathname)
  if (!r) return json({ erreur: 'Adresse inconnue.' }, 404)
  if (r === 'methode') return json({ erreur: 'Méthode non autorisée.' }, 405)
  // Protection CSRF : les écritures doivent venir du site (en-tête ajouté par notre client, refusé en cross-origin sans CORS).
  if (req.method !== 'GET' && req.headers.get('x-elite') !== '1') return json({ erreur: 'Requête refusée.' }, 403)
  try {
    let corpsLu: unknown
    const c: Ctx = {
      env,
      req,
      url,
      params: r.params,
      user: await utilisateurSession(env, req),
      corps: async () => {
        if (corpsLu === undefined) {
          const t = await req.text()
          if (t.length > 200_000) throw new ErreurHttp(413, 'Requête trop volumineuse.')
          try {
            corpsLu = t ? JSON.parse(t) : {}
          } catch {
            throw new ErreurHttp(400, 'Requête invalide.')
          }
          if (typeof corpsLu !== 'object' || corpsLu === null) corpsLu = {}
        }
        return corpsLu
      },
    }
    const res = await r.traitement(c)
    return res instanceof Response ? res : json(res ?? { ok: true })
  } catch (e) {
    if (e instanceof ErreurHttp) return json({ erreur: e.message }, e.statut)
    console.error('Erreur API', req.method, url.pathname, e)
    return json({ erreur: 'Une erreur est survenue. Réessayez dans un instant.' }, 500)
  }
}

// Tâches planifiées (toutes les heures) : expiration, collecte de la source la plus en retard, automatisations.
export async function planifie(env: Env) {
  const r: Record<string, unknown> = {}
  try {
    r.veille = await tachesPlanifiees(env)
  } catch (e) {
    console.error('Veille planifiée', e)
    r.veille = { erreur: (e as Error).message }
  }
  try {
    r.automatisations = await automatisationsCandidats(env)
  } catch (e) {
    console.error('Automatisations', e)
    r.automatisations = { erreur: (e as Error).message }
  }
  return r
}

export default {
  async scheduled(_e: unknown, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }) {
    ctx.waitUntil(planifie(env))
  },
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url)
    // Lien court d'une offre (affiches, QR codes) : /o/EE-2026-0001 → fiche de l'offre.
    const court = /^\/o\/([A-Za-z0-9-]{3,40})\/?$/.exec(url.pathname)
    if (court) return Response.redirect(`${url.origin}/offres/${court[1].toUpperCase()}`, 302)
    const res = url.pathname.startsWith('/api/') ? await traiterApi(req, env) : env.ASSETS ? await env.ASSETS.fetch(req) : new Response('Introuvable', { status: 404 })
    const h = new Headers(res.headers)
    for (const [k, v] of Object.entries(SECURITE)) if (!h.has(k)) h.set(k, v)
    if (url.pathname.startsWith('/api/fichiers/')) h.set('x-frame-options', 'SAMEORIGIN')
    if (!url.pathname.startsWith('/api/') && (h.get('content-type') ?? '').includes('text/html')) {
      h.set(
        'content-security-policy',
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
      )
    }
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h })
  },
}
