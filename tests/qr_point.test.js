import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point (migration 20261130000100) : création libre d'un espace gratuit, LISTE BLANCHE des droits (tout le reste
// est refusé par la base, même avec un appel direct), isolation, et passage contrôlé vers une offre Agence Elite.
let db;
let sa;
let awa;
let autre;
let gerantClassique;
let espace;
let classique;
let jeton;

// Version finale (migration 20261202000100) : membres.lire et membres.gerer pour l'équipe QR Point.
const LISTE_BLANCHE = ['caisse.menu_qr', 'etablissement.lire', 'etablissement.modifier', 'membres.gerer', 'membres.lire'];
const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const anonyme = async (sql, params = []) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query(sql, params)).rows))[0])[0];
const json = (v) => JSON.stringify(v);
const creer = (user, p) => valeur(user, 'select qrpoint_creer_espace($1::jsonb)', [json(p)]);
const droits = async (user, etab) => (await comme(user, 'select p.id from permissions p where a_permission($1, p.id) order by p.id', [etab])).map((r) => r.id);
const directe = async (sql, params = []) => Object.values((await db.query(sql, params)).rows[0])[0];
const REFUS = /Permission refusée|permission denied|refus|row-level security|réservé|super/i;

beforeAll(async () => {
  db = await creerBase();
  sa = await utilisateur('sa@qrpoint.test');
  awa = await utilisateur('awa@qrpoint.test');
  autre = await utilisateur('autre@qrpoint.test');
  gerantClassique = await utilisateur('gerant@classique.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  // Compte QR Point créé par Agence Elite (migration 20261130000200) : seul un tel compte ajoute un établissement.
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $2)", [awa, sa]);
  espace = (await creer(awa, { nom: 'Chez Awa', ville: 'Brazzaville', activite: 'Salon de coiffure' })).etablissement_id;
  const client = await valeur(sa, "select creer_client('Commerce classique')");
  classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Boutique classique')", [client]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerantClassique]);
  await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Tarifs', type: 'lien', url: 'https://chezawa.test' })]);
  jeton = (await db.query('select jeton from qr_codes where etablissement_id = $1', [espace])).rows[0].jeton;
});

afterAll(async () => {
  await db?.close();
});

describe('QR Point : création et fonctions autorisées', () => {
  test('création libre : établissement QR Point, gérant, licence gratuite', async () => {
    const e = (await db.query('select solution_id, nom, ville from etablissements where id = $1', [espace])).rows[0];
    expect(e).toMatchObject({ solution_id: 'qrpoint', nom: 'Chez Awa', ville: 'Brazzaville' });
    const l = (await db.query('select offre_id, formule, montant, echeance from licences where etablissement_id = $1', [espace])).rows[0];
    expect(l).toMatchObject({ offre_id: 'qrpoint-gratuit', formule: 'acquisition', echeance: null });
    expect(Number(l.montant)).toBe(0);
    expect(await valeur(awa, 'select etablissement_autorise_ecriture($1)', [espace])).toBe(true);
  });

  test('QR code, scan, statistiques, page mobile, avis et identité fonctionnent', async () => {
    await anonyme('select ouvrir_qr_code($1, $2, $3)', [jeton, 'mobile', 'v1']);
    const stats = await valeur(awa, 'select statistiques_qr($1)', [espace]);
    expect(stats.aujourdhui).toBe(1);
    expect(stats.appareils.mobile).toBe(1);
    await anonyme('select laisser_suggestion($1, $2::jsonb)', [jeton, json({ note: 5, sujets: ['Accueil'], message: 'Très bien' })]);
    const avis = await comme(awa, 'select id, note from suggestions_clients where etablissement_id = $1', [espace]);
    expect(avis.map((a) => a.note)).toEqual([5]);
    await valeur(awa, 'select marquer_suggestion_lue($1)', [avis[0].id]);
    expect((await db.query('select lue from suggestions_clients where id = $1', [avis[0].id])).rows[0].lue).toBe(true);
    await valeur(awa, "select enregistrer_identite($1, $2::jsonb)", [espace, json({ nom_commercial: 'Chez Awa Coiffure', couleur_principale: '#c08497' })]);
    expect((await db.query('select nom_commercial from etablissement_identite where etablissement_id = $1', [espace])).rows[0].nom_commercial).toBe('Chez Awa Coiffure');
  });

  test('bloc « liste » (tarifs, services) accepté et nettoyé', async () => {
    const r = await directe('select blocs_page_qr_verifies($1::jsonb)', [json([{ type: 'liste', titre: 'Nos tarifs',
      sections: [{ titre: 'Coiffure', lignes: [{ nom: 'Tresses', prix: '15 000 F', detail: '3 h' }, { nom: '  ', prix: '1' }] }] }])]);
    expect(r).toEqual([{ type: 'liste', titre: 'Nos tarifs', sections: [{ titre: 'Coiffure', lignes: [{ nom: 'Tresses', prix: '15 000 F', detail: '3 h' }] }] }]);
    await expect(directe('select blocs_page_qr_verifies($1::jsonb)', [json([{ type: 'liste', sections: [{ lignes: [{ nom: 'x'.repeat(81) }] }] }])]))
      .rejects.toThrow(/trop long/);
  });
});

describe('QR Point : liste blanche (deny by default)', () => {
  test('le gérant QR Point n’a QUE les droits de la liste blanche', async () => {
    expect(await droits(awa, espace)).toEqual(LISTE_BLANCHE);
    const contexte = await valeur(awa, 'select mon_contexte()');
    expect(contexte.etablissements.find((e) => e.id === espace).permissions).toEqual(LISTE_BLANCHE);
  });

  test('caisse, vente, ticket Z, facture, paiement, stock, articles, contacts, dépenses : refusés en appel direct', async () => {
    const appels = [
      ['select ouvrir_caisse($1, null, 0)', [espace]],
      ['select enregistrer_article($1, $2::jsonb)', [espace, json({ nom: 'Shampoing', prix_vente: 1000 })]],
      ['select enregistrer_contact($1, $2::jsonb)', [espace, json({ nom: 'Client', type: 'client' })]],
      ['select enregistrer_document_vente($1, $2::jsonb)', [espace, json({ type: 'facture', lignes: [] })]],
      ['select enregistrer_depense($1, $2::jsonb)', [espace, json({ libelle: 'Loyer', montant: 1000 })]],
    ];
    for (const [sql, params] of appels) await expect(comme(awa, sql, params), sql).rejects.toThrow(REFUS);
    for (const p of ['caisse.utiliser', 'ventes.lire', 'ventes.annuler', 'cloture.cloturer', 'paiements.encaisser', 'stock.lire', 'stock.ajuster',
      'articles.gerer', 'contacts.gerer', 'facturation.emettre', 'etablissement.gerer_hubs']) {
      expect(await valeur(awa, 'select a_permission($1, $2)', [espace, p]), p).toBe(false);
    }
  });

  test('lecture directe des tables de gestion : rien de visible', async () => {
    for (const table of ['ventes', 'sessions_caisse', 'clotures', 'paiements', 'articles', 'contacts']) {
      expect(await comme(awa, `select id from ${table} where etablissement_id = $1`, [espace]), table).toEqual([]);
    }
  });

  test('escalade : ni rôle, ni droits ajustés, ni module, ni licence, ni offre, ni solution modifiables', async () => {
    await expect(comme(awa, 'select modifier_membre($1, $2, $3, $4::jsonb)', [espace, awa, 'gerant', json({ 'caisse.utiliser': true })])).rejects.toThrow(/modifier votre|Permission refusée/);
    await comme(awa, "update etablissement_membres set permissions_ajustees = '{\"caisse.utiliser\": true}' where user_id = $1", [awa]).catch(() => {});
    await comme(awa, "update etablissements set solution_id = 'commerce' where id = $1", [espace]).catch(() => {});
    await comme(awa, "insert into solution_permissions_autorisees values ('qrpoint', 'caisse.utiliser')").catch(() => {});
    await comme(awa, "update solutions set liste_blanche = false where id = 'qrpoint'").catch(() => {});
    await comme(awa, "update licences set offre_id = 'commerce-caisse' where etablissement_id = $1", [espace]).catch(() => {});
    await expect(comme(awa, "select accorder_module($1, 'facturation', true)", [espace])).rejects.toThrow(REFUS);
    await expect(comme(awa, "select attribuer_licence($1, 'commerce-caisse', 'acquisition')", [espace])).rejects.toThrow(REFUS);
    await expect(comme(awa, "select qrpoint_passer_a_offre($1, 'commerce-caisse')", [espace])).rejects.toThrow(REFUS);
    // Rien n'a bougé.
    expect(await droits(awa, espace)).toEqual(LISTE_BLANCHE);
    expect((await db.query('select solution_id from etablissements where id = $1', [espace])).rows[0].solution_id).toBe('qrpoint');
    expect((await db.query("select liste_blanche from solutions where id = 'qrpoint'")).rows[0].liste_blanche).toBe(true);
    expect((await db.query("select count(*)::int n from solution_permissions_autorisees where solution_id = 'qrpoint'")).rows[0].n).toBe(5);
  });

  test('isolation : une autre personne et un autre établissement ne voient rien', async () => {
    expect(await comme(autre, 'select id from qr_codes where etablissement_id = $1', [espace])).toEqual([]);
    expect(await comme(autre, 'select id from suggestions_clients where etablissement_id = $1', [espace])).toEqual([]);
    await expect(valeur(autre, 'select statistiques_qr($1)', [espace])).rejects.toThrow(REFUS);
    expect(await comme(awa, 'select id from qr_codes where etablissement_id = $1', [classique])).toEqual([]);
    await expect(valeur(awa, 'select statistiques_qr($1)', [classique])).rejects.toThrow(REFUS);
    expect(await comme(gerantClassique, 'select id from qr_codes where etablissement_id = $1', [espace])).toEqual([]);
  });

  test('les comptes Agence Elite classiques gardent tous leurs droits', async () => {
    const d = await droits(gerantClassique, classique);
    expect(d.length).toBeGreaterThan(20);
    for (const p of ['caisse.utiliser', 'cloture.cloturer', 'caisse.menu_qr', 'articles.gerer']) expect(d, p).toContain(p);
    expect(await valeur(gerantClassique, 'select ouvrir_caisse($1, null, 0)', [classique])).toBeTruthy();
  });

  test('règles de création : nom obligatoire, connexion obligatoire, 3 espaces au plus', async () => {
    await expect(creer(autre, { nom: 'Inscription libre' })).rejects.toThrow(/équipe Agence Elite/);
    await expect(creer(awa, { nom: ' ' })).rejects.toThrow(/nom/);
    await expect(anonyme('select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Robot' })])).rejects.toThrow(/permission denied/);
    await creer(awa, { nom: 'Chez Awa 2' });
    await creer(awa, { nom: 'Chez Awa 3' });
    await expect(creer(awa, { nom: 'Chez Awa 4' })).rejects.toThrow(/3 établissements/);
  });
});

describe('QR Point : passage vers une offre Agence Elite', () => {
  test('super admin seulement, même établissement, données gardées, droits de la nouvelle offre', async () => {
    const avant = {
      qr: (await db.query('select count(*)::int n from qr_codes where etablissement_id = $1', [espace])).rows[0].n,
      scans: (await db.query('select count(*)::int n from qr_scans where etablissement_id = $1', [espace])).rows[0].n,
      avis: (await db.query('select count(*)::int n from suggestions_clients where etablissement_id = $1', [espace])).rows[0].n,
    };
    await expect(comme(sa, "select qrpoint_passer_a_offre($1, 'qrpoint-gratuit')", [espace])).rejects.toThrow(/offre Agence Elite/);
    await valeur(sa, "select qrpoint_passer_a_offre($1, 'commerce-caisse', 'mensuel')", [espace]);
    const e = (await db.query('select solution_id from etablissements where id = $1', [espace])).rows[0];
    expect(e.solution_id).toBe('commerce');
    const licences = (await db.query('select offre_id, statut from licences where etablissement_id = $1 order by cree_le', [espace])).rows;
    expect(licences).toEqual([{ offre_id: 'qrpoint-gratuit', statut: 'terminee' }, { offre_id: 'commerce-caisse', statut: 'active' }]);
    expect((await db.query("select count(*)::int n from licence_evenements where etablissement_id = $1 and motif like 'Passage QR Point%'", [espace])).rows[0].n).toBe(1);
    // Mêmes données, le QR code imprimé marche toujours.
    expect((await db.query('select count(*)::int n from qr_codes where etablissement_id = $1', [espace])).rows[0].n).toBe(avant.qr);
    expect((await db.query('select count(*)::int n from qr_scans where etablissement_id = $1', [espace])).rows[0].n).toBe(avant.scans);
    expect((await db.query('select count(*)::int n from suggestions_clients where etablissement_id = $1', [espace])).rows[0].n).toBe(avant.avis);
    expect((await anonyme('select ouvrir_qr_code($1, $2, $3)', [jeton, 'mobile', 'v2'])).cible).toBe('https://chezawa.test');
    // Les droits de l'offre arrivent (caisse), en plus des droits QR.
    const d = await droits(awa, espace);
    for (const p of ['caisse.utiliser', 'caisse.menu_qr', 'cloture.cloturer']) expect(d, p).toContain(p);
    expect(await valeur(awa, 'select ouvrir_caisse($1, null, 0)', [espace])).toBeTruthy();
    await expect(comme(sa, "select qrpoint_passer_a_offre($1, 'commerce-caisse')", [espace])).rejects.toThrow(/pas sur QR Point/);
  });

  test('le verrou « solution non modifiable » reste fermé partout ailleurs', async () => {
    await expect(db.query("update etablissements set solution_id = 'qrpoint' where id = $1", [classique])).rejects.toThrow(/ne peuvent pas être modifiés/);
    await db.query('begin');
    try {
      await db.query("select set_config('app.passage_qrpoint', $1, true)", [classique]);
      await expect(db.query("update etablissements set solution_id = 'qrpoint' where id = $1", [classique])).rejects.toThrow(/ne peuvent pas être modifiés/);
    } finally { await db.query('rollback'); }
  });
});
