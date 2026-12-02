// Répertoire des entreprises qui recrutent au Congo : construit à partir des offres repérées (publiques),
// complété et vérifié par l'équipe. Aucune coordonnée privée : seules les informations vérifiées sont affichées.
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BadgeCheck, Briefcase, Building2, CalendarClock, ExternalLink, Globe, MapPin, Search } from 'lucide-react'
import { useDonnees } from '../../api'
import { LogoEntreprise } from '../../composants/offres'
import { Badge, Carte, Entree, Erreur, PageChargement, Pagination, Selection, Squelette, Vide } from '../../composants/ui'
import { dateCourte, ilYa } from '../../format'

export function Repertoire() {
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') ?? '')
  const page = Number(sp.get('page') ?? 1) || 1
  const params = new URLSearchParams(sp)
  const { data, erreur } = useDonnees<any>(`/api/repertoire?${params.toString()}`, [sp.toString()])
  const maj = (k: string, v: string) => {
    const n = new URLSearchParams(sp)
    v ? n.set(k, v) : n.delete(k)
    if (k !== 'page') n.delete('page')
    setSp(n)
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold text-marine-900">Répertoire des entreprises au Congo</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-500">Entreprises qui recrutent ou ont recruté au Congo, repérées à partir des offres d’emploi publiques. Les fiches marquées « vérifiée » ont été contrôlées par l’équipe Elite Emploi.</p>
      <form
        className="mt-5 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          maj('q', q.trim())
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Entree className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, secteur, activité…" aria-label="Rechercher une entreprise" />
        </div>
        <Selection value={sp.get('ville') ?? ''} onChange={(e) => maj('ville', e.target.value)} aria-label="Ville" className="sm:w-48">
          <option value="">Toutes les villes</option>
          {['Brazzaville', 'Pointe-Noire', 'Dolisie', 'Ouesso', 'Nkayi', 'Oyo', 'Owando', 'Impfondo'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Selection>
        {data?.secteurs?.length > 0 && (
          <Selection value={sp.get('secteur') ?? ''} onChange={(e) => maj('secteur', e.target.value)} aria-label="Secteur" className="sm:w-56">
            <option value="">Tous les secteurs</option>
            {data.secteurs.map((s: any) => (
              <option key={s.secteur} value={s.secteur}>
                {s.secteur}
              </option>
            ))}
          </Selection>
        )}
        <label className="flex items-center gap-2 whitespace-nowrap px-1 text-sm text-slate-600">
          <input type="checkbox" checked={sp.get('actives') === '1'} onChange={(e) => maj('actives', e.target.checked ? '1' : '')} /> Recrute en ce moment
        </label>
      </form>
      {erreur && <Erreur texte={erreur} />}
      <p className="mt-4 text-xs text-slate-500">{data ? `${data.total} entreprise${data.total > 1 ? 's' : ''}` : ' '}</p>
      <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!data
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="carte p-5">
                <Squelette lignes={2} />
              </div>
            ))
          : data.items.map((e: any) => (
              <Link key={e.slug} to={`/repertoire/${e.slug}`} className="carte flex items-start gap-4 p-5 transition hover:border-marine-300">
                <LogoEntreprise id={e.logo_fichier_id} nom={e.nom} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-semibold text-marine-900">
                    <span className="truncate">{e.nom}</span>
                    {e.statut === 'verifiee' && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Fiche vérifiée" />}
                  </p>
                  <p className="truncate text-xs text-slate-500">{[e.secteur, e.ville || e.villes?.[0]].filter(Boolean).join(' · ') || 'Secteur à compléter'}</p>
                  <p className="mt-1.5 text-xs">
                    {e.nb_offres_actives > 0 ? (
                      <span className="font-medium text-emerald-700">
                        {e.nb_offres_actives} offre{e.nb_offres_actives > 1 ? 's' : ''} en cours
                      </span>
                    ) : (
                      <span className="text-slate-500">Dernière offre {ilYa(e.derniere_offre_le)}</span>
                    )}
                  </p>
                </div>
              </Link>
            ))}
      </div>
      {data && !data.items.length && (
        <div className="carte mt-4">
          <Vide titre="Aucune entreprise trouvée" texte="Modifiez la recherche ou les filtres." icone={<Building2 className="h-6 w-6" />} />
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="mt-6">
          <Pagination page={page} pages={data.pages} changer={(p) => maj('page', String(p))} />
        </div>
      )}
    </div>
  )
}

export function FicheRepertoire() {
  const { slug } = useParams()
  const { data, erreur } = useDonnees<any>(`/api/repertoire/${slug}`, [slug])
  if (erreur)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Erreur texte={erreur} />
        <Link to="/repertoire" className="lien mt-4 inline-block text-sm">
          Retour au répertoire
        </Link>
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
      <Link to="/repertoire" className="lien text-sm">
        ← Répertoire des entreprises
      </Link>
      <div className="carte mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <LogoEntreprise id={e.logo_fichier_id} nom={e.nom} taille="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold text-marine-900">
            {e.nom}
            {e.verifiee ? (
              <Badge ton="vert">
                <BadgeCheck className="h-3.5 w-3.5" /> Fiche vérifiée
              </Badge>
            ) : (
              <Badge>Fiche construite à partir des offres publiques</Badge>
            )}
          </h1>
          {e.nom_commercial && <p className="text-sm text-slate-500">{e.nom_commercial}</p>}
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
            {e.secteur && (
              <span className="flex items-center gap-1.5">
                <Briefcase className="h-4 w-4" /> {e.secteur}
              </span>
            )}
            {(e.ville || e.villes.length > 0) && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {e.ville || e.villes.join(', ')}
              </span>
            )}
            {e.site && (
              <a href={e.site} target="_blank" rel="noopener noreferrer nofollow" className="lien flex items-center gap-1.5">
                <Globe className="h-4 w-4" /> Site officiel
              </a>
            )}
            {e.page_carriere && (
              <a href={e.page_carriere} target="_blank" rel="noopener noreferrer nofollow" className="lien flex items-center gap-1.5">
                <ExternalLink className="h-4 w-4" /> Page carrière
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {(e.presentation || e.activites) && (
            <Carte titre="Présentation">
              {e.presentation && <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{e.presentation}</p>}
              {e.activites && <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{e.activites}</p>}
            </Carte>
          )}
          <Carte titre="Offres en cours" sousTitre={`${data.offres.length} offre${data.offres.length > 1 ? 's' : ''} actuellement en ligne`} pad={false}>
            {data.offres.length ? (
              <ul className="divide-y divide-slate-100">
                {data.offres.map((o: any) => (
                  <li key={o.id}>
                    <Link to={`/offres/externe/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm hover:bg-slate-50">
                      <span className="font-medium text-marine-900">{o.titre}</span>
                      <span className="flex items-center gap-3 text-xs text-slate-500">
                        {o.ville && <span>{o.ville}</span>}
                        {o.contrat && <Badge>{o.contrat}</Badge>}
                        {o.date_limite && (
                          <span className="flex items-center gap-1">
                            <CalendarClock className="h-3.5 w-3.5" /> {dateCourte(o.date_limite)}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Vide titre="Aucune offre en cours" texte="Les prochaines offres repérées apparaîtront ici." />
            )}
          </Carte>
        </div>
        <aside className="space-y-4">
          <Carte titre="En bref">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Offres repérées au total</dt>
                <dd className="font-semibold">{e.nb_offres}</dd>
              </div>
              {e.premiere_offre_le && (
                <div>
                  <dt className="text-xs text-slate-500">Période</dt>
                  <dd>
                    {dateCourte(e.premiere_offre_le)} – {dateCourte(e.derniere_offre_le)}
                  </dd>
                </div>
              )}
              {e.metiers.length > 0 && (
                <div>
                  <dt className="text-xs text-slate-500">Métiers recrutés</dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {e.metiers.map((m: string) => (
                      <Badge key={m}>{m}</Badge>
                    ))}
                  </dd>
                </div>
              )}
              {e.competences.length > 0 && (
                <div>
                  <dt className="text-xs text-slate-500">Compétences demandées</dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {e.competences.slice(0, 15).map((m: string) => (
                      <Badge key={m} ton="bleu">
                        {m}
                      </Badge>
                    ))}
                  </dd>
                </div>
              )}
              {e.adresse && (
                <div>
                  <dt className="text-xs text-slate-500">Adresse</dt>
                  <dd>{e.adresse}</dd>
                </div>
              )}
              {e.email_recrutement && (
                <div>
                  <dt className="text-xs text-slate-500">Recrutement</dt>
                  <dd className="break-all">{e.email_recrutement}</dd>
                </div>
              )}
              {e.sources.length > 0 && (
                <div>
                  <dt className="text-xs text-slate-500">Sources publiques</dt>
                  <dd className="text-xs text-slate-600">{e.sources.join(', ')}</dd>
                </div>
              )}
            </dl>
          </Carte>
          <p className="text-xs leading-relaxed text-slate-500">
            Cette fiche n’est pas publiée par l’entreprise. Elite Emploi n’a pas de mandat de recrutement de sa part sauf mention contraire. Une erreur ? Écrivez à l’équipe depuis la page{' '}
            <Link to="/recruter" className="lien">
              Recruter
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  )
}
