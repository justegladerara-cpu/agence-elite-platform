// Messagerie liée aux candidatures, notifications et fichiers (CV, logos).
import { adhesion, candidatureAccessible, membresEntreprise } from './metier'
import { envoyerMessage } from './routes-recruteur'
import { Ctx, ErreurHttp, exec, exigerConnexion, introuvable, invalide, json, maintenant, notifier, texte, tous, uid, un } from './noyau'
import type { Route } from './routeur'

const TYPES: Record<string, Record<string, string>> = {
  cv: {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  },
  logo: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' },
  flyer: { 'image/png': 'png', 'image/jpeg': 'jpg' },
}
const TAILLE_MAX = 5 * 1024 * 1024

async function peutLireFichier(c: Ctx, f: any) {
  // Logos et flyers d'offres sont faits pour être partagés publiquement.
  if (f.nature === 'logo' || f.nature === 'flyer') return true
  const u = c.user
  if (!u) return false
  if (u.id === f.proprietaire_id || u.role === 'admin') return true
  if (u.role !== 'recruteur') return false
  const ent = await adhesion(c.env, u.id)
  if (!ent) return false
  const postule = await un(c.env, 'SELECT 1 FROM candidatures ca JOIN offres o ON o.id = ca.offre_id WHERE ca.candidat_id = ? AND o.entreprise_id = ?', f.proprietaire_id, ent.entreprise_id)
  if (postule) return true
  const visible = await un(c.env, "SELECT 1 FROM profils_candidats WHERE utilisateur_id = ? AND visibilite = 'recruteurs' AND cv_fichier_id = ?", f.proprietaire_id, f.id)
  return Boolean(visible)
}

export const routesCommunes: Route[] = [
  // ---------- Fichiers ----------
  [
    'POST',
    '/api/fichiers',
    async (c) => {
      const u = exigerConnexion(c)
      const nature = c.url.searchParams.get('nature') ?? 'cv'
      if (!TYPES[nature]) throw invalide('Type de fichier inconnu.')
      if (nature === 'cv' && u.role !== 'candidat') throw invalide('Seuls les candidats déposent un CV.')
      if (nature === 'flyer' && u.role === 'candidat') throw invalide('Réservé aux recruteurs et à l’administration.')
      const type = (c.req.headers.get('content-type') ?? '').split(';')[0].trim()
      if (!TYPES[nature][type]) throw invalide(nature === 'cv' ? 'Format refusé : envoyez un PDF ou un document Word.' : 'Format refusé : PNG, JPEG ou WebP.')
      const donnees = await c.req.arrayBuffer()
      if (donnees.byteLength === 0) throw invalide('Le fichier est vide.')
      if (donnees.byteLength > TAILLE_MAX) throw invalide('Le fichier dépasse 5 Mo.')
      const tete = new Uint8Array(donnees.slice(0, 8))
      const signature = [...tete.slice(0, 4)].map((x) => x.toString(16).padStart(2, '0')).join('')
      const attendu: Record<string, string[]> = { pdf: ['25504446'], docx: ['504b0304'], doc: ['d0cf11e0'], png: ['89504e47'], jpg: ['ffd8ffe0', 'ffd8ffe1', 'ffd8ffdb', 'ffd8ffee', 'ffd8ffe2'], webp: ['52494646'] }
      if (!attendu[TYPES[nature][type]].some((s) => signature === s)) throw invalide("Le contenu du fichier ne correspond pas à son format.")
      const nom = decodeURIComponent(c.req.headers.get('x-nom-fichier') ?? `fichier.${TYPES[nature][type]}`).replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 120) || 'fichier'
      const id = uid()
      await c.env.FICHIERS.put(`f/${id}`, donnees, { metadata: { type, nom } })
      await exec(c.env, 'INSERT INTO fichiers (id, proprietaire_id, nature, nom, type, taille, cree_le) VALUES (?,?,?,?,?,?,?)', id, u.id, nature, nom, type, donnees.byteLength, maintenant())
      if (nature === 'cv') {
        const ancien = await un<any>(c.env, 'SELECT cv_fichier_id FROM profils_candidats WHERE utilisateur_id = ?', u.id)
        await exec(c.env, 'UPDATE profils_candidats SET cv_fichier_id = ?, maj_le = ? WHERE utilisateur_id = ?', id, maintenant(), u.id)
        // L'ancien CV reste lisible tant qu'une candidature l'utilise.
        if (ancien?.cv_fichier_id && !(await un(c.env, 'SELECT 1 FROM candidatures WHERE cv_fichier_id = ?', ancien.cv_fichier_id))) {
          await c.env.FICHIERS.delete(`f/${ancien.cv_fichier_id}`)
          await exec(c.env, 'DELETE FROM fichiers WHERE id = ?', ancien.cv_fichier_id)
        }
      }
      return { id, nom, taille: donnees.byteLength }
    },
  ],
  [
    'GET',
    '/api/fichiers/:id',
    async (c) => {
      const f = await un<any>(c.env, 'SELECT * FROM fichiers WHERE id = ?', c.params.id)
      if (!f || !(await peutLireFichier(c, f))) throw introuvable('Fichier introuvable.')
      const donnees = await c.env.FICHIERS.get(`f/${f.id}`, 'arrayBuffer')
      if (!donnees) throw introuvable('Fichier introuvable.')
      const telecharger = c.url.searchParams.has('telecharger')
      return new Response(donnees, {
        headers: {
          'content-type': f.type,
          'content-disposition': `${telecharger ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(f.nom)}`,
          'cache-control': f.nature === 'logo' || f.nature === 'flyer' ? 'public, max-age=86400' : 'private, no-store',
          'x-content-type-options': 'nosniff',
        },
      })
    },
  ],

  // ---------- Notifications ----------
  [
    'GET',
    '/api/notifications',
    async (c) => {
      const u = exigerConnexion(c)
      return tous(c.env, 'SELECT id, type, titre, texte, lien, lue, cree_le FROM notifications WHERE utilisateur_id = ? ORDER BY cree_le DESC LIMIT 100', u.id)
    },
  ],
  [
    'POST',
    '/api/notifications/lues',
    async (c) => {
      const u = exigerConnexion(c)
      const b = await c.corps()
      if (b.id) await exec(c.env, 'UPDATE notifications SET lue = 1 WHERE id = ? AND utilisateur_id = ?', String(b.id), u.id)
      else await exec(c.env, 'UPDATE notifications SET lue = 1 WHERE utilisateur_id = ?', u.id)
      return { ok: true }
    },
  ],

  // ---------- Messagerie ----------
  [
    'GET',
    '/api/conversations',
    async (c) => {
      const u = exigerConnexion(c)
      if (u.role === 'candidat') {
        return tous(
          c.env,
          `SELECT ca.id AS candidature_id, o.titre AS offre, CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS interlocuteur, cv.maj_le,
                  (SELECT texte FROM messages m WHERE m.conversation_id = cv.id ORDER BY m.cree_le DESC LIMIT 1) AS dernier,
                  (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.auteur_id <> ? AND (cv.lu_candidat IS NULL OR m.cree_le > cv.lu_candidat)) AS non_lus
           FROM conversations cv JOIN candidatures ca ON ca.id = cv.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN entreprises e ON e.id = o.entreprise_id
           WHERE ca.candidat_id = ? ORDER BY cv.maj_le DESC`,
          u.id,
          u.id,
        )
      }
      const ent = await adhesion(c.env, u.id)
      if (!ent) return []
      return tous(
        c.env,
        `SELECT ca.id AS candidature_id, o.titre AS offre, uc.nom AS interlocuteur, cv.maj_le,
                (SELECT texte FROM messages m WHERE m.conversation_id = cv.id ORDER BY m.cree_le DESC LIMIT 1) AS dernier,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.auteur_id = ca.candidat_id AND (cv.lu_entreprise IS NULL OR m.cree_le > cv.lu_entreprise)) AS non_lus
         FROM conversations cv JOIN candidatures ca ON ca.id = cv.candidature_id JOIN offres o ON o.id = ca.offre_id JOIN utilisateurs uc ON uc.id = ca.candidat_id
         WHERE o.entreprise_id = ? ORDER BY cv.maj_le DESC`,
        ent.entreprise_id,
      )
    },
  ],
  [
    'GET',
    '/api/conversations/:id',
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id)
      const cv = await un<any>(c.env, 'SELECT id FROM conversations WHERE candidature_id = ?', acces.cand.id)
      const messages = cv
        ? await tous(
            c.env,
            `SELECT m.id, m.texte, m.cree_le, m.auteur_id, (m.auteur_id = ?) AS moi,
                    CASE WHEN m.auteur_id = ? THEN u.nom ELSE u.nom END AS auteur
             FROM messages m JOIN utilisateurs u ON u.id = m.auteur_id WHERE m.conversation_id = ? ORDER BY m.cree_le`,
            acces.user.id,
            acces.cand.candidat_id,
            cv.id,
          )
        : []
      if (cv) await exec(c.env, `UPDATE conversations SET ${acces.cote === 'candidat' ? 'lu_candidat' : 'lu_entreprise'} = ? WHERE id = ?`, maintenant(), cv.id)
      const autre =
        acces.cote === 'candidat'
          ? await un<any>(c.env, "SELECT CASE WHEN o.confidentielle = 1 THEN 'Entreprise confidentielle' ELSE e.nom END AS nom FROM offres o JOIN entreprises e ON e.id = o.entreprise_id WHERE o.id = ?", acces.cand.offre_id)
          : await un<any>(c.env, 'SELECT nom FROM utilisateurs WHERE id = ?', acces.cand.candidat_id)
      return { candidatureId: acces.cand.id, offre: acces.cand.offre_titre, interlocuteur: autre?.nom, cote: acces.cote, messages }
    },
  ],
  [
    'POST',
    '/api/conversations/:id/messages',
    async (c) => {
      const acces = await candidatureAccessible(c, c.params.id)
      if (acces.cote === 'entreprise' && acces.roleMembre === 'lecteur') throw new ErreurHttp(403, 'Votre rôle permet seulement la consultation.')
      if (acces.cote === 'candidat' && acces.cand.etape === 'retiree') throw invalide('Cette candidature est retirée.')
      const b = await c.corps()
      const t = texte(b.texte, 'Le message', { requis: true, max: 4000 })!
      await envoyerMessage(c, acces.cand.id, acces.user.id, t)
      if (acces.cote === 'candidat') await notifier(c.env, await membresEntreprise(c.env, acces.cand.entreprise_id), 'message', `Message de ${acces.user.nom}`, t.slice(0, 120), `/recruteur/messages/${acces.cand.id}`)
      else await notifier(c.env, [acces.cand.candidat_id], 'message', `Nouveau message : ${acces.cand.offre_titre}`, t.slice(0, 120), `/espace/messages/${acces.cand.id}`)
      return json({ ok: true, id: uid() }, 201)
    },
  ],
]
