import React, { useEffect, useState } from 'react';
import { Bouton, Champ, Erreur, Icone } from '../ui/composants.jsx';
import { LogoQrPoint } from './Signature.jsx';
import { EDITEUR_QRPOINT, adresseRetourQrPoint } from './marque.js';

// Écran d'entrée de QR Point : se connecter ou créer un compte. Même compte que la plateforme Agence Elite
// (un établissement déjà client retrouve ses QR codes), mais une porte à part, aux couleurs de QR Point.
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
        <small>Gratuit · pour tous les métiers · un produit {EDITEUR_QRPOINT}</small>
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
  const [nom, setNom] = useState('');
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
  const creerCompte = (e) => {
    e.preventDefault();
    agir(async () => {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) throw new Error('Adresse e-mail invalide');
      if (local) {
        await donnees.connecterParEmail(email.trim());
        onConnecte();
        return;
      }
      if (motDePasse.length < 8) throw new Error('Mot de passe trop court (8 caractères au moins)');
      const connecte = await donnees.creerCompte(email.trim(), motDePasse, nom.trim() || null, { redirection: adresseRetourQrPoint() });
      if (connecte) onConnecte();
      else {
        setInfo('Compte créé. Ouvrez l’e-mail que vous venez de recevoir pour le confirmer, puis connectez-vous ici.');
        setVue('connexion');
      }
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
  const inscription = vue === 'inscription';
  return (
    <CadreQrPoint titre={inscription ? 'Créer mon compte gratuit' : 'Bon retour !'}
      sousTitre={inscription ? 'Deux minutes suffisent. Ensuite, vous créez votre premier QR code.' : 'Connectez-vous pour gérer vos QR codes.'}>
      <div className="qp-bascule" role="tablist" aria-label="Choix">
        <button type="button" role="tab" aria-selected={!inscription} className={!inscription ? 'actif' : ''} onClick={() => setVue('connexion')}>Se connecter</button>
        <button type="button" role="tab" aria-selected={inscription} className={inscription ? 'actif' : ''} onClick={() => setVue('inscription')}>Créer un compte</button>
      </div>
      {message && !info && <p className="qp-info" role="status">{message}</p>}
      {info && <p className="qp-info" role="status">{info}</p>}
      <form className="formulaire" onSubmit={inscription ? creerCompte : seConnecter}>
        {inscription && !local && <Champ libelle="Votre nom"><input autoComplete="name" value={nom} maxLength={80} onChange={(e) => setNom(e.target.value)} /></Champ>}
        <Champ libelle={inscription ? 'Adresse e-mail' : 'E-mail ou identifiant'}>
          <input type={inscription ? 'email' : 'text'} required autoComplete={inscription ? 'email' : 'username'} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Champ>
        {!(inscription && local) && (
          <Champ libelle="Mot de passe" aide={inscription ? '8 caractères au moins' : undefined}>
            <input type="password" required minLength={inscription ? 8 : undefined} autoComplete={inscription ? 'new-password' : 'current-password'}
              value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
          </Champ>
        )}
        <Erreur message={erreur} />
        <Bouton type="submit" variante="principal" chargement={enCours}>{inscription ? 'Créer mon compte' : 'Se connecter'}</Bouton>
        {!inscription && <button type="button" className="lien" onClick={() => setVue('oubli')}>Mot de passe oublié ?</button>}
      </form>
      {local && comptes.length > 0 && !inscription && (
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

// Lien « mot de passe oublié » ouvert, ou mot de passe temporaire à changer.
export function NouveauMotDePasse({ donnees, onFait, onDeconnexion }) {
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const envoyer = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      await donnees.changerMotDePasse(mdp);
      await onFait();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  };
  return (
    <CadreQrPoint titre="Nouveau mot de passe" sousTitre="Choisissez un mot de passe que vous n’utilisez nulle part ailleurs.">
      <form className="formulaire" onSubmit={envoyer}>
        <Champ libelle="Nouveau mot de passe" aide="8 caractères au moins">
          <input type="password" required minLength={8} autoComplete="new-password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
        </Champ>
        <Erreur message={erreur} />
        <Bouton type="submit" variante="principal" chargement={enCours}>Enregistrer</Bouton>
        <button type="button" className="lien" onClick={onDeconnexion}>Se déconnecter</button>
      </form>
    </CadreQrPoint>
  );
}
