import { FormEvent, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertCircle, Building2, ClipboardCheck, Copy, KeyRound, Plus, Search, Star, Users } from 'lucide-react'
import { CONTRATS, ETAPES_SOURCING, STATUTS_DEMANDE, STATUTS_OFFRE } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Badge, Bouton, Carte, Champ, EnTete, Entree, Erreur, Fenetre, Onglets, PageChargement, Selection, Stat, Vide, Zone, Bascule } from '../../composants/ui'
import { dateCourte, dateHeure, ilYa, lieu } from '../../format'
import { useSession } from '../../session'
import { VueDirecte } from './Direct'

const ROLES: Record<string, string> = { candidat: 'Candidat', recruteur: 'Recruteur', admin: 'Administrateur' }
const STATUT_ENT: Record<string, [string, string]> = { en_attente: ['À vérifier', 'orange'], verifiee: ['Vérifiée', 'vert'], suspendue: ['Suspendue', 'rouge'] }
const TON_OFFRE: Record<string, string> = { brouillon: 'gris', en_validation: 'orange', publiee: 'vert', fermee: 'gris', refusee: 'rouge', archivee: 'gris' }
const n = (arr: any[], cle: string, val: string) => arr.find((x) => x[cle] === val)?.n ?? 0
const somme = (arr: any[]) => arr.reduce((s, x) => s + x.n, 0)

function Courbe({ points, titre }: { points: { jour: string; n: number }[]; titre: string }) {
  const jours: { jour: string; n: number }[] = []
  for (let i = 29; i >= 0; i--) {
    const j = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    jours.push({ jour: j, n: points.filter((x) => x.jour === j).reduce((s, x) => s + x.n, 0) })
  }
  const max = Math.max(1, ...jours.map((j) => j.n))
  return (
    <Carte titre={titre} sousTitre={`${jours.reduce((s, j) => s + j.n, 0)} sur 30 jours`}>
      <div className="flex h-28 items-end gap-[3px]">
        {jours.map((j) => (
          <div key={j.jour} title={`${dateCourte(j.jour)} : ${j.n}`} className="flex-1 rounded-t-sm bg-marine-600" style={{ height: `${Math.max(2, (j.n / max) * 100)}px`, opacity: j.n ? 1 : 0.15 }} />
        ))}
      </div>
    </Carte>
  )
}

function Classement({ titre, lignes, vide }: { titre: string; lignes: { cle: string; n: number }[]; vide: string }) {
  const max = Math.max(1, ...lignes.map((l) => l.n))
  return (
    <Carte titre={titre}>
      {lignes.length ? (
        <ul className="space-y-2 text-sm">
          {lignes.map((l) => (
            <li key={l.cle}>
              <div className="flex justify-between gap-2">
                <span className="truncate text-slate-700">{l.cle}</span>
                <span className="tabular-nums text-slate-500">{l.n}</span>
              </div>
              <div className="mt-1 h-1.5 rounded bg-slate-100">
                <div className="barre-progression h-1.5 rounded bg-marine-600" style={{ width: `${(l.n / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">{vide}</p>
      )}
    </Carte>
  )
}

function BlocVeille({ data }: { data: any }) {
  const ext = data.veille.externes
  const src = data.veille.sources
  const col = data.veille.collectes ?? {}
  const ce = data.veille.candidatures
  const t = data.talents ?? {}
  const taux = data.tauxReponse?.n ? Math.round((100 * (data.tauxReponse.traitees ?? 0)) / data.tauxReponse.n) : null
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Offres externes publiées" valeur={n(ext, 'statut', 'publiee')} detail={`${n(ext, 'statut', 'detectee') + n(ext, 'statut', 'verification')} à vérifier · ${data.veille.aujourdHui} aujourd’hui`} />
        <Stat label="Sources actives" valeur={n(src, 'statut', 'active')} detail={`${somme(src)} source(s) · ${col.n ?? 0} collecte(s) sur 30 j${col.echecs ? `, ${col.echecs} en échec` : ''}`} />
        <Stat label="Talent Pool" valeur={t.consentants ?? 0} detail={`candidats consentants sur ${t.inscrits ?? 0} · ${t.complets ?? 0} profil(s) complet(s)`} />
        <Stat label="Candidatures externes" valeur={somme(ce)} detail={`${n(ce, 'statut', 'enregistree')} à transmettre · ${n(ce, 'statut', 'transmise')} transmise(s)`} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Doublons évités (30 j)" valeur={col.doublons ?? 0} />
        <Stat label="Dossiers candidats" valeur={data.dossiers?.n ?? 0} detail={`${data.dossiers?.transmis ?? 0} transmis · ${data.dossiers?.presentations ?? 0} présentation(s)`} />
        <Stat label="Candidatures traitées (30 j)" valeur={taux === null ? '—' : `${taux} %`} detail={`${data.tauxReponse?.traitees ?? 0} sur ${data.tauxReponse?.n ?? 0} ont dépassé l’étape « nouvelle »`} />
        <Stat label="Offres internes en ligne" valeur={n(data.offres, 'statut', 'publiee')} />
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Classement titre="Villes qui recrutent" lignes={data.villes} vide="Aucune offre en ligne." />
        <Classement titre="Métiers demandés" lignes={data.metiers} vide="Métiers non renseignés." />
        <Classement titre="Secteurs (offres externes)" lignes={data.secteurs} vide="Secteurs non renseignés." />
        <Classement titre="Compétences des candidats" lignes={data.competences} vide="Aucune compétence saisie." />
      </div>
    </>
  )
}

function BlocSourcing({ s }: { s: any }) {
  const r = s.repertoire ?? {}
  const d = s.demandes ?? []
  const ouvertes = d.filter((x: any) => !['pourvue', 'annulee', 'suspendue'].includes(x.statut)).reduce((t: number, x: any) => t + x.n, 0)
  const montant = (st: string[]) => s.honoraires.filter((x: any) => st.includes(x.statut)).reduce((t: number, x: any) => t + (x.montant ?? 0), 0)
  const fcfa = (v: number) => `${v.toLocaleString('fr-FR')} FCFA`
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Demandes de recrutement" valeur={ouvertes} detail={`ouvertes · ${n(d, 'statut', 'analysee')} à valider par l’entreprise · ${n(d, 'statut', 'pourvue')} pourvue(s)`} />
        <Stat label="Honoraires" valeur={fcfa(montant(['accepte', 'facture', 'paye']))} detail={`acceptés ou facturés · ${fcfa(montant(['paye']))} payés · ${fcfa(montant(['devis']))} en devis`} />
        <Stat label="Répertoire entreprises" valeur={r.n ?? 0} detail={`${r.actives ?? 0} recrutent · ${r.verifiees ?? 0} vérifiée(s) · ${r.incompletes ?? 0} à compléter`} />
        <Stat label="Retours des entreprises" valeur={somme(s.retours)} detail={`${n(s.retours, 'decision', 'retenu') + n(s.retours, 'decision', 'recrute')} retenu(s) · ${n(s.retours, 'decision', 'entretien')} entretien(s) · ${n(s.retours, 'decision', 'refuse')} refus`} />
      </div>
      {s.sourcesErreur?.length > 0 && (
        <Link to="/admin/veille?onglet=sources" className="flex items-center gap-2 rounded-md border border-accent-100 bg-accent-50 px-4 py-2.5 text-sm text-accent-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> Source(s) en erreur : {s.sourcesErreur.map((x: any) => `${x.nom} (${x.nb_erreurs})`).join(', ')}
        </Link>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <Classement titre="Missions par statut" lignes={d.map((x: any) => ({ cle: STATUTS_DEMANDE[x.statut] ?? x.statut, n: x.n }))} vide="Aucune demande de recrutement." />
        <Classement titre="Candidatures Elite Emploi par étape" lignes={s.etapes.map((x: any) => ({ cle: ETAPES_SOURCING[x.etape] ?? x.etape, n: x.n }))} vide="Aucune candidature reçue." />
      </div>
    </>
  )
}

export function TableauAdmin() {
  const { data, erreur, recharger } = useDonnees('/api/admin/tableau-de-bord')
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const v = data.aValider
  return (
    <div className="space-y-6">
      <EnTete titre="Administration" description="Vue globale de toute l’activité Elite Emploi, en temps réel." />
      <VueDirecte />
      {(v.offres > 0 || v.entreprises > 0) && (
        <div className="flex flex-wrap gap-3">
          {v.offres > 0 && (
            <Link to="/admin/offres" className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 hover:bg-amber-100">
              <AlertCircle className="h-4 w-4" /> {v.offres} offre(s) à valider
            </Link>
          )}
          {v.entreprises > 0 && (
            <Link to="/admin/entreprises" className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 hover:bg-amber-100">
              <AlertCircle className="h-4 w-4" /> {v.entreprises} entreprise(s) à vérifier
            </Link>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Candidats" valeur={n(data.comptes, 'role', 'candidat')} icone={<Users className="h-4 w-4" />} />
        <Stat label="Entreprises" valeur={somme(data.entreprises)} detail={`${n(data.entreprises, 'statut', 'verifiee')} vérifiée(s)`} icone={<Building2 className="h-4 w-4" />} />
        <Stat label="Offres en ligne" valeur={n(data.offres, 'statut', 'publiee')} detail={`${somme(data.offres)} au total`} />
        <Stat label="Tests passés" valeur={data.passages?.n ?? 0} detail={data.passages?.moyenne !== null && data.passages?.moyenne !== undefined ? `moyenne ${data.passages.moyenne} %` : undefined} icone={<ClipboardCheck className="h-4 w-4" />} />
      </div>
      {data.sourcing && <BlocSourcing s={data.sourcing} />}
      {data.veille && <BlocVeille data={data} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <Courbe titre="Inscriptions" points={data.inscriptions} />
        <Courbe titre="Candidatures" points={data.candParJour} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Carte titre="Candidatures par étape">
          <ul className="space-y-1.5 text-sm">
            {data.candidatures.map((c: any) => (
              <li key={c.etape} className="flex justify-between">
                <span className="text-slate-600">{c.etape}</span>
                <span className="tabular-nums">{c.n}</span>
              </li>
            ))}
            {!data.candidatures.length && <li className="text-slate-500">Aucune candidature.</li>}
          </ul>
        </Carte>
        <Carte titre="Activité récente" pad={false} actions={<Link to="/admin/journal" className="lien text-sm">Journal</Link>}>
          <ul className="divide-y divide-slate-100">
            {data.journal.map((j: any, i: number) => (
              <li key={i} className="flex justify-between gap-3 px-5 py-2 text-sm">
                <span className="truncate text-slate-700">
                  <span className="font-medium">{j.nom ?? 'Système'}</span> · {j.action}
                </span>
                <span className="shrink-0 text-xs text-slate-400">{ilYa(j.cree_le)}</span>
              </li>
            ))}
          </ul>
        </Carte>
      </div>
    </div>
  )
}

export function Utilisateurs() {
  const [params, setParams] = useSearchParams()
  const { toast, user } = useSession()
  const [q, setQ] = useState(params.get('q') ?? '')
  const { data, erreur, recharger } = useDonnees<any[]>(`/api/admin/utilisateurs?${params}`, [params.toString()])
  const { data: entreprises } = useDonnees<any[]>('/api/admin/entreprises')
  const [creer, setCreer] = useState(false)
  const [f, setF] = useState({ nom: '', email: '', role: 'recruteur', entrepriseId: '' })
  const [resultat, setResultat] = useState<{ titre: string; texte: string; valeur: string } | null>(null)
  const maj = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p)
  }
  const action = async (id: string, corps: any, ok: string) => {
    try {
      await api.put(`/api/admin/utilisateurs/${id}`, corps)
      toast(ok)
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const lien = async (u: any) => {
    try {
      const r = await api.post(`/api/admin/utilisateurs/${u.id}/lien-mot-de-passe`)
      setResultat({ titre: `Lien pour ${u.nom}`, texte: `Envoyez ce lien à la personne. Il est valable ${r.expire} et ne sert qu’une fois.`, valeur: `${location.origin}${r.lien}` })
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  const nouveau = async () => {
    try {
      const r = await api.post('/api/admin/utilisateurs', f)
      setCreer(false)
      setResultat({ titre: `Compte créé : ${f.email}`, texte: 'Mot de passe provisoire, à transmettre à la personne. Il devra être changé à la première connexion.', valeur: r.motDePasseProvisoire })
      setF({ nom: '', email: '', role: 'recruteur', entrepriseId: '' })
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  return (
    <div className="space-y-6">
      <EnTete titre="Comptes" actions={<Bouton onClick={() => setCreer(true)} icone={<Plus className="h-4 w-4" />}>Créer un compte</Bouton>} />
      <div className="flex flex-wrap gap-2">
        <form onSubmit={(e: FormEvent) => (e.preventDefault(), maj('q', q.trim()))} className="flex-1">
          <label className="champ flex items-center gap-2 py-0">
            <Search className="h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou e-mail" className="h-9 w-full border-0 bg-transparent text-sm outline-none" />
          </label>
        </form>
        <Selection className="w-44" value={params.get('role') ?? ''} onChange={(e) => maj('role', e.target.value)}>
          <option value="">Tous les rôles</option>
          {Object.entries(ROLES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Selection>
        <Selection className="w-40" value={params.get('statut') ?? ''} onChange={(e) => maj('statut', e.target.value)}>
          <option value="">Tous statuts</option>
          <option value="actif">Actifs</option>
          <option value="suspendu">Suspendus</option>
        </Selection>
      </div>
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : (
        <div className="carte overflow-x-auto">
          <table className="tableau">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Rôle</th>
                <th className="hidden md:table-cell">Entreprise</th>
                <th className="hidden lg:table-cell">Inscrit le</th>
                <th className="hidden lg:table-cell">Dernière connexion</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td>
                    <p className="font-medium text-marine-900">{u.nom}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      <Badge ton={u.role === 'admin' ? 'violet' : u.role === 'recruteur' ? 'bleu' : 'gris'}>{ROLES[u.role]}</Badge>
                      {u.statut === 'suspendu' && <Badge ton="rouge">Suspendu</Badge>}
                    </div>
                  </td>
                  <td className="hidden md:table-cell">{u.entreprise ?? (u.role === 'candidat' ? `${u.candidatures} candidature(s)` : '—')}</td>
                  <td className="hidden lg:table-cell">{dateCourte(u.cree_le)}</td>
                  <td className="hidden lg:table-cell">{u.derniere_connexion ? ilYa(u.derniere_connexion) : 'jamais'}</td>
                  <td className="whitespace-nowrap text-right">
                    <Bouton variante="discret" taille="sm" onClick={() => lien(u)} icone={<KeyRound className="h-3.5 w-3.5" />} title="Lien de nouveau mot de passe" aria-label="Lien de nouveau mot de passe" />
                    {u.id !== user?.id &&
                      (u.statut === 'actif' ? (
                        <Bouton variante="discret" taille="sm" onClick={() => action(u.id, { statut: 'suspendu' }, 'Compte suspendu.')}>
                          Suspendre
                        </Bouton>
                      ) : (
                        <Bouton variante="discret" taille="sm" onClick={() => action(u.id, { statut: 'actif' }, 'Compte réactivé.')}>
                          Réactiver
                        </Bouton>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.length && <Vide titre="Aucun compte" />}
        </div>
      )}
      <Fenetre ouverte={creer} fermer={() => setCreer(false)} titre="Créer un compte" pied={<Bouton disabled={!f.nom || !f.email.includes('@')} onClick={nouveau}>Créer</Bouton>}>
        <div className="space-y-4">
          <Champ label="Nom complet">
            <Entree value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
          </Champ>
          <Champ label="E-mail">
            <Entree type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </Champ>
          <Champ label="Rôle">
            <Selection value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
              {Object.entries(ROLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Selection>
          </Champ>
          {f.role === 'recruteur' && (
            <Champ label="Entreprise (responsable du compte)">
              <Selection value={f.entrepriseId} onChange={(e) => setF({ ...f, entrepriseId: e.target.value })}>
                <option value="">Aucune</option>
                {(entreprises ?? []).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nom}
                  </option>
                ))}
              </Selection>
            </Champ>
          )}
        </div>
      </Fenetre>
      <Fenetre ouverte={Boolean(resultat)} fermer={() => setResultat(null)} titre={resultat?.titre ?? ''} pied={<Bouton onClick={() => setResultat(null)}>Fermer</Bouton>}>
        <p className="mb-3 text-sm text-slate-600">{resultat?.texte}</p>
        <div className="flex gap-2">
          <Entree readOnly value={resultat?.valeur ?? ''} onFocus={(e) => e.target.select()} />
          <Bouton variante="secondaire" onClick={() => navigator.clipboard?.writeText(resultat?.valeur ?? '').then(() => toast('Copié.'))} icone={<Copy className="h-4 w-4" />} aria-label="Copier" />
        </div>
      </Fenetre>
    </div>
  )
}

export function EntreprisesAdmin() {
  const { data, erreur, recharger } = useDonnees<any[]>('/api/admin/entreprises')
  const { toast } = useSession()
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data) return <PageChargement />
  const statut = async (id: string, s: string) => {
    try {
      await api.put(`/api/admin/entreprises/${id}`, { statut: s })
      toast('Statut mis à jour, l’entreprise est prévenue.')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  return (
    <div className="space-y-6">
      <EnTete titre="Entreprises" description="Vérifiez les comptes entreprises avant leurs premières publications." />
      <div className="carte overflow-x-auto">
        <table className="tableau">
          <thead>
            <tr>
              <th>Entreprise</th>
              <th>Statut</th>
              <th className="hidden md:table-cell">Responsable</th>
              <th className="hidden text-right lg:table-cell">Offres</th>
              <th className="hidden lg:table-cell">Créée le</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((e) => (
              <tr key={e.id}>
                <td>
                  <p className="font-medium text-marine-900">{e.nom}</p>
                  <p className="text-xs text-slate-500">{[e.secteur, lieu(e.ville, e.pays)].filter(Boolean).join(' · ')}</p>
                </td>
                <td>
                  <Badge ton={STATUT_ENT[e.statut]?.[1]}>{STATUT_ENT[e.statut]?.[0]}</Badge>
                  {e.nature === 'plateforme' && <Badge ton="violet" className="ml-1">Agence Elite</Badge>}
                </td>
                <td className="hidden max-w-[260px] truncate md:table-cell">{e.responsable ?? '—'}</td>
                <td className="hidden text-right tabular-nums lg:table-cell">{e.offres}</td>
                <td className="hidden lg:table-cell">{dateCourte(e.cree_le)}</td>
                <td className="whitespace-nowrap text-right">
                  {e.nature !== 'plateforme' && (
                    <>
                      {e.statut !== 'verifiee' && (
                        <Bouton taille="sm" onClick={() => statut(e.id, 'verifiee')}>
                          Vérifier
                        </Bouton>
                      )}
                      {e.statut !== 'suspendue' && (
                        <Bouton taille="sm" variante="discret" onClick={() => statut(e.id, 'suspendue')}>
                          Suspendre
                        </Bouton>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function OffresAdmin() {
  const [filtre, setFiltre] = useState<'en_validation' | 'publiee' | 'toutes'>('en_validation')
  const { data, erreur, recharger } = useDonnees<any[]>(`/api/admin/offres${filtre === 'toutes' ? '' : `?statut=${filtre}`}`, [filtre])
  const { toast } = useSession()
  const [refus, setRefus] = useState<any>(null)
  const [motif, setMotif] = useState('')
  const moderer = async (id: string, decision: string, m?: string) => {
    try {
      await api.post(`/api/admin/offres/${id}/moderation`, { decision, motif: m })
      toast('Décision enregistrée.')
      setRefus(null)
      setMotif('')
      recharger()
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }
  return (
    <div className="space-y-6">
      <EnTete titre="Offres" description="Validation et mise en avant des offres." />
      <Onglets
        actif={filtre}
        changer={setFiltre}
        onglets={[
          { id: 'en_validation', label: 'À valider' },
          { id: 'publiee', label: 'En ligne' },
          { id: 'toutes', label: 'Toutes' },
        ]}
      />
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : data.length ? (
        <div className="carte overflow-x-auto">
          <table className="tableau">
            <thead>
              <tr>
                <th>Offre</th>
                <th>Statut</th>
                <th className="hidden text-right md:table-cell">Candidatures</th>
                <th className="hidden lg:table-cell">Créée le</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.map((o) => (
                <tr key={o.id}>
                  <td>
                    <a href={`/offres/${o.id}`} target="_blank" rel="noreferrer" className="font-medium text-marine-900 hover:underline">
                      {o.titre}
                    </a>
                    {o.a_la_une ? <Star className="ml-1 inline h-3.5 w-3.5 text-amber-500" fill="currentColor" /> : null}
                    <p className="text-xs text-slate-500">
                      {o.entreprise}
                      {o.entreprise_statut !== 'verifiee' && ' (non vérifiée)'} · {lieu(o.ville, o.pays)} · {CONTRATS[o.contrat] ?? o.contrat}
                    </p>
                  </td>
                  <td>
                    <Badge ton={TON_OFFRE[o.statut]}>{STATUTS_OFFRE[o.statut]}</Badge>
                  </td>
                  <td className="hidden text-right tabular-nums md:table-cell">{o.candidatures}</td>
                  <td className="hidden lg:table-cell">{dateCourte(o.cree_le)}</td>
                  <td className="whitespace-nowrap text-right">
                    {o.statut === 'en_validation' && (
                      <>
                        <Bouton taille="sm" onClick={() => moderer(o.id, 'publier')}>
                          Publier
                        </Bouton>
                        <Bouton taille="sm" variante="discret" onClick={() => setRefus(o)}>
                          Refuser
                        </Bouton>
                      </>
                    )}
                    {o.statut === 'publiee' && (
                      <>
                        <Bouton taille="sm" variante="discret" onClick={() => moderer(o.id, o.a_la_une ? 'pas_une' : 'une')}>
                          {o.a_la_une ? 'Retirer de la une' : 'Mettre à la une'}
                        </Bouton>
                        <Bouton taille="sm" variante="discret" onClick={() => moderer(o.id, 'fermer')}>
                          Fermer
                        </Bouton>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="carte">
          <Vide titre={filtre === 'en_validation' ? 'Aucune offre à valider' : 'Aucune offre'} />
        </div>
      )}
      <Fenetre
        ouverte={Boolean(refus)}
        fermer={() => setRefus(null)}
        titre={`Refuser : ${refus?.titre ?? ''}`}
        pied={
          <Bouton variante="danger" disabled={!motif.trim()} onClick={() => moderer(refus.id, 'refuser', motif)}>
            Refuser l’offre
          </Bouton>
        }
      >
        <Champ label="Motif transmis au recruteur" aide="Expliquez ce qu’il faut corriger pour que l’offre soit publiée.">
          <Zone value={motif} onChange={(e) => setMotif(e.target.value)} maxLength={1000} autoFocus />
        </Champ>
      </Fenetre>
    </div>
  )
}

export function Journal() {
  const [q, setQ] = useState('')
  const [recherche, setRecherche] = useState('')
  const { data, erreur, recharger } = useDonnees<any[]>(`/api/admin/journal${recherche ? `?q=${encodeURIComponent(recherche)}` : ''}`, [recherche])
  return (
    <div className="space-y-6">
      <EnTete titre="Journal d’audit" description="Les 500 dernières actions sensibles (connexions, modifications, décisions)." />
      <form onSubmit={(e) => (e.preventDefault(), setRecherche(q.trim()))}>
        <label className="champ flex items-center gap-2 py-0">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Action, nom ou e-mail" className="h-9 w-full border-0 bg-transparent text-sm outline-none" />
        </label>
      </form>
      {erreur && <Erreur texte={erreur} reessayer={recharger} />}
      {!data ? (
        <PageChargement />
      ) : (
        <div className="carte overflow-x-auto">
          <table className="tableau">
            <thead>
              <tr>
                <th>Date</th>
                <th>Auteur</th>
                <th>Action</th>
                <th className="hidden md:table-cell">Cible</th>
              </tr>
            </thead>
            <tbody>
              {data.map((j) => (
                <tr key={j.id}>
                  <td className="whitespace-nowrap">{dateHeure(j.cree_le)}</td>
                  <td>{j.nom ?? <span className="text-slate-400">Système</span>}</td>
                  <td>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{j.action}</code>
                  </td>
                  <td className="hidden text-xs text-slate-500 md:table-cell">{j.cible_type ? `${j.cible_type} ${String(j.cible_id ?? '').slice(0, 8)}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.length && <Vide titre="Aucune entrée" />}
        </div>
      )}
    </div>
  )
}

export function Parametres() {
  const { data, erreur, recharger } = useDonnees('/api/admin/parametres')
  const { toast } = useSession()
  const [p, setP] = useState<any>(null)
  const [en, setEn] = useState(false)
  useEffect(() => {
    if (data) setP(data)
  }, [data])
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!p) return <PageChargement />
  const enregistrer = async () => {
    setEn(true)
    try {
      await api.put('/api/admin/parametres', p)
      toast('Paramètres enregistrés.')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(false)
    }
  }
  return (
    <div className="space-y-6">
      <EnTete titre="Paramètres" actions={<Bouton chargement={en} onClick={enregistrer}>Enregistrer</Bouton>} />
      <Carte titre="Publication des offres">
        <Bascule actif={p.validation_offres !== 'false'} changer={(v) => setP({ ...p, validation_offres: v ? 'true' : 'false' })} label="Valider chaque offre avant sa publication" />
        <p className="mt-2 text-xs text-slate-500">Désactivé : les offres des entreprises vérifiées sont publiées directement. Les entreprises non vérifiées passent toujours par la validation.</p>
      </Carte>
      <Carte titre="Automatisations" sousTitre="Exécutées par le robot toutes les heures ; chaque passage est noté dans le journal d’audit">
        <div className="space-y-3">
          {(
            [
              ['auto_notifier_admin_offre', 'Prévenir l’administration quand de nouvelles offres externes sont à vérifier'],
              ['auto_alerte_collecte', 'Alerter l’administration quand une collecte échoue'],
              ['auto_expirer_offres', 'Clôturer les offres dont la date limite est passée (et les offres externes disparues de leur source depuis 30 jours)'],
              ['auto_suggerer_candidats', 'Suggérer à l’administration les profils compatibles (score ≥ 70) quand une offre est publiée'],
              ['auto_offres_candidats', 'Prévenir les candidats consentants quand une nouvelle offre correspond à leur profil'],
              ['auto_rappel_profil', 'Rappeler aux candidats de compléter leur profil (au plus tous les 14 jours, vers 9 h)'],
            ] as const
          ).map(([k, l]) => (
            <Bascule key={k} actif={p[k] !== 'false'} changer={(v) => setP({ ...p, [k]: v ? 'true' : 'false' })} label={l} />
          ))}
        </div>
      </Carte>
      <Carte titre="Contact affiché sur le site">
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="E-mail">
            <Entree value={p.contact_email ?? ''} onChange={(e) => setP({ ...p, contact_email: e.target.value })} />
          </Champ>
          <Champ label="Téléphone">
            <Entree value={p.contact_telephone ?? ''} onChange={(e) => setP({ ...p, contact_telephone: e.target.value })} />
          </Champ>
          <Champ label="Message d’information (bandeau)" className="sm:col-span-2" aide="Facultatif. Affiché en haut du site public.">
            <Zone value={p.message_accueil ?? ''} onChange={(e) => setP({ ...p, message_accueil: e.target.value })} maxLength={500} />
          </Champ>
        </div>
      </Carte>
    </div>
  )
}
