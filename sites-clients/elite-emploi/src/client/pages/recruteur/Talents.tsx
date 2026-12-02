import { FormEvent, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Briefcase, ChevronDown, FolderPlus, GraduationCap, Heart, Lock, Mail, MapPin, Phone, Search, Send, SlidersHorizontal, Trash2, Users } from 'lucide-react'
import { DISPONIBILITES, NIVEAUX_ETUDES, PAYS } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Avatar, Badge, Bouton, Carte, Champ, EnTete, Entree, Erreur, Fenetre, PageChargement, Selection, Vide, cx } from '../../composants/ui'
import { dateCourte, etape, ilYa, lieu, tonEtape } from '../../format'
import { useSession } from '../../session'

export function Talents() {
  const [params, setParams] = useSearchParams()
  const { toast, entreprise, user } = useSession()
  const [q, setQ] = useState(params.get('q') ?? '')
  const { data, erreur, recharger, setData } = useDonnees<any[]>(`/api/recruteur/talents?${params}`, [params.toString()])
  const { data: viviers, recharger: rv } = useDonnees<any[]>('/api/recruteur/viviers')
  const { data: tests } = useDonnees<any[]>('/api/studio/tests')
  const [nouveau, setNouveau] = useState(false)
  const [filtresOuverts, setFiltresOuverts] = useState(false)
  const [nom, setNom] = useState('')
  const lecteur = entreprise?.role === 'lecteur' && user?.role !== 'admin'
  const maj = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p)
  }
  const chercher = (e: FormEvent) => (e.preventDefault(), maj('q', q.trim()))
  const favori = async (t: any) => {
    setData(data!.map((x) => (x.id === t.id ? { ...x, favori: t.favori ? 0 : 1 } : x)))
    try {
      await api.post(`/api/recruteur/talents/${t.id}/favori`, { actif: !t.favori })
    } catch (e) {
      toast((e as Error).message, 'erreur')
      recharger()
    }
  }
  const creerVivier = async () => {
    try {
      await api.post('/api/recruteur/viviers', { nom })
      setNom('')
      setNouveau(false)
      rv()
      toast('Vivier créé.')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const supprimerVivier = async (id: string) => {
    try {
      await api.del(`/api/recruteur/viviers/${id}`)
      if (params.get('vivier') === id) maj('vivier', '')
      rv()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }

  return (
    <div className="space-y-6">
      <EnTete titre="Talents" description="Recherchez dans les profils des candidats visibles par les recruteurs et constituez vos viviers." />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4">
          <button type="button" onClick={() => setFiltresOuverts(!filtresOuverts)} className="carte flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-slate-700 lg:hidden" aria-expanded={filtresOuverts}>
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-marine-500" /> Filtres
            </span>
            <ChevronDown className={cx('h-4 w-4 transition-transform duration-200', filtresOuverts && 'rotate-180')} />
          </button>
          <div className={cx('carte space-y-3 p-4 lg:block', filtresOuverts ? 'block animate-apparition' : 'hidden')}>
            <div>
              <label className="etiquette">Pays</label>
              <Selection value={params.get('pays') ?? ''} onChange={(e) => maj('pays', e.target.value)}>
                <option value="">Tous</option>
                {PAYS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.nom}
                  </option>
                ))}
              </Selection>
            </div>
            <div>
              <label className="etiquette">Ville</label>
              <input className="champ" defaultValue={params.get('ville') ?? ''} onBlur={(e) => maj('ville', e.target.value.trim())} />
            </div>
            <div>
              <label className="etiquette">Expérience minimum</label>
              <Selection value={params.get('experience') ?? ''} onChange={(e) => maj('experience', e.target.value)}>
                <option value="">Indifférente</option>
                {[1, 2, 3, 5, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} an{n > 1 ? 's' : ''} et plus
                  </option>
                ))}
              </Selection>
            </div>
            <div>
              <label className="etiquette">Niveau d’études</label>
              <Selection value={params.get('niveau') ?? ''} onChange={(e) => maj('niveau', e.target.value)}>
                <option value="">Tous</option>
                {Object.entries(NIVEAUX_ETUDES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Selection>
            </div>
            <div>
              <label className="etiquette">Disponibilité</label>
              <Selection value={params.get('disponibilite') ?? ''} onChange={(e) => maj('disponibilite', e.target.value)}>
                <option value="">Toutes</option>
                {Object.entries(DISPONIBILITES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Selection>
            </div>
            <div>
              <label className="etiquette">A réussi le test</label>
              <Selection value={params.get('test') ?? ''} onChange={(e) => maj('test', e.target.value)}>
                <option value="">Indifférent</option>
                {(tests ?? [])
                  .filter((t) => t.statut === 'publie')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.titre}
                    </option>
                  ))}
              </Selection>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={params.has('favoris')} onChange={(e) => maj('favoris', e.target.checked ? '1' : '')} /> Mes favoris uniquement
            </label>
          </div>
          <div className="carte p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Viviers</p>
              {!lecteur && (
                <button onClick={() => setNouveau(true)} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Nouveau vivier">
                  <FolderPlus className="h-4 w-4" />
                </button>
              )}
            </div>
            <ul className="space-y-0.5">
              <li>
                <button onClick={() => maj('vivier', '')} className={cx('w-full rounded px-2 py-1.5 text-left text-sm', !params.get('vivier') ? 'bg-marine-50 font-medium text-marine-900' : 'text-slate-600 hover:bg-slate-50')}>
                  Tous les talents
                </button>
              </li>
              {(viviers ?? []).map((v) => (
                <li key={v.id} className="group flex items-center">
                  <button onClick={() => maj('vivier', v.id)} className={cx('flex flex-1 justify-between rounded px-2 py-1.5 text-left text-sm', params.get('vivier') === v.id ? 'bg-marine-50 font-medium text-marine-900' : 'text-slate-600 hover:bg-slate-50')}>
                    <span className="truncate">{v.nom}</span> <span className="text-xs text-slate-400">{v.membres}</span>
                  </button>
                  {!lecteur && (
                    <button onClick={() => supprimerVivier(v.id)} className="ml-1 hidden rounded p-1 text-slate-400 hover:text-accent-600 group-hover:block" aria-label="Supprimer le vivier">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </aside>
        <div className="space-y-4">
          <form onSubmit={chercher} className="flex gap-2">
            <label className="champ flex flex-1 items-center gap-2 py-0">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Compétence, poste, mot-clé…" className="h-10 w-full border-0 bg-transparent text-sm outline-none" />
            </label>
            <Bouton taille="lg">Rechercher</Bouton>
          </form>
          {erreur && <Erreur texte={erreur} reessayer={recharger} />}
          {!data ? (
            <PageChargement />
          ) : data.length ? (
            <>
              <p className="text-sm text-slate-500">
                {data.length} profil{data.length > 1 ? 's' : ''}
                {data.length >= 200 ? ' (200 premiers, affinez la recherche)' : ''}
              </p>
              <div className="grid gap-3 xl:grid-cols-2">
                {data.map((t) => (
                  <div key={t.id} className="carte flex gap-3 p-4">
                    <Avatar nom={t.nom} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/recruteur/talents/${t.id}`} className="font-semibold text-marine-900 hover:underline">
                          {t.nom}
                        </Link>
                        <button onClick={() => favori(t)} aria-label="Favori" className={cx('rounded p-1 transition hover:bg-slate-100', t.favori ? 'text-accent-600' : 'text-slate-300')}>
                          <Heart className="h-4 w-4" fill={t.favori ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <p className="truncate text-sm text-slate-600">{t.titre || '—'}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {[lieu(t.ville, t.pays), t.experience_annees !== null ? `${t.experience_annees} an(s) d’exp.` : null, DISPONIBILITES[t.disponibilite]].filter(Boolean).join(' · ')}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {t.competences.slice(0, 6).map((c: string) => (
                          <Badge key={c}>{c}</Badge>
                        ))}
                        {t.tests_reussis > 0 && <Badge ton="vert">{t.tests_reussis} test(s) réussi(s)</Badge>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="carte">
              <Vide icone={<Users className="h-6 w-6" />} titre="Aucun profil trouvé" texte="Élargissez les critères de recherche." />
            </div>
          )}
        </div>
      </div>
      <Fenetre
        ouverte={nouveau}
        fermer={() => setNouveau(false)}
        titre="Nouveau vivier"
        pied={
          <Bouton disabled={!nom.trim()} onClick={creerVivier}>
            Créer
          </Bouton>
        }
      >
        <Champ label="Nom du vivier" aide="Ex. Comptables Pointe-Noire, Profils offshore…">
          <Entree value={nom} onChange={(e) => setNom(e.target.value)} autoFocus maxLength={80} />
        </Champ>
      </Fenetre>
    </div>
  )
}

export function FicheTalent() {
  const { id } = useParams()
  const { toast, entreprise, user } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/recruteur/talents/${id}`, [id])
  const { data: offres } = useDonnees<any[]>('/api/recruteur/offres')
  const [inviter, setInviter] = useState(false)
  const [offre, setOffre] = useState('')
  const [en, setEn] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const lecteur = entreprise?.role === 'lecteur' && user?.role !== 'admin'
  const c = data.profil
  const p = c.profil ?? {}
  const publiees = (offres ?? []).filter((o) => o.statut === 'publiee')
  const act = async (f: () => Promise<unknown>, ok: string) => {
    setEn(true)
    try {
      await f()
      toast(ok)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(false)
    }
  }
  return (
    <div className="space-y-6">
      <EnTete
        retour={{ to: '/recruteur/talents', label: 'Talents' }}
        titre={
          <span className="flex items-center gap-3">
            <Avatar nom={c.nom} taille="lg" /> {c.nom}
          </span>
        }
        description={p.titre}
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => act(() => api.post(`/api/recruteur/talents/${id}/favori`, { actif: !data.favori }), data.favori ? 'Retiré des favoris.' : 'Ajouté aux favoris.')} icone={<Heart className={cx('h-4 w-4', data.favori && 'text-accent-600')} fill={data.favori ? 'currentColor' : 'none'} />}>
              {data.favori ? 'Favori' : 'Ajouter aux favoris'}
            </Bouton>
            {!lecteur && (
              <Bouton onClick={() => setInviter(true)} icone={<Send className="h-4 w-4" />}>
                Inviter à postuler
              </Bouton>
            )}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          {p.resume && (
            <Carte titre="Résumé">
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{p.resume}</p>
            </Carte>
          )}
          <Carte titre="Compétences">
            <div className="flex flex-wrap gap-1.5">
              {(p.competences ?? []).map((x: string) => (
                <Badge key={x}>{x}</Badge>
              ))}
            </div>
            {(p.langues ?? []).length > 0 && <p className="mt-3 text-sm text-slate-600">Langues : {p.langues.map((l: any) => `${l.langue} (${l.niveau.toLowerCase()})`).join(', ')}</p>}
          </Carte>
          <Carte titre="Parcours" pad={false}>
            <ul className="divide-y divide-slate-100">
              {c.experiences.map((e: any) => (
                <li key={e.id} className="flex gap-3 px-5 py-3">
                  <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-marine-900">{e.poste}</p>
                    <p className="text-xs text-slate-500">{[e.entreprise, e.debut, e.fin].filter(Boolean).join(' · ')}</p>
                    {e.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{e.description}</p>}
                  </div>
                </li>
              ))}
              {c.formations.map((f: any) => (
                <li key={f.id} className="flex gap-3 px-5 py-3">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-marine-900">{f.diplome}</p>
                    <p className="text-xs text-slate-500">{[f.etablissement, f.fin].filter(Boolean).join(' · ')}</p>
                  </div>
                </li>
              ))}
              {!c.experiences.length && !c.formations.length && <li className="px-5 py-4 text-sm text-slate-500">Parcours non renseigné.</li>}
            </ul>
          </Carte>
          {c.tests.length > 0 && (
            <Carte titre="Tests passés" pad={false}>
              <ul className="divide-y divide-slate-100">
                {c.tests.map((t: any) => (
                  <li key={t.test_id} className="flex items-center justify-between px-5 py-2.5 text-sm">
                    <span>{t.titre}</span>
                    <Badge ton={t.reussi ? 'vert' : 'gris'}>
                      {t.meilleur} % · {dateCourte(t.dernier)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </div>
        <aside className="space-y-4">
          <Carte titre="Informations">
            <div className="space-y-2 text-sm text-slate-700">
              {lieu(p.ville, p.pays) && (
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" /> {lieu(p.ville, p.pays)}
                </p>
              )}
              {p.experience_annees !== null && p.experience_annees !== undefined && <p>{p.experience_annees} an(s) d’expérience</p>}
              {p.niveau_etudes && <p>{NIVEAUX_ETUDES[p.niveau_etudes]}</p>}
              {p.disponibilite && <p>{DISPONIBILITES[p.disponibilite]}</p>}
              {data.coordonnees ? (
                <>
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-400" /> {c.email}
                  </p>
                  {c.telephone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-slate-400" /> {c.telephone}
                    </p>
                  )}
                </>
              ) : (
                <p className="flex gap-2 rounded-md bg-slate-50 p-2 text-xs text-slate-500">
                  <Lock className="h-4 w-4 shrink-0" /> Coordonnées visibles quand le candidat postule chez vous. Invitez-le à postuler à une offre.
                </p>
              )}
              <p className="text-xs text-slate-400">Profil mis à jour {ilYa(p.maj_le)}</p>
            </div>
          </Carte>
          {data.candidatures.length > 0 && (
            <Carte titre="Ses candidatures chez vous" pad={false}>
              <ul className="divide-y divide-slate-100">
                {data.candidatures.map((x: any) => (
                  <li key={x.id}>
                    <Link to={`/recruteur/candidatures/${x.id}`} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm hover:bg-slate-50">
                      <span className="truncate">{x.titre}</span>
                      <Badge ton={tonEtape(x.etape)}>{etape(x.etape)}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
          {data.viviers.length > 0 && !lecteur && (
            <Carte titre="Viviers">
              {data.viviers.map((v: any) => (
                <label key={v.id} className="flex items-center gap-2 py-0.5 text-sm text-slate-700">
                  <input type="checkbox" disabled={en} checked={Boolean(v.membre)} onChange={() => act(() => api.post(`/api/recruteur/viviers/${v.id}/membres`, { candidatId: id, retirer: Boolean(v.membre) }), v.membre ? 'Retiré du vivier.' : 'Ajouté au vivier.')} /> {v.nom}
                </label>
              ))}
            </Carte>
          )}
        </aside>
      </div>
      <Fenetre
        ouverte={inviter}
        fermer={() => setInviter(false)}
        titre="Inviter à postuler"
        pied={
          <Bouton
            chargement={en}
            disabled={!offre}
            onClick={() =>
              act(
                () => api.post(`/api/recruteur/talents/${id}/proposer`, { offreId: offre }),
                'Invitation envoyée.',
              ).then(() => setInviter(false))
            }
          >
            Envoyer l’invitation
          </Bouton>
        }
      >
        {publiees.length ? (
          <Champ label="Offre" aide="Le candidat reçoit une notification avec le lien de l’offre.">
            <Selection value={offre} onChange={(e) => setOffre(e.target.value)}>
              <option value="">Choisir…</option>
              {publiees.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.titre}
                </option>
              ))}
            </Selection>
          </Champ>
        ) : (
          <p className="text-sm text-slate-500">Publiez d’abord une offre pour pouvoir inviter ce candidat.</p>
        )}
      </Fenetre>
    </div>
  )
}
