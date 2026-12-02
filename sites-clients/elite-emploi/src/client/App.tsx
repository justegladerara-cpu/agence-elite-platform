import { lazy, ReactNode, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { GabaritEspace, GabaritPublic, espaceDe } from './composants/gabarits'
import { PageChargement } from './composants/ui'
import { useSession } from './session'

const p = <T extends Record<string, any>>(f: () => Promise<T>, nom: keyof T) => lazy(() => f().then((m) => ({ default: m[nom] })))

// Public
const Accueil = p(() => import('./pages/public/Accueil'), 'Accueil')
const Offres = p(() => import('./pages/public/Offres'), 'Offres')
const Offre = p(() => import('./pages/public/Offre'), 'Offre')
const OffreExterne = p(() => import('./pages/public/OffreExterne'), 'OffreExterne')
const Entreprises = p(() => import('./pages/public/Entreprises'), 'Entreprises')
const Entreprise = p(() => import('./pages/public/Entreprises'), 'Entreprise')
const Repertoire = p(() => import('./pages/public/Repertoire'), 'Repertoire')
const FicheRepertoire = p(() => import('./pages/public/Repertoire'), 'FicheRepertoire')
const DemandesRecruteur = p(() => import('./pages/recruteur/Sourcing'), 'DemandesRecruteur')
const FormulaireDemande = p(() => import('./pages/recruteur/Sourcing'), 'FormulaireDemande')
const DemandeRecruteur = p(() => import('./pages/recruteur/Sourcing'), 'DemandeRecruteur')
const DossiersRecus = p(() => import('./pages/recruteur/Sourcing'), 'DossiersRecus')
const DossierRecu = p(() => import('./pages/recruteur/Sourcing'), 'DossierRecu')
const DemandesAdmin = p(() => import('./pages/admin/Sourcing'), 'DemandesAdmin')
const DemandeAdmin = p(() => import('./pages/admin/Sourcing'), 'DemandeAdmin')
const RepertoireAdmin = p(() => import('./pages/admin/Sourcing'), 'RepertoireAdmin')
const Recruter = p(() => import('./pages/public/Recruter'), 'Recruter')
const CatalogueTests = p(() => import('./pages/public/CatalogueTests'), 'CatalogueTests')
const Connexion = p(() => import('./pages/public/Connexion'), 'Connexion')
const Inscription = p(() => import('./pages/public/Connexion'), 'Inscription')
const NouveauMotDePasse = p(() => import('./pages/public/Connexion'), 'NouveauMotDePasse')
const Legal = p(() => import('./pages/public/Legal'), 'Legal')
// Commun
const Messages = p(() => import('./pages/commun/Messages'), 'Messages')
const Notifications = p(() => import('./pages/commun/Notifications'), 'Notifications')
const Compte = p(() => import('./pages/commun/Compte'), 'Compte')
// Candidat
const TableauCandidat = p(() => import('./pages/candidat/Tableau'), 'TableauCandidat')
const Profil = p(() => import('./pages/candidat/Profil'), 'Profil')
const MesCandidatures = p(() => import('./pages/candidat/Candidatures'), 'MesCandidatures')
const MaCandidature = p(() => import('./pages/candidat/Candidatures'), 'MaCandidature')
const MesTests = p(() => import('./pages/candidat/Tests'), 'MesTests')
const Passage = p(() => import('./pages/candidat/Tests'), 'Passage')
const MesEntretiens = p(() => import('./pages/candidat/Entretiens'), 'MesEntretiens')
const Favoris = p(() => import('./pages/candidat/Recherche'), 'Favoris')
const Alertes = p(() => import('./pages/candidat/Recherche'), 'Alertes')
// Entreprise
const TableauRecruteur = p(() => import('./pages/recruteur/Tableau'), 'TableauRecruteur')
const OffresRecruteur = p(() => import('./pages/recruteur/Offres'), 'OffresRecruteur')
const EditeurOffre = p(() => import('./pages/recruteur/Offres'), 'EditeurOffre')
const Pipeline = p(() => import('./pages/recruteur/Pipeline'), 'Pipeline')
const FicheCandidature = p(() => import('./pages/recruteur/Fiche'), 'FicheCandidature')
const EntretiensRecruteur = p(() => import('./pages/recruteur/Entretiens'), 'EntretiensRecruteur')
const Studio = p(() => import('./pages/recruteur/Studio'), 'Studio')
const EditeurTest = p(() => import('./pages/recruteur/Studio'), 'EditeurTest')
const ResultatsTest = p(() => import('./pages/recruteur/Studio'), 'ResultatsTest')
const CopiePassage = p(() => import('./pages/recruteur/Studio'), 'CopiePassage')
const Talents = p(() => import('./pages/recruteur/Talents'), 'Talents')
const FicheTalent = p(() => import('./pages/recruteur/Talents'), 'FicheTalent')
const MonEntreprise = p(() => import('./pages/recruteur/Entreprise'), 'MonEntreprise')
// Administration
const TableauAdmin = p(() => import('./pages/admin/Admin'), 'TableauAdmin')
const Utilisateurs = p(() => import('./pages/admin/Admin'), 'Utilisateurs')
const EntreprisesAdmin = p(() => import('./pages/admin/Admin'), 'EntreprisesAdmin')
const OffresAdmin = p(() => import('./pages/admin/Admin'), 'OffresAdmin')
const Journal = p(() => import('./pages/admin/Admin'), 'Journal')
const Parametres = p(() => import('./pages/admin/Admin'), 'Parametres')
const Veille = p(() => import('./pages/admin/Veille'), 'Veille')
const TalentPool = p(() => import('./pages/admin/TalentPool'), 'TalentPool')
const Match = p(() => import('./pages/admin/TalentPool'), 'Match')
const Dossiers = p(() => import('./pages/admin/TalentPool'), 'Dossiers')
const Dossier = p(() => import('./pages/admin/TalentPool'), 'Dossier')

function Protege({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { user, pret } = useSession()
  const loc = useLocation()
  if (!pret)
    return (
      <div className="mx-auto max-w-5xl p-8">
        <PageChargement />
      </div>
    )
  if (!user) return <Navigate to={`/connexion?suite=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  if (!roles.includes(user.role)) return <Navigate to={espaceDe(user.role)} replace />
  const compte = `${roles.length === 1 && roles[0] === 'admin' ? '/admin' : roles.includes('recruteur') ? '/recruteur' : '/espace'}/compte`
  if (user.mdp_a_changer && !loc.pathname.endsWith('/compte')) return <Navigate to={compte} replace />
  return <>{children}</>
}

const Attente = ({ children }: { children: ReactNode }) => <Suspense fallback={<PageChargement />}>{children}</Suspense>

function Introuvable() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-sm font-semibold text-marine-500">Erreur 404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page introuvable</h1>
      <p className="mt-2 text-sm text-slate-500">Cette adresse n’existe pas ou plus.</p>
      <a href="/" className="lien mt-6 inline-block text-sm">
        Revenir à l’accueil
      </a>
    </div>
  )
}

export function App() {
  return (
    <Suspense fallback={<div className="p-8"><PageChargement /></div>}>
      <Routes>
        <Route element={<GabaritPublic />}>
          <Route index element={<Attente><Accueil /></Attente>} />
          <Route path="offres" element={<Attente><Offres /></Attente>} />
          <Route path="offres/:id" element={<Attente><Offre /></Attente>} />
          <Route path="offres/externe/:id" element={<Attente><OffreExterne /></Attente>} />
          <Route path="entreprises" element={<Attente><Entreprises /></Attente>} />
          <Route path="entreprises/:slug" element={<Attente><Entreprise /></Attente>} />
          <Route path="repertoire" element={<Attente><Repertoire /></Attente>} />
          <Route path="repertoire/:slug" element={<Attente><FicheRepertoire /></Attente>} />
          <Route path="recruter" element={<Attente><Recruter /></Attente>} />
          <Route path="tests" element={<Attente><CatalogueTests /></Attente>} />
          <Route path="connexion" element={<Attente><Connexion /></Attente>} />
          <Route path="inscription" element={<Attente><Inscription /></Attente>} />
          <Route path="mot-de-passe/nouveau" element={<Attente><NouveauMotDePasse /></Attente>} />
          <Route path="legal/:page" element={<Attente><Legal /></Attente>} />
          <Route path="*" element={<Introuvable />} />
        </Route>

        <Route path="espace/tests/passage/:id" element={<Protege roles={['candidat']}><Attente><Passage /></Attente></Protege>} />
        <Route path="espace" element={<Protege roles={['candidat']}><GabaritEspace role="candidat" /></Protege>}>
          <Route index element={<Attente><TableauCandidat /></Attente>} />
          <Route path="profil" element={<Attente><Profil /></Attente>} />
          <Route path="candidatures" element={<Attente><MesCandidatures /></Attente>} />
          <Route path="candidatures/:id" element={<Attente><MaCandidature /></Attente>} />
          <Route path="tests" element={<Attente><MesTests /></Attente>} />
          <Route path="entretiens" element={<Attente><MesEntretiens /></Attente>} />
          <Route path="messages" element={<Attente><Messages /></Attente>} />
          <Route path="messages/:id" element={<Attente><Messages /></Attente>} />
          <Route path="favoris" element={<Attente><Favoris /></Attente>} />
          <Route path="alertes" element={<Attente><Alertes /></Attente>} />
          <Route path="notifications" element={<Attente><Notifications /></Attente>} />
          <Route path="compte" element={<Attente><Compte /></Attente>} />
        </Route>

        <Route path="recruteur" element={<Protege roles={['recruteur', 'admin']}><GabaritEspace role="recruteur" /></Protege>}>
          <Route index element={<Attente><TableauRecruteur /></Attente>} />
          <Route path="offres" element={<Attente><OffresRecruteur /></Attente>} />
          <Route path="offres/nouvelle" element={<Attente><EditeurOffre /></Attente>} />
          <Route path="offres/:id" element={<Attente><EditeurOffre /></Attente>} />
          <Route path="candidatures" element={<Attente><Pipeline /></Attente>} />
          <Route path="candidatures/:id" element={<Attente><FicheCandidature /></Attente>} />
          <Route path="entretiens" element={<Attente><EntretiensRecruteur /></Attente>} />
          <Route path="demandes" element={<Attente><DemandesRecruteur /></Attente>} />
          <Route path="demandes/nouvelle" element={<Attente><FormulaireDemande /></Attente>} />
          <Route path="demandes/:id" element={<Attente><DemandeRecruteur /></Attente>} />
          <Route path="demandes/:id/modifier" element={<Attente><FormulaireDemande /></Attente>} />
          <Route path="dossiers" element={<Attente><DossiersRecus /></Attente>} />
          <Route path="dossiers/:id" element={<Attente><DossierRecu /></Attente>} />
          <Route path="messages" element={<Attente><Messages /></Attente>} />
          <Route path="messages/:id" element={<Attente><Messages /></Attente>} />
          <Route path="studio" element={<Attente><Studio /></Attente>} />
          <Route path="studio/:id" element={<Attente><EditeurTest /></Attente>} />
          <Route path="studio/:id/resultats" element={<Attente><ResultatsTest /></Attente>} />
          <Route path="studio/passages/:id" element={<Attente><CopiePassage /></Attente>} />
          <Route path="talents" element={<Attente><Talents /></Attente>} />
          <Route path="talents/:id" element={<Attente><FicheTalent /></Attente>} />
          <Route path="entreprise" element={<Attente><MonEntreprise /></Attente>} />
          <Route path="notifications" element={<Attente><Notifications /></Attente>} />
          <Route path="compte" element={<Attente><Compte /></Attente>} />
        </Route>

        <Route path="admin" element={<Protege roles={['admin']}><GabaritEspace role="admin" /></Protege>}>
          <Route index element={<Attente><TableauAdmin /></Attente>} />
          <Route path="utilisateurs" element={<Attente><Utilisateurs /></Attente>} />
          <Route path="entreprises" element={<Attente><EntreprisesAdmin /></Attente>} />
          <Route path="offres" element={<Attente><OffresAdmin /></Attente>} />
          <Route path="veille" element={<Attente><Veille /></Attente>} />
          <Route path="demandes" element={<Attente><DemandesAdmin /></Attente>} />
          <Route path="demandes/:id" element={<Attente><DemandeAdmin /></Attente>} />
          <Route path="repertoire" element={<Attente><RepertoireAdmin /></Attente>} />
          <Route path="talents" element={<Attente><TalentPool /></Attente>} />
          <Route path="match" element={<Attente><Match /></Attente>} />
          <Route path="dossiers" element={<Attente><Dossiers /></Attente>} />
          <Route path="dossiers/:id" element={<Attente><Dossier /></Attente>} />
          <Route path="journal" element={<Attente><Journal /></Attente>} />
          <Route path="parametres" element={<Attente><Parametres /></Attente>} />
          <Route path="notifications" element={<Attente><Notifications /></Attente>} />
          <Route path="compte" element={<Attente><Compte /></Attente>} />
        </Route>
      </Routes>
    </Suspense>
  )
}
