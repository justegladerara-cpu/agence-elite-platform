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
var METIERS = [
  "Administration et secr\xE9tariat",
  "Comptabilit\xE9 et finance",
  "Commercial et vente",
  "Marketing et communication",
  "Informatique et digital",
  "Ressources humaines",
  "Logistique et transport",
  "Industrie et maintenance",
  "P\xE9trole, gaz et offshore",
  "BTP et construction",
  "Hygi\xE8ne, s\xE9curit\xE9, environnement",
  "Sant\xE9 et social",
  "H\xF4tellerie et restauration",
  "Juridique",
  "Enseignement et formation",
  "Direction et management",
  "Autre"
];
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
  numerique: "R\xE9ponse chiffr\xE9e (corrig\xE9e automatiquement, avec tol\xE9rance)",
  texte: "R\xE9ponse r\xE9dig\xE9e (corrig\xE9e \xE0 la main)"
};
var DIFFICULTES = { facile: "Facile", moyen: "Moyen", difficile: "Difficile", expert: "Expert" };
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
var PRESTATIONS = {
  recrutement: "Recrutement (CDI, CDD)",
  interim: "Int\xE9rim, missions temporaires",
  mise_a_disposition: "Mise \xE0 disposition de personnel",
  sourcing: "Sourcing de profils",
  preselection: "Pr\xE9s\xE9lection de candidats",
  evaluation: "\xC9valuation de candidats"
};
var URGENCES = { faible: "Faible", normale: "Normale", haute: "Haute", critique: "Critique" };
var STATUTS_DEMANDE = {
  soumise: "Soumise",
  analysee: "Analys\xE9e, \xE0 valider",
  validee: "Valid\xE9e, recrutement lanc\xE9",
  en_cours: "Sourcing en cours",
  presentee: "Profils pr\xE9sent\xE9s",
  pourvue: "Pourvue",
  suspendue: "Suspendue",
  annulee: "Annul\xE9e"
};
var HONORAIRES_STATUTS = { non_defini: "Non d\xE9fini", devis: "Devis envoy\xE9", accepte: "Accept\xE9", facture: "Factur\xE9", paye: "Pay\xE9" };
var ETAPES_SOURCING = {
  recue: "Re\xE7ue",
  etudiee: "En \xE9tude",
  preselectionnee: "Pr\xE9s\xE9lectionn\xE9e",
  presentee: "Pr\xE9sent\xE9e au recruteur",
  entretien: "Entretien",
  retenue: "Retenue",
  non_retenue: "Non retenue"
};
var DECISIONS_RETOUR = {
  retenu: "Profil retenu",
  entretien: "Entretien demand\xE9",
  informations: "Informations demand\xE9es",
  refuse: "Profil non retenu",
  recrute: "Recrut\xE9",
  commentaire: "Commentaire"
};
var RELATIONS_ENTREPRISE = { aucune: "Aucune", prospect: "\xC0 prospecter", contactee: "Contact\xE9e", cliente: "Cliente", partenaire: "Partenaire" };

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
async function prochainNumero(env, prefixe, largeur) {
  const cle = `${prefixe}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 4)}`;
  const r = await un(env, "INSERT INTO compteurs (cle, valeur) VALUES (?, 1) ON CONFLICT(cle) DO UPDATE SET valeur = valeur + 1 RETURNING valeur", cle);
  return `${cle}-${String(r?.valeur ?? 1).padStart(largeur, "0")}`;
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
  // Vue en direct pour le super administrateur : chiffres du moment, robots de collecte et fil d'activité.
  [
    "GET",
    "/api/admin/direct",
    async (c) => {
      exigerRole(c, "admin");
      const t = maintenant();
      const jour = t.slice(0, 10);
      const semaine = new Date(Date.now() - 7 * 864e5).toISOString();
      const heure = new Date(Date.now() - 36e5).toISOString();
      const [chiffres, robots, collectes, offresRecentes, candRecentes, inscrits, journal] = await Promise.all([
        un(
          c.env,
          `SELECT
            (SELECT COUNT(*) FROM offres WHERE statut = 'publiee' AND (expire_le IS NULL OR expire_le >= ?)) AS offres_elite,
            (SELECT COUNT(*) FROM offres_externes WHERE statut = 'publiee' AND doublon_de IS NULL) AS offres_selection,
            (SELECT COUNT(*) FROM offres_externes WHERE statut IN ('detectee','verification','validee') AND doublon_de IS NULL) AS offres_a_verifier,
            (SELECT COUNT(*) FROM offres_externes WHERE detectee_le >= ? AND doublon_de IS NULL) AS offres_jour,
            (SELECT COUNT(*) FROM candidatures WHERE cree_le >= ?) + (SELECT COUNT(*) FROM candidatures_externes WHERE cree_le >= ?) AS candidatures_jour,
            (SELECT COUNT(*) FROM candidatures WHERE cree_le >= ?) + (SELECT COUNT(*) FROM candidatures_externes WHERE cree_le >= ?) AS candidatures_semaine,
            (SELECT COUNT(*) FROM candidatures_externes WHERE statut = 'enregistree') AS a_transmettre,
            (SELECT COUNT(*) FROM candidatures WHERE etape = 'nouvelle') AS nouvelles_a_traiter,
            (SELECT COUNT(*) FROM utilisateurs WHERE role = 'candidat' AND statut = 'actif') AS candidats,
            (SELECT COUNT(*) FROM utilisateurs WHERE role = 'candidat' AND cree_le >= ?) AS candidats_jour,
            (SELECT COUNT(*) FROM sessions WHERE cree_le >= ?) AS connexions_heure,
            (SELECT COUNT(*) FROM entreprises WHERE statut = 'verifiee') + (SELECT COUNT(*) FROM repertoire_entreprises WHERE statut != 'masquee' AND entreprise_id IS NULL AND (nb_offres > 0 OR statut = 'verifiee')) AS entreprises,
            (SELECT COUNT(*) FROM demandes_recrutement WHERE statut IN ('analysee','validee','en_cours','presentee')) AS missions_en_cours,
            (SELECT COUNT(*) FROM demandes_recrutement WHERE statut = 'soumise') AS demandes_nouvelles`,
          jour,
          jour,
          jour,
          jour,
          semaine,
          semaine,
          jour,
          heure
        ),
        tous(c.env, "SELECT id, nom, statut, methode, frequence_heures, derniere_collecte, derniere_reussite, nb_offres, nb_nouveautes, nb_doublons, nb_erreurs, derniere_erreur, verrou FROM sources_veille ORDER BY statut, nom"),
        tous(c.env, "SELECT co.id, co.source_id, s.nom AS source, co.declencheur, co.debut, co.fin, co.statut, co.trouvees, co.nouvelles, co.mises_a_jour, co.doublons, co.erreurs, co.journal FROM collectes co JOIN sources_veille s ON s.id = co.source_id ORDER BY co.debut DESC LIMIT 15"),
        tous(c.env, "SELECT id, titre, entreprise, ville, statut, detectee_le AS quand FROM offres_externes WHERE doublon_de IS NULL ORDER BY detectee_le DESC LIMIT 8"),
        tous(
          c.env,
          `SELECT * FROM (SELECT ca.reference, ca.cree_le AS quand, o.titre, u.nom FROM candidatures ca JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs u ON u.id = ca.candidat_id
             UNION ALL SELECT ce.reference, ce.cree_le AS quand, oe.titre, u.nom FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id JOIN utilisateurs u ON u.id = ce.candidat_id)
           ORDER BY quand DESC LIMIT 8`
        ),
        tous(c.env, "SELECT nom, role, cree_le AS quand FROM utilisateurs WHERE role != 'admin' ORDER BY cree_le DESC LIMIT 6"),
        tous(c.env, "SELECT j.action, j.cible_type, j.cree_le AS quand, u.nom FROM journal j LEFT JOIN utilisateurs u ON u.id = j.acteur_id ORDER BY j.cree_le DESC LIMIT 10")
      ]);
      const d = /* @__PURE__ */ new Date();
      const prochain = new Date(d);
      const m = d.getUTCMinutes();
      if (m < 7) prochain.setUTCMinutes(7, 0, 0);
      else if (m < 37) prochain.setUTCMinutes(37, 0, 0);
      else prochain.setUTCHours(d.getUTCHours() + 1), prochain.setUTCMinutes(7, 0, 0);
      const fil = [
        ...offresRecentes.map((o) => ({ quand: o.quand, type: "offre", texte: `Robot : offre ajout\xE9e \xAB ${o.titre} \xBB${o.entreprise ? ` (${o.entreprise})` : ""}`, statut: o.statut })),
        ...candRecentes.map((x) => ({ quand: x.quand, type: "candidature", texte: `Candidature ${x.reference ?? ""} : ${x.nom} pour \xAB ${x.titre} \xBB` })),
        ...inscrits.map((x) => ({ quand: x.quand, type: "inscription", texte: `Inscription ${x.role === "recruteur" ? "entreprise" : "candidat"} : ${x.nom}` })),
        ...journal.map((x) => ({ quand: x.quand, type: "action", texte: `${x.nom ?? "Syst\xE8me"} \xB7 ${x.action}` })),
        ...collectes.slice(0, 6).map((x) => ({ quand: x.debut, type: "robot", texte: `Robot ${x.source} : ${x.trouvees} lue(s), ${x.nouvelles} nouvelle(s)${x.erreurs ? `, ${x.erreurs} erreur(s)` : ""}` }))
      ].sort((a, b) => String(b.quand).localeCompare(String(a.quand))).slice(0, 25);
      return {
        maintenant: t,
        chiffres,
        robots: robots.map((r) => ({ ...r, en_cours: Boolean(r.verrou && r.verrou > new Date(Date.now() - 15 * 6e4).toISOString()), verrou: void 0 })),
        collectes: collectes.map((x) => ({ ...x, journal: lireJson(x.journal, []) })),
        prochain_passage: prochain.toISOString(),
        fil
      };
    }
  ],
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
      const debutJour = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const [externes, sources, collectes, talents, externesCand, dossiers, villes, secteurs, metiers, competences, tauxReponse] = await Promise.all([
        tous(c.env, "SELECT statut, COUNT(*) AS n FROM offres_externes WHERE doublon_de IS NULL GROUP BY statut"),
        tous(c.env, "SELECT statut, COUNT(*) AS n, SUM(nb_erreurs) AS erreurs FROM sources_veille GROUP BY statut"),
        un(c.env, "SELECT COUNT(*) AS n, SUM(CASE WHEN statut = 'echec' THEN 1 ELSE 0 END) AS echecs, SUM(nouvelles) AS nouvelles, SUM(doublons) AS doublons FROM collectes WHERE debut >= ?", depuis30),
        un(c.env, "SELECT COUNT(*) AS inscrits, SUM(pc.talent_pool) AS consentants, SUM(CASE WHEN pc.cv_fichier_id IS NOT NULL AND pc.titre IS NOT NULL AND pc.competences != '[]' THEN 1 ELSE 0 END) AS complets FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE u.role = 'candidat' AND u.statut = 'actif'"),
        tous(c.env, "SELECT statut, COUNT(*) AS n FROM candidatures_externes GROUP BY statut"),
        un(c.env, "SELECT COUNT(*) AS n, SUM(CASE WHEN statut = 'transmis' THEN 1 ELSE 0 END) AS transmis, (SELECT COUNT(*) FROM presentations) AS presentations FROM dossiers"),
        tous(c.env, "SELECT ville AS cle, COUNT(*) AS n FROM (SELECT ville FROM offres WHERE statut = 'publiee' UNION ALL SELECT ville FROM offres_externes WHERE statut = 'publiee' AND doublon_de IS NULL) WHERE ville IS NOT NULL GROUP BY ville ORDER BY n DESC LIMIT 8"),
        tous(c.env, "SELECT secteur AS cle, COUNT(*) AS n FROM offres_externes WHERE statut = 'publiee' AND secteur IS NOT NULL AND doublon_de IS NULL GROUP BY secteur ORDER BY n DESC LIMIT 8"),
        tous(c.env, "SELECT metier AS cle, COUNT(*) AS n FROM (SELECT metier FROM offres WHERE statut = 'publiee' UNION ALL SELECT metier FROM offres_externes WHERE statut = 'publiee' AND doublon_de IS NULL) WHERE metier IS NOT NULL GROUP BY metier ORDER BY n DESC LIMIT 8"),
        tous(c.env, "SELECT value AS cle, COUNT(*) AS n FROM profils_candidats, json_each(profils_candidats.competences) GROUP BY lower(value) ORDER BY n DESC LIMIT 10"),
        un(c.env, "SELECT COUNT(*) AS n, SUM(CASE WHEN etape != 'nouvelle' THEN 1 ELSE 0 END) AS traitees FROM candidatures WHERE cree_le >= ?", depuis30)
      ]);
      const aujourdHui = await un(c.env, "SELECT COUNT(*) AS n FROM offres_externes WHERE detectee_le >= ? AND doublon_de IS NULL", debutJour);
      const [repertoire, demandes, honoraires, retours, etapesSourcing, sourcesErreur] = await Promise.all([
        un(c.env, "SELECT COUNT(*) AS n, SUM(nb_offres_actives > 0) AS actives, SUM(statut = 'verifiee') AS verifiees, SUM(completude < 60) AS incompletes, SUM(relation = 'cliente') AS clientes, SUM(relation IN ('prospect','contactee')) AS prospects FROM repertoire_entreprises WHERE statut != 'masquee'"),
        tous(c.env, "SELECT statut, COUNT(*) AS n, SUM(nb_postes) AS postes FROM demandes_recrutement GROUP BY statut"),
        tous(c.env, "SELECT honoraires_statut AS statut, COUNT(*) AS n, SUM(honoraires) AS montant FROM demandes_recrutement WHERE honoraires IS NOT NULL GROUP BY honoraires_statut"),
        tous(c.env, "SELECT decision, COUNT(*) AS n FROM dossiers_retours GROUP BY decision"),
        tous(c.env, "SELECT etape, COUNT(*) AS n FROM candidatures_externes GROUP BY etape"),
        tous(c.env, "SELECT id, nom, derniere_erreur, nb_erreurs FROM sources_veille WHERE statut = 'active' AND nb_erreurs > 0 ORDER BY nb_erreurs DESC LIMIT 5")
      ]);
      return {
        sourcing: { repertoire, demandes, honoraires, retours, etapes: etapesSourcing, sourcesErreur },
        comptes,
        entreprises,
        offres,
        candidatures,
        passages,
        inscriptions,
        candParJour,
        aValider,
        journal,
        veille: { externes, sources, collectes, aujourdHui: aujourdHui?.n ?? 0, candidatures: externesCand },
        talents,
        dossiers,
        villes,
        secteurs,
        metiers,
        competences,
        tauxReponse
      };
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
      const autorises = ["validation_offres", "message_accueil", "contact_email", "contact_telephone", "auto_notifier_admin_offre", "auto_alerte_collecte", "auto_expirer_offres", "auto_suggerer_candidats", "auto_rappel_profil", "auto_offres_candidats"];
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
        `SELECT ca.id, ca.reference, ca.etape, ca.cree_le, ca.maj_le, ca.score, o.id AS offre_id, o.reference AS offre_reference, o.titre, o.ville, o.pays, o.contrat, o.statut AS offre_statut,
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
      const o = await un(c.env, "SELECT id, titre, reference, nb_postes, entreprise_id, tests_requis, statut, expire_le, (SELECT COUNT(*) FROM candidatures x WHERE x.offre_id = offres.id AND x.etape = 'embauche') AS embauches FROM offres WHERE id = ?", c.params.id);
      if (!o || o.statut !== "publiee") throw introuvable("Cette offre n'accepte plus de candidatures.");
      if (o.embauches >= (o.nb_postes || 1)) throw invalide("Tous les postes de cette offre sont pourvus.");
      if (o.expire_le && o.expire_le < maintenant().slice(0, 10)) throw invalide("Cette offre a expir\xE9.");
      if (await un(c.env, "SELECT 1 FROM candidatures WHERE offre_id = ? AND candidat_id = ?", o.id, u.id)) throw invalide("Vous avez d\xE9j\xE0 postul\xE9 \xE0 cette offre.");
      const p = await un(c.env, "SELECT cv_fichier_id FROM profils_candidats WHERE utilisateur_id = ?", u.id);
      const cv = b.cvFichierId ? String(b.cvFichierId) : p?.cv_fichier_id;
      if (cv && !await un(c.env, "SELECT 1 FROM fichiers WHERE id = ? AND proprietaire_id = ? AND nature = 'cv'", cv, u.id)) throw invalide("CV introuvable.");
      if (!cv) throw invalide("Ajoutez votre CV avant de postuler.");
      const id = uid();
      const t = maintenant();
      const reference = await prochainNumero(c.env, "CA", 5);
      await exec(
        c.env,
        "INSERT INTO candidatures (id, offre_id, candidat_id, message, cv_fichier_id, etape, source, cree_le, maj_le, reference) VALUES (?,?,?,?,?,?,?,?,?,?)",
        id,
        o.id,
        u.id,
        texte(b.message, "Le message", { max: 3e3 }),
        cv,
        "nouvelle",
        texte(b.source, "La source", { max: 40 }) ?? "site",
        t,
        t,
        reference
      );
      await evenement(c.env, id, u.id, "candidature", `Candidature envoy\xE9e : n\xB0 ${reference}${o.reference ? ` (offre ${o.reference})` : ""}`, true);
      await notifier(c.env, [u.id], "candidature", `Candidature re\xE7ue : n\xB0 ${reference}`, `${o.titre}${o.reference ? ` (${o.reference})` : ""}. Gardez ce num\xE9ro pour suivre votre dossier.`, `/espace/candidatures/${id}`);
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
      return { id, reference, testsAFaire: tests.length };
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
  const externes = await tous(
    c.env,
    `SELECT x.id, x.titre, x.ville, x.pays, x.contrat, x.competences, x.detectee_le AS publiee_le, CASE WHEN x.entreprise IS NULL OR lower(x.entreprise) LIKE '%acpe%' OR lower(x.entreprise) LIKE '%agence congolaise%' THEN 'Entreprise non pr\xE9cis\xE9e' ELSE x.entreprise END AS entreprise_nom, 1 AS externe
     FROM offres_externes x JOIN sources_veille s ON s.id = x.source_id
     WHERE x.statut = 'publiee' AND x.doublon_de IS NULL AND (x.date_limite IS NULL OR x.date_limite >= ?) ORDER BY x.detectee_le DESC LIMIT 80`,
    maintenant().slice(0, 10)
  );
  offres.push(...externes);
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const set = new Set(comp.map(norm));
  const titre = norm(p?.titre ?? "");
  return offres.map((o) => {
    const oc = lireJson(o.competences, []);
    const communes = oc.filter((x) => set.has(norm(x))).length;
    let s = oc.length ? 60 * communes / oc.length : 0;
    if (p?.pays && o.pays === p.pays) s += 20;
    if (titre && titre.split(/\s+/).some((m) => m.length > 3 && norm(o.titre).includes(m))) s += 20;
    return { ...o, competences: void 0, externe: !!o.externe, pertinence: Math.round(s) };
  }).sort((a, b) => b.pertinence - a.pertinence || String(b.publiee_le ?? "").localeCompare(String(a.publiee_le ?? ""))).slice(0, 8);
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
    expire_le: texte(b.expire_le, "La date d'expiration", { max: 10 }),
    nb_postes: b.nb_postes === void 0 || b.nb_postes === "" ? null : entier(b.nb_postes, "Le nombre de postes", { min: 1, max: 500 })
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
           salaire_min, salaire_max, devise, experience_min, niveau_etudes, tests_requis, confidentielle, statut, expire_le, cree_le, maj_le, reference, nb_postes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'brouillon',?,?,?,?,?)`,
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
        t,
        await prochainNumero(c.env, "EE", 4),
        o.nb_postes ?? 1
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
      const e = await un(c.env, "SELECT nom FROM entreprises WHERE id = ?", o.entreprise_id);
      return { ...o, entreprise_nom: e?.nom ?? null, competences: lireJson(o.competences, []), tests_requis: lireJson(o.tests_requis, []) };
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
           salaire_min = ?, salaire_max = ?, devise = ?, experience_min = ?, niveau_etudes = ?, tests_requis = ?, confidentielle = ?, expire_le = ?, nb_postes = COALESCE(?, nb_postes), maj_le = ? WHERE id = ?`,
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
        o.nb_postes,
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
          salaire_max, devise, experience_min, niveau_etudes, tests_requis, confidentielle, statut, cree_le, maj_le, reference, nb_postes)
         SELECT ?, entreprise_id, ?, titre || ' (copie)', ?, metier, description, missions, profil, competences, pays, ville, contrat, teletravail, salaire_min, salaire_max,
          devise, experience_min, niveau_etudes, tests_requis, confidentielle, 'brouillon', ?, ?, ?, nb_postes FROM offres WHERE id = ?`,
        id,
        user.id,
        `${o.slug}-copie-${id.slice(0, 4)}`,
        t,
        t,
        await prochainNumero(c.env, "EE", 4),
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
        `SELECT ca.id, ca.reference, ca.etape, ca.score, ca.cree_le, ca.maj_le, ca.offre_id, o.titre AS offre, u.id AS candidat_id, u.nom, pc.titre AS profil_titre, pc.ville, pc.pays,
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
  logo: { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" },
  flyer: { "image/png": "png", "image/jpeg": "jpg" }
};
var TAILLE_MAX = 5 * 1024 * 1024;
async function peutLireFichier(c, f) {
  if (f.nature === "logo" || f.nature === "flyer") return true;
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
      if (nature === "flyer" && u.role === "candidat") throw invalide("R\xE9serv\xE9 aux recruteurs et \xE0 l\u2019administration.");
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
          "cache-control": f.nature === "logo" || f.nature === "flyer" ? "public, max-age=86400" : "private, no-store",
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

// src/worker/veille.ts
var AGENT = "EliteEmploiVeille/1.0 (+https://emploi.agence-elite.fr/legal/veille)";
var VILLES_PRIORITAIRES = ["Brazzaville", "Pointe-Noire", "Dolisie", "Ouesso", "Nkayi", "Oyo", "Sibiti", "Owando", "Impfondo", "Madingou", "Kinkala", "Djambala", "Ewo", "Mossendjo", "Gamboma"];
var RESUME_MAX = 420;
var ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "\xE9", egrave: "\xE8", ecirc: "\xEA", agrave: "\xE0", acirc: "\xE2", ccedil: "\xE7", ocirc: "\xF4", ucirc: "\xFB", icirc: "\xEE", iuml: "\xEF", euml: "\xEB", rsquo: "\u2019", lsquo: "\u2018", ldquo: "\u201C", rdquo: "\u201D", hellip: "\u2026", ndash: "\u2013", mdash: "\u2014", laquo: "\xAB", raquo: "\xBB", deg: "\xB0", Eacute: "\xC9" };
function decoder(t) {
  return t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENTITES[n] ?? m);
}
function sansHtml(t) {
  if (!t) return "";
  return decoder(decoder(String(t))).replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/[ \t\r\f\v]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}
var normaliser2 = (t) => (t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
var MOTS_VIDES = /* @__PURE__ */ new Set(["de", "du", "des", "la", "le", "les", "un", "une", "et", "en", "pour", "a", "au", "aux", "h", "f", "hf", "fh", "recrute", "recrutement", "offre", "emploi", "poste", "cherche", "recherche"]);
var motsCles = (t) => new Set(normaliser2(t).split(" ").filter((m) => m.length > 1 && !MOTS_VIDES.has(m)));
function similarite(a, b) {
  const x = motsCles(a);
  const y = motsCles(b);
  if (!x.size || !y.size) return 0;
  let c = 0;
  for (const m of x) if (y.has(m)) c++;
  return c / (x.size + y.size - c);
}
async function empreinteOffre(o) {
  const cle = [[...motsCles(o.titre)].sort().join(" "), normaliser2(o.entreprise), normaliser2(o.ville)].join("|");
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cle));
  return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function resumer(t) {
  const s = sansHtml(t).replace(/\n+/g, " ").trim();
  if (s.length <= RESUME_MAX) return s || null;
  const coupe = s.slice(0, RESUME_MAX);
  const fin = Math.max(coupe.lastIndexOf(". "), coupe.lastIndexOf(" "));
  return coupe.slice(0, fin > 200 ? fin + 1 : RESUME_MAX).trim() + "\u2026";
}
var CONTRATS2 = [
  [/\bcdi\b|dur[ée]e ind[ée]termin[ée]e|permanent/i, "cdi"],
  [/\bcdd\b|dur[ée]e d[ée]termin[ée]e|fixed[- ]term|temporary/i, "cdd"],
  [/\bstage\b|stagiaire|internship|\bintern\b/i, "stage"],
  [/alternance|apprentissage/i, "alternance"],
  [/int[ée]rim/i, "interim"],
  [/consultan(t|cy)|consultance|prestataire/i, "consultant"],
  [/freelance|ind[ée]pendant/i, "freelance"]
];
function detecterContrat(t) {
  for (const [r, c] of CONTRATS2) if (r.test(t)) return c;
  return null;
}
function detecterVille(t) {
  const n = normaliser2(t);
  for (const v of VILLES_PRIORITAIRES) if (new RegExp(`\\b${normaliser2(v)}\\b`).test(n)) return v;
  return null;
}
var MOIS = { janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12, january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
function dateIso(v) {
  if (!v) return null;
  const s = String(v).trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = /(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/i.exec(s);
  if (m && MOIS[normaliser2(m[2])]) return `${m[3]}-${String(MOIS[normaliser2(m[2])]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}
function detecterDateLimite(t) {
  const m = /(date limite|d[ée]lai|avant le|au plus tard le|closing date|deadline)[^0-9a-z]{0,20}([^\n]{0,40})/i.exec(t);
  return m ? dateIso(m[2]) : null;
}
var MOTS_METIERS = [
  [/comptab|financ|audit|tr[ée]sor|fiscal|account/i, "Comptabilit\xE9 et finance"],
  [/secr[ée]tai|assistant(e)? de direction|accueil|administrati/i, "Administration et secr\xE9tariat"],
  [/commercia|vente|vendeu|sales|business develop/i, "Commercial et vente"],
  [/marketing|communication|community/i, "Marketing et communication"],
  [/informati|d[ée]veloppeu|r[ée]seau|syst[eè]me|data|digital|software|it\b/i, "Informatique et digital"],
  [/ressources humaines|\brh\b|recrut|paie|human resources/i, "Ressources humaines"],
  [/logisti|transport|chauffeur|magasin|supply|entrep[oô]t/i, "Logistique et transport"],
  [/maintenance|m[ée]cani|[ée]lectri|technicien|industri|soud|instrument/i, "Industrie et maintenance"],
  [/p[ée]trol|offshore|oil|gas|forage|drilling/i, "P\xE9trole, gaz et offshore"],
  [/btp|g[ée]nie civil|chantier|construction|ma[cç]on/i, "BTP et construction"],
  [/\bhse\b|qhse|s[ée]curit[ée]|environnement|safety/i, "Hygi\xE8ne, s\xE9curit\xE9, environnement"]
];
function detecterMetier(t) {
  for (const [r, m] of MOTS_METIERS) if (r.test(t) && METIERS.includes(m)) return m;
  return null;
}
var robotsCache = /* @__PURE__ */ new Map();
function reglesRobots(txt) {
  const interdits = [];
  const autorises = [];
  let concerne = false;
  let groupeOuvert = false;
  for (const brute of txt.split(/\r?\n/)) {
    const l = brute.replace(/#.*/, "").trim();
    if (!l) continue;
    const [cle, ...reste] = l.split(":");
    const v = reste.join(":").trim();
    const k = cle.trim().toLowerCase();
    if (k === "user-agent") {
      if (!groupeOuvert) concerne = false;
      groupeOuvert = true;
      if (v === "*" || /eliteemploi/i.test(v)) concerne = true;
    } else {
      groupeOuvert = false;
      if (!concerne) continue;
      if (k === "disallow" && v) interdits.push(v);
      if (k === "allow" && v) autorises.push(v);
    }
  }
  return { interdits, autorises };
}
function cheminAutorise(regles, chemin) {
  const correspond = (motif) => {
    const r = new RegExp("^" + motif.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    return r.test(chemin);
  };
  const i = Math.max(-1, ...regles.interdits.filter(correspond).map((m) => m.length));
  const a = Math.max(-1, ...regles.autorises.filter(correspond).map((m) => m.length));
  return i < 0 || a >= i;
}
async function robotsAutorise(url2) {
  let r = robotsCache.get(url2.origin);
  if (!r) {
    try {
      const res = await fetch(`${url2.origin}/robots.txt`, { headers: { "user-agent": AGENT }, signal: AbortSignal.timeout(1e4) });
      r = res.ok ? reglesRobots(await res.text()) : { interdits: [], autorises: [] };
    } catch {
      r = { interdits: [], autorises: [] };
    }
    robotsCache.set(url2.origin, r);
  }
  return cheminAutorise(r, url2.pathname + url2.search);
}
async function recuperer(adresse, budget, type = "texte") {
  const url2 = new URL(adresse);
  if (!/^https?:$/.test(url2.protocol)) throw new Error("Adresse non autoris\xE9e.");
  if (!await robotsAutorise(url2)) throw new Error(`Interdit par robots.txt : ${url2.pathname}`);
  let derniere;
  for (let essai = 0; essai < 3; essai++) {
    if (budget.reste-- <= 0) throw new Error("Limite de requ\xEAtes atteinte pour cette collecte.");
    try {
      const res = await fetch(url2.toString(), { headers: { "user-agent": AGENT, accept: type === "json" ? "application/json" : "text/html,application/xml,application/rss+xml;q=0.9,*/*;q=0.8", "accept-language": "fr,en;q=0.7" }, signal: AbortSignal.timeout(2e4), redirect: "follow" });
      if (res.status === 403 || res.status === 401) throw Object.assign(new Error(`Acc\xE8s refus\xE9 par le site (${res.status}).`), { definitif: true });
      if (res.status === 404) throw Object.assign(new Error("Page introuvable (404)."), { definitif: true });
      if (!res.ok) throw new Error(`R\xE9ponse ${res.status}`);
      return type === "json" ? await res.json() : (await res.text()).slice(0, 2e6);
    } catch (e) {
      derniere = e;
      if (e?.definitif) break;
      await new Promise((r) => setTimeout(r, 800 * (essai + 1)));
    }
  }
  throw derniere instanceof Error ? derniere : new Error(String(derniere));
}
function lireRss(xml, base) {
  const items = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  const champ = (it, ...noms) => {
    for (const n of noms) {
      const m = new RegExp(`<${n}\\b[^>]*>([\\s\\S]*?)<\\/${n}>`, "i").exec(it);
      if (m) return decoder(m[1]).trim();
    }
    return null;
  };
  return items.map((it) => {
    let lien = champ(it, "link", "guid");
    if (!lien) lien = /<link[^>]*href="([^"]+)"/i.exec(it)?.[1] ?? null;
    const titre = sansHtml(champ(it, "title"));
    if (!lien || !titre) return null;
    return { url: new URL(sansHtml(lien), base).toString(), titre, description: champ(it, "description", "summary", "content:encoded", "content"), publiee_le: dateIso(champ(it, "pubDate", "published", "updated", "dc:date")), entreprise: sansHtml(champ(it, "author", "dc:creator")) || null };
  }).filter(Boolean);
}
function lireJsonLd(html, url2) {
  const res = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let d;
    try {
      d = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const pile = Array.isArray(d) ? [...d] : [d];
    while (pile.length) {
      const o = pile.shift();
      if (!o || typeof o !== "object") continue;
      if (Array.isArray(o["@graph"])) pile.push(...o["@graph"]);
      const types = [].concat(o["@type"] ?? []);
      if (!types.includes("JobPosting")) continue;
      const lieu = [].concat(o.jobLocation ?? [])[0];
      const adresse = lieu?.address ?? {};
      const salaire = o.baseSalary?.value;
      res.push({
        url: o.url ? new URL(o.url, url2).toString() : url2,
        titre: sansHtml(o.title ?? o.name),
        entreprise: sansHtml(o.hiringOrganization?.name ?? (typeof o.hiringOrganization === "string" ? o.hiringOrganization : "")) || null,
        ville: sansHtml(adresse.addressLocality) || null,
        pays: adresse.addressCountry?.name ?? adresse.addressCountry ?? null,
        secteur: sansHtml(o.industry) || null,
        description: o.description ?? null,
        contrat: [].concat(o.employmentType ?? []).join(" ") || null,
        experience: sansHtml(typeof o.experienceRequirements === "string" ? o.experienceRequirements : o.experienceRequirements?.monthsOfExperience ? `${Math.round(o.experienceRequirements.monthsOfExperience / 12)} an(s)` : "") || null,
        formation: sansHtml(typeof o.educationRequirements === "string" ? o.educationRequirements : o.educationRequirements?.credentialCategory ?? "") || null,
        publiee_le: dateIso(o.datePosted),
        date_limite: dateIso(o.validThrough),
        salaire: salaire ? `${salaire.minValue ?? salaire.value ?? ""}${salaire.maxValue ? " \u2013 " + salaire.maxValue : ""} ${o.baseSalary?.currency ?? ""}`.trim() : null,
        teletravail: o.jobLocationType === "TELECOMMUTE" ? "total" : null
      });
    }
  }
  return res.filter((o) => o.titre);
}
function lireMeta(html, url2) {
  const meta = (nom) => decoder(new RegExp(`<meta[^>]+(?:property|name)=["']${nom}["'][^>]*content=["']([^"']*)["']`, "i").exec(html)?.[1] ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${nom}["']`, "i").exec(html)?.[1] ?? "");
  const h1 = sansHtml(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]);
  const titre = h1 || sansHtml(meta("og:title")) || sansHtml(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1]);
  if (!titre) return null;
  const corps = sansHtml(/<(main|article)\b[\s\S]*?<\/\1>/i.exec(html)?.[0] ?? "");
  return { url: url2, titre: titre.slice(0, 200), description: meta("og:description") || meta("description") || corps.slice(0, 1500) || null, date_limite: detecterDateLimite(corps) };
}
var LIBELLES_CONTRAT = { cdi: "CDI", cdd: "CDD", stage: "Stage", alternance: "Alternance", interim: "Int\xE9rim", consultant: "Mission de conseil", freelance: "Mission ind\xE9pendante" };
function premiereLettre(t) {
  const x = t.trim();
  if (x && x === x.toUpperCase()) return x.charAt(0) + x.slice(1).toLowerCase();
  return x.charAt(0).toUpperCase() + x.slice(1);
}
var RUBRIQUES = [
  ["missions", /^(missions?|t[aâ]ches|responsabilit[ée]s|activit[ée]s|attributions|r[ôo]le|vos missions|principales missions)/i],
  ["profil", /^(profil|qualifications?|comp[ée]tences|exigences|crit[èe]res|conditions? d.?(acc[èe]s|admission|[ée]ligibilit[ée])|savoir|aptitudes|formation|exp[ée]rience|dipl[ôo]me|niveau)/i],
  ["dossier", /^(dossier|pi[èe]ces|documents?|composition du dossier|comment postuler|modalit[ée]s|candidature|pour postuler)/i],
  ["avantages", /^(avantages|conditions de travail|nous offrons|nous vous offrons|r[ée]mun[ée]ration|package|salaire)/i],
  ["description", /^(description|pr[ée]sentation|contexte|objectifs?|mission principale|r[ée]sum[ée]|poste|[àa] propos)/i]
];
var FIN_ANNONCE = /^(postuler|retour|partager|l.agence congolaise pour l.emploi accompagne|offres similaires|connexion|s.inscrire|se connecter)/i;
var sansCoordonnees = (t) => t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "(adresse sur l\u2019annonce d\u2019origine)").replace(/(\+?\d[\d .-]{7,}\d)/g, (m) => m.replace(/\D/g, "").length >= 8 ? "(num\xE9ro sur l\u2019annonce d\u2019origine)" : m);
function lireRubriques(corps) {
  const res = {};
  let courante = null;
  for (const brut of corps.split("\n")) {
    const l = brut.replace(/^[\s•·▪◦*-]+/, "").trim();
    if (!l) continue;
    if (FIN_ANNONCE.test(l)) {
      if (courante) break;
      continue;
    }
    const m = /^([^:]{3,70}?)\s*:\s*(.*)$/.exec(l);
    const titre = (m ? m[1] : l.length < 60 ? l : "").trim();
    const rub = titre ? RUBRIQUES.find(([, r]) => r.test(titre))?.[0] : void 0;
    if (rub) {
      courante = rub;
      const reste = m?.[2]?.trim();
      if (reste && reste.length > 1) (res[rub] ??= []).push(sansCoordonnees(reste).slice(0, 400));
      else res[rub] ??= [];
      continue;
    }
    if (courante && (res[courante]?.length ?? 0) < 25 && l.length > 2) (res[courante] ??= []).push(sansCoordonnees(l).slice(0, 400));
  }
  for (const k of Object.keys(res)) if (!res[k].length) delete res[k];
  return res;
}
function lireFiche(html, url2, nomSource = "le site d\u2019origine") {
  const h1 = sansHtml(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]);
  if (!h1) return null;
  const titre = premiereLettre(h1).slice(0, 200);
  const apres = (libelle) => sansHtml(new RegExp(`${libelle}\\s*</[^>]+>\\s*(?:<[^>]+>\\s*)*([^<]{2,80})<`, "i").exec(html)?.[1]);
  const debut = html.search(/offre-consultation__main|job-single|<main\b|<article\b/i);
  const corps = sansHtml(debut >= 0 ? html.slice(debut, debut + 2e4) : html);
  const champ = (libelle) => {
    const v = new RegExp(`${libelle}\\s*:\\s*([^\\n]{2,90})`, "i").exec(corps)?.[1]?.trim();
    return v && !/^(si applicable|n\/?a|-)$/i.test(v) && !/^\[[^\]]*\]?$/.test(v) && !/^\[/.test(v) ? v.replace(/,?\s*si applicable$/i, "").trim() : null;
  };
  const contratTexte = apres("Type de contrat") || champ("Type de contrat");
  const limite = dateIso(apres("Date limite")) ?? detecterDateLimite(corps);
  const entreprise = champ("Entreprise") || champ("Employeur") || champ("Structure");
  const lieu = champ("Lieu") || champ("Localisation");
  const ville = lieu && detecterVille(lieu) || (lieu ? premiereLettre(lieu.split(/[,(/]/)[0]).slice(0, 60) : null) || detecterVille(corps);
  const salaire = champ("R\xE9mun\xE9ration") || champ("Salaire");
  const contrat = detecterContrat(`${contratTexte ?? ""} ${titre}`);
  const morceaux = [
    `${titre}${contrat ? ` (${LIBELLES_CONTRAT[contrat] ?? contrat})` : contratTexte ? ` (${contratTexte})` : ""}${ville ? ` \xE0 ${ville}` : " au Congo"}${entreprise ? `, pour ${entreprise}` : ""}.`,
    salaire && /\d/.test(salaire) ? `R\xE9mun\xE9ration indiqu\xE9e : ${salaire.replace(/\s+/g, " ")}.` : "",
    limite ? `Candidatures jusqu\u2019au ${limite.split("-").reverse().join("/")}.` : "",
    `Annonce publi\xE9e par ${nomSource} : consultez l\u2019annonce d\u2019origine pour le d\xE9tail du poste et pour postuler.`
  ];
  const debutMain = html.search(/offre-consultation__main/i);
  const details = lireRubriques(sansHtml(debutMain >= 0 ? html.slice(debutMain, debutMain + 3e4) : html.slice(Math.max(0, debut))));
  const postes = Number(/(?:nombre de postes?|postes? [àa] pourvoir|nombre de places?)\s*:?\s*(\d{1,3})/i.exec(corps)?.[1] ?? /\b(\d{1,3})\s+postes?\b/i.exec(corps)?.[1] ?? 0) || null;
  return { url: url2, titre, entreprise: entreprise?.slice(0, 160) ?? null, ville, pays: "CG", description: corps.slice(0, 4e3), contrat: contratTexte, date_limite: limite, salaire: salaire?.slice(0, 80) ?? null, resume: morceaux.filter(Boolean).join(" "), details, nb_postes: postes };
}
function liensCorrespondants(html, base, motif, max) {
  const r = new RegExp(motif);
  const vus = /* @__PURE__ */ new Set();
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)) {
    try {
      const u = new URL(decoder(m[1]), base);
      if (u.origin !== new URL(base).origin) continue;
      if (r.test(u.pathname + u.search)) vus.add(u.toString());
    } catch {
    }
    if (vus.size >= max) break;
  }
  return [...vus];
}
async function extraire(env, s, budget, bilan) {
  const conf = lireJson(s.config, {});
  if (s.methode === "rss") return lireRss(await recuperer(s.url, budget), s.url);
  if (s.methode === "jsonld") return lireJsonLd(await recuperer(s.url, budget), s.url);
  if (s.methode === "api_reliefweb") {
    const appname = conf.appname || env.RELIEFWEB_APPNAME;
    if (!appname) throw new Error("ReliefWeb demande un nom d\u2019application approuv\xE9 (champ \xAB appname \xBB de la source).");
    const pays = (conf.pays_iso3 ?? "COG").toUpperCase();
    const url2 = `https://api.reliefweb.int/v2/jobs?appname=${encodeURIComponent(appname)}&profile=full&limit=${Math.min(100, conf.max ?? 50)}&sort[]=date.created:desc&filter[field]=country.iso3&filter[value]=${pays}`;
    const d = await recuperer(url2, budget, "json");
    return (d?.data ?? []).map((j) => {
      const f = j.fields ?? {};
      return {
        url: f.url_alias || f.url || `https://reliefweb.int/job/${j.id}`,
        titre: f.title,
        entreprise: f.source?.[0]?.name ?? null,
        ville: f.city?.[0]?.name ?? null,
        pays: f.country?.[0]?.iso3 === "COG" ? "CG" : f.country?.[0]?.name ?? null,
        description: f.body ?? null,
        contrat: f.type?.[0]?.name ?? null,
        experience: f.experience?.[0]?.name ?? null,
        publiee_le: dateIso(f.date?.created),
        date_limite: dateIso(f.date?.closing),
        secteur: f.career_categories?.[0]?.name ?? null
      };
    });
  }
  const motif = conf.motif_liens;
  if (!motif) throw new Error("M\xE9thode \xAB liens \xBB : le motif des liens d\u2019annonces n\u2019est pas configur\xE9.");
  const nbPages = Math.max(1, Math.min(Number(conf.pages) || 1, 15));
  const maxLiens = Math.min(Number(conf.max) || 25, nbPages > 1 ? 200 : 40);
  const liens = [];
  for (let p = 1; p <= nbPages && liens.length < maxLiens; p++) {
    const u = new URL(s.url);
    if (p > 1) u.searchParams.set(conf.parametre_page || "page", String(p));
    let liste;
    try {
      liste = await recuperer(u.toString(), budget);
    } catch (e) {
      if (p === 1) throw e;
      bilan.journal.push(`Page ${p} : ${e.message}`);
      break;
    }
    for (const l of liensCorrespondants(liste, s.url, motif, maxLiens)) if (!liens.includes(l) && liens.length < maxLiens) liens.push(l);
  }
  const connues = /* @__PURE__ */ new Set();
  for (let i = 0; i < liens.length; i += 50) {
    const paquet = liens.slice(i, i + 50);
    for (const x of await tous(env, `SELECT url_origine FROM offres_externes WHERE url_origine IN (${paquet.map(() => "?").join(",")})`, ...paquet)) connues.add(x.url_origine);
  }
  const res = [];
  for (const l of liens) {
    if (connues.has(l) && !conf.relire) {
      res.push({ url: l, titre: "" });
      continue;
    }
    if (budget.reste <= 2) {
      bilan.journal.push("Budget de requ\xEAtes atteint : la suite sera lue \xE0 la prochaine collecte.");
      break;
    }
    try {
      const html = await recuperer(l, budget);
      const ld = conf.analyse === "fiche" ? [] : lireJsonLd(html, l);
      const o = conf.analyse === "fiche" ? lireFiche(html, l, conf.nom_court || s.nom) : ld[0] ?? lireMeta(html, l);
      if (o) res.push({ ...o, url: l });
    } catch (e) {
      bilan.erreurs++;
      bilan.journal.push(`${l} : ${e.message}`);
    }
  }
  return res;
}
async function enregistrerOffre(env, s, o, bilan) {
  const t = maintenant();
  const meme = await un(env, "SELECT id, statut FROM offres_externes WHERE url_origine = ?", o.url);
  if (meme) {
    await exec(env, "UPDATE offres_externes SET vue_le = ? WHERE id = ?", t, meme.id);
    if (o.titre && o.date_limite) await exec(env, "UPDATE offres_externes SET date_limite = COALESCE(date_limite, ?), maj_le = ? WHERE id = ?", o.date_limite, t, meme.id);
    if (o.titre && o.details && Object.keys(o.details).length) await exec(env, "UPDATE offres_externes SET details = ?, nb_postes = COALESCE(?, nb_postes), verifiee_le = ? WHERE id = ?", JSON.stringify(o.details), o.nb_postes ?? null, t, meme.id);
    bilan.mises_a_jour++;
    return;
  }
  if (!o.titre) return;
  const texteComplet = sansHtml(`${o.titre}
${o.description ?? ""}
${Object.values(o.details ?? {}).flat().join("\n")}`);
  const ville = o.ville || detecterVille(texteComplet);
  const paysTexte = normaliser2(o.pays);
  const pays = !o.pays ? s.pays : /^(cg|cog|congo|republic of the congo|republique du congo)$/.test(paysTexte) ? "CG" : o.pays.length === 2 ? o.pays.toUpperCase() : s.pays;
  const entreprise = o.entreprise?.slice(0, 160) || null;
  const emp = await empreinteOffre({ titre: o.titre, entreprise, ville });
  let original = await un(env, "SELECT id, sources_vues FROM offres_externes WHERE empreinte = ? AND doublon_de IS NULL AND detectee_le > strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-60 days')", emp);
  if (!original && entreprise) {
    const proches = await tous(env, "SELECT id, titre, sources_vues FROM offres_externes WHERE doublon_de IS NULL AND lower(entreprise) = lower(?) AND COALESCE(ville,'') = COALESCE(?,'') AND detectee_le > strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-60 days') LIMIT 50", entreprise, ville);
    original = proches.find((p) => similarite(p.titre, o.titre) >= 0.75) ?? null;
  }
  if (original) {
    const vues = new Set(lireJson(original.sources_vues, []));
    vues.add(o.url);
    await exec(env, "UPDATE offres_externes SET sources_vues = ?, vue_le = ? WHERE id = ?", JSON.stringify([...vues].slice(0, 20)), t, original.id);
    bilan.doublons++;
    return;
  }
  const competences = lireJson(env.__competences ?? "[]", []).filter((c) => new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(texteComplet)).slice(0, 12);
  const limite = o.date_limite ?? detecterDateLimite(texteComplet);
  const echue = !!limite && limite < (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const statut = echue ? "expiree" : s.publication_auto ? "publiee" : "detectee";
  const id = uid();
  const conf = lireJson(s.config, {});
  await exec(
    env,
    `INSERT INTO offres_externes (id, source_id, url_origine, empreinte, titre, entreprise, ville, pays, secteur, metier, resume, contrat, experience, formation, competences, publiee_le, date_limite, salaire, teletravail, detectee_le, vue_le, maj_le, statut, mode_candidature, sources_vues, details, nb_postes, verifiee_le)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    id,
    s.id,
    o.url,
    emp,
    o.titre.slice(0, 200),
    entreprise,
    ville,
    pays,
    o.secteur?.slice(0, 120) ?? null,
    detecterMetier(texteComplet),
    o.resume?.slice(0, 600) || resumer(o.description),
    detecterContrat(`${o.contrat ?? ""} ${o.titre}`) ?? (o.contrat ? null : detecterContrat(texteComplet)),
    o.experience?.slice(0, 120) ?? null,
    o.formation?.slice(0, 160) ?? null,
    JSON.stringify(competences),
    o.publiee_le ?? null,
    limite,
    o.salaire?.slice(0, 80) ?? null,
    o.teletravail ?? null,
    t,
    t,
    t,
    statut,
    conf.candidature === "elite" ? "elite" : "externe",
    JSON.stringify([o.url]),
    JSON.stringify(o.details ?? {}),
    o.nb_postes ?? null,
    t
  );
  await exec(env, "INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)", uid(), id, statut === "publiee" ? "detectee_publiee" : statut === "expiree" ? "detectee_echue" : "detectee", null, s.nom, t);
  bilan.nouvelles++;
}
async function collecterSource(env, sourceId, declencheur, acteur = null) {
  const t = maintenant();
  const pris = await env.DB.prepare("UPDATE sources_veille SET verrou = ? WHERE id = ? AND (verrou IS NULL OR verrou < strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-15 minutes'))").bind(t, sourceId).run();
  if (!pris.meta.changes) return { deja: true };
  const s = await un(env, "SELECT * FROM sources_veille WHERE id = ?", sourceId);
  const cid = uid();
  await exec(env, "INSERT INTO collectes (id, source_id, declencheur, debut) VALUES (?,?,?,?)", cid, sourceId, declencheur, t);
  const bilan = { trouvees: 0, nouvelles: 0, mises_a_jour: 0, doublons: 0, erreurs: 0, journal: [] };
  const budget = { reste: declencheur === "manuel" ? 45 : 40 };
  let statut = "reussie";
  try {
    ;
    env.__competences = JSON.stringify(await competencesConnues(env));
    const offres = await extraire(env, s, budget, bilan);
    bilan.trouvees = offres.length;
    for (const o of offres) {
      try {
        await enregistrerOffre(env, s, o, bilan);
      } catch (e) {
        bilan.erreurs++;
        bilan.journal.push(`${o.url} : ${e.message}`);
      }
    }
    if (bilan.erreurs) statut = "partielle";
    bilan.journal.unshift(`${bilan.trouvees} annonce(s) lue(s), ${bilan.nouvelles} nouvelle(s), ${bilan.doublons} doublon(s), ${bilan.mises_a_jour} d\xE9j\xE0 connue(s).`);
  } catch (e) {
    statut = "echec";
    bilan.erreurs++;
    bilan.journal.unshift(`\xC9chec : ${e.message}`);
  }
  const fin = maintenant();
  await exec(env, "UPDATE collectes SET fin = ?, statut = ?, trouvees = ?, nouvelles = ?, mises_a_jour = ?, doublons = ?, erreurs = ?, journal = ? WHERE id = ?", fin, statut, bilan.trouvees, bilan.nouvelles, bilan.mises_a_jour, bilan.doublons, bilan.erreurs, JSON.stringify(bilan.journal.slice(0, 60)), cid);
  await exec(
    env,
    `UPDATE sources_veille SET verrou = NULL, derniere_collecte = ?, derniere_reussite = CASE WHEN ? != 'echec' THEN ? ELSE derniere_reussite END,
       nb_offres = (SELECT COUNT(*) FROM offres_externes WHERE source_id = ?), nb_nouveautes = ?, nb_doublons = nb_doublons + ?, nb_erreurs = nb_erreurs + ?,
       derniere_erreur = CASE WHEN ? = 'echec' THEN ? ELSE derniere_erreur END, maj_le = ? WHERE id = ?`,
    fin,
    statut,
    fin,
    sourceId,
    bilan.nouvelles,
    bilan.doublons,
    bilan.erreurs,
    statut,
    bilan.journal[0] ?? null,
    fin,
    sourceId
  );
  await journaliser(env, acteur, `veille.collecte_${statut}`, "source", sourceId, { nouvelles: bilan.nouvelles, doublons: bilan.doublons, erreurs: bilan.erreurs });
  if (statut === "echec" && await parametre(env, "auto_alerte_collecte") !== "false") {
    await notifier(env, (await tous(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id), "veille", `Collecte en \xE9chec : ${s.nom}`, bilan.journal[0], "/admin/veille");
  }
  if (bilan.nouvelles && s.publication_auto === 0 && await parametre(env, "auto_notifier_admin_offre") !== "false") {
    await notifier(env, (await tous(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id), "veille", `${bilan.nouvelles} nouvelle(s) offre(s) externe(s) \xE0 v\xE9rifier`, s.nom, "/admin/veille?onglet=offres");
  }
  return { collecte: cid, statut, reste: budget.reste, ...bilan };
}
async function parametre(env, cle) {
  return (await un(env, "SELECT valeur FROM parametres WHERE cle = ?", cle))?.valeur ?? null;
}
async function competencesConnues(env) {
  const lignes = await tous(env, "SELECT competences FROM offres WHERE statut = 'publiee' UNION ALL SELECT competences FROM profils_candidats WHERE competences != '[]' LIMIT 400");
  const set = /* @__PURE__ */ new Set();
  for (const l of lignes) for (const c of lireJson(l.competences, [])) if (c.length > 2) set.add(c);
  for (const c of ["Excel", "Word", "SAP", "Sage", "SYSCOHADA", "Anglais", "Fran\xE7ais", "Permis B", "AutoCAD", "Python", "SQL", "HSE", "Management", "Comptabilit\xE9", "Gestion de projet"]) set.add(c);
  return [...set].slice(0, 300);
}
async function tachesPlanifiees(env) {
  const t = maintenant();
  if (await parametre(env, "auto_expirer_offres") !== "false") {
    const expirees = await tous(env, "SELECT id FROM offres_externes WHERE statut IN ('detectee','verification','validee','publiee') AND ((date_limite IS NOT NULL AND date_limite < date('now')) OR (source_id != 'src-manuelle' AND vue_le < strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-30 days')))");
    for (const e of expirees) {
      await exec(env, "UPDATE offres_externes SET statut = 'expiree', maj_le = ? WHERE id = ?", t, e.id);
      await exec(env, "INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)", uid(), e.id, "expiree", null, "Cl\xF4ture automatique", t);
    }
    await exec(env, "UPDATE offres SET statut = 'fermee', maj_le = ? WHERE statut = 'publiee' AND expire_le IS NOT NULL AND expire_le < date('now')", t);
  }
  const due = await un(env, "SELECT id FROM sources_veille WHERE statut = 'active' AND (derniere_collecte IS NULL OR derniere_collecte < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-' || frequence_heures || ' hours')) ORDER BY COALESCE(derniere_collecte, '') LIMIT 1");
  const resultat = due ? await collecterSource(env, due.id, "planifie") : null;
  const reste = resultat && "reste" in resultat ? resultat.reste : due ? 0 : 30;
  let actualisees = 0;
  if (reste > 4 && await parametre(env, "auto_actualiser_offres") !== "false") actualisees = await actualiserOffres(env, { reste: Math.min(reste, 30) });
  let repertoire = 0;
  try {
    repertoire = await majRepertoire(env);
  } catch {
  }
  return { collecte: resultat && "statut" in resultat ? resultat.statut : resultat ? "deja_en_cours" : null, actualisees, repertoire };
}
async function actualiserOffres(env, budget) {
  const offres = await tous(
    env,
    `SELECT o.id, o.url_origine, o.date_limite, s.id AS source_id, s.nom, s.config FROM offres_externes o JOIN sources_veille s ON s.id = o.source_id
     WHERE o.statut = 'publiee' AND s.statut = 'active' AND s.methode = 'liens' AND (o.verifiee_le IS NULL OR o.verifiee_le < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days'))
     ORDER BY COALESCE(o.verifiee_le, '') LIMIT 15`
  );
  let n = 0;
  for (const o of offres) {
    if (budget.reste <= 2) break;
    const t = maintenant();
    const conf = lireJson(o.config, {});
    try {
      const html = await recuperer(o.url_origine, budget);
      const lu = conf.analyse === "fiche" ? lireFiche(html, o.url_origine, conf.nom_court || o.nom) : lireJsonLd(html, o.url_origine)[0] ?? lireMeta(html, o.url_origine);
      if (!lu) {
        await exec(env, "UPDATE offres_externes SET verifiee_le = ? WHERE id = ?", t, o.id);
        continue;
      }
      const limite = lu.date_limite ?? o.date_limite;
      await exec(
        env,
        "UPDATE offres_externes SET details = CASE WHEN ? != '{}' THEN ? ELSE details END, nb_postes = COALESCE(?, nb_postes), date_limite = ?, resume = COALESCE(?, resume), vue_le = ?, verifiee_le = ?, maj_le = ? WHERE id = ?",
        JSON.stringify(lu.details ?? {}),
        JSON.stringify(lu.details ?? {}),
        lu.nb_postes ?? null,
        limite,
        lu.resume?.slice(0, 600) ?? null,
        t,
        t,
        t,
        o.id
      );
      if (limite !== o.date_limite) await exec(env, "INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)", uid(), o.id, "date_limite_modifiee", null, `${o.date_limite ?? "\u2014"} \u2192 ${limite ?? "\u2014"}`, t);
      n++;
    } catch (e) {
      if (/404|introuvable/i.test(e.message)) {
        await exec(env, "UPDATE offres_externes SET statut = 'expiree', verifiee_le = ?, maj_le = ? WHERE id = ?", t, t, o.id);
        await exec(env, "INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)", uid(), o.id, "retiree_source", null, "Annonce retir\xE9e du site d\u2019origine", t);
      } else await exec(env, "UPDATE offres_externes SET verifiee_le = ? WHERE id = ?", t, o.id);
    }
  }
  return n;
}
var normaliserNom = (nom) => normaliser2(nom).replace(/\bs a r l\b|\bs a s u\b|\bs a s\b|\bs a\b/g, " ").replace(/\b(sarl|sa|sas|sasu|suarl|ltd|limited|llc|inc|groupe|group|congo|cg)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
var slugEntreprise = (nom) => normaliser2(nom).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "entreprise";
var NOMS_VIDES = /^(l.?entreprise|entreprise|confidentiel(le)?|non (pr[ée]cis[ée]e|communiqu[ée]e?)|n\/?a|anonyme|client|notre client|une (soci[ée]t[ée]|entreprise).*)$/i;
function completude2(r) {
  const champs = [r.secteur, r.presentation, r.site, r.page_carriere, r.ville, r.logo_fichier_id, r.activites];
  return Math.round(champs.filter(Boolean).length / champs.length * 100);
}
async function majRepertoire(env, limite = 60) {
  const t = maintenant();
  const noms = await tous(env, "SELECT DISTINCT entreprise FROM offres_externes WHERE entreprise IS NOT NULL AND repertoire_id IS NULL AND doublon_de IS NULL LIMIT ?", limite);
  let crees = 0;
  for (const { entreprise } of noms) {
    const nom = entreprise.trim();
    const norme = normaliserNom(nom);
    if (!norme || norme.length < 2 || NOMS_VIDES.test(nom)) {
      await exec(env, "UPDATE offres_externes SET repertoire_id = '-' WHERE entreprise = ? AND repertoire_id IS NULL", entreprise);
      continue;
    }
    let fiche = await un(env, "SELECT id FROM repertoire_entreprises WHERE nom_normalise = ?", norme);
    if (!fiche) {
      let slug = slugEntreprise(nom);
      if (await un(env, "SELECT 1 FROM repertoire_entreprises WHERE slug = ?", slug)) slug = `${slug}-${uid().slice(0, 6)}`;
      const id = uid();
      const inscrite = (await tous(env, "SELECT id, nom FROM entreprises")).find((e) => normaliserNom(e.nom) === norme);
      await exec(env, "INSERT INTO repertoire_entreprises (id, slug, nom, nom_normalise, entreprise_id, cree_le, maj_le) VALUES (?,?,?,?,?,?,?)", id, slug, nom.slice(0, 160), norme, inscrite?.id ?? null, t, t);
      fiche = { id };
      crees++;
    }
    await exec(env, "UPDATE offres_externes SET repertoire_id = ? WHERE entreprise = ? AND repertoire_id IS NULL", fiche.id, entreprise);
  }
  const fiches = await tous(
    env,
    `SELECT r.* FROM repertoire_entreprises r WHERE r.enrichie_le IS NULL OR EXISTS (SELECT 1 FROM offres_externes o WHERE o.repertoire_id = r.id AND o.maj_le > r.enrichie_le) ORDER BY COALESCE(r.enrichie_le, '') LIMIT ?`,
    limite
  );
  for (const r of fiches) {
    const offres = await tous(env, "SELECT ville, metier, secteur, competences, statut, detectee_le, url_origine FROM offres_externes WHERE repertoire_id = ? AND doublon_de IS NULL", r.id);
    const compter = (vals) => {
      const m = /* @__PURE__ */ new Map();
      for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1);
      return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    };
    const villes = compter(offres.map((o) => o.ville)).slice(0, 12);
    const metiers = compter(offres.map((o) => o.metier)).slice(0, 8);
    const comps = compter(offres.flatMap((o) => lireJson(o.competences, []))).slice(0, 15);
    const sources = [...new Set(offres.map((o) => {
      try {
        return new URL(o.url_origine).hostname;
      } catch {
        return null;
      }
    }).filter(Boolean))].slice(0, 10);
    const dates = offres.map((o) => o.detectee_le).sort();
    const secteur = r.secteur || compter(offres.map((o) => o.secteur))[0] || metiers[0] || null;
    const maj = { ...r, secteur, ville: r.ville || villes[0] || null };
    await exec(
      env,
      `UPDATE repertoire_entreprises SET villes = ?, metiers = ?, competences = ?, sources = ?, nb_offres = ?, nb_offres_actives = ?, premiere_offre_le = ?, derniere_offre_le = ?,
         secteur = ?, ville = ?, completude = ?, enrichie_le = ?, maj_le = ? WHERE id = ?`,
      JSON.stringify(villes),
      JSON.stringify(metiers),
      JSON.stringify(comps),
      JSON.stringify(sources),
      offres.length,
      offres.filter((o) => o.statut === "publiee").length,
      dates[0] ?? null,
      dates[dates.length - 1] ?? null,
      secteur,
      maj.ville,
      completude2(maj),
      t,
      t,
      r.id
    );
  }
  return crees;
}

// src/worker/match.ts
var POIDS_DEFAUT = { competences: 35, tests: 20, experience: 15, formation: 10, localisation: 10, langues: 5, metier: 5 };
var LIBELLES = { competences: "Comp\xE9tences", tests: "Tests", experience: "Exp\xE9rience", formation: "Formation", localisation: "Localisation", langues: "Langues", metier: "M\xE9tier" };
var ORDRE_NIVEAUX = Object.keys(NIVEAUX_ETUDES);
async function lirePoids(env) {
  const v = await un(env, "SELECT valeur FROM parametres WHERE cle = 'match_poids'");
  const p = { ...POIDS_DEFAUT, ...lireJson(v?.valeur, {}) };
  for (const k of Object.keys(p)) p[k] = Math.max(0, Math.min(100, Number(p[k]) || 0));
  return p;
}
var LANGUES = ["anglais", "francais", "portugais", "espagnol", "lingala", "kituba", "arabe", "chinois", "allemand"];
function evaluer(candidat, offre, poids) {
  const crit = [];
  const ajouter = (code, taux, explication) => crit.push({ code, libelle: LIBELLES[code], poids: poids[code], taux, points: 0, explication });
  const compOffre = Array.isArray(offre.competences) ? offre.competences : lireJson(offre.competences, []);
  const compCand = lireJson(candidat.competences, []);
  const setCand = new Set(compCand.map(normaliser2));
  const texteCand = normaliser2(`${candidat.titre ?? ""} ${candidat.resume ?? ""} ${compCand.join(" ")} ${candidat.experiences_texte ?? ""}`);
  if (compOffre.length) {
    const communes = compOffre.filter((c) => setCand.has(normaliser2(c)) || texteCand.includes(normaliser2(c)));
    ajouter("competences", communes.length / compOffre.length, communes.length ? `${communes.length}/${compOffre.length} demand\xE9es : ${communes.slice(0, 6).join(", ")}` : `Aucune des ${compOffre.length} comp\xE9tences demand\xE9es`);
  } else ajouter("competences", null, "L\u2019offre ne liste pas de comp\xE9tences");
  const tests = candidat.tests ?? [];
  const requis = lireJson(offre.tests_requis, []);
  if (requis.length) {
    const r = requis.map((t) => tests.find((x) => x.test_id === t)?.pourcentage ?? null);
    const faits = r.filter((x) => x !== null);
    ajouter("tests", faits.length ? faits.reduce((a, b) => a + b, 0) / (100 * requis.length) : 0, faits.length ? `${faits.length}/${requis.length} test(s) demand\xE9s pass\xE9s, moyenne ${Math.round(faits.reduce((a, b) => a + b, 0) / faits.length)} %` : "Tests demand\xE9s non pass\xE9s");
  } else if (tests.length) {
    const lies = tests.filter((t) => t.categorie && (normaliser2(offre.metier).includes(normaliser2(t.categorie)) || normaliser2(offre.titre).includes(normaliser2(t.categorie))));
    const base = lies.length ? lies : tests;
    const moy = base.reduce((a, b) => a + b.pourcentage, 0) / base.length;
    ajouter("tests", moy / 100, `${base.length} test(s) ${lies.length ? "li\xE9s au m\xE9tier" : "r\xE9alis\xE9s"}, moyenne ${Math.round(moy)} %`);
  } else ajouter("tests", null, "Aucun test r\xE9alis\xE9");
  const annees = Number(candidat.experience_annees ?? 0);
  if (offre.experience_min) ajouter("experience", Math.min(1, annees / offre.experience_min), `${annees} an(s) pour ${offre.experience_min} demand\xE9(s)`);
  else ajouter("experience", candidat.experience_annees != null ? 1 : null, candidat.experience_annees != null ? `${annees} an(s), aucune exigence` : "Exp\xE9rience non renseign\xE9e");
  const iN = ORDRE_NIVEAUX.indexOf(candidat.niveau_etudes ?? "");
  const iO = ORDRE_NIVEAUX.indexOf(offre.niveau_etudes ?? "");
  if (iO >= 0) ajouter("formation", iN < 0 ? 0 : iN >= iO ? 1 : Math.max(0, 1 - (iO - iN) * 0.34), iN < 0 ? "Niveau d\u2019\xE9tudes non renseign\xE9" : `${NIVEAUX_ETUDES[candidat.niveau_etudes]} pour ${NIVEAUX_ETUDES[offre.niveau_etudes]} demand\xE9`);
  else ajouter("formation", null, "Aucun niveau exig\xE9");
  if (offre.ville || offre.pays) {
    const memeVille = offre.ville && candidat.ville && normaliser2(candidat.ville) === normaliser2(offre.ville);
    const memePays = offre.pays && candidat.pays === offre.pays;
    const mobile = /national|international|oui/i.test(candidat.mobilite ?? "");
    ajouter("localisation", memeVille ? 1 : memePays ? mobile ? 0.85 : 0.6 : mobile ? 0.5 : 0, memeVille ? `M\xEAme ville (${offre.ville})` : memePays ? `M\xEAme pays${mobile ? ", mobile" : ""}` : mobile ? "Autre pays, mobile" : "Autre localisation");
  } else ajouter("localisation", null, "Lieu non pr\xE9cis\xE9");
  const texteOffre = normaliser2(`${offre.titre} ${offre.texte ?? ""} ${compOffre.join(" ")}`);
  const languesDemandees = LANGUES.filter((l) => texteOffre.includes(l));
  const languesCand = lireJson(candidat.langues, []).map((l) => normaliser2(typeof l === "string" ? l : l.langue ?? l.nom ?? ""));
  if (languesDemandees.length) {
    const ok = languesDemandees.filter((l) => languesCand.some((c) => c.includes(l)));
    ajouter("langues", ok.length / languesDemandees.length, `${ok.length}/${languesDemandees.length} langue(s) demand\xE9e(s)`);
  } else ajouter("langues", null, "Aucune langue pr\xE9cis\xE9e");
  const s = Math.max(similarite(offre.titre, `${candidat.titre ?? ""} ${candidat.metier ?? ""}`), offre.metier && candidat.metier && offre.metier === candidat.metier ? 1 : 0);
  ajouter("metier", candidat.titre || candidat.metier ? Math.min(1, s * 1.6) : null, candidat.titre ? `Profil \xAB ${candidat.titre} \xBB` : "Titre du profil non renseign\xE9");
  const pris = crit.filter((c) => c.taux !== null && c.poids > 0);
  const totalPoids = pris.reduce((a, c) => a + c.poids, 0) || 1;
  for (const c of crit) c.points = c.taux === null ? 0 : Math.round(c.poids * c.taux * 100 / totalPoids);
  return { score: Math.min(100, Math.round(pris.reduce((a, c) => a + c.poids * (c.taux ?? 0) / totalPoids, 0) * 100)), criteres: crit };
}
async function candidatsTalentPool(env, filtre = {}) {
  if (filtre.ids && filtre.ids.length > 90) {
    const tousLes = [];
    for (let i = 0; i < filtre.ids.length; i += 90) tousLes.push(...await candidatsTalentPool(env, { ...filtre, ids: filtre.ids.slice(i, i + 90) }));
    return tousLes;
  }
  const where = ["u.role = 'candidat'", "u.statut = 'actif'", "pc.talent_pool = 1"];
  const p = [];
  if (filtre.ids?.length) where.push(`u.id IN (${filtre.ids.map(() => "?").join(",")})`), p.push(...filtre.ids);
  const rows = await tous(
    env,
    `SELECT u.id, u.nom, u.email, u.telephone, pc.* FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE ${where.join(" AND ")} ORDER BY pc.maj_le DESC LIMIT ${Math.min(filtre.limite ?? 500, 2e3)}`,
    ...p
  );
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const passages = [];
  const exps = [];
  for (let i = 0; i < ids.length; i += 50) {
    const paquet = ids.slice(i, i + 50);
    const marque = paquet.map(() => "?").join(",");
    const [pa, ex] = await Promise.all([
      tous(env, `SELECT pa.candidat_id, pa.test_id, MAX(pa.pourcentage) AS pourcentage, t.categorie, t.titre FROM passages pa JOIN tests t ON t.id = pa.test_id WHERE pa.statut = 'termine' AND pa.candidat_id IN (${marque}) GROUP BY pa.candidat_id, pa.test_id`, ...paquet),
      tous(env, `SELECT utilisateur_id, poste, entreprise FROM experiences WHERE utilisateur_id IN (${marque})`, ...paquet)
    ]);
    passages.push(...pa);
    exps.push(...ex);
  }
  return rows.map((r) => ({
    ...r,
    tests: passages.filter((x) => x.candidat_id === r.id),
    experiences_texte: exps.filter((x) => x.utilisateur_id === r.id).map((x) => x.poste).join(" ")
  }));
}
async function offreInterneMatch(env, id) {
  const o = await un(env, "SELECT * FROM offres WHERE id = ?", id);
  return o ? { ...o, texte: `${o.description} ${o.profil ?? ""}` } : null;
}
async function offreExterneMatch(env, id) {
  const o = await un(env, "SELECT * FROM offres_externes WHERE id = ?", id);
  if (!o) return null;
  const n = /(\d+)\s*(?:an|ans|year)/i.exec(o.experience ?? "");
  return { titre: o.titre, metier: o.metier, competences: o.competences, ville: o.ville, pays: o.pays, experience_min: n ? Number(n[1]) : null, texte: `${o.resume ?? ""} ${o.formation ?? ""}` };
}
async function classer(env, offre, seuil = 0, limite = 100) {
  const poids = await lirePoids(env);
  const cands = await candidatsTalentPool(env);
  return cands.map((c) => ({ candidat: c, ...evaluer(c, offre, poids) })).filter((x) => x.score >= seuil).sort((a, b) => b.score - a.score).slice(0, limite);
}

// src/worker/routes-veille.ts
var METHODES = ["rss", "jsonld", "liens", "api_reliefweb"];
var STATUTS_SOURCE = ["active", "suspendue", "a_verifier"];
var STATUTS_EXTERNES = ["detectee", "verification", "validee", "publiee", "masquee", "expiree", "rejetee"];
function lireSource(b) {
  const url2 = texte(b.url, "L\u2019adresse", { requis: true, max: 500 });
  if (!/^https:\/\//.test(url2)) throw invalide("L\u2019adresse doit commencer par https://");
  const methode = choix(b.methode, "La m\xE9thode", METHODES);
  const config = typeof b.config === "object" && b.config ? b.config : {};
  if (methode === "liens") {
    if (!config.motif_liens) throw invalide("Indiquez le motif des liens d\u2019annonces (ex. /emploi/job-).");
    try {
      new RegExp(config.motif_liens);
    } catch {
      throw invalide("Le motif des liens n\u2019est pas valide.");
    }
  }
  return {
    nom: texte(b.nom, "Le nom", { requis: true, max: 120, min: 2 }),
    url: url2,
    type: texte(b.type, "Le type", { max: 40 }) ?? "site_emploi",
    pays: (texte(b.pays, "Le pays", { max: 2 }) ?? "CG").toUpperCase(),
    secteurs: JSON.stringify(listeTextes(b.secteurs, "Les secteurs", 20, 60)),
    methode,
    config: JSON.stringify({ motif_liens: config.motif_liens ? String(config.motif_liens).slice(0, 200) : void 0, max: config.max ? Math.min(Number(config.pages) > 1 ? 200 : 40, Number(config.max) || 25) : void 0, pages: Number(config.pages) > 1 ? Math.min(15, Math.round(Number(config.pages))) : void 0, parametre_page: config.parametre_page ? String(config.parametre_page).replace(/[^\w-]/g, "").slice(0, 30) || void 0 : void 0, analyse: config.analyse === "fiche" ? "fiche" : void 0, nom_court: config.nom_court ? String(config.nom_court).slice(0, 60) : void 0, observation: config.observation ? String(config.observation).slice(0, 600) : void 0, appname: config.appname ? String(config.appname).slice(0, 80) : void 0, candidature: config.candidature === "elite" ? "elite" : void 0, pays_iso3: config.pays_iso3 ? String(config.pays_iso3).slice(0, 3) : void 0 }),
    frequence_heures: entier(b.frequence_heures ?? 24, "La fr\xE9quence", { min: 0, max: 24 * 14 }) ?? 24,
    conditions: texte(b.conditions, "Les conditions", { max: 2e3 }),
    publication_auto: b.publication_auto ? 1 : 0
  };
}
async function historique(c, offreId, action, detail) {
  await exec(c.env, "INSERT INTO offres_externes_historique (id, offre_id, action, acteur_id, detail, cree_le) VALUES (?,?,?,?,?,?)", uid(), offreId, action, c.user?.id ?? null, detail ?? null, maintenant());
}
var complete = (o) => ({
  id: o.id,
  titre: o.titre,
  entreprise: o.entreprise,
  ville: o.ville,
  pays: o.pays,
  secteur: o.secteur,
  metier: o.metier,
  resume: o.resume,
  contrat: o.contrat,
  experience: o.experience,
  formation: o.formation,
  competences: lireJson(o.competences, []),
  publiee_le: o.publiee_le,
  date_limite: o.date_limite,
  salaire: o.salaire,
  teletravail: o.teletravail,
  detectee_le: o.detectee_le,
  url_origine: o.url_origine,
  // Offre saisie par l'équipe : la source affichée est l'annonce publique d'origine (lien fourni).
  source_nom: o.source_id === "src-manuelle" ? "annonce publique (lien d\u2019origine)" : o.source_nom,
  source_manuelle: o.source_id === "src-manuelle",
  mode_candidature: o.mode_candidature,
  details: lireJson(o.details, {}),
  nb_postes: o.nb_postes ?? null,
  verifiee_le: o.verifiee_le ?? null,
  entreprise_slug: o.entreprise_slug ?? null,
  externe: true
});
var AILLEURS = /acpe|agence congolaise pour l.emploi|emploi ?congo|https?:\/\/|www\.|\S+@\S+\.\w+|site d.origine|d[ée]pos(er|ez|é)s? (au|à|a l)/i;
var sansRenvoi = (t) => t ? t.split(/(?<=[.!?])\s+|\n+/).filter((l) => !AILLEURS.test(l)).join(" ").trim() || null : t ?? null;
var publique = (o) => {
  const { url_origine, source_nom, source_manuelle, verifiee_le, ...reste } = complete(o);
  const details = Object.fromEntries(
    Object.entries(reste.details ?? {}).map(([k, v]) => [k, (Array.isArray(v) ? v : []).filter((l) => typeof l === "string" && !AILLEURS.test(l))]).filter(([, v]) => v.length)
  );
  return { ...reste, entreprise: reste.entreprise && AILLEURS.test(reste.entreprise) ? null : reste.entreprise, resume: sansRenvoi(reste.resume), details, mode_candidature: "elite" };
};
var routesVeille = [
  // ---------- Sources ----------
  [
    "GET",
    "/api/admin/veille/sources",
    async (c) => {
      exigerRole(c, "admin");
      return tous(c.env, "SELECT * FROM sources_veille ORDER BY statut, nom");
    }
  ],
  [
    "POST",
    "/api/admin/veille/sources",
    async (c) => {
      const u = exigerRole(c, "admin");
      const s = lireSource(await c.corps());
      const id = uid();
      const t = maintenant();
      await exec(c.env, "INSERT INTO sources_veille (id, nom, url, type, pays, secteurs, methode, config, frequence_heures, conditions, publication_auto, statut, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", id, s.nom, s.url, s.type, s.pays, s.secteurs, s.methode, s.config, s.frequence_heures, s.conditions, s.publication_auto, "a_verifier", t, t);
      await journaliser(c.env, u.id, "veille.source_creee", "source", id, { nom: s.nom });
      return { id };
    }
  ],
  [
    "PUT",
    "/api/admin/veille/sources/:id",
    async (c) => {
      const u = exigerRole(c, "admin");
      const s = lireSource(await c.corps());
      const r = await c.env.DB.prepare("UPDATE sources_veille SET nom = ?, url = ?, type = ?, pays = ?, secteurs = ?, methode = ?, config = ?, frequence_heures = ?, conditions = ?, publication_auto = ?, maj_le = ? WHERE id = ?").bind(s.nom, s.url, s.type, s.pays, s.secteurs, s.methode, s.config, s.frequence_heures, s.conditions, s.publication_auto, maintenant(), c.params.id).run();
      if (!r.meta.changes) throw introuvable();
      await journaliser(c.env, u.id, "veille.source_modifiee", "source", c.params.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/veille/sources/:id/statut",
    async (c) => {
      const u = exigerRole(c, "admin");
      const statut = choix((await c.corps()).statut, "Le statut", STATUTS_SOURCE);
      const s = await un(c.env, "SELECT * FROM sources_veille WHERE id = ?", c.params.id);
      if (!s) throw introuvable();
      if (statut === "active" && !s.conditions) throw invalide("Avant d\u2019activer, documentez les conditions d\u2019utilisation de la source (champ \xAB Conditions \xBB).");
      await exec(c.env, "UPDATE sources_veille SET statut = ?, maj_le = ? WHERE id = ?", statut, maintenant(), c.params.id);
      await journaliser(c.env, u.id, `veille.source_${statut}`, "source", c.params.id);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/veille/sources/:id/collecter",
    async (c) => {
      const u = exigerRole(c, "admin");
      const s = await un(c.env, "SELECT statut, conditions FROM sources_veille WHERE id = ?", c.params.id);
      if (!s) throw introuvable();
      if (s.statut === "a_verifier" && !s.conditions) throw invalide("Documentez d\u2019abord les conditions d\u2019utilisation de la source.");
      const r = await collecterSource(c.env, c.params.id, "manuel", u.id);
      if (r.deja) throw invalide("Une collecte est d\xE9j\xE0 en cours sur cette source.");
      return r;
    }
  ],
  [
    "GET",
    "/api/admin/veille/collectes",
    async (c) => {
      exigerRole(c, "admin");
      const source = c.url.searchParams.get("source");
      const rows = await tous(c.env, `SELECT co.*, s.nom AS source_nom FROM collectes co JOIN sources_veille s ON s.id = co.source_id ${source ? "WHERE co.source_id = ?" : ""} ORDER BY co.debut DESC LIMIT 100`, ...source ? [source] : []);
      return rows.map((r) => ({ ...r, journal: lireJson(r.journal, []) }));
    }
  ],
  // ---------- Offres externes (administration) ----------
  [
    "GET",
    "/api/admin/offres-externes",
    async (c) => {
      exigerRole(c, "admin");
      const q = c.url.searchParams;
      const where = ["oe.doublon_de IS NULL"];
      const p = [];
      if (q.get("statut")) where.push("oe.statut = ?"), p.push(q.get("statut"));
      if (q.get("source")) where.push("oe.source_id = ?"), p.push(q.get("source"));
      if (q.get("q")) where.push("(oe.titre LIKE ? OR oe.entreprise LIKE ? OR oe.ville LIKE ?)"), p.push(`%${q.get("q")}%`, `%${q.get("q")}%`, `%${q.get("q")}%`);
      const page = Math.max(1, Number(q.get("page") ?? 1) || 1);
      const [items, total, comptes] = await Promise.all([
        tous(c.env, `SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE ${where.join(" AND ")} ORDER BY oe.detectee_le DESC LIMIT 30 OFFSET ?`, ...p, (page - 1) * 30),
        un(c.env, `SELECT COUNT(*) AS n FROM offres_externes oe WHERE ${where.join(" AND ")}`, ...p),
        tous(c.env, "SELECT statut, COUNT(*) AS n FROM offres_externes WHERE doublon_de IS NULL GROUP BY statut")
      ]);
      return { items: items.map((o) => ({ ...complete(o), statut: o.statut, source_id: o.source_id, sources_vues: lireJson(o.sources_vues, []).length })), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 30)), comptes: Object.fromEntries(comptes.map((x) => [x.statut, x.n])) };
    }
  ],
  [
    "POST",
    "/api/admin/offres-externes",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const url2 = texte(b.url_origine, "Le lien de l\u2019annonce d\u2019origine", { requis: true, max: 500 });
      if (!/^https?:\/\//.test(url2)) throw invalide("Le lien doit commencer par http:// ou https://");
      if (await un(c.env, "SELECT 1 FROM offres_externes WHERE url_origine = ?", url2)) throw invalide("Cette annonce est d\xE9j\xE0 enregistr\xE9e.");
      const titre = texte(b.titre, "Le poste", { requis: true, max: 200 });
      const id = uid();
      const t = maintenant();
      await exec(
        c.env,
        "INSERT INTO offres_externes (id, source_id, url_origine, empreinte, titre, entreprise, ville, pays, metier, resume, contrat, experience, formation, competences, date_limite, salaire, detectee_le, vue_le, maj_le, statut, mode_candidature, sources_vues) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        id,
        "src-manuelle",
        url2,
        await empreinteOffre({ titre, entreprise: b.entreprise, ville: b.ville }),
        titre,
        texte(b.entreprise, "L\u2019entreprise", { max: 160 }),
        texte(b.ville, "La ville", { max: 80 }),
        (texte(b.pays, "Le pays", { max: 2 }) ?? "CG").toUpperCase(),
        texte(b.metier, "Le m\xE9tier", { max: 80 }),
        texte(b.resume, "Le r\xE9sum\xE9", { max: 1200 }),
        texte(b.contrat, "Le contrat", { max: 30 }),
        texte(b.experience, "L\u2019exp\xE9rience", { max: 120 }),
        texte(b.formation, "La formation", { max: 160 }),
        JSON.stringify(listeTextes(b.competences, "Les comp\xE9tences", 20, 60)),
        texte(b.date_limite, "La date limite", { max: 10 }),
        texte(b.salaire, "Le salaire", { max: 80 }),
        t,
        t,
        t,
        "validee",
        choix(b.mode_candidature, "Le mode de candidature", ["externe", "elite"], "externe"),
        JSON.stringify([url2])
      );
      await historique(c, id, "ajoutee_manuellement");
      await journaliser(c.env, u.id, "offre_externe.ajoutee", "offre_externe", id);
      return { id };
    }
  ],
  [
    "GET",
    "/api/admin/offres-externes/:id",
    async (c) => {
      exigerRole(c, "admin");
      const o = await un(c.env, "SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE oe.id = ?", c.params.id);
      if (!o) throw introuvable();
      const [hist, cands] = await Promise.all([
        tous(c.env, "SELECT h.*, u.nom AS acteur_nom FROM offres_externes_historique h LEFT JOIN utilisateurs u ON u.id = h.acteur_id WHERE h.offre_id = ? ORDER BY h.cree_le DESC LIMIT 50", o.id),
        tous(c.env, "SELECT ce.*, u.nom FROM candidatures_externes ce JOIN utilisateurs u ON u.id = ce.candidat_id WHERE ce.offre_externe_id = ? ORDER BY ce.cree_le DESC", o.id)
      ]);
      return { offre: { ...complete(o), statut: o.statut, motif: o.motif, sources_vues: lireJson(o.sources_vues, []) }, historique: hist, candidatures: cands };
    }
  ],
  [
    "PUT",
    "/api/admin/offres-externes/:id",
    async (c) => {
      exigerRole(c, "admin");
      const b = await c.corps();
      const r = await c.env.DB.prepare("UPDATE offres_externes SET titre = ?, entreprise = ?, ville = ?, pays = ?, metier = ?, resume = ?, contrat = ?, experience = ?, formation = ?, competences = ?, date_limite = ?, salaire = ?, mode_candidature = ?, maj_le = ? WHERE id = ?").bind(
        texte(b.titre, "Le poste", { requis: true, max: 200 }),
        texte(b.entreprise, "L\u2019entreprise", { max: 160 }),
        texte(b.ville, "La ville", { max: 80 }),
        texte(b.pays, "Le pays", { max: 2 }),
        texte(b.metier, "Le m\xE9tier", { max: 80 }),
        texte(b.resume, "Le r\xE9sum\xE9", { max: 1200 }),
        texte(b.contrat, "Le contrat", { max: 30 }),
        texte(b.experience, "L\u2019exp\xE9rience", { max: 120 }),
        texte(b.formation, "La formation", { max: 160 }),
        JSON.stringify(listeTextes(b.competences, "Les comp\xE9tences", 20, 60)),
        texte(b.date_limite, "La date limite", { max: 10 }),
        texte(b.salaire, "Le salaire", { max: 80 }),
        choix(b.mode_candidature, "Le mode de candidature", ["externe", "elite"], "externe"),
        maintenant(),
        c.params.id
      ).run();
      if (!r.meta.changes) throw introuvable();
      await historique(c, c.params.id, "modifiee");
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/offres-externes/:id/statut",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const statut = choix(b.statut, "Le statut", STATUTS_EXTERNES);
      const motif = texte(b.motif, "Le motif", { max: 300 });
      const o = await un(c.env, "SELECT * FROM offres_externes WHERE id = ?", c.params.id);
      if (!o) throw introuvable();
      await exec(c.env, "UPDATE offres_externes SET statut = ?, motif = ?, maj_le = ? WHERE id = ?", statut, motif, maintenant(), o.id);
      await historique(c, o.id, statut, motif);
      await journaliser(c.env, u.id, `offre_externe.${statut}`, "offre_externe", o.id);
      return { ok: true };
    }
  ],
  [
    "DELETE",
    "/api/admin/offres-externes/:id",
    async (c) => {
      const u = exigerRole(c, "admin");
      if (await un(c.env, "SELECT 1 FROM candidatures_externes WHERE offre_externe_id = ?", c.params.id)) throw invalide("Des candidats ont postul\xE9 : masquez ou expirez l\u2019offre plut\xF4t que de la supprimer.");
      await exec(c.env, "DELETE FROM offres_externes WHERE id = ?", c.params.id);
      await exec(c.env, "DELETE FROM offres_externes_historique WHERE offre_id = ?", c.params.id);
      await journaliser(c.env, u.id, "offre_externe.supprimee", "offre_externe", c.params.id);
      return { ok: true };
    }
  ],
  [
    "GET",
    "/api/admin/offres-externes/:id/compatibles",
    async (c) => {
      exigerRole(c, "admin");
      const o = await offreExterneMatch(c.env, c.params.id);
      if (!o) throw introuvable();
      return (await classer(c.env, o, 0, 50)).map((x) => ({ id: x.candidat.id, nom: x.candidat.nom, titre: x.candidat.titre, ville: x.candidat.ville, score: x.score, criteres: x.criteres }));
    }
  ],
  [
    "GET",
    "/api/admin/candidatures-externes",
    async (c) => {
      exigerRole(c, "admin");
      return tous(c.env, "SELECT ce.*, u.nom, u.email, oe.titre, oe.entreprise, oe.url_origine FROM candidatures_externes ce JOIN utilisateurs u ON u.id = ce.candidat_id JOIN offres_externes oe ON oe.id = ce.offre_externe_id ORDER BY ce.cree_le DESC LIMIT 200");
    }
  ],
  [
    "POST",
    "/api/admin/candidatures-externes/:id/transmise",
    async (c) => {
      const u = exigerRole(c, "admin");
      const ce = await un(c.env, "SELECT ce.*, oe.titre FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id WHERE ce.id = ? AND ce.statut = 'enregistree'", c.params.id);
      if (!ce) throw introuvable();
      const t = maintenant();
      await exec(c.env, "UPDATE candidatures_externes SET statut = 'transmise', transmise_le = ?, transmise_par = ?, maj_le = ? WHERE id = ?", t, u.id, t, ce.id);
      await notifier(c.env, [ce.candidat_id], "candidature", "Candidature transmise", `Votre candidature \xAB ${ce.titre} \xBB a \xE9t\xE9 transmise \xE0 l\u2019entreprise par Agence Elite.`, "/espace/candidatures");
      await journaliser(c.env, u.id, "candidature_externe.transmise", "candidature_externe", ce.id);
      return { ok: true };
    }
  ],
  // ---------- Public et candidats ----------
  [
    "GET",
    "/api/offres-externes",
    async (c) => {
      const q = c.url.searchParams;
      const where = ["oe.statut = 'publiee'", "oe.doublon_de IS NULL"];
      const p = [];
      for (const m of (q.get("q") ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 5)) where.push("(oe.titre LIKE ? OR oe.entreprise LIKE ? OR oe.resume LIKE ?)"), p.push(`%${m}%`, `%${m}%`, `%${m}%`);
      if (q.get("ville")) where.push("oe.ville LIKE ?"), p.push(`%${q.get("ville")}%`);
      if (q.get("pays")) where.push("oe.pays = ?"), p.push(q.get("pays"));
      if (q.get("contrat")) where.push("oe.contrat = ?"), p.push(q.get("contrat"));
      if (q.get("metier")) where.push("oe.metier = ?"), p.push(q.get("metier"));
      if (q.get("entreprise")) where.push("oe.repertoire_id = (SELECT id FROM repertoire_entreprises WHERE slug = ?)"), p.push(q.get("entreprise"));
      const page = Math.max(1, Number(q.get("page") ?? 1) || 1);
      const [items, total] = await Promise.all([
        tous(c.env, `SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE ${where.join(" AND ")} ORDER BY COALESCE(oe.publiee_le, oe.detectee_le) DESC LIMIT 20 OFFSET ?`, ...p, (page - 1) * 20),
        un(c.env, `SELECT COUNT(*) AS n FROM offres_externes oe WHERE ${where.join(" AND ")}`, ...p)
      ]);
      return { items: items.map(publique), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 20)) };
    }
  ],
  [
    "GET",
    "/api/offres-externes/:id",
    async (c) => {
      const o = await un(c.env, "SELECT oe.*, s.nom AS source_nom, r.slug AS entreprise_slug FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id LEFT JOIN repertoire_entreprises r ON r.id = oe.repertoire_id AND r.statut != 'masquee' WHERE oe.id = ? AND (oe.statut = 'publiee' OR ? = 'admin')", c.params.id, c.user?.role ?? "");
      if (!o) throw introuvable("Cette offre n\u2019est plus disponible.");
      const candidature = c.user ? await un(c.env, "SELECT id, reference, statut, etape, cree_le FROM candidatures_externes WHERE offre_externe_id = ? AND candidat_id = ?", o.id, c.user.id) : null;
      return { offre: publique(o), candidature };
    }
  ],
  [
    "POST",
    "/api/offres-externes/:id/postuler",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const o = await un(c.env, "SELECT * FROM offres_externes WHERE id = ? AND statut = 'publiee'", c.params.id);
      if (!o) throw introuvable("Cette offre n\u2019est plus disponible.");
      const b = await c.corps();
      const p = await un(c.env, "SELECT cv_fichier_id, titre FROM profils_candidats WHERE utilisateur_id = ?", u.id);
      if (!p?.cv_fichier_id) throw invalide("Ajoutez votre CV dans votre profil avant de postuler.");
      const ancienne = await un(c.env, "SELECT id, statut, reference FROM candidatures_externes WHERE offre_externe_id = ? AND candidat_id = ?", o.id, u.id);
      if (ancienne && ancienne.statut !== "a_realiser_externe") throw invalide("Vous avez d\xE9j\xE0 postul\xE9 \xE0 cette offre.");
      const statut = "enregistree";
      const t = maintenant();
      const id = ancienne?.id ?? uid();
      const reference = ancienne?.reference ?? await prochainNumero(c.env, "CA", 5);
      const message = texte(b.message, "Le message", { max: 3e3 });
      if (ancienne) await exec(c.env, "UPDATE candidatures_externes SET cv_fichier_id = ?, message = ?, statut = ?, maj_le = ?, reference = ? WHERE id = ?", p.cv_fichier_id, message, statut, t, reference, id);
      else await exec(c.env, "INSERT INTO candidatures_externes (id, offre_externe_id, candidat_id, cv_fichier_id, message, statut, cree_le, maj_le, reference) VALUES (?,?,?,?,?,?,?,?,?)", id, o.id, u.id, p.cv_fichier_id, message, statut, t, t, reference);
      await notifier(c.env, [u.id], "candidature", `Candidature re\xE7ue : n\xB0 ${reference}`, `${o.titre}. Gardez ce num\xE9ro pour suivre votre dossier.`, "/espace/candidatures");
      await journaliser(c.env, u.id, "candidature_externe.creee", "offre_externe", o.id, { statut });
      await notifier(c.env, (await tous(c.env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id), "candidature", `Candidature \xE0 transmettre : ${o.titre}`, u.nom, "/admin/veille?onglet=candidatures");
      return { id, statut, reference };
    }
  ],
  [
    "GET",
    "/api/candidat/candidatures-externes",
    async (c) => {
      const u = exigerRole(c, "candidat");
      return tous(c.env, "SELECT ce.id, ce.reference, ce.statut, ce.etape, ce.maj_le, ce.cree_le, ce.transmise_le, oe.id AS offre_id, oe.titre, oe.entreprise, oe.ville, oe.statut AS statut_offre FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id WHERE ce.candidat_id = ? ORDER BY ce.cree_le DESC", u.id);
    }
  ]
];

// src/worker/routes-public.ts
async function slugEntreprise2(c, nom) {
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
          await slugEntreprise2(c, nomE),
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
      const ext = "statut = 'publiee' AND doublon_de IS NULL";
      const [offres, externes, entreprises, repertoire, candidats, une, recentesExternes, metiers, villes] = await Promise.all([
        un(c.env, "SELECT COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND (expire_le IS NULL OR expire_le >= ?)", t),
        un(c.env, `SELECT COUNT(*) AS n FROM offres_externes WHERE ${ext}`),
        un(c.env, "SELECT COUNT(*) AS n FROM entreprises WHERE statut = 'verifiee'"),
        un(c.env, "SELECT COUNT(*) AS n FROM repertoire_entreprises WHERE statut != 'masquee' AND (nb_offres > 0 OR statut = 'verifiee') AND entreprise_id IS NULL"),
        un(c.env, "SELECT COUNT(*) AS n FROM utilisateurs WHERE role = 'candidat' AND statut = 'actif'"),
        listeOffres(c, { une: true, limite: 6 }),
        tous(c.env, `SELECT oe.*, s.nom AS source_nom FROM offres_externes oe JOIN sources_veille s ON s.id = oe.source_id WHERE oe.statut = 'publiee' AND oe.doublon_de IS NULL ORDER BY COALESCE(oe.publiee_le, oe.detectee_le) DESC LIMIT 6`),
        tous(
          c.env,
          `SELECT metier, SUM(n) AS n FROM (SELECT metier, COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND metier IS NOT NULL AND (expire_le IS NULL OR expire_le >= ?) GROUP BY metier
             UNION ALL SELECT metier, COUNT(*) AS n FROM offres_externes WHERE ${ext} AND metier IS NOT NULL AND metier != '' GROUP BY metier) GROUP BY metier ORDER BY n DESC LIMIT 12`,
          t
        ),
        tous(
          c.env,
          `SELECT ville, pays, SUM(n) AS n FROM (SELECT ville, pays, COUNT(*) AS n FROM offres WHERE statut = 'publiee' AND ville IS NOT NULL AND (expire_le IS NULL OR expire_le >= ?) GROUP BY ville, pays
             UNION ALL SELECT ville, COALESCE(pays, 'CG') AS pays, COUNT(*) AS n FROM offres_externes WHERE ${ext} AND ville IS NOT NULL AND ville != '' GROUP BY ville, pays) GROUP BY ville, pays ORDER BY n DESC LIMIT 8`,
          t
        )
      ]);
      const tests = await un(c.env, "SELECT COUNT(*) AS n FROM tests WHERE public = 1 AND statut = 'publie'");
      return {
        chiffres: { offres: (offres?.n ?? 0) + (externes?.n ?? 0), offres_elite: offres?.n ?? 0, offres_externes: externes?.n ?? 0, entreprises: (entreprises?.n ?? 0) + (repertoire?.n ?? 0), candidats: candidats?.n ?? 0, tests: tests?.n ?? 0 },
        offres: une.items,
        offres_externes: recentesExternes.map(publique),
        metiers,
        villes
      };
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
        `SELECT o.*, e.nom AS entreprise_nom, e.nature AS entreprise_nature, e.slug AS entreprise_slug, e.secteur AS entreprise_secteur, e.description AS entreprise_description,
                e.taille AS entreprise_taille, e.site AS entreprise_site, e.logo_fichier_id
         FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ? OR o.slug = ? OR o.reference = ?`,
        c.params.id,
        c.params.id,
        c.params.id.toUpperCase()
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
        candidature = await un(c.env, "SELECT id, reference, etape, cree_le FROM candidatures WHERE offre_id = ? AND candidat_id = ?", o.id, c.user.id);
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
      Object.assign(o, await etatOffre(c.env, o));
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
      `SELECT t.id, t.titre, t.categorie, t.description, t.duree_minutes, t.seuil, t.niveau,
                MIN(COALESCE(t.nb_questions, 1000), (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id)) AS questions
         FROM tests t WHERE t.public = 1 AND t.statut = 'publie' ORDER BY t.categorie, t.titre`
    )
  ]
];
async function etatOffre(env, o) {
  const n = await un(
    env,
    "SELECT SUM(CASE WHEN etape = 'embauche' THEN 1 ELSE 0 END) AS embauches, SUM(CASE WHEN etape IN ('preselection','test','entretien','offre') THEN 1 ELSE 0 END) AS selection FROM candidatures WHERE offre_id = ?",
    o.id
  );
  const postes = o.nb_postes || 1;
  const etat = o.statut !== "publiee" || o.expire_le && o.expire_le < maintenant().slice(0, 10) ? "fermee" : (n?.embauches ?? 0) >= postes ? "pourvue" : (n?.selection ?? 0) > 0 ? "en_selection" : "ouverte";
  return { etat_recrutement: etat, postes_pourvus: Math.min(postes, n?.embauches ?? 0), offre_verifiee: o.entreprise_nature === "plateforme" };
}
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
            o.reference, o.nb_postes, (e.nature = 'plateforme') AS offre_verifiee,
            (SELECT COUNT(*) FROM candidatures ca WHERE ca.offre_id = o.id AND ca.etape = 'embauche') AS embauches,
            (SELECT COUNT(*) FROM candidatures ca WHERE ca.offre_id = o.id AND ca.etape IN ('preselection','test','entretien','offre')) AS en_selection,
            substr(o.description, 1, 220) AS extrait
     ${sqlBase} ORDER BY ${ordre} LIMIT ? OFFSET ?`,
    ...p,
    limite,
    (page - 1) * limite
  );
  return {
    items: items.map((o) => masquer({ ...o, offre_verifiee: Boolean(o.offre_verifiee), etat_recrutement: o.embauches >= (o.nb_postes || 1) ? "pourvue" : o.en_selection > 0 ? "en_selection" : "ouverte" })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limite))
  };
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
    if (type === "numerique") {
      const v = Number(String(q.bonnes?.[0] ?? "").replace(",", "."));
      const tol = Math.abs(Number(String(q.bonnes?.[1] ?? "0").replace(",", ".")) || 0);
      if (!Number.isFinite(v)) throw invalide(`Indiquez la valeur attendue (un nombre) de la question ${i + 1}.`);
      bonnes = [String(v), String(tol)];
    } else if (type === "vrai_faux") {
      options = [
        { id: "v", texte: "Vrai" },
        { id: "f", texte: "Faux" }
      ];
      bonnes = [q.bonnes?.[0] === "f" ? "f" : "v"];
    } else if (type !== "texte" && type !== "numerique") {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 8) throw invalide(`La question ${i + 1} doit avoir entre 2 et 8 r\xE9ponses.`);
      options = q.options.map((o, j) => ({ id: String(o?.id || `o${j}`).slice(0, 20), texte: texte(o?.texte, `Une r\xE9ponse de la question ${i + 1}`, { requis: true, max: 500 }) }));
      const ids = new Set(options.map((o) => o.id));
      if (ids.size !== options.length) throw invalide(`R\xE9ponses en double \xE0 la question ${i + 1}.`);
      bonnes = (Array.isArray(q.bonnes) ? q.bonnes : []).map(String).filter((x) => ids.has(x));
      if (!bonnes.length) throw invalide(`Indiquez la bonne r\xE9ponse de la question ${i + 1}.`);
      if (type === "choix_unique" && bonnes.length !== 1) throw invalide(`La question ${i + 1} n'accepte qu'une bonne r\xE9ponse.`);
    }
    return {
      // En base, une réponse chiffrée est une question « texte » au format « numerique » (corrigée automatiquement).
      type: type === "numerique" ? "texte" : type,
      format: type === "numerique" ? "numerique" : null,
      enonce,
      options,
      bonnes,
      points: entier(q.points, "Les points", { min: 1, max: 20 }) ?? 1,
      explication: texte(q.explication, "L'explication", { max: 1e3 }),
      competence: texte(q.competence, "La comp\xE9tence", { max: 60 }),
      difficulte: q.difficulte ? choix(q.difficulte, "La difficult\xE9", DIFFICULTES) : null
    };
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
    if (q.format === "numerique") {
      const [attendu, tol] = lireJson(q.bonnes, []).map(Number);
      const donne = Number(String(Array.isArray(r) ? r[0] : r ?? "").replace(/\s/g, "").replace(",", "."));
      const ok2 = r !== void 0 && String(r).trim() !== "" && Number.isFinite(donne) && Math.abs(donne - attendu) <= (tol || 0) + 1e-9;
      if (ok2) points += q.points;
      detail[q.id] = { obtenu: ok2 ? q.points : 0, max: q.points };
      continue;
    }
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
  const tirees = new Set(lireJson(passage.ordre, []).map((x) => x.q));
  const questions = (await tous(c.env, "SELECT id, type, format, bonnes, points FROM questions WHERE test_id = ?", passage.test_id)).filter((q) => !tirees.size || tirees.has(q.id));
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
        `SELECT t.id, t.titre, t.categorie, t.duree_minutes, t.seuil, t.statut, t.public, t.maj_le, t.niveau, t.nb_questions, (t.entreprise_id = ?) AS proprietaire,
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
        questions: questions.map((q) => ({ ...q, type: q.format === "numerique" ? "numerique" : q.type, options: lireJson(q.options, []), bonnes: proprietaire ? lireJson(q.bonnes, []) : [], explication: proprietaire ? q.explication : null }))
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
        c.env.DB.prepare("UPDATE tests SET titre = ?, categorie = ?, description = ?, consignes = ?, duree_minutes = ?, seuil = ?, melanger = ?, public = ?, niveau = ?, nb_questions = ?, maj_le = ? WHERE id = ?").bind(
          texte(b.titre, "Le titre", { requis: true, max: 120, min: 3 }),
          texte(b.categorie, "La cat\xE9gorie", { max: 60 }),
          texte(b.description, "La description", { max: 1e3 }),
          texte(b.consignes, "Les consignes", { max: 2e3 }),
          entier(b.duree_minutes, "La dur\xE9e", { min: 1, max: 240 }) ?? 15,
          entier(b.seuil, "Le seuil", { min: 0, max: 100 }) ?? 60,
          b.melanger === false ? 0 : 1,
          user.role === "admin" ? b.public ? 1 : 0 : t.public,
          b.niveau ? choix(b.niveau, "Le niveau", DIFFICULTES) : null,
          b.nb_questions ? entier(b.nb_questions, "Le nombre de questions tir\xE9es", { min: 1, max: 100 }) : null,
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
              "INSERT INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, explication, format, competence, difficulte) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ordre = excluded.ordre, type = excluded.type, enonce = excluded.enonce, options = excluded.options, bonnes = excluded.bonnes, points = excluded.points, explication = excluded.explication, format = excluded.format, competence = excluded.competence, difficulte = excluded.difficulte"
            ).bind(id, t.id, i, q.type, q.enonce, JSON.stringify(q.options), JSON.stringify(q.bonnes), q.points, q.explication, q.format, q.competence, q.difficulte)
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
          `INSERT INTO tests (id, entreprise_id, auteur_id, titre, categorie, description, consignes, duree_minutes, seuil, statut, melanger, public, niveau, nb_questions, cree_le, maj_le)
           SELECT ?, ?, ?, titre || ' (copie)', categorie, description, consignes, duree_minutes, seuil, 'brouillon', melanger, 0, niveau, nb_questions, ?, ? FROM tests WHERE id = ?`
        ).bind(id, ent.entreprise_id, user.id, n, n, t.id)
      ];
      const qs = await tous(c.env, "SELECT * FROM questions WHERE test_id = ?", t.id);
      for (const q of qs) req.push(c.env.DB.prepare("INSERT INTO questions (id, test_id, ordre, type, enonce, options, bonnes, points, explication, format, competence, difficulte) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(uid(), id, q.ordre, q.type, q.enonce, q.options, q.bonnes, q.points, q.explication, q.format ?? null, q.competence ?? null, q.difficulte ?? null));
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
        anomalies: lireJson(p.anomalies, []),
        parCompetence: parCompetence(questions, detail),
        questions: questions.filter((q) => detail[q.id]).map((q) => ({
          id: q.id,
          type: q.format === "numerique" ? "numerique" : q.type,
          competence: q.competence,
          difficulte: q.difficulte,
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
      const [assignes, catalogue, historique2] = await Promise.all([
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
      return { assignes, catalogue, historique: historique2, delaiRepassageJours: DELAI_REPASSAGE_J };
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
      let ordreQ = t.melanger || t.nb_questions && t.nb_questions < questions.length ? melanger(questions) : questions;
      if (t.nb_questions && t.nb_questions < ordreQ.length) {
        const gardees = new Set(ordreQ.slice(0, t.nb_questions).map((q) => q.id));
        ordreQ = t.melanger ? ordreQ.slice(0, t.nb_questions) : questions.filter((q) => gardees.has(q.id));
      }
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
      const qs = await tous(c.env, "SELECT id, CASE WHEN format = 'numerique' THEN 'numerique' ELSE type END AS type, enonce, options, points FROM questions WHERE test_id = ?", p.test_id);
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
    "/api/passages/:id/anomalie",
    async (c) => {
      const { p } = await passageDuCandidat(c, c.params.id);
      if (p.statut !== "en_cours") return { ok: true };
      const type = choix((await c.corps()).type, "Le type", ["sortie_onglet", "copier", "coller", "plein_ecran_quitte"]);
      const liste = lireJson(p.anomalies, []);
      if (liste.length < 100) liste.push({ type, le: maintenant() });
      await exec(c.env, "UPDATE passages SET anomalies = ? WHERE id = ?", JSON.stringify(liste), p.id);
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
function parCompetence(questions, detail) {
  const acc = /* @__PURE__ */ new Map();
  for (const q of questions) {
    const d = detail[q.id];
    if (!d) continue;
    const cle = q.competence || "G\xE9n\xE9ral";
    const a = acc.get(cle) ?? { obtenu: 0, max: 0, aCorriger: false };
    a.max += d.max;
    a.obtenu += d.obtenu ?? 0;
    a.aCorriger ||= d.obtenu === null;
    acc.set(cle, a);
  }
  return [...acc.entries()].map(([competence, a]) => ({ competence, ...a, pourcentage: a.max ? Math.round(100 * a.obtenu / a.max) : 0 }));
}
function nettoyerReponses(r) {
  const out = {};
  if (!r || typeof r !== "object") return out;
  for (const [k, v] of Object.entries(r).slice(0, 200)) {
    if (Array.isArray(v)) out[k.slice(0, 40)] = v.slice(0, 10).map((x) => String(x).slice(0, 20));
    else if (typeof v === "string") out[k.slice(0, 40)] = v.slice(0, 4e3);
  }
  return out;
}

// src/worker/routes-talents.ts
var CONSENTEMENT_VERSION = "2026-12-02";
var CONSENTEMENT_TEXTE = "J'accepte qu'Elite Emploi utilise mon profil professionnel pour m'identifier \xE0 des opportunit\xE9s et pr\xE9senter mon profil aux entreprises susceptibles de recruter, conform\xE9ment \xE0 la politique de confidentialit\xE9.";
var CHAMPS_DOSSIER = ["identite", "coordonnees", "cv", "experiences", "formations", "competences", "langues", "tests", "score", "disponibilite"];
async function offreDuDossier(env, d) {
  if (d.offre_id) {
    const o = await un(env, "SELECT o.*, e.nom AS entreprise_nom FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ?", d.offre_id);
    return o ? { match: await offreInterneMatch(env, o.id), resume: { titre: o.titre, entreprise: o.entreprise_nom, ville: o.ville, contrat: o.contrat, description: o.description?.slice(0, 900), competences: lireJson(o.competences, []) } } : null;
  }
  if (d.offre_externe_id) {
    const o = await un(env, "SELECT * FROM offres_externes WHERE id = ?", d.offre_externe_id);
    return o ? { match: await offreExterneMatch(env, o.id), resume: { titre: o.titre, entreprise: o.entreprise, ville: o.ville, contrat: o.contrat, description: o.resume, competences: lireJson(o.competences, []) } } : null;
  }
  return null;
}
var routesTalents = [
  // ---------- Consentement (candidat) ----------
  [
    "GET",
    "/api/candidat/consentement",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const p = await un(c.env, "SELECT talent_pool, talent_pool_version, notifications_offres FROM profils_candidats WHERE utilisateur_id = ?", u.id);
      const historique2 = await tous(c.env, "SELECT accorde, version, cree_le FROM consentements WHERE utilisateur_id = ? AND nature = 'talent_pool' ORDER BY cree_le DESC LIMIT 20", u.id);
      return { actif: Boolean(p?.talent_pool), version: p?.talent_pool_version ?? null, versionActuelle: CONSENTEMENT_VERSION, texte: CONSENTEMENT_TEXTE, notificationsOffres: p ? Boolean(p.notifications_offres) : true, historique: historique2 };
    }
  ],
  [
    "POST",
    "/api/candidat/consentement",
    async (c) => {
      const u = exigerRole(c, "candidat");
      const b = await c.corps();
      const t = maintenant();
      if (b.notificationsOffres !== void 0) await exec(c.env, "UPDATE profils_candidats SET notifications_offres = ? WHERE utilisateur_id = ?", b.notificationsOffres ? 1 : 0, u.id);
      if (b.accorde !== void 0) {
        const accorde = b.accorde === true ? 1 : 0;
        await exec(c.env, "INSERT INTO consentements (id, utilisateur_id, nature, version, texte, accorde, cree_le, agent) VALUES (?,?,?,?,?,?,?,?)", uid(), u.id, "talent_pool", CONSENTEMENT_VERSION, CONSENTEMENT_TEXTE, accorde, t, (c.req.headers.get("user-agent") ?? "").slice(0, 200));
        await exec(c.env, "UPDATE profils_candidats SET talent_pool = ?, talent_pool_version = ?, maj_le = ? WHERE utilisateur_id = ?", accorde, accorde ? CONSENTEMENT_VERSION : null, t, u.id);
        await journaliser(c.env, u.id, accorde ? "consentement.accorde" : "consentement.retire", "utilisateur", u.id, { version: CONSENTEMENT_VERSION });
      }
      return { ok: true };
    }
  ],
  // ---------- Talent Pool (administration) ----------
  [
    "GET",
    "/api/admin/talents",
    async (c) => {
      exigerRole(c, "admin");
      const q = c.url.searchParams;
      let cands = await candidatsTalentPool(c.env, { limite: 2e3 });
      const mots = (q.get("q") ?? "").trim().split(/\s+/).filter(Boolean).map(normaliser2);
      const f = (cle) => q.get(cle) ?? "";
      cands = cands.filter((x) => {
        const tout = normaliser2(`${x.nom} ${x.titre ?? ""} ${x.resume ?? ""} ${x.competences} ${x.experiences_texte} ${x.metier ?? ""}`);
        if (mots.some((m) => !tout.includes(m))) return false;
        if (f("competence") && !normaliser2(x.competences).includes(normaliser2(f("competence")))) return false;
        if (f("ville") && normaliser2(x.ville) !== normaliser2(f("ville"))) return false;
        if (f("metier") && x.metier !== f("metier")) return false;
        if (f("secteur") && normaliser2(x.secteur) !== normaliser2(f("secteur"))) return false;
        if (f("experience") && Number(x.experience_annees ?? 0) < Number(f("experience"))) return false;
        if (f("niveau") && x.niveau_etudes !== f("niveau")) return false;
        if (f("disponibilite") && x.disponibilite !== f("disponibilite")) return false;
        if (f("langue") && !normaliser2(x.langues).includes(normaliser2(f("langue")))) return false;
        if (f("certification") && !normaliser2(x.certifications).includes(normaliser2(f("certification")))) return false;
        if (f("test") && !x.tests.some((t) => t.test_id === f("test") && t.pourcentage >= 60)) return false;
        if (f("maj") && (x.maj_le ?? "") < new Date(Date.now() - Number(f("maj")) * 864e5).toISOString()) return false;
        return true;
      });
      const tags = await tous(c.env, "SELECT candidat_id, tag FROM talent_tags");
      if (f("tag")) cands = cands.filter((x) => tags.some((t) => t.candidat_id === x.id && t.tag === f("tag")));
      const total = await un(c.env, "SELECT COUNT(*) AS n, SUM(pc.talent_pool) AS c FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id WHERE u.role = 'candidat' AND u.statut = 'actif'");
      return {
        items: cands.slice(0, 200).map((x) => ({
          id: x.id,
          nom: x.nom,
          titre: x.titre,
          metier: x.metier,
          ville: x.ville,
          pays: x.pays,
          experience_annees: x.experience_annees,
          niveau_etudes: x.niveau_etudes,
          disponibilite: x.disponibilite,
          competences: lireJson(x.competences, []),
          tests: x.tests.map((t) => ({ titre: t.titre, pourcentage: t.pourcentage })),
          a_cv: Boolean(x.cv_fichier_id),
          maj_le: x.maj_le,
          tags: tags.filter((t) => t.candidat_id === x.id).map((t) => t.tag)
        })),
        total: cands.length,
        inscrits: total?.n ?? 0,
        consentants: total?.c ?? 0,
        tags: [...new Set(tags.map((t) => t.tag))].sort()
      };
    }
  ],
  [
    "GET",
    "/api/admin/talents/:id",
    async (c) => {
      exigerRole(c, "admin");
      const [x] = await candidatsTalentPool(c.env, { ids: [c.params.id] });
      if (!x) throw introuvable("Ce candidat n\u2019a pas donn\xE9 son accord pour le Talent Pool, ou n\u2019existe pas.");
      const [exps, forms, tags, notes, presentations, consent] = await Promise.all([
        tous(c.env, "SELECT * FROM experiences WHERE utilisateur_id = ? ORDER BY ordre", x.id),
        tous(c.env, "SELECT * FROM formations WHERE utilisateur_id = ? ORDER BY ordre", x.id),
        tous(c.env, "SELECT tag FROM talent_tags WHERE candidat_id = ?", x.id),
        tous(c.env, "SELECT n.*, u.nom AS auteur FROM talent_notes n JOIN utilisateurs u ON u.id = n.auteur_id WHERE n.candidat_id = ? ORDER BY n.cree_le DESC", x.id),
        tous(c.env, "SELECT p.*, d.titre FROM presentations p JOIN dossiers d ON d.id = p.dossier_id WHERE p.candidat_id = ? ORDER BY p.cree_le DESC", x.id),
        tous(c.env, "SELECT accorde, version, cree_le FROM consentements WHERE utilisateur_id = ? AND nature = 'talent_pool' ORDER BY cree_le DESC", x.id)
      ]);
      return {
        profil: { ...x, competences: lireJson(x.competences, []), langues: lireJson(x.langues, []), certifications: lireJson(x.certifications, []), hash: void 0, sel: void 0 },
        experiences: exps,
        formations: forms,
        tags: tags.map((t) => t.tag),
        notes,
        presentations,
        consentement: consent
      };
    }
  ],
  [
    "POST",
    "/api/admin/talents/:id/tags",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const tag = texte(b.tag, "L\u2019\xE9tiquette", { requis: true, max: 40 });
      if (b.retirer) await exec(c.env, "DELETE FROM talent_tags WHERE candidat_id = ? AND tag = ?", c.params.id, tag);
      else await exec(c.env, "INSERT OR IGNORE INTO talent_tags (candidat_id, tag, ajoute_par, cree_le) VALUES (?,?,?,?)", c.params.id, tag, u.id, maintenant());
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/talents/:id/notes",
    async (c) => {
      const u = exigerRole(c, "admin");
      const t = texte((await c.corps()).texte, "La note", { requis: true, max: 2e3 });
      await exec(c.env, "INSERT INTO talent_notes (id, candidat_id, auteur_id, texte, cree_le) VALUES (?,?,?,?,?)", uid(), c.params.id, u.id, t, maintenant());
      return { ok: true };
    }
  ],
  // ---------- Elite Match ----------
  [
    "GET",
    "/api/admin/match",
    async (c) => {
      exigerRole(c, "admin");
      const q = c.url.searchParams;
      const offre = q.get("offre") ? await offreInterneMatch(c.env, q.get("offre")) : q.get("externe") ? await offreExterneMatch(c.env, q.get("externe")) : null;
      if (!offre) throw invalide("Choisissez une offre.");
      const r = await classer(c.env, offre, Number(q.get("seuil") ?? 0) || 0, 100);
      return {
        offre: { titre: offre.titre, ville: offre.ville },
        poids: await lirePoids(c.env),
        resultats: r.map((x) => ({ id: x.candidat.id, nom: x.candidat.nom, titre: x.candidat.titre, ville: x.candidat.ville, disponibilite: x.candidat.disponibilite, experience_annees: x.candidat.experience_annees, score: x.score, criteres: x.criteres, tests: x.candidat.tests.length }))
      };
    }
  ],
  [
    "GET",
    "/api/admin/match/offres",
    async (c) => {
      exigerRole(c, "admin");
      const [internes, externes] = await Promise.all([
        tous(c.env, "SELECT o.id, o.titre, o.ville, e.nom AS entreprise FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.statut IN ('publiee','en_validation') ORDER BY o.maj_le DESC LIMIT 200"),
        tous(c.env, "SELECT id, titre, ville, entreprise FROM offres_externes WHERE statut IN ('publiee','validee','detectee','verification') AND doublon_de IS NULL ORDER BY detectee_le DESC LIMIT 300")
      ]);
      return { internes, externes };
    }
  ],
  [
    "PUT",
    "/api/admin/match/poids",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const p = {};
      for (const k of Object.keys(POIDS_DEFAUT)) p[k] = Math.max(0, Math.min(100, Math.round(Number(b[k] ?? 0))));
      if (!Object.values(p).some((v) => v > 0)) throw invalide("Au moins un crit\xE8re doit compter.");
      await exec(c.env, "INSERT INTO parametres (cle, valeur) VALUES ('match_poids', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur", JSON.stringify(p));
      await journaliser(c.env, u.id, "match.poids", "parametre", "match_poids", p);
      return { ok: true };
    }
  ],
  // ---------- Dossiers candidats ----------
  [
    "GET",
    "/api/admin/dossiers",
    async (c) => {
      exigerRole(c, "admin");
      const rows = await tous(c.env, "SELECT d.*, u.nom AS auteur FROM dossiers d JOIN utilisateurs u ON u.id = d.cree_par ORDER BY d.maj_le DESC LIMIT 200");
      return rows.map((d) => ({ ...d, candidats: lireJson(d.candidats, []).length }));
    }
  ],
  [
    "POST",
    "/api/admin/dossiers",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const ids = Array.isArray(b.candidats) ? [...new Set(b.candidats.map(String))].slice(0, 30) : [];
      if (!ids.length) throw invalide("S\xE9lectionnez au moins un candidat.");
      const consentants = await candidatsTalentPool(c.env, { ids });
      if (consentants.length !== ids.length) throw invalide("Certains candidats n\u2019ont pas (ou plus) donn\xE9 leur accord : ils ne peuvent pas figurer dans un dossier.");
      const champs = Array.isArray(b.champs) ? b.champs.filter((x) => CHAMPS_DOSSIER.includes(x)) : ["competences", "experiences", "formations", "tests", "score", "disponibilite"];
      const anonyme = b.anonyme === false ? 0 : 1;
      const id = uid();
      const t = maintenant();
      await exec(
        c.env,
        "INSERT INTO dossiers (id, titre, offre_id, offre_externe_id, cree_par, candidats, options, anonyme, destinataire, statut, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        id,
        texte(b.titre, "Le titre", { requis: true, max: 160 }),
        b.offre_id ? String(b.offre_id) : null,
        b.offre_externe_id ? String(b.offre_externe_id) : null,
        u.id,
        JSON.stringify(ids),
        JSON.stringify({ champs }),
        anonyme,
        texte(b.destinataire, "Le destinataire", { max: 200 }),
        "genere",
        t,
        t
      );
      await journaliser(c.env, u.id, "dossier.genere", "dossier", id, { candidats: ids.length, anonyme });
      return { id };
    }
  ],
  [
    "GET",
    "/api/admin/dossiers/:id",
    async (c) => {
      exigerRole(c, "admin");
      const d = await un(c.env, "SELECT * FROM dossiers WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const ids = lireJson(d.candidats, []);
      const champs = lireJson(d.options, {}).champs ?? [];
      const offre = await offreDuDossier(c.env, d);
      const poids = await lirePoids(c.env);
      const cands = await candidatsTalentPool(c.env, { ids });
      const profils = [];
      for (const [i, x] of cands.entries()) {
        const m = offre?.match ? evaluer(x, offre.match, poids) : null;
        const [exps, forms] = await Promise.all([
          champs.includes("experiences") ? tous(c.env, "SELECT poste, entreprise, lieu, debut, fin, description FROM experiences WHERE utilisateur_id = ? ORDER BY ordre", x.id) : [],
          champs.includes("formations") ? tous(c.env, "SELECT diplome, etablissement, debut, fin FROM formations WHERE utilisateur_id = ? ORDER BY ordre", x.id) : []
        ]);
        profils.push({
          id: x.id,
          reference: `C-${String(i + 1).padStart(2, "0")}`,
          nom: d.anonyme ? null : x.nom,
          email: !d.anonyme && champs.includes("coordonnees") ? x.email : null,
          telephone: !d.anonyme && champs.includes("coordonnees") ? x.telephone : null,
          cv_fichier_id: !d.anonyme && champs.includes("cv") ? x.cv_fichier_id : null,
          titre: x.titre,
          ville: x.ville,
          pays: x.pays,
          resume: x.resume,
          experience_annees: x.experience_annees,
          niveau_etudes: x.niveau_etudes,
          disponibilite: champs.includes("disponibilite") ? x.disponibilite : null,
          competences: champs.includes("competences") ? lireJson(x.competences, []) : [],
          langues: champs.includes("langues") ? lireJson(x.langues, []) : [],
          certifications: lireJson(x.certifications, []),
          tests: champs.includes("tests") ? x.tests.map((t) => ({ titre: t.titre, pourcentage: t.pourcentage })) : [],
          experiences: d.anonyme ? exps.map((e) => ({ ...e, entreprise: e.entreprise ? "Entreprise confidentielle" : null })) : exps,
          formations: forms,
          score: champs.includes("score") && m ? m.score : null,
          criteres: champs.includes("score") && m ? m.criteres : []
        });
      }
      const retires = ids.filter((i) => !cands.some((x) => x.id === i)).length;
      return { dossier: { ...d, candidats: ids, champs }, offre: offre?.resume ?? null, profils, retires };
    }
  ],
  [
    "PUT",
    "/api/admin/dossiers/:id/candidats",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const d = await un(c.env, "SELECT candidats FROM dossiers WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const reste = lireJson(d.candidats, []).filter((x) => x !== String(b.retirer ?? ""));
      await exec(c.env, "UPDATE dossiers SET candidats = ?, maj_le = ? WHERE id = ?", JSON.stringify(reste), maintenant(), c.params.id);
      await journaliser(c.env, u.id, "dossier.candidat_retire", "dossier", c.params.id, { candidat: b.retirer });
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/dossiers/:id/transmis",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const d = await un(c.env, "SELECT * FROM dossiers WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const destinataire = texte(b.destinataire, "Le destinataire", { requis: true, max: 200 });
      const t = maintenant();
      const ids = (await candidatsTalentPool(c.env, { ids: lireJson(d.candidats, []) })).map((x) => x.id);
      await exec(c.env, "UPDATE dossiers SET statut = 'transmis', destinataire = ?, transmis_le = ?, maj_le = ? WHERE id = ?", destinataire, t, t, d.id);
      for (const id of ids) await exec(c.env, "INSERT INTO presentations (id, dossier_id, candidat_id, destinataire, nominative, acteur_id, cree_le) VALUES (?,?,?,?,?,?,?)", uid(), d.id, id, destinataire, d.anonyme ? 0 : 1, u.id, t);
      await journaliser(c.env, u.id, "dossier.transmis", "dossier", d.id, { destinataire, candidats: ids.length, nominatif: !d.anonyme });
      return { ok: true };
    }
  ],
  [
    "DELETE",
    "/api/admin/dossiers/:id",
    async (c) => {
      const u = exigerRole(c, "admin");
      await exec(c.env, "DELETE FROM dossiers WHERE id = ? AND statut != 'transmis'", c.params.id);
      await journaliser(c.env, u.id, "dossier.supprime", "dossier", c.params.id);
      return { ok: true };
    }
  ],
  // ---------- Supports d'offres : flyers et textes pour les réseaux ----------
  [
    "GET",
    "/api/supports/:offre",
    async (c) => {
      const u = exigerConnexion(c);
      await verifierAccesOffre(c, u, c.params.offre);
      return tous(c.env, "SELECT nature, format, fichier_id, texte, maj_le FROM supports_offres WHERE offre_id = ?", c.params.offre);
    }
  ],
  [
    "PUT",
    "/api/supports/:offre",
    async (c) => {
      const u = exigerConnexion(c);
      await verifierAccesOffre(c, u, c.params.offre);
      const b = await c.corps();
      const nature = choix(b.nature, "La nature", ["flyer", "texte"]);
      const format = texte(b.format, "Le format", { requis: true, max: 30 });
      if (nature === "flyer") {
        const f = await un(c.env, "SELECT id FROM fichiers WHERE id = ? AND nature = 'flyer' AND proprietaire_id = ?", String(b.fichier_id ?? ""), u.id);
        if (!f) throw invalide("Image du flyer introuvable.");
      }
      await exec(
        c.env,
        "INSERT INTO supports_offres (id, offre_id, nature, format, fichier_id, texte, maj_par, maj_le) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(offre_id, nature, format) DO UPDATE SET fichier_id = excluded.fichier_id, texte = excluded.texte, maj_par = excluded.maj_par, maj_le = excluded.maj_le",
        uid(),
        c.params.offre,
        nature,
        format,
        nature === "flyer" ? String(b.fichier_id) : null,
        nature === "texte" ? texte(b.texte, "Le texte", { max: 3e3 }) : null,
        u.id,
        maintenant()
      );
      return { ok: true };
    }
  ]
];
async function verifierAccesOffre(c, u, offreId) {
  if (u.role === "admin") return;
  if (u.role !== "recruteur") throw invalide("Acc\xE8s refus\xE9.");
  const ok = await un(c.env, "SELECT 1 FROM offres o JOIN entreprise_membres m ON m.entreprise_id = o.entreprise_id WHERE o.id = ? AND m.utilisateur_id = ?", offreId, u.id);
  if (!ok) throw introuvable();
}
async function automatisationsCandidats(env) {
  const param = async (k) => (await un(env, "SELECT valeur FROM parametres WHERE cle = ?", k))?.valeur !== "false";
  const t = maintenant();
  const depuis = new Date(Date.now() - 65 * 6e4).toISOString();
  const admins = (await tous(env, "SELECT id FROM utilisateurs WHERE role = 'admin' AND statut = 'actif'")).map((a) => a.id);
  const poids = await lirePoids(env);
  const nouvelles = [
    ...(await tous(env, "SELECT id, titre FROM offres WHERE statut = 'publiee' AND publiee_le >= ?", depuis)).map((o) => ({ ...o, externe: false })),
    ...(await tous(env, "SELECT id, titre FROM offres_externes WHERE statut = 'publiee' AND maj_le >= ? AND doublon_de IS NULL", depuis)).map((o) => ({ ...o, externe: true }))
  ].slice(0, 20);
  let suggestions = 0;
  let notifiees = 0;
  if (nouvelles.length) {
    const cands = await candidatsTalentPool(env, { limite: 2e3 });
    for (const o of nouvelles) {
      const m = o.externe ? await offreExterneMatch(env, o.id) : await offreInterneMatch(env, o.id);
      if (!m) continue;
      const classes = cands.map((x) => ({ x, ...evaluer(x, m, poids) })).filter((r) => r.score >= 70);
      if (classes.length && await param("auto_suggerer_candidats")) {
        await notifier(env, admins, "match", `${classes.length} profil(s) compatible(s) : ${o.titre}`, "Candidats consentants du Talent Pool, score \u2265 70", `/admin/match?${o.externe ? "externe" : "offre"}=${o.id}`);
        suggestions++;
      }
      if (await param("auto_offres_candidats")) {
        const cibles = classes.filter((r) => r.x.notifications_offres).slice(0, 50).map((r) => r.x.id);
        if (cibles.length) {
          await notifier(env, cibles, "offre", "Une offre correspond \xE0 votre profil", o.titre, o.externe ? `/offres/externe/${o.id}` : `/offres/${o.id}`);
          notifiees += cibles.length;
        }
      }
    }
  }
  let rappels = 0;
  if ((/* @__PURE__ */ new Date()).getUTCHours() === 8 && await param("auto_rappel_profil")) {
    const incomplets = await tous(
      env,
      `SELECT u.id FROM utilisateurs u JOIN profils_candidats pc ON pc.utilisateur_id = u.id
       WHERE u.role = 'candidat' AND u.statut = 'actif' AND (pc.cv_fichier_id IS NULL OR pc.titre IS NULL OR pc.competences = '[]')
       AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.utilisateur_id = u.id AND n.type = 'rappel_profil' AND n.cree_le > strftime('%Y-%m-%dT%H:%M:%SZ', 'now','-14 days')) LIMIT 200`
    );
    if (incomplets.length) await notifier(env, incomplets.map((x) => x.id), "rappel_profil", "Compl\xE9tez votre profil", "Un profil complet (CV, titre, comp\xE9tences) est mieux class\xE9 par les recruteurs.", "/espace/profil");
    rappels = incomplets.length;
  }
  if (suggestions || notifiees || rappels) await journaliser(env, null, "automatisations.passage", "systeme", t, { suggestions, notifiees, rappels });
  return { suggestions, notifiees, rappels };
}

// src/worker/routes-sourcing.ts
var url = (v, nom) => {
  const s = texte(v, nom, { max: 300 });
  if (!s) return null;
  if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(s)) throw invalide(`${nom} doit \xEAtre une adresse web compl\xE8te (https://\u2026).`);
  return s;
};
async function analyserDemande(env, d) {
  const texteComplet = [d.titre, d.description, d.missions, d.profil, d.formation].filter(Boolean).join("\n");
  const n = normaliser2(texteComplet);
  const obligatoires = lireJson(d.competences_obligatoires, []);
  const souhaitees = lireJson(d.competences_souhaitees, []);
  const connues = /* @__PURE__ */ new Set(["Excel", "Word", "SAP", "Sage", "SYSCOHADA", "Anglais", "Fran\xE7ais", "Permis B", "AutoCAD", "Python", "SQL", "HSE", "Management", "Comptabilit\xE9", "Gestion de projet", "Soudure", "\xC9lectricit\xE9", "M\xE9canique", "N\xE9gociation", "Marketing digital", "Paie", "Fiscalit\xE9", "Audit", "Logistique", "Maintenance"]);
  for (const l of await tous(env, "SELECT competences FROM offres WHERE statut = 'publiee' UNION ALL SELECT competences FROM profils_candidats WHERE competences != '[]' LIMIT 300"))
    for (const c of lireJson(l.competences, [])) if (c.length > 2) connues.add(c);
  const detectees = [...connues].filter((c) => !obligatoires.concat(souhaitees).some((x) => normaliser2(x) === normaliser2(c)) && new RegExp(`\\b${normaliser2(c).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(n)).slice(0, 12);
  const metier = detecterMetier(texteComplet);
  const exp = d.experience_min ?? null;
  const niveau = exp === null ? "Non pr\xE9cis\xE9" : exp <= 1 ? "D\xE9butant (0 \xE0 1 an)" : exp <= 4 ? "Confirm\xE9 (2 \xE0 4 ans)" : exp <= 9 ? "Exp\xE9riment\xE9 (5 \xE0 9 ans)" : "Expert (10 ans et plus)";
  const mots = [...obligatoires, ...souhaitees, ...detectees, metier ?? "", d.titre].map(normaliser2).filter((m) => m.length > 2);
  const tests = (await tous(env, "SELECT id, titre, categorie, niveau FROM tests WHERE statut = 'publie' AND public = 1")).map((t) => ({ ...t, poids: mots.filter((m) => normaliser2(`${t.titre} ${t.categorie ?? ""}`).includes(m) || m.split(" ").some((x) => x.length > 3 && normaliser2(t.titre).includes(x))).length })).filter((t) => t.poids > 0).sort((a, b) => b.poids - a.poids).slice(0, 4).map(({ id, titre, niveau: nv }) => ({ id, titre, niveau: nv }));
  const poids = await lirePoids(env);
  const cible = { titre: d.titre, competences: [...obligatoires, ...souhaitees, ...detectees], experience_min: exp, ville: d.ville, pays: d.pays ?? "CG" };
  const vivier = (await candidatsTalentPool(env, { limite: 800 })).map((x) => evaluer(x, cible, poids).score);
  const compatibles = vivier.filter((s) => s >= 60).length;
  const offresComparables = (await un(env, "SELECT COUNT(*) AS n FROM offres_externes WHERE statut IN ('publiee','expiree') AND (metier = ? OR titre LIKE ?)", metier, `%${(d.titre ?? "").split(/\s+/)[0] ?? ""}%`))?.n ?? 0;
  const strategie = [
    compatibles ? `${compatibles} profil(s) du vivier Elite Emploi semblent compatibles (score Elite Match \u2265 60) : pr\xE9s\xE9lection prioritaire.` : "Aucun profil du vivier n\u2019atteint encore 60 % de compatibilit\xE9 : publication d\u2019une offre Elite Emploi et diffusion cibl\xE9e.",
    `Publication de l\u2019offre sur Elite Emploi (fiche, flyer, textes pour les r\xE9seaux) et alerte des candidats abonn\xE9s${metier ? ` au m\xE9tier \xAB ${metier} \xBB` : ""}.`,
    tests.length ? `\xC9valuation avec ${tests.map((t) => `\xAB ${t.titre} \xBB`).join(", ")} avant pr\xE9sentation.` : "\xC9valuation par entretien structur\xE9 (aucun test du catalogue ne correspond directement).",
    offresComparables ? `${offresComparables} offre(s) comparable(s) rep\xE9r\xE9e(s) sur le march\xE9 : rep\xE8re utile pour le salaire et la concurrence.` : "",
    d.urgence === "critique" || d.urgence === "haute" ? "Urgence \xE9lev\xE9e : premi\xE8re shortlist vis\xE9e sous 5 jours ouvr\xE9s." : "Premi\xE8re shortlist vis\xE9e sous 10 jours ouvr\xE9s."
  ].filter(Boolean);
  const resume = `${d.nb_postes ?? 1} poste(s) de ${d.titre}${d.ville ? ` \xE0 ${d.ville}` : ""}${d.contrat ? `, ${d.contrat.toUpperCase()}` : ""}. ${PRESTATIONS[d.prestation] ?? ""}. Exp\xE9rience : ${niveau.toLowerCase()}.`;
  return {
    resume,
    metier,
    niveau,
    criteres_obligatoires: obligatoires,
    criteres_souhaites: souhaitees,
    competences_detectees: detectees,
    tests_recommandes: tests,
    vivier: { consentants: vivier.length, compatibles },
    offres_comparables: offresComparables,
    strategie,
    genere_le: maintenant()
  };
}
async function historiqueDemande(env, demandeId, acteur, action, detail, visible = true) {
  await exec(env, "INSERT INTO demandes_historique (id, demande_id, acteur_id, action, detail, visible_entreprise, cree_le) VALUES (?,?,?,?,?,?,?)", uid(), demandeId, acteur, action, detail, visible ? 1 : 0, maintenant());
}
function lireDemande(b) {
  const prestation = choix(b.prestation, "La prestation", PRESTATIONS, "recrutement");
  return {
    titre: texte(b.titre, "L\u2019intitul\xE9 du poste", { requis: true, max: 160, min: 3 }),
    nb_postes: entier(b.nb_postes ?? 1, "Le nombre de postes", { min: 1, max: 500 }) ?? 1,
    prestation,
    contrat: texte(b.contrat, "Le contrat", { max: 40 }),
    description: texte(b.description, "La description", { max: 8e3 }),
    missions: texte(b.missions, "Les missions", { max: 8e3 }),
    profil: texte(b.profil, "Le profil", { max: 6e3 }),
    competences_obligatoires: JSON.stringify(listeTextes(b.competences_obligatoires, "Les comp\xE9tences obligatoires", 30, 60)),
    competences_souhaitees: JSON.stringify(listeTextes(b.competences_souhaitees, "Les comp\xE9tences souhait\xE9es", 30, 60)),
    formation: texte(b.formation, "La formation", { max: 300 }),
    experience_min: entier(b.experience_min, "L\u2019exp\xE9rience", { min: 0, max: 40 }),
    langues: JSON.stringify(listeTextes(b.langues, "Les langues", 10, 40)),
    ville: texte(b.ville, "La ville", { max: 80 }),
    pays: (texte(b.pays, "Le pays", { max: 2 }) ?? "CG").toUpperCase(),
    budget: texte(b.budget, "Le budget", { max: 160 }),
    avantages: texte(b.avantages, "Les avantages", { max: 2e3 }),
    date_souhaitee: texte(b.date_souhaitee, "La date souhait\xE9e", { max: 10 }),
    urgence: choix(b.urgence, "L\u2019urgence", URGENCES, "normale"),
    fichier_id: texte(b.fichier_id, "Le document", { max: 60 })
  };
}
var CHAMPS_DEMANDE = ["titre", "nb_postes", "prestation", "contrat", "description", "missions", "profil", "competences_obligatoires", "competences_souhaitees", "formation", "experience_min", "langues", "ville", "pays", "budget", "avantages", "date_souhaitee", "urgence", "fichier_id"];
var demandePublique = (d) => ({
  ...d,
  competences_obligatoires: lireJson(d.competences_obligatoires, []),
  competences_souhaitees: lireJson(d.competences_souhaitees, []),
  langues: lireJson(d.langues, []),
  analyse: lireJson(d.analyse, {})
});
async function contenuDossier(env, d) {
  const ids = lireJson(d.candidats, []);
  const champs = lireJson(d.options, {}).champs ?? [];
  const cands = await candidatsTalentPool(env, { ids });
  const profils = [];
  for (const [i, x] of cands.entries()) {
    const [exps, forms] = await Promise.all([
      champs.includes("experiences") ? tous(env, "SELECT poste, entreprise, lieu, debut, fin, description FROM experiences WHERE utilisateur_id = ? ORDER BY ordre", x.id) : [],
      champs.includes("formations") ? tous(env, "SELECT diplome, etablissement, debut, fin FROM formations WHERE utilisateur_id = ? ORDER BY ordre", x.id) : []
    ]);
    profils.push({
      id: x.id,
      reference: `C-${String(ids.indexOf(x.id) + 1 || i + 1).padStart(2, "0")}`,
      nom: d.anonyme ? null : x.nom,
      email: !d.anonyme && champs.includes("coordonnees") ? x.email : null,
      telephone: !d.anonyme && champs.includes("coordonnees") ? x.telephone : null,
      cv_fichier_id: !d.anonyme && champs.includes("cv") ? x.cv_fichier_id : null,
      titre: x.titre,
      ville: x.ville,
      pays: x.pays,
      resume: x.resume,
      experience_annees: x.experience_annees,
      niveau_etudes: x.niveau_etudes,
      disponibilite: champs.includes("disponibilite") ? x.disponibilite : null,
      competences: champs.includes("competences") ? lireJson(x.competences, []) : [],
      langues: champs.includes("langues") ? lireJson(x.langues, []) : [],
      tests: champs.includes("tests") ? x.tests.map((t) => ({ titre: t.titre, pourcentage: t.pourcentage })) : [],
      experiences: d.anonyme ? exps.map((e) => ({ ...e, entreprise: e.entreprise ? "Entreprise confidentielle" : null })) : exps,
      formations: forms
    });
  }
  return profils;
}
var routesSourcing = [
  // ---------- Répertoire public des entreprises ----------
  [
    "GET",
    "/api/repertoire",
    async (c) => {
      const q = c.url.searchParams;
      const where = ["statut != 'masquee'", "nb_offres > 0 OR statut = 'verifiee'"];
      const p = [];
      const mots = (q.get("q") ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 4);
      for (const m of mots) where.push("(nom LIKE ? OR secteur LIKE ? OR activites LIKE ?)"), p.push(`%${m}%`, `%${m}%`, `%${m}%`);
      if (q.get("ville")) where.push("(ville = ? OR villes LIKE ?)"), p.push(q.get("ville"), `%"${q.get("ville")}"%`);
      if (q.get("secteur")) where.push("secteur = ?"), p.push(q.get("secteur"));
      if (q.get("actives") === "1") where.push("nb_offres_actives > 0");
      const w = where.map((x) => `(${x})`).join(" AND ");
      const page = Math.max(1, Number(q.get("page") ?? 1) || 1);
      const [items, total, secteurs] = await Promise.all([
        tous(c.env, `SELECT id, slug, nom, secteur, ville, villes, nb_offres, nb_offres_actives, derniere_offre_le, logo_fichier_id, statut FROM repertoire_entreprises WHERE ${w} ORDER BY nb_offres_actives DESC, derniere_offre_le DESC LIMIT 24 OFFSET ?`, ...p, (page - 1) * 24),
        un(c.env, `SELECT COUNT(*) AS n FROM repertoire_entreprises WHERE ${w}`, ...p),
        tous(c.env, "SELECT secteur, COUNT(*) AS n FROM repertoire_entreprises WHERE statut != 'masquee' AND secteur IS NOT NULL GROUP BY secteur ORDER BY n DESC LIMIT 30")
      ]);
      return { items: items.map((r) => ({ ...r, villes: lireJson(r.villes, []) })), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 24)), secteurs };
    }
  ],
  [
    "GET",
    "/api/repertoire/:slug",
    async (c) => {
      const r = await un(c.env, "SELECT * FROM repertoire_entreprises WHERE slug = ? AND statut != 'masquee'", c.params.slug);
      if (!r) throw introuvable("Cette entreprise n\u2019est pas dans le r\xE9pertoire.");
      const [offres, historique2] = await Promise.all([
        tous(c.env, "SELECT id, titre, ville, contrat, date_limite, detectee_le, metier FROM offres_externes WHERE repertoire_id = ? AND statut = 'publiee' AND doublon_de IS NULL ORDER BY detectee_le DESC LIMIT 50", r.id),
        un(c.env, "SELECT COUNT(*) AS n FROM offres_externes WHERE repertoire_id = ? AND doublon_de IS NULL", r.id)
      ]);
      return {
        entreprise: {
          slug: r.slug,
          nom: r.nom,
          nom_commercial: r.nom_commercial,
          secteur: r.secteur,
          activites: r.activites,
          presentation: r.presentation,
          // Candidature uniquement sur Elite Emploi : ni lien vers d'autres sites, ni canal de candidature direct.
          site: null,
          page_carriere: null,
          ville: r.ville,
          villes: lireJson(r.villes, []),
          adresse: r.statut === "verifiee" ? r.adresse : null,
          email_recrutement: null,
          logo_fichier_id: r.logo_fichier_id,
          metiers: lireJson(r.metiers, []),
          competences: lireJson(r.competences, []),
          sources: [],
          nb_offres: historique2?.n ?? 0,
          premiere_offre_le: r.premiere_offre_le,
          derniere_offre_le: r.derniere_offre_le,
          verifiee: r.statut === "verifiee"
        },
        offres
      };
    }
  ],
  // ---------- Répertoire : administration ----------
  [
    "GET",
    "/api/admin/repertoire",
    async (c) => {
      exigerRole(c, "admin");
      if (await un(c.env, "SELECT 1 FROM offres_externes WHERE repertoire_id IS NULL AND entreprise IS NOT NULL AND doublon_de IS NULL LIMIT 1")) await majRepertoire(c.env, 30);
      const q = c.url.searchParams;
      const where = ["1=1"];
      const p = [];
      if (q.get("q")) where.push("nom LIKE ?"), p.push(`%${q.get("q")}%`);
      if (q.get("filtre") === "incompletes") where.push("completude < 60");
      if (q.get("filtre") === "actives") where.push("nb_offres_actives > 0");
      if (q.get("filtre") === "verifiees") where.push("statut = 'verifiee'");
      if (q.get("filtre") === "masquees") where.push("statut = 'masquee'");
      if (q.get("relation")) where.push("relation = ?"), p.push(q.get("relation"));
      const page = Math.max(1, Number(q.get("page") ?? 1) || 1);
      const w = where.join(" AND ");
      const [items, total, stats] = await Promise.all([
        tous(c.env, `SELECT * FROM repertoire_entreprises WHERE ${w} ORDER BY nb_offres_actives DESC, nb_offres DESC, nom LIMIT 30 OFFSET ?`, ...p, (page - 1) * 30),
        un(c.env, `SELECT COUNT(*) AS n FROM repertoire_entreprises WHERE ${w}`, ...p),
        un(c.env, "SELECT COUNT(*) AS total, SUM(completude < 60) AS incompletes, SUM(statut = 'verifiee') AS verifiees, SUM(nb_offres_actives > 0) AS actives, SUM(relation = 'cliente') AS clientes, SUM(relation IN ('prospect','contactee')) AS prospects FROM repertoire_entreprises")
      ]);
      return { items: items.map((r) => ({ ...r, villes: lireJson(r.villes, []), metiers: lireJson(r.metiers, []), sources: lireJson(r.sources, []) })), total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / 30)), stats };
    }
  ],
  [
    "PUT",
    "/api/admin/repertoire/:id",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const r = await un(c.env, "SELECT * FROM repertoire_entreprises WHERE id = ?", c.params.id);
      if (!r) throw introuvable();
      const maj = {
        nom: texte(b.nom, "Le nom", { requis: true, max: 160 }),
        nom_commercial: texte(b.nom_commercial, "Le nom commercial", { max: 160 }),
        secteur: texte(b.secteur, "Le secteur", { max: 120 }),
        activites: texte(b.activites, "Les activit\xE9s", { max: 1500 }),
        presentation: texte(b.presentation, "La pr\xE9sentation", { max: 4e3 }),
        site: url(b.site, "Le site"),
        page_carriere: url(b.page_carriere, "La page carri\xE8re"),
        ville: texte(b.ville, "La ville", { max: 80 }),
        adresse: texte(b.adresse, "L\u2019adresse", { max: 300 }),
        email_recrutement: b.email_recrutement ? texte(b.email_recrutement, "L\u2019e-mail", { max: 160 }) : null,
        relation: choix(b.relation, "La relation", RELATIONS_ENTREPRISE, r.relation),
        statut: choix(b.statut, "Le statut", ["detectee", "verifiee", "masquee"], r.statut),
        logo_fichier_id: texte(b.logo_fichier_id, "Le logo", { max: 60 })
      };
      const t = maintenant();
      await exec(
        c.env,
        "UPDATE repertoire_entreprises SET nom = ?, nom_commercial = ?, secteur = ?, activites = ?, presentation = ?, site = ?, page_carriere = ?, ville = ?, adresse = ?, email_recrutement = ?, relation = ?, statut = ?, logo_fichier_id = ?, completude = ?, maj_le = ? WHERE id = ?",
        maj.nom,
        maj.nom_commercial,
        maj.secteur,
        maj.activites,
        maj.presentation,
        maj.site,
        maj.page_carriere,
        maj.ville,
        maj.adresse,
        maj.email_recrutement,
        maj.relation,
        maj.statut,
        maj.logo_fichier_id,
        completude2(maj),
        t,
        r.id
      );
      await journaliser(c.env, u.id, "repertoire.modifie", "repertoire", r.id, { statut: maj.statut, relation: maj.relation });
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/repertoire",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const nom = texte(b.nom, "Le nom", { requis: true, max: 160, min: 2 });
      const norme = normaliserNom(nom);
      if (await un(c.env, "SELECT 1 FROM repertoire_entreprises WHERE nom_normalise = ?", norme)) throw invalide("Cette entreprise est d\xE9j\xE0 dans le r\xE9pertoire.");
      let slug = slugEntreprise(nom);
      if (await un(c.env, "SELECT 1 FROM repertoire_entreprises WHERE slug = ?", slug)) slug = `${slug}-${uid().slice(0, 6)}`;
      const id = uid();
      const t = maintenant();
      const fiche = { secteur: texte(b.secteur, "Le secteur", { max: 120 }), site: url(b.site, "Le site"), ville: texte(b.ville, "La ville", { max: 80 }) };
      await exec(c.env, "INSERT INTO repertoire_entreprises (id, slug, nom, nom_normalise, secteur, site, ville, relation, statut, completude, cree_le, maj_le) VALUES (?,?,?,?,?,?,?,?,'detectee',?,?,?)", id, slug, nom, norme, fiche.secteur, fiche.site, fiche.ville, choix(b.relation, "La relation", RELATIONS_ENTREPRISE, "prospect"), completude2(fiche), t, t);
      await journaliser(c.env, u.id, "repertoire.ajoute", "repertoire", id);
      return { id, slug };
    }
  ],
  // ---------- Demandes de recrutement : espace entreprise ----------
  [
    "GET",
    "/api/recruteur/demandes",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const rows = await tous(c.env, "SELECT * FROM demandes_recrutement WHERE entreprise_id = ? ORDER BY cree_le DESC LIMIT 200", ent.entreprise_id);
      return rows.map((d) => {
        const x = demandePublique(d);
        delete x.notes_internes;
        return x;
      });
    }
  ],
  [
    "POST",
    "/api/recruteur/demandes",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const b = await c.corps();
      const d = lireDemande(b);
      const id = uid();
      const t = maintenant();
      const nb = (await un(c.env, "SELECT COUNT(*) AS n FROM demandes_recrutement"))?.n ?? 0;
      const reference = `DR-${t.slice(0, 4)}-${String(nb + 1).padStart(4, "0")}`;
      const analyse = await analyserDemande(c.env, { ...d });
      await exec(
        c.env,
        `INSERT INTO demandes_recrutement (id, reference, entreprise_id, auteur_id, ${CHAMPS_DEMANDE.join(", ")}, analyse, statut, cree_le, maj_le) VALUES (?,?,?,?,${CHAMPS_DEMANDE.map(() => "?").join(",")},?,?,?,?)`,
        id,
        reference,
        ent.entreprise_id,
        user.id,
        ...CHAMPS_DEMANDE.map((k) => d[k]),
        JSON.stringify(analyse),
        "analysee",
        t,
        t
      );
      await historiqueDemande(c.env, id, user.id, "soumise", `Demande soumise par ${user.nom}`);
      await historiqueDemande(c.env, id, null, "analysee", "Analyse automatique du besoin g\xE9n\xE9r\xE9e : \xE0 valider par l\u2019entreprise.");
      await notifier(c.env, await administrateurs(c.env), "demande", `Nouvelle demande de recrutement : ${d.titre}`, `${ent.nom} \xB7 ${d.nb_postes} poste(s)`, `/admin/demandes/${id}`);
      await journaliser(c.env, user.id, "demande.soumise", "demande", id, { reference });
      return { id, reference };
    }
  ],
  [
    "GET",
    "/api/recruteur/demandes/:id",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const d = await un(c.env, "SELECT * FROM demandes_recrutement WHERE id = ? AND entreprise_id = ?", c.params.id, ent.entreprise_id);
      if (!d) throw introuvable();
      const [historique2, dossiers] = await Promise.all([
        tous(c.env, "SELECT h.action, h.detail, h.cree_le, u.nom AS acteur FROM demandes_historique h LEFT JOIN utilisateurs u ON u.id = h.acteur_id WHERE h.demande_id = ? AND h.visible_entreprise = 1 ORDER BY h.cree_le DESC", d.id),
        tous(c.env, "SELECT id, titre, transmis_le, candidats FROM dossiers WHERE demande_id = ? AND entreprise_id = ? AND statut = 'transmis' ORDER BY transmis_le DESC", d.id, ent.entreprise_id)
      ]);
      const x = demandePublique(d);
      delete x.notes_internes;
      return { demande: x, historique: historique2, dossiers: dossiers.map((o) => ({ ...o, candidats: lireJson(o.candidats, []).length })) };
    }
  ],
  [
    "PUT",
    "/api/recruteur/demandes/:id",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const d0 = await un(c.env, "SELECT * FROM demandes_recrutement WHERE id = ? AND entreprise_id = ?", c.params.id, ent.entreprise_id);
      if (!d0) throw introuvable();
      if (!["soumise", "analysee"].includes(d0.statut)) throw invalide("La demande est d\xE9j\xE0 valid\xE9e : contactez Agence Elite pour la modifier.");
      const d = lireDemande(await c.corps());
      const analyse = await analyserDemande(c.env, d);
      await exec(c.env, `UPDATE demandes_recrutement SET ${CHAMPS_DEMANDE.map((k) => `${k} = ?`).join(", ")}, analyse = ?, statut = 'analysee', maj_le = ? WHERE id = ?`, ...CHAMPS_DEMANDE.map((k) => d[k]), JSON.stringify(analyse), maintenant(), d0.id);
      await historiqueDemande(c.env, d0.id, user.id, "modifiee", "Demande modifi\xE9e, analyse mise \xE0 jour.");
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/recruteur/demandes/:id/valider",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const d = await un(c.env, "SELECT * FROM demandes_recrutement WHERE id = ? AND entreprise_id = ? AND statut IN ('soumise','analysee')", c.params.id, ent.entreprise_id);
      if (!d) throw invalide("Cette demande ne peut plus \xEAtre valid\xE9e.");
      const t = maintenant();
      const mission = d.numero_mission ?? await prochainNumero(c.env, "MR", 3);
      await exec(c.env, "UPDATE demandes_recrutement SET statut = 'validee', validee_le = ?, numero_mission = ?, maj_le = ? WHERE id = ?", t, mission, t, d.id);
      await historiqueDemande(c.env, d.id, user.id, "validee", `Analyse valid\xE9e par l\u2019entreprise : mission ${mission} ouverte, le recrutement peut d\xE9marrer.`);
      await notifier(c.env, await administrateurs(c.env), "demande", `Mission ${mission} : ${d.titre}`, ent.nom, `/admin/demandes/${d.id}`);
      return { ok: true, numero_mission: mission };
    }
  ],
  [
    "POST",
    "/api/recruteur/demandes/:id/annuler",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const d = await un(c.env, "SELECT id, titre FROM demandes_recrutement WHERE id = ? AND entreprise_id = ? AND statut NOT IN ('pourvue','annulee')", c.params.id, ent.entreprise_id);
      if (!d) throw introuvable();
      const t = maintenant();
      await exec(c.env, "UPDATE demandes_recrutement SET statut = 'annulee', cloturee_le = ?, maj_le = ? WHERE id = ?", t, t, d.id);
      await historiqueDemande(c.env, d.id, user.id, "annulee", texte((await c.corps()).motif, "Le motif", { max: 500 }) ?? "Demande annul\xE9e par l\u2019entreprise.");
      await notifier(c.env, await administrateurs(c.env), "demande", `Demande annul\xE9e : ${d.titre}`, ent.nom, `/admin/demandes/${d.id}`);
      return { ok: true };
    }
  ],
  // ---------- Dossiers partagés avec l'entreprise ----------
  [
    "GET",
    "/api/recruteur/dossiers",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const rows = await tous(
        c.env,
        `SELECT d.id, d.titre, d.transmis_le, d.candidats, d.demande_id, dr.reference, (SELECT COUNT(*) FROM dossiers_retours r WHERE r.dossier_id = d.id) AS retours
         FROM dossiers d LEFT JOIN demandes_recrutement dr ON dr.id = d.demande_id WHERE d.entreprise_id = ? AND d.statut = 'transmis' ORDER BY d.transmis_le DESC LIMIT 100`,
        ent.entreprise_id
      );
      return rows.map((d) => ({ ...d, candidats: lireJson(d.candidats, []).length }));
    }
  ],
  [
    "GET",
    "/api/recruteur/dossiers/:id",
    async (c) => {
      const { ent } = await exigerRecruteur(c);
      const d = await un(c.env, "SELECT * FROM dossiers WHERE id = ? AND entreprise_id = ? AND statut = 'transmis'", c.params.id, ent.entreprise_id);
      if (!d) throw introuvable();
      const profils = await contenuDossier(c.env, d);
      const retours = await tous(c.env, "SELECT r.candidat_id, r.decision, r.commentaire, r.cree_le, u.nom AS auteur FROM dossiers_retours r JOIN utilisateurs u ON u.id = r.auteur_id WHERE r.dossier_id = ? ORDER BY r.cree_le DESC", d.id);
      return { dossier: { id: d.id, titre: d.titre, transmis_le: d.transmis_le, anonyme: Boolean(d.anonyme), demande_id: d.demande_id }, profils, retours };
    }
  ],
  [
    "POST",
    "/api/recruteur/dossiers/:id/retours",
    async (c) => {
      const { user, ent } = await exigerRecruteur(c, true);
      const d = await un(c.env, "SELECT * FROM dossiers WHERE id = ? AND entreprise_id = ? AND statut = 'transmis'", c.params.id, ent.entreprise_id);
      if (!d) throw introuvable();
      const b = await c.corps();
      const candidat = String(b.candidat_id ?? "");
      if (!lireJson(d.candidats, []).includes(candidat)) throw invalide("Ce profil ne fait pas partie du dossier.");
      const decision = choix(b.decision, "La d\xE9cision", DECISIONS_RETOUR);
      const commentaire = texte(b.commentaire, "Le commentaire", { max: 2e3, requis: decision === "informations" || decision === "commentaire" });
      const t = maintenant();
      await exec(c.env, "INSERT INTO dossiers_retours (id, dossier_id, candidat_id, auteur_id, decision, commentaire, cree_le) VALUES (?,?,?,?,?,?,?)", uid(), d.id, candidat, user.id, decision, commentaire, t);
      if (d.demande_id) {
        await historiqueDemande(c.env, d.demande_id, user.id, `retour_${decision}`, `${DECISIONS_RETOUR[decision]} (dossier \xAB ${d.titre} \xBB)${commentaire ? ` : ${commentaire}` : ""}`);
        if (decision === "recrute") await exec(c.env, "UPDATE demandes_recrutement SET profils_places = profils_places + 1, maj_le = ? WHERE id = ?", t, d.demande_id);
      }
      await notifier(c.env, await administrateurs(c.env), "retour", `${ent.nom} : ${DECISIONS_RETOUR[decision]}`, d.titre, `/admin/dossiers/${d.id}`);
      await journaliser(c.env, user.id, "dossier.retour", "dossier", d.id, { decision });
      return { ok: true };
    }
  ],
  // ---------- Demandes de recrutement : administration (missions) ----------
  [
    "GET",
    "/api/admin/demandes",
    async (c) => {
      exigerRole(c, "admin");
      const statut = c.url.searchParams.get("statut");
      const rows = await tous(
        c.env,
        `SELECT d.*, e.nom AS entreprise_nom, u.nom AS responsable_nom, (SELECT COUNT(*) FROM dossiers x WHERE x.demande_id = d.id) AS nb_dossiers
         FROM demandes_recrutement d JOIN entreprises e ON e.id = d.entreprise_id LEFT JOIN utilisateurs u ON u.id = d.responsable_id
         ${statut ? "WHERE d.statut = ?" : ""} ORDER BY CASE d.urgence WHEN 'critique' THEN 0 WHEN 'haute' THEN 1 ELSE 2 END, d.maj_le DESC LIMIT 300`,
        ...statut ? [statut] : []
      );
      const stats = await tous(c.env, "SELECT statut, COUNT(*) AS n FROM demandes_recrutement GROUP BY statut");
      return { items: rows.map(demandePublique), stats };
    }
  ],
  [
    "GET",
    "/api/admin/demandes/:id",
    async (c) => {
      exigerRole(c, "admin");
      const d = await un(c.env, "SELECT d.*, e.nom AS entreprise_nom, e.slug AS entreprise_slug FROM demandes_recrutement d JOIN entreprises e ON e.id = d.entreprise_id WHERE d.id = ?", c.params.id);
      if (!d) throw introuvable();
      const [historique2, dossiers, membres, equipe] = await Promise.all([
        tous(c.env, "SELECT h.action, h.detail, h.cree_le, h.visible_entreprise, u.nom AS acteur FROM demandes_historique h LEFT JOIN utilisateurs u ON u.id = h.acteur_id WHERE h.demande_id = ? ORDER BY h.cree_le DESC", d.id),
        tous(c.env, "SELECT id, titre, statut, transmis_le, candidats, (SELECT COUNT(*) FROM dossiers_retours r WHERE r.dossier_id = dossiers.id) AS retours FROM dossiers WHERE demande_id = ? ORDER BY maj_le DESC", d.id),
        tous(c.env, "SELECT u.nom, u.email, m.role FROM entreprise_membres m JOIN utilisateurs u ON u.id = m.utilisateur_id WHERE m.entreprise_id = ?", d.entreprise_id),
        tous(c.env, "SELECT id, nom FROM utilisateurs WHERE role = 'admin' AND statut = 'actif' ORDER BY nom")
      ]);
      return { demande: demandePublique(d), historique: historique2, dossiers: dossiers.map((o) => ({ ...o, candidats: lireJson(o.candidats, []).length })), membres, equipe };
    }
  ],
  [
    "PUT",
    "/api/admin/demandes/:id",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const d = await un(c.env, "SELECT * FROM demandes_recrutement WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const statut = choix(b.statut, "Le statut", STATUTS_DEMANDE, d.statut);
      const t = maintenant();
      const honoraires = b.honoraires === "" || b.honoraires === null || b.honoraires === void 0 ? null : entier(b.honoraires, "Les honoraires", { min: 0, max: 1e10 });
      await exec(
        c.env,
        "UPDATE demandes_recrutement SET statut = ?, responsable_id = ?, honoraires = ?, honoraires_statut = ?, notes_internes = ?, cloturee_le = CASE WHEN ? IN ('pourvue','annulee') THEN COALESCE(cloturee_le, ?) ELSE NULL END, maj_le = ? WHERE id = ?",
        statut,
        b.responsable_id ? String(b.responsable_id) : null,
        honoraires,
        choix(b.honoraires_statut, "Le statut des honoraires", HONORAIRES_STATUTS, d.honoraires_statut),
        texte(b.notes_internes, "Les notes", { max: 6e3 }),
        statut,
        t,
        t,
        d.id
      );
      if (statut !== d.statut) {
        await historiqueDemande(c.env, d.id, u.id, `statut_${statut}`, `Statut : ${STATUTS_DEMANDE[statut]}`);
        await notifier(c.env, await membresEntreprise(c.env, d.entreprise_id), "demande", `Votre demande \xAB ${d.titre} \xBB : ${STATUTS_DEMANDE[statut]}`, void 0, `/recruteur/demandes/${d.id}`);
      }
      await journaliser(c.env, u.id, "demande.modifiee", "demande", d.id, { statut });
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/demandes/:id/analyse",
    async (c) => {
      const u = exigerRole(c, "admin");
      const d = await un(c.env, "SELECT * FROM demandes_recrutement WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const analyse = await analyserDemande(c.env, d);
      await exec(c.env, "UPDATE demandes_recrutement SET analyse = ?, maj_le = ? WHERE id = ?", JSON.stringify(analyse), maintenant(), d.id);
      await historiqueDemande(c.env, d.id, u.id, "analyse_actualisee", "Analyse actualis\xE9e (vivier et offres du march\xE9).", false);
      return analyse;
    }
  ],
  [
    "POST",
    "/api/admin/demandes/:id/note",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const d = await un(c.env, "SELECT id, entreprise_id, titre FROM demandes_recrutement WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const visible = b.visible === true;
      await historiqueDemande(c.env, d.id, u.id, visible ? "message" : "note", texte(b.texte, "Le texte", { requis: true, max: 3e3 }), visible);
      if (visible) await notifier(c.env, await membresEntreprise(c.env, d.entreprise_id), "demande", `Agence Elite : ${d.titre}`, String(b.texte).slice(0, 140), `/recruteur/demandes/${d.id}`);
      return { ok: true };
    }
  ],
  [
    "POST",
    "/api/admin/dossiers/:id/partager",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const d = await un(c.env, "SELECT * FROM dossiers WHERE id = ?", c.params.id);
      if (!d) throw introuvable();
      const ent = await un(c.env, "SELECT id, nom FROM entreprises WHERE id = ?", String(b.entreprise_id ?? ""));
      if (!ent) throw invalide("Choisissez une entreprise inscrite.");
      const demande = b.demande_id ? await un(c.env, "SELECT id FROM demandes_recrutement WHERE id = ? AND entreprise_id = ?", String(b.demande_id), ent.id) : null;
      const t = maintenant();
      const ids = (await candidatsTalentPool(c.env, { ids: lireJson(d.candidats, []) })).map((x) => x.id);
      if (!ids.length) throw invalide("Aucun candidat pr\xE9sentable dans ce dossier.");
      await exec(c.env, "UPDATE dossiers SET statut = 'transmis', entreprise_id = ?, demande_id = ?, destinataire = ?, transmis_le = ?, maj_le = ? WHERE id = ?", ent.id, demande?.id ?? d.demande_id ?? null, ent.nom, t, t, d.id);
      for (const id of ids) await exec(c.env, "INSERT INTO presentations (id, dossier_id, candidat_id, destinataire, nominative, acteur_id, cree_le) VALUES (?,?,?,?,?,?,?)", uid(), d.id, id, ent.nom, d.anonyme ? 0 : 1, u.id, t);
      if (demande) {
        await exec(c.env, "UPDATE demandes_recrutement SET statut = CASE WHEN statut IN ('validee','en_cours','analysee','soumise') THEN 'presentee' ELSE statut END, maj_le = ? WHERE id = ?", t, demande.id);
        await historiqueDemande(c.env, demande.id, u.id, "dossier_partage", `${ids.length} profil(s) pr\xE9sent\xE9(s) : \xAB ${d.titre} \xBB`);
      }
      await notifier(c.env, await membresEntreprise(c.env, ent.id), "dossier", `Agence Elite vous pr\xE9sente ${ids.length} profil(s)`, d.titre, `/recruteur/dossiers/${d.id}`);
      await journaliser(c.env, u.id, "dossier.partage", "dossier", d.id, { entreprise: ent.id, candidats: ids.length });
      return { ok: true };
    }
  ],
  [
    "GET",
    "/api/admin/dossiers/:id/retours",
    async (c) => {
      exigerRole(c, "admin");
      return tous(c.env, "SELECT r.candidat_id, r.decision, r.commentaire, r.cree_le, u.nom AS auteur FROM dossiers_retours r JOIN utilisateurs u ON u.id = r.auteur_id WHERE r.dossier_id = ? ORDER BY r.cree_le DESC", c.params.id);
    }
  ],
  [
    "GET",
    "/api/admin/entreprises-inscrites",
    async (c) => {
      exigerRole(c, "admin");
      return tous(c.env, "SELECT id, nom FROM entreprises WHERE nature != 'plateforme' ORDER BY nom LIMIT 500");
    }
  ],
  // ---------- Candidatures reçues sur les offres repérées : étapes de sourcing ----------
  [
    "PUT",
    "/api/admin/candidatures-externes/:id/etape",
    async (c) => {
      const u = exigerRole(c, "admin");
      const b = await c.corps();
      const ce = await un(c.env, "SELECT ce.*, oe.titre FROM candidatures_externes ce JOIN offres_externes oe ON oe.id = ce.offre_externe_id WHERE ce.id = ?", c.params.id);
      if (!ce) throw introuvable();
      const etape = choix(b.etape, "L\u2019\xE9tape", ETAPES_SOURCING);
      const t = maintenant();
      await exec(c.env, "UPDATE candidatures_externes SET etape = ?, note_interne = COALESCE(?, note_interne), maj_le = ? WHERE id = ?", etape, texte(b.note, "La note", { max: 3e3 }), t, ce.id);
      if (etape !== ce.etape && ["preselectionnee", "presentee", "entretien", "retenue", "non_retenue"].includes(etape))
        await notifier(c.env, [ce.candidat_id], "candidature", `Votre candidature \xAB ${ce.titre} \xBB`, `\xC9tape : ${ETAPES_SOURCING[etape]}`, "/espace/candidatures");
      await journaliser(c.env, u.id, "candidature_externe.etape", "candidature_externe", ce.id, { etape });
      return { ok: true };
    }
  ]
];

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
var ROUTES = compiler([...routesPubliques, ...routesCandidat, ...routesRecruteur, ...routesStudio, ...routesCommunes, ...routesAdmin, ...routesVeille, ...routesTalents, ...routesSourcing]);
var SECURITE = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "strict-transport-security": "max-age=31536000",
  "permissions-policy": "camera=(), microphone=(), geolocation=()"
};
async function traiterApi(req, env) {
  const url2 = new URL(req.url);
  if (url2.pathname === "/api/sante") {
    let base = "ok";
    try {
      await env.DB.prepare("SELECT COUNT(*) AS n FROM utilisateurs").first();
    } catch (e) {
      base = `erreur : ${e.message}`;
    }
    let veille = null;
    try {
      veille = (await env.DB.prepare(
        "SELECT s.id, s.statut, s.derniere_collecte, s.derniere_erreur, c.statut AS dernier_statut, c.nouvelles, c.trouvees, c.erreurs, substr(c.journal, 1, 300) AS journal FROM sources_veille s LEFT JOIN collectes c ON c.id = (SELECT id FROM collectes WHERE source_id = s.id ORDER BY debut DESC LIMIT 1) WHERE s.statut = 'active'"
      ).all()).results;
    } catch {
    }
    return json({ ok: base === "ok", version: env.VERSION ?? "locale", base, date: (/* @__PURE__ */ new Date()).toISOString(), veille });
  }
  const r = trouver(ROUTES, req.method, url2.pathname);
  if (!r) return json({ erreur: "Adresse inconnue." }, 404);
  if (r === "methode") return json({ erreur: "M\xE9thode non autoris\xE9e." }, 405);
  if (req.method !== "GET" && req.headers.get("x-elite") !== "1") return json({ erreur: "Requ\xEAte refus\xE9e." }, 403);
  try {
    let corpsLu;
    const c = {
      env,
      req,
      url: url2,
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
    console.error("Erreur API", req.method, url2.pathname, e);
    return json({ erreur: "Une erreur est survenue. R\xE9essayez dans un instant." }, 500);
  }
}
async function planifie(env) {
  const r = {};
  try {
    r.veille = await tachesPlanifiees(env);
  } catch (e) {
    console.error("Veille planifi\xE9e", e);
    r.veille = { erreur: e.message };
  }
  try {
    r.automatisations = await automatisationsCandidats(env);
  } catch (e) {
    console.error("Automatisations", e);
    r.automatisations = { erreur: e.message };
  }
  return r;
}
var worker_default = {
  async scheduled(_e, env, ctx) {
    ctx.waitUntil(planifie(env));
  },
  async fetch(req, env) {
    const url2 = new URL(req.url);
    const court = /^\/o\/([A-Za-z0-9-]{3,40})\/?$/.exec(url2.pathname);
    if (court) return Response.redirect(`${url2.origin}/offres/${court[1].toUpperCase()}`, 302);
    const res = url2.pathname.startsWith("/api/") ? await traiterApi(req, env) : env.ASSETS ? await env.ASSETS.fetch(req) : new Response("Introuvable", { status: 404 });
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(SECURITE)) if (!h.has(k)) h.set(k, v);
    if (url2.pathname.startsWith("/api/fichiers/")) h.set("x-frame-options", "SAMEORIGIN");
    if (!url2.pathname.startsWith("/api/") && (h.get("content-type") ?? "").includes("text/html")) {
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
  planifie,
  traiterApi
};
