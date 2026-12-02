// Sourcing : répertoire des entreprises au Congo (public + administration), demandes de recrutement des entreprises
// (formulaire, analyse automatique, validation, suivi de mission), dossiers partagés avec l'entreprise et ses retours,
// suivi des candidatures reçues sur les offres repérées.
import { DECISIONS_RETOUR, ETAPES_SOURCING, HONORAIRES_STATUTS, PRESTATIONS, RELATIONS_ENTREPRISE, STATUTS_DEMANDE, URGENCES } from '../commun/referentiels'
import { candidatsTalentPool, evaluer, lirePoids } from './match'
import { administrateurs as admins, exigerRecruteur, membresEntreprise } from './metier'
import { choix, entier, Env, exec, exigerRole, introuvable, invalide, journaliser, lireJson, listeTextes, maintenant, notifier, texte, tous, uid, un, prochainNumero } from './noyau'
import type { Route } from './routeur'
import { completude, detecterMetier, majRepertoire, normaliser, normaliserNom, slugEntreprise } from './veille'

const url = (v: unknown, nom: string) => {
  const s = texte(v, nom, { max: 300 })
  if (!s) return null
  if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(s)) throw invalide(`${nom} doit être une adresse web complète (https://…).`)
  return s
}

// ---------- Analyse automatique d'une demande de recrutement ----------
// Règles explicables (aucune « IA » opaque) : compétences reconnues dans le texte, niveau d'expérience, métier,
// tests du catalogue en rapport, vivier disponible (candidats consentants compatibles) et offres comparables.
export async function analyserDemande(env: Env, d: any) {
  const texteComplet = [d.titre, d.description, d.missions, d.profil, d.formation].filter(Boolean).join('\n')
  const n = normaliser(texteComplet)
  const obligatoires = lireJson<string[]>(d.competences_obligatoires, [])
  const souhaitees = lireJson<string[]>(d.competences_souhaitees, [])
  // Compétences citées dans le texte et connues de la plateforme (offres, profils, référentiel de base).
  const connues = new Set<string>(['Excel', 'Word', 'SAP', 'Sage', 'SYSCOHADA', 'Anglais', 'Français', 'Permis B', 'AutoCAD', 'Python', 'SQL', 'HSE', 'Management', 'Comptabilité', 'Gestion de projet', 'Soudure', 'Électricité', 'Mécanique', 'Négociation', 'Marketing digital', 'Paie', 'Fiscalité', 'Audit', 'Logistique', 'Maintenance'])
  for (const l of await tous<{ competences: string }>(env, "SELECT competences FROM offres WHERE statut = 'publiee' UNION ALL SELECT competences FROM profils_candidats WHERE competences != '[]' LIMIT 300"))
    for (const c of lireJson<string[]>(l.competences, [])) if (c.length > 2) connues.add(c)
  const detectees = [...connues].filter((c) => !obligatoires.concat(souhaitees).some((x) => normaliser(x) === normaliser(c)) && new RegExp(`\\b${normaliser(c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(n)).slice(0, 12)
  const metier = detecterMetier(texteComplet)
  const exp = d.experience_min ?? null
  const niveau = exp === null ? 'Non précisé' : exp <= 1 ? 'Débutant (0 à 1 an)' : exp <= 4 ? 'Confirmé (2 à 4 ans)' : exp <= 9 ? 'Expérimenté (5 à 9 ans)' : 'Expert (10 ans et plus)'
  const mots = [...obligatoires, ...souhaitees, ...detectees, metier ?? '', d.titre].map(normaliser).filter((m) => m.length > 2)
  const tests = (await tous<any>(env, "SELECT id, titre, categorie, niveau FROM tests WHERE statut = 'publie' AND public = 1"))
    .map((t) => ({ ...t, poids: mots.filter((m) => normaliser(`${t.titre} ${t.categorie ?? ''}`).includes(m) || m.split(' ').some((x) => x.length > 3 && normaliser(t.titre).includes(x))).length }))
    .filter((t) => t.poids > 0)
    .sort((a, b) => b.poids - a.poids)
    .slice(0, 4)
    .map(({ id, titre, niveau: nv }) => ({ id, titre, niveau: nv }))
  // Vivier : candidats consentants, évalués avec la grille Elite Match (compétences, expérience, localisation…).
  const poids = await lirePoids(env)
  const cible = { titre: d.titre, competences: [...obligatoires, ...souhaitees, ...detectees], experience_min: exp, ville: d.ville, pays: d.pays ?? 'CG' }
  const vivier = (await candidatsTalentPool(env, { limite: 800 })).map((x: any) => evaluer(x, cible, poids).score)
  const compatibles = vivier.filter((s) => s >= 60).length
  const offresComparables = (await un<{ n: number }>(env, "SELECT COUNT(*) AS n FROM offres_externes WHERE statut IN ('publiee','expiree') AND (metier = ? OR titre LIKE ?)", metier, `%${(d.titre ?? '').split(/\s+/)[0] ?? ''}%`))?.n ?? 0
  const strategie = [
    compatibles ? `${compatibles} profil(s) du vivier Elite Emploi semblent compatibles (score Elite Match ≥ 60) : présélection prioritaire.` : 'Aucun profil du vivier n’atteint encore 60 % de compatibilité : publication d’une offre Elite Emploi et diffusion ciblée.',
    `Publication de l’offre sur Elite Emploi (fiche, flyer, textes pour les réseaux) et alerte des candidats abonnés${metier ? ` au métier « ${metier} »` : ''}.`,
    tests.length ? `Évaluation avec ${tests.map((t) => `« ${t.titre} »`).join(', ')} avant présentation.` : 'Évaluation par entretien structuré (aucun test du catalogue ne correspond directement).',
    offresComparables ? `${offresComparables} offre(s) comparable(s) repérée(s) sur le marché : repère utile pour le salaire et la concurrence.` : '',
    d.urgence === 'critique' || d.urgence === 'haute' ? 'Urgence élevée : première shortlist visée sous 5 jours ouvrés.' : 'Première shortlist visée sous 10 jours ouvrés.',
  ].filter(Boolean)
  const resume = `${d.nb_postes ?? 1} poste(s) de ${d.titre}${d.ville ? ` à ${d.ville}` : ''}${d.contrat ? `, ${d.contrat.toUpperCase()}` : ''}. ${PRESTATIONS[d.prestation] ?? ''}. Expérience : ${niveau.toLowerCase()}.`
  return {
    resume,
    metier,
    niveau,
    criteres_obligatoires: obligatoires,
    criteres_souhaites: souhaitees,
    competences_detectees: detectees,
    tests_recommandes: tests,
    vivier: { consentants: vivier.length, compatibles },
    offres_comparables: offresComparables,
    strategie,
    genere_le: maintenant(),
  }
}

async function historiqueDemande(env: Env, demandeId: string, acteur: string | null, action: string, detail: string | null, visible = true) {
  await exec(env, 'INSERT INTO demandes_historique (id, demande_id, acteur_id, action, detail, visible_entreprise, cree_le) VALUES (?,?,?,?,?,?,?)', uid(), demandeId, acteur, action, detail, visible ? 1 : 0, maintenant())
}

function lireDemande(b: any) {
  const prestation = choix(b.prestation, 'La prestation', PRESTATIONS, 'recrutement')
  return {
    titre: texte(b.titre, 'L’intitulé du poste', { requis: true, max: 160, min: 3 }),
    nb_postes: entier(b.nb_postes ?? 1, 'Le nombre de postes', { min: 1, max: 500 }) ?? 1,
    prestation,
    contrat: texte(b.contrat, 'Le contrat', { max: 40 }),
    description: texte(b.description, 'La description', { max: 8000 }),
    missions: texte(b.missions, 'Les missions', { max: 8000 }),
    profil: texte(b.profil, 'Le profil', { max: 6000 }),
    competences_obligatoires: JSON.stringify(listeTextes(b.competences_obligatoires, 'Les compétences obligatoires', 30, 60)),
    competences_souhaitees: JSON.stringify(listeTextes(b.competences_souhaitees, 'Les compétences souhaitées', 30, 60)),
    formation: texte(b.formation, 'La formation', { max: 300 }),
    experience_min: entier(b.experience_min, 'L’expérience', { min: 0, max: 40 }),
    langues: JSON.stringify(listeTextes(b.langues, 'Les langues', 10, 40)),
    ville: texte(b.ville, 'La ville', { max: 80 }),
    pays: (texte(b.pays, 'Le pays', { max: 2 }) ?? 'CG').toUpperCase(),
    budget: texte(b.budget, 'Le budget', { max: 160 }),
    avantages: texte(b.avantages, 'Les avantages', { max: 2000 }),
    date_souhaitee: texte(b.date_souhaitee, 'La date souhaitée', { max: 10 }),
    urgence: choix(b.urgence, 'L’urgence', URGENCES, 'normale'),
    fichier_id: texte(b.fichier_id, 'Le document', { max: 60 }),
  }
}
const CHAMPS_DEMANDE = ['titre', 'nb_postes', 'prestation', 'contrat', 'description', 'missions', 'profil', 'competences_obligatoires', 'competences_souhaitees', 'formation', 'experience_min', 'langues', 'ville', 'pays', 'budget', 'avantages', 'date_souhaitee', 'urgence', 'fichier_id'] as const
const demandePublique = (d: any) => ({
  ...d,
  competences_obligatoires: lireJson(d.competences_obligatoires, []),
  competences_souhaitees: lireJson(d.competences_souhaitees, []),
  langues: lireJson(d.langues, []),
  analyse: lireJson(d.analyse, {}),
})

// Profil présenté dans un dossier, limité aux rubriques choisies par l'équipe (et anonymisé si le dossier l'est).
export async function contenuDossier(env: Env, d: any) {
  const ids = lireJson<string[]>(d.candidats, [])
  const champs: string[] = lireJson<any>(d.options, {}).champs ?? []
  const cands = await candidatsTalentPool(env, { ids })
  const profils = []
  for (const [i, x] of cands.entries()) {
    const [exps, forms] = await Promise.all([
      champs.includes('experiences') ? tous<any>(env, 'SELECT poste, entreprise, lieu, debut, fin, description FROM experiences WHERE utilisateur_id = ? ORDER BY ordre', x.id) : [],
      champs.includes('formations') ? tous<any>(env, 'SELECT diplome, etablissement, debut, fin FROM formations WHERE utilisateur_id = ? ORDER BY ordre', x.id) : [],
    ])
    profils.push({
      id: x.id,
      reference: `C-${String(ids.indexOf(x.id) + 1 || i + 1).padStart(2, '0')}`,
      nom: d.anonyme ? null : x.nom,
      email: !d.anonyme && champs.includes('coordonnees') ? x.email : null,
      telephone: !d.anonyme && champs.includes('coordonnees') ? x.telephone : null,
      cv_fichier_id: !d.anonyme && champs.includes('cv') ? x.cv_fichier_id : null,
      titre: x.titre,
      ville: x.ville,
      pays: x.pays,
      resume: x.resume,
      experience_annees: x.experience_annees,
      niveau_etudes: x.niveau_etudes,
      disponibilite: champs.includes('disponibilite') ? x.disponibilite : null,
      competences: champs.includes('competences') ? lireJson(x.competences, []) : [],
      langues: champs.includes('langues') ? lireJson(x.langues, []) : [],
      tests: champs.includes('tests') ? x.tests.map((t: any) => ({ titre: t.titre, pourcentage: t.pourcentage })) : [],
      experiences: d.anonyme ? exps.map((e: any) => ({ ...e, entreprise: e.entreprise ? 'Entreprise confidentielle' : null })) : exps,
      formations: forms,
    })
  }
  return profils
}

export const routesSourcing: Route[] = [
  // ---------- Répertoire public des entreprises ----------
  [
    'GET',
    '/api/repertoire',
    async (c) => {
      const q = c.url.searchParams
      const where = ["statut != 'masquee'", 'nb_offres > 0 OR statut = \'verifiee\'']
      const p: unknown[] = []
      const mots = (q.get('q') ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 4)
      for (const m of mots) (where.push('(nom LIKE ? OR secteur LIKE ? OR activites LIKE ?)'), p.push(`%${m}%`, `%${m}%`, `%${m}%`))
      if (q.get('ville')) (where.push('(ville = ? OR villes LIKE ?)'), p.push(q.get('ville'), `%"${q.get('ville')}"%`))
      if (q.get('secteur')) (where.push('secteur = ?'), p.push(q.get('secteur')))
      if (q.get('actives') === '1') where.push('nb_offres_actives > 0')
      const w = where.map((x) => `(${x})`).join(' AND ')
      const page = Math.max(1, Number(q.get('page') ?? 1) || 1)
      const [items, total, secteurs] = await Promise.all([
        tous<any>(c.env, `SELECT id, slug, nom, secteur, ville, villes, nb_offres, nb_offres_actives, derniere_offre_le, logo_fichier_id, statut FROM repertoire_entreprises WHERE ${w} ORDER BY nb_offres_actives DESC, derniere_offre_le DESC LIMIT 24 OFFSET ?`, ...p, (page - 1) * 24),
        un<{ n: number }>(c.env, `SELECT COUNT(*) AS n FROM repertoire_entreprises WHERE ${w}`, ...p),
        tous<any>(c.env, "SELECT secteur, COUNT(*) AS n FROM repertoire_entreprises WHERE statut != 'masquee' AND secteur IS NOT NULL GROUP BY secteur ORDER BY n DESC LIMIT 30"),
      ])
      return { items: items.map((r) => ({ ...r, villes: lireJson(r.villes, []) })), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 24)), secteurs }
    },
  ],
  [
    'GET',
    '/api/repertoire/:slug',
    async (c) => {
      const r = await un<any>(c.env, "SELECT * FROM repertoire_entreprises WHERE slug = ? AND statut != 'masquee'", c.params.slug)
      if (!r) throw introuvable('Cette entreprise n’est pas dans le répertoire.')
      const [offres, historique] = await Promise.all([
        tous<any>(c.env, "SELECT id, titre, ville, contrat, date_limite, detectee_le, metier FROM offres_externes WHERE repertoire_id = ? AND statut = 'publiee' AND doublon_de IS NULL ORDER BY detectee_le DESC LIMIT 50", r.id),
        un<{ n: number }>(c.env, "SELECT COUNT(*) AS n FROM offres_externes WHERE repertoire_id = ? AND doublon_de IS NULL", r.id),
      ])
      // Coordonnées : seules celles que l'équipe a vérifiées comme publiques et destinées au recrutement sont affichées.
      return {
        entreprise: {
          slug: r.slug,
          nom: r.nom,
          nom_commercial: r.nom_commercial,
          secteur: r.secteur,
          activites: r.activites,
          presentation: r.presentation,
          // Candidature uniquement sur Elite Emploi : ni lien vers d'autres sites, ni canal de candidature direct.
          site: null,
          page_carriere: null,
          ville: r.ville,
          villes: lireJson(r.villes, []),
          adresse: r.statut === 'verifiee' ? r.adresse : null,
          email_recrutement: null,
          logo_fichier_id: r.logo_fichier_id,
          metiers: lireJson(r.metiers, []),
          competences: lireJson(r.competences, []),
          sources: [],
          nb_offres: historique?.n ?? 0,
          premiere_offre_le: r.premiere_offre_le,
          derniere_offre_le: r.derniere_offre_le,
          verifiee: r.statut === 'verifiee',
        },
        offres,
      }
    },
  ],

  // ---------- Répertoire : administration ----------
  [
    'GET',
    '/api/admin/repertoire',
    async (c) => {
      exigerRole(c, 'admin')
      // Le robot met le répertoire à jour toutes les 30 minutes ; on rattache aussi tout de suite les offres en attente.
      if (await un(c.env, 'SELECT 1 FROM offres_externes WHERE repertoire_id IS NULL AND entreprise IS NOT NULL AND doublon_de IS NULL LIMIT 1')) await majRepertoire(c.env, 30)
      const q = c.url.searchParams
      const where: string[] = ['1=1']
      const p: unknown[] = []
      if (q.get('q')) (where.push('nom LIKE ?'), p.push(`%${q.get('q')}%`))
      if (q.get('filtre') === 'incompletes') where.push('completude < 60')
      if (q.get('filtre') === 'actives') where.push('nb_offres_actives > 0')
      if (q.get('filtre') === 'verifiees') where.push("statut = 'verifiee'")
      if (q.get('filtre') === 'masquees') where.push("statut = 'masquee'")
      if (q.get('relation')) (where.push('relation = ?'), p.push(q.get('relation')))
      const page = Math.max(1, Number(q.get('page') ?? 1) || 1)
      const w = where.join(' AND ')
      const [items, total, stats] = await Promise.all([
        tous<any>(c.env, `SELECT * FROM repertoire_entreprises WHERE ${w} ORDER BY nb_offres_actives DESC, nb_offres DESC, nom LIMIT 30 OFFSET ?`, ...p, (page - 1) * 30),
        un<{ n: number }>(c.env, `SELECT COUNT(*) AS n FROM repertoire_entreprises WHERE ${w}`, ...p),
        un<any>(c.env, "SELECT COUNT(*) AS total, SUM(completude < 60) AS incompletes, SUM(statut = 'verifiee') AS verifiees, SUM(nb_offres_actives > 0) AS actives, SUM(relation = 'cliente') AS clientes, SUM(relation IN ('prospect','contactee')) AS prospects FROM repertoire_entreprises"),
      ])
      return { items: items.map((r) => ({ ...r, villes: lireJson(r.villes, []), metiers: lireJson(r.metiers, []), sources: lireJson(r.sources, []) })), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 30)), stats }
    },
  ],
  [
    'PUT',
    '/api/admin/repertoire/:id',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const r = await un<any>(c.env, 'SELECT * FROM repertoire_entreprises WHERE id = ?', c.params.id)
      if (!r) throw introuvable()
      const maj = {
        nom: texte(b.nom, 'Le nom', { requis: true, max: 160 }),
        nom_commercial: texte(b.nom_commercial, 'Le nom commercial', { max: 160 }),
        secteur: texte(b.secteur, 'Le secteur', { max: 120 }),
        activites: texte(b.activites, 'Les activités', { max: 1500 }),
        presentation: texte(b.presentation, 'La présentation', { max: 4000 }),
        site: url(b.site, 'Le site'),
        page_carriere: url(b.page_carriere, 'La page carrière'),
        ville: texte(b.ville, 'La ville', { max: 80 }),
        adresse: texte(b.adresse, 'L’adresse', { max: 300 }),
        email_recrutement: b.email_recrutement ? texte(b.email_recrutement, 'L’e-mail', { max: 160 }) : null,
        relation: choix(b.relation, 'La relation', RELATIONS_ENTREPRISE, r.relation),
        statut: choix(b.statut, 'Le statut', ['detectee', 'verifiee', 'masquee'] as const, r.statut),
        logo_fichier_id: texte(b.logo_fichier_id, 'Le logo', { max: 60 }),
      }
      const t = maintenant()
      await exec(
        c.env,
        'UPDATE repertoire_entreprises SET nom = ?, nom_commercial = ?, secteur = ?, activites = ?, presentation = ?, site = ?, page_carriere = ?, ville = ?, adresse = ?, email_recrutement = ?, relation = ?, statut = ?, logo_fichier_id = ?, completude = ?, maj_le = ? WHERE id = ?',
        maj.nom,
        maj.nom_commercial,
        maj.secteur,
        maj.activites,
        maj.presentation,
        maj.site,
        maj.page_carriere,
        maj.ville,
        maj.adresse,
        maj.email_recrutement,
        maj.relation,
        maj.statut,
        maj.logo_fichier_id,
        completude(maj),
        t,
        r.id,
      )
      await journaliser(c.env, u.id, 'repertoire.modifie', 'repertoire', r.id, { statut: maj.statut, relation: maj.relation })
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/repertoire',
    async (c) => {
      // Ajout manuel (entreprise identifiée par l'équipe, sans offre détectée).
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const nom = texte(b.nom, 'Le nom', { requis: true, max: 160, min: 2 })!
      const norme = normaliserNom(nom)
      if (await un(c.env, 'SELECT 1 FROM repertoire_entreprises WHERE nom_normalise = ?', norme)) throw invalide('Cette entreprise est déjà dans le répertoire.')
      let slug = slugEntreprise(nom)
      if (await un(c.env, 'SELECT 1 FROM repertoire_entreprises WHERE slug = ?', slug)) slug = `${slug}-${uid().slice(0, 6)}`
      const id = uid()
      const t = maintenant()
      const fiche = { secteur: texte(b.secteur, 'Le secteur', { max: 120 }), site: url(b.site, 'Le site'), ville: texte(b.ville, 'La ville', { max: 80 }) }
      await exec(c.env, "INSERT INTO repertoire_entreprises (id, slug, nom, nom_normalise, secteur, site, ville, relation, statut, completude, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,'detectee',?,?,?)", id, slug, nom, norme, fiche.secteur, fiche.site, fiche.ville, choix(b.relation, 'La relation', RELATIONS_ENTREPRISE, 'prospect'), completude(fiche), t, t)
      await journaliser(c.env, u.id, 'repertoire.ajoute', 'repertoire', id)
      return { id, slug }
    },
  ],

  // ---------- Demandes de recrutement : espace entreprise ----------
  [
    'GET',
    '/api/recruteur/demandes',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const rows = await tous<any>(c.env, 'SELECT * FROM demandes_recrutement WHERE entreprise_id = ? ORDER BY cree_le DESC LIMIT 200', ent.entreprise_id)
      return rows.map((d) => {
        const x = demandePublique(d)
        delete x.notes_internes
        return x
      })
    },
  ],
  [
    'POST',
    '/api/recruteur/demandes',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const b = await c.corps()
      const d = lireDemande(b)
      const id = uid()
      const t = maintenant()
      const nb = (await un<{ n: number }>(c.env, 'SELECT COUNT(*) AS n FROM demandes_recrutement'))?.n ?? 0
      const reference = `DR-${t.slice(0, 4)}-${String(nb + 1).padStart(4, '0')}`
      const analyse = await analyserDemande(c.env, { ...d })
      await exec(
        c.env,
        `INSERT INTO demandes_recrutement (id, reference, entreprise_id, auteur_id, ${CHAMPS_DEMANDE.join(', ')}, analyse, statut, cree_le, maj_le) VALUES (?,?,?,?,${CHAMPS_DEMANDE.map(() => '?').join(',')},?,?,?,?)`,
        id,
        reference,
        ent.entreprise_id,
        user.id,
        ...CHAMPS_DEMANDE.map((k) => (d as any)[k]),
        JSON.stringify(analyse),
        'analysee',
        t,
        t,
      )
      await historiqueDemande(c.env, id, user.id, 'soumise', `Demande soumise par ${user.nom}`)
      await historiqueDemande(c.env, id, null, 'analysee', 'Analyse automatique du besoin générée : à valider par l’entreprise.')
      await notifier(c.env, await admins(c.env), 'demande', `Nouvelle demande de recrutement : ${d.titre}`, `${ent.nom} · ${d.nb_postes} poste(s)`, `/admin/demandes/${id}`)
      await journaliser(c.env, user.id, 'demande.soumise', 'demande', id, { reference })
      return { id, reference }
    },
  ],
  [
    'GET',
    '/api/recruteur/demandes/:id',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const d = await un<any>(c.env, 'SELECT * FROM demandes_recrutement WHERE id = ? AND entreprise_id = ?', c.params.id, ent.entreprise_id)
      if (!d) throw introuvable()
      const [historique, dossiers] = await Promise.all([
        tous(c.env, 'SELECT h.action, h.detail, h.cree_le, u.nom AS acteur FROM demandes_historique h LEFT JOIN utilisateurs u ON u.id = h.acteur_id WHERE h.demande_id = ? AND h.visible_entreprise = 1 ORDER BY h.cree_le DESC', d.id),
        tous<any>(c.env, "SELECT id, titre, transmis_le, candidats FROM dossiers WHERE demande_id = ? AND entreprise_id = ? AND statut = 'transmis' ORDER BY transmis_le DESC", d.id, ent.entreprise_id),
      ])
      const x = demandePublique(d)
      delete x.notes_internes
      return { demande: x, historique, dossiers: dossiers.map((o) => ({ ...o, candidats: lireJson(o.candidats, []).length })) }
    },
  ],
  [
    'PUT',
    '/api/recruteur/demandes/:id',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const d0 = await un<any>(c.env, 'SELECT * FROM demandes_recrutement WHERE id = ? AND entreprise_id = ?', c.params.id, ent.entreprise_id)
      if (!d0) throw introuvable()
      if (!['soumise', 'analysee'].includes(d0.statut)) throw invalide('La demande est déjà validée : contactez Agence Elite pour la modifier.')
      const d = lireDemande(await c.corps())
      const analyse = await analyserDemande(c.env, d)
      await exec(c.env, `UPDATE demandes_recrutement SET ${CHAMPS_DEMANDE.map((k) => `${k} = ?`).join(', ')}, analyse = ?, statut = 'analysee', maj_le = ? WHERE id = ?`, ...CHAMPS_DEMANDE.map((k) => (d as any)[k]), JSON.stringify(analyse), maintenant(), d0.id)
      await historiqueDemande(c.env, d0.id, user.id, 'modifiee', 'Demande modifiée, analyse mise à jour.')
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/recruteur/demandes/:id/valider',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const d = await un<any>(c.env, "SELECT * FROM demandes_recrutement WHERE id = ? AND entreprise_id = ? AND statut IN ('soumise','analysee')", c.params.id, ent.entreprise_id)
      if (!d) throw invalide('Cette demande ne peut plus être validée.')
      const t = maintenant()
      const mission = d.numero_mission ?? (await prochainNumero(c.env, 'MR', 3))
      await exec(c.env, "UPDATE demandes_recrutement SET statut = 'validee', validee_le = ?, numero_mission = ?, maj_le = ? WHERE id = ?", t, mission, t, d.id)
      await historiqueDemande(c.env, d.id, user.id, 'validee', `Analyse validée par l’entreprise : mission ${mission} ouverte, le recrutement peut démarrer.`)
      await notifier(c.env, await admins(c.env), 'demande', `Mission ${mission} : ${d.titre}`, ent.nom, `/admin/demandes/${d.id}`)
      return { ok: true, numero_mission: mission }
    },
  ],
  [
    'POST',
    '/api/recruteur/demandes/:id/annuler',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const d = await un<any>(c.env, "SELECT id, titre FROM demandes_recrutement WHERE id = ? AND entreprise_id = ? AND statut NOT IN ('pourvue','annulee')", c.params.id, ent.entreprise_id)
      if (!d) throw introuvable()
      const t = maintenant()
      await exec(c.env, "UPDATE demandes_recrutement SET statut = 'annulee', cloturee_le = ?, maj_le = ? WHERE id = ?", t, t, d.id)
      await historiqueDemande(c.env, d.id, user.id, 'annulee', texte((await c.corps()).motif, 'Le motif', { max: 500 }) ?? 'Demande annulée par l’entreprise.')
      await notifier(c.env, await admins(c.env), 'demande', `Demande annulée : ${d.titre}`, ent.nom, `/admin/demandes/${d.id}`)
      return { ok: true }
    },
  ],

  // ---------- Dossiers partagés avec l'entreprise ----------
  [
    'GET',
    '/api/recruteur/dossiers',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const rows = await tous<any>(
        c.env,
        `SELECT d.id, d.titre, d.transmis_le, d.candidats, d.demande_id, dr.reference, (SELECT COUNT(*) FROM dossiers_retours r WHERE r.dossier_id = d.id) AS retours
         FROM dossiers d LEFT JOIN demandes_recrutement dr ON dr.id = d.demande_id WHERE d.entreprise_id = ? AND d.statut = 'transmis' ORDER BY d.transmis_le DESC LIMIT 100`,
        ent.entreprise_id,
      )
      return rows.map((d) => ({ ...d, candidats: lireJson(d.candidats, []).length }))
    },
  ],
  [
    'GET',
    '/api/recruteur/dossiers/:id',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const d = await un<any>(c.env, "SELECT * FROM dossiers WHERE id = ? AND entreprise_id = ? AND statut = 'transmis'", c.params.id, ent.entreprise_id)
      if (!d) throw introuvable()
      const profils = await contenuDossier(c.env, d)
      const retours = await tous<any>(c.env, 'SELECT r.candidat_id, r.decision, r.commentaire, r.cree_le, u.nom AS auteur FROM dossiers_retours r JOIN utilisateurs u ON u.id = r.auteur_id WHERE r.dossier_id = ? ORDER BY r.cree_le DESC', d.id)
      return { dossier: { id: d.id, titre: d.titre, transmis_le: d.transmis_le, anonyme: Boolean(d.anonyme), demande_id: d.demande_id }, profils, retours }
    },
  ],
  [
    'POST',
    '/api/recruteur/dossiers/:id/retours',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const d = await un<any>(c.env, "SELECT * FROM dossiers WHERE id = ? AND entreprise_id = ? AND statut = 'transmis'", c.params.id, ent.entreprise_id)
      if (!d) throw introuvable()
      const b = await c.corps()
      const candidat = String(b.candidat_id ?? '')
      if (!lireJson<string[]>(d.candidats, []).includes(candidat)) throw invalide('Ce profil ne fait pas partie du dossier.')
      const decision = choix(b.decision, 'La décision', DECISIONS_RETOUR)
      const commentaire = texte(b.commentaire, 'Le commentaire', { max: 2000, requis: decision === 'informations' || decision === 'commentaire' })
      const t = maintenant()
      await exec(c.env, 'INSERT INTO dossiers_retours (id, dossier_id, candidat_id, auteur_id, decision, commentaire, cree_le) VALUES (?,?,?,?,?,?,?)', uid(), d.id, candidat, user.id, decision, commentaire, t)
      if (d.demande_id) {
        await historiqueDemande(c.env, d.demande_id, user.id, `retour_${decision}`, `${DECISIONS_RETOUR[decision]} (dossier « ${d.titre} »)${commentaire ? ` : ${commentaire}` : ''}`)
        if (decision === 'recrute') await exec(c.env, 'UPDATE demandes_recrutement SET profils_places = profils_places + 1, maj_le = ? WHERE id = ?', t, d.demande_id)
      }
      await notifier(c.env, await admins(c.env), 'retour', `${ent.nom} : ${DECISIONS_RETOUR[decision]}`, d.titre, `/admin/dossiers/${d.id}`)
      await journaliser(c.env, user.id, 'dossier.retour', 'dossier', d.id, { decision })
      return { ok: true }
    },
  ],

  // ---------- Demandes de recrutement : administration (missions) ----------
  [
    'GET',
    '/api/admin/demandes',
    async (c) => {
      exigerRole(c, 'admin')
      const statut = c.url.searchParams.get('statut')
      const rows = await tous<any>(
        c.env,
        `SELECT d.*, e.nom AS entreprise_nom, u.nom AS responsable_nom, (SELECT COUNT(*) FROM dossiers x WHERE x.demande_id = d.id) AS nb_dossiers
         FROM demandes_recrutement d JOIN entreprises e ON e.id = d.entreprise_id LEFT JOIN utilisateurs u ON u.id = d.responsable_id
         ${statut ? 'WHERE d.statut = ?' : ''} ORDER BY CASE d.urgence WHEN 'critique' THEN 0 WHEN 'haute' THEN 1 ELSE 2 END, d.maj_le DESC LIMIT 300`,
        ...(statut ? [statut] : []),
      )
      const stats = await tous(c.env, 'SELECT statut, COUNT(*) AS n FROM demandes_recrutement GROUP BY statut')
      return { items: rows.map(demandePublique), stats }
    },
  ],
  [
    'GET',
    '/api/admin/demandes/:id',
    async (c) => {
      exigerRole(c, 'admin')
      const d = await un<any>(c.env, 'SELECT d.*, e.nom AS entreprise_nom, e.slug AS entreprise_slug FROM demandes_recrutement d JOIN entreprises e ON e.id = d.entreprise_id WHERE d.id = ?', c.params.id)
      if (!d) throw introuvable()
      const [historique, dossiers, membres, equipe] = await Promise.all([
        tous(c.env, 'SELECT h.action, h.detail, h.cree_le, h.visible_entreprise, u.nom AS acteur FROM demandes_historique h LEFT JOIN utilisateurs u ON u.id = h.acteur_id WHERE h.demande_id = ? ORDER BY h.cree_le DESC', d.id),
        tous<any>(c.env, 'SELECT id, titre, statut, transmis_le, candidats, (SELECT COUNT(*) FROM dossiers_retours r WHERE r.dossier_id = dossiers.id) AS retours FROM dossiers WHERE demande_id = ? ORDER BY maj_le DESC', d.id),
        tous(c.env, 'SELECT u.nom, u.email, m.role FROM entreprise_membres m JOIN utilisateurs u ON u.id = m.utilisateur_id WHERE m.entreprise_id = ?', d.entreprise_id),
        tous(c.env, "SELECT id, nom FROM utilisateurs WHERE role = 'admin' AND statut = 'actif' ORDER BY nom"),
      ])
      return { demande: demandePublique(d), historique, dossiers: dossiers.map((o) => ({ ...o, candidats: lireJson(o.candidats, []).length })), membres, equipe }
    },
  ],
  [
    'PUT',
    '/api/admin/demandes/:id',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const d = await un<any>(c.env, 'SELECT * FROM demandes_recrutement WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const statut = choix(b.statut, 'Le statut', STATUTS_DEMANDE, d.statut)
      const t = maintenant()
      const honoraires = b.honoraires === '' || b.honoraires === null || b.honoraires === undefined ? null : entier(b.honoraires, 'Les honoraires', { min: 0, max: 1e10 })
      await exec(
        c.env,
        'UPDATE demandes_recrutement SET statut = ?, responsable_id = ?, honoraires = ?, honoraires_statut = ?, notes_internes = ?, cloturee_le = CASE WHEN ? IN (\'pourvue\',\'annulee\') THEN COALESCE(cloturee_le, ?) ELSE NULL END, maj_le = ? WHERE id = ?',
        statut,
        b.responsable_id ? String(b.responsable_id) : null,
        honoraires,
        choix(b.honoraires_statut, 'Le statut des honoraires', HONORAIRES_STATUTS, d.honoraires_statut),
        texte(b.notes_internes, 'Les notes', { max: 6000 }),
        statut,
        t,
        t,
        d.id,
      )
      if (statut !== d.statut) {
        await historiqueDemande(c.env, d.id, u.id, `statut_${statut}`, `Statut : ${STATUTS_DEMANDE[statut]}`)
        await notifier(c.env, (await membresEntreprise(c.env, d.entreprise_id)), 'demande', `Votre demande « ${d.titre} » : ${STATUTS_DEMANDE[statut]}`, undefined, `/recruteur/demandes/${d.id}`)
      }
      await journaliser(c.env, u.id, 'demande.modifiee', 'demande', d.id, { statut })
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/demandes/:id/analyse',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const d = await un<any>(c.env, 'SELECT * FROM demandes_recrutement WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const analyse = await analyserDemande(c.env, d)
      await exec(c.env, 'UPDATE demandes_recrutement SET analyse = ?, maj_le = ? WHERE id = ?', JSON.stringify(analyse), maintenant(), d.id)
      await historiqueDemande(c.env, d.id, u.id, 'analyse_actualisee', 'Analyse actualisée (vivier et offres du marché).', false)
      return analyse
    },
  ],
  [
    'POST',
    '/api/admin/demandes/:id/note',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const d = await un<any>(c.env, 'SELECT id, entreprise_id, titre FROM demandes_recrutement WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const visible = b.visible === true
      await historiqueDemande(c.env, d.id, u.id, visible ? 'message' : 'note', texte(b.texte, 'Le texte', { requis: true, max: 3000 }), visible)
      if (visible) await notifier(c.env, (await membresEntreprise(c.env, d.entreprise_id)), 'demande', `Agence Elite : ${d.titre}`, String(b.texte).slice(0, 140), `/recruteur/demandes/${d.id}`)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/dossiers/:id/partager',
    async (c) => {
      // Partage d'un dossier dans l'espace d'une entreprise inscrite (les rubriques et l'anonymat du dossier s'appliquent).
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const d = await un<any>(c.env, 'SELECT * FROM dossiers WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const ent = await un<any>(c.env, 'SELECT id, nom FROM entreprises WHERE id = ?', String(b.entreprise_id ?? ''))
      if (!ent) throw invalide('Choisissez une entreprise inscrite.')
      const demande = b.demande_id ? await un<any>(c.env, 'SELECT id FROM demandes_recrutement WHERE id = ? AND entreprise_id = ?', String(b.demande_id), ent.id) : null
      const t = maintenant()
      const ids = (await candidatsTalentPool(c.env, { ids: lireJson<string[]>(d.candidats, []) })).map((x: any) => x.id)
      if (!ids.length) throw invalide('Aucun candidat présentable dans ce dossier.')
      await exec(c.env, "UPDATE dossiers SET statut = 'transmis', entreprise_id = ?, demande_id = ?, destinataire = ?, transmis_le = ?, maj_le = ? WHERE id = ?", ent.id, demande?.id ?? d.demande_id ?? null, ent.nom, t, t, d.id)
      for (const id of ids) await exec(c.env, 'INSERT INTO presentations (id, dossier_id, candidat_id, destinataire, nominative, acteur_id, cree_le) VALUES (?,?,?,?,?,?,?)', uid(), d.id, id, ent.nom, d.anonyme ? 0 : 1, u.id, t)
      if (demande) {
        await exec(c.env, "UPDATE demandes_recrutement SET statut = CASE WHEN statut IN ('validee','en_cours','analysee','soumise') THEN 'presentee' ELSE statut END, maj_le = ? WHERE id = ?", t, demande.id)
        await historiqueDemande(c.env, demande.id, u.id, 'dossier_partage', `${ids.length} profil(s) présenté(s) : « ${d.titre} »`)
      }
      await notifier(c.env, (await membresEntreprise(c.env, ent.id)), 'dossier', `Agence Elite vous présente ${ids.length} profil(s)`, d.titre, `/recruteur/dossiers/${d.id}`)
      await journaliser(c.env, u.id, 'dossier.partage', 'dossier', d.id, { entreprise: ent.id, candidats: ids.length })
      return { ok: true }
    },
  ],
  [
    'GET',
    '/api/admin/dossiers/:id/retours',
    async (c) => {
      exigerRole(c, 'admin')
      return tous(c.env, 'SELECT r.candidat_id, r.decision, r.commentaire, r.cree_le, u.nom AS auteur FROM dossiers_retours r JOIN utilisateurs u ON u.id = r.auteur_id WHERE r.dossier_id = ? ORDER BY r.cree_le DESC', c.params.id)
    },
  ],
  [
    'GET',
    '/api/admin/entreprises-inscrites',
    async (c) => {
      exigerRole(c, 'admin')
      return tous(c.env, "SELECT id, nom FROM entreprises WHERE nature != 'plateforme' ORDER BY nom LIMIT 500")
    },
  ],

  // ---------- Candidatures reçues sur les offres repérées : étapes de sourcing ----------
  [
    'PUT',
    '/api/admin/candidatures-externes/:id/etape',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const ce = await un<any>(c.env, 'SELECT ce.*, oe.titre FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id WHERE ce.id = ?', c.params.id)
      if (!ce) throw introuvable()
      const etape = choix(b.etape, 'L’étape', ETAPES_SOURCING)
      const t = maintenant()
      await exec(c.env, 'UPDATE candidatures_externes SET etape = ?, note_interne = COALESCE(?, note_interne), maj_le = ? WHERE id = ?', etape, texte(b.note, 'La note', { max: 3000 }), t, ce.id)
      if (etape !== ce.etape && ['preselectionnee', 'presentee', 'entretien', 'retenue', 'non_retenue'].includes(etape))
        await notifier(c.env, [ce.candidat_id], 'candidature', `Votre candidature « ${ce.titre} »`, `Étape : ${ETAPES_SOURCING[etape]}`, '/espace/candidatures')
      await journaliser(c.env, u.id, 'candidature_externe.etape', 'candidature_externe', ce.id, { etape })
      return { ok: true }
    },
  ],
]
