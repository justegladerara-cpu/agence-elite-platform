// Administration → Talent Pool (candidats qui ont donné leur accord), Elite Match et dossiers candidats.
// Les entreprises n'ont jamais accès à ces écrans ; les dossiers sont anonymes par défaut.
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FileDown, FolderPlus, Info, Printer, Search, Send, SlidersHorizontal, Sparkles, Tag, Trash2, UserMinus } from 'lucide-react'
import { DISPONIBILITES, NIVEAUX_ETUDES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Avatar, Badge, Barre, Bouton, Carte, Champ, Confirmation, EnTete, Entree, Erreur, Fenetre, PageChargement, Selection, Stat, Vide, Zone } from '../../composants/ui'
import { dateCourte, dateHeure, ilYa } from '../../format'
import { useSession } from '../../session'
import { PartageDossier } from './Sourcing'

const CHAMPS: [string, string][] = [
  ['competences', 'Compétences'],
  ['experiences', 'Expériences'],
  ['formations', 'Formations'],
  ['langues', 'Langues'],
  ['tests', 'Résultats aux tests'],
  ['score', 'Score Elite Match et explications'],
  ['disponibilite', 'Disponibilité'],
  ['identite', 'Nom (dossier nominatif)'],
  ['coordonnees', 'Coordonnées (dossier nominatif)'],
  ['cv', 'CV (dossier nominatif)'],
]

function NouveauDossier({ ids, offre, fermer }: { ids: string[]; offre?: { offre_id?: string; offre_externe_id?: string; titre?: string }; fermer: () => void }) {
  const { toast } = useSession()
  const nav = useNavigate()
  const [titre, setTitre] = useState(offre?.titre ? `Profils pour : ${offre.titre}` : 'Sélection de profils')
  const [anonyme, setAnonyme] = useState(true)
  const [champs, setChamps] = useState(['competences', 'experiences', 'formations', 'tests', 'score', 'disponibilite'])
  const creer = async () => {
    try {
      const r = await api.post('/api/admin/dossiers', { titre, anonyme, champs, candidats: ids, offre_id: offre?.offre_id, offre_externe_id: offre?.offre_externe_id })
      toast('Dossier créé.')
      nav(`/admin/dossiers/${r.id}`)
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  return (
    <Fenetre
      ouverte
      fermer={fermer}
      titre={`Dossier de ${ids.length} candidat(s)`}
      pied={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton onClick={creer}>Créer le dossier</Bouton>
        </>
      }
    >
      <div className="space-y-4">
        <Champ label="Titre">
          <Entree value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={160} />
        </Champ>
        <div className="space-y-2">
          <label className="flex gap-2 text-sm">
            <input type="radio" checked={anonyme} onChange={() => setAnonyme(true)} /> Anonyme (recommandé) : références C-01, C-02…, sans nom, coordonnées ni CV
          </label>
          <label className="flex gap-2 text-sm">
            <input type="radio" checked={!anonyme} onChange={() => setAnonyme(false)} /> Nominatif : seulement si chaque candidat a accepté d’être présenté pour cette opportunité
          </label>
        </div>
        <div>
          <p className="etiquette">Informations incluses</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {CHAMPS.filter(([k]) => !anonyme || !['identite', 'coordonnees', 'cv'].includes(k)).map(([k, l]) => (
              <label key={k} className="flex gap-2 text-sm">
                <input type="checkbox" checked={champs.includes(k)} onChange={(e) => setChamps(e.target.checked ? [...champs, k] : champs.filter((x) => x !== k))} /> {l}
              </label>
            ))}
          </div>
        </div>
      </div>
    </Fenetre>
  )
}

// ---------- Talent Pool ----------
export function TalentPool() {
  const [params, setParams] = useSearchParams()
  const { data, erreur, recharger, chargement } = useDonnees(`/api/admin/talents?${params}`, [params.toString()])
  const [q, setQ] = useState(params.get('q') ?? '')
  const [filtres, setFiltres] = useState(false)
  const [choisis, setChoisis] = useState<string[]>([])
  const [dossier, setDossier] = useState(false)
  const [fiche, setFiche] = useState<string | null>(null)
  const maj = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p)
  }
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  const filtre = (k: string, label: string, enfant: JSX.Element) => (
    <div>
      <label className="etiquette">{label}</label>
      {enfant}
    </div>
  )
  return (
    <div className="space-y-6">
      <EnTete titre="Talent Pool Elite" description="Uniquement les candidats qui ont accepté d’être présentés à des entreprises. Les entreprises n’ont pas accès à cette base." />
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <Stat label="Candidats consentants" valeur={data.consentants} detail={`sur ${data.inscrits} candidat(s) actif(s)`} />
          <Stat label="Résultats" valeur={data.total} />
          <Stat label="Étiquettes" valeur={data.tags.length} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <form onSubmit={(e) => (e.preventDefault(), maj('q', q.trim()))} className="flex min-w-0 flex-1 gap-2">
          <label className="champ flex min-w-0 flex-1 items-center gap-2 py-0">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Métier, compétence, mot-clé…" className="h-10 w-full min-w-0 border-0 bg-transparent text-sm outline-none" />
          </label>
          <Bouton variante="secondaire">Chercher</Bouton>
        </form>
        <Bouton variante="secondaire" onClick={() => setFiltres(!filtres)} icone={<SlidersHorizontal className="h-4 w-4" />}>
          Filtres
        </Bouton>
        <Bouton disabled={!choisis.length} onClick={() => setDossier(true)} icone={<FolderPlus className="h-4 w-4" />}>
          Dossier ({choisis.length})
        </Bouton>
      </div>
      {filtres && (
        <Carte>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filtre('competence', 'Compétence', <Entree defaultValue={params.get('competence') ?? ''} onBlur={(e) => maj('competence', e.target.value.trim())} />)}
            {filtre('ville', 'Ville', <Entree defaultValue={params.get('ville') ?? ''} onBlur={(e) => maj('ville', e.target.value.trim())} />)}
            {filtre('secteur', 'Secteur', <Entree defaultValue={params.get('secteur') ?? ''} onBlur={(e) => maj('secteur', e.target.value.trim())} />)}
            {filtre('langue', 'Langue', <Entree defaultValue={params.get('langue') ?? ''} onBlur={(e) => maj('langue', e.target.value.trim())} />)}
            {filtre('certification', 'Certification', <Entree defaultValue={params.get('certification') ?? ''} onBlur={(e) => maj('certification', e.target.value.trim())} />)}
            {filtre(
              'experience',
              'Expérience minimale',
              <Selection value={params.get('experience') ?? ''} onChange={(e) => maj('experience', e.target.value)}>
                <option value="">Toutes</option>
                {[1, 2, 3, 5, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} an(s) et plus
                  </option>
                ))}
              </Selection>,
            )}
            {filtre(
              'niveau',
              'Niveau d’études',
              <Selection value={params.get('niveau') ?? ''} onChange={(e) => maj('niveau', e.target.value)}>
                <option value="">Tous</option>
                {Object.entries(NIVEAUX_ETUDES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Selection>,
            )}
            {filtre(
              'disponibilite',
              'Disponibilité',
              <Selection value={params.get('disponibilite') ?? ''} onChange={(e) => maj('disponibilite', e.target.value)}>
                <option value="">Toutes</option>
                {Object.entries(DISPONIBILITES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v as string}
                  </option>
                ))}
              </Selection>,
            )}
            {filtre(
              'maj',
              'Profil mis à jour',
              <Selection value={params.get('maj') ?? ''} onChange={(e) => maj('maj', e.target.value)}>
                <option value="">Peu importe</option>
                <option value="30">Depuis 30 jours</option>
                <option value="90">Depuis 3 mois</option>
                <option value="365">Depuis un an</option>
              </Selection>,
            )}
            {data?.tags.length > 0 &&
              filtre(
                'tag',
                'Étiquette',
                <Selection value={params.get('tag') ?? ''} onChange={(e) => maj('tag', e.target.value)}>
                  <option value="">Toutes</option>
                  {data.tags.map((t: string) => (
                    <option key={t}>{t}</option>
                  ))}
                </Selection>,
              )}
          </div>
        </Carte>
      )}
      {!data ? (
        <PageChargement />
      ) : data.items.length ? (
        <div className={`grid gap-3 md:grid-cols-2 ${chargement ? 'opacity-60' : ''}`}>
          {data.items.map((t: any) => (
            <div key={t.id} className="carte flex gap-3 p-4">
              <input type="checkbox" className="mt-1" checked={choisis.includes(t.id)} onChange={(e) => setChoisis(e.target.checked ? [...choisis, t.id] : choisis.filter((x) => x !== t.id))} aria-label={`Choisir ${t.nom}`} />
              <button className="min-w-0 flex-1 text-left" onClick={() => setFiche(t.id)}>
                <div className="flex items-center gap-2">
                  <Avatar nom={t.nom} taille="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-marine-900">{t.nom}</p>
                    <p className="truncate text-xs text-slate-500">{[t.titre, t.ville, t.experience_annees != null ? `${t.experience_annees} an(s)` : null].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {t.competences.slice(0, 6).map((c: string) => (
                    <Badge key={c}>{c}</Badge>
                  ))}
                  {t.tags.map((c: string) => (
                    <Badge key={c} ton="violet">
                      {c}
                    </Badge>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {t.tests.length} test(s) · {t.a_cv ? 'CV' : 'sans CV'} · mis à jour {ilYa(t.maj_le)}
                </p>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <Carte>
          <Vide titre="Aucun candidat" texte="Seuls les candidats qui ont coché l’accord « Talent Pool Elite » dans leur profil apparaissent ici." />
        </Carte>
      )}
      {dossier && <NouveauDossier ids={choisis} fermer={() => setDossier(false)} />}
      {fiche && <FicheTalentAdmin id={fiche} fermer={() => (setFiche(null), recharger())} />}
    </div>
  )
}

function FicheTalentAdmin({ id, fermer }: { id: string; fermer: () => void }) {
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/admin/talents/${id}`, [id])
  const [tag, setTag] = useState('')
  const [note, setNote] = useState('')
  const act = async (fn: () => Promise<any>, ok: string) => {
    try {
      await fn()
      toast(ok)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const p = data?.profil
  return (
    <Fenetre ouverte fermer={fermer} titre={p?.nom ?? 'Candidat'} large>
      {erreur && <Erreur texte={erreur} />}
      {!p ? (
        <PageChargement />
      ) : (
        <div className="space-y-5 text-sm">
          <div>
            <p className="font-medium text-marine-900">{p.titre}</p>
            <p className="text-slate-500">{[p.ville, p.experience_annees != null ? `${p.experience_annees} an(s) d’expérience` : null, p.niveau_etudes ? NIVEAUX_ETUDES[p.niveau_etudes] : null].filter(Boolean).join(' · ')}</p>
            {p.resume && <p className="mt-2 whitespace-pre-line text-slate-700">{p.resume}</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {p.competences.map((c: string) => (
                <Badge key={c}>{c}</Badge>
              ))}
            </div>
            {p.cv_fichier_id && (
              <a href={`/api/fichiers/${p.cv_fichier_id}`} target="_blank" rel="noreferrer" className="lien mt-2 inline-block">
                Ouvrir le CV
              </a>
            )}
          </div>
          {data.experiences.length > 0 && (
            <div>
              <p className="etiquette">Expériences</p>
              <ul className="space-y-1">
                {data.experiences.map((e: any, i: number) => (
                  <li key={i}>
                    <span className="font-medium">{e.poste}</span> {e.entreprise ? `· ${e.entreprise}` : ''} <span className="text-slate-500">{[e.debut, e.fin].filter(Boolean).join(' – ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <p className="etiquette">Étiquettes</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {data.tags.map((t: string) => (
                <button key={t} onClick={() => act(() => api.post(`/api/admin/talents/${id}/tags`, { tag: t, retirer: true }), 'Étiquette retirée.')} className="rounded bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700 hover:line-through">
                  {t} ×
                </button>
              ))}
              <form onSubmit={(e) => (e.preventDefault(), tag.trim() && act(() => api.post(`/api/admin/talents/${id}/tags`, { tag: tag.trim() }), 'Étiquette ajoutée.').then(() => setTag('')))} className="flex gap-1">
                <Entree value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Ajouter…" className="h-8 w-32" maxLength={40} />
                <Bouton taille="sm" variante="secondaire" icone={<Tag className="h-3.5 w-3.5" />}>
                  {''}
                </Bouton>
              </form>
            </div>
          </div>
          <div>
            <p className="etiquette">Notes internes</p>
            <Zone value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={2000} placeholder="Visible seulement par l’équipe Agence Elite" />
            <Bouton taille="sm" variante="secondaire" className="mt-2" disabled={!note.trim()} onClick={() => act(() => api.post(`/api/admin/talents/${id}/notes`, { texte: note }), 'Note ajoutée.').then(() => setNote(''))}>
              Ajouter la note
            </Bouton>
            <ul className="mt-3 space-y-2">
              {data.notes.map((n: any) => (
                <li key={n.id} className="rounded-md bg-slate-50 p-2">
                  <p className="whitespace-pre-line">{n.texte}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {n.auteur} · {dateHeure(n.cree_le)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="etiquette">Présentations à des entreprises</p>
            {data.presentations.length ? (
              <ul className="space-y-1">
                {data.presentations.map((x: any) => (
                  <li key={x.id}>
                    {dateCourte(x.cree_le)} · {x.destinataire} · {x.titre} {x.nominative ? '(nominatif)' : '(anonyme)'}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">Jamais présenté.</p>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Accord Talent Pool : {data.consentement.map((c: any) => `${c.accorde ? 'accordé' : 'retiré'} le ${dateCourte(c.cree_le)} (v. ${c.version})`).join(' ; ')}
          </p>
        </div>
      )}
    </Fenetre>
  )
}

// ---------- Elite Match ----------
const LIBELLES_POIDS: Record<string, string> = { competences: 'Compétences', tests: 'Tests', experience: 'Expérience', formation: 'Formation', localisation: 'Localisation', langues: 'Langues', metier: 'Métier' }

export function Match() {
  const [params, setParams] = useSearchParams()
  const { toast } = useSession()
  const { data: offres } = useDonnees('/api/admin/match/offres')
  const cle = params.get('offre') ? `offre=${params.get('offre')}` : params.get('externe') ? `externe=${params.get('externe')}` : ''
  const [seuil, setSeuil] = useState(0)
  const { data, erreur, chargement, recharger } = useDonnees(cle ? `/api/admin/match?${cle}&seuil=${seuil}` : null, [cle, seuil])
  const [poids, setPoids] = useState<Record<string, number> | null>(null)
  const [reglages, setReglages] = useState(false)
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [choisis, setChoisis] = useState<string[]>([])
  const [dossier, setDossier] = useState(false)
  useEffect(() => {
    if (data?.poids) setPoids(data.poids)
  }, [data])
  const choixOffre = (v: string) => {
    const [type, id] = v.split(':')
    setParams(id ? new URLSearchParams({ [type]: id }) : new URLSearchParams())
    setChoisis([])
  }
  const enregistrerPoids = async () => {
    try {
      await api.put('/api/admin/match/poids', poids)
      toast('Pondération enregistrée.')
      setReglages(false)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const titreOffre = data?.offre?.titre
  return (
    <div className="space-y-6">
      <EnTete
        titre="Elite Match"
        description="Classe les candidats du Talent Pool selon leur compatibilité avec une offre. Le score aide à trier ; la décision reste à l’équipe et au recruteur."
        actions={
          <Bouton variante="secondaire" onClick={() => setReglages(true)} icone={<SlidersHorizontal className="h-4 w-4" />}>
            Pondération
          </Bouton>
        }
      />
      <Carte>
        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <Champ label="Offre">
            <Selection value={params.get('offre') ? `offre:${params.get('offre')}` : params.get('externe') ? `externe:${params.get('externe')}` : ''} onChange={(e) => choixOffre(e.target.value)}>
              <option value="">Choisir une offre…</option>
              {offres?.internes.length > 0 && (
                <optgroup label="Offres Elite Emploi">
                  {offres.internes.map((o: any) => (
                    <option key={o.id} value={`offre:${o.id}`}>
                      {o.titre} · {o.entreprise}
                    </option>
                  ))}
                </optgroup>
              )}
              {offres?.externes.length > 0 && (
                <optgroup label="Offres externes">
                  {offres.externes.map((o: any) => (
                    <option key={o.id} value={`externe:${o.id}`}>
                      {o.titre}
                      {o.entreprise ? ` · ${o.entreprise}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
            </Selection>
          </Champ>
          <Champ label={`Score minimal : ${seuil}`}>
            <input type="range" min={0} max={90} step={10} value={seuil} onChange={(e) => setSeuil(Number(e.target.value))} className="mt-3 w-full" />
          </Champ>
        </div>
      </Carte>
      {erreur && <Erreur texte={erreur} />}
      {!cle ? (
        <Carte>
          <Vide titre="Choisissez une offre" texte="Les candidats du Talent Pool seront classés, avec l’explication de chaque critère." icone={<Sparkles className="h-6 w-6" />} />
        </Carte>
      ) : !data ? (
        <PageChargement />
      ) : data.resultats.length ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">{data.resultats.length} candidat(s) classé(s)</p>
            <Bouton disabled={!choisis.length} onClick={() => setDossier(true)} icone={<FolderPlus className="h-4 w-4" />}>
              Créer un dossier ({choisis.length})
            </Bouton>
          </div>
          <div className={`space-y-2 ${chargement ? 'opacity-60' : ''}`}>
            {data.resultats.map((r: any, i: number) => (
              <div key={r.id} className="carte p-4">
                <div className="flex items-center gap-3">
                  <input type="checkbox" checked={choisis.includes(r.id)} onChange={(e) => setChoisis(e.target.checked ? [...choisis, r.id] : choisis.filter((x) => x !== r.id))} aria-label={`Choisir ${r.nom}`} />
                  <span className="w-6 text-sm tabular-nums text-slate-400">{i + 1}</span>
                  <button className="min-w-0 flex-1 text-left" onClick={() => setOuvert(ouvert === r.id ? null : r.id)}>
                    <p className="truncate font-medium text-marine-900">{r.nom}</p>
                    <p className="truncate text-xs text-slate-500">{[r.titre, r.ville, r.experience_annees != null ? `${r.experience_annees} an(s)` : null].filter(Boolean).join(' · ')}</p>
                  </button>
                  <div className="w-28 shrink-0 text-right">
                    <span className={`text-lg font-semibold tabular-nums ${r.score >= 70 ? 'text-emerald-700' : r.score >= 50 ? 'text-amber-700' : 'text-slate-600'}`}>{r.score}</span>
                    <span className="text-xs text-slate-400"> /100</span>
                    <Barre valeur={r.score} ton={r.score >= 70 ? 'vert' : r.score >= 50 ? 'orange' : 'marine'} />
                  </div>
                </div>
                {ouvert === r.id && (
                  <table className="mt-3 w-full text-xs">
                    <tbody>
                      {r.criteres.map((c: any) => (
                        <tr key={c.code} className="border-t border-slate-100">
                          <td className="py-1.5 pr-2 font-medium">{c.libelle}</td>
                          <td className="py-1.5 pr-2 text-slate-600">{c.explication}</td>
                          <td className="whitespace-nowrap py-1.5 text-right tabular-nums">{c.taux === null ? 'non compté' : `${c.points} pt(s)`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        <Carte>
          <Vide titre="Aucun candidat au-dessus de ce score" texte="Baissez le score minimal ou élargissez le Talent Pool." />
        </Carte>
      )}
      <p className="flex gap-2 text-xs text-slate-500">
        <Info className="h-4 w-4 shrink-0" /> Un critère sans information (par exemple aucune compétence listée dans l’offre) n’est pas compté : le score est recalculé sur les autres critères.
      </p>
      <Fenetre
        ouverte={reglages}
        fermer={() => setReglages(false)}
        titre="Pondération des critères"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setReglages(false)}>
              Annuler
            </Bouton>
            <Bouton onClick={enregistrerPoids}>Enregistrer</Bouton>
          </>
        }
      >
        {poids && (
          <div className="space-y-3">
            {Object.keys(LIBELLES_POIDS).map((k) => (
              <label key={k} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm">
                {LIBELLES_POIDS[k]}
                <input type="range" min={0} max={50} value={poids[k] ?? 0} onChange={(e) => setPoids({ ...poids, [k]: Number(e.target.value) })} />
                <span className="text-right tabular-nums">{poids[k]}</span>
              </label>
            ))}
            <p className="text-xs text-slate-500">Les poids sont relatifs : le score final est toujours ramené sur 100.</p>
          </div>
        )}
      </Fenetre>
      {dossier && <NouveauDossier ids={choisis} offre={{ offre_id: params.get('offre') ?? undefined, offre_externe_id: params.get('externe') ?? undefined, titre: titreOffre }} fermer={() => setDossier(false)} />}
    </div>
  )
}

// ---------- Dossiers ----------
export function Dossiers() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/admin/dossiers')
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  return (
    <div className="space-y-6">
      <EnTete titre="Dossiers candidats" description="Sélections de profils préparées pour une entreprise. Créez-les depuis le Talent Pool ou Elite Match." />
      {data.length ? (
        <Carte pad={false}>
          <table className="tableau">
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Candidats</th>
                <th>Type</th>
                <th>Statut</th>
                <th>Mis à jour</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link to={`/admin/dossiers/${d.id}`} className="font-medium text-marine-900 hover:underline">
                      {d.titre}
                    </Link>
                    <div className="text-xs text-slate-500">par {d.auteur}</div>
                  </td>
                  <td>{d.candidats}</td>
                  <td>{d.anonyme ? 'Anonyme' : 'Nominatif'}</td>
                  <td>{d.statut === 'transmis' ? <Badge ton="vert">Transmis à {d.destinataire}</Badge> : <Badge>Préparé</Badge>}</td>
                  <td className="whitespace-nowrap">{dateCourte(d.maj_le)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Carte>
      ) : (
        <Carte>
          <Vide titre="Aucun dossier" action={<Link to="/admin/talents" className="lien text-sm">Ouvrir le Talent Pool</Link>} />
        </Carte>
      )}
    </div>
  )
}

export function Dossier() {
  const { id } = useParams()
  const nav = useNavigate()
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/admin/dossiers/${id}`, [id])
  const [transmettre, setTransmettre] = useState(false)
  const [destinataire, setDestinataire] = useState('')
  const [suppr, setSuppr] = useState(false)
  const genere = useMemo(() => new Date().toISOString(), [])
  if (erreur) return <Erreur texte={erreur} />
  if (!data) return <PageChargement />
  const d = data.dossier
  const act = async (fn: () => Promise<any>, ok: string) => {
    try {
      await fn()
      toast(ok)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  return (
    <div className="space-y-6">
      <div className="no-print">
        <EnTete
          titre={d.titre}
          retour={{ to: '/admin/dossiers', label: 'Dossiers' }}
          description={`${data.profils.length} candidat(s) · ${d.anonyme ? 'anonyme' : 'nominatif'}${d.statut === 'transmis' ? ` · transmis à ${d.destinataire} le ${dateCourte(d.transmis_le)}` : ''}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Bouton variante="secondaire" onClick={() => window.print()} icone={<Printer className="h-4 w-4" />}>
                Imprimer / PDF
              </Bouton>
              <PartageDossier dossier={d} fait={recharger} />
              <Bouton onClick={() => setTransmettre(true)} icone={<Send className="h-4 w-4" />}>
                Noter une transmission
              </Bouton>
              {d.statut !== 'transmis' && (
                <Bouton variante="discret" onClick={() => setSuppr(true)} icone={<Trash2 className="h-4 w-4" />}>
                  Supprimer
                </Bouton>
              )}
            </div>
          }
        />
        {data.retires > 0 && <p className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">{data.retires} candidat(s) ont retiré leur accord depuis la création : ils n’apparaissent plus dans ce dossier.</p>}
        <p className="mt-3 flex gap-2 text-xs text-slate-500">
          <FileDown className="h-4 w-4 shrink-0" /> « Imprimer / PDF » ouvre l’impression du navigateur : choisissez « Enregistrer au format PDF ». Rien n’est envoyé automatiquement ; notez chaque transmission faite.
        </p>
      </div>
      <article className="dossier-impression space-y-6">
        <header className="flex items-center justify-between border-b-2 border-marine-900 pb-3">
          <div className="flex items-center gap-3">
            <img src="/elite-emploi-icone.png" alt="" className="h-10" />
            <div>
              <p className="text-lg font-bold text-marine-900">
                ELITE <span className="text-accent-600">EMPLOI</span>
              </p>
              <p className="text-xs text-slate-500">Agence Elite · dossier confidentiel</p>
            </div>
          </div>
          <p className="text-right text-xs text-slate-500">
            {d.titre}
            <br />
            Édité le {dateCourte(genere)}
          </p>
        </header>
        {data.offre && (
          <section className="rounded-md bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-marine-900">{data.offre.titre}</p>
            <p className="text-slate-600">{[data.offre.entreprise, data.offre.ville, data.offre.contrat].filter(Boolean).join(' · ')}</p>
          </section>
        )}
        {data.profils.map((p: any) => (
          <section key={p.id} className="carte break-inside-avoid p-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-base font-semibold text-marine-900">
                  {p.nom ?? `Candidat ${p.reference}`} {p.nom && <span className="text-xs font-normal text-slate-400">({p.reference})</span>}
                </p>
                <p className="text-slate-600">{[p.titre, p.ville, p.experience_annees != null ? `${p.experience_annees} an(s) d’expérience` : null, p.niveau_etudes ? NIVEAUX_ETUDES[p.niveau_etudes] : null].filter(Boolean).join(' · ')}</p>
                {(p.email || p.telephone) && <p className="text-slate-600">{[p.email, p.telephone].filter(Boolean).join(' · ')}</p>}
                {p.disponibilite && <p className="text-xs text-slate-500">Disponibilité : {(DISPONIBILITES as any)[p.disponibilite] ?? p.disponibilite}</p>}
              </div>
              <div className="flex items-center gap-3">
                {p.score !== null && (
                  <span className="rounded-md bg-marine-50 px-3 py-1 text-center">
                    <span className="block text-lg font-semibold tabular-nums text-marine-900">{p.score}/100</span>
                    <span className="text-[10px] text-slate-500">Elite Match</span>
                  </span>
                )}
                <button className="no-print text-slate-400 hover:text-accent-600" title="Retirer du dossier" onClick={() => act(() => api.put(`/api/admin/dossiers/${id}/candidats`, { retirer: p.id }), 'Candidat retiré du dossier.')}>
                  <UserMinus className="h-4 w-4" />
                </button>
              </div>
            </div>
            {p.resume && <p className="mt-2 whitespace-pre-line text-slate-700">{p.resume}</p>}
            {p.competences.length > 0 && <p className="mt-2"><span className="font-medium">Compétences : </span>{p.competences.join(', ')}</p>}
            {p.langues.length > 0 && <p className="mt-1"><span className="font-medium">Langues : </span>{p.langues.map((l: any) => (typeof l === 'string' ? l : [l.langue ?? l.nom, l.niveau].filter(Boolean).join(' ')).trim()).join(', ')}</p>}
            {p.experiences.length > 0 && (
              <div className="mt-2">
                <p className="font-medium">Expériences</p>
                <ul className="list-disc pl-5">
                  {p.experiences.map((e: any, i: number) => (
                    <li key={i}>
                      {e.poste}
                      {e.entreprise ? `, ${e.entreprise}` : ''} {[e.debut, e.fin].filter(Boolean).length ? `(${[e.debut, e.fin].filter(Boolean).join(' – ')})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {p.formations.length > 0 && (
              <div className="mt-2">
                <p className="font-medium">Formations</p>
                <ul className="list-disc pl-5">
                  {p.formations.map((f: any, i: number) => (
                    <li key={i}>
                      {f.diplome}
                      {f.etablissement ? `, ${f.etablissement}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {p.tests.length > 0 && <p className="mt-2"><span className="font-medium">Tests Elite Skills : </span>{p.tests.map((t: any) => `${t.titre} ${Math.round(t.pourcentage)} %`).join(' · ')}</p>}
            {p.criteres.length > 0 && (
              <table className="mt-3 w-full text-xs">
                <tbody>
                  {p.criteres.map((c: any) => (
                    <tr key={c.code} className="border-t border-slate-100">
                      <td className="py-1 pr-2 font-medium">{c.libelle}</td>
                      <td className="py-1 text-slate-600">{c.explication}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {p.cv_fichier_id && (
              <a href={`/api/fichiers/${p.cv_fichier_id}`} target="_blank" rel="noreferrer" className="lien no-print mt-2 inline-block">
                CV
              </a>
            )}
          </section>
        ))}
        {!data.profils.length && <Vide titre="Dossier vide" />}
        <footer className="border-t border-slate-200 pt-3 text-[11px] leading-relaxed text-slate-500">
          Dossier préparé par Agence Elite (GROUPE 7M SERVICES SARL) pour un usage de recrutement uniquement. Les candidats présentés ont accepté que leur profil soit proposé à des entreprises. Toute diffusion à des tiers est interdite. Le score Elite Match est une aide au tri et ne remplace pas l’évaluation du recruteur.
        </footer>
      </article>
      <Fenetre
        ouverte={transmettre}
        fermer={() => setTransmettre(false)}
        titre="Noter une transmission"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setTransmettre(false)}>
              Annuler
            </Bouton>
            <Bouton disabled={!destinataire.trim()} onClick={() => act(() => api.post(`/api/admin/dossiers/${id}/transmis`, { destinataire }), 'Transmission enregistrée.').then(() => setTransmettre(false))}>
              Enregistrer
            </Bouton>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-600">À remplir après avoir envoyé vous-même le dossier. La date, le destinataire et les candidats présentés sont conservés dans leur historique.</p>
        <Champ label="Entreprise destinataire">
          <Entree value={destinataire} onChange={(e) => setDestinataire(e.target.value)} maxLength={200} />
        </Champ>
      </Fenetre>
      <Confirmation ouverte={suppr} fermer={() => setSuppr(false)} titre="Supprimer ce dossier ?" texte="Le dossier n’a pas été transmis : il sera supprimé." danger confirmer={async () => (await api.del(`/api/admin/dossiers/${id}`), nav('/admin/dossiers'))} libelle="Supprimer" />
    </div>
  )
}
