import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point, corrections de l'audit pré-production (2026-11-30, migration 20261130000100) :
// limites de taille dans la base (écran, API et écriture directe), menu des articles et QR des tables refusés,
// signature réservée aux établissements QR Point (jeton_qrpoint), tables de gestion REMPLIES et pourtant invisibles,
// et balayage de TOUTES les fonctions de la base : un gérant QR Point n'obtient rien de plus qu'un inconnu, sauf la
// courte liste des fonctions QR / fiche de l'établissement ci-dessous.
let db;
let sa;
let awa;
let inconnu;
let gerant;
let espace;
let classique;
let jetonEspace;
let jetonClassique;

const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const anonyme = async (sql, params = []) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query(sql, params)).rows))[0])[0];
const json = (v) => JSON.stringify(v);
const image = (octets) => `data:image/png;base64,${'A'.repeat(Math.ceil((octets * 4) / 3))}`;
const TROP = /trop (volumineux|lourd|long)|au plus/i;

beforeAll(async () => {
  db = await creerBase();
  sa = await utilisateur('sa@limites.test');
  awa = await utilisateur('awa@limites.test');
  inconnu = await utilisateur('inconnu@limites.test');
  gerant = await utilisateur('gerant@limites.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $2)", [awa, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Salon Awa' })])).etablissement_id;
  const client = await valeur(sa, "select creer_client('Boutique fictive')");
  classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Boutique fictive')", [client]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerant]);
  await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Site', type: 'lien', url: 'https://salon.test' })]);
  await valeur(gerant, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Site', type: 'lien', url: 'https://boutique.test' })]);
  jetonEspace = (await db.query('select jeton from qr_codes where etablissement_id = $1', [espace])).rows[0].jeton;
  jetonClassique = (await db.query('select jeton from qr_codes where etablissement_id = $1', [classique])).rows[0].jeton;
});

afterAll(async () => {
  await db?.close();
});

describe('QR Point : limites de taille dans la base', () => {
  test('logo : 300 Ko au plus, par la fonction comme par écriture directe', async () => {
    await expect(comme(awa, "select enregistrer_identite($1, jsonb_build_object('nom_commercial', 'Salon Awa', 'logo_url', $2::text))", [espace, image(400 * 1024)]))
      .rejects.toThrow(/Logo trop lourd/);
    await expect(comme(awa, 'update etablissement_identite set logo_url = $2 where etablissement_id = $1', [espace, image(20 * 1024 * 1024)]))
      .rejects.toThrow(TROP);
    await valeur(awa, "select enregistrer_identite($1, jsonb_build_object('nom_commercial', 'Salon Awa', 'telephone', '242061234567', 'logo_url', $2::text))", [espace, image(200 * 1024)]);
    const id = (await db.query('select telephone, length(logo_url) n from etablissement_identite where etablissement_id = $1', [espace])).rows[0];
    expect(id.telephone).toBe('242061234567');
    expect(id.n).toBeGreaterThan(200 * 1024);
  });

  test('textes de la fiche, établissement, paramètres et événements : trop gros = refusé', async () => {
    await expect(comme(awa, "update etablissement_identite set mentions_recu = repeat('x', 500000) where etablissement_id = $1", [espace])).rejects.toThrow(TROP);
    await expect(comme(awa, "select modifier_etablissement($1, jsonb_build_object('nom', repeat('x', 20000)))", [espace])).rejects.toThrow(TROP);
    await expect(comme(awa, "insert into etablissement_parametres(etablissement_id, module_id, data) values ($1, 'etablissement', jsonb_build_object('x', repeat('y', 50000)))", [espace]))
      .rejects.toThrow(TROP);
    await expect(comme(awa, "insert into evenements(etablissement_id, type, acteur, donnees) values ($1, 'essai', $2, jsonb_build_object('x', repeat('y', 10000)))", [espace, awa]))
      .rejects.toThrow(TROP);
    // Une écriture normale passe toujours.
    await comme(awa, "insert into evenements(etablissement_id, type, acteur, donnees) values ($1, 'essai', $2, '{\"ok\": true}')", [espace, awa]);
    await valeur(awa, "select modifier_etablissement($1, '{\"ville\": \"Pointe-Noire\"}'::jsonb)", [espace]);
  });

  test('points de vente : 3 au plus sur QR Point', async () => {
    await comme(awa, "insert into points_de_vente(etablissement_id, nom) values ($1, 'Accueil 2'), ($1, 'Accueil 3')", [espace]);
    await expect(comme(awa, "insert into points_de_vente(etablissement_id, nom) values ($1, 'Accueil 4')", [espace])).rejects.toThrow(/3 points de vente/);
  });

  test('menu des articles et QR des tables : refusés sur QR Point (catalogue fermé)', async () => {
    await expect(comme(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Menu', type: 'menu' })])).rejects.toThrow(/pas disponibles? sur QR Point/);
    await expect(comme(awa, "select generer_emplacements_qr($1, '{}'::jsonb)", [espace])).rejects.toThrow(/pas disponibles? sur QR Point/);
    expect((await db.query('select count(*)::int n from emplacements_qr where etablissement_id = $1', [espace])).rows[0].n).toBe(0);
  });

  test('profil : textes nouveaux limités, profils existants jamais bloqués', async () => {
    await expect(comme(awa, "update profils set nom_complet = repeat('x', 500) where id = $1", [awa])).rejects.toThrow(/trop long/);
    // Un profil qui contenait déjà un long nom (avant ces règles) se modifie sans souci sur un autre champ.
    await db.query('alter table profils disable trigger profils_limite_taille');
    await db.query("update profils set nom_complet = repeat('n', 300) where id = $1", [gerant]);
    await db.query('alter table profils enable trigger profils_limite_taille');
    await comme(gerant, "update profils set telephone = '242060000000' where id = $1", [gerant]);
    expect((await db.query('select telephone from profils where id = $1', [gerant])).rows[0].telephone).toBe('242060000000');
  });

  test('clients Agence Elite classiques : rien ne change (logo, points de vente, QR des tables, menu)', async () => {
    await valeur(gerant, "select enregistrer_identite($1, jsonb_build_object('nom_commercial', 'Boutique', 'logo_url', $2::text))", [classique, image(400 * 1024)]);
    await comme(gerant, "insert into points_de_vente(etablissement_id, nom) values ($1, 'C2'), ($1, 'C3'), ($1, 'C4'), ($1, 'C5')", [classique]);
    expect(await valeur(gerant, "select generer_emplacements_qr($1, '{\"de\": 1, \"a\": 3}'::jsonb)", [classique])).toBe(3);
    await valeur(gerant, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Menu', type: 'menu' })]);
    expect(await valeur(gerant, 'select ouvrir_caisse($1, null, 0)', [classique])).toBeTruthy();
  });
});

describe('Signature « Fait avec QR Point » : seulement pour QR Point', () => {
  test('jeton_qrpoint : vrai pour un QR code QR Point, faux pour un client classique ou un jeton inconnu', async () => {
    expect(await anonyme('select jeton_qrpoint($1)', [jetonEspace])).toBe(true);
    expect(await anonyme('select jeton_qrpoint($1)', [jetonEspace.toUpperCase()])).toBe(true);
    expect(await anonyme('select jeton_qrpoint($1)', [jetonClassique])).toBe(false);
    expect(await anonyme('select jeton_qrpoint($1)', ['00000000000000000000'])).toBe(false);
    expect(await anonyme('select jeton_qrpoint($1)', [null])).toBe(false);
    const table = (await db.query('select jeton from emplacements_qr where etablissement_id = $1 limit 1', [classique])).rows[0].jeton;
    expect(await anonyme('select jeton_qrpoint($1)', [table])).toBe(false);
  });
});

describe('Tables de gestion REMPLIES : invisibles pour le gérant QR Point', () => {
  test('articles, contacts, ventes, paiements, dépenses écrits dans son espace : il ne voit rien', async () => {
    const hub = (await db.query('select hub_principal($1) h', [espace])).rows[0].h;
    await db.query("insert into articles(etablissement_id, nom, prix_vente) values ($1, 'Article caché', 1000)", [espace]);
    await db.query("insert into contacts(etablissement_id, nom) values ($1, 'Contact caché')", [espace]);
    const vente = (await db.query(`insert into ventes(etablissement_id, numero, sous_total, total, statut_paiement, vendeur, hub_id)
      values ($1, 'V-TEST-1', 1000, 1000, 'payee', $2, $3) returning id`, [espace, awa, hub])).rows[0].id;
    await db.query("insert into paiements(etablissement_id, vente_id, mode, montant, encaisse_par, hub_id) values ($1, $2, 'especes', 1000, $3, $4)", [espace, vente, awa, hub]);
    await db.query("insert into depenses(etablissement_id, libelle, montant, mode, cree_par) values ($1, 'Dépense cachée', 500, 'especes', $2)", [espace, awa]);
    for (const table of ['articles', 'contacts', 'ventes', 'paiements', 'depenses', 'lignes_vente', 'sessions_caisse', 'clotures']) {
      expect(await comme(awa, `select * from ${table} where etablissement_id = $1`, [espace]), table).toEqual([]);
    }
    const tableau = await valeur(awa, "select tableau_de_bord_commerce($1, '2000-01-01', '2100-01-01')", [espace]);
    expect(Number(tableau.chiffre_affaires)).toBe(0);
    expect(tableau.top_articles).toEqual([]);
    expect(await valeur(awa, "select recherche_universelle($1, 'caché', 10)", [espace])).toEqual([]);
  });
});

// Fonctions où le gérant QR Point obtient autre chose qu'un inconnu : QR codes, fiche de l'établissement, abonnement et
// informations d'accueil. Une nouvelle fonction qui oublierait le contrôle des droits fera échouer ce test.
const PERMISES_QRPOINT = new Set([
  'est_membre', 'enregistrer_identite', 'enregistrer_point_de_vente', 'enregistrer_parametres_module', 'tableau_de_bord_commerce',
  'modifier_etablissement', 'etat_mise_en_service', 'mettre_en_service', 'enregistrer_apparence_etablissement', 'mes_applications',
  'cockpit_preparer', 'regler_visibilite_menu', 'enregistrer_menu_qr', 'enregistrer_emplacement_qr', 'generer_emplacements_qr',
  'enregistrer_qr_code', 'regler_apparence_qr', 'statistiques_qr', 'demander_renouvellement_licence', 'mon_abonnement',
  // QR Point Premium (migration 20261201000100) : offre de l'établissement, campagnes et rangement des QR codes.
  'qrpoint_mon_offre', 'qrpoint_fonction_permise', 'qr_enregistrer_campagne', 'qr_ranger',
  // Statistiques avancées (migration 20261201000200) : lecture seule.
  'qrpoint_statistiques', 'qrpoint_historique_scans',
  // Mode code (migration 20261201000300).
  'enregistrer_code_page_qr',
  // Page vitrine (migration 20261201000400).
  'enregistrer_vitrine_qrpoint',
  // Carte de fidélité (migration 20261201000600).
  'qrpoint_regler_fidelite', 'qrpoint_tamponner', 'qrpoint_donner_recompense',
  // Version finale (migrations 20261201000150 et 20261202000100) : marque seule et équipe QR Point.
  'qrpoint_regler_signature', 'equipe_etablissement', 'creer_membre_sans_email', 'modifier_membre', 'inviter_membre',
  'definir_hubs_membre', 'reinitialiser_mot_de_passe_membre', 'annuler_invitation',
]);

describe('Balayage de toutes les fonctions de la base', () => {
  test('un gérant QR Point n’obtient rien de plus qu’un inconnu, hors QR codes et fiche de l’établissement', async () => {
    const ARRET = new Error('annuler');
    const appeler = async (user, sql, params) => {
      let sortie;
      try {
        await db.transaction(async (tx) => {
          await tx.exec('set local role authenticated');
          await tx.query("select set_config('request.jwt.claims', $1, true)", [json({ sub: user, role: 'authenticated' })]);
          try {
            sortie = `ok ${JSON.stringify((await tx.query(sql, params)).rows[0])}`;
          } catch (e) {
            sortie = `erreur ${e.message}`;
          }
          throw ARRET;
        });
      } catch (e) {
        if (e !== ARRET) sortie = `erreur ${e.message}`;
      }
      return sortie;
    };
    const fonctions = (await db.query(`select p.proname, p.proargnames, array(select format_type(t, null) from unnest(p.proargtypes) t) types
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
        and has_function_privilege('authenticated', p.oid, 'execute') and p.proname !~ '^(stp2i|hse_)'`)).rows;
    const exemple = (nom, type) => {
      if (type === 'uuid') return /etablissement|^p_etab/.test(nom ?? '') ? espace : '00000000-0000-4000-8000-000000000001';
      if (type.endsWith('[]')) return '{}';
      if (type === 'jsonb' || type === 'json') return '{}';
      if (type === 'text' || type.startsWith('character')) return 'x';
      if (['integer', 'numeric', 'bigint', 'smallint', 'double precision', 'real'].includes(type)) return 1;
      if (type === 'boolean') return true;
      if (type === 'date') return '2026-11-30';
      if (type.startsWith('timestamp')) return '2026-11-30T10:00:00Z';
      if (type.startsWith('time')) return '10:00';
      return null;
    };
    const differentes = [];
    for (const f of fonctions) {
      const params = f.types.map((t, i) => exemple(f.proargnames?.[i], t));
      if (!params.includes(espace)) continue;
      const sql = `select public.${f.proname}(${f.types.map((t, i) => `$${i + 1}::${t}`).join(', ')})`;
      if ((await appeler(awa, sql, params)) !== (await appeler(inconnu, sql, params))) differentes.push(f.proname);
    }
    expect(differentes.length).toBeGreaterThan(5);
    expect(differentes.filter((n) => !PERMISES_QRPOINT.has(n))).toEqual([]);
  }, 120000);
});
