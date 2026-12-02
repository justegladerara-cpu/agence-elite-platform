// Offres repérées sur d'autres sites (veille emploi) : carte, badge et mentions de la source.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ExternalLink, Globe2, MapPin } from 'lucide-react'
import { api, useDonnees } from '../api'
import { dateCourte, ilYa, lieu } from '../format'
import { useSession } from '../session'
import { Badge, Carte } from './ui'

export function BadgeExterne() {
  return (
    <Badge ton="violet" className="gap-1">
      <Globe2 className="h-3 w-3" /> Offre externe
    </Badge>
  )
}

export function CarteOffreExterne({ o }: { o: any }) {
  return (
    <Link to={`/offres/externe/${o.id}`} className="carte-interactive group block rounded-lg border border-slate-200 bg-white p-4 shadow-carte active:scale-[.995] sm:p-5">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-violet-100 bg-violet-50 text-violet-500">
          <Globe2 className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-marine-900 group-hover:text-marine-700">{o.titre}</h3>
            <BadgeExterne />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{o.entreprise || 'Entreprise non précisée'}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            {(o.ville || o.pays) && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {lieu(o.ville, o.pays)}
              </span>
            )}
            {o.contrat && <Badge>{o.contrat}</Badge>}
            <span className="flex items-center gap-1">
              <ExternalLink className="h-3.5 w-3.5" /> Source : {o.source_nom}
            </span>
            {o.publiee_le && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {ilYa(o.publiee_le)}
              </span>
            )}
          </div>
          {o.resume && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{o.resume}</p>}
        </div>
      </div>
    </Link>
  )
}

// Accord du candidat pour le Talent Pool : facultatif, décoché par défaut, daté, révocable, versionné.
export function CarteTalentPool() {
  const { data, recharger } = useDonnees('/api/candidat/consentement')
  const { toast } = useSession()
  const [en, setEn] = useState(false)
  // Affichage immédiat du choix (le serveur confirme ensuite ; en cas d'erreur, on revient à l'état enregistré).
  const [local, setLocal] = useState<{ accorde?: boolean; notificationsOffres?: boolean }>({})
  if (!data) return null
  const changer = async (corps: any, ok: string) => {
    setEn(true)
    setLocal((l) => ({ ...l, ...corps }))
    try {
      await api.post('/api/candidat/consentement', corps)
      toast(ok)
      await recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setLocal({})
      setEn(false)
    }
  }
  const actif = local.accorde ?? data.actif
  const notif = local.notificationsOffres ?? data.notificationsOffres
  const dernier = data.historique?.[0]
  return (
    <Carte titre="Talent Pool Elite">
      <label className="flex cursor-pointer gap-3">
        <input type="checkbox" className="mt-1" checked={actif} disabled={en} onChange={(e) => changer({ accorde: e.target.checked }, e.target.checked ? 'Accord enregistré.' : 'Accord retiré.')} />
        <span className="text-sm text-slate-700">{data.texte}</span>
      </label>
      <p className="mt-2 text-xs text-slate-500">
        Facultatif. {dernier ? `${dernier.accorde ? 'Accordé' : 'Retiré'} le ${dateCourte(dernier.cree_le)} (version ${dernier.version}).` : 'Aucun accord donné.'} Vous pouvez le retirer à tout moment.{' '}
        <Link to="/legal/veille" className="lien">
          Détails
        </Link>
      </p>
      {data.actif && data.version !== data.versionActuelle && <p className="mt-2 rounded-md bg-amber-50 p-2 text-xs text-amber-900">Le texte a changé depuis votre accord : cochez à nouveau pour accepter la nouvelle version.</p>}
      <label className="mt-3 flex cursor-pointer gap-3 border-t border-slate-100 pt-3">
        <input type="checkbox" className="mt-1" checked={notif} disabled={en} onChange={(e) => changer({ notificationsOffres: e.target.checked }, 'Préférence enregistrée.')} />
        <span className="text-sm text-slate-700">Me prévenir quand une nouvelle offre correspond à mon profil</span>
      </label>
    </Carte>
  )
}

const ETAPE_EXT: Record<string, [string, string]> = {
  etudiee: ['En étude par Elite Emploi', 'bleu'],
  preselectionnee: ['Présélectionnée', 'violet'],
  presentee: ['Présentée au recruteur', 'violet'],
  entretien: ['Entretien prévu', 'vert'],
  retenue: ['Retenue', 'vert'],
  non_retenue: ['Non retenue', 'gris'],
}
const STATUT_EXT: Record<string, [string, string]> = {
  enregistree: ['Reçue par Elite Emploi', 'orange'],
  transmise: ['Transmise à l’entreprise', 'vert'],
  a_realiser_externe: ['À faire sur le site d’origine', 'violet'],
}
export function CandidaturesExternes() {
  const { data } = useDonnees<any[]>('/api/candidat/candidatures-externes')
  if (!data?.length) return null
  return (
    <Carte titre="Offres externes" sousTitre="Offres repérées sur d’autres sites" pad={false} className="mt-6">
      <ul className="divide-y divide-slate-100">
        {data.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
            <div className="min-w-0">
              <Link to={`/offres/externe/${c.offre_id}`} className="font-medium text-marine-900 hover:underline">
                {c.titre}
              </Link>
              <div className="text-xs text-slate-500">
                {c.reference ? `N° ${c.reference} · ` : ''}
                {c.entreprise || 'Entreprise non précisée'} · {dateCourte(c.cree_le)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {c.statut === 'transmise' && <Badge ton="vert">Transmise à l’entreprise</Badge>}
              {ETAPE_EXT[c.etape] ? <Badge ton={ETAPE_EXT[c.etape][1]}>{ETAPE_EXT[c.etape][0]}</Badge> : c.statut !== 'transmise' && <Badge ton={STATUT_EXT[c.statut]?.[1]}>{STATUT_EXT[c.statut]?.[0] ?? c.statut}</Badge>}
              {c.statut === 'a_realiser_externe' && (
                <a href={c.url_origine} target="_blank" rel="noopener noreferrer nofollow" className="lien text-xs">
                  Ouvrir
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Carte>
  )
}
