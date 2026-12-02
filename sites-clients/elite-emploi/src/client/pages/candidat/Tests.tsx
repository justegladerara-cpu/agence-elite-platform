import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock, ClipboardCheck, Flag, XCircle } from 'lucide-react'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Confirmation, EnTete, Erreur, Onglets, PageChargement, Vide, cx } from '../../composants/ui'
import { Logo } from '../../composants/gabarits'
import { dateCourte, dateHeure } from '../../format'
import { useSession } from '../../session'

export function MesTests() {
  const { data, erreur, recharger } = useDonnees('/api/candidat/tests')
  const { toast } = useSession()
  const nav = useNavigate()
  const [onglet, setOnglet] = useState<'a_faire' | 'catalogue' | 'historique'>('a_faire')
  const [en, setEn] = useState<string | null>(null)
  const [aConfirmer, setAConfirmer] = useState<any>(null)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />

  const demarrer = async (testId: string) => {
    setEn(testId)
    try {
      const r = await api.post(`/api/tests/${testId}/demarrer`)
      nav(`/espace/tests/passage/${r.id}`)
    } catch (e) {
      toast((e as Error).message, 'erreur')
      setEn(null)
    }
  }

  return (
    <div className="space-y-6">
      <EnTete titre="Mes tests" description="Tests demandés par les recruteurs et tests libres pour valoriser vos compétences." />
      <Onglets
        actif={onglet}
        changer={setOnglet}
        onglets={[
          { id: 'a_faire', label: 'À faire', compte: data.assignes.length },
          { id: 'catalogue', label: 'Catalogue' },
          { id: 'historique', label: 'Historique', compte: data.historique.length },
        ]}
      />

      {onglet === 'a_faire' &&
        (data.assignes.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {data.assignes.map((a: any) => (
              <div key={a.id} className="carte flex flex-col gap-3 p-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-marine-500">{a.categorie}</p>
                  <h3 className="mt-1 font-semibold text-marine-900">{a.titre}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {a.offre ? `Demandé pour « ${a.offre} » · ${a.entreprise_nom}` : 'Demandé par un recruteur'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Badge>
                    <Clock className="h-3 w-3" /> {a.duree_minutes} min
                  </Badge>
                  {a.date_limite && <Badge ton={new Date(a.date_limite) < new Date() ? 'rouge' : 'orange'}>Avant le {dateCourte(a.date_limite)}</Badge>}
                </div>
                <Bouton className="mt-auto self-start" chargement={en === a.test_id} onClick={() => setAConfirmer(a)}>
                  Commencer le test
                </Bouton>
              </div>
            ))}
          </div>
        ) : (
          <div className="carte">
            <Vide icone={<ClipboardCheck className="h-6 w-6" />} titre="Aucun test à faire" texte="Quand un recruteur vous demande un test, il apparaît ici. Vous pouvez aussi passer des tests libres dans le catalogue." />
          </div>
        ))}

      {onglet === 'catalogue' && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.catalogue.map((t: any) => {
            const prochain = t.dernier ? new Date(new Date(t.dernier).getTime() + data.delaiRepassageJours * 86400000) : null
            const bloque = prochain && prochain > new Date()
            return (
              <div key={t.id} className="carte flex flex-col p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-marine-500">{t.categorie}</p>
                <h3 className="mt-1 font-semibold text-marine-900">{t.titre}</h3>
                <p className="mt-1 line-clamp-3 text-sm text-slate-600">{t.description}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <Badge>{t.questions} questions</Badge>
                  <Badge>{t.duree_minutes} min</Badge>
                  <Badge>Réussite à {t.seuil} %</Badge>
                  {t.meilleur !== null && <Badge ton={t.meilleur >= t.seuil ? 'vert' : 'gris'}>Meilleur : {t.meilleur} %</Badge>}
                </div>
                <div className="mt-4 pt-1">
                  {bloque ? (
                    <p className="text-xs text-slate-500">Vous pourrez le repasser à partir du {prochain!.toLocaleDateString('fr-FR')}.</p>
                  ) : (
                    <Bouton variante="secondaire" taille="sm" chargement={en === t.id} onClick={() => setAConfirmer({ test_id: t.id, titre: t.titre, duree_minutes: t.duree_minutes })}>
                      {t.meilleur !== null ? 'Repasser' : 'Passer ce test'}
                    </Bouton>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {onglet === 'historique' &&
        (data.historique.length ? (
          <Carte pad={false}>
            <div className="overflow-x-auto">
              <table className="tableau">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Date</th>
                    <th>Résultat</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.historique.map((h: any) => (
                    <tr key={h.id}>
                      <td className="font-medium text-marine-900">{h.titre}</td>
                      <td>{dateHeure(h.debut)}</td>
                      <td>
                        {h.statut === 'termine' ? (
                          <Badge ton={h.reussi ? 'vert' : 'gris'}>
                            {h.pourcentage} % · {h.reussi ? 'réussi' : 'non réussi'}
                          </Badge>
                        ) : h.statut === 'a_corriger' ? (
                          <Badge ton="orange">En correction</Badge>
                        ) : (
                          <Badge ton="bleu">En cours</Badge>
                        )}
                      </td>
                      <td className="text-right">
                        {h.statut === 'en_cours' && new Date(h.fin_prevue) > new Date() && (
                          <Link to={`/espace/tests/passage/${h.id}`} className="lien text-sm">
                            Reprendre
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Carte>
        ) : (
          <div className="carte">
            <Vide titre="Aucun test passé" />
          </div>
        ))}

      <Confirmation
        ouverte={Boolean(aConfirmer)}
        fermer={() => setAConfirmer(null)}
        titre={aConfirmer?.titre ?? ''}
        libelle="Commencer"
        texte={
          <div className="space-y-2">
            <p>Le chronomètre démarre dès que vous commencez : {aConfirmer?.duree_minutes} minutes.</p>
            <p>Vos réponses sont enregistrées au fur et à mesure. À la fin du temps, le test est clôturé automatiquement avec les réponses données.</p>
            <p>Travaillez seul, sans aide extérieure. Voir le règlement des tests.</p>
            <p>Les sorties de la page du test et les copier-coller sont signalés au recruteur.</p>
          </div>
        }
        confirmer={() => {
          const id = aConfirmer.test_id
          setAConfirmer(null)
          return demarrer(id)
        }}
      />
    </div>
  )
}

function minuteur(s: number) {
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function Passage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { toast } = useSession()
  const [p, setP] = useState<any>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [reponses, setReponses] = useState<Record<string, string[] | string>>({})
  const [i, setI] = useState(0)
  const [reste, setReste] = useState(0)
  const [resultat, setResultat] = useState<any>(null)
  const [fin, setFin] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [marquees, setMarquees] = useState<Set<string>>(new Set())
  const sale = useRef(false)
  const refRep = useRef(reponses)
  refRep.current = reponses
  const termine = useRef(false)

  useEffect(() => {
    api
      .get(`/api/passages/${id}`)
      .then((r) => {
        if (r.statut !== 'en_cours') setResultat(r)
        else {
          setP(r)
          setReponses(r.reponses ?? {})
          setReste(r.restantSecondes)
        }
      })
      .catch((e) => setErreur(e.message))
  }, [id])

  const sauver = useCallback(async () => {
    if (!sale.current || termine.current) return
    sale.current = false
    try {
      await api.put(`/api/passages/${id}/reponses`, { reponses: refRep.current })
    } catch {
      sale.current = true
    }
  }, [id])

  const terminer = useCallback(async () => {
    if (termine.current) return
    termine.current = true
    setEnvoi(true)
    try {
      const r = await api.post(`/api/passages/${id}/terminer`, { reponses: refRep.current })
      setResultat({ ...r, test: p?.test, statut: r.aCorriger ? 'a_corriger' : 'termine' })
    } catch (e) {
      // Déjà terminé côté serveur (temps écoulé) : on relit le résultat.
      try {
        setResultat(await api.get(`/api/passages/${id}`))
      } catch {
        toast((e as Error).message, 'erreur')
        termine.current = false
      }
    } finally {
      setEnvoi(false)
      setFin(false)
    }
  }, [id, p, toast])

  useEffect(() => {
    if (!p) return
    const t = setInterval(() => setReste((r) => Math.max(0, r - 1)), 1000)
    const s = setInterval(sauver, 10000)
    const avant = (e: BeforeUnloadEvent) => {
      if (!termine.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', avant)
    return () => (clearInterval(t), clearInterval(s), window.removeEventListener('beforeunload', avant))
  }, [p, sauver])

  useEffect(() => {
    if (p && reste === 0 && !termine.current) terminer()
  }, [reste, p, terminer])

  // Surveillance légère, annoncée au candidat : sorties de la page et copier-coller sont signalés au recruteur.
  const pId = p?.id
  useEffect(() => {
    if (!pId) return
    let dernier = 0
    const signaler = (type: string) => {
      if (termine.current || Date.now() - dernier < 3000) return
      dernier = Date.now()
      api.post(`/api/passages/${pId}/anomalie`, { type }).catch(() => undefined)
    }
    const vis = () => document.visibilityState === 'hidden' && signaler('sortie_onglet')
    const copie = () => signaler('copier')
    const colle = () => signaler('coller')
    document.addEventListener('visibilitychange', vis)
    document.addEventListener('copy', copie)
    document.addEventListener('paste', colle)
    return () => (document.removeEventListener('visibilitychange', vis), document.removeEventListener('copy', copie), document.removeEventListener('paste', colle))
  }, [pId])

  if (erreur)
    return (
      <div className="mx-auto max-w-xl p-8">
        <Erreur texte={erreur} />
        <Link to="/espace/tests" className="lien mt-4 inline-block text-sm">
          Retour à mes tests
        </Link>
      </div>
    )

  if (resultat) {
    const ok = resultat.reussi
    const enCorrection = resultat.statut === 'a_corriger' || resultat.aCorriger
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-white px-4 py-3">
          <Logo />
        </header>
        <main className="mx-auto max-w-lg px-4 py-16 text-center animate-apparition">
          <div className={cx('mx-auto flex h-14 w-14 items-center justify-center rounded-full', enCorrection ? 'bg-amber-50 text-amber-600' : ok ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500')}>
            {enCorrection ? <Clock className="h-7 w-7" /> : ok ? <CheckCircle2 className="h-7 w-7" /> : <XCircle className="h-7 w-7" />}
          </div>
          <h1 className="mt-4 text-xl font-semibold">{resultat.test?.titre ?? 'Test terminé'}</h1>
          {enCorrection ? (
            <p className="mt-2 text-sm text-slate-600">Vos réponses sont enregistrées. Certaines questions sont corrigées par le recruteur : vous serez prévenu du résultat.</p>
          ) : (
            <>
              <p className="mt-4 text-4xl font-semibold tabular-nums text-marine-900">{resultat.pourcentage} %</p>
              <p className="mt-2 text-sm text-slate-600">{ok ? 'Test réussi. Le résultat est ajouté à votre profil et à vos candidatures.' : `Seuil de réussite : ${resultat.seuil ?? resultat.test?.seuil} %. Vous pourrez repasser ce test plus tard.`}</p>
            </>
          )}
          {resultat.expire && <p className="mt-2 text-xs text-slate-500">Le temps était écoulé : le test a été clôturé avec les réponses enregistrées.</p>}
          <Bouton className="mt-8" onClick={() => nav('/espace/tests')}>
            Retour à mes tests
          </Bouton>
        </main>
      </div>
    )
  }

  if (!p) return <PageChargement />
  const qs: any[] = p.questions
  const q = qs[i]
  const repondu = (x: any) => {
    const r = reponses[x.id]
    return Array.isArray(r) ? r.length > 0 : Boolean(r && String(r).trim())
  }
  const nbRepondues = qs.filter(repondu).length
  const choisir = (opt: string) => {
    sale.current = true
    setReponses((r) => {
      const cur = Array.isArray(r[q.id]) ? (r[q.id] as string[]) : []
      return { ...r, [q.id]: q.type === 'choix_multiple' ? (cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt]) : [opt] }
    })
  }
  const urgent = reste <= 60

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-marine-900">{p.test.titre}</p>
            <p className="text-xs text-slate-500">
              {nbRepondues} / {qs.length} réponses
            </p>
          </div>
          <div className={cx('flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold tabular-nums', urgent ? 'bg-accent-50 text-accent-700' : 'bg-marine-50 text-marine-800')} aria-live="polite">
            <Clock className="h-4 w-4" /> {minuteur(reste)}
          </div>
          <Bouton taille="sm" variante="secondaire" onClick={() => setFin(true)}>
            Terminer
          </Bouton>
        </div>
        <div className="h-1 bg-slate-100">
          <div className="h-1 bg-marine-600 transition-all" style={{ width: `${(100 * nbRepondues) / qs.length}%` }} />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-4xl flex-1 gap-6 px-4 py-6 md:grid-cols-[1fr_180px]">
        <div key={q.id} className="carte p-6 animate-apparition">
          <div className="mb-4 flex items-center justify-between text-xs text-slate-500">
            <span>
              Question {i + 1} sur {qs.length} · {q.points} point{q.points > 1 ? 's' : ''}
            </span>
            <button
              onClick={() => setMarquees((m) => (m.has(q.id) ? new Set([...m].filter((x) => x !== q.id)) : new Set([...m, q.id])))}
              className={cx('flex items-center gap-1 rounded px-2 py-1 transition hover:bg-slate-100', marquees.has(q.id) && 'text-amber-700')}
            >
              <Flag className="h-3.5 w-3.5" /> {marquees.has(q.id) ? 'Marquée' : 'Revoir plus tard'}
            </button>
          </div>
          <p className="whitespace-pre-line text-base font-medium leading-relaxed text-marine-900">{q.enonce}</p>
          {q.type === 'choix_multiple' && <p className="mt-1 text-xs text-slate-500">Plusieurs réponses possibles.</p>}
          <div className="mt-5 space-y-2">
            {q.type === 'numerique' ? (
              <input
                className="champ max-w-xs"
                inputMode="decimal"
                value={(reponses[q.id] as string) ?? ''}
                maxLength={40}
                onChange={(e) => {
                  sale.current = true
                  setReponses((r) => ({ ...r, [q.id]: e.target.value }))
                }}
                onBlur={sauver}
                placeholder="Votre réponse (nombre)"
                aria-label="Votre réponse"
              />
            ) : q.type === 'texte' ? (
              <textarea
                className="champ min-h-[160px]"
                value={(reponses[q.id] as string) ?? ''}
                maxLength={4000}
                onChange={(e) => {
                  sale.current = true
                  setReponses((r) => ({ ...r, [q.id]: e.target.value }))
                }}
                onBlur={sauver}
                placeholder="Votre réponse"
              />
            ) : (
              q.options.map((o: any, k: number) => {
                const actif = Array.isArray(reponses[q.id]) && (reponses[q.id] as string[]).includes(o.id)
                return (
                  <button
                    key={o.id}
                    onClick={() => choisir(o.id)}
                    className={cx(
                      'flex w-full items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition',
                      actif ? 'border-marine-600 bg-marine-50 text-marine-900 ring-1 ring-marine-600' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
                    )}
                  >
                    <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] font-semibold', q.type === 'choix_multiple' ? 'rounded' : 'rounded-full', actif ? 'border-marine-600 bg-marine-600 text-white' : 'border-slate-300 text-slate-500')}>
                      {String.fromCharCode(65 + k)}
                    </span>
                    {o.texte}
                  </button>
                )
              })
            )}
          </div>
          <div className="mt-6 flex justify-between">
            <Bouton variante="secondaire" disabled={i === 0} onClick={() => (sauver(), setI(i - 1))} icone={<ChevronLeft className="h-4 w-4" />}>
              Précédente
            </Bouton>
            {i < qs.length - 1 ? (
              <Bouton onClick={() => (sauver(), setI(i + 1))}>
                Suivante <ChevronRight className="h-4 w-4" />
              </Bouton>
            ) : (
              <Bouton onClick={() => setFin(true)}>Terminer le test</Bouton>
            )}
          </div>
        </div>
        <aside className="order-first md:order-none">
          <div className="carte p-3 md:sticky md:top-24">
            <p className="mb-2 px-1 text-xs font-medium text-slate-500">Questions</p>
            <div className="grid grid-cols-8 gap-1.5 md:grid-cols-4">
              {qs.map((x, k) => (
                <button
                  key={x.id}
                  onClick={() => (sauver(), setI(k))}
                  className={cx(
                    'relative h-8 rounded text-xs font-medium tabular-nums transition',
                    k === i ? 'bg-marine-800 text-white' : repondu(x) ? 'bg-marine-100 text-marine-800' : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
                  )}
                >
                  {k + 1}
                  {marquees.has(x.id) && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500" />}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </main>

      <Confirmation
        ouverte={fin}
        fermer={() => setFin(false)}
        titre="Terminer le test ?"
        libelle={envoi ? 'Envoi…' : 'Terminer'}
        texte={
          nbRepondues < qs.length ? (
            <p className="flex gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" /> {qs.length - nbRepondues} question{qs.length - nbRepondues > 1 ? 's' : ''} sans réponse. Une fois terminé, vous ne pourrez plus modifier vos réponses.
            </p>
          ) : (
            'Une fois terminé, vous ne pourrez plus modifier vos réponses.'
          )
        }
        confirmer={terminer}
      />
    </div>
  )
}
