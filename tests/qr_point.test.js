import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point (migration 20261130000100) : une personne crée seule son espace gratuit, puis gère ses QR codes, voit ses
// statistiques et ses avis ; elle ne voit jamais les données d'un autre établissement.
let db;
let awa;
let autre;
let espace;

const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const anonyme = async (sql, params = []) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query(sql, params)).rows))[0])[0];
const json = (v) => JSON.stringify(v);
const creer = (user, p) => valeur(user, 'select qrpoint_creer_espace($1::jsonb)', [json(p)]);

beforeAll(async () => {
  db = await creerBase();
  awa = await utilisateur('awa@qrpoint.test');
  autre = await utilisateur('autre@qrpoint.test');
  espace = (await creer(awa, { nom: 'Chez Awa', ville: 'Brazzaville', activite: 'Restaurant' })).etablissement_id;
});

afterAll(async () => {
  await db?.close();
});

describe('QR Point', () => {
  test('création libre : établissement QR Point, gérant, licence gratuite', async () => {
    const e = (await db.query('select solution_id, nom, ville from etablissements where id = $1', [espace])).rows[0];
    expect(e).toMatchObject({ solution_id: 'qrpoint', nom: 'Chez Awa', ville: 'Brazzaville' });
    const l = (await db.query('select offre_id, formule, montant, echeance from licences where etablissement_id = $1', [espace])).rows[0];
    expect(l).toMatchObject({ offre_id: 'qrpoint-gratuit', formule: 'acquisition', echeance: null });
    expect(Number(l.montant)).toBe(0);
    expect(await valeur(awa, "select a_permission($1, 'caisse.menu_qr')", [espace])).toBe(true);
    expect(await valeur(awa, "select a_permission($1, 'cloture.cloturer')", [espace])).toBe(true);
    expect(await valeur(awa, 'select etablissement_autorise_ecriture($1)', [espace])).toBe(true);
  });

  test('QR code, scan, statistiques et avis fonctionnent dans l’espace QR Point', async () => {
    await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Menu Chez Awa', type: 'lien', url: 'https://chezawa.test/menu' })]);
    const jeton = (await db.query('select jeton from qr_codes where etablissement_id = $1', [espace])).rows[0].jeton;
    await anonyme('select ouvrir_qr_code($1, $2, $3)', [jeton, 'mobile', 'v1']);
    const stats = await valeur(awa, 'select statistiques_qr($1)', [espace]);
    expect(stats.aujourdhui).toBe(1);
    expect(stats.appareils.mobile).toBe(1);
    await anonyme('select laisser_suggestion($1, $2::jsonb)', [jeton, json({ note: 5, sujets: ['Accueil'], message: 'Très bien' })]);
    const avis = await comme(awa, 'select note from suggestions_clients where etablissement_id = $1', [espace]);
    expect(avis).toEqual([{ note: 5 }]);
  });

  test('isolation : une autre personne ne voit rien', async () => {
    expect(await comme(autre, 'select id from qr_codes where etablissement_id = $1', [espace])).toEqual([]);
    expect(await comme(autre, 'select id from suggestions_clients where etablissement_id = $1', [espace])).toEqual([]);
    await expect(valeur(autre, 'select statistiques_qr($1)', [espace])).rejects.toThrow(/Permission|refus/i);
  });

  test('règles : nom obligatoire, connexion obligatoire, 3 espaces au plus', async () => {
    await expect(creer(autre, { nom: ' ' })).rejects.toThrow(/nom/);
    await expect(anonyme('select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Robot' })])).rejects.toThrow(/permission denied/);
    await creer(awa, { nom: 'Chez Awa 2' });
    await creer(awa, { nom: 'Chez Awa 3' });
    await expect(creer(awa, { nom: 'Chez Awa 4' })).rejects.toThrow(/3 établissements/);
  });
});
