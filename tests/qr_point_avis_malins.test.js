import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point, sprint 6 (migration 20261201000500) : lien vers l'avis Google après l'envoi de l'avis, quelle que soit la note, QR Point seulement.
let db;
let jetonAwa;
let jetonClassique;
const json = (v) => JSON.stringify(v);
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const lien = async (jeton) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query('select qrpoint_lien_avis_google($1)', [jeton])).rows))[0])[0];

beforeAll(async () => {
  db = await creerBase();
  const sa = (await db.query("insert into auth.users(email) values('sa@avis.test') returning id")).rows[0].id;
  const awa = (await db.query("insert into auth.users(email) values('awa@avis.test') returning id")).rows[0].id;
  const gerant = (await db.query("insert into auth.users(email) values('g@avis.test') returning id")).rows[0].id;
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $2)", [awa, sa]);
  const espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  const qr = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Table', type: 'lien', url: 'https://awa.test' })]);
  jetonAwa = (await db.query('select jeton from qr_codes where id = $1', [qr])).rows[0].jeton;
  const client = await valeur(sa, "select creer_client('Classique avis')");
  const classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Boutique')", [client]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerant]);
  const q2 = await valeur(gerant, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Site', type: 'lien', url: 'https://b.test' })]);
  await valeur(gerant, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Avis', type: 'avis', url: 'https://g.page/boutique' })]);
  jetonClassique = (await db.query('select jeton from qr_codes where id = $1', [q2])).rows[0].jeton;
  db.awa = awa;
  db.espace = espace;
});
afterAll(async () => {
  await db?.close();
});

describe('Avis malins', () => {
  test('sans QR « Avis Google » : rien', async () => {
    expect(await lien(jetonAwa)).toBeNull();
  });
  test('avec un QR « Avis Google » actif : son lien', async () => {
    await valeur(db.awa, 'select enregistrer_qr_code($1, $2::jsonb)', [db.espace, json({ nom: 'Avis Google', type: 'avis', url: 'https://g.page/awa' })]);
    expect(await lien(jetonAwa)).toBe('https://g.page/awa');
  });
  test('offre Agence Elite : rien ne change (pas de lien)', async () => {
    expect(await lien(jetonClassique)).toBeNull();
  });
  test('jeton inconnu : rien', async () => {
    expect(await lien('0000')).toBeNull();
  });
});
