import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BadgeCheck, Bookmark, BookmarkCheck, CheckCircle2, Hash, Users, ClipboardCheck, ExternalLink, GraduationCap, MapPin, Share2, Timer, Wallet, BriefcaseBusiness, Building2 } from 'lucide-react'
import { formatSalaire, NIVEAUX_ETUDES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { LogoEntreprise } from '../../composants/offres'
import { Badge, Bouton, Carte, Erreur, Fenetre, LienBouton, PageChargement, Zone } from '../../composants/ui'
import { contrat, dateCourte, lieu, teletravail } from '../../format'
import { useSession } from '../../session'

const ETATS: Record<string, [string, string]> = { ouverte: ['Candidatures ouvertes', 'vert'], en_selection: ['En sélection', 'bleu'], pourvue: ['Pourvue', 'gris'], fermee: ['Fermée', 'gris'] }

function Liste({ texte }: { texte?: string | null }) {
  if (!texte) return null
  const lignes = texte.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
  return (
    <ul className="space-y-2">
      {lignes.map((l, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-marine-400" />
          {l}
        </li>
      ))}
    </ul>
  )
}

export function Offre() {
  const { id } = useParams()
  const { user, toast } = useSession()
  const nav = useNavigate()
  const { data, erreur, chargement, recharger } = useDonnees(`/api/offres/${id}`, [id])
  const [postuler, setPostuler] = useState(false)
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreurEnvoi, setErreurEnvoi] = useState<string | null>(null)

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
  const salaire = formatSalaire(o.salaire_min, o.salaire_max, o.devise)
  const competences: string[] = JSON.parse(o.competences || '[]')

  const clicPostuler = () => {
    if (!user) return nav(`/connexion?suite=${encodeURIComponent(`/offres/${o.id}`)}`)
    if (user.role !== 'candidat') return toast('Seul un compte candidat peut postuler.', 'erreur')
    setPostuler(true)
  }
  const envoyer = async () => {
    setEnvoi(true)
    setErreurEnvoi(null)
    try {
      const r = await api.post(`/api/offres/${o.id}/postuler`, { message, source: 'site' })
      setPostuler(false)
      toast(r.testsAFaire ? `Candidature envoyée. ${r.testsAFaire} test(s) à passer dans votre espace.` : 'Candidature envoyée.')
      recharger()
    } catch (e) {
      setErreurEnvoi((e as Error).message)
    } finally {
      setEnvoi(false)
    }
  }
  const favori = async () => {
    if (!user) return nav(`/connexion?suite=${encodeURIComponent(`/offres/${o.id}`)}`)
    if (user.role !== 'candidat') return
    try {
      if (data.favori) await api.del(`/api/candidat/favoris/${o.id}`)
      else await api.post(`/api/candidat/favoris/${o.id}`)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const partager = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: o.titre, url })
      else (await navigator.clipboard.writeText(url), toast('Lien copié.'))
    } catch {
      /* partage annulé */
    }
  }

  const blocAction = data.candidature ? (
    <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
      <div className="flex items-center gap-2 font-medium">
        <CheckCircle2 className="h-4 w-4" /> Vous avez postulé le {dateCourte(data.candidature.cree_le)}
      </div>
      {data.candidature.reference && <p className="mt-1">Votre numéro de candidature : <strong>{data.candidature.reference}</strong></p>}
      <Link to={`/espace/candidatures/${data.candidature.id}`} className="mt-2 inline-block font-medium underline">
        Suivre ma candidature
      </Link>
    </div>
  ) : o.etat_recrutement === 'pourvue' ? (
    <div className="rounded-md bg-slate-100 p-4 text-center text-sm font-medium text-slate-700">Tous les postes sont pourvus : candidatures closes.</div>
  ) : o.statut === 'publiee' ? (
    <Bouton taille="lg" className="w-full" onClick={clicPostuler}>
      Postuler à cette offre
    </Bouton>
  ) : (
    <Badge ton="orange">Offre non publiée ({o.statut})</Badge>
  )

  return (
    <div className="bg-slate-50 pb-24 lg:pb-12">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Link to="/offres" className="text-xs font-medium text-slate-500 hover:text-marine-700">
            ← Toutes les offres
          </Link>
          <div className="mt-4 flex flex-wrap items-start gap-5">
            <LogoEntreprise id={o.logo_fichier_id} nom={o.entreprise_nom} taille="lg" />
            <div className="min-w-[220px] flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {o.reference && (
                  <Badge>
                    <Hash className="h-3 w-3" /> Réf. {o.reference}
                  </Badge>
                )}
                {o.etat_recrutement && <Badge ton={ETATS[o.etat_recrutement]?.[1]}>{ETATS[o.etat_recrutement]?.[0]}</Badge>}
                {o.offre_verifiee && (
                  <Badge ton="vert">
                    <BadgeCheck className="h-3.5 w-3.5" /> Offre vérifiée par Elite Emploi
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl font-semibold sm:text-3xl">{o.titre}</h1>
              <p className="mt-1 text-slate-600">
                {o.entreprise_slug ? (
                  <Link to={`/entreprises/${o.entreprise_slug}`} className="hover:text-marine-700 hover:underline">
                    {o.entreprise_nom}
                  </Link>
                ) : (
                  o.entreprise_nom
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" /> {lieu(o.ville, o.pays)}
                </span>
                <span className="flex items-center gap-1.5">
                  <BriefcaseBusiness className="h-4 w-4 text-slate-400" /> {contrat(o.contrat)} · {teletravail(o.teletravail)}
                </span>
                {salaire && (
                  <span className="flex items-center gap-1.5">
                    <Wallet className="h-4 w-4 text-slate-400" /> {salaire}
                  </span>
                )}
                {o.niveau_etudes && (
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-slate-400" /> {NIVEAUX_ETUDES[o.niveau_etudes]}
                  </span>
                )}
                {o.experience_min ? <span>{o.experience_min} an(s) d’expérience minimum</span> : null}
                {o.nb_postes > 1 && (
                  <span className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-slate-400" /> {o.nb_postes} postes{o.postes_pourvus ? ` (${o.postes_pourvus} pourvu${o.postes_pourvus > 1 ? 's' : ''})` : ''}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {(!user || user.role === 'candidat') && (
                <Bouton variante="secondaire" onClick={favori} icone={data.favori ? <BookmarkCheck className="h-4 w-4 text-marine-700" /> : <Bookmark className="h-4 w-4" />}>
                  {data.favori ? 'Enregistrée' : 'Enregistrer'}
                </Bouton>
              )}
              <Bouton variante="secondaire" onClick={partager} icone={<Share2 className="h-4 w-4" />} aria-label="Partager" />
            </div>
          </div>
          {data.gestion && (
            <div className="mt-4">
              <LienBouton to={`/recruteur/offres/${o.id}`} variante="secondaire" taille="sm">
                Gérer cette offre
              </LienBouton>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Carte titre="Le poste">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{o.description}</p>
          </Carte>
          {o.missions && (
            <Carte titre="Missions">
              <Liste texte={o.missions} />
            </Carte>
          )}
          {o.profil && (
            <Carte titre="Profil recherché">
              <Liste texte={o.profil} />
            </Carte>
          )}
          {o.affiche && (
            <Carte titre="Affiche de l’offre">
              <a href={o.affiche} target="_blank" rel="noreferrer">
                <img src={o.affiche} alt={`Affiche : ${o.titre}`} loading="lazy" className="mx-auto w-full max-w-md rounded-md border border-slate-200" />
              </a>
              <p className="mt-3 text-center text-xs text-slate-500">Partagez l’affiche autour de vous : touchez l’image pour l’ouvrir en grand.</p>
            </Carte>
          )}
          {competences.length > 0 && (
            <Carte titre="Compétences clés">
              <div className="flex flex-wrap gap-2">
                {competences.map((c) => (
                  <Badge key={c} ton="bleu">
                    {c}
                  </Badge>
                ))}
              </div>
            </Carte>
          )}
        </div>
        <aside className="space-y-4">
          <div className="carte p-5 lg:sticky lg:top-24">
            {blocAction}
            {o.entreprise_id === 'ent-agence-elite' && (
              <p className="mt-3 text-center text-xs text-slate-500">
                Ou envoyez votre CV à{' '}
                <a className="lien" href={`mailto:recrutement@agence-elite.fr?subject=${encodeURIComponent(`Candidature ${o.reference ?? ''} – ${o.titre}`.replace('  ', ' '))}`}>
                  recrutement@agence-elite.fr
                </a>
                {o.reference && <span className="block">en indiquant la référence {o.reference} dans l’objet</span>}
              </p>
            )}
            <p className="mt-3 text-center text-xs text-slate-500">
              Une question ? Appelez ou écrivez sur WhatsApp au{' '}
              <a className="lien whitespace-nowrap" href="tel:+242055222968">
                +242 05 522 29 68
              </a>
            </p>
            <dl className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Publiée le</dt>
                <dd className="font-medium text-slate-800">{dateCourte(o.publiee_le)}</dd>
              </div>
              {o.expire_le && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Date limite</dt>
                  <dd className="font-medium text-slate-800">{dateCourte(o.expire_le)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Référence</dt>
                <dd className="font-mono text-xs text-slate-600">{o.reference ?? o.id.slice(0, 8).toUpperCase()}</dd>
              </div>
            </dl>
            {data.tests.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-marine-900">
                  <ClipboardCheck className="h-4 w-4" /> Tests demandés
                </p>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {data.tests.map((t: any) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      {t.titre}
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Timer className="h-3.5 w-3.5" /> {t.duree_minutes} min
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-500">Ils vous seront proposés dans votre espace après votre candidature.</p>
              </div>
            )}
          </div>
          {o.entreprise_description && (
            <Carte titre={<span className="flex items-center gap-2"><Building2 className="h-4 w-4" /> {o.entreprise_nom}</span>}>
              <p className="text-sm leading-relaxed text-slate-600">{o.entreprise_description}</p>
              {o.entreprise_site && (
                <a href={o.entreprise_site} target="_blank" rel="noreferrer noopener" className="lien mt-3 inline-flex items-center gap-1 text-sm">
                  Site de l’entreprise <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </Carte>
          )}
          {data.similaires.length > 0 && (
            <Carte titre="Offres similaires" pad={false}>
              <ul className="divide-y divide-slate-100">
                {data.similaires.map((s: any) => (
                  <li key={s.id}>
                    <Link to={`/offres/${s.id}`} className="block px-5 py-3 hover:bg-slate-50">
                      <p className="text-sm font-medium text-marine-900">{s.titre}</p>
                      <p className="text-xs text-slate-500">
                        {s.entreprise_nom} · {lieu(s.ville, s.pays)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </aside>
      </div>

      {!data.candidature && o.statut === 'publiee' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 lg:hidden">
          <Bouton taille="lg" className="w-full" onClick={clicPostuler}>
            Postuler
          </Bouton>
        </div>
      )}

      <Fenetre
        ouverte={postuler}
        fermer={() => setPostuler(false)}
        titre={`Postuler : ${o.titre}`}
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setPostuler(false)}>
              Annuler
            </Bouton>
            <Bouton chargement={envoi} onClick={envoyer}>
              Envoyer ma candidature
            </Bouton>
          </>
        }
      >
        <p className="mb-4 text-sm text-slate-600">
          Votre profil et votre CV actuel seront transmis à {o.entreprise_nom}. Vérifiez qu’ils sont à jour dans <Link to="/espace/profil" className="lien">votre profil</Link>.
        </p>
        <label className="etiquette">Message au recruteur (facultatif)</label>
        <Zone value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000} placeholder="Présentez en quelques lignes votre motivation et ce que vous apporterez au poste." />
        {data.tests.length > 0 && <p className="mt-3 text-xs text-slate-500">{data.tests.length} test(s) vous seront demandés juste après l’envoi.</p>}
        {erreurEnvoi && (
          <div className="mt-3">
            <Erreur texte={erreurEnvoi} />
            {/CV/.test(erreurEnvoi) && (
              <Link to="/espace/profil" className="lien mt-2 inline-block text-sm">
                Ajouter mon CV
              </Link>
            )}
          </div>
        )}
      </Fenetre>
    </div>
  )
}
