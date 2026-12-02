// Elite Admin : supervision de la plateforme (comptes, entreprises, offres, journal, paramètres, statistiques).
import { declencherAlertes } from './metier'
import {
  choix,
  empreinte,
  exec,
  exigerRole,
  hacherMotDePasse,
  introuvable,
  invalide,
  jetonAleatoire,
  journaliser,
  lireJson,
  maintenant,
  notifier,
  texte,
  tous,
  un,
} from './noyau'
import type { Route } from './routeur'

export const routesAdmin: Route[] = [
  // Vue en direct pour le super administrateur : chiffres du moment, robots de collecte et fil d'activité.
  [
    'GET',
    '/api/admin/direct',
    async (c) => {
      exigerRole(c, 'admin')
      const t = maintenant()
      const jour = t.slice(0, 10)
      const semaine = new Date(Date.now() - 7 * 86400_000).toISOString()
      const heure = new Date(Date.now() - 3600_000).toISOString()
      const [chiffres, robots, collectes, offresRecentes, candRecentes, inscrits, journal] = await Promise.all([
        un<any>(
          c.env,
          `SELECT
            (SELECT COUNT(*) FROM offres WHERE statut = 'publiee' AND (expire_le IS NULL OR expire_le >= ?)) AS offres_elite,
            (SELECT COUNT(*) FROM offres_externes WHERE statut = 'publiee' AND doublon_de IS NULL) AS offres_selection,
            (SELECT COUNT(*) FROM offres_externes WHERE statut IN ('detectee','verification','validee') AND doublon_de IS NULL) AS offres_a_verifier,
            (SELECT COUNT(*) FROM offres_externes WHERE detectee_le >= ? AND doublon_de IS NULL) AS offres_jour,
            (SELECT COUNT(*) FROM candidatures WHERE cree_le >= ?) + (SELECT COUNT(*) FROM candidatures_externes WHERE cree_le >= ?) AS candidatures_jour,
            (SELECT COUNT(*) FROM candidatures WHERE cree_le >= ?) + (SELECT COUNT(*) FROM candidatures_externes WHERE cree_le >= ?) AS candidatures_semaine,
            (SELECT COUNT(*) FROM candidatures_externes WHERE statut = 'enregistree') AS a_transmettre,
            (SELECT COUNT(*) FROM candidatures WHERE etape = 'nouvelle') AS nouvelles_a_traiter,
            (SELECT COUNT(*) FROM utilisateurs WHERE role = 'candidat' AND statut = 'actif') AS candidats,
            (SELECT COUNT(*) FROM utilisateurs WHERE role = 'candidat' AND cree_le >= ?) AS candidats_jour,
            (SELECT COUNT(*) FROM sessions WHERE cree_le >= ?) AS connexions_heure,
            (SELECT COUNT(*) FROM entreprises WHERE statut = 'verifiee') + (SELECT COUNT(*) FROM repertoire_entreprises WHERE statut != 'masquee' AND entreprise_id IS NULL AND (nb_offres > 0 OR statut = 'verifiee')) AS entreprises,
            (SELECT COUNT(*) FROM demandes_recrutement WHERE statut IN ('analysee','validee','en_cours','presentee')) AS missions_en_cours,
            (SELECT COUNT(*) FROM demandes_recrutement WHERE statut = 'soumise') AS demandes_nouvelles`,
          jour, jour, jour, jour, semaine, semaine, jour, heure,
        ),
        tous<any>(c.env, 'SELECT id, nom, statut, methode, frequence_heures, derniere_collecte, derniere_reussite, nb_offres, nb_nouveautes, nb_doublons, nb_erreurs, derniere_erreur, verrou FROM sources_veille ORDER BY statut, nom'),
        tous<any>(c.env, 'SELECT co.id, co.source_id, s.nom AS source, co.declencheur, co.debut, co.fin, co.statut, co.trouvees, co.nouvelles, co.mises_a_jour, co.doublons, co.erreurs, co.journal FROM collectes co JOIN sources_veille s ON s.id = co.source_id ORDER BY co.debut DESC LIMIT 15'),
        tous<any>(c.env, "SELECT id, titre, entreprise, ville, statut, detectee_le AS quand FROM offres_externes WHERE doublon_de IS NULL ORDER BY detectee_le DESC LIMIT 8"),
        tous<any>(
          c.env,
          `SELECT * FROM (SELECT ca.reference, ca.cree_le AS quand, o.titre, u.nom FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
             UNION ALL SELECT ce.reference, ce.cree_le AS quand, oe.titre, u.nom FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id JOIN utilisateurs u ON u.id = ce.candidat_id)
           ORDER BY quand DESC LIMIT 8`,
        ),
        tous<any>(c.env, "SELECT nom, role, cree_le AS quand FROM utilisateurs WHERE role != 'admin' ORDER BY cree_le DESC LIMIT 6"),
        tous<any>(c.env, 'SELECT j.action, j.cible_type, j.cree_le AS quand, u.nom FROM journal j LEFT JOIN utilisateurs u ON u.id = j.acteur_id ORDER BY j.cree_le DESC LIMIT 10'),
      ])
      // Le robot passe deux fois par heure (minutes 07 et 37, heure UTC).
      const d = new Date()
      const prochain = new Date(d)
      const m = d.getUTCMinutes()
      if (m < 7) prochain.setUTCMinutes(7, 0, 0)
      else if (m < 37) prochain.setUTCMinutes(37, 0, 0)
      else (prochain.setUTCHours(d.getUTCHours() + 1), prochain.setUTCMinutes(7, 0, 0))
      const fil = [
        ...offresRecentes.map((o) => ({ quand: o.quand, type: 'offre', texte: `Robot : offre ajoutée « ${o.titre} »${o.entreprise ? ` (${o.entreprise})` : ''}`, statut: o.statut })),
        ...candRecentes.map((x) => ({ quand: x.quand, type: 'candidature', texte: `Candidature ${x.reference ?? ''} : ${x.nom} pour « ${x.titre} »` })),
        ...inscrits.map((x) => ({ quand: x.quand, type: 'inscription', texte: `Inscription ${x.role === 'recruteur' ? 'entreprise' : 'candidat'} : ${x.nom}` })),
        ...journal.map((x) => ({ quand: x.quand, type: 'action', texte: `${x.nom ?? 'Système'} · ${x.action}` })),
        ...collectes.slice(0, 6).map((x) => ({ quand: x.debut, type: 'robot', texte: `Robot ${x.source} : ${x.trouvees} lue(s), ${x.nouvelles} nouvelle(s)${x.erreurs ? `, ${x.erreurs} erreur(s)` : ''}` })),
      ]
        .sort((a, b) => String(b.quand).localeCompare(String(a.quand)))
        .slice(0, 25)
      return {
        maintenant: t,
        chiffres,
        robots: robots.map((r) => ({ ...r, en_cours: Boolean(r.verrou && r.verrou > new Date(Date.now() - 15 * 60_000).toISOString()), verrou: undefined })),
        collectes: collectes.map((x) => ({ ...x, journal: lireJson<string[]>(x.journal, []) })),
        prochain_passage: prochain.toISOString(),
        fil,
      }
    },
  ],
  [
    'GET',
    '/api/admin/tableau-de-bord',
    async (c) => {
      exigerRole(c, 'admin')
      const depuis30 = new Date(Date.now() - 30 * 86400_000).toISOString()
      const [comptes, entreprises, offres, candidatures, passages, inscriptions, candParJour, aValider, journal] = await Promise.all([
        tous(c.env, 'SELECT role, COUNT(*) AS n FROM utilisateurs WHERE statut = ? GROUP BY role', 'actif'),
        tous(c.env, 'SELECT statut, COUNT(*) AS n FROM entreprises GROUP BY statut'),
        tous(c.env, 'SELECT statut, COUNT(*) AS n FROM offres GROUP BY statut'),
        tous(c.env, 'SELECT etape, COUNT(*) AS n FROM candidatures GROUP BY etape'),
        un<any>(c.env, "SELECT COUNT(*) AS n, ROUND(AVG(pourcentage)) AS moyenne FROM passages WHERE statut = 'termine'"),
        tous(c.env, 'SELECT substr(cree_le, 1, 10) AS jour, role, COUNT(*) AS n FROM utilisateurs WHERE cree_le >= ? GROUP BY jour, role ORDER BY jour', depuis30),
        tous(c.env, 'SELECT substr(cree_le, 1, 10) AS jour, COUNT(*) AS n FROM candidatures WHERE cree_le >= ? GROUP BY jour ORDER BY jour', depuis30),
        un<any>(
          c.env,
          "SELECT (SELECT COUNT(*) FROM offres WHERE statut = 'en_validation') AS offres, (SELECT COUNT(*) FROM entreprises WHERE statut = 'en_attente') AS entreprises, (SELECT COUNT(*) FROM passages WHERE statut = 'a_corriger') AS corrections",
        ),
        tous(c.env, 'SELECT j.action, j.cible_type, j.cree_le, u.nom FROM journal j LEFT JOIN utilisateurs u ON u.id = j.acteur_id ORDER BY j.cree_le DESC LIMIT 12'),
      ])
      const debutJour = new Date().toISOString().slice(0, 10)
      const [externes, sources, collectes, talents, externesCand, dossiers, villes, secteurs, metiers, competences, tauxReponse] = await Promise.all([
        tous(c.env, 'SELECT statut, COUNT(*) AS n FROM offres_externes WHERE doublon_de IS NULL GROUP BY statut'),
        tous(c.env, 'SELECT statut, COUNT(*) AS n, SUM(nb_erreurs) AS erreurs FROM sources_veille GROUP BY statut'),
        un<any>(c.env, "SELECT COUNT(*) AS n, SUM(CASE WHEN statut = 'echec' THEN 1 ELSE 0 END) AS echecs, SUM(nouvelles) AS nouvelles, SUM(doublons) AS doublons FROM collectes WHERE debut >= ?", depuis30),
        un<any>(c.env, "SELECT COUNT(*) AS inscrits, SUM(pc.talent_pool) AS consentants, SUM(CASE WHEN pc.cv_fichier_id IS NOT NULL AND pc.titre IS NOT NULL AND pc.competences != '[]' THEN 1 ELSE 0 END) AS complets FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE u.role = 'candidat' AND u.statut = 'actif'"),
        tous(c.env, 'SELECT statut, COUNT(*) AS n FROM candidatures_externes GROUP BY statut'),
        un<any>(c.env, "SELECT COUNT(*) AS n, SUM(CASE WHEN statut = 'transmis' THEN 1 ELSE 0 END) AS transmis, (SELECT COUNT(*) FROM presentations) AS presentations FROM dossiers"),
        tous(c.env, "SELECT ville AS cle, COUNT(*) AS n FROM (SELECT ville FROM offres WHERE statut = 'publiee' UNION ALL SELECT ville FROM offres_externes WHERE statut = 'publiee' AND doublon_de IS NULL) WHERE ville IS NOT NULL GROUP BY ville ORDER BY n DESC LIMIT 8"),
        tous(c.env, "SELECT secteur AS cle, COUNT(*) AS n FROM offres_externes WHERE statut = 'publiee' AND secteur IS NOT NULL AND doublon_de IS NULL GROUP BY secteur ORDER BY n DESC LIMIT 8"),
        tous(c.env, "SELECT metier AS cle, COUNT(*) AS n FROM (SELECT metier FROM offres WHERE statut = 'publiee' UNION ALL SELECT metier FROM offres_externes WHERE statut = 'publiee' AND doublon_de IS NULL) WHERE metier IS NOT NULL GROUP BY metier ORDER BY n DESC LIMIT 8"),
        tous(c.env, "SELECT value AS cle, COUNT(*) AS n FROM profils_candidats, json_each(profils_candidats.competences) GROUP BY lower(value) ORDER BY n DESC LIMIT 10"),
        un<any>(c.env, "SELECT COUNT(*) AS n, SUM(CASE WHEN etape != 'nouvelle' THEN 1 ELSE 0 END) AS traitees FROM candidatures WHERE cree_le >= ?", depuis30),
      ])
      const aujourdHui = await un<any>(c.env, 'SELECT COUNT(*) AS n FROM offres_externes WHERE detectee_le >= ? AND doublon_de IS NULL', debutJour)
      // Sourcing : répertoire, missions des entreprises, retours sur les profils présentés, sources en erreur.
      const [repertoire, demandes, honoraires, retours, etapesSourcing, sourcesErreur] = await Promise.all([
        un<any>(c.env, "SELECT COUNT(*) AS n, SUM(nb_offres_actives > 0) AS actives, SUM(statut = 'verifiee') AS verifiees, SUM(completude < 60) AS incompletes, SUM(relation = 'cliente') AS clientes, SUM(relation IN ('prospect','contactee')) AS prospects FROM repertoire_entreprises WHERE statut != 'masquee'"),
        tous(c.env, 'SELECT statut, COUNT(*) AS n, SUM(nb_postes) AS postes FROM demandes_recrutement GROUP BY statut'),
        tous(c.env, 'SELECT honoraires_statut AS statut, COUNT(*) AS n, SUM(honoraires) AS montant FROM demandes_recrutement WHERE honoraires IS NOT NULL GROUP BY honoraires_statut'),
        tous(c.env, 'SELECT decision, COUNT(*) AS n FROM dossiers_retours GROUP BY decision'),
        tous(c.env, 'SELECT etape, COUNT(*) AS n FROM candidatures_externes GROUP BY etape'),
        tous(c.env, "SELECT id, nom, derniere_erreur, nb_erreurs FROM sources_veille WHERE statut = 'active' AND nb_erreurs > 0 ORDER BY nb_erreurs DESC LIMIT 5"),
      ])
      return {
        sourcing: { repertoire, demandes, honoraires, retours, etapes: etapesSourcing, sourcesErreur },
        comptes, entreprises, offres, candidatures, passages, inscriptions, candParJour, aValider, journal,
        veille: { externes, sources, collectes, aujourdHui: aujourdHui?.n ?? 0, candidatures: externesCand },
        talents, dossiers, villes, secteurs, metiers, competences, tauxReponse,
      }
    },
  ],

  // ---------- Comptes ----------
  [
    'GET',
    '/api/admin/utilisateurs',
    async (c) => {
      exigerRole(c, 'admin')
      const q = c.url.searchParams
      const where = ['1=1']
      const p: unknown[] = []
      if (q.get('q')) (where.push('(u.nom LIKE ? OR u.email LIKE ?)'), p.push(`%${q.get('q')}%`, `%${q.get('q')}%`))
      if (q.get('role')) (where.push('u.role = ?'), p.push(q.get('role')))
      if (q.get('statut')) (where.push('u.statut = ?'), p.push(q.get('statut')))
      return tous(
        c.env,
        `SELECT u.id, u.nom, u.email, u.telephone, u.role, u.statut, u.cree_le, u.derniere_connexion, e.nom AS entreprise,
                (SELECT COUNT(*) FROM candidatures ca WHERE ca.candidat_id = u.id) AS candidatures
         FROM utilisateurs u LEFT JOIN entreprise_membres m ON m.utilisateur_id = u.id LEFT JOIN entreprises e ON e.id = m.entreprise_id
         WHERE ${where.join(' AND ')} ORDER BY u.cree_le DESC LIMIT 300`,
        ...p,
      )
    },
  ],
  [
    'PUT',
    '/api/admin/utilisateurs/:id',
    async (c) => {
      const admin = exigerRole(c, 'admin')
      const b = await c.corps()
      const u = await un<any>(c.env, 'SELECT id, role FROM utilisateurs WHERE id = ?', c.params.id)
      if (!u) throw introuvable()
      if (u.id === admin.id && (b.statut === 'suspendu' || (b.role && b.role !== 'admin'))) throw invalide('Vous ne pouvez pas retirer vos propres droits.')
      if (b.statut) {
        const statut = choix(b.statut, 'Le statut', ['actif', 'suspendu'] as const)
        await exec(c.env, 'UPDATE utilisateurs SET statut = ? WHERE id = ?', statut, u.id)
        if (statut === 'suspendu') await exec(c.env, 'DELETE FROM sessions WHERE utilisateur_id = ?', u.id)
      }
      if (b.role) {
        const role = choix(b.role, 'Le rôle', ['candidat', 'recruteur', 'admin'] as const)
        await exec(c.env, 'UPDATE utilisateurs SET role = ? WHERE id = ?', role, u.id)
        if (role === 'candidat' && !(await un(c.env, 'SELECT 1 FROM profils_candidats WHERE utilisateur_id = ?', u.id)))
          await exec(c.env, 'INSERT INTO profils_candidats (utilisateur_id, maj_le) VALUES (?,?)', u.id, maintenant())
      }
      await journaliser(c.env, admin.id, 'admin.utilisateur', 'utilisateur', u.id, { statut: b.statut, role: b.role })
      return { ok: true }
    },
  ],
  [
    'POST',
    '/api/admin/utilisateurs/:id/lien-mot-de-passe',
    async (c) => {
      const admin = exigerRole(c, 'admin')
      const u = await un<any>(c.env, 'SELECT id FROM utilisateurs WHERE id = ?', c.params.id)
      if (!u) throw introuvable()
      const jeton = jetonAleatoire()
      await exec(
        c.env,
        "INSERT INTO jetons (id, nature, utilisateur_id, expire_le, cree_par, cree_le) VALUES (?, 'reinitialisation', ?, ?, ?, ?)",
        await empreinte(jeton),
        u.id,
        new Date(Date.now() + 48 * 3600_000).toISOString(),
        admin.id,
        maintenant(),
      )
      await journaliser(c.env, admin.id, 'admin.lien_mot_de_passe', 'utilisateur', u.id)
      return { lien: `/mot-de-passe/nouveau?jeton=${jeton}`, expire: '48 heures' }
    },
  ],
  [
    'POST',
    '/api/admin/utilisateurs',
    async (c) => {
      // Création d'un compte par l'administration (mot de passe provisoire à changer à la première connexion).
      const admin = exigerRole(c, 'admin')
      const b = await c.corps()
      const mail = texte(b.email, "L'e-mail", { requis: true, max: 200 })!.toLowerCase()
      if (await un(c.env, 'SELECT 1 FROM utilisateurs WHERE email = ?', mail)) throw invalide('Un compte existe déjà avec cet e-mail.')
      const role = choix(b.role, 'Le rôle', ['candidat', 'recruteur', 'admin'] as const)
      const provisoire = `Ee-${jetonAleatoire().slice(0, 10)}`
      const { hash, sel } = await hacherMotDePasse(provisoire)
      const id = crypto.randomUUID()
      await exec(c.env, 'INSERT INTO utilisateurs (id, email, hash, sel, nom, role, statut, mdp_a_changer, cree_le) VALUES (?,?,?,?,?,?,?,1,?)', id, mail, hash, sel, texte(b.nom, 'Le nom', { requis: true, max: 120 }), role, 'actif', maintenant())
      if (role === 'candidat') await exec(c.env, 'INSERT INTO profils_candidats (utilisateur_id, maj_le) VALUES (?,?)', id, maintenant())
      if (role === 'recruteur' && b.entrepriseId) {
        if (!(await un(c.env, 'SELECT 1 FROM entreprises WHERE id = ?', String(b.entrepriseId)))) throw invalide('Entreprise introuvable.')
        await exec(c.env, 'INSERT INTO entreprise_membres (entreprise_id, utilisateur_id, role, cree_le) VALUES (?,?,?,?)', String(b.entrepriseId), id, 'proprietaire', maintenant())
      }
      await journaliser(c.env, admin.id, 'admin.compte_cree', 'utilisateur', id, { role })
      return { id, motDePasseProvisoire: provisoire }
    },
  ],

  // ---------- Entreprises ----------
  [
    'GET',
    '/api/admin/entreprises',
    async (c) => {
      exigerRole(c, 'admin')
      return tous(
        c.env,
        `SELECT e.*, (SELECT COUNT(*) FROM entreprise_membres m WHERE m.entreprise_id = e.id) AS membres,
                (SELECT COUNT(*) FROM offres o WHERE o.entreprise_id = e.id) AS offres,
                (SELECT u.nom || ' · ' || u.email FROM entreprise_membres m JOIN utilisateurs u ON u.id = m.utilisateur_id WHERE m.entreprise_id = e.id AND m.role = 'proprietaire' LIMIT 1) AS responsable
         FROM entreprises e ORDER BY CASE e.statut WHEN 'en_attente' THEN 0 ELSE 1 END, e.cree_le DESC`,
      )
    },
  ],
  [
    'PUT',
    '/api/admin/entreprises/:id',
    async (c) => {
      const admin = exigerRole(c, 'admin')
      const b = await c.corps()
      const e = await un<any>(c.env, 'SELECT id, nom, nature FROM entreprises WHERE id = ?', c.params.id)
      if (!e) throw introuvable()
      const statut = choix(b.statut, 'Le statut', ['en_attente', 'verifiee', 'suspendue'] as const)
      if (e.nature === 'plateforme' && statut !== 'verifiee') throw invalide("Le compte d'Agence Elite ne peut pas être suspendu.")
      await exec(c.env, 'UPDATE entreprises SET statut = ? WHERE id = ?', statut, e.id)
      const membres = (await tous<any>(c.env, 'SELECT utilisateur_id FROM entreprise_membres WHERE entreprise_id = ?', e.id)).map((m) => m.utilisateur_id)
      if (statut === 'verifiee') await notifier(c.env, membres, 'entreprise', 'Votre entreprise est vérifiée', 'Vos offres peuvent maintenant être publiées.', '/recruteur')
      if (statut === 'suspendue') await notifier(c.env, membres, 'entreprise', 'Votre compte entreprise est suspendu', 'Contactez Agence Elite.', '/recruteur')
      await journaliser(c.env, admin.id, `admin.entreprise_${statut}`, 'entreprise', e.id)
      return { ok: true }
    },
  ],

  // ---------- Offres ----------
  [
    'GET',
    '/api/admin/offres',
    async (c) => {
      exigerRole(c, 'admin')
      const statut = c.url.searchParams.get('statut')
      return tous(
        c.env,
        `SELECT o.id, o.titre, o.statut, o.ville, o.pays, o.contrat, o.cree_le, o.publiee_le, o.a_la_une, o.vues, o.motif_refus, e.nom AS entreprise, e.statut AS entreprise_statut,
                (SELECT COUNT(*) FROM candidatures ca WHERE ca.offre_id = o.id) AS candidatures
         FROM offres o JOIN entreprises e ON e.id = o.entreprise_id ${statut ? 'WHERE o.statut = ?' : ''}
         ORDER BY CASE o.statut WHEN 'en_validation' THEN 0 ELSE 1 END, o.maj_le DESC LIMIT 500`,
        ...(statut ? [statut] : []),
      )
    },
  ],
  [
    'POST',
    '/api/admin/offres/:id/moderation',
    async (c) => {
      const admin = exigerRole(c, 'admin')
      const b = await c.corps()
      const o = await un<any>(c.env, 'SELECT id, titre, entreprise_id, auteur_id, statut FROM offres WHERE id = ?', c.params.id)
      if (!o) throw introuvable()
      const decision = choix(b.decision, 'La décision', ['publier', 'refuser', 'fermer', 'une', 'pas_une'] as const)
      const t = maintenant()
      if (decision === 'publier') {
        await exec(c.env, "UPDATE offres SET statut = 'publiee', motif_refus = NULL, publiee_le = COALESCE(publiee_le, ?), maj_le = ? WHERE id = ?", t, t, o.id)
        await declencherAlertes(c.env, o.id)
        await notifier(c.env, [o.auteur_id], 'offre', `Offre publiée : ${o.titre}`, undefined, `/recruteur/offres/${o.id}`)
      } else if (decision === 'refuser') {
        const motif = texte(b.motif, 'Le motif', { requis: true, max: 1000 })
        await exec(c.env, "UPDATE offres SET statut = 'refusee', motif_refus = ?, maj_le = ? WHERE id = ?", motif, t, o.id)
        await notifier(c.env, [o.auteur_id], 'offre', `Offre à corriger : ${o.titre}`, motif ?? undefined, `/recruteur/offres/${o.id}`)
      } else if (decision === 'fermer') {
        await exec(c.env, "UPDATE offres SET statut = 'fermee', maj_le = ? WHERE id = ?", t, o.id)
      } else {
        await exec(c.env, 'UPDATE offres SET a_la_une = ? WHERE id = ?', decision === 'une' ? 1 : 0, o.id)
      }
      await journaliser(c.env, admin.id, `admin.offre_${decision}`, 'offre', o.id)
      return { ok: true }
    },
  ],

  // ---------- Journal et paramètres ----------
  [
    'GET',
    '/api/admin/journal',
    async (c) => {
      exigerRole(c, 'admin')
      const q = c.url.searchParams.get('q')
      return tous(
        c.env,
        `SELECT j.id, j.action, j.cible_type, j.cible_id, j.detail, j.cree_le, u.nom, u.email FROM journal j LEFT JOIN utilisateurs u ON u.id = j.acteur_id
         ${q ? 'WHERE j.action LIKE ? OR u.nom LIKE ? OR u.email LIKE ?' : ''} ORDER BY j.cree_le DESC LIMIT 500`,
        ...(q ? [`%${q}%`, `%${q}%`, `%${q}%`] : []),
      )
    },
  ],
  [
    'GET',
    '/api/admin/parametres',
    async (c) => {
      exigerRole(c, 'admin')
      const rows = await tous<any>(c.env, 'SELECT cle, valeur FROM parametres')
      return Object.fromEntries(rows.map((r) => [r.cle, r.valeur]))
    },
  ],
  [
    'PUT',
    '/api/admin/parametres',
    async (c) => {
      const admin = exigerRole(c, 'admin')
      const b = await c.corps()
      const autorises = ['validation_offres', 'message_accueil', 'contact_email', 'contact_telephone', 'auto_notifier_admin_offre', 'auto_alerte_collecte', 'auto_expirer_offres', 'auto_suggerer_candidats', 'auto_rappel_profil', 'auto_offres_candidats']
      for (const [cle, v] of Object.entries(b)) {
        if (!autorises.includes(cle)) continue
        await exec(c.env, 'INSERT INTO parametres (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur', cle, String(v ?? '').slice(0, 500))
      }
      await journaliser(c.env, admin.id, 'admin.parametres', 'parametres', undefined, Object.keys(b))
      return { ok: true }
    },
  ],
  [
    'GET',
    '/api/parametres-publics',
    async (c) => {
      const rows = await tous<any>(c.env, "SELECT cle, valeur FROM parametres WHERE cle IN ('message_accueil','contact_email','contact_telephone')")
      return Object.fromEntries(rows.map((r) => [r.cle, r.valeur]))
    },
  ],
]
