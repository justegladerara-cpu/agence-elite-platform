// Supports de diffusion d'une offre : flyers (4 formats, QR code vers l'offre) dessinés dans le navigateur,
// enregistrés avec l'offre, et textes pour Facebook, Instagram, LinkedIn et WhatsApp, modifiables avant publication.
// Aucune publication automatique : l'équipe télécharge l'image et copie le texte sur ses propres comptes.
import { useEffect, useMemo, useRef, useState } from 'react'
import qrcode from 'qrcode-generator'
import { Copy, Download, ImageIcon, RefreshCw, Save } from 'lucide-react'
import { api, useDonnees } from '../api'
import { dateCourte } from '../format'
import { useSession } from '../session'
import { Badge, Bouton, Carte, Onglets, Zone } from './ui'

export interface OffreSupport {
  id: string
  titre: string
  entreprise?: string | null
  ville?: string | null
  pays?: string | null
  contrat?: string | null
  competences?: string[]
  date_limite?: string | null
  resume?: string | null
  externe?: boolean
  source_nom?: string | null
}

export const FORMATS = {
  carre: { nom: 'Carré 1080×1080', l: 1080, h: 1080 },
  portrait: { nom: 'Portrait 1080×1350', l: 1080, h: 1350 },
  story: { nom: 'Story 1080×1920', l: 1080, h: 1920 },
  linkedin: { nom: 'LinkedIn 1200×627', l: 1200, h: 627 },
} as const
type Format = keyof typeof FORMATS

const MARINE = '#0f1f3a'
const ACCENT = '#c01e33'
const POLICE = 'Inter, "Segoe UI", system-ui, sans-serif'

const lienOffre = (o: OffreSupport) => `${location.origin}/offres/${o.externe ? 'externe/' : ''}${o.id}`

function lignes(ctx: CanvasRenderingContext2D, texte: string, largeur: number, max: number) {
  const mots = texte.split(/\s+/)
  const res: string[] = []
  let l = ''
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m
    if (ctx.measureText(essai).width > largeur && l) {
      res.push(l)
      l = m
    } else l = essai
  }
  if (l) res.push(l)
  if (res.length > max) {
    res.length = max
    res[max - 1] = res[max - 1].replace(/\s*\S*$/, '') + '…'
  }
  return res
}

function chargerImage(src: string) {
  return new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = () => ok(null)
    i.src = src
  })
}

export async function dessinerFlyer(canvas: HTMLCanvasElement, o: OffreSupport, format: Format) {
  const { l, h } = FORMATS[format]
  canvas.width = l
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const paysage = format === 'linkedin'
  const m = paysage ? 56 : 80
  const u = paysage ? 0.62 : format === 'story' ? 1.12 : 1
  try {
    await document.fonts?.ready
  } catch {
    /* police système */
  }
  // Fond
  ctx.fillStyle = MARINE
  ctx.fillRect(0, 0, l, h)
  const g = ctx.createRadialGradient(l * 0.85, h * 0.1, 10, l * 0.85, h * 0.1, Math.max(l, h) * 0.8)
  g.addColorStop(0, 'rgba(63,101,158,.55)')
  g.addColorStop(1, 'rgba(15,31,58,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, l, h)
  ctx.fillStyle = ACCENT
  ctx.fillRect(0, h - 14 * u, l, 14 * u)

  // En-tête : logo
  const icone = await chargerImage('/elite-emploi-icone.png')
  const tIcone = 72 * u
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(m, m, tIcone + 20 * u, tIcone + 20 * u, 18 * u)
  ctx.fill()
  if (icone) ctx.drawImage(icone, m + 10 * u, m + 10 * u, tIcone, (tIcone * icone.height) / icone.width || tIcone)
  ctx.textBaseline = 'middle'
  ctx.font = `800 ${40 * u}px ${POLICE}`
  ctx.fillStyle = '#fff'
  const xMarque = m + tIcone + 44 * u
  ctx.fillText('ELITE', xMarque, m + (tIcone + 20 * u) / 2)
  ctx.fillStyle = '#f87171'
  ctx.fillText('EMPLOI', xMarque + ctx.measureText('ELITE ').width, m + (tIcone + 20 * u) / 2)

  // Bandeau « On recrute »
  let y = m + tIcone + 20 * u + (paysage ? 40 : 90) * u
  ctx.textBaseline = 'alphabetic'
  ctx.font = `700 ${30 * u}px ${POLICE}`
  const bandeau = o.externe ? 'OFFRE D’EMPLOI' : 'ON RECRUTE'
  const lb = ctx.measureText(bandeau).width + 44 * u
  ctx.fillStyle = ACCENT
  ctx.beginPath()
  ctx.roundRect(m, y - 42 * u, lb, 60 * u, 30 * u)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillText(bandeau, m + 22 * u, y)

  // Titre du poste
  const largeurTexte = paysage ? l * 0.62 - m : l - 2 * m
  y += (paysage ? 70 : 110) * u
  ctx.font = `800 ${(paysage ? 66 : 84) * u}px ${POLICE}`
  ctx.fillStyle = '#fff'
  for (const t of lignes(ctx, o.titre, largeurTexte, 3)) {
    ctx.fillText(t, m, y)
    y += (paysage ? 74 : 96) * u
  }
  // Entreprise et lieu
  ctx.font = `500 ${36 * u}px ${POLICE}`
  ctx.fillStyle = '#c4d1e6'
  const infos = [o.entreprise, [o.ville, o.pays === 'CG' ? 'Congo' : o.pays].filter(Boolean).join(', '), o.contrat].filter(Boolean).join('  ·  ')
  for (const t of lignes(ctx, infos, largeurTexte, 2)) {
    y += 8 * u
    ctx.fillText(t, m, y)
    y += 46 * u
  }
  // Compétences
  const comp = (o.competences ?? []).slice(0, paysage ? 3 : 5)
  if (comp.length && !(paysage && y > h * 0.7)) {
    y += 30 * u
    ctx.font = `600 ${28 * u}px ${POLICE}`
    let x = m
    for (const c of comp) {
      const w = ctx.measureText(c).width + 40 * u
      if (x + w > m + largeurTexte) {
        x = m
        y += 64 * u
      }
      ctx.fillStyle = 'rgba(255,255,255,.12)'
      ctx.beginPath()
      ctx.roundRect(x, y - 38 * u, w, 54 * u, 12 * u)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.fillText(c, x + 20 * u, y)
      x += w + 14 * u
    }
  }

  // Pied : QR code, appel à postuler, date limite, source
  const qr = qrcode(0, 'M')
  qr.addData(lienOffre(o))
  qr.make()
  const n = qr.getModuleCount()
  const tQr = (paysage ? 230 : 250) * u
  const xQr = l - m - tQr - 24 * u
  const yQr = h - m - tQr - 24 * u - 14 * u
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(xQr - 0, yQr, tQr + 24 * u, tQr + 24 * u, 18 * u)
  ctx.fill()
  const c = tQr / n
  ctx.fillStyle = MARINE
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) ctx.fillRect(xQr + 12 * u + k * c, yQr + 12 * u + r * c, Math.ceil(c), Math.ceil(c))

  let yb = yQr + 40 * u
  ctx.fillStyle = '#fff'
  ctx.font = `700 ${38 * u}px ${POLICE}`
  ctx.fillText('Postulez en ligne', m, yb)
  yb += 52 * u
  ctx.font = `600 ${32 * u}px ${POLICE}`
  ctx.fillStyle = '#f87171'
  ctx.fillText('emploi.agence-elite.fr', m, yb)
  ctx.font = `500 ${28 * u}px ${POLICE}`
  ctx.fillStyle = '#c4d1e6'
  if (o.date_limite) {
    yb += 50 * u
    ctx.fillText(`Date limite : ${dateCourte(o.date_limite)}`, m, yb)
  }
  if (o.externe) {
    yb += 44 * u
    ctx.font = `400 ${24 * u}px ${POLICE}`
    for (const t of lignes(ctx, o.source_nom ? `Offre repérée sur ${o.source_nom}` : 'Offre externe : l’annonce d’origine fait foi', xQr - m - 30 * u, 2)) {
      ctx.fillText(t, m, yb)
      yb += 32 * u
    }
  }
}

export function textesReseaux(o: OffreSupport) {
  const lieu = [o.ville, o.pays === 'CG' ? 'Congo' : o.pays].filter(Boolean).join(', ')
  const lien = lienOffre(o)
  const comp = (o.competences ?? []).slice(0, 5)
  const tete = `${o.titre}${o.entreprise ? ` chez ${o.entreprise}` : ''}${lieu ? ` à ${lieu}` : ''}`
  const date = o.date_limite ? `Date limite : ${dateCourte(o.date_limite)}.` : ''
  const source = o.externe ? (o.source_nom ? `Offre repérée sur ${o.source_nom}, vérifiée par Agence Elite.` : 'Offre externe vérifiée par Agence Elite. L’annonce d’origine fait foi.') : ''
  const resume = o.resume ? o.resume.slice(0, 280).replace(/\s+\S*$/, '') + (o.resume.length > 280 ? '…' : '') : ''
  return {
    facebook: [`📢 Offre d’emploi : ${tete}`, o.contrat ? `Contrat : ${o.contrat}.` : '', resume, comp.length ? `Profil recherché : ${comp.join(', ')}.` : '', date, `👉 Postulez sur Elite Emploi : ${lien}`, source].filter(Boolean).join('\n\n'),
    instagram: [`📢 ${o.titre}`, [o.entreprise, lieu, o.contrat].filter(Boolean).join(' · '), comp.length ? comp.map((c) => `✔️ ${c}`).join('\n') : '', date, '👉 Lien pour postuler : emploi.agence-elite.fr (lien en bio)', source, `#emploi #recrutement #congo${o.ville ? ` #${o.ville.replace(/[^\p{L}]/gu, '').toLowerCase()}` : ''} #eliteemploi`].filter(Boolean).join('\n\n'),
    linkedin: [`Agence Elite relaie cette opportunité : ${tete}.`, resume, comp.length ? `Compétences attendues : ${comp.join(', ')}.` : '', o.contrat ? `Type de contrat : ${o.contrat}.` : '', date, `Pour postuler : ${lien}`, source, '#Recrutement #Emploi #Congo #EliteEmploi'].filter(Boolean).join('\n\n'),
    whatsapp: [`*Offre d’emploi : ${o.titre}*`, [o.entreprise, lieu, o.contrat].filter(Boolean).join(' · '), comp.length ? `Profil : ${comp.join(', ')}` : '', date, `Postuler : ${lien}`, source].filter(Boolean).join('\n'),
  }
}

const RESEAUX = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'whatsapp', label: 'WhatsApp' },
] as const
type Reseau = (typeof RESEAUX)[number]['id']

export function SupportsOffre({ offre }: { offre: OffreSupport }) {
  const { toast } = useSession()
  const { data: enregistres, recharger } = useDonnees<any[]>(`/api/supports/${offre.id}`, [offre.id])
  const [format, setFormat] = useState<Format>('carre')
  const [reseau, setReseau] = useState<Reseau>('facebook')
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pret, setPret] = useState(false)
  const [en, setEn] = useState(false)
  const generes = useMemo(() => textesReseaux(offre), [offre])
  const [textes, setTextes] = useState<Record<Reseau, string>>(generes)
  useEffect(() => {
    const t = { ...generes }
    for (const s of enregistres ?? []) if (s.nature === 'texte' && s.texte && s.format in t) t[s.format as Reseau] = s.texte
    setTextes(t)
  }, [enregistres, generes])
  const dessiner = async () => {
    if (!canvas.current) return
    setPret(false)
    await dessinerFlyer(canvas.current, offre, format)
    setPret(true)
  }
  useEffect(() => {
    dessiner()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format, offre.id])
  const enregistre = enregistres?.find((s) => s.nature === 'flyer' && s.format === format)
  const nomFichier = `flyer-${offre.titre.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${format}.png`
  const telecharger = () => {
    const a = document.createElement('a')
    a.href = canvas.current!.toDataURL('image/png')
    a.download = nomFichier
    a.click()
  }
  const enregistrer = async () => {
    setEn(true)
    try {
      const blob: Blob = await new Promise((ok, ko) => canvas.current!.toBlob((b) => (b ? ok(b) : ko(new Error('Image impossible à créer.'))), 'image/png'))
      const f = await api.fichier('flyer', new File([blob], nomFichier, { type: 'image/png' }))
      await api.put(`/api/supports/${offre.id}`, { nature: 'flyer', format, fichier_id: f.id })
      toast('Flyer enregistré avec l’offre.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(false)
    }
  }
  const enregistrerTexte = async () => {
    try {
      await api.put(`/api/supports/${offre.id}`, { nature: 'texte', format: reseau, texte: textes[reseau] })
      toast('Texte enregistré.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(textes[reseau])
      toast('Texte copié : collez-le dans votre publication.')
    } catch {
      toast('Copie impossible : sélectionnez le texte à la main.', 'erreur')
    }
  }
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Carte titre="Flyer de l’offre" sousTitre="Image prête à publier, avec QR code vers l’offre">
        <div className="mb-3 flex flex-wrap gap-2">
          {(Object.keys(FORMATS) as Format[]).map((f) => (
            <button key={f} onClick={() => setFormat(f)} className={`rounded-md px-2.5 py-1 text-xs font-medium ring-1 ${format === f ? 'bg-marine-800 text-white ring-marine-800' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}>
              {FORMATS[f].nom}
            </button>
          ))}
        </div>
        <div className="flex justify-center rounded-md bg-slate-100 p-3">
          <canvas ref={canvas} className={`h-auto max-h-[420px] w-auto max-w-full rounded shadow transition-opacity ${pret ? '' : 'opacity-40'}`} aria-label={`Flyer ${FORMATS[format].nom}`} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Bouton taille="sm" onClick={telecharger} disabled={!pret} icone={<Download className="h-4 w-4" />}>
            Télécharger
          </Bouton>
          <Bouton taille="sm" variante="secondaire" onClick={enregistrer} chargement={en} disabled={!pret} icone={<Save className="h-4 w-4" />}>
            Enregistrer avec l’offre
          </Bouton>
          <Bouton taille="sm" variante="discret" onClick={dessiner} icone={<RefreshCw className="h-4 w-4" />}>
            Régénérer
          </Bouton>
        </div>
        {enregistre && (
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <ImageIcon className="h-3.5 w-3.5" /> Enregistré le {dateCourte(enregistre.maj_le)} ·{' '}
            <a className="lien" href={`/api/fichiers/${enregistre.fichier_id}`} target="_blank" rel="noreferrer">
              voir
            </a>
          </p>
        )}
      </Carte>
      <Carte titre="Textes pour les réseaux sociaux" sousTitre="À relire, modifier puis copier dans votre publication">
        <Onglets onglets={RESEAUX.map((r) => ({ id: r.id, label: r.label }))} actif={reseau} changer={setReseau} />
        <Zone className="mt-3 font-mono text-[13px]" rows={12} value={textes[reseau]} onChange={(e) => setTextes({ ...textes, [reseau]: e.target.value })} maxLength={3000} />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Bouton taille="sm" onClick={copier} icone={<Copy className="h-4 w-4" />}>
            Copier
          </Bouton>
          <Bouton taille="sm" variante="secondaire" onClick={enregistrerTexte}>
            Enregistrer
          </Bouton>
          <Bouton taille="sm" variante="discret" onClick={() => setTextes({ ...textes, [reseau]: generes[reseau] })}>
            Revenir au texte proposé
          </Bouton>
          <Badge>{textes[reseau].length} caractères</Badge>
        </div>
        <p className="mt-2 text-xs text-slate-500">Elite Emploi ne publie rien automatiquement sur vos comptes : la publication se fait par vous.</p>
      </Carte>
    </div>
  )
}
