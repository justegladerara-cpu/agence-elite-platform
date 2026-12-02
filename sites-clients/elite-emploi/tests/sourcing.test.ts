// Sourcing : répertoire des entreprises, demandes de recrutement, dossiers partagés et retours de l'entreprise,
// étapes des candidatures reçues sur les offres repérées. Données inventées préfixées « Démo ».
import { describe, expect, it } from 'vitest'
import { lireRubriques, majRepertoire, normaliserNom } from '../src/worker/veille'
import { Client, admin, candidat, deposerCv, nouvelEnv, recruteur } from './outils'

async function offreRepere(env: any, n: number, entreprise: string, statut = 'publiee', ville = 'Pointe-Noire') {
  const t = new Date().toISOString()
  await env.DB.prepare(
    "INSERT INTO offres_externes (id, source_id, url_origine, empreinte, titre, entreprise, ville, pays, metier, competences, detectee_le, vue_le, maj_le, statut, mode_candidature) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'elite')",
  )
    .bind(`oe-demo-${n}`, 'src-acpe', `https://www.acpe.cg/details-offre-emplois/9${n}`, `e${n}`, `Démo poste ${n}`, entreprise, ville, 'CG', 'Maintenance', JSON.stringify(['Mécanique', 'HSE']), t, t, t, statut)
    .run()
}

describe('Plateforme de sourcing', () => {
  it('range les rubriques d’une annonce et retire les coordonnées personnelles', () => {
    const r = lireRubriques(['Démo Entreprise recrute', 'Missions :', '- Assurer la maintenance', '- Rédiger les rapports', 'Profil recherché :', 'BTS en mécanique', 'Dossier de candidature :', 'CV et lettre à demo.rh@exemple.test ou au +242 06 000 00 00', 'Postuler', 'Offres similaires'].join('\n'))
    expect(r.missions).toEqual(['Assurer la maintenance', 'Rédiger les rapports'])
    expect(r.profil).toEqual(['BTS en mécanique'])
    expect(r.dossier[0]).not.toMatch(/exemple\.test|000 00/)
    expect(normaliserNom('DÉMO FORAGE CONGO S.A.')).toBe(normaliserNom('Démo Forage SARL'))
  })

  it('construit le répertoire des entreprises à partir des offres et le laisse compléter par l’équipe', async () => {
    const env = nouvelEnv()
    const a = await admin(env)
    await offreRepere(env, 1, 'Démo Forage Congo SA')
    await offreRepere(env, 2, 'DÉMO FORAGE CONGO S.A.', 'publiee', 'Brazzaville')
    await offreRepere(env, 3, 'Démo Forage Congo SA', 'expiree')
    await offreRepere(env, 4, 'Confidentiel')
    expect(await majRepertoire(env)).toBe(1)
    const liste = await new Client(env).ok('GET', '/api/repertoire')
    expect(liste.items).toHaveLength(1)
    const e = liste.items[0]
    expect(e).toMatchObject({ nb_offres_actives: 2 })
    const fiche = await new Client(env).ok('GET', `/api/repertoire/${e.slug}`)
    expect(fiche.entreprise.nb_offres).toBe(3)
    expect(fiche.offres).toHaveLength(2)
    expect(fiche.entreprise.villes).toEqual(expect.arrayContaining(['Pointe-Noire', 'Brazzaville']))
    // Coordonnées : jamais affichées tant que la fiche n'est pas vérifiée.
    const adm = await a.ok('GET', '/api/admin/repertoire')
    const r = adm.items[0]
    await a.ok('PUT', `/api/admin/repertoire/${r.id}`, { ...r, email_recrutement: 'recrutement@demo-forage.test', statut: 'detectee', site: 'https://demo-forage.test' })
    expect((await new Client(env).ok('GET', `/api/repertoire/${e.slug}`)).entreprise.email_recrutement).toBeNull()
    await a.ok('PUT', `/api/admin/repertoire/${r.id}`, { ...r, email_recrutement: 'recrutement@demo-forage.test', statut: 'verifiee', site: 'https://demo-forage.test', relation: 'prospect' })
    const verifiee = await new Client(env).ok('GET', `/api/repertoire/${e.slug}`)
    expect(verifiee.entreprise).toMatchObject({ verifiee: true, email_recrutement: null, page_carriere: null, site: null }) // candidature uniquement sur Elite Emploi
    expect((await a.put(`/api/admin/repertoire/${r.id}`, { ...r, site: 'pas une adresse' })).statut).toBe(400)
    // Le détail d'une offre renvoie vers la fiche de l'entreprise.
    expect((await new Client(env).ok('GET', '/api/offres-externes/oe-demo-1')).offre.entreprise_slug).toBe(e.slug)
    await a.ok('PUT', `/api/admin/repertoire/${r.id}`, { ...r, statut: 'masquee' })
    expect((await new Client(env).get(`/api/repertoire/${e.slug}`)).statut).toBe(404)
    // Réservé à l'administration.
    expect((await (await candidat(env)).get('/api/admin/repertoire')).statut).toBe(403)
  })

  it('demande de recrutement : analyse, validation, mission, dossier partagé et retours de l’entreprise', async () => {
    const env = nouvelEnv()
    const a = await admin(env)
    const rec = await recruteur(env, 'Démo Industrie')
    const autre = await recruteur(env, 'Démo Concurrent', 2)
    // Un candidat consentant du vivier.
    const c = await candidat(env)
    await deposerCv(c)
    await c.ok('PUT', '/api/candidat/profil', { titre: 'Technicien de maintenance', ville: 'Pointe-Noire', pays: 'CG', competences: ['Mécanique', 'HSE', 'Électricité'], experience_annees: 5 })
    await c.ok('POST', '/api/candidat/consentement', { accorde: true })

    const { id, reference } = await rec.ok('POST', '/api/recruteur/demandes', {
      titre: 'Technicien de maintenance',
      nb_postes: 2,
      prestation: 'recrutement',
      ville: 'Pointe-Noire',
      missions: 'Maintenance préventive des pompes. Respect des règles HSE.',
      competences_obligatoires: ['Mécanique'],
      experience_min: 3,
      urgence: 'haute',
    })
    expect(reference).toMatch(/^DR-\d{4}-0001$/)
    const vue = await rec.ok('GET', `/api/recruteur/demandes/${id}`)
    expect(vue.demande.statut).toBe('analysee')
    expect(vue.demande.analyse.niveau).toMatch(/Confirmé/)
    expect(vue.demande.analyse.vivier.consentants).toBe(1)
    expect(vue.demande.analyse.competences_detectees).toContain('HSE')
    expect(vue.demande.notes_internes).toBeUndefined()
    // Une autre entreprise ne voit pas la demande.
    expect((await autre.get(`/api/recruteur/demandes/${id}`)).statut).toBe(404)
    expect(await autre.ok('GET', '/api/recruteur/demandes')).toHaveLength(0)

    const validee = await rec.ok('POST', `/api/recruteur/demandes/${id}/valider`)
    expect(validee.numero_mission).toMatch(/^MR-\d{4}-\d{3}$/)
    expect((await rec.post(`/api/recruteur/demandes/${id}/valider`)).statut).toBe(400)
    await a.ok('PUT', `/api/admin/demandes/${id}`, { statut: 'en_cours', honoraires: 450000, honoraires_statut: 'devis', notes_internes: 'Démo note interne' })
    await a.ok('POST', `/api/admin/demandes/${id}/note`, { texte: 'Démo note cachée', visible: false })
    const suivi = await rec.ok('GET', `/api/recruteur/demandes/${id}`)
    expect(suivi.demande.statut).toBe('en_cours')
    expect(suivi.historique.some((h: any) => h.detail.includes('Démo note cachée'))).toBe(false)
    expect(suivi.historique.some((h: any) => h.action === 'statut_en_cours')).toBe(true)

    // Dossier anonyme partagé dans l'espace de l'entreprise.
    const idCand = (await a.ok('GET', '/api/admin/talents')).items[0].id
    const d = await a.ok('POST', '/api/admin/dossiers', { titre: 'Démo shortlist maintenance', candidats: [idCand], champs: ['competences', 'experiences', 'coordonnees', 'cv'] })
    expect((await rec.get(`/api/recruteur/dossiers/${d.id}`)).statut).toBe(404)
    await a.ok('POST', `/api/admin/dossiers/${d.id}/partager`, { entreprise_id: (await rec.ok('GET', '/api/recruteur/entreprise')).entreprise.id, demande_id: id })
    const dossiers = await rec.ok('GET', '/api/recruteur/dossiers')
    expect(dossiers).toHaveLength(1)
    const recu = await rec.ok('GET', `/api/recruteur/dossiers/${d.id}`)
    expect(recu.profils[0]).toMatchObject({ nom: null, email: null, cv_fichier_id: null, reference: 'C-01' })
    expect(recu.profils[0].competences).toContain('Mécanique')
    expect((await autre.get(`/api/recruteur/dossiers/${d.id}`)).statut).toBe(404)
    expect((await rec.ok('GET', `/api/recruteur/demandes/${id}`)).demande.statut).toBe('presentee')

    // Retours de l'entreprise, journalisés et rattachés à la demande.
    expect((await rec.post(`/api/recruteur/dossiers/${d.id}/retours`, { candidat_id: 'inconnu', decision: 'retenu' })).statut).toBe(400)
    expect((await rec.post(`/api/recruteur/dossiers/${d.id}/retours`, { candidat_id: idCand, decision: 'informations' })).statut).toBe(400)
    await rec.ok('POST', `/api/recruteur/dossiers/${d.id}/retours`, { candidat_id: idCand, decision: 'entretien', commentaire: 'Démo : disponible mardi ?' })
    await rec.ok('POST', `/api/recruteur/dossiers/${d.id}/retours`, { candidat_id: idCand, decision: 'recrute' })
    const retours = await a.ok('GET', `/api/admin/dossiers/${d.id}/retours`)
    expect(retours.map((r: any) => r.decision).sort()).toEqual(['entretien', 'recrute'])
    const mission = await a.ok('GET', `/api/admin/demandes/${id}`)
    expect(mission.demande.profils_places).toBe(1)
    expect(mission.demande.notes_internes).toBe('Démo note interne')
    const tableau = await a.ok('GET', '/api/admin/tableau-de-bord')
    expect(tableau.sourcing.retours.length).toBe(2)
    // Le candidat qui retire son accord disparaît du dossier partagé.
    await c.ok('POST', '/api/candidat/consentement', { accorde: false })
    expect((await rec.ok('GET', `/api/recruteur/dossiers/${d.id}`)).profils).toHaveLength(0)
    // Les candidats n'ont pas accès à ces écrans.
    expect((await c.get('/api/recruteur/demandes')).statut).toBe(403)
  })

  it('candidatures « Postuler avec Elite Emploi » : étapes suivies et visibles par le candidat', async () => {
    const env = nouvelEnv()
    const a = await admin(env)
    await offreRepere(env, 5, 'Démo Logistique')
    const c = await candidat(env)
    await deposerCv(c)
    const p = await c.ok('POST', '/api/offres-externes/oe-demo-5/postuler', { message: 'Démo' })
    expect(p.statut).toBe('enregistree')
    expect((await c.ok('GET', '/api/candidat/candidatures-externes'))[0].etape).toBe('recue')
    expect((await a.put(`/api/admin/candidatures-externes/${p.id}/etape`, { etape: 'inventee' })).statut).toBe(400)
    await a.ok('PUT', `/api/admin/candidatures-externes/${p.id}/etape`, { etape: 'preselectionnee', note: 'Démo bon profil' })
    expect((await c.ok('GET', '/api/candidat/candidatures-externes'))[0].etape).toBe('preselectionnee')
    expect((await c.ok('GET', '/api/offres-externes/oe-demo-5')).candidature.etape).toBe('preselectionnee')
    expect((await c.put(`/api/admin/candidatures-externes/${p.id}/etape`, { etape: 'retenue' })).statut).toBe(403)
  })
})
