import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BarChart3, BriefcaseBusiness, CalendarCheck2, ClipboardCheck, FileSearch, MapPin, Search, ShieldCheck, Users } from 'lucide-react'
import { PAYS } from '../../../commun/referentiels'
import { useDonnees } from '../../api'
import { CarteOffre } from '../../composants/offres'
import { CarteOffreExterne } from '../../composants/externes'
import { LienBouton, Squelette } from '../../composants/ui'
import { nomPays } from '../../../commun/referentiels'
import { useCompteur } from '../../animations'

function Compteur({ v }: { v: number }) {
  return <>{useCompteur(v).toLocaleString('fr-FR')}</>
}

export function Accueil() {
  const { data } = useDonnees('/api/accueil')
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [pays, setPays] = useState('')
  const chercher = (e: FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (pays) p.set('pays', pays)
    nav(`/offres?${p}`)
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-marine-50/70 to-white">
        <img src="/elite-emploi-icone.png" alt="" aria-hidden="true" className="pointer-events-none absolute -right-24 top-10 hidden w-[460px] opacity-[.07] lg:block xl:right-0" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:pb-20 lg:pt-20">
          <div className="max-w-3xl">
            <p className="cascade mb-4 inline-flex items-center gap-2 rounded-full border border-marine-200 bg-white px-3 py-1 text-xs font-medium text-marine-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Plateforme de recrutement d’Agence Elite
            </p>
            <h1 className="cascade text-[28px] font-semibold leading-[1.15] xs:text-3xl sm:text-4xl lg:text-[46px]">Le bon poste pour les candidats. Les bons profils pour les entreprises.</h1>
            <p className="cascade mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Offres d’emploi vérifiées, tests de compétences, suivi des candidatures et gestion complète des recrutements, au Congo et à l’international.
            </p>
          </div>
          <form onSubmit={chercher} className="cascade mt-8 flex max-w-3xl flex-col gap-2 rounded-lg border border-slate-200 bg-white p-2 shadow-carte sm:flex-row">
            <label className="flex flex-1 items-center gap-2 px-3">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Métier, compétence, entreprise…" className="h-10 w-full border-0 bg-transparent text-sm outline-none" />
            </label>
            <label className="flex items-center gap-2 border-t border-slate-100 px-3 sm:border-l sm:border-t-0">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <select value={pays} onChange={(e) => setPays(e.target.value)} className="h-10 w-full border-0 bg-transparent text-sm text-slate-700 outline-none sm:w-44">
                <option value="">Tous les pays</option>
                {PAYS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.nom}
                  </option>
                ))}
              </select>
            </label>
            <button className="h-11 rounded-md bg-marine-800 px-6 text-sm font-medium text-white transition hover:bg-marine-900 active:scale-[.98] sm:h-10">Rechercher</button>
          </form>
          <dl className="cascade mt-10 grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              ['Offres en ligne', data?.chiffres.offres],
              ['Entreprises', data?.chiffres.entreprises],
              ['Candidats inscrits', data?.chiffres.candidats],
              ['Tests disponibles', data?.chiffres.tests],
            ].map(([l, v]) => (
              <div key={l as string}>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{l}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums text-marine-900">{data ? <Compteur v={Number(v ?? 0)} /> : '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="revele mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Offres récentes</h2>
            <p className="mt-1 text-sm text-slate-500">Postulez en ligne, suivez votre candidature et passez les tests demandés.</p>
          </div>
          <Link to="/offres" className="lien hidden items-center gap-1 text-sm sm:flex">
            Toutes les offres <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {!data ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="carte p-5">
                <Squelette lignes={3} />
              </div>
            ))}
          </div>
        ) : data.offres.length || data.offres_externes?.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {data.offres.map((o: any) => (
              <div key={o.id} className="cascade">
                <CarteOffre o={o} />
              </div>
            ))}
            {(data.offres_externes ?? []).map((o: any) => (
              <div key={o.id} className="cascade">
                <CarteOffreExterne o={o} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Aucune offre en ligne pour le moment.</p>
        )}
        {data && data.chiffres.offres > 0 && (
          <div className="mt-6 text-center">
            <LienBouton to="/offres" variante="secondaire">
              Voir les {data.chiffres.offres.toLocaleString('fr-FR')} offres
            </LienBouton>
          </div>
        )}
        {data && (data.metiers.length > 0 || data.villes.length > 0) && (
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {data.metiers.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-700">Par métier</h3>
                <div className="flex flex-wrap gap-2">
                  {data.metiers.map((m: any) => (
                    <Link key={m.metier} to={`/offres?metier=${encodeURIComponent(m.metier)}`} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:border-marine-300 hover:text-marine-800">
                      {m.metier} <span className="text-slate-400">· {m.n}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {data.villes.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-700">Par ville</h3>
                <div className="flex flex-wrap gap-2">
                  {data.villes.map((v: any) => (
                    <Link key={v.ville + v.pays} to={`/offres?ville=${encodeURIComponent(v.ville)}`} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:border-marine-300 hover:text-marine-800">
                      {v.ville}, {nomPays(v.pays)} <span className="text-slate-400">· {v.n}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div className="revele">
            <p className="text-xs font-semibold uppercase tracking-wider text-marine-500">Candidats</p>
            <h2 className="mt-2 text-xl font-semibold">Un espace pour piloter votre recherche</h2>
            <ul className="mt-6 space-y-4">
              {[
                [<FileSearch key="a" className="h-5 w-5" />, 'Profil complet et CV', 'Expériences, formations, compétences et langues : un profil que les recruteurs lisent en un coup d’œil.'],
                [<ClipboardCheck key="b" className="h-5 w-5" />, 'Tests de compétences', 'Treize tests conçus par Agence Elite, notés immédiatement. Vos résultats renforcent vos candidatures.'],
                [<CalendarCheck2 key="c" className="h-5 w-5" />, 'Suivi en temps réel', 'Étapes de chaque candidature, entretiens à confirmer, messages des recruteurs, alertes emploi.'],
              ].map(([i, t, d]) => (
                <li key={t as string} className="group flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-marine-700 shadow-sm ring-1 ring-slate-200 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-accent-600">{i}</span>
                  <div>
                    <p className="text-sm font-semibold text-marine-900">{t}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
            <LienBouton to="/inscription" className="mt-8" icone={<ArrowRight className="h-4 w-4" />}>
              Créer mon profil candidat
            </LienBouton>
          </div>
          <div className="revele revele-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-marine-500">Entreprises</p>
            <h2 className="mt-2 text-xl font-semibold">Toute la chaîne de recrutement, au même endroit</h2>
            <ul className="mt-6 space-y-4">
              {[
                [<BriefcaseBusiness key="a" className="h-5 w-5" />, 'Offres et suivi des candidatures', 'Publiez, triez par score d’adéquation, faites avancer chaque candidat d’une étape à l’autre.'],
                [<ClipboardCheck key="b" className="h-5 w-5" />, 'Studio de tests', 'Créez vos propres tests ou utilisez la bibliothèque, envoyez-les et analysez les résultats.'],
                [<Users key="c" className="h-5 w-5" />, 'Entretiens, évaluations et talents', 'Planifiez, évaluez à plusieurs avec une grille commune, constituez vos viviers de talents.'],
                [<BarChart3 key="d" className="h-5 w-5" />, 'Pilotage', 'Tableaux de bord : volumes, sources, délais de recrutement et performance des offres.'],
              ].map(([i, t, d]) => (
                <li key={t as string} className="group flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-marine-700 shadow-sm ring-1 ring-slate-200 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-accent-600">{i}</span>
                  <div>
                    <p className="text-sm font-semibold text-marine-900">{t}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
            <LienBouton to="/recruter" variante="secondaire" className="mt-8" icone={<ArrowRight className="h-4 w-4" />}>
              Découvrir l’offre entreprises
            </LienBouton>
          </div>
        </div>
      </section>
    </>
  )
}
