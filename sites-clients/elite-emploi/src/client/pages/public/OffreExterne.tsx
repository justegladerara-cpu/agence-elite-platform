// Offre sélectionnée par l'équipe Elite Emploi : présentée comme les autres offres, candidature uniquement sur Elite Emploi.
// L'équipe étudie le dossier et le transmet elle-même à l'entreprise (jamais automatiquement).
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Building2, CalendarClock, CheckCircle2, Info, MapPin, Users } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Erreur, Fenetre, PageChargement, Zone } from '../../composants/ui'
import { dateCourte, lieu } from '../../format'
import { useSession } from '../../session'

const RUBRIQUES: [string, string][] = [
  ['description', 'Présentation du poste'],
  ['missions', 'Missions et responsabilités'],
  ['profil', 'Profil recherché'],
  ['avantages', 'Conditions et avantages'],
  ['dossier', 'Dossier de candidature demandé'],
]
const ETAPES: Record<string, string> = {
  etudiee: 'Votre dossier est en cours d’étude par l’équipe Elite Emploi.',
  preselectionnee: 'Votre profil a été présélectionné par Elite Emploi.',
  presentee: 'Votre profil a été présenté au recruteur.',
  entretien: 'Un entretien est prévu : l’équipe vous contacte.',
  retenue: 'Votre candidature a été retenue.',
  non_retenue: 'Votre candidature n’a pas été retenue pour ce poste.',
}
const STATUTS: Record<string, string> = {
  enregistree: 'Candidature reçue par Elite Emploi : l’équipe étudie votre dossier et vous informe de chaque étape.',
  transmise: 'Candidature transmise à l’entreprise par Agence Elite.',
  a_realiser_externe: 'Envoyez votre candidature avec Elite Emploi pour que l’équipe étudie votre dossier.',
}

export function OffreExterne() {
  const { id } = useParams()
  const { user, toast } = useSession()
  const nav = useNavigate()
  const { data, erreur, chargement, recharger } = useDonnees(`/api/offres-externes/${id}`, [id])
  const [ouvert, setOuvert] = useState(false)
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)
  if (chargement && !data)
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <PageChargement />
      </div>
    )
  if (erreur)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Erreur texte={erreur} />
        <Link to="/offres" className="lien mt-4 inline-block text-sm">
          Voir les offres en ligne
        </Link>
      </div>
    )
  if (!data) return null
  const o = data.offre

  const exigerCandidat = () => {
    if (!user) return nav(`/connexion?suite=${encodeURIComponent(`/offres/externe/${o.id}`)}`), false
    if (user.role !== 'candidat') return toast('Seul un compte candidat peut postuler.', 'erreur'), false
    return true
  }
  const postuler = async () => {
    setEnvoi(true)
    try {
      const r = await api.post(`/api/offres-externes/${o.id}/postuler`, { message })
      setOuvert(false)
      toast(r.reference ? `Candidature reçue : n° ${r.reference}` : 'Candidature enregistrée.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link to="/offres" className="lien text-sm">
        ← Toutes les offres
      </Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <div className="carte revele p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              {o.contrat && <Badge>{o.contrat}</Badge>}
            </div>
            <h1 className="mt-3 text-2xl font-semibold text-marine-900">{o.titre}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-slate-600">
              <Building2 className="h-4 w-4 shrink-0" />
              {o.entreprise_slug ? (
                <Link to={`/repertoire/${o.entreprise_slug}`} className="hover:underline">
                  {o.entreprise}
                </Link>
              ) : (
                o.entreprise || 'Entreprise non précisée'
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
              {(o.ville || o.pays) && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> {lieu(o.ville, o.pays)}
                </span>
              )}
              {o.date_limite && (
                <span className="flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4" /> Date limite : {dateCourte(o.date_limite)}
                </span>
              )}
              {o.nb_postes > 0 && (
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> {o.nb_postes} poste{o.nb_postes > 1 ? 's' : ''}
                </span>
              )}
              {o.salaire && <span>Rémunération : {o.salaire}</span>}
            </div>
          </div>
          <Carte titre="Le poste">
            {o.resume ? <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{o.resume}</p> : <p className="text-sm text-slate-500">Le détail du poste vous est présenté par l’équipe Elite Emploi après étude de votre candidature.</p>}
            {(o.experience || o.formation) && (
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                {o.experience && (
                  <div>
                    <dt className="text-xs text-slate-500">Expérience</dt>
                    <dd>{o.experience}</dd>
                  </div>
                )}
                {o.formation && (
                  <div>
                    <dt className="text-xs text-slate-500">Formation</dt>
                    <dd>{o.formation}</dd>
                  </div>
                )}
              </dl>
            )}
            {o.competences?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {o.competences.map((c: string) => (
                  <Badge key={c}>{c}</Badge>
                ))}
              </div>
            )}
          </Carte>
          {RUBRIQUES.filter(([k]) => o.details?.[k]?.length).map(([k, titre]) => (
            <Carte key={k} titre={titre}>
              {o.details[k].length > 1 ? (
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
                  {o.details[k].map((l: string, i: number) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              ) : (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{o.details[k][0]}</p>
              )}
            </Carte>
          ))}
          <p className="flex gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Postulez sur Elite Emploi : notre équipe étudie votre candidature et présente les meilleurs profils à l’entreprise qui recrute. Vous suivez chaque étape dans votre espace.
          </p>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="carte space-y-3 p-5">
            {data.candidature ? (
              <div className="flex gap-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {ETAPES[data.candidature.etape] ?? STATUTS[data.candidature.statut]}
              </div>
            ) : null}
            {(!data.candidature || data.candidature.statut === 'a_realiser_externe') && (
              <Bouton className="w-full uppercase tracking-wide" taille="lg" onClick={() => exigerCandidat() && setOuvert(true)}>
                Postuler avec Elite Emploi
              </Bouton>
            )}
            <p className="text-xs leading-relaxed text-slate-500">Votre profil et votre CV sont étudiés par l’équipe Elite Emploi, qui présente les meilleurs profils à l’entreprise. Vous recevez un numéro de candidature et suivez chaque étape dans votre espace.</p>
            <p className="text-center text-xs text-slate-500">
              Une question ? Appelez ou écrivez sur WhatsApp au{' '}
              <a className="lien whitespace-nowrap" href="tel:+242055222968">
                +242 05 522 29 68
              </a>
            </p>
          </div>
        </aside>
      </div>
      <Fenetre
        ouverte={ouvert}
        fermer={() => setOuvert(false)}
        titre="Postuler avec Elite Emploi"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setOuvert(false)}>
              Annuler
            </Bouton>
            <Bouton chargement={envoi} onClick={postuler}>
              Enregistrer ma candidature
            </Bouton>
          </>
        }
      >
        <p className="text-sm text-slate-600">Votre CV et votre profil seront utilisés. L’équipe Elite Emploi étudie votre dossier et peut le présenter à {o.entreprise || 'l’entreprise'}. Rien n’est envoyé automatiquement, et Elite Emploi n’agit pas au nom de cette entreprise.</p>
        <label className="etiquette mt-4">Message (facultatif)</label>
        <Zone value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000} rows={5} />
      </Fenetre>
    </div>
  )
}
