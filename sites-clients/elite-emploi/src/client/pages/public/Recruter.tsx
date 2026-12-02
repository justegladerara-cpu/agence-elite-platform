import { ArrowRight, BarChart3, CalendarClock, CheckCircle2, ClipboardCheck, KanbanSquare, Lock, MessageSquare, Star, Users } from 'lucide-react'
import { LienBouton } from '../../composants/ui'

const FONCTIONS = [
  [KanbanSquare, 'Suivi des candidatures', 'Un tableau par offre, du premier tri à l’embauche. Chaque changement d’étape est tracé et le candidat est prévenu.'],
  [Star, 'Score d’adéquation', 'Chaque candidature reçoit une note sur 100 : compétences communes, résultats aux tests, expérience et profil.'],
  [ClipboardCheck, 'Studio de tests', 'Questions à choix unique ou multiples, vrai ou faux, réponses rédigées. Chronomètre, seuil de réussite, statistiques par question.'],
  [CalendarClock, 'Entretiens et évaluations', 'Planification en visio, par téléphone ou sur site, confirmation par le candidat, grille d’évaluation partagée.'],
  [Users, 'Talents et viviers', 'Recherche dans les profils visibles, favoris, viviers par métier, invitation à postuler.'],
  [MessageSquare, 'Messagerie', 'Échanges avec chaque candidat, rattachés à sa candidature, avec notifications.'],
  [BarChart3, 'Tableaux de bord', 'Volumes, étapes, sources, délai moyen de recrutement, performance de chaque offre.'],
  [Lock, 'Équipe et droits', 'Invitez vos collègues comme responsable, recruteur ou lecteur. Journal de toutes les actions sensibles.'],
] as const

export function Recruter() {
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-b from-marine-50/70 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-marine-500">Elite Emploi pour les entreprises</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">Recrutez plus vite, avec des candidats évalués.</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Publiez vos offres, recevez des candidatures notées, envoyez des tests, organisez les entretiens et décidez en équipe. Agence Elite vérifie chaque entreprise et chaque offre avant publication.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LienBouton to="/inscription?type=recruteur" taille="lg" icone={<ArrowRight className="h-4 w-4" />}>
              Ouvrir un compte entreprise
            </LienBouton>
            <LienBouton to="/connexion" variante="secondaire" taille="lg">
              J’ai déjà un compte
            </LienBouton>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FONCTIONS.map(([Icone, t, d]) => (
            <div key={t} className="carte p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-marine-50 text-marine-700">
                <Icone className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-marine-900">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold">Comment ça marche</h2>
            <ol className="mt-6 space-y-5">
              {[
                ['Créez votre compte entreprise', 'Quelques informations sur votre société. Agence Elite la vérifie, en général sous 24 heures ouvrées.'],
                ['Publiez vos offres', 'Décrivez le poste, les compétences attendues et les tests à passer. L’offre est relue avant publication.'],
                ['Recevez et triez', 'Les candidatures arrivent notées, avec CV, résultats aux tests et message du candidat.'],
                ['Recrutez', 'Entretiens, évaluations, décision : tout est tracé, et chaque candidat est informé.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-marine-800 text-sm font-semibold text-white">{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold text-marine-900">{t}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="carte p-6">
            <h2 className="text-lg font-semibold">Accompagnement Agence Elite</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">Vous préférez déléguer ? Agence Elite peut présélectionner pour vous, faire passer les tests, mener les premiers entretiens et vous présenter une liste courte de profils qualifiés.</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {['Rédaction et diffusion de l’offre', 'Tri, tests et entretiens de présélection', 'Profils qualifiés avec avis du consultant', 'Suivi jusqu’à la prise de poste'].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {x}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-slate-600">
              Contact : <a className="lien" href="mailto:recrutement@agence-elite.fr">recrutement@agence-elite.fr</a> · +242 05 522 29 68
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
