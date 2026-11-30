import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { commeRole, creerBase } from './helpers/db.js';

// Comptes QR Point créés uniquement par Agence Elite (migration 20261130000200) : création par le super admin,
// mot de passe provisoire à changer (contrôlé par la base), fin de l'inscription libre, suspension réelle,
// journal sans secret. Données fictives seulement.
let db;
let sa;
let admin;
let gerantClassique;
let classique;
let intrus;

const MDP = 'Provisoire2026';
const utilisateur = async (email) => (await db.query('insert into auth.users(email) values($1) returning id', [email])).rows[0].id;
const comme = (user, sql, params = []) => commeRole(db, 'authenticated', user, async (tx) => (await tx.query(sql, params)).rows);
const valeur = async (user, sql, params = []) => Object.values((await comme(user, sql, params))[0])[0];
const json = (v) => JSON.stringify(v);
const creerCompte = (user, p) => valeur(user, 'select qrpoint_admin_creer_compte($1::jsonb)', [json(p)]);
// Le client change son mot de passe (comme Supabase Auth : nouveau haché dans auth.users).
const changerMotDePasse = (user, mdp) => db.query("update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')) where id = $1", [user, mdp]);
const motDePasseJuste = async (user, mdp) => (await db.query('select extensions.crypt($2, encrypted_password) = encrypted_password as ok from auth.users where id = $1', [user, mdp])).rows[0].ok;
const REFUS = /Permission refusée|permission denied|réservé|super/i;

beforeAll(async () => {
  db = await creerBase();
  sa = await utilisateur('sa@comptes.test');
  admin = await utilisateur('admin@comptes.test');
  intrus = await utilisateur('intrus@comptes.test');
  gerantClassique = await utilisateur('gerant@classique.test');
  await db.query("insert into plateforme_admins(user_id, role) values ($1, 'super_admin'), ($2, 'admin')", [sa, admin]);
  const client = await valeur(sa, "select creer_client('Commerce fictif')");
  classique = await valeur(sa, "select creer_etablissement($1, 'commerce', 'Boutique fictive')", [client]);
  await db.query("insert into etablissement_membres(etablissement_id, user_id, role_id) values ($1, $2, 'gerant')", [classique, gerantClassique]);
  // Sessions d'Auth simulées (elles n'existent pas dans le simulateur) pour vérifier leur suppression.
  await db.exec(`create table if not exists auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null);
    create table if not exists auth.refresh_tokens (id bigserial primary key, user_id varchar(255), token text);`);
});

afterAll(async () => {
  await db?.close();
});

describe('création d’un compte QR Point par le super admin', () => {
  let awa;
  test('compte créé : adresse confirmée, mot de passe haché, fiche, établissement, journal sans secret', async () => {
    const r = await creerCompte(sa, { nom: 'Awa Mbemba', email: ' Awa@Salon.test ', telephone: '+242 06 000 00 01', entreprise: 'Salon Awa', note: 'Vue au salon', mot_de_passe: MDP });
    awa = r.user_id;
    expect(r).toMatchObject({ email: 'awa@salon.test', nom: 'Awa Mbemba' });
    expect(r.etablissement_id).toBeTruthy();
    expect(JSON.stringify(r)).not.toContain(MDP);
    const u = (await db.query('select email, email_confirmed_at, encrypted_password, raw_app_meta_data from auth.users where id = $1', [awa])).rows[0];
    expect(u.email_confirmed_at).toBeTruthy();
    expect(u.encrypted_password).not.toContain(MDP);
    expect(u.raw_app_meta_data.produit).toBe('qrpoint');
    expect(await motDePasseJuste(awa, MDP)).toBe(true);
    const c = (await db.query('select doit_changer_mot_de_passe, temporaire_expire_le from comptes_connexion where user_id = $1', [awa])).rows[0];
    expect(c.doit_changer_mot_de_passe).toBe(true);
    expect(new Date(c.temporaire_expire_le) > new Date()).toBe(true);
    const e = (await db.query('select e.solution_id, m.role_id from etablissement_membres m join etablissements e on e.id = m.etablissement_id where m.user_id = $1', [awa])).rows;
    expect(e).toEqual([{ solution_id: 'qrpoint', role_id: 'gerant' }]);
    const journal = await valeur(sa, 'select qrpoint_admin_journal($1)', [awa]);
    expect(journal.map((j) => j.action)).toEqual(['creation']);
    expect(journal[0].admin).toBe('sa@comptes.test');
    // Aucun mot de passe nulle part dans les tables de l'application (journal, audit, fiche).
    for (const t of ['qrpoint_journal', 'qrpoint_comptes', 'journal_audit', 'comptes_connexion', 'profils']) {
      const lignes = (await db.query(`select * from ${t}`)).rows;
      expect(JSON.stringify(lignes), t).not.toContain(MDP);
    }
  });

  test('liste d’administration : état réel « mot de passe à changer », créateur, établissements', async () => {
    const liste = await valeur(sa, 'select qrpoint_admin_comptes()');
    const a = liste.find((x) => x.id === awa);
    expect(a).toMatchObject({ nom: 'Awa Mbemba', email: 'awa@salon.test', entreprise: 'Salon Awa', statut: 'actif', etat: 'mot_de_passe_requis', cree_par: 'sa@comptes.test', etablissements: 1 });
  });

  test('adresse déjà prise, adresse invalide, mot de passe faible, données mal formées : refusés', async () => {
    await expect(creerCompte(sa, { nom: 'Doublon', email: 'awa@salon.test', mot_de_passe: MDP })).rejects.toThrow(/existe déjà/);
    await expect(creerCompte(sa, { nom: 'Doublon', email: 'AWA@SALON.TEST', mot_de_passe: MDP })).rejects.toThrow(/existe déjà/);
    await expect(creerCompte(sa, { nom: 'X', email: 'pas-une-adresse', mot_de_passe: MDP })).rejects.toThrow();
    await expect(creerCompte(sa, { nom: 'Bon Nom', email: 'pas-une-adresse', mot_de_passe: MDP })).rejects.toThrow(/e-mail invalide/);
    for (const mdp of ['court1', 'seulementdeslettres', '12345678901', 'azerty1234']) {
      await expect(creerCompte(sa, { nom: 'Bon Nom', email: 'faible@salon.test', mot_de_passe: mdp }), mdp).rejects.toThrow(/mot de passe/i);
    }
    await expect(creerCompte(sa, { nom: 'Bon Nom', email: 'num@salon.test', mot_de_passe: 1234567890 })).rejects.toThrow(/mot de passe provisoire/);
    await expect(creerCompte(sa, { nom: 'Bon Nom', email: 'tel@salon.test', telephone: '<script>', mot_de_passe: MDP })).rejects.toThrow(/téléphone/);
    await expect(valeur(sa, "select qrpoint_admin_creer_compte('[1,2]'::jsonb)")).rejects.toThrow(/invalides/);
    await expect(creerCompte(sa, { nom: 'Bon Nom', email: 'jours@salon.test', mot_de_passe: MDP, expire_jours: 'abc' })).rejects.toThrow(/validité/);
    expect((await db.query("select count(*)::int as n from auth.users where email in ('faible@salon.test', 'num@salon.test', 'tel@salon.test', 'jours@salon.test')")).rows[0].n).toBe(0);
  });

  test('double envoi : un seul compte', async () => {
    const p = { nom: 'Double Envoi', email: 'double@salon.test', mot_de_passe: MDP };
    const r = await Promise.allSettled([creerCompte(sa, p), creerCompte(sa, p)]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((await db.query("select count(*)::int as n from auth.users where email = 'double@salon.test'")).rows[0].n).toBe(1);
  });

  test('seul le super admin crée et gère : admin, client, compte QR Point et inconnu refusés', async () => {
    for (const qui of [admin, gerantClassique, awa, intrus]) {
      await expect(creerCompte(qui, { nom: 'Pirate', email: `pirate-${qui}@x.test`, mot_de_passe: MDP })).rejects.toThrow(REFUS);
      await expect(valeur(qui, 'select qrpoint_admin_comptes()')).rejects.toThrow(REFUS);
      await expect(valeur(qui, 'select qrpoint_admin_journal()')).rejects.toThrow(REFUS);
      await expect(comme(qui, 'select qrpoint_admin_suspendre($1)', [awa])).rejects.toThrow(REFUS);
    }
    await expect(commeRole(db, 'anon', null, (tx) => tx.query('select qrpoint_admin_creer_compte($1::jsonb)', [json({ nom: 'Robot', email: 'robot@x.test', mot_de_passe: MDP })]))).rejects.toThrow(/permission denied/);
    // Tables protégées : aucune lecture ni écriture directe.
    for (const t of ['qrpoint_comptes', 'qrpoint_journal']) {
      await expect(comme(awa, `select * from ${t}`)).rejects.toThrow(/permission denied/);
      await expect(comme(sa, `select * from ${t}`)).rejects.toThrow(/permission denied/);
    }
    await expect(comme(awa, "update qrpoint_comptes set statut = 'actif'")).rejects.toThrow(/permission denied/);
    await expect(db.query('delete from qrpoint_journal')).rejects.toThrow(/ne se modifie pas/);
  });
});

describe('première connexion : changement obligatoire du mot de passe (contrôlé par la base)', () => {
  let ben;
  let etab;
  beforeAll(async () => {
    const r = await creerCompte(sa, { nom: 'Ben Kaya', email: 'ben@bar.test', entreprise: 'Bar Ben', mot_de_passe: MDP });
    ben = r.user_id;
    etab = r.etablissement_id;
  });

  test('avant le changement : rien n’est accessible, même par appel direct', async () => {
    const ctx = await valeur(ben, 'select mon_contexte()');
    expect(ctx.compte.doit_changer_mot_de_passe).toBe(true);
    expect(ctx.etablissements).toEqual([]);
    expect(await valeur(ben, 'select compte_pret()')).toBe(false);
    expect(await valeur(ben, "select a_permission($1, 'caisse.menu_qr')", [etab])).toBe(false);
    await expect(comme(ben, 'select enregistrer_qr_code($1, $2::jsonb)', [etab, json({ nom: 'Menu', type: 'lien', url: 'https://ben.test' })])).rejects.toThrow();
    await expect(comme(ben, 'select statistiques_qr($1)', [etab])).rejects.toThrow();
    expect(await comme(ben, 'select * from qr_codes where etablissement_id = $1', [etab])).toEqual([]);
    await expect(comme(ben, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Second bar' })])).rejects.toThrow(/connexion est requise/);
    // L'application sait quoi afficher, sans rien ouvrir d'autre.
    expect(await valeur(ben, 'select qrpoint_mon_compte()')).toEqual({ compte_qrpoint: true, statut: 'actif', peut_creer_etablissement: false });
  });

  test('le client ne peut pas lever le drapeau lui-même', async () => {
    await comme(ben, 'update comptes_connexion set doit_changer_mot_de_passe = false where user_id = $1', [ben]).catch(() => null);
    expect((await db.query('select doit_changer_mot_de_passe from comptes_connexion where user_id = $1', [ben])).rows[0].doit_changer_mot_de_passe).toBe(true);
    await comme(ben, "update auth.users set raw_app_meta_data = '{}' where id = $1", [ben]).catch(() => null);
    expect(await valeur(ben, 'select compte_pret()')).toBe(false);
  });

  test('mot de passe trop simple refusé, puis vrai changement : accès ouvert, une seule fois, noté au journal', async () => {
    await expect(changerMotDePasse(ben, '123456')).rejects.toThrow(/trop simple/);
    expect(await valeur(ben, 'select compte_pret()')).toBe(false);
    await changerMotDePasse(ben, 'MonNouveauSecret42');
    expect(await valeur(ben, 'select compte_pret()')).toBe(true);
    const ctx = await valeur(ben, 'select mon_contexte()');
    expect(ctx.compte.doit_changer_mot_de_passe).toBe(false);
    expect(ctx.etablissements.map((e) => e.id)).toEqual([etab]);
    expect(await valeur(ben, 'select enregistrer_qr_code($1, $2::jsonb)', [etab, json({ nom: 'Menu', type: 'lien', url: 'https://ben.test' })])).toBeTruthy();
    // Un 2e changement ne remet pas le drapeau.
    await changerMotDePasse(ben, 'EncoreUnAutre43');
    expect(await valeur(ben, 'select compte_pret()')).toBe(true);
    const journal = await valeur(sa, 'select qrpoint_admin_journal($1)', [ben]);
    expect(journal.map((j) => j.action)).toEqual(['activation', 'creation']);
    expect(journal[0].admin).toBeNull();
    const a = (await valeur(sa, 'select qrpoint_admin_comptes()')).find((x) => x.id === ben);
    expect(a.etat).toBe('actif');
    expect(a.active_le).toBeTruthy();
    expect(await valeur(ben, 'select qrpoint_mon_compte()')).toEqual({ compte_qrpoint: true, statut: 'actif', peut_creer_etablissement: true });
  });

  test('mot de passe provisoire expiré : refusé, état « activation expirée »', async () => {
    const r = await creerCompte(sa, { nom: 'Lent Client', email: 'lent@x.test', mot_de_passe: MDP });
    await db.query("update comptes_connexion set temporaire_expire_le = now() - interval '1 day' where user_id = $1", [r.user_id]);
    await expect(changerMotDePasse(r.user_id, 'NouveauSecret77')).rejects.toThrow(/expiré/);
    expect((await valeur(sa, 'select qrpoint_admin_comptes()')).find((x) => x.id === r.user_id).etat).toBe('activation_expiree');
  });

  test('forcer un nouveau changement, puis nouveau mot de passe provisoire', async () => {
    await comme(sa, 'select qrpoint_admin_forcer_changement($1)', [ben]);
    expect(await valeur(ben, 'select compte_pret()')).toBe(false);
    await changerMotDePasse(ben, 'ApresForcage44');
    expect(await valeur(ben, 'select compte_pret()')).toBe(true);
    await expect(comme(sa, 'select qrpoint_admin_reinitialiser($1, $2)', [ben, 'faible'])).rejects.toThrow(/court/);
    const r = await valeur(sa, 'select qrpoint_admin_reinitialiser($1, $2, 7)', [ben, 'NouveauProvisoire9']);
    expect(r.email).toBe('ben@bar.test');
    expect(JSON.stringify(r)).not.toContain('NouveauProvisoire9');
    expect(await motDePasseJuste(ben, 'NouveauProvisoire9')).toBe(true);
    expect(await motDePasseJuste(ben, 'ApresForcage44')).toBe(false);
    expect(await valeur(ben, 'select compte_pret()')).toBe(false);
    const journal = (await valeur(sa, 'select qrpoint_admin_journal($1)', [ben])).map((j) => j.action);
    expect(journal.slice(0, 3)).toEqual(['reinitialisation', 'activation', 'forcer_changement']);
    expect(JSON.stringify(await valeur(sa, 'select qrpoint_admin_journal()'))).not.toContain('NouveauProvisoire9');
  });
});

describe('fin de l’inscription libre', () => {
  test('un compte créé par l’inscription Supabase n’obtient rien dans QR Point', async () => {
    const libre = await utilisateur('libre@inscription.test');
    await expect(comme(libre, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Mon commerce' })])).rejects.toThrow(/équipe Agence Elite/);
    expect(await valeur(libre, 'select qrpoint_mon_compte()')).toEqual({ compte_qrpoint: false, statut: null, peut_creer_etablissement: false });
    expect((await valeur(libre, 'select mon_contexte()')).etablissements).toEqual([]);
    expect((await db.query("select count(*)::int as n from etablissements e join etablissement_membres m on m.etablissement_id = e.id where m.user_id = $1", [libre])).rows[0].n).toBe(0);
  });

  test('un gérant Agence Elite classique ne crée pas d’établissement QR Point', async () => {
    await expect(comme(gerantClassique, 'select qrpoint_creer_espace($1::jsonb)', [json({ nom: 'Annexe' })])).rejects.toThrow(/équipe Agence Elite/);
  });
});

describe('suspension, réactivation, suppression', () => {
  let cleo;
  let etab;
  let qr;
  beforeAll(async () => {
    const r = await creerCompte(sa, { nom: 'Cléo Ngoma', email: 'cleo@boutique.test', entreprise: 'Boutique Cléo', mot_de_passe: MDP });
    cleo = r.user_id;
    etab = r.etablissement_id;
    await changerMotDePasse(cleo, 'CleoSecret2026');
    qr = await valeur(cleo, 'select enregistrer_qr_code($1, $2::jsonb)', [etab, json({ nom: 'Promo', type: 'lien', url: 'https://cleo.test' })]);
    await db.query('insert into auth.sessions(user_id) values ($1), ($1)', [cleo]);
    await db.query('insert into auth.refresh_tokens(user_id, token) values ($1, $2)', [cleo, 'jeton-fictif']);
  });

  test('suspendu : plus rien, même avec une session encore ouverte ; sessions supprimées ; connexion refusée', async () => {
    await comme(sa, 'select qrpoint_admin_suspendre($1, $2)', [cleo, 'Impayé fictif']);
    expect(await valeur(cleo, 'select compte_pret()')).toBe(false);
    expect((await valeur(cleo, 'select mon_contexte()')).etablissements).toEqual([]);
    expect(await valeur(cleo, "select a_permission($1, 'caisse.menu_qr')", [etab])).toBe(false);
    await expect(comme(cleo, 'select enregistrer_qr_code($1, $2::jsonb)', [etab, json({ nom: 'Autre', type: 'lien', url: 'https://x.test' })])).rejects.toThrow();
    expect(await comme(cleo, 'select * from qr_codes where etablissement_id = $1', [etab])).toEqual([]);
    expect(await valeur(cleo, 'select qrpoint_mon_compte()')).toEqual({ compte_qrpoint: true, statut: 'suspendu', peut_creer_etablissement: false });
    expect((await db.query('select count(*)::int as n from auth.sessions where user_id = $1', [cleo])).rows[0].n).toBe(0);
    expect((await db.query('select count(*)::int as n from auth.refresh_tokens where user_id = $1', [cleo])).rows[0].n).toBe(0);
    const u = (await db.query('select banned_until from auth.users where id = $1', [cleo])).rows[0];
    expect(new Date(u.banned_until) > new Date(Date.now() + 50 * 365 * 864e5)).toBe(true);
    const a = (await valeur(sa, 'select qrpoint_admin_comptes()')).find((x) => x.id === cleo);
    expect(a).toMatchObject({ statut: 'suspendu', etat: 'suspendu', motif: 'Impayé fictif' });
    await expect(comme(sa, 'select qrpoint_admin_suspendre($1)', [cleo])).rejects.toThrow(/pas actif/);
  });

  test('les données restent intactes, et le QR code imprimé continue de marcher pour les clients', async () => {
    expect((await db.query('select count(*)::int as n from qr_codes where etablissement_id = $1', [etab])).rows[0].n).toBe(1);
    expect((await db.query('select count(*)::int as n from etablissements where id = $1', [etab])).rows[0].n).toBe(1);
    const jeton = (await db.query('select jeton from qr_codes where id = $1', [qr])).rows[0].jeton;
    const r = await commeRole(db, 'anon', null, async (tx) => (await tx.query('select ouvrir_qr_code($1, $2, $3) as r', [jeton, 'mobile', 'v1'])).rows[0].r);
    expect(r).toBeTruthy();
  });

  test('réactivé : l’accès revient, mêmes données', async () => {
    await comme(sa, 'select qrpoint_admin_reactiver($1)', [cleo]);
    expect(await valeur(cleo, 'select compte_pret()')).toBe(true);
    expect((await db.query('select banned_until from auth.users where id = $1', [cleo])).rows[0].banned_until).toBeNull();
    expect((await comme(cleo, 'select id from qr_codes where etablissement_id = $1', [etab])).map((x) => x.id)).toEqual([qr]);
    await expect(comme(sa, 'select qrpoint_admin_reactiver($1)', [cleo])).rejects.toThrow(/suspendu/);
  });

  test('modifier la fiche : seulement les champs changés, notés au journal', async () => {
    await comme(sa, 'select qrpoint_admin_modifier($1, $2::jsonb)', [cleo, json({ telephone: '+242 05 111 11 11', note: 'Rappeler lundi' })]);
    const a = (await valeur(sa, 'select qrpoint_admin_comptes()')).find((x) => x.id === cleo);
    expect(a).toMatchObject({ nom: 'Cléo Ngoma', telephone: '+242 05 111 11 11', note_admin: 'Rappeler lundi', entreprise: 'Boutique Cléo' });
    const j = (await valeur(sa, 'select qrpoint_admin_journal($1)', [cleo]))[0];
    expect(j).toMatchObject({ action: 'modification', details: { champs: ['telephone', 'note'] } });
  });

  test('révoquer les sessions', async () => {
    await db.query('insert into auth.sessions(user_id) values ($1)', [cleo]);
    await comme(sa, 'select qrpoint_admin_revoquer_sessions($1)', [cleo]);
    expect((await db.query('select count(*)::int as n from auth.sessions where user_id = $1', [cleo])).rows[0].n).toBe(0);
  });

  test('supprimer : il faut retaper l’adresse ; accès fermé pour de bon, aucune donnée effacée', async () => {
    await expect(comme(sa, 'select qrpoint_admin_supprimer($1, $2)', [cleo, 'autre@x.test'])).rejects.toThrow(/retapez/);
    await comme(sa, 'select qrpoint_admin_supprimer($1, $2)', [cleo, ' CLEO@boutique.test ']);
    expect(await valeur(cleo, 'select compte_pret()')).toBe(false);
    await expect(comme(sa, 'select qrpoint_admin_reactiver($1)', [cleo])).rejects.toThrow(/suspendu/);
    expect((await db.query('select count(*)::int as n from qr_codes where etablissement_id = $1', [etab])).rows[0].n).toBe(1);
    expect((await db.query('select count(*)::int as n from auth.users where id = $1', [cleo])).rows[0].n).toBe(1);
    const actions = (await valeur(sa, 'select qrpoint_admin_journal($1)', [cleo])).map((j) => j.action);
    expect(actions).toEqual(['suppression', 'revocation_sessions', 'modification', 'reactivation', 'suspension', 'activation', 'creation']);
  });

  test('jamais sur soi-même, sur l’équipe Agence Elite ou sur un compte qui n’est pas QR Point', async () => {
    await expect(comme(sa, 'select qrpoint_admin_suspendre($1)', [sa])).rejects.toThrow(/invalide/);
    await expect(comme(sa, 'select qrpoint_admin_suspendre($1)', [admin])).rejects.toThrow(/équipe Agence Elite/);
    await expect(comme(sa, 'select qrpoint_admin_suspendre($1)', [gerantClassique])).rejects.toThrow(/introuvable/);
    await expect(comme(sa, 'select qrpoint_admin_reinitialiser($1, $2)', [gerantClassique, 'NouveauProvisoire9'])).rejects.toThrow(/introuvable/);
  });
});

describe('isolation et non-régression', () => {
  test('un compte QR Point ne voit ni ne gère aucun autre compte', async () => {
    const r1 = await creerCompte(sa, { nom: 'Client Un', email: 'un@iso.test', entreprise: 'Un', mot_de_passe: MDP });
    const r2 = await creerCompte(sa, { nom: 'Client Deux', email: 'deux@iso.test', entreprise: 'Deux', mot_de_passe: MDP });
    await changerMotDePasse(r1.user_id, 'SecretUn2026');
    expect(await valeur(r1.user_id, "select a_permission($1, 'caisse.menu_qr')", [r2.etablissement_id])).toBe(false);
    expect(await comme(r1.user_id, 'select * from etablissements where id = $1', [r2.etablissement_id])).toEqual([]);
    await expect(comme(r1.user_id, 'select qrpoint_admin_suspendre($1)', [r2.user_id])).rejects.toThrow(REFUS);
    await expect(comme(r1.user_id, 'select qrpoint_admin_reinitialiser($1, $2)', [r2.user_id, 'PirateMdp2026'])).rejects.toThrow(REFUS);
    expect(await comme(r1.user_id, 'select * from comptes_connexion')).toEqual([expect.objectContaining({ user_id: r1.user_id })]);
  });

  test('les comptes sans fiche QR Point gardent exactement leur accès (gérant classique, admins)', async () => {
    expect(await valeur(gerantClassique, 'select compte_pret()')).toBe(true);
    expect(await valeur(gerantClassique, "select a_permission($1, 'caisse.utiliser')", [classique])).toBe(true);
    expect(await valeur(gerantClassique, 'select ouvrir_caisse($1, null, 0)', [classique])).toBeTruthy();
    expect(await valeur(sa, 'select compte_pret()')).toBe(true);
    expect(await valeur(admin, 'select est_editeur()')).toBe(true);
    // Les outils de comptes existants (équipe) marchent comme avant.
    const id = await valeur(sa, "select creer_compte('equipe@x.test', 'equipe.x', 'Équipe X', 'temp1234')");
    expect((await db.query('select doit_changer_mot_de_passe from comptes_connexion where user_id = $1', [id])).rows[0].doit_changer_mot_de_passe).toBe(true);
    expect(await valeur(sa, 'select qrpoint_mon_compte()')).toEqual({ compte_qrpoint: false, statut: null, peut_creer_etablissement: false });
  });
});
