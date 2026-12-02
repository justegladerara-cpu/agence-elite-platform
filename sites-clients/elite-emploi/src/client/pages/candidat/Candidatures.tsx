import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarClock, CheckCircle2, ClipboardCheck, MessageSquare, Circle } from 'lucide-react'
import { ETAPES, ETAPES_ACTIVES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Confirmation, EnTete, Erreur, LienBouton, PageChargement, Vide, cx } from '../../composants/ui'
import { dateCourte, dateHeure, dateLongue, lieu, tonEtape } from '../../format'
import { useSession } from '../../session'
import { CandidaturesExternes } from '../../composants/externes'

export function MesCandidatures() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/candidat/candidatures')
  const [filtre, setFiltre] = useState<'cours' | 'closes' | 'toutes'>('cours')
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const liste = data.filter((c) => (filtre === 'toutes' ? true : filtre === 'cours' ? ETAPES_ACTIVES.includes(c.etape) && c.etape !== 'embauche' : !ETAPES_ACTIVES.includes(c.etape) || c.etape === 'embauche'))
  return (
    <div>
      <EnTete titre="Mes candidatures" description={`${data.length} candidature${data.length > 1 ? 's' : ''}`} actions={<LienBouton to="/offres" variante="secondaire">Trouver une offre</LienBouton>} />
      <div className="mb-4 flex gap-2">
        {(
          [
            ['cours', 'En cours'],
            ['closes', 'Terminées'],
            ['toutes', 'Toutes'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} onClick={() => setFiltre(k)} className={cx('rounded-md px-3 py-1.5 text-sm font-medium', filtre === k ? 'bg-marine-800 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50')}>
            {l}
          </button>
        ))}
      </div>
      <Carte pad={false}>
        {liste.length ? (
          <div className="overflow-x-auto">
            <table className="tableau">
              <thead>
                <tr>
                  <th>Offre</th>
                  <th>Entreprise</th>
                  <th>Envoyée le</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {liste.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/espace/candidatures/${c.id}`} className="font-medium text-marine-900 hover:underline">
                        {c.titre}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {c.reference ? `N° ${c.reference} · ` : ''}
                        {lieu(c.ville, c.pays)}
                      </div>
                    </td>
                    <td className="text-slate-600">{c.entreprise_nom}</td>
                    <td className="whitespace-nowrap text-slate-600">{dateCourte(c.cree_le)}</td>
                    <td>
                      <Badge ton={tonEtape(c.etape)}>{c.etape_libelle}</Badge>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        {c.tests_a_faire > 0 && <Badge ton="orange">{c.tests_a_faire} test(s)</Badge>}
                        {c.messages_non_lus > 0 && <Badge ton="rouge">{c.messages_non_lus} message(s)</Badge>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Vide titre="Aucune candidature ici" action={<LienBouton to="/offres">Voir les offres</LienBouton>} />
        )}
      </Carte>
      <CandidaturesExternes />
    </div>
  )
}

const PARCOURS = ['nouvelle', 'preselection', 'test', 'entretien', 'offre', 'embauche']

export function MaCandidature() {
  const { id } = useParams()
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/candidat/candidatures/${id}`, [id])
  const [retrait, setRetrait] = useState(false)
  if (erreur) return <Erreur texte={erreur} />
  if (!data) return <PageChargement />
  const close = ['refusee', 'retiree', 'embauche'].includes(data.etape)
  const indice = PARCOURS.indexOf(data.etape)
  return (
    <div className="space-y-6">
      <EnTete
        retour={{ to: '/espace/candidatures', label: 'Mes candidatures' }}
        titre={data.titre}
        description={`${data.reference ? `Candidature n° ${data.reference} · ` : ''}${data.entreprise_nom} · ${lieu(data.ville, data.pays)} · envoyée le ${dateCourte(data.cree_le)}`}
        actions={
          <>
            <LienBouton to={`/espace/messages/${data.id}`} variante="secondaire" icone={<MessageSquare className="h-4 w-4" />}>
              Messages
            </LienBouton>
            <LienBouton to={`/offres/${data.offre_id}`} variante="secondaire">
              Voir l’offre
            </LienBouton>
          </>
        }
      />
      <Carte titre="Avancement">
        {data.etape === 'refusee' || data.etape === 'retiree' ? (
          <Badge ton="gris">{data.etape_libelle}</Badge>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-6">
            {PARCOURS.map((e, i) => {
              const fait = i <= indice
              return (
                <li key={e} className="flex items-center gap-2 sm:flex-col sm:items-start">
                  <div className={cx('h-1.5 w-8 rounded-full sm:w-full', fait ? 'bg-marine-700' : 'bg-slate-200')} />
                  <span className={cx('text-xs font-medium', i === indice ? 'text-marine-900' : fait ? 'text-slate-600' : 'text-slate-400')}>{ETAPES.find((x) => x.code === e)?.candidat}</span>
                </li>
              )
            })}
          </ol>
        )}
      </Carte>
      <div className="grid gap-6 lg:grid-cols-2">
        <Carte titre="Tests" pad={false}>
          {data.tests.length ? (
            <ul className="divide-y divide-slate-100">
              {data.tests.map((t: any) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="flex items-center gap-2 text-sm text-slate-700">
                    <ClipboardCheck className="h-4 w-4 text-slate-400" /> {t.titre}
                  </span>
                  {t.statut === 'termine' ? (
                    <Badge ton={t.reussi ? 'vert' : 'gris'}>{t.pourcentage != null ? `${t.pourcentage} %` : 'En correction'}</Badge>
                  ) : (
                    <LienBouton to="/espace/tests" taille="sm">
                      Passer
                    </LienBouton>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Vide titre="Aucun test demandé" />
          )}
        </Carte>
        <Carte titre="Entretiens" pad={false}>
          {data.entretiens.length ? (
            <ul className="divide-y divide-slate-100">
              {data.entretiens.map((e: any) => (
                <li key={e.id} className="px-5 py-3">
                  <p className="flex items-center gap-2 text-sm font-medium capitalize text-marine-900">
                    <CalendarClock className="h-4 w-4 text-slate-400" /> {dateLongue(e.debut)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {e.type === 'visio' ? 'Visioconférence' : e.type === 'telephone' ? 'Téléphone' : e.lieu} · {e.statut === 'confirme' ? 'confirmé' : e.statut === 'planifie' ? 'à confirmer' : e.statut}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Vide titre="Aucun entretien" />
          )}
        </Carte>
      </div>
      <Carte titre="Historique">
        <ol className="relative space-y-4 border-l border-slate-200 pl-5">
          {data.evenements.map((e: any, i: number) => (
            <li key={i} className="relative">
              <span className="absolute -left-[27px] top-0.5 bg-white text-marine-600">{i === data.evenements.length - 1 ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4 text-slate-300" />}</span>
              <p className="text-sm text-slate-800">{e.detail}</p>
              <p className="text-xs text-slate-400">{dateHeure(e.cree_le)}</p>
            </li>
          ))}
        </ol>
      </Carte>
      {data.message && (
        <Carte titre="Votre message">
          <p className="whitespace-pre-line text-sm text-slate-600">{data.message}</p>
        </Carte>
      )}
      {!close && (
        <div>
          <Bouton variante="danger" onClick={() => setRetrait(true)}>
            Retirer ma candidature
          </Bouton>
          <Confirmation
            ouverte={retrait}
            fermer={() => setRetrait(false)}
            titre="Retirer cette candidature ?"
            texte="Le recruteur sera prévenu et vous ne pourrez plus postuler à cette offre."
            libelle="Retirer"
            danger
            confirmer={async () => {
              await api.post(`/api/candidat/candidatures/${data.id}/retirer`)
              toast('Candidature retirée.')
              recharger()
            }}
          />
        </div>
      )}
    </div>
  )
}
