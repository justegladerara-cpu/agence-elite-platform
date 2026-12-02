// Éléments liés aux offres : carte d'offre, logo d'entreprise, ligne d'informations.
import { Link } from 'react-router-dom'
import { Building2, Clock, MapPin, Wallet } from 'lucide-react'
import { formatSalaire } from '../../commun/referentiels'
import { contrat, ilYa, lieu, teletravail } from '../format'
import { Badge, cx } from './ui'

export function LogoEntreprise({ id, nom, taille = 'md' }: { id?: string | null; nom: string; taille?: 'sm' | 'md' | 'lg' }) {
  const c = taille === 'sm' ? 'h-9 w-9' : taille === 'lg' ? 'h-16 w-16' : 'h-11 w-11'
  if (id) return <img src={`/api/fichiers/${id}`} alt="" className={cx(c, 'shrink-0 rounded-md border border-slate-200 bg-white object-contain p-1')} />
  return (
    <span className={cx(c, 'flex shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-400')}>
      <Building2 className={taille === 'lg' ? 'h-7 w-7' : 'h-5 w-5'} aria-label={nom} />
    </span>
  )
}

export function CarteOffre({ o, compact = false }: { o: any; compact?: boolean }) {
  const salaire = formatSalaire(o.salaire_min, o.salaire_max, o.devise)
  return (
    <Link to={`/offres/${o.id}`} className="carte-interactive group block rounded-lg border border-slate-200 bg-white p-4 shadow-carte active:scale-[.995] sm:p-5">
      <div className="flex items-start gap-4">
        <LogoEntreprise id={o.logo_fichier_id} nom={o.entreprise_nom} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-marine-900 group-hover:text-marine-700">{o.titre}</h3>
            {o.a_la_une ? <Badge ton="bleu">À la une</Badge> : null}
            {o.offre_verifiee ? <Badge ton="vert">Offre vérifiée</Badge> : null}
            {o.etat_recrutement === 'pourvue' ? <Badge>Pourvue</Badge> : o.etat_recrutement === 'en_selection' ? <Badge ton="bleu">En sélection</Badge> : null}
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{o.entreprise_nom}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {lieu(o.ville, o.pays)}
            </span>
            {o.contrat && <Badge>{contrat(o.contrat)}</Badge>}
            {o.teletravail && o.teletravail !== 'non' && <Badge ton="violet">{teletravail(o.teletravail)}</Badge>}
            {salaire && (
              <span className="flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5" /> {salaire}
              </span>
            )}
            {o.publiee_le && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {ilYa(o.publiee_le)}
              </span>
            )}
          </div>
          {!compact && o.extrait && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{o.extrait}</p>}
        </div>
      </div>
    </Link>
  )
}
