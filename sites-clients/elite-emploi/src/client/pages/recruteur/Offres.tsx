import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Archive, Copy, Eye, Lock, MoreHorizontal, Pencil, Plus, Send, Users, XCircle } from 'lucide-react'
import { CONTRATS, DEVISES, METIERS, NIVEAUX_ETUDES, PAYS, STATUTS_OFFRE, TELETRAVAIL } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Champ, EnTete, Entree, Erreur, Etiquettes, LienBouton, Onglets, PageChargement, Selection, Vide, Zone, cx } from '../../composants/ui'
import { dateCourte, lieu } from '../../format'
import { useSession } from '../../session'
import { SupportsOffre } from '../../composants/supports'

const TON_STATUT: Record<string, string> = { brouillon: 'gris', en_validation: 'orange', publiee: 'vert', fermee: 'gris', refusee: 'rouge', archivee: 'gris' }

export function OffresRecruteur() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/recruteur/offres')
  const { toast, entreprise, user } = useSession()
  const nav = useNavigate()
  const [filtre, setFiltre] = useState<'actives' | 'brouillons' | 'closes'>('actives')
  const [menu, setMenu] = useState<string | null>(null)
  useEffect(() => {
    const f = () => setMenu(null)
    window.addEventListener('click', f)
    return () => window.removeEventListener('click', f)
  }, [])
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const lecteur = entreprise?.role === 'lecteur' && user?.role !== 'admin'
  const groupes = {
    actives: data.filter((o) => ['publiee', 'en_validation'].includes(o.statut)),
    brouillons: data.filter((o) => ['brouillon', 'refusee'].includes(o.statut)),
    closes: data.filter((o) => ['fermee', 'archivee'].includes(o.statut)),
  }
  const statut = async (id: string, s: string) => {
    try {
      const r = await api.post(`/api/recruteur/offres/${id}/statut`, { statut: s })
      toast(r.statut === 'en_validation' ? 'Offre envoyée en validation à Agence Elite.' : `Offre : ${STATUTS_OFFRE[r.statut].toLowerCase()}.`)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const dupliquer = async (id: string) => {
    try {
      const r = await api.post(`/api/recruteur/offres/${id}/dupliquer`)
      nav(`/recruteur/offres/${r.id}`)
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const liste = groupes[filtre]

  return (
    <div className="space-y-6">
      <EnTete titre="Offres d’emploi" description="Créez, publiez et suivez vos offres." actions={!lecteur && <LienBouton to="/recruteur/offres/nouvelle" icone={<Plus className="h-4 w-4" />}>Nouvelle offre</LienBouton>} />
      <Onglets
        actif={filtre}
        changer={setFiltre}
        onglets={[
          { id: 'actives', label: 'En ligne', compte: groupes.actives.length },
          { id: 'brouillons', label: 'Brouillons', compte: groupes.brouillons.length },
          { id: 'closes', label: 'Fermées', compte: groupes.closes.length },
        ]}
      />
      {liste.length ? (
        <div className="carte overflow-visible">
          <table className="tableau">
            <thead>
              <tr>
                <th>Offre</th>
                <th className="hidden md:table-cell">Statut</th>
                <th className="text-right">Candidats</th>
                <th className="hidden text-right lg:table-cell">Vues</th>
                <th className="hidden lg:table-cell">Mise à jour</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {liste.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link to={lecteur ? `/recruteur/candidatures?offre=${o.id}` : `/recruteur/offres/${o.id}`} className="font-medium text-marine-900 hover:underline">
                      {o.titre}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {lieu(o.ville, o.pays)} · {CONTRATS[o.contrat] ?? o.contrat}
                    </p>
                    {o.statut === 'refusee' && o.motif_refus && <p className="mt-1 text-xs text-accent-700">Refusée : {o.motif_refus}</p>}
                    <Badge ton={TON_STATUT[o.statut]} className="mt-1 md:hidden">
                      {STATUTS_OFFRE[o.statut]}
                    </Badge>
                  </td>
                  <td className="hidden md:table-cell">
                    <Badge ton={TON_STATUT[o.statut]}>{STATUTS_OFFRE[o.statut]}</Badge>
                  </td>
                  <td className="text-right">
                    <Link to={`/recruteur/candidatures?offre=${o.id}`} className="inline-flex items-center gap-1.5 tabular-nums text-marine-800 hover:underline">
                      <Users className="h-3.5 w-3.5" /> {o.candidatures}
                      {o.nouvelles > 0 && <Badge ton="bleu">+{o.nouvelles}</Badge>}
                    </Link>
                  </td>
                  <td className="hidden text-right tabular-nums lg:table-cell">{o.vues}</td>
                  <td className="hidden text-slate-500 lg:table-cell">{dateCourte(o.maj_le)}</td>
                  <td className="relative">
                    {!lecteur && (
                      <button
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                        aria-label="Actions"
                        onClick={(e) => (e.stopPropagation(), setMenu(menu === o.id ? null : o.id))}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    )}
                    {menu === o.id && (
                      <div className="absolute right-2 top-10 z-20 w-52 rounded-md border border-slate-200 bg-white py-1 shadow-flottant animate-apparition">
                        {[
                          [<Pencil key="1" className="h-4 w-4" />, 'Modifier', () => nav(`/recruteur/offres/${o.id}`), true],
                          [<Eye key="2" className="h-4 w-4" />, 'Voir l’annonce', () => window.open(`/offres/${o.id}`, '_blank'), o.statut === 'publiee'],
                          [<Send key="3" className="h-4 w-4" />, 'Publier', () => statut(o.id, 'publiee'), ['brouillon', 'refusee', 'fermee'].includes(o.statut)],
                          [<XCircle key="4" className="h-4 w-4" />, 'Fermer l’offre', () => statut(o.id, 'fermee'), ['publiee', 'en_validation'].includes(o.statut)],
                          [<Copy key="5" className="h-4 w-4" />, 'Dupliquer', () => dupliquer(o.id), true],
                          [<Archive key="6" className="h-4 w-4" />, 'Archiver', () => statut(o.id, 'archivee'), o.statut !== 'archivee'],
                        ]
                          .filter((x) => x[3])
                          .map(([i, l, f]) => (
                            <button key={l as string} onClick={f as () => void} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                              {i as any} {l as string}
                            </button>
                          ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="carte">
          <Vide titre={filtre === 'actives' ? 'Aucune offre en ligne' : filtre === 'brouillons' ? 'Aucun brouillon' : 'Aucune offre fermée'} action={!lecteur && filtre !== 'closes' ? <LienBouton to="/recruteur/offres/nouvelle">Créer une offre</LienBouton> : undefined} />
        </div>
      )}
    </div>
  )
}

const VIDE = {
  titre: '',
  metier: '',
  description: '',
  missions: '',
  profil: '',
  competences: [] as string[],
  pays: 'CG',
  ville: '',
  contrat: 'cdi',
  teletravail: 'non',
  nb_postes: 1 as number | string,
  salaire_min: '',
  salaire_max: '',
  devise: 'XAF',
  experience_min: '',
  niveau_etudes: '',
  tests_requis: [] as string[],
  confidentielle: false,
  expire_le: '',
}

export function EditeurOffre() {
  const { id } = useParams()
  const nav = useNavigate()
  const { toast } = useSession()
  const nouvelle = !id
  const { data, erreur } = useDonnees(nouvelle ? null : `/api/recruteur/offres/${id}`)
  const { data: tests } = useDonnees<any[]>('/api/studio/tests')
  const [o, setO] = useState<any>(nouvelle ? VIDE : null)
  const [en, setEn] = useState<string | null>(null)
  const [champErreur, setChampErreur] = useState<string | null>(null)

  useEffect(() => {
    if (data) setO({ ...VIDE, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? (VIDE as any)[k] ?? ''])), confidentielle: Boolean(data.confidentielle) })
  }, [data])
  if (erreur) return <Erreur texte={erreur} />
  if (!o) return <PageChargement />
  const maj = (k: string, v: unknown) => setO((x: any) => ({ ...x, [k]: v }))

  const enregistrer = async (publier: boolean, e?: FormEvent) => {
    e?.preventDefault()
    setChampErreur(null)
    setEn(publier ? 'publier' : 'enregistrer')
    try {
      let cible = id
      if (nouvelle) cible = (await api.post('/api/recruteur/offres', o)).id
      else await api.put(`/api/recruteur/offres/${id}`, o)
      if (publier) {
        const r = await api.post(`/api/recruteur/offres/${cible}/statut`, { statut: 'publiee' })
        toast(r.statut === 'en_validation' ? 'Offre envoyée en validation. Vous serez prévenu dès sa publication.' : 'Offre publiée.')
        nav('/recruteur/offres')
      } else {
        toast('Offre enregistrée.')
        if (nouvelle) nav(`/recruteur/offres/${cible}`, { replace: true })
      }
    } catch (x) {
      setChampErreur((x as Error).message)
      toast((x as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const testsDispo = (tests ?? []).filter((t) => t.statut === 'publie')
  const basculerTest = (tid: string) => maj('tests_requis', o.tests_requis.includes(tid) ? o.tests_requis.filter((x: string) => x !== tid) : o.tests_requis.length >= 5 ? o.tests_requis : [...o.tests_requis, tid])

  return (
    <>
    <form onSubmit={(e) => enregistrer(false, e)} className="space-y-6">
      <EnTete
        retour={{ to: '/recruteur/offres', label: 'Offres' }}
        titre={nouvelle ? 'Nouvelle offre' : o.titre || 'Offre'}
        description={!nouvelle && <Badge ton={TON_STATUT[o.statut]}>{STATUTS_OFFRE[o.statut]}</Badge>}
        actions={
          <>
            <Bouton type="submit" variante="secondaire" chargement={en === 'enregistrer'}>
              Enregistrer
            </Bouton>
            {o.statut !== 'publiee' && (
              <Bouton type="button" chargement={en === 'publier'} onClick={() => enregistrer(true)} icone={<Send className="h-4 w-4" />}>
                Publier
              </Bouton>
            )}
          </>
        }
      />
      {o.statut === 'refusee' && o.motif_refus && <div className="rounded-md border border-accent-100 bg-accent-50 p-4 text-sm text-accent-700">Offre refusée par Agence Elite : {o.motif_refus}. Corrigez-la puis publiez-la à nouveau.</div>}
      {champErreur && <div className="rounded-md border border-accent-100 bg-accent-50 p-3 text-sm text-accent-700">{champErreur}</div>}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Carte titre="Le poste">
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Intitulé du poste" requis className="sm:col-span-2">
                <Entree value={o.titre} onChange={(e) => maj('titre', e.target.value)} maxLength={140} required placeholder="Ex. Comptable confirmé(e)" />
              </Champ>
              <Champ label="Métier">
                <Selection value={o.metier} onChange={(e) => maj('metier', e.target.value)}>
                  <option value="">Choisir…</option>
                  {METIERS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Contrat" requis>
                <Selection value={o.contrat} onChange={(e) => maj('contrat', e.target.value)}>
                  {Object.entries(CONTRATS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Pays" requis>
                <Selection value={o.pays} onChange={(e) => (maj('pays', e.target.value), maj('devise', PAYS.find((p) => p.code === e.target.value)?.devise ?? o.devise))}>
                  {PAYS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.nom}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Ville" requis>
                <Entree value={o.ville} onChange={(e) => maj('ville', e.target.value)} required />
              </Champ>
              <Champ label="Mode de travail">
                <Selection value={o.teletravail} onChange={(e) => maj('teletravail', e.target.value)}>
                  {Object.entries(TELETRAVAIL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Date limite de candidature">
                <Entree type="date" value={o.expire_le ?? ''} onChange={(e) => maj('expire_le', e.target.value)} />
              </Champ>
            </div>
          </Carte>
          <Carte titre="Description">
            <div className="space-y-4">
              <Champ label="Présentation du poste" requis aide="30 caractères au moins. Contexte, équipe, enjeux.">
                <Zone value={o.description} onChange={(e) => maj('description', e.target.value)} className="min-h-[140px]" maxLength={8000} required />
              </Champ>
              <Champ label="Missions" aide="Une mission par ligne.">
                <Zone value={o.missions} onChange={(e) => maj('missions', e.target.value)} className="min-h-[120px]" maxLength={6000} />
              </Champ>
              <Champ label="Profil recherché" aide="Une exigence par ligne.">
                <Zone value={o.profil} onChange={(e) => maj('profil', e.target.value)} className="min-h-[120px]" maxLength={6000} />
              </Champ>
              <Champ label="Compétences clés" aide="Elles servent au calcul du score d’adéquation des candidats.">
                <Etiquettes valeurs={o.competences} changer={(v) => maj('competences', v)} max={25} placeholder="Ex. Excel, SYSCOHADA, anglais" />
              </Champ>
            </div>
          </Carte>
        </div>
        <aside className="space-y-6">
          <Carte titre="Exigences">
            <div className="space-y-4">
              <Champ label="Expérience minimum (années)">
                <Entree type="number" min={0} max={40} value={o.experience_min ?? ''} onChange={(e) => maj('experience_min', e.target.value)} />
              </Champ>
              <Champ label="Niveau d’études">
                <Selection value={o.niveau_etudes ?? ''} onChange={(e) => maj('niveau_etudes', e.target.value)}>
                  <option value="">Indifférent</option>
                  {Object.entries(NIVEAUX_ETUDES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
              </Champ>
            </div>
          </Carte>
          <Carte titre="Nombre de postes">
            <Entree type="number" min={1} max={500} value={o.nb_postes ?? 1} onChange={(e) => maj('nb_postes', e.target.value)} aria-label="Nombre de postes" />
            <p className="mt-2 text-xs text-slate-500">L’offre passe en « Pourvue » quand ce nombre de candidats est embauché.</p>
          </Carte>
          <Carte titre="Rémunération mensuelle">
            <div className="grid grid-cols-2 gap-3">
              <Entree type="number" min={0} placeholder="Minimum" value={o.salaire_min ?? ''} onChange={(e) => maj('salaire_min', e.target.value)} aria-label="Salaire minimum" />
              <Entree type="number" min={0} placeholder="Maximum" value={o.salaire_max ?? ''} onChange={(e) => maj('salaire_max', e.target.value)} aria-label="Salaire maximum" />
              <Selection className="col-span-2" value={o.devise} onChange={(e) => maj('devise', e.target.value)}>
                {Object.keys(DEVISES).map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </Selection>
            </div>
            <p className="mt-2 text-xs text-slate-500">Facultatif. Laissez vide pour « À négocier ».</p>
          </Carte>
          <Carte titre="Tests demandés" sousTitre="Envoyés automatiquement à chaque candidat (5 au plus).">
            {testsDispo.length ? (
              <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                {testsDispo.map((t) => (
                  <label key={t.id} className={cx('flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50', o.tests_requis.includes(t.id) && 'bg-marine-50')}>
                    <input type="checkbox" className="mt-0.5" checked={o.tests_requis.includes(t.id)} onChange={() => basculerTest(t.id)} />
                    <span>
                      <span className="text-slate-800">{t.titre}</span>
                      <span className="block text-xs text-slate-500">
                        {t.questions} questions · {t.duree_minutes} min{!t.proprietaire ? ' · Bibliothèque' : ''}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Aucun test publié. Créez-en dans le studio de tests.</p>
            )}
          </Carte>
          <Carte>
            <label className="flex cursor-pointer gap-3">
              <input type="checkbox" className="mt-1" checked={o.confidentielle} onChange={(e) => maj('confidentielle', e.target.checked)} />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-medium text-marine-900">
                  <Lock className="h-3.5 w-3.5" /> Offre confidentielle
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">Le nom de votre entreprise est masqué sur l’annonce.</span>
              </span>
            </label>
          </Carte>
        </aside>
      </div>
    </form>
    {!nouvelle && data?.statut === 'publiee' && (
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-marine-900">Diffuser l’offre</h2>
        <SupportsOffre
          offre={{
            id: id!,
            titre: data.titre,
            entreprise: data.confidentielle ? null : (data.entreprise_nom ?? null),
            ville: data.ville,
            pays: data.pays,
            contrat: CONTRATS[data.contrat] ?? data.contrat,
            competences: Array.isArray(data.competences) ? data.competences : JSON.parse(data.competences || '[]'),
            date_limite: data.expire_le,
            resume: data.description,
          }}
        />
      </section>
    )}
    </>
  )
}
