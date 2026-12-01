import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, ChevronLeft, ChevronRight, MapPin, Phone, Video } from 'lucide-react'
import { useDonnees } from '../../api'
import { Badge, Bouton, EnTete, Erreur, Onglets, PageChargement, Vide, cx } from '../../composants/ui'

const STATUT: Record<string, [string, string]> = { planifie: ['À confirmer', 'orange'], confirme: ['Confirmé', 'vert'], decline: ['Décliné', 'rouge'], termine: ['Terminé', 'gris'], annule: ['Annulé', 'gris'] }
const FUSEAU = 'Africa/Brazzaville'
const jourCle = (d: Date) => d.toLocaleDateString('fr-CA', { timeZone: FUSEAU })
const heure = (d: string) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: FUSEAU })
const icone = (t: string) => (t === 'visio' ? <Video className="h-3.5 w-3.5" /> : t === 'telephone' ? <Phone className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />)

export function EntretiensRecruteur() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/recruteur/entretiens')
  const [vue, setVue] = useState<'agenda' | 'semaine'>('agenda')
  const [decalage, setDecalage] = useState(0)
  const semaine = useMemo(() => {
    const d = new Date()
    const lundi = new Date(d.getTime() - ((d.getDay() + 6) % 7) * 86400000 + decalage * 7 * 86400000)
    return Array.from({ length: 7 }, (_, i) => new Date(lundi.getTime() + i * 86400000))
  }, [decalage])
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const actifs = data.filter((e) => e.statut !== 'annule')
  const aVenir = actifs.filter((e) => new Date(e.debut).getTime() > Date.now() - 3600000 && e.statut !== 'termine').sort((a, b) => a.debut.localeCompare(b.debut))
  const passes = data.filter((e) => !aVenir.includes(e))
  const parJour = new Map<string, any[]>()
  for (const e of aVenir) {
    const k = jourCle(new Date(e.debut))
    parJour.set(k, [...(parJour.get(k) ?? []), e])
  }
  const ligne = (e: any) => (
    <Link key={e.id} to={`/recruteur/candidatures/${e.candidature_id}`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-slate-50">
      <span className="w-12 text-sm font-semibold tabular-nums text-marine-900">{heure(e.debut)}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-marine-900">{e.candidat}</p>
        <p className="flex items-center gap-1 truncate text-xs text-slate-500">
          {icone(e.type)} {e.offre} · {e.duree_minutes} min
        </p>
      </div>
      <Badge ton={STATUT[e.statut]?.[1]}>{STATUT[e.statut]?.[0]}</Badge>
      {e.statut === 'termine' && <span className="hidden text-xs text-slate-500 sm:block">{e.evaluations} éval.</span>}
    </Link>
  )

  return (
    <div className="space-y-6">
      <EnTete titre="Entretiens" description="Planifiés depuis la fiche de chaque candidat." />
      <Onglets
        actif={vue}
        changer={setVue}
        onglets={[
          { id: 'agenda', label: 'À venir', compte: aVenir.length },
          { id: 'semaine', label: 'Semaine' },
        ]}
      />
      {vue === 'agenda' ? (
        <>
          {aVenir.length ? (
            <div className="space-y-4">
              {[...parJour.entries()].map(([k, l]) => (
                <section key={k} className="carte overflow-hidden">
                  <h2 className="border-b border-slate-100 bg-slate-50 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {new Date(`${k}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </h2>
                  <div className="divide-y divide-slate-100">{l.map(ligne)}</div>
                </section>
              ))}
            </div>
          ) : (
            <div className="carte">
              <Vide icone={<CalendarClock className="h-6 w-6" />} titre="Aucun entretien à venir" texte="Ouvrez la fiche d’un candidat et cliquez sur « Entretien » pour l’inviter." />
            </div>
          )}
          {passes.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold text-slate-700">Passés et annulés</h2>
              <div className="carte divide-y divide-slate-100 opacity-90">{passes.slice(0, 30).map(ligne)}</div>
            </section>
          )}
        </>
      ) : (
        <div className="carte p-4">
          <div className="mb-4 flex items-center justify-between">
            <Bouton variante="discret" taille="sm" onClick={() => setDecalage(decalage - 1)} icone={<ChevronLeft className="h-4 w-4" />} aria-label="Semaine précédente" />
            <span className="text-sm font-medium text-slate-700">
              Semaine du {semaine[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
              {decalage !== 0 && (
                <button className="lien ml-2 text-xs" onClick={() => setDecalage(0)}>
                  aujourd’hui
                </button>
              )}
            </span>
            <Bouton variante="discret" taille="sm" onClick={() => setDecalage(decalage + 1)} icone={<ChevronRight className="h-4 w-4" />} aria-label="Semaine suivante" />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-7">
            {semaine.map((d) => {
              const k = jourCle(d)
              const l = actifs.filter((e) => jourCle(new Date(e.debut)) === k).sort((a, b) => a.debut.localeCompare(b.debut))
              const auj = k === jourCle(new Date())
              return (
                <div key={k} className={cx('min-h-[120px] rounded-md border p-2', auj ? 'border-marine-300 bg-marine-50/40' : 'border-slate-200')}>
                  <p className={cx('mb-2 text-xs font-semibold', auj ? 'text-marine-800' : 'text-slate-500')}>{d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</p>
                  <div className="space-y-1.5">
                    {l.map((e) => (
                      <Link key={e.id} to={`/recruteur/candidatures/${e.candidature_id}`} className={cx('block rounded px-2 py-1 text-[11px] leading-tight ring-1 ring-inset transition hover:opacity-80', e.statut === 'confirme' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : e.statut === 'decline' ? 'bg-accent-50 text-accent-700 ring-accent-100' : 'bg-white text-slate-700 ring-slate-200')}>
                        <span className="font-semibold tabular-nums">{heure(e.debut)}</span> {e.candidat}
                      </Link>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
