// Espace candidat : profil complet, CV, candidatures, favoris, alertes, tests assignés, entretiens.
import { DISPONIBILITES, NIVEAUX_ETUDES } from '../commun/referentiels'
import { evenement, membresEntreprise, nomEtapeCandidat, recalculerScore, recalculerScoresCandidat } from './metier'
import {
  choix,
  Ctx,
  entier,
  exec,
  exigerRole,
  introuvable,
  invalide,
  journaliser,
  lireJson,
  listeTextes,
  maintenant,
  notifier,
  texte,
  tous,
  uid,
  un,
  prochainNumero,
} from './noyau'
import type { Route } from './routeur'

export async function profilComplet(c: Ctx, id: string) {
  const [u, p, experiences, formations] = await Promise.all([
    un<any>(c.env, 'SELECT id, nom, email, telephone, cree_le FROM utilisateurs WHERE id = ?', id),
    un<any>(c.env, 'SELECT * FROM profils_candidats WHERE utilisateur_id = ?', id),
    tous(c.env, 'SELECT * FROM experiences WHERE utilisateur_id = ? ORDER BY ordre, debut DESC', id),
    tous(c.env, 'SELECT * FROM formations WHERE utilisateur_id = ? ORDER BY ordre, debut DESC', id),
  ])
  if (!u) throw introuvable('Profil introuvable.')
  const cv = p?.cv_fichier_id ? await un(c.env, 'SELECT id, nom, taille, cree_le FROM fichiers WHERE id = ?', p.cv_fichier_id) : null
  const tests = await tous(
    c.env,
    `SELECT p.test_id, t.titre, t.categorie, MAX(p.pourcentage) AS meilleur, MAX(p.termine_le) AS dernier, MAX(p.reussi) AS reussi
     FROM passages p JOIN tests t ON t.id = p.test_id WHERE p.candidat_id = ? AND p.statut = 'termine' GROUP BY p.test_id ORDER BY dernier DESC`,
    id,
  )
  return {
    ...u,
    profil: p ? { ...p, competences: lireJson(p.competences, []), langues: lireJson(p.langues, []) } : null,
    experiences,
    formations,
    cv,
    tests,
    completude: completude(p, experiences.length, formations.length),
  }
}

function completude(p: any, nbExp: number, nbForm: number) {
  if (!p) return { pourcentage: 0, manque: ['Profil'] }
  const points: [boolean, string][] = [
    [Boolean(p.titre), 'Titre du profil'],
    [Boolean(p.resume), 'Résumé'],
    [Boolean(p.cv_fichier_id), 'CV'],
    [Boolean(p.ville && p.pays), 'Ville et pays'],
    [lireJson<string[]>(p.competences, []).length >= 3, 'Au moins 3 compétences'],
    [lireJson<unknown[]>(p.langues, []).length > 0, 'Langues'],
    [nbExp > 0, 'Expérience'],
    [nbForm > 0, 'Formation'],
    [Boolean(p.disponibilite), 'Disponibilité'],
  ]
  return { pourcentage: Math.round((100 * points.filter(([ok]) => ok).length) / points.length), manque: points.filter(([ok]) => !ok).map(([, n]) => n) }
}

function lireLangues(v: unknown) {
  if (!Array.isArray(v)) return []
  return v.slice(0, 10).map((l: any) => ({ langue: String(l?.langue ?? '').slice(0, 40), niveau: String(l?.niveau ?? '').slice(0, 30) })).filter((l) => l.langue)
}

export const routesCandidat: Route[] = [
  ['GET', '/api/candidat/profil', async (c) => profilComplet(c, exigerRole(c, 'candidat').id)],

  [
    'PUT',
    '/api/candidat/profil',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const b = await c.corps()
      const t = maintenant()
      if (!(await un(c.env, 'SELECT 1 FROM profils_candidats WHERE utilisateur_id = ?', u.id))) await exec(c.env, 'INSERT INTO profils_candidats (utilisateur_id, maj_le) VALUES (?,?)', u.id, t)
      await exec(
        c.env,
        `UPDATE profils_candidats SET titre = ?, resume = ?, pays = ?, ville = ?, disponibilite = ?, pretentions = ?, devise = ?, mobilite = ?,
           experience_annees = ?, niveau_etudes = ?, visibilite = ?, competences = ?, langues = ?, linkedin = ?, maj_le = ? WHERE utilisateur_id = ?`,
        texte(b.titre, 'Le titre', { max: 120 }),
        texte(b.resume, 'Le résumé', { max: 3000 }),
        texte(b.pays, 'Le pays', { max: 2 }),
        texte(b.ville, 'La ville', { max: 80 }),
        b.disponibilite ? choix(b.disponibilite, 'La disponibilité', DISPONIBILITES) : null,
        entier(b.pretentions, 'Les prétentions', { min: 0, max: 1e10 }),
        texte(b.devise, 'La devise', { max: 3 }),
        texte(b.mobilite, 'La mobilité', { max: 200 }),
        entier(b.experience_annees, "Les années d'expérience", { min: 0, max: 60 }),
        b.niveau_etudes ? choix(b.niveau_etudes, "Le niveau d'études", NIVEAUX_ETUDES) : null,
        choix(b.visibilite, 'La visibilité', ['privee', 'recruteurs'] as const, 'recruteurs'),
        JSON.stringify(listeTextes(b.competences, 'Les compétences', 40, 60)),
        JSON.stringify(lireLangues(b.langues)),
        texte(b.linkedin, 'Le lien LinkedIn', { max: 200 }),
        t,
        u.id,
      )
      if (b.nom || b.telephone !== undefined) {
        await exec(c.env, 'UPDATE utilisateurs SET nom = COALESCE(?, nom), telephone = ? WHERE id = ?', texte(b.nom, 'Le nom', { max: 120, min: 2 }), texte(b.telephone, 'Le téléphone', { max: 30 }), u.id)
      }
      await recalculerScoresCandidat(c.env, u.id)
      return profilComplet(c, u.id)
    },
  ],

  // Expériences et formations : on remplace la liste entière (l'écran envoie toutes les lignes).
  [
    'PUT',
    '/api/candidat/parcours',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const b = await c.corps()
      const exps = Array.isArray(b.experiences) ? b.experiences.slice(0, 30) : []
      const forms = Array.isArray(b.formations) ? b.formations.slice(0, 20) : []
      const req = [c.env.DB.prepare('DELETE FROM experiences WHERE utilisateur_id = ?').bind(u.id), c.env.DB.prepare('DELETE FROM formations WHERE utilisateur_id = ?').bind(u.id)]
      exps.forEach((e: any, i: number) =>
        req.push(
          c.env.DB.prepare('INSERT INTO experiences (id, utilisateur_id, poste, entreprise, lieu, debut, fin, description, ordre) VALUES (?,?,?,?,?,?,?,?,?)').bind(
            uid(),
            u.id,
            texte(e.poste, 'Le poste', { requis: true, max: 120 }),
            texte(e.entreprise, "L'entreprise", { max: 120 }),
            texte(e.lieu, 'Le lieu', { max: 80 }),
            texte(e.debut, 'Le début', { max: 10 }),
            texte(e.fin, 'La fin', { max: 10 }),
            texte(e.description, 'La description', { max: 2000 }),
            i,
          ),
        ),
      )
      forms.forEach((f: any, i: number) =>
        req.push(
          c.env.DB.prepare('INSERT INTO formations (id, utilisateur_id, diplome, etablissement, debut, fin, description, ordre) VALUES (?,?,?,?,?,?,?,?)').bind(
            uid(),
            u.id,
            texte(f.diplome, 'Le diplôme', { requis: true, max: 160 }),
            texte(f.etablissement, "L'établissement", { max: 160 }),
            texte(f.debut, 'Le début', { max: 10 }),
            texte(f.fin, 'La fin', { max: 10 }),
            texte(f.description, 'La description', { max: 1000 }),
            i,
          ),
        ),
      )
      await c.env.DB.batch(req)
      await recalculerScoresCandidat(c.env, u.id)
      return profilComplet(c, u.id)
    },
  ],

  [
    'GET',
    '/api/candidat/tableau-de-bord',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const [profil, candidatures, tests, entretiens, recommandees] = await Promise.all([
        profilComplet(c, u.id),
        tous(c.env, "SELECT etape, COUNT(*) AS n FROM candidatures WHERE candidat_id = ? GROUP BY etape", u.id),
        tous(
          c.env,
          `SELECT a.id, a.date_limite, t.id AS test_id, t.titre, t.duree_minutes, o.titre AS offre FROM assignations a JOIN tests t ON t.id = a.test_id
           LEFT JOIN candidatures ca ON ca.id = a.candidature_id LEFT JOIN offres o ON o.id = ca.offre_id
           WHERE a.candidat_id = ? AND a.statut = 'a_faire' ORDER BY a.cree_le DESC`,
          u.id,
        ),
        tous(
          c.env,
          `SELECT en.id, en.titre, en.debut, en.type, en.statut, o.titre AS offre FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id
           JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND en.statut IN ('planifie','confirme') AND en.debut >= ? ORDER BY en.debut LIMIT 5`,
          u.id,
          new Date(Date.now() - 3600_000).toISOString(),
        ),
        offresRecommandees(c, u.id),
      ])
      return { profil, candidatures, tests, entretiens, recommandees }
    },
  ],

  [
    'GET',
    '/api/candidat/candidatures',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const rows = await tous<any>(
        c.env,
        `SELECT ca.id, ca.reference, ca.etape, ca.cree_le, ca.maj_le, ca.score, o.id AS offre_id, o.reference AS offre_reference, o.titre, o.ville, o.pays, o.contrat, o.statut AS offre_statut,
                CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom,
                (SELECT COUNT(*) FROM assignations a WHERE a.candidature_id = ca.id AND a.statut = 'a_faire') AS tests_a_faire,
                cv.id AS conversation_id,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.auteur_id <> ca.candidat_id AND (cv.lu_candidat IS NULL OR m.cree_le > cv.lu_candidat)) AS messages_non_lus
         FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id
         LEFT JOIN conversations cv ON cv.candidature_id = ca.id
         WHERE ca.candidat_id = ? ORDER BY ca.maj_le DESC`,
        u.id,
      )
      return rows.map((r) => ({ ...r, etape_libelle: nomEtapeCandidat(r.etape) }))
    },
  ],

  [
    'GET',
    '/api/candidat/candidatures/:id',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const ca = await un<any>(
        c.env,
        `SELECT ca.*, o.titre, o.ville, o.pays, o.contrat, o.id AS offre_id, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
         FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id WHERE ca.id = ? AND ca.candidat_id = ?`,
        c.params.id,
        u.id,
      )
      if (!ca) throw introuvable('Candidature introuvable.')
      const [evenements, tests, entretiens] = await Promise.all([
        tous(c.env, 'SELECT type, detail, cree_le FROM evenements WHERE candidature_id = ? AND visible_candidat = 1 ORDER BY cree_le', ca.id),
        tous(
          c.env,
          `SELECT a.id, a.statut, a.date_limite, t.id AS test_id, t.titre, t.duree_minutes, p.pourcentage, p.reussi FROM assignations a JOIN tests t ON t.id = a.test_id
           LEFT JOIN passages p ON p.id = a.passage_id WHERE a.candidature_id = ? AND a.statut <> 'annule'`,
          ca.id,
        ),
        tous(c.env, "SELECT id, titre, type, debut, duree_minutes, lieu, lien, statut FROM entretiens WHERE candidature_id = ? AND statut <> 'annule' ORDER BY debut", ca.id),
      ])
      return { ...ca, etape_libelle: nomEtapeCandidat(ca.etape), evenements, tests, entretiens }
    },
  ],

  [
    'POST',
    '/api/offres/:id/postuler',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const b = await c.corps()
      const o = await un<any>(c.env, "SELECT id, titre, reference, nb_postes, entreprise_id, tests_requis, statut, expire_le, (SELECT COUNT(*) FROM candidatures x WHERE x.offre_id = offres.id AND x.etape = 'embauche') AS embauches FROM offres WHERE id = ?", c.params.id)
      if (!o || o.statut !== 'publiee') throw introuvable("Cette offre n'accepte plus de candidatures.")
      if (o.embauches >= (o.nb_postes || 1)) throw invalide('Tous les postes de cette offre sont pourvus.')
      if (o.expire_le && o.expire_le < maintenant().slice(0, 10)) throw invalide('Cette offre a expiré.')
      if (await un(c.env, 'SELECT 1 FROM candidatures WHERE offre_id = ? AND candidat_id = ?', o.id, u.id)) throw invalide('Vous avez déjà postulé à cette offre.')
      const p = await un<any>(c.env, 'SELECT cv_fichier_id FROM profils_candidats WHERE utilisateur_id = ?', u.id)
      const cv = b.cvFichierId ? String(b.cvFichierId) : p?.cv_fichier_id
      if (cv && !(await un(c.env, "SELECT 1 FROM fichiers WHERE id = ? AND proprietaire_id = ? AND nature = 'cv'", cv, u.id))) throw invalide('CV introuvable.')
      if (!cv) throw invalide('Ajoutez votre CV avant de postuler.')
      const id = uid()
      const t = maintenant()
      const reference = await prochainNumero(c.env, 'CA', 5)
      await exec(
        c.env,
        'INSERT INTO candidatures (id, offre_id, candidat_id, message, cv_fichier_id, etape, source, cree_le, maj_le, reference) VALUES (?,?,?,?,?,?,?,?,?,?)',
        id,
        o.id,
        u.id,
        texte(b.message, 'Le message', { max: 3000 }),
        cv,
        'nouvelle',
        texte(b.source, 'La source', { max: 40 }) ?? 'site',
        t,
        t,
        reference,
      )
      await evenement(c.env, id, u.id, 'candidature', `Candidature envoyée : n° ${reference}${o.reference ? ` (offre ${o.reference})` : ''}`, true)
      // Accusé de réception dans l'espace du candidat, avec son numéro de dossier.
      await notifier(c.env, [u.id], 'candidature', `Candidature reçue : n° ${reference}`, `${o.titre}${o.reference ? ` (${o.reference})` : ''}. Gardez ce numéro pour suivre votre dossier.`, `/espace/candidatures/${id}`)
      // Tests demandés par l'offre : assignés automatiquement.
      const tests = lireJson<string[]>(o.tests_requis, [])
      for (const testId of tests) {
        const deja = await un<any>(c.env, "SELECT id FROM passages WHERE candidat_id = ? AND test_id = ? AND statut = 'termine' ORDER BY termine_le DESC LIMIT 1", u.id, testId)
        await exec(
          c.env,
          'INSERT INTO assignations (id, test_id, candidat_id, candidature_id, assigne_par, date_limite, statut, passage_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?)',
          uid(),
          testId,
          u.id,
          id,
          null,
          new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
          deja ? 'termine' : 'a_faire',
          deja?.id ?? null,
          t,
        )
      }
      await recalculerScore(c.env, id)
      await notifier(c.env, await membresEntreprise(c.env, o.entreprise_id), 'candidature', `Nouvelle candidature : ${o.titre}`, c.user!.nom, `/recruteur/candidatures/${id}`)
      await journaliser(c.env, u.id, 'candidature.creee', 'candidature', id)
      return { id, reference, testsAFaire: tests.length }
    },
  ],

  [
    'POST',
    '/api/candidat/candidatures/:id/retirer',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const ca = await un<any>(c.env, 'SELECT ca.id, ca.etape, o.entreprise_id, o.titre FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.id = ? AND ca.candidat_id = ?', c.params.id, u.id)
      if (!ca) throw introuvable()
      if (['embauche', 'refusee', 'retiree'].includes(ca.etape)) throw invalide('Cette candidature est déjà close.')
      await exec(c.env, "UPDATE candidatures SET etape = 'retiree', maj_le = ? WHERE id = ?", maintenant(), ca.id)
      await exec(c.env, "UPDATE assignations SET statut = 'annule' WHERE candidature_id = ? AND statut = 'a_faire'", ca.id)
      await evenement(c.env, ca.id, u.id, 'etape', 'Candidature retirée par le candidat', true)
      await notifier(c.env, await membresEntreprise(c.env, ca.entreprise_id), 'candidature', `Candidature retirée : ${ca.titre}`, u.nom, `/recruteur/candidatures/${ca.id}`)
      return { ok: true }
    },
  ],

  // ---------- Favoris et alertes ----------
  [
    'GET',
    '/api/candidat/favoris',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      return tous(
        c.env,
        `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, o.statut, o.publiee_le, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
         FROM favoris f JOIN offres o ON o.id = f.cible_id JOIN entreprises e ON e.id = o.entreprise_id WHERE f.utilisateur_id = ? AND f.nature = 'offre' ORDER BY f.cree_le DESC`,
        u.id,
      )
    },
  ],
  [
    'POST',
    '/api/candidat/favoris/:id',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      if (!(await un(c.env, 'SELECT 1 FROM offres WHERE id = ?', c.params.id))) throw introuvable()
      await exec(c.env, "INSERT OR IGNORE INTO favoris (utilisateur_id, nature, cible_id, cree_le) VALUES (?, 'offre', ?, ?)", u.id, c.params.id, maintenant())
      return { ok: true }
    },
  ],
  [
    'DELETE',
    '/api/candidat/favoris/:id',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      await exec(c.env, "DELETE FROM favoris WHERE utilisateur_id = ? AND nature = 'offre' AND cible_id = ?", u.id, c.params.id)
      return { ok: true }
    },
  ],
  ['GET', '/api/candidat/alertes', async (c) => tous(c.env, 'SELECT * FROM alertes WHERE candidat_id = ? ORDER BY cree_le DESC', exigerRole(c, 'candidat').id)],
  [
    'POST',
    '/api/candidat/alertes',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const b = await c.corps()
      const n = (await un<{ n: number }>(c.env, 'SELECT COUNT(*) AS n FROM alertes WHERE candidat_id = ?', u.id))?.n ?? 0
      if (n >= 10) throw invalide('10 alertes au plus.')
      const mots = texte(b.mots_cles, 'Les mots-clés', { max: 120 })
      const pays = texte(b.pays, 'Le pays', { max: 2 })
      const ville = texte(b.ville, 'La ville', { max: 80 })
      const contrat = texte(b.contrat, 'Le contrat', { max: 20 })
      if (!mots && !pays && !ville && !contrat) throw invalide('Indiquez au moins un critère.')
      const id = uid()
      await exec(c.env, 'INSERT INTO alertes (id, candidat_id, mots_cles, pays, ville, contrat, active, cree_le) VALUES (?,?,?,?,?,?,1,?)', id, u.id, mots, pays, ville, contrat, maintenant())
      return { id }
    },
  ],
  [
    'DELETE',
    '/api/candidat/alertes/:id',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      await exec(c.env, 'DELETE FROM alertes WHERE id = ? AND candidat_id = ?', c.params.id, u.id)
      return { ok: true }
    },
  ],

  // ---------- Entretiens ----------
  [
    'GET',
    '/api/candidat/entretiens',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      return tous(
        c.env,
        `SELECT en.id, en.titre, en.type, en.debut, en.duree_minutes, en.lieu, en.lien, en.statut, en.message_candidat, o.titre AS offre,
                CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
         FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id
         WHERE ca.candidat_id = ? AND en.statut <> 'annule' ORDER BY en.debut DESC`,
        u.id,
      )
    },
  ],
  [
    'POST',
    '/api/candidat/entretiens/:id/reponse',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const b = await c.corps()
      const en = await un<any>(
        c.env,
        'SELECT en.*, ca.id AS cid, o.entreprise_id, o.titre AS offre FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id WHERE en.id = ? AND ca.candidat_id = ?',
        c.params.id,
        u.id,
      )
      if (!en) throw introuvable()
      if (!['planifie', 'confirme', 'decline'].includes(en.statut)) throw invalide('Cet entretien ne peut plus être modifié.')
      const statut = choix(b.reponse, 'La réponse', ['confirme', 'decline'] as const)
      await exec(c.env, 'UPDATE entretiens SET statut = ?, message_candidat = ? WHERE id = ?', statut, texte(b.message, 'Le message', { max: 500 }), en.id)
      await evenement(c.env, en.cid, u.id, 'entretien', statut === 'confirme' ? 'Entretien confirmé par le candidat' : 'Entretien décliné par le candidat', true)
      await notifier(
        c.env,
        [en.organisateur_id, ...lireJson<string[]>(en.participants, [])],
        'entretien',
        `${statut === 'confirme' ? 'Entretien confirmé' : 'Entretien décliné'} : ${u.nom}`,
        en.offre,
        `/recruteur/entretiens`,
      )
      return { ok: true }
    },
  ],
]

async function offresRecommandees(c: Ctx, userId: string) {
  const p = await un<any>(c.env, 'SELECT competences, pays, titre FROM profils_candidats WHERE utilisateur_id = ?', userId)
  const comp = lireJson<string[]>(p?.competences, [])
  const offres = await tous<any>(
    c.env,
    `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, o.competences, o.publiee_le, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
     FROM offres o JOIN entreprises e ON e.id = o.entreprise_id
     WHERE o.statut = 'publiee' AND (o.expire_le IS NULL OR o.expire_le >= ?) AND o.id NOT IN (SELECT offre_id FROM candidatures WHERE candidat_id = ?)
     ORDER BY o.publiee_le DESC LIMIT 60`,
    maintenant().slice(0, 10),
    userId,
  )
  // Offres sélectionnées par l'équipe (veille emploi), publiées : proposées aussi.
  const externes = await tous<any>(
    c.env,
    `SELECT x.id, x.titre, x.ville, x.pays, x.contrat, x.competences, x.detectee_le AS publiee_le, CASE WHEN x.entreprise IS NULL OR lower(x.entreprise) LIKE '%acpe%' OR lower(x.entreprise) LIKE '%agence congolaise%' THEN 'Entreprise non précisée' ELSE x.entreprise END AS entreprise_nom, 1 AS externe
     FROM offres_externes x JOIN sources_veille s ON s.id = x.source_id
     WHERE x.statut = 'publiee' AND x.doublon_de IS NULL AND (x.date_limite IS NULL OR x.date_limite >= ?) ORDER BY x.detectee_le DESC LIMIT 80`,
    maintenant().slice(0, 10),
  )
  offres.push(...externes)
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const set = new Set(comp.map(norm))
  const titre = norm(p?.titre ?? '')
  return offres
    .map((o) => {
      const oc = lireJson<string[]>(o.competences, [])
      const communes = oc.filter((x) => set.has(norm(x))).length
      let s = oc.length ? (60 * communes) / oc.length : 0
      if (p?.pays && o.pays === p.pays) s += 20
      if (titre && titre.split(/\s+/).some((m: string) => m.length > 3 && norm(o.titre).includes(m))) s += 20
      return { ...o, competences: undefined, externe: !!o.externe, pertinence: Math.round(s) }
    })
    .sort((a, b) => b.pertinence - a.pertinence || String(b.publiee_le ?? '').localeCompare(String(a.publiee_le ?? '')))
    .slice(0, 8)
}
