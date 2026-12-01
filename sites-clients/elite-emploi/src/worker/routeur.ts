// Routeur minimal : [méthode, chemin avec :paramètres, traitement]. Un traitement renvoie une Response ou un objet JSON.
import type { Ctx } from './noyau'

export type Traitement = (c: Ctx) => Promise<unknown>
export type Route = [string, string, Traitement]

interface RouteCompilee {
  methode: string
  motif: RegExp
  noms: string[]
  traitement: Traitement
}

export function compiler(routes: Route[]): RouteCompilee[] {
  return routes.map(([methode, chemin, traitement]) => {
    const noms: string[] = []
    const motif = new RegExp(
      '^' +
        chemin.replace(/\//g, '\\/').replace(/:([a-zA-Z]+)/g, (_, n) => {
          noms.push(n)
          return '([^/]+)'
        }) +
        '\\/?$',
    )
    return { methode, motif, noms, traitement }
  })
}

export function trouver(routes: RouteCompilee[], methode: string, chemin: string) {
  let cheminConnu = false
  for (const r of routes) {
    const m = r.motif.exec(chemin)
    if (!m) continue
    cheminConnu = true
    if (r.methode !== methode) continue
    const params: Record<string, string> = {}
    r.noms.forEach((n, i) => (params[n] = decodeURIComponent(m[i + 1])))
    return { traitement: r.traitement, params }
  }
  return cheminConnu ? 'methode' : null
}
