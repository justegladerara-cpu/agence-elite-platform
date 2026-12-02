// Composants d'interface : sobres, plats, cohérents (boutons, champs, cartes, badges, tableaux, fenêtres, états vides).
import { ButtonHTMLAttributes, ReactElement, ReactNode, cloneElement, isValidElement, useEffect, useId, useState, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, X, Inbox, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useCompteur } from '../animations'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

type Variante = 'principal' | 'secondaire' | 'discret' | 'danger' | 'accent'
const VARIANTES: Record<Variante, string> = {
  principal: 'bg-marine-800 text-white hover:bg-marine-900 shadow-sm',
  secondaire: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 shadow-sm',
  discret: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'border border-accent-100 bg-white text-accent-700 hover:bg-accent-50',
  accent: 'bg-accent-600 text-white hover:bg-accent-700 shadow-sm',
}

export function Bouton({
  variante = 'principal',
  taille = 'md',
  chargement,
  icone,
  className,
  children,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; taille?: 'sm' | 'md' | 'lg'; chargement?: boolean; icone?: ReactNode }) {
  return (
    <button
      {...p}
      disabled={p.disabled || chargement}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-150 active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
        taille === 'sm' ? 'h-8 px-3 text-xs' : taille === 'lg' ? 'h-11 px-5 text-sm' : 'h-9 px-4 text-sm',
        VARIANTES[variante],
        className,
      )}
    >
      {chargement ? <Loader2 className="h-4 w-4 animate-spin" /> : icone}
      {children}
    </button>
  )
}

export function LienBouton({ to, variante = 'principal', taille = 'md', className, children, icone }: { to: string; variante?: Variante; taille?: 'sm' | 'md' | 'lg'; className?: string; children: ReactNode; icone?: ReactNode }) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-150 active:scale-[.98]',
        taille === 'sm' ? 'h-8 px-3 text-xs' : taille === 'lg' ? 'h-11 px-5 text-sm' : 'h-9 px-4 text-sm',
        VARIANTES[variante],
        className,
      )}
    >
      {icone}
      {children}
    </Link>
  )
}

export function Champ({ label, aide, erreur, children, className, requis }: { label?: string; aide?: ReactNode; erreur?: string | null; children: ReactNode; className?: string; requis?: boolean }) {
  const auto = useId()
  // Un seul champ simple : le libellé lui est relié (accessibilité, clic sur le libellé, lecteurs d'écran).
  const simple = isValidElement(children) && [Entree, Selection, Zone].includes(children.type as any)
  const id = simple ? ((children as ReactElement<{ id?: string }>).props.id ?? auto) : undefined
  return (
    <div className={className}>
      {label && (
        <label className="etiquette" htmlFor={id}>
          {label}
          {requis && <span className="ml-0.5 text-accent-600" aria-hidden="true">*</span>}
        </label>
      )}
      {simple ? cloneElement(children as ReactElement<{ id?: string; 'aria-invalid'?: boolean }>, { id, 'aria-invalid': erreur ? true : undefined }) : children}
      {aide && !erreur && <p className="mt-1 text-xs text-slate-500">{aide}</p>}
      {erreur && <p className="mt-1 text-xs text-accent-700">{erreur}</p>}
    </div>
  )
}

export const Entree = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Entree({ className, ...p }, ref) {
  return <input ref={ref} {...p} className={cx('champ', className)} />
})
export function Selection({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...p} className={cx('champ pr-8', className)}>
      {children}
    </select>
  )
}
export function Zone({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cx('champ min-h-[96px] leading-relaxed', className)} />
}

export function Carte({ titre, actions, children, className, pad = true, sousTitre }: { titre?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean; sousTitre?: ReactNode }) {
  return (
    <section className={cx('carte animate-apparition', className)}>
      {(titre || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div>
            {titre && <h2 className="text-sm font-semibold text-marine-900">{titre}</h2>}
            {sousTitre && <p className="mt-0.5 text-xs text-slate-500">{sousTitre}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

const TONS: Record<string, string> = {
  gris: 'bg-slate-100 text-slate-700 ring-slate-200',
  bleu: 'bg-marine-50 text-marine-700 ring-marine-200',
  vert: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  orange: 'bg-amber-50 text-amber-800 ring-amber-200',
  rouge: 'bg-accent-50 text-accent-700 ring-accent-100',
  violet: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
}
export function Badge({ ton = 'gris', children, className }: { ton?: keyof typeof TONS | string; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ring-1 ring-inset', TONS[ton] ?? TONS.gris, className)}>{children}</span>
}

export function EnTete({ titre, description, actions, retour }: { titre: ReactNode; description?: ReactNode; actions?: ReactNode; retour?: { to: string; label: string } }) {
  return (
    <div className="mb-6">
      {retour && (
        <Link to={retour.to} className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-marine-700">
          <ChevronLeft className="h-3.5 w-3.5" /> {retour.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold sm:text-2xl">{titre}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

function ValeurAnimee({ valeur }: { valeur: number }) {
  return <>{useCompteur(valeur).toLocaleString('fr-FR')}</>
}

export function Stat({ label, valeur, detail, icone }: { label: string; valeur: ReactNode; detail?: ReactNode; icone?: ReactNode }) {
  return (
    <div className="carte carte-interactive cascade p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-2 text-[11px] font-medium uppercase leading-tight tracking-wide text-slate-500 sm:text-xs">
        <span className="min-w-0">{label}</span>
        {icone && <span className="shrink-0 text-marine-400">{icone}</span>}
      </div>
      <div className="mt-2 text-xl font-semibold text-marine-900 tabular-nums sm:text-2xl">{typeof valeur === 'number' ? <ValeurAnimee valeur={valeur} /> : valeur}</div>
      {detail && <div className="mt-1 text-xs text-slate-500">{detail}</div>}
    </div>
  )
}

export function Vide({ titre, texte, action, icone }: { titre: string; texte?: ReactNode; action?: ReactNode; icone?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">{icone ?? <Inbox className="h-5 w-5" />}</div>
      <p className="text-sm font-medium text-slate-800">{titre}</p>
      {texte && <p className="mt-1 max-w-sm text-sm text-slate-500">{texte}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Squelette({ lignes = 3, className }: { lignes?: number; className?: string }) {
  return (
    <div className={cx('space-y-3', className)} aria-busy="true" aria-label="Chargement">
      {Array.from({ length: lignes }).map((_, i) => (
        <div key={i} className="squelette h-4 rounded" style={{ width: `${90 - ((i * 17) % 40)}%` }} />
      ))}
    </div>
  )
}

export function PageChargement() {
  return (
    <div className="space-y-4">
      <div className="squelette h-7 w-64 rounded" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="carte p-5">
            <Squelette lignes={3} />
          </div>
        ))}
      </div>
      <div className="carte p-5">
        <Squelette lignes={6} />
      </div>
    </div>
  )
}

export function Erreur({ texte, reessayer }: { texte: string; reessayer?: () => void }) {
  return (
    <div className="rounded-md border border-accent-100 bg-accent-50 px-4 py-3 text-sm text-accent-700">
      {texte}
      {reessayer && (
        <button onClick={reessayer} className="ml-2 font-medium underline">
          Réessayer
        </button>
      )}
    </div>
  )
}

export function Fenetre({ ouverte, fermer, titre, children, pied, large }: { ouverte: boolean; fermer: () => void; titre: ReactNode; children: ReactNode; pied?: ReactNode; large?: boolean }) {
  useEffect(() => {
    if (!ouverte) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && fermer()
    document.addEventListener('keydown', f)
    document.body.style.overflow = 'hidden'
    return () => (document.removeEventListener('keydown', f), void (document.body.style.overflow = ''))
  }, [ouverte, fermer])
  if (!ouverte) return null
  return (
    <div className="fixed inset-0 z-[70] flex animate-voile items-end justify-center bg-marine-950/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && fermer()} role="dialog" aria-modal="true">
      <div className={cx('flex max-h-[92dvh] w-full animate-feuille flex-col rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-flottant sm:animate-fenetre sm:rounded-lg sm:pb-0', large ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-base font-semibold">{titre}</h3>
          <button onClick={fermer} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Fermer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {pied && <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-3 sm:flex-row sm:flex-wrap sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">{pied}</div>}
      </div>
    </div>
  )
}

export function Onglets<T extends string>({ onglets, actif, changer }: { onglets: { id: T; label: ReactNode; compte?: number }[]; actif: T; changer: (id: T) => void }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200">
      {onglets.map((o) => (
        <button
          key={o.id}
          onClick={() => changer(o.id)}
          className={cx(
            '-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
            actif === o.id ? 'border-marine-700 text-marine-900' : 'border-transparent text-slate-500 hover:text-slate-800',
          )}
        >
          {o.label}
          {o.compte !== undefined && <span className="ml-1.5 rounded bg-slate-100 px-1.5 text-xs text-slate-600">{o.compte}</span>}
        </button>
      ))}
    </div>
  )
}

export function Pagination({ page, pages, changer }: { page: number; pages: number; changer: (p: number) => void }) {
  if (pages <= 1) return null
  return (
    <div className="mt-6 flex items-center justify-center gap-2 text-sm">
      <Bouton variante="secondaire" taille="sm" disabled={page <= 1} onClick={() => changer(page - 1)} icone={<ChevronLeft className="h-4 w-4" />}>
        Précédent
      </Bouton>
      <span className="px-2 text-slate-500">
        Page {page} sur {pages}
      </span>
      <Bouton variante="secondaire" taille="sm" disabled={page >= pages} onClick={() => changer(page + 1)}>
        Suivant <ChevronRight className="h-4 w-4" />
      </Bouton>
    </div>
  )
}

// Saisie de mots-clés (compétences) : Entrée ou virgule pour ajouter.
export function Etiquettes({ valeurs, changer, placeholder, max = 30, libelle = 'Ajouter une compétence' }: { valeurs: string[]; changer: (v: string[]) => void; placeholder?: string; max?: number; libelle?: string }) {
  const [saisie, setSaisie] = useState('')
  const ajouter = () => {
    const v = saisie.trim().replace(/,$/, '')
    if (v && !valeurs.some((x) => x.toLowerCase() === v.toLowerCase()) && valeurs.length < max) changer([...valeurs, v])
    setSaisie('')
  }
  return (
    <div className="champ flex min-h-[42px] flex-wrap items-center gap-1.5 py-1.5">
      {valeurs.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 rounded bg-marine-50 px-2 py-0.5 text-xs font-medium text-marine-800 ring-1 ring-inset ring-marine-200">
          {v}
          <button type="button" onClick={() => changer(valeurs.filter((x) => x !== v))} className="text-marine-400 hover:text-marine-700" aria-label={`Retirer ${v}`}>
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={saisie}
        onChange={(e) => setSaisie(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') (e.preventDefault(), ajouter())
          if (e.key === 'Backspace' && !saisie && valeurs.length) changer(valeurs.slice(0, -1))
        }}
        onBlur={ajouter}
        placeholder={valeurs.length ? '' : placeholder}
        aria-label={libelle}
        className="min-w-[120px] flex-1 border-0 bg-transparent p-0.5 text-sm outline-none focus:ring-0"
      />
    </div>
  )
}

export function BoutonAjout({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 py-2.5 text-sm font-medium text-slate-500 transition hover:border-marine-400 hover:text-marine-700">
      <Plus className="h-4 w-4" /> {children}
    </button>
  )
}

export function Barre({ valeur, ton = 'marine' }: { valeur: number; ton?: 'marine' | 'vert' | 'orange' | 'rouge' }) {
  const c = ton === 'vert' ? 'bg-emerald-500' : ton === 'orange' ? 'bg-amber-500' : ton === 'rouge' ? 'bg-accent-500' : 'bg-marine-600'
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={cx('h-full rounded-full transition-all duration-500', c)} style={{ width: `${Math.max(0, Math.min(100, valeur))}%` }} />
    </div>
  )
}

export function Score({ valeur }: { valeur: number | null | undefined }) {
  if (valeur === null || valeur === undefined) return <span className="text-xs text-slate-400">—</span>
  const ton = valeur >= 75 ? 'text-emerald-700 bg-emerald-50 ring-emerald-200' : valeur >= 50 ? 'text-marine-700 bg-marine-50 ring-marine-200' : valeur >= 30 ? 'text-amber-800 bg-amber-50 ring-amber-200' : 'text-slate-600 bg-slate-100 ring-slate-200'
  return <span className={cx('inline-flex h-7 min-w-[2.5rem] items-center justify-center rounded px-1.5 text-xs font-semibold tabular-nums ring-1 ring-inset', ton)}>{valeur}</span>
}

export function Avatar({ nom, taille = 'md' }: { nom: string; taille?: 'sm' | 'md' | 'lg' }) {
  const initiales = nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join('')
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-marine-100 font-semibold text-marine-800', taille === 'sm' ? 'h-7 w-7 text-[11px]' : taille === 'lg' ? 'h-14 w-14 text-lg' : 'h-9 w-9 text-xs')}>
      {initiales || '?'}
    </span>
  )
}

export function Bascule({ actif, changer, label }: { actif: boolean; changer: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
      <button
        type="button"
        role="switch"
        aria-checked={actif}
        onClick={() => changer(!actif)}
        className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', actif ? 'bg-marine-700' : 'bg-slate-300')}
      >
        <span className={cx('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform', actif ? 'translate-x-4' : 'translate-x-0.5')} />
      </button>
      {label}
    </label>
  )
}

export function Confirmation({ ouverte, fermer, titre, texte, confirmer, libelle = 'Confirmer', danger }: { ouverte: boolean; fermer: () => void; titre: string; texte: ReactNode; confirmer: () => Promise<void> | void; libelle?: string; danger?: boolean }) {
  const [en, setEn] = useState(false)
  return (
    <Fenetre
      ouverte={ouverte}
      fermer={fermer}
      titre={titre}
      pied={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton
            variante={danger ? 'accent' : 'principal'}
            chargement={en}
            onClick={async () => {
              setEn(true)
              try {
                await confirmer()
                fermer()
              } finally {
                setEn(false)
              }
            }}
          >
            {libelle}
          </Bouton>
        </>
      }
    >
      <div className="text-sm text-slate-600">{texte}</div>
    </Fenetre>
  )
}
