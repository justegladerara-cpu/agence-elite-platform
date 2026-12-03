import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// QR Point, version finale (migrations 20261201000150 et 20261202000100) : offre unique, nouveaux blocs de page
// mobile, « votre marque seule » (sans signature) et équipe. Rien ne change pour un établissement classique.
let db;
let sa;
let awa;
let bob;
let gerantClassique;
let espace;
let espaceBob;
let classique;
let qr;
let jeton;
let qrClassique;

const json = (v) => JSON.stringify(v);
const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const anonyme = async (sql, params = []) => Object.values((await commeRole(db, 'anon', null, async (tx) => (await tx.query(sql, params)).rows))[0])[0];
const page = (user, q, blocs) => valeur(user, 'select enregistrer_page_qr($1, $2::jsonb)', [q, json({ active: true, blocs })]);
const blocsEnregistres = async (q) => (await db.query('select blocs from pages_qr where qr_code_id = $1', [q])).rows[0].blocs;
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(400)}`;

beforeAll(async () => {
  db = await creerBase();
  sa = await utilisateur('sa@finale.test');
  awa = await utilisateur('awa@finale.test');
  bob = await utilisateur('bob@finale.test');
  gerantClassique = await utilisateur('gerant@classique-finale.test');
  await db.query("insert into plateforme_admins(user_id, role) values($1, 'super_admin')", [sa]);
  await db.query("insert into qrpoint_comptes(user_id, nom, cree_par) values ($1, 'Awa', $3), ($2, 'Bob', $3)", [awa, bob, sa]);
  espace = (await valeur(awa, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Démo Chez Awa' })])).etablissement_id;
  espaceBob = (await valeur(bob, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Démo Chez Bob' })])).etablissement_id;
  const client = await valeur(sa, "select creer_client('Démo Classique finale')");
  classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Démo Boutique classique')", [client]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerantClassique]);
  qr = await valeur(awa, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Page', type: 'lien', url: 'https://awa.test' })]);
  jeton = (await db.query('select jeton from qr_codes where id = $1', [qr])).rows[0].jeton;
  qrClassique = await valeur(gerantClassique, 'select enregistrer_qr_code($1, $2::jsonb)', [classique, json({ nom: 'Site', type: 'lien', url: 'https://boutique.test' })]);
}, 60000);

afterAll(async () => {
  await db?.close();
});

describe('Offre unique', () => {
  test('aucune fonction « bientôt », tout est permis sans abonnement', async () => {
    expect((await db.query("select count(*)::int n from qrpoint_fonctions where etat <> 'disponible' or plan_min <> 'free'")).rows[0].n).toBe(0);
    for (const f of ['pages.createur', 'marque.blanche', 'equipe', 'stats.avancees', 'fidelite', 'pages.code', 'rapports.pdf']) {
      expect(await valeur(awa, 'select qrpoint_fonction_permise($1, $2)', [espace, f]), f).toBe(true);
    }
    // Isolation inchangée : un autre compte n'a rien sur cet établissement.
    expect(await valeur(bob, 'select qrpoint_fonction_permise($1, $2)', [espace, 'pages.createur'])).toBe(false);
  });
});

describe('Nouveaux blocs de page mobile', () => {
  test('galerie, vidéo, horaires, adresse, questions et coupon : nettoyés et enregistrés', async () => {
    await page(awa, qr, [
      { type: 'entete', titre: 'Démo Chez Awa' },
      { type: 'galerie', titre: ' En images ', photos: [PHOTO, PHOTO] },
      { type: 'video', titre: 'Notre vidéo', lien: ' https://youtu.be/dQw4w9WgXcQ ' },
      { type: 'horaires', titre: 'Horaires', lignes: [{ jour: 'Lundi', heures: '08:00 – 20:00' }, { jour: 'Dimanche', heures: '' }, { jour: '', heures: 'x' }] },
      { type: 'carte', titre: 'Nous trouver', adresse: 'Avenue de la Démo, Pointe-Noire', lien: '' },
      { type: 'faq', titre: 'Questions', questions: [{ q: 'Livrez-vous ?', r: 'Oui.' }, { q: '', r: 'ignorée' }] },
      { type: 'coupon', titre: '-10 % première visite', code: 'BIENVENUE', validite: 'jusqu’au 31/12', pirate: 'x' },
    ]);
    const b = await blocsEnregistres(qr);
    expect(b.map((x) => x.type)).toEqual(['entete', 'galerie', 'video', 'horaires', 'carte', 'faq', 'coupon']);
    expect(b[1]).toEqual({ type: 'galerie', titre: 'En images', photos: [PHOTO, PHOTO] });
    expect(b[2].lien).toBe('https://youtu.be/dQw4w9WgXcQ');
    expect(b[3].lignes).toEqual([{ jour: 'Lundi', heures: '08:00 – 20:00' }, { jour: 'Dimanche', heures: 'Fermé' }]);
    expect(b[4]).toEqual({ type: 'carte', titre: 'Nous trouver', adresse: 'Avenue de la Démo, Pointe-Noire' });
    expect(b[5].questions).toEqual([{ q: 'Livrez-vous ?', r: 'Oui.' }]);
    expect(b[6]).toEqual({ type: 'coupon', titre: '-10 % première visite', code: 'BIENVENUE', validite: 'jusqu’au 31/12' });
    // La page publique les renvoie au client qui scanne.
    const r = await anonyme('select ouvrir_qr_code($1, $2, $3)', [jeton, 'mobile', null]);
    expect(r.page.blocs.map((x) => x.type)).toContain('coupon');
  });

  test('refus : photo qui n’est pas une image, trop de photos, vidéo sans lien, adresse vide, code bizarre', async () => {
    await expect(page(awa, qr, [{ type: 'galerie', photos: ['javascript:alert(1)'] }])).rejects.toThrow(/photo invalide/);
    await expect(page(awa, qr, [{ type: 'galerie', photos: Array(7).fill(PHOTO) }])).rejects.toThrow(/6 photos/);
    await expect(page(awa, qr, [{ type: 'galerie', photos: [`data:image/jpeg;base64,${'A'.repeat(150001)}`] }])).rejects.toThrow(/trop lourde/);
    await expect(page(awa, qr, [{ type: 'video', lien: 'javascript:alert(1)' }])).rejects.toThrow(/Vidéo/);
    await expect(page(awa, qr, [{ type: 'carte', adresse: '  ' }])).rejects.toThrow(/Adresse/);
    await expect(page(awa, qr, [{ type: 'carte', adresse: 'Ici', lien: 'ftp://x' }])).rejects.toThrow(/https/);
    await expect(page(awa, qr, [{ type: 'coupon', titre: 'Offre', code: '<script>' }])).rejects.toThrow(/Coupon/);
    await expect(page(awa, qr, [{ type: 'coupon', code: 'A' }])).rejects.toThrow(/Coupon/);
    await expect(page(awa, qr, [{ type: 'faq', questions: Array(21).fill({ q: 'Q' }) }])).rejects.toThrow(/20 au plus/);
  });

  test('blocs existants : exactement le même contrôle qu’avant (établissement classique compris)', async () => {
    const blocs = [
      { type: 'entete', titre: ' Bienvenue ', logo: true },
      { type: 'bouton', libelle: 'WhatsApp', action: 'whatsapp', valeur: '+242 06 123 45 67' },
      { type: 'liste', titre: 'Tarifs', sections: [{ titre: '', lignes: [{ nom: 'Coupe', prix: '2 000 F' }] }] },
      { type: 'formulaire', titre: 'Recevez nos offres' },
    ];
    const attendu = (await db.query('select blocs_page_qr_verifies_base($1::jsonb) b', [json(blocs)])).rows[0].b;
    await page(gerantClassique, qrClassique, blocs);
    expect(await blocsEnregistres(qrClassique)).toEqual(attendu);
    await expect(page(gerantClassique, qrClassique, [{ type: 'formulaire' }, { type: 'coupon', titre: 'X' }, { type: 'formulaire' }])).rejects.toThrow(/Un seul formulaire/);
    await expect(page(gerantClassique, qrClassique, [{ type: 'inconnu' }])).rejects.toThrow(/Type de bloc inconnu/);
    await expect(page(gerantClassique, qrClassique, Array(26).fill({ type: 'texte', texte: 'x' }))).rejects.toThrow(/25 blocs/);
  });
});

describe('Votre marque seule', () => {
  test('la signature se retire et revient ; un autre compte et un établissement classique ne peuvent rien', async () => {
    expect(await anonyme('select jeton_qrpoint($1)', [jeton])).toBe(true);
    await valeur(awa, 'select qrpoint_regler_signature($1, true)', [espace]);
    expect(await anonyme('select jeton_qrpoint($1)', [jeton])).toBe(false);
    expect(await comme(awa, 'select sans_signature from qrpoint_marque where etablissement_id = $1', [espace])).toEqual([{ sans_signature: true }]);
    await valeur(awa, 'select qrpoint_regler_signature($1, false)', [espace]);
    expect(await anonyme('select jeton_qrpoint($1)', [jeton])).toBe(true);
    await expect(valeur(bob, 'select qrpoint_regler_signature($1, true)', [espace])).rejects.toThrow(/Permission/);
    await expect(valeur(gerantClassique, 'select qrpoint_regler_signature($1, true)', [classique])).rejects.toThrow(/réservé/);
    await expect(comme(awa, 'insert into qrpoint_marque(etablissement_id, sans_signature) values ($1, true) on conflict do nothing', [espaceBob])).rejects.toThrow();
    expect(await comme(bob, 'select * from qrpoint_marque where etablissement_id = $1', [espace])).toEqual([]);
  });
});

describe('Équipe QR Point', () => {
  let resp;
  test('le gérant voit son équipe et crée un responsable ; le responsable n’a que les droits QR Point', async () => {
    const equipe = await valeur(awa, 'select equipe_etablissement($1)', [espace]);
    expect(equipe.membres.map((m) => m.role_id)).toEqual(['gerant']);
    const r = await valeur(awa, 'select creer_membre_sans_email($1, $2, $3, $4, $5, null, null)', [espace, 'demo.resp', 'Démo Responsable', 'responsable', 'Provisoire2026']);
    resp = r.user_id;
    await db.query('update comptes_connexion set doit_changer_mot_de_passe = false where user_id = $1', [resp]);
    const droits = (await comme(resp, 'select p.id from permissions p where a_permission($1, p.id) order by p.id', [espace])).map((x) => x.id);
    expect(droits.every((d) => ['caisse.menu_qr', 'etablissement.lire', 'etablissement.modifier', 'membres.lire', 'membres.gerer'].includes(d))).toBe(true);
    expect(droits).toContain('caisse.menu_qr');
    expect(await valeur(resp, 'select enregistrer_qr_code($1, $2::jsonb)', [espace, json({ nom: 'Par le responsable', type: 'lien', url: 'https://awa.test/r' })])).toBeTruthy();
    await expect(valeur(resp, 'select creer_membre_sans_email($1, $2, $3, $4, $5, null, null)', [espace, 'demo.chef', 'Démo Chef', 'gerant', 'Provisoire2026'])).rejects.toThrow();
  });

  test('le gérant coupe l’accès ; un autre compte ne voit ni ne crée rien chez lui', async () => {
    await valeur(awa, 'select modifier_membre($1, $2, $3, $4::jsonb, false)', [espace, resp, 'responsable', '{}']);
    expect(await comme(resp, 'select id from qr_codes where etablissement_id = $1', [espace])).toEqual([]);
    await expect(valeur(bob, 'select equipe_etablissement($1)', [espace])).rejects.toThrow(/Permission/);
    await expect(valeur(bob, 'select creer_membre_sans_email($1, $2, $3, $4, $5, null, null)', [espace, 'demo.pirate', 'Pirate', 'responsable', 'Provisoire2026'])).rejects.toThrow();
  });
});
