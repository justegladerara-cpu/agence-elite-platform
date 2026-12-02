// Administration → missions de recrutement (demandes des entreprises), répertoire des entreprises,
// partage des dossiers dans l'espace d'une entreprise et retours reçus.
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BadgeCheck, Building2, ClipboardList, ExternalLink, MessageSquare, Pencil, Plus, RefreshCw, Search, Share2 } from 'lucide-react'
import { DECISIONS_RETOUR, HONORAIRES_STATUTS, PRESTATIONS, RELATIONS_ENTREPRISE, STATUTS_DEMANDE, URGENCES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Barre, Bascule, Bouton, Carte, Champ, EnTete, Entree, Erreur, Fenetre, Onglets, PageChargement, Pagination, Selection, Stat, Vide, Zone } from '../../composants/ui'
import { dateCourte, dateHeure, ilYa } from '../../format'
import { useSession } from '../../session'
import { AnalyseDemande, TON_DECISION, TON_DEMANDE } from '../recruteur/Sourcing'

const fcfa = (v?: number | null) => (v == null ? '—' : `${Number(v).toLocaleString('fr-FR')} FCFA`)

// ---------- Missions ----------
export function DemandesAdmin() {
  const [statut, setStatut] = useState('')
  const { data, erreur, recharger } = useDonnees<any>(`/api/admin/demandes${statut ? `?statut=${statut}` : ''}`, [statut])
  const compte = (s: string) => data?.stats.find((x: any) => x.statut === s)?.n ?? 0
  return (
    <div className="space-y-6">
      <EnTete titre="Missions de recrutement" description="Demandes des entreprises : analyse, sourcing, présentation des profils, honoraires et suivi jusqu’au recrutement." />
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="À valider par l’entreprise" valeur={compte('analysee') + compte('soumise')} />
          <Stat label="En cours" valeur={compte('validee') + compte('en_cours')} />
          <Stat label="Profils présentés" valeur={compte('presentee')} />
          <Stat label="Pourvues" valeur={compte('pourvue')} />
        </div>
      )}
      <Selection value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Statut" className="w-full sm:w-64">
        <option value="">Tous les statuts</option>
        {Object.entries(STATUTS_DEMANDE).map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </Selection>
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : !data.items.length ? (
        <Carte>
          <Vide titre="Aucune demande" texte="Les entreprises inscrites font leurs demandes depuis leur espace (menu « Demandes de recrutement »)." icone={<ClipboardList className="h-6 w-6" />} />
        </Carte>
      ) : (
        <Carte pad={false}>
          <div>
            <table className="tableau">
              <thead>
                <tr>
                  <th>Demande</th>
                  <th>Entreprise</th>
                  <th>Statut</th>
                  <th>Honoraires</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((d: any) => (
                  <tr key={d.id}>
                    <td>
                      <Link to={`/admin/demandes/${d.id}`} className="font-medium text-marine-900 hover:underline">
                        {d.titre}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {d.numero_mission ? `${d.numero_mission} · ` : ''}{d.reference} · {PRESTATIONS[d.prestation]} · {d.nb_postes} poste(s) · {ilYa(d.cree_le)}
                      </div>
                      {d.urgence !== 'normale' && (
                        <Badge className="mt-1" ton={d.urgence === 'critique' ? 'rouge' : d.urgence === 'haute' ? 'orange' : 'gris'}>
                          Urgence {URGENCES[d.urgence].toLowerCase()}
                        </Badge>
                      )}
                    </td>
                    <td data-label="Entreprise">{d.entreprise_nom}</td>
                    <td data-label="Statut">
                      <Badge ton={TON_DEMANDE[d.statut]}>{STATUTS_DEMANDE[d.statut]}</Badge>
                      <div className="mt-1 text-xs text-slate-500">{d.responsable_nom ?? 'Non attribuée'}</div>
                    </td>
                    <td data-label="Honoraires" className="whitespace-nowrap text-xs">
                      {fcfa(d.honoraires)}
                      <div className="text-slate-500">{HONORAIRES_STATUTS[d.honoraires_statut]}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Carte>
      )}
    </div>
  )
}

export function DemandeAdmin() {
  const { id } = useParams()
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees<any>(`/api/admin/demandes/${id}`, [id])
  const [f, setF] = useState<any>(null)
  const [note, setNote] = useState('')
  const [visible, setVisible] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const d = data.demande
  const v = f ?? { statut: d.statut, responsable_id: d.responsable_id ?? '', honoraires: d.honoraires ?? '', honoraires_statut: d.honoraires_statut, notes_internes: d.notes_internes ?? '' }
  const act = async (fn: () => Promise<any>, ok: string) => {
    setEnvoi(true)
    try {
      await fn()
      toast(ok)
      setF(null)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <div className="space-y-6">
      <EnTete
        titre={d.titre}
        description={`${d.numero_mission ? `Mission ${d.numero_mission} · ` : ''}${d.reference} · ${d.entreprise_nom} · ${PRESTATIONS[d.prestation]} · ${d.nb_postes} poste(s)${d.ville ? ` · ${d.ville}` : ''}`}
        retour={{ to: '/admin/demandes', label: 'Missions' }}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge ton={TON_DEMANDE[d.statut]}>{STATUTS_DEMANDE[d.statut]}</Badge>
            <Link to="/admin/match" className="lien text-sm">
              Chercher dans le Talent Pool
            </Link>
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Carte titre="Analyse automatique" actions={<Bouton taille="sm" variante="secondaire" chargement={envoi} icone={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => act(() => api.post(`/api/admin/demandes/${d.id}/analyse`), 'Analyse actualisée.')}>Actualiser</Bouton>}>
            <AnalyseDemande a={d.analyse} />
          </Carte>
          <Carte titre="Besoin exprimé">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['Description', d.description],
                ['Missions', d.missions],
                ['Profil', d.profil],
                ['Formation', d.formation],
                ['Expérience minimale', d.experience_min != null ? `${d.experience_min} an(s)` : null],
                ['Langues', d.langues?.join(', ')],
                ['Contrat', d.contrat],
                ['Budget', d.budget],
                ['Avantages', d.avantages],
                ['Prise de poste', d.date_souhaitee ? dateCourte(d.date_souhaitee) : null],
                ['Urgence', URGENCES[d.urgence]],
              ]
                .filter(([, x]) => x)
                .map(([l, x]) => (
                  <div key={l as string} className={String(x).length > 80 ? 'sm:col-span-2' : ''}>
                    <dt className="text-xs text-slate-500">{l}</dt>
                    <dd className="whitespace-pre-line">{x}</dd>
                  </div>
                ))}
            </dl>
          </Carte>
          <Carte titre="Dossiers de candidats" pad={false} actions={<Link to="/admin/dossiers" className="lien text-sm">Créer depuis Elite Match</Link>}>
            {data.dossiers.length ? (
              <ul className="divide-y divide-slate-100">
                {data.dossiers.map((x: any) => (
                  <li key={x.id}>
                    <Link to={`/admin/dossiers/${x.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm hover:bg-slate-50">
                      <span className="font-medium text-marine-900">{x.titre}</span>
                      <span className="text-xs text-slate-500">
                        {x.candidats} profil(s) · {x.statut === 'transmis' ? `partagé le ${dateCourte(x.transmis_le)}` : x.statut} · {x.retours} retour(s)
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-sm text-slate-500">Aucun dossier lié. Créez un dossier depuis Elite Match ou le Talent Pool, puis partagez-le avec l’entreprise en le liant à cette demande.</p>
            )}
          </Carte>
          <Carte titre="Historique">
            <ol className="space-y-3">
              {data.historique.map((h: any, i: number) => (
                <li key={i} className="border-l-2 border-marine-100 pl-3 text-sm">
                  <p className="text-slate-700">
                    {h.detail}
                    {!h.visible_entreprise && <Badge className="ml-2">interne</Badge>}
                  </p>
                  <p className="text-xs text-slate-400">
                    {dateHeure(h.cree_le)}
                    {h.acteur ? ` · ${h.acteur}` : ''}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <Zone rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={3000} placeholder="Note interne ou message à l’entreprise…" aria-label="Note" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Bascule actif={visible} changer={setVisible} label="Visible par l’entreprise (notifiée)" />
                <Bouton taille="sm" disabled={!note.trim()} chargement={envoi} icone={<MessageSquare className="h-3.5 w-3.5" />} onClick={() => act(() => api.post(`/api/admin/demandes/${d.id}/note`, { texte: note, visible }).then(() => setNote('')), visible ? 'Message envoyé à l’entreprise.' : 'Note ajoutée.')}>
                  Ajouter
                </Bouton>
              </div>
            </div>
          </Carte>
        </div>
        <aside className="space-y-4">
          <Carte titre="Pilotage de la mission">
            <div className="space-y-3">
              <Champ label="Statut">
                <Selection value={v.statut} onChange={(e) => setF({ ...v, statut: e.target.value })}>
                  {Object.entries(STATUTS_DEMANDE).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Chargé de recrutement">
                <Selection value={v.responsable_id} onChange={(e) => setF({ ...v, responsable_id: e.target.value })}>
                  <option value="">Non attribué</option>
                  {data.equipe.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.nom}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Honoraires (FCFA)">
                <Entree type="number" min={0} value={v.honoraires} onChange={(e) => setF({ ...v, honoraires: e.target.value })} />
              </Champ>
              <Champ label="Facturation">
                <Selection value={v.honoraires_statut} onChange={(e) => setF({ ...v, honoraires_statut: e.target.value })}>
                  {Object.entries(HONORAIRES_STATUTS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Notes internes">
                <Zone rows={4} value={v.notes_internes} onChange={(e) => setF({ ...v, notes_internes: e.target.value })} maxLength={6000} />
              </Champ>
              <Bouton className="w-full" disabled={!f} chargement={envoi} onClick={() => act(() => api.put(`/api/admin/demandes/${d.id}`, v), 'Mission mise à jour.')}>
                Enregistrer
              </Bouton>
              <p className="text-xs text-slate-500">Un changement de statut est inscrit dans l’historique et notifié à l’entreprise.</p>
            </div>
          </Carte>
          <Carte titre="Contacts de l’entreprise">
            <ul className="space-y-2 text-sm">
              {data.membres.map((m: any, i: number) => (
                <li key={i}>
                  <span className="font-medium">{m.nom}</span>
                  <div className="text-xs text-slate-500">
                    {m.email} · {m.role}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">Profils placés : {d.profils_places}</p>
          </Carte>
        </aside>
      </div>
    </div>
  )
}

// ---------- Partage d'un dossier dans l'espace d'une entreprise ----------
export function PartageDossier({ dossier, fait }: { dossier: any; fait: () => void }) {
  const { toast } = useSession()
  const [ouvert, setOuvert] = useState(false)
  const [entreprise, setEntreprise] = useState(dossier.entreprise_id ?? '')
  const [demande, setDemande] = useState(dossier.demande_id ?? '')
  const [envoi, setEnvoi] = useState(false)
  const ents = useDonnees<any[]>(ouvert ? '/api/admin/entreprises-inscrites' : null, [ouvert])
  const dem = useDonnees<any>(ouvert ? '/api/admin/demandes' : null, [ouvert])
  const retours = useDonnees<any[]>(dossier.entreprise_id ? `/api/admin/dossiers/${dossier.id}/retours` : null, [dossier.id, dossier.entreprise_id])
  const partager = async () => {
    setEnvoi(true)
    try {
      await api.post(`/api/admin/dossiers/${dossier.id}/partager`, { entreprise_id: entreprise, demande_id: demande || null })
      toast('Dossier partagé : l’entreprise est notifiée.')
      setOuvert(false)
      fait()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <>
      <Bouton variante="secondaire" onClick={() => setOuvert(true)} icone={<Share2 className="h-4 w-4" />}>
        Partager avec une entreprise
      </Bouton>
      {retours.data && retours.data.length > 0 && (
        <div className="mt-3 w-full rounded-md border border-slate-200 bg-white p-3 text-sm">
          <p className="mb-1 text-xs font-medium text-slate-500">Retours de l’entreprise</p>
          <ul className="space-y-1">
            {retours.data.map((r: any, i: number) => (
              <li key={i} className="text-xs">
                <Badge ton={TON_DECISION[r.decision]}>{DECISIONS_RETOUR[r.decision]}</Badge> {r.auteur} · {dateHeure(r.cree_le)} {r.commentaire ? `— ${r.commentaire}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Fenetre
        ouverte={ouvert}
        fermer={() => setOuvert(false)}
        titre="Partager dans l’espace d’une entreprise"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setOuvert(false)}>
              Annuler
            </Bouton>
            <Bouton disabled={!entreprise} chargement={envoi} onClick={partager}>
              Partager
            </Bouton>
          </>
        }
      >
        <div className="space-y-3">
          <Champ label="Entreprise inscrite" requis>
            <Selection value={entreprise} onChange={(e) => setEntreprise(e.target.value)}>
              <option value="">Choisir…</option>
              {ents.data?.map((e: any) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                </option>
              ))}
            </Selection>
          </Champ>
          <Champ label="Demande de recrutement liée">
            <Selection value={demande} onChange={(e) => setDemande(e.target.value)}>
              <option value="">Aucune</option>
              {dem.data?.items
                .filter((x: any) => x.entreprise_id === entreprise)
                .map((x: any) => (
                  <option key={x.id} value={x.id}>
                    {x.reference} · {x.titre}
                  </option>
                ))}
            </Selection>
          </Champ>
          <p className="text-xs leading-relaxed text-slate-500">L’entreprise voit les profils dans son espace, avec les rubriques choisies pour ce dossier{dossier.anonyme ? ', sans nom ni coordonnées (dossier anonyme)' : ''}. Seuls les candidats qui ont donné leur accord au Talent Pool sont présentés. Chaque présentation est enregistrée.</p>
        </div>
      </Fenetre>
    </>
  )
}

// ---------- Répertoire des entreprises ----------
export function RepertoireAdmin() {
  const { toast } = useSession()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [edition, setEdition] = useState<any>(null)
  const [ajout, setAjout] = useState<any>(null)
  const [envoi, setEnvoi] = useState(false)
  const filtre = sp.get('filtre') ?? ''
  const page = Number(sp.get('page') ?? 1) || 1
  const { data, erreur, recharger } = useDonnees<any>(`/api/admin/repertoire?${sp.toString()}`, [sp.toString()])
  const maj = (k: string, v: string) => {
    const n = new URLSearchParams(sp)
    v ? n.set(k, v) : n.delete(k)
    if (k !== 'page') n.delete('page')
    setSp(n)
  }
  const enregistrer = async () => {
    setEnvoi(true)
    try {
      await api.put(`/api/admin/repertoire/${edition.id}`, edition)
      toast('Fiche enregistrée.')
      setEdition(null)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  const ajouter = async () => {
    setEnvoi(true)
    try {
      await api.post('/api/admin/repertoire', ajout)
      toast('Entreprise ajoutée au répertoire.')
      setAjout(null)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  const st = data?.stats ?? {}
  return (
    <div className="space-y-6">
      <EnTete
        titre="Répertoire des entreprises"
        description="Construit automatiquement à partir des offres repérées (toutes les 30 minutes). Complétez les fiches avec des informations publiques vérifiées, puis marquez-les « vérifiées » : seules ces fiches affichent adresse et e-mail de recrutement."
        actions={
          <Bouton icone={<Plus className="h-4 w-4" />} onClick={() => setAjout({ nom: '', secteur: '', ville: '', site: '', relation: 'prospect' })}>
            Ajouter
          </Bouton>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat label="Entreprises" valeur={st.total ?? 0} />
        <Stat label="Recrutent" valeur={st.actives ?? 0} />
        <Stat label="Vérifiées" valeur={st.verifiees ?? 0} />
        <Stat label="À compléter" valeur={st.incompletes ?? 0} />
        <Stat label="Clientes / prospects" valeur={`${st.clientes ?? 0} / ${st.prospects ?? 0}`} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            maj('q', q.trim())
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Entree className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une entreprise" aria-label="Rechercher" />
        </form>
        <Selection value={sp.get('relation') ?? ''} onChange={(e) => maj('relation', e.target.value)} aria-label="Relation" className="sm:w-48">
          <option value="">Toutes les relations</option>
          {Object.entries(RELATIONS_ENTREPRISE).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </Selection>
      </div>
      <Onglets
        actif={filtre as any}
        changer={(x) => maj('filtre', x)}
        onglets={[
          { id: '', label: 'Toutes' },
          { id: 'actives', label: 'Recrutent' },
          { id: 'incompletes', label: 'À compléter' },
          { id: 'verifiees', label: 'Vérifiées' },
          { id: 'masquees', label: 'Masquées' },
        ]}
      />
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : !data.items.length ? (
        <Carte>
          <Vide titre="Aucune entreprise" texte="Le répertoire se remplit à chaque passage du robot à partir des offres repérées." icone={<Building2 className="h-6 w-6" />} />
        </Carte>
      ) : (
        <Carte pad={false}>
          <div>
            <table className="tableau">
              <thead>
                <tr>
                  <th>Entreprise</th>
                  <th>Offres</th>
                  <th>Villes</th>
                  <th>Complétude</th>
                  <th>Relation</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((r: any) => (
                  <tr key={r.id}>
                    <td>
                      <span className="flex items-center gap-1.5 font-medium">
                        {r.nom}
                        {r.statut === 'verifiee' && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
                        {r.statut === 'masquee' && <Badge>masquée</Badge>}
                      </span>
                      <div className="text-xs text-slate-500">{r.secteur ?? 'Secteur à compléter'}{r.sources.length ? ` · ${r.sources.join(', ')}` : ''}</div>
                    </td>
                    <td data-label="Offres" className="whitespace-nowrap text-xs">
                      {r.nb_offres_actives} en cours / {r.nb_offres}
                      <div className="text-slate-500">{r.derniere_offre_le ? ilYa(r.derniere_offre_le) : ''}</div>
                    </td>
                    <td data-label="Villes" className="text-xs">{r.villes.join(', ')}</td>
                    <td data-label="Complétude" className="sm:w-32">
                      <div className="w-28">
                        <Barre valeur={r.completude} ton={r.completude >= 60 ? 'vert' : 'orange'} />
                        <span className="text-xs text-slate-500">{r.completude} %</span>
                      </div>
                    </td>
                    <td data-label="Relation">
                      <Badge ton={r.relation === 'cliente' ? 'vert' : r.relation === 'aucune' ? 'gris' : 'bleu'}>{RELATIONS_ENTREPRISE[r.relation]}</Badge>
                    </td>
                    <td data-label="" className="whitespace-nowrap text-right">
                      {r.statut !== 'masquee' && (
                        <a href={`/repertoire/${r.slug}`} target="_blank" rel="noreferrer" className="lien mr-3 inline-flex text-xs" aria-label="Voir la fiche publique">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <Bouton taille="sm" variante="secondaire" icone={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEdition({ ...r })}>
                        Compléter
                      </Bouton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Carte>
      )}
      {data && data.pages > 1 && <Pagination page={page} pages={data.pages} changer={(p) => maj('page', String(p))} />}
      <Fenetre
        ouverte={Boolean(edition)}
        fermer={() => setEdition(null)}
        large
        titre={edition?.nom ?? ''}
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setEdition(null)}>
              Annuler
            </Bouton>
            <Bouton chargement={envoi} onClick={enregistrer}>
              Enregistrer
            </Bouton>
          </>
        }
      >
        {edition && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['nom', 'Raison sociale'],
                ['nom_commercial', 'Nom commercial'],
                ['secteur', 'Secteur'],
                ['ville', 'Ville principale'],
                ['site', 'Site officiel (https://…)'],
                ['page_carriere', 'Page carrière (https://…)'],
                ['adresse', 'Adresse publique'],
                ['email_recrutement', 'E-mail de recrutement publié'],
              ] as const
            ).map(([k, l]) => (
              <Champ key={k} label={l}>
                <Entree value={edition[k] ?? ''} onChange={(e) => setEdition({ ...edition, [k]: e.target.value })} />
              </Champ>
            ))}
            <Champ label="Présentation" className="sm:col-span-2">
              <Zone rows={3} value={edition.presentation ?? ''} onChange={(e) => setEdition({ ...edition, presentation: e.target.value })} maxLength={4000} />
            </Champ>
            <Champ label="Activités" className="sm:col-span-2">
              <Zone rows={2} value={edition.activites ?? ''} onChange={(e) => setEdition({ ...edition, activites: e.target.value })} maxLength={1500} />
            </Champ>
            <Champ label="Relation commerciale">
              <Selection value={edition.relation} onChange={(e) => setEdition({ ...edition, relation: e.target.value })}>
                {Object.entries(RELATIONS_ENTREPRISE).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Selection>
            </Champ>
            <Champ label="Statut de la fiche">
              <Selection value={edition.statut} onChange={(e) => setEdition({ ...edition, statut: e.target.value })}>
                <option value="detectee">Détectée (non vérifiée)</option>
                <option value="verifiee">Vérifiée par l’équipe</option>
                <option value="masquee">Masquée du public</option>
              </Selection>
            </Champ>
            <p className="text-xs leading-relaxed text-slate-500 sm:col-span-2">N’indiquez que des informations publiques et vérifiées (site officiel, annonce, registre). N’inventez ni adresse, ni contact, ni logo. Les coordonnées ne s’affichent au public que sur une fiche « vérifiée ».</p>
          </div>
        )}
      </Fenetre>
      <Fenetre
        ouverte={Boolean(ajout)}
        fermer={() => setAjout(null)}
        titre="Ajouter une entreprise"
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setAjout(null)}>
              Annuler
            </Bouton>
            <Bouton disabled={!ajout?.nom?.trim()} chargement={envoi} onClick={ajouter}>
              Ajouter
            </Bouton>
          </>
        }
      >
        {ajout && (
          <div className="space-y-3">
            {(
              [
                ['nom', 'Raison sociale'],
                ['secteur', 'Secteur'],
                ['ville', 'Ville'],
                ['site', 'Site officiel (https://…)'],
              ] as const
            ).map(([k, l]) => (
              <Champ key={k} label={l} requis={k === 'nom'}>
                <Entree value={ajout[k]} onChange={(e) => setAjout({ ...ajout, [k]: e.target.value })} />
              </Champ>
            ))}
            <Champ label="Relation">
              <Selection value={ajout.relation} onChange={(e) => setAjout({ ...ajout, relation: e.target.value })}>
                {Object.entries(RELATIONS_ENTREPRISE).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Selection>
            </Champ>
          </div>
        )}
      </Fenetre>
    </div>
  )
}
