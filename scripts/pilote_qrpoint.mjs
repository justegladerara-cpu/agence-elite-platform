// Pilote QR Point sur une vraie base Supabase (production), uniquement avec des comptes fictifs du lot
// (adresses …-<lot>@pilote.agence-elite.fr), en passant par l'API publique comme le CRM et l'application :
// le super admin fictif crée un compte QR Point, le client se connecte avec le mot de passe provisoire,
// tout est bloqué tant qu'il ne l'a pas changé, puis suspension, réactivation et suppression (sans effacement).
// Si SITE_URL est fourni (et Playwright installé), le même parcours est fait dans un vrai navigateur sur
// <SITE_URL>/qrpoint. Aucun mot de passe n'est affiché. Les comptes sont neutralisés par pilote_production.sh.
// Variables : SUPABASE_URL, SUPABASE_ANON_KEY, PILOTE_LOT, PILOTE_MOT_DE_PASSE (compte agence-<lot>, super admin).
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';

const { SUPABASE_URL: URL, SUPABASE_ANON_KEY: ANON, PILOTE_LOT: lot, PILOTE_MOT_DE_PASSE: mdpAgence, SITE_URL } = process.env;
if (!URL || !ANON || !lot || !mdpAgence) {
  console.error('SUPABASE_URL, SUPABASE_ANON_KEY, PILOTE_LOT et PILOTE_MOT_DE_PASSE sont requis.');
  process.exit(2);
}
const domaine = 'pilote.agence-elite.fr';
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const motDePasse = (prefixe) => {
  const m = `${prefixe}${randomBytes(9).toString('base64url')}7a`;
  if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${m}`);
  return m;
};

let echecs = 0;
function noter(ok, etape, detail = '') {
  if (!ok) echecs += 1;
  console.log(`${ok ? 'OK ' : 'ÉCHEC'} QR Point · ${etape}${detail ? ` — ${detail}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=QR Point · ${etape}::${String(detail).split('\n')[0]}`);
}
async function etape(nom, fn) {
  try {
    const detail = await fn();
    noter(true, nom, typeof detail === 'string' ? detail : '');
    return detail;
  } catch (err) {
    noter(false, nom, err.message);
    return undefined;
  }
}
async function refuse(nom, fn, motif) {
  try {
    await fn();
    noter(false, nom, 'accepté alors que cela devait être refusé');
  } catch (err) {
    if (motif && !motif.test(err.message)) noter(false, nom, `refus inattendu : ${err.message}`);
    else noter(true, nom, 'refusé');
  }
}
const verifier = (condition, message) => { if (!condition) throw new Error(message); };
const rpc = async (client, nom, args = {}) => {
  const { data, error } = await client.rpc(nom, args);
  if (error) throw new Error(error.message);
  return data;
};
async function connecter(email, mdp) {
  const client = createClient(URL, ANON, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password: mdp });
  if (error) throw new Error(error.message);
  return { client, jeton: data.session.access_token };
}
// Client qui garde un ancien jeton de session (pour vérifier qu'il ne sert plus à rien).
const avecJeton = (jeton) => createClient(URL, ANON, { ...options, global: { headers: { Authorization: `Bearer ${jeton}` } } });

const { client: admin } = await connecter(`agence-${lot}@${domaine}`, mdpAgence);
const emailClient = `qp-${lot}@${domaine}`;
const entreprise = `Pilote fictif ${lot} QR Point`;
const provisoire = motDePasse('Prov');
const personnel = motDePasse('Perso');

// 1. Création par le super admin (même appel que le CRM, onglet « QR Point »)
let cree = null;
await etape('création du compte par le super admin', async () => {
  const r = await rpc(admin, 'qrpoint_admin_creer_compte', { p: { nom: 'Client fictif QR Point', email: emailClient, telephone: '+242 00 000 00 00', entreprise, note: 'Pilote automatique', mot_de_passe: provisoire } });
  verifier(r.user_id && r.etablissement_id && r.expire_le, 'réponse incomplète');
  verifier(!JSON.stringify(r).includes(provisoire), 'le mot de passe revient dans la réponse');
  cree = r;
  return 'compte confirmé, établissement préparé, mot de passe absent de la réponse';
});
if (!cree) process.exit(1);
await etape('le compte apparaît dans la liste avec « mot de passe à changer »', async () => {
  const liste = await rpc(admin, 'qrpoint_admin_comptes');
  const c = liste.find((x) => x.email === emailClient);
  verifier(c, 'absent de la liste');
  verifier(c.etat === 'mot_de_passe_requis' && c.etablissements === 1, `état ${c.etat}, ${c.etablissements} établissement(s)`);
  return c.etat;
});
await refuse('un mot de passe trop faible est refusé à la création', () => rpc(admin, 'qrpoint_admin_creer_compte', { p: { nom: 'Faible', email: `qp-faible-${lot}@${domaine}`, mot_de_passe: 'abc' } }));

// 2. Première connexion : tout est fermé tant que le mot de passe n'est pas changé
let premier;
await etape('première connexion avec le mot de passe provisoire', async () => {
  premier = await connecter(emailClient, provisoire);
  return 'connexion acceptée (adresse déjà confirmée, aucun e-mail)';
});
if (premier) {
  await etape('avant le changement : aucun établissement visible', async () => {
    const ctx = await rpc(premier.client, 'mon_contexte');
    verifier(ctx.compte?.doit_changer_mot_de_passe === true, 'changement non demandé');
    verifier((ctx.etablissements ?? []).length === 0, `${ctx.etablissements.length} établissement(s) visibles`);
    return 'écran « Sécurisez votre compte » imposé par la base';
  });
  await etape('avant le changement : aucune donnée lisible', async () => {
    const { data, error } = await premier.client.from('etablissements').select('id').limit(5);
    verifier(error || (data ?? []).length === 0, `${data.length} ligne(s) lues`);
    return 'rien';
  });
  await refuse('avant le changement : le client ne peut pas créer d’établissement', () => rpc(premier.client, 'qrpoint_creer_espace', { p: { nom: 'Contournement' } }));
  await etape('changement du mot de passe par le client', async () => {
    const { error } = await premier.client.auth.updateUser({ password: personnel });
    if (error) throw new Error(error.message);
    const ctx = await rpc(premier.client, 'mon_contexte');
    verifier(ctx.compte?.doit_changer_mot_de_passe === false, 'le changement est encore demandé');
    verifier((ctx.etablissements ?? []).length === 1, `${(ctx.etablissements ?? []).length} établissement(s)`);
    return 'accès ouvert, 1 établissement';
  });
  await premier.client.auth.signOut().catch(() => {});
}
await refuse('l’ancien mot de passe provisoire ne marche plus', () => connecter(emailClient, provisoire));
let normal;
await etape('nouvelle connexion avec le mot de passe personnel', async () => {
  normal = await connecter(emailClient, personnel);
  const fiche = await rpc(normal.client, 'qrpoint_mon_compte');
  verifier(fiche.statut === 'actif', `statut ${fiche.statut}`);
  return 'accès normal';
});
await etape('activation notée côté admin', async () => {
  const c = (await rpc(admin, 'qrpoint_admin_comptes')).find((x) => x.email === emailClient);
  verifier(c.etat === 'actif' && c.active_le, `état ${c.etat}`);
  return 'état « Actif », date d’activation remplie';
});

// 3. Suspension, réactivation
await etape('suspension par le super admin', async () => {
  await rpc(admin, 'qrpoint_admin_suspendre', { p_user_id: cree.user_id, p_motif: 'Pilote automatique' });
  return 'suspendu';
});
await refuse('compte suspendu : connexion refusée', () => connecter(emailClient, personnel), /banned|suspendu/i);
if (normal) {
  await etape('compte suspendu : l’ancienne session ne donne plus rien', async () => {
    const ctx = await rpc(avecJeton(normal.jeton), 'mon_contexte').catch((e) => ({ refus: e.message }));
    verifier(ctx.refus || (ctx.etablissements ?? []).length === 0, `${ctx.etablissements?.length} établissement(s) encore visibles`);
    return ctx.refus ? 'jeton refusé' : 'aucun établissement visible';
  });
}
await etape('réactivation par le super admin', async () => {
  const id = cree.user_id;
  await rpc(admin, 'qrpoint_admin_reactiver', { p_user_id: id });
  const r = await connecter(emailClient, personnel);
  const ctx = await rpc(r.client, 'mon_contexte');
  verifier((ctx.etablissements ?? []).length === 1, 'établissement absent après réactivation');
  return 'connexion et établissement retrouvés';
});
await etape('historique complet, sans aucun mot de passe', async () => {
  const id = cree.user_id;
  const j = await rpc(admin, 'qrpoint_admin_journal', { p_user_id: id });
  const actions = j.map((x) => x.action);
  for (const a of ['creation', 'activation', 'suspension', 'reactivation']) verifier(actions.includes(a), `action ${a} absente`);
  const texte = JSON.stringify(j);
  verifier(!texte.includes(provisoire) && !texte.includes(personnel), 'un mot de passe est dans le journal');
  return actions.join(', ');
});

// 4. Personne d'autre ne peut administrer ni s'inscrire
await refuse('un client QR Point ne peut pas créer de compte', async () => {
  const r = await connecter(emailClient, personnel);
  await rpc(r.client, 'qrpoint_admin_creer_compte', { p: { nom: 'Intrus', email: `qp-intrus-${lot}@${domaine}`, mot_de_passe: motDePasse('Intr') } });
});
await refuse('un gérant classique ne peut pas lire les comptes QR Point', async () => {
  const r = await connecter(`gerant-a-${lot}@${domaine}`, mdpAgence);
  await rpc(r.client, 'qrpoint_admin_comptes');
});
await refuse('un compte sans fiche QR Point ne peut pas ouvrir d’espace QR Point', async () => {
  const r = await connecter(`caisse-b-${lot}@${domaine}`, mdpAgence);
  await rpc(r.client, 'qrpoint_creer_espace', { p: { nom: 'Inscription libre' } });
}, /équipe Agence Elite/);
await refuse('un visiteur anonyme ne peut rien appeler', () => rpc(createClient(URL, ANON, options), 'qrpoint_admin_comptes'));

// 5. Même parcours dans un vrai navigateur, sur le site publié
if (SITE_URL) {
  const emailNav = `qp-nav-${lot}@${domaine}`;
  const provNav = motDePasse('Prov');
  const persoNav = motDePasse('Perso');
  const okNav = await etape('compte navigateur créé', async () => {
    await rpc(admin, 'qrpoint_admin_creer_compte', { p: { nom: 'Client fictif navigateur', email: emailNav, entreprise: `${entreprise} navigateur`, mot_de_passe: provNav } });
    return 'ok';
  });
  if (okNav) {
    const { chromium } = await import('playwright');
    const navigateur = await chromium.launch();
    const page = await navigateur.newPage({ viewport: { width: 390, height: 844 } });
    const base = SITE_URL.replace(/\/?$/, '/');
    await etape('site : page de connexion QR Point sans inscription', async () => {
      await page.goto(`${base}qrpoint#/connexion`);
      await page.getByRole('button', { name: 'Se connecter' }).waitFor({ timeout: 30000 });
      verifier(!(await page.getByText(/Créer un compte|Créer mon compte/).count()), 'un formulaire d’inscription est visible');
      return 'connexion seule';
    });
    await etape('site : première connexion → « Sécurisez votre compte »', async () => {
      await page.locator('input[autocomplete="username"]').fill(emailNav);
      await page.locator('input[autocomplete="current-password"]').fill(provNav);
      await page.getByRole('button', { name: 'Se connecter' }).click();
      await page.getByText('Sécurisez votre compte').waitFor({ timeout: 30000 });
      return 'écran imposé';
    });
    await etape('site : accès direct au tableau de bord bloqué', async () => {
      await page.goto(`${base}qrpoint#/tableau`);
      await page.getByText('Sécurisez votre compte').waitFor({ timeout: 30000 });
      return 'toujours « Sécurisez votre compte »';
    });
    await etape('site : changement du mot de passe puis espace QR Point', async () => {
      const champs = page.locator('input[autocomplete="new-password"]');
      await champs.nth(0).fill(persoNav);
      await champs.nth(1).fill(persoNav);
      await page.getByRole('button', { name: 'Enregistrer mon mot de passe' }).click();
      await page.getByText(`${entreprise} navigateur`).first().waitFor({ timeout: 30000 });
      return 'espace ouvert';
    });
    await page.screenshot({ path: 'qrpoint-espace.png' }).catch(() => {});
    await navigateur.close();
    const id = (await rpc(admin, 'qrpoint_admin_comptes')).find((x) => x.email === emailNav)?.id;
    if (id) await rpc(admin, 'qrpoint_admin_supprimer', { p_user_id: id, p_confirmation: emailNav }).catch(() => {});
  }
}

// 5 bis. Domaine dédié qr-point.agence-elite.fr (accord de Juste du 2026-11-30) : branché sur le projet Pages de la
// plateforme par l'API « Adresses web » (super admin), comme les adresses clients. Seulement sur le site de production.
if (SITE_URL && /\/\/saas\.agence-elite\.fr/.test(SITE_URL)) {
  const nomDomaine = 'qr-point.agence-elite.fr';
  await etape('domaine qr-point.agence-elite.fr branché sur la plateforme', async () => {
    const { data } = await admin.auth.getSession();
    const rep = await fetch(`${SITE_URL.replace(/\/?$/, '')}/api/adresses`, {
      method: 'POST',
      headers: { authorization: `Bearer ${data.session.access_token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ sous_domaine: 'qr-point' }),
    });
    const r = await rep.json().catch(() => ({}));
    verifier(rep.ok, r.erreur ?? `HTTP ${rep.status}`);
    return `${r.deja_existant ? 'déjà là' : 'ajouté'} · état ${r.etat}, certificat ${r.certificat ?? "?"} · DNS ${r.dns}`;
  });
  await etape('qr-point.agence-elite.fr répond en HTTPS avec QR Point', async () => {
    const fin = Date.now() + 12 * 60 * 1000;
    let dernier = '';
    while (Date.now() < fin) {
      try {
        const rep = await fetch(`https://${nomDomaine}/`, { redirect: 'follow' });
        const html = await rep.text();
        if (rep.ok && /QR Point|qr-point/i.test(html)) return `HTTP ${rep.status}, certificat valide`;
        dernier = `HTTP ${rep.status}`;
      } catch (e) {
        dernier = e.cause?.code ?? e.message;
      }
      await new Promise((ok) => setTimeout(ok, 30000));
    }
    throw new Error(`pas encore joignable après 12 minutes (${dernier}) : saas.agence-elite.fr/qrpoint reste l'adresse qui marche`);
  });
  if (SITE_URL) {
    await etape('qr-point.agence-elite.fr : écran de connexion QR Point dans un navigateur', async () => {
      const { chromium } = await import('playwright');
      const navigateur = await chromium.launch();
      const page = await navigateur.newPage();
      try {
        await page.goto(`https://${nomDomaine}/`);
        await page.getByRole('button', { name: 'Se connecter' }).waitFor({ timeout: 30000 });
        const titre = await page.title();
        verifier(/QR Point/.test(titre), `titre « ${titre} »`);
        return `titre « ${titre} »`;
      } finally {
        await navigateur.close();
      }
    });
  }
}

// 6. Fin : suppression (accès fermé, rien d'effacé), puis neutralisation du lot par pilote_production.sh
await etape('suppression du compte fictif (sans effacement)', async () => {
  const id = cree.user_id;
  await rpc(admin, 'qrpoint_admin_supprimer', { p_user_id: id, p_confirmation: emailClient });
  await refuse('compte supprimé : connexion refusée', () => connecter(emailClient, personnel));
  return 'accès fermé';
});

console.log(echecs ? `QR Point : ${echecs} échec(s).` : 'QR Point : tout est vert.');
process.exit(echecs ? 1 : 0);
