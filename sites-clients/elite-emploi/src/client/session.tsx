// Session de l'utilisateur et notifications légères (toasts).
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'
import { api } from './api'

export interface Utilisateur {
  id: string
  email: string
  nom: string
  role: 'candidat' | 'recruteur' | 'admin'
  telephone: string | null
  mdp_a_changer: number
}
export interface Adhesion {
  entreprise_id: string
  role: 'proprietaire' | 'recruteur' | 'lecteur'
  nom: string
  statut: string
}
interface EtatSession {
  user: Utilisateur | null
  entreprise: Adhesion | null
  notificationsNonLues: number
  pret: boolean
  recharger: () => Promise<void>
  deconnecter: () => Promise<void>
  toast: (texte: string, type?: 'ok' | 'erreur') => void
}

const Ctx = createContext<EtatSession>(null as unknown as EtatSession)
export const useSession = () => useContext(Ctx)

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<{ user: Utilisateur | null; entreprise: Adhesion | null; notificationsNonLues: number }>({ user: null, entreprise: null, notificationsNonLues: 0 })
  const [pret, setPret] = useState(false)
  const [toasts, setToasts] = useState<{ id: number; texte: string; type: 'ok' | 'erreur' }[]>([])

  const recharger = useCallback(async () => {
    try {
      const r = await api.get('/api/auth/moi')
      setEtat({ user: r.user, entreprise: r.entreprise ?? null, notificationsNonLues: r.notificationsNonLues ?? 0 })
    } catch {
      setEtat((e) => e)
    } finally {
      setPret(true)
    }
  }, [])

  useEffect(() => {
    recharger()
    const expire = () => recharger()
    window.addEventListener('ee:session-expiree', expire)
    const minuteur = window.setInterval(() => document.visibilityState === 'visible' && recharger(), 60_000)
    return () => (window.removeEventListener('ee:session-expiree', expire), window.clearInterval(minuteur))
  }, [recharger])

  const toast = useCallback((texte: string, type: 'ok' | 'erreur' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, texte, type }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  const deconnecter = useCallback(async () => {
    await api.post('/api/auth/deconnexion').catch(() => undefined)
    setEtat({ user: null, entreprise: null, notificationsNonLues: 0 })
  }, [])

  return (
    <Ctx.Provider value={{ ...etat, pret, recharger, deconnecter, toast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-6 sm:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex animate-glisse items-start gap-2.5 rounded-md border px-4 py-3 text-sm shadow-flottant sm:max-w-sm ${t.type === 'ok' ? 'border-slate-200 bg-white text-slate-800' : 'border-accent-100 bg-white text-accent-700'}`}
          >
            {t.type === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />}
            <span className="flex-1">{t.texte}</span>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-slate-400 hover:text-slate-600" aria-label="Fermer">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
