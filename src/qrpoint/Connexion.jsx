import React, { useEffect, useState } from 'react';
import { Bouton, Champ, Erreur, Icone } from '../ui/composants.jsx';
import { LogoQrPoint } from './Signature.jsx';
import { EDITEUR_QRPOINT } from './marque.js';

// Écran d'entrée de QR Point : se connecter. Les comptes sont créés par l'équipe Agence Elite (plus d'inscription
// libre, 2026-11-30) ; un établissement déjà client retrouve ses QR codes avec son compte habituel.
export function CadreQrPoint({ titre, sousTitre, children }) {
  return (
    <div className="qp-porte">
      <section className="qp-porte-gauche" aria-hidden="true">
        <LogoQrPoint hauteur={84} decoratif />
        <h2>Vos QR codes, vos pages mobiles et les avis de vos clients, au même endroit.</h2>
        <ul>
          <li><Icone nom="qr" /> Un QR code pour votre site, vos réseaux, WhatsApp, le Wi-Fi, vos tarifs ou les avis</li>
          <li><Icone nom="telephone" /> Une belle page sur le téléphone de vos clients, à vos couleurs</li>
          <li><Icone nom="graphique" /> Le nombre de scans par jour, par heure et par appareil</li>
          <li><Icone nom="repeter" /> On change la destination sans réimprimer le QR code</li>
        </ul>
        <small>25 000 FCFA pour 12 mois · pour tous les métiers · un produit {EDITEUR_QRPOINT}</small>
      </section>
      <section className="qp-porte-droite">
        <div className="qp-porte-carte">
          <div className="qp-marque mobile-seul"><LogoQrPoint hauteur={52} /></div>
          <h1>{titre}</h1>
          {sousTitre && <p className="texte-doux">{sousTitre}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}

export function Connexion({ donnees, message, onConnecte }) {
  const [vue, setVue] = useState('connexion');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [voir, setVoir] = useState(false);
  const [erreur, setErreur] = useState('');
  const [info, setInfo] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [comptes, setComptes] = useState([]);
  const local = donnees.mode === 'local' || typeof donnees.comptes === 'function';
  useEffect(() => {
    if (local) donnees.comptes?.().then(setComptes).catch(() => setComptes([]));
  }, [donnees, local]);

  const agir = async (fn) => {
    setErreur('');
    setInfo('');
    setEnCours(true);
    try {
      await fn();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  };
  const seConnecter = (e) => {
    e.preventDefault();
    agir(async () => {
      await donnees.connecterParMotDePasse(email, motDePasse);
      onConnecte();
    });
  };
  const oubli = (e) => {
    e.preventDefault();
    agir(async () => {
      await donnees.demanderReinitialisation(email);
      setInfo('Si ce compte existe, un e-mail vient de partir pour choisir un nouveau mot de passe.');
    });
  };

  if (vue === 'oubli') {
    return (
      <CadreQrPoint titre="Mot de passe oublié" sousTitre="On vous envoie un lien par e-mail.">
        <form className="formulaire" onSubmit={oubli}>
          <Champ libelle="Adresse e-mail"><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Champ>
          {info && <p className="qp-info" role="status">{info}</p>}
          <Erreur message={erreur} />
          <Bouton type="submit" variante="principal" chargement={enCours}>Recevoir le lien</Bouton>
          <button type="button" className="lien" onClick={() => setVue('connexion')}>Retour</button>
        </form>
      </CadreQrPoint>
    );
  }
  if (vue === 'acces') return <AccesQrPoint onRetour={() => setVue('connexion')} />;
  return (
    <CadreQrPoint titre="Bon retour !" sousTitre="Connectez-vous pour gérer vos QR codes.">
      {message && !info && <p className="qp-info" role="status">{message}</p>}
      {info && <p className="qp-info" role="status">{info}</p>}
      <form className="formulaire" onSubmit={seConnecter}>
        <Champ libelle="E-mail ou identifiant">
          <input type="text" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Champ>
        <Champ libelle="Mot de passe">
          <span className="qp-mdp">
            <input type={voir ? 'text' : 'password'} required autoComplete="current-password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
            <button type="button" className="qp-voir" aria-pressed={voir} onClick={() => setVoir((x) => !x)}>{voir ? 'Masquer' : 'Afficher'}</button>
          </span>
        </Champ>
        <Erreur message={erreur} />
        <Bouton type="submit" variante="principal" chargement={enCours}>Se connecter</Bouton>
        <button type="button" className="lien" onClick={() => setVue('oubli')}>Mot de passe oublié ?</button>
      </form>
      <p className="qp-acces-note">
        Pas encore d’accès ? <a className="lien" href="#/inscription">Inscrire mon commerce</a>
      </p>
      <p className="qp-acces-note"><a className="lien" href="#/">Découvrir QR Point</a></p>
      {local && comptes.length > 0 && (
        <div className="qp-demo">
          <small className="texte-doux">Démonstration : entrer avec un compte d’essai</small>
          <div className="qp-demo-liste">
            {comptes.slice(0, 6).map((c) => (
              <button key={c.id} type="button" onClick={() => agir(async () => { await donnees.connecter(c.id); onConnecte(); })}>
                {c.nom || c.identifiant || c.email}
              </button>
            ))}
          </div>
        </div>
      )}
    </CadreQrPoint>
  );
}

// Page d'information : plus d'inscription libre. Aussi montrée à une personne connectée qui n'a pas d'accès QR Point.
export function AccesQrPoint({ onRetour, onDeconnexion, titre = 'Accès à QR Point', texte }) {
  return (
    <CadreQrPoint titre={titre}>
      <div className="qp-acces">
        {texte ? <p>{texte}</p> : (
          <>
            <p>QR Point est accessible sur création de compte par l’équipe Agence Elite.</p>
            <p>Si vous avez déjà un compte, connectez-vous ci-dessous.</p>
            <p>Si vous souhaitez utiliser QR Point, <a className="lien" href="#/demande-acces">demandez votre accès</a> : l’équipe Agence Elite vous répond.</p>
          </>
        )}
      </div>
      {onRetour && <Bouton variante="principal" onClick={onRetour}>Se connecter</Bouton>}
      {onDeconnexion && <Bouton onClick={onDeconnexion}>Se déconnecter</Bouton>}
    </CadreQrPoint>
  );
}

// Force du mot de passe (aide à l'écran seulement ; la base et Supabase Auth décident).
export function forceMotDePasse(mdp) {
  const m = String(mdp ?? '');
  if (!m) return { niveau: 0, texte: '' };
  let points = 0;
  if (m.length >= 8) points += 1;
  if (m.length >= 12) points += 1;
  if (/[a-z]/.test(m) && /[A-Z]/.test(m)) points += 1;
  if (/[0-9]/.test(m)) points += 1;
  if (/[^A-Za-z0-9]/.test(m)) points += 1;
  if (m.length < 8 || !/[A-Za-z]/.test(m) || !/[0-9]/.test(m)) return { niveau: 1, texte: 'Trop faible' };
  if (points <= 3) return { niveau: 2, texte: 'Moyen' };
  return { niveau: 3, texte: 'Solide' };
}

export function erreurNouveauMotDePasse(mdp, confirmation) {
  if (String(mdp ?? '').length < 8) return 'Le mot de passe doit avoir 8 caractères au moins';
  if (!/[A-Za-z]/.test(mdp) || !/[0-9]/.test(mdp)) return 'Mettez des lettres et des chiffres';
  if (mdp !== confirmation) return 'Les deux mots de passe ne sont pas les mêmes';
  return '';
}

// Première connexion (mot de passe provisoire donné par Agence Elite) ou lien « mot de passe oublié ».
// Le vrai verrou est dans la base : tant que le mot de passe provisoire n'est pas remplacé, elle refuse tout.
export function NouveauMotDePasse({ donnees, onFait, onDeconnexion, premiere = true }) {
  const [mdp, setMdp] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [voir, setVoir] = useState(false);
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [fait, setFait] = useState(false);
  const force = forceMotDePasse(mdp);
  const envoyer = async (e) => {
    e.preventDefault();
    if (enCours) return;
    const probleme = erreurNouveauMotDePasse(mdp, confirmation);
    setErreur(probleme);
    if (probleme) return;
    setEnCours(true);
    try {
      await donnees.changerMotDePasse(mdp);
      setFait(true);
      setTimeout(() => { onFait(); }, 900);
    } catch (err) {
      setErreur(err.message);
      setEnCours(false);
    }
  };
  if (fait) {
    return (
      <CadreQrPoint titre="C’est fait !" sousTitre="Votre mot de passe est enregistré. Ouverture de votre espace…">
        <p className="qp-info" role="status">Gardez ce mot de passe pour vous : ne le donnez à personne.</p>
      </CadreQrPoint>
    );
  }
  return (
    <CadreQrPoint
      titre={premiere ? 'Sécurisez votre compte' : 'Nouveau mot de passe'}
      sousTitre={premiere
        ? 'C’est votre première connexion. Choisissez votre propre mot de passe pour remplacer le mot de passe provisoire.'
        : 'Choisissez un mot de passe que vous n’utilisez nulle part ailleurs.'}
    >
      <form className="formulaire" onSubmit={envoyer} noValidate>
        <Champ libelle="Nouveau mot de passe" aide="8 caractères au moins, avec des lettres et des chiffres">
          <span className="qp-mdp">
            <input type={voir ? 'text' : 'password'} required minLength={8} autoComplete="new-password" autoFocus value={mdp} onChange={(e) => setMdp(e.target.value)} />
            <button type="button" className="qp-voir" aria-pressed={voir} onClick={() => setVoir((x) => !x)}>{voir ? 'Masquer' : 'Afficher'}</button>
          </span>
        </Champ>
        {force.niveau > 0 && (
          <div className={`qp-force n${force.niveau}`} aria-live="polite">
            <span className="qp-force-barre"><span /></span>
            <small>{force.texte}</small>
          </div>
        )}
        <Champ libelle="Confirmez le mot de passe">
          <input type={voir ? 'text' : 'password'} required autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        </Champ>
        <Erreur message={erreur} />
        <Bouton type="submit" variante="principal" chargement={enCours}>Enregistrer mon mot de passe</Bouton>
        <button type="button" className="lien" onClick={onDeconnexion}>Se déconnecter</button>
      </form>
    </CadreQrPoint>
  );
}
