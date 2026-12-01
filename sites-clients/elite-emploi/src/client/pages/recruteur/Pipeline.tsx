import { DragEvent, FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ClipboardCheck, Columns3, List, MessageSquare, Search, Star } from 'lucide-react'
import { ETAPES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Avatar, Badge, EnTete, Erreur, PageChargement, Score, Selection, Vide, cx } from '../../composants/ui'
import { etape, ilYa, lieu, tonEtape } from '../../format'
import { useSession } from '../../session'

const COLONNES = ETAPES.filter((e) => e.code !== 'retiree')

export function Pipeline() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const { toast, entreprise, user } = useSession()
  const [vue, setVue] = useState<'kanban' | 'liste'>(() => {
    try {
      return (localStorage.getItem('ee-vue-pipeline') as 'kanban' | 'liste') || 'kanban'
    } catch {
      return 'kanban'
    }
  })
  const [q, setQ] = useState(params.get('q') ?? '')
  const [survol, setSurvol] = useState<string | null>(null)
  const filtre = new URLSearchParams()
  for (const k of ['offre', 'q']) if (params.get(k)) filtre.set(k, params.get(k)!)
  if (vue === 'liste' && params.get('etape')) filtre.set('etape', params.get('etape')!)
  const { data, erreur, recharger, setData } = useDonnees<any[]>(`/api/recruteur/candidatures?${filtre}`, [filtre.toString()])
  const { data: offres } = useDonnees<any[]>('/api/recruteur/offres')
  const lecteur = entreprise?.role === 'lecteur' && user?.role !== 'admin'

  const changerVue = (v: 'kanban' | 'liste') => {
    setVue(v)
    try {
      localStorage.setItem('ee-vue-pipeline', v)
    } catch {
      /* stockage indisponible */
    }
  }
  const maj = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p)
  }
  const chercher = (e: FormEvent) => (e.preventDefault(), maj('q', q.trim()))
  const deposer = async (e: DragEvent, cible: string) => {
    e.preventDefault()
    setSurvol(null)
    const id = e.dataTransfer.getData('text/plain')
    const c = data?.find((x) => x.id === id)
    if (!c || c.etape === cible || c.etape === 'retiree' || lecteur) return
    setData(data!.map((x) => (x.id === id ? { ...x, etape: cible } : x)))
    try {
      await api.post(`/api/recruteur/candidatures/${id}/etape`, { etape: cible })
      toast(`${c.nom} : ${etape(cible)}.`)
    } catch (err) {
      toast((err as Error).message, 'erreur')
      recharger()
    }
  }

  const carte = (c: any, deplacable: boolean) => (
    <div
      key={c.id}
      draggable={deplacable}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
      onClick={() => nav(`/recruteur/candidatures/${c.id}`)}
      className={cx('cursor-pointer rounded-md border border-slate-200 bg-white p-3 shadow-sm transition hover:border-marine-300 hover:shadow-carte', deplacable && 'active:cursor-grabbing')}
    >
      <div className="flex items-start gap-2.5">
        <Avatar nom={c.nom} taille="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-marine-900">{c.nom}</p>
          <p className="truncate text-xs text-slate-500">{c.profil_titre || lieu(c.ville, c.pays) || '—'}</p>
        </div>
        <Score valeur={c.score} />
      </div>
      {!params.get('offre') && <p className="mt-2 truncate text-xs text-slate-500">{c.offre}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
        {c.tests_en_attente > 0 && (
          <span className="flex items-center gap-0.5 text-amber-700">
            <ClipboardCheck className="h-3 w-3" /> test en attente
          </span>
        )}
        {c.resultat_tests !== null && <span className="flex items-center gap-0.5"><ClipboardCheck className="h-3 w-3" /> {c.resultat_tests} %</span>}
        {c.evaluation !== null && (
          <span className="flex items-center gap-0.5">
            <Star className="h-3 w-3" /> {c.evaluation}/5
          </span>
        )}
        {c.notes > 0 && (
          <span className="flex items-center gap-0.5">
            <MessageSquare className="h-3 w-3" /> {c.notes}
          </span>
        )}
        <span className="ml-auto">{ilYa(c.cree_le)}</span>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      <EnTete titre="Candidatures" description={lecteur ? 'Consultation des candidatures.' : 'Faites glisser une carte pour changer l’étape, ou ouvrez la fiche pour tout le détail.'} />
      <div className="flex flex-wrap items-center gap-2">
        <Selection className="w-full sm:w-72" value={params.get('offre') ?? ''} onChange={(e) => maj('offre', e.target.value)}>
          <option value="">Toutes les offres</option>
          {(offres ?? []).map((o) => (
            <option key={o.id} value={o.id}>
              {o.titre} ({o.candidatures})
            </option>
          ))}
        </Selection>
        <form onSubmit={chercher} className="flex flex-1 items-center">
          <label className="champ flex items-center gap-2 py-0">
            <Search className="h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => q.trim() !== (params.get('q') ?? '') && maj('q', q.trim())} placeholder="Nom, e-mail, titre…" className="h-9 w-full border-0 bg-transparent text-sm outline-none" />
          </label>
        </form>
        {vue === 'liste' && (
          <Selection className="w-44" value={params.get('etape') ?? ''} onChange={(e) => maj('etape', e.target.value)}>
            <option value="">Toutes les étapes</option>
            {ETAPES.map((e) => (
              <option key={e.code} value={e.code}>
                {e.nom}
              </option>
            ))}
          </Selection>
        )}
        <div className="flex rounded-md border border-slate-300 bg-white p-0.5">
          {(
            [
              ['kanban', <Columns3 key="k" className="h-4 w-4" />, 'Colonnes'],
              ['liste', <List key="l" className="h-4 w-4" />, 'Liste'],
            ] as const
          ).map(([v, i, l]) => (
            <button key={v} onClick={() => changerVue(v)} className={cx('flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium', vue === v ? 'bg-marine-800 text-white' : 'text-slate-600 hover:bg-slate-100')} aria-pressed={vue === v}>
              {i} <span className="hidden sm:inline">{l}</span>
            </button>
          ))}
        </div>
      </div>

      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : vue === 'kanban' ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          <div className="flex min-w-max gap-3">
            {COLONNES.map((col) => {
              const items = data.filter((c) => c.etape === col.code)
              return (
                <div
                  key={col.code}
                  onDragOver={(e) => (e.preventDefault(), setSurvol(col.code))}
                  onDragLeave={() => setSurvol(null)}
                  onDrop={(e) => deposer(e, col.code)}
                  className={cx('flex w-64 shrink-0 flex-col rounded-lg bg-slate-100/80 p-2 transition', survol === col.code && 'bg-marine-50 ring-2 ring-marine-300')}
                >
                  <div className="mb-2 flex items-center justify-between px-1.5 pt-1">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">{col.nom}</span>
                    <Badge ton={tonEtape(col.code)}>{items.length}</Badge>
                  </div>
                  <div className="flex min-h-[120px] flex-col gap-2">{items.map((c) => carte(c, !lecteur))}</div>
                </div>
              )
            })}
          </div>
          {data.some((c) => c.etape === 'retiree') && <p className="mt-3 text-xs text-slate-500">{data.filter((c) => c.etape === 'retiree').length} candidature(s) retirée(s) par les candidats, visibles en vue liste.</p>}
        </div>
      ) : data.length ? (
        <div className="carte overflow-x-auto">
          <table className="tableau">
            <thead>
              <tr>
                <th>Candidat</th>
                <th className="hidden md:table-cell">Offre</th>
                <th>Étape</th>
                <th className="text-right">Score</th>
                <th className="hidden text-right lg:table-cell">Tests</th>
                <th className="hidden text-right lg:table-cell">Évaluation</th>
                <th className="hidden lg:table-cell">Reçue</th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id} className="cursor-pointer" onClick={() => nav(`/recruteur/candidatures/${c.id}`)}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <Avatar nom={c.nom} taille="sm" />
                      <div className="min-w-0">
                        <Link to={`/recruteur/candidatures/${c.id}`} className="font-medium text-marine-900 hover:underline" onClick={(e) => e.stopPropagation()}>
                          {c.nom}
                        </Link>
                        <p className="truncate text-xs text-slate-500">{c.profil_titre}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden max-w-[220px] truncate md:table-cell">{c.offre}</td>
                  <td>
                    <Badge ton={tonEtape(c.etape)}>{etape(c.etape)}</Badge>
                  </td>
                  <td className="text-right">
                    <Score valeur={c.score} />
                  </td>
                  <td className="hidden text-right tabular-nums lg:table-cell">{c.resultat_tests !== null ? `${c.resultat_tests} %` : c.tests_en_attente ? 'en attente' : '—'}</td>
                  <td className="hidden text-right tabular-nums lg:table-cell">{c.evaluation !== null ? `${c.evaluation}/5` : '—'}</td>
                  <td className="hidden text-slate-500 lg:table-cell">{ilYa(c.cree_le)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="carte">
          <Vide titre="Aucune candidature" texte="Les candidatures reçues sur vos offres apparaîtront ici." />
        </div>
      )}
    </div>
  )
}
