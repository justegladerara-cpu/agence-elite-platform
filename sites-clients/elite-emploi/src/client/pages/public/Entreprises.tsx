import { Link, useParams } from 'react-router-dom'
import { ExternalLink, MapPin, Users } from 'lucide-react'
import { useDonnees } from '../../api'
import { CarteOffre, LogoEntreprise } from '../../composants/offres'
import { Carte, Erreur, PageChargement, Squelette, Vide } from '../../composants/ui'
import { lieu } from '../../format'

export function Entreprises() {
  const { data } = useDonnees<any[]>('/api/entreprises')
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold">Entreprises qui recrutent</h1>
      <p className="mt-1 text-sm text-slate-500">
        Entreprises inscrites et vérifiées par Agence Elite.{' '}
        <Link to="/repertoire" className="lien">
          Voir le répertoire de toutes les entreprises qui recrutent au Congo
        </Link>
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!data
          ? [0, 1, 2].map((i) => (
              <div key={i} className="carte p-5">
                <Squelette lignes={2} />
              </div>
            ))
          : data.map((e) => (
              <Link key={e.slug} to={`/entreprises/${e.slug}`} className="carte flex items-center gap-4 p-5 transition hover:border-marine-300">
                <LogoEntreprise id={e.logo_fichier_id} nom={e.nom} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-marine-900">{e.nom}</p>
                  <p className="truncate text-xs text-slate-500">{[e.secteur, lieu(e.ville, e.pays)].filter(Boolean).join(' · ')}</p>
                  <p className="mt-1 text-xs font-medium text-marine-600">
                    {e.offres} offre{e.offres > 1 ? 's' : ''} en ligne
                  </p>
                </div>
              </Link>
            ))}
      </div>
      {data && !data.length && (
        <div className="carte mt-6">
          <Vide titre="Aucune entreprise pour le moment" />
        </div>
      )}
    </div>
  )
}

export function Entreprise() {
  const { slug } = useParams()
  const { data, erreur } = useDonnees(`/api/entreprises/${slug}`, [slug])
  if (erreur)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Erreur texte={erreur} />
      </div>
    )
  if (!data)
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <PageChargement />
      </div>
    )
  const e = data.entreprise
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-5">
        <LogoEntreprise id={e.logo_fichier_id} nom={e.nom} taille="lg" />
        <div>
          <h1 className="text-2xl font-semibold">{e.nom}</h1>
          <div className="mt-1 flex flex-wrap gap-4 text-sm text-slate-500">
            {e.ville && (
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {lieu(e.ville, e.pays)}
              </span>
            )}
            {e.taille && (
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" /> {e.taille} salariés
              </span>
            )}
            {e.site && (
              <a href={e.site} target="_blank" rel="noreferrer noopener" className="lien flex items-center gap-1">
                Site web <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Offres en ligne ({data.offres.length})</h2>
          {data.offres.length ? data.offres.map((o: any) => <CarteOffre key={o.id} o={o} />) : <div className="carte"><Vide titre="Aucune offre en ligne" /></div>}
        </div>
        {e.description && (
          <Carte titre="À propos">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{e.description}</p>
          </Carte>
        )}
      </div>
    </div>
  )
}
