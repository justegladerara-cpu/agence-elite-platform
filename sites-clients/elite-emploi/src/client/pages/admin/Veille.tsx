// Administration → Veille emploi : offres externes, sources, collectes et candidatures externes.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ExternalLink, Pause, Pencil, Play, Plus, RefreshCw, Search, Sparkles } from 'lucide-react'
import { ETAPES_SOURCING } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { SupportsOffre } from '../../composants/supports'
import { Badge, Bascule, Bouton, Carte, Champ, EnTete, Entree, Erreur, Etiquettes, Fenetre, Onglets, PageChargement, Pagination, Selection, Vide, Zone } from '../../composants/ui'
import { dateCourte, dateHeure, ilYa } from '../../format'
import { useSession } from '../../session'

export const STATUTS_EXT: Record<string, [string, string]> = {
  detectee: ['Détectée', 'bleu'],
  verification: ['En vérification', 'orange'],
  validee: ['Validée', 'violet'],
  publiee: ['Publiée', 'vert'],
  masquee: ['Masquée', 'gris'],
  expiree: ['Expirée', 'gris'],
  rejetee: ['Rejetée', 'rouge'],
}
const STATUT_SOURCE: Record<string, [string, string]> = { active: ['Active', 'vert'], suspendue: ['Suspendue', 'gris'], a_verifier: ['À vérifier', 'orange'] }
const METHODES: Record<string, string> = { liens: 'Page de liste + annonces', jsonld: 'Données structurées (JobPosting)', rss: 'Flux RSS', api_reliefweb: 'API ReliefWeb' }
const STATUT_COLLECTE: Record<string, [string, string]> = { reussie: ['Réussie', 'vert'], partielle: ['Partielle', 'orange'], echec: ['Échec', 'rouge'] }
const STATUT_CAND: Record<string, [string, string]> = { enregistree: ['Reçue', 'orange'], transmise: ['Transmise', 'vert'], a_realiser_externe: ['Sur le site d’origine', 'violet'] }

type Onglet = 'offres' | 'sources' | 'collectes' | 'candidatures'

export function Veille() {
  const [params, setParams] = useSearchParams()
  const onglet = (params.get('onglet') as Onglet) || 'offres'
  const changer = (o: Onglet) => setParams(new URLSearchParams({ onglet: o }))
  return (
    <div className="space-y-6">
      <EnTete titre="Veille emploi" description="Offres repérées sur d’autres sites au Congo : vérification, publication, sources et candidatures." />
      <Onglets
        onglets={[
          { id: 'offres', label: 'Offres externes' },
          { id: 'sources', label: 'Sources' },
          { id: 'collectes', label: 'Collectes' },
          { id: 'candidatures', label: 'Candidatures externes' },
        ]}
        actif={onglet}
        changer={changer}
      />
      {onglet === 'offres' && <OffresExternes />}
      {onglet === 'sources' && <Sources />}
      {onglet === 'collectes' && <Collectes source={params.get('source')} />}
      {onglet === 'candidatures' && <CandidaturesExternesAdmin />}
    </div>
  )
}

// ---------- Offres externes ----------
const VIDE = { titre: '', entreprise: '', ville: '', pays: 'CG', metier: '', resume: '', contrat: '', experience: '', formation: '', competences: [] as string[], date_limite: '', salaire: '', mode_candidature: 'externe', url_origine: '' }

function FormulaireOffre({ f, setF, creation }: { f: any; setF: (f: any) => void; creation?: boolean }) {
  const m = (k: string, v: any) => setF({ ...f, [k]: v })
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {creation && (
        <Champ label="Lien de l’annonce d’origine" requis className="sm:col-span-2" aide="Annonce publique ; elle reste la référence pour le candidat.">
          <Entree value={f.url_origine} onChange={(e) => m('url_origine', e.target.value)} placeholder="https://…" />
        </Champ>
      )}
      <Champ label="Poste" requis className="sm:col-span-2">
        <Entree value={f.titre ?? ''} onChange={(e) => m('titre', e.target.value)} />
      </Champ>
      <Champ label="Entreprise">
        <Entree value={f.entreprise ?? ''} onChange={(e) => m('entreprise', e.target.value)} />
      </Champ>
      <Champ label="Ville">
        <Entree value={f.ville ?? ''} onChange={(e) => m('ville', e.target.value)} list="villes-congo" />
      </Champ>
      <datalist id="villes-congo">
        {['Brazzaville', 'Pointe-Noire', 'Dolisie', 'Ouesso', 'Nkayi', 'Oyo', 'Sibiti', 'Owando', 'Impfondo', 'Madingou'].map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <Champ label="Contrat">
        <Entree value={f.contrat ?? ''} onChange={(e) => m('contrat', e.target.value)} placeholder="CDI, CDD, stage…" />
      </Champ>
      <Champ label="Date limite">
        <Entree type="date" value={f.date_limite ?? ''} onChange={(e) => m('date_limite', e.target.value)} />
      </Champ>
      <Champ label="Expérience">
        <Entree value={f.experience ?? ''} onChange={(e) => m('experience', e.target.value)} />
      </Champ>
      <Champ label="Formation">
        <Entree value={f.formation ?? ''} onChange={(e) => m('formation', e.target.value)} />
      </Champ>
      <Champ label="Résumé" className="sm:col-span-2" aide="Court résumé factuel, sans recopier l’annonce entière (1 200 caractères au plus).">
        <Zone value={f.resume ?? ''} onChange={(e) => m('resume', e.target.value)} maxLength={1200} rows={5} />
      </Champ>
      <Champ label="Compétences" className="sm:col-span-2">
        <Etiquettes valeurs={f.competences ?? []} changer={(v) => m('competences', v)} />
      </Champ>
      <Champ label="Candidature" className="sm:col-span-2">
        <Selection value={f.mode_candidature} onChange={(e) => m('mode_candidature', e.target.value)}>
          <option value="externe">Sur le site d’origine uniquement</option>
          <option value="elite">Aussi via Elite Emploi (l’équipe transmet elle-même les dossiers)</option>
        </Selection>
      </Champ>
    </div>
  )
}

function OffresExternes() {
  const { toast } = useSession()
  const [statut, setStatut] = useState('')
  const [q, setQ] = useState('')
  const [recherche, setRecherche] = useState('')
  const [page, setPage] = useState(1)
  const chemin = `/api/admin/offres-externes?${new URLSearchParams({ ...(statut ? { statut } : {}), ...(recherche ? { q: recherche } : {}), page: String(page) })}`
  const { data, erreur, recharger, chargement } = useDonnees(chemin, [chemin])
  const [ouverte, setOuverte] = useState<string | null>(null)
  const [ajout, setAjout] = useState<any>(null)
  const ajouter = async () => {
    try {
      const r = await api.post('/api/admin/offres-externes', ajout)
      toast('Offre ajoutée. Vérifiez-la puis publiez-la.')
      setAjout(null)
      recharger()
      setOuverte(r.id)
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  const total = data ? Object.values(data.comptes as Record<string, number>).reduce((a, b) => a + b, 0) : 0
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[['', 'Toutes', total], ...Object.entries(STATUTS_EXT).map(([k, [l]]) => [k, l, data?.comptes?.[k] ?? 0])].map(([k, l, n]) => (
          <button key={k as string} onClick={() => (setStatut(k as string), setPage(1))} className={`rounded-md px-3 py-1.5 text-sm font-medium ${statut === k ? 'bg-marine-800 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {l} <span className="opacity-70">{n as number}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <form onSubmit={(e) => (e.preventDefault(), setRecherche(q.trim()), setPage(1))} className="flex min-w-0 flex-1 gap-2">
          <label className="champ flex min-w-0 flex-1 items-center gap-2 py-0">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Poste, entreprise, ville…" className="h-10 w-full min-w-0 border-0 bg-transparent text-sm outline-none" />
          </label>
          <Bouton variante="secondaire">Chercher</Bouton>
        </form>
        <Bouton onClick={() => setAjout({ ...VIDE })} icone={<Plus className="h-4 w-4" />}>
          Ajouter une offre
        </Bouton>
      </div>
      {!data ? (
        <PageChargement />
      ) : data.items.length ? (
        <Carte pad={false} className={chargement ? 'opacity-60' : ''}>
          <table className="tableau">
            <thead>
              <tr>
                <th>Offre</th>
                <th>Source</th>
                <th>Détectée</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((o: any) => (
                <tr key={o.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOuverte(o.id)}>
                  <td>
                    <div className="font-medium text-marine-900">{o.titre}</div>
                    <div className="text-xs text-slate-500">{[o.entreprise, o.ville].filter(Boolean).join(' · ') || '—'}</div>
                  </td>
                  <td className="text-slate-600">
                    {o.source_nom}
                    {o.sources_vues > 1 && <div className="text-xs text-slate-400">vue sur {o.sources_vues} pages</div>}
                  </td>
                  <td className="whitespace-nowrap text-slate-600">{dateCourte(o.publiee_le) || '—'}</td>
                  <td>
                    <Badge ton={STATUTS_EXT[o.statut]?.[1]}>{STATUTS_EXT[o.statut]?.[0]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Carte>
      ) : (
        <Carte>
          <Vide titre="Aucune offre externe ici" texte="Les offres apparaissent après une collecte sur une source active, ou quand l’équipe en ajoute une à la main." />
        </Carte>
      )}
      {data && <Pagination page={page} pages={data.pages} changer={setPage} />}
      {ouverte && <FicheOffreExterne id={ouverte} fermer={() => (setOuverte(null), recharger())} />}
      <Fenetre
        ouverte={Boolean(ajout)}
        fermer={() => setAjout(null)}
        titre="Ajouter une offre externe"
        large
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setAjout(null)}>
              Annuler
            </Bouton>
            <Bouton onClick={ajouter}>Ajouter</Bouton>
          </>
        }
      >
        {ajout && <FormulaireOffre f={ajout} setF={setAjout} creation />}
      </Fenetre>
    </div>
  )
}

function FicheOffreExterne({ id, fermer }: { id: string; fermer: () => void }) {
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/admin/offres-externes/${id}`, [id])
  const [f, setF] = useState<any>(null)
  const [vue, setVue] = useState<'fiche' | 'supports' | 'historique'>('fiche')
  const [motif, setMotif] = useState('')
  useEffect(() => {
    if (data) setF({ ...data.offre, date_limite: data.offre.date_limite?.slice(0, 10) ?? '' })
  }, [data])
  const enregistrer = async () => {
    try {
      await api.put(`/api/admin/offres-externes/${id}`, f)
      toast('Offre enregistrée.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const statut = async (s: string) => {
    try {
      if (s !== 'detectee') await api.put(`/api/admin/offres-externes/${id}`, f)
      await api.post(`/api/admin/offres-externes/${id}/statut`, { statut: s, motif: motif || undefined })
      toast(`Offre : ${STATUTS_EXT[s][0].toLowerCase()}.`)
      setMotif('')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const o = data?.offre
  return (
    <Fenetre ouverte fermer={fermer} titre={o ? o.titre : 'Offre externe'} large>
      {erreur && <Erreur texte={erreur} />}
      {!f || !o ? (
        <PageChargement />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge ton={STATUTS_EXT[o.statut]?.[1]}>{STATUTS_EXT[o.statut]?.[0]}</Badge>
            <span className="text-slate-500">Source : {o.source_nom}</span>
            <a href={o.url_origine} target="_blank" rel="noopener noreferrer nofollow" className="lien inline-flex items-center gap-1">
              Annonce d’origine <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {o.statut === 'publiee' && (
              <Link to={`/offres/externe/${o.id}`} target="_blank" className="lien">
                Voir sur le site
              </Link>
            )}
          </div>
          <Onglets
            onglets={[
              { id: 'fiche', label: 'Fiche' },
              { id: 'supports', label: 'Flyer et réseaux' },
              { id: 'historique', label: 'Historique', compte: data.historique.length },
            ]}
            actif={vue}
            changer={setVue}
          />
          {vue === 'fiche' && (
            <>
              <FormulaireOffre f={f} setF={setF} />
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Bouton variante="secondaire" onClick={enregistrer}>
                  Enregistrer
                </Bouton>
                {o.statut !== 'publiee' && <Bouton onClick={() => statut('publiee')}>Publier sur Elite Emploi</Bouton>}
                {['detectee'].includes(o.statut) && (
                  <Bouton variante="secondaire" onClick={() => statut('verification')}>
                    Mettre en vérification
                  </Bouton>
                )}
                {['detectee', 'verification'].includes(o.statut) && (
                  <Bouton variante="secondaire" onClick={() => statut('validee')}>
                    Valider sans publier
                  </Bouton>
                )}
                {o.statut === 'publiee' && (
                  <Bouton variante="secondaire" onClick={() => statut('masquee')}>
                    Masquer
                  </Bouton>
                )}
                {!['rejetee', 'expiree'].includes(o.statut) && (
                  <Bouton variante="discret" onClick={() => statut('expiree')}>
                    Marquer expirée
                  </Bouton>
                )}
              </div>
              {o.statut !== 'rejetee' && (
                <div className="flex flex-wrap gap-2">
                  <Entree className="min-w-0 flex-1" value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Motif du rejet (facultatif)" />
                  <Bouton variante="danger" onClick={() => statut('rejetee')}>
                    Rejeter
                  </Bouton>
                </div>
              )}
              <div className="flex flex-wrap gap-2 text-sm">
                <Link to={`/admin/match?externe=${o.id}`} className="lien inline-flex items-center gap-1">
                  <Sparkles className="h-4 w-4" /> Candidats compatibles (Talent Pool)
                </Link>
              </div>
              {data.candidatures.length > 0 && (
                <Carte titre="Candidatures" pad={false}>
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.candidatures.map((c: any) => (
                      <li key={c.id} className="flex justify-between px-5 py-2">
                        <span>{c.nom}</span>
                        <Badge ton={STATUT_CAND[c.statut]?.[1]}>{STATUT_CAND[c.statut]?.[0]}</Badge>
                      </li>
                    ))}
                  </ul>
                </Carte>
              )}
            </>
          )}
          {vue === 'supports' && <SupportsOffre offre={{ ...o, externe: true, source_nom: o.source_manuelle ? null : o.source_nom }} />}
          {vue === 'historique' && (
            <ul className="space-y-2 text-sm">
              {data.historique.map((h: any) => (
                <li key={h.id} className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                  <span>
                    <span className="font-medium">{STATUTS_EXT[h.action]?.[0] ?? h.action.replace(/_/g, ' ')}</span>
                    {h.detail ? ` · ${h.detail}` : ''} <span className="text-slate-500">· {h.acteur_nom ?? 'Robot de veille'}</span>
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">{dateHeure(h.cree_le)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Fenetre>
  )
}

// ---------- Sources ----------
const SOURCE_VIDE = { nom: '', url: 'https://', type: 'site_emploi', pays: 'CG', methode: 'liens', config: { motif_liens: '', max: 25, appname: '' }, frequence_heures: 24, conditions: '', publication_auto: false }

function Sources() {
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees<any[]>('/api/admin/veille/sources')
  const [f, setF] = useState<any>(null)
  const [encours, setEncours] = useState<string | null>(null)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const enregistrer = async () => {
    try {
      if (f.id) await api.put(`/api/admin/veille/sources/${f.id}`, f)
      else await api.post('/api/admin/veille/sources', f)
      toast('Source enregistrée.')
      setF(null)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const statut = async (id: string, s: string) => {
    try {
      await api.post(`/api/admin/veille/sources/${id}/statut`, { statut: s })
      toast(s === 'active' ? 'Source activée : elle sera collectée par le robot.' : 'Source suspendue.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const collecter = async (id: string) => {
    setEncours(id)
    try {
      const r = await api.post(`/api/admin/veille/sources/${id}/collecter`)
      toast(r.statut === 'echec' ? `Échec : ${r.journal?.[0] ?? ''}` : `${r.nouvelles} nouvelle(s), ${r.doublons} doublon(s).`, r.statut === 'echec' ? 'erreur' : 'ok')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEncours(null)
    }
  }
  const modifier = (s: any) => {
    const c = JSON.parse(s.config || '{}')
    setF({ ...s, config: { ...c, motif_liens: c.motif_liens ?? '', max: c.max ?? 25, appname: c.appname ?? '' }, observation: c.observation, publication_auto: Boolean(s.publication_auto), conditions: s.conditions ?? '' })
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-2xl text-sm text-slate-600">Une source n’est collectée qu’une fois active. Pour l’activer, documentez ses conditions d’utilisation. Le robot respecte robots.txt et ne contourne aucune protection.</p>
        <Bouton onClick={() => setF({ ...SOURCE_VIDE })} icone={<Plus className="h-4 w-4" />}>
          Ajouter une source
        </Bouton>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {data
          .filter((s) => s.type !== 'manuelle')
          .map((s) => {
            const obs = JSON.parse(s.config || '{}').observation
            return (
              <Carte key={s.id} titre={s.nom} actions={<Badge ton={STATUT_SOURCE[s.statut][1]}>{STATUT_SOURCE[s.statut][0]}</Badge>}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="lien break-all text-xs">
                  {s.url}
                </a>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-slate-500">Méthode</dt>
                    <dd>{METHODES[s.methode]}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Fréquence</dt>
                    <dd>{s.frequence_heures ? `toutes les ${s.frequence_heures} h` : 'à chaque passage du robot (2 fois par heure)'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Offres</dt>
                    <dd>
                      {s.nb_offres} · {s.nb_doublons} doublon(s)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Dernière collecte</dt>
                    <dd>{s.derniere_collecte ? ilYa(s.derniere_collecte) : 'jamais'}</dd>
                  </div>
                </dl>
                {s.derniere_erreur && (
                  <p className="mt-3 flex gap-1.5 rounded-md bg-accent-50 p-2 text-xs text-accent-700">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {s.derniere_erreur}
                  </p>
                )}
                {obs && <p className="mt-3 rounded-md bg-slate-50 p-2 text-xs leading-relaxed text-slate-600">{obs}</p>}
                <p className="mt-2 text-xs text-slate-500">Publication : {s.publication_auto ? 'directe' : 'après vérification'} · Conditions : {s.conditions ? 'documentées' : 'à documenter'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Bouton taille="sm" variante="secondaire" onClick={() => modifier(s)} icone={<Pencil className="h-3.5 w-3.5" />}>
                    Modifier
                  </Bouton>
                  {s.statut === 'active' ? (
                    <Bouton taille="sm" variante="secondaire" onClick={() => statut(s.id, 'suspendue')} icone={<Pause className="h-3.5 w-3.5" />}>
                      Suspendre
                    </Bouton>
                  ) : (
                    <Bouton taille="sm" variante="secondaire" onClick={() => statut(s.id, 'active')} icone={<Play className="h-3.5 w-3.5" />}>
                      Activer
                    </Bouton>
                  )}
                  <Bouton taille="sm" onClick={() => collecter(s.id)} chargement={encours === s.id} disabled={!s.conditions} icone={<RefreshCw className="h-3.5 w-3.5" />}>
                    Collecter maintenant
                  </Bouton>
                  <Link to={`/admin/veille?onglet=collectes&source=${s.id}`} className="lien self-center text-xs">
                    Historique
                  </Link>
                </div>
              </Carte>
            )
          })}
      </div>
      <Fenetre
        ouverte={Boolean(f)}
        fermer={() => setF(null)}
        titre={f?.id ? 'Modifier la source' : 'Nouvelle source'}
        large
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setF(null)}>
              Annuler
            </Bouton>
            <Bouton onClick={enregistrer}>Enregistrer</Bouton>
          </>
        }
      >
        {f && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Nom" requis>
              <Entree value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
            </Champ>
            <Champ label="Type">
              <Selection value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
                <option value="site_emploi">Site d’emploi</option>
                <option value="institution">Institution publique</option>
                <option value="entreprise">Site d’entreprise</option>
                <option value="api">API officielle</option>
              </Selection>
            </Champ>
            <Champ label="Adresse (page de liste, flux ou API)" requis className="sm:col-span-2">
              <Entree value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />
            </Champ>
            <Champ label="Méthode">
              <Selection value={f.methode} onChange={(e) => setF({ ...f, methode: e.target.value })}>
                {Object.entries(METHODES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Selection>
            </Champ>
            <Champ label="Fréquence (heures)">
              <Entree type="number" min={0} max={336} value={f.frequence_heures} onChange={(e) => setF({ ...f, frequence_heures: Number(e.target.value) })} />
            </Champ>
            {f.methode === 'liens' && (
              <Champ label="Motif des liens d’annonces" requis aide="Expression régulière sur le chemin, ex. ^/emploi/job-\d+$" className="sm:col-span-2">
                <Entree value={f.config.motif_liens} onChange={(e) => setF({ ...f, config: { ...f.config, motif_liens: e.target.value } })} />
              </Champ>
            )}
            {f.methode === 'api_reliefweb' && (
              <Champ label="Nom d’application ReliefWeb (appname)" aide="Fourni par ReliefWeb après demande d’accès." className="sm:col-span-2">
                <Entree value={f.config.appname} onChange={(e) => setF({ ...f, config: { ...f.config, appname: e.target.value } })} />
              </Champ>
            )}
            {f.observation && <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-600 sm:col-span-2">{f.observation}</p>}
            <Champ label="Conditions d’utilisation vérifiées" className="sm:col-span-2" aide="Ce que vous avez vérifié (CGU, robots.txt, accord du site) et la date. Obligatoire pour activer.">
              <Zone value={f.conditions} onChange={(e) => setF({ ...f, conditions: e.target.value })} rows={3} maxLength={2000} />
            </Champ>
            <div className="sm:col-span-2">
              <Bascule actif={f.publication_auto} changer={(v) => setF({ ...f, publication_auto: v })} label="Publier directement les offres de cette source (sans vérification)" />
            </div>
          </div>
        )}
      </Fenetre>
    </div>
  )
}

// ---------- Collectes ----------
function Collectes({ source }: { source: string | null }) {
  const { data, erreur, recharger } = useDonnees<any[]>(`/api/admin/veille/collectes${source ? `?source=${source}` : ''}`, [source])
  const [ouverte, setOuverte] = useState<any>(null)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  if (!data.length)
    return (
      <Carte>
        <Vide titre="Aucune collecte pour l’instant" texte="Le robot passe toutes les heures et collecte les sources actives dont la fréquence est atteinte." />
      </Carte>
    )
  return (
    <Carte pad={false}>
      <table className="tableau">
        <thead>
          <tr>
            <th>Date</th>
            <th>Source</th>
            <th>Déclencheur</th>
            <th>Résultat</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          {data.map((c) => (
            <tr key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOuverte(c)}>
              <td className="whitespace-nowrap">{dateHeure(c.debut)}</td>
              <td>{c.source_nom}</td>
              <td>{c.declencheur === 'manuel' ? 'Manuel' : 'Robot'}</td>
              <td className="text-slate-600">
                {c.trouvees} lue(s) · {c.nouvelles} nouvelle(s) · {c.doublons} doublon(s){c.erreurs ? ` · ${c.erreurs} erreur(s)` : ''}
              </td>
              <td>{c.statut ? <Badge ton={STATUT_COLLECTE[c.statut]?.[1]}>{STATUT_COLLECTE[c.statut]?.[0]}</Badge> : <Badge>En cours</Badge>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Fenetre ouverte={Boolean(ouverte)} fermer={() => setOuverte(null)} titre="Journal de la collecte">
        <ul className="space-y-1 text-xs text-slate-700">
          {ouverte?.journal.map((l: string, i: number) => (
            <li key={i} className="break-words">
              {l}
            </li>
          ))}
        </ul>
      </Fenetre>
    </Carte>
  )
}

// ---------- Candidatures externes ----------
function CandidaturesExternesAdmin() {
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees<any[]>('/api/admin/candidatures-externes')
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const transmise = async (id: string) => {
    try {
      await api.post(`/api/admin/candidatures-externes/${id}/transmise`)
      toast('Marquée comme transmise. Le candidat est prévenu.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const etape = async (id: string, valeur: string) => {
    try {
      await api.put(`/api/admin/candidatures-externes/${id}/etape`, { etape: valeur })
      toast('Étape enregistrée.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  if (!data.length)
    return (
      <Carte>
        <Vide titre="Aucune candidature externe" />
      </Carte>
    )
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Candidatures reçues avec « Postuler avec Elite Emploi ». Faites avancer chaque dossier d’étape en étape (le candidat est prévenu à partir de la présélection). Si vous envoyez le dossier à l’entreprise, marquez-le « transmise ». Rien n’est envoyé automatiquement.</p>
      <Carte pad={false}>
        <table className="tableau">
          <thead>
            <tr>
              <th>Candidat</th>
              <th>Offre</th>
              <th>Date</th>
              <th>Statut</th>
              <th>Étape</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="font-medium">{c.nom}</div>
                  <div className="text-xs text-slate-500">{c.email}</div>
                </td>
                <td>
                  <div>{c.titre}</div>
                  <div className="text-xs text-slate-500">{c.entreprise}</div>
                </td>
                <td className="whitespace-nowrap">{dateCourte(c.cree_le)}</td>
                <td>
                  <Badge ton={STATUT_CAND[c.statut]?.[1]}>{STATUT_CAND[c.statut]?.[0]}</Badge>
                </td>
                <td>
                  <Selection aria-label="Étape" className="h-8 min-w-[150px] text-xs" value={c.etape ?? 'recue'} onChange={(e) => etape(c.id, e.target.value)}>
                    {Object.entries(ETAPES_SOURCING).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </Selection>
                </td>
                <td className="whitespace-nowrap text-right">
                  {c.cv_fichier_id && (
                    <a href={`/api/fichiers/${c.cv_fichier_id}`} target="_blank" rel="noreferrer" className="lien mr-3 text-xs">
                      CV
                    </a>
                  )}
                  {c.statut === 'enregistree' && (
                    <Bouton taille="sm" variante="secondaire" onClick={() => transmise(c.id)}>
                      Marquer transmise
                    </Bouton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Carte>
    </div>
  )
}
