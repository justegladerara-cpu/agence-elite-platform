// Offre repérée sur un autre site : résumé, source, lien vers l'annonce d'origine et candidature honnête
// (sur le site d'origine, ou via Elite Emploi quand l'équipe l'a prévu et transmet elle-même le dossier).
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Building2, CalendarClock, CheckCircle2, ExternalLink, Info, MapPin, Users } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { BadgeExterne } from '../../composants/externes'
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
  a_realiser_externe: 'Vous avez été dirigé vers le site d’origine : la candidature se fait là-bas.',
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
  const elite = o.mode_candidature === 'elite'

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
      if (r.statut === 'a_realiser_externe') window.open(r.url_origine, '_blank', 'noopener')
      toast(r.statut === 'enregistree' ? 'Candidature enregistrée.' : 'Le site d’origine s’ouvre dans un nouvel onglet.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  const siteOrigine = () => {
    if (user?.role === 'candidat' && !data.candidature) return postuler()
    window.open(o.url_origine, '_blank', 'noopener')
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
              <BadgeExterne />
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
              <span className="text-xs text-slate-400">· recruteur</span>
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
            {o.verifiee_le && <p className="mt-3 text-xs text-slate-400">Annonce vérifiée sur le site d’origine le {dateCourte(o.verifiee_le)}.</p>}
          </div>
          <Carte titre="Résumé de l’annonce">
            {o.resume ? <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{o.resume}</p> : <p className="text-sm text-slate-500">Consultez l’annonce complète sur le site d’origine.</p>}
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
            {o.source_manuelle ? 'Cette offre a été repérée par l’équipe Agence Elite sur une annonce publique.' : `Cette offre a été repérée sur « ${o.source_nom} ».`} Le recruteur est {o.entreprise || 'l’entreprise indiquée dans l’annonce'} ; Elite Emploi n’a pas de mandat de sa part et seule l’annonce d’origine fait foi. En postulant avec Elite Emploi, votre dossier est étudié par notre équipe, qui peut le présenter au recruteur.{' '}
            <Link to="/legal/veille" className="lien">
              En savoir plus
            </Link>
          </p>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="carte space-y-3 p-5">
            {data.candidature ? (
              <div className="flex gap-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {ETAPES[data.candidature.etape] ?? STATUTS[data.candidature.statut]}
              </div>
            ) : null}
            {elite && !data.candidature && (
              <Bouton className="w-full uppercase tracking-wide" taille="lg" onClick={() => exigerCandidat() && setOuvert(true)}>
                Postuler avec Elite Emploi
              </Bouton>
            )}
            {!elite && (
              <Bouton className="w-full" taille="lg" onClick={siteOrigine} icone={<ExternalLink className="h-4 w-4" />}>
                Postuler sur le site d’origine
              </Bouton>
            )}
            <a href={o.url_origine} target="_blank" rel="noopener noreferrer nofollow" className="lien flex items-center justify-center gap-1 text-xs">
              <ExternalLink className="h-3.5 w-3.5" /> Voir l’annonce d’origine{o.source_nom && !o.source_manuelle ? ` (${o.source_nom})` : ''}
            </a>
            {elite && <p className="text-xs leading-relaxed text-slate-500">Votre profil et votre CV sont étudiés par l’équipe Elite Emploi, qui peut présenter votre candidature au recruteur. Vous suivez chaque étape dans votre espace. Vous pouvez aussi suivre la procédure indiquée dans l’annonce d’origine.</p>}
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
