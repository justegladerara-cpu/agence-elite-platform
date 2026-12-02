import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, BarChart3, CheckCircle2, Copy, Library, Plus, Trash2, XCircle } from 'lucide-react'
import { DIFFICULTES, TYPES_QUESTION } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, BoutonAjout, Carte, Champ, EnTete, Entree, Erreur, Fenetre, LienBouton, Onglets, PageChargement, Selection, Stat, Vide, Zone, cx } from '../../composants/ui'
import { dateCourte, dateHeure } from '../../format'
import { useSession } from '../../session'

const STATUT_TEST: Record<string, [string, string]> = { brouillon: ['Brouillon', 'gris'], publie: ['Publié', 'vert'], archive: ['Archivé', 'gris'] }

export function Studio() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/studio/tests')
  const { toast, entreprise, user } = useSession()
  const nav = useNavigate()
  const [onglet, setOnglet] = useState<'miens' | 'bibliotheque'>('miens')
  const [creer, setCreer] = useState(false)
  const [f, setF] = useState({ titre: '', categorie: '', duree_minutes: 15, seuil: 60 })
  const [en, setEn] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const lecteur = entreprise?.role === 'lecteur' && user?.role !== 'admin'
  const miens = data.filter((t) => t.proprietaire)
  const biblio = data.filter((t) => !t.proprietaire)
  const liste = onglet === 'miens' ? miens : biblio

  const nouveau = async () => {
    setEn(true)
    try {
      const r = await api.post('/api/studio/tests', f)
      nav(`/recruteur/studio/${r.id}`)
    } catch (e) {
      toast((e as Error).message, 'erreur')
      setEn(false)
    }
  }

  return (
    <div className="space-y-6">
      <EnTete
        titre="Studio de tests"
        description="Créez vos tests de compétences, envoyez-les aux candidats et analysez les résultats."
        actions={!lecteur && <Bouton onClick={() => setCreer(true)} icone={<Plus className="h-4 w-4" />}>Nouveau test</Bouton>}
      />
      <Onglets
        actif={onglet}
        changer={setOnglet}
        onglets={[
          { id: 'miens', label: user?.role === 'admin' ? 'Tests Agence Elite' : 'Mes tests', compte: miens.length },
          { id: 'bibliotheque', label: 'Bibliothèque', compte: biblio.length },
        ]}
      />
      {liste.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {liste.map((t) => (
            <div key={t.id} className="carte flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-marine-500">{t.categorie || 'Sans catégorie'}</p>
                <Badge ton={STATUT_TEST[t.statut]?.[1]}>{STATUT_TEST[t.statut]?.[0]}</Badge>
              </div>
              <h3 className="mt-1 font-semibold text-marine-900">{t.titre}</h3>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <Badge>{t.questions} questions</Badge>
                <Badge>{t.duree_minutes} min</Badge>
                <Badge>Seuil {t.seuil} %</Badge>
                {t.public ? <Badge ton="bleu">Public</Badge> : null}
              </div>
              <p className="mt-3 text-xs text-slate-500">{t.passages} passage{t.passages > 1 ? 's' : ''} par vos candidats · modifié le {dateCourte(t.maj_le)}</p>
              <div className="mt-4 flex gap-2">
                <LienBouton to={`/recruteur/studio/${t.id}`} variante="secondaire" taille="sm">
                  {t.proprietaire && !lecteur ? 'Modifier' : 'Voir'}
                </LienBouton>
                <LienBouton to={`/recruteur/studio/${t.id}/resultats`} variante="discret" taille="sm" icone={<BarChart3 className="h-3.5 w-3.5" />}>
                  Résultats
                </LienBouton>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="carte">
          <Vide
            icone={<Library className="h-6 w-6" />}
            titre={onglet === 'miens' ? 'Aucun test créé' : 'Bibliothèque vide'}
            texte={onglet === 'miens' ? 'Créez votre premier test, ou utilisez directement ceux de la bibliothèque dans vos offres.' : undefined}
            action={onglet === 'miens' && !lecteur ? <Bouton onClick={() => setCreer(true)}>Créer un test</Bouton> : undefined}
          />
        </div>
      )}
      <Fenetre
        ouverte={creer}
        fermer={() => setCreer(false)}
        titre="Nouveau test"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setCreer(false)}>
              Annuler
            </Bouton>
            <Bouton chargement={en} onClick={nouveau} disabled={f.titre.trim().length < 3}>
              Créer et ajouter les questions
            </Bouton>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Titre" requis className="sm:col-span-2">
            <Entree value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="Ex. Comptabilité OHADA niveau 1" autoFocus />
          </Champ>
          <Champ label="Catégorie" className="sm:col-span-2">
            <Entree value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value })} placeholder="Ex. Finance" />
          </Champ>
          <Champ label="Durée (minutes)">
            <Entree type="number" min={1} max={240} value={f.duree_minutes} onChange={(e) => setF({ ...f, duree_minutes: Number(e.target.value) })} />
          </Champ>
          <Champ label="Seuil de réussite (%)">
            <Entree type="number" min={0} max={100} value={f.seuil} onChange={(e) => setF({ ...f, seuil: Number(e.target.value) })} />
          </Champ>
        </div>
      </Fenetre>
    </div>
  )
}

type Q = { id?: string; type: string; enonce: string; options: { id: string; texte: string }[]; bonnes: string[]; points: number; explication?: string | null }
let compteur = 0
const nouvelleOption = () => ({ id: `n${Date.now().toString(36)}${compteur++}`, texte: '' })
const nouvelleQuestion = (): Q => ({ type: 'choix_unique', enonce: '', options: [nouvelleOption(), nouvelleOption(), nouvelleOption()], bonnes: [], points: 1, explication: '' })

export function EditeurTest() {
  const { id } = useParams()
  const nav = useNavigate()
  const { toast, entreprise, user } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/studio/tests/${id}`, [id])
  const [t, setT] = useState<any>(null)
  const [qs, setQs] = useState<Q[]>([])
  const [en, setEn] = useState<string | null>(null)
  const [modifie, setModifie] = useState(false)
  useEffect(() => {
    if (!data) return
    setT(data)
    setQs(data.questions.map((q: any) => ({ id: q.id, type: q.type, enonce: q.enonce, options: q.options, bonnes: q.bonnes, points: q.points, explication: q.explication ?? '' })))
    setModifie(false)
  }, [data])
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!t) return <PageChargement />
  const editable = t.proprietaire && !(entreprise?.role === 'lecteur' && user?.role !== 'admin')
  const majT = (k: string, v: unknown) => (setT((x: any) => ({ ...x, [k]: v })), setModifie(true))
  const majQ = (i: number, patch: Partial<Q>) => (setQs((l) => l.map((q, j) => (j === i ? { ...q, ...patch } : q))), setModifie(true))
  const deplacer = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= qs.length) return
    const l = [...qs]
    ;[l[i], l[j]] = [l[j], l[i]]
    setQs(l)
    setModifie(true)
  }

  const enregistrer = async () => {
    setEn('enregistrer')
    try {
      await api.put(`/api/studio/tests/${id}`, { ...t, questions: qs })
      toast('Test enregistré.')
      await recharger()
      return true
    } catch (e) {
      toast((e as Error).message, 'erreur')
      return false
    } finally {
      setEn(null)
    }
  }
  const statut = async (s: string) => {
    if (modifie && !(await enregistrer())) return
    setEn(s)
    try {
      await api.post(`/api/studio/tests/${id}/statut`, { statut: s })
      toast(s === 'publie' ? 'Test publié : vous pouvez l’utiliser dans vos offres.' : 'Statut mis à jour.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const dupliquer = async () => {
    try {
      const r = await api.post(`/api/studio/tests/${id}/dupliquer`)
      toast('Copie créée.')
      nav(`/recruteur/studio/${r.id}`)
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const total = qs.reduce((s, q) => s + (Number(q.points) || 0), 0)

  return (
    <div className="space-y-6">
      <EnTete
        retour={{ to: '/recruteur/studio', label: 'Studio de tests' }}
        titre={t.titre}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge ton={STATUT_TEST[t.statut]?.[1]}>{STATUT_TEST[t.statut]?.[0]}</Badge>
            <span>
              {qs.length} questions · {total} points
            </span>
            {!t.proprietaire && <Badge ton="bleu">Bibliothèque Agence Elite</Badge>}
          </span>
        }
        actions={
          editable ? (
            <>
              {(user?.role === 'admin' || t.proprietaire) && (
                <Bouton variante="discret" onClick={dupliquer} icone={<Copy className="h-4 w-4" />}>
                  Dupliquer
                </Bouton>
              )}
              {t.statut === 'publie' ? (
                <Bouton variante="secondaire" chargement={en === 'brouillon'} onClick={() => statut('brouillon')}>
                  Dépublier
                </Bouton>
              ) : (
                <Bouton variante="secondaire" chargement={en === 'publie'} onClick={() => statut('publie')}>
                  Publier
                </Bouton>
              )}
              <Bouton chargement={en === 'enregistrer'} onClick={enregistrer} disabled={!modifie}>
                Enregistrer
              </Bouton>
            </>
          ) : undefined
        }
      />
      {!editable && <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Ce test est en lecture seule. Vous pouvez l’ajouter à vos offres ou l’envoyer à un candidat depuis sa fiche. Les bonnes réponses ne sont pas affichées.</p>}

      <Carte titre="Paramètres">
        <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Champ label="Titre" className="sm:col-span-2">
            <Entree value={t.titre} onChange={(e) => majT('titre', e.target.value)} />
          </Champ>
          <Champ label="Catégorie">
            <Entree value={t.categorie ?? ''} onChange={(e) => majT('categorie', e.target.value)} />
          </Champ>
          <div className="grid grid-cols-2 gap-3">
            <Champ label="Durée (min)">
              <Entree type="number" min={1} max={240} value={t.duree_minutes} onChange={(e) => majT('duree_minutes', e.target.value)} />
            </Champ>
            <Champ label="Seuil (%)">
              <Entree type="number" min={0} max={100} value={t.seuil} onChange={(e) => majT('seuil', e.target.value)} />
            </Champ>
          </div>
          <Champ label="Description" className="sm:col-span-2">
            <Zone className="min-h-[72px]" value={t.description ?? ''} onChange={(e) => majT('description', e.target.value)} maxLength={1000} />
          </Champ>
          <Champ label="Consignes au candidat" className="sm:col-span-2">
            <Zone className="min-h-[72px]" value={t.consignes ?? ''} onChange={(e) => majT('consignes', e.target.value)} maxLength={2000} />
          </Champ>
          <Champ label="Niveau du test">
            <Selection value={t.niveau ?? ''} onChange={(e) => majT('niveau', e.target.value || null)}>
              <option value="">Non précisé</option>
              {Object.entries(DIFFICULTES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Selection>
          </Champ>
          <Champ label="Questions tirées par candidat" aide="Vide = toutes. Sinon chaque candidat reçoit un tirage différent dans la banque de questions.">
            <Entree type="number" min={1} max={100} value={t.nb_questions ?? ''} onChange={(e) => majT('nb_questions', e.target.value ? Number(e.target.value) : null)} />
          </Champ>
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={Boolean(t.melanger)} onChange={(e) => majT('melanger', e.target.checked)} /> Mélanger l’ordre des questions et des réponses pour chaque candidat
          </label>
          {user?.role === 'admin' && (
            <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
              <input type="checkbox" checked={Boolean(t.public)} onChange={(e) => majT('public', e.target.checked)} /> Test public (catalogue candidats et bibliothèque des entreprises)
            </label>
          )}
        </fieldset>
      </Carte>

      <div className="space-y-4">
        {qs.map((q, i) => (
          <Carte
            key={q.id ?? i}
            titre={`Question ${i + 1}`}
            actions={
              editable && (
                <div className="flex items-center gap-1">
                  <Bouton type="button" variante="discret" taille="sm" onClick={() => deplacer(i, -1)} disabled={i === 0} aria-label="Monter" icone={<ArrowUp className="h-3.5 w-3.5" />} />
                  <Bouton type="button" variante="discret" taille="sm" onClick={() => deplacer(i, 1)} disabled={i === qs.length - 1} aria-label="Descendre" icone={<ArrowDown className="h-3.5 w-3.5" />} />
                  <Bouton type="button" variante="discret" taille="sm" onClick={() => (setQs(qs.filter((_, j) => j !== i)), setModifie(true))} aria-label="Supprimer" icone={<Trash2 className="h-3.5 w-3.5" />} />
                </div>
              )
            }
          >
            <fieldset disabled={!editable} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_200px_90px]">
                <Zone className="min-h-[64px]" value={q.enonce} onChange={(e) => majQ(i, { enonce: e.target.value })} placeholder="Énoncé de la question" maxLength={2000} />
                <Selection
                  value={q.type}
                  onChange={(e) => {
                    const type = e.target.value
                    majQ(i, type === 'vrai_faux' ? { type, options: [{ id: 'v', texte: 'Vrai' }, { id: 'f', texte: 'Faux' }], bonnes: ['v'] } : type === 'texte' ? { type, options: [], bonnes: [] } : type === 'numerique' ? { type, options: [], bonnes: ['', '0'] } : { type, options: q.options.length >= 2 && q.type !== 'vrai_faux' ? q.options : [nouvelleOption(), nouvelleOption(), nouvelleOption()], bonnes: type === 'choix_unique' ? q.bonnes.slice(0, 1) : q.bonnes })
                  }}
                >
                  {Object.entries(TYPES_QUESTION).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
                <Entree type="number" min={1} max={20} value={q.points} onChange={(e) => majQ(i, { points: Number(e.target.value) })} aria-label="Points" title="Points" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Entree value={(q as any).competence ?? ''} onChange={(e) => majQ(i, { competence: e.target.value } as any)} placeholder="Compétence évaluée (ex. Excel, Sécurité)" maxLength={60} aria-label="Compétence évaluée" />
                <Selection value={(q as any).difficulte ?? ''} onChange={(e) => majQ(i, { difficulte: e.target.value || null } as any)} aria-label="Difficulté">
                  <option value="">Difficulté non précisée</option>
                  {Object.entries(DIFFICULTES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
              </div>
              {q.type === 'numerique' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Champ label="Valeur attendue">
                    <Entree inputMode="decimal" value={q.bonnes[0] ?? ''} onChange={(e) => majQ(i, { bonnes: [e.target.value, q.bonnes[1] ?? '0'] })} />
                  </Champ>
                  <Champ label="Tolérance (±)" aide="0 = valeur exacte">
                    <Entree inputMode="decimal" value={q.bonnes[1] ?? '0'} onChange={(e) => majQ(i, { bonnes: [q.bonnes[0] ?? '', e.target.value] })} />
                  </Champ>
                </div>
              ) : q.type === 'texte' ? (
                <p className="text-xs text-slate-500">Le candidat rédige sa réponse. Vous la corrigez ensuite depuis les résultats du test.</p>
              ) : (
                <div className="space-y-2">
                  {q.options.map((o, k) => {
                    const bonne = q.bonnes.includes(o.id)
                    return (
                      <div key={o.id} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => majQ(i, { bonnes: q.type === 'choix_multiple' ? (bonne ? q.bonnes.filter((x) => x !== o.id) : [...q.bonnes, o.id]) : [o.id] })}
                          className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition', bonne ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 text-slate-300 hover:border-emerald-500 hover:text-emerald-500')}
                          title="Bonne réponse"
                          aria-pressed={bonne}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <Entree value={o.texte} readOnly={q.type === 'vrai_faux'} onChange={(e) => majQ(i, { options: q.options.map((x, m) => (m === k ? { ...x, texte: e.target.value } : x)) })} placeholder={`Réponse ${String.fromCharCode(65 + k)}`} />
                        {q.type !== 'vrai_faux' && q.options.length > 2 && editable && (
                          <Bouton type="button" variante="discret" taille="sm" onClick={() => majQ(i, { options: q.options.filter((_, m) => m !== k), bonnes: q.bonnes.filter((x) => x !== o.id) })} aria-label="Retirer" icone={<XCircle className="h-4 w-4" />} />
                        )}
                      </div>
                    )
                  })}
                  {q.type !== 'vrai_faux' && q.options.length < 8 && editable && <BoutonAjout onClick={() => majQ(i, { options: [...q.options, nouvelleOption()] })}>Ajouter une réponse</BoutonAjout>}
                  {editable && <p className="text-xs text-slate-500">Cliquez sur le rond pour marquer {q.type === 'choix_multiple' ? 'les bonnes réponses' : 'la bonne réponse'}.</p>}
                </div>
              )}
              {editable && <Entree value={q.explication ?? ''} onChange={(e) => majQ(i, { explication: e.target.value })} placeholder="Explication de la réponse (facultatif, visible par vous seul)" maxLength={1000} />}
            </fieldset>
          </Carte>
        ))}
        {editable && (
          <div className="flex flex-wrap items-center gap-3">
            <BoutonAjout onClick={() => (setQs([...qs, nouvelleQuestion()]), setModifie(true))}>Ajouter une question</BoutonAjout>
            {modifie && (
              <Bouton chargement={en === 'enregistrer'} onClick={enregistrer}>
                Enregistrer les modifications
              </Bouton>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function ResultatsTest() {
  const { id } = useParams()
  const { data, erreur, recharger } = useDonnees(`/api/studio/tests/${id}/resultats`, [id])
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const s = data.synthese
  const maxR = Math.max(1, ...s.repartition)
  return (
    <div className="space-y-6">
      <EnTete retour={{ to: '/recruteur/studio', label: 'Studio de tests' }} titre={`Résultats : ${data.test.titre}`} description={`Seuil de réussite : ${data.test.seuil} %`} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Passages" valeur={s.passages} />
        <Stat label="Score moyen" valeur={s.moyenne !== null ? `${s.moyenne} %` : '—'} />
        <Stat label="Taux de réussite" valeur={s.reussite !== null ? `${s.reussite} %` : '—'} />
        <Stat label="Temps moyen" valeur={s.tempsMoyen !== null ? `${s.tempsMoyen} min` : '—'} detail={`sur ${data.test.duree_minutes} min`} />
      </div>
      {s.passages === 0 ? (
        <div className="carte">
          <Vide titre="Aucun résultat pour l’instant" texte="Les résultats des candidats qui ont postulé chez vous apparaîtront ici." />
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Carte titre="Répartition des scores">
              <div className="flex h-36 items-end gap-3">
                {s.repartition.map((n: number, i: number) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-xs tabular-nums text-slate-600">{n}</span>
                    <div className={cx('w-full rounded-t-sm', i * 20 + 20 > data.test.seuil ? 'bg-marine-600' : 'bg-slate-300')} style={{ height: `${Math.max(2, (n / maxR) * 110)}px` }} />
                    <span className="text-[11px] text-slate-500">
                      {i * 20}–{i === 4 ? 100 : i * 20 + 19}
                    </span>
                  </div>
                ))}
              </div>
            </Carte>
            <Carte titre="Réussite par question" pad={false}>
              <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
                {data.parQuestion.map((q: any, i: number) => (
                  <li key={q.id} className="flex items-center gap-3 px-5 py-2 text-sm">
                    <span className="w-6 text-xs text-slate-400">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-700" title={q.enonce}>
                      {q.enonce}
                    </span>
                    {q.taux === null ? <span className="text-xs text-slate-400">—</span> : <Badge ton={q.taux >= 70 ? 'vert' : q.taux >= 40 ? 'orange' : 'rouge'}>{q.taux} %</Badge>}
                  </li>
                ))}
              </ul>
            </Carte>
          </div>
          <Carte titre="Passages" pad={false}>
            <div className="overflow-x-auto">
              <table className="tableau">
                <thead>
                  <tr>
                    <th>Candidat</th>
                    <th>Terminé le</th>
                    <th className="text-right">Durée</th>
                    <th>Résultat</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.passages.map((p: any) => (
                    <tr key={p.id}>
                      <td className="font-medium text-marine-900">{p.nom}</td>
                      <td>{dateHeure(p.termine_le)}</td>
                      <td className="text-right tabular-nums">{p.minutes !== null ? `${p.minutes} min` : '—'}</td>
                      <td>{p.statut === 'a_corriger' ? <Badge ton="orange">À corriger</Badge> : <Badge ton={p.reussi ? 'vert' : 'gris'}>{p.pourcentage} %</Badge>}</td>
                      <td className="text-right">
                        <Link to={`/recruteur/studio/passages/${p.id}`} className="lien text-sm">
                          {p.statut === 'a_corriger' ? 'Corriger' : 'Voir la copie'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Carte>
        </>
      )}
    </div>
  )
}

export function CopiePassage() {
  const { id } = useParams()
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/studio/passages/${id}`, [id])
  const [points, setPoints] = useState<Record<string, number>>({})
  const [en, setEn] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const corriger = async () => {
    setEn(true)
    try {
      const r = await api.post(`/api/studio/passages/${id}/correction`, { points })
      toast(r.termine ? `Correction enregistrée : ${r.pourcentage} %.` : 'Correction enregistrée.')
      setPoints({})
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(false)
    }
  }
  const aCorriger = data.questions.filter((q: any) => q.type === 'texte')
  const ANOMALIES: Record<string, string> = { sortie_onglet: 'sortie de la page du test', copier: 'copie de texte', coller: 'collage de texte', plein_ecran_quitte: 'sortie du plein écran' }
  return (
    <div className="space-y-6">
      <EnTete
        retour={{ to: '/recruteur/studio', label: 'Studio de tests' }}
        titre={`${data.titre} : ${data.candidat}`}
        description={
          <span className="flex items-center gap-2">
            {data.statut === 'a_corriger' ? <Badge ton="orange">À corriger</Badge> : <Badge ton={data.reussi ? 'vert' : 'gris'}>{data.pourcentage} %</Badge>}
            <span>Terminé le {dateHeure(data.termine_le)}</span>
          </span>
        }
        actions={
          data.peutCorriger && aCorriger.length > 0 ? (
            <Bouton chargement={en} onClick={corriger} disabled={!Object.keys(points).length}>
              Enregistrer la correction
            </Bouton>
          ) : undefined
        }
      />
      {data.parCompetence?.length > 0 && (
        <Carte titre="Résultat par compétence">
          <ul className="space-y-2 text-sm">
            {data.parCompetence.map((c: any) => (
              <li key={c.competence}>
                <div className="flex justify-between">
                  <span>{c.competence}</span>
                  <span className="tabular-nums text-slate-600">{c.aCorriger ? 'à corriger' : `${c.pourcentage} %`} · {c.obtenu}/{c.max} pt</span>
                </div>
                <div className="mt-1 h-1.5 rounded bg-slate-100">
                  <div className="h-1.5 rounded bg-marine-600" style={{ width: `${c.pourcentage}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Carte>
      )}
      {data.anomalies?.length > 0 && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Surveillance : {data.anomalies.length} événement(s) pendant le test ({[...new Set(data.anomalies.map((a: any) => ANOMALIES[a.type] ?? a.type))].join(', ')}). À interpréter avec prudence : ce n’est pas une preuve de fraude.
        </p>
      )}
      {data.questions.map((q: any, i: number) => {
        const rep = q.reponse
        const choisies: string[] = Array.isArray(rep) ? rep : []
        return (
          <Carte key={q.id} titre={`Question ${i + 1}`} actions={<span className="text-xs text-slate-500">{q.obtenu === null ? `? / ${q.points}` : `${q.obtenu} / ${q.points}`} pt</span>}>
            <p className="whitespace-pre-line text-sm font-medium text-marine-900">{q.enonce}</p>
            {q.type === 'numerique' ? (
              <p className="mt-3 text-sm">
                Réponse : <span className="font-medium">{rep || '—'}</span>
                {q.bonnes.length > 0 && (
                  <span className="text-slate-500">
                    {' '}
                    · attendu {q.bonnes[0]}
                    {Number(q.bonnes[1]) ? ` ± ${q.bonnes[1]}` : ''}
                  </span>
                )}
              </p>
            ) : q.type === 'texte' ? (
              <div className="mt-3 space-y-3">
                <div className="whitespace-pre-line rounded-md bg-slate-50 p-3 text-sm text-slate-700">{rep || <em className="text-slate-400">Pas de réponse</em>}</div>
                {data.peutCorriger && (
                  <label className="flex items-center gap-2 text-sm">
                    Points attribués
                    <Entree type="number" className="w-24" min={0} max={q.points} value={points[q.id] ?? q.obtenu ?? ''} onChange={(e) => setPoints({ ...points, [q.id]: Number(e.target.value) })} />/ {q.points}
                  </label>
                )}
              </div>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {q.options.map((o: any) => {
                  const choisie = choisies.includes(o.id)
                  const bonne = q.bonnes.includes(o.id)
                  return (
                    <li key={o.id} className={cx('flex items-center gap-2 rounded px-3 py-2 text-sm', choisie && bonne && 'bg-emerald-50 text-emerald-800', choisie && !bonne && q.bonnes.length > 0 && 'bg-accent-50 text-accent-700', choisie && !q.bonnes.length && 'bg-marine-50', !choisie && bonne && 'ring-1 ring-inset ring-emerald-300')}>
                      {choisie ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-slate-300" />}
                      {o.texte}
                      {bonne && !choisie && <span className="ml-auto text-xs text-emerald-700">bonne réponse</span>}
                    </li>
                  )
                })}
              </ul>
            )}
          </Carte>
        )
      })}
    </div>
  )
}
