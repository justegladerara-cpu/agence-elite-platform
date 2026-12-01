// Mise en forme des dates, montants et libellés.
import { CONTRATS, ETAPES, nomPays, TELETRAVAIL } from '../commun/referentiels'

const FUSEAU = 'Africa/Brazzaville'
export const dateCourte = (d?: string | null) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: FUSEAU }) : '')
export const dateHeure = (d?: string | null) => (d ? new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: FUSEAU }) : '')
export const dateLongue = (d?: string | null) => (d ? new Date(d).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: FUSEAU }) : '')
export function ilYa(d?: string | null) {
  if (!d) return ''
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return "à l'instant"
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  if (s < 86400 * 7) return `il y a ${Math.floor(s / 86400)} j`
  return dateCourte(d)
}
export const contrat = (c?: string | null) => (c ? (CONTRATS[c] ?? c) : '')
export const teletravail = (t?: string | null) => (t ? (TELETRAVAIL[t] ?? t) : '')
export const lieu = (ville?: string | null, pays?: string | null) => [ville, nomPays(pays)].filter(Boolean).join(', ')
export const etape = (e: string) => ETAPES.find((x) => x.code === e)?.nom ?? e
export const tonEtape = (e: string) =>
  ({ nouvelle: 'bleu', preselection: 'violet', test: 'orange', entretien: 'violet', offre: 'orange', embauche: 'vert', refusee: 'gris', retiree: 'gris' })[e] ?? 'gris'
export const taille = (o: number) => (o > 1048576 ? `${(o / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`)
