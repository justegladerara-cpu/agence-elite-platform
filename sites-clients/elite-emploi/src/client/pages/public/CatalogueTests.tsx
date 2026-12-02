import { DIFFICULTES } from '../../../commun/referentiels'
import { ClipboardCheck, Timer, Target } from 'lucide-react'
import { useDonnees } from '../../api'
import { LienBouton, Squelette } from '../../composants/ui'
import { useSession } from '../../session'

export function CatalogueTests() {
  const { data } = useDonnees<any[]>('/api/catalogue-tests')
  const { user } = useSession()
  const parCategorie = (data ?? []).reduce<Record<string, any[]>>((acc, t) => ((acc[t.categorie ?? 'Autres'] ??= []).push(t), acc), {})
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold">Tests de compétences</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Des tests courts et chronométrés, conçus par Agence Elite. La note est calculée immédiatement et s’affiche sur votre profil : les recruteurs la voient quand vous postulez. Chaque test peut être repassé après 30 jours.
        </p>
        <div className="mt-5">
          <LienBouton to={user?.role === 'candidat' ? '/espace/tests' : '/inscription'}>{user?.role === 'candidat' ? 'Passer un test' : 'Créer un compte pour passer les tests'}</LienBouton>
        </div>
      </div>
      {!data ? (
        <div className="mt-8 carte p-5">
          <Squelette lignes={5} />
        </div>
      ) : (
        Object.entries(parCategorie).map(([cat, tests]) => (
          <section key={cat} className="mt-10">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{cat}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tests.map((t) => (
                <div key={t.id} className="carte p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-marine-50 text-marine-700">
                      <ClipboardCheck className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-marine-900">{t.titre}</h3>
                      <p className="mt-1 text-sm text-slate-600">{t.description}</p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Timer className="h-3.5 w-3.5" /> {t.duree_minutes} min
                        </span>
                        <span>{t.questions} questions</span>
                        {t.niveau && <span>Niveau {(DIFFICULTES[t.niveau] ?? t.niveau).toLowerCase()}</span>}
                        <span className="flex items-center gap-1">
                          <Target className="h-3.5 w-3.5" /> réussite à {t.seuil} %
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
