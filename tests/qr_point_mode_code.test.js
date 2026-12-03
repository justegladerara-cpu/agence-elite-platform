import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';
import { refusCode } from '../src/qrpoint/codePage.js';

// QR Point, sprint 4 (migration 20261201000300) : mode code. JavaScript refusé par la base, Premium seulement sur
// QR Point, section ajoutée à la page publique sans changer les pages sans code.
let db;
let sa;
let awa;
let bob;
let espace;
let qr;
let jeton;
const json = (v) => JSON.stringify(v);
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const plusTard = () => new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10);
const code = (user, p) => valeur(user, 'select enregistrer_code_page_qr($1, $2::jsonb)', [qr, json(p)]);
const publique = async () => (await commeRole(db, 'anon', null, async (tx) => (await tx.query('select ouvrir_qr_code($1) r', [jeton])).rows))[0].r;

const DANGEREUX = [
  ['<script>alert(1)</script>', ''],
  ['<img src="x.png" onerror="alert(1)">', ''],
  ['<a href="javascript:alert(1)">x</a>', ''],
  ['<img/onerror=alert(1) src=x>', ''],
  ['<img src="x"\nonload=alert(1)>', ''],
  ['<a href="JaVaScRiPt :alert(1)">x</a>', ''],
  ['<iframe src="https://x.test"></iframe>', ''],
  ['<form action="https://x.test"><input></form>', ''],
  ['<meta http-equiv="refresh" content="0;url=https://x.test">', ''],
  ['<link rel="stylesheet" href="https://x.test/a.css">', ''],
  ['<p>ok</p>', '@import url(https://x.test/a.css);'],
  ['<p>ok</p>', 'p { width: expression(alert(1)); }'],
  ['<p>ok</p>', '</style><script>alert(1)</script>'],
];

beforeAll(async () => {
  db = await creerBase();
  // Offre unique (migration 20261202000100) : tout est permis à QR Point. Le verrou par fonction reste dans la base
  // (au cas où une fonction serait un jour réservée) : on le vérifie ici en réservant de nouveau les fonctions.
  await db.query("update qrpoint_fonctions set plan_min = 'premium'");
  sa = (await db.query("insert into auth.users(email) values('sa@code.test') returning id")).rows[0].id;
  awa = (await db.query("insert into auth.users(email) values('awa@code.test') returning id")).rows[0].id;
  bob = (await db.query("insert into auth.users(email) values('bob@code.test') returning id")).rows[0].id;
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $3), ($2, 'Bob', $3)", [awa, bob, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Awa' })])).etablissement_id;
  await valeur(bob, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Chez Bob' })]);
  qr = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Page', type: 'lien', url: 'https://awa.test' })]);
  jeton = (await db.query('select jeton from qr_codes where id = $1', [qr])).rows[0].jeton;
});
afterAll(async () => {
  await db?.close();
});

describe('Mode code', () => {
  test('il faut d’abord une page enregistrée', async () => {
    await expect(code(awa, { html: '<p>Bonjour</p>' })).rejects.toThrow(/Enregistrez d.abord la page/);
    await valeur(awa, 'select enregistrer_page_qr($1, $2::jsonb)', [qr, json({ active: true, blocs: [{ type: 'entete', titre: 'Chez Awa' }] })]);
  });

  test('Free : refusé (Premium)', async () => {
    await expect(code(awa, { html: '<p>Bonjour</p>', actif: true })).rejects.toThrow(/Premium/);
  });

  test('Premium : JavaScript et balises dangereuses refusés par la base, comme à l’écran', async () => {
    await valeur(sa, 'select qrpoint_admin_definir_offre($1, $2, $3::date)', [espace, 'premium', plusTard()]);
    for (const [html, css] of DANGEREUX) {
      expect(refusCode(html, css)).toBeTruthy();
      await expect(code(awa, { html, css, actif: true })).rejects.toThrow(/interdit|JavaScript|sans la balise/);
    }
    expect(refusCode('<h2 class="x">Promo</h2><a href="https://wa.me/1">Go</a>', 'h2 { color: red; }')).toBeNull();
    expect(refusCode('<p>Ouvert de 8 h à 22 h, onze = 11 tables</p>')).toBeNull();
    await code(awa, { html: '<p>Ouvert de 8 h à 22 h, onze = 11 tables</p>', actif: false });
  });

  test('section allumée : ajoutée à la page publique ; éteinte : la page reste comme avant', async () => {
    const avant = await publique();
    expect(avant.page.code).toBeUndefined();
    await code(awa, { html: '<h2>Promo</h2>', css: 'h2 { color: #5a17d0; }', actif: true });
    expect((await publique()).page).toMatchObject({ blocs: avant.page.blocs, code: { html: '<h2>Promo</h2>', css: 'h2 { color: #5a17d0; }' } });
    await code(awa, { html: '<h2>Promo</h2>', actif: false });
    expect((await publique()).page.code).toBeUndefined();
    await expect(code(awa, { html: '  ', actif: true })).rejects.toThrow(/Écrivez du HTML/);
  });

  test('fin du Premium : la section disparaît de la page publique, la page reste', async () => {
    await code(awa, { html: '<h2>Promo</h2>', actif: true });
    await db.query('update qrpoint_abonnements set debut = current_date - 40, fin = current_date - 1 where etablissement_id = $1', [espace]);
    const r = await publique();
    expect(r.page.blocs).toHaveLength(1);
    expect(r.page.code).toBeUndefined();
  });

  test('un autre compte ne peut ni lire ni écrire ; aucune écriture directe', async () => {
    await expect(code(bob, { html: '<p>x</p>' })).rejects.toThrow(/Permission|refus/i);
    expect(await comme(bob, 'select * from pages_qr_code')).toEqual([]);
    await expect(comme(awa, 'update pages_qr_code set html = $1', ['<script>x</script>'])).rejects.toThrow(/permission denied/);
    await expect(commeRole(db, 'anon', null, (tx) => tx.query('select * from pages_qr_code'))).rejects.toThrow(/permission denied/);
  });
});
