// Espace entreprise (Elite Recruiter, Interview, Talent) : entreprise et équipe, offres, suivi des candidatures,
// entretiens et évaluations, recherche de talents et viviers, tableau de bord.
import { CONTRATS, CRITERES_ENTRETIEN, ETAPES, NIVEAUX_ETUDES, RECOMMANDATIONS, slugifier, TELETRAVAIL } from '../commun/referentiels'
import { profilComplet } from './routes-candidat'
import { administrateurs, calculerScore, candidatureAccessible, declencherAlertes, evenement, exigerRecruteur, nomEtape, nomEtapeCandidat, recalculerScore } from './metier'
import {
  choix,
  Ctx,
  empreinte,
  entier,
  exec,
  introuvable,
  invalide,
  jetonAleatoire,
  journaliser,
  lireJson,
  listeTextes,
  maintenant,
  notifier,
  refuser,
  texte,
  tous,
  uid,
  un,
  prochainNumero,
} from './noyau'
import type { Route } from './routeur'

const ETAPES_CODES = ETAPES.map((e) => e.code)

async function offreDeLEntreprise(c: Ctx, id: string, ecriture = false) {
  const { user, ent } = await exigerRecruteur(c, ecriture)
  const o = await un<any>(c.env, 'SELECT * FROM offres WHERE id = ?', id)
  if (!o || (o.entreprise_id !== ent.entreprise_id && user.role !== 'admin')) throw introuvable('Offre introuvable.')
  return { user, ent, o }
}

function lireOffre(b: any) {
  return {
    titre: texte(b.titre, 'Le titre', { requis: true, max: 140, min: 3 })!,
    metier: texte(b.metier, 'Le métier', { max: 80 }),
    description: texte(b.description, 'La description', { requis: true, max: 8000, min: 30 })!,
    missions: texte(b.missions, 'Les missions', { max: 6000 }),
    profil: texte(b.profil, 'Le profil', { max: 6000 }),
    competences: JSON.stringify(listeTextes(b.competences, 'Les compétences', 25, 60)),
    pays: texte(b.pays, 'Le pays', { requis: true, max: 2 }),
    ville: texte(b.ville, 'La ville', { requis: true, max: 80 }),
    contrat: choix(b.contrat, 'Le contrat', CONTRATS),
    teletravail: choix(b.teletravail, 'Le télétravail', TELETRAVAIL, 'non'),
    salaire_min: entier(b.salaire_min, 'Le salaire minimum', { min: 0, max: 1e10 }),
    salaire_max: entier(b.salaire_max, 'Le salaire maximum', { min: 0, max: 1e10 }),
    devise: texte(b.devise, 'La devise', { max: 3 }) ?? 'XAF',
    experience_min: entier(b.experience_min, "L'expérience minimum", { min: 0, max: 40 }),
    niveau_etudes: b.niveau_etudes ? choix(b.niveau_etudes, "Le niveau d'études", NIVEAUX_ETUDES) : null,
    tests_requis: JSON.stringify(listeTextes(b.tests_requis, 'Les tests', 5, 60)),
    confidentielle: b.confidentielle ? 1 : 0,
    expire_le: texte(b.expire_le, "La date d'expiration", { max: 10 }),
    nb_postes: b.nb_postes === undefined || b.nb_postes === '' ? null : entier(b.nb_postes, 'Le nombre de postes', { min: 1, max: 500 }),
  }
}

async function verifierTests(c: Ctx, entrepriseId: string, ids: string) {
  for (const id of lireJson<string[]>(ids, [])) {
    const t = await un<any>(c.env, "SELECT entreprise_id, public, statut FROM tests WHERE id = ?", id)
    if (!t || t.statut !== 'publie' || (t.entreprise_id && t.entreprise_id !== entrepriseId && !t.public)) throw invalide('Un des tests choisis est introuvable ou non publié.')
  }
}

export const routesRecruteur: Route[] = [
  // ---------- Entreprise et équipe ----------
  [
    'GET',
    '/api/recruteur/entreprise',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const e = await un(c.env, 'SELECT * FROM entreprises WHERE id = ?', ent.entreprise_id)
      const membres = await tous(
        c.env,
        'SELECT u.id, u.nom, u.email, m.role, m.cree_le, u.derniere_connexion FROM entreprise_membres m JOIN utilisateurs u ON u.id = m.utilisateur_id WHERE m.entreprise_id = ? ORDER BY m.cree_le',
        ent.entreprise_id,
      )
      const invitations = await tous(c.env, "SELECT email, role, expire_le, cree_le FROM jetons WHERE nature = 'invitation' AND entreprise_id = ? AND utilise_le IS NULL AND expire_le > ?", ent.entreprise_id, maintenant())
      return { entreprise: e, membres, invitations, monRole: ent.role }
    },
  ],
  [
    'PUT',
    '/api/recruteur/entreprise',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      if (ent.role !== 'proprietaire') throw refuser("Seul le responsable du compte entreprise peut modifier sa fiche.")
      const b = await c.corps()
      await exec(
        c.env,
        'UPDATE entreprises SET nom = ?, secteur = ?, taille = ?, pays = ?, ville = ?, site = ?, description = ?, logo_fichier_id = COALESCE(?, logo_fichier_id) WHERE id = ?',
        texte(b.nom, 'Le nom', { requis: true, max: 120, min: 2 }),
        texte(b.secteur, 'Le secteur', { max: 80 }),
        texte(b.taille, 'La taille', { max: 30 }),
        texte(b.pays, 'Le pays', { max: 2 }),
        texte(b.ville, 'La ville', { max: 80 }),
        texte(b.site, 'Le site', { max: 200 }),
        texte(b.description, 'La description', { max: 4000 }),
        b.logo_fichier_id ? String(b.logo_fichier_id) : null,
        ent.entreprise_id,
      )
      await journaliser(c.env, user.id, 'entreprise.modifiee', 'entreprise', ent.entreprise_id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/recruteur/invitations',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      if (ent.role !== 'proprietaire') throw refuser("Seul le responsable du compte entreprise peut inviter des collègues.")
      const b = await c.corps()
      const mail = texte(b.email, "L'e-mail", { requis: true, max: 200 })!.toLowerCase()
      const role = choix(b.role, 'Le rôle', ['recruteur', 'lecteur', 'proprietaire'] as const, 'recruteur')
      const jeton = jetonAleatoire()
      await exec(
        c.env,
        "INSERT INTO jetons (id, nature, entreprise_id, email, role, expire_le, cree_par, cree_le) VALUES (?, 'invitation', ?, ?, ?, ?, ?, ?)",
        await empreinte(jeton),
        ent.entreprise_id,
        mail,
        role,
        new Date(Date.now() + 7 * 86400_000).toISOString(),
        user.id,
        maintenant(),
      )
      await journaliser(c.env, user.id, 'invitation.creee', 'entreprise', ent.entreprise_id, { email: mail, role })
      return { lien: `/inscription?invitation=${jeton}`, expire: '7 jours' }
    },
  ],
  [
    'PUT',
    '/api/recruteur/membres/:id',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      if (ent.role !== 'proprietaire') throw refuser()
      const b = await c.corps()
      if (c.params.id === user.id) throw invalide('Vous ne pouvez pas modifier votre propre rôle.')
      if (b.retirer) {
        await exec(c.env, 'DELETE FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?', ent.entreprise_id, c.params.id)
        await exec(c.env, 'DELETE FROM sessions WHERE utilisateur_id = ?', c.params.id)
      } else {
        await exec(c.env, 'UPDATE entreprise_membres SET role = ? WHERE entreprise_id = ? AND utilisateur_id = ?', choix(b.role, 'Le rôle', ['recruteur', 'lecteur', 'proprietaire'] as const), ent.entreprise_id, c.params.id)
      }
      await journaliser(c.env, user.id, b.retirer ? 'membre.retire' : 'membre.role', 'utilisateur', c.params.id)
      return { ok: true }
    },
  ],

  // ---------- Tableau de bord ----------
  [
    'GET',
    '/api/recruteur/tableau-de-bord',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const e = ent.entreprise_id
      const [offres, etapes, recentes, entretiens, parJour, sources, delai, performance] = await Promise.all([
        tous(c.env, 'SELECT statut, COUNT(*) AS n FROM offres WHERE entreprise_id = ? GROUP BY statut', e),
        tous(c.env, 'SELECT ca.etape, COUNT(*) AS n FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE o.entreprise_id = ? GROUP BY ca.etape', e),
        tous(
          c.env,
          `SELECT ca.id, ca.etape, ca.score, ca.cree_le, u.nom, o.titre FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
           WHERE o.entreprise_id = ? ORDER BY ca.cree_le DESC LIMIT 8`,
          e,
        ),
        tous(
          c.env,
          `SELECT en.id, en.titre, en.debut, en.type, en.statut, u.nom FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id
           JOIN utilisateurs u ON u.id = ca.candidat_id WHERE o.entreprise_id = ? AND en.debut >= ? AND en.statut IN ('planifie','confirme') ORDER BY en.debut LIMIT 6`,
          e,
          new Date(Date.now() - 3600_000).toISOString(),
        ),
        tous(
          c.env,
          `SELECT substr(ca.cree_le, 1, 10) AS jour, COUNT(*) AS n FROM candidatures ca JOIN offres o ON o.id = ca.offre_id
           WHERE o.entreprise_id = ? AND ca.cree_le >= ? GROUP BY jour ORDER BY jour`,
          e,
          new Date(Date.now() - 30 * 86400_000).toISOString(),
        ),
        tous(c.env, 'SELECT COALESCE(ca.source, ca.origine) AS source, COUNT(*) AS n FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE o.entreprise_id = ? GROUP BY 1', e),
        un<{ j: number | null }>(
          c.env,
          `SELECT AVG(julianday(ev.cree_le) - julianday(ca.cree_le)) AS j FROM candidatures ca JOIN offres o ON o.id = ca.offre_id
           JOIN evenements ev ON ev.candidature_id = ca.id AND ev.type = 'etape' AND ev.detail LIKE '%Embauch%' WHERE o.entreprise_id = ?`,
          e,
        ),
        tous(
          c.env,
          `SELECT o.id, o.titre, o.statut, o.vues, COUNT(ca.id) AS candidatures, SUM(CASE WHEN ca.etape IN ('entretien','offre','embauche') THEN 1 ELSE 0 END) AS avancees,
                  ROUND(AVG(ca.score)) AS score_moyen
           FROM offres o LEFT JOIN candidatures ca ON ca.offre_id = o.id WHERE o.entreprise_id = ? AND o.statut IN ('publiee','fermee','en_validation')
           GROUP BY o.id ORDER BY o.publiee_le DESC LIMIT 10`,
          e,
        ),
      ])
      return { entreprise: ent, offres, etapes, recentes, entretiens, parJour, sources, delaiEmbaucheJours: delai?.j ? Math.round(delai.j) : null, performance }
    },
  ],

  // ---------- Offres ----------
  [
    'GET',
    '/api/recruteur/offres',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      return tous(
        c.env,
        `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, o.statut, o.motif_refus, o.publiee_le, o.expire_le, o.cree_le, o.maj_le, o.vues, o.a_la_une,
                COUNT(ca.id) AS candidatures, SUM(CASE WHEN ca.etape = 'nouvelle' THEN 1 ELSE 0 END) AS nouvelles
         FROM offres o LEFT JOIN candidatures ca ON ca.offre_id = o.id WHERE o.entreprise_id = ? GROUP BY o.id ORDER BY o.maj_le DESC`,
        ent.entreprise_id,
      )
    },
  ],
  [
    'POST',
    '/api/recruteur/offres',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const b = await c.corps()
      const o = lireOffre(b)
      await verifierTests(c, ent.entreprise_id, o.tests_requis)
      const id = uid()
      const t = maintenant()
      await exec(
        c.env,
        `INSERT INTO offres (id, entreprise_id, auteur_id, titre, slug, metier, description, missions, profil, competences, pays, ville, contrat, teletravail,
           salaire_min, salaire_max, devise, experience_min, niveau_etudes, tests_requis, confidentielle, statut, expire_le, cree_le, maj_le, reference, nb_postes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'brouillon',?,?,?,?,?)`,
        id,
        ent.entreprise_id,
        user.id,
        o.titre,
        `${slugifier(o.titre)}-${id.slice(0, 6)}`,
        o.metier,
        o.description,
        o.missions,
        o.profil,
        o.competences,
        o.pays,
        o.ville,
        o.contrat,
        o.teletravail,
        o.salaire_min,
        o.salaire_max,
        o.devise,
        o.experience_min,
        o.niveau_etudes,
        o.tests_requis,
        o.confidentielle,
        o.expire_le,
        t,
        t,
        await prochainNumero(c.env, 'EE', 4),
        o.nb_postes ?? 1,
      )
      await journaliser(c.env, user.id, 'offre.creee', 'offre', id)
      return { id }
    },
  ],
  [
    'GET',
    '/api/recruteur/offres/:id',
    async (c) => {
      const { o } = await offreDeLEntreprise(c, c.params.id)
      const e = await un<{ nom: string }>(c.env, 'SELECT nom FROM entreprises WHERE id = ?', o.entreprise_id)
      return { ...o, entreprise_nom: e?.nom ?? null, competences: lireJson(o.competences, []), tests_requis: lireJson(o.tests_requis, []) }
    },
  ],
  [
    'PUT',
    '/api/recruteur/offres/:id',
    async (c) => {
      const { user, ent, o: avant } = await offreDeLEntreprise(c, c.params.id, true)
      const o = lireOffre(await c.corps())
      await verifierTests(c, ent.entreprise_id, o.tests_requis)
      await exec(
        c.env,
        `UPDATE offres SET titre = ?, metier = ?, description = ?, missions = ?, profil = ?, competences = ?, pays = ?, ville = ?, contrat = ?, teletravail = ?,
           salaire_min = ?, salaire_max = ?, devise = ?, experience_min = ?, niveau_etudes = ?, tests_requis = ?, confidentielle = ?, expire_le = ?, nb_postes = COALESCE(?, nb_postes), maj_le = ? WHERE id = ?`,
        o.titre,
        o.metier,
        o.description,
        o.missions,
        o.profil,
        o.competences,
        o.pays,
        o.ville,
        o.contrat,
        o.teletravail,
        o.salaire_min,
        o.salaire_max,
        o.devise,
        o.experience_min,
        o.niveau_etudes,
        o.tests_requis,
        o.confidentielle,
        o.expire_le,
        o.nb_postes,
        maintenant(),
        avant.id,
      )
      await journaliser(c.env, user.id, 'offre.modifiee', 'offre', avant.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/recruteur/offres/:id/statut',
    async (c) => {
      const { user, ent, o } = await offreDeLEntreprise(c, c.params.id, true)
      const b = await c.corps()
      const cible = choix(b.statut, 'Le statut', ['publiee', 'fermee', 'archivee', 'brouillon'] as const)
      const t = maintenant()
      let statut: string = cible
      if (cible === 'publiee') {
        const validation = (await un<{ valeur: string }>(c.env, "SELECT valeur FROM parametres WHERE cle = 'validation_offres'"))?.valeur !== 'false'
        const entreprise = await un<any>(c.env, 'SELECT statut, nature FROM entreprises WHERE id = ?', ent.entreprise_id)
        const directe = user.role === 'admin' || entreprise?.nature === 'plateforme' || (!validation && entreprise?.statut === 'verifiee')
        statut = directe ? 'publiee' : 'en_validation'
      }
      await exec(c.env, 'UPDATE offres SET statut = ?, motif_refus = NULL, publiee_le = CASE WHEN ? = \'publiee\' THEN COALESCE(publiee_le, ?) ELSE publiee_le END, maj_le = ? WHERE id = ?', statut, statut, t, t, o.id)
      if (statut === 'publiee') await declencherAlertes(c.env, o.id)
      if (statut === 'en_validation') await notifier(c.env, await administrateurs(c.env), 'offre', `Offre à valider : ${o.titre}`, ent.nom, '/admin/offres')
      await journaliser(c.env, user.id, `offre.${statut}`, 'offre', o.id)
      return { statut }
    },
  ],
  [
    'POST',
    '/api/recruteur/offres/:id/dupliquer',
    async (c) => {
      const { user, o } = await offreDeLEntreprise(c, c.params.id, true)
      const id = uid()
      const t = maintenant()
      await exec(
        c.env,
        `INSERT INTO offres (id, entreprise_id, auteur_id, titre, slug, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, salaire_min,
          salaire_max, devise, experience_min, niveau_etudes, tests_requis, confidentielle, statut, cree_le, maj_le, reference, nb_postes)
         SELECT ?, entreprise_id, ?, titre || ' (copie)', ?, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, salaire_min, salaire_max,
          devise, experience_min, niveau_etudes, tests_requis, confidentielle, 'brouillon', ?, ?, ?, nb_postes FROM offres WHERE id = ?`,
        id,
        user.id,
        `${o.slug}-copie-${id.slice(0, 4)}`,
        t,
        t,
        await prochainNumero(c.env, 'EE', 4),
        o.id,
      )
      return { id }
    },
  ],

  // ---------- Suivi des candidatures (pipeline) ----------
  [
    'GET',
    '/api/recruteur/candidatures',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const q = c.url.searchParams
      const where = ['o.entreprise_id = ?']
      const p: unknown[] = [ent.entreprise_id]
      if (q.get('offre')) (where.push('ca.offre_id = ?'), p.push(q.get('offre')))
      if (q.get('etape')) (where.push('ca.etape = ?'), p.push(q.get('etape')))
      if (q.get('q')) (where.push('(u.nom LIKE ? OR u.email LIKE ? OR pc.titre LIKE ?)'), p.push(`%${q.get('q')}%`, `%${q.get('q')}%`, `%${q.get('q')}%`))
      const rows = await tous(
        c.env,
        `SELECT ca.id, ca.reference, ca.etape, ca.score, ca.cree_le, ca.maj_le, ca.offre_id, o.titre AS offre, u.id AS candidat_id, u.nom, pc.titre AS profil_titre, pc.ville, pc.pays,
                pc.experience_annees,
                (SELECT COUNT(*) FROM assignations a WHERE a.candidature_id = ca.id AND a.statut = 'a_faire') AS tests_en_attente,
                (SELECT ROUND(AVG(p.pourcentage)) FROM assignations a JOIN passages p ON p.id = a.passage_id WHERE a.candidature_id = ca.id) AS resultat_tests,
                (SELECT ROUND(AVG(ev.note_globale), 1) FROM evaluations ev WHERE ev.candidature_id = ca.id) AS evaluation,
                (SELECT COUNT(*) FROM notes n WHERE n.candidature_id = ca.id) AS notes
         FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
         LEFT JOIN profils_candidats pc ON pc.utilisateur_id = ca.candidat_id
         WHERE ${where.join(' AND ')} ORDER BY ca.score DESC, ca.cree_le DESC LIMIT 500`,
        ...p,
      )
      return rows
    },
  ],
  [
    'GET',
    '/api/recruteur/candidatures/:id',
    async (c) => {
      const { cand } = await candidatureAccessible(c, c.params.id, 'entreprise')
      const ca = await un<any>(c.env, 'SELECT * FROM candidatures WHERE id = ?', cand.id)
      const offre = await un<any>(c.env, 'SELECT id, titre, competences, tests_requis, experience_min, entreprise_id FROM offres WHERE id = ?', cand.offre_id)
      const [candidat, evenements, notes, tests, entretiens, evaluations, conversation, viviers, score] = await Promise.all([
        profilComplet(c, cand.candidat_id),
        tous(c.env, 'SELECT ev.type, ev.detail, ev.cree_le, u.nom AS auteur FROM evenements ev LEFT JOIN utilisateurs u ON u.id = ev.auteur_id WHERE ev.candidature_id = ? ORDER BY ev.cree_le DESC', cand.id),
        tous(c.env, 'SELECT n.id, n.texte, n.cree_le, u.nom AS auteur FROM notes n JOIN utilisateurs u ON u.id = n.auteur_id WHERE n.candidature_id = ? ORDER BY n.cree_le DESC', cand.id),
        tous(
          c.env,
          `SELECT a.id, a.statut, a.date_limite, a.cree_le, t.id AS test_id, t.titre, t.seuil, p.pourcentage, p.reussi, p.termine_le, p.statut AS passage_statut, p.id AS passage_id
           FROM assignations a JOIN tests t ON t.id = a.test_id LEFT JOIN passages p ON p.id = a.passage_id WHERE a.candidature_id = ? ORDER BY a.cree_le`,
          cand.id,
        ),
        tous(c.env, 'SELECT * FROM entretiens WHERE candidature_id = ? ORDER BY debut DESC', cand.id),
        tous(c.env, 'SELECT ev.*, u.nom AS evaluateur FROM evaluations ev JOIN utilisateurs u ON u.id = ev.evaluateur_id WHERE ev.candidature_id = ? ORDER BY ev.cree_le DESC', cand.id),
        un<any>(c.env, 'SELECT id FROM conversations WHERE candidature_id = ?', cand.id),
        tous(c.env, 'SELECT v.id, v.nom, (SELECT 1 FROM vivier_membres vm WHERE vm.vivier_id = v.id AND vm.candidat_id = ?) AS membre FROM viviers v WHERE v.entreprise_id = ?', cand.candidat_id, offre.entreprise_id),
        calculerScore(c.env, cand.candidat_id, offre),
      ])
      return {
        candidature: { ...ca, etape_libelle: nomEtape(ca.etape) },
        offre: { ...offre, competences: lireJson(offre.competences, []) },
        candidat,
        evenements,
        notes,
        tests,
        entretiens: entretiens.map((e: any) => ({ ...e, participants: lireJson(e.participants, []) })),
        evaluations: evaluations.map((e: any) => ({ ...e, criteres: lireJson(e.criteres, []) })),
        conversationId: conversation?.id ?? null,
        viviers,
        score,
      }
    },
  ],
  [
    'POST',
    '/api/recruteur/candidatures/:id/etape',
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, 'entreprise')
      if (acces.roleMembre === 'lecteur') throw refuser()
      const b = await c.corps()
      const etape = choix(b.etape, "L'étape", ETAPES_CODES.filter((e) => e !== 'retiree'))
      if (acces.cand.etape === 'retiree') throw invalide('Le candidat a retiré sa candidature.')
      if (etape === acces.cand.etape) return { ok: true }
      await exec(c.env, 'UPDATE candidatures SET etape = ?, maj_le = ? WHERE id = ?', etape, maintenant(), acces.cand.id)
      await evenement(c.env, acces.cand.id, acces.user.id, 'etape', `${nomEtape(acces.cand.etape)} → ${nomEtape(etape)}`, false)
      await evenement(c.env, acces.cand.id, acces.user.id, 'statut', nomEtapeCandidat(etape), true)
      const message = texte(b.message, 'Le message', { max: 2000 })
      if (message) await envoyerMessage(c, acces.cand.id, acces.user.id, message)
      await notifier(c.env, [acces.cand.candidat_id], 'candidature', `Votre candidature : ${nomEtapeCandidat(etape)}`, acces.cand.offre_titre, `/espace/candidatures/${acces.cand.id}`)
      if (etape === 'refusee' || etape === 'embauche') await exec(c.env, "UPDATE assignations SET statut = 'annule' WHERE candidature_id = ? AND statut = 'a_faire'", acces.cand.id)
      await journaliser(c.env, acces.user.id, 'candidature.etape', 'candidature', acces.cand.id, { etape })
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/recruteur/candidatures/:id/notes',
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, 'entreprise')
      const b = await c.corps()
      const id = uid()
      await exec(c.env, 'INSERT INTO notes (id, candidature_id, auteur_id, texte, cree_le) VALUES (?,?,?,?,?)', id, acces.cand.id, acces.user.id, texte(b.texte, 'La note', { requis: true, max: 4000 }), maintenant())
      return { id }
    },
  ],
  [
    'POST',
    '/api/recruteur/candidatures/:id/tests',
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, 'entreprise')
      if (acces.roleMembre === 'lecteur') throw refuser()
      const b = await c.corps()
      const test = await un<any>(c.env, "SELECT id, titre, entreprise_id, public FROM tests WHERE id = ? AND statut = 'publie'", String(b.testId ?? ''))
      if (!test || (test.entreprise_id && test.entreprise_id !== acces.cand.entreprise_id && !test.public)) throw invalide('Test introuvable.')
      if (await un(c.env, "SELECT 1 FROM assignations WHERE candidature_id = ? AND test_id = ? AND statut = 'a_faire'", acces.cand.id, test.id)) throw invalide('Ce test est déjà demandé.')
      const id = uid()
      await exec(
        c.env,
        'INSERT INTO assignations (id, test_id, candidat_id, candidature_id, assigne_par, date_limite, statut, cree_le) VALUES (?,?,?,?,?,?,?,?)',
        id,
        test.id,
        acces.cand.candidat_id,
        acces.cand.id,
        acces.user.id,
        texte(b.dateLimite, 'La date limite', { max: 10 }) ?? new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
        'a_faire',
        maintenant(),
      )
      if (['nouvelle', 'preselection'].includes(acces.cand.etape)) await exec(c.env, "UPDATE candidatures SET etape = 'test', maj_le = ? WHERE id = ?", maintenant(), acces.cand.id)
      await evenement(c.env, acces.cand.id, acces.user.id, 'test', `Test demandé : ${test.titre}`, true)
      await notifier(c.env, [acces.cand.candidat_id], 'test', `Test à passer : ${test.titre}`, acces.cand.offre_titre, '/espace/tests')
      return { id }
    },
  ],
  [
    'POST',
    '/api/recruteur/candidatures/:id/evaluations',
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, 'entreprise')
      const b = await c.corps()
      const criteres = (Array.isArray(b.criteres) ? b.criteres : [])
        .slice(0, 12)
        .map((x: any) => ({ nom: String(x?.nom ?? '').slice(0, 60), note: Math.max(1, Math.min(5, Number(x?.note) || 0)) }))
        .filter((x: any) => x.nom && x.note)
      if (!criteres.length) throw invalide('Notez au moins un critère.')
      const moyenne = Math.round((10 * criteres.reduce((s: number, x: any) => s + x.note, 0)) / criteres.length) / 10
      const entretienId = b.entretienId ? String(b.entretienId) : null
      if (entretienId && !(await un(c.env, 'SELECT 1 FROM entretiens WHERE id = ? AND candidature_id = ?', entretienId, acces.cand.id))) throw invalide('Entretien introuvable.')
      const id = uid()
      await exec(
        c.env,
        'INSERT INTO evaluations (id, entretien_id, candidature_id, evaluateur_id, criteres, note_globale, recommandation, commentaire, cree_le) VALUES (?,?,?,?,?,?,?,?,?)',
        id,
        entretienId,
        acces.cand.id,
        acces.user.id,
        JSON.stringify(criteres),
        moyenne,
        choix(b.recommandation, 'La recommandation', RECOMMANDATIONS),
        texte(b.commentaire, 'Le commentaire', { max: 4000 }),
        maintenant(),
      )
      if (entretienId) await exec(c.env, "UPDATE entretiens SET statut = 'termine' WHERE id = ? AND statut IN ('planifie','confirme')", entretienId)
      await evenement(c.env, acces.cand.id, acces.user.id, 'evaluation', `Évaluation : ${moyenne}/5 (${RECOMMANDATIONS[b.recommandation]})`, false)
      return { id, moyenne }
    },
  ],

  // ---------- Entretiens ----------
  [
    'GET',
    '/api/recruteur/entretiens',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const rows = await tous<any>(
        c.env,
        `SELECT en.*, u.nom AS candidat, o.titre AS offre, ca.id AS candidature_id,
                (SELECT COUNT(*) FROM evaluations ev WHERE ev.entretien_id = en.id) AS evaluations
         FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
         WHERE o.entreprise_id = ? ORDER BY en.debut DESC LIMIT 300`,
        ent.entreprise_id,
      )
      return rows.map((r) => ({ ...r, participants: lireJson(r.participants, []) }))
    },
  ],
  [
    'POST',
    '/api/recruteur/entretiens',
    async (c) => {
      const b = await c.corps()
      const acces = await candidatureAccessible(c, String(b.candidatureId ?? ''), 'entreprise')
      if (acces.roleMembre === 'lecteur') throw refuser()
      const debut = texte(b.debut, 'La date', { requis: true, max: 30 })!
      if (Number.isNaN(Date.parse(debut))) throw invalide("La date de l'entretien n'est pas valide.")
      const type = choix(b.type, 'Le type', ['visio', 'telephone', 'presentiel'] as const)
      const participants = listeTextes(b.participants, 'Les participants', 10, 60)
      for (const p of participants) if (!(await un(c.env, 'SELECT 1 FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?', acces.cand.entreprise_id, p))) throw invalide('Participant inconnu.')
      const id = uid()
      await exec(
        c.env,
        'INSERT INTO entretiens (id, candidature_id, organisateur_id, titre, type, debut, duree_minutes, lieu, lien, participants, statut, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        id,
        acces.cand.id,
        acces.user.id,
        texte(b.titre, 'Le titre', { max: 120 }) ?? `Entretien : ${acces.cand.offre_titre}`,
        type,
        new Date(debut).toISOString(),
        entier(b.duree, 'La durée', { min: 10, max: 480 }) ?? 45,
        texte(b.lieu, 'Le lieu', { max: 200 }),
        texte(b.lien, 'Le lien', { max: 300 }),
        JSON.stringify(participants),
        'planifie',
        maintenant(),
      )
      if (['nouvelle', 'preselection', 'test'].includes(acces.cand.etape)) await exec(c.env, "UPDATE candidatures SET etape = 'entretien', maj_le = ? WHERE id = ?", maintenant(), acces.cand.id)
      const quand = new Date(debut).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Brazzaville' })
      await evenement(c.env, acces.cand.id, acces.user.id, 'entretien', `Entretien prévu le ${quand}`, true)
      await notifier(c.env, [acces.cand.candidat_id], 'entretien', `Entretien proposé : ${acces.cand.offre_titre}`, quand, '/espace/entretiens')
      await notifier(c.env, participants.filter((p) => p !== acces.user.id), 'entretien', `Vous participez à un entretien`, quand, '/recruteur/entretiens')
      return { id }
    },
  ],
  [
    'PUT',
    '/api/recruteur/entretiens/:id',
    async (c) => {
      const en = await un<any>(c.env, 'SELECT * FROM entretiens WHERE id = ?', c.params.id)
      if (!en) throw introuvable()
      const acces = await candidatureAccessible(c, en.candidature_id, 'entreprise')
      if (acces.roleMembre === 'lecteur') throw refuser()
      const b = await c.corps()
      const statut = b.statut ? choix(b.statut, 'Le statut', ['planifie', 'termine', 'annule'] as const) : en.statut
      const debut = b.debut ? new Date(String(b.debut)) : null
      if (debut && Number.isNaN(debut.getTime())) throw invalide('Date invalide.')
      await exec(
        c.env,
        'UPDATE entretiens SET statut = ?, debut = COALESCE(?, debut), lieu = COALESCE(?, lieu), lien = COALESCE(?, lien), duree_minutes = COALESCE(?, duree_minutes) WHERE id = ?',
        debut ? 'planifie' : statut,
        debut?.toISOString(),
        texte(b.lieu, 'Le lieu', { max: 200 }),
        texte(b.lien, 'Le lien', { max: 300 }),
        entier(b.duree, 'La durée', { min: 10, max: 480 }),
        en.id,
      )
      if (debut || statut === 'annule') {
        const msg = statut === 'annule' ? 'Entretien annulé' : `Entretien déplacé au ${debut!.toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Brazzaville' })}`
        await evenement(c.env, en.candidature_id, acces.user.id, 'entretien', msg, true)
        await notifier(c.env, [acces.cand.candidat_id], 'entretien', msg, acces.cand.offre_titre, '/espace/entretiens')
      }
      return { ok: true }
    },
  ],

  // ---------- Talents et viviers ----------
  [
    'GET',
    '/api/recruteur/talents',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const q = c.url.searchParams
      const where = ["u.role = 'candidat'", "u.statut = 'actif'", "pc.visibilite = 'recruteurs'"]
      const p: unknown[] = []
      const mots = (q.get('q') ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 5)
      for (const m of mots) (where.push('(pc.titre LIKE ? OR pc.resume LIKE ? OR pc.competences LIKE ? OR u.nom LIKE ?)'), p.push(`%${m}%`, `%${m}%`, `%${m}%`, `%${m}%`))
      if (q.get('pays')) (where.push('pc.pays = ?'), p.push(q.get('pays')))
      if (q.get('ville')) (where.push('pc.ville LIKE ?'), p.push(`%${q.get('ville')}%`))
      if (q.get('experience')) (where.push('pc.experience_annees >= ?'), p.push(Number(q.get('experience')) || 0))
      if (q.get('disponibilite')) (where.push('pc.disponibilite = ?'), p.push(q.get('disponibilite')))
      if (q.get('niveau')) (where.push('pc.niveau_etudes = ?'), p.push(q.get('niveau')))
      if (q.get('test')) (where.push("EXISTS (SELECT 1 FROM passages pa WHERE pa.candidat_id = u.id AND pa.test_id = ? AND pa.reussi = 1)"), p.push(q.get('test')))
      if (q.get('vivier')) (where.push('EXISTS (SELECT 1 FROM vivier_membres vm JOIN viviers v ON v.id = vm.vivier_id WHERE vm.candidat_id = u.id AND v.id = ? AND v.entreprise_id = ?)'), p.push(q.get('vivier'), ent.entreprise_id))
      if (q.get('favoris')) (where.push("EXISTS (SELECT 1 FROM favoris f WHERE f.nature = 'talent' AND f.cible_id = u.id AND f.utilisateur_id = ?)"), p.push(c.user!.id))
      const rows = await tous<any>(
        c.env,
        `SELECT u.id, u.nom, pc.titre, pc.ville, pc.pays, pc.experience_annees, pc.disponibilite, pc.niveau_etudes, pc.competences, pc.maj_le,
                (pc.cv_fichier_id IS NOT NULL) AS a_cv,
                (SELECT ROUND(AVG(pa.pourcentage)) FROM passages pa WHERE pa.candidat_id = u.id AND pa.statut = 'termine') AS moyenne_tests,
                (SELECT COUNT(*) FROM passages pa WHERE pa.candidat_id = u.id AND pa.reussi = 1) AS tests_reussis,
                EXISTS (SELECT 1 FROM favoris f WHERE f.nature = 'talent' AND f.cible_id = u.id AND f.utilisateur_id = ?) AS favori
         FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE ${where.join(' AND ')}
         ORDER BY pc.maj_le DESC LIMIT 200`,
        c.user!.id,
        ...p,
      )
      return rows.map((r) => ({ ...r, competences: lireJson(r.competences, []) }))
    },
  ],
  [
    'GET',
    '/api/recruteur/talents/:id',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      const pc = await un<any>(c.env, 'SELECT visibilite FROM profils_candidats WHERE utilisateur_id = ?', c.params.id)
      const aPostule = await un(c.env, 'SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ?', c.params.id, ent.entreprise_id)
      if (!pc || (pc.visibilite !== 'recruteurs' && !aPostule && c.user!.role !== 'admin')) throw introuvable('Profil introuvable.')
      const profil = await profilComplet(c, c.params.id)
      const candidatures = await tous(
        c.env,
        'SELECT ca.id, ca.etape, ca.cree_le, o.titre FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ? ORDER BY ca.cree_le DESC',
        c.params.id,
        ent.entreprise_id,
      )
      const viviers = await tous(c.env, 'SELECT v.id, v.nom, (SELECT 1 FROM vivier_membres vm WHERE vm.vivier_id = v.id AND vm.candidat_id = ?) AS membre FROM viviers v WHERE v.entreprise_id = ?', c.params.id, ent.entreprise_id)
      const favori = Boolean(await un(c.env, "SELECT 1 FROM favoris WHERE utilisateur_id = ? AND nature = 'talent' AND cible_id = ?", c.user!.id, c.params.id))
      // Les coordonnées ne sont visibles que si le candidat a postulé chez vous.
      if (!aPostule && c.user!.role !== 'admin') {
        ;(profil as any).email = null
        ;(profil as any).telephone = null
      }
      return { profil, candidatures, viviers, favori, coordonnees: Boolean(aPostule) || c.user!.role === 'admin' }
    },
  ],
  [
    'POST',
    '/api/recruteur/talents/:id/favori',
    async (c) => {
      const { user } = await exigerRecruteur(c)
      const b = await c.corps()
      if (b.actif) await exec(c.env, "INSERT OR IGNORE INTO favoris (utilisateur_id, nature, cible_id, cree_le) VALUES (?, 'talent', ?, ?)", user.id, c.params.id, maintenant())
      else await exec(c.env, "DELETE FROM favoris WHERE utilisateur_id = ? AND nature = 'talent' AND cible_id = ?", user.id, c.params.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/recruteur/talents/:id/proposer',
    async (c) => {
      // Inviter un talent à postuler à une offre : il reçoit une notification avec le lien.
      const { user, ent } = await exigerRecruteur(c, true)
      const b = await c.corps()
      const o = await un<any>(c.env, "SELECT id, titre FROM offres WHERE id = ? AND entreprise_id = ? AND statut = 'publiee'", String(b.offreId ?? ''), ent.entreprise_id)
      if (!o) throw invalide('Choisissez une offre publiée.')
      const pc = await un<any>(c.env, "SELECT visibilite FROM profils_candidats WHERE utilisateur_id = ?", c.params.id)
      if (!pc || pc.visibilite !== 'recruteurs') throw introuvable()
      await notifier(c.env, [c.params.id], 'invitation', `${ent.nom} vous invite à postuler`, o.titre, `/offres/${o.id}`)
      await journaliser(c.env, user.id, 'talent.invite', 'offre', o.id, { candidat: c.params.id })
      return { ok: true }
    },
  ],
  [
    'GET',
    '/api/recruteur/viviers',
    async (c) => {
      const { ent } = await exigerRecruteur(c)
      return tous(c.env, 'SELECT v.*, (SELECT COUNT(*) FROM vivier_membres vm WHERE vm.vivier_id = v.id) AS membres FROM viviers v WHERE v.entreprise_id = ? ORDER BY v.nom', ent.entreprise_id)
    },
  ],
  [
    'POST',
    '/api/recruteur/viviers',
    async (c) => {
      const { ent } = await exigerRecruteur(c, true)
      const b = await c.corps()
      const id = uid()
      await exec(c.env, 'INSERT INTO viviers (id, entreprise_id, nom, description, cree_le) VALUES (?,?,?,?,?)', id, ent.entreprise_id, texte(b.nom, 'Le nom', { requis: true, max: 80 }), texte(b.description, 'La description', { max: 500 }), maintenant())
      return { id }
    },
  ],
  [
    'DELETE',
    '/api/recruteur/viviers/:id',
    async (c) => {
      const { ent } = await exigerRecruteur(c, true)
      const v = await un(c.env, 'SELECT id FROM viviers WHERE id = ? AND entreprise_id = ?', c.params.id, ent.entreprise_id)
      if (!v) throw introuvable()
      await c.env.DB.batch([c.env.DB.prepare('DELETE FROM vivier_membres WHERE vivier_id = ?').bind(c.params.id), c.env.DB.prepare('DELETE FROM viviers WHERE id = ?').bind(c.params.id)])
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/recruteur/viviers/:id/membres',
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true)
      const b = await c.corps()
      const v = await un(c.env, 'SELECT id FROM viviers WHERE id = ? AND entreprise_id = ?', c.params.id, ent.entreprise_id)
      if (!v) throw introuvable()
      const candidat = String(b.candidatId ?? '')
      if (!(await un(c.env, "SELECT 1 FROM utilisateurs WHERE id = ? AND role = 'candidat'", candidat))) throw introuvable()
      if (b.retirer) await exec(c.env, 'DELETE FROM vivier_membres WHERE vivier_id = ? AND candidat_id = ?', c.params.id, candidat)
      else await exec(c.env, 'INSERT OR IGNORE INTO vivier_membres (vivier_id, candidat_id, ajoute_par, note, cree_le) VALUES (?,?,?,?,?)', c.params.id, candidat, user.id, texte(b.note, 'La note', { max: 300 }), maintenant())
      return { ok: true }
    },
  ],
  ['GET', '/api/recruteur/criteres-entretien', async () => CRITERES_ENTRETIEN],
]

// ---------- Messagerie (liée à une candidature) ----------
export async function envoyerMessage(c: Ctx, candidatureId: string, auteurId: string, texteMessage: string) {
  let conv = await un<any>(c.env, 'SELECT id FROM conversations WHERE candidature_id = ?', candidatureId)
  const t = maintenant()
  if (!conv) {
    conv = { id: uid() }
    await exec(c.env, 'INSERT INTO conversations (id, candidature_id, maj_le) VALUES (?,?,?)', conv.id, candidatureId, t)
  }
  await exec(c.env, 'INSERT INTO messages (id, conversation_id, auteur_id, texte, cree_le) VALUES (?,?,?,?,?)', uid(), conv.id, auteurId, texteMessage, t)
  await exec(c.env, 'UPDATE conversations SET maj_le = ? WHERE id = ?', t, conv.id)
  return conv.id as string
}

export { recalculerScore }
