import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point Premium, sprint 1 (migration 20261201000100) : offres Free / Premium et fonctions dans la base,
// demandes d'accès sans compte, campagnes et favoris, lien court avec pays / ville / source. Isolation entre
// établissements, et rien ne change pour un établissement classique.
let db;
let sa;
let awa;
let bob;
let gerantClassique;
let espace;
let espaceBob;
let classique;
let qrAwa;
let jetonAwa;
let qrClassique;

const json = (v) => JSON.stringify(v);
const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const anonyme = async (sql, params = []) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query(sql, params)).rows))[0])[0];
const directe = async (sql, params = []) => (await db.query(sql, params)).rows;
const REFUS = /Permission refusée|permission denied|refus|row-level security|réservé|super|Premium/i;
const demain = () => new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);

beforeAll(async () => {
  db = await creerBase();
  sa = await utilisateur('sa@premium.test');
  awa = await utilisateur('awa@premium.test');
  bob = await utilisateur('bob@premium.test');
  gerantClassique = await utilisateur('gerant@classique-premium.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $3), ($2, 'Bob', $3)", [awa, bob, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  espaceBob = (await valeur(bob, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Bob' })])).etablissement_id;
  const client = await valeur(sa, "select creer_client('Classique premium')");
  classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Boutique classique')", [client]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerantClassique]);
  qrAwa = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Instagram', type: 'lien', url: 'https://instagram.test/awa' })]);
  jetonAwa = (await directe('select jeton from qr_codes where etablissement_id = $1', [espace]))[0].jeton;
  qrClassique = await valeur(gerantClassique, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Site', type: 'lien', url: 'https://boutique.test' })]);
});

afterAll(async () => {
  await db?.close();
});

describe('Offres Free / Premium', () => {
  test('catalogue public : deux offres, Premium à 5 000 XAF par mois', async () => {
    const plans = await commeRole(db, 'anon', null, async (tx) => (await tx.query('select id, prix_mensuel from qrpoint_plans order by ordre')).rows);
    expect(plans.map((p) => p.id)).toEqual(['free', 'premium']);
    expect(Number(plans[1].prix_mensuel)).toBe(5000);
    await expect(commeRole(db, 'anon', null, (tx) => tx.query("update qrpoint_plans set prix_mensuel = 0 where id = 'premium'"))).rejects.toThrow(REFUS);
  });

  test('un nouvel établissement QR Point est en Free ; les fonctions « bientôt » ne sont jamais permises', async () => {
    const o = await valeur(awa, 'select qrpoint_mon_offre($1)', [espace]);
    expect(o.plan).toBe('free');
    const f = Object.fromEntries(o.fonctions.map((x) => [x.id, x]));
    expect(f['qr.dynamiques'].permise).toBe(true);
    expect(f['qr.campagnes'].permise).toBe(false);
    expect(f['stats.avancees']).toMatchObject({ etat: 'bientot', permise: false });
  });

  test('seul le super admin passe en Premium ; un client ne peut pas se l’offrir', async () => {
    await expect(valeur(awa, 'select qrpoint_admin_definir_offre($1, $2, $3::date)', [espace, 'premium', demain()])).rejects.toThrow(REFUS);
    await expect(comme(awa, 'insert into qrpoint_abonnements(etablissement_id, fin) values ($1, $2::date)', [espace, demain()])).rejects.toThrow(REFUS);
    const o = await valeur(sa, 'select qrpoint_admin_definir_offre($1, $2, $3::date, 5000, $4)', [espace, 'premium', demain(), 'Payé en espèces']);
    expect(o.plan).toBe('premium');
    expect(await valeur(awa, 'select qrpoint_fonction_permise($1, $2)', [espace, 'qr.campagnes'])).toBe(true);
    expect(await valeur(awa, 'select qrpoint_fonction_permise($1, $2)', [espace, 'stats.avancees'])).toBe(false);
    const journal = await directe('select plan, note from qrpoint_abonnements_journal where etablissement_id = $1', [espace]);
    expect(journal).toEqual([{ plan: 'premium', note: 'Payé en espèces' }]);
  });

  test('Premium arrivé à sa fin : retour en Free, le QR code marche toujours', async () => {
    await db.query("update qrpoint_abonnements set debut = current_date - 40, fin = current_date - 1 where etablissement_id = $1", [espaceBob]);
    await valeur(sa, 'select qrpoint_admin_definir_offre($1, $2, $3::date)', [espaceBob, 'premium', demain()]);
    await db.query("update qrpoint_abonnements set debut = current_date - 40, fin = current_date - 1 where etablissement_id = $1", [espaceBob]);
    expect((await valeur(bob, 'select qrpoint_mon_offre($1)', [espaceBob])).plan).toBe('free');
    await valeur(bob, 'select enregistrer_qr_code($1, $2::jsonb)', [espaceBob, json({ nom: 'Site Bob', type: 'lien', url: 'https://bob.test' })]);
    const jeton = (await directe('select jeton from qr_codes where etablissement_id = $1', [espaceBob]))[0].jeton;
    const r = await anonyme('select ouvrir_qr_code($1, $2, $3)', [jeton, 'mobile', null]);
    expect(r.cible).toBe('https://bob.test');
  });

  test('isolation : on ne lit ni l’offre ni l’abonnement d’un autre établissement', async () => {
    await expect(valeur(bob, 'select qrpoint_mon_offre($1)', [espace])).rejects.toThrow(REFUS);
    expect(await valeur(bob, 'select qrpoint_fonction_permise($1, $2)', [espace, 'qr.campagnes'])).toBe(false);
    expect(await comme(bob, 'select * from qrpoint_abonnements where etablissement_id = $1', [espace])).toEqual([]);
  });

  test('« free » retire Premium ; un établissement classique ne peut pas recevoir une offre QR Point', async () => {
    await valeur(sa, 'select qrpoint_admin_definir_offre($1, $2)', [espaceBob, 'free']);
    expect(await directe('select * from qrpoint_abonnements where etablissement_id = $1', [espaceBob])).toEqual([]);
    await expect(valeur(sa, 'select qrpoint_admin_definir_offre($1, $2, $3::date)', [classique, 'premium', demain()])).rejects.toThrow(/pas un établissement QR Point/);
  });

  test('limite anti-abus du nombre de QR codes (QR Point seulement)', async () => {
    await db.query(`update qrpoint_plans set limites = '{"qr_codes": 2, "campagnes": 0}' where id = 'free'`);
    try {
      await valeur(bob, 'select enregistrer_qr_code($1, $2::jsonb)', [espaceBob, json({ nom: 'Deux', type: 'lien', url: 'https://bob.test/2' })]);
      await expect(valeur(bob, 'select enregistrer_qr_code($1, $2::jsonb)', [espaceBob, json({ nom: 'Trois', type: 'lien', url: 'https://bob.test/3' })])).rejects.toThrow(/Limite atteinte/);
      // Établissement classique : aucune limite QR Point.
      for (const n of [1, 2, 3]) await valeur(gerantClassique, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: `Lot ${n}`, type: 'lien', url: `https://boutique.test/${n}` })]);
    } finally {
      await db.query(`update qrpoint_plans set limites = '{"qr_codes": 100, "campagnes": 0}' where id = 'free'`);
    }
  });
});

describe('Demandes d’accès sans compte', () => {
  test('un visiteur envoie une demande ; il ne peut ni la relire ni lire celles des autres', async () => {
    const r = await anonyme('select qrpoint_demander_acces($1::jsonb)', [json({ nom: 'Mireille', etablissement: 'Salon Mimi', telephone: '+242 06 111 22 33', offre: 'premium', metier: 'salons' })]);
    expect(r).toEqual({ ok: true });
    await expect(commeRole(db, 'anon', null, (tx) => tx.query('select * from qrpoint_demandes'))).rejects.toThrow(REFUS);
    await expect(anonyme('select qrpoint_admin_demandes()')).rejects.toThrow(REFUS);
    await expect(valeur(awa, 'select qrpoint_admin_demandes()')).rejects.toThrow(REFUS);
  });

  test('contrôles : nom, établissement, contact, e-mail', async () => {
    await expect(anonyme('select qrpoint_demander_acces($1::jsonb)', [json({ etablissement: 'X', telephone: '0611122233' })])).rejects.toThrow(/nom/);
    await expect(anonyme('select qrpoint_demander_acces($1::jsonb)', [json({ nom: 'Ali', telephone: '0611122233' })])).rejects.toThrow(/établissement/);
    await expect(anonyme('select qrpoint_demander_acces($1::jsonb)', [json({ nom: 'Ali', etablissement: 'X' })])).rejects.toThrow(/téléphone ou un e-mail/);
    await expect(anonyme('select qrpoint_demander_acces($1::jsonb)', [json({ nom: 'Ali', etablissement: 'X', email: 'faux' })])).rejects.toThrow(/e-mail/);
    await expect(anonyme('select qrpoint_demander_acces($1::jsonb)', [json({ nom: 'Ali', type: 'contact', email: 'a@b.cd' })])).rejects.toThrow(/question/);
  });

  test('anti-abus : 3 demandes par contact et par jour', async () => {
    const p = json({ nom: 'Répète', etablissement: 'Toujours', email: 'repete@test.cd' });
    for (let i = 0; i < 3; i += 1) await anonyme('select qrpoint_demander_acces($1::jsonb)', [p]);
    await expect(anonyme('select qrpoint_demander_acces($1::jsonb)', [p])).rejects.toThrow(/déjà reçu/);
  });

  test('le super admin lit et traite les demandes (sans l’empreinte)', async () => {
    const liste = await valeur(sa, 'select qrpoint_admin_demandes($1)', ['nouvelle']);
    const mimi = liste.find((d) => d.nom === 'Mireille');
    expect(mimi).toMatchObject({ offre: 'premium', metier: 'salons', statut: 'nouvelle' });
    expect(mimi.empreinte).toBeUndefined();
    await valeur(sa, 'select qrpoint_admin_traiter_demande($1, $2, $3)', [mimi.id, 'acceptee', 'Compte créé']);
    expect((await valeur(sa, 'select qrpoint_admin_demandes($1)', ['acceptee'])).map((d) => d.nom)).toContain('Mireille');
  });
});

describe('Campagnes et favoris', () => {
  let campagne;
  test('favori : permis en Free', async () => {
    await valeur(bob, 'select enregistrer_qr_code($1, $2::jsonb)', [espaceBob, json({ nom: 'Fav', type: 'lien', url: 'https://bob.test/fav' })]).catch(() => {});
    const qrBob = (await directe('select id from qr_codes where etablissement_id = $1 limit 1', [espaceBob]))[0].id;
    await valeur(bob, 'select qr_ranger($1, null, true)', [qrBob]);
    expect((await directe('select favori from qr_codes where id = $1', [qrBob]))[0].favori).toBe(true);
  });

  test('campagnes : refusées en Free, permises en Premium', async () => {
    await expect(valeur(bob, 'select qr_enregistrer_campagne($1, $2::jsonb)', [espaceBob, json({ nom: 'Noël' })])).rejects.toThrow(/Premium/);
    campagne = await valeur(awa, 'select qr_enregistrer_campagne($1, $2::jsonb)', [espace, json({ nom: 'Noël', couleur: '#a614e3' })]);
    await valeur(awa, 'select qr_ranger($1, $2, null, true)', [qrAwa, campagne]);
    expect((await directe('select campagne_id from qr_codes where id = $1', [qrAwa]))[0].campagne_id).toBe(campagne);
    await expect(valeur(awa, 'select qr_enregistrer_campagne($1, $2::jsonb)', [espace, json({ nom: 'noël ' })])).rejects.toThrow(/déjà ce nom/);
  });

  test('isolation : pas de campagne d’un autre établissement, pas de rangement chez l’autre', async () => {
    expect(await comme(bob, 'select * from qr_campagnes where etablissement_id = $1', [espace])).toEqual([]);
    await expect(valeur(bob, 'select qr_ranger($1, null, true)', [qrAwa])).rejects.toThrow(REFUS);
    await expect(valeur(gerantClassique, 'select qr_ranger($1, $2, null, true)', [qrClassique, campagne])).rejects.toThrow(/Campagne inconnue/);
    // L'écriture directe de la table reste soumise aux règles existantes (aucun nouveau droit d'écriture).
    await expect(comme(awa, 'insert into qr_campagnes(etablissement_id, nom) values ($1, $2)', [espace, 'Direct'])).rejects.toThrow(REFUS);
  });

  test('établissement classique : campagnes permises avec le droit QR (aucune règle QR Point)', async () => {
    const c = await valeur(gerantClassique, 'select qr_enregistrer_campagne($1, $2::jsonb)', [classique, json({ nom: 'Soldes' })]);
    await valeur(gerantClassique, 'select qr_ranger($1, $2, null, true)', [qrClassique, c]);
    expect((await directe('select campagne_id from qr_codes where id = $1', [qrClassique]))[0].campagne_id).toBe(c);
  });
});

describe('Lien court et scans enrichis', () => {
  test('lien direct : redirection, scan compté avec pays, ville et source', async () => {
    const avant = Number((await directe('select count(*) from qr_scans where qr_code_id = $1', [qrAwa]))[0].count);
    const r = await anonyme('select qr_redirection($1, $2, $3, $4, $5, $6)', [jetonAwa, 'mobile', 'a'.repeat(32), 'CG', 'Brazzaville', 'whatsapp']);
    expect(r).toMatchObject({ action: 'redirection', type: 'lien', cible: 'https://instagram.test/awa' });
    const s = await directe('select pays, ville, source, appareil from qr_scans where qr_code_id = $1 order by scanne_le desc limit 1', [qrAwa]);
    expect(s[0]).toEqual({ pays: 'CG', ville: 'Brazzaville', source: 'whatsapp', appareil: 'mobile' });
    expect(Number((await directe('select count(*) from qr_scans where qr_code_id = $1', [qrAwa]))[0].count)).toBe(avant + 1);
  });

  test('valeurs inconnues ignorées (pays XX, source inventée), jamais d’erreur', async () => {
    const r = await anonyme('select qr_redirection($1, $2, $3, $4, $5, $6)', [jetonAwa, 'mobile', 'b'.repeat(32), 'XX', null, 'pirate']);
    expect(r.action).toBe('redirection');
    const s = await directe('select pays, source from qr_scans where qr_code_id = $1 order by scanne_le desc limit 1', [qrAwa]);
    expect(s[0]).toEqual({ pays: null, source: null });
  });

  test('page mobile, QR en pause ou jeton inconnu : « page », sans compter', async () => {
    await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Appel', type: 'telephone', contenu: { numero: '00242 06 111 22 33' } })]);
    const jetonAppel = (await directe("select jeton from qr_codes where etablissement_id = $1 and type = 'telephone'", [espace]))[0].jeton;
    const avant = Number((await directe('select count(*) from qr_scans where etablissement_id = $1', [espace]))[0].count);
    expect((await anonyme('select qr_redirection($1)', [jetonAppel])).action).toBe('page');
    expect((await anonyme('select qr_redirection($1)', ['0'.repeat(20)])).action).toBe('page');
    await db.query('update qr_codes set actif = false where id = $1', [qrAwa]);
    expect((await anonyme('select qr_redirection($1, $2, $3)', [jetonAwa, 'mobile', 'c'.repeat(32)])).action).toBe('page');
    await db.query('update qr_codes set actif = true where id = $1', [qrAwa]);
    expect(Number((await directe('select count(*) from qr_scans where etablissement_id = $1', [espace]))[0].count)).toBe(avant);
  });

  test('un scan normal (sans le lien court) n’a ni pays ni source : rien ne change pour les QR déjà imprimés', async () => {
    const jeton = (await directe('select jeton from qr_codes where id = $1', [qrClassique]))[0].jeton;
    await anonyme('select ouvrir_qr_code($1, $2, $3)', [jeton, 'mobile', 'd'.repeat(32)]);
    const s = await directe('select pays, ville, source from qr_scans where qr_code_id = $1 order by scanne_le desc limit 1', [qrClassique]);
    expect(s[0]).toEqual({ pays: null, ville: null, source: null });
  });
});
