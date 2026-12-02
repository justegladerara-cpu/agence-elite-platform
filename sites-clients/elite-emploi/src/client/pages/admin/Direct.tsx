// Vue en direct du super administrateur : chiffres du moment, robots de collecte et fil d'activité (rafraîchis toutes les 20 s).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Bot, Briefcase, Building2, FileText, Inbox, Send, UserPlus, Users } from 'lucide-react'
import { useDonnees } from '../../api'
import { Badge, Carte, Stat } from '../../composants/ui'
import { dateHeure, ilYa } from '../../format'

const RESULTAT: Record<string, [string, string]> = { reussie: ['Réussie', 'vert'], partielle: ['Partielle', 'orange'], echec: ['Échec', 'rouge'], en_cours: ['En cours', 'bleu'] }
const ETAT_ROBOT: Record<string, [string, string]> = { active: ['Actif', 'vert'], suspendue: ['Suspendu', 'gris'], a_verifier: ['À vérifier', 'orange'] }
const ICONES: Record<string, JSX.Element> = {
  offre: <Briefcase className="h-3.5 w-3.5" />,
  candidature: <Send className="h-3.5 w-3.5" />,
  inscription: <UserPlus className="h-3.5 w-3.5" />,
  action: <Activity className="h-3.5 w-3.5" />,
  robot: <Bot className="h-3.5 w-3.5" />,
}
const heure = (d?: string | null) => (d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Brazzaville' }) : '—')

export function VueDirecte() {
  const { data, recharger } = useDonnees<any>('/api/admin/direct')
  const [, battre] = useState(0)
  useEffect(() => {
    const t = setInterval(() => recharger(), 20_000)
    const s = setInterval(() => battre((x) => x + 1), 5_000)
    return () => (clearInterval(t), clearInterval(s))
  }, [recharger])
  if (!data) return null
  const c = data.chiffres ?? {}
  return (
    <section className="space-y-4" aria-label="En direct">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-marine-900">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          En direct
        </h2>
        <span className="text-xs text-slate-500">Mis à jour {ilYa(data.maintenant)} · actualisation toutes les 20 s</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Offres en ligne" valeur={(c.offres_elite ?? 0) + (c.offres_selection ?? 0)} detail={`${c.offres_jour ?? 0} ajoutée(s) aujourd’hui`} icone={<Briefcase className="h-4 w-4" />} />
        <Stat label="Candidatures aujourd’hui" valeur={c.candidatures_jour ?? 0} detail={`${c.candidatures_semaine ?? 0} sur 7 jours`} icone={<Send className="h-4 w-4" />} />
        <Stat label="À traiter" valeur={(c.a_transmettre ?? 0) + (c.nouvelles_a_traiter ?? 0)} detail={`${c.a_transmettre ?? 0} à transmettre · ${c.nouvelles_a_traiter ?? 0} nouvelle(s)`} icone={<Inbox className="h-4 w-4" />} />
        <Stat label="Candidats" valeur={c.candidats ?? 0} detail={`${c.candidats_jour ?? 0} inscrit(s) aujourd’hui · ${c.connexions_heure ?? 0} connexion(s) en 1 h`} icone={<Users className="h-4 w-4" />} />
        <Stat label="Entreprises" valeur={c.entreprises ?? 0} icone={<Building2 className="h-4 w-4" />} />
        <Stat label="Missions en cours" valeur={c.missions_en_cours ?? 0} detail={`${c.demandes_nouvelles ?? 0} nouvelle(s) demande(s)`} icone={<FileText className="h-4 w-4" />} />
        <Stat label="Offres à vérifier" valeur={c.offres_a_verifier ?? 0} detail={<Link to="/admin/veille" className="lien">Ouvrir la veille</Link>} />
        <Stat label="Prochain passage du robot" valeur={heure(data.prochain_passage)} detail="2 passages par heure" icone={<Bot className="h-4 w-4" />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Carte titre="Robots de collecte" sousTitre="Ce qu’ils font, passage par passage" pad={false} actions={<Link to="/admin/veille" className="lien text-sm">Gérer</Link>}>
          <ul className="divide-y divide-slate-100">
            {data.robots.map((r: any) => (
              <li key={r.id} className="px-5 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium text-marine-900">
                    <Bot className="h-4 w-4 text-slate-400" /> {r.nom}
                  </span>
                  {r.en_cours ? <Badge ton="bleu">Collecte en cours…</Badge> : <Badge ton={ETAT_ROBOT[r.statut]?.[1]}>{ETAT_ROBOT[r.statut]?.[0] ?? r.statut}</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Dernier passage {r.derniere_collecte ? ilYa(r.derniere_collecte) : 'jamais'} · {r.nb_offres} offre(s) lue(s) au total · {r.nb_nouveautes} ajoutée(s) · {r.nb_doublons} doublon(s)
                  {r.nb_erreurs > 0 && <span className="text-red-600"> · {r.nb_erreurs} erreur(s)</span>}
                </p>
                {r.derniere_erreur && r.nb_erreurs > 0 && <p className="mt-1 truncate text-xs text-red-600">{r.derniere_erreur}</p>}
              </li>
            ))}
            {!data.robots.length && <li className="px-5 py-3 text-sm text-slate-500">Aucun robot configuré.</li>}
          </ul>
          <div className="border-t border-slate-100">
            <table className="tableau">
              <thead>
                <tr>
                  <th>Heure</th>
                  <th>Robot</th>
                  <th>Résultat</th>
                  <th>Lues</th>
                  <th>Nouvelles</th>
                  <th>Détail</th>
                </tr>
              </thead>
              <tbody>
                {data.collectes.map((x: any) => (
                  <tr key={x.id}>
                    <td className="whitespace-nowrap">{dateHeure(x.debut)}</td>
                    <td>{x.source}</td>
                    <td>
                      <Badge ton={RESULTAT[x.statut]?.[1]}>{RESULTAT[x.statut]?.[0] ?? x.statut}</Badge>
                    </td>
                    <td className="tabular-nums">{x.trouvees}</td>
                    <td className="tabular-nums">{x.nouvelles}</td>
                    <td className="text-xs text-slate-500">{x.journal?.[x.journal.length - 1] ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Carte>
        <Carte titre="Fil d’activité" sousTitre="Tout ce qui se passe sur la plateforme" pad={false}>
          <ul className="divide-y divide-slate-100">
            {data.fil.map((f: any, i: number) => (
              <li key={i} className="flex items-start gap-3 px-5 py-2.5 text-sm">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">{ICONES[f.type]}</span>
                <span className="min-w-0 flex-1 text-slate-700">{f.texte}</span>
                <span className="shrink-0 text-xs text-slate-400">{ilYa(f.quand)}</span>
              </li>
            ))}
            {!data.fil.length && <li className="px-5 py-3 text-sm text-slate-500">Aucune activité pour le moment.</li>}
          </ul>
        </Carte>
      </div>
    </section>
  )
}
