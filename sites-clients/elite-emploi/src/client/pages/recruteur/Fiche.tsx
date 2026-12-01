import { ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Briefcase, CalendarPlus, ClipboardCheck, Download, FileText, GraduationCap, Mail, MapPin, MessageSquare, Phone, Send, Star } from 'lucide-react'
import { CRITERES_ENTRETIEN, DISPONIBILITES, ETAPES, NIVEAUX_ETUDES, RECOMMANDATIONS, formatSalaire } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Avatar, Badge, Bouton, Carte, Champ, EnTete, Entree, Erreur, Fenetre, Onglets, PageChargement, Score, Selection, Zone, cx } from '../../composants/ui'
import { dateCourte, dateHeure, dateLongue, etape, ilYa, lieu, tonEtape } from '../../format'
import { useSession } from '../../session'

const TYPES_ENTRETIEN: Record<string, string> = { visio: 'Visioconférence', telephone: 'Téléphone', presentiel: 'En présentiel' }
const STATUT_ENTRETIEN: Record<string, [string, string]> = { planifie: ['À confirmer', 'orange'], confirme: ['Confirmé', 'vert'], decline: ['Décliné', 'rouge'], termine: ['Terminé', 'gris'], annule: ['Annulé', 'gris'] }

function periode(d?: string | null, f?: string | null) {
  const m = (x?: string | null) => (x ? new Date(`${x}-01`).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }) : '')
  return [m(d), f ? m(f) : d ? 'aujourd’hui' : ''].filter(Boolean).join(' – ')
}

function Etoiles({ valeur, changer }: { valeur: number; changer?: (n: number) => void }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!changer} onClick={() => changer?.(n)} aria-label={`${n} sur 5`} className={cx('disabled:cursor-default', n <= valeur ? 'text-amber-500' : 'text-slate-300', changer && 'hover:scale-110')}>
          <Star className="h-4 w-4" fill="currentColor" />
        </button>
      ))}
    </span>
  )
}

export function FicheCandidature() {
  const { id } = useParams()
  const { toast, entreprise, user } = useSession()
  const { data, erreur, recharger } = useDonnees(`/api/recruteur/candidatures/${id}`, [id])
  const [onglet, setOnglet] = useState<'profil' | 'cv' | 'tests' | 'entretiens' | 'evaluations' | 'historique'>('profil')
  const [fen, setFen] = useState<null | 'etape' | 'test' | 'entretien' | 'evaluation'>(null)
  const [note, setNote] = useState('')
  const [en, setEn] = useState<string | null>(null)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const { candidature: ca, candidat: c, offre, score } = data
  const p = c.profil ?? {}
  const lecteur = entreprise?.role === 'lecteur' && user?.role !== 'admin'
  const communes = new Set((score.communes ?? []).map((x: string) => x.toLowerCase()))
  const retiree = ca.etape === 'retiree'

  const action = async (cle: string, f: () => Promise<unknown>, ok: string) => {
    setEn(cle)
    try {
      await f()
      toast(ok)
      setFen(null)
      await recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const ajouterNote = () => action('note', () => api.post(`/api/recruteur/candidatures/${id}/notes`, { texte: note }).then(() => setNote('')), 'Note ajoutée.')
  const vivier = (vid: string, membre: boolean) => action('vivier' + vid, () => api.post(`/api/recruteur/viviers/${vid}/membres`, { candidatId: c.id, retirer: membre }), membre ? 'Retiré du vivier.' : 'Ajouté au vivier.')

  const ligne = (icone: ReactNode, texte: ReactNode) =>
    texte ? (
      <p className="flex items-center gap-2 text-sm text-slate-700">
        <span className="text-slate-400">{icone}</span>
        <span className="min-w-0 break-words">{texte}</span>
      </p>
    ) : null

  return (
    <div className="space-y-6">
      <EnTete
        retour={{ to: `/recruteur/candidatures?offre=${offre.id}`, label: offre.titre }}
        titre={
          <span className="flex items-center gap-3">
            <Avatar nom={c.nom} taille="lg" /> {c.nom}
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge ton={tonEtape(ca.etape)}>{etape(ca.etape)}</Badge>
            <span>
              {p.titre || 'Candidat'} · candidature reçue {ilYa(ca.cree_le)}
            </span>
          </span>
        }
        actions={
          !lecteur &&
          !retiree && (
            <>
              <Link to={`/recruteur/messages/${ca.id}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                <MessageSquare className="h-4 w-4" /> Message
              </Link>
              <Bouton variante="secondaire" onClick={() => setFen('entretien')} icone={<CalendarPlus className="h-4 w-4" />}>
                Entretien
              </Bouton>
              <Bouton onClick={() => setFen('etape')}>Changer l’étape</Bouton>
            </>
          )
        }
      />
      {retiree && <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Le candidat a retiré cette candidature.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <Onglets
            actif={onglet}
            changer={setOnglet}
            onglets={[
              { id: 'profil', label: 'Profil' },
              { id: 'cv', label: 'CV' },
              { id: 'tests', label: 'Tests', compte: data.tests.length },
              { id: 'entretiens', label: 'Entretiens', compte: data.entretiens.length },
              { id: 'evaluations', label: 'Évaluations', compte: data.evaluations.length },
              { id: 'historique', label: 'Historique' },
            ]}
          />

          {onglet === 'profil' && (
            <div className="space-y-4">
              {ca.message && (
                <Carte titre="Message du candidat">
                  <p className="whitespace-pre-line text-sm text-slate-700">{ca.message}</p>
                </Carte>
              )}
              {p.resume && (
                <Carte titre="Résumé">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{p.resume}</p>
                </Carte>
              )}
              <Carte titre="Compétences" sousTitre={offre.competences.length ? `${score.communes?.length ?? 0} sur ${offre.competences.length} compétences demandées` : undefined}>
                <div className="flex flex-wrap gap-1.5">
                  {(p.competences ?? []).map((x: string) => (
                    <Badge key={x} ton={communes.has(x.toLowerCase()) ? 'vert' : 'gris'}>
                      {x}
                    </Badge>
                  ))}
                  {!(p.competences ?? []).length && <p className="text-sm text-slate-500">Non renseignées.</p>}
                </div>
                {(p.langues ?? []).length > 0 && (
                  <p className="mt-3 text-sm text-slate-600">
                    <span className="font-medium text-slate-700">Langues : </span>
                    {p.langues.map((l: any) => `${l.langue} (${l.niveau.toLowerCase()})`).join(', ')}
                  </p>
                )}
              </Carte>
              <Carte titre="Expériences" pad={false}>
                {c.experiences.length ? (
                  <ul className="divide-y divide-slate-100">
                    {c.experiences.map((e: any) => (
                      <li key={e.id} className="flex gap-3 px-5 py-4">
                        <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <div>
                          <p className="text-sm font-medium text-marine-900">{e.poste}</p>
                          <p className="text-xs text-slate-500">{[e.entreprise, e.lieu, periode(e.debut, e.fin)].filter(Boolean).join(' · ')}</p>
                          {e.description && <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">{e.description}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-4 text-sm text-slate-500">Aucune expérience renseignée.</p>
                )}
              </Carte>
              <Carte titre="Formations" pad={false}>
                {c.formations.length ? (
                  <ul className="divide-y divide-slate-100">
                    {c.formations.map((f: any) => (
                      <li key={f.id} className="flex gap-3 px-5 py-4">
                        <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <div>
                          <p className="text-sm font-medium text-marine-900">{f.diplome}</p>
                          <p className="text-xs text-slate-500">{[f.etablissement, periode(f.debut, f.fin)].filter(Boolean).join(' · ')}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-4 text-sm text-slate-500">Aucune formation renseignée.</p>
                )}
              </Carte>
            </div>
          )}

          {onglet === 'cv' &&
            (ca.cv_fichier_id || c.cv ? (
              <Carte
                titre="CV"
                pad={false}
                actions={
                  <a href={`/api/fichiers/${ca.cv_fichier_id || c.cv.id}?telecharger=1`} className="lien inline-flex items-center gap-1 text-sm">
                    <Download className="h-4 w-4" /> Télécharger
                  </a>
                }
              >
                <iframe title="CV" src={`/api/fichiers/${ca.cv_fichier_id || c.cv.id}`} className="h-[75vh] w-full rounded-b-lg bg-slate-100" />
              </Carte>
            ) : (
              <Carte>
                <p className="text-sm text-slate-500">Aucun CV.</p>
              </Carte>
            ))}

          {onglet === 'tests' && (
            <Carte titre="Tests" pad={false} actions={!lecteur && !retiree && <Bouton taille="sm" variante="secondaire" onClick={() => setFen('test')} icone={<ClipboardCheck className="h-3.5 w-3.5" />}>Demander un test</Bouton>}>
              {data.tests.length ? (
                <ul className="divide-y divide-slate-100">
                  {data.tests.map((t: any) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-marine-900">{t.titre}</p>
                        <p className="text-xs text-slate-500">
                          Demandé le {dateCourte(t.cree_le)}
                          {t.date_limite && t.statut === 'a_faire' ? ` · avant le ${dateCourte(t.date_limite)}` : ''}
                        </p>
                      </div>
                      {t.statut === 'annule' ? (
                        <Badge>Annulé</Badge>
                      ) : t.passage_statut === 'a_corriger' ? (
                        <Badge ton="orange">À corriger</Badge>
                      ) : t.pourcentage !== null && t.pourcentage !== undefined ? (
                        <Badge ton={t.reussi ? 'vert' : 'rouge'}>
                          {t.pourcentage} % (seuil {t.seuil} %)
                        </Badge>
                      ) : (
                        <Badge ton="orange">En attente</Badge>
                      )}
                      {t.passage_id && (
                        <Link to={`/recruteur/studio/passages/${t.passage_id}`} className="lien text-sm">
                          Copie
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-4 text-sm text-slate-500">Aucun test demandé.</p>
              )}
            </Carte>
          )}

          {onglet === 'entretiens' && (
            <Carte titre="Entretiens" pad={false} actions={!lecteur && !retiree && <Bouton taille="sm" variante="secondaire" onClick={() => setFen('entretien')} icone={<CalendarPlus className="h-3.5 w-3.5" />}>Planifier</Bouton>}>
              {data.entretiens.length ? (
                <ul className="divide-y divide-slate-100">
                  {data.entretiens.map((e: any) => (
                    <li key={e.id} className="px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="flex-1 text-sm font-medium text-marine-900 first-letter:uppercase">{dateLongue(e.debut)}</p>
                        <Badge ton={STATUT_ENTRETIEN[e.statut]?.[1]}>{STATUT_ENTRETIEN[e.statut]?.[0]}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {TYPES_ENTRETIEN[e.type]} · {e.duree_minutes} min{e.lieu ? ` · ${e.lieu}` : ''}
                      </p>
                      {e.message_candidat && <p className="mt-1 text-xs italic text-slate-600">« {e.message_candidat} »</p>}
                      {!lecteur && ['planifie', 'confirme'].includes(e.statut) && (
                        <div className="mt-2 flex gap-2">
                          <Bouton taille="sm" variante="secondaire" onClick={() => setFen('evaluation')}>
                            Évaluer
                          </Bouton>
                          <Bouton taille="sm" variante="discret" chargement={en === 'annuler' + e.id} onClick={() => action('annuler' + e.id, () => api.put(`/api/recruteur/entretiens/${e.id}`, { statut: 'annule' }), 'Entretien annulé, le candidat est prévenu.')}>
                            Annuler
                          </Bouton>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-4 text-sm text-slate-500">Aucun entretien.</p>
              )}
            </Carte>
          )}

          {onglet === 'evaluations' && (
            <Carte titre="Évaluations de l’équipe" pad={false} actions={<Bouton taille="sm" variante="secondaire" onClick={() => setFen('evaluation')} icone={<Star className="h-3.5 w-3.5" />}>Évaluer</Bouton>}>
              {data.evaluations.length ? (
                <ul className="divide-y divide-slate-100">
                  {data.evaluations.map((e: any) => (
                    <li key={e.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="flex-1 text-sm font-medium text-marine-900">{e.evaluateur}</p>
                        <Badge ton={e.recommandation === 'fort_oui' || e.recommandation === 'oui' ? 'vert' : e.recommandation === 'reserve' ? 'orange' : 'rouge'}>{RECOMMANDATIONS[e.recommandation]}</Badge>
                        <span className="text-sm font-semibold tabular-nums">{e.note_globale}/5</span>
                      </div>
                      <div className="mt-2 grid gap-1 sm:grid-cols-2">
                        {e.criteres.map((k: any) => (
                          <div key={k.nom} className="flex items-center justify-between text-xs text-slate-600">
                            {k.nom} <Etoiles valeur={k.note} />
                          </div>
                        ))}
                      </div>
                      {e.commentaire && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{e.commentaire}</p>}
                      <p className="mt-1 text-xs text-slate-400">{dateHeure(e.cree_le)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-4 text-sm text-slate-500">Aucune évaluation. Chaque membre de l’équipe peut noter le candidat avec la même grille.</p>
              )}
            </Carte>
          )}

          {onglet === 'historique' && (
            <Carte titre="Historique">
              <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                {data.evenements.map((ev: any, i: number) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-marine-500" />
                    <p className="text-sm text-slate-800">{ev.detail}</p>
                    <p className="text-xs text-slate-400">
                      {dateHeure(ev.cree_le)}
                      {ev.auteur ? ` · ${ev.auteur}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            </Carte>
          )}
        </div>

        <aside className="space-y-4">
          <Carte titre="Score d’adéquation">
            <div className="flex items-center gap-4">
              <Score valeur={score.total} />
              <p className="text-xs text-slate-500">Calculé à partir des compétences, des tests, du profil et de l’expérience.</p>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              {(
                [
                  ['Compétences', score.competences, 40],
                  ['Tests', score.tests, 35],
                  ['Profil', score.profil, 15],
                  ['Expérience', score.experience, 10],
                ] as const
              ).map(([l, v, m]) => (
                <div key={l}>
                  <div className="flex justify-between text-xs">
                    <dt className="text-slate-600">{l}</dt>
                    <dd className="tabular-nums text-slate-900">
                      {v} / {m}
                    </dd>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-marine-600" style={{ width: `${(100 * v) / m}%` }} />
                  </div>
                </div>
              ))}
            </dl>
          </Carte>
          <Carte titre="Coordonnées">
            <div className="space-y-2">
              {ligne(<Mail className="h-4 w-4" />, <a href={`mailto:${c.email}`} className="lien">{c.email}</a>)}
              {ligne(<Phone className="h-4 w-4" />, c.telephone && <a href={`tel:${c.telephone}`} className="lien">{c.telephone}</a>)}
              {ligne(<MapPin className="h-4 w-4" />, lieu(p.ville, p.pays))}
              {ligne(<Briefcase className="h-4 w-4" />, p.experience_annees !== null && p.experience_annees !== undefined ? `${p.experience_annees} an(s) d’expérience` : null)}
              {ligne(<GraduationCap className="h-4 w-4" />, NIVEAUX_ETUDES[p.niveau_etudes])}
              {ligne(<CalendarPlus className="h-4 w-4" />, DISPONIBILITES[p.disponibilite])}
              {ligne(<FileText className="h-4 w-4" />, p.pretentions ? `Prétentions : ${formatSalaire(p.pretentions, null, p.devise)}` : null)}
              {p.linkedin && ligne(<Send className="h-4 w-4" />, <a href={p.linkedin} target="_blank" rel="noreferrer noopener" className="lien">LinkedIn</a>)}
            </div>
          </Carte>
          <Carte titre="Notes internes" sousTitre="Visibles par votre équipe uniquement.">
            <Zone className="min-h-[72px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ajouter une note…" maxLength={4000} />
            <Bouton taille="sm" className="mt-2" disabled={!note.trim()} chargement={en === 'note'} onClick={ajouterNote}>
              Ajouter
            </Bouton>
            {data.notes.length > 0 && (
              <ul className="mt-4 space-y-3">
                {data.notes.map((n: any) => (
                  <li key={n.id} className="rounded-md bg-amber-50/60 p-3 ring-1 ring-inset ring-amber-100">
                    <p className="whitespace-pre-line text-sm text-slate-800">{n.texte}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {n.auteur} · {ilYa(n.cree_le)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Carte>
          {data.viviers.length > 0 && !lecteur && (
            <Carte titre="Viviers de talents">
              <div className="space-y-1.5">
                {data.viviers.map((v: any) => (
                  <label key={v.id} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={Boolean(v.membre)} disabled={en === 'vivier' + v.id} onChange={() => vivier(v.id, Boolean(v.membre))} /> {v.nom}
                  </label>
                ))}
              </div>
            </Carte>
          )}
        </aside>
      </div>

      {fen === 'etape' && <FenetreEtape actuelle={ca.etape} fermer={() => setFen(null)} valider={(etapeCible, message) => action('etape', () => api.post(`/api/recruteur/candidatures/${id}/etape`, { etape: etapeCible, message }), 'Étape mise à jour, le candidat est prévenu.')} chargement={en === 'etape'} />}
      {fen === 'test' && <FenetreTest fermer={() => setFen(null)} valider={(testId, dateLimite) => action('test', () => api.post(`/api/recruteur/candidatures/${id}/tests`, { testId, dateLimite }), 'Test envoyé au candidat.')} chargement={en === 'test'} />}
      {fen === 'entretien' && <FenetreEntretien offre={offre.titre} fermer={() => setFen(null)} valider={(corps) => action('entretien', () => api.post('/api/recruteur/entretiens', { ...corps, candidatureId: id }), 'Entretien planifié, le candidat est invité.')} chargement={en === 'entretien'} />}
      {fen === 'evaluation' && (
        <FenetreEvaluation
          entretiens={data.entretiens.filter((e: any) => e.statut !== 'annule')}
          fermer={() => setFen(null)}
          valider={(corps) => action('evaluation', () => api.post(`/api/recruteur/candidatures/${id}/evaluations`, corps), 'Évaluation enregistrée.')}
          chargement={en === 'evaluation'}
        />
      )}
    </div>
  )
}

const MODELES: Record<string, string> = {
  preselection: 'Bonjour,\n\nVotre candidature a retenu notre attention. Nous l’étudions en détail et reviendrons vers vous très prochainement.\n\nCordialement',
  refusee: 'Bonjour,\n\nNous vous remercions de l’intérêt porté à notre entreprise. Après étude attentive, nous ne donnons pas suite à votre candidature pour ce poste. Nous vous souhaitons pleine réussite dans vos recherches.\n\nCordialement',
  offre: 'Bonjour,\n\nNous avons le plaisir de vous informer que nous souhaitons vous faire une proposition pour ce poste. Nous vous contacterons pour en préciser les conditions.\n\nCordialement',
  embauche: 'Bonjour,\n\nFélicitations ! Nous sommes heureux de vous accueillir dans notre équipe. Nous vous contacterons pour les prochaines étapes.\n\nCordialement',
}

function FenetreEtape({ actuelle, fermer, valider, chargement }: { actuelle: string; fermer: () => void; valider: (e: string, m: string) => void; chargement: boolean }) {
  const [e, setE] = useState(actuelle === 'nouvelle' ? 'preselection' : actuelle)
  const [m, setM] = useState(MODELES[e] ?? '')
  const [avecMessage, setAvecMessage] = useState(false)
  return (
    <Fenetre
      ouverte
      fermer={fermer}
      titre="Changer l’étape"
      pied={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton chargement={chargement} disabled={e === actuelle} onClick={() => valider(e, avecMessage ? m : '')} variante={e === 'refusee' ? 'danger' : 'principal'}>
            Valider
          </Bouton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {ETAPES.filter((x) => x.code !== 'retiree').map((x) => (
            <button
              key={x.code}
              onClick={() => (setE(x.code), setM(MODELES[x.code] ?? ''), setAvecMessage(x.code === 'refusee'))}
              className={cx('rounded-md border px-3 py-2 text-left text-sm transition', e === x.code ? 'border-marine-600 bg-marine-50 text-marine-900 ring-1 ring-marine-600' : 'border-slate-200 hover:bg-slate-50', x.code === actuelle && 'opacity-60')}
            >
              {x.nom}
              {x.code === actuelle && <span className="block text-[11px] text-slate-500">étape actuelle</span>}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={avecMessage} onChange={(x) => setAvecMessage(x.target.checked)} /> Envoyer aussi un message au candidat
        </label>
        {avecMessage && <Zone className="min-h-[140px]" value={m} onChange={(x) => setM(x.target.value)} maxLength={2000} />}
        <p className="text-xs text-slate-500">Le candidat voit le nouveau statut dans son espace et reçoit une notification.</p>
      </div>
    </Fenetre>
  )
}

function FenetreTest({ fermer, valider, chargement }: { fermer: () => void; valider: (id: string, d: string) => void; chargement: boolean }) {
  const { data } = useDonnees<any[]>('/api/studio/tests')
  const [t, setT] = useState('')
  const [d, setD] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10))
  const publies = (data ?? []).filter((x) => x.statut === 'publie')
  return (
    <Fenetre
      ouverte
      fermer={fermer}
      titre="Demander un test"
      pied={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton chargement={chargement} disabled={!t} onClick={() => valider(t, d)}>
            Envoyer le test
          </Bouton>
        </>
      }
    >
      <div className="space-y-4">
        <Champ label="Test">
          <Selection value={t} onChange={(e) => setT(e.target.value)}>
            <option value="">Choisir un test…</option>
            {publies.map((x) => (
              <option key={x.id} value={x.id}>
                {x.titre} ({x.duree_minutes} min){x.proprietaire ? '' : ' · bibliothèque'}
              </option>
            ))}
          </Selection>
        </Champ>
        <Champ label="À faire avant le">
          <Entree type="date" value={d} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setD(e.target.value)} />
        </Champ>
      </div>
    </Fenetre>
  )
}

function FenetreEntretien({ offre, fermer, valider, chargement }: { offre: string; fermer: () => void; valider: (c: any) => void; chargement: boolean }) {
  const { data } = useDonnees('/api/recruteur/entreprise')
  const demain = new Date(Date.now() + 86400000)
  demain.setHours(10, 0, 0, 0)
  const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const [f, setF] = useState({ titre: `Entretien : ${offre}`, type: 'visio', debut: local(demain), duree: 45, lieu: '', lien: '', participants: [] as string[] })
  return (
    <Fenetre
      ouverte
      large
      fermer={fermer}
      titre="Planifier un entretien"
      pied={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton chargement={chargement} onClick={() => valider({ ...f, debut: new Date(f.debut).toISOString() })}>
            Envoyer l’invitation
          </Bouton>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label="Titre" className="sm:col-span-2">
          <Entree value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} maxLength={120} />
        </Champ>
        <Champ label="Date et heure">
          <Entree type="datetime-local" value={f.debut} onChange={(e) => setF({ ...f, debut: e.target.value })} />
        </Champ>
        <Champ label="Durée (minutes)">
          <Entree type="number" min={10} max={480} step={5} value={f.duree} onChange={(e) => setF({ ...f, duree: Number(e.target.value) })} />
        </Champ>
        <Champ label="Format">
          <Selection value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            {Object.entries(TYPES_ENTRETIEN).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Selection>
        </Champ>
        {f.type === 'visio' ? (
          <Champ label="Lien de la visioconférence">
            <Entree value={f.lien} onChange={(e) => setF({ ...f, lien: e.target.value })} placeholder="https://meet.google.com/…" />
          </Champ>
        ) : (
          <Champ label={f.type === 'telephone' ? 'Numéro ou précision' : 'Adresse'}>
            <Entree value={f.lieu} onChange={(e) => setF({ ...f, lieu: e.target.value })} />
          </Champ>
        )}
        {data?.membres?.length > 1 && (
          <div className="sm:col-span-2">
            <p className="etiquette">Participants de l’équipe</p>
            <div className="flex flex-wrap gap-3">
              {data.membres.map((m: any) => (
                <label key={m.id} className="flex items-center gap-1.5 text-sm text-slate-700">
                  <input type="checkbox" checked={f.participants.includes(m.id)} onChange={() => setF({ ...f, participants: f.participants.includes(m.id) ? f.participants.filter((x) => x !== m.id) : [...f.participants, m.id] })} /> {m.nom}
                </label>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-slate-500 sm:col-span-2">Heure de votre appareil. Le candidat reçoit une notification et confirme sa présence depuis son espace.</p>
      </div>
    </Fenetre>
  )
}

function FenetreEvaluation({ entretiens, fermer, valider, chargement }: { entretiens: any[]; fermer: () => void; valider: (c: any) => void; chargement: boolean }) {
  const [criteres, setCriteres] = useState(CRITERES_ENTRETIEN.map((nom) => ({ nom, note: 0 })))
  const [reco, setReco] = useState('oui')
  const [com, setCom] = useState('')
  const [ent, setEnt] = useState(entretiens[0]?.id ?? '')
  const notes = criteres.filter((c) => c.note)
  return (
    <Fenetre
      ouverte
      fermer={fermer}
      titre="Évaluer le candidat"
      pied={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton chargement={chargement} disabled={!notes.length} onClick={() => valider({ criteres: notes, recommandation: reco, commentaire: com, entretienId: ent || undefined })}>
            Enregistrer
          </Bouton>
        </>
      }
    >
      <div className="space-y-4">
        {entretiens.length > 0 && (
          <Champ label="Entretien concerné">
            <Selection value={ent} onChange={(e) => setEnt(e.target.value)}>
              <option value="">Aucun (évaluation générale)</option>
              {entretiens.map((e) => (
                <option key={e.id} value={e.id}>
                  {dateHeure(e.debut)}
                </option>
              ))}
            </Selection>
          </Champ>
        )}
        <div className="space-y-2">
          {criteres.map((c, i) => (
            <div key={c.nom} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-700">{c.nom}</span>
              <Etoiles valeur={c.note} changer={(n) => setCriteres(criteres.map((x, j) => (j === i ? { ...x, note: n } : x)))} />
            </div>
          ))}
        </div>
        <Champ label="Recommandation">
          <Selection value={reco} onChange={(e) => setReco(e.target.value)}>
            {Object.entries(RECOMMANDATIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Selection>
        </Champ>
        <Champ label="Commentaire">
          <Zone value={com} onChange={(e) => setCom(e.target.value)} maxLength={4000} placeholder="Points forts, points de vigilance…" />
        </Champ>
      </div>
    </Fenetre>
  )
}
