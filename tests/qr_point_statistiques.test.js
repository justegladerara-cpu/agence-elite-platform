import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point, sprint 2 (migration 20261201000200) : statistiques avancées en lecture seule. Free limité à 30 jours,
// sans pays / villes / sources / campagnes ni historique ; Premium jusqu'à 366 jours ; isolation entre établissements ;
// offres Agence Elite inchangées (tout permis avec le droit QR).
let db;
let sa;
let awa;
let bob;
let gerantClassique;
let espace;
let espaceBob;
let classique;
let qrInsta;
let qrAvis;
let qrClassique;
let campagne;

const json = (v) => JSON.stringify(v);
const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const REFUS = /Permission refusée|permission denied|Premium/i;
const plusTard = () => new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
const v = (n) => n.toString(16).padStart(32, '0');

// Un scan « il y a n jours » à midi UTC (loin des changements de jour, quel que soit le fuseau courant).
const scan = (etab, qr, joursAvant, extra = {}) => db.query(
  `insert into qr_scans(etablissement_id, qr_code_id, scanne_le, appareil, visiteur, pays, ville, source)
   values ($1, $2, date_trunc('day', now()) - make_interval(days => $3) + interval '12 hours', $4, $5, $6, $7, $8)`,
  [etab, qr, joursAvant, extra.appareil ?? 'mobile', extra.visiteur ?? null, extra.pays ?? null, extra.ville ?? null, extra.source ?? null]);

const stats = (user, etab, p = {}) => valeur(user, 'select qrpoint_statistiques($1, $2::jsonb)', [etab, json(p)]);
const jourAvant = (n) => new Date(Date.now() - 86400000 * n).toISOString().slice(0, 10);

beforeAll(async () => {
  db = await creerBase();
  // Offre unique (migration 20261202000100) : tout est permis à QR Point. Le verrou par fonction reste dans la base
  // (au cas où une fonction serait un jour réservée) : on le vérifie ici en réservant de nouveau les fonctions.
  await db.query("update qrpoint_fonctions set plan_min = 'premium'");
  sa = await utilisateur('sa@stats.test');
  awa = await utilisateur('awa@stats.test');
  bob = await utilisateur('bob@stats.test');
  gerantClassique = await utilisateur('gerant@classique-stats.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $3), ($2, 'Bob', $3)", [awa, bob, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  espaceBob = (await valeur(bob, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Bob' })])).etablissement_id;
  // Fuseau UTC pour des dates prévisibles dans le test.
  await db.query("update etablissements set fuseau = 'UTC' where id = any($1)", [[espace, espaceBob]]);
  const client = await valeur(sa, "select creer_client('Classique stats')");
  classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Boutique classique')", [client]);
  await db.query("update etablissements set fuseau = 'UTC' where id = $1", [classique]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerantClassique]);
  qrInsta = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Instagram', type: 'lien', url: 'https://instagram.test/awa' })]);
  qrAvis = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Avis Google', type: 'avis', url: 'https://g.page/awa' })]);
  qrClassique = await valeur(gerantClassique, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Site', type: 'lien', url: 'https://boutique.test' })]);

  // Awa : 3 scans aujourd'hui (2 visiteurs), 1 il y a 3 jours, 2 il y a 35 jours (période précédente), 1 il y a 200 jours.
  await scan(espace, qrInsta, 0, { visiteur: v(1), pays: 'CG', ville: 'Brazzaville', source: 'whatsapp' });
  await scan(espace, qrInsta, 0, { visiteur: v(1), pays: 'CG', ville: 'Brazzaville', source: 'whatsapp' });
  await scan(espace, qrAvis, 0, { visiteur: v(2), appareil: 'ordinateur', pays: 'FR', ville: 'Paris', source: 'instagram' });
  await scan(espace, qrAvis, 3, { visiteur: v(3) });
  await scan(espace, qrInsta, 35, { visiteur: v(4) });
  await scan(espace, qrInsta, 40, { visiteur: v(5) });
  await scan(espace, qrInsta, 200, { visiteur: v(6) });
  await scan(espaceBob, (await valeur(bob, 'select enregistrer_qr_code($1, $2::jsonb)', [espaceBob, json({ nom: 'Bob', type: 'lien', url: 'https://bob.test' })])), 0);
  await scan(classique, qrClassique, 1, { pays: 'CG', source: 'direct' });
});

afterAll(async () => {
  await db?.close();
});

describe('Free', () => {
  test('30 derniers jours : total, visiteurs uniques, période d’avant, jours, heures, appareils', async () => {
    const s = await stats(awa, espace);
    expect(s.avancees).toBe(false);
    expect(s.periode).toMatchObject({ jours: 30, limitee: false, max_jours: 30 });
    expect(s.total).toBe(4);
    expect(s.uniques).toBe(3);
    expect(s.precedent.total).toBe(2);
    expect(s.jours).toHaveLength(30);
    expect(s.jours.at(-1)).toMatchObject({ scans: 3, uniques: 2 });
    expect(s.heures.find((h) => h.heure === 12).scans).toBe(4);
    expect(s.semaine).toHaveLength(7);
    expect(s.appareils).toMatchObject({ mobile: 3, ordinateur: 1 });
    expect(s.codes.map((c) => [c.nom, c.scans])).toEqual([['Avis Google', 2], ['Instagram', 2]]);
  });

  test('pas de pays, villes, sources ni campagnes ; une période plus longue est ramenée à 30 jours', async () => {
    const s = await stats(awa, espace, { debut: jourAvant(300) });
    expect(s.pays).toBeNull();
    expect(s.villes).toBeNull();
    expect(s.sources).toBeNull();
    expect(s.campagnes).toBeNull();
    expect(s.periode).toMatchObject({ limitee: true, jours: 30 });
    expect(s.total).toBe(4);
  });

  test('historique des scans réservé à Premium', async () => {
    await expect(valeur(awa, 'select qrpoint_historique_scans($1, $2::jsonb)', [espace, '{}'])).rejects.toThrow(/Premium/);
  });
});

describe('Premium', () => {
  beforeAll(async () => {
    await valeur(sa, 'select qrpoint_admin_definir_offre($1, $2, $3::date)', [espace, 'premium', plusTard()]);
    campagne = await valeur(awa, 'select qr_enregistrer_campagne($1, $2::jsonb)', [espace, json({ nom: 'Flyers' })]);
    await comme(awa, 'select qr_ranger($1, $2, null, true)', [qrInsta, campagne]);
  });

  test('pays, villes, sources et campagnes', async () => {
    const s = await stats(awa, espace);
    expect(s.avancees).toBe(true);
    expect(s.pays).toEqual([{ pays: 'CG', scans: 2 }, { pays: '??', scans: 1 }, { pays: 'FR', scans: 1 }]);
    expect(s.villes[0]).toEqual({ ville: 'Brazzaville', pays: 'CG', scans: 2 });
    expect(s.sources.find((x) => x.source === 'whatsapp').scans).toBe(2);
    expect(s.campagnes).toEqual([expect.objectContaining({ nom: 'Flyers', qr_codes: 1, scans: 2, uniques: 1, precedent: 2 })]);
  });

  test('jusqu’à 366 jours, filtre par QR code et par campagne', async () => {
    const an = await stats(awa, espace, { debut: jourAvant(365) });
    expect(an.periode).toMatchObject({ jours: 366, limitee: false, max_jours: 366 });
    expect(an.total).toBe(7);
    expect((await stats(awa, espace, { jours: 7 })).periode).toMatchObject({ jours: 7, fin: jourAvant(0) });
    expect((await stats(awa, espace, { qr_code_id: qrAvis })).total).toBe(2);
    expect((await stats(awa, espace, { campagne_id: campagne, debut: jourAvant(365) })).total).toBe(5);
  });

  test('historique : plus récent d’abord, sans identifiant de visiteur, limite respectée', async () => {
    const h = await valeur(awa, 'select qrpoint_historique_scans($1, $2::jsonb)', [espace, json({ debut: jourAvant(60) })]);
    expect(h.scans).toHaveLength(6);
    expect(h.scans[0]).toMatchObject({ type: expect.any(String), appareil: expect.any(String) });
    expect(Object.keys(h.scans[0])).not.toContain('visiteur');
    expect(h.scans.map((x) => x.moment)).toEqual([...h.scans.map((x) => x.moment)].sort().reverse());
    const deux = await valeur(awa, 'select qrpoint_historique_scans($1, $2::jsonb)', [espace, json({ debut: jourAvant(60), limite: 2 })]);
    expect(deux.scans).toHaveLength(2);
  });
});

describe('Sécurité et clients existants', () => {
  test('un autre compte ou un visiteur ne lit rien', async () => {
    await expect(stats(bob, espace)).rejects.toThrow(REFUS);
    await expect(valeur(bob, 'select qrpoint_historique_scans($1, $2::jsonb)', [espace, '{}'])).rejects.toThrow(REFUS);
    await expect(commeRole(db, 'anon', null, (tx) => tx.query('select qrpoint_statistiques($1)', [espace]))).rejects.toThrow(REFUS);
    expect((await stats(bob, espaceBob)).total).toBe(1);
  });

  test('offre Agence Elite : tout est permis avec le droit QR', async () => {
    const s = await stats(gerantClassique, classique);
    expect(s.avancees).toBe(true);
    expect(s.total).toBe(1);
    expect(s.pays).toEqual([{ pays: 'CG', scans: 1 }]);
    const h = await valeur(gerantClassique, 'select qrpoint_historique_scans($1, $2::jsonb)', [classique, '{}']);
    expect(h.scans).toHaveLength(1);
  });

  test('dates incorrectes refusées proprement', async () => {
    await expect(stats(awa, espace, { debut: 'pas une date' })).rejects.toThrow(/Dates incorrectes/);
    await expect(stats(awa, espace, { qr_code_id: 'abc' })).rejects.toThrow(/Filtre incorrect/);
  });
});
