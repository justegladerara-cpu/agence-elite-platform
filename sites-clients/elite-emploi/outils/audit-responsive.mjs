// Audit responsive : toutes les pages (public, candidat, entreprise, administration) sur 10 largeurs d'écran.
// Détecte le défilement horizontal et les éléments qui sortent de l'écran. Base neuve, comptes fictifs « Démo ».
// Usage : npm run build && node outils/audit-responsive.mjs   (CAPTURES=dossier pour les captures, LARGEURS=320,768)
// Code de sortie 1 si une page déborde.
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pbkdf2Sync } from 'node:crypto'
import { createServer as createNetServer } from 'node:net'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const { DatabaseSync } = require('node:sqlite')

const racine = resolve(import.meta.dirname, '..')
const tmp = mkdtempSync(join(tmpdir(), 'elite-emploi-audit-'))
const base = join(tmp, 'base.sqlite')
const port = await new Promise((ok) => {
  const s = createNetServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port
    s.close(() => ok(p))
  })
})
const URL = `http://127.0.0.1:${port}`
const LARGEURS = (process.env.LARGEURS ?? '320,360,375,390,430,768,1024,1280,1440,1920').split(',').map(Number)
const captures = process.env.CAPTURES ? resolve(process.env.CAPTURES) : null
if (captures) mkdirSync(captures, { recursive: true })

const serveur = spawn(process.execPath, [join(racine, 'outils/serveur-local.mjs')], { env: { ...process.env, PORT: String(port), BASE: base }, stdio: ['ignore', 'ignore', 'inherit'] })
process.on('exit', () => serveur.kill())
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`${URL}/api/sante`)).ok) break
  } catch {}
  await new Promise((r) => setTimeout(r, 250))
}

const MDP_ADMIN = 'AdminDemo2026'
const sel = 'sel-audit'
const db = new DatabaseSync(base)
db.prepare("UPDATE utilisateurs SET hash = ?, sel = ?, mdp_a_changer = 0 WHERE id = 'admin-initial'").run(pbkdf2Sync(MDP_ADMIN, sel, 100000, 32, 'sha256').toString('hex'), sel)
db.close()

async function api(chemin, corps, cookie) {
  const r = await fetch(URL + chemin, {
    method: corps ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', 'x-elite': '1', ...(cookie ? { cookie } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  })
  const c = r.headers.get('set-cookie')
  return { data: await r.json().catch(() => null), cookie: c ? c.split(';')[0] : cookie }
}
const comptes = {
  candidat: (await api('/api/auth/inscription', { role: 'candidat', nom: 'Démo Candidate Audit', email: 'audit-candidat@demo.test', motDePasse: 'Candidat2026', accepteConditions: true })).cookie,
  recruteur: (await api('/api/auth/inscription', { role: 'recruteur', nom: 'Démo Recruteur Audit', email: 'audit-recruteur@demo.test', motDePasse: 'Recrute2026', accepteConditions: true, entreprise: { nom: 'Démo Audit SARL' } })).cookie,
  admin: (await api('/api/auth/connexion', { email: 'direction@agence-elite.fr', motDePasse: MDP_ADMIN })).cookie,
}
const offres = (await api('/api/offres')).data
const offre = (offres?.items ?? [])[0]
// Données de démonstration pour les écrans de veille, Talent Pool et dossiers (fictives, préfixe « Démo »).
const ext = (await api('/api/admin/offres-externes', { url_origine: 'https://exemple.test/demo/offre-1', titre: 'Démo Technicien de maintenance industrielle', entreprise: 'Démo Industrie Congo', ville: 'Pointe-Noire', pays: 'CG', contrat: 'CDI', resume: 'Démo : maintenance préventive et corrective des équipements de production, lecture de plans, respect des règles HSE.', competences: ['Maintenance', 'Électricité', 'HSE'], date_limite: '2027-01-31', mode_candidature: 'elite' }, comptes.admin)).data
if (ext?.id) await api(`/api/admin/offres-externes/${ext.id}/statut`, { statut: 'publiee' }, comptes.admin)
await api('/api/candidat/consentement', { accorde: true }, comptes.candidat)
const talents = (await api('/api/admin/talents', undefined, comptes.admin)).data
const dossier = talents?.items?.[0] ? (await api('/api/admin/dossiers', { titre: 'Démo dossier', candidats: [talents.items[0].id], offre_externe_id: ext?.id }, comptes.admin)).data : null
// Sourcing : demande de recrutement de l'entreprise, dossier partagé, répertoire construit à partir de l'offre repérée.
const demande = (await api('/api/recruteur/demandes', { titre: 'Démo Technicien de maintenance', nb_postes: 2, ville: 'Pointe-Noire', missions: 'Démo : maintenance préventive, respect des règles HSE.', competences_obligatoires: ['Maintenance'], experience_min: 3, urgence: 'haute' }, comptes.recruteur)).data
const entrepriseAudit = (await api('/api/recruteur/entreprise', undefined, comptes.recruteur)).data?.entreprise
if (dossier?.id && entrepriseAudit?.id) await api(`/api/admin/dossiers/${dossier.id}/partager`, { entreprise_id: entrepriseAudit.id, demande_id: demande?.id }, comptes.admin)
const fiche = (await api('/api/admin/repertoire', undefined, comptes.admin)).data?.items?.[0]

const PAGES = {
  visiteur: ['/', '/offres', offre ? `/offres/${offre.id}` : null, '/entreprises', '/recruter', '/tests', '/connexion', '/inscription', '/inscription?type=recruteur', '/legal/cgu', '/legal/veille', ext?.id ? `/offres/externe/${ext.id}` : null, '/repertoire', fiche?.slug ? `/repertoire/${fiche.slug}` : null, '/page-inexistante'],
  candidat: ['/espace', '/espace/profil', '/espace/candidatures', '/espace/tests', '/espace/entretiens', '/espace/messages', '/espace/favoris', '/espace/alertes', '/espace/notifications', '/espace/compte'],
  recruteur: ['/recruteur', '/recruteur/offres', '/recruteur/offres/nouvelle', '/recruteur/candidatures', '/recruteur/entretiens', '/recruteur/studio', '/recruteur/talents', '/recruteur/entreprise', '/recruteur/messages', '/recruteur/compte', '/recruteur/demandes', '/recruteur/demandes/nouvelle', demande?.id ? `/recruteur/demandes/${demande.id}` : null, '/recruteur/dossiers', dossier?.id ? `/recruteur/dossiers/${dossier.id}` : null],
  admin: ['/admin', '/admin/utilisateurs', '/admin/entreprises', '/admin/offres', '/admin/journal', '/admin/parametres', '/admin/veille', '/admin/veille?onglet=sources', '/admin/veille?onglet=collectes', '/admin/veille?onglet=candidatures', '/admin/talents', ext?.id ? `/admin/match?externe=${ext.id}` : '/admin/match', '/admin/dossiers', dossier?.id ? `/admin/dossiers/${dossier.id}` : null, '/admin/demandes', demande?.id ? `/admin/demandes/${demande.id}` : null, '/admin/repertoire', ...(process.env.PAGES_ADMIN ?? '').split(',').filter(Boolean)],
}

const navigateur = await chromium.launch()
const problemes = []
const erreurs = []
let controles = 0
for (const [role, pages] of Object.entries(PAGES)) {
  for (const largeur of LARGEURS) {
    const ctx = await navigateur.newContext({ viewport: { width: largeur, height: largeur < 768 ? 780 : 900 }, locale: 'fr-FR', reducedMotion: 'reduce' })
    if (comptes[role]) {
      const [nom, valeur] = comptes[role].split('=')
      await ctx.addCookies([{ name: nom, value: valeur, url: URL }])
    }
    const page = await ctx.newPage()
    page.on('pageerror', (e) => erreurs.push(`[${role} ${largeur}] ${e.message}`))
    for (const chemin of pages.filter(Boolean)) {
      await page.goto(URL + chemin, { waitUntil: 'networkidle' })
      await page.waitForTimeout(150)
      const r = await page.evaluate(() => {
        const l = document.documentElement.clientWidth
        const hors = []
        for (const el of document.querySelectorAll('body *')) {
          const s = getComputedStyle(el)
          if (s.position === 'fixed' && s.visibility === 'hidden') continue
          let p = el.parentElement
          let cache = false
          while (p) {
            const ps = getComputedStyle(p)
            if (/(auto|scroll|hidden|clip)/.test(ps.overflowX) && p !== document.body && p !== document.documentElement) {
              cache = true
              break
            }
            p = p.parentElement
          }
          if (cache) continue
          const b = el.getBoundingClientRect()
          if (b.width && (b.right > l + 1 || b.left < -1)) {
            const id = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className?.baseVal ?? el.className).split(' ').slice(0, 4).join('.')
            hors.push(`${id} [${Math.round(b.left)}→${Math.round(b.right)}] « ${(el.textContent ?? '').trim().slice(0, 40)} »`)
          }
        }
        return { defile: document.documentElement.scrollWidth > l + 1, largeurDoc: document.documentElement.scrollWidth, hors: hors.slice(0, 6) }
      })
      controles++
      if (r.defile || r.hors.length) problemes.push({ role, largeur, chemin, ...r })
      if (captures && [320, 390, 768, 1440].includes(largeur)) await page.screenshot({ path: join(captures, `${role}-${largeur}-${chemin.replace(/[^a-z0-9]+/gi, '_')}.png`), fullPage: true })
    }
    await ctx.close()
  }
}
await navigateur.close()
console.log(`${controles} contrôles (${Object.values(PAGES).flat().filter(Boolean).length} pages × ${LARGEURS.length} largeurs).`)
for (const p of problemes) console.log(`✗ ${p.role} ${p.largeur}px ${p.chemin} : document ${p.largeurDoc}px${p.defile ? ' (défilement horizontal)' : ''}\n    ${p.hors.join('\n    ')}`)
for (const e of [...new Set(erreurs)]) console.log(`Erreur JS : ${e}`)
console.log(problemes.length || erreurs.length ? `${problemes.length} débordement(s), ${new Set(erreurs).size} erreur(s).` : 'Aucun débordement, aucune erreur.')
process.exit(problemes.length || erreurs.length ? 1 : 0)
