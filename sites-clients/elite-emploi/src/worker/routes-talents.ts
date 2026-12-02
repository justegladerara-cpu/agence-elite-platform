// Talent Pool Elite (candidats consentants), Elite Match, dossiers candidats, supports d'offres (flyers, textes)
// et consentement des candidats. Réservé à l'administration d'Agence Elite, sauf le consentement (candidat).
import { classer, evaluer, candidatsTalentPool, lirePoids, offreExterneMatch, offreInterneMatch, POIDS_DEFAUT } from './match'
import { choix, exec, exigerConnexion, exigerRole, introuvable, invalide, journaliser, lireJson, maintenant, notifier, texte, tous, uid, un } from './noyau'
import type { Route } from './routeur'
import { normaliser } from './veille'

export const CONSENTEMENT_VERSION = '2026-12-02'
export const CONSENTEMENT_TEXTE =
  "J'accepte qu'Elite Emploi utilise mon profil professionnel pour m'identifier à des opportunités et présenter mon profil aux entreprises susceptibles de recruter, conformément à la politique de confidentialité."

const CHAMPS_DOSSIER = ['identite', 'coordonnees', 'cv', 'experiences', 'formations', 'competences', 'langues', 'tests', 'score', 'disponibilite'] as const

async function offreDuDossier(env: any, d: { offre_id?: string | null; offre_externe_id?: string | null }) {
  if (d.offre_id) {
    const o = await un<any>(env, 'SELECT o.*, e.nom AS entreprise_nom FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ?', d.offre_id)
    return o ? { match: await offreInterneMatch(env, o.id), resume: { titre: o.titre, entreprise: o.entreprise_nom, ville: o.ville, contrat: o.contrat, description: o.description?.slice(0, 900), competences: lireJson(o.competences, []) } } : null
  }
  if (d.offre_externe_id) {
    const o = await un<any>(env, 'SELECT * FROM offres_externes WHERE id = ?', d.offre_externe_id)
    return o ? { match: await offreExterneMatch(env, o.id), resume: { titre: o.titre, entreprise: o.entreprise, ville: o.ville, contrat: o.contrat, description: o.resume, competences: lireJson(o.competences, []) } } : null
  }
  return null
}

export const routesTalents: Route[] = [
  // ---------- Consentement (candidat) ----------
  [
    'GET',
    '/api/candidat/consentement',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const p = await un<any>(c.env, 'SELECT talent_pool, talent_pool_version, notifications_offres FROM profils_candidats WHERE utilisateur_id = ?', u.id)
      const historique = await tous(c.env, "SELECT accorde, version, cree_le FROM consentements WHERE utilisateur_id = ? AND nature = 'talent_pool' ORDER BY cree_le DESC LIMIT 20", u.id)
      return { actif: Boolean(p?.talent_pool), version: p?.talent_pool_version ?? null, versionActuelle: CONSENTEMENT_VERSION, texte: CONSENTEMENT_TEXTE, notificationsOffres: p ? Boolean(p.notifications_offres) : true, historique }
    },
  ],
  [
    'POST',
    '/api/candidat/consentement',
    async (c) => {
      const u = exigerRole(c, 'candidat')
      const b = await c.corps()
      const t = maintenant()
      if (b.notificationsOffres !== undefined) await exec(c.env, 'UPDATE profils_candidats SET notifications_offres = ? WHERE utilisateur_id = ?', b.notificationsOffres ? 1 : 0, u.id)
      if (b.accorde !== undefined) {
        const accorde = b.accorde === true ? 1 : 0
        await exec(c.env, 'INSERT INTO consentements (id, utilisateur_id, nature, version, texte, accorde, cree_le, agent) VALUES (?,?,?,?,?,?,?,?)', uid(), u.id, 'talent_pool', CONSENTEMENT_VERSION, CONSENTEMENT_TEXTE, accorde, t, (c.req.headers.get('user-agent') ?? '').slice(0, 200))
        await exec(c.env, 'UPDATE profils_candidats SET talent_pool = ?, talent_pool_version = ?, maj_le = ? WHERE utilisateur_id = ?', accorde, accorde ? CONSENTEMENT_VERSION : null, t, u.id)
        await journaliser(c.env, u.id, accorde ? 'consentement.accorde' : 'consentement.retire', 'utilisateur', u.id, { version: CONSENTEMENT_VERSION })
      }
      return { ok: true }
    },
  ],

  // ---------- Talent Pool (administration) ----------
  [
    'GET',
    '/api/admin/talents',
    async (c) => {
      exigerRole(c, 'admin')
      const q = c.url.searchParams
      let cands = await candidatsTalentPool(c.env, { limite: 2000 })
      const mots = (q.get('q') ?? '').trim().split(/\s+/).filter(Boolean).map(normaliser)
      const f = (cle: string) => q.get(cle) ?? ''
      cands = cands.filter((x: any) => {
        const tout = normaliser(`${x.nom} ${x.titre ?? ''} ${x.resume ?? ''} ${x.competences} ${x.experiences_texte} ${x.metier ?? ''}`)
        if (mots.some((m) => !tout.includes(m))) return false
        if (f('competence') && !normaliser(x.competences).includes(normaliser(f('competence')))) return false
        if (f('ville') && normaliser(x.ville) !== normaliser(f('ville'))) return false
        if (f('metier') && x.metier !== f('metier')) return false
        if (f('secteur') && normaliser(x.secteur) !== normaliser(f('secteur'))) return false
        if (f('experience') && Number(x.experience_annees ?? 0) < Number(f('experience'))) return false
        if (f('niveau') && x.niveau_etudes !== f('niveau')) return false
        if (f('disponibilite') && x.disponibilite !== f('disponibilite')) return false
        if (f('langue') && !normaliser(x.langues).includes(normaliser(f('langue')))) return false
        if (f('certification') && !normaliser(x.certifications).includes(normaliser(f('certification')))) return false
        if (f('test') && !x.tests.some((t: any) => t.test_id === f('test') && t.pourcentage >= 60)) return false
        if (f('maj') && (x.maj_le ?? '') < new Date(Date.now() - Number(f('maj')) * 86400_000).toISOString()) return false
        return true
      })
      const tags = await tous<any>(c.env, 'SELECT candidat_id, tag FROM talent_tags')
      if (f('tag')) cands = cands.filter((x: any) => tags.some((t) => t.candidat_id === x.id && t.tag === f('tag')))
      const total = await un<{ n: number; c: number }>(c.env, "SELECT COUNT(*) AS n, SUM(pc.talent_pool) AS c FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE u.role = 'candidat' AND u.statut = 'actif'")
      return {
        items: cands.slice(0, 200).map((x: any) => ({
          id: x.id,
          nom: x.nom,
          titre: x.titre,
          metier: x.metier,
          ville: x.ville,
          pays: x.pays,
          experience_annees: x.experience_annees,
          niveau_etudes: x.niveau_etudes,
          disponibilite: x.disponibilite,
          competences: lireJson(x.competences, []),
          tests: x.tests.map((t: any) => ({ titre: t.titre, pourcentage: t.pourcentage })),
          a_cv: Boolean(x.cv_fichier_id),
          maj_le: x.maj_le,
          tags: tags.filter((t) => t.candidat_id === x.id).map((t) => t.tag),
        })),
        total: cands.length,
        inscrits: total?.n ?? 0,
        consentants: total?.c ?? 0,
        tags: [...new Set(tags.map((t) => t.tag))].sort(),
      }
    },
  ],
  [
    'GET',
    '/api/admin/talents/:id',
    async (c) => {
      exigerRole(c, 'admin')
      const [x] = await candidatsTalentPool(c.env, { ids: [c.params.id] })
      if (!x) throw introuvable('Ce candidat n’a pas donné son accord pour le Talent Pool, ou n’existe pas.')
      const [exps, forms, tags, notes, presentations, consent] = await Promise.all([
        tous(c.env, 'SELECT * FROM experiences WHERE utilisateur_id = ? ORDER BY ordre', x.id),
        tous(c.env, 'SELECT * FROM formations WHERE utilisateur_id = ? ORDER BY ordre', x.id),
        tous(c.env, 'SELECT tag FROM talent_tags WHERE candidat_id = ?', x.id),
        tous(c.env, 'SELECT n.*, u.nom AS auteur FROM talent_notes n JOIN utilisateurs u ON u.id = n.auteur_id WHERE n.candidat_id = ? ORDER BY n.cree_le DESC', x.id),
        tous(c.env, 'SELECT p.*, d.titre FROM presentations p JOIN dossiers d ON d.id = p.dossier_id WHERE p.candidat_id = ? ORDER BY p.cree_le DESC', x.id),
        tous(c.env, "SELECT accorde, version, cree_le FROM consentements WHERE utilisateur_id = ? AND nature = 'talent_pool' ORDER BY cree_le DESC", x.id),
      ])
      return {
        profil: { ...x, competences: lireJson(x.competences, []), langues: lireJson(x.langues, []), certifications: lireJson(x.certifications, []), hash: undefined, sel: undefined },
        experiences: exps,
        formations: forms,
        tags: tags.map((t: any) => t.tag),
        notes,
        presentations,
        consentement: consent,
      }
    },
  ],
  [
    'POST',
    '/api/admin/talents/:id/tags',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const tag = texte(b.tag, 'L’étiquette', { requis: true, max: 40 })!
      if (b.retirer) await exec(c.env, 'DELETE FROM talent_tags WHERE candidat_id = ? AND tag = ?', c.params.id, tag)
      else await exec(c.env, 'INSERT OR IGNORE INTO talent_tags (candidat_id, tag, ajoute_par, cree_le) VALUES (?,?,?,?)', c.params.id, tag, u.id, maintenant())
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/talents/:id/notes',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const t = texte((await c.corps()).texte, 'La note', { requis: true, max: 2000 })
      await exec(c.env, 'INSERT INTO talent_notes (id, candidat_id, auteur_id, texte, cree_le) VALUES (?,?,?,?,?)', uid(), c.params.id, u.id, t, maintenant())
      return { ok: true }
    },
  ],

  // ---------- Elite Match ----------
  [
    'GET',
    '/api/admin/match',
    async (c) => {
      exigerRole(c, 'admin')
      const q = c.url.searchParams
      const offre = q.get('offre') ? await offreInterneMatch(c.env, q.get('offre')!) : q.get('externe') ? await offreExterneMatch(c.env, q.get('externe')!) : null
      if (!offre) throw invalide('Choisissez une offre.')
      const r = await classer(c.env, offre, Number(q.get('seuil') ?? 0) || 0, 100)
      return {
        offre: { titre: offre.titre, ville: offre.ville },
        poids: await lirePoids(c.env),
        resultats: r.map((x) => ({ id: x.candidat.id, nom: x.candidat.nom, titre: x.candidat.titre, ville: x.candidat.ville, disponibilite: x.candidat.disponibilite, experience_annees: x.candidat.experience_annees, score: x.score, criteres: x.criteres, tests: x.candidat.tests.length })),
      }
    },
  ],
  [
    'GET',
    '/api/admin/match/offres',
    async (c) => {
      exigerRole(c, 'admin')
      const [internes, externes] = await Promise.all([
        tous(c.env, "SELECT o.id, o.titre, o.ville, e.nom AS entreprise FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.statut IN ('publiee','en_validation') ORDER BY o.maj_le DESC LIMIT 200"),
        tous(c.env, "SELECT id, titre, ville, entreprise FROM offres_externes WHERE statut IN ('publiee','validee','detectee','verification') AND doublon_de IS NULL ORDER BY detectee_le DESC LIMIT 300"),
      ])
      return { internes, externes }
    },
  ],
  [
    'PUT',
    '/api/admin/match/poids',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const p: Record<string, number> = {}
      for (const k of Object.keys(POIDS_DEFAUT)) p[k] = Math.max(0, Math.min(100, Math.round(Number(b[k] ?? 0))))
      if (!Object.values(p).some((v) => v > 0)) throw invalide('Au moins un critère doit compter.')
      await exec(c.env, "INSERT INTO parametres (cle, valeur) VALUES ('match_poids', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur", JSON.stringify(p))
      await journaliser(c.env, u.id, 'match.poids', 'parametre', 'match_poids', p)
      return { ok: true }
    },
  ],

  // ---------- Dossiers candidats ----------
  [
    'GET',
    '/api/admin/dossiers',
    async (c) => {
      exigerRole(c, 'admin')
      const rows = await tous<any>(c.env, 'SELECT d.*, u.nom AS auteur FROM dossiers d JOIN utilisateurs u ON u.id = d.cree_par ORDER BY d.maj_le DESC LIMIT 200')
      return rows.map((d) => ({ ...d, candidats: lireJson(d.candidats, []).length }))
    },
  ],
  [
    'POST',
    '/api/admin/dossiers',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const ids = Array.isArray(b.candidats) ? [...new Set(b.candidats.map(String))].slice(0, 30) : []
      if (!ids.length) throw invalide('Sélectionnez au moins un candidat.')
      const consentants = await candidatsTalentPool(c.env, { ids: ids as string[] })
      if (consentants.length !== ids.length) throw invalide('Certains candidats n’ont pas (ou plus) donné leur accord : ils ne peuvent pas figurer dans un dossier.')
      const champs = Array.isArray(b.champs) ? b.champs.filter((x: string) => (CHAMPS_DOSSIER as readonly string[]).includes(x)) : ['competences', 'experiences', 'formations', 'tests', 'score', 'disponibilite']
      const anonyme = b.anonyme === false ? 0 : 1
      const id = uid()
      const t = maintenant()
      await exec(
        c.env,
        'INSERT INTO dossiers (id, titre, offre_id, offre_externe_id, cree_par, candidats, options, anonyme, destinataire, statut, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        id,
        texte(b.titre, 'Le titre', { requis: true, max: 160 }),
        b.offre_id ? String(b.offre_id) : null,
        b.offre_externe_id ? String(b.offre_externe_id) : null,
        u.id,
        JSON.stringify(ids),
        JSON.stringify({ champs }),
        anonyme,
        texte(b.destinataire, 'Le destinataire', { max: 200 }),
        'genere',
        t,
        t,
      )
      await journaliser(c.env, u.id, 'dossier.genere', 'dossier', id, { candidats: ids.length, anonyme })
      return { id }
    },
  ],
  [
    'GET',
    '/api/admin/dossiers/:id',
    async (c) => {
      exigerRole(c, 'admin')
      const d = await un<any>(c.env, 'SELECT * FROM dossiers WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const ids = lireJson<string[]>(d.candidats, [])
      const champs = lireJson<any>(d.options, {}).champs ?? []
      const offre = await offreDuDossier(c.env, d)
      const poids = await lirePoids(c.env)
      // Un candidat qui a retiré son accord depuis disparaît du dossier (il n'est plus présentable).
      const cands = await candidatsTalentPool(c.env, { ids })
      const profils = []
      for (const [i, x] of cands.entries()) {
        const m = offre?.match ? evaluer(x, offre.match, poids) : null
        const [exps, forms] = await Promise.all([
          champs.includes('experiences') ? tous<any>(c.env, 'SELECT poste, entreprise, lieu, debut, fin, description FROM experiences WHERE utilisateur_id = ? ORDER BY ordre', x.id) : [],
          champs.includes('formations') ? tous<any>(c.env, 'SELECT diplome, etablissement, debut, fin FROM formations WHERE utilisateur_id = ? ORDER BY ordre', x.id) : [],
        ])
        profils.push({
          id: x.id,
          reference: `C-${String(i + 1).padStart(2, '0')}`,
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
          certifications: lireJson(x.certifications, []),
          tests: champs.includes('tests') ? x.tests.map((t: any) => ({ titre: t.titre, pourcentage: t.pourcentage })) : [],
          experiences: d.anonyme ? exps.map((e: any) => ({ ...e, entreprise: e.entreprise ? 'Entreprise confidentielle' : null })) : exps,
          formations: forms,
          score: champs.includes('score') && m ? m.score : null,
          criteres: champs.includes('score') && m ? m.criteres : [],
        })
      }
      const retires = ids.filter((i) => !cands.some((x: any) => x.id === i)).length
      return { dossier: { ...d, candidats: ids, champs }, offre: offre?.resume ?? null, profils, retires }
    },
  ],
  [
    'PUT',
    '/api/admin/dossiers/:id/candidats',
    async (c) => {
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const d = await un<any>(c.env, 'SELECT candidats FROM dossiers WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const reste = lireJson<string[]>(d.candidats, []).filter((x) => x !== String(b.retirer ?? ''))
      await exec(c.env, 'UPDATE dossiers SET candidats = ?, maj_le = ? WHERE id = ?', JSON.stringify(reste), maintenant(), c.params.id)
      await journaliser(c.env, u.id, 'dossier.candidat_retire', 'dossier', c.params.id, { candidat: b.retirer })
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/dossiers/:id/transmis',
    async (c) => {
      // Enregistre une transmission faite par l'équipe (aucun envoi automatique de CV ni de coordonnées).
      const u = exigerRole(c, 'admin')
      const b = await c.corps()
      const d = await un<any>(c.env, 'SELECT * FROM dossiers WHERE id = ?', c.params.id)
      if (!d) throw introuvable()
      const destinataire = texte(b.destinataire, 'Le destinataire', { requis: true, max: 200 })
      const t = maintenant()
      const ids = (await candidatsTalentPool(c.env, { ids: lireJson<string[]>(d.candidats, []) })).map((x: any) => x.id)
      await exec(c.env, "UPDATE dossiers SET statut = 'transmis', destinataire = ?, transmis_le = ?, maj_le = ? WHERE id = ?", destinataire, t, t, d.id)
      for (const id of ids) await exec(c.env, 'INSERT INTO presentations (id, dossier_id, candidat_id, destinataire, nominative, acteur_id, cree_le) VALUES (?,?,?,?,?,?,?)', uid(), d.id, id, destinataire, d.anonyme ? 0 : 1, u.id, t)
      await journaliser(c.env, u.id, 'dossier.transmis', 'dossier', d.id, { destinataire, candidats: ids.length, nominatif: !d.anonyme })
      return { ok: true }
    },
  ],
  [
    'DELETE',
    '/api/admin/dossiers/:id',
    async (c) => {
      const u = exigerRole(c, 'admin')
      await exec(c.env, "DELETE FROM dossiers WHERE id = ? AND statut != 'transmis'", c.params.id)
      await journaliser(c.env, u.id, 'dossier.supprime', 'dossier', c.params.id)
      return { ok: true }
    },
  ],

  // ---------- Supports d'offres : flyers et textes pour les réseaux ----------
  [
    'GET',
    '/api/supports/:offre',
    async (c) => {
      const u = exigerConnexion(c)
      await verifierAccesOffre(c, u, c.params.offre)
      return tous(c.env, 'SELECT nature, format, fichier_id, texte, maj_le FROM supports_offres WHERE offre_id = ?', c.params.offre)
    },
  ],
  [
    'PUT',
    '/api/supports/:offre',
    async (c) => {
      const u = exigerConnexion(c)
      await verifierAccesOffre(c, u, c.params.offre)
      const b = await c.corps()
      const nature = choix(b.nature, 'La nature', ['flyer', 'texte'] as const)
      const format = texte(b.format, 'Le format', { requis: true, max: 30 })!
      if (nature === 'flyer') {
        const f = await un<any>(c.env, "SELECT id FROM fichiers WHERE id = ? AND nature = 'flyer' AND proprietaire_id = ?", String(b.fichier_id ?? ''), u.id)
        if (!f) throw invalide('Image du flyer introuvable.')
      }
      await exec(
        c.env,
        'INSERT INTO supports_offres (id, offre_id, nature, format, fichier_id, texte, maj_par, maj_le) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(offre_id, nature, format) DO UPDATE SET fichier_id = excluded.fichier_id, texte = excluded.texte, maj_par = excluded.maj_par, maj_le = excluded.maj_le',
        uid(),
        c.params.offre,
        nature,
        format,
        nature === 'flyer' ? String(b.fichier_id) : null,
        nature === 'texte' ? texte(b.texte, 'Le texte', { max: 3000 }) : null,
        u.id,
        maintenant(),
      )
      return { ok: true }
    },
  ],
]

async function verifierAccesOffre(c: any, u: any, offreId: string) {
  if (u.role === 'admin') return
  if (u.role !== 'recruteur') throw invalide('Accès refusé.')
  const ok = await un(c.env, 'SELECT 1 FROM offres o JOIN entreprise_membres m ON m.entreprise_id = o.entreprise_id WHERE o.id = ? AND m.utilisateur_id = ?', offreId, u.id)
  if (!ok) throw introuvable()
}

// ---------- Automatisations planifiées liées aux candidats ----------
export async function automatisationsCandidats(env: any) {
  const param = async (k: string) => (await un<{ valeur: string }>(env, 'SELECT valeur FROM parametres WHERE cle = ?', k))?.valeur !== 'false'
  const t = maintenant()
  const depuis = new Date(Date.now() - 65 * 60_000).toISOString()
  const admins = (await tous<{ id: string }>(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id)
  const poids = await lirePoids(env)
  // Offres publiées depuis le dernier passage (internes et externes).
  const nouvelles = [
    ...(await tous<any>(env, "SELECT id, titre FROM offres WHERE statut = 'publiee' AND publiee_le >= ?", depuis)).map((o) => ({ ...o, externe: false })),
    ...(await tous<any>(env, "SELECT id, titre FROM offres_externes WHERE statut = 'publiee' AND maj_le >= ? AND doublon_de IS NULL", depuis)).map((o) => ({ ...o, externe: true })),
  ].slice(0, 20)
  let suggestions = 0
  let notifiees = 0
  if (nouvelles.length) {
    const cands = await candidatsTalentPool(env, { limite: 2000 })
    for (const o of nouvelles) {
      const m = o.externe ? await offreExterneMatch(env, o.id) : await offreInterneMatch(env, o.id)
      if (!m) continue
      const classes = cands.map((x: any) => ({ x, ...evaluer(x, m, poids) })).filter((r) => r.score >= 70)
      if (classes.length && (await param('auto_suggerer_candidats'))) {
        await notifier(env, admins, 'match', `${classes.length} profil(s) compatible(s) : ${o.titre}`, 'Candidats consentants du Talent Pool, score ≥ 70', `/admin/match?${o.externe ? 'externe' : 'offre'}=${o.id}`)
        suggestions++
      }
      if (await param('auto_offres_candidats')) {
        const cibles = classes.filter((r) => r.x.notifications_offres).slice(0, 50).map((r) => r.x.id)
        if (cibles.length) {
          await notifier(env, cibles, 'offre', 'Une offre correspond à votre profil', o.titre, o.externe ? `/offres/externe/${o.id}` : `/offres/${o.id}`)
          notifiees += cibles.length
        }
      }
    }
  }
  // Rappel de profil incomplet : au plus un rappel tous les 14 jours, une fois par jour vers 9 h (Brazzaville).
  let rappels = 0
  if (new Date().getUTCHours() === 8 && (await param('auto_rappel_profil'))) {
    const incomplets = await tous<{ id: string }>(
      env,
      `SELECT u.id FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id
       WHERE u.role = 'candidat' AND u.statut = 'actif' AND (pc.cv_fichier_id IS NULL OR pc.titre IS NULL OR pc.competences = '[]')
       AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.utilisateur_id = u.id AND n.type = 'rappel_profil' AND n.cree_le > strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-14 days')) LIMIT 200`,
    )
    if (incomplets.length) await notifier(env, incomplets.map((x) => x.id), 'rappel_profil', 'Complétez votre profil', 'Un profil complet (CV, titre, compétences) est mieux classé par les recruteurs.', '/espace/profil')
    rappels = incomplets.length
  }
  if (suggestions || notifiees || rappels) await journaliser(env, null, 'automatisations.passage', 'systeme', t, { suggestions, notifiees, rappels })
  return { suggestions, notifiees, rappels }
}
