import { useState } from 'react'
import { CalendarClock, MapPin, Phone, Video } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, EnTete, Erreur, Fenetre, PageChargement, Vide, Zone } from '../../composants/ui'
import { dateLongue } from '../../format'
import { useSession } from '../../session'

const TYPES: Record<string, string> = { presentiel: 'En présentiel', visio: 'Visioconférence', telephone: 'Téléphone' }
const STATUTS: Record<string, [string, string]> = {
  planifie: ['À confirmer', 'orange'],
  confirme: ['Confirmé', 'vert'],
  decline: ['Décliné', 'gris'],
  termine: ['Terminé', 'gris'],
}

export function MesEntretiens() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/candidat/entretiens')
  const { toast } = useSession()
  const [refus, setRefus] = useState<any>(null)
  const [message, setMessage] = useState('')
  const [en, setEn] = useState<string | null>(null)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />

  const repondre = async (id: string, reponse: 'confirme' | 'decline', msg?: string) => {
    setEn(id + reponse)
    try {
      await api.post(`/api/candidat/entretiens/${id}/reponse`, { reponse, message: msg })
      toast(reponse === 'confirme' ? 'Présence confirmée.' : 'Le recruteur est prévenu.')
      setRefus(null)
      setMessage('')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const maintenant = Date.now()
  const aVenir = data.filter((e) => new Date(e.debut).getTime() + e.duree_minutes * 60000 >= maintenant && e.statut !== 'termine')
  const passes = data.filter((e) => !aVenir.includes(e))

  const carte = (e: any) => (
    <div key={e.id} className="carte p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-marine-900">{e.titre || 'Entretien'}</p>
          <p className="text-sm text-slate-500">
            {e.offre} · {e.entreprise_nom}
          </p>
        </div>
        <Badge ton={STATUTS[e.statut]?.[1]}>{STATUTS[e.statut]?.[0] ?? e.statut}</Badge>
      </div>
      <div className="mt-3 space-y-1.5 text-sm text-slate-700">
        <p className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-slate-400" /> <span className="first-letter:uppercase">{dateLongue(e.debut)}</span> · {e.duree_minutes} min
        </p>
        <p className="flex items-center gap-2">
          {e.type === 'visio' ? <Video className="h-4 w-4 text-slate-400" /> : e.type === 'telephone' ? <Phone className="h-4 w-4 text-slate-400" /> : <MapPin className="h-4 w-4 text-slate-400" />}
          {TYPES[e.type] ?? e.type}
          {e.lieu && ` · ${e.lieu}`}
        </p>
        {e.lien && e.statut !== 'decline' && (
          <a href={e.lien} target="_blank" rel="noreferrer noopener" className="lien inline-block break-all">
            Rejoindre la visioconférence
          </a>
        )}
      </div>
      {(e.statut === 'planifie' || e.statut === 'confirme') && new Date(e.debut).getTime() > maintenant && (
        <div className="mt-4 flex gap-2">
          {e.statut === 'planifie' && (
            <Bouton taille="sm" chargement={en === e.id + 'confirme'} onClick={() => repondre(e.id, 'confirme')}>
              Confirmer ma présence
            </Bouton>
          )}
          <Bouton taille="sm" variante="secondaire" onClick={() => setRefus(e)}>
            {e.statut === 'confirme' ? 'Je ne peux plus venir' : 'Décliner'}
          </Bouton>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <EnTete titre="Mes entretiens" description="Confirmez votre présence ou prévenez le recruteur si l’horaire ne convient pas." />
      {data.length === 0 ? (
        <div className="carte">
          <Vide icone={<CalendarClock className="h-6 w-6" />} titre="Aucun entretien" texte="Quand un recruteur vous invite à un entretien, vous le retrouvez ici." />
        </div>
      ) : (
        <>
          {aVenir.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-700">À venir</h2>
              <div className="grid gap-3 md:grid-cols-2">{aVenir.map(carte)}</div>
            </section>
          )}
          {passes.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Passés</h2>
              <div className="grid gap-3 opacity-80 md:grid-cols-2">{passes.map(carte)}</div>
            </section>
          )}
        </>
      )}
      <Fenetre
        ouverte={Boolean(refus)}
        fermer={() => setRefus(null)}
        titre="Prévenir le recruteur"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setRefus(null)}>
              Annuler
            </Bouton>
            <Bouton variante="danger" chargement={en === refus?.id + 'decline'} onClick={() => repondre(refus.id, 'decline', message)}>
              Décliner l’entretien
            </Bouton>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-600">Indiquez si possible vos disponibilités : le recruteur pourra vous proposer un autre créneau.</p>
        <Zone value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} placeholder="Ex. Je suis disponible mardi ou jeudi matin." />
      </Fenetre>
    </div>
  )
}
