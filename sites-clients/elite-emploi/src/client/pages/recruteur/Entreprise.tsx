import { useEffect, useRef, useState } from 'react'
import { Copy, ExternalLink, ImagePlus, ShieldCheck, UserPlus } from 'lucide-react'
import { PAYS, TAILLES_ENTREPRISE } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Avatar, Badge, Bouton, Carte, Champ, EnTete, Entree, Erreur, Fenetre, PageChargement, Selection, Zone } from '../../composants/ui'
import { dateCourte, ilYa } from '../../format'
import { useSession } from '../../session'

const ROLES: Record<string, string> = { proprietaire: 'Responsable', recruteur: 'Recruteur', lecteur: 'Lecture seule' }
const STATUT: Record<string, [string, string]> = { en_attente: ['En cours de vérification', 'orange'], verifiee: ['Vérifiée', 'vert'], suspendue: ['Suspendue', 'rouge'] }

export function MonEntreprise() {
  const { data, erreur, recharger } = useDonnees('/api/recruteur/entreprise')
  const { toast, user, recharger: rs } = useSession()
  const [e, setE] = useState<any>(null)
  const [en, setEn] = useState<string | null>(null)
  const [inviter, setInviter] = useState(false)
  const [inv, setInv] = useState({ email: '', role: 'recruteur' })
  const [lien, setLien] = useState<string | null>(null)
  const fichier = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (data) setE(data.entreprise)
  }, [data])
  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data || !e) return <PageChargement />
  const resp = data.monRole === 'proprietaire'
  const maj = (k: string, v: unknown) => setE((x: any) => ({ ...x, [k]: v }))

  const enregistrer = async (extra: Record<string, unknown> = {}) => {
    setEn('fiche')
    try {
      await api.put('/api/recruteur/entreprise', { ...e, ...extra })
      toast('Fiche entreprise enregistrée.')
      await recharger()
      rs()
    } catch (x) {
      toast((x as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const logo = async (f?: File) => {
    if (!f) return
    setEn('logo')
    try {
      const r = await api.fichier('logo', f)
      await enregistrer({ logo_fichier_id: r.id })
    } catch (x) {
      toast((x as Error).message, 'erreur')
      setEn(null)
    } finally {
      if (fichier.current) fichier.current.value = ''
    }
  }
  const envoyerInvitation = async () => {
    setEn('inv')
    try {
      const r = await api.post('/api/recruteur/invitations', inv)
      setLien(`${location.origin}${r.lien}`)
      recharger()
    } catch (x) {
      toast((x as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const membre = async (id: string, corps: any) => {
    try {
      await api.put(`/api/recruteur/membres/${id}`, corps)
      toast(corps.retirer ? 'Accès retiré.' : 'Rôle modifié.')
      recharger()
    } catch (x) {
      toast((x as Error).message, 'erreur')
    }
  }

  return (
    <div className="space-y-6">
      <EnTete
        titre="Mon entreprise"
        description={<Badge ton={STATUT[e.statut]?.[1]}>{STATUT[e.statut]?.[0]}</Badge>}
        actions={
          e.statut === 'verifiee' && e.slug ? (
            <a href={`/entreprises/${e.slug}`} target="_blank" rel="noreferrer" className="lien inline-flex items-center gap-1 text-sm">
              Page publique <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : undefined
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Carte titre="Fiche entreprise" actions={resp && <Bouton taille="sm" chargement={en === 'fiche'} onClick={() => enregistrer()}>Enregistrer</Bouton>}>
          <fieldset disabled={!resp} className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                {e.logo_fichier_id ? <img src={`/api/fichiers/${e.logo_fichier_id}`} alt="" className="h-full w-full object-contain" /> : <ImagePlus className="h-6 w-6 text-slate-300" />}
              </div>
              {resp && (
                <>
                  <input ref={fichier} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(x) => logo(x.target.files?.[0])} />
                  <Bouton type="button" taille="sm" variante="secondaire" chargement={en === 'logo'} onClick={() => fichier.current?.click()}>
                    {e.logo_fichier_id ? 'Changer le logo' : 'Ajouter un logo'}
                  </Bouton>
                  <span className="text-xs text-slate-500">PNG, JPEG ou WebP, 5 Mo au plus.</span>
                </>
              )}
            </div>
            <Champ label="Nom" className="sm:col-span-2">
              <Entree value={e.nom ?? ''} onChange={(x) => maj('nom', x.target.value)} />
            </Champ>
            <Champ label="Secteur d’activité">
              <Entree value={e.secteur ?? ''} onChange={(x) => maj('secteur', x.target.value)} />
            </Champ>
            <Champ label="Taille">
              <Selection value={e.taille ?? ''} onChange={(x) => maj('taille', x.target.value)}>
                <option value="">Choisir…</option>
                {TAILLES_ENTREPRISE.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Selection>
            </Champ>
            <Champ label="Pays">
              <Selection value={e.pays ?? ''} onChange={(x) => maj('pays', x.target.value)}>
                <option value="">Choisir…</option>
                {PAYS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.nom}
                  </option>
                ))}
              </Selection>
            </Champ>
            <Champ label="Ville">
              <Entree value={e.ville ?? ''} onChange={(x) => maj('ville', x.target.value)} />
            </Champ>
            <Champ label="Site internet" className="sm:col-span-2">
              <Entree value={e.site ?? ''} onChange={(x) => maj('site', x.target.value)} placeholder="https://" />
            </Champ>
            <Champ label="Présentation" className="sm:col-span-2" aide="Affichée sur votre page entreprise et vos offres.">
              <Zone className="min-h-[140px]" value={e.description ?? ''} onChange={(x) => maj('description', x.target.value)} maxLength={4000} />
            </Champ>
          </fieldset>
        </Carte>

        <Carte titre="Équipe" pad={false} actions={resp && <Bouton taille="sm" variante="secondaire" onClick={() => (setInviter(true), setLien(null), setInv({ email: '', role: 'recruteur' }))} icone={<UserPlus className="h-3.5 w-3.5" />}>Inviter</Bouton>}>
          <ul className="divide-y divide-slate-100">
            {data.membres.map((m: any) => (
              <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar nom={m.nom} taille="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-marine-900">
                    {m.nom} {m.id === user?.id && <span className="text-xs font-normal text-slate-400">(vous)</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">{m.derniere_connexion ? `Vu ${ilYa(m.derniere_connexion)}` : m.email}</p>
                </div>
                {resp && m.id !== user?.id ? (
                  <Selection className="h-8 w-36 text-xs" value={m.role} onChange={(x) => (x.target.value === 'retirer' ? membre(m.id, { retirer: true }) : membre(m.id, { role: x.target.value }))}>
                    {Object.entries(ROLES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                    <option value="retirer">Retirer l’accès</option>
                  </Selection>
                ) : (
                  <Badge>{ROLES[m.role]}</Badge>
                )}
              </li>
            ))}
          </ul>
          {data.invitations.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-3">
              <p className="mb-1 text-xs font-medium text-slate-500">Invitations en attente</p>
              {data.invitations.map((i: any) => (
                <p key={i.email + i.cree_le} className="text-xs text-slate-600">
                  {i.email} · {ROLES[i.role]} · expire le {dateCourte(i.expire_le)}
                </p>
              ))}
            </div>
          )}
          <div className="flex gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0" /> Responsable : gère la fiche et l’équipe. Recruteur : gère offres et candidats. Lecture seule : consulte.
          </div>
        </Carte>
      </div>

      <Fenetre
        ouverte={inviter}
        fermer={() => setInviter(false)}
        titre="Inviter un collègue"
        pied={
          lien ? (
            <Bouton onClick={() => setInviter(false)}>Terminé</Bouton>
          ) : (
            <Bouton chargement={en === 'inv'} disabled={!inv.email.includes('@')} onClick={envoyerInvitation}>
              Créer le lien d’invitation
            </Bouton>
          )
        }
      >
        {lien ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-700">Envoyez ce lien à {inv.email} (par e-mail ou WhatsApp). Il est valable 7 jours et ne sert qu’une fois.</p>
            <div className="flex gap-2">
              <Entree readOnly value={lien} onFocus={(x) => x.target.select()} />
              <Bouton variante="secondaire" onClick={() => navigator.clipboard?.writeText(lien).then(() => toast('Lien copié.'))} icone={<Copy className="h-4 w-4" />} aria-label="Copier" />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Champ label="E-mail professionnel">
              <Entree type="email" value={inv.email} onChange={(x) => setInv({ ...inv, email: x.target.value })} autoFocus />
            </Champ>
            <Champ label="Rôle">
              <Selection value={inv.role} onChange={(x) => setInv({ ...inv, role: x.target.value })}>
                {Object.entries(ROLES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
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
