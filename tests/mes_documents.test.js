import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';
import { cheminDocument, controlerFichier, libelleType, voitMesDocuments } from '../src/modules/etablissement/mesDocuments.js';

// « Mes documents » : le super admin ajoute / remplace / retire ; patron et gérant lisent ; la caisse ne voit rien ;
// un autre client ne voit jamais les documents d'un autre établissement.
let db;
let sa;
let patron;
let gerant;
let caissiere;
let autreGerant;
let etab;
let autreEtab;
let doc;

const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const json = (v) => JSON.stringify(v);
// Simule l'envoi d'un fichier dans le coffre (fait en ligne par Supabase Storage).
const deposer = (chemin) => db.query("insert into storage.objects(bucket_id, name) values('documents-clients', $1)", [chemin]);
const chemin = (e, n) => `${e}/${String(n).padStart(32, 'a')}.pdf`;
const infos = (c, extra = {}) => ({ type: 'facture', titre: 'Facture décembre', date_document: '2026-12-01', chemin: c, nom_fichier: 'facture.pdf', type_mime: 'application/pdf', taille: 12345, ...extra });

beforeAll(async () => {
  db = await creerBase();
  await db.exec('grant select, insert, delete on storage.objects to authenticated');
  sa = await utilisateur('sa@docs.test');
  patron = await utilisateur('patron@docs.test');
  gerant = await utilisateur('gerant@docs.test');
  caissiere = await utilisateur('caisse@docs.test');
  autreGerant = await utilisateur('autre@docs.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  const c1 = await valeur(sa, "select creer_client('Lounge fictif')");
  const c2 = await valeur(sa, "select creer_client('Autre fictif')");
  etab = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Lounge fictif')", [c1]);
  autreEtab = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Autre fictif')", [c2]);
  await db.query("insert into client_membres(client_id, user_id, role) values($1, $2, 'dirigeant')", [c1, patron]);
  await db.query(
    "insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant'), ($1, $3, 'employe'), ($4, $5, 'gerant')",
    [etab, gerant, caissiere, autreEtab, autreGerant],
  );
});

afterAll(async () => db.close());

describe('mes documents : base', () => {
  test('le super admin ajoute un document déjà déposé dans le coffre', async () => {
    await deposer(chemin(etab, 1));
    doc = await valeur(sa, 'select ajouter_document_client($1, $2::jsonb)', [etab, json(infos(chemin(etab, 1)))]);
    const d = (await db.query('select * from documents_client where id = $1', [doc])).rows[0];
    expect(d).toMatchObject({ type: 'facture', titre: 'Facture décembre', nom_fichier: 'facture.pdf', ajoute_par: sa });
  });

  test('refus : fichier absent du coffre, mauvais dossier, pas super admin', async () => {
    await expect(valeur(sa, 'select ajouter_document_client($1, $2::jsonb)', [etab, json(infos(chemin(etab, 2)))])).rejects.toThrow(/pas été reçu/);
    await deposer(chemin(autreEtab, 3));
    await expect(valeur(sa, 'select ajouter_document_client($1, $2::jsonb)', [etab, json(infos(chemin(autreEtab, 3)))])).rejects.toThrow(/mal rangé/);
    await deposer(chemin(etab, 4));
    for (const u of [patron, gerant, caissiere]) {
      await expect(valeur(u, 'select ajouter_document_client($1, $2::jsonb)', [etab, json(infos(chemin(etab, 4)))])).rejects.toThrow(/super admin/);
      await expect(valeur(u, 'select supprimer_document_client($1)', [doc])).rejects.toThrow(/super admin/);
      await expect(valeur(u, 'select modifier_document_client($1, $2::jsonb)', [doc, json({ titre: 'X' })])).rejects.toThrow(/super admin/);
    }
    await expect(comme(gerant, "update documents_client set titre = 'X'")).rejects.toThrow();
    await expect(comme(gerant, 'delete from documents_client')).rejects.toThrow();
  });

  test('lecture : patron et gérant oui, caissière et autre client non', async () => {
    expect(await comme(patron, 'select id from documents_client')).toHaveLength(1);
    expect(await comme(gerant, 'select id from documents_client')).toHaveLength(1);
    expect(await comme(caissiere, 'select id from documents_client')).toHaveLength(0);
    expect(await comme(autreGerant, 'select id from documents_client')).toHaveLength(0);
    // Même règle pour les fichiers du coffre.
    expect(await comme(gerant, "select name from storage.objects where bucket_id = 'documents-clients'")).toHaveLength(2);
    expect(await comme(caissiere, "select name from storage.objects where bucket_id = 'documents-clients'")).toHaveLength(0);
    expect((await comme(autreGerant, "select name from storage.objects where bucket_id = 'documents-clients'")).map((o) => o.name)).toEqual([chemin(autreEtab, 3)]);
  });

  test('coffre : seul le super admin dépose, dans le dossier d’un établissement', async () => {
    await expect(comme(gerant, "insert into storage.objects(bucket_id, name) values('documents-clients', $1)", [chemin(etab, 5)])).rejects.toThrow();
    await comme(sa, "insert into storage.objects(bucket_id, name) values('documents-clients', $1)", [chemin(etab, 6)]);
    await expect(comme(sa, "insert into storage.objects(bucket_id, name) values('documents-clients', 'pas-un-dossier/abcdefghij.pdf')")).rejects.toThrow();
    await expect(comme(sa, "insert into storage.objects(bucket_id, name) values('documents-clients', $1)", [`${etab}/abcdefghijkl.exe`])).rejects.toThrow();
  });

  test('remplacer le fichier renvoie l’ancien chemin ; supprimer renvoie le chemin', async () => {
    const ancien = await valeur(sa, 'select modifier_document_client($1, $2::jsonb)', [doc, json({ titre: 'Reçu', type: 'recu', chemin: chemin(etab, 6), nom_fichier: 'recu.pdf', taille: 999 })]);
    expect(ancien).toBe(chemin(etab, 1));
    const d = (await db.query('select * from documents_client where id = $1', [doc])).rows[0];
    expect(d).toMatchObject({ titre: 'Reçu', type: 'recu', chemin: chemin(etab, 6), nom_fichier: 'recu.pdf' });
    expect(await valeur(sa, 'select modifier_document_client($1, $2::jsonb)', [doc, json({ titre: 'Reçu 2' })])).toBeNull();
    expect(await valeur(sa, 'select supprimer_document_client($1)', [doc])).toBe(chemin(etab, 6));
    expect(await comme(gerant, 'select id from documents_client')).toHaveLength(0);
  });

  test('rien n’est chargé d’avance', async () => {
    expect((await db.query('select count(*)::int n from documents_client')).rows[0].n).toBe(0);
  });
});

describe('mes documents : écran', () => {
  test('qui voit l’écran', () => {
    expect(voitMesDocuments({ roleEditeur: 'super_admin', etablissement: { role: 'support' } })).toBe(true);
    expect(voitMesDocuments({ etablissement: { role: 'gerant' } })).toBe(true);
    expect(voitMesDocuments({ etablissement: { role: 'dirigeant' } })).toBe(true);
    expect(voitMesDocuments({ etablissement: { role: 'employe' } })).toBe(false);
    expect(voitMesDocuments({ roleEditeur: 'admin', etablissement: { role: 'support' } })).toBe(false);
  });

  test('fichiers acceptés et chemin rangé par établissement', () => {
    expect(controlerFichier({ type: 'application/pdf', size: 1000 })).toBe('');
    expect(controlerFichier({ type: 'application/zip', size: 1000 })).toMatch(/PDF/);
    expect(controlerFichier({ type: 'application/pdf', size: 30 * 1024 * 1024 })).toMatch(/20 Mo/);
    const c = cheminDocument('11111111-2222-3333-4444-555555555555', { type: 'application/pdf' }, () => 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');
    expect(c).toBe('11111111-2222-3333-4444-555555555555/aaaaaaaabbbbccccddddeeeeeeeeeeee.pdf');
    expect(c).toMatch(/^[0-9a-f-]{36}\/[A-Za-z0-9_-]{8,80}\.(pdf|png|jpg|jpeg)$/);
    expect(libelleType('recu')).toBe('Reçu');
  });
});
