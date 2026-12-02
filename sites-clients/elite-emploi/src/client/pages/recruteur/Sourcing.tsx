// Espace entreprise : demandes de recrutement à Agence Elite (formulaire structuré, analyse automatique, validation,
// suivi) et profils présentés par Elite Emploi, avec les retours de l'entreprise sur chaque profil.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, ClipboardList, FileText, FolderOpen, Plus, Sparkles, UserRound } from 'lucide-react'
import { DECISIONS_RETOUR, PRESTATIONS, STATUTS_DEMANDE, URGENCES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Champ, Confirmation, EnTete, Entree, Erreur, Etiquettes, Fenetre, LienBouton, PageChargement, Selection, Vide, Zone } from '../../composants/ui'
import { dateCourte, dateHeure } from '../../format'
import { useSession } from '../../session'

export const TON_DEMANDE: Record<string, string> = { soumise: 'gris', analysee: 'orange', validee: 'bleu', en_cours: 'bleu', presentee: 'violet', pourvue: 'vert', suspendue: 'gris', annulee: 'rouge' }
export const TON_DECISION: Record<string, string> = { retenu: 'vert', entretien: 'bleu', informations: 'orange', refuse: 'rouge', recrute: 'vert', commentaire: 'gris' }

export function DemandesRecruteur() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/recruteur/demandes')
  return (
    <div>
      <EnTete
        titre="Demandes de recrutement"
        description="Confiez un recrutement, une mission d’intérim, une mise à disposition ou un sourcing à Agence Elite. Chaque demande est analysée automatiquement, puis suivie par un chargé de recrutement."
        actions={
          <LienBouton to="/recruteur/demandes/nouvelle" icone={<Plus className="h-4 w-4" />}>
            Nouvelle demande
          </LienBouton>
        }
      />
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : !data.length ? (
        <div className="carte">
          <Vide titre="Aucune demande pour le moment" texte="Décrivez votre besoin : nous analysons le poste, cherchons dans notre vivier et vous présentons des profils." icone={<ClipboardList className="h-6 w-6" />} action={<LienBouton to="/recruteur/demandes/nouvelle">Faire une demande</LienBouton>} />
        </div>
      ) : (
        <div className="carte">
          <table className="tableau">
            <thead>
              <tr>
                <th>Poste</th>
                <th>Référence</th>
                <th>Prestation</th>
                <th>Statut</th>
                <th>Mise à jour</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link to={`/recruteur/demandes/${d.id}`} className="font-medium text-marine-900 hover:underline">
                      {d.titre}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {d.nb_postes} poste{d.nb_postes > 1 ? 's' : ''}
                      {d.ville ? ` · ${d.ville}` : ''}
                    </div>
                  </td>
                  <td data-label="Référence" className="text-xs text-slate-500">
                    {d.reference}
                  </td>
                  <td data-label="Prestation" className="text-xs">
                    {PRESTATIONS[d.prestation]}
                  </td>
                  <td data-label="Statut">
                    <Badge ton={TON_DEMANDE[d.statut]}>{STATUTS_DEMANDE[d.statut]}</Badge>
                  </td>
                  <td data-label="Mise à jour" className="text-xs text-slate-500">
                    {dateCourte(d.maj_le)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const VIDE = { titre: '', nb_postes: 1, prestation: 'recrutement', contrat: '', description: '', missions: '', profil: '', competences_obligatoires: [] as string[], competences_souhaitees: [] as string[], formation: '', experience_min: '', langues: [] as string[], ville: '', pays: 'CG', budget: '', avantages: '', date_souhaitee: '', urgence: 'normale' }

export function FormulaireDemande() {
  const { id } = useParams()
  const nav = useNavigate()
  const { toast } = useSession()
  const existant = useDonnees<any>(id ? `/api/recruteur/demandes/${id}` : null, [id])
  const [f, setF] = useState<any>(null)
  const [envoi, setEnvoi] = useState(false)
  const v = f ?? (id ? existant.data && { ...VIDE, ...Object.fromEntries(Object.entries(existant.data.demande).map(([k, x]) => [k, x ?? ''])) } : VIDE)
  if (id && !v) return <PageChargement />
  const set = (k: string, x: unknown) => setF({ ...v, [k]: x })
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      const corps = { ...v, experience_min: v.experience_min === '' ? null : Number(v.experience_min) }
      if (id) {
        await api.put(`/api/recruteur/demandes/${id}`, corps)
        toast('Demande mise à jour, analyse recalculée.')
        nav(`/recruteur/demandes/${id}`)
      } else {
        const r = await api.post('/api/recruteur/demandes', corps)
        toast(`Demande ${r.reference} envoyée.`)
        nav(`/recruteur/demandes/${r.id}`)
      }
    } catch (err) {
      toast((err as Error).message, 'erreur')
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <form onSubmit={envoyer} className="space-y-6">
      <EnTete titre={id ? 'Modifier la demande' : 'Nouvelle demande de recrutement'} description="Plus la demande est précise, plus l’analyse et la présélection sont justes. Les champs marqués d’un astérisque sont obligatoires." retour={{ to: id ? `/recruteur/demandes/${id}` : '/recruteur/demandes', label: 'Retour' }} />
      <Carte titre="Le besoin">
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Intitulé du poste" requis className="sm:col-span-2">
            <Entree value={v.titre} onChange={(e) => set('titre', e.target.value)} required minLength={3} maxLength={160} placeholder="Ex. : Technicien de maintenance industrielle" />
          </Champ>
          <Champ label="Prestation souhaitée" requis>
            <Selection value={v.prestation} onChange={(e) => set('prestation', e.target.value)}>
              {Object.entries(PRESTATIONS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Selection>
          </Champ>
          <Champ label="Nombre de postes" requis>
            <Entree type="number" min={1} max={500} value={v.nb_postes} onChange={(e) => set('nb_postes', Number(e.target.value))} />
          </Champ>
          <Champ label="Type de contrat">
            <Entree value={v.contrat} onChange={(e) => set('contrat', e.target.value)} maxLength={40} placeholder="CDI, CDD 6 mois, mission…" />
          </Champ>
          <Champ label="Urgence">
            <Selection value={v.urgence} onChange={(e) => set('urgence', e.target.value)}>
              {Object.entries(URGENCES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Selection>
          </Champ>
          <Champ label="Ville">
            <Entree value={v.ville} onChange={(e) => set('ville', e.target.value)} maxLength={80} placeholder="Pointe-Noire, Brazzaville…" />
          </Champ>
          <Champ label="Prise de poste souhaitée">
            <Entree type="date" value={v.date_souhaitee} onChange={(e) => set('date_souhaitee', e.target.value)} />
          </Champ>
        </div>
      </Carte>
      <Carte titre="Le poste">
        <div className="space-y-4">
          <Champ label="Contexte et description">
            <Zone rows={4} value={v.description} onChange={(e) => set('description', e.target.value)} maxLength={8000} />
          </Champ>
          <Champ label="Missions principales" aide="Une mission par ligne.">
            <Zone rows={5} value={v.missions} onChange={(e) => set('missions', e.target.value)} maxLength={8000} />
          </Champ>
          <Champ label="Profil recherché">
            <Zone rows={4} value={v.profil} onChange={(e) => set('profil', e.target.value)} maxLength={6000} />
          </Champ>
        </div>
      </Carte>
      <Carte titre="Critères">
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Compétences obligatoires" className="sm:col-span-2">
            <Etiquettes valeurs={v.competences_obligatoires} changer={(x) => set('competences_obligatoires', x)} />
          </Champ>
          <Champ label="Compétences souhaitées" className="sm:col-span-2">
            <Etiquettes valeurs={v.competences_souhaitees} changer={(x) => set('competences_souhaitees', x)} />
          </Champ>
          <Champ label="Formation">
            <Entree value={v.formation} onChange={(e) => set('formation', e.target.value)} maxLength={300} placeholder="BTS maintenance, Licence…" />
          </Champ>
          <Champ label="Expérience minimale (années)">
            <Entree type="number" min={0} max={40} value={v.experience_min} onChange={(e) => set('experience_min', e.target.value)} />
          </Champ>
          <Champ label="Langues" className="sm:col-span-2">
            <Etiquettes valeurs={v.langues} changer={(x) => set('langues', x)} libelle="Ajouter une langue" max={10} />
          </Champ>
        </div>
      </Carte>
      <Carte titre="Conditions">
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Budget ou salaire envisagé">
            <Entree value={v.budget} onChange={(e) => set('budget', e.target.value)} maxLength={160} placeholder="Ex. : 450 000 à 600 000 FCFA brut / mois" />
          </Champ>
          <Champ label="Avantages">
            <Entree value={v.avantages} onChange={(e) => set('avantages', e.target.value)} maxLength={2000} placeholder="Transport, logement, prime…" />
          </Champ>
        </div>
      </Carte>
      <div className="flex justify-end gap-2">
        <Bouton type="submit" taille="lg" chargement={envoi} icone={<Sparkles className="h-4 w-4" />}>
          {id ? 'Enregistrer et relancer l’analyse' : 'Envoyer et analyser la demande'}
        </Bouton>
      </div>
    </form>
  )
}

export function AnalyseDemande({ a }: { a: any }) {
  if (!a?.resume) return <p className="text-sm text-slate-500">Analyse en attente.</p>
  return (
    <div className="space-y-4 text-sm">
      <p className="leading-relaxed text-slate-700">{a.resume}</p>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-md bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">Métier identifié</dt>
          <dd className="font-medium">{a.metier ?? 'Non identifié'}</dd>
        </div>
        <div className="rounded-md bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">Niveau d’expérience</dt>
          <dd className="font-medium">{a.niveau}</dd>
        </div>
        <div className="rounded-md bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">Vivier Elite Emploi</dt>
          <dd className="font-medium">
            {a.vivier?.compatibles ?? 0} profil{(a.vivier?.compatibles ?? 0) > 1 ? 's' : ''} compatible{(a.vivier?.compatibles ?? 0) > 1 ? 's' : ''}
          </dd>
        </div>
      </dl>
      {(a.criteres_obligatoires?.length > 0 || a.competences_detectees?.length > 0) && (
        <div>
          <p className="text-xs font-medium text-slate-500">Critères retenus</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {a.criteres_obligatoires?.map((c: string) => (
              <Badge key={c} ton="rouge">
                {c} · obligatoire
              </Badge>
            ))}
            {a.criteres_souhaites?.map((c: string) => (
              <Badge key={c} ton="bleu">
                {c}
              </Badge>
            ))}
            {a.competences_detectees?.map((c: string) => (
              <Badge key={c}>{c} · relevé dans le texte</Badge>
            ))}
          </div>
        </div>
      )}
      {a.tests_recommandes?.length > 0 && (
        <div>
          <p className="text-xs font-medium text-slate-500">Tests Elite Skills recommandés</p>
          <ul className="mt-1 list-disc pl-5">
            {a.tests_recommandes.map((t: any) => (
              <li key={t.id}>
                {t.titre}
                {t.niveau ? ` (${t.niveau})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <p className="text-xs font-medium text-slate-500">Stratégie de recrutement proposée</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">
          {a.strategie?.map((s: string, i: number) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-slate-400">Analyse automatique du {dateHeure(a.genere_le)}, fondée sur le texte de la demande, le vivier de candidats consentants et les offres repérées.</p>
    </div>
  )
}

export function DemandeRecruteur() {
  const { id } = useParams()
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees<any>(`/api/recruteur/demandes/${id}`, [id])
  const [annuler, setAnnuler] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const d = data.demande
  const modifiable = ['soumise', 'analysee'].includes(d.statut)
  const valider = async () => {
    setEnvoi(true)
    try {
      await api.post(`/api/recruteur/demandes/${d.id}/valider`)
      toast('Analyse validée : Agence Elite lance le recrutement.')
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
        description={`${d.numero_mission ? `Mission ${d.numero_mission} · ` : ''}${d.reference} · ${PRESTATIONS[d.prestation]} · ${d.nb_postes} poste${d.nb_postes > 1 ? 's' : ''}${d.ville ? ` · ${d.ville}` : ''}`}
        retour={{ to: '/recruteur/demandes', label: 'Demandes' }}
        actions={<Badge ton={TON_DEMANDE[d.statut]}>{STATUTS_DEMANDE[d.statut]}</Badge>}
      />
      {d.statut === 'analysee' && (
        <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">Vérifiez l’analyse ci-dessous. Une fois validée, Agence Elite lance la recherche de profils.</p>
          <div className="flex gap-2">
            <LienBouton to={`/recruteur/demandes/${d.id}/modifier`} variante="secondaire">
              Modifier
            </LienBouton>
            <Bouton chargement={envoi} onClick={valider} icone={<CheckCircle2 className="h-4 w-4" />}>
              Valider l’analyse
            </Bouton>
          </div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Carte titre="Analyse automatique du besoin">
            <AnalyseDemande a={d.analyse} />
          </Carte>
          <Carte titre="Profils présentés" pad={false}>
            {data.dossiers.length ? (
              <ul className="divide-y divide-slate-100">
                {data.dossiers.map((x: any) => (
                  <li key={x.id}>
                    <Link to={`/recruteur/dossiers/${x.id}`} className="flex items-center justify-between gap-2 px-5 py-3 text-sm hover:bg-slate-50">
                      <span className="flex items-center gap-2 font-medium text-marine-900">
                        <FolderOpen className="h-4 w-4 text-slate-400" /> {x.titre}
                      </span>
                      <span className="text-xs text-slate-500">
                        {x.candidats} profil{x.candidats > 1 ? 's' : ''} · {dateCourte(x.transmis_le)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Vide titre="Aucun profil présenté pour l’instant" texte="Vous serez notifié dès qu’Agence Elite vous présente des candidats." icone={<UserRound className="h-6 w-6" />} />
            )}
          </Carte>
          <Carte titre="Détail de la demande">
            <dl className="space-y-3 text-sm">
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
                  <div key={l as string}>
                    <dt className="text-xs text-slate-500">{l}</dt>
                    <dd className="whitespace-pre-line">{x}</dd>
                  </div>
                ))}
            </dl>
          </Carte>
        </div>
        <aside className="space-y-4">
          <Carte titre="Suivi">
            <ol className="space-y-3">
              {data.historique.map((h: any, i: number) => (
                <li key={i} className="border-l-2 border-marine-100 pl-3 text-sm">
                  <p className="text-slate-700">{h.detail}</p>
                  <p className="text-xs text-slate-400">
                    {dateHeure(h.cree_le)}
                    {h.acteur ? ` · ${h.acteur}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </Carte>
          {d.honoraires != null && (
            <Carte titre="Honoraires">
              <p className="text-sm font-semibold">{Number(d.honoraires).toLocaleString('fr-FR')} FCFA</p>
            </Carte>
          )}
          {!['pourvue', 'annulee'].includes(d.statut) && (
            <Bouton variante="secondaire" className="w-full" onClick={() => setAnnuler(true)}>
              Annuler la demande
            </Bouton>
          )}
          {modifiable && d.statut !== 'analysee' && (
            <LienBouton to={`/recruteur/demandes/${d.id}/modifier`} variante="secondaire" className="w-full">
              Modifier
            </LienBouton>
          )}
        </aside>
      </div>
      <Confirmation
        ouverte={annuler}
        fermer={() => setAnnuler(false)}
        titre="Annuler cette demande ?"
        texte="Agence Elite arrête la recherche de profils pour ce poste."
        danger
        libelle="Annuler la demande"
        confirmer={async () => {
          await api.post(`/api/recruteur/demandes/${d.id}/annuler`, {})
          toast('Demande annulée.')
          recharger()
        }}
      />
    </div>
  )
}

export function DossiersRecus() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/recruteur/dossiers')
  return (
    <div>
      <EnTete titre="Profils présentés" description="Les candidats présentés par Agence Elite. Donnez votre avis sur chaque profil : l’équipe est prévenue immédiatement." />
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : !data.length ? (
        <div className="carte">
          <Vide titre="Aucun dossier pour le moment" texte="Faites une demande de recrutement : les profils présentés arriveront ici." icone={<FolderOpen className="h-6 w-6" />} action={<LienBouton to="/recruteur/demandes/nouvelle">Faire une demande</LienBouton>} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((d) => (
            <Link key={d.id} to={`/recruteur/dossiers/${d.id}`} className="carte p-5 transition hover:border-marine-300">
              <p className="font-semibold text-marine-900">{d.titre}</p>
              <p className="mt-1 text-xs text-slate-500">
                {d.candidats} profil{d.candidats > 1 ? 's' : ''} · reçu le {dateCourte(d.transmis_le)}
                {d.reference ? ` · ${d.reference}` : ''}
              </p>
              <p className="mt-2 text-xs">{d.retours ? <Badge ton="vert">{d.retours} retour(s) donné(s)</Badge> : <Badge ton="orange">En attente de votre avis</Badge>}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function DossierRecu() {
  const { id } = useParams()
  const { toast } = useSession()
  const { data, erreur, recharger } = useDonnees<any>(`/api/recruteur/dossiers/${id}`, [id])
  const [retour, setRetour] = useState<{ candidat: any; decision: string } | null>(null)
  const [commentaire, setCommentaire] = useState('')
  const [envoi, setEnvoi] = useState(false)
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const envoyer = async () => {
    if (!retour) return
    setEnvoi(true)
    try {
      await api.post(`/api/recruteur/dossiers/${id}/retours`, { candidat_id: retour.candidat.id, decision: retour.decision, commentaire })
      toast('Retour envoyé à Agence Elite.')
      setRetour(null)
      setCommentaire('')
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
        titre={data.dossier.titre}
        description={`Présenté le ${dateCourte(data.dossier.transmis_le)}${data.dossier.anonyme ? ' · profils anonymisés : les coordonnées sont communiquées par Agence Elite après votre accord' : ''}`}
        retour={{ to: data.dossier.demande_id ? `/recruteur/demandes/${data.dossier.demande_id}` : '/recruteur/dossiers', label: 'Retour' }}
      />
      {!data.profils.length && (
        <div className="carte">
          <Vide titre="Aucun profil disponible" texte="Les candidats de ce dossier ont retiré leur accord de présentation." />
        </div>
      )}
      {data.profils.map((p: any) => {
        const avis = data.retours.filter((r: any) => r.candidat_id === p.id)
        return (
          <Carte
            key={p.id}
            titre={
              <span className="flex flex-wrap items-center gap-2">
                {p.nom ?? `Candidat ${p.reference}`}
                {avis[0] && <Badge ton={TON_DECISION[avis[0].decision]}>{DECISIONS_RETOUR[avis[0].decision]}</Badge>}
              </span>
            }
            sousTitre={[p.titre, p.ville, p.experience_annees != null ? `${p.experience_annees} an(s) d’expérience` : null, p.niveau_etudes].filter(Boolean).join(' · ')}
          >
            <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
              <div className="space-y-3 text-sm">
                {p.resume && <p className="leading-relaxed text-slate-700">{p.resume}</p>}
                {!p.resume && !p.competences.length && !p.experiences.length && !p.formations.length && !p.tests.length && <p className="text-slate-500">Les rubriques partagées de ce profil ne sont pas encore renseignées. Demandez des informations à Agence Elite.</p>}
                {p.competences.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {p.competences.map((c: string) => (
                      <Badge key={c} ton="bleu">
                        {c}
                      </Badge>
                    ))}
                  </div>
                )}
                {p.tests.length > 0 && (
                  <p className="text-xs text-slate-600">
                    Tests Elite Skills : {p.tests.map((t: any) => `${t.titre} ${Math.round(t.pourcentage)} %`).join(' · ')}
                  </p>
                )}
                {p.experiences.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-600">
                    {p.experiences.map((e: any, i: number) => (
                      <li key={i}>
                        <span className="font-medium text-slate-800">{e.poste}</span>
                        {e.entreprise ? ` · ${e.entreprise}` : ''} {e.debut ? `(${e.debut}${e.fin ? ` – ${e.fin}` : ''})` : ''}
                      </li>
                    ))}
                  </ul>
                )}
                {p.formations.length > 0 && <p className="text-xs text-slate-600">Formation : {p.formations.map((f: any) => [f.diplome, f.etablissement].filter(Boolean).join(', ')).join(' · ')}</p>}
                {p.disponibilite && <p className="text-xs text-slate-600">Disponibilité : {p.disponibilite}</p>}
                {(p.email || p.telephone) && <p className="text-xs text-slate-600">{[p.email, p.telephone].filter(Boolean).join(' · ')}</p>}
                {p.cv_fichier_id && (
                  <a href={`/api/fichiers/${p.cv_fichier_id}`} target="_blank" rel="noopener noreferrer" className="lien inline-flex items-center gap-1 text-xs">
                    <FileText className="h-3.5 w-3.5" /> Voir le CV
                  </a>
                )}
                {avis.length > 0 && (
                  <ul className="space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    {avis.map((r: any, i: number) => (
                      <li key={i}>
                        {dateHeure(r.cree_le)} · {r.auteur} : {DECISIONS_RETOUR[r.decision]}
                        {r.commentaire ? ` — ${r.commentaire}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {(['retenu', 'entretien', 'informations', 'refuse', 'recrute', 'commentaire'] as const).map((k) => (
                  <Bouton key={k} taille="sm" variante={k === 'retenu' || k === 'recrute' ? 'principal' : 'secondaire'} onClick={() => setRetour({ candidat: p, decision: k })}>
                    {k === 'retenu' ? 'Retenir' : k === 'entretien' ? 'Demander un entretien' : k === 'informations' ? 'Demander des informations' : k === 'refuse' ? 'Ne pas retenir' : k === 'recrute' ? 'Marquer comme recruté' : 'Ajouter un commentaire'}
                  </Bouton>
                ))}
              </div>
            </div>
          </Carte>
        )
      })}
      <Fenetre
        ouverte={Boolean(retour)}
        fermer={() => setRetour(null)}
        titre={retour ? `${DECISIONS_RETOUR[retour.decision]} : ${retour.candidat.nom ?? `candidat ${retour.candidat.reference}`}` : ''}
        pied={
          <>
            <Bouton variante="secondaire" onClick={() => setRetour(null)}>
              Annuler
            </Bouton>
            <Bouton chargement={envoi} onClick={envoyer}>
              Envoyer
            </Bouton>
          </>
        }
      >
        <label className="etiquette">{retour && ['informations', 'commentaire'].includes(retour.decision) ? 'Votre message (obligatoire)' : 'Commentaire (facultatif)'}</label>
        <Zone rows={4} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} maxLength={2000} />
        <p className="mt-2 text-xs text-slate-500">Votre retour est enregistré et transmis à l’équipe Agence Elite. Le candidat n’en reçoit pas le détail.</p>
      </Fenetre>
    </div>
  )
}
