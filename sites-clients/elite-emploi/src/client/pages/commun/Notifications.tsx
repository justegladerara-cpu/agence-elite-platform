import { Link } from 'react-router-dom'
import { Bell, Briefcase, CalendarClock, ClipboardCheck, MessageSquare, Building2, Search } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { Bouton, Carte, EnTete, Squelette, Vide, cx } from '../../composants/ui'
import { ilYa } from '../../format'
import { useSession } from '../../session'

const ICONES: Record<string, JSX.Element> = {
  candidature: <Briefcase className="h-4 w-4" />,
  entretien: <CalendarClock className="h-4 w-4" />,
  test: <ClipboardCheck className="h-4 w-4" />,
  message: <MessageSquare className="h-4 w-4" />,
  entreprise: <Building2 className="h-4 w-4" />,
  alerte: <Search className="h-4 w-4" />,
}

export function Notifications() {
  const { data, recharger } = useDonnees<any[]>('/api/notifications')
  const { recharger: rs } = useSession()
  const lire = async (id?: string) => {
    await api.post('/api/notifications/lues', id ? { id } : {})
    recharger()
    rs()
  }
  return (
    <div className="max-w-3xl">
      <EnTete
        titre="Notifications"
        actions={
          data?.some((n) => !n.lue) && (
            <Bouton variante="secondaire" taille="sm" onClick={() => lire()}>
              Tout marquer comme lu
            </Bouton>
          )
        }
      />
      <Carte pad={false}>
        {!data ? (
          <div className="p-5">
            <Squelette lignes={5} />
          </div>
        ) : data.length ? (
          <ul className="divide-y divide-slate-100">
            {data.map((n) => (
              <li key={n.id} className={cx('flex gap-3 px-5 py-3.5', !n.lue && 'bg-marine-50/40')}>
                <span className={cx('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', n.lue ? 'bg-slate-100 text-slate-400' : 'bg-marine-100 text-marine-700')}>{ICONES[n.type] ?? <Bell className="h-4 w-4" />}</span>
                <div className="min-w-0 flex-1">
                  {n.lien ? (
                    <Link to={n.lien} onClick={() => !n.lue && lire(n.id)} className={cx('text-sm hover:underline', n.lue ? 'text-slate-700' : 'font-semibold text-marine-900')}>
                      {n.titre}
                    </Link>
                  ) : (
                    <p className={cx('text-sm', n.lue ? 'text-slate-700' : 'font-semibold text-marine-900')}>{n.titre}</p>
                  )}
                  {n.texte && <p className="mt-0.5 text-sm text-slate-500">{n.texte}</p>}
                  <p className="mt-1 text-xs text-slate-400">{ilYa(n.cree_le)}</p>
                </div>
                {!n.lue && (
                  <button onClick={() => lire(n.id)} className="h-fit text-xs text-slate-400 hover:text-marine-700">
                    Marquer lu
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Vide titre="Aucune notification" icone={<Bell className="h-5 w-5" />} />
        )}
      </Carte>
    </div>
  )
}
