// Veille emploi : collecte polie et autorisée d'offres publiques (RSS, données structurées JobPosting, listes de liens,
// API ReliefWeb), normalisation, déduplication, expiration, journal. Aucune donnée inventée : un champ absent reste vide.
// Règles : robots.txt respecté, en-tête User-Agent identifiable, aucune protection contournée, extraits courts + lien d'origine.
import { Env, exec, journaliser, lireJson, maintenant, notifier, tous, uid, un } from './noyau'
import { METIERS } from '../commun/referentiels'

export const AGENT = 'EliteEmploiVeille/1.0 (+https://emploi.agence-elite.fr/legal/veille)'
export const VILLES_PRIORITAIRES = ['Brazzaville', 'Pointe-Noire', 'Dolisie', 'Ouesso', 'Nkayi', 'Oyo', 'Sibiti', 'Owando', 'Impfondo', 'Madingou', 'Kinkala', 'Djambala', 'Ewo', 'Mossendjo', 'Gamboma']
const RESUME_MAX = 420

export interface OffreBrute {
  url: string
  titre: string
  entreprise?: string | null
  ville?: string | null
  pays?: string | null
  secteur?: string | null
  description?: string | null
  contrat?: string | null
  experience?: string | null
  formation?: string | null
  publiee_le?: string | null
  date_limite?: string | null
  salaire?: string | null
  teletravail?: string | null
  /** Résumé rédigé par Elite Emploi à partir des champs de l'annonce (jamais le texte d'origine recopié). */
  resume?: string | null
}

// ---------- Texte ----------
const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', icirc: 'î', iuml: 'ï', euml: 'ë', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»', deg: '°', Eacute: 'É' }
export function decoder(t: string) {
  return t
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITES[n] ?? m)
}
export function sansHtml(t: string | null | undefined) {
  if (!t) return ''
  return decoder(decoder(String(t)))
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()
}
export const normaliser = (t: string | null | undefined) =>
  (t ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const MOTS_VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'et', 'en', 'pour', 'a', 'au', 'aux', 'h', 'f', 'hf', 'fh', 'recrute', 'recrutement', 'offre', 'emploi', 'poste', 'cherche', 'recherche'])
export const motsCles = (t: string) => new Set(normaliser(t).split(' ').filter((m) => m.length > 1 && !MOTS_VIDES.has(m)))
export function similarite(a: string, b: string) {
  const x = motsCles(a)
  const y = motsCles(b)
  if (!x.size || !y.size) return 0
  let c = 0
  for (const m of x) if (y.has(m)) c++
  return c / (x.size + y.size - c)
}
export async function empreinteOffre(o: { titre: string; entreprise?: string | null; ville?: string | null }) {
  const cle = [[...motsCles(o.titre)].sort().join(' '), normaliser(o.entreprise), normaliser(o.ville)].join('|')
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cle))
  return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Résumé original et court : premières phrases utiles, coupé proprement (jamais la totalité de l'annonce).
export function resumer(t: string | null | undefined) {
  const s = sansHtml(t).replace(/\n+/g, ' ').trim()
  if (s.length <= RESUME_MAX) return s || null
  const coupe = s.slice(0, RESUME_MAX)
  const fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf(' '))
  return coupe.slice(0, fin > 200 ? fin + 1 : RESUME_MAX).trim() + '…'
}

const CONTRATS: [RegExp, string][] = [
  [/\bcdi\b|dur[ée]e ind[ée]termin[ée]e|permanent/i, 'cdi'],
  [/\bcdd\b|dur[ée]e d[ée]termin[ée]e|fixed[- ]term|temporary/i, 'cdd'],
  [/\bstage\b|stagiaire|internship|\bintern\b/i, 'stage'],
  [/alternance|apprentissage/i, 'alternance'],
  [/int[ée]rim/i, 'interim'],
  [/consultan(t|cy)|consultance|prestataire/i, 'consultant'],
  [/freelance|ind[ée]pendant/i, 'freelance'],
]
export function detecterContrat(t: string) {
  for (const [r, c] of CONTRATS) if (r.test(t)) return c
  return null
}
export function detecterVille(t: string) {
  const n = normaliser(t)
  for (const v of VILLES_PRIORITAIRES) if (new RegExp(`\\b${normaliser(v)}\\b`).test(n)) return v
  return null
}
const MOIS: Record<string, number> = { janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12, january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 }
export function dateIso(v: unknown): string | null {
  if (!v) return null
  const s = String(v).trim()
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  m = /(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/i.exec(s)
  if (m && MOIS[normaliser(m[2])]) return `${m[3]}-${String(MOIS[normaliser(m[2])]).padStart(2, '0')}-${m[1].padStart(2, '0')}`
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
}
export function detecterDateLimite(t: string) {
  const m = /(date limite|d[ée]lai|avant le|au plus tard le|closing date|deadline)[^0-9a-z]{0,20}([^\n]{0,40})/i.exec(t)
  return m ? dateIso(m[2]) : null
}
const MOTS_METIERS: [RegExp, string][] = [
  [/comptab|financ|audit|tr[ée]sor|fiscal|account/i, 'Comptabilité et finance'],
  [/secr[ée]tai|assistant(e)? de direction|accueil|administrati/i, 'Administration et secrétariat'],
  [/commercia|vente|vendeu|sales|business develop/i, 'Commercial et vente'],
  [/marketing|communication|community/i, 'Marketing et communication'],
  [/informati|d[ée]veloppeu|r[ée]seau|syst[eè]me|data|digital|software|it\b/i, 'Informatique et digital'],
  [/ressources humaines|\brh\b|recrut|paie|human resources/i, 'Ressources humaines'],
  [/logisti|transport|chauffeur|magasin|supply|entrep[oô]t/i, 'Logistique et transport'],
  [/maintenance|m[ée]cani|[ée]lectri|technicien|industri|soud|instrument/i, 'Industrie et maintenance'],
  [/p[ée]trol|offshore|oil|gas|forage|drilling/i, 'Pétrole, gaz et offshore'],
  [/btp|g[ée]nie civil|chantier|construction|ma[cç]on/i, 'BTP et construction'],
  [/\bhse\b|qhse|s[ée]curit[ée]|environnement|safety/i, 'Hygiène, sécurité, environnement'],
]
export function detecterMetier(t: string) {
  for (const [r, m] of MOTS_METIERS) if (r.test(t) && METIERS.includes(m)) return m
  return null
}

// ---------- Réseau poli : robots.txt, User-Agent, délai, nouvelles tentatives ----------
const robotsCache = new Map<string, { interdits: string[]; autorises: string[] }>()
export function reglesRobots(txt: string) {
  const interdits: string[] = []
  const autorises: string[] = []
  let concerne = false
  let groupeOuvert = false
  for (const brute of txt.split(/\r?\n/)) {
    const l = brute.replace(/#.*/, '').trim()
    if (!l) continue
    const [cle, ...reste] = l.split(':')
    const v = reste.join(':').trim()
    const k = cle.trim().toLowerCase()
    if (k === 'user-agent') {
      if (!groupeOuvert) concerne = false
      groupeOuvert = true
      if (v === '*' || /eliteemploi/i.test(v)) concerne = true
    } else {
      groupeOuvert = false
      if (!concerne) continue
      if (k === 'disallow' && v) interdits.push(v)
      if (k === 'allow' && v) autorises.push(v)
    }
  }
  return { interdits, autorises }
}
export function cheminAutorise(regles: { interdits: string[]; autorises: string[] }, chemin: string) {
  const correspond = (motif: string) => {
    const r = new RegExp('^' + motif.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'))
    return r.test(chemin)
  }
  const i = Math.max(-1, ...regles.interdits.filter(correspond).map((m) => m.length))
  const a = Math.max(-1, ...regles.autorises.filter(correspond).map((m) => m.length))
  return i < 0 || a >= i
}
async function robotsAutorise(url: URL) {
  let r = robotsCache.get(url.origin)
  if (!r) {
    try {
      const res = await fetch(`${url.origin}/robots.txt`, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(10_000) })
      r = res.ok ? reglesRobots(await res.text()) : { interdits: [], autorises: [] }
    } catch {
      r = { interdits: [], autorises: [] }
    }
    robotsCache.set(url.origin, r)
  }
  return cheminAutorise(r, url.pathname + url.search)
}
export async function recuperer(adresse: string, budget: { reste: number }, type: 'texte' | 'json' = 'texte'): Promise<any> {
  const url = new URL(adresse)
  if (!/^https?:$/.test(url.protocol)) throw new Error('Adresse non autorisée.')
  if (!(await robotsAutorise(url))) throw new Error(`Interdit par robots.txt : ${url.pathname}`)
  let derniere: unknown
  for (let essai = 0; essai < 3; essai++) {
    if (budget.reste-- <= 0) throw new Error('Limite de requêtes atteinte pour cette collecte.')
    try {
      const res = await fetch(url.toString(), { headers: { 'user-agent': AGENT, accept: type === 'json' ? 'application/json' : 'text/html,application/xml,application/rss+xml;q=0.9,*/*;q=0.8', 'accept-language': 'fr,en;q=0.7' }, signal: AbortSignal.timeout(20_000), redirect: 'follow' })
      if (res.status === 403 || res.status === 401) throw Object.assign(new Error(`Accès refusé par le site (${res.status}).`), { definitif: true })
      if (res.status === 404) throw Object.assign(new Error('Page introuvable (404).'), { definitif: true })
      if (!res.ok) throw new Error(`Réponse ${res.status}`)
      return type === 'json' ? await res.json() : (await res.text()).slice(0, 2_000_000)
    } catch (e: any) {
      derniere = e
      if (e?.definitif) break
      await new Promise((r) => setTimeout(r, 800 * (essai + 1)))
    }
  }
  throw derniere instanceof Error ? derniere : new Error(String(derniere))
}

// ---------- Extracteurs ----------
export function lireRss(xml: string, base: string): OffreBrute[] {
  const items = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0])
  const champ = (it: string, ...noms: string[]) => {
    for (const n of noms) {
      const m = new RegExp(`<${n}\\b[^>]*>([\\s\\S]*?)<\\/${n}>`, 'i').exec(it)
      if (m) return decoder(m[1]).trim()
    }
    return null
  }
  return items
    .map((it) => {
      let lien = champ(it, 'link', 'guid')
      if (!lien) lien = /<link[^>]*href="([^"]+)"/i.exec(it)?.[1] ?? null
      const titre = sansHtml(champ(it, 'title'))
      if (!lien || !titre) return null
      return { url: new URL(sansHtml(lien), base).toString(), titre, description: champ(it, 'description', 'summary', 'content:encoded', 'content'), publiee_le: dateIso(champ(it, 'pubDate', 'published', 'updated', 'dc:date')), entreprise: sansHtml(champ(it, 'author', 'dc:creator')) || null }
    })
    .filter(Boolean) as OffreBrute[]
}

export function lireJsonLd(html: string, url: string): OffreBrute[] {
  const res: OffreBrute[] = []
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let d: any
    try {
      d = JSON.parse(m[1].trim())
    } catch {
      continue
    }
    const pile = Array.isArray(d) ? [...d] : [d]
    while (pile.length) {
      const o = pile.shift()
      if (!o || typeof o !== 'object') continue
      if (Array.isArray(o['@graph'])) pile.push(...o['@graph'])
      const types = ([] as string[]).concat(o['@type'] ?? [])
      if (!types.includes('JobPosting')) continue
      const lieu = [].concat(o.jobLocation ?? [])[0] as any
      const adresse = lieu?.address ?? {}
      const salaire = o.baseSalary?.value
      res.push({
        url: o.url ? new URL(o.url, url).toString() : url,
        titre: sansHtml(o.title ?? o.name),
        entreprise: sansHtml(o.hiringOrganization?.name ?? (typeof o.hiringOrganization === 'string' ? o.hiringOrganization : '')) || null,
        ville: sansHtml(adresse.addressLocality) || null,
        pays: adresse.addressCountry?.name ?? adresse.addressCountry ?? null,
        secteur: sansHtml(o.industry) || null,
        description: o.description ?? null,
        contrat: [].concat(o.employmentType ?? []).join(' ') || null,
        experience: sansHtml(typeof o.experienceRequirements === 'string' ? o.experienceRequirements : o.experienceRequirements?.monthsOfExperience ? `${Math.round(o.experienceRequirements.monthsOfExperience / 12)} an(s)` : '') || null,
        formation: sansHtml(typeof o.educationRequirements === 'string' ? o.educationRequirements : o.educationRequirements?.credentialCategory ?? '') || null,
        publiee_le: dateIso(o.datePosted),
        date_limite: dateIso(o.validThrough),
        salaire: salaire ? `${salaire.minValue ?? salaire.value ?? ''}${salaire.maxValue ? ' – ' + salaire.maxValue : ''} ${o.baseSalary?.currency ?? ''}`.trim() : null,
        teletravail: o.jobLocationType === 'TELECOMMUTE' ? 'total' : null,
      })
    }
  }
  return res.filter((o) => o.titre)
}

export function lireMeta(html: string, url: string): OffreBrute | null {
  const meta = (nom: string) => decoder(new RegExp(`<meta[^>]+(?:property|name)=["']${nom}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html)?.[1] ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${nom}["']`, 'i').exec(html)?.[1] ?? '')
  const h1 = sansHtml(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1])
  const titre = h1 || sansHtml(meta('og:title')) || sansHtml(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1])
  if (!titre) return null
  const corps = sansHtml(/<(main|article)\b[\s\S]*?<\/\1>/i.exec(html)?.[0] ?? '')
  return { url, titre: titre.slice(0, 200), description: meta('og:description') || meta('description') || corps.slice(0, 1500) || null, date_limite: detecterDateLimite(corps) }
}

// Fiche d'annonce structurée en « libellé : valeur » (cas de l'ACPE) : on relève les champs utiles et on rédige
// notre propre résumé court ; le texte complet reste sur l'annonce d'origine, vers laquelle pointe toujours le lien.
const LIBELLES_CONTRAT: Record<string, string> = { cdi: 'CDI', cdd: 'CDD', stage: 'Stage', alternance: 'Alternance', interim: 'Intérim', consultant: 'Mission de conseil', freelance: 'Mission indépendante' }
function premiereLettre(t: string) {
  const x = t.trim()
  if (x && x === x.toUpperCase()) return x.charAt(0) + x.slice(1).toLowerCase()
  return x.charAt(0).toUpperCase() + x.slice(1)
}
export function lireFiche(html: string, url: string, nomSource = 'le site d’origine'): OffreBrute | null {
  const h1 = sansHtml(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1])
  if (!h1) return null
  const titre = premiereLettre(h1).slice(0, 200)
  const apres = (libelle: string) => sansHtml(new RegExp(`${libelle}\\s*</[^>]+>\\s*(?:<[^>]+>\\s*)*([^<]{2,80})<`, 'i').exec(html)?.[1])
  const debut = html.search(/offre-consultation__main|job-single|<main\b|<article\b/i)
  const corps = sansHtml(debut >= 0 ? html.slice(debut, debut + 20_000) : html)
  const champ = (libelle: string) => {
    const v = new RegExp(`${libelle}\\s*:\\s*([^\\n]{2,90})`, 'i').exec(corps)?.[1]?.trim()
    // Les champs laissés au modèle de l'annonce (« [Ville] », « [Nom de l'entreprise] »…) sont ignorés.
    return v && !/^(si applicable|n\/?a|-)$/i.test(v) && !/^\[[^\]]*\]?$/.test(v) && !/^\[/.test(v) ? v.replace(/,?\s*si applicable$/i, '').trim() : null
  }
  const contratTexte = apres('Type de contrat') || champ('Type de contrat')
  const limite = dateIso(apres('Date limite')) ?? detecterDateLimite(corps)
  const entreprise = champ('Entreprise') || champ('Employeur') || champ('Structure')
  const lieu = champ('Lieu') || champ('Localisation')
  const ville = (lieu && detecterVille(lieu)) || (lieu ? premiereLettre(lieu.split(/[,(/]/)[0]).slice(0, 60) : null) || detecterVille(corps)
  const salaire = champ('Rémunération') || champ('Salaire')
  const contrat = detecterContrat(`${contratTexte ?? ''} ${titre}`)
  const morceaux = [
    `${titre}${contrat ? ` (${LIBELLES_CONTRAT[contrat] ?? contrat})` : contratTexte ? ` (${contratTexte})` : ''}${ville ? ` à ${ville}` : ' au Congo'}${entreprise ? `, pour ${entreprise}` : ''}.`,
    salaire && /\d/.test(salaire) ? `Rémunération indiquée : ${salaire.replace(/\s+/g, ' ')}.` : '',
    limite ? `Candidatures jusqu’au ${limite.split('-').reverse().join('/')}.` : '',
    `Annonce publiée par ${nomSource} : consultez l’annonce d’origine pour le détail du poste et pour postuler.`,
  ]
  return { url, titre, entreprise: entreprise?.slice(0, 160) ?? null, ville, pays: 'CG', description: corps.slice(0, 4000), contrat: contratTexte, date_limite: limite, salaire: salaire?.slice(0, 80) ?? null, resume: morceaux.filter(Boolean).join(' ') }
}

export function liensCorrespondants(html: string, base: string, motif: string, max: number) {
  const r = new RegExp(motif)
  const vus = new Set<string>()
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)) {
    try {
      const u = new URL(decoder(m[1]), base)
      if (u.origin !== new URL(base).origin) continue
      if (r.test(u.pathname + u.search)) vus.add(u.toString())
    } catch {}
    if (vus.size >= max) break
  }
  return [...vus]
}

// ---------- Collecte d'une source ----------
export interface Bilan {
  trouvees: number
  nouvelles: number
  mises_a_jour: number
  doublons: number
  erreurs: number
  journal: string[]
}

async function extraire(env: Env, s: any, budget: { reste: number }, bilan: Bilan): Promise<OffreBrute[]> {
  const conf = lireJson<any>(s.config, {})
  if (s.methode === 'rss') return lireRss(await recuperer(s.url, budget), s.url)
  if (s.methode === 'jsonld') return lireJsonLd(await recuperer(s.url, budget), s.url)
  if (s.methode === 'api_reliefweb') {
    const appname = conf.appname || (env as any).RELIEFWEB_APPNAME
    if (!appname) throw new Error('ReliefWeb demande un nom d’application approuvé (champ « appname » de la source).')
    const pays = (conf.pays_iso3 ?? 'COG').toUpperCase()
    const url = `https://api.reliefweb.int/v2/jobs?appname=${encodeURIComponent(appname)}&profile=full&limit=${Math.min(100, conf.max ?? 50)}&sort[]=date.created:desc&filter[field]=country.iso3&filter[value]=${pays}`
    const d = await recuperer(url, budget, 'json')
    return (d?.data ?? []).map((j: any) => {
      const f = j.fields ?? {}
      return {
        url: f.url_alias || f.url || `https://reliefweb.int/job/${j.id}`,
        titre: f.title,
        entreprise: f.source?.[0]?.name ?? null,
        ville: f.city?.[0]?.name ?? null,
        pays: f.country?.[0]?.iso3 === 'COG' ? 'CG' : (f.country?.[0]?.name ?? null),
        description: f.body ?? null,
        contrat: f.type?.[0]?.name ?? null,
        experience: f.experience?.[0]?.name ?? null,
        publiee_le: dateIso(f.date?.created),
        date_limite: dateIso(f.date?.closing),
        secteur: f.career_categories?.[0]?.name ?? null,
      } as OffreBrute
    })
  }
  // « liens » : page de liste → liens d'annonces (motif configuré) → chaque annonce (données structurées sinon méta).
  const motif = conf.motif_liens
  if (!motif) throw new Error('Méthode « liens » : le motif des liens d’annonces n’est pas configuré.')
  // Pages de liste : la première, puis ?page=2… si la source est paginée (les annonces déjà connues ne coûtent rien).
  const nbPages = Math.max(1, Math.min(Number(conf.pages) || 1, 15))
  const maxLiens = Math.min(Number(conf.max) || 25, nbPages > 1 ? 200 : 40)
  const liens: string[] = []
  for (let p = 1; p <= nbPages && liens.length < maxLiens; p++) {
    const u = new URL(s.url)
    if (p > 1) u.searchParams.set(conf.parametre_page || 'page', String(p))
    let liste: string
    try {
      liste = await recuperer(u.toString(), budget)
    } catch (e) {
      if (p === 1) throw e
      bilan.journal.push(`Page ${p} : ${(e as Error).message}`)
      break
    }
    for (const l of liensCorrespondants(liste, s.url, motif, maxLiens)) if (!liens.includes(l) && liens.length < maxLiens) liens.push(l)
  }
  // D1 limite le nombre de paramètres par requête (100) : on vérifie les adresses connues par paquets de 50.
  const connues = new Set<string>()
  for (let i = 0; i < liens.length; i += 50) {
    const paquet = liens.slice(i, i + 50)
    for (const x of await tous<{ url_origine: string }>(env, `SELECT url_origine FROM offres_externes WHERE url_origine IN (${paquet.map(() => '?').join(',')})`, ...paquet)) connues.add(x.url_origine)
  }
  const res: OffreBrute[] = []
  for (const l of liens) {
    if (connues.has(l) && !conf.relire) {
      res.push({ url: l, titre: '' })
      continue
    }
    if (budget.reste <= 2) {
      bilan.journal.push('Budget de requêtes atteint : la suite sera lue à la prochaine collecte.')
      break
    }
    try {
      const html = await recuperer(l, budget)
      const ld = conf.analyse === 'fiche' ? [] : lireJsonLd(html, l)
      const o = conf.analyse === 'fiche' ? lireFiche(html, l, conf.nom_court || s.nom) : (ld[0] ?? lireMeta(html, l))
      if (o) res.push({ ...o, url: l })
    } catch (e: any) {
      bilan.erreurs++
      bilan.journal.push(`${l} : ${e.message}`)
    }
  }
  return res
}

export async function enregistrerOffre(env: Env, s: any, o: OffreBrute, bilan: Bilan) {
  const t = maintenant()
  // Annonce déjà connue (même adresse) : simple mise à jour de la date de dernière détection.
  const meme = await un<any>(env, 'SELECT id, statut FROM offres_externes WHERE url_origine = ?', o.url)
  if (meme) {
    await exec(env, 'UPDATE offres_externes SET vue_le = ? WHERE id = ?', t, meme.id)
    if (o.titre && o.date_limite) await exec(env, 'UPDATE offres_externes SET date_limite = COALESCE(date_limite, ?), maj_le = ? WHERE id = ?', o.date_limite, t, meme.id)
    bilan.mises_a_jour++
    return
  }
  if (!o.titre) return
  const texteComplet = sansHtml(`${o.titre}\n${o.description ?? ''}`)
  const ville = o.ville || detecterVille(texteComplet)
  const paysTexte = normaliser(o.pays)
  const pays = !o.pays ? s.pays : /^(cg|cog|congo|republic of the congo|republique du congo)$/.test(paysTexte) ? 'CG' : o.pays.length === 2 ? o.pays.toUpperCase() : s.pays
  const entreprise = o.entreprise?.slice(0, 160) || null
  const emp = await empreinteOffre({ titre: o.titre, entreprise, ville })
  // Doublon : même empreinte, ou titre très proche dans la même entreprise et la même ville (sur 60 jours).
  let original = await un<any>(env, "SELECT id, sources_vues FROM offres_externes WHERE empreinte = ? AND doublon_de IS NULL AND detectee_le > strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-60 days')", emp)
  if (!original && entreprise) {
    const proches = await tous<any>(env, "SELECT id, titre, sources_vues FROM offres_externes WHERE doublon_de IS NULL AND lower(entreprise) = lower(?) AND COALESCE(ville,'') = COALESCE(?,'') AND detectee_le > strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-60 days') LIMIT 50", entreprise, ville)
    original = proches.find((p) => similarite(p.titre, o.titre) >= 0.75) ?? null
  }
  if (original) {
    const vues = new Set(lireJson<string[]>(original.sources_vues, []))
    vues.add(o.url)
    await exec(env, 'UPDATE offres_externes SET sources_vues = ?, vue_le = ? WHERE id = ?', JSON.stringify([...vues].slice(0, 20)), t, original.id)
    bilan.doublons++
    return
  }
  const competences = (lireJson<string[]>((env as any).__competences ?? '[]', [])).filter((c) => new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(texteComplet)).slice(0, 12)
  const limite = o.date_limite ?? detecterDateLimite(texteComplet)
  // Une annonce déjà échue est gardée pour mémoire (le robot ne la relit pas) mais n'est jamais publiée.
  const echue = !!limite && limite < new Date().toISOString().slice(0, 10)
  const statut = echue ? 'expiree' : s.publication_auto ? 'publiee' : 'detectee'
  const id = uid()
  await exec(
    env,
    `INSERT INTO offres_externes (id, source_id, url_origine, empreinte, titre, entreprise, ville, pays, secteur, metier, resume, contrat, experience, formation, competences, publiee_le, date_limite, salaire, teletravail, detectee_le, vue_le, maj_le, statut, mode_candidature, sources_vues)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    id,
    s.id,
    o.url,
    emp,
    o.titre.slice(0, 200),
    entreprise,
    ville,
    pays,
    o.secteur?.slice(0, 120) ?? null,
    detecterMetier(texteComplet),
    o.resume?.slice(0, 600) || resumer(o.description),
    detecterContrat(`${o.contrat ?? ''} ${o.titre}`) ?? (o.contrat ? null : detecterContrat(texteComplet)),
    o.experience?.slice(0, 120) ?? null,
    o.formation?.slice(0, 160) ?? null,
    JSON.stringify(competences),
    o.publiee_le ?? null,
    limite,
    o.salaire?.slice(0, 80) ?? null,
    o.teletravail ?? null,
    t,
    t,
    t,
    statut,
    'externe',
    JSON.stringify([o.url]),
  )
  await exec(env, 'INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)', uid(), id, statut === 'publiee' ? 'detectee_publiee' : statut === 'expiree' ? 'detectee_echue' : 'detectee', null, s.nom, t)
  bilan.nouvelles++
}

export async function collecterSource(env: Env, sourceId: string, declencheur: 'planifie' | 'manuel', acteur: string | null = null) {
  const t = maintenant()
  // Verrou : une seule collecte à la fois par source (un verrou de plus de 15 minutes est considéré comme perdu).
  const pris = await env.DB.prepare("UPDATE sources_veille SET verrou = ? WHERE id = ? AND (verrou IS NULL OR verrou < strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-15 minutes'))").bind(t, sourceId).run()
  if (!pris.meta.changes) return { deja: true }
  const s = await un<any>(env, 'SELECT * FROM sources_veille WHERE id = ?', sourceId)
  const cid = uid()
  await exec(env, 'INSERT INTO collectes (id, source_id, declencheur, debut) VALUES (?,?,?,?)', cid, sourceId, declencheur, t)
  const bilan: Bilan = { trouvees: 0, nouvelles: 0, mises_a_jour: 0, doublons: 0, erreurs: 0, journal: [] }
  let statut: 'reussie' | 'partielle' | 'echec' = 'reussie'
  try {
    ;(env as any).__competences = JSON.stringify(await competencesConnues(env))
    const offres = await extraire(env, s, { reste: declencheur === 'manuel' ? 45 : 40 }, bilan)
    bilan.trouvees = offres.length
    for (const o of offres) {
      try {
        await enregistrerOffre(env, s, o, bilan)
      } catch (e: any) {
        bilan.erreurs++
        bilan.journal.push(`${o.url} : ${e.message}`)
      }
    }
    if (bilan.erreurs) statut = 'partielle'
    bilan.journal.unshift(`${bilan.trouvees} annonce(s) lue(s), ${bilan.nouvelles} nouvelle(s), ${bilan.doublons} doublon(s), ${bilan.mises_a_jour} déjà connue(s).`)
  } catch (e: any) {
    statut = 'echec'
    bilan.erreurs++
    bilan.journal.unshift(`Échec : ${e.message}`)
  }
  const fin = maintenant()
  await exec(env, 'UPDATE collectes SET fin = ?, statut = ?, trouvees = ?, nouvelles = ?, mises_a_jour = ?, doublons = ?, erreurs = ?, journal = ? WHERE id = ?', fin, statut, bilan.trouvees, bilan.nouvelles, bilan.mises_a_jour, bilan.doublons, bilan.erreurs, JSON.stringify(bilan.journal.slice(0, 60)), cid)
  await exec(
    env,
    `UPDATE sources_veille SET verrou = NULL, derniere_collecte = ?, derniere_reussite = CASE WHEN ? != 'echec' THEN ? ELSE derniere_reussite END,
       nb_offres = (SELECT COUNT(*) FROM offres_externes WHERE source_id = ?), nb_nouveautes = ?, nb_doublons = nb_doublons + ?, nb_erreurs = nb_erreurs + ?,
       derniere_erreur = CASE WHEN ? = 'echec' THEN ? ELSE derniere_erreur END, maj_le = ? WHERE id = ?`,
    fin,
    statut,
    fin,
    sourceId,
    bilan.nouvelles,
    bilan.doublons,
    bilan.erreurs,
    statut,
    bilan.journal[0] ?? null,
    fin,
    sourceId,
  )
  await journaliser(env, acteur, `veille.collecte_${statut}`, 'source', sourceId, { nouvelles: bilan.nouvelles, doublons: bilan.doublons, erreurs: bilan.erreurs })
  if (statut === 'echec' && (await parametre(env, 'auto_alerte_collecte')) !== 'false') {
    await notifier(env, (await tous<{ id: string }>(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id), 'veille', `Collecte en échec : ${s.nom}`, bilan.journal[0], '/admin/veille')
  }
  if (bilan.nouvelles && s.publication_auto === 0 && (await parametre(env, 'auto_notifier_admin_offre')) !== 'false') {
    await notifier(env, (await tous<{ id: string }>(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id), 'veille', `${bilan.nouvelles} nouvelle(s) offre(s) externe(s) à vérifier`, s.nom, '/admin/veille?onglet=offres')
  }
  return { collecte: cid, statut, ...bilan }
}

export async function parametre(env: Env, cle: string) {
  return (await un<{ valeur: string }>(env, 'SELECT valeur FROM parametres WHERE cle = ?', cle))?.valeur ?? null
}
async function competencesConnues(env: Env) {
  const lignes = await tous<{ competences: string }>(env, "SELECT competences FROM offres WHERE statut = 'publiee' UNION ALL SELECT competences FROM profils_candidats WHERE competences != '[]' LIMIT 400")
  const set = new Set<string>()
  for (const l of lignes) for (const c of lireJson<string[]>(l.competences, [])) if (c.length > 2) set.add(c)
  for (const c of ['Excel', 'Word', 'SAP', 'Sage', 'SYSCOHADA', 'Anglais', 'Français', 'Permis B', 'AutoCAD', 'Python', 'SQL', 'HSE', 'Management', 'Comptabilité', 'Gestion de projet']) set.add(c)
  return [...set].slice(0, 300)
}

// ---------- Tâches planifiées (cron) ----------
export async function tachesPlanifiees(env: Env) {
  const t = maintenant()
  // 1. Expiration : date limite passée, ou annonce plus vue depuis 30 jours sur sa source.
  if ((await parametre(env, 'auto_expirer_offres')) !== 'false') {
    const expirees = await tous<{ id: string }>(env, "SELECT id FROM offres_externes WHERE statut IN ('detectee','verification','validee','publiee') AND ((date_limite IS NOT NULL AND date_limite < date('now')) OR (source_id != 'src-manuelle' AND vue_le < strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-30 days')))")
    for (const e of expirees) {
      await exec(env, "UPDATE offres_externes SET statut = 'expiree', maj_le = ? WHERE id = ?", t, e.id)
      await exec(env, 'INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)', uid(), e.id, 'expiree', null, 'Clôture automatique', t)
    }
    await exec(env, "UPDATE offres SET statut = 'fermee', maj_le = ? WHERE statut = 'publiee' AND expire_le IS NOT NULL AND expire_le < date('now')", t)
  }
  // 2. Collecte : la source active la plus en retard (une par passage pour rester dans les limites du Worker).
  const due = await un<any>(env, "SELECT id FROM sources_veille WHERE statut = 'active' AND (derniere_collecte IS NULL OR derniere_collecte < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-' || frequence_heures || ' hours')) ORDER BY COALESCE(derniere_collecte, '') LIMIT 1")
  const resultat = due ? await collecterSource(env, due.id, 'planifie') : null
  return { collecte: resultat && 'statut' in resultat ? resultat.statut : resultat ? 'deja_en_cours' : null }
}
