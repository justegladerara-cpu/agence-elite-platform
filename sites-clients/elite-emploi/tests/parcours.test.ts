// Parcours complets et règles de sécurité, sur une base en mémoire (données fictives « Démo »).
import { describe, expect, it } from 'vitest'
import worker, { traiterApi } from '../src/worker/index'
import { noter } from '../src/worker/routes-studio'
import { admin, candidat, Client, deposerCv, nouvelEnv, recruteur } from './outils'

const OFFRE = {
  titre: 'Démo Technicien de maintenance',
  metier: 'Industrie et maintenance',
  description: 'Poste fictif de démonstration : maintenance préventive et corrective des équipements du site.',
  competences: ['Électricité', 'Mécanique', 'Sécurité'],
  pays: 'CG',
  ville: 'Pointe-Noire',
  contrat: 'cdi',
  experience_min: 2,
}

describe('Comptes et sécurité', () => {
  it('données de départ : offre reprise, offre de stage, 17 tests publics, administrateur', async () => {
    const env = nouvelEnv()
    const c = new Client(env)
    const offres = await c.ok('GET', '/api/offres')
    expect(offres.total).toBe(2)
    expect(offres.items.map((o: any) => o.titre).sort()).toEqual(['Chargé(e) d’accueil (H/F) – Stage'.replace('’', "'"), 'Secrétaire de direction'])
    const stage = await c.ok('GET', '/api/offres/charge-accueil-stage')
    expect(stage.offre).toMatchObject({ contrat: 'stage', salaire_min: 50000, affiche: '/affiches/charge-accueil-a4.jpg' })
    expect(stage.offre.description).toContain('recrutement@agence-elite.fr')
    // Numérotation : référence EE-AAAA-NNNN, 2 postes, offre gérée par Agence Elite (badge « vérifiée »), état ouvert.
    expect(stage.offre.reference).toMatch(/^EE-\d{4}-\d{4}$/)
    expect(stage.offre).toMatchObject({ nb_postes: 2, offre_verifiee: true, etat_recrutement: 'ouverte' })
    expect((await c.ok('GET', `/api/offres/${stage.offre.reference.toLowerCase()}`)).offre.id).toBe(stage.offre.id)
    const court = await worker.fetch(new Request(`https://emploi.test/o/${stage.offre.reference.toLowerCase()}`), env as any)
    expect(court.status).toBe(302)
    expect(court.headers.get('location')).toBe(`https://emploi.test/offres/${stage.offre.reference}`)
    // L'accueil compte toutes les offres en ligne.
    const accueil = await c.ok('GET', '/api/accueil')
    expect(accueil.chiffres.offres).toBe(accueil.chiffres.offres_elite + accueil.chiffres.offres_externes)
    expect(accueil.chiffres.offres_elite).toBe(2)
    const cat = await c.ok('GET', '/api/catalogue-tests')
    expect(cat).toHaveLength(17)
    expect(cat.every((t: any) => t.questions === 10)).toBe(true)
  })

  it('inscription, connexion, déconnexion, mots de passe', async () => {
    const env = nouvelEnv()
    const c = await candidat(env)
    expect((await c.ok('GET', '/api/auth/moi')).user.role).toBe('candidat')
    const doublon = await new Client(env).post('/api/auth/inscription', { email: 'demo.candidat1@exemple.test', motDePasse: 'Demo1234x', nom: 'Démo', accepteConditions: true })
    expect(doublon.statut).toBe(400)
    const faible = await new Client(env).post('/api/auth/inscription', { email: 'x@exemple.test', motDePasse: 'abc', nom: 'Démo', accepteConditions: true })
    expect(faible.statut).toBe(400)
    await c.ok('POST', '/api/auth/deconnexion')
    expect((await c.ok('GET', '/api/auth/moi')).user).toBeNull()
    const mauvais = await c.post('/api/auth/connexion', { email: 'demo.candidat1@exemple.test', motDePasse: 'Faux1234x' })
    expect(mauvais.statut).toBe(401)
    await c.ok('POST', '/api/auth/connexion', { email: 'demo.candidat1@exemple.test', motDePasse: 'Demo1234x' })
    await c.ok('POST', '/api/auth/mot-de-passe', { actuel: 'Demo1234x', nouveau: 'Nouveau1234' })
    await c.ok('POST', '/api/auth/deconnexion')
    await c.ok('POST', '/api/auth/connexion', { email: 'demo.candidat1@exemple.test', motDePasse: 'Nouveau1234' })
  })

  it('limite les essais de connexion', async () => {
    const env = nouvelEnv()
    await candidat(env)
    const c = new Client(env)
    let dernier = 0
    for (let i = 0; i < 10; i++) dernier = (await c.post('/api/auth/connexion', { email: 'demo.candidat1@exemple.test', motDePasse: 'Faux1234x' })).statut
    expect(dernier).toBe(429)
  })

  it("refuse les écritures sans l'en-tête du site (CSRF) et personne ne devient administrateur", async () => {
    const env = nouvelEnv()
    const res = await traiterApi(
      new Request('https://emploi.test/api/auth/inscription', { method: 'POST', body: JSON.stringify({ email: 'a@b.test', motDePasse: 'Demo1234x', nom: 'Démo', accepteConditions: true }) }),
      env,
    )
    expect(res.status).toBe(403)
    const r = await new Client(env).post('/api/auth/inscription', { email: 'pirate@exemple.test', motDePasse: 'Demo1234x', nom: 'Démo', role: 'admin', accepteConditions: true })
    expect(r.statut).toBe(400)
    const c = await candidat(env)
    expect((await c.get('/api/admin/utilisateurs')).statut).toBe(403)
    expect((await c.get('/api/recruteur/offres')).statut).toBe(403)
    expect((await new Client(env).get('/api/candidat/profil')).statut).toBe(401)
  })
})

describe('Parcours complet de recrutement', () => {
  it('entreprise → validation → offre → candidature → test → entretien → évaluation → embauche', async () => {
    const env = nouvelEnv()
    const adm = await admin(env)
    const rec = await recruteur(env)
    const moiRec = await rec.ok('GET', '/api/auth/moi')
    expect(moiRec.entreprise.statut).toBe('en_attente')

    // Offre en brouillon puis demande de publication : passe en validation.
    const { id: offreId } = await rec.ok('POST', '/api/recruteur/offres', { ...OFFRE, tests_requis: ['test-securite-hse'] })
    expect((await rec.ok('POST', `/api/recruteur/offres/${offreId}/statut`, { statut: 'publiee' })).statut).toBe('en_validation')
    expect((await new Client(env).get(`/api/offres/${offreId}`)).statut).toBe(404)

    // Un candidat avec une alerte qui correspond.
    const cand = await candidat(env)
    await cand.ok('POST', '/api/candidat/alertes', { mots_cles: 'maintenance', pays: 'CG' })

    // L'administrateur vérifie l'entreprise et publie l'offre.
    const ents = await adm.ok('GET', '/api/admin/entreprises')
    const ent = ents.find((e: any) => e.nom === 'Démo Industrie')
    await adm.ok('PUT', `/api/admin/entreprises/${ent.id}`, { statut: 'verifiee' })
    await adm.ok('POST', `/api/admin/offres/${offreId}/moderation`, { decision: 'publier' })
    const notifs = await cand.ok('GET', '/api/notifications')
    expect(notifs.some((n: any) => n.type === 'alerte' && n.titre.includes('Technicien'))).toBe(true)

    // Le candidat complète son profil, dépose son CV et postule.
    expect((await cand.post(`/api/offres/${offreId}/postuler`, {})).statut).toBe(400) // pas de CV
    await deposerCv(cand)
    await cand.ok('PUT', '/api/candidat/profil', { titre: 'Technicien de maintenance', resume: 'Profil fictif.', pays: 'CG', ville: 'Pointe-Noire', competences: ['Électricité', 'Sécurité', 'Soudure'], experience_annees: 3, disponibilite: 'immediate' })
    const { id: candId, testsAFaire, reference: numCand } = await cand.ok('POST', `/api/offres/${offreId}/postuler`, { message: 'Bonjour, candidature de démonstration.' })
    expect(testsAFaire).toBe(1)
    expect(numCand).toMatch(/^CA-\d{4}-\d{5}$/)
    expect((await cand.ok('GET', '/api/notifications')).some((n: any) => n.titre.includes(numCand))).toBe(true)
    expect((await cand.post(`/api/offres/${offreId}/postuler`, {})).statut).toBe(400) // doublon

    // Le test demandé est assigné automatiquement ; les bonnes réponses ne sont jamais envoyées.
    const mesTests = await cand.ok('GET', '/api/candidat/tests')
    expect(mesTests.assignes).toHaveLength(1)
    const { id: passageId } = await cand.ok('POST', '/api/tests/test-securite-hse/demarrer')
    const passage = await cand.ok('GET', `/api/passages/${passageId}`)
    expect(passage.questions).toHaveLength(10)
    expect(JSON.stringify(passage)).not.toContain('bonnes')
    const bonnes = await env.DB.prepare("SELECT id, bonnes FROM questions WHERE test_id = 'test-securite-hse'").all<any>()
    const reponses = Object.fromEntries(bonnes.results.map((q: any) => [q.id, JSON.parse(q.bonnes)]))
    const res = await cand.ok('POST', `/api/passages/${passageId}/terminer`, { reponses })
    expect(res.pourcentage).toBe(100)
    expect(res.reussi).toBe(true)

    // Côté entreprise : pipeline, score, fiche complète.
    const liste = await rec.ok('GET', `/api/recruteur/candidatures?offre=${offreId}`)
    expect(liste).toHaveLength(1)
    expect(liste[0].score).toBeGreaterThan(60)
    const fiche = await rec.ok('GET', `/api/recruteur/candidatures/${candId}`)
    expect(fiche.tests[0].pourcentage).toBe(100)
    expect(fiche.score.communes).toEqual(['Électricité', 'Sécurité'])
    expect(fiche.candidat.cv).toBeTruthy()

    // Le recruteur lit le CV, ajoute une note, écrit au candidat.
    const cv = await rec.get(`/api/fichiers/${fiche.candidat.cv.id}`)
    expect(cv.statut).toBe(200)
    await rec.ok('POST', `/api/recruteur/candidatures/${candId}/notes`, { texte: 'Note interne de démonstration.' })
    await rec.ok('POST', `/api/recruteur/candidatures/${candId}/etape`, { etape: 'preselection', message: 'Votre profil nous intéresse.' })
    const conv = await cand.ok('GET', `/api/conversations/${candId}`)
    expect(conv.messages).toHaveLength(1)
    await cand.ok('POST', `/api/conversations/${candId}/messages`, { texte: 'Merci, je suis disponible.' })

    // Les notes internes restent invisibles pour le candidat.
    const vueCand = await cand.ok('GET', `/api/candidat/candidatures/${candId}`)
    expect(JSON.stringify(vueCand)).not.toContain('Note interne')
    expect([403, 404]).toContain((await cand.get(`/api/recruteur/candidatures/${candId}`)).statut)

    // Entretien, réponse du candidat, évaluation, embauche.
    const { id: entretienId } = await rec.ok('POST', '/api/recruteur/entretiens', { candidatureId: candId, type: 'visio', debut: new Date(Date.now() + 86400_000).toISOString(), lien: 'https://exemple.test/visio' })
    await cand.ok('POST', `/api/candidat/entretiens/${entretienId}/reponse`, { reponse: 'confirme' })
    const ev = await rec.ok('POST', `/api/recruteur/candidatures/${candId}/evaluations`, {
      entretienId,
      criteres: [
        { nom: 'Compétences techniques', note: 4 },
        { nom: 'Communication', note: 5 },
      ],
      recommandation: 'fort_oui',
      commentaire: 'Évaluation fictive.',
    })
    expect(ev.moyenne).toBe(4.5)
    await rec.ok('POST', `/api/recruteur/candidatures/${candId}/etape`, { etape: 'embauche' })
    expect((await cand.ok('GET', '/api/candidat/candidatures'))[0].etape_libelle).toBe('Retenue')
    expect((await cand.ok('GET', '/api/candidat/candidatures'))[0].reference).toBe(numCand)
    // Le seul poste est pourvu : l'offre l'indique et refuse les nouvelles candidatures.
    expect((await new Client(env).get(`/api/offres/${offreId}`)).data.offre.etat_recrutement).toBe('pourvue')
    const autre = await candidat(env, 2)
    await deposerCv(autre)
    const refus = await autre.post(`/api/offres/${offreId}/postuler`, {})
    expect(refus.statut).toBe(400)

    const tdb = await rec.ok('GET', '/api/recruteur/tableau-de-bord')
    expect(tdb.etapes.find((e: any) => e.etape === 'embauche').n).toBe(1)
    const adminTdb = await adm.ok('GET', '/api/admin/tableau-de-bord')
    expect(adminTdb.aValider.offres).toBe(0)
  })

  it("une entreprise ne voit ni les candidatures ni les tests d'une autre", async () => {
    const env = nouvelEnv()
    const adm = await admin(env)
    const recA = await recruteur(env, 'Démo Alpha', 1)
    const recB = await recruteur(env, 'Démo Beta', 2)
    const { id: offreId } = await recA.ok('POST', '/api/recruteur/offres', OFFRE)
    await recA.ok('POST', `/api/recruteur/offres/${offreId}/statut`, { statut: 'publiee' })
    await adm.ok('POST', `/api/admin/offres/${offreId}/moderation`, { decision: 'publier' })
    const cand = await candidat(env)
    const cvId = await deposerCv(cand)
    const { id: candId } = await cand.ok('POST', `/api/offres/${offreId}/postuler`, {})
    expect((await recB.get(`/api/recruteur/candidatures/${candId}`)).statut).toBe(404)
    expect(await recB.ok('GET', '/api/recruteur/candidatures')).toHaveLength(0)
    expect((await recB.get(`/api/recruteur/offres/${offreId}`)).statut).toBe(404)
    expect((await recB.put(`/api/recruteur/offres/${offreId}`, OFFRE)).statut).toBe(404)
    const { id: testId } = await recA.ok('POST', '/api/studio/tests', { titre: 'Démo test privé', duree_minutes: 5 })
    expect((await recB.get(`/api/studio/tests/${testId}`)).statut).toBe(404)
    // Le profil reste visible en recherche de talents (visibilité par défaut), mais sans coordonnées.
    const talent = await recB.ok('GET', `/api/recruteur/talents/${(await cand.ok('GET', '/api/auth/moi')).user.id}`)
    expect(talent.profil.email).toBeNull()
    // Un candidat en profil privé n'apparaît plus.
    await cand.ok('PUT', '/api/candidat/profil', { visibilite: 'privee' })
    expect(await recB.ok('GET', '/api/recruteur/talents')).toHaveLength(0)
    expect((await recB.get(`/api/fichiers/${cvId}`)).statut).toBe(404)
    expect((await new Client(env).get(`/api/fichiers/${cvId}`)).statut).toBe(404)
  })
})

describe('Studio de tests', () => {
  it('création, questions de tous types, publication, passage, correction à la main, statistiques', async () => {
    const env = nouvelEnv()
    const adm = await admin(env)
    const rec = await recruteur(env)
    const ent = (await adm.ok('GET', '/api/admin/entreprises')).find((e: any) => e.nom === 'Démo Industrie')
    await adm.ok('PUT', `/api/admin/entreprises/${ent.id}`, { statut: 'verifiee' })
    const { id: testId } = await rec.ok('POST', '/api/studio/tests', { titre: 'Démo électricité', duree_minutes: 10, seuil: 50 })
    expect((await rec.post(`/api/studio/tests/${testId}/statut`, { statut: 'publie' })).statut).toBe(400)
    await rec.ok('PUT', `/api/studio/tests/${testId}`, {
      titre: 'Démo électricité',
      duree_minutes: 10,
      seuil: 50,
      melanger: false,
      questions: [
        { type: 'choix_unique', enonce: 'Unité de la tension ?', options: [{ id: 'a', texte: 'Volt' }, { id: 'b', texte: 'Ampère' }], bonnes: ['a'] },
        { type: 'choix_multiple', enonce: 'Équipements de protection ?', options: [{ id: 'a', texte: 'Gants' }, { id: 'b', texte: 'Casque' }, { id: 'c', texte: 'Sandales' }], bonnes: ['a', 'b'] },
        { type: 'vrai_faux', enonce: 'On peut travailler sous tension sans habilitation.', bonnes: ['f'] },
        { type: 'texte', enonce: 'Décrivez une consignation.', points: 2 },
      ],
    })
    await rec.ok('POST', `/api/studio/tests/${testId}/statut`, { statut: 'publie' })
    const { id: offreId } = await rec.ok('POST', '/api/recruteur/offres', { ...OFFRE, tests_requis: [testId] })
    await rec.ok('POST', `/api/recruteur/offres/${offreId}/statut`, { statut: 'publiee' })
    await adm.ok('POST', `/api/admin/offres/${offreId}/moderation`, { decision: 'publier' })
    const cand = await candidat(env)
    await deposerCv(cand)
    const { id: candId } = await cand.ok('POST', `/api/offres/${offreId}/postuler`, {})
    const { id: passageId } = await cand.ok('POST', `/api/tests/${testId}/demarrer`)
    const p = await cand.ok('GET', `/api/passages/${passageId}`)
    const [q1, q2, q3, q4] = p.questions
    await cand.ok('PUT', `/api/passages/${passageId}/reponses`, { reponses: { [q1.id]: ['a'] } })
    const r = await cand.ok('POST', `/api/passages/${passageId}/terminer`, { reponses: { [q1.id]: ['a'], [q2.id]: ['a'], [q3.id]: ['f'], [q4.id]: 'Je coupe, je condamne, je vérifie.' } })
    expect(r.aCorriger).toBe(true)
    // Correction : 2 points sur 2 à la question rédigée → 4/5 = 80 %.
    await rec.ok('POST', `/api/studio/passages/${passageId}/correction`, { points: { [q4.id]: 2 } })
    const fiche = await rec.ok('GET', `/api/recruteur/candidatures/${candId}`)
    expect(fiche.tests[0].pourcentage).toBe(80)
    const stats = await rec.ok('GET', `/api/studio/tests/${testId}/resultats`)
    expect(stats.synthese.passages).toBe(1)
    expect(stats.parQuestion.find((q: any) => q.type === 'choix_multiple').taux).toBe(0)
    // Un test public ne se repasse pas avant 30 jours ; un test de la bibliothèque n'expose pas ses réponses aux entreprises.
    await cand.ok('POST', '/api/tests/test-logique/demarrer')
    const lib = await rec.ok('GET', '/api/studio/tests/test-logique')
    expect(lib.questions[0].bonnes).toEqual([])
    expect((await rec.put('/api/studio/tests/test-logique', { titre: 'x' })).statut).toBe(403)
  })

  it('notation : choix multiples exacts uniquement', () => {
    const qs = [
      { id: '1', type: 'choix_multiple', bonnes: '["a","b"]', points: 2 },
      { id: '2', type: 'choix_unique', bonnes: '["c"]', points: 1 },
    ]
    expect(noter(qs, { '1': ['b', 'a'], '2': ['c'] }).points).toBe(3)
    expect(noter(qs, { '1': ['a'], '2': ['c'] }).points).toBe(1)
    expect(noter(qs, {}).points).toBe(0)
  })
})

describe('Équipe et talents', () => {
  it('invitation d’un collègue, rôle lecteur en consultation seule, viviers', async () => {
    const env = nouvelEnv()
    const rec = await recruteur(env)
    const { lien } = await rec.ok('POST', '/api/recruteur/invitations', { email: 'demo.collegue@exemple.test', role: 'lecteur' })
    const jeton = new URL(lien, 'https://x').searchParams.get('invitation')!
    const col = new Client(env)
    expect((await col.ok('GET', `/api/auth/invitation/${jeton}`)).entreprise).toBe('Démo Industrie')
    await col.ok('POST', '/api/auth/inscription', { email: 'demo.collegue@exemple.test', motDePasse: 'Demo1234x', nom: 'Démo Collègue', invitation: jeton, accepteConditions: true })
    expect((await col.post('/api/recruteur/offres', OFFRE)).statut).toBe(403)
    expect(await col.ok('GET', '/api/recruteur/offres')).toEqual([])
    const cand = await candidat(env)
    await cand.ok('PUT', '/api/candidat/profil', { titre: 'Démo électricien', competences: ['Électricité'], pays: 'CG' })
    const talents = await rec.ok('GET', '/api/recruteur/talents?q=électricien')
    expect(talents).toHaveLength(1)
    const { id: vivierId } = await rec.ok('POST', '/api/recruteur/viviers', { nom: 'Démo électriciens' })
    await rec.ok('POST', `/api/recruteur/viviers/${vivierId}/membres`, { candidatId: talents[0].id })
    expect(await rec.ok('GET', `/api/recruteur/talents?vivier=${vivierId}`)).toHaveLength(1)
    await rec.ok('POST', `/api/recruteur/talents/${talents[0].id}/favori`, { actif: true })
    expect(await rec.ok('GET', '/api/recruteur/talents?favoris=1')).toHaveLength(1)
  })

  it('suppression de compte candidat : données personnelles effacées', async () => {
    const env = nouvelEnv()
    const cand = await candidat(env)
    await deposerCv(cand)
    await cand.ok('POST', '/api/auth/supprimer-compte', { motDePasse: 'Demo1234x' })
    const u = await env.DB.prepare("SELECT email, nom FROM utilisateurs WHERE role = 'candidat'").first<any>()
    expect(u.nom).toBe('Compte supprimé')
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM fichiers').first<any>()).n).toBe(0)
  })

  it("l'administration crée un lien de nouveau mot de passe", async () => {
    const env = nouvelEnv()
    const adm = await admin(env)
    const cand = await candidat(env)
    const id = (await cand.ok('GET', '/api/auth/moi')).user.id
    const { lien } = await adm.ok('POST', `/api/admin/utilisateurs/${id}/lien-mot-de-passe`)
    const jeton = new URL(lien, 'https://x').searchParams.get('jeton')
    await new Client(env).ok('POST', '/api/auth/reinitialiser', { jeton, nouveau: 'Reinit1234' })
    expect((await new Client(env).post('/api/auth/reinitialiser', { jeton, nouveau: 'Autre1234' })).statut).toBe(400)
    await new Client(env).ok('POST', '/api/auth/connexion', { email: 'demo.candidat1@exemple.test', motDePasse: 'Reinit1234' })
  })
})
