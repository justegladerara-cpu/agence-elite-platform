// Veille emploi : sources, collectes, offres externes (administration), offres externes publiques et candidatures.
import { classer, offreExterneMatch } from './match'
import { Ctx, choix, entier, exec, exigerRole, introuvable, invalide, journaliser, lireJson, listeTextes, maintenant, notifier, texte, tous, uid, un, prochainNumero } from './noyau'
import type { Route } from './routeur'
import { collecterSource, empreinteOffre } from './veille'

const METHODES = ['rss', 'jsonld', 'liens', 'api_reliefweb'] as const
const STATUTS_SOURCE = ['active', 'suspendue', 'a_verifier'] as const
export const STATUTS_EXTERNES = ['detectee', 'verification', 'validee', 'publiee', 'masquee', 'expiree', 'rejetee'] as const

function lireSource(b: any) {
  const url = texte(b.url, 'L’adresse', { requis: true, max: 500 })!
  if (!/^https:\/\//.test(url)) throw invalide('L’adresse doit commencer par https://')
  const methode = choix(b.methode, 'La méthode', METHODES)
  const config = typeof b.config === 'object' && b.config ? b.config : {}
  if (methode === 'liens') {
    if (!config.motif_liens) throw invalide('Indiquez le motif des liens d’annonces (ex. /emploi/job-).')
    try {
      new RegExp(config.motif_liens)
    } catch {
      throw invalide('Le motif des liens n’est pas valide.')
    }
  }
  return {
    nom: texte(b.nom, 'Le nom', { requis: true, max: 120, min: 2 })!,
    url,
    type: texte(b.type, 'Le type', { max: 40 }) ?? 'site_emploi',
    pays: (texte(b.pays, 'Le pays', { max: 2 }) ?? 'CG').toUpperCase(),
    secteurs: JSON.stringify(listeTextes(b.secteurs, 'Les secteurs', 20, 60)),
    methode,
    config: JSON.stringify({ motif_liens: config.motif_liens ? String(config.motif_liens).slice(0, 200) : undefined, max: config.max ? Math.min(Number(config.pages) > 1 ? 200 : 40, Number(config.max) || 25) : undefined, pages: Number(config.pages) > 1 ? Math.min(15, Math.round(Number(config.pages))) : undefined, parametre_page: config.parametre_page ? String(config.parametre_page).replace(/[^\w-]/g, '').slice(0, 30) || undefined : undefined, analyse: config.analyse === 'fiche' ? 'fiche' : undefined, nom_court: config.nom_court ? String(config.nom_court).slice(0, 60) : undefined, observation: config.observation ? String(config.observation).slice(0, 600) : undefined, appname: config.appname ? String(config.appname).slice(0, 80) : undefined, candidature: config.candidature === 'elite' ? 'elite' : undefined, pays_iso3: config.pays_iso3 ? String(config.pays_iso3).slice(0, 3) : undefined }),
    frequence_heures: entier(b.frequence_heures ?? 24, 'La fréquence', { min: 0, max: 24 * 14 }) ?? 24,
    conditions: texte(b.conditions, 'Les conditions', { max: 2000 }),
    publication_auto: b.publication_auto ? 1 : 0,
  }
}

async function historique(c: Ctx, offreId: string, action: string, detail?: string | null) {
  await exec(c.env, 'INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)', uid(), offreId, action, c.user?.id ?? null, detail ?? null, maintenant())
}

// Vue complète (administration) : source et annonce d'origine, pour le travail interne de l'équipe.
export const complete = (o: any) => ({
  id: o.id,
  titre: o.titre,
  entreprise: o.entreprise,
  ville: o.ville,
  pays: o.pays,
  secteur: o.secteur,
  metier: o.metier,
  resume: o.resume,
  contrat: o.contrat,
  experience: o.experience,
  formation: o.formation,
  competences: lireJson(o.competences, []),
  publiee_le: o.publiee_le,
  date_limite: o.date_limite,
  salaire: o.salaire,
  teletravail: o.teletravail,
  detectee_le: o.detectee_le,
  url_origine: o.url_origine,
  // Offre saisie par l'équipe : la source affichée est l'annonce publique d'origine (lien fourni).
  source_nom: o.source_id === 'src-manuelle' ? 'annonce publique (lien d’origine)' : o.source_nom,
  source_manuelle: o.source_id === 'src-manuelle',
  mode_candidature: o.mode_candidature,
  details: lireJson(o.details, {}),
  nb_postes: o.nb_postes ?? null,
  verifiee_le: o.verifiee_le ?? null,
  entreprise_slug: o.entreprise_slug ?? null,
  externe: true,
})

// Vue publique : présentée comme toutes les offres Elite Emploi, sans source ni lien vers un autre site.
// Les lignes qui renvoient ailleurs (site d'emploi, adresse web ou e-mail, lieu de dépôt) sont retirées : on postule sur Elite Emploi.
const AILLEURS = /acpe|agence congolaise pour l.emploi|emploi ?congo|https?:\/\/|www\.|\S+@\S+\.\w+|site d.origine|d[ée]pos(er|ez|é)s? (au|à|a l)/i
export const sansRenvoi = (t: string | null | undefined) =>
  t ? t.split(/(?<=[.!?])\s+|\n+/).filter((l) => !AILLEURS.test(l)).join(' ').trim() || null : t ?? null
export const publique = (o: any) => {
  const { url_origine, source_nom, source_manuelle, verifiee_le, ...reste } = complete(o)
  const details = Object.fromEntries(
    Object.entries((reste.details ?? {}) as Record<string, string[]>)
      .map(([k, v]) => [k, (Array.isArray(v) ? v : []).filter((l) => typeof l === 'string' && !AILLEURS.test(l))])
      .filter(([, v]) => (v as string[]).length),
  )
  return { ...reste, entreprise: reste.entreprise && AILLEURS.test(reste.entreprise) ? null : reste.entreprise, resume: sansRenvoi(reste.resume), details, mode_candidature: 'elite' }
}

export const routesVeille: Route[] = [
  // ---------- Sources ----------
  [
    'GET',
    '/api/admin/veille/sources',
    async (c) => {
      exigerRole(c, 'admin')
      return tous(c.env, 'SELECT * FROM sources_veille ORDER BY statut, nom')
    },
  ],
  [
    'POST',
    '/api/admin/veille/sources',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const s = lireSource(await c.corps())
      const id = uid()
      const t = maintenant()
      await exec(c.env, 'INSERT INTO sources_veille (id, nom, url, type, pays, secteurs, methode, config, frequence_heures, conditions, publication_auto, statut, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)', id, s.nom, s.url, s.type, s.pays, s.secteurs, s.methode, s.config, s.frequence_heures, s.conditions, s.publication_auto, 'a_verifier', t, t)
      await journaliser(c.env, u.id, 'veille.source_creee', 'source', id, { nom: s.nom })
      return { id }
    },
  ],
  [
    'PUT',
    '/api/admin/veille/sources/:id',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const s = lireSource(await c.corps())
      const r = await c.env.DB.prepare('UPDATE sources_veille SET nom = ?, url = ?, type = ?, pays = ?, secteurs = ?, methode = ?, config = ?, frequence_heures = ?, conditions = ?, publication_auto = ?, maj_le = ? WHERE id = ?')
        .bind(s.nom, s.url, s.type, s.pays, s.secteurs, s.methode, s.config, s.frequence_heures, s.conditions, s.publication_auto, maintenant(), c.params.id)
        .run()
      if (!r.meta.changes) throw introuvable()
      await journaliser(c.env, u.id, 'veille.source_modifiee', 'source', c.params.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/veille/sources/:id/statut',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const statut = choix((await c.corps()).statut, 'Le statut', STATUTS_SOURCE)
      const s = await un<any>(c.env, 'SELECT * FROM sources_veille WHERE id = ?', c.params.id)
      if (!s) throw introuvable()
      if (statut === 'active' && !s.conditions) throw invalide('Avant d’activer, documentez les conditions d’utilisation de la source (champ « Conditions »).')
      await exec(c.env, 'UPDATE sources_veille SET statut = ?, maj_le = ? WHERE id = ?', statut, maintenant(), c.params.id)
      await journaliser(c.env, u.id, `veille.source_${statut}`, 'source', c.params.id)
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/veille/sources/:id/collecter',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const s = await un<any>(c.env, 'SELECT statut, conditions FROM sources_veille WHERE id = ?', c.params.id)
      if (!s) throw introuvable()
      if (s.statut === 'a_verifier' && !s.conditions) throw invalide('Documentez d’abord les conditions d’utilisation de la source.')
      const r = await collecterSource(c.env, c.params.id, 'manuel', u.id)
      if ((r as any).deja) throw invalide('Une collecte est déjà en cours sur cette source.')
      return r
    },
  ],
  [
    'GET',
    '/api/admin/veille/collectes',
    async (c) => {
      exigerRole(c, 'admin')
      const source = c.url.searchParams.get('source')
      const rows = await tous<any>(c.env, `SELECT co.*, s.nom AS source_nom FROM collectes co JOIN sources_veille s ON s.id = co.source_id ${source ? 'WHERE co.source_id = ?' : ''} ORDER BY co.debut DESC LIMIT 100`, ...(source ? [source] : []))
      return rows.map((r) => ({ ...r, journal: lireJson(r.journal, []) }))
    },
  ],

  // ---------- Offres externes (administration) ----------
  [
    'GET',
    '/api/admin/offres-externes',
    async (c) => {
      exigerRole(c, 'admin')
      const q = c.url.searchParams
      const where: string[] = ['oe.doublon_de IS NULL']
      const p: unknown[] = []
      if (q.get('statut')) (where.push('oe.statut = ?'), p.push(q.get('statut')))
      if (q.get('source')) (where.push('oe.source_id = ?'), p.push(q.get('source')))
      if (q.get('q')) (where.push('(oe.titre LIKE ? OR oe.entreprise LIKE ? OR oe.ville LIKE ?)'), p.push(`%${q.get('q')}%`, `%${q.get('q')}%`, `%${q.get('q')}%`))
      const page = Math.max(1, Number(q.get('page') ?? 1) || 1)
      const [items, total, comptes] = await Promise.all([
        tous<any>(c.env, `SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE ${where.join(' AND ')} ORDER BY oe.detectee_le DESC LIMIT 30 OFFSET ?`, ...p, (page - 1) * 30),
        un<{ n: number }>(c.env, `SELECT COUNT(*) AS n FROM offres_externes oe WHERE ${where.join(' AND ')}`, ...p),
        tous<any>(c.env, 'SELECT statut, COUNT(*) AS n FROM offres_externes WHERE doublon_de IS NULL GROUP BY statut'),
      ])
      return { items: items.map((o) => ({ ...complete(o), statut: o.statut, source_id: o.source_id, sources_vues: lireJson(o.sources_vues, []).length })), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 30)), comptes: Object.fromEntries(comptes.map((x) => [x.statut, x.n])) }
    },
  ],
  [
    'POST',
    '/api/admin/offres-externes',
    async (c) => {
      // Ajout à la main d'une annonce publique repérée par l'équipe (lien d'origine obligatoire, résumé court).
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const url = texte(b.url_origine, 'Le lien de l’annonce d’origine', { requis: true, max: 500 })!
      if (!/^https?:\/\//.test(url)) throw invalide('Le lien doit commencer par http:// ou https://')
      if (await un(c.env, 'SELECT 1 FROM offres_externes WHERE url_origine = ?', url)) throw invalide('Cette annonce est déjà enregistrée.')
      const titre = texte(b.titre, 'Le poste', { requis: true, max: 200 })!
      const id = uid()
      const t = maintenant()
      await exec(
        c.env,
        'INSERT INTO offres_externes (id, source_id, url_origine, empreinte, titre, entreprise, ville, pays, metier, resume, contrat, experience, formation, competences, date_limite, salaire, detectee_le, vue_le, maj_le, statut, mode_candidature, sources_vues) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        id, 'src-manuelle', url, await empreinteOffre({ titre, entreprise: b.entreprise, ville: b.ville }), titre,
        texte(b.entreprise, 'L’entreprise', { max: 160 }), texte(b.ville, 'La ville', { max: 80 }), (texte(b.pays, 'Le pays', { max: 2 }) ?? 'CG').toUpperCase(),
        texte(b.metier, 'Le métier', { max: 80 }), texte(b.resume, 'Le résumé', { max: 1200 }), texte(b.contrat, 'Le contrat', { max: 30 }),
        texte(b.experience, 'L’expérience', { max: 120 }), texte(b.formation, 'La formation', { max: 160 }), JSON.stringify(listeTextes(b.competences, 'Les compétences', 20, 60)),
        texte(b.date_limite, 'La date limite', { max: 10 }), texte(b.salaire, 'Le salaire', { max: 80 }), t, t, t, 'validee',
        choix(b.mode_candidature, 'Le mode de candidature', ['externe', 'elite'] as const, 'externe'), JSON.stringify([url]),
      )
      await historique(c, id, 'ajoutee_manuellement')
      await journaliser(c.env, u.id, 'offre_externe.ajoutee', 'offre_externe', id)
      return { id }
    },
  ],
  [
    'GET',
    '/api/admin/offres-externes/:id',
    async (c) => {
      exigerRole(c, 'admin')
      const o = await un<any>(c.env, 'SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE oe.id = ?', c.params.id)
      if (!o) throw introuvable()
      const [hist, cands] = await Promise.all([
        tous(c.env, 'SELECT h.*, u.nom AS acteur_nom FROM offres_externes_historique h LEFT JOIN utilisateurs u ON u.id = h.acteur_id WHERE h.offre_id = ? ORDER BY h.cree_le DESC LIMIT 50', o.id),
        tous(c.env, 'SELECT ce.*, u.nom FROM candidatures_externes ce JOIN utilisateurs u ON u.id = ce.candidat_id WHERE ce.offre_externe_id = ? ORDER BY ce.cree_le DESC', o.id),
      ])
      return { offre: { ...complete(o), statut: o.statut, motif: o.motif, sources_vues: lireJson(o.sources_vues, []) }, historique: hist, candidatures: cands }
    },
  ],
  [
    'PUT',
    '/api/admin/offres-externes/:id',
    async (c) => {
      exigerRole(c, 'admin')
      const b = await c.corps()
      const r = await c.env.DB.prepare('UPDATE offres_externes SET titre = ?, entreprise = ?, ville = ?, pays = ?, metier = ?, resume = ?, contrat = ?, experience = ?, formation = ?, competences = ?, date_limite = ?, salaire = ?, mode_candidature = ?, maj_le = ? WHERE id = ?')
        .bind(
          texte(b.titre, 'Le poste', { requis: true, max: 200 }),
          texte(b.entreprise, 'L’entreprise', { max: 160 }),
          texte(b.ville, 'La ville', { max: 80 }),
          texte(b.pays, 'Le pays', { max: 2 }),
          texte(b.metier, 'Le métier', { max: 80 }),
          texte(b.resume, 'Le résumé', { max: 1200 }),
          texte(b.contrat, 'Le contrat', { max: 30 }),
          texte(b.experience, 'L’expérience', { max: 120 }),
          texte(b.formation, 'La formation', { max: 160 }),
          JSON.stringify(listeTextes(b.competences, 'Les compétences', 20, 60)),
          texte(b.date_limite, 'La date limite', { max: 10 }),
          texte(b.salaire, 'Le salaire', { max: 80 }),
          choix(b.mode_candidature, 'Le mode de candidature', ['externe', 'elite'] as const, 'externe'),
          maintenant(),
          c.params.id,
        )
        .run()
      if (!r.meta.changes) throw introuvable()
      await historique(c, c.params.id, 'modifiee')
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/offres-externes/:id/statut',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const statut = choix(b.statut, 'Le statut', STATUTS_EXTERNES)
      const motif = texte(b.motif, 'Le motif', { max: 300 })
      const o = await un<any>(c.env, 'SELECT * FROM offres_externes WHERE id = ?', c.params.id)
      if (!o) throw introuvable()
      await exec(c.env, 'UPDATE offres_externes SET statut = ?, motif = ?, maj_le = ? WHERE id = ?', statut, motif, maintenant(), o.id)
      await historique(c, o.id, statut, motif)
      await journaliser(c.env, u.id, `offre_externe.${statut}`, 'offre_externe', o.id)
      return { ok: true }
    },
  ],
  [
    'DELETE',
    '/api/admin/offres-externes/:id',
    async (c) => {
      const u = exigerRole(c, 'admin')
      if (await un(c.env, 'SELECT 1 FROM candidatures_externes WHERE offre_externe_id = ?', c.params.id)) throw invalide('Des candidats ont postulé : masquez ou expirez l’offre plutôt que de la supprimer.')
      await exec(c.env, 'DELETE FROM offres_externes WHERE id = ?', c.params.id)
      await exec(c.env, 'DELETE FROM offres_externes_historique WHERE offre_id = ?', c.params.id)
      await journaliser(c.env, u.id, 'offre_externe.supprimee', 'offre_externe', c.params.id)
      return { ok: true }
    },
  ],
  [
    'GET',
    '/api/admin/offres-externes/:id/compatibles',
    async (c) => {
      exigerRole(c, 'admin')
      const o = await offreExterneMatch(c.env, c.params.id)
      if (!o) throw introuvable()
      return (await classer(c.env, o, 0, 50)).map((x) => ({ id: x.candidat.id, nom: x.candidat.nom, titre: x.candidat.titre, ville: x.candidat.ville, score: x.score, criteres: x.criteres }))
    },
  ],
  [
    'GET',
    '/api/admin/candidatures-externes',
    async (c) => {
      exigerRole(c, 'admin')
      return tous(c.env, "SELECT ce.*, u.nom, u.email, oe.titre, oe.entreprise, oe.url_origine FROM candidatures_externes ce JOIN utilisateurs u ON u.id = ce.candidat_id JOIN offres_externes oe ON oe.id = ce.offre_externe_id ORDER BY ce.cree_le DESC LIMIT 200")
    },
  ],
  [
    'POST',
    '/api/admin/candidatures-externes/:id/transmise',
    async (c) => {
      // Marquée « transmise » uniquement quand l'équipe l'a réellement envoyée à l'entreprise (action humaine, tracée).
      const u = exigerRole(c, 'admin')
      const ce = await un<any>(c.env, "SELECT ce.*, oe.titre FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id WHERE ce.id = ? AND ce.statut = 'enregistree'", c.params.id)
      if (!ce) throw introuvable()
      const t = maintenant()
      await exec(c.env, "UPDATE candidatures_externes SET statut = 'transmise', transmise_le = ?, transmise_par = ?, maj_le = ? WHERE id = ?", t, u.id, t, ce.id)
      await notifier(c.env, [ce.candidat_id], 'candidature', 'Candidature transmise', `Votre candidature « ${ce.titre} » a été transmise à l’entreprise par Agence Elite.`, '/espace/candidatures')
      await journaliser(c.env, u.id, 'candidature_externe.transmise', 'candidature_externe', ce.id)
      return { ok: true }
    },
  ],

  // ---------- Public et candidats ----------
  [
    'GET',
    '/api/offres-externes',
    async (c) => {
      const q = c.url.searchParams
      const where = ["oe.statut = 'publiee'", 'oe.doublon_de IS NULL']
      const p: unknown[] = []
      for (const m of (q.get('q') ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 5)) (where.push('(oe.titre LIKE ? OR oe.entreprise LIKE ? OR oe.resume LIKE ?)'), p.push(`%${m}%`, `%${m}%`, `%${m}%`))
      if (q.get('ville')) (where.push('oe.ville LIKE ?'), p.push(`%${q.get('ville')}%`))
      if (q.get('pays')) (where.push('oe.pays = ?'), p.push(q.get('pays')))
      if (q.get('contrat')) (where.push('oe.contrat = ?'), p.push(q.get('contrat')))
      if (q.get('metier')) (where.push('oe.metier = ?'), p.push(q.get('metier')))
      if (q.get('entreprise')) (where.push('oe.repertoire_id = (SELECT id FROM repertoire_entreprises WHERE slug = ?)'), p.push(q.get('entreprise')))
      const page = Math.max(1, Number(q.get('page') ?? 1) || 1)
      const [items, total] = await Promise.all([
        tous<any>(c.env, `SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE ${where.join(' AND ')} ORDER BY COALESCE(oe.publiee_le, oe.detectee_le) DESC LIMIT 20 OFFSET ?`, ...p, (page - 1) * 20),
        un<{ n: number }>(c.env, `SELECT COUNT(*) AS n FROM offres_externes oe WHERE ${where.join(' AND ')}`, ...p),
      ])
      return { items: items.map(publique), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 20)) }
    },
  ],
  [
    'GET',
    '/api/offres-externes/:id',
    async (c) => {
      const o = await un<any>(c.env, "SELECT oe.*, s.nom AS source_nom, r.slug AS entreprise_slug FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id LEFT JOIN repertoire_entreprises r ON r.id = oe.repertoire_id AND r.statut != 'masquee' WHERE oe.id = ? AND (oe.statut = 'publiee' OR ? = 'admin')", c.params.id, c.user?.role ?? '')
      if (!o) throw introuvable('Cette offre n’est plus disponible.')
      const candidature = c.user ? await un(c.env, 'SELECT id, reference, statut, etape, cree_le FROM candidatures_externes WHERE offre_externe_id = ? AND candidat_id = ?', o.id, c.user.id) : null
      return { offre: publique(o), candidature }
    },
  ],
  [
    'POST',
    '/api/offres-externes/:id/postuler',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const o = await un<any>(c.env, "SELECT * FROM offres_externes WHERE id = ? AND statut = 'publiee'", c.params.id)
      if (!o) throw introuvable('Cette offre n’est plus disponible.')
      const b = await c.corps()
      const p = await un<any>(c.env, 'SELECT cv_fichier_id, titre FROM profils_candidats WHERE utilisateur_id = ?', u.id)
      // Toutes les candidatures se font sur Elite Emploi : l'équipe étudie le dossier puis le transmet elle-même.
      if (!p?.cv_fichier_id) throw invalide('Ajoutez votre CV dans votre profil avant de postuler.')
      const ancienne = await un<{ id: string; statut: string; reference: string | null }>(c.env, 'SELECT id, statut, reference FROM candidatures_externes WHERE offre_externe_id = ? AND candidat_id = ?', o.id, u.id)
      if (ancienne && ancienne.statut !== 'a_realiser_externe') throw invalide('Vous avez déjà postulé à cette offre.')
      const statut = 'enregistree'
      const t = maintenant()
      const id = ancienne?.id ?? uid()
      const reference = ancienne?.reference ?? (await prochainNumero(c.env, 'CA', 5))
      const message = texte(b.message, 'Le message', { max: 3000 })
      if (ancienne) await exec(c.env, 'UPDATE candidatures_externes SET cv_fichier_id = ?, message = ?, statut = ?, maj_le = ?, reference = ? WHERE id = ?', p.cv_fichier_id, message, statut, t, reference, id)
      else await exec(c.env, 'INSERT INTO candidatures_externes (id, offre_externe_id, candidat_id, cv_fichier_id, message, statut, cree_le, maj_le, reference) VALUES (?,?,?,?,?,?,?,?,?)', id, o.id, u.id, p.cv_fichier_id, message, statut, t, t, reference)
      await notifier(c.env, [u.id], 'candidature', `Candidature reçue : n° ${reference}`, `${o.titre}. Gardez ce numéro pour suivre votre dossier.`, '/espace/candidatures')
      await journaliser(c.env, u.id, 'candidature_externe.creee', 'offre_externe', o.id, { statut })
      await notifier(c.env, (await tous<{ id: string }>(c.env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id), 'candidature', `Candidature à transmettre : ${o.titre}`, u.nom, '/admin/veille?onglet=candidatures')
      return { id, statut, reference }
    },
  ],
  [
    'GET',
    '/api/candidat/candidatures-externes',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      return tous(c.env, 'SELECT ce.id, ce.reference, ce.statut, ce.etape, ce.maj_le, ce.cree_le, ce.transmise_le, oe.id AS offre_id, oe.titre, oe.entreprise, oe.ville, oe.statut AS statut_offre FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id WHERE ce.candidat_id = ? ORDER BY ce.cree_le DESC', u.id)
    },
  ],
]
