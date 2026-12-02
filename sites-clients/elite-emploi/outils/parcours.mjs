// Parcours complet dans un vrai navigateur (Chromium) sur le serveur local, avec une base neuve.
// Candidat, entreprise, administrateur : inscription, offre, validation, candidature, test, suivi, entretien, évaluation.
// Usage : npm run build && npm run e2e   (CAPTURES=dossier pour enregistrer des captures d'écran)
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pbkdf2Sync } from 'node:crypto'
import { createServer as createNetServer } from 'node:net'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const { DatabaseSync } = require('node:sqlite')

const racine = resolve(import.meta.dirname, '..')
const tmp = mkdtempSync(join(tmpdir(), 'elite-emploi-'))
const base = join(tmp, 'base.sqlite')
const port = await new Promise((ok) => {
  const s = createNetServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port
    s.close(() => ok(p))
  })
})
const URL = `http://127.0.0.1:${port}`
const captures = process.env.CAPTURES ? resolve(process.env.CAPTURES) : null
if (captures) mkdirSync(captures, { recursive: true })

const serveur = spawn(process.execPath, [join(racine, 'outils/serveur-local.mjs')], { env: { ...process.env, PORT: String(port), BASE: base }, stdio: ['ignore', 'pipe', 'inherit'] })
const arreter = () => serveur.kill()
process.on('exit', arreter)
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`${URL}/api/sante`)).ok) break
  } catch {}
  await new Promise((r) => setTimeout(r, 250))
}

// Mot de passe connu pour l'administrateur de départ (base de test uniquement), à changer à la connexion.
const MDP_ADMIN_PROVISOIRE = 'Provisoire2026'
const MDP_ADMIN = 'AdminDemo2026'
const sel = 'sel-de-test-parcours'
const hash = pbkdf2Sync(MDP_ADMIN_PROVISOIRE, sel, 100000, 32, 'sha256').toString('hex')
const db = new DatabaseSync(base)
db.prepare("UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 1 WHERE id = 'admin-initial'").run(hash, sel)
db.close()

const pdf = join(tmp, 'cv-demo.pdf')
writeFileSync(pdf, '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')

const navigateur = await chromium.launch()
const erreurs = []
let etapes = 0
async function nouvellePage(nom, options = {}) {
  const ctx = await navigateur.newContext({ viewport: { width: 1366, height: 860 }, locale: 'fr-FR', timezoneId: 'Africa/Brazzaville', ...options })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => erreurs.push(`[${nom}] ${e.message}\n${(e.stack ?? '').split('\n').slice(0, 4).join('\n')}`))
  page.on('console', (m) => m.type() === 'error' && !/401|404|Failed to load resource/.test(m.text()) && erreurs.push(`[${nom}] console : ${m.text()}`))
  page.setDefaultTimeout(10000)
  return page
}
async function etape(nom, f) {
  process.stdout.write(`• ${nom} … `)
  await f()
  etapes++
  console.log('ok')
}
async function capture(page, nom) {
  if (captures) await page.screenshot({ path: join(captures, `${nom}.png`), fullPage: false })
}
const champ = (page, label) => page.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\*?$`))
const toast = (page, texte) => page.getByText(texte).first().waitFor()

try {
  // ---------- Public ----------
  const visiteur = await nouvellePage('visiteur')
  await etape('Accueil et offres publiques', async () => {
    await visiteur.goto(URL)
    await visiteur.getByRole('heading', { name: /Le bon poste/ }).waitFor()
    await visiteur.getByText('Secrétaire de direction').first().waitFor()
    await capture(visiteur, '01-accueil')
    await visiteur.goto(`${URL}/offres`)
    await visiteur.getByText(/2 offres/).waitFor()
    await visiteur.getByText('Chargé(e) d\'accueil (H/F) – Stage').first().waitFor()
    await visiteur.goto(`${URL}/tests`)
    await visiteur.getByText('Excel : les bases').first().waitFor()
    await visiteur.goto(`${URL}/legal/cgu`)
    await visiteur.getByRole('heading').first().waitFor()
    await visiteur.goto(`${URL}/espace`)
    await visiteur.waitForURL(/connexion/)
  })

  // ---------- Administrateur : première connexion ----------
  const admin = await nouvellePage('admin')
  await etape('Administrateur : connexion et changement du mot de passe provisoire', async () => {
    await admin.goto(`${URL}/connexion`)
    await champ(admin, 'E-mail').fill('direction@agence-elite.fr')
    await champ(admin, 'Mot de passe').fill(MDP_ADMIN_PROVISOIRE)
    await admin.getByRole('button', { name: 'Se connecter' }).click()
    await admin.waitForURL(/\/admin\/compte/)
    await champ(admin, 'Actuel').fill(MDP_ADMIN_PROVISOIRE)
    await champ(admin, 'Nouveau').fill(MDP_ADMIN)
    await champ(admin, 'Confirmation').fill(MDP_ADMIN)
    await admin.getByRole('button', { name: 'Changer le mot de passe' }).click()
    await toast(admin, /Mot de passe (modifié|changé)/)
    await admin.goto(`${URL}/admin`)
    await admin.getByRole('heading', { name: 'Administration' }).waitFor()
    await capture(admin, '02-admin')
  })

  // ---------- Entreprise ----------
  const rec = await nouvellePage('recruteur')
  await etape('Entreprise : inscription', async () => {
    await rec.goto(`${URL}/inscription?type=recruteur`)
    await rec.getByRole('button', { name: 'Je recrute' }).click()
    await champ(rec, 'Nom complet').fill('Démo Recruteuse')
    await champ(rec, 'E-mail').fill('recrutement@demo-industrie.test')
    await champ(rec, 'Mot de passe').fill('Recrute2026')
    await champ(rec, 'Nom de l’entreprise').fill('Démo Industrie SARL')
    await rec.getByRole('checkbox').check()
    await rec.getByRole('button', { name: 'Créer mon compte' }).click()
    await rec.waitForURL(/\/recruteur/)
    await rec.getByText(/en cours de vérification/).waitFor()
  })

  await etape('Entreprise : création et publication d’une offre (part en validation)', async () => {
    await rec.goto(`${URL}/recruteur/offres/nouvelle`)
    await champ(rec, 'Intitulé du poste').fill('Démo Comptable confirmé')
    await champ(rec, 'Ville').fill('Pointe-Noire')
    await champ(rec, 'Présentation du poste').fill('Démo : nous recherchons un comptable confirmé pour tenir la comptabilité générale de la filiale.')
    const comp = rec.getByRole('textbox', { name: 'Ajouter une compétence' })
    for (const c of ['Excel', 'SYSCOHADA', 'Fiscalité']) (await comp.fill(c), await comp.press('Enter'))
    await rec.getByLabel(/Excel : les bases/).check()
    await capture(rec, '03-editeur-offre')
    await rec.getByRole('button', { name: 'Publier' }).click()
    await rec.waitForURL(/\/recruteur\/offres$/)
    await rec.getByRole('cell', { name: 'En validation', exact: true }).waitFor()
  })

  await etape('Administrateur : vérification de l’entreprise et validation de l’offre', async () => {
    await admin.goto(`${URL}/admin/entreprises`)
    await admin.getByRole('row', { name: /Démo Industrie SARL/ }).getByRole('button', { name: 'Vérifier' }).click()
    await toast(admin, /Statut mis à jour/)
    await admin.goto(`${URL}/admin/offres`)
    await admin.getByRole('row', { name: /Démo Comptable confirmé/ }).getByRole('button', { name: 'Publier' }).click()
    await toast(admin, /Décision enregistrée/)
  })

  // ---------- Candidat ----------
  const cand = await nouvellePage('candidat')
  let offreUrl
  await etape('Candidat : inscription et profil complet avec CV', async () => {
    await cand.goto(`${URL}/inscription`)
    await champ(cand, 'Nom complet').fill('Démo Candidat Mavoungou')
    await champ(cand, 'E-mail').fill('candidat@demo.test')
    await champ(cand, 'Mot de passe').fill('Candidat2026')
    await cand.getByRole('checkbox').check()
    await cand.getByRole('button', { name: 'Créer mon compte' }).click()
    await cand.waitForURL(/\/espace/)
    await cand.goto(`${URL}/espace/profil`)
    await champ(cand, 'Titre du profil').fill('Comptable confirmé')
    await champ(cand, 'Résumé').fill('Démo : six ans d’expérience en comptabilité générale et fiscalité au Congo.')
    await champ(cand, 'Ville').fill('Pointe-Noire')
    await champ(cand, 'Pays').selectOption('CG')
    await champ(cand, 'Années d’expérience').fill('6')
    const comp = cand.getByRole('textbox', { name: 'Ajouter une compétence' })
    for (const c of ['Excel', 'SYSCOHADA', 'Fiscalité', 'Sage']) (await comp.fill(c), await comp.press('Enter'))
    await cand.getByRole('button', { name: 'Enregistrer', exact: true }).first().click()
    await toast(cand, 'Profil enregistré.')
    await cand.getByRole('button', { name: 'Ajouter une expérience' }).click()
    await cand.getByPlaceholder('Poste *').fill('Comptable')
    await cand.getByPlaceholder('Entreprise').fill('Démo Services')
    await cand.getByRole('button', { name: 'Enregistrer le parcours' }).first().click()
    await toast(cand, 'Parcours enregistré.')
    await cand.locator('input[type=file]').setInputFiles(pdf)
    await toast(cand, 'CV enregistré.')
    await cand.getByText('cv-demo.pdf').waitFor()
    await capture(cand, '04-profil')
  })

  await etape('Candidat : candidature à l’offre et test demandé', async () => {
    await cand.goto(`${URL}/offres?q=Comptable`)
    await cand.getByRole('link', { name: /Démo Comptable confirmé/ }).first().click()
    offreUrl = cand.url()
    await cand.getByRole('button', { name: 'Postuler à cette offre' }).first().click()
    await cand.getByPlaceholder(/Présentez en quelques lignes/).fill('Démo : très motivé par ce poste.')
    await cand.getByRole('button', { name: 'Envoyer ma candidature' }).click()
    await cand.getByText(/Vous avez postulé/).first().waitFor()
    await cand.goto(`${URL}/espace/tests`)
    await cand.getByText('Excel : les bases').first().waitFor()
    await cand.getByRole('button', { name: 'Commencer le test' }).first().click()
    await cand.getByRole('button', { name: 'Commencer', exact: true }).click()
    await cand.waitForURL(/passage/)
    await capture(cand, '05-passage-test')
    for (let i = 0; i < 30; i++) {
      await cand.locator('main .carte button:has(span)').first().click()
      const suivante = cand.getByRole('button', { name: 'Suivante' })
      if (await suivante.isVisible()) await suivante.click()
      else break
    }
    await cand.getByRole('button', { name: 'Terminer le test' }).click()
    await cand.getByRole('button', { name: 'Terminer', exact: true }).last().click()
    await cand.getByText(/ %$/).first().waitFor()
    await capture(cand, '06-resultat-test')
    await cand.getByRole('button', { name: 'Retour à mes tests' }).click()
  })

  let ficheUrl
  await etape('Entreprise : suivi, fiche candidat, note, entretien', async () => {
    await rec.goto(`${URL}/recruteur/candidatures`)
    await rec.getByText('Démo Candidat Mavoungou').first().waitFor()
    await capture(rec, '07-pipeline')
    await rec.getByText('Démo Candidat Mavoungou').first().click()
    await rec.waitForURL(/\/recruteur\/candidatures\/.+/)
    ficheUrl = rec.url()
    await rec.getByText('Score d’adéquation').waitFor()
    await rec.getByPlaceholder('Ajouter une note…').fill('Démo : profil solide, à rencontrer.')
    await rec.getByRole('button', { name: 'Ajouter', exact: true }).click()
    await toast(rec, 'Note ajoutée.')
    await rec.getByRole('button', { name: 'Entretien', exact: true }).click()
    await rec.getByRole('button', { name: 'Envoyer l’invitation' }).click()
    await toast(rec, /Entretien planifié/)
    await capture(rec, '08-fiche-candidat')
    await rec.getByRole('tab', { name: /Tests/ }).or(rec.getByRole('button', { name: /^Tests/ })).first().click()
    await rec.getByText(/% \(seuil/).waitFor()
  })

  await etape('Candidat : suivi, confirmation de l’entretien, message', async () => {
    await cand.goto(`${URL}/espace/entretiens`)
    await cand.getByRole('button', { name: 'Confirmer ma présence' }).click()
    await toast(cand, 'Présence confirmée.')
    await cand.goto(`${URL}/espace/candidatures`)
    await cand.getByText('Démo Comptable confirmé').first().click()
    await cand.getByText(/Entretien/).first().waitFor()
    await capture(cand, '09-ma-candidature')
  })

  await etape('Entreprise : évaluation, message et embauche', async () => {
    await rec.goto(ficheUrl)
    await rec.getByRole('button', { name: /^Évaluations/ }).first().click()
    await rec.getByRole('button', { name: 'Évaluer', exact: true }).first().click()
    for (const n of await rec.getByRole('button', { name: '4 sur 5' }).all()) await n.click()
    await rec.getByRole('button', { name: 'Enregistrer', exact: true }).click()
    await toast(rec, 'Évaluation enregistrée.')
    await rec.getByRole('button', { name: 'Changer l’étape' }).click()
    await rec.getByRole('button', { name: /^Embauchés/ }).click()
    await rec.getByRole('button', { name: 'Valider' }).click()
    await toast(rec, /Étape mise à jour/)
    await rec.goto(`${URL}/recruteur`)
    await rec.getByText('Performance des offres').waitFor()
    await capture(rec, '10-tableau-recruteur')
  })

  await etape('Candidat : notification et statut « Retenue »', async () => {
    await cand.goto(`${URL}/espace/notifications`)
    await cand.getByText(/Retenue/).first().waitFor()
  })

  await etape('Studio : création et publication d’un test d’entreprise', async () => {
    await rec.goto(`${URL}/recruteur/studio`)
    await rec.getByRole('button', { name: 'Nouveau test' }).click()
    await champ(rec, 'Titre').fill('Démo Comptabilité OHADA')
    await rec.getByRole('button', { name: 'Créer et ajouter les questions' }).click()
    await rec.waitForURL(/\/recruteur\/studio\/.+/)
    await rec.getByRole('button', { name: 'Ajouter une question' }).click()
    await rec.getByPlaceholder('Énoncé de la question').fill('Démo : quel plan comptable s’applique au Congo ?')
    await rec.getByPlaceholder('Réponse A').fill('SYSCOHADA')
    await rec.getByPlaceholder('Réponse B').fill('PCG français')
    await rec.getByPlaceholder('Réponse C').fill('IFRS uniquement')
    await rec.getByTitle('Bonne réponse').first().click()
    await rec.getByRole('button', { name: 'Publier' }).click()
    await toast(rec, /Test publié/)
    await capture(rec, '11-studio')
  })

  await etape('Talents : recherche et favori', async () => {
    await rec.goto(`${URL}/recruteur/talents?q=SYSCOHADA`)
    await rec.getByText('Démo Candidat Mavoungou').first().waitFor()
    await rec.getByRole('button', { name: 'Favori' }).first().click()
  })

  await etape('Sécurité : un candidat ne voit pas l’espace entreprise ni l’administration', async () => {
    await cand.goto(`${URL}/recruteur`)
    await cand.waitForURL(/\/espace/)
    const r = await cand.evaluate(async () => (await fetch('/api/admin/utilisateurs')).status)
    if (r !== 403 && r !== 404) throw new Error(`Accès admin non bloqué : ${r}`)
    const csrf = await cand.evaluate(async () => (await fetch('/api/auth/deconnexion', { method: 'POST' })).status)
    if (csrf !== 403) throw new Error(`Protection CSRF absente : ${csrf}`)
  })

  await etape('Veille : ajout d’une offre externe, flyer et publication', async () => {
    await admin.goto(`${URL}/admin/veille`)
    await admin.getByRole('button', { name: 'Ajouter une offre' }).click()
    await champ(admin, 'Lien de l’annonce d’origine').fill('https://exemple.test/demo/annonce-42')
    await champ(admin, 'Poste').fill('Démo Soudeur tuyauteur')
    await champ(admin, 'Entreprise').fill('Démo Offshore Services')
    await champ(admin, 'Ville').fill('Pointe-Noire')
    await admin.getByRole('button', { name: 'Ajouter', exact: true }).click()
    await admin.getByRole('button', { name: 'Flyer et réseaux' }).click()
    await admin.waitForFunction(() => {
      const c = document.querySelector('canvas')
      return c && c.width === 1080 && c.height === 1080
    })
    await admin.getByRole('button', { name: 'Enregistrer avec l’offre' }).click()
    await admin.getByText(/Flyer enregistré/).waitFor()
    await capture(admin, '13-flyer')
    await admin.getByRole('button', { name: 'Fiche' }).click()
    await admin.getByRole('button', { name: 'Publier sur Elite Emploi' }).click()
    await admin.getByText(/Offre : publiée/).waitFor()
  })

  await etape('Candidat : offre sélectionnée, candidature sur Elite Emploi et accord Talent Pool', async () => {
    await cand.goto(`${URL}/offres?q=Soudeur`)
    await cand.getByText('Plus d’offres d’emploi au Congo').waitFor()
    await cand.getByRole('link', { name: /Démo Soudeur tuyauteur/ }).click()
    await cand.getByRole('button', { name: /Postuler avec Elite Emploi/ }).waitFor()
    // Aucune mention de source ni lien vers un autre site.
    const texte = await cand.locator('main').innerText()
    if (/offre externe|annonce d.origine|repérée|site d.origine/i.test(texte)) throw new Error('La fiche mentionne encore une source externe')
    if (await cand.locator('main a[href^="http"]').count()) throw new Error('La fiche contient un lien vers un autre site')
    await cand.goto(`${URL}/espace/profil`)
    const accord = cand.getByRole('checkbox', { name: /J'accepte qu'Elite Emploi utilise mon profil/ })
    if (await accord.isChecked()) throw new Error('L’accord Talent Pool ne doit pas être coché par défaut')
    await accord.check()
    await cand.getByText('Accord enregistré.').waitFor()
  })

  await etape('Administration : Talent Pool, Elite Match et dossier anonyme', async () => {
    await admin.goto(`${URL}/admin/talents`)
    await admin.getByText('Démo Candidat Mavoungou').first().waitFor()
    await admin.goto(`${URL}/admin/match`)
    await champ(admin, 'Offre').selectOption({ label: 'Démo Soudeur tuyauteur · Démo Offshore Services' })
    await admin.getByText('/100').first().waitFor()
    await admin.getByRole('checkbox').first().check()
    await admin.getByRole('button', { name: /Créer un dossier/ }).click()
    await admin.getByRole('button', { name: 'Créer le dossier' }).click()
    await admin.getByText('Candidat C-01').waitFor()
    if (await admin.getByText('Démo Candidat Mavoungou').count()) throw new Error('Le dossier anonyme affiche le nom du candidat')
    await capture(admin, '14-dossier')
  })

  await etape('Mobile : accueil et offre lisibles sur téléphone', async () => {
    const mobile = await nouvellePage('mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await mobile.goto(offreUrl)
    await mobile.getByRole('heading', { name: 'Démo Comptable confirmé' }).waitFor()
    const largeur = await mobile.evaluate(() => document.documentElement.scrollWidth)
    if (largeur > 392) throw new Error(`Défilement horizontal sur mobile (${largeur}px)`)
    await capture(mobile, '12-mobile-offre')
  })

  if (erreurs.length) throw new Error(`Erreurs dans la page :\n${erreurs.join('\n')}`)
  console.log(`\nParcours complet réussi : ${etapes} étapes.`)
} catch (e) {
  console.error('\nÉCHEC :', e.message)
  if (erreurs.length) console.error(erreurs.join('\n'))
  for (const p of navigateur.contexts().flatMap((c) => c.pages())) {
    try {
      await p.screenshot({ path: join(tmp, `echec-${Date.now()}.png`) })
    } catch {}
  }
  console.error(`Captures d'échec : ${tmp}`)
  process.exitCode = 1
} finally {
  await navigateur.close()
  arreter()
}
