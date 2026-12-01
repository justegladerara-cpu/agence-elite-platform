import { FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Send } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { Avatar, Bouton, EnTete, Squelette, Vide, cx } from '../../composants/ui'
import { dateHeure, ilYa } from '../../format'
import { useSession } from '../../session'

export function Messages() {
  const { id } = useParams()
  const { user, recharger: rechargerSession } = useSession()
  const prefixe = user?.role === 'candidat' ? '/espace' : '/recruteur'
  const { data: conversations, recharger } = useDonnees<any[]>('/api/conversations')
  return (
    <div>
      <EnTete titre="Messages" description="Échanges liés à chaque candidature." />
      <div className="carte grid min-h-[560px] overflow-hidden lg:grid-cols-[320px_1fr]">
        <div className={cx('border-slate-200 lg:border-r', id && 'hidden lg:block')}>
          {!conversations ? (
            <div className="p-4">
              <Squelette lignes={5} />
            </div>
          ) : conversations.length ? (
            <ul className="divide-y divide-slate-100">
              {conversations.map((c) => (
                <li key={c.candidature_id}>
                  <Link to={`${prefixe}/messages/${c.candidature_id}`} className={cx('flex gap-3 px-4 py-3 transition-colors hover:bg-slate-50', id === c.candidature_id && 'bg-marine-50/60')}>
                    <Avatar nom={c.interlocuteur ?? '?'} taille="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className={cx('truncate text-sm', c.non_lus ? 'font-semibold text-marine-900' : 'font-medium text-slate-800')}>{c.interlocuteur}</span>
                        <span className="shrink-0 text-[11px] text-slate-400">{ilYa(c.maj_le)}</span>
                      </div>
                      <p className="truncate text-xs text-slate-500">{c.offre}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{c.dernier}</p>
                    </div>
                    {c.non_lus > 0 && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent-600" />}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Vide titre="Aucune conversation" texte={user?.role === 'candidat' ? 'Les recruteurs peuvent vous écrire au sujet de vos candidatures.' : 'Écrivez à un candidat depuis sa fiche de candidature.'} />
          )}
        </div>
        <div className={cx(!id && 'hidden lg:flex', 'flex flex-col')}>
          {id ? <Fil id={id} prefixe={prefixe} apresEnvoi={() => (recharger(), rechargerSession())} /> : <div className="flex flex-1 items-center justify-center text-sm text-slate-400">Choisissez une conversation.</div>}
        </div>
      </div>
    </div>
  )
}

function Fil({ id, prefixe, apresEnvoi }: { id: string; prefixe: string; apresEnvoi: () => void }) {
  const { data, recharger } = useDonnees(`/api/conversations/${id}`, [id])
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const fin = useRef<HTMLDivElement>(null)
  const nav = useNavigate()
  const { toast } = useSession()
  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end' })
  }, [data])
  useEffect(() => {
    const t = window.setInterval(() => document.visibilityState === 'visible' && recharger(), 15000)
    return () => window.clearInterval(t)
  }, [recharger])
  const envoyer = async (e: FormEvent) => {
    e.preventDefault()
    if (!texte.trim()) return
    setEnvoi(true)
    try {
      await api.post(`/api/conversations/${id}/messages`, { texte })
      setTexte('')
      await recharger()
      apresEnvoi()
    } catch (er) {
      toast((er as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  if (!data)
    return (
      <div className="p-6">
        <Squelette lignes={4} />
      </div>
    )
  return (
    <>
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <button onClick={() => nav(`${prefixe}/messages`)} className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Retour">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Avatar nom={data.interlocuteur ?? '?'} taille="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-marine-900">{data.interlocuteur}</p>
          <Link to={data.cote === 'candidat' ? `/espace/candidatures/${id}` : `/recruteur/candidatures/${id}`} className="truncate text-xs text-marine-600 hover:underline">
            {data.offre}
          </Link>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 px-4 py-5" style={{ maxHeight: 460 }}>
        {data.messages.length === 0 && <p className="py-10 text-center text-sm text-slate-400">Aucun message pour l’instant.</p>}
        {data.messages.map((m: any) => (
          <div key={m.id} className={cx('flex', m.moi ? 'justify-end' : 'justify-start')}>
            <div className={cx('max-w-[80%] animate-apparition rounded-lg px-3.5 py-2.5 text-sm shadow-sm', m.moi ? 'bg-marine-800 text-white' : 'border border-slate-200 bg-white text-slate-800')}>
              {!m.moi && <p className="mb-0.5 text-[11px] font-semibold text-marine-600">{m.auteur}</p>}
              <p className="whitespace-pre-wrap leading-relaxed">{m.texte}</p>
              <p className={cx('mt-1 text-right text-[10px]', m.moi ? 'text-marine-200' : 'text-slate-400')}>{dateHeure(m.cree_le)}</p>
            </div>
          </div>
        ))}
        <div ref={fin} />
      </div>
      <form onSubmit={envoyer} className="flex items-end gap-2 border-t border-slate-100 p-3">
        <textarea
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), envoyer(e as unknown as FormEvent))}
          rows={2}
          placeholder="Votre message… (Entrée pour envoyer)"
          className="champ flex-1 resize-none"
        />
        <Bouton chargement={envoi} icone={<Send className="h-4 w-4" />} aria-label="Envoyer" />
      </form>
    </>
  )
}
