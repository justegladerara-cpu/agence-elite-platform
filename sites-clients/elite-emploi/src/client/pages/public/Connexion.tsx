import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, UserRound } from 'lucide-react'
import { PAYS, TAILLES_ENTREPRISE, METIERS } from '../../../commun/referentiels'
import { api } from '../../api'
import { espaceDe } from '../../composants/gabarits'
import { Bouton, Champ, Entree, Erreur, Fenetre, Selection, cx } from '../../composants/ui'
import { useSession } from '../../session'

function Cadre({ titre, sousTitre, children, large }: { titre: string; sousTitre?: React.ReactNode; children: React.ReactNode; large?: boolean }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-start justify-center bg-slate-50 px-4 py-10 sm:py-16">
      <div className={cx('w-full', large ? 'max-w-2xl' : 'max-w-md')}>
        <img src="/elite-emploi-logo.png" alt="Elite Emploi : l’innovation au service de votre carrière" className="mx-auto mb-6 h-28 w-auto" />
        <h1 className="text-center text-2xl font-semibold">{titre}</h1>
        {sousTitre && <p className="mt-2 text-center text-sm text-slate-500">{sousTitre}</p>}
        <div className="carte mt-6 p-6 sm:p-8">{children}</div>
      </div>
    </div>
  )
}

export function Connexion() {
  const [params] = useSearchParams()
  const { recharger, user } = useSession()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [oubli, setOubli] = useState(false)
  const [oubliEnvoye, setOubliEnvoye] = useState(false)
  const suite = params.get('suite')
  useEffect(() => {
    if (user) nav(suite && suite.startsWith('/') ? suite : espaceDe(user.role), { replace: true })
  }, [user, suite, nav])

  const soumettre = async (e: FormEvent) => {
    e.preventDefault()
    setEnvoi(true)
    setErreur(null)
    try {
      await api.post('/api/auth/connexion', { email, motDePasse: mdp })
      await recharger()
    } catch (e) {
      setErreur((e as Error).message)
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Cadre titre="Connexion" sousTitre={<>Pas encore de compte ? <Link to={`/inscription${suite ? `?suite=${encodeURIComponent(suite)}` : ''}`} className="lien">Créer un compte</Link></>}>
      <form onSubmit={soumettre} className="space-y-4">
        <Champ label="E-mail">
          <Entree type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Champ>
        <Champ label="Mot de passe">
          <Entree type="password" autoComplete="current-password" required value={mdp} onChange={(e) => setMdp(e.target.value)} />
        </Champ>
        {erreur && <Erreur texte={erreur} />}
        <Bouton taille="lg" className="w-full" chargement={envoi}>
          Se connecter
        </Bouton>
        <button type="button" onClick={() => setOubli(true)} className="block w-full text-center text-sm text-slate-500 hover:text-marine-700">
          Mot de passe oublié ?
        </button>
      </form>
      <Fenetre ouverte={oubli} fermer={() => (setOubli(false), setOubliEnvoye(false))} titre="Mot de passe oublié">
        {oubliEnvoye ? (
          <p className="text-sm text-slate-600">Votre demande est transmise à Agence Elite, qui vous enverra un lien personnel pour choisir un nouveau mot de passe (sous 24 heures ouvrées).</p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                await api.post('/api/auth/mot-de-passe-oublie', { email })
                setOubliEnvoye(true)
              } catch (er) {
                setErreur((er as Error).message)
                setOubli(false)
              }
            }}
            className="space-y-4"
          >
            <p className="text-sm text-slate-600">Indiquez l’e-mail de votre compte. Agence Elite vous enverra un lien pour choisir un nouveau mot de passe.</p>
            <Entree type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" />
            <Bouton className="w-full">Envoyer la demande</Bouton>
          </form>
        )}
      </Fenetre>
    </Cadre>
  )
}

export function Inscription() {
  const [params] = useSearchParams()
  const invitation = params.get('invitation')
  const { recharger, user } = useSession()
  const nav = useNavigate()
  const [type, setType] = useState<'candidat' | 'recruteur'>(params.get('type') === 'recruteur' || invitation ? 'recruteur' : 'candidat')
  const [infoInvitation, setInfoInvitation] = useState<any>(null)
  const [f, setF] = useState({ nom: '', email: '', telephone: '', motDePasse: '', pays: 'CG', ville: '', accepte: false })
  const [e, setE] = useState({ nom: '', secteur: '', taille: '', pays: 'CG', ville: '', site: '' })
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const suite = params.get('suite')

  useEffect(() => {
    if (invitation)
      api
        .get(`/api/auth/invitation/${invitation}`)
        .then((i) => (setInfoInvitation(i), setF((x) => ({ ...x, email: i.email ?? '' }))))
        .catch((er) => setErreur(er.message))
  }, [invitation])
  useEffect(() => {
    if (user) nav(suite && suite.startsWith('/') ? suite : espaceDe(user.role), { replace: true })
  }, [user, suite, nav])

  const soumettre = async (ev: FormEvent) => {
    ev.preventDefault()
    setEnvoi(true)
    setErreur(null)
    try {
      await api.post('/api/auth/inscription', {
        nom: f.nom,
        email: f.email,
        telephone: f.telephone,
        motDePasse: f.motDePasse,
        pays: f.pays,
        ville: f.ville,
        role: type,
        entreprise: type === 'recruteur' && !invitation ? e : undefined,
        invitation: invitation ?? undefined,
        accepteConditions: f.accepte,
      })
      await recharger()
    } catch (er) {
      setErreur((er as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Cadre
      large
      titre={infoInvitation ? `Rejoindre ${infoInvitation.entreprise}` : 'Créer un compte'}
      sousTitre={<>Déjà inscrit ? <Link to="/connexion" className="lien">Se connecter</Link></>}
    >
      {!invitation && (
        <div className="mb-6 grid grid-cols-2 gap-3">
          {(
            [
              ['candidat', 'Je cherche un emploi', <UserRound key="c" className="h-5 w-5" />],
              ['recruteur', 'Je recrute', <Building2 key="r" className="h-5 w-5" />],
            ] as const
          ).map(([id, label, icone]) => (
            <button
              key={id}
              type="button"
              onClick={() => setType(id)}
              className={cx(
                'flex items-center gap-3 rounded-md border px-4 py-3 text-left text-sm font-medium transition',
                type === id ? 'border-marine-600 bg-marine-50 text-marine-900 ring-1 ring-marine-600' : 'border-slate-200 text-slate-600 hover:border-slate-300',
              )}
            >
              {icone}
              {label}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={soumettre} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Nom complet" requis>
            <Entree required value={f.nom} onChange={(x) => setF({ ...f, nom: x.target.value })} autoComplete="name" />
          </Champ>
          <Champ label="Téléphone">
            <Entree value={f.telephone} onChange={(x) => setF({ ...f, telephone: x.target.value })} autoComplete="tel" placeholder="+242 …" />
          </Champ>
          <Champ label="E-mail" requis>
            <Entree type="email" required value={f.email} onChange={(x) => setF({ ...f, email: x.target.value })} autoComplete="email" />
          </Champ>
          <Champ label="Mot de passe" requis aide="8 caractères au moins, avec lettres et chiffres.">
            <Entree type="password" required minLength={8} value={f.motDePasse} onChange={(x) => setF({ ...f, motDePasse: x.target.value })} autoComplete="new-password" />
          </Champ>
          {type === 'candidat' && (
            <>
              <Champ label="Pays">
                <Selection value={f.pays} onChange={(x) => setF({ ...f, pays: x.target.value })}>
                  {PAYS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.nom}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Ville">
                <Entree value={f.ville} onChange={(x) => setF({ ...f, ville: x.target.value })} />
              </Champ>
            </>
          )}
        </div>
        {type === 'recruteur' && !invitation && (
          <fieldset className="rounded-md border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold text-marine-900">Votre entreprise</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ label="Nom de l’entreprise" requis className="sm:col-span-2">
                <Entree required value={e.nom} onChange={(x) => setE({ ...e, nom: x.target.value })} />
              </Champ>
              <Champ label="Secteur">
                <Selection value={e.secteur} onChange={(x) => setE({ ...e, secteur: x.target.value })}>
                  <option value="">Choisir…</option>
                  {METIERS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Taille">
                <Selection value={e.taille} onChange={(x) => setE({ ...e, taille: x.target.value })}>
                  <option value="">Choisir…</option>
                  {TAILLES_ENTREPRISE.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Pays">
                <Selection value={e.pays} onChange={(x) => setE({ ...e, pays: x.target.value })}>
                  {PAYS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.nom}
                    </option>
                  ))}
                </Selection>
              </Champ>
              <Champ label="Ville">
                <Entree value={e.ville} onChange={(x) => setE({ ...e, ville: x.target.value })} />
              </Champ>
            </div>
            <p className="mt-3 text-xs text-slate-500">Agence Elite vérifie chaque entreprise avant la publication de ses offres. Vous pouvez préparer vos offres dès maintenant.</p>
          </fieldset>
        )}
        <label className="flex items-start gap-2.5 text-sm text-slate-600">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300" checked={f.accepte} onChange={(x) => setF({ ...f, accepte: x.target.checked })} />
          <span>
            J’accepte les <Link to="/legal/cgu" target="_blank" className="lien">conditions d’utilisation</Link>
            {type === 'recruteur' && <> et les <Link to="/legal/conditions-recruteurs" target="_blank" className="lien">conditions recruteurs</Link></>} et la{' '}
            <Link to="/legal/confidentialite" target="_blank" className="lien">politique de confidentialité</Link>.
          </span>
        </label>
        {erreur && <Erreur texte={erreur} />}
        <Bouton taille="lg" className="w-full" chargement={envoi}>
          Créer mon compte
        </Bouton>
      </form>
    </Cadre>
  )
}

export function NouveauMotDePasse() {
  const [params] = useSearchParams()
  const [mdp, setMdp] = useState('')
  const [fait, setFait] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  return (
    <Cadre titre="Nouveau mot de passe">
      {fait ? (
        <div className="space-y-4 text-sm text-slate-600">
          <p>Votre mot de passe est enregistré.</p>
          <Link to="/connexion" className="lien">
            Se connecter
          </Link>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            setEnvoi(true)
            setErreur(null)
            try {
              await api.post('/api/auth/reinitialiser', { jeton: params.get('jeton'), nouveau: mdp })
              setFait(true)
            } catch (er) {
              setErreur((er as Error).message)
            } finally {
              setEnvoi(false)
            }
          }}
          className="space-y-4"
        >
          <Champ label="Nouveau mot de passe" aide="8 caractères au moins, avec lettres et chiffres.">
            <Entree type="password" required minLength={8} value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" />
          </Champ>
          {erreur && <Erreur texte={erreur} />}
          <Bouton taille="lg" className="w-full" chargement={envoi}>
            Enregistrer
          </Bouton>
        </form>
      )}
    </Cadre>
  )
}
