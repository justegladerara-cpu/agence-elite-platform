import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point, sprint 7 (migration 20261201000600) : carte de fidélité à tampons, Premium, donnée par l'équipe.
let db;
let sa;
let awa;
let bob;
let espace;
let carte;
const json = (v) => JSON.stringify(v);
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const tamponner = (user, p) => valeur(user, 'select qrpoint_tamponner($1, $2::jsonb)', [espace, json(p)]);
const publique = async (jeton) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query('select carte_fidelite_qrpoint($1)', [jeton])).rows))[0])[0];
const plusTard = () => new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);

beforeAll(async () => {
  db = await creerBase();
  // Offre unique (migration 20261202000100) : tout est permis à QR Point. Le verrou par fonction reste dans la base
  // (au cas où une fonction serait un jour réservée) : on le vérifie ici en réservant de nouveau les fonctions.
  await db.query("update qrpoint_fonctions set plan_min = 'premium'");
  sa = (await db.query("insert into auth.users(email) values('sa@fid.test') returning id")).rows[0].id;
  awa = (await db.query("insert into auth.users(email) values('awa@fid.test') returning id")).rows[0].id;
  bob = (await db.query("insert into auth.users(email) values('bob@fid.test') returning id")).rows[0].id;
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $3), ($2, 'Bob', $3)", [awa, bob, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  await valeur(bob, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Bob' })]);
});
afterAll(async () => {
  await db?.close();
});

describe('Carte de fidélité', () => {
  test('Free : réservée à Premium', async () => {
    await expect(valeur(awa, 'select qrpoint_regler_fidelite($1, $2::jsonb)', [espace, json({ tampons_requis: 5, recompense: 'Un jus offert' })])).rejects.toThrow(/Premium/);
  });

  test('Premium : réglage, puis tampons ; premier tampon = carte créée', async () => {
    await valeur(sa, 'select qrpoint_admin_definir_offre($1, $2, $3::date)', [espace, 'premium', plusTard()]);
    await expect(tamponner(awa, { telephone: '+242 06 111 22 33', nom: 'Mireille' })).rejects.toThrow(/Réglez d.abord/);
    await valeur(awa, 'select qrpoint_regler_fidelite($1, $2::jsonb)', [espace, json({ tampons_requis: 3, recompense: 'Un jus offert' })]);
    await expect(tamponner(awa, { telephone: '+242 06 111 22 33' })).rejects.toThrow(/prénom/);
    carte = await tamponner(awa, { telephone: '+242 06 111 22 33', nom: 'Mireille Koumba' });
    expect(carte).toMatchObject({ tampons: 1, requis: 3, prete: false, telephone: '242061112233' });
    expect(carte.jeton).toMatch(/^[a-f0-9]{24}$/);
  });

  test('pas deux tampons en moins d’une heure, sauf si on force', async () => {
    await expect(tamponner(awa, { telephone: '242061112233' })).rejects.toThrow(/moins d.une heure/);
    await tamponner(awa, { telephone: '242061112233', forcer: true });
    const c = await tamponner(awa, { telephone: '242061112233', forcer: true });
    expect(c).toMatchObject({ tampons: 3, prete: true });
  });

  test('récompense : retire les tampons, compte la récompense, journal gardé', async () => {
    const r = await valeur(awa, 'select qrpoint_donner_recompense($1)', [carte.id]);
    expect(r).toMatchObject({ tampons: 0, recompenses: 1 });
    await expect(valeur(awa, 'select qrpoint_donner_recompense($1)', [carte.id])).rejects.toThrow(/Pas encore assez/);
    const journal = await comme(awa, 'select sorte, nombre from qrpoint_cartes_journal where carte_id = $1 order by le', [carte.id]);
    expect(journal.map((j) => `${j.sorte}:${j.nombre}`)).toEqual(['tampon:1', 'tampon:1', 'tampon:1', 'recompense:-3']);
  });

  test('page du client : prénom et tampons, jamais le numéro', async () => {
    const p = await publique(carte.jeton);
    expect(p).toMatchObject({ prenom: 'Mireille', tampons: 0, recompenses: 1, requis: 3, recompense: 'Un jus offert', etablissement: 'Chez Awa' });
    expect(JSON.stringify(p)).not.toContain('242061112233');
    await expect(publique('0'.repeat(24))).rejects.toThrow(/introuvable/);
  });

  test('un autre compte ne voit ni ne tamponne ; aucune écriture directe', async () => {
    await expect(tamponner(bob, { telephone: '242069999999', nom: 'X' })).rejects.toThrow(/Permission|refus|Premium/i);
    await expect(valeur(bob, 'select qrpoint_donner_recompense($1)', [carte.id])).rejects.toThrow(/Permission|refus|Premium/i);
    expect(await comme(bob, 'select * from qrpoint_cartes')).toEqual([]);
    await expect(comme(awa, 'update qrpoint_cartes set tampons = 99')).rejects.toThrow(/permission denied/);
  });
});
