// Gabarits : site public (barre de navigation + pied de page) et espaces connectés (barre latérale).
import { ReactNode, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Briefcase, Building2, CalendarClock, ClipboardCheck, FileText, Gauge, Heart, LayoutDashboard, LogOut, Menu, MessageSquare, ScrollText, Search, Settings, ShieldCheck, Star, UserRound, Users, X, BellRing, FlaskConical, KanbanSquare, Radar, Sparkles, FolderOpen, UsersRound, ClipboardList, Library } from 'lucide-react'
import { useSession } from '../session'
import { useDonnees } from '../api'
import { Avatar, cx } from './ui'

export function Logo({ clair = false }: { clair?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Elite Emploi, accueil">
      <span className={cx('flex shrink-0 items-center justify-center', clair && 'rounded-md bg-white p-1')}>
        <img src="/elite-emploi-icone.png" alt="" className={clair ? 'h-7 w-auto' : 'h-10 w-auto'} />
      </span>
      <span className={cx('text-[15px] font-extrabold uppercase tracking-tight', clair ? 'text-white' : 'text-marine-900')}>
        Elite <span className={clair ? 'text-red-400' : 'text-accent-600'}>Emploi</span>
      </span>
    </Link>
  )
}

export function espaceDe(role?: string) {
  return role === 'admin' ? '/admin' : role === 'recruteur' ? '/recruteur' : '/espace'
}

function DefilerEnHaut() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function GabaritPublic() {
  const { user } = useSession()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    setMenu(false)
  }, [pathname])
  const { data: infos } = useDonnees<Record<string, string>>('/api/parametres-publics')
  const liens = [
    ['/offres', 'Offres d’emploi'],
    ['/repertoire', 'Entreprises'],
    ['/tests', 'Tests de compétences'],
    ['/recruter', 'Recruter'],
  ]
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <DefilerEnHaut />
      {infos?.message_accueil && <div className="bg-marine-900 px-4 py-2 text-center text-xs text-white sm:text-sm">{infos.message_accueil}</div>}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {liens.map(([to, l]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cx(
                    'relative rounded-md px-3 py-2 text-sm font-medium transition-colors after:absolute after:inset-x-3 after:-bottom-[17px] after:h-0.5 after:origin-left after:rounded-full after:bg-accent-600 after:transition-transform after:duration-300',
                    isActive ? 'text-marine-900 after:scale-x-100' : 'text-slate-600 after:scale-x-0 hover:text-marine-900',
                  )
                }
              >
                {l}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to={espaceDe(user.role)} className="flex items-center gap-2 rounded-md border border-slate-200 py-1 pl-1 pr-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <Avatar nom={user.nom} taille="sm" /> Mon espace
              </Link>
            ) : (
              <>
                <Link to="/connexion" className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:text-marine-900">
                  Connexion
                </Link>
                <Link to="/inscription" className="rounded-md bg-marine-800 px-4 py-2 text-sm font-medium text-white hover:bg-marine-900">
                  Créer un compte
                </Link>
              </>
            )}
          </div>
          <button className="-mr-2 rounded-md p-2 text-slate-600 transition active:scale-95 md:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menu && (
          <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] animate-apparition overflow-y-auto border-b border-slate-200 bg-white px-4 py-3 shadow-flottant md:hidden">
            {liens.map(([to, l]) => (
              <NavLink key={to} to={to} className={({ isActive }) => cx('flex items-center rounded-md px-3 py-3 text-[15px] font-medium transition-colors', isActive ? 'bg-marine-50 text-marine-900' : 'text-slate-700 hover:bg-slate-50')}>
                {l}
              </NavLink>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              {user ? (
                <Link to={espaceDe(user.role)} className="col-span-2 rounded-md bg-marine-800 px-4 py-2.5 text-center text-sm font-medium text-white">
                  Mon espace
                </Link>
              ) : (
                <>
                  <Link to="/connexion" className="rounded-md border border-slate-300 px-4 py-2.5 text-center text-sm font-medium text-slate-700">
                    Connexion
                  </Link>
                  <Link to="/inscription" className="rounded-md bg-marine-800 px-4 py-2.5 text-center text-sm font-medium text-white">
                    Créer un compte
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      <main className="flex-1">
        <div key={pathname} className="animate-page">
          <Outlet />
        </div>
      </main>
      <PiedDePage infos={infos} />
    </div>
  )
}

function PiedDePage({ infos }: { infos: Record<string, string> | null }) {
  return (
    <footer className="border-t border-slate-200 bg-marine-950 text-marine-200">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Logo clair />
          <p className="mt-3 text-sm leading-relaxed text-marine-300">La plateforme de recrutement d’Agence Elite : offres, candidatures, tests de compétences et gestion des talents.</p>
          <p className="mt-3 text-sm">
            <span className="block text-xs uppercase tracking-wider text-marine-400">Recrutement</span>
            <a href="mailto:recrutement@agence-elite.fr" className="block hover:text-white">recrutement@agence-elite.fr</a>
          </p>
          <p className="mt-3 text-sm">
            <span className="block text-xs uppercase tracking-wider text-marine-400">Téléphone et WhatsApp</span>
            <a href="tel:+242055222968" className="block hover:text-white">+242 05 522 29 68</a>
          </p>
          {infos?.contact_email && (
            <p className="mt-3 text-sm">
              <a href={`mailto:${infos.contact_email}`} className="block hover:text-white">{infos.contact_email}</a>
            </p>
          )}
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">Candidats</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/offres" className="hover:text-white">Offres d’emploi</Link></li>
            <li><Link to="/tests" className="hover:text-white">Tests de compétences</Link></li>
            <li><Link to="/inscription" className="hover:text-white">Créer mon profil</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">Entreprises</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/recruter" className="hover:text-white">Recruter avec Elite Emploi</Link></li>
            <li><Link to="/inscription?type=recruteur" className="hover:text-white">Ouvrir un compte entreprise</Link></li>
            <li><Link to="/entreprises" className="hover:text-white">Entreprises qui recrutent</Link></li>
            <li><Link to="/repertoire" className="hover:text-white">Répertoire des entreprises au Congo</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">Informations</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/legal/cgu" className="hover:text-white">Conditions d’utilisation</Link></li>
            <li><Link to="/legal/confidentialite" className="hover:text-white">Confidentialité</Link></li>
            <li><Link to="/legal/conditions-recruteurs" className="hover:text-white">Conditions recruteurs</Link></li>
            <li><Link to="/legal/reglement-tests" className="hover:text-white">Règlement des tests</Link></li>
            <li><Link to="/legal/non-discrimination" className="hover:text-white">Non-discrimination</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-marine-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-marine-400 sm:px-6">
          <span>© {new Date().getFullYear()} Agence Elite · Pointe-Noire, République du Congo</span>
          <a href="https://www.agence-elite.fr" className="hover:text-white">www.agence-elite.fr</a>
        </div>
      </div>
    </footer>
  )
}

interface LienMenu {
  to: string
  label: string
  icone: ReactNode
  fin?: boolean
}

const MENUS: Record<string, { titre: string; groupes: { titre?: string; liens: LienMenu[] }[] }> = {
  candidat: {
    titre: 'Espace candidat',
    groupes: [
      {
        liens: [
          { to: '/espace', label: 'Tableau de bord', icone: <LayoutDashboard className="h-4 w-4" />, fin: true },
          { to: '/espace/profil', label: 'Mon profil et CV', icone: <UserRound className="h-4 w-4" /> },
          { to: '/espace/candidatures', label: 'Mes candidatures', icone: <Briefcase className="h-4 w-4" /> },
          { to: '/espace/tests', label: 'Mes tests', icone: <ClipboardCheck className="h-4 w-4" /> },
          { to: '/espace/entretiens', label: 'Mes entretiens', icone: <CalendarClock className="h-4 w-4" /> },
          { to: '/espace/messages', label: 'Messages', icone: <MessageSquare className="h-4 w-4" /> },
        ],
      },
      {
        titre: 'Recherche',
        liens: [
          { to: '/offres', label: 'Trouver une offre', icone: <Search className="h-4 w-4" /> },
          { to: '/espace/favoris', label: 'Offres enregistrées', icone: <Heart className="h-4 w-4" /> },
          { to: '/espace/alertes', label: 'Alertes emploi', icone: <BellRing className="h-4 w-4" /> },
        ],
      },
    ],
  },
  recruteur: {
    titre: 'Espace entreprise',
    groupes: [
      {
        liens: [
          { to: '/recruteur', label: 'Tableau de bord', icone: <LayoutDashboard className="h-4 w-4" />, fin: true },
          { to: '/recruteur/offres', label: 'Offres', icone: <Briefcase className="h-4 w-4" /> },
          { to: '/recruteur/candidatures', label: 'Candidatures', icone: <KanbanSquare className="h-4 w-4" /> },
          { to: '/recruteur/entretiens', label: 'Entretiens', icone: <CalendarClock className="h-4 w-4" /> },
          { to: '/recruteur/messages', label: 'Messages', icone: <MessageSquare className="h-4 w-4" /> },
        ],
      },
      {
        titre: 'Recruter avec Agence Elite',
        liens: [
          { to: '/recruteur/demandes', label: 'Demandes de recrutement', icone: <ClipboardList className="h-4 w-4" /> },
          { to: '/recruteur/dossiers', label: 'Profils présentés', icone: <FolderOpen className="h-4 w-4" /> },
        ],
      },
      {
        titre: 'Outils',
        liens: [
          { to: '/recruteur/studio', label: 'Studio de tests', icone: <FlaskConical className="h-4 w-4" /> },
          { to: '/recruteur/talents', label: 'Talents et viviers', icone: <Star className="h-4 w-4" /> },
          { to: '/recruteur/entreprise', label: 'Entreprise et équipe', icone: <Building2 className="h-4 w-4" /> },
        ],
      },
    ],
  },
  admin: {
    titre: 'Administration',
    groupes: [
      {
        liens: [
          { to: '/admin', label: 'Vue d’ensemble', icone: <Gauge className="h-4 w-4" />, fin: true },
          { to: '/admin/utilisateurs', label: 'Comptes', icone: <Users className="h-4 w-4" /> },
          { to: '/admin/entreprises', label: 'Entreprises', icone: <Building2 className="h-4 w-4" /> },
          { to: '/admin/offres', label: 'Offres', icone: <FileText className="h-4 w-4" /> },
          { to: '/admin/demandes', label: 'Missions de recrutement', icone: <ClipboardList className="h-4 w-4" /> },
          { to: '/admin/veille', label: 'Veille emploi', icone: <Radar className="h-4 w-4" /> },
          { to: '/admin/repertoire', label: 'Répertoire entreprises', icone: <Library className="h-4 w-4" /> },
          { to: '/admin/talents', label: 'Talent Pool', icone: <UsersRound className="h-4 w-4" /> },
          { to: '/admin/match', label: 'Elite Match', icone: <Sparkles className="h-4 w-4" /> },
          { to: '/admin/dossiers', label: 'Dossiers candidats', icone: <FolderOpen className="h-4 w-4" /> },
          { to: '/admin/journal', label: 'Journal d’audit', icone: <ScrollText className="h-4 w-4" /> },
          { to: '/admin/parametres', label: 'Paramètres', icone: <Settings className="h-4 w-4" /> },
        ],
      },
      {
        titre: 'Recrutement Agence Elite',
        liens: [
          { to: '/recruteur', label: 'Espace recrutement', icone: <ShieldCheck className="h-4 w-4" /> },
          { to: '/recruteur/studio', label: 'Bibliothèque de tests', icone: <FlaskConical className="h-4 w-4" /> },
        ],
      },
    ],
  },
}

export function GabaritEspace({ role }: { role: 'candidat' | 'recruteur' | 'admin' }) {
  const { user, entreprise, notificationsNonLues, deconnecter } = useSession()
  const [ouvert, setOuvert] = useState(false)
  const { pathname } = useLocation()
  const nav = useNavigate()
  useEffect(() => {
    setOuvert(false)
  }, [pathname])
  const menu = MENUS[role]
  const prefixe = role === 'admin' ? '/admin' : role === 'recruteur' ? '/recruteur' : '/espace'

  const barre = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-marine-900 px-5">
        <Logo clair />
      </div>
      <div className="px-5 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-wider text-marine-400">{menu.titre}</div>
      {role === 'recruteur' && entreprise && <div className="mx-3 mb-2 truncate rounded-md bg-marine-900/60 px-3 py-2 text-xs font-medium text-marine-100">{entreprise.nom}</div>}
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {menu.groupes.map((g, i) => (
          <div key={i} className={i ? 'mt-5' : ''}>
            {g.titre && <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-marine-400">{g.titre}</div>}
            {g.liens.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.fin}
                className={({ isActive }) =>
                  cx('mb-0.5 flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors', isActive ? 'bg-marine-800 text-white' : 'text-marine-200 hover:bg-marine-900 hover:text-white')
                }
              >
                {l.icone}
                {l.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-marine-900 p-3">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <Avatar nom={user?.nom ?? ''} taille="sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-white">{user?.nom}</div>
            <div className="truncate text-xs text-marine-400">{user?.email}</div>
          </div>
        </div>
        <div className="mt-1 grid grid-cols-2 gap-1">
          <Link to={`${prefixe}/compte`} className="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-marine-200 hover:bg-marine-900 hover:text-white">
            <Settings className="h-3.5 w-3.5" /> Compte
          </Link>
          <button
            onClick={async () => {
              await deconnecter()
              nav('/')
            }}
            className="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-marine-200 hover:bg-marine-900 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Quitter
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <DefilerEnHaut />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-marine-950 lg:block">{barre}</aside>
      {ouvert && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-voile bg-marine-950/50" onClick={() => setOuvert(false)} />
          <aside className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] animate-tiroir bg-marine-950 shadow-2xl">{barre}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button className="-ml-2 rounded-md p-2 text-slate-600 transition hover:bg-slate-100 active:scale-95 lg:hidden" onClick={() => setOuvert(true)} aria-label="Menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <Logo />
            </div>
            <Link to="/offres" className="hidden items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500 hover:border-slate-300 sm:flex">
              <Search className="h-4 w-4" /> Rechercher une offre
            </Link>
          </div>
          <div className="flex items-center gap-1">
            {user?.role === 'admin' && role !== 'admin' && (
              <Link to="/admin" className="mr-2 hidden rounded-md px-3 py-1.5 text-xs font-medium text-marine-700 hover:bg-marine-50 sm:block">
                Administration
              </Link>
            )}
            <Link to={`${prefixe}/notifications`} className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100" aria-label="Notifications">
              <Bell className="h-5 w-5" />
              {notificationsNonLues > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent-600 px-1 text-[10px] font-semibold text-white">
                  {notificationsNonLues > 9 ? '9+' : notificationsNonLues}
                </span>
              )}
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-8">
          <div key={pathname} className="animate-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
