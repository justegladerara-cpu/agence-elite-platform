// Comptes (inscription, connexion, mot de passe) et pages publiques (offres, entreprises, catalogue des tests).
import { slugifier } from '../commun/referentiels'
import { adhesion, administrateurs } from './metier'
import {
  choix,
  controlerMotDePasse,
  cookieFermeture,
  Ctx,
  email,
  empreinte,
  ErreurHttp,
  exec,
  exigerConnexion,
  fermerSession,
  hacherMotDePasse,
  introuvable,
  invalide,
  journaliser,
  json,
  limiter,
  lireJson,
  maintenant,
  notifier,
  ouvrirSession,
  texte,
  tous,
  uid,
  un,
  verifierMotDePasse,
} from './noyau'
import type { Route } from './routeur'
import { publique as offreExternePublique } from './routes-veille'

async function slugEntreprise(c: Ctx, nom: string) {
  const base = slugifier(nom) || 'entreprise'
  let s = base
  for (let i = 2; await un(c.env, 'SELECT 1 FROM entreprises WHERE slug = ?', s); i++) s = `${base}-${i}`
  return s
}

async function moi(c: Ctx) {
  const u = c.user
  if (!u) return { user: null }
  const ent = await adhesion(c.env, u.id)
  const nonLues = (await un<{ n: number }>(c.env, 'SELECT COUNT(*) AS n FROM notifications WHERE utilisateur_id = ? AND lue = 0', u.id))?.n ?? 0
  return { user: u, entreprise: ent, notificationsNonLues: nonLues }
}

export const routesPubliques: Route[] = [
  ['GET', '/api/auth/moi', async (c) => moi(c)],

  [
    'POST',
    '/api/auth/inscription',
    async (c) => {
      const b = await c.corps()
      const mail = email(b.email)
      await limiter(c.env, `inscription:${c.req.headers.get('cf-connecting-ip') ?? 'local'}`, 10, 60)
      const mdp = controlerMotDePasse(b.motDePasse)
      const nom = texte(b.nom, 'Le nom', { requis: true, max: 120, min: 2 })!
      const tel = texte(b.telephone, 'Le téléphone', { max: 30 })
      if (!b.accepteConditions) throw invalide("Vous devez accepter les conditions d'utilisation.")
      let invitation: any = null
      if (b.invitation) {
        invitation = await un(c.env, "SELECT * FROM jetons WHERE id = ? AND nature = 'invitation' AND utilise_le IS NULL AND expire_le > ?", await empreinte(String(b.invitation)), maintenant())
        if (!invitation) throw invalide("L'invitation n'est plus valable. Demandez-en une nouvelle.")
        if (invitation.email && invitation.email !== mail) throw invalide("Utilisez l'adresse e-mail qui a reçu l'invitation.")
      }
      const role = invitation ? 'recruteur' : choix(b.role, 'Le type de compte', ['candidat', 'recruteur'] as const, 'candidat')
      if (await un(c.env, 'SELECT 1 FROM utilisateurs WHERE email = ?', mail)) throw invalide('Un compte existe déjà avec cet e-mail : connectez-vous.')
      const { hash, sel } = await hacherMotDePasse(mdp)
      const id = uid()
      const t = maintenant()
      await exec(c.env, 'INSERT INTO utilisateurs (id, email, hash, sel, nom, telephone, role, statut, cree_le) VALUES (?,?,?,?,?,?,?,?,?)', id, mail, hash, sel, nom, tel, role, 'actif', t)
      if (role === 'candidat') {
        await exec(c.env, 'INSERT INTO profils_candidats (utilisateur_id, pays, ville, maj_le) VALUES (?,?,?,?)', id, texte(b.pays, 'Le pays', { max: 2 }), texte(b.ville, 'La ville', { max: 80 }), t)
      } else if (invitation) {
        await exec(c.env, 'INSERT INTO entreprise_membres (entreprise_id, utilisateur_id, role, cree_le) VALUES (?,?,?,?)', invitation.entreprise_id, id, invitation.role, t)
        await exec(c.env, 'UPDATE jetons SET utilise_le = ? WHERE id = ?', t, invitation.id)
        await journaliser(c.env, id, 'invitation.acceptee', 'entreprise', invitation.entreprise_id)
      } else {
        const e = b.entreprise ?? {}
        const nomE = texte(e.nom, "Le nom de l'entreprise", { requis: true, max: 120, min: 2 })!
        const eid = uid()
        await exec(
          c.env,
          'INSERT INTO entreprises (id, nom, slug, secteur, taille, pays, ville, site, description, statut, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
          eid,
          nomE,
          await slugEntreprise(c, nomE),
          texte(e.secteur, 'Le secteur', { max: 80 }),
          texte(e.taille, 'La taille', { max: 30 }),
          texte(e.pays, 'Le pays', { max: 2 }),
          texte(e.ville, 'La ville', { max: 80 }),
          texte(e.site, 'Le site', { max: 200 }),
          texte(e.description, 'La description', { max: 3000 }),
          'en_attente',
          t,
        )
        await exec(c.env, 'INSERT INTO entreprise_membres (entreprise_id, utilisateur_id, role, cree_le) VALUES (?,?,?,?)', eid, id, 'proprietaire', t)
        await notifier(c.env, await administrateurs(c.env), 'entreprise', `Nouvelle entreprise à vérifier : ${nomE}`, `Inscrite par ${nom}`, '/admin/entreprises')
      }
      await journaliser(c.env, id, 'compte.cree', 'utilisateur', id, { role })
      const cookie = await ouvrirSession(c.env, id, c.req.headers.get('user-agent'))
      c.user = { id, email: mail, nom, role, statut: 'actif', telephone: tel, mdp_a_changer: 0 }
      return json(await moi(c), 201, { 'set-cookie': cookie })
    },
  ],

  [
    'POST',
    '/api/auth/connexion',
    async (c) => {
      const b = await c.corps()
      const mail = email(b.email)
      await limiter(c.env, `connexion:${mail}`, 8, 15)
      const u = await un<any>(c.env, 'SELECT * FROM utilisateurs WHERE email = ?', mail)
      const ok = u ? await verifierMotDePasse(String(b.motDePasse ?? ''), u.hash, u.sel) : await hacherMotDePasse('leurre').then(() => false)
      if (!ok) throw new ErreurHttp(401, 'E-mail ou mot de passe incorrect.')
      if (u.statut !== 'actif') throw new ErreurHttp(403, 'Ce compte est suspendu. Contactez Agence Elite.')
      await exec(c.env, 'DELETE FROM tentatives WHERE cle = ?', `connexion:${mail}`)
      const cookie = await ouvrirSession(c.env, u.id, c.req.headers.get('user-agent'))
      c.user = { id: u.id, email: u.email, nom: u.nom, role: u.role, statut: u.statut, telephone: u.telephone, mdp_a_changer: u.mdp_a_changer }
      await journaliser(c.env, u.id, 'connexion', 'utilisateur', u.id)
      return json(await moi(c), 200, { 'set-cookie': cookie })
    },
  ],

  [
    'POST',
    '/api/auth/deconnexion',
    async (c) => {
      await fermerSession(c.env, c.req)
      return json({ ok: true }, 200, { 'set-cookie': cookieFermeture() })
    },
  ],

  [
    'POST',
    '/api/auth/mot-de-passe',
    async (c) => {
      const u = exigerConnexion(c)
      const b = await c.corps()
      const row = await un<any>(c.env, 'SELECT hash, sel FROM utilisateurs WHERE id = ?', u.id)
      if (!(await verifierMotDePasse(String(b.actuel ?? ''), row.hash, row.sel))) throw invalide('Le mot de passe actuel est incorrect.')
      const { hash, sel } = await hacherMotDePasse(controlerMotDePasse(b.nouveau))
      await exec(c.env, 'UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 0 WHERE id = ?', hash, sel, u.id)
      await exec(c.env, 'DELETE FROM sessions WHERE utilisateur_id = ?', u.id)
      await journaliser(c.env, u.id, 'mot_de_passe.change', 'utilisateur', u.id)
      const cookie = await ouvrirSession(c.env, u.id, c.req.headers.get('user-agent'))
      return json({ ok: true }, 200, { 'set-cookie': cookie })
    },
  ],

  [
    'POST',
    '/api/auth/reinitialiser',
    async (c) => {
      const b = await c.corps()
      await limiter(c.env, `reinit:${c.req.headers.get('cf-connecting-ip') ?? 'local'}`, 10, 30)
      const j = await un<any>(c.env, "SELECT * FROM jetons WHERE id = ? AND nature = 'reinitialisation' AND utilise_le IS NULL AND expire_le > ?", await empreinte(String(b.jeton ?? '')), maintenant())
      if (!j) throw invalide("Ce lien n'est plus valable. Demandez-en un nouveau à Agence Elite.")
      const { hash, sel } = await hacherMotDePasse(controlerMotDePasse(b.nouveau))
      await exec(c.env, 'UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 0 WHERE id = ?', hash, sel, j.utilisateur_id)
      await exec(c.env, 'UPDATE jetons SET utilise_le = ? WHERE id = ?', maintenant(), j.id)
      await exec(c.env, 'DELETE FROM sessions WHERE utilisateur_id = ?', j.utilisateur_id)
      await journaliser(c.env, j.utilisateur_id, 'mot_de_passe.reinitialise', 'utilisateur', j.utilisateur_id)
      return { ok: true }
    },
  ],

  [
    'POST',
    '/api/auth/mot-de-passe-oublie',
    async (c) => {
      const b = await c.corps()
      const mail = email(b.email)
      await limiter(c.env, `oubli:${mail}`, 3, 60)
      const u = await un<any>(c.env, 'SELECT id, nom FROM utilisateurs WHERE email = ?', mail)
      // La demande arrive chez l'administration, qui envoie un lien personnel (pas d'envoi d'e-mail automatique).
      if (u) await notifier(c.env, await administrateurs(c.env), 'compte', `Mot de passe oublié : ${u.nom}`, mail, `/admin/utilisateurs?q=${encodeURIComponent(mail)}`)
      return { ok: true }
    },
  ],

  [
    'GET',
    '/api/auth/invitation/:jeton',
    async (c) => {
      const j = await un<any>(
        c.env,
        `SELECT j.email, j.role, e.nom AS entreprise FROM jetons j JOIN entreprises e ON e.id = j.entreprise_id
         WHERE j.id = ? AND j.nature = 'invitation' AND j.utilise_le IS NULL AND j.expire_le > ?`,
        await empreinte(c.params.jeton),
        maintenant(),
      )
      if (!j) throw introuvable("L'invitation n'est plus valable.")
      return j
    },
  ],

  [
    'PUT',
    '/api/auth/compte',
    async (c) => {
      const u = exigerConnexion(c)
      const b = await c.corps()
      await exec(c.env, 'UPDATE utilisateurs SET nom = ?, telephone = ? WHERE id = ?', texte(b.nom, 'Le nom', { requis: true, max: 120, min: 2 }), texte(b.telephone, 'Le téléphone', { max: 30 }), u.id)
      return { ok: true }
    },
  ],

  [
    'POST',
    '/api/auth/supprimer-compte',
    async (c) => {
      const u = exigerConnexion(c)
      if (u.role === 'admin') throw invalide("Un compte administrateur ne peut pas être supprimé depuis cet écran.")
      const b = await c.corps()
      const row = await un<any>(c.env, 'SELECT hash, sel FROM utilisateurs WHERE id = ?', u.id)
      if (!(await verifierMotDePasse(String(b.motDePasse ?? ''), row.hash, row.sel))) throw invalide('Mot de passe incorrect.')
      const fichiers = await tous<{ id: string }>(c.env, 'SELECT id FROM fichiers WHERE proprietaire_id = ?', u.id)
      for (const f of fichiers) await c.env.FICHIERS.delete(`f/${f.id}`)
      await c.env.DB.batch([
        c.env.DB.prepare('DELETE FROM fichiers WHERE proprietaire_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM experiences WHERE utilisateur_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM formations WHERE utilisateur_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM profils_candidats WHERE utilisateur_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM alertes WHERE candidat_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM favoris WHERE utilisateur_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM sessions WHERE utilisateur_id = ?').bind(u.id),
        c.env.DB.prepare('DELETE FROM vivier_membres WHERE candidat_id = ?').bind(u.id),
        c.env.DB.prepare("UPDATE candidatures SET etape = 'retiree', message = NULL, cv_fichier_id = NULL WHERE candidat_id = ?").bind(u.id),
        c.env.DB.prepare("UPDATE utilisateurs SET email = ?, nom = 'Compte supprimé', telephone = NULL, statut = 'suspendu', hash = '-', sel = '-' WHERE id = ?").bind(`supprime-${u.id}@invalid`, u.id),
      ])
      await journaliser(c.env, u.id, 'compte.supprime', 'utilisateur', u.id)
      return json({ ok: true }, 200, { 'set-cookie': cookieFermeture() })
    },
  ],

  // ---------- Public ----------
  [
    'GET',
    '/api/accueil',
    async (c) => {
      const t = maintenant().slice(0, 10)
      // L'accueil montre toutes les offres : celles publiées sur Elite Emploi et celles repérées ailleurs (source indiquée).
      const ext = "statut = 'publiee' AND doublon_de IS NULL"
      const [offres, externes, entreprises, repertoire, candidats, une, recentesExternes, metiers, villes] = await Promise.all([
        un<{ n: number }>(c.env, "SELECT COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND (expire_le IS NULL OR expire_le >= ?)", t),
        un<{ n: number }>(c.env, `SELECT COUNT(*) AS n FROM offres_externes WHERE ${ext}`),
        un<{ n: number }>(c.env, "SELECT COUNT(*) AS n FROM entreprises WHERE statut = 'verifiee'"),
        un<{ n: number }>(c.env, "SELECT COUNT(*) AS n FROM repertoire_entreprises WHERE statut != 'masquee' AND (nb_offres > 0 OR statut = 'verifiee') AND entreprise_id IS NULL"),
        un<{ n: number }>(c.env, "SELECT COUNT(*) AS n FROM utilisateurs WHERE role = 'candidat' AND statut = 'actif'"),
        listeOffres(c, { une: true, limite: 6 }),
        tous<any>(c.env, `SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE oe.statut = 'publiee' AND oe.doublon_de IS NULL ORDER BY COALESCE(oe.publiee_le, oe.detectee_le) DESC LIMIT 6`),
        tous<{ metier: string; n: number }>(
          c.env,
          `SELECT metier, SUM(n) AS n FROM (SELECT metier, COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND metier IS NOT NULL AND (expire_le IS NULL OR expire_le >= ?) GROUP BY metier
             UNION ALL SELECT metier, COUNT(*) AS n FROM offres_externes WHERE ${ext} AND metier IS NOT NULL AND metier != '' GROUP BY metier) GROUP BY metier ORDER BY n DESC LIMIT 12`,
          t,
        ),
        tous<{ ville: string; pays: string; n: number }>(
          c.env,
          `SELECT ville, pays, SUM(n) AS n FROM (SELECT ville, pays, COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND ville IS NOT NULL AND (expire_le IS NULL OR expire_le >= ?) GROUP BY ville, pays
             UNION ALL SELECT ville, COALESCE(pays, 'CG') AS pays, COUNT(*) AS n FROM offres_externes WHERE ${ext} AND ville IS NOT NULL AND ville != '' GROUP BY ville, pays) GROUP BY ville, pays ORDER BY n DESC LIMIT 8`,
          t,
        ),
      ])
      const tests = await un<{ n: number }>(c.env, "SELECT COUNT(*) AS n FROM tests WHERE public = 1 AND statut = 'publie'")
      return {
        chiffres: { offres: (offres?.n ?? 0) + (externes?.n ?? 0), offres_elite: offres?.n ?? 0, offres_externes: externes?.n ?? 0, entreprises: (entreprises?.n ?? 0) + (repertoire?.n ?? 0), candidats: candidats?.n ?? 0, tests: tests?.n ?? 0 },
        offres: une.items,
        offres_externes: recentesExternes.map(offreExternePublique),
        metiers,
        villes,
      }
    },
  ],

  [
    'GET',
    '/api/offres',
    async (c) => {
      const q = c.url.searchParams
      return listeOffres(c, {
        q: q.get('q') ?? undefined,
        pays: q.get('pays') ?? undefined,
        ville: q.get('ville') ?? undefined,
        contrat: q.get('contrat') ?? undefined,
        metier: q.get('metier') ?? undefined,
        teletravail: q.get('teletravail') ?? undefined,
        entreprise: q.get('entreprise') ?? undefined,
        page: Math.max(1, Number(q.get('page') ?? 1) || 1),
        tri: q.get('tri') ?? 'recent',
      })
    },
  ],

  [
    'GET',
    '/api/offres/:id',
    async (c) => {
      const o = await un<any>(
        c.env,
        `SELECT o.*, e.nom AS entreprise_nom, e.nature AS entreprise_nature, e.slug AS entreprise_slug, e.secteur AS entreprise_secteur, e.description AS entreprise_description,
                e.taille AS entreprise_taille, e.site AS entreprise_site, e.logo_fichier_id
         FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ? OR o.slug = ? OR o.reference = ?`,
        c.params.id,
        c.params.id,
        c.params.id.toUpperCase(),
      )
      if (!o) throw introuvable("Cette offre n'existe pas.")
      const estMembre = c.user && (c.user.role === 'admin' || (await un(c.env, 'SELECT 1 FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?', o.entreprise_id, c.user.id)))
      if (o.statut !== 'publiee' && !estMembre) throw introuvable("Cette offre n'est plus disponible.")
      if (o.statut === 'publiee' && !estMembre) await exec(c.env, 'UPDATE offres SET vues = vues + 1 WHERE id = ?', o.id)
      const ids = lireJson<string[]>(o.tests_requis, [])
      const tests = ids.length ? await tous(c.env, `SELECT id, titre, duree_minutes, categorie FROM tests WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids) : []
      let candidature = null
      let favori = false
      if (c.user) {
        candidature = await un(c.env, 'SELECT id, reference, etape, cree_le FROM candidatures WHERE offre_id = ? AND candidat_id = ?', o.id, c.user.id)
        favori = Boolean(await un(c.env, "SELECT 1 FROM favoris WHERE utilisateur_id = ? AND nature = 'offre' AND cible_id = ?", c.user.id, o.id))
      }
      const similaires = await tous(
        c.env,
        `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, e.nom AS entreprise_nom, o.confidentielle FROM offres o JOIN entreprises e ON e.id = o.entreprise_id
         WHERE o.statut = 'publiee' AND o.id <> ? AND (o.metier = ? OR o.entreprise_id = ?) ORDER BY o.publiee_le DESC LIMIT 4`,
        o.id,
        o.metier,
        o.entreprise_id,
      )
      Object.assign(o, await etatOffre(c.env, o))
      return { offre: masquer(o), tests, candidature, favori, similaires: similaires.map(masquer), gestion: Boolean(estMembre) }
    },
  ],

  [
    'GET',
    '/api/entreprises/:slug',
    async (c) => {
      const e = await un<any>(c.env, "SELECT id, nom, slug, secteur, taille, pays, ville, site, description, logo_fichier_id, statut FROM entreprises WHERE slug = ? AND statut = 'verifiee'", c.params.slug)
      if (!e) throw introuvable('Entreprise introuvable.')
      const offres = await listeOffres(c, { entreprise: e.id, limite: 50 })
      return { entreprise: e, offres: offres.items }
    },
  ],

  [
    'GET',
    '/api/entreprises',
    async (c) =>
      tous(
        c.env,
        `SELECT e.nom, e.slug, e.secteur, e.ville, e.pays, e.logo_fichier_id,
           (SELECT COUNT(*) FROM offres o WHERE o.entreprise_id = e.id AND o.statut = 'publiee' AND o.confidentielle = 0) AS offres
         FROM entreprises e WHERE e.statut = 'verifiee' ORDER BY offres DESC, e.nom LIMIT 100`,
      ),
  ],

  [
    'GET',
    '/api/catalogue-tests',
    async (c) =>
      tous(
        c.env,
        `SELECT t.id, t.titre, t.categorie, t.description, t.duree_minutes, t.seuil, t.niveau,
                MIN(COALESCE(t.nb_questions, 1000), (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id)) AS questions
         FROM tests t WHERE t.public = 1 AND t.statut = 'publie' ORDER BY t.categorie, t.titre`,
      ),
  ],
]

// État visible d'une offre : ouverte, en sélection (des candidats avancent), pourvue (tous les postes recrutés),
// fermée. « Offre vérifiée » : offre gérée directement par Agence Elite.
async function etatOffre(env: Ctx['env'], o: any) {
  const n = await un<any>(
    env,
    "SELECT SUM(CASE WHEN etape = 'embauche' THEN 1 ELSE 0 END) AS embauches, SUM(CASE WHEN etape IN ('preselection','test','entretien','offre') THEN 1 ELSE 0 END) AS selection FROM candidatures WHERE offre_id = ?",
    o.id,
  )
  const postes = o.nb_postes || 1
  const etat = o.statut !== 'publiee' || (o.expire_le && o.expire_le < maintenant().slice(0, 10)) ? 'fermee' : (n?.embauches ?? 0) >= postes ? 'pourvue' : (n?.selection ?? 0) > 0 ? 'en_selection' : 'ouverte'
  return { etat_recrutement: etat, postes_pourvus: Math.min(postes, n?.embauches ?? 0), offre_verifiee: o.entreprise_nature === 'plateforme' }
}

function masquer(o: any) {
  if (o.confidentielle) {
    o.entreprise_nom = 'Entreprise confidentielle'
    o.entreprise_slug = null
    o.entreprise_description = null
    o.entreprise_site = null
    o.logo_fichier_id = null
  }
  return o
}

export async function listeOffres(
  c: Ctx,
  f: { q?: string; pays?: string; ville?: string; contrat?: string; metier?: string; teletravail?: string; entreprise?: string; page?: number; limite?: number; une?: boolean; tri?: string },
) {
  const where = ["o.statut = 'publiee'", "e.statut <> 'suspendue'", '(o.expire_le IS NULL OR o.expire_le >= ?)']
  const p: unknown[] = [maintenant().slice(0, 10)]
  if (f.q) {
    const mots = f.q.trim().split(/\s+/).filter(Boolean).slice(0, 6)
    for (const m of mots) {
      where.push("(o.titre LIKE ? OR o.description LIKE ? OR o.metier LIKE ? OR o.competences LIKE ? OR (e.nom LIKE ? AND o.confidentielle = 0))")
      const l = `%${m}%`
      p.push(l, l, l, l, l)
    }
  }
  if (f.pays) (where.push('o.pays = ?'), p.push(f.pays))
  if (f.ville) (where.push('o.ville LIKE ?'), p.push(`%${f.ville}%`))
  if (f.contrat) (where.push('o.contrat = ?'), p.push(f.contrat))
  if (f.metier) (where.push('o.metier = ?'), p.push(f.metier))
  if (f.teletravail) (where.push('o.teletravail = ?'), p.push(f.teletravail))
  if (f.entreprise) (where.push('o.entreprise_id = ? AND o.confidentielle = 0'), p.push(f.entreprise))
  const limite = f.limite ?? 20
  const page = f.page ?? 1
  const ordre = f.une ? 'o.a_la_une DESC, o.publiee_le DESC' : f.tri === 'salaire' ? 'COALESCE(o.salaire_max, o.salaire_min, 0) DESC' : 'o.a_la_une DESC, o.publiee_le DESC'
  const sqlBase = `FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE ${where.join(' AND ')}`
  const total = (await un<{ n: number }>(c.env, `SELECT COUNT(*) AS n ${sqlBase}`, ...p))?.n ?? 0
  const items = await tous(
    c.env,
    `SELECT o.id, o.slug, o.titre, o.metier, o.pays, o.ville, o.contrat, o.teletravail, o.salaire_min, o.salaire_max, o.devise, o.a_la_une,
            o.publiee_le, o.expire_le, o.confidentielle, o.competences, o.experience_min, e.nom AS entreprise_nom, e.slug AS entreprise_slug, e.logo_fichier_id,
            o.reference, o.nb_postes, (e.nature = 'plateforme') AS offre_verifiee,
            (SELECT COUNT(*) FROM candidatures ca WHERE ca.offre_id = o.id AND ca.etape = 'embauche') AS embauches,
            (SELECT COUNT(*) FROM candidatures ca WHERE ca.offre_id = o.id AND ca.etape IN ('preselection','test','entretien','offre')) AS en_selection,
            substr(o.description, 1, 220) AS extrait
     ${sqlBase} ORDER BY ${ordre} LIMIT ? OFFSET ?`,
    ...p,
    limite,
    (page - 1) * limite,
  )
  return {
    items: items.map((o: any) => masquer({ ...o, offre_verifiee: Boolean(o.offre_verifiee), etat_recrutement: o.embauches >= (o.nb_postes || 1) ? 'pourvue' : o.en_selection > 0 ? 'en_selection' : 'ouverte' })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limite)),
  }
}
