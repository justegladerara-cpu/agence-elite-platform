import { Link } from 'react-router-dom'
import { AlertCircle, BriefcaseBusiness, CalendarClock, Clock, Plus, Users } from 'lucide-react'
import { ETAPES_ACTIVES } from '../../../commun/referentiels'
import { useDonnees } from '../../api'
import { Avatar, Badge, Carte, EnTete, Erreur, LienBouton, PageChargement, Score, Stat, Vide } from '../../composants/ui'
import { dateCourte, dateLongue, etape, ilYa, tonEtape } from '../../format'

const SOURCES: Record<string, string> = { site: 'Site Elite Emploi', invitation: 'Invitation', recruteur: 'Ajout recruteur', null: 'Site Elite Emploi' }

export function TableauRecruteur() {
  const { data, erreur, recharger } = useDonnees('/api/recruteur/tableau-de-bord')
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const n = (arr: any[], cle: string, val: string) => arr.find((x) => x[cle] === val)?.n ?? 0
  const enCours = ETAPES_ACTIVES.filter((e) => e !== 'embauche').reduce((s, e) => s + n(data.etapes, 'etape', e), 0)
  const maxEtape = Math.max(1, ...ETAPES_ACTIVES.map((e) => n(data.etapes, 'etape', e)))
  const jours: { jour: string; n: number }[] = []
  for (let i = 29; i >= 0; i--) {
    const j = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    jours.push({ jour: j, n: data.parJour.find((x: any) => x.jour === j)?.n ?? 0 })
  }
  const maxJour = Math.max(1, ...jours.map((j) => j.n))
  const total30 = jours.reduce((s, j) => s + j.n, 0)
  const totalSources = data.sources.reduce((s: number, x: any) => s + x.n, 0)

  return (
    <div className="space-y-6">
      <EnTete
        titre={data.entreprise.nom}
        description="Vue d’ensemble de vos recrutements."
        actions={
          <LienBouton to="/recruteur/offres/nouvelle" icone={<Plus className="h-4 w-4" />}>
            Nouvelle offre
          </LienBouton>
        }
      />
      {data.entreprise.statut === 'en_attente' && (
        <div className="flex gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>Votre compte entreprise est en cours de vérification par Agence Elite. Vous pouvez préparer vos offres : elles seront publiées après validation.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Offres en ligne" valeur={n(data.offres, 'statut', 'publiee')} detail={`${n(data.offres, 'statut', 'en_validation')} en validation · ${n(data.offres, 'statut', 'brouillon')} brouillon(s)`} icone={<BriefcaseBusiness className="h-4 w-4" />} />
        <Stat label="Candidatures en cours" valeur={enCours} detail={`${n(data.etapes, 'etape', 'nouvelle')} nouvelle(s) à étudier`} icone={<Users className="h-4 w-4" />} />
        <Stat label="Entretiens à venir" valeur={data.entretiens.length} icone={<CalendarClock className="h-4 w-4" />} />
        <Stat label="Délai moyen d’embauche" valeur={data.delaiEmbaucheJours !== null ? `${data.delaiEmbaucheJours} j` : '—'} detail={`${n(data.etapes, 'etape', 'embauche')} embauche(s)`} icone={<Clock className="h-4 w-4" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Carte titre="Candidatures reçues (30 jours)" sousTitre={`${total30} au total`} className="lg:col-span-2">
          <div className="flex h-40 items-end gap-[3px]" role="img" aria-label={`${total30} candidatures sur 30 jours`}>
            {jours.map((j) => (
              <div key={j.jour} className="group relative flex-1">
                <div className="w-full rounded-t-sm bg-marine-600 transition-colors group-hover:bg-marine-800" style={{ height: `${Math.max(j.n ? 6 : 2, (j.n / maxJour) * 150)}px`, opacity: j.n ? 1 : 0.15 }} />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-marine-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">
                  {dateCourte(j.jour)} : {j.n}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-slate-400">
            <span>{dateCourte(jours[0].jour)}</span>
            <span>Aujourd’hui</span>
          </div>
        </Carte>
        <Carte titre="Entonnoir">
          <div className="space-y-2.5">
            {ETAPES_ACTIVES.map((e) => (
              <Link key={e} to={`/recruteur/candidatures?etape=${e}`} className="group block">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-600 group-hover:text-marine-800">{etape(e)}</span>
                  <span className="font-medium tabular-nums text-marine-900">{n(data.etapes, 'etape', e)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full bg-marine-600" style={{ width: `${(100 * n(data.etapes, 'etape', e)) / maxEtape}%` }} />
                </div>
              </Link>
            ))}
          </div>
        </Carte>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Carte titre="Dernières candidatures" pad={false} className="lg:col-span-2" actions={<Link to="/recruteur/candidatures" className="lien text-sm">Tout voir</Link>}>
          {data.recentes.length ? (
            <ul className="divide-y divide-slate-100">
              {data.recentes.map((r: any) => (
                <li key={r.id}>
                  <Link to={`/recruteur/candidatures/${r.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50">
                    <Avatar nom={r.nom} taille="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-marine-900">{r.nom}</p>
                      <p className="truncate text-xs text-slate-500">{r.titre}</p>
                    </div>
                    <Badge ton={tonEtape(r.etape)}>{etape(r.etape)}</Badge>
                    <Score valeur={r.score} />
                    <span className="hidden w-20 text-right text-xs text-slate-400 sm:block">{ilYa(r.cree_le)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Vide titre="Aucune candidature pour l’instant" texte="Publiez une offre pour recevoir des candidatures." />
          )}
        </Carte>
        <div className="space-y-6">
          <Carte titre="Prochains entretiens" pad={false}>
            {data.entretiens.length ? (
              <ul className="divide-y divide-slate-100">
                {data.entretiens.map((e: any) => (
                  <li key={e.id} className="px-5 py-3">
                    <p className="text-sm font-medium text-marine-900">{e.nom}</p>
                    <p className="text-xs text-slate-500 first-letter:uppercase">{dateLongue(e.debut)}</p>
                    {e.statut === 'confirme' ? <Badge ton="vert" className="mt-1">Confirmé</Badge> : <Badge ton="orange" className="mt-1">À confirmer</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-sm text-slate-500">Aucun entretien prévu.</p>
            )}
          </Carte>
          {totalSources > 0 && (
            <Carte titre="Provenance">
              <ul className="space-y-2 text-sm">
                {data.sources.map((s: any) => (
                  <li key={String(s.source)} className="flex justify-between">
                    <span className="text-slate-600">{SOURCES[String(s.source)] ?? s.source}</span>
                    <span className="tabular-nums text-slate-900">{Math.round((100 * s.n) / totalSources)} %</span>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </div>
      </div>

      {data.performance.length > 0 && (
        <Carte titre="Performance des offres" pad={false}>
          <div className="overflow-x-auto">
            <table className="tableau">
              <thead>
                <tr>
                  <th>Offre</th>
                  <th className="text-right">Vues</th>
                  <th className="text-right">Candidatures</th>
                  <th className="text-right">Taux</th>
                  <th className="text-right">Entretien et plus</th>
                  <th className="text-right">Score moyen</th>
                </tr>
              </thead>
              <tbody>
                {data.performance.map((o: any) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/recruteur/candidatures?offre=${o.id}`} className="font-medium text-marine-900 hover:underline">
                        {o.titre}
                      </Link>
                    </td>
                    <td className="text-right tabular-nums">{o.vues}</td>
                    <td className="text-right tabular-nums">{o.candidatures}</td>
                    <td className="text-right tabular-nums">{o.vues ? `${Math.round((100 * o.candidatures) / o.vues)} %` : '—'}</td>
                    <td className="text-right tabular-nums">{o.avancees ?? 0}</td>
                    <td className="text-right tabular-nums">{o.score_moyen ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Carte>
      )}
    </div>
  )
}
