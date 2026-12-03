import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point : inscription des commerces sans compte (migration 20261202000200), dépôt du menu, suivi admin, paiements.
let db;
let sa;
let awa;

const json = (v) => JSON.stringify(v);
const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const anonyme = async (sql, params = []) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query(sql, params)).rows))[0])[0];
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(400)}`;
const PDF = `data:application/pdf;base64,${'JVBERi0x'.repeat(20)}`;
const fiche = (telephone = '+242 06 000 00 01') => ({ etablissement: 'Démo Maquis Test', metier: 'restaurant', ville: 'Pointe-Noire', nom: 'Démo Gérant', telephone });

beforeAll(async () => {
  db = await creerBase();
  sa = await utilisateur('sa@inscription.test');
  awa = await utilisateur('awa@inscription.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
}, 60000);

afterAll(async () => {
  await db?.close();
});

describe('Inscription sans compte', () => {
  test('fiche → numéro de dossier, dépôt de photos et PDF, liste admin sans contenu', async () => {
    const r = await anonyme('select qrpoint_inscrire($1::jsonb)', [json({ ...fiche(), message: 'Menu en pièce jointe' })]);
    expect(r.numero).toMatch(/^QP-[0-9A-F]{6}$/);
    expect(r.jeton).toMatch(/^[a-f0-9]{32}$/);
    await anonyme('select qrpoint_inscription_fichier($1, $2::jsonb)', [r.jeton, json({ sorte: 'menu', nom: 'menu.pdf', contenu: PDF })]);
    await anonyme('select qrpoint_inscription_fichier($1, $2::jsonb)', [r.jeton, json({ sorte: 'logo', nom: 'logo.jpg', contenu: PHOTO })]);
    const liste = await valeur(sa, 'select qrpoint_admin_inscriptions(null)');
    const d = liste.find((x) => x.numero === r.numero);
    expect(d).toMatchObject({ etablissement: 'Démo Maquis Test', statut: 'recue', telephone: '+242 06 000 00 01' });
    expect(d.jeton_depot).toBeUndefined();
    expect(d.fichiers.map((f) => f.sorte)).toEqual(['menu', 'logo']);
    expect(d.fichiers[0].contenu).toBeUndefined();
    const fichier = await valeur(sa, 'select qrpoint_admin_inscription_fichier($1)', [d.fichiers[0].id]);
    expect(fichier).toMatchObject({ nom: 'menu.pdf', type_mime: 'application/pdf', contenu: PDF });
  });

  test('contrôles : champs, type de fichier, jeton, robots, anti-abus', async () => {
    await expect(anonyme('select qrpoint_inscrire($1::jsonb)', [json({ ...fiche(), etablissement: '' })])).rejects.toThrow(/nom de votre commerce/);
    await expect(anonyme('select qrpoint_inscrire($1::jsonb)', [json({ ...fiche(), telephone: '12' })])).rejects.toThrow(/WhatsApp/);
    await expect(anonyme('select qrpoint_inscrire($1::jsonb)', [json({ ...fiche(), site: 'robot' })])).rejects.toThrow(/invalide/);
    const r = await anonyme('select qrpoint_inscrire($1::jsonb)', [json(fiche('+242 06 000 00 02'))]);
    await expect(anonyme('select qrpoint_inscription_fichier($1, $2::jsonb)', [r.jeton, json({ sorte: 'menu', contenu: 'data:text/html;base64,PGI+' })])).rejects.toThrow(/photo|PDF/);
    await expect(anonyme('select qrpoint_inscription_fichier($1, $2::jsonb)', ['0'.repeat(32), json({ sorte: 'menu', contenu: PHOTO })])).rejects.toThrow(/Dépôt fermé/);
    await anonyme('select qrpoint_inscrire($1::jsonb)', [json(fiche('+242 06 000 00 02'))]);
    await anonyme('select qrpoint_inscrire($1::jsonb)', [json(fiche('+242 06 000 00 02'))]);
    await expect(anonyme('select qrpoint_inscrire($1::jsonb)', [json(fiche('+242 06 000 00 02'))])).rejects.toThrow(/déjà reçu/);
  });

  test('personne d’autre que le super admin ne lit les dossiers', async () => {
    await expect(anonyme('select count(*) from qrpoint_inscriptions')).rejects.toThrow(/permission/);
    await expect(valeur(awa, 'select count(*) from qrpoint_inscription_fichiers')).rejects.toThrow(/permission/);
    await expect(valeur(awa, 'select qrpoint_admin_inscriptions(null)')).rejects.toThrow();
    await expect(anonyme('select qrpoint_admin_paiements()')).rejects.toThrow();
  });

  test('statut changé par l’admin ferme le dépôt', async () => {
    const r = await anonyme('select qrpoint_inscrire($1::jsonb)', [json(fiche('+242 06 000 00 03'))]);
    const id = (await db.query('select id from qrpoint_inscriptions where numero = $1', [r.numero])).rows[0].id;
    await comme(sa, 'select qrpoint_admin_statut_inscription($1, $2, $3)', [id, 'preparation', 'Menu reçu, page en cours']);
    expect((await db.query('select statut, note_admin from qrpoint_inscriptions where id = $1', [id])).rows[0]).toEqual({ statut: 'preparation', note_admin: 'Menu reçu, page en cours' });
    await expect(anonyme('select qrpoint_inscription_fichier($1, $2::jsonb)', [r.jeton, json({ sorte: 'photo', contenu: PHOTO })])).rejects.toThrow(/Dépôt fermé/);
    await expect(comme(sa, 'select qrpoint_admin_statut_inscription($1, $2, null)', [id, 'n_importe'])).rejects.toThrow(/Statut inconnu/);
  });
});

describe('Paiements et reçus', () => {
  test('paiement lié à une inscription : numéro à la suite, 12 mois, dossier « payée »', async () => {
    const r = await anonyme('select qrpoint_inscrire($1::jsonb)', [json(fiche('+242 06 000 00 04'))]);
    const id = (await db.query('select id from qrpoint_inscriptions where numero = $1', [r.numero])).rows[0].id;
    const p1 = await valeur(sa, 'select qrpoint_admin_enregistrer_paiement($1::jsonb)', [json({ inscription_id: id, montant: 25000, mode: 'mobile_money', reference: 'MM-DEMO-1', paye_le: '2026-12-02' })]);
    expect(p1).toMatchObject({ numero: 'QP-2026-0001', etablissement: 'Démo Maquis Test', contact: 'Démo Gérant', montant: 25000, debut: '2026-12-02', fin: '2027-12-01' });
    expect((await db.query('select statut from qrpoint_inscriptions where id = $1', [id])).rows[0].statut).toBe('payee');
    const p2 = await valeur(sa, 'select qrpoint_admin_enregistrer_paiement($1::jsonb)', [json({ etablissement: 'Démo Bar sans dossier', montant: 25000, mode: 'especes', paye_le: '2026-12-03' })]);
    expect(p2.numero).toBe('QP-2026-0002');
    await comme(sa, 'select qrpoint_admin_annuler_paiement($1, $2)', [p2.id, 'Erreur de saisie']);
    const liste = await valeur(sa, 'select qrpoint_admin_paiements()');
    expect(liste.map((p) => [p.numero, p.annule])).toEqual([['QP-2026-0002', true], ['QP-2026-0001', false]]);
    const p3 = await valeur(sa, 'select qrpoint_admin_enregistrer_paiement($1::jsonb)', [json({ etablissement: 'Démo Bar sans dossier', montant: 25000, mode: 'especes', paye_le: '2026-12-03' })]);
    expect(p3.numero).toBe('QP-2026-0003');
  });

  test('contrôles du paiement', async () => {
    await expect(valeur(sa, 'select qrpoint_admin_enregistrer_paiement($1::jsonb)', [json({ etablissement: 'Démo X', montant: 0, mode: 'especes' })])).rejects.toThrow(/Montant/);
    await expect(valeur(sa, 'select qrpoint_admin_enregistrer_paiement($1::jsonb)', [json({ etablissement: 'Démo X', montant: 25000, mode: 'carte' })])).rejects.toThrow(/mode/);
    await expect(valeur(awa, 'select qrpoint_admin_enregistrer_paiement($1::jsonb)', [json({ etablissement: 'Démo X', montant: 25000, mode: 'especes' })])).rejects.toThrow();
  });
});
