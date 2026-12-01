// src/commun/referentiels.ts
var CONTRATS = {
  cdi: "CDI",
  cdd: "CDD",
  stage: "Stage",
  alternance: "Alternance",
  interim: "Int\xE9rim",
  freelance: "Freelance",
  consultant: "Consultant"
};
var TELETRAVAIL = { non: "Sur site", partiel: "Hybride", total: "T\xE9l\xE9travail" };
var NIVEAUX_ETUDES = {
  aucun: "Sans dipl\xF4me exig\xE9",
  bepc: "BEPC / Brevet",
  bac: "Bac",
  bac2: "Bac +2",
  bac3: "Bac +3 (Licence)",
  bac5: "Bac +5 (Master)",
  doctorat: "Doctorat"
};
var DISPONIBILITES = {
  immediate: "Imm\xE9diate",
  un_mois: "Sous 1 mois",
  trois_mois: "Sous 3 mois",
  en_poste: "En poste, ouvert aux opportunit\xE9s"
};
var ETAPES = [
  { code: "nouvelle", nom: "Nouvelles", candidat: "Envoy\xE9e" },
  { code: "preselection", nom: "Pr\xE9s\xE9lection", candidat: "En cours d\u2019\xE9tude" },
  { code: "test", nom: "Tests", candidat: "Tests demand\xE9s" },
  { code: "entretien", nom: "Entretiens", candidat: "Entretien" },
  { code: "offre", nom: "Proposition", candidat: "Proposition en cours" },
  { code: "embauche", nom: "Embauch\xE9s", candidat: "Retenue" },
  { code: "refusee", nom: "Non retenus", candidat: "Non retenue" },
  { code: "retiree", nom: "Retir\xE9es", candidat: "Retir\xE9e" }
];
var TYPES_QUESTION = {
  choix_unique: "Choix unique",
  choix_multiple: "Choix multiples",
  vrai_faux: "Vrai ou faux",
  texte: "R\xE9ponse r\xE9dig\xE9e (corrig\xE9e \xE0 la main)"
};
var RECOMMANDATIONS = {
  fort_oui: "Fortement recommand\xE9",
  oui: "Recommand\xE9",
  reserve: "Avec r\xE9serves",
  non: "Non recommand\xE9"
};
var CRITERES_ENTRETIEN = [
  "Comp\xE9tences techniques",
  "Communication",
  "Motivation",
  "Ad\xE9quation au poste",
  "Savoir-\xEAtre"
];
function slugifier(t) {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

// src/worker/noyau.ts
var ErreurHttp = class extends Error {
  constructor(statut, message) {
    super(message);
    this.statut = statut;
  }
};
var refuser = (m = "Vous n'avez pas acc\xE8s \xE0 cette action.") => new ErreurHttp(403, m);
var introuvable = (m = "\xC9l\xE9ment introuvable.") => new ErreurHttp(404, m);
var invalide = (m) => new ErreurHttp(400, m);
var maintenant = () => (/* @__PURE__ */ new Date()).toISOString();
var uid = () => crypto.randomUUID();
function json(data, statut = 200, entetes = {}) {
  return new Response(JSON.stringify(data), {
    status: statut,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...entetes }
  });
}
async function tous(env, sql, ...p) {
  const r = await env.DB.prepare(sql).bind(...p.map(nul)).all();
  return r.results ?? [];
}
async function un(env, sql, ...p) {
  return await env.DB.prepare(sql).bind(...p.map(nul)).first() ?? null;
}
async function exec(env, sql, ...p) {
  return env.DB.prepare(sql).bind(...p.map(nul)).run();
}
function nul(v) {
  if (v === void 0) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  return v;
}
function lireJson(v, defaut) {
  if (typeof v !== "string") return defaut;
  try {
    return JSON.parse(v);
  } catch {
    return defaut;
  }
}
function texte(v, nom, { requis = false, max = 5e3, min = 0 } = {}) {
  if (v === void 0 || v === null || typeof v === "string" && v.trim() === "") {
    if (requis) throw invalide(`${nom} est obligatoire.`);
    return null;
  }
  if (typeof v !== "string" && typeof v !== "number") throw invalide(`${nom} n'est pas valide.`);
  const s = String(v).trim();
  if (s.length > max) throw invalide(`${nom} est trop long (${max} caract\xE8res au plus).`);
  if (s.length < min) throw invalide(`${nom} est trop court (${min} caract\xE8res au moins).`);
  return s;
}
function entier(v, nom, { min = -1e12, max = 1e12 } = {}) {
  if (v === void 0 || v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw invalide(`${nom} doit \xEAtre un nombre.`);
  const r = Math.round(n);
  if (r < min || r > max) throw invalide(`${nom} doit \xEAtre entre ${min} et ${max}.`);
  return r;
}
function choix(v, nom, valeurs, defaut) {
  const liste = Array.isArray(valeurs) ? valeurs : Object.keys(valeurs);
  if ((v === void 0 || v === null || v === "") && defaut !== void 0) return defaut;
  if (!liste.includes(v)) throw invalide(`${nom} n'est pas valide.`);
  return v;
}
function listeTextes(v, nom, max = 40, longueur = 80) {
  if (v === void 0 || v === null) return [];
  if (!Array.isArray(v)) throw invalide(`${nom} n'est pas valide.`);
  const r = [...new Set(v.map((x) => String(x).trim()).filter(Boolean))];
  if (r.length > max) throw invalide(`${nom} : ${max} \xE9l\xE9ments au plus.`);
  return r.map((x) => x.slice(0, longueur));
}
function email(v) {
  const s = texte(v, "L'e-mail", { requis: true, max: 200 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw invalide("L'adresse e-mail n'est pas valide.");
  return s;
}
var enc = new TextEncoder();
var hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hacherMotDePasse(mdp, sel) {
  const s = sel ?? hex(crypto.getRandomValues(new Uint8Array(16)));
  const cle = await crypto.subtle.importKey("raw", enc.encode(mdp), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(s), iterations: 1e5 }, cle, 256);
  return { hash: hex(bits), sel: s };
}
async function verifierMotDePasse(mdp, hash, sel) {
  const r = await hacherMotDePasse(mdp, sel);
  if (r.hash.length !== hash.length) return false;
  let d = 0;
  for (let i = 0; i < hash.length; i++) d |= r.hash.charCodeAt(i) ^ hash.charCodeAt(i);
  return d === 0;
}
function controlerMotDePasse(mdp) {
  if (typeof mdp !== "string" || mdp.length < 8) throw invalide("Le mot de passe doit contenir au moins 8 caract\xE8res.");
  if (mdp.length > 200) throw invalide("Le mot de passe est trop long.");
  if (!/[A-Za-z]/.test(mdp) || !/[0-9]/.test(mdp)) throw invalide("Le mot de passe doit contenir des lettres et des chiffres.");
  return mdp;
}
function jetonAleatoire() {
  return hex(crypto.getRandomValues(new Uint8Array(24)));
}
async function empreinte(t) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(t)));
}
var COOKIE = "ee_session";
var DUREE_SESSION_J = 30;
async function ouvrirSession(env, userId, agent) {
  const jeton = jetonAleatoire();
  const expire = new Date(Date.now() + DUREE_SESSION_J * 864e5).toISOString();
  await exec(env, "INSERT INTO sessions (id, utilisateur_id, expire_le, cree_le, agent) VALUES (?,?,?,?,?)", await empreinte(jeton), userId, expire, maintenant(), agent?.slice(0, 200));
  await exec(env, "UPDATE utilisateurs SET derniere_connexion = ? WHERE id = ?", maintenant(), userId);
  return `${COOKIE}=${jeton}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DUREE_SESSION_J * 86400}`;
}
var cookieFermeture = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
function lireCookie(req, nom) {
  const c = req.headers.get("cookie") ?? "";
  for (const part of c.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === nom) return v.join("=");
  }
  return null;
}
async function utilisateurSession(env, req) {
  const jeton = lireCookie(req, COOKIE);
  if (!jeton || jeton.length > 100) return null;
  const u = await un(
    env,
    `SELECT u.id, u.email, u.nom, u.role, u.statut, u.telephone, u.mdp_a_changer, s.expire_le
     FROM sessions s JOIN utilisateurs u ON u.id = s.utilisateur_id WHERE s.id = ?`,
    await empreinte(jeton)
  );
  if (!u || u.expire_le < maintenant() || u.statut !== "actif") return null;
  const { expire_le: _e, ...reste } = u;
  return reste;
}
async function fermerSession(env, req) {
  const jeton = lireCookie(req, COOKIE);
  if (jeton) await exec(env, "DELETE FROM sessions WHERE id = ?", await empreinte(jeton));
}
async function limiter(env, cle, max, minutes) {
  const depuis = new Date(Date.now() - minutes * 6e4).toISOString();
  const n = (await un(env, "SELECT COUNT(*) AS n FROM tentatives WHERE cle = ? AND cree_le > ?", cle, depuis))?.n ?? 0;
  if (n >= max) throw new ErreurHttp(429, "Trop de tentatives. Patientez quelques minutes puis r\xE9essayez.");
  await exec(env, "INSERT INTO tentatives (cle, cree_le) VALUES (?, ?)", cle, maintenant());
}
function exigerConnexion(c) {
  if (!c.user) throw new ErreurHttp(401, "Connectez-vous pour continuer.");
  return c.user;
}
function exigerRole(c, ...roles) {
  const u = exigerConnexion(c);
  if (!roles.includes(u.role)) throw refuser();
  return u;
}
async function journaliser(env, acteur, action, cibleType, cibleId, detail) {
  await exec(
    env,
    "INSERT INTO journal (id, acteur_id, action, cible_type, cible_id, detail, cree_le) VALUES (?,?,?,?,?,?,?)",
    uid(),
    acteur,
    action,
    cibleType,
    cibleId,
    detail === void 0 ? null : JSON.stringify(detail).slice(0, 2e3),
    maintenant()
  );
}
async function notifier(env, destinataires, type, titre, texteNotif, lien) {
  const ids = [...new Set(destinataires.filter(Boolean))];
  if (!ids.length) return;
  const t = maintenant();
  await env.DB.batch(
    ids.map(
      (id) => env.DB.prepare("INSERT INTO notifications (id, utilisateur_id, type, titre, texte, lien, lue, cree_le) VALUES (?,?,?,?,?,?,0,?)").bind(
        uid(),
        id,
        type,
        titre.slice(0, 200),
        texteNotif?.slice(0, 500) ?? null,
        lien ?? null,
        t
      )
    )
  );
}

// src/worker/metier.ts
async function adhesion(env, userId) {
  return un(
    env,
    `SELECT m.entreprise_id, m.role, e.nom, e.statut FROM entreprise_membres m JOIN entreprises e ON e.id = m.entreprise_id
     WHERE m.utilisateur_id = ? ORDER BY m.cree_le LIMIT 1`,
    userId
  );
}
async function exigerRecruteur(c, ecriture = false) {
  const user = exigerConnexion(c);
  if (user.role !== "recruteur" && user.role !== "admin") throw refuser();
  let ent = await adhesion(c.env, user.id);
  if (!ent && user.role === "admin") {
    const ae = await un(c.env, "SELECT id, nom, statut FROM entreprises WHERE nature = 'plateforme' LIMIT 1");
    if (ae) ent = { entreprise_id: ae.id, role: "proprietaire", nom: ae.nom, statut: ae.statut };
  }
  if (!ent) throw refuser("Votre compte n'est rattach\xE9 \xE0 aucune entreprise.");
  if (ent.statut === "suspendue") throw refuser("L'entreprise est suspendue. Contactez Agence Elite.");
  if (ecriture && ent.role === "lecteur") throw refuser("Votre r\xF4le permet seulement la consultation.");
  return { user, ent };
}
async function candidatureAccessible(c, id, cote = "tous") {
  const user = exigerConnexion(c);
  const cand = await un(
    c.env,
    `SELECT ca.id, ca.offre_id, ca.candidat_id, ca.etape, o.entreprise_id, o.titre AS offre_titre
     FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.id = ?`,
    id
  );
  if (!cand) throw introuvable("Candidature introuvable.");
  if (cote !== "entreprise" && cand.candidat_id === user.id) return { cand, cote: "candidat", user };
  if (cote !== "candidat") {
    if (user.role === "admin") return { cand, cote: "entreprise", user };
    const m = await un(c.env, "SELECT role FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?", cand.entreprise_id, user.id);
    if (m) return { cand, cote: "entreprise", user, roleMembre: m.role };
  }
  throw introuvable("Candidature introuvable.");
}
async function membresEntreprise(env, entrepriseId) {
  return (await tous(env, "SELECT utilisateur_id FROM entreprise_membres WHERE entreprise_id = ? AND role <> 'lecteur'", entrepriseId)).map(
    (m) => m.utilisateur_id
  );
}
async function administrateurs(env) {
  return (await tous(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((u) => u.id);
}
async function evenement(env, candidatureId, auteur, type, detail, visibleCandidat = false) {
  await exec(
    env,
    "INSERT INTO evenements (id, candidature_id, auteur_id, type, detail, visible_candidat, cree_le) VALUES (?,?,?,?,?,?,?)",
    uid(),
    candidatureId,
    auteur,
    type,
    detail,
    visibleCandidat ? 1 : 0,
    maintenant()
  );
}
var normaliser = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
async function calculerScore(env, candidatId, offre) {
  const p = await un(env, "SELECT * FROM profils_candidats WHERE utilisateur_id = ?", candidatId);
  const compOffre = lireJson(offre.competences, []);
  const compCand = lireJson(p?.competences, []);
  const setCand = new Set(compCand.map(normaliser));
  const communes = compOffre.filter((c) => setCand.has(normaliser(c)));
  const competences = compOffre.length ? Math.round(40 * communes.length / compOffre.length) : compCand.length ? 25 : 0;
  const tests = lireJson(offre.tests_requis, []);
  let scoreTests = 0;
  if (tests.length) {
    let somme = 0;
    for (const t of tests) {
      const r = await un(env, "SELECT MAX(pourcentage) AS m FROM passages WHERE candidat_id = ? AND test_id = ? AND statut = 'termine'", candidatId, t);
      somme += r?.m ?? 0;
    }
    scoreTests = Math.round(35 * somme / (100 * tests.length));
  } else {
    const r = await un(env, "SELECT AVG(pourcentage) AS m FROM passages WHERE candidat_id = ? AND statut = 'termine'", candidatId);
    scoreTests = r?.m != null ? Math.round(35 * r.m / 100) : 0;
  }
  let profil = 0;
  if (p) {
    if (p.cv_fichier_id) profil += 5;
    if (p.titre && p.resume) profil += 4;
    if (p.ville && p.pays) profil += 2;
    if (compCand.length >= 3) profil += 2;
    const exp = await un(env, "SELECT COUNT(*) AS n FROM experiences WHERE utilisateur_id = ?", candidatId);
    if ((exp?.n ?? 0) > 0) profil += 2;
  }
  const annees = p?.experience_annees ?? 0;
  const experience = offre.experience_min ? annees >= offre.experience_min ? 10 : Math.round(10 * annees / offre.experience_min) : 10;
  return { total: Math.min(100, competences + scoreTests + profil + experience), competences, tests: scoreTests, profil, experience, communes };
}
async function recalculerScore(env, candidatureId) {
  const ca = await un(
    env,
    "SELECT ca.candidat_id, o.competences, o.tests_requis, o.experience_min FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.id = ?",
    candidatureId
  );
  if (!ca) return null;
  const s = await calculerScore(env, ca.candidat_id, ca);
  await exec(env, "UPDATE candidatures SET score = ? WHERE id = ?", s.total, candidatureId);
  return s;
}
async function recalculerScoresCandidat(env, candidatId) {
  const ids = await tous(env, "SELECT id FROM candidatures WHERE candidat_id = ? AND etape NOT IN ('refusee','retiree','embauche')", candidatId);
  for (const { id } of ids) await recalculerScore(env, id);
}
var nomEtape = (code) => ETAPES.find((e) => e.code === code)?.nom ?? code;
var nomEtapeCandidat = (code) => ETAPES.find((e) => e.code === code)?.candidat ?? code;
async function declencherAlertes(env, offreId) {
  const o = await un(env, "SELECT id, titre, description, metier, pays, ville, contrat FROM offres WHERE id = ?", offreId);
  if (!o) return 0;
  const alertes = await tous(env, "SELECT * FROM alertes WHERE active = 1");
  const corpus = normaliser(`${o.titre} ${o.metier ?? ""} ${o.description ?? ""}`);
  const dest = [];
  for (const a of alertes) {
    if (a.pays && a.pays !== o.pays) continue;
    if (a.contrat && a.contrat !== o.contrat) continue;
    if (a.ville && normaliser(a.ville) !== normaliser(o.ville ?? "")) continue;
    if (a.mots_cles) {
      const mots = normaliser(a.mots_cles).split(/[\s,]+/).filter(Boolean);
      if (mots.length && !mots.some((m) => corpus.includes(m))) continue;
    }
    dest.push(a.candidat_id);
  }
  await notifier(env, dest, "alerte", `Nouvelle offre : ${o.titre}`, `${o.ville ?? ""} \xB7 correspond \xE0 votre alerte emploi`, `/offres/${o.id}`);
  return dest.length;
}

// src/worker/routes-admin.ts
var routesAdmin = [
  [
    "GET",
    "/api/admin/tableau-de-bord",
    async (c) => {
      exigerRole(c, "admin");
      const depuis30 = new Date(Date.now() - 30 * 864e5).toISOString();
      const [comptes, entreprises, offres, candidatures, passages, inscriptions, candParJour, aValider, journal] = await Promise.all([
        tous(c.env, "SELECT role, COUNT(*) AS n FROM utilisateurs WHERE statut = ? GROUP BY role", "actif"),
        tous(c.env, "SELECT statut, COUNT(*) AS n FROM entreprises GROUP BY statut"),
        tous(c.env, "SELECT statut, COUNT(*) AS n FROM offres GROUP BY statut"),
        tous(c.env, "SELECT etape, COUNT(*) AS n FROM candidatures GROUP BY etape"),
        un(c.env, "SELECT COUNT(*) AS n, ROUND(AVG(pourcentage)) AS moyenne FROM passages WHERE statut = 'termine'"),
        tous(c.env, "SELECT substr(cree_le, 1, 10) AS jour, role, COUNT(*) AS n FROM utilisateurs WHERE cree_le >= ? GROUP BY jour, role ORDER BY jour", depuis30),
        tous(c.env, "SELECT substr(cree_le, 1, 10) AS jour, COUNT(*) AS n FROM candidatures WHERE cree_le >= ? GROUP BY jour ORDER BY jour", depuis30),
        un(
          c.env,
          "SELECT (SELECT COUNT(*) FROM offres WHERE statut = 'en_validation') AS offres, (SELECT COUNT(*) FROM entreprises WHERE statut = 'en_attente') AS entreprises, (SELECT COUNT(*) FROM passages WHERE statut = 'a_corriger') AS corrections"
        ),
        tous(c.env, "SELECT j.action, j.cible_type, j.cree_le, u.nom FROM journal j LEFT JOIN utilisateurs u ON u.id = j.acteur_id ORDER BY j.cree_le DESC LIMIT 12")
      ]);
      return { comptes, entreprises, offres, candidatures, passages, inscriptions, candParJour, aValider, journal };
    }
  ],
  // ---------- Comptes ----------
  [
    "GET",
    "/api/admin/utilisateurs",
    async (c) => {
      exigerRole(c, "admin");
      const q = c.url.searchParams;
      const where = ["1=1"];
      const p = [];
      if (q.get("q")) where.push("(u.nom LIKE ? OR u.email LIKE ?)"), p.push(`%${q.get("q")}%`, `%${q.get("q")}%`);
      if (q.get("role")) where.push("u.role = ?"), p.push(q.get("role"));
      if (q.get("statut")) where.push("u.statut = ?"), p.push(q.get("statut"));
      return tous(
        c.env,
        `SELECT u.id, u.nom, u.email, u.telephone, u.role, u.statut, u.cree_le, u.derniere_connexion, e.nom AS entreprise,
                (SELECT COUNT(*) FROM candidatures ca WHERE ca.candidat_id = u.id) AS candidatures
         FROM utilisateurs u LEFT JOIN entreprise_membres m ON m.utilisateur_id = u.id LEFT JOIN entreprises e ON e.id = m.entreprise_id
         WHERE ${where.join(" AND ")} ORDER BY u.cree_le DESC LIMIT 300`,
        ...p
      );
    }
  ],
  [
    "PUT",
    "/api/admin/utilisateurs/:id",
    async (c) => {
      const admin = exigerRole(c, "admin");
      const b = await c.corps();
      const u = await un(c.env, "SELECT id, role FROM utilisateurs WHERE id = ?", c.params.id);
      if (!u) throw introuvable();
      if (u.id === admin.id && (b.statut === "suspendu" || b.role && b.role !== "admin")) throw invalide("Vous ne pouvez pas retirer vos propres droits.");
      if (b.statut) {
        const statut = choix(b.statut, "Le statut", ["actif", "suspendu"]);
        await exec(c.env, "UPDATE utilisateurs SET statut = ? WHERE id = ?", statut, u.id);
        if (statut === "suspendu") await exec(c.env, "DELETE FROM sessions WHERE utilisateur_id = ?", u.id);
      }
      if (b.role) {
        const role = choix(b.role, "Le r\xF4le", ["candidat", "recruteur", "admin"]);
        await exec(c.env, "UPDATE utilisateurs SET role = ? WHERE id = ?", role, u.id);
        if (role === "candidat" && !await un(c.env, "SELECT 1 FROM profils_candidats WHERE utilisateur_id = ?", u.id))
          await exec(c.env, "INSERT INTO profils_candidats (utilisateur_id, maj_le) VALUES (?,?)", u.id, maintenant());
      }
      await journaliser(c.env, admin.id, "admin.utilisateur", "utilisateur", u.id, { statut: b.statut, role: b.role });
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/utilisateurs/:id/lien-mot-de-passe",
    async (c) => {
      const admin = exigerRole(c, "admin");
      const u = await un(c.env, "SELECT id FROM utilisateurs WHERE id = ?", c.params.id);
      if (!u) throw introuvable();
      const jeton = jetonAleatoire();
      await exec(
        c.env,
        "INSERT INTO jetons (id, nature, utilisateur_id, expire_le, cree_par, cree_le) VALUES (?, 'reinitialisation', ?, ?, ?, ?)",
        await empreinte(jeton),
        u.id,
        new Date(Date.now() + 48 * 36e5).toISOString(),
        admin.id,
        maintenant()
      );
      await journaliser(c.env, admin.id, "admin.lien_mot_de_passe", "utilisateur", u.id);
      return { lien: `/mot-de-passe/nouveau?jeton=${jeton}`, expire: "48 heures" };
    }
  ],
  [
    "POST",
    "/api/admin/utilisateurs",
    async (c) => {
      const admin = exigerRole(c, "admin");
      const b = await c.corps();
      const mail = texte(b.email, "L'e-mail", { requis: true, max: 200 }).toLowerCase();
      if (await un(c.env, "SELECT 1 FROM utilisateurs WHERE email = ?", mail)) throw invalide("Un compte existe d\xE9j\xE0 avec cet e-mail.");
      const role = choix(b.role, "Le r\xF4le", ["candidat", "recruteur", "admin"]);
      const provisoire = `Ee-${jetonAleatoire().slice(0, 10)}`;
      const { hash, sel } = await hacherMotDePasse(provisoire);
      const id = crypto.randomUUID();
      await exec(c.env, "INSERT INTO utilisateurs (id, email, hash, sel, nom, role, statut, mdp_a_changer, cree_le) VALUES (?,?,?,?,?,?,?,1,?)", id, mail, hash, sel, texte(b.nom, "Le nom", { requis: true, max: 120 }), role, "actif", maintenant());
      if (role === "candidat") await exec(c.env, "INSERT INTO profils_candidats (utilisateur_id, maj_le) VALUES (?,?)", id, maintenant());
      if (role === "recruteur" && b.entrepriseId) {
        if (!await un(c.env, "SELECT 1 FROM entreprises WHERE id = ?", String(b.entrepriseId))) throw invalide("Entreprise introuvable.");
        await exec(c.env, "INSERT INTO entreprise_membres (entreprise_id, utilisateur_id, role, cree_le) VALUES (?,?,?,?)", String(b.entrepriseId), id, "proprietaire", maintenant());
      }
      await journaliser(c.env, admin.id, "admin.compte_cree", "utilisateur", id, { role });
      return { id, motDePasseProvisoire: provisoire };
    }
  ],
  // ---------- Entreprises ----------
  [
    "GET",
    "/api/admin/entreprises",
    async (c) => {
      exigerRole(c, "admin");
      return tous(
        c.env,
        `SELECT e.*, (SELECT COUNT(*) FROM entreprise_membres m WHERE m.entreprise_id = e.id) AS membres,
                (SELECT COUNT(*) FROM offres o WHERE o.entreprise_id = e.id) AS offres,
                (SELECT u.nom || ' \xB7 ' || u.email FROM entreprise_membres m JOIN utilisateurs u ON u.id = m.utilisateur_id WHERE m.entreprise_id = e.id AND m.role = 'proprietaire' LIMIT 1) AS responsable
         FROM entreprises e ORDER BY CASE e.statut WHEN 'en_attente' THEN 0 ELSE 1 END, e.cree_le DESC`
      );
    }
  ],
  [
    "PUT",
    "/api/admin/entreprises/:id",
    async (c) => {
      const admin = exigerRole(c, "admin");
      const b = await c.corps();
      const e = await un(c.env, "SELECT id, nom, nature FROM entreprises WHERE id = ?", c.params.id);
      if (!e) throw introuvable();
      const statut = choix(b.statut, "Le statut", ["en_attente", "verifiee", "suspendue"]);
      if (e.nature === "plateforme" && statut !== "verifiee") throw invalide("Le compte d'Agence Elite ne peut pas \xEAtre suspendu.");
      await exec(c.env, "UPDATE entreprises SET statut = ? WHERE id = ?", statut, e.id);
      const membres = (await tous(c.env, "SELECT utilisateur_id FROM entreprise_membres WHERE entreprise_id = ?", e.id)).map((m) => m.utilisateur_id);
      if (statut === "verifiee") await notifier(c.env, membres, "entreprise", "Votre entreprise est v\xE9rifi\xE9e", "Vos offres peuvent maintenant \xEAtre publi\xE9es.", "/recruteur");
      if (statut === "suspendue") await notifier(c.env, membres, "entreprise", "Votre compte entreprise est suspendu", "Contactez Agence Elite.", "/recruteur");
      await journaliser(c.env, admin.id, `admin.entreprise_${statut}`, "entreprise", e.id);
      return { ok: true };
    }
  ],
  // ---------- Offres ----------
  [
    "GET",
    "/api/admin/offres",
    async (c) => {
      exigerRole(c, "admin");
      const statut = c.url.searchParams.get("statut");
      return tous(
        c.env,
        `SELECT o.id, o.titre, o.statut, o.ville, o.pays, o.contrat, o.cree_le, o.publiee_le, o.a_la_une, o.vues, o.motif_refus, e.nom AS entreprise, e.statut AS entreprise_statut,
                (SELECT COUNT(*) FROM candidatures ca WHERE ca.offre_id = o.id) AS candidatures
         FROM offres o JOIN entreprises e ON e.id = o.entreprise_id ${statut ? "WHERE o.statut = ?" : ""}
         ORDER BY CASE o.statut WHEN 'en_validation' THEN 0 ELSE 1 END, o.maj_le DESC LIMIT 500`,
        ...statut ? [statut] : []
      );
    }
  ],
  [
    "POST",
    "/api/admin/offres/:id/moderation",
    async (c) => {
      const admin = exigerRole(c, "admin");
      const b = await c.corps();
      const o = await un(c.env, "SELECT id, titre, entreprise_id, auteur_id, statut FROM offres WHERE id = ?", c.params.id);
      if (!o) throw introuvable();
      const decision = choix(b.decision, "La d\xE9cision", ["publier", "refuser", "fermer", "une", "pas_une"]);
      const t = maintenant();
      if (decision === "publier") {
        await exec(c.env, "UPDATE offres SET statut = 'publiee', motif_refus = NULL, publiee_le = COALESCE(publiee_le, ?), maj_le = ? WHERE id = ?", t, t, o.id);
        await declencherAlertes(c.env, o.id);
        await notifier(c.env, [o.auteur_id], "offre", `Offre publi\xE9e : ${o.titre}`, void 0, `/recruteur/offres/${o.id}`);
      } else if (decision === "refuser") {
        const motif = texte(b.motif, "Le motif", { requis: true, max: 1e3 });
        await exec(c.env, "UPDATE offres SET statut = 'refusee', motif_refus = ?, maj_le = ? WHERE id = ?", motif, t, o.id);
        await notifier(c.env, [o.auteur_id], "offre", `Offre \xE0 corriger : ${o.titre}`, motif ?? void 0, `/recruteur/offres/${o.id}`);
      } else if (decision === "fermer") {
        await exec(c.env, "UPDATE offres SET statut = 'fermee', maj_le = ? WHERE id = ?", t, o.id);
      } else {
        await exec(c.env, "UPDATE offres SET a_la_une = ? WHERE id = ?", decision === "une" ? 1 : 0, o.id);
      }
      await journaliser(c.env, admin.id, `admin.offre_${decision}`, "offre", o.id);
      return { ok: true };
    }
  ],
  // ---------- Journal et paramètres ----------
  [
    "GET",
    "/api/admin/journal",
    async (c) => {
      exigerRole(c, "admin");
      const q = c.url.searchParams.get("q");
      return tous(
        c.env,
        `SELECT j.id, j.action, j.cible_type, j.cible_id, j.detail, j.cree_le, u.nom, u.email FROM journal j LEFT JOIN utilisateurs u ON u.id = j.acteur_id
         ${q ? "WHERE j.action LIKE ? OR u.nom LIKE ? OR u.email LIKE ?" : ""} ORDER BY j.cree_le DESC LIMIT 500`,
        ...q ? [`%${q}%`, `%${q}%`, `%${q}%`] : []
      );
    }
  ],
  [
    "GET",
    "/api/admin/parametres",
    async (c) => {
      exigerRole(c, "admin");
      const rows = await tous(c.env, "SELECT cle, valeur FROM parametres");
      return Object.fromEntries(rows.map((r) => [r.cle, r.valeur]));
    }
  ],
  [
    "PUT",
    "/api/admin/parametres",
    async (c) => {
      const admin = exigerRole(c, "admin");
      const b = await c.corps();
      const autorises = ["validation_offres", "message_accueil", "contact_email", "contact_telephone"];
      for (const [cle, v] of Object.entries(b)) {
        if (!autorises.includes(cle)) continue;
        await exec(c.env, "INSERT INTO parametres (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur", cle, String(v ?? "").slice(0, 500));
      }
      await journaliser(c.env, admin.id, "admin.parametres", "parametres", void 0, Object.keys(b));
      return { ok: true };
    }
  ],
  [
    "GET",
    "/api/parametres-publics",
    async (c) => {
      const rows = await tous(c.env, "SELECT cle, valeur FROM parametres WHERE cle IN ('message_accueil','contact_email','contact_telephone')");
      return Object.fromEntries(rows.map((r) => [r.cle, r.valeur]));
    }
  ]
];

// src/worker/routes-candidat.ts
async function profilComplet(c, id) {
  const [u, p, experiences, formations] = await Promise.all([
    un(c.env, "SELECT id, nom, email, telephone, cree_le FROM utilisateurs WHERE id = ?", id),
    un(c.env, "SELECT * FROM profils_candidats WHERE utilisateur_id = ?", id),
    tous(c.env, "SELECT * FROM experiences WHERE utilisateur_id = ? ORDER BY ordre, debut DESC", id),
    tous(c.env, "SELECT * FROM formations WHERE utilisateur_id = ? ORDER BY ordre, debut DESC", id)
  ]);
  if (!u) throw introuvable("Profil introuvable.");
  const cv = p?.cv_fichier_id ? await un(c.env, "SELECT id, nom, taille, cree_le FROM fichiers WHERE id = ?", p.cv_fichier_id) : null;
  const tests = await tous(
    c.env,
    `SELECT p.test_id, t.titre, t.categorie, MAX(p.pourcentage) AS meilleur, MAX(p.termine_le) AS dernier, MAX(p.reussi) AS reussi
     FROM passages p JOIN tests t ON t.id = p.test_id WHERE p.candidat_id = ? AND p.statut = 'termine' GROUP BY p.test_id ORDER BY dernier DESC`,
    id
  );
  return {
    ...u,
    profil: p ? { ...p, competences: lireJson(p.competences, []), langues: lireJson(p.langues, []) } : null,
    experiences,
    formations,
    cv,
    tests,
    completude: completude(p, experiences.length, formations.length)
  };
}
function completude(p, nbExp, nbForm) {
  if (!p) return { pourcentage: 0, manque: ["Profil"] };
  const points = [
    [Boolean(p.titre), "Titre du profil"],
    [Boolean(p.resume), "R\xE9sum\xE9"],
    [Boolean(p.cv_fichier_id), "CV"],
    [Boolean(p.ville && p.pays), "Ville et pays"],
    [lireJson(p.competences, []).length >= 3, "Au moins 3 comp\xE9tences"],
    [lireJson(p.langues, []).length > 0, "Langues"],
    [nbExp > 0, "Exp\xE9rience"],
    [nbForm > 0, "Formation"],
    [Boolean(p.disponibilite), "Disponibilit\xE9"]
  ];
  return { pourcentage: Math.round(100 * points.filter(([ok]) => ok).length / points.length), manque: points.filter(([ok]) => !ok).map(([, n]) => n) };
}
function lireLangues(v) {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 10).map((l) => ({ langue: String(l?.langue ?? "").slice(0, 40), niveau: String(l?.niveau ?? "").slice(0, 30) })).filter((l) => l.langue);
}
var routesCandidat = [
  ["GET", "/api/candidat/profil", async (c) => profilComplet(c, exigerRole(c, "candidat").id)],
  [
    "PUT",
    "/api/candidat/profil",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const b = await c.corps();
      const t = maintenant();
      if (!await un(c.env, "SELECT 1 FROM profils_candidats WHERE utilisateur_id = ?", u.id)) await exec(c.env, "INSERT INTO profils_candidats (utilisateur_id, maj_le) VALUES (?,?)", u.id, t);
      await exec(
        c.env,
        `UPDATE profils_candidats SET titre = ?, resume = ?, pays = ?, ville = ?, disponibilite = ?, pretentions = ?, devise = ?, mobilite = ?,
           experience_annees = ?, niveau_etudes = ?, visibilite = ?, competences = ?, langues = ?, linkedin = ?, maj_le = ? WHERE utilisateur_id = ?`,
        texte(b.titre, "Le titre", { max: 120 }),
        texte(b.resume, "Le r\xE9sum\xE9", { max: 3e3 }),
        texte(b.pays, "Le pays", { max: 2 }),
        texte(b.ville, "La ville", { max: 80 }),
        b.disponibilite ? choix(b.disponibilite, "La disponibilit\xE9", DISPONIBILITES) : null,
        entier(b.pretentions, "Les pr\xE9tentions", { min: 0, max: 1e10 }),
        texte(b.devise, "La devise", { max: 3 }),
        texte(b.mobilite, "La mobilit\xE9", { max: 200 }),
        entier(b.experience_annees, "Les ann\xE9es d'exp\xE9rience", { min: 0, max: 60 }),
        b.niveau_etudes ? choix(b.niveau_etudes, "Le niveau d'\xE9tudes", NIVEAUX_ETUDES) : null,
        choix(b.visibilite, "La visibilit\xE9", ["privee", "recruteurs"], "recruteurs"),
        JSON.stringify(listeTextes(b.competences, "Les comp\xE9tences", 40, 60)),
        JSON.stringify(lireLangues(b.langues)),
        texte(b.linkedin, "Le lien LinkedIn", { max: 200 }),
        t,
        u.id
      );
      if (b.nom || b.telephone !== void 0) {
        await exec(c.env, "UPDATE utilisateurs SET nom = COALESCE(?, nom), telephone = ? WHERE id = ?", texte(b.nom, "Le nom", { max: 120, min: 2 }), texte(b.telephone, "Le t\xE9l\xE9phone", { max: 30 }), u.id);
      }
      await recalculerScoresCandidat(c.env, u.id);
      return profilComplet(c, u.id);
    }
  ],
  // Expériences et formations : on remplace la liste entière (l'écran envoie toutes les lignes).
  [
    "PUT",
    "/api/candidat/parcours",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const b = await c.corps();
      const exps = Array.isArray(b.experiences) ? b.experiences.slice(0, 30) : [];
      const forms = Array.isArray(b.formations) ? b.formations.slice(0, 20) : [];
      const req = [c.env.DB.prepare("DELETE FROM experiences WHERE utilisateur_id = ?").bind(u.id), c.env.DB.prepare("DELETE FROM formations WHERE utilisateur_id = ?").bind(u.id)];
      exps.forEach(
        (e, i) => req.push(
          c.env.DB.prepare("INSERT INTO experiences (id, utilisateur_id, poste, entreprise, lieu, debut, fin, description, ordre) VALUES (?,?,?,?,?,?,?,?,?)").bind(
            uid(),
            u.id,
            texte(e.poste, "Le poste", { requis: true, max: 120 }),
            texte(e.entreprise, "L'entreprise", { max: 120 }),
            texte(e.lieu, "Le lieu", { max: 80 }),
            texte(e.debut, "Le d\xE9but", { max: 10 }),
            texte(e.fin, "La fin", { max: 10 }),
            texte(e.description, "La description", { max: 2e3 }),
            i
          )
        )
      );
      forms.forEach(
        (f, i) => req.push(
          c.env.DB.prepare("INSERT INTO formations (id, utilisateur_id, diplome, etablissement, debut, fin, description, ordre) VALUES (?,?,?,?,?,?,?,?)").bind(
            uid(),
            u.id,
            texte(f.diplome, "Le dipl\xF4me", { requis: true, max: 160 }),
            texte(f.etablissement, "L'\xE9tablissement", { max: 160 }),
            texte(f.debut, "Le d\xE9but", { max: 10 }),
            texte(f.fin, "La fin", { max: 10 }),
            texte(f.description, "La description", { max: 1e3 }),
            i
          )
        )
      );
      await c.env.DB.batch(req);
      await recalculerScoresCandidat(c.env, u.id);
      return profilComplet(c, u.id);
    }
  ],
  [
    "GET",
    "/api/candidat/tableau-de-bord",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const [profil, candidatures, tests, entretiens, recommandees] = await Promise.all([
        profilComplet(c, u.id),
        tous(c.env, "SELECT etape, COUNT(*) AS n FROM candidatures WHERE candidat_id = ? GROUP BY etape", u.id),
        tous(
          c.env,
          `SELECT a.id, a.date_limite, t.id AS test_id, t.titre, t.duree_minutes, o.titre AS offre FROM assignations a JOIN tests t ON t.id = a.test_id
           LEFT JOIN candidatures ca ON ca.id = a.candidature_id LEFT JOIN offres o ON o.id = ca.offre_id
           WHERE a.candidat_id = ? AND a.statut = 'a_faire' ORDER BY a.cree_le DESC`,
          u.id
        ),
        tous(
          c.env,
          `SELECT en.id, en.titre, en.debut, en.type, en.statut, o.titre AS offre FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id
           JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND en.statut IN ('planifie','confirme') AND en.debut >= ? ORDER BY en.debut LIMIT 5`,
          u.id,
          new Date(Date.now() - 36e5).toISOString()
        ),
        offresRecommandees(c, u.id)
      ]);
      return { profil, candidatures, tests, entretiens, recommandees };
    }
  ],
  [
    "GET",
    "/api/candidat/candidatures",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const rows = await tous(
        c.env,
        `SELECT ca.id, ca.etape, ca.cree_le, ca.maj_le, ca.score, o.id AS offre_id, o.titre, o.ville, o.pays, o.contrat, o.statut AS offre_statut,
                CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom,
                (SELECT COUNT(*) FROM assignations a WHERE a.candidature_id = ca.id AND a.statut = 'a_faire') AS tests_a_faire,
                cv.id AS conversation_id,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.auteur_id <> ca.candidat_id AND (cv.lu_candidat IS NULL OR m.cree_le > cv.lu_candidat)) AS messages_non_lus
         FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id
         LEFT JOIN conversations cv ON cv.candidature_id = ca.id
         WHERE ca.candidat_id = ? ORDER BY ca.maj_le DESC`,
        u.id
      );
      return rows.map((r) => ({ ...r, etape_libelle: nomEtapeCandidat(r.etape) }));
    }
  ],
  [
    "GET",
    "/api/candidat/candidatures/:id",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const ca = await un(
        c.env,
        `SELECT ca.*, o.titre, o.ville, o.pays, o.contrat, o.id AS offre_id, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
         FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id WHERE ca.id = ? AND ca.candidat_id = ?`,
        c.params.id,
        u.id
      );
      if (!ca) throw introuvable("Candidature introuvable.");
      const [evenements, tests, entretiens] = await Promise.all([
        tous(c.env, "SELECT type, detail, cree_le FROM evenements WHERE candidature_id = ? AND visible_candidat = 1 ORDER BY cree_le", ca.id),
        tous(
          c.env,
          `SELECT a.id, a.statut, a.date_limite, t.id AS test_id, t.titre, t.duree_minutes, p.pourcentage, p.reussi FROM assignations a JOIN tests t ON t.id = a.test_id
           LEFT JOIN passages p ON p.id = a.passage_id WHERE a.candidature_id = ? AND a.statut <> 'annule'`,
          ca.id
        ),
        tous(c.env, "SELECT id, titre, type, debut, duree_minutes, lieu, lien, statut FROM entretiens WHERE candidature_id = ? AND statut <> 'annule' ORDER BY debut", ca.id)
      ]);
      return { ...ca, etape_libelle: nomEtapeCandidat(ca.etape), evenements, tests, entretiens };
    }
  ],
  [
    "POST",
    "/api/offres/:id/postuler",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const b = await c.corps();
      const o = await un(c.env, "SELECT id, titre, entreprise_id, tests_requis, statut, expire_le FROM offres WHERE id = ?", c.params.id);
      if (!o || o.statut !== "publiee") throw introuvable("Cette offre n'accepte plus de candidatures.");
      if (o.expire_le && o.expire_le < maintenant().slice(0, 10)) throw invalide("Cette offre a expir\xE9.");
      if (await un(c.env, "SELECT 1 FROM candidatures WHERE offre_id = ? AND candidat_id = ?", o.id, u.id)) throw invalide("Vous avez d\xE9j\xE0 postul\xE9 \xE0 cette offre.");
      const p = await un(c.env, "SELECT cv_fichier_id FROM profils_candidats WHERE utilisateur_id = ?", u.id);
      const cv = b.cvFichierId ? String(b.cvFichierId) : p?.cv_fichier_id;
      if (cv && !await un(c.env, "SELECT 1 FROM fichiers WHERE id = ? AND proprietaire_id = ? AND nature = 'cv'", cv, u.id)) throw invalide("CV introuvable.");
      if (!cv) throw invalide("Ajoutez votre CV avant de postuler.");
      const id = uid();
      const t = maintenant();
      await exec(
        c.env,
        "INSERT INTO candidatures (id, offre_id, candidat_id, message, cv_fichier_id, etape, source, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?)",
        id,
        o.id,
        u.id,
        texte(b.message, "Le message", { max: 3e3 }),
        cv,
        "nouvelle",
        texte(b.source, "La source", { max: 40 }) ?? "site",
        t,
        t
      );
      await evenement(c.env, id, u.id, "candidature", "Candidature envoy\xE9e", true);
      const tests = lireJson(o.tests_requis, []);
      for (const testId of tests) {
        const deja = await un(c.env, "SELECT id FROM passages WHERE candidat_id = ? AND test_id = ? AND statut = 'termine' ORDER BY termine_le DESC LIMIT 1", u.id, testId);
        await exec(
          c.env,
          "INSERT INTO assignations (id, test_id, candidat_id, candidature_id, assigne_par, date_limite, statut, passage_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?)",
          uid(),
          testId,
          u.id,
          id,
          null,
          new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
          deja ? "termine" : "a_faire",
          deja?.id ?? null,
          t
        );
      }
      await recalculerScore(c.env, id);
      await notifier(c.env, await membresEntreprise(c.env, o.entreprise_id), "candidature", `Nouvelle candidature : ${o.titre}`, c.user.nom, `/recruteur/candidatures/${id}`);
      await journaliser(c.env, u.id, "candidature.creee", "candidature", id);
      return { id, testsAFaire: tests.length };
    }
  ],
  [
    "POST",
    "/api/candidat/candidatures/:id/retirer",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const ca = await un(c.env, "SELECT ca.id, ca.etape, o.entreprise_id, o.titre FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.id = ? AND ca.candidat_id = ?", c.params.id, u.id);
      if (!ca) throw introuvable();
      if (["embauche", "refusee", "retiree"].includes(ca.etape)) throw invalide("Cette candidature est d\xE9j\xE0 close.");
      await exec(c.env, "UPDATE candidatures SET etape = 'retiree', maj_le = ? WHERE id = ?", maintenant(), ca.id);
      await exec(c.env, "UPDATE assignations SET statut = 'annule' WHERE candidature_id = ? AND statut = 'a_faire'", ca.id);
      await evenement(c.env, ca.id, u.id, "etape", "Candidature retir\xE9e par le candidat", true);
      await notifier(c.env, await membresEntreprise(c.env, ca.entreprise_id), "candidature", `Candidature retir\xE9e : ${ca.titre}`, u.nom, `/recruteur/candidatures/${ca.id}`);
      return { ok: true };
    }
  ],
  // ---------- Favoris et alertes ----------
  [
    "GET",
    "/api/candidat/favoris",
    async (c) => {
      const u = exigerRole(c, "candidat");
      return tous(
        c.env,
        `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, o.statut, o.publiee_le, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
         FROM favoris f JOIN offres o ON o.id = f.cible_id JOIN entreprises e ON e.id = o.entreprise_id WHERE f.utilisateur_id = ? AND f.nature = 'offre' ORDER BY f.cree_le DESC`,
        u.id
      );
    }
  ],
  [
    "POST",
    "/api/candidat/favoris/:id",
    async (c) => {
      const u = exigerRole(c, "candidat");
      if (!await un(c.env, "SELECT 1 FROM offres WHERE id = ?", c.params.id)) throw introuvable();
      await exec(c.env, "INSERT OR IGNORE INTO favoris (utilisateur_id, nature, cible_id, cree_le) VALUES (?, 'offre', ?, ?)", u.id, c.params.id, maintenant());
      return { ok: true };
    }
  ],
  [
    "DELETE",
    "/api/candidat/favoris/:id",
    async (c) => {
      const u = exigerRole(c, "candidat");
      await exec(c.env, "DELETE FROM favoris WHERE utilisateur_id = ? AND nature = 'offre' AND cible_id = ?", u.id, c.params.id);
      return { ok: true };
    }
  ],
  ["GET", "/api/candidat/alertes", async (c) => tous(c.env, "SELECT * FROM alertes WHERE candidat_id = ? ORDER BY cree_le DESC", exigerRole(c, "candidat").id)],
  [
    "POST",
    "/api/candidat/alertes",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const b = await c.corps();
      const n = (await un(c.env, "SELECT COUNT(*) AS n FROM alertes WHERE candidat_id = ?", u.id))?.n ?? 0;
      if (n >= 10) throw invalide("10 alertes au plus.");
      const mots = texte(b.mots_cles, "Les mots-cl\xE9s", { max: 120 });
      const pays = texte(b.pays, "Le pays", { max: 2 });
      const ville = texte(b.ville, "La ville", { max: 80 });
      const contrat = texte(b.contrat, "Le contrat", { max: 20 });
      if (!mots && !pays && !ville && !contrat) throw invalide("Indiquez au moins un crit\xE8re.");
      const id = uid();
      await exec(c.env, "INSERT INTO alertes (id, candidat_id, mots_cles, pays, ville, contrat, active, cree_le) VALUES (?,?,?,?,?,?,1,?)", id, u.id, mots, pays, ville, contrat, maintenant());
      return { id };
    }
  ],
  [
    "DELETE",
    "/api/candidat/alertes/:id",
    async (c) => {
      const u = exigerRole(c, "candidat");
      await exec(c.env, "DELETE FROM alertes WHERE id = ? AND candidat_id = ?", c.params.id, u.id);
      return { ok: true };
    }
  ],
  // ---------- Entretiens ----------
  [
    "GET",
    "/api/candidat/entretiens",
    async (c) => {
      const u = exigerRole(c, "candidat");
      return tous(
        c.env,
        `SELECT en.id, en.titre, en.type, en.debut, en.duree_minutes, en.lieu, en.lien, en.statut, en.message_candidat, o.titre AS offre,
                CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
         FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id
         WHERE ca.candidat_id = ? AND en.statut <> 'annule' ORDER BY en.debut DESC`,
        u.id
      );
    }
  ],
  [
    "POST",
    "/api/candidat/entretiens/:id/reponse",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const b = await c.corps();
      const en = await un(
        c.env,
        "SELECT en.*, ca.id AS cid, o.entreprise_id, o.titre AS offre FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id WHERE en.id = ? AND ca.candidat_id = ?",
        c.params.id,
        u.id
      );
      if (!en) throw introuvable();
      if (!["planifie", "confirme", "decline"].includes(en.statut)) throw invalide("Cet entretien ne peut plus \xEAtre modifi\xE9.");
      const statut = choix(b.reponse, "La r\xE9ponse", ["confirme", "decline"]);
      await exec(c.env, "UPDATE entretiens SET statut = ?, message_candidat = ? WHERE id = ?", statut, texte(b.message, "Le message", { max: 500 }), en.id);
      await evenement(c.env, en.cid, u.id, "entretien", statut === "confirme" ? "Entretien confirm\xE9 par le candidat" : "Entretien d\xE9clin\xE9 par le candidat", true);
      await notifier(
        c.env,
        [en.organisateur_id, ...lireJson(en.participants, [])],
        "entretien",
        `${statut === "confirme" ? "Entretien confirm\xE9" : "Entretien d\xE9clin\xE9"} : ${u.nom}`,
        en.offre,
        `/recruteur/entretiens`
      );
      return { ok: true };
    }
  ]
];
async function offresRecommandees(c, userId) {
  const p = await un(c.env, "SELECT competences, pays, titre FROM profils_candidats WHERE utilisateur_id = ?", userId);
  const comp = lireJson(p?.competences, []);
  const offres = await tous(
    c.env,
    `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, o.competences, o.publiee_le, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
     FROM offres o JOIN entreprises e ON e.id = o.entreprise_id
     WHERE o.statut = 'publiee' AND (o.expire_le IS NULL OR o.expire_le >= ?) AND o.id NOT IN (SELECT offre_id FROM candidatures WHERE candidat_id = ?)
     ORDER BY o.publiee_le DESC LIMIT 60`,
    maintenant().slice(0, 10),
    userId
  );
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const set = new Set(comp.map(norm));
  const titre = norm(p?.titre ?? "");
  return offres.map((o) => {
    const oc = lireJson(o.competences, []);
    const communes = oc.filter((x) => set.has(norm(x))).length;
    let s = oc.length ? 60 * communes / oc.length : 0;
    if (p?.pays && o.pays === p.pays) s += 20;
    if (titre && titre.split(/\s+/).some((m) => m.length > 3 && norm(o.titre).includes(m))) s += 20;
    return { ...o, competences: void 0, pertinence: Math.round(s) };
  }).sort((a, b) => b.pertinence - a.pertinence).slice(0, 6);
}

// src/worker/routes-recruteur.ts
var ETAPES_CODES = ETAPES.map((e) => e.code);
async function offreDeLEntreprise(c, id, ecriture = false) {
  const { user, ent } = await exigerRecruteur(c, ecriture);
  const o = await un(c.env, "SELECT * FROM offres WHERE id = ?", id);
  if (!o || o.entreprise_id !== ent.entreprise_id && user.role !== "admin") throw introuvable("Offre introuvable.");
  return { user, ent, o };
}
function lireOffre(b) {
  return {
    titre: texte(b.titre, "Le titre", { requis: true, max: 140, min: 3 }),
    metier: texte(b.metier, "Le m\xE9tier", { max: 80 }),
    description: texte(b.description, "La description", { requis: true, max: 8e3, min: 30 }),
    missions: texte(b.missions, "Les missions", { max: 6e3 }),
    profil: texte(b.profil, "Le profil", { max: 6e3 }),
    competences: JSON.stringify(listeTextes(b.competences, "Les comp\xE9tences", 25, 60)),
    pays: texte(b.pays, "Le pays", { requis: true, max: 2 }),
    ville: texte(b.ville, "La ville", { requis: true, max: 80 }),
    contrat: choix(b.contrat, "Le contrat", CONTRATS),
    teletravail: choix(b.teletravail, "Le t\xE9l\xE9travail", TELETRAVAIL, "non"),
    salaire_min: entier(b.salaire_min, "Le salaire minimum", { min: 0, max: 1e10 }),
    salaire_max: entier(b.salaire_max, "Le salaire maximum", { min: 0, max: 1e10 }),
    devise: texte(b.devise, "La devise", { max: 3 }) ?? "XAF",
    experience_min: entier(b.experience_min, "L'exp\xE9rience minimum", { min: 0, max: 40 }),
    niveau_etudes: b.niveau_etudes ? choix(b.niveau_etudes, "Le niveau d'\xE9tudes", NIVEAUX_ETUDES) : null,
    tests_requis: JSON.stringify(listeTextes(b.tests_requis, "Les tests", 5, 60)),
    confidentielle: b.confidentielle ? 1 : 0,
    expire_le: texte(b.expire_le, "La date d'expiration", { max: 10 })
  };
}
async function verifierTests(c, entrepriseId, ids) {
  for (const id of lireJson(ids, [])) {
    const t = await un(c.env, "SELECT entreprise_id, public, statut FROM tests WHERE id = ?", id);
    if (!t || t.statut !== "publie" || t.entreprise_id && t.entreprise_id !== entrepriseId && !t.public) throw invalide("Un des tests choisis est introuvable ou non publi\xE9.");
  }
}
var routesRecruteur = [
  // ---------- Entreprise et équipe ----------
  [
    "GET",
    "/api/recruteur/entreprise",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const e = await un(c.env, "SELECT * FROM entreprises WHERE id = ?", ent.entreprise_id);
      const membres = await tous(
        c.env,
        "SELECT u.id, u.nom, u.email, m.role, m.cree_le, u.derniere_connexion FROM entreprise_membres m JOIN utilisateurs u ON u.id = m.utilisateur_id WHERE m.entreprise_id = ? ORDER BY m.cree_le",
        ent.entreprise_id
      );
      const invitations = await tous(c.env, "SELECT email, role, expire_le, cree_le FROM jetons WHERE nature = 'invitation' AND entreprise_id = ? AND utilise_le IS NULL AND expire_le > ?", ent.entreprise_id, maintenant());
      return { entreprise: e, membres, invitations, monRole: ent.role };
    }
  ],
  [
    "PUT",
    "/api/recruteur/entreprise",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      if (ent.role !== "proprietaire") throw refuser("Seul le responsable du compte entreprise peut modifier sa fiche.");
      const b = await c.corps();
      await exec(
        c.env,
        "UPDATE entreprises SET nom = ?, secteur = ?, taille = ?, pays = ?, ville = ?, site = ?, description = ?, logo_fichier_id = COALESCE(?, logo_fichier_id) WHERE id = ?",
        texte(b.nom, "Le nom", { requis: true, max: 120, min: 2 }),
        texte(b.secteur, "Le secteur", { max: 80 }),
        texte(b.taille, "La taille", { max: 30 }),
        texte(b.pays, "Le pays", { max: 2 }),
        texte(b.ville, "La ville", { max: 80 }),
        texte(b.site, "Le site", { max: 200 }),
        texte(b.description, "La description", { max: 4e3 }),
        b.logo_fichier_id ? String(b.logo_fichier_id) : null,
        ent.entreprise_id
      );
      await journaliser(c.env, user.id, "entreprise.modifiee", "entreprise", ent.entreprise_id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/recruteur/invitations",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      if (ent.role !== "proprietaire") throw refuser("Seul le responsable du compte entreprise peut inviter des coll\xE8gues.");
      const b = await c.corps();
      const mail = texte(b.email, "L'e-mail", { requis: true, max: 200 }).toLowerCase();
      const role = choix(b.role, "Le r\xF4le", ["recruteur", "lecteur", "proprietaire"], "recruteur");
      const jeton = jetonAleatoire();
      await exec(
        c.env,
        "INSERT INTO jetons (id, nature, entreprise_id, email, role, expire_le, cree_par, cree_le) VALUES (?, 'invitation', ?, ?, ?, ?, ?, ?)",
        await empreinte(jeton),
        ent.entreprise_id,
        mail,
        role,
        new Date(Date.now() + 7 * 864e5).toISOString(),
        user.id,
        maintenant()
      );
      await journaliser(c.env, user.id, "invitation.creee", "entreprise", ent.entreprise_id, { email: mail, role });
      return { lien: `/inscription?invitation=${jeton}`, expire: "7 jours" };
    }
  ],
  [
    "PUT",
    "/api/recruteur/membres/:id",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      if (ent.role !== "proprietaire") throw refuser();
      const b = await c.corps();
      if (c.params.id === user.id) throw invalide("Vous ne pouvez pas modifier votre propre r\xF4le.");
      if (b.retirer) {
        await exec(c.env, "DELETE FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?", ent.entreprise_id, c.params.id);
        await exec(c.env, "DELETE FROM sessions WHERE utilisateur_id = ?", c.params.id);
      } else {
        await exec(c.env, "UPDATE entreprise_membres SET role = ? WHERE entreprise_id = ? AND utilisateur_id = ?", choix(b.role, "Le r\xF4le", ["recruteur", "lecteur", "proprietaire"]), ent.entreprise_id, c.params.id);
      }
      await journaliser(c.env, user.id, b.retirer ? "membre.retire" : "membre.role", "utilisateur", c.params.id);
      return { ok: true };
    }
  ],
  // ---------- Tableau de bord ----------
  [
    "GET",
    "/api/recruteur/tableau-de-bord",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const e = ent.entreprise_id;
      const [offres, etapes, recentes, entretiens, parJour, sources, delai, performance] = await Promise.all([
        tous(c.env, "SELECT statut, COUNT(*) AS n FROM offres WHERE entreprise_id = ? GROUP BY statut", e),
        tous(c.env, "SELECT ca.etape, COUNT(*) AS n FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE o.entreprise_id = ? GROUP BY ca.etape", e),
        tous(
          c.env,
          `SELECT ca.id, ca.etape, ca.score, ca.cree_le, u.nom, o.titre FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
           WHERE o.entreprise_id = ? ORDER BY ca.cree_le DESC LIMIT 8`,
          e
        ),
        tous(
          c.env,
          `SELECT en.id, en.titre, en.debut, en.type, en.statut, u.nom FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id
           JOIN utilisateurs u ON u.id = ca.candidat_id WHERE o.entreprise_id = ? AND en.debut >= ? AND en.statut IN ('planifie','confirme') ORDER BY en.debut LIMIT 6`,
          e,
          new Date(Date.now() - 36e5).toISOString()
        ),
        tous(
          c.env,
          `SELECT substr(ca.cree_le, 1, 10) AS jour, COUNT(*) AS n FROM candidatures ca JOIN offres o ON o.id = ca.offre_id
           WHERE o.entreprise_id = ? AND ca.cree_le >= ? GROUP BY jour ORDER BY jour`,
          e,
          new Date(Date.now() - 30 * 864e5).toISOString()
        ),
        tous(c.env, "SELECT COALESCE(ca.source, ca.origine) AS source, COUNT(*) AS n FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE o.entreprise_id = ? GROUP BY 1", e),
        un(
          c.env,
          `SELECT AVG(julianday(ev.cree_le) - julianday(ca.cree_le)) AS j FROM candidatures ca JOIN offres o ON o.id = ca.offre_id
           JOIN evenements ev ON ev.candidature_id = ca.id AND ev.type = 'etape' AND ev.detail LIKE '%Embauch%' WHERE o.entreprise_id = ?`,
          e
        ),
        tous(
          c.env,
          `SELECT o.id, o.titre, o.statut, o.vues, COUNT(ca.id) AS candidatures, SUM(CASE WHEN ca.etape IN ('entretien','offre','embauche') THEN 1 ELSE 0 END) AS avancees,
                  ROUND(AVG(ca.score)) AS score_moyen
           FROM offres o LEFT JOIN candidatures ca ON ca.offre_id = o.id WHERE o.entreprise_id = ? AND o.statut IN ('publiee','fermee','en_validation')
           GROUP BY o.id ORDER BY o.publiee_le DESC LIMIT 10`,
          e
        )
      ]);
      return { entreprise: ent, offres, etapes, recentes, entretiens, parJour, sources, delaiEmbaucheJours: delai?.j ? Math.round(delai.j) : null, performance };
    }
  ],
  // ---------- Offres ----------
  [
    "GET",
    "/api/recruteur/offres",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      return tous(
        c.env,
        `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, o.statut, o.motif_refus, o.publiee_le, o.expire_le, o.cree_le, o.maj_le, o.vues, o.a_la_une,
                COUNT(ca.id) AS candidatures, SUM(CASE WHEN ca.etape = 'nouvelle' THEN 1 ELSE 0 END) AS nouvelles
         FROM offres o LEFT JOIN candidatures ca ON ca.offre_id = o.id WHERE o.entreprise_id = ? GROUP BY o.id ORDER BY o.maj_le DESC`,
        ent.entreprise_id
      );
    }
  ],
  [
    "POST",
    "/api/recruteur/offres",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const b = await c.corps();
      const o = lireOffre(b);
      await verifierTests(c, ent.entreprise_id, o.tests_requis);
      const id = uid();
      const t = maintenant();
      await exec(
        c.env,
        `INSERT INTO offres (id, entreprise_id, auteur_id, titre, slug, metier, description, missions, profil, competences, pays, ville, contrat, teletravail,
           salaire_min, salaire_max, devise, experience_min, niveau_etudes, tests_requis, confidentielle, statut, expire_le, cree_le, maj_le)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'brouillon',?,?,?)`,
        id,
        ent.entreprise_id,
        user.id,
        o.titre,
        `${slugifier(o.titre)}-${id.slice(0, 6)}`,
        o.metier,
        o.description,
        o.missions,
        o.profil,
        o.competences,
        o.pays,
        o.ville,
        o.contrat,
        o.teletravail,
        o.salaire_min,
        o.salaire_max,
        o.devise,
        o.experience_min,
        o.niveau_etudes,
        o.tests_requis,
        o.confidentielle,
        o.expire_le,
        t,
        t
      );
      await journaliser(c.env, user.id, "offre.creee", "offre", id);
      return { id };
    }
  ],
  [
    "GET",
    "/api/recruteur/offres/:id",
    async (c) => {
      const { o } = await offreDeLEntreprise(c, c.params.id);
      return { ...o, competences: lireJson(o.competences, []), tests_requis: lireJson(o.tests_requis, []) };
    }
  ],
  [
    "PUT",
    "/api/recruteur/offres/:id",
    async (c) => {
      const { user, ent, o: avant } = await offreDeLEntreprise(c, c.params.id, true);
      const o = lireOffre(await c.corps());
      await verifierTests(c, ent.entreprise_id, o.tests_requis);
      await exec(
        c.env,
        `UPDATE offres SET titre = ?, metier = ?, description = ?, missions = ?, profil = ?, competences = ?, pays = ?, ville = ?, contrat = ?, teletravail = ?,
           salaire_min = ?, salaire_max = ?, devise = ?, experience_min = ?, niveau_etudes = ?, tests_requis = ?, confidentielle = ?, expire_le = ?, maj_le = ? WHERE id = ?`,
        o.titre,
        o.metier,
        o.description,
        o.missions,
        o.profil,
        o.competences,
        o.pays,
        o.ville,
        o.contrat,
        o.teletravail,
        o.salaire_min,
        o.salaire_max,
        o.devise,
        o.experience_min,
        o.niveau_etudes,
        o.tests_requis,
        o.confidentielle,
        o.expire_le,
        maintenant(),
        avant.id
      );
      await journaliser(c.env, user.id, "offre.modifiee", "offre", avant.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/recruteur/offres/:id/statut",
    async (c) => {
      const { user, ent, o } = await offreDeLEntreprise(c, c.params.id, true);
      const b = await c.corps();
      const cible = choix(b.statut, "Le statut", ["publiee", "fermee", "archivee", "brouillon"]);
      const t = maintenant();
      let statut = cible;
      if (cible === "publiee") {
        const validation = (await un(c.env, "SELECT valeur FROM parametres WHERE cle = 'validation_offres'"))?.valeur !== "false";
        const entreprise = await un(c.env, "SELECT statut, nature FROM entreprises WHERE id = ?", ent.entreprise_id);
        const directe = user.role === "admin" || entreprise?.nature === "plateforme" || !validation && entreprise?.statut === "verifiee";
        statut = directe ? "publiee" : "en_validation";
      }
      await exec(c.env, "UPDATE offres SET statut = ?, motif_refus = NULL, publiee_le = CASE WHEN ? = 'publiee' THEN COALESCE(publiee_le, ?) ELSE publiee_le END, maj_le = ? WHERE id = ?", statut, statut, t, t, o.id);
      if (statut === "publiee") await declencherAlertes(c.env, o.id);
      if (statut === "en_validation") await notifier(c.env, await administrateurs(c.env), "offre", `Offre \xE0 valider : ${o.titre}`, ent.nom, "/admin/offres");
      await journaliser(c.env, user.id, `offre.${statut}`, "offre", o.id);
      return { statut };
    }
  ],
  [
    "POST",
    "/api/recruteur/offres/:id/dupliquer",
    async (c) => {
      const { user, o } = await offreDeLEntreprise(c, c.params.id, true);
      const id = uid();
      const t = maintenant();
      await exec(
        c.env,
        `INSERT INTO offres (id, entreprise_id, auteur_id, titre, slug, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, salaire_min,
          salaire_max, devise, experience_min, niveau_etudes, tests_requis, confidentielle, statut, cree_le, maj_le)
         SELECT ?, entreprise_id, ?, titre || ' (copie)', ?, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, salaire_min, salaire_max,
          devise, experience_min, niveau_etudes, tests_requis, confidentielle, 'brouillon', ?, ? FROM offres WHERE id = ?`,
        id,
        user.id,
        `${o.slug}-copie-${id.slice(0, 4)}`,
        t,
        t,
        o.id
      );
      return { id };
    }
  ],
  // ---------- Suivi des candidatures (pipeline) ----------
  [
    "GET",
    "/api/recruteur/candidatures",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const q = c.url.searchParams;
      const where = ["o.entreprise_id = ?"];
      const p = [ent.entreprise_id];
      if (q.get("offre")) where.push("ca.offre_id = ?"), p.push(q.get("offre"));
      if (q.get("etape")) where.push("ca.etape = ?"), p.push(q.get("etape"));
      if (q.get("q")) where.push("(u.nom LIKE ? OR u.email LIKE ? OR pc.titre LIKE ?)"), p.push(`%${q.get("q")}%`, `%${q.get("q")}%`, `%${q.get("q")}%`);
      const rows = await tous(
        c.env,
        `SELECT ca.id, ca.etape, ca.score, ca.cree_le, ca.maj_le, ca.offre_id, o.titre AS offre, u.id AS candidat_id, u.nom, pc.titre AS profil_titre, pc.ville, pc.pays,
                pc.experience_annees,
                (SELECT COUNT(*) FROM assignations a WHERE a.candidature_id = ca.id AND a.statut = 'a_faire') AS tests_en_attente,
                (SELECT ROUND(AVG(p.pourcentage)) FROM assignations a JOIN passages p ON p.id = a.passage_id WHERE a.candidature_id = ca.id) AS resultat_tests,
                (SELECT ROUND(AVG(ev.note_globale), 1) FROM evaluations ev WHERE ev.candidature_id = ca.id) AS evaluation,
                (SELECT COUNT(*) FROM notes n WHERE n.candidature_id = ca.id) AS notes
         FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
         LEFT JOIN profils_candidats pc ON pc.utilisateur_id = ca.candidat_id
         WHERE ${where.join(" AND ")} ORDER BY ca.score DESC, ca.cree_le DESC LIMIT 500`,
        ...p
      );
      return rows;
    }
  ],
  [
    "GET",
    "/api/recruteur/candidatures/:id",
    async (c) => {
      const { cand } = await candidatureAccessible(c, c.params.id, "entreprise");
      const ca = await un(c.env, "SELECT * FROM candidatures WHERE id = ?", cand.id);
      const offre = await un(c.env, "SELECT id, titre, competences, tests_requis, experience_min, entreprise_id FROM offres WHERE id = ?", cand.offre_id);
      const [candidat, evenements, notes, tests, entretiens, evaluations, conversation, viviers, score] = await Promise.all([
        profilComplet(c, cand.candidat_id),
        tous(c.env, "SELECT ev.type, ev.detail, ev.cree_le, u.nom AS auteur FROM evenements ev LEFT JOIN utilisateurs u ON u.id = ev.auteur_id WHERE ev.candidature_id = ? ORDER BY ev.cree_le DESC", cand.id),
        tous(c.env, "SELECT n.id, n.texte, n.cree_le, u.nom AS auteur FROM notes n JOIN utilisateurs u ON u.id = n.auteur_id WHERE n.candidature_id = ? ORDER BY n.cree_le DESC", cand.id),
        tous(
          c.env,
          `SELECT a.id, a.statut, a.date_limite, a.cree_le, t.id AS test_id, t.titre, t.seuil, p.pourcentage, p.reussi, p.termine_le, p.statut AS passage_statut, p.id AS passage_id
           FROM assignations a JOIN tests t ON t.id = a.test_id LEFT JOIN passages p ON p.id = a.passage_id WHERE a.candidature_id = ? ORDER BY a.cree_le`,
          cand.id
        ),
        tous(c.env, "SELECT * FROM entretiens WHERE candidature_id = ? ORDER BY debut DESC", cand.id),
        tous(c.env, "SELECT ev.*, u.nom AS evaluateur FROM evaluations ev JOIN utilisateurs u ON u.id = ev.evaluateur_id WHERE ev.candidature_id = ? ORDER BY ev.cree_le DESC", cand.id),
        un(c.env, "SELECT id FROM conversations WHERE candidature_id = ?", cand.id),
        tous(c.env, "SELECT v.id, v.nom, (SELECT 1 FROM vivier_membres vm WHERE vm.vivier_id = v.id AND vm.candidat_id = ?) AS membre FROM viviers v WHERE v.entreprise_id = ?", cand.candidat_id, offre.entreprise_id),
        calculerScore(c.env, cand.candidat_id, offre)
      ]);
      return {
        candidature: { ...ca, etape_libelle: nomEtape(ca.etape) },
        offre: { ...offre, competences: lireJson(offre.competences, []) },
        candidat,
        evenements,
        notes,
        tests,
        entretiens: entretiens.map((e) => ({ ...e, participants: lireJson(e.participants, []) })),
        evaluations: evaluations.map((e) => ({ ...e, criteres: lireJson(e.criteres, []) })),
        conversationId: conversation?.id ?? null,
        viviers,
        score
      };
    }
  ],
  [
    "POST",
    "/api/recruteur/candidatures/:id/etape",
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, "entreprise");
      if (acces.roleMembre === "lecteur") throw refuser();
      const b = await c.corps();
      const etape = choix(b.etape, "L'\xE9tape", ETAPES_CODES.filter((e) => e !== "retiree"));
      if (acces.cand.etape === "retiree") throw invalide("Le candidat a retir\xE9 sa candidature.");
      if (etape === acces.cand.etape) return { ok: true };
      await exec(c.env, "UPDATE candidatures SET etape = ?, maj_le = ? WHERE id = ?", etape, maintenant(), acces.cand.id);
      await evenement(c.env, acces.cand.id, acces.user.id, "etape", `${nomEtape(acces.cand.etape)} \u2192 ${nomEtape(etape)}`, false);
      await evenement(c.env, acces.cand.id, acces.user.id, "statut", nomEtapeCandidat(etape), true);
      const message = texte(b.message, "Le message", { max: 2e3 });
      if (message) await envoyerMessage(c, acces.cand.id, acces.user.id, message);
      await notifier(c.env, [acces.cand.candidat_id], "candidature", `Votre candidature : ${nomEtapeCandidat(etape)}`, acces.cand.offre_titre, `/espace/candidatures/${acces.cand.id}`);
      if (etape === "refusee" || etape === "embauche") await exec(c.env, "UPDATE assignations SET statut = 'annule' WHERE candidature_id = ? AND statut = 'a_faire'", acces.cand.id);
      await journaliser(c.env, acces.user.id, "candidature.etape", "candidature", acces.cand.id, { etape });
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/recruteur/candidatures/:id/notes",
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, "entreprise");
      const b = await c.corps();
      const id = uid();
      await exec(c.env, "INSERT INTO notes (id, candidature_id, auteur_id, texte, cree_le) VALUES (?,?,?,?,?)", id, acces.cand.id, acces.user.id, texte(b.texte, "La note", { requis: true, max: 4e3 }), maintenant());
      return { id };
    }
  ],
  [
    "POST",
    "/api/recruteur/candidatures/:id/tests",
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, "entreprise");
      if (acces.roleMembre === "lecteur") throw refuser();
      const b = await c.corps();
      const test = await un(c.env, "SELECT id, titre, entreprise_id, public FROM tests WHERE id = ? AND statut = 'publie'", String(b.testId ?? ""));
      if (!test || test.entreprise_id && test.entreprise_id !== acces.cand.entreprise_id && !test.public) throw invalide("Test introuvable.");
      if (await un(c.env, "SELECT 1 FROM assignations WHERE candidature_id = ? AND test_id = ? AND statut = 'a_faire'", acces.cand.id, test.id)) throw invalide("Ce test est d\xE9j\xE0 demand\xE9.");
      const id = uid();
      await exec(
        c.env,
        "INSERT INTO assignations (id, test_id, candidat_id, candidature_id, assigne_par, date_limite, statut, cree_le) VALUES (?,?,?,?,?,?,?,?)",
        id,
        test.id,
        acces.cand.candidat_id,
        acces.cand.id,
        acces.user.id,
        texte(b.dateLimite, "La date limite", { max: 10 }) ?? new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
        "a_faire",
        maintenant()
      );
      if (["nouvelle", "preselection"].includes(acces.cand.etape)) await exec(c.env, "UPDATE candidatures SET etape = 'test', maj_le = ? WHERE id = ?", maintenant(), acces.cand.id);
      await evenement(c.env, acces.cand.id, acces.user.id, "test", `Test demand\xE9 : ${test.titre}`, true);
      await notifier(c.env, [acces.cand.candidat_id], "test", `Test \xE0 passer : ${test.titre}`, acces.cand.offre_titre, "/espace/tests");
      return { id };
    }
  ],
  [
    "POST",
    "/api/recruteur/candidatures/:id/evaluations",
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id, "entreprise");
      const b = await c.corps();
      const criteres = (Array.isArray(b.criteres) ? b.criteres : []).slice(0, 12).map((x) => ({ nom: String(x?.nom ?? "").slice(0, 60), note: Math.max(1, Math.min(5, Number(x?.note) || 0)) })).filter((x) => x.nom && x.note);
      if (!criteres.length) throw invalide("Notez au moins un crit\xE8re.");
      const moyenne = Math.round(10 * criteres.reduce((s, x) => s + x.note, 0) / criteres.length) / 10;
      const entretienId = b.entretienId ? String(b.entretienId) : null;
      if (entretienId && !await un(c.env, "SELECT 1 FROM entretiens WHERE id = ? AND candidature_id = ?", entretienId, acces.cand.id)) throw invalide("Entretien introuvable.");
      const id = uid();
      await exec(
        c.env,
        "INSERT INTO evaluations (id, entretien_id, candidature_id, evaluateur_id, criteres, note_globale, recommandation, commentaire, cree_le) VALUES (?,?,?,?,?,?,?,?,?)",
        id,
        entretienId,
        acces.cand.id,
        acces.user.id,
        JSON.stringify(criteres),
        moyenne,
        choix(b.recommandation, "La recommandation", RECOMMANDATIONS),
        texte(b.commentaire, "Le commentaire", { max: 4e3 }),
        maintenant()
      );
      if (entretienId) await exec(c.env, "UPDATE entretiens SET statut = 'termine' WHERE id = ? AND statut IN ('planifie','confirme')", entretienId);
      await evenement(c.env, acces.cand.id, acces.user.id, "evaluation", `\xC9valuation : ${moyenne}/5 (${RECOMMANDATIONS[b.recommandation]})`, false);
      return { id, moyenne };
    }
  ],
  // ---------- Entretiens ----------
  [
    "GET",
    "/api/recruteur/entretiens",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const rows = await tous(
        c.env,
        `SELECT en.*, u.nom AS candidat, o.titre AS offre, ca.id AS candidature_id,
                (SELECT COUNT(*) FROM evaluations ev WHERE ev.entretien_id = en.id) AS evaluations
         FROM entretiens en JOIN candidatures ca ON ca.id = en.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
         WHERE o.entreprise_id = ? ORDER BY en.debut DESC LIMIT 300`,
        ent.entreprise_id
      );
      return rows.map((r) => ({ ...r, participants: lireJson(r.participants, []) }));
    }
  ],
  [
    "POST",
    "/api/recruteur/entretiens",
    async (c) => {
      const b = await c.corps();
      const acces = await candidatureAccessible(c, String(b.candidatureId ?? ""), "entreprise");
      if (acces.roleMembre === "lecteur") throw refuser();
      const debut = texte(b.debut, "La date", { requis: true, max: 30 });
      if (Number.isNaN(Date.parse(debut))) throw invalide("La date de l'entretien n'est pas valide.");
      const type = choix(b.type, "Le type", ["visio", "telephone", "presentiel"]);
      const participants = listeTextes(b.participants, "Les participants", 10, 60);
      for (const p of participants) if (!await un(c.env, "SELECT 1 FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?", acces.cand.entreprise_id, p)) throw invalide("Participant inconnu.");
      const id = uid();
      await exec(
        c.env,
        "INSERT INTO entretiens (id, candidature_id, organisateur_id, titre, type, debut, duree_minutes, lieu, lien, participants, statut, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        id,
        acces.cand.id,
        acces.user.id,
        texte(b.titre, "Le titre", { max: 120 }) ?? `Entretien : ${acces.cand.offre_titre}`,
        type,
        new Date(debut).toISOString(),
        entier(b.duree, "La dur\xE9e", { min: 10, max: 480 }) ?? 45,
        texte(b.lieu, "Le lieu", { max: 200 }),
        texte(b.lien, "Le lien", { max: 300 }),
        JSON.stringify(participants),
        "planifie",
        maintenant()
      );
      if (["nouvelle", "preselection", "test"].includes(acces.cand.etape)) await exec(c.env, "UPDATE candidatures SET etape = 'entretien', maj_le = ? WHERE id = ?", maintenant(), acces.cand.id);
      const quand = new Date(debut).toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Brazzaville" });
      await evenement(c.env, acces.cand.id, acces.user.id, "entretien", `Entretien pr\xE9vu le ${quand}`, true);
      await notifier(c.env, [acces.cand.candidat_id], "entretien", `Entretien propos\xE9 : ${acces.cand.offre_titre}`, quand, "/espace/entretiens");
      await notifier(c.env, participants.filter((p) => p !== acces.user.id), "entretien", `Vous participez \xE0 un entretien`, quand, "/recruteur/entretiens");
      return { id };
    }
  ],
  [
    "PUT",
    "/api/recruteur/entretiens/:id",
    async (c) => {
      const en = await un(c.env, "SELECT * FROM entretiens WHERE id = ?", c.params.id);
      if (!en) throw introuvable();
      const acces = await candidatureAccessible(c, en.candidature_id, "entreprise");
      if (acces.roleMembre === "lecteur") throw refuser();
      const b = await c.corps();
      const statut = b.statut ? choix(b.statut, "Le statut", ["planifie", "termine", "annule"]) : en.statut;
      const debut = b.debut ? new Date(String(b.debut)) : null;
      if (debut && Number.isNaN(debut.getTime())) throw invalide("Date invalide.");
      await exec(
        c.env,
        "UPDATE entretiens SET statut = ?, debut = COALESCE(?, debut), lieu = COALESCE(?, lieu), lien = COALESCE(?, lien), duree_minutes = COALESCE(?, duree_minutes) WHERE id = ?",
        debut ? "planifie" : statut,
        debut?.toISOString(),
        texte(b.lieu, "Le lieu", { max: 200 }),
        texte(b.lien, "Le lien", { max: 300 }),
        entier(b.duree, "La dur\xE9e", { min: 10, max: 480 }),
        en.id
      );
      if (debut || statut === "annule") {
        const msg = statut === "annule" ? "Entretien annul\xE9" : `Entretien d\xE9plac\xE9 au ${debut.toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Brazzaville" })}`;
        await evenement(c.env, en.candidature_id, acces.user.id, "entretien", msg, true);
        await notifier(c.env, [acces.cand.candidat_id], "entretien", msg, acces.cand.offre_titre, "/espace/entretiens");
      }
      return { ok: true };
    }
  ],
  // ---------- Talents et viviers ----------
  [
    "GET",
    "/api/recruteur/talents",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const q = c.url.searchParams;
      const where = ["u.role = 'candidat'", "u.statut = 'actif'", "pc.visibilite = 'recruteurs'"];
      const p = [];
      const mots = (q.get("q") ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 5);
      for (const m of mots) where.push("(pc.titre LIKE ? OR pc.resume LIKE ? OR pc.competences LIKE ? OR u.nom LIKE ?)"), p.push(`%${m}%`, `%${m}%`, `%${m}%`, `%${m}%`);
      if (q.get("pays")) where.push("pc.pays = ?"), p.push(q.get("pays"));
      if (q.get("ville")) where.push("pc.ville LIKE ?"), p.push(`%${q.get("ville")}%`);
      if (q.get("experience")) where.push("pc.experience_annees >= ?"), p.push(Number(q.get("experience")) || 0);
      if (q.get("disponibilite")) where.push("pc.disponibilite = ?"), p.push(q.get("disponibilite"));
      if (q.get("niveau")) where.push("pc.niveau_etudes = ?"), p.push(q.get("niveau"));
      if (q.get("test")) where.push("EXISTS (SELECT 1 FROM passages pa WHERE pa.candidat_id = u.id AND pa.test_id = ? AND pa.reussi = 1)"), p.push(q.get("test"));
      if (q.get("vivier")) where.push("EXISTS (SELECT 1 FROM vivier_membres vm JOIN viviers v ON v.id = vm.vivier_id WHERE vm.candidat_id = u.id AND v.id = ? AND v.entreprise_id = ?)"), p.push(q.get("vivier"), ent.entreprise_id);
      if (q.get("favoris")) where.push("EXISTS (SELECT 1 FROM favoris f WHERE f.nature = 'talent' AND f.cible_id = u.id AND f.utilisateur_id = ?)"), p.push(c.user.id);
      const rows = await tous(
        c.env,
        `SELECT u.id, u.nom, pc.titre, pc.ville, pc.pays, pc.experience_annees, pc.disponibilite, pc.niveau_etudes, pc.competences, pc.maj_le,
                (pc.cv_fichier_id IS NOT NULL) AS a_cv,
                (SELECT ROUND(AVG(pa.pourcentage)) FROM passages pa WHERE pa.candidat_id = u.id AND pa.statut = 'termine') AS moyenne_tests,
                (SELECT COUNT(*) FROM passages pa WHERE pa.candidat_id = u.id AND pa.reussi = 1) AS tests_reussis,
                EXISTS (SELECT 1 FROM favoris f WHERE f.nature = 'talent' AND f.cible_id = u.id AND f.utilisateur_id = ?) AS favori
         FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE ${where.join(" AND ")}
         ORDER BY pc.maj_le DESC LIMIT 200`,
        c.user.id,
        ...p
      );
      return rows.map((r) => ({ ...r, competences: lireJson(r.competences, []) }));
    }
  ],
  [
    "GET",
    "/api/recruteur/talents/:id",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const pc = await un(c.env, "SELECT visibilite FROM profils_candidats WHERE utilisateur_id = ?", c.params.id);
      const aPostule = await un(c.env, "SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ?", c.params.id, ent.entreprise_id);
      if (!pc || pc.visibilite !== "recruteurs" && !aPostule && c.user.role !== "admin") throw introuvable("Profil introuvable.");
      const profil = await profilComplet(c, c.params.id);
      const candidatures = await tous(
        c.env,
        "SELECT ca.id, ca.etape, ca.cree_le, o.titre FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ? ORDER BY ca.cree_le DESC",
        c.params.id,
        ent.entreprise_id
      );
      const viviers = await tous(c.env, "SELECT v.id, v.nom, (SELECT 1 FROM vivier_membres vm WHERE vm.vivier_id = v.id AND vm.candidat_id = ?) AS membre FROM viviers v WHERE v.entreprise_id = ?", c.params.id, ent.entreprise_id);
      const favori = Boolean(await un(c.env, "SELECT 1 FROM favoris WHERE utilisateur_id = ? AND nature = 'talent' AND cible_id = ?", c.user.id, c.params.id));
      if (!aPostule && c.user.role !== "admin") {
        ;
        profil.email = null;
        profil.telephone = null;
      }
      return { profil, candidatures, viviers, favori, coordonnees: Boolean(aPostule) || c.user.role === "admin" };
    }
  ],
  [
    "POST",
    "/api/recruteur/talents/:id/favori",
    async (c) => {
      const { user } = await exigerRecruteur(c);
      const b = await c.corps();
      if (b.actif) await exec(c.env, "INSERT OR IGNORE INTO favoris (utilisateur_id, nature, cible_id, cree_le) VALUES (?, 'talent', ?, ?)", user.id, c.params.id, maintenant());
      else await exec(c.env, "DELETE FROM favoris WHERE utilisateur_id = ? AND nature = 'talent' AND cible_id = ?", user.id, c.params.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/recruteur/talents/:id/proposer",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const b = await c.corps();
      const o = await un(c.env, "SELECT id, titre FROM offres WHERE id = ? AND entreprise_id = ? AND statut = 'publiee'", String(b.offreId ?? ""), ent.entreprise_id);
      if (!o) throw invalide("Choisissez une offre publi\xE9e.");
      const pc = await un(c.env, "SELECT visibilite FROM profils_candidats WHERE utilisateur_id = ?", c.params.id);
      if (!pc || pc.visibilite !== "recruteurs") throw introuvable();
      await notifier(c.env, [c.params.id], "invitation", `${ent.nom} vous invite \xE0 postuler`, o.titre, `/offres/${o.id}`);
      await journaliser(c.env, user.id, "talent.invite", "offre", o.id, { candidat: c.params.id });
      return { ok: true };
    }
  ],
  [
    "GET",
    "/api/recruteur/viviers",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      return tous(c.env, "SELECT v.*, (SELECT COUNT(*) FROM vivier_membres vm WHERE vm.vivier_id = v.id) AS membres FROM viviers v WHERE v.entreprise_id = ? ORDER BY v.nom", ent.entreprise_id);
    }
  ],
  [
    "POST",
    "/api/recruteur/viviers",
    async (c) => {
      const { ent } = await exigerRecruteur(c, true);
      const b = await c.corps();
      const id = uid();
      await exec(c.env, "INSERT INTO viviers (id, entreprise_id, nom, description, cree_le) VALUES (?,?,?,?,?)", id, ent.entreprise_id, texte(b.nom, "Le nom", { requis: true, max: 80 }), texte(b.description, "La description", { max: 500 }), maintenant());
      return { id };
    }
  ],
  [
    "DELETE",
    "/api/recruteur/viviers/:id",
    async (c) => {
      const { ent } = await exigerRecruteur(c, true);
      const v = await un(c.env, "SELECT id FROM viviers WHERE id = ? AND entreprise_id = ?", c.params.id, ent.entreprise_id);
      if (!v) throw introuvable();
      await c.env.DB.batch([c.env.DB.prepare("DELETE FROM vivier_membres WHERE vivier_id = ?").bind(c.params.id), c.env.DB.prepare("DELETE FROM viviers WHERE id = ?").bind(c.params.id)]);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/recruteur/viviers/:id/membres",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const b = await c.corps();
      const v = await un(c.env, "SELECT id FROM viviers WHERE id = ? AND entreprise_id = ?", c.params.id, ent.entreprise_id);
      if (!v) throw introuvable();
      const candidat = String(b.candidatId ?? "");
      if (!await un(c.env, "SELECT 1 FROM utilisateurs WHERE id = ? AND role = 'candidat'", candidat)) throw introuvable();
      if (b.retirer) await exec(c.env, "DELETE FROM vivier_membres WHERE vivier_id = ? AND candidat_id = ?", c.params.id, candidat);
      else await exec(c.env, "INSERT OR IGNORE INTO vivier_membres (vivier_id, candidat_id, ajoute_par, note, cree_le) VALUES (?,?,?,?,?)", c.params.id, candidat, user.id, texte(b.note, "La note", { max: 300 }), maintenant());
      return { ok: true };
    }
  ],
  ["GET", "/api/recruteur/criteres-entretien", async () => CRITERES_ENTRETIEN]
];
async function envoyerMessage(c, candidatureId, auteurId, texteMessage) {
  let conv = await un(c.env, "SELECT id FROM conversations WHERE candidature_id = ?", candidatureId);
  const t = maintenant();
  if (!conv) {
    conv = { id: uid() };
    await exec(c.env, "INSERT INTO conversations (id, candidature_id, maj_le) VALUES (?,?,?)", conv.id, candidatureId, t);
  }
  await exec(c.env, "INSERT INTO messages (id, conversation_id, auteur_id, texte, cree_le) VALUES (?,?,?,?,?)", uid(), conv.id, auteurId, texteMessage, t);
  await exec(c.env, "UPDATE conversations SET maj_le = ? WHERE id = ?", t, conv.id);
  return conv.id;
}

// src/worker/routes-communs.ts
var TYPES = {
  cv: {
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx"
  },
  logo: { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }
};
var TAILLE_MAX = 5 * 1024 * 1024;
async function peutLireFichier(c, f) {
  if (f.nature === "logo") return true;
  const u = c.user;
  if (!u) return false;
  if (u.id === f.proprietaire_id || u.role === "admin") return true;
  if (u.role !== "recruteur") return false;
  const ent = await adhesion(c.env, u.id);
  if (!ent) return false;
  const postule = await un(c.env, "SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ?", f.proprietaire_id, ent.entreprise_id);
  if (postule) return true;
  const visible = await un(c.env, "SELECT 1 FROM profils_candidats WHERE utilisateur_id = ? AND visibilite = 'recruteurs' AND cv_fichier_id = ?", f.proprietaire_id, f.id);
  return Boolean(visible);
}
var routesCommunes = [
  // ---------- Fichiers ----------
  [
    "POST",
    "/api/fichiers",
    async (c) => {
      const u = exigerConnexion(c);
      const nature = c.url.searchParams.get("nature") ?? "cv";
      if (!TYPES[nature]) throw invalide("Type de fichier inconnu.");
      if (nature === "cv" && u.role !== "candidat") throw invalide("Seuls les candidats d\xE9posent un CV.");
      const type = (c.req.headers.get("content-type") ?? "").split(";")[0].trim();
      if (!TYPES[nature][type]) throw invalide(nature === "cv" ? "Format refus\xE9 : envoyez un PDF ou un document Word." : "Format refus\xE9 : PNG, JPEG ou WebP.");
      const donnees = await c.req.arrayBuffer();
      if (donnees.byteLength === 0) throw invalide("Le fichier est vide.");
      if (donnees.byteLength > TAILLE_MAX) throw invalide("Le fichier d\xE9passe 5 Mo.");
      const tete = new Uint8Array(donnees.slice(0, 8));
      const signature = [...tete.slice(0, 4)].map((x) => x.toString(16).padStart(2, "0")).join("");
      const attendu = { pdf: ["25504446"], docx: ["504b0304"], doc: ["d0cf11e0"], png: ["89504e47"], jpg: ["ffd8ffe0", "ffd8ffe1", "ffd8ffdb", "ffd8ffee", "ffd8ffe2"], webp: ["52494646"] };
      if (!attendu[TYPES[nature][type]].some((s) => signature === s)) throw invalide("Le contenu du fichier ne correspond pas \xE0 son format.");
      const nom = decodeURIComponent(c.req.headers.get("x-nom-fichier") ?? `fichier.${TYPES[nature][type]}`).replace(/[^\p{L}\p{N} ._()-]/gu, "").slice(0, 120) || "fichier";
      const id = uid();
      await c.env.FICHIERS.put(`f/${id}`, donnees, { metadata: { type, nom } });
      await exec(c.env, "INSERT INTO fichiers (id, proprietaire_id, nature, nom, type, taille, cree_le) VALUES (?,?,?,?,?,?,?)", id, u.id, nature, nom, type, donnees.byteLength, maintenant());
      if (nature === "cv") {
        const ancien = await un(c.env, "SELECT cv_fichier_id FROM profils_candidats WHERE utilisateur_id = ?", u.id);
        await exec(c.env, "UPDATE profils_candidats SET cv_fichier_id = ?, maj_le = ? WHERE utilisateur_id = ?", id, maintenant(), u.id);
        if (ancien?.cv_fichier_id && !await un(c.env, "SELECT 1 FROM candidatures WHERE cv_fichier_id = ?", ancien.cv_fichier_id)) {
          await c.env.FICHIERS.delete(`f/${ancien.cv_fichier_id}`);
          await exec(c.env, "DELETE FROM fichiers WHERE id = ?", ancien.cv_fichier_id);
        }
      }
      return { id, nom, taille: donnees.byteLength };
    }
  ],
  [
    "GET",
    "/api/fichiers/:id",
    async (c) => {
      const f = await un(c.env, "SELECT * FROM fichiers WHERE id = ?", c.params.id);
      if (!f || !await peutLireFichier(c, f)) throw introuvable("Fichier introuvable.");
      const donnees = await c.env.FICHIERS.get(`f/${f.id}`, "arrayBuffer");
      if (!donnees) throw introuvable("Fichier introuvable.");
      const telecharger = c.url.searchParams.has("telecharger");
      return new Response(donnees, {
        headers: {
          "content-type": f.type,
          "content-disposition": `${telecharger ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.nom)}`,
          "cache-control": f.nature === "logo" ? "public, max-age=86400" : "private, no-store",
          "x-content-type-options": "nosniff"
        }
      });
    }
  ],
  // ---------- Notifications ----------
  [
    "GET",
    "/api/notifications",
    async (c) => {
      const u = exigerConnexion(c);
      return tous(c.env, "SELECT id, type, titre, texte, lien, lue, cree_le FROM notifications WHERE utilisateur_id = ? ORDER BY cree_le DESC LIMIT 100", u.id);
    }
  ],
  [
    "POST",
    "/api/notifications/lues",
    async (c) => {
      const u = exigerConnexion(c);
      const b = await c.corps();
      if (b.id) await exec(c.env, "UPDATE notifications SET lue = 1 WHERE id = ? AND utilisateur_id = ?", String(b.id), u.id);
      else await exec(c.env, "UPDATE notifications SET lue = 1 WHERE utilisateur_id = ?", u.id);
      return { ok: true };
    }
  ],
  // ---------- Messagerie ----------
  [
    "GET",
    "/api/conversations",
    async (c) => {
      const u = exigerConnexion(c);
      if (u.role === "candidat") {
        return tous(
          c.env,
          `SELECT ca.id AS candidature_id, o.titre AS offre, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS interlocuteur, cv.maj_le,
                  (SELECT texte FROM messages m WHERE m.conversation_id = cv.id ORDER BY m.cree_le DESC LIMIT 1) AS dernier,
                  (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.auteur_id <> ? AND (cv.lu_candidat IS NULL OR m.cree_le > cv.lu_candidat)) AS non_lus
           FROM conversations cv JOIN candidatures ca ON ca.id = cv.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id
           WHERE ca.candidat_id = ? ORDER BY cv.maj_le DESC`,
          u.id,
          u.id
        );
      }
      const ent = await adhesion(c.env, u.id);
      if (!ent) return [];
      return tous(
        c.env,
        `SELECT ca.id AS candidature_id, o.titre AS offre, uc.nom AS interlocuteur, cv.maj_le,
                (SELECT texte FROM messages m WHERE m.conversation_id = cv.id ORDER BY m.cree_le DESC LIMIT 1) AS dernier,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.auteur_id = ca.candidat_id AND (cv.lu_entreprise IS NULL OR m.cree_le > cv.lu_entreprise)) AS non_lus
         FROM conversations cv JOIN candidatures ca ON ca.id = cv.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs uc ON uc.id = ca.candidat_id
         WHERE o.entreprise_id = ? ORDER BY cv.maj_le DESC`,
        ent.entreprise_id
      );
    }
  ],
  [
    "GET",
    "/api/conversations/:id",
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id);
      const cv = await un(c.env, "SELECT id FROM conversations WHERE candidature_id = ?", acces.cand.id);
      const messages = cv ? await tous(
        c.env,
        `SELECT m.id, m.texte, m.cree_le, m.auteur_id, (m.auteur_id = ?) AS moi,
                    CASE WHEN m.auteur_id = ? THEN u.nom ELSE u.nom END AS auteur
             FROM messages m JOIN utilisateurs u ON u.id = m.auteur_id WHERE m.conversation_id = ? ORDER BY m.cree_le`,
        acces.user.id,
        acces.cand.candidat_id,
        cv.id
      ) : [];
      if (cv) await exec(c.env, `UPDATE conversations SET ${acces.cote === "candidat" ? "lu_candidat" : "lu_entreprise"} = ? WHERE id = ?`, maintenant(), cv.id);
      const autre = acces.cote === "candidat" ? await un(c.env, "SELECT CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS nom FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ?", acces.cand.offre_id) : await un(c.env, "SELECT nom FROM utilisateurs WHERE id = ?", acces.cand.candidat_id);
      return { candidatureId: acces.cand.id, offre: acces.cand.offre_titre, interlocuteur: autre?.nom, cote: acces.cote, messages };
    }
  ],
  [
    "POST",
    "/api/conversations/:id/messages",
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id);
      if (acces.cote === "entreprise" && acces.roleMembre === "lecteur") throw new ErreurHttp(403, "Votre r\xF4le permet seulement la consultation.");
      if (acces.cote === "candidat" && acces.cand.etape === "retiree") throw invalide("Cette candidature est retir\xE9e.");
      const b = await c.corps();
      const t = texte(b.texte, "Le message", { requis: true, max: 4e3 });
      await envoyerMessage(c, acces.cand.id, acces.user.id, t);
      if (acces.cote === "candidat") await notifier(c.env, await membresEntreprise(c.env, acces.cand.entreprise_id), "message", `Message de ${acces.user.nom}`, t.slice(0, 120), `/recruteur/messages/${acces.cand.id}`);
      else await notifier(c.env, [acces.cand.candidat_id], "message", `Nouveau message : ${acces.cand.offre_titre}`, t.slice(0, 120), `/espace/messages/${acces.cand.id}`);
      return json({ ok: true, id: uid() }, 201);
    }
  ]
];

// src/worker/routes-public.ts
async function slugEntreprise(c, nom) {
  const base = slugifier(nom) || "entreprise";
  let s = base;
  for (let i = 2; await un(c.env, "SELECT 1 FROM entreprises WHERE slug = ?", s); i++) s = `${base}-${i}`;
  return s;
}
async function moi(c) {
  const u = c.user;
  if (!u) return { user: null };
  const ent = await adhesion(c.env, u.id);
  const nonLues = (await un(c.env, "SELECT COUNT(*) AS n FROM notifications WHERE utilisateur_id = ? AND lue = 0", u.id))?.n ?? 0;
  return { user: u, entreprise: ent, notificationsNonLues: nonLues };
}
var routesPubliques = [
  ["GET", "/api/auth/moi", async (c) => moi(c)],
  [
    "POST",
    "/api/auth/inscription",
    async (c) => {
      const b = await c.corps();
      const mail = email(b.email);
      await limiter(c.env, `inscription:${c.req.headers.get("cf-connecting-ip") ?? "local"}`, 10, 60);
      const mdp = controlerMotDePasse(b.motDePasse);
      const nom = texte(b.nom, "Le nom", { requis: true, max: 120, min: 2 });
      const tel = texte(b.telephone, "Le t\xE9l\xE9phone", { max: 30 });
      if (!b.accepteConditions) throw invalide("Vous devez accepter les conditions d'utilisation.");
      let invitation = null;
      if (b.invitation) {
        invitation = await un(c.env, "SELECT * FROM jetons WHERE id = ? AND nature = 'invitation' AND utilise_le IS NULL AND expire_le > ?", await empreinte(String(b.invitation)), maintenant());
        if (!invitation) throw invalide("L'invitation n'est plus valable. Demandez-en une nouvelle.");
        if (invitation.email && invitation.email !== mail) throw invalide("Utilisez l'adresse e-mail qui a re\xE7u l'invitation.");
      }
      const role = invitation ? "recruteur" : choix(b.role, "Le type de compte", ["candidat", "recruteur"], "candidat");
      if (await un(c.env, "SELECT 1 FROM utilisateurs WHERE email = ?", mail)) throw invalide("Un compte existe d\xE9j\xE0 avec cet e-mail : connectez-vous.");
      const { hash, sel } = await hacherMotDePasse(mdp);
      const id = uid();
      const t = maintenant();
      await exec(c.env, "INSERT INTO utilisateurs (id, email, hash, sel, nom, telephone, role, statut, cree_le) VALUES (?,?,?,?,?,?,?,?,?)", id, mail, hash, sel, nom, tel, role, "actif", t);
      if (role === "candidat") {
        await exec(c.env, "INSERT INTO profils_candidats (utilisateur_id, pays, ville, maj_le) VALUES (?,?,?,?)", id, texte(b.pays, "Le pays", { max: 2 }), texte(b.ville, "La ville", { max: 80 }), t);
      } else if (invitation) {
        await exec(c.env, "INSERT INTO entreprise_membres (entreprise_id, utilisateur_id, role, cree_le) VALUES (?,?,?,?)", invitation.entreprise_id, id, invitation.role, t);
        await exec(c.env, "UPDATE jetons SET utilise_le = ? WHERE id = ?", t, invitation.id);
        await journaliser(c.env, id, "invitation.acceptee", "entreprise", invitation.entreprise_id);
      } else {
        const e = b.entreprise ?? {};
        const nomE = texte(e.nom, "Le nom de l'entreprise", { requis: true, max: 120, min: 2 });
        const eid = uid();
        await exec(
          c.env,
          "INSERT INTO entreprises (id, nom, slug, secteur, taille, pays, ville, site, description, statut, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
          eid,
          nomE,
          await slugEntreprise(c, nomE),
          texte(e.secteur, "Le secteur", { max: 80 }),
          texte(e.taille, "La taille", { max: 30 }),
          texte(e.pays, "Le pays", { max: 2 }),
          texte(e.ville, "La ville", { max: 80 }),
          texte(e.site, "Le site", { max: 200 }),
          texte(e.description, "La description", { max: 3e3 }),
          "en_attente",
          t
        );
        await exec(c.env, "INSERT INTO entreprise_membres (entreprise_id, utilisateur_id, role, cree_le) VALUES (?,?,?,?)", eid, id, "proprietaire", t);
        await notifier(c.env, await administrateurs(c.env), "entreprise", `Nouvelle entreprise \xE0 v\xE9rifier : ${nomE}`, `Inscrite par ${nom}`, "/admin/entreprises");
      }
      await journaliser(c.env, id, "compte.cree", "utilisateur", id, { role });
      const cookie = await ouvrirSession(c.env, id, c.req.headers.get("user-agent"));
      c.user = { id, email: mail, nom, role, statut: "actif", telephone: tel, mdp_a_changer: 0 };
      return json(await moi(c), 201, { "set-cookie": cookie });
    }
  ],
  [
    "POST",
    "/api/auth/connexion",
    async (c) => {
      const b = await c.corps();
      const mail = email(b.email);
      await limiter(c.env, `connexion:${mail}`, 8, 15);
      const u = await un(c.env, "SELECT * FROM utilisateurs WHERE email = ?", mail);
      const ok = u ? await verifierMotDePasse(String(b.motDePasse ?? ""), u.hash, u.sel) : await hacherMotDePasse("leurre").then(() => false);
      if (!ok) throw new ErreurHttp(401, "E-mail ou mot de passe incorrect.");
      if (u.statut !== "actif") throw new ErreurHttp(403, "Ce compte est suspendu. Contactez Agence Elite.");
      await exec(c.env, "DELETE FROM tentatives WHERE cle = ?", `connexion:${mail}`);
      const cookie = await ouvrirSession(c.env, u.id, c.req.headers.get("user-agent"));
      c.user = { id: u.id, email: u.email, nom: u.nom, role: u.role, statut: u.statut, telephone: u.telephone, mdp_a_changer: u.mdp_a_changer };
      await journaliser(c.env, u.id, "connexion", "utilisateur", u.id);
      return json(await moi(c), 200, { "set-cookie": cookie });
    }
  ],
  [
    "POST",
    "/api/auth/deconnexion",
    async (c) => {
      await fermerSession(c.env, c.req);
      return json({ ok: true }, 200, { "set-cookie": cookieFermeture() });
    }
  ],
  [
    "POST",
    "/api/auth/mot-de-passe",
    async (c) => {
      const u = exigerConnexion(c);
      const b = await c.corps();
      const row = await un(c.env, "SELECT hash, sel FROM utilisateurs WHERE id = ?", u.id);
      if (!await verifierMotDePasse(String(b.actuel ?? ""), row.hash, row.sel)) throw invalide("Le mot de passe actuel est incorrect.");
      const { hash, sel } = await hacherMotDePasse(controlerMotDePasse(b.nouveau));
      await exec(c.env, "UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 0 WHERE id = ?", hash, sel, u.id);
      await exec(c.env, "DELETE FROM sessions WHERE utilisateur_id = ?", u.id);
      await journaliser(c.env, u.id, "mot_de_passe.change", "utilisateur", u.id);
      const cookie = await ouvrirSession(c.env, u.id, c.req.headers.get("user-agent"));
      return json({ ok: true }, 200, { "set-cookie": cookie });
    }
  ],
  [
    "POST",
    "/api/auth/reinitialiser",
    async (c) => {
      const b = await c.corps();
      await limiter(c.env, `reinit:${c.req.headers.get("cf-connecting-ip") ?? "local"}`, 10, 30);
      const j = await un(c.env, "SELECT * FROM jetons WHERE id = ? AND nature = 'reinitialisation' AND utilise_le IS NULL AND expire_le > ?", await empreinte(String(b.jeton ?? "")), maintenant());
      if (!j) throw invalide("Ce lien n'est plus valable. Demandez-en un nouveau \xE0 Agence Elite.");
      const { hash, sel } = await hacherMotDePasse(controlerMotDePasse(b.nouveau));
      await exec(c.env, "UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 0 WHERE id = ?", hash, sel, j.utilisateur_id);
      await exec(c.env, "UPDATE jetons SET utilise_le = ? WHERE id = ?", maintenant(), j.id);
      await exec(c.env, "DELETE FROM sessions WHERE utilisateur_id = ?", j.utilisateur_id);
      await journaliser(c.env, j.utilisateur_id, "mot_de_passe.reinitialise", "utilisateur", j.utilisateur_id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/auth/mot-de-passe-oublie",
    async (c) => {
      const b = await c.corps();
      const mail = email(b.email);
      await limiter(c.env, `oubli:${mail}`, 3, 60);
      const u = await un(c.env, "SELECT id, nom FROM utilisateurs WHERE email = ?", mail);
      if (u) await notifier(c.env, await administrateurs(c.env), "compte", `Mot de passe oubli\xE9 : ${u.nom}`, mail, `/admin/utilisateurs?q=${encodeURIComponent(mail)}`);
      return { ok: true };
    }
  ],
  [
    "GET",
    "/api/auth/invitation/:jeton",
    async (c) => {
      const j = await un(
        c.env,
        `SELECT j.email, j.role, e.nom AS entreprise FROM jetons j JOIN entreprises e ON e.id = j.entreprise_id
         WHERE j.id = ? AND j.nature = 'invitation' AND j.utilise_le IS NULL AND j.expire_le > ?`,
        await empreinte(c.params.jeton),
        maintenant()
      );
      if (!j) throw introuvable("L'invitation n'est plus valable.");
      return j;
    }
  ],
  [
    "PUT",
    "/api/auth/compte",
    async (c) => {
      const u = exigerConnexion(c);
      const b = await c.corps();
      await exec(c.env, "UPDATE utilisateurs SET nom = ?, telephone = ? WHERE id = ?", texte(b.nom, "Le nom", { requis: true, max: 120, min: 2 }), texte(b.telephone, "Le t\xE9l\xE9phone", { max: 30 }), u.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/auth/supprimer-compte",
    async (c) => {
      const u = exigerConnexion(c);
      if (u.role === "admin") throw invalide("Un compte administrateur ne peut pas \xEAtre supprim\xE9 depuis cet \xE9cran.");
      const b = await c.corps();
      const row = await un(c.env, "SELECT hash, sel FROM utilisateurs WHERE id = ?", u.id);
      if (!await verifierMotDePasse(String(b.motDePasse ?? ""), row.hash, row.sel)) throw invalide("Mot de passe incorrect.");
      const fichiers = await tous(c.env, "SELECT id FROM fichiers WHERE proprietaire_id = ?", u.id);
      for (const f of fichiers) await c.env.FICHIERS.delete(`f/${f.id}`);
      await c.env.DB.batch([
        c.env.DB.prepare("DELETE FROM fichiers WHERE proprietaire_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM experiences WHERE utilisateur_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM formations WHERE utilisateur_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM profils_candidats WHERE utilisateur_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM alertes WHERE candidat_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM favoris WHERE utilisateur_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM sessions WHERE utilisateur_id = ?").bind(u.id),
        c.env.DB.prepare("DELETE FROM vivier_membres WHERE candidat_id = ?").bind(u.id),
        c.env.DB.prepare("UPDATE candidatures SET etape = 'retiree', message = NULL, cv_fichier_id = NULL WHERE candidat_id = ?").bind(u.id),
        c.env.DB.prepare("UPDATE utilisateurs SET email = ?, nom = 'Compte supprim\xE9', telephone = NULL, statut = 'suspendu', hash = '-', sel = '-' WHERE id = ?").bind(`supprime-${u.id}@invalid`, u.id)
      ]);
      await journaliser(c.env, u.id, "compte.supprime", "utilisateur", u.id);
      return json({ ok: true }, 200, { "set-cookie": cookieFermeture() });
    }
  ],
  // ---------- Public ----------
  [
    "GET",
    "/api/accueil",
    async (c) => {
      const t = maintenant().slice(0, 10);
      const [offres, entreprises, candidats, une, metiers, villes] = await Promise.all([
        un(c.env, "SELECT COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND (expire_le IS NULL OR expire_le >= ?)", t),
        un(c.env, "SELECT COUNT(*) AS n FROM entreprises WHERE statut = 'verifiee'"),
        un(c.env, "SELECT COUNT(*) AS n FROM utilisateurs WHERE role = 'candidat' AND statut = 'actif'"),
        listeOffres(c, { une: true, limite: 6 }),
        tous(c.env, "SELECT metier, COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND metier IS NOT NULL AND (expire_le IS NULL OR expire_le >= ?) GROUP BY metier ORDER BY n DESC LIMIT 12", t),
        tous(c.env, "SELECT ville, pays, COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND ville IS NOT NULL AND (expire_le IS NULL OR expire_le >= ?) GROUP BY ville, pays ORDER BY n DESC LIMIT 8", t)
      ]);
      const tests = await un(c.env, "SELECT COUNT(*) AS n FROM tests WHERE public = 1 AND statut = 'publie'");
      return { chiffres: { offres: offres?.n ?? 0, entreprises: entreprises?.n ?? 0, candidats: candidats?.n ?? 0, tests: tests?.n ?? 0 }, offres: une.items, metiers, villes };
    }
  ],
  [
    "GET",
    "/api/offres",
    async (c) => {
      const q = c.url.searchParams;
      return listeOffres(c, {
        q: q.get("q") ?? void 0,
        pays: q.get("pays") ?? void 0,
        ville: q.get("ville") ?? void 0,
        contrat: q.get("contrat") ?? void 0,
        metier: q.get("metier") ?? void 0,
        teletravail: q.get("teletravail") ?? void 0,
        entreprise: q.get("entreprise") ?? void 0,
        page: Math.max(1, Number(q.get("page") ?? 1) || 1),
        tri: q.get("tri") ?? "recent"
      });
    }
  ],
  [
    "GET",
    "/api/offres/:id",
    async (c) => {
      const o = await un(
        c.env,
        `SELECT o.*, e.nom AS entreprise_nom, e.slug AS entreprise_slug, e.secteur AS entreprise_secteur, e.description AS entreprise_description,
                e.taille AS entreprise_taille, e.site AS entreprise_site, e.logo_fichier_id
         FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ? OR o.slug = ?`,
        c.params.id,
        c.params.id
      );
      if (!o) throw introuvable("Cette offre n'existe pas.");
      const estMembre = c.user && (c.user.role === "admin" || await un(c.env, "SELECT 1 FROM entreprise_membres WHERE entreprise_id = ? AND utilisateur_id = ?", o.entreprise_id, c.user.id));
      if (o.statut !== "publiee" && !estMembre) throw introuvable("Cette offre n'est plus disponible.");
      if (o.statut === "publiee" && !estMembre) await exec(c.env, "UPDATE offres SET vues = vues + 1 WHERE id = ?", o.id);
      const ids = lireJson(o.tests_requis, []);
      const tests = ids.length ? await tous(c.env, `SELECT id, titre, duree_minutes, categorie FROM tests WHERE id IN (${ids.map(() => "?").join(",")})`, ...ids) : [];
      let candidature = null;
      let favori = false;
      if (c.user) {
        candidature = await un(c.env, "SELECT id, etape, cree_le FROM candidatures WHERE offre_id = ? AND candidat_id = ?", o.id, c.user.id);
        favori = Boolean(await un(c.env, "SELECT 1 FROM favoris WHERE utilisateur_id = ? AND nature = 'offre' AND cible_id = ?", c.user.id, o.id));
      }
      const similaires = await tous(
        c.env,
        `SELECT o.id, o.titre, o.ville, o.pays, o.contrat, e.nom AS entreprise_nom, o.confidentielle FROM offres o JOIN entreprises e ON e.id = o.entreprise_id
         WHERE o.statut = 'publiee' AND o.id <> ? AND (o.metier = ? OR o.entreprise_id = ?) ORDER BY o.publiee_le DESC LIMIT 4`,
        o.id,
        o.metier,
        o.entreprise_id
      );
      return { offre: masquer(o), tests, candidature, favori, similaires: similaires.map(masquer), gestion: Boolean(estMembre) };
    }
  ],
  [
    "GET",
    "/api/entreprises/:slug",
    async (c) => {
      const e = await un(c.env, "SELECT id, nom, slug, secteur, taille, pays, ville, site, description, logo_fichier_id, statut FROM entreprises WHERE slug = ? AND statut = 'verifiee'", c.params.slug);
      if (!e) throw introuvable("Entreprise introuvable.");
      const offres = await listeOffres(c, { entreprise: e.id, limite: 50 });
      return { entreprise: e, offres: offres.items };
    }
  ],
  [
    "GET",
    "/api/entreprises",
    async (c) => tous(
      c.env,
      `SELECT e.nom, e.slug, e.secteur, e.ville, e.pays, e.logo_fichier_id,
           (SELECT COUNT(*) FROM offres o WHERE o.entreprise_id = e.id AND o.statut = 'publiee' AND o.confidentielle = 0) AS offres
         FROM entreprises e WHERE e.statut = 'verifiee' ORDER BY offres DESC, e.nom LIMIT 100`
    )
  ],
  [
    "GET",
    "/api/catalogue-tests",
    async (c) => tous(
      c.env,
      `SELECT t.id, t.titre, t.categorie, t.description, t.duree_minutes, t.seuil, (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questions
         FROM tests t WHERE t.public = 1 AND t.statut = 'publie' ORDER BY t.categorie, t.titre`
    )
  ]
];
function masquer(o) {
  if (o.confidentielle) {
    o.entreprise_nom = "Entreprise confidentielle";
    o.entreprise_slug = null;
    o.entreprise_description = null;
    o.entreprise_site = null;
    o.logo_fichier_id = null;
  }
  return o;
}
async function listeOffres(c, f) {
  const where = ["o.statut = 'publiee'", "e.statut <> 'suspendue'", "(o.expire_le IS NULL OR o.expire_le >= ?)"];
  const p = [maintenant().slice(0, 10)];
  if (f.q) {
    const mots = f.q.trim().split(/\s+/).filter(Boolean).slice(0, 6);
    for (const m of mots) {
      where.push("(o.titre LIKE ? OR o.description LIKE ? OR o.metier LIKE ? OR o.competences LIKE ? OR (e.nom LIKE ? AND o.confidentielle = 0))");
      const l = `%${m}%`;
      p.push(l, l, l, l, l);
    }
  }
  if (f.pays) where.push("o.pays = ?"), p.push(f.pays);
  if (f.ville) where.push("o.ville LIKE ?"), p.push(`%${f.ville}%`);
  if (f.contrat) where.push("o.contrat = ?"), p.push(f.contrat);
  if (f.metier) where.push("o.metier = ?"), p.push(f.metier);
  if (f.teletravail) where.push("o.teletravail = ?"), p.push(f.teletravail);
  if (f.entreprise) where.push("o.entreprise_id = ? AND o.confidentielle = 0"), p.push(f.entreprise);
  const limite = f.limite ?? 20;
  const page = f.page ?? 1;
  const ordre = f.une ? "o.a_la_une DESC, o.publiee_le DESC" : f.tri === "salaire" ? "COALESCE(o.salaire_max, o.salaire_min, 0) DESC" : "o.a_la_une DESC, o.publiee_le DESC";
  const sqlBase = `FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE ${where.join(" AND ")}`;
  const total = (await un(c.env, `SELECT COUNT(*) AS n ${sqlBase}`, ...p))?.n ?? 0;
  const items = await tous(
    c.env,
    `SELECT o.id, o.slug, o.titre, o.metier, o.pays, o.ville, o.contrat, o.teletravail, o.salaire_min, o.salaire_max, o.devise, o.a_la_une,
            o.publiee_le, o.expire_le, o.confidentielle, o.competences, o.experience_min, e.nom AS entreprise_nom, e.slug AS entreprise_slug, e.logo_fichier_id,
            substr(o.description, 1, 220) AS extrait
     ${sqlBase} ORDER BY ${ordre} LIMIT ? OFFSET ?`,
    ...p,
    limite,
    (page - 1) * limite
  );
  return { items: items.map(masquer), total, page, pages: Math.max(1, Math.ceil(total / limite)) };
}

// src/worker/routes-studio.ts
var DELAI_REPASSAGE_J = 30;
var MARGE_S = 30;
function melanger(t) {
  const a = [...t];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
async function testGerable(c, id, ecriture = false) {
  const { user, ent } = await exigerRecruteur(c, ecriture);
  const t = await un(c.env, "SELECT * FROM tests WHERE id = ?", id);
  if (!t) throw introuvable("Test introuvable.");
  const proprietaire = t.entreprise_id === ent.entreprise_id;
  if (!proprietaire && !t.public) throw introuvable("Test introuvable.");
  if (ecriture && !proprietaire) throw refuser("Ce test appartient \xE0 la biblioth\xE8que : dupliquez-le pour le modifier.");
  return { user, ent, t, proprietaire };
}
function lireQuestions(liste) {
  if (!Array.isArray(liste)) throw invalide("Les questions ne sont pas valides.");
  if (liste.length > 100) throw invalide("100 questions au plus par test.");
  return liste.map((q, i) => {
    const type = choix(q.type, `Le type de la question ${i + 1}`, TYPES_QUESTION);
    const enonce = texte(q.enonce, `L'\xE9nonc\xE9 de la question ${i + 1}`, { requis: true, max: 2e3 });
    let options = [];
    let bonnes = [];
    if (type === "vrai_faux") {
      options = [
        { id: "v", texte: "Vrai" },
        { id: "f", texte: "Faux" }
      ];
      bonnes = [q.bonnes?.[0] === "f" ? "f" : "v"];
    } else if (type !== "texte") {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 8) throw invalide(`La question ${i + 1} doit avoir entre 2 et 8 r\xE9ponses.`);
      options = q.options.map((o, j) => ({ id: String(o?.id || `o${j}`).slice(0, 20), texte: texte(o?.texte, `Une r\xE9ponse de la question ${i + 1}`, { requis: true, max: 500 }) }));
      const ids = new Set(options.map((o) => o.id));
      if (ids.size !== options.length) throw invalide(`R\xE9ponses en double \xE0 la question ${i + 1}.`);
      bonnes = (Array.isArray(q.bonnes) ? q.bonnes : []).map(String).filter((x) => ids.has(x));
      if (!bonnes.length) throw invalide(`Indiquez la bonne r\xE9ponse de la question ${i + 1}.`);
      if (type === "choix_unique" && bonnes.length !== 1) throw invalide(`La question ${i + 1} n'accepte qu'une bonne r\xE9ponse.`);
    }
    return { type, enonce, options, bonnes, points: entier(q.points, "Les points", { min: 1, max: 20 }) ?? 1, explication: texte(q.explication, "L'explication", { max: 1e3 }) };
  });
}
function noter(questions, reponses) {
  let points = 0;
  let max = 0;
  let aCorriger = false;
  const detail = {};
  for (const q of questions) {
    max += q.points;
    const r = reponses?.[q.id];
    if (q.type === "texte") {
      aCorriger = aCorriger || Boolean(r && String(r).trim());
      detail[q.id] = { obtenu: r && String(r).trim() ? null : 0, max: q.points };
      continue;
    }
    const bonnes = [...lireJson(q.bonnes, [])].sort();
    const donnees = [...Array.isArray(r) ? r : r ? [r] : []].map(String).sort();
    const ok = bonnes.length === donnees.length && bonnes.every((b, i) => b === donnees[i]);
    if (ok) points += q.points;
    detail[q.id] = { obtenu: ok ? q.points : 0, max: q.points };
  }
  return { points, max, aCorriger, detail };
}
async function cloturer(c, passage) {
  const questions = await tous(c.env, "SELECT id, type, bonnes, points FROM questions WHERE test_id = ?", passage.test_id);
  const reponses = lireJson(passage.reponses, {});
  const r = noter(questions, reponses);
  const test = await un(c.env, "SELECT titre, seuil, entreprise_id FROM tests WHERE id = ?", passage.test_id);
  const pct = r.max ? Math.round(100 * r.points / r.max) : 0;
  const t = maintenant();
  await exec(
    c.env,
    "UPDATE passages SET termine_le = ?, points = ?, points_max = ?, pourcentage = ?, reussi = ?, statut = ?, detail = ? WHERE id = ?",
    t,
    r.points,
    r.max,
    pct,
    r.aCorriger ? null : pct >= test.seuil ? 1 : 0,
    r.aCorriger ? "a_corriger" : "termine",
    JSON.stringify(r.detail),
    passage.id
  );
  const demandes = await tous(
    c.env,
    `SELECT a.id, a.candidature_id, o.entreprise_id, o.titre FROM assignations a LEFT JOIN candidatures ca ON ca.id = a.candidature_id LEFT JOIN offres o ON o.id = ca.offre_id
     WHERE a.candidat_id = ? AND a.test_id = ? AND a.statut = 'a_faire'`,
    passage.candidat_id,
    passage.test_id
  );
  for (const d of demandes) {
    await exec(c.env, "UPDATE assignations SET statut = 'termine', passage_id = ? WHERE id = ?", passage.id, d.id);
    if (d.candidature_id) {
      await evenement(c.env, d.candidature_id, passage.candidat_id, "test", `Test termin\xE9 : ${test.titre}${r.aCorriger ? " (\xE0 corriger)" : ` (${pct} %)`}`, true);
      await notifier(c.env, await membresEntreprise(c.env, d.entreprise_id), "test", `Test termin\xE9 : ${test.titre}`, d.titre, `/recruteur/candidatures/${d.candidature_id}`);
    }
  }
  await recalculerScoresCandidat(c.env, passage.candidat_id);
  return { pourcentage: pct, reussi: r.aCorriger ? null : pct >= test.seuil, aCorriger: r.aCorriger, seuil: test.seuil };
}
async function passageDuCandidat(c, id) {
  const u = exigerRole(c, "candidat");
  const p = await un(c.env, "SELECT * FROM passages WHERE id = ? AND candidat_id = ?", id, u.id);
  if (!p) throw introuvable("Passage introuvable.");
  return { u, p };
}
var routesStudio = [
  // ---------- Studio (entreprise) ----------
  [
    "GET",
    "/api/studio/tests",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      return tous(
        c.env,
        `SELECT t.id, t.titre, t.categorie, t.duree_minutes, t.seuil, t.statut, t.public, t.maj_le, (t.entreprise_id = ?) AS proprietaire,
                (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questions,
                (SELECT COUNT(*) FROM passages p JOIN assignations a ON a.passage_id = p.id JOIN candidatures ca ON ca.id = a.candidature_id JOIN offres o ON o.id = ca.offre_id
                  WHERE p.test_id = t.id AND o.entreprise_id = ?) AS passages
         FROM tests t WHERE t.entreprise_id = ? OR (t.public = 1 AND t.statut = 'publie') ORDER BY proprietaire DESC, t.categorie, t.titre`,
        ent.entreprise_id,
        ent.entreprise_id,
        ent.entreprise_id
      );
    }
  ],
  [
    "POST",
    "/api/studio/tests",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const b = await c.corps();
      const id = uid();
      const t = maintenant();
      await exec(
        c.env,
        "INSERT INTO tests (id, entreprise_id, auteur_id, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        id,
        ent.entreprise_id,
        user.id,
        texte(b.titre, "Le titre", { requis: true, max: 120, min: 3 }),
        texte(b.categorie, "La cat\xE9gorie", { max: 60 }),
        texte(b.description, "La description", { max: 1e3 }),
        texte(b.consignes, "Les consignes", { max: 2e3 }),
        entier(b.duree_minutes, "La dur\xE9e", { min: 1, max: 240 }) ?? 15,
        entier(b.seuil, "Le seuil", { min: 0, max: 100 }) ?? 60,
        "brouillon",
        b.melanger === false ? 0 : 1,
        user.role === "admin" && b.public ? 1 : 0,
        t,
        t
      );
      await journaliser(c.env, user.id, "test.cree", "test", id);
      return { id };
    }
  ],
  [
    "GET",
    "/api/studio/tests/:id",
    async (c) => {
      const { t, proprietaire } = await testGerable(c, c.params.id);
      const questions = await tous(c.env, "SELECT * FROM questions WHERE test_id = ? ORDER BY ordre", t.id);
      return {
        ...t,
        proprietaire,
        questions: questions.map((q) => ({ ...q, options: lireJson(q.options, []), bonnes: proprietaire ? lireJson(q.bonnes, []) : [], explication: proprietaire ? q.explication : null }))
      };
    }
  ],
  [
    "PUT",
    "/api/studio/tests/:id",
    async (c) => {
      const { user, t } = await testGerable(c, c.params.id, true);
      const b = await c.corps();
      const questions = b.questions !== void 0 ? lireQuestions(b.questions) : null;
      const req = [
        c.env.DB.prepare("UPDATE tests SET titre = ?, categorie = ?, description = ?, consignes = ?, duree_minutes = ?, seuil = ?, melanger = ?, public = ?, maj_le = ? WHERE id = ?").bind(
          texte(b.titre, "Le titre", { requis: true, max: 120, min: 3 }),
          texte(b.categorie, "La cat\xE9gorie", { max: 60 }),
          texte(b.description, "La description", { max: 1e3 }),
          texte(b.consignes, "Les consignes", { max: 2e3 }),
          entier(b.duree_minutes, "La dur\xE9e", { min: 1, max: 240 }) ?? 15,
          entier(b.seuil, "Le seuil", { min: 0, max: 100 }) ?? 60,
          b.melanger === false ? 0 : 1,
          user.role === "admin" ? b.public ? 1 : 0 : t.public,
          maintenant(),
          t.id
        )
      ];
      if (questions) {
        const enCours = await un(c.env, "SELECT 1 FROM passages WHERE test_id = ? AND statut = 'en_cours' AND fin_prevue > ?", t.id, maintenant());
        if (enCours) throw invalide("Un candidat passe ce test en ce moment : r\xE9essayez plus tard pour modifier les questions.");
        const existantes = new Set((await tous(c.env, "SELECT id FROM questions WHERE test_id = ?", t.id)).map((q) => q.id));
        const gardees = /* @__PURE__ */ new Set();
        questions.forEach((q, i) => {
          const brut = b.questions[i];
          const id = brut?.id && existantes.has(String(brut.id)) ? String(brut.id) : uid();
          gardees.add(id);
          req.push(
            c.env.DB.prepare(
              "INSERT INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, explication) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ordre = excluded.ordre, type = excluded.type, enonce = excluded.enonce, options = excluded.options, bonnes = excluded.bonnes, points = excluded.points, explication = excluded.explication"
            ).bind(id, t.id, i, q.type, q.enonce, JSON.stringify(q.options), JSON.stringify(q.bonnes), q.points, q.explication)
          );
        });
        for (const id of existantes) if (!gardees.has(id)) req.push(c.env.DB.prepare("DELETE FROM questions WHERE id = ?").bind(id));
      }
      await c.env.DB.batch(req);
      await journaliser(c.env, user.id, "test.modifie", "test", t.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/studio/tests/:id/statut",
    async (c) => {
      const { user, t } = await testGerable(c, c.params.id, true);
      const b = await c.corps();
      const statut = choix(b.statut, "Le statut", ["brouillon", "publie", "archive"]);
      if (statut === "publie") {
        const n = (await un(c.env, "SELECT COUNT(*) AS n FROM questions WHERE test_id = ?", t.id))?.n ?? 0;
        if (n < 1) throw invalide("Ajoutez au moins une question avant de publier le test.");
      }
      await exec(c.env, "UPDATE tests SET statut = ?, maj_le = ? WHERE id = ?", statut, maintenant(), t.id);
      await journaliser(c.env, user.id, `test.${statut}`, "test", t.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/studio/tests/:id/dupliquer",
    async (c) => {
      const { user, ent, t, proprietaire } = await testGerable(c, c.params.id);
      if (!proprietaire && user.role !== "admin") throw refuser("Seuls vos propres tests peuvent \xEAtre dupliqu\xE9s avec leurs r\xE9ponses.");
      const id = uid();
      const n = maintenant();
      const req = [
        c.env.DB.prepare(
          `INSERT INTO tests (id, entreprise_id, auteur_id, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, cree_le, maj_le)
           SELECT ?, ?, ?, titre || ' (copie)', categorie, description, consignes, duree_minutes, seuil, 'brouillon', melanger, 0, ?, ? FROM tests WHERE id = ?`
        ).bind(id, ent.entreprise_id, user.id, n, n, t.id)
      ];
      const qs = await tous(c.env, "SELECT * FROM questions WHERE test_id = ?", t.id);
      for (const q of qs) req.push(c.env.DB.prepare("INSERT INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, explication) VALUES (?,?,?,?,?,?,?,?,?)").bind(uid(), id, q.ordre, q.type, q.enonce, q.options, q.bonnes, q.points, q.explication));
      await c.env.DB.batch(req);
      return { id };
    }
  ],
  [
    "GET",
    "/api/studio/tests/:id/resultats",
    async (c) => {
      const { ent, t, user } = await testGerable(c, c.params.id);
      const filtre = user.role === "admin" ? "" : `AND EXISTS (SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = p.candidat_id AND o.entreprise_id = ?)`;
      const passages = await tous(
        c.env,
        `SELECT p.id, p.candidat_id, u.nom, p.debut, p.termine_le, p.pourcentage, p.reussi, p.statut, p.detail,
                (julianday(p.termine_le) - julianday(p.debut)) * 1440 AS minutes
         FROM passages p JOIN utilisateurs u ON u.id = p.candidat_id WHERE p.test_id = ? AND p.statut <> 'en_cours' ${filtre} ORDER BY p.termine_le DESC LIMIT 500`,
        t.id,
        ...user.role === "admin" ? [] : [ent.entreprise_id]
      );
      const questions = await tous(c.env, "SELECT id, ordre, enonce, type, points FROM questions WHERE test_id = ? ORDER BY ordre", t.id);
      const parQuestion = questions.map((q) => {
        let reussis = 0;
        let total = 0;
        for (const p of passages) {
          const d = lireJson(p.detail, {})[q.id];
          if (!d || d.obtenu === null) continue;
          total++;
          if (d.obtenu >= d.max) reussis++;
        }
        return { ...q, taux: total ? Math.round(100 * reussis / total) : null, reponses: total };
      });
      const termines = passages.filter((p) => p.statut === "termine");
      const moyenne = termines.length ? Math.round(termines.reduce((s, p) => s + p.pourcentage, 0) / termines.length) : null;
      const reussite = termines.length ? Math.round(100 * termines.filter((p) => p.reussi).length / termines.length) : null;
      const tempsMoyen = termines.length ? Math.round(termines.reduce((s, p) => s + (p.minutes ?? 0), 0) / termines.length) : null;
      const repartition = [0, 0, 0, 0, 0];
      for (const p of termines) repartition[Math.min(4, Math.floor((p.pourcentage ?? 0) / 20))]++;
      return {
        test: { id: t.id, titre: t.titre, seuil: t.seuil, duree_minutes: t.duree_minutes },
        passages: passages.map(({ detail: _d, ...p }) => ({ ...p, minutes: p.minutes ? Math.round(p.minutes) : null })),
        parQuestion,
        synthese: { passages: passages.length, moyenne, reussite, tempsMoyen, repartition }
      };
    }
  ],
  [
    "GET",
    "/api/studio/passages/:id",
    async (c) => {
      const { ent, user } = await exigerRecruteur(c);
      const p = await un(c.env, "SELECT p.*, t.titre, t.entreprise_id, t.seuil, u.nom FROM passages p JOIN tests t ON t.id = p.test_id JOIN utilisateurs u ON u.id = p.candidat_id WHERE p.id = ?", c.params.id);
      if (!p) throw introuvable();
      const lie = await un(c.env, "SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ?", p.candidat_id, ent.entreprise_id);
      if (!lie && user.role !== "admin") throw introuvable();
      const proprietaire = p.entreprise_id === ent.entreprise_id || user.role === "admin";
      const questions = await tous(c.env, "SELECT * FROM questions WHERE test_id = ? ORDER BY ordre", p.test_id);
      const reponses = lireJson(p.reponses, {});
      const detail = lireJson(p.detail, {});
      return {
        id: p.id,
        titre: p.titre,
        candidat: p.nom,
        statut: p.statut,
        pourcentage: p.pourcentage,
        reussi: p.reussi,
        debut: p.debut,
        termine_le: p.termine_le,
        peutCorriger: proprietaire,
        questions: questions.map((q) => ({
          id: q.id,
          type: q.type,
          enonce: q.enonce,
          points: q.points,
          options: lireJson(q.options, []),
          bonnes: proprietaire ? lireJson(q.bonnes, []) : [],
          reponse: reponses[q.id] ?? null,
          obtenu: detail[q.id]?.obtenu ?? null
        }))
      };
    }
  ],
  [
    "POST",
    "/api/studio/passages/:id/correction",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const p = await un(c.env, "SELECT p.*, t.entreprise_id, t.seuil, t.titre FROM passages p JOIN tests t ON t.id = p.test_id WHERE p.id = ?", c.params.id);
      if (!p || p.entreprise_id !== ent.entreprise_id && user.role !== "admin") throw introuvable();
      if (p.statut === "en_cours") throw invalide("Le candidat n'a pas termin\xE9 ce test.");
      const b = await c.corps();
      const detail = lireJson(p.detail, {});
      for (const [qid, v] of Object.entries(b.points ?? {})) {
        if (!detail[qid]) continue;
        detail[qid].obtenu = Math.max(0, Math.min(detail[qid].max, Number(v) || 0));
      }
      const restant = Object.values(detail).some((d) => d.obtenu === null);
      const points = Object.values(detail).reduce((s, d) => s + (d.obtenu ?? 0), 0);
      const max = Object.values(detail).reduce((s, d) => s + d.max, 0);
      const pct = max ? Math.round(100 * points / max) : 0;
      await exec(c.env, "UPDATE passages SET detail = ?, points = ?, pourcentage = ?, reussi = ?, statut = ? WHERE id = ?", JSON.stringify(detail), points, pct, restant ? null : pct >= p.seuil ? 1 : 0, restant ? "a_corriger" : "termine", p.id);
      if (!restant) {
        await recalculerScoresCandidat(c.env, p.candidat_id);
        await notifier(c.env, [p.candidat_id], "test", `R\xE9sultat disponible : ${p.titre}`, `${pct} %`, "/espace/tests");
      }
      await journaliser(c.env, user.id, "passage.corrige", "passage", p.id);
      return { pourcentage: pct, termine: !restant };
    }
  ],
  // ---------- Passage par le candidat ----------
  [
    "GET",
    "/api/candidat/tests",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const [assignes, catalogue, historique] = await Promise.all([
        tous(
          c.env,
          `SELECT a.id, a.statut, a.date_limite, t.id AS test_id, t.titre, t.categorie, t.duree_minutes, o.titre AS offre,
                  CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS entreprise_nom
           FROM assignations a JOIN tests t ON t.id = a.test_id LEFT JOIN candidatures ca ON ca.id = a.candidature_id LEFT JOIN offres o ON o.id = ca.offre_id
           LEFT JOIN entreprises e ON e.id = o.entreprise_id WHERE a.candidat_id = ? AND a.statut = 'a_faire' ORDER BY a.date_limite`,
          u.id
        ),
        tous(
          c.env,
          `SELECT t.id, t.titre, t.categorie, t.description, t.duree_minutes, t.seuil, (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questions,
                  (SELECT MAX(p.pourcentage) FROM passages p WHERE p.test_id = t.id AND p.candidat_id = ? AND p.statut = 'termine') AS meilleur,
                  (SELECT MAX(p.debut) FROM passages p WHERE p.test_id = t.id AND p.candidat_id = ?) AS dernier
           FROM tests t WHERE t.public = 1 AND t.statut = 'publie' ORDER BY t.categorie, t.titre`,
          u.id,
          u.id
        ),
        tous(
          c.env,
          `SELECT p.id, p.test_id, t.titre, p.debut, p.termine_le, p.pourcentage, p.reussi, p.statut, p.fin_prevue FROM passages p JOIN tests t ON t.id = p.test_id
           WHERE p.candidat_id = ? ORDER BY p.debut DESC LIMIT 100`,
          u.id
        )
      ]);
      return { assignes, catalogue, historique, delaiRepassageJours: DELAI_REPASSAGE_J };
    }
  ],
  [
    "POST",
    "/api/tests/:id/demarrer",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const t = await un(c.env, "SELECT * FROM tests WHERE id = ? AND statut = 'publie'", c.params.id);
      if (!t) throw introuvable("Test introuvable.");
      const assignation = await un(c.env, "SELECT id FROM assignations WHERE test_id = ? AND candidat_id = ? AND statut = 'a_faire' ORDER BY cree_le LIMIT 1", t.id, u.id);
      if (!t.public && !assignation) throw introuvable("Test introuvable.");
      const enCours = await un(c.env, "SELECT * FROM passages WHERE test_id = ? AND candidat_id = ? AND statut = 'en_cours' ORDER BY debut DESC LIMIT 1", t.id, u.id);
      if (enCours) {
        if (new Date(enCours.fin_prevue).getTime() + MARGE_S * 1e3 > Date.now()) return { id: enCours.id };
        await cloturer(c, enCours);
      }
      if (!assignation) {
        const dernier = await un(c.env, "SELECT MAX(debut) AS d FROM passages WHERE test_id = ? AND candidat_id = ?", t.id, u.id);
        if (dernier?.d && Date.now() - new Date(dernier.d).getTime() < DELAI_REPASSAGE_J * 864e5) {
          const date = new Date(new Date(dernier.d).getTime() + DELAI_REPASSAGE_J * 864e5).toLocaleDateString("fr-FR");
          throw invalide(`Vous avez d\xE9j\xE0 pass\xE9 ce test. Vous pourrez le repasser \xE0 partir du ${date}.`);
        }
      }
      const questions = await tous(c.env, "SELECT id, options FROM questions WHERE test_id = ? ORDER BY ordre", t.id);
      if (!questions.length) throw invalide("Ce test ne contient pas encore de questions.");
      const ordreQ = t.melanger ? melanger(questions) : questions;
      const ordre = ordreQ.map((q) => ({ q: q.id, o: (t.melanger ? melanger(lireJson(q.options, [])) : lireJson(q.options, [])).map((o) => o.id) }));
      const id = uid();
      const debut = /* @__PURE__ */ new Date();
      await exec(
        c.env,
        "INSERT INTO passages (id, test_id, candidat_id, assignation_id, debut, fin_prevue, ordre, reponses, statut) VALUES (?,?,?,?,?,?,?,?,?)",
        id,
        t.id,
        u.id,
        assignation?.id ?? null,
        debut.toISOString(),
        new Date(debut.getTime() + t.duree_minutes * 6e4).toISOString(),
        JSON.stringify(ordre),
        "{}",
        "en_cours"
      );
      return { id };
    }
  ],
  [
    "GET",
    "/api/passages/:id",
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id);
      const t = await un(c.env, "SELECT id, titre, description, consignes, duree_minutes, seuil FROM tests WHERE id = ?", p.test_id);
      if (p.statut !== "en_cours") return { id: p.id, test: t, statut: p.statut, pourcentage: p.pourcentage, reussi: p.reussi, termine_le: p.termine_le };
      if (new Date(p.fin_prevue).getTime() + MARGE_S * 1e3 < Date.now()) {
        const r = await cloturer(c, p);
        return { id: p.id, test: t, statut: r.aCorriger ? "a_corriger" : "termine", pourcentage: r.pourcentage, reussi: r.reussi, expire: true };
      }
      const qs = await tous(c.env, "SELECT id, type, enonce, options, points FROM questions WHERE test_id = ?", p.test_id);
      const parId = new Map(qs.map((q) => [q.id, q]));
      const ordre = lireJson(p.ordre, []);
      const questions = ordre.filter((x) => parId.has(x.q)).map((x) => {
        const q = parId.get(x.q);
        const opts = new Map(lireJson(q.options, []).map((o) => [o.id, o]));
        return { id: q.id, type: q.type, enonce: q.enonce, points: q.points, options: x.o.map((id) => opts.get(id)).filter(Boolean) };
      });
      return {
        id: p.id,
        test: t,
        statut: "en_cours",
        questions,
        reponses: lireJson(p.reponses, {}),
        restantSecondes: Math.max(0, Math.round((new Date(p.fin_prevue).getTime() - Date.now()) / 1e3))
      };
    }
  ],
  [
    "PUT",
    "/api/passages/:id/reponses",
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id);
      if (p.statut !== "en_cours") throw invalide("Ce test est termin\xE9.");
      if (new Date(p.fin_prevue).getTime() + MARGE_S * 1e3 < Date.now()) throw invalide("Le temps est \xE9coul\xE9.");
      const b = await c.corps();
      const reponses = nettoyerReponses(b.reponses);
      await exec(c.env, "UPDATE passages SET reponses = ? WHERE id = ?", JSON.stringify(reponses), p.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/passages/:id/terminer",
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id);
      if (p.statut !== "en_cours") throw invalide("Ce test est d\xE9j\xE0 termin\xE9.");
      const b = await c.corps();
      if (b.reponses && new Date(p.fin_prevue).getTime() + MARGE_S * 1e3 >= Date.now()) {
        p.reponses = JSON.stringify(nettoyerReponses(b.reponses));
        await exec(c.env, "UPDATE passages SET reponses = ? WHERE id = ?", p.reponses, p.id);
      }
      return cloturer(c, p);
    }
  ]
];
function nettoyerReponses(r) {
  const out = {};
  if (!r || typeof r !== "object") return out;
  for (const [k, v] of Object.entries(r).slice(0, 200)) {
    if (Array.isArray(v)) out[k.slice(0, 40)] = v.slice(0, 10).map((x) => String(x).slice(0, 20));
    else if (typeof v === "string") out[k.slice(0, 40)] = v.slice(0, 4e3);
  }
  return out;
}

// src/worker/routeur.ts
function compiler(routes) {
  return routes.map(([methode, chemin, traitement]) => {
    const noms = [];
    const motif = new RegExp(
      "^" + chemin.replace(/\//g, "\\/").replace(/:([a-zA-Z]+)/g, (_, n) => {
        noms.push(n);
        return "([^/]+)";
      }) + "\\/?$"
    );
    return { methode, motif, noms, traitement };
  });
}
function trouver(routes, methode, chemin) {
  let cheminConnu = false;
  for (const r of routes) {
    const m = r.motif.exec(chemin);
    if (!m) continue;
    cheminConnu = true;
    if (r.methode !== methode) continue;
    const params = {};
    r.noms.forEach((n, i) => params[n] = decodeURIComponent(m[i + 1]));
    return { traitement: r.traitement, params };
  }
  return cheminConnu ? "methode" : null;
}

// src/worker/index.ts
var ROUTES = compiler([...routesPubliques, ...routesCandidat, ...routesRecruteur, ...routesStudio, ...routesCommunes, ...routesAdmin]);
var SECURITE = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "strict-transport-security": "max-age=31536000",
  "permissions-policy": "camera=(), microphone=(), geolocation=()"
};
async function traiterApi(req, env) {
  const url = new URL(req.url);
  if (url.pathname === "/api/sante") {
    let base = "ok";
    try {
      await env.DB.prepare("SELECT COUNT(*) AS n FROM utilisateurs").first();
    } catch (e) {
      base = `erreur : ${e.message}`;
    }
    return json({ ok: base === "ok", version: env.VERSION ?? "locale", base, date: (/* @__PURE__ */ new Date()).toISOString() });
  }
  const r = trouver(ROUTES, req.method, url.pathname);
  if (!r) return json({ erreur: "Adresse inconnue." }, 404);
  if (r === "methode") return json({ erreur: "M\xE9thode non autoris\xE9e." }, 405);
  if (req.method !== "GET" && req.headers.get("x-elite") !== "1") return json({ erreur: "Requ\xEAte refus\xE9e." }, 403);
  try {
    let corpsLu;
    const c = {
      env,
      req,
      url,
      params: r.params,
      user: await utilisateurSession(env, req),
      corps: async () => {
        if (corpsLu === void 0) {
          const t = await req.text();
          if (t.length > 2e5) throw new ErreurHttp(413, "Requ\xEAte trop volumineuse.");
          try {
            corpsLu = t ? JSON.parse(t) : {};
          } catch {
            throw new ErreurHttp(400, "Requ\xEAte invalide.");
          }
          if (typeof corpsLu !== "object" || corpsLu === null) corpsLu = {};
        }
        return corpsLu;
      }
    };
    const res = await r.traitement(c);
    return res instanceof Response ? res : json(res ?? { ok: true });
  } catch (e) {
    if (e instanceof ErreurHttp) return json({ erreur: e.message }, e.statut);
    console.error("Erreur API", req.method, url.pathname, e);
    return json({ erreur: "Une erreur est survenue. R\xE9essayez dans un instant." }, 500);
  }
}
var worker_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const res = url.pathname.startsWith("/api/") ? await traiterApi(req, env) : env.ASSETS ? await env.ASSETS.fetch(req) : new Response("Introuvable", { status: 404 });
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(SECURITE)) if (!h.has(k)) h.set(k, v);
    if (url.pathname.startsWith("/api/fichiers/")) h.set("x-frame-options", "SAMEORIGIN");
    if (!url.pathname.startsWith("/api/") && (h.get("content-type") ?? "").includes("text/html")) {
      h.set(
        "content-security-policy",
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
      );
    }
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  }
};
export {
  worker_default as default,
  traiterApi
};
