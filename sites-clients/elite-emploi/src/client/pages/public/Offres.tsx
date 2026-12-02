import { FormEvent, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { CONTRATS, METIERS, PAYS, TELETRAVAIL } from '../../../commun/referentiels'
import { useDonnees } from '../../api'
import { CarteOffre } from '../../composants/offres'
import { CarteOffreExterne } from '../../composants/externes'
import { Bouton, Erreur, Pagination, Selection, Squelette, Vide } from '../../composants/ui'

export function Offres() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [filtres, setFiltres] = useState(false)
  useEffect(() => {
    setQ(params.get('q') ?? '')
  }, [params])
  const { data, erreur, chargement, recharger } = useDonnees(`/api/offres?${params}`, [params.toString()])
  const pe = new URLSearchParams(['q', 'ville', 'pays', 'contrat', 'metier'].filter((k) => params.get(k)).map((k) => [k, params.get(k)!]))
  if (params.get('pe')) pe.set('page', params.get('pe')!)
  const { data: externes } = useDonnees(params.get('teletravail') ? null : `/api/offres-externes?${pe}`, [pe.toString(), params.get('teletravail')])
  const maj = (cle: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(cle, v)
    else p.delete(cle)
    if (cle !== 'page' && cle !== 'pe') (p.delete('page'), p.delete('pe'))
    setParams(p)
  }
  const soumettre = (e: FormEvent) => (e.preventDefault(), maj('q', q.trim()))
  const actifs = ['pays', 'contrat', 'metier', 'teletravail', 'ville'].filter((k) => params.get(k))

  const panneau = (
    <div className="space-y-4">
      <div>
        <label className="etiquette">Pays</label>
        <Selection value={params.get('pays') ?? ''} onChange={(e) => maj('pays', e.target.value)}>
          <option value="">Tous</option>
          {PAYS.map((p) => (
            <option key={p.code} value={p.code}>
              {p.nom}
            </option>
          ))}
        </Selection>
      </div>
      <div>
        <label className="etiquette">Ville</label>
        <input className="champ" defaultValue={params.get('ville') ?? ''} onBlur={(e) => maj('ville', e.target.value.trim())} placeholder="Pointe-Noire…" />
      </div>
      <div>
        <label className="etiquette">Contrat</label>
        <Selection value={params.get('contrat') ?? ''} onChange={(e) => maj('contrat', e.target.value)}>
          <option value="">Tous</option>
          {Object.entries(CONTRATS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Selection>
      </div>
      <div>
        <label className="etiquette">Métier</label>
        <Selection value={params.get('metier') ?? ''} onChange={(e) => maj('metier', e.target.value)}>
          <option value="">Tous</option>
          {METIERS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </Selection>
      </div>
      <div>
        <label className="etiquette">Mode de travail</label>
        <Selection value={params.get('teletravail') ?? ''} onChange={(e) => maj('teletravail', e.target.value)}>
          <option value="">Tous</option>
          {Object.entries(TELETRAVAIL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Selection>
      </div>
      {actifs.length > 0 && (
        <Bouton variante="discret" taille="sm" onClick={() => setParams(params.get('q') ? new URLSearchParams({ q: params.get('q')! }) : new URLSearchParams())} icone={<X className="h-3.5 w-3.5" />}>
          Effacer les filtres
        </Bouton>
      )}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Offres d’emploi</h1>
        <form onSubmit={soumettre} className="mt-4 flex gap-2">
          <label className="champ flex flex-1 items-center gap-2 py-0">
            <Search className="h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Métier, compétence, entreprise…" className="h-10 w-full border-0 bg-transparent text-sm outline-none" />
          </label>
          <Bouton taille="lg">Rechercher</Bouton>
          <Bouton type="button" variante="secondaire" taille="lg" className="lg:hidden" onClick={() => setFiltres(!filtres)} icone={<SlidersHorizontal className="h-4 w-4" />}>
            {actifs.length ? actifs.length : ''}
          </Bouton>
        </form>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={filtres ? 'block' : 'hidden lg:block'}>
          <div className="carte p-4 lg:sticky lg:top-24">{panneau}</div>
        </aside>
        <div>
          <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
            <span>{data ? `${data.total} offre${data.total > 1 ? 's' : ''}` : ' '}</span>
            <select value={params.get('tri') ?? 'recent'} onChange={(e) => maj('tri', e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600">
              <option value="recent">Plus récentes</option>
              <option value="salaire">Salaire le plus élevé</option>
            </select>
          </div>
          {erreur && <Erreur texte={erreur} reessayer={recharger} />}
          {chargement && !data ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="carte p-5">
                  <Squelette lignes={3} />
                </div>
              ))}
            </div>
          ) : data?.items.length ? (
            <div className={`space-y-3 transition-opacity ${chargement ? 'opacity-60' : ''}`}>
              {data.items.map((o: any) => (
                <CarteOffre key={o.id} o={o} />
              ))}
            </div>
          ) : (
            data && (
              <div className="carte">
                <Vide titre="Aucune offre ne correspond" texte="Élargissez votre recherche ou créez une alerte emploi depuis votre espace pour être prévenu des nouvelles offres." />
              </div>
            )
          )}
          {data && <Pagination page={data.page} pages={data.pages} changer={(p) => maj('page', String(p))} />}
          {externes?.items?.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-semibold text-marine-900">Offres repérées sur d’autres sites</h2>
              <p className="mb-3 mt-1 text-sm text-slate-500">
                {externes.total} offre{externes.total > 1 ? 's' : ''} publiée{externes.total > 1 ? 's' : ''} ailleurs, vérifiée{externes.total > 1 ? 's' : ''} par Agence Elite. La source et l’annonce d’origine sont indiquées sur chaque offre.
              </p>
              <div className="space-y-3">
                {externes.items.map((o: any) => (
                  <CarteOffreExterne key={o.id} o={o} />
                ))}
              </div>
              <Pagination page={Number(params.get('pe') ?? 1)} pages={externes.pages} changer={(p) => maj('pe', String(p))} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
