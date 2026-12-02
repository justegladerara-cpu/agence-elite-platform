import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, CalendarClock, ClipboardCheck, Timer } from 'lucide-react'
import { useDonnees } from '../../api'
import { Barre, Carte, EnTete, Erreur, LienBouton, PageChargement, Stat, Vide } from '../../composants/ui'
import { dateLongue, lieu } from '../../format'
import { useSession } from '../../session'
import { ETAPES_ACTIVES } from '../../../commun/referentiels'

export function TableauCandidat() {
  const { user } = useSession()
  const { data, erreur, recharger } = useDonnees('/api/candidat/tableau-de-bord')
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const total = data.candidatures.reduce((s: number, c: any) => s + c.n, 0)
  const enCours = data.candidatures.filter((c: any) => ETAPES_ACTIVES.includes(c.etape) && c.etape !== 'embauche').reduce((s: number, c: any) => s + c.n, 0)
  const comp = data.profil.completude
  return (
    <div className="space-y-6">
      <EnTete titre={`Bonjour ${user?.nom.split(' ')[0] ?? ''}`} description="Votre recherche d’emploi en un coup d’œil." actions={<LienBouton to="/offres">Trouver une offre</LienBouton>} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Candidatures" valeur={total} detail={`${enCours} en cours`} icone={<Briefcase className="h-4 w-4" />} />
        <Stat label="Tests à passer" valeur={data.tests.length} icone={<ClipboardCheck className="h-4 w-4" />} />
        <Stat label="Entretiens à venir" valeur={data.entretiens.length} icone={<CalendarClock className="h-4 w-4" />} />
        <div className="carte p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Profil complété</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-marine-900">{comp.pourcentage} %</div>
          <div className="mt-2">
            <Barre valeur={comp.pourcentage} ton={comp.pourcentage >= 80 ? 'vert' : 'marine'} />
          </div>
        </div>
      </div>

      {comp.pourcentage < 100 && (
        <div className="carte flex flex-wrap items-center justify-between gap-4 border-marine-200 bg-marine-50/50 p-5">
          <div>
            <p className="text-sm font-semibold text-marine-900">Complétez votre profil pour être mieux classé</p>
            <p className="mt-1 text-sm text-slate-600">À ajouter : {comp.manque.join(', ')}.</p>
          </div>
          <LienBouton to="/espace/profil" variante="secondaire">
            Compléter mon profil
          </LienBouton>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Carte titre="Tests demandés" actions={<Link to="/espace/tests" className="lien text-xs">Tous mes tests</Link>} pad={false}>
          {data.tests.length ? (
            <ul className="divide-y divide-slate-100">
              {data.tests.map((t: any) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-marine-900">{t.titre}</p>
                    <p className="truncate text-xs text-slate-500">
                      {t.offre ? `Pour : ${t.offre}` : 'Test demandé'} · <Timer className="inline h-3 w-3" /> {t.duree_minutes} min
                    </p>
                  </div>
                  <LienBouton to="/espace/tests" taille="sm">
                    Passer
                  </LienBouton>
                </li>
              ))}
            </ul>
          ) : (
            <Vide titre="Aucun test en attente" texte="Les tests demandés par les recruteurs apparaîtront ici." />
          )}
        </Carte>
        <Carte titre="Prochains entretiens" actions={<Link to="/espace/entretiens" className="lien text-xs">Tous</Link>} pad={false}>
          {data.entretiens.length ? (
            <ul className="divide-y divide-slate-100">
              {data.entretiens.map((e: any) => (
                <li key={e.id} className="px-5 py-3">
                  <p className="text-sm font-medium text-marine-900">{e.offre}</p>
                  <p className="text-xs capitalize text-slate-500">{dateLongue(e.debut)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Vide titre="Aucun entretien prévu" />
          )}
        </Carte>
      </div>

      <Carte titre="Offres recommandées pour vous" sousTitre="Selon vos compétences, votre titre et votre pays." actions={<Link to="/offres" className="lien flex items-center gap-1 text-xs">Toutes les offres <ArrowRight className="h-3 w-3" /></Link>} pad={false}>
        {data.recommandees.length ? (
          <ul className="divide-y divide-slate-100">
            {data.recommandees.map((o: any) => (
              <li key={o.id}>
                <Link to={o.externe ? `/offres/externe/${o.id}` : `/offres/${o.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-marine-900">
                      {o.titre}
                      {o.externe && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-slate-500">Offre externe</span>}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {o.entreprise_nom} · {lieu(o.ville, o.pays)}
                    </p>
                  </div>
                  {o.pertinence > 0 && <span className="shrink-0 text-xs font-medium text-emerald-700">{o.pertinence} % pertinent</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Vide titre="Pas encore de recommandation" texte="Ajoutez vos compétences dans votre profil." />
        )}
      </Carte>
    </div>
  )
}
