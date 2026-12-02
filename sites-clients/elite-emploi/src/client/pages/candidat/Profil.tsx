import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, FileText, Trash2, Upload, GripVertical } from 'lucide-react'
import { DISPONIBILITES, NIVEAUX_ETUDES, PAYS, DEVISES } from '../../../commun/referentiels'
import { api, useDonnees } from '../../api'
import { Barre, Bouton, BoutonAjout, Carte, Champ, EnTete, Entree, Erreur, Etiquettes, PageChargement, Selection, Zone, Badge } from '../../composants/ui'
import { dateCourte, taille } from '../../format'
import { useSession } from '../../session'
import { CarteTalentPool } from '../../composants/externes'

interface Exp {
  poste: string
  entreprise?: string
  lieu?: string
  debut?: string
  fin?: string
  description?: string
}
interface Form {
  diplome: string
  etablissement?: string
  debut?: string
  fin?: string
  description?: string
}

export function Profil() {
  const { data, erreur, recharger, setData } = useDonnees('/api/candidat/profil')
  const { toast, recharger: rs } = useSession()
  const [p, setP] = useState<any>(null)
  const [exps, setExps] = useState<Exp[]>([])
  const [forms, setForms] = useState<Form[]>([])
  const [en, setEn] = useState<string | null>(null)
  const [envoiCv, setEnvoiCv] = useState(false)
  const fichier = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!data) return
    setP({ nom: data.nom, telephone: data.telephone ?? '', ...(data.profil ?? {}), competences: data.profil?.competences ?? [], langues: data.profil?.langues ?? [] })
    setExps(data.experiences.map((e: any) => ({ poste: e.poste, entreprise: e.entreprise ?? '', lieu: e.lieu ?? '', debut: e.debut ?? '', fin: e.fin ?? '', description: e.description ?? '' })))
    setForms(data.formations.map((f: any) => ({ diplome: f.diplome, etablissement: f.etablissement ?? '', debut: f.debut ?? '', fin: f.fin ?? '', description: f.description ?? '' })))
  }, [data])

  if (erreur) return <Erreur texte={erreur} reessayer={recharger} />
  if (!data || !p) return <PageChargement />
  const maj = (k: string, v: unknown) => setP((x: any) => ({ ...x, [k]: v }))

  const enregistrerProfil = async () => {
    setEn('profil')
    try {
      const r = await api.put('/api/candidat/profil', p)
      setData(r)
      rs()
      toast('Profil enregistré.')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const enregistrerParcours = async () => {
    setEn('parcours')
    try {
      const r = await api.put('/api/candidat/parcours', { experiences: exps.filter((e) => e.poste.trim()), formations: forms.filter((f) => f.diplome.trim()) })
      setData(r)
      toast('Parcours enregistré.')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEn(null)
    }
  }
  const envoyerCv = async (f?: File) => {
    if (!f) return
    if (f.size > 5 * 1024 * 1024) return toast('Le fichier dépasse 5 Mo.', 'erreur')
    setEnvoiCv(true)
    try {
      await api.fichier('cv', f)
      await recharger()
      toast('CV enregistré.')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      setEnvoiCv(false)
      if (fichier.current) fichier.current.value = ''
    }
  }
  const comp = data.completude

  return (
    <div className="space-y-6">
      <EnTete titre="Mon profil et mon CV" description="Ces informations sont transmises aux recruteurs quand vous postulez." />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Carte titre="Informations principales" actions={<Bouton taille="sm" chargement={en === 'profil'} onClick={enregistrerProfil}>Enregistrer</Bouton>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Nom complet">
                <Entree value={p.nom ?? ''} onChange={(e) => maj('nom', e.target.value)} />
              </Champ>
              <Champ label="Téléphone">
                <Entree value={p.telephone ?? ''} onChange={(e) => maj('telephone', e.target.value)} />
              </Champ>
              <Champ label="Titre du profil" className="sm:col-span-2" aide="Le poste que vous visez, par exemple « Comptable confirmé ».">
                <Entree value={p.titre ?? ''} onChange={(e) => maj('titre', e.target.value)} maxLength={120} />
              </Champ>
              <Champ label="Résumé" className="sm:col-span-2">
                <Zone value={p.resume ?? ''} onChange={(e) => maj('resume', e.target.value)} maxLength={3000} placeholder="Votre parcours, vos points forts et ce que vous recherchez, en quelques lignes." />
              </Champ>
              <Champ label="Pays">
                <Selection value={p.pays ?? ''} onChange={(e) => maj('pays', e.target.value)}>
                  <option value="">Choisir…</option>
                  {PAYS.map((x) => (
                    <option key={x.code} value={x.code}>
                      {x.nom}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Ville">
                <Entree value={p.ville ?? ''} onChange={(e) => maj('ville', e.target.value)} />
              </Champ>
              <Champ label="Années d’expérience">
                <Entree type="number" min={0} max={60} value={p.experience_annees ?? ''} onChange={(e) => maj('experience_annees', e.target.value)} />
              </Champ>
              <Champ label="Niveau d’études">
                <Selection value={p.niveau_etudes ?? ''} onChange={(e) => maj('niveau_etudes', e.target.value)}>
                  <option value="">Choisir…</option>
                  {Object.entries(NIVEAUX_ETUDES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Disponibilité">
                <Selection value={p.disponibilite ?? ''} onChange={(e) => maj('disponibilite', e.target.value)}>
                  <option value="">Choisir…</option>
                  {Object.entries(DISPONIBILITES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Prétentions salariales (mensuel)">
                <div className="flex gap-2">
                  <Entree type="number" min={0} value={p.pretentions ?? ''} onChange={(e) => maj('pretentions', e.target.value)} />
                  <Selection className="w-28" value={p.devise ?? 'XAF'} onChange={(e) => maj('devise', e.target.value)}>
                    {Object.entries(DEVISES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.symbole}
                      </option>
                    ))}
                  </Selection>
                </div>
              </Champ>
              <Champ label="Mobilité" className="sm:col-span-2">
                <Entree value={p.mobilite ?? ''} onChange={(e) => maj('mobilite', e.target.value)} placeholder="Ex. Pointe-Noire, Brazzaville, international" />
              </Champ>
              <Champ label="Compétences" className="sm:col-span-2" aide="Entrée ou virgule pour ajouter. Elles comptent dans votre score d’adéquation.">
                <Etiquettes valeurs={p.competences} changer={(v) => maj('competences', v)} placeholder="Excel, comptabilité, soudure, anglais…" />
              </Champ>
              <Champ label="Langues" className="sm:col-span-2">
                <div className="space-y-2">
                  {p.langues.map((l: any, i: number) => (
                    <div key={i} className="flex gap-2">
                      <Entree value={l.langue} onChange={(e) => maj('langues', p.langues.map((x: any, j: number) => (j === i ? { ...x, langue: e.target.value } : x)))} placeholder="Langue" />
                      <Selection className="w-48" value={l.niveau} onChange={(e) => maj('langues', p.langues.map((x: any, j: number) => (j === i ? { ...x, niveau: e.target.value } : x)))}>
                        {['Notions', 'Intermédiaire', 'Courant', 'Bilingue', 'Langue maternelle'].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </Selection>
                      <Bouton variante="discret" onClick={() => maj('langues', p.langues.filter((_: any, j: number) => j !== i))} icone={<Trash2 className="h-4 w-4" />} aria-label="Retirer" />
                    </div>
                  ))}
                  <BoutonAjout onClick={() => maj('langues', [...p.langues, { langue: '', niveau: 'Courant' }])}>Ajouter une langue</BoutonAjout>
                </div>
              </Champ>
              <Champ label="Profil LinkedIn" className="sm:col-span-2">
                <Entree value={p.linkedin ?? ''} onChange={(e) => maj('linkedin', e.target.value)} placeholder="https://www.linkedin.com/in/…" />
              </Champ>
            </div>
          </Carte>

          <Carte titre="Expériences professionnelles" actions={<Bouton taille="sm" chargement={en === 'parcours'} onClick={enregistrerParcours}>Enregistrer le parcours</Bouton>}>
            <div className="space-y-4">
              {exps.map((e, i) => (
                <div key={i} className="rounded-md border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      <GripVertical className="h-3.5 w-3.5" /> Expérience {i + 1}
                    </span>
                    <Bouton variante="discret" taille="sm" onClick={() => setExps(exps.filter((_, j) => j !== i))} icone={<Trash2 className="h-3.5 w-3.5" />}>
                      Retirer
                    </Bouton>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Entree placeholder="Poste *" value={e.poste} onChange={(x) => setExps(exps.map((y, j) => (j === i ? { ...y, poste: x.target.value } : y)))} />
                    <Entree placeholder="Entreprise" value={e.entreprise} onChange={(x) => setExps(exps.map((y, j) => (j === i ? { ...y, entreprise: x.target.value } : y)))} />
                    <Entree placeholder="Lieu" value={e.lieu} onChange={(x) => setExps(exps.map((y, j) => (j === i ? { ...y, lieu: x.target.value } : y)))} />
                    <div className="flex gap-2">
                      <Entree type="month" value={e.debut} onChange={(x) => setExps(exps.map((y, j) => (j === i ? { ...y, debut: x.target.value } : y)))} aria-label="Début" />
                      <Entree type="month" value={e.fin} onChange={(x) => setExps(exps.map((y, j) => (j === i ? { ...y, fin: x.target.value } : y)))} aria-label="Fin" />
                    </div>
                    <Zone className="sm:col-span-2 min-h-[72px]" placeholder="Missions et réalisations" value={e.description} onChange={(x) => setExps(exps.map((y, j) => (j === i ? { ...y, description: x.target.value } : y)))} />
                  </div>
                </div>
              ))}
              <BoutonAjout onClick={() => setExps([...exps, { poste: '', entreprise: '', lieu: '', debut: '', fin: '', description: '' }])}>Ajouter une expérience</BoutonAjout>
            </div>
          </Carte>

          <Carte titre="Formations et diplômes" actions={<Bouton taille="sm" chargement={en === 'parcours'} onClick={enregistrerParcours}>Enregistrer le parcours</Bouton>}>
            <div className="space-y-4">
              {forms.map((f, i) => (
                <div key={i} className="rounded-md border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Formation {i + 1}</span>
                    <Bouton variante="discret" taille="sm" onClick={() => setForms(forms.filter((_, j) => j !== i))} icone={<Trash2 className="h-3.5 w-3.5" />}>
                      Retirer
                    </Bouton>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Entree placeholder="Diplôme *" value={f.diplome} onChange={(x) => setForms(forms.map((y, j) => (j === i ? { ...y, diplome: x.target.value } : y)))} />
                    <Entree placeholder="Établissement" value={f.etablissement} onChange={(x) => setForms(forms.map((y, j) => (j === i ? { ...y, etablissement: x.target.value } : y)))} />
                    <div className="flex gap-2 sm:col-span-2">
                      <Entree type="month" value={f.debut} onChange={(x) => setForms(forms.map((y, j) => (j === i ? { ...y, debut: x.target.value } : y)))} aria-label="Début" />
                      <Entree type="month" value={f.fin} onChange={(x) => setForms(forms.map((y, j) => (j === i ? { ...y, fin: x.target.value } : y)))} aria-label="Fin" />
                    </div>
                  </div>
                </div>
              ))}
              <BoutonAjout onClick={() => setForms([...forms, { diplome: '', etablissement: '', debut: '', fin: '', description: '' }])}>Ajouter une formation</BoutonAjout>
            </div>
          </Carte>
        </div>

        <aside className="space-y-6">
          <Carte titre="Complétude">
            <div className="text-2xl font-semibold text-marine-900">{comp.pourcentage} %</div>
            <div className="mt-2">
              <Barre valeur={comp.pourcentage} ton={comp.pourcentage >= 80 ? 'vert' : 'marine'} />
            </div>
            {comp.manque.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                {comp.manque.map((m: string) => (
                  <li key={m}>· {m}</li>
                ))}
              </ul>
            )}
          </Carte>
          <Carte titre="CV">
            {data.cv ? (
              <div className="flex items-center gap-3 rounded-md border border-slate-200 p-3">
                <FileText className="h-8 w-8 shrink-0 text-marine-600" />
                <div className="min-w-0 flex-1">
                  <a href={`/api/fichiers/${data.cv.id}`} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium text-marine-900 hover:underline">
                    {data.cv.nom}
                  </a>
                  <p className="text-xs text-slate-500">
                    {taille(data.cv.taille)} · {dateCourte(data.cv.cree_le)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Aucun CV. Il est obligatoire pour postuler.</p>
            )}
            <input ref={fichier} type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={(e) => envoyerCv(e.target.files?.[0])} />
            <Bouton variante="secondaire" className="mt-3 w-full" chargement={envoiCv} onClick={() => fichier.current?.click()} icone={<Upload className="h-4 w-4" />}>
              {data.cv ? 'Remplacer le CV' : 'Ajouter mon CV'}
            </Bouton>
            <p className="mt-2 text-xs text-slate-500">PDF ou Word, 5 Mo au plus.</p>
          </Carte>
          <Carte titre="Visibilité">
            <div className="space-y-2">
              {(
                [
                  ['recruteurs', 'Visible par les recruteurs', 'Les entreprises vérifiées peuvent trouver votre profil et vous inviter à postuler. Vos coordonnées restent cachées.', <Eye key="v" className="h-4 w-4" />],
                  ['privee', 'Privé', 'Seules les entreprises auxquelles vous postulez voient votre profil.', <EyeOff key="p" className="h-4 w-4" />],
                ] as const
              ).map(([k, t, d, i]) => (
                <label key={k} className={`flex cursor-pointer gap-3 rounded-md border p-3 ${p.visibilite === k ? 'border-marine-600 bg-marine-50/50' : 'border-slate-200'}`}>
                  <input type="radio" name="visibilite" className="mt-1" checked={p.visibilite === k} onChange={() => maj('visibilite', k)} />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-medium text-marine-900">
                      {i} {t}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{d}</p>
                  </div>
                </label>
              ))}
              <Bouton taille="sm" variante="secondaire" className="w-full" chargement={en === 'profil'} onClick={enregistrerProfil}>
                Enregistrer
              </Bouton>
            </div>
          </Carte>
          <CarteTalentPool />
          {data.tests.length > 0 && (
            <Carte titre="Mes résultats aux tests" pad={false}>
              <ul className="divide-y divide-slate-100">
                {data.tests.map((t: any) => (
                  <li key={t.test_id} className="flex items-center justify-between px-5 py-2.5 text-sm">
                    <span className="text-slate-700">{t.titre}</span>
                    <Badge ton={t.reussi ? 'vert' : 'gris'}>{t.meilleur} %</Badge>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </aside>
      </div>
    </div>
  )
}
