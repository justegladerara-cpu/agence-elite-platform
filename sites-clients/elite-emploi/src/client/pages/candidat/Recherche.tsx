import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Heart, Trash2 } from 'lucide-react'
import { CONTRATS, PAYS } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Champ, EnTete, Entree, Erreur, PageChargement, Selection, Vide } from '../../composants/ui'
import { contrat, dateCourte, lieu } from '../../format'
import { useSession } from '../../session'

export function Favoris() {
  const { data, erreur, recharger, setData } = useDonnees<any[]>('/api/candidat/favoris')
  const { toast } = useSession()
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const retirer = async (id: string) => {
    setData(data.filter((o) => o.id !== id))
    try {
      await api.del(`/api/candidat/favoris/${id}`)
    } catch (e) {
      toast((e as Error).message, 'erreur')
      recharger()
    }
  }
  return (
    <div className="space-y-6">
      <EnTete titre="Offres sauvegardées" description="Les offres que vous avez mises de côté." />
      {data.length ? (
        <div className="space-y-3">
          {data.map((o) => (
            <div key={o.id} className="carte flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <Link to={`/offres/${o.id}`} className="font-semibold text-marine-900 hover:underline">
                  {o.titre}
                </Link>
                <p className="mt-0.5 text-sm text-slate-500">
                  {o.entreprise_nom} · {lieu(o.ville, o.pays)} · {contrat(o.contrat)}
                </p>
              </div>
              {o.statut !== 'publiee' ? <Badge>Plus en ligne</Badge> : <span className="hidden text-xs text-slate-400 sm:block">Publiée le {dateCourte(o.publiee_le)}</span>}
              <Bouton variante="discret" taille="sm" onClick={() => retirer(o.id)} icone={<Trash2 className="h-4 w-4" />} aria-label="Retirer" />
            </div>
          ))}
        </div>
      ) : (
        <div className="carte">
          <Vide icone={<Heart className="h-6 w-6" />} titre="Aucune offre sauvegardée" texte="Utilisez le cœur sur une offre pour la retrouver ici." action={<Link to="/offres" className="lien text-sm">Voir les offres</Link>} />
        </div>
      )}
    </div>
  )
}

export function Alertes() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/candidat/alertes')
  const { toast } = useSession()
  const [f, setF] = useState({ mots_cles: '', pays: '', ville: '', contrat: '' })
  const [en, setEn] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const creer = async (e: FormEvent) => {
    e.preventDefault()
    setEn(true)
    try {
      await api.post('/api/candidat/alertes', f)
      setF({ mots_cles: '', pays: '', ville: '', contrat: '' })
      toast('Alerte créée.')
      recharger()
    } catch (x) {
      toast((x as Error).message, 'erreur')
    } finally {
      setEn(false)
    }
  }
  const supprimer = async (id: string) => {
    try {
      await api.del(`/api/candidat/alertes/${id}`)
      recharger()
    } catch (x) {
      toast((x as Error).message, 'erreur')
    }
  }
  return (
    <div className="space-y-6">
      <EnTete titre="Alertes emploi" description="Vous recevez une notification dès qu’une offre correspondant à vos critères est publiée." />
      <Carte titre="Nouvelle alerte">
        <form onSubmit={creer} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Champ label="Mots-clés">
            <Entree value={f.mots_cles} onChange={(e) => setF({ ...f, mots_cles: e.target.value })} placeholder="Comptable, soudeur…" />
          </Champ>
          <Champ label="Pays">
            <Selection value={f.pays} onChange={(e) => setF({ ...f, pays: e.target.value })}>
              <option value="">Tous</option>
              {PAYS.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.nom}
                </option>
              ))}
            </Selection>
          </Champ>
          <Champ label="Ville">
            <Entree value={f.ville} onChange={(e) => setF({ ...f, ville: e.target.value })} />
          </Champ>
          <Champ label="Contrat">
            <Selection value={f.contrat} onChange={(e) => setF({ ...f, contrat: e.target.value })}>
              <option value="">Tous</option>
              {Object.entries(CONTRATS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Selection>
          </Champ>
          <div className="sm:col-span-2 lg:col-span-4">
            <Bouton chargement={en} icone={<Bell className="h-4 w-4" />}>
              Créer l’alerte
            </Bouton>
          </div>
        </form>
      </Carte>
      {data.length ? (
        <Carte titre="Mes alertes" pad={false}>
          <ul className="divide-y divide-slate-100">
            {data.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                <Bell className="h-4 w-4 shrink-0 text-marine-500" />
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {a.mots_cles && <Badge ton="bleu">{a.mots_cles}</Badge>}
                  {a.pays && <Badge>{PAYS.find((p) => p.code === a.pays)?.nom ?? a.pays}</Badge>}
                  {a.ville && <Badge>{a.ville}</Badge>}
                  {a.contrat && <Badge>{contrat(a.contrat)}</Badge>}
                </div>
                <span className="hidden text-xs text-slate-400 sm:block">Depuis le {dateCourte(a.cree_le)}</span>
                <Bouton variante="discret" taille="sm" onClick={() => supprimer(a.id)} icone={<Trash2 className="h-4 w-4" />} aria-label="Supprimer" />
              </li>
            ))}
          </ul>
        </Carte>
      ) : null}
    </div>
  )
}
