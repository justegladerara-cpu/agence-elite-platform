import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point, sprint 5 (migration 20261201000400) : page vitrine de l'établissement, adresse #/p/<adresse>.
let db;
let awa;
let bob;
let espace;
let espaceBob;
let qrLien;
let qrWifi;
let qrBob;
const json = (v) => JSON.stringify(v);
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const enregistrer = (user, etab, p) => valeur(user, 'select enregistrer_vitrine_qrpoint($1, $2::jsonb)', [etab, json(p)]);
const publique = async (adresse) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query('select vitrine_qrpoint($1)', [adresse])).rows))[0])[0];

beforeAll(async () => {
  db = await creerBase();
  const sa = (await db.query("insert into auth.users(email) values('sa@vitrine.test') returning id")).rows[0].id;
  awa = (await db.query("insert into auth.users(email) values('awa@vitrine.test') returning id")).rows[0].id;
  bob = (await db.query("insert into auth.users(email) values('bob@vitrine.test') returning id")).rows[0].id;
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $3), ($2, 'Bob', $3)", [awa, bob, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  espaceBob = (await valeur(bob, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Bob' })])).etablissement_id;
  qrLien = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Instagram', type: 'lien', url: 'https://instagram.test/awa' })]);
  qrWifi = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Wi-Fi', type: 'wifi', contenu: { reseau: 'Awa', securite: 'WPA', cle: 'secret123' } })]);
  qrBob = await valeur(bob, 'select enregistrer_qr_code($1, $2::jsonb)', [espaceBob, json({ nom: 'Bob', type: 'lien', url: 'https://bob.test' })]);
});
afterAll(async () => {
  await db?.close();
});

describe('Page vitrine', () => {
  test('éteinte par défaut : introuvable pour le public', async () => {
    expect(await enregistrer(awa, espace, { adresse: 'Chez-Awa', titre: 'Chez Awa' })).toBe('chez-awa');
    await expect(publique('chez-awa')).rejects.toThrow(/introuvable/);
  });

  test('allumée : présentation, contacts, liens, QR choisis (jamais le Wi-Fi ni le QR d’un autre)', async () => {
    await enregistrer(awa, espace, {
      adresse: 'chez-awa', actif: true, titre: 'Chez Awa', description: 'Le meilleur poulet braisé', whatsapp: '+242 06 111 22 33',
      horaires: 'Tous les jours, 11 h – 23 h', liens: [{ libelle: 'Instagram', url: 'https://instagram.test/awa' }, { libelle: '', url: '' }],
      qr_visibles: [qrLien, qrWifi, qrBob],
    });
    const v = await publique('CHEZ-AWA');
    expect(v).toMatchObject({ titre: 'Chez Awa', whatsapp: '242061112233', signature: true, liens: [{ libelle: 'Instagram', url: 'https://instagram.test/awa' }] });
    expect(v.qr.map((q) => q.nom)).toEqual(['Instagram']);
    expect(JSON.stringify(v)).not.toContain('secret123');
  });

  test('adresse : format, mots réservés, déjà prise', async () => {
    await expect(enregistrer(bob, espaceBob, { adresse: 'ab' })).rejects.toThrow(/3 à 40/);
    await expect(enregistrer(bob, espaceBob, { adresse: 'café' })).rejects.toThrow(/3 à 40/);
    await expect(enregistrer(bob, espaceBob, { adresse: 'admin' })).rejects.toThrow(/réservée/);
    await expect(enregistrer(bob, espaceBob, { adresse: 'chez-awa' })).rejects.toThrow(/déjà prise/);
    expect(await enregistrer(bob, espaceBob, { adresse: 'chez-bob' })).toBe('chez-bob');
  });

  test('liens et numéros vérifiés', async () => {
    await expect(enregistrer(awa, espace, { adresse: 'chez-awa', liens: [{ libelle: 'Site', url: 'javascript:alert(1)' }] })).rejects.toThrow(/https/);
    await expect(enregistrer(awa, espace, { adresse: 'chez-awa', whatsapp: '12' })).rejects.toThrow(/WhatsApp/);
    await expect(enregistrer(awa, espace, { adresse: 'chez-awa', email: 'pas-un-mail' })).rejects.toThrow(/E-mail/);
  });

  test('un autre compte ne peut ni écrire ni lire la vitrine d’Awa ; pas d’écriture directe', async () => {
    await expect(enregistrer(bob, espace, { adresse: 'pirate' })).rejects.toThrow(/Permission|refus/i);
    expect(await comme(bob, 'select * from qrpoint_vitrines where etablissement_id = $1', [espace])).toEqual([]);
    await expect(comme(awa, "update qrpoint_vitrines set actif = true")).rejects.toThrow(/permission denied/);
  });
});
