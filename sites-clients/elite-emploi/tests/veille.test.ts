// Veille emploi, offres externes, Talent Pool (consentement), Elite Match et dossiers : tests sur un faux site
// d'annonces servi localement (aucune requête réseau réelle, données inventées préfixées « Démo »).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { evaluer, POIDS_DEFAUT } from '../src/worker/match'
import { cheminAutorise, detecterVille, lireFiche, lireJsonLd, lireRss, reglesRobots, similarite } from '../src/worker/veille'
import { planifie } from '../src/worker/index'
import { Client, admin, candidat, deposerCv, nouvelEnv } from './outils'

const annonce = (id: number, titre: string, ville = 'Pointe-Noire') => `<!doctype html><html><head><title>${titre}</title>
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'JobPosting',
  title: titre,
  description: `<p>Démo Pétrole recrute un ${titre} à ${ville}. Compétences : soudure, sécurité, lecture de plans. 3 ans d’expérience.</p>`,
  hiringOrganization: { '@type': 'Organization', name: 'Démo Pétrole' },
  jobLocation: { '@type': 'Place', address: { addressLocality: ville, addressCountry: 'CG' } },
  employmentType: 'FULL_TIME',
  datePosted: '2026-11-28',
  validThrough: '2027-01-15',
  url: `https://annonces.demo.test/emploi/job-${id}`,
})}</script></head><body>${titre}</body></html>`

let robots = 'User-agent: *\nDisallow: /prive/\n'
let pages: Record<string, string> = {}
const appels: string[] = []

beforeEach(() => {
  appels.length = 0
  robots = 'User-agent: *\nDisallow: /prive/\n'
  pages = {
    '/emploi': `<a href="/emploi/job-1">Soudeur</a> <a href="/emploi/job-2">Technicien</a> <a href="/prive/job-3">Caché</a> <a href="/contact">Contact</a>`,
    '/emploi/job-1': annonce(1, 'Soudeur qualifié'),
    '/emploi/job-2': annonce(2, 'Technicien de maintenance', 'Brazzaville'),
  }
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const u = new URL(String(input))
    appels.push(u.pathname)
    if (u.pathname === '/robots.txt') return new Response(robots, { status: 200 })
    const p = pages[u.pathname]
    return p ? new Response(p, { status: 200, headers: { 'content-type': 'text/html' } }) : new Response('introuvable', { status: 404 })
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('Outils de veille', () => {
  it('lit robots.txt et respecte les interdictions', () => {
    const r = reglesRobots('User-agent: Autre\nDisallow: /\n\nUser-agent: *\nDisallow: /prive/\nAllow: /prive/public')
    expect(cheminAutorise(r, '/emploi')).toBe(true)
    expect(cheminAutorise(r, '/prive/x')).toBe(false)
    expect(cheminAutorise(r, '/prive/public')).toBe(true)
  })
  it('lit un flux RSS et les données structurées JobPosting', () => {
    const rss = lireRss('<rss><channel><item><title>Comptable H/F</title><link>https://x.test/o/1</link><description>Poste à Dolisie</description><pubDate>Mon, 30 Nov 2026 08:00:00 GMT</pubDate></item></channel></rss>', 'https://x.test/')
    expect(rss[0]).toMatchObject({ titre: 'Comptable H/F', url: 'https://x.test/o/1' })
    const ld = lireJsonLd(annonce(9, 'Électricien'), 'https://annonces.demo.test/emploi/job-9')
    expect(ld[0]).toMatchObject({ titre: 'Électricien', entreprise: 'Démo Pétrole', ville: 'Pointe-Noire' })
  })
  it('reconnaît les villes et les titres proches', () => {
    expect(detecterVille('Poste basé à Ouesso (Sangha)')).toBe('Ouesso')
    expect(similarite('Technicien de maintenance', 'Technicien maintenance H/F')).toBeGreaterThan(0.6)
  })
  it('explique le score Elite Match critère par critère', () => {
    const r = evaluer(
      { titre: 'Soudeur', competences: '["Soudure","Sécurité"]', experience_annees: 4, ville: 'Pointe-Noire', pays: 'CG', tests: [] },
      { titre: 'Soudeur qualifié', competences: ['Soudure', 'Sécurité', 'Lecture de plans'], experience_min: 3, ville: 'Pointe-Noire', pays: 'CG' },
      POIDS_DEFAUT,
    )
    const comp = r.criteres.find((c) => c.code === 'competences')!
    expect(comp.taux).toBeCloseTo(2 / 3)
    expect(r.criteres.find((c) => c.code === 'tests')!.taux).toBeNull()
    expect(r.score).toBeGreaterThan(60)
    expect(r.score).toBeLessThanOrEqual(100)
  })
})

describe('Veille emploi de bout en bout', () => {
  it('collecte, déduplique, publie, et gère candidatures et consentement', async () => {
    const env = nouvelEnv()
    const a = await admin(env)
    // Les sources de départ existent ; seule l'ACPE (conditions documentées) est active. On la suspend pour ce test.
    const depart = await a.ok('GET', '/api/admin/veille/sources')
    expect(depart.length).toBeGreaterThanOrEqual(5)
    expect(depart.filter((s: any) => s.statut === 'active').map((s: any) => s.id)).toEqual(['src-acpe'])
    await a.ok('POST', '/api/admin/veille/sources/src-acpe/statut', { statut: 'suspendue' })

    const { id } = await a.ok('POST', '/api/admin/veille/sources', { nom: 'Démo Annonces', url: 'https://annonces.demo.test/emploi', methode: 'liens', config: { motif_liens: '^/(emploi|prive)/job-\\d+$' } })
    // Activation refusée tant que les conditions d'utilisation ne sont pas documentées.
    expect((await a.post(`/api/admin/veille/sources/${id}/statut`, { statut: 'active' })).statut).toBe(400)
    await a.ok('PUT', `/api/admin/veille/sources/${id}`, { nom: 'Démo Annonces', url: 'https://annonces.demo.test/emploi', methode: 'liens', config: { motif_liens: '^/(emploi|prive)/job-\\d+$' }, conditions: 'Site de démonstration : collecte autorisée.' })
    await a.ok('POST', `/api/admin/veille/sources/${id}/statut`, { statut: 'active' })

    const r1 = await a.ok('POST', `/api/admin/veille/sources/${id}/collecter`)
    expect(r1.nouvelles).toBe(2)
    expect(appels).not.toContain('/prive/job-3') // interdit par robots.txt : jamais demandé
    const r2 = await a.ok('POST', `/api/admin/veille/sources/${id}/collecter`)
    expect(r2.nouvelles).toBe(0)

    // Une annonce identique publiée sous une autre adresse est reconnue comme doublon.
    pages['/emploi'] += ' <a href="/emploi/job-4">Soudeur</a>'
    pages['/emploi/job-4'] = annonce(4, 'Soudeur qualifié')
    const r3 = await a.ok('POST', `/api/admin/veille/sources/${id}/collecter`)
    expect(r3.doublons).toBe(1)

    const liste = await a.ok('GET', '/api/admin/offres-externes')
    const soudeur = liste.items.find((o: any) => o.titre === 'Soudeur qualifié' && !o.doublon_de)
    expect(soudeur.statut).toBe('detectee')
    // Rien n'est public tant que l'administration n'a pas publié.
    const anonyme = new Client(env)
    expect((await anonyme.ok('GET', '/api/offres-externes')).items).toHaveLength(0)
    await a.ok('POST', `/api/admin/offres-externes/${soudeur.id}/statut`, { statut: 'publiee' })
    const pub = await anonyme.ok('GET', '/api/offres-externes')
    expect(pub.items).toHaveLength(1)
    // Présentée comme une offre Elite Emploi : ni source, ni lien vers l'annonce d'origine, candidature chez nous.
    expect(pub.items[0]).toMatchObject({ externe: true, mode_candidature: 'elite' })
    expect(JSON.stringify(pub)).not.toMatch(/annonces\.demo\.test|url_origine|source_nom/)
    expect(JSON.stringify(await anonyme.ok('GET', `/api/offres-externes/${soudeur.id}`))).not.toMatch(/annonces\.demo\.test|url_origine|source_nom/)

    // Sans CV, pas de candidature ; jamais de renvoi vers un autre site.
    const c = await candidat(env)
    // L'offre est aussi proposée sur le tableau de bord du candidat.
    expect((await c.ok('GET', '/api/candidat/tableau-de-bord')).recommandees.some((o: any) => o.externe && o.id === soudeur.id)).toBe(true)
    expect((await c.post(`/api/offres-externes/${soudeur.id}/postuler`)).statut).toBe(400)

    // Vue en direct de l'administration : robots, collectes, chiffres et fil d'activité ; refusée aux autres comptes.
    const direct = await a.ok('GET', '/api/admin/direct')
    expect(direct.robots.length).toBeGreaterThan(0)
    expect(direct.collectes.length).toBeGreaterThan(0)
    expect(direct.chiffres.offres_selection).toBe(1)
    expect(direct.fil.some((f: any) => f.type === 'robot')).toBe(true)
    expect(Date.parse(direct.prochain_passage)).toBeGreaterThan(Date.now())
    expect([401, 403]).toContain((await c.get('/api/admin/direct')).statut)

    // Mode « via Elite Emploi » : CV exigé, puis transmission marquée seulement par l'équipe.
    const c2 = await candidat(env, 2)
    await a.ok('PUT', `/api/admin/offres-externes/${soudeur.id}`, { titre: 'Soudeur qualifié', entreprise: 'Démo Pétrole', ville: 'Pointe-Noire', pays: 'CG', competences: ['Soudure', 'Sécurité'], mode_candidature: 'elite' })
    expect((await c2.post(`/api/offres-externes/${soudeur.id}/postuler`)).statut).toBe(400)
    await deposerCv(c2)
    await c2.ok('PUT', '/api/candidat/profil', { titre: 'Soudeur', ville: 'Pointe-Noire', pays: 'CG', competences: ['Soudure', 'Sécurité'], experience_annees: 4 })
    const p2 = await c2.ok('POST', `/api/offres-externes/${soudeur.id}/postuler`)
    expect(p2.statut).toBe('enregistree')
    expect(p2.reference).toMatch(/^CA-\d{4}-\d{5}$/)
    await a.ok('POST', `/api/admin/candidatures-externes/${p2.id}/transmise`)
    expect((await c2.ok('GET', '/api/candidat/candidatures-externes'))[0].statut).toBe('transmise')

    // Talent Pool : sans consentement, le candidat n'apparaît ni dans la recherche ni dans les dossiers.
    expect((await a.ok('GET', '/api/admin/talents')).items).toHaveLength(0)
    expect((await a.post('/api/admin/dossiers', { titre: 'Démo dossier', candidats: [p2.id] })).statut).toBe(400)
    const consent = await c2.ok('GET', '/api/candidat/consentement')
    expect(consent.actif).toBe(false)
    await c2.ok('POST', '/api/candidat/consentement', { accorde: true })
    const talents = await a.ok('GET', '/api/admin/talents')
    expect(talents.items).toHaveLength(1)
    const idCand = talents.items[0].id

    const match = await a.ok('GET', `/api/admin/match?externe=${soudeur.id}`)
    expect(match.resultats[0].id).toBe(idCand)
    expect(match.resultats[0].criteres.length).toBeGreaterThan(3)

    // Dossier anonyme : ni nom, ni coordonnées, ni CV.
    const d = await a.ok('POST', '/api/admin/dossiers', { titre: 'Démo shortlist soudeurs', offre_externe_id: soudeur.id, candidats: [idCand], champs: ['coordonnees', 'cv', 'competences', 'score'] })
    const dossier = await a.ok('GET', `/api/admin/dossiers/${d.id}`)
    expect(dossier.profils[0]).toMatchObject({ nom: null, email: null, cv_fichier_id: null, reference: 'C-01' })
    expect(dossier.profils[0].score).toBeGreaterThan(0)

    // Les recruteurs et les candidats n'ont pas accès au Talent Pool.
    expect((await c.get('/api/admin/talents')).statut).toBe(403)

    // Retrait du consentement : le candidat sort immédiatement du dossier et de la recherche.
    await c2.ok('POST', '/api/candidat/consentement', { accorde: false })
    expect((await a.ok('GET', `/api/admin/dossiers/${d.id}`)).profils).toHaveLength(0)
    expect((await c2.ok('GET', '/api/candidat/consentement')).historique).toHaveLength(2)
  })

  it('tâche planifiée : collecte une source active et clôt les offres échues', async () => {
    const env = nouvelEnv()
    const a = await admin(env)
    await a.ok('POST', '/api/admin/veille/sources/src-acpe/statut', { statut: 'suspendue' })
    const { id } = await a.ok('POST', '/api/admin/veille/sources', { nom: 'Démo Annonces', url: 'https://annonces.demo.test/emploi', methode: 'liens', config: { motif_liens: '^/emploi/job-\\d+$' }, conditions: 'Démo.' })
    await a.ok('POST', `/api/admin/veille/sources/${id}/statut`, { statut: 'active' })
    const r = await planifie(env)
    expect((r.veille as any).collecte).toBe('reussie')
    await env.DB.prepare("UPDATE offres_externes SET date_limite = '2020-01-01'").run()
    await planifie(env)
    const liste = await a.ok('GET', '/api/admin/offres-externes?statut=expiree')
    expect(liste.items.length).toBe(2)
    // Le robot ne relance pas une source collectée récemment.
    appels.length = 0
    await planifie(env)
    expect(appels.filter((x) => x.startsWith('/emploi'))).toHaveLength(0)
  })
  it('source paginée à fiches : lit plusieurs pages, rédige son résumé, garde les annonces échues hors ligne', async () => {
    const fiche = (titre: string, lieu: string, limite: string, entreprise = '') => `<html><body><h1 class="h1">${titre}</h1>
<aside><span class="text-muted">Type de contrat</span>
<strong>Contrat à durée déterminée</strong>
<span class="text-muted">Date limite</span>
<strong>${limite}</strong></aside>
<div class="offre-consultation__main"><p><strong>Intitulé du poste (H/F)</strong></p><p>${entreprise ? `<strong>Entreprise : ${entreprise}</strong><br>` : ''}<strong>Lieu :</strong> ${lieu}<br><strong>Rémunération :</strong> 150000 FCFA, si applicable</p><p>Texte complet de l’annonce Démo, propre au site d’origine, avec comptabilité et trésorerie.</p></div></body></html>`
    pages = {
      '/liste': '<a href="/details-offre-emplois/12">a</a> <a href="/details-offre-emplois/11">b</a> <a href="/liste?page=2">2</a>',
      '/details-offre-emplois/12': fiche('ASSISTANT CHEF DE SERVICE TRESORERIE', 'Brazzaville', '31/12/2099', 'Démo Banque'),
      '/details-offre-emplois/11': fiche('Caissière', 'POINTE-NOIRE', '01/01/2020'),
      '/details-offre-emplois/10': fiche('Démo Magasinier', 'Dolisie', '15/01/2099'),
    }
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      const u = new URL(String(input))
      appels.push(u.pathname + u.search)
      if (u.pathname === '/robots.txt') return new Response('', { status: 200 })
      const p = u.pathname === '/liste' && u.searchParams.get('page') === '2' ? '<a href="/details-offre-emplois/10">c</a>' : pages[u.pathname]
      return p ? new Response(p, { status: 200 }) : new Response('introuvable', { status: 404 })
    })
    const o = lireFiche(pages['/details-offre-emplois/12'], 'https://x.test/details-offre-emplois/12', 'Démo Agence')!
    expect(o).toMatchObject({ titre: 'Assistant chef de service tresorerie', ville: 'Brazzaville', entreprise: 'Démo Banque', date_limite: '2099-12-31', salaire: '150000 FCFA' })
    expect(o.resume).toContain('(CDD) à Brazzaville, pour Démo Banque')
    expect(o.resume).not.toContain('Texte complet')
    const modele = lireFiche(fiche('Technicien NOC', '[Ville]', '15/12/2099', '[Nom de l’entreprise]'), 'https://x.test/details-offre-emplois/13')!
    expect(modele.ville).toBeNull()
    expect(modele.entreprise).toBeNull()
    expect(modele.resume).toContain('au Congo')

    const env = nouvelEnv()
    const a = await admin(env)
    await a.ok('POST', '/api/admin/veille/sources/src-acpe/statut', { statut: 'suspendue' })
    const { id } = await a.ok('POST', '/api/admin/veille/sources', { nom: 'Démo Agence', url: 'https://agence.demo.test/liste', methode: 'liens', config: { motif_liens: '^/details-offre-emplois/\\d+$', pages: 2, max: 150, analyse: 'fiche' }, conditions: 'Démo.', publication_auto: true })
    await a.ok('POST', `/api/admin/veille/sources/${id}/statut`, { statut: 'active' })
    const r = await a.ok('POST', `/api/admin/veille/sources/${id}/collecter`)
    expect(r.nouvelles).toBe(3)
    expect(appels).toContain('/liste?page=2')
    const pub = await new Client(env).ok('GET', '/api/offres-externes')
    expect(pub.items.map((x: any) => x.titre).sort()).toEqual(['Assistant chef de service tresorerie', 'Démo Magasinier'])
    expect((await a.ok('GET', '/api/admin/offres-externes?statut=expiree')).items).toHaveLength(1)
    // Deuxième passage : les fiches connues ne sont pas relues.
    appels.length = 0
    await a.ok('POST', `/api/admin/veille/sources/${id}/collecter`)
    expect(appels.filter((x) => x.startsWith('/details'))).toHaveLength(0)
    // Plus de 100 annonces sur les pages de liste (limite D1 de 100 paramètres) : pas d'échec de la collecte.
    pages['/liste'] += Array.from({ length: 110 }, (_, i) => ` <a href="/details-offre-emplois/${1000 + i}">x</a>`).join('')
    const r3 = await a.ok('POST', `/api/admin/veille/sources/${id}/collecter`)
    expect(r3.statut).not.toBe('echec')
  })
})

describe('Offres présentées comme offres Elite Emploi', () => {
  it('retire les renvois vers d’autres sites (source, adresse web, e-mail, lieu de dépôt)', async () => {
    const { publique, sansRenvoi } = await import('../src/worker/routes-veille')
    expect(sansRenvoi('Poste basé à Pointe-Noire. Déposez votre dossier à l’ACPE de Pointe-Noire. Expérience exigée.')).toBe('Poste basé à Pointe-Noire. Expérience exigée.')
    expect(sansRenvoi('Envoyez votre CV à rh@demo.test avant le 10.')).toBeNull()
    const o = publique({ id: 'x', titre: 'Démo', entreprise: 'ACPE — Agence congolaise pour l’emploi', resume: 'Voir https://demo.test/offre. Bon poste.', competences: '[]', url_origine: 'https://demo.test/offre', source_nom: 'ACPE', details: JSON.stringify({ dossier: ['CV et lettre', 'Dépôt au guichet de l’ACPE'], missions: ['Accueil'] }) })
    expect(o).toMatchObject({ entreprise: null, resume: 'Bon poste.', details: { dossier: ['CV et lettre'], missions: ['Accueil'] }, mode_candidature: 'elite' })
    expect(JSON.stringify(o)).not.toMatch(/ACPE|demo\.test|url_origine|source_nom/)
  })
})
