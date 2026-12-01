import { FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { api } from '../../api'
import { Bouton, Carte, Champ, Confirmation, EnTete, Entree, Erreur } from '../../composants/ui'
import { useSession } from '../../session'

export function Compte() {
  const { user, recharger, toast } = useSession()
  const nav = useNavigate()
  const [infos, setInfos] = useState({ nom: user?.nom ?? '', telephone: user?.telephone ?? '' })
  const [mdp, setMdp] = useState({ actuel: '', nouveau: '', confirmation: '' })
  const [erreurMdp, setErreurMdp] = useState<string | null>(null)
  const [en, setEn] = useState<string | null>(null)
  const [suppression, setSuppression] = useState(false)
  const [mdpSuppression, setMdpSuppression] = useState('')

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault()
    setEn('infos')
    try {
      await api.put('/api/auth/compte', infos)
      await recharger()
      toast('Informations enregistrées.')
    } catch (er) {
      toast((er as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const changerMdp = async (e: FormEvent) => {
    e.preventDefault()
    setErreurMdp(null)
    if (mdp.nouveau !== mdp.confirmation) return setErreurMdp('Les deux mots de passe ne sont pas identiques.')
    setEn('mdp')
    try {
      await api.post('/api/auth/mot-de-passe', { actuel: mdp.actuel, nouveau: mdp.nouveau })
      setMdp({ actuel: '', nouveau: '', confirmation: '' })
      await recharger()
      toast('Mot de passe modifié.')
    } catch (er) {
      setErreurMdp((er as Error).message)
    } finally {
      setEn(null)
    }
  }
  return (
    <div className="max-w-2xl space-y-6">
      <EnTete titre="Mon compte" description={user?.email} />
      {user?.mdp_a_changer ? (
        <div className="flex gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          Votre mot de passe est provisoire. Choisissez-en un nouveau pour accéder à votre espace.
        </div>
      ) : null}
      <Carte titre="Mot de passe">
        <form onSubmit={changerMdp} className="grid gap-4 sm:grid-cols-3">
          <Champ label="Actuel">
            <Entree type="password" required value={mdp.actuel} onChange={(e) => setMdp({ ...mdp, actuel: e.target.value })} autoComplete="current-password" />
          </Champ>
          <Champ label="Nouveau">
            <Entree type="password" required minLength={8} value={mdp.nouveau} onChange={(e) => setMdp({ ...mdp, nouveau: e.target.value })} autoComplete="new-password" />
          </Champ>
          <Champ label="Confirmation">
            <Entree type="password" required value={mdp.confirmation} onChange={(e) => setMdp({ ...mdp, confirmation: e.target.value })} autoComplete="new-password" />
          </Champ>
          {erreurMdp && <Erreur texte={erreurMdp} />}
          <div className="sm:col-span-3">
            <Bouton chargement={en === 'mdp'}>Changer le mot de passe</Bouton>
          </div>
        </form>
      </Carte>
      {!user?.mdp_a_changer && (
        <Carte titre="Informations personnelles">
          <form onSubmit={enregistrer} className="grid gap-4 sm:grid-cols-2">
            <Champ label="Nom complet">
              <Entree required value={infos.nom} onChange={(e) => setInfos({ ...infos, nom: e.target.value })} />
            </Champ>
            <Champ label="Téléphone">
              <Entree value={infos.telephone} onChange={(e) => setInfos({ ...infos, telephone: e.target.value })} />
            </Champ>
            <div className="sm:col-span-2">
              <Bouton chargement={en === 'infos'}>Enregistrer</Bouton>
            </div>
          </form>
        </Carte>
      )}
      {user?.role !== 'admin' && !user?.mdp_a_changer && (
        <Carte titre="Supprimer mon compte">
          <p className="text-sm text-slate-600">Votre profil, votre CV et vos données personnelles seront effacés. Les entreprises ne verront plus vos candidatures. Cette action est définitive.</p>
          <Bouton variante="danger" className="mt-4" onClick={() => setSuppression(true)}>
            Supprimer mon compte
          </Bouton>
          <Confirmation
            ouverte={suppression}
            fermer={() => setSuppression(false)}
            titre="Supprimer définitivement le compte ?"
            danger
            libelle="Supprimer"
            texte={
              <div className="space-y-3">
                <p>Confirmez avec votre mot de passe.</p>
                <Entree type="password" value={mdpSuppression} onChange={(e) => setMdpSuppression(e.target.value)} />
              </div>
            }
            confirmer={async () => {
              try {
                await api.post('/api/auth/supprimer-compte', { motDePasse: mdpSuppression })
                await recharger()
                nav('/')
              } catch (er) {
                toast((er as Error).message, 'erreur')
                throw er
              }
            }}
          />
        </Carte>
      )}
    </div>
  )
}
