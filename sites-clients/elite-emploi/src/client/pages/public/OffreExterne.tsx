// Offre repérée sur un autre site : résumé, source, lien vers l'annonce d'origine et candidature honnête
// (sur le site d'origine, ou via Elite Emploi quand l'équipe l'a prévu et transmet elle-même le dossier).
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarClock, CheckCircle2, ExternalLink, Info, MapPin } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { BadgeExterne } from '../../composants/externes'
import { Badge, Bouton, Carte, Erreur, Fenetre, PageChargement, Zone } from '../../composants/ui'
import { dateCourte, lieu } from '../../format'
import { useSession } from '../../session'

const STATUTS: Record<string, string> = {
  enregistree: 'Candidature enregistrée sur Elite Emploi : l’équipe Agence Elite la transmettra à l’entreprise.',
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
            <p className="mt-1 text-slate-600">{o.entreprise || 'Entreprise non précisée'}</p>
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
            </div>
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
          <p className="flex gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {o.source_manuelle ? 'Cette offre a été repérée par l’équipe Agence Elite sur une annonce publique.' : `Cette offre a été repérée sur « ${o.source_nom} ».`} Elle n’est pas publiée par l’entreprise sur Elite Emploi : seule l’annonce d’origine fait foi.{' '}
            <Link to="/legal/veille" className="lien">
              En savoir plus
            </Link>
          </p>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="carte space-y-3 p-5">
            {data.candidature ? (
              <div className="flex gap-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {STATUTS[data.candidature.statut]}
              </div>
            ) : null}
            {elite && !data.candidature && (
              <Bouton className="w-full" taille="lg" onClick={() => exigerCandidat() && setOuvert(true)}>
                Postuler via Elite Emploi
              </Bouton>
            )}
            <Bouton className="w-full" taille="lg" variante={elite ? 'secondaire' : 'principal'} onClick={siteOrigine} icone={<ExternalLink className="h-4 w-4" />}>
              Postuler sur le site d’origine
            </Bouton>
            <a href={o.url_origine} target="_blank" rel="noopener noreferrer nofollow" className="lien block text-center text-xs">
              Voir l’annonce d’origine
            </a>
            {elite && <p className="text-xs text-slate-500">Via Elite Emploi, votre profil et votre CV sont transmis à l’entreprise par l’équipe Agence Elite. Vous êtes prévenu quand c’est fait.</p>}
          </div>
        </aside>
      </div>
      <Fenetre
        ouverte={ouvert}
        fermer={() => setOuvert(false)}
        titre="Postuler via Elite Emploi"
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
        <p className="text-sm text-slate-600">Votre CV et votre profil seront utilisés. L’équipe Agence Elite transmettra votre candidature à {o.entreprise || 'l’entreprise'} ; elle n’est pas envoyée automatiquement.</p>
        <label className="etiquette mt-4">Message (facultatif)</label>
        <Zone value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000} rows={5} />
      </Fenetre>
    </div>
  )
}
