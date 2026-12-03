import React, { useEffect, useMemo, useState } from 'react';
import { Icone } from '../../ui/composants.jsx';
import { lireParametres } from '../../noyau/routes.js';
import { LogoQrPoint } from '../Signature.jsx';
import { EDITEUR_QRPOINT } from '../marque.js';
import { OFFRE_QRPOINT, OFFRES_QRPOINT, prixQrPoint } from '../offres.js';
import { CONTACT_QRPOINT, SOLUTIONS, lienWhatsAppQrPoint } from './contenu.js';
import { PiedDePage } from './Vitrine.jsx';
import './vitrine.css';

const Inscription = React.lazy(() => import('./Inscription.jsx'));

// Pages publiques autour de la vitrine : demande d'accès / contact, conditions, confidentialité
// (routes listées dans ROUTES_INFO, QrPointApp.jsx).

export function Cadre({ titre, sousTitre, children, etroit = false }) {
  useEffect(() => {
    document.documentElement.classList.add('qpl-html');
    window.scrollTo?.(0, 0);
    return () => document.documentElement.classList.remove('qpl-html');
  }, [titre]);
  return (
    <div className="qpl qpl-info-page">
      <header className="qpl-nav defile">
        <div className="qpl-nav-in">
          <a href="#/" className="qpl-nav-logo" aria-label="QR Point, accueil"><LogoQrPoint hauteur={34} /></a>
          <div className="qpl-nav-actions">
            <a className="qpl-nav-connexion visible" href="#/">Accueil</a>
            <a className="qpl-btn petit" href="#/connexion">Connexion</a>
          </div>
        </div>
      </header>
      <main className={`qpl-cadre qpl-info ${etroit ? 'etroit' : ''}`}>
        <a className="qpl-retour" href="#/"><Icone nom="retour" taille={16} /> Retour à l’accueil</a>
        <h1>{titre}</h1>
        {sousTitre && <p className="qpl-intro">{sousTitre}</p>}
        {children}
      </main>
      <PiedDePage />
    </div>
  );
}

// Texte du message préparé pour l'équipe (e-mail). Aucune donnée n'est envoyée sans l'action de la personne.
export function messageDemande(f) {
  const offre = OFFRES_QRPOINT[f.offre]?.nom ?? OFFRE_QRPOINT.nom;
  const metier = SOLUTIONS.find((s) => s.id === f.metier)?.nom ?? (f.metier || '—');
  return [
    f.contact ? 'Bonjour, j’ai une question sur QR Point.' : `Bonjour, je souhaite un accès ${offre} (25 000 FCFA pour 12 mois).`,
    '',
    `Nom : ${f.nom || '—'}`,
    `Établissement : ${f.etablissement || '—'}`,
    `Métier : ${metier}`,
    `Ville / pays : ${f.ville || '—'}`,
    `Téléphone / WhatsApp : ${f.telephone || '—'}`,
    `E-mail : ${f.email || '—'}`,
    '',
    f.message ? `Message : ${f.message}` : '',
  ].filter((l, i, t) => l !== '' || t[i - 1] !== '').join('\n').trim();
}

export function erreursDemande(f) {
  const e = {};
  if (!String(f.nom ?? '').trim()) e.nom = 'Écrivez votre nom';
  if (!f.contact && !String(f.etablissement ?? '').trim()) e.etablissement = 'Écrivez le nom de votre établissement';
  const tel = String(f.telephone ?? '').replace(/\D/g, '');
  const mail = String(f.email ?? '').trim();
  if (!tel && !mail) e.telephone = 'Donnez au moins un téléphone ou un e-mail';
  if (tel && tel.length < 8) e.telephone = 'Ce numéro paraît trop court';
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) e.email = 'Cette adresse e-mail paraît fausse';
  if (f.contact && !String(f.message ?? '').trim()) e.message = 'Écrivez votre question';
  return e;
}

// La base n'a pas encore la fonction (avant la migration 20261201000100) : on passe par l'e-mail préparé.
export const fonctionAbsente = (err) => /could not find the function|schema cache|PGRST202|404|does not exist|n'existe pas/i.test(String(err?.message ?? err ?? ''));

export function DemandeAcces({ contact = false, donnees = null }) {
  const params = useMemo(() => lireParametres(), []);
  const [f, setF] = useState(() => ({
    nom: '', etablissement: '', metier: SOLUTIONS.some((s) => s.id === params.get('metier')) ? params.get('metier') : '',
    ville: '', telephone: '', email: '', message: '',
    offre: OFFRES_QRPOINT[params.get('offre')] ? params.get('offre') : OFFRE_QRPOINT.id, contact,
  }));
  const [erreurs, setErreurs] = useState({});
  const [pret, setPret] = useState(false);
  const [recue, setRecue] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreurEnvoi, setErreurEnvoi] = useState('');
  const [copie, setCopie] = useState(false);
  const maj = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const texte = messageDemande(f);
  const sujet = contact ? 'Question sur QR Point' : 'Demande d’accès QR Point (25 000 FCFA / 12 mois)';
  const mailto = `mailto:${CONTACT_QRPOINT.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texte)}`;

  const envoyer = async (e) => {
    e.preventDefault();
    if (envoi) return;
    const er = erreursDemande(f);
    setErreurs(er);
    setErreurEnvoi('');
    if (Object.keys(er).length) {
      document.querySelector(`[name="${Object.keys(er)[0]}"]`)?.focus();
      return;
    }
    // D'abord dans la base (l'équipe la voit dans le CRM) ; sinon, e-mail préparé.
    if (typeof donnees?.rpc === 'function') {
      setEnvoi(true);
      try {
        await donnees.rpc('qrpoint_demander_acces', { p: { ...f, type: contact ? 'contact' : 'acces' } });
        setRecue(true);
        return;
      } catch (err) {
        if (!fonctionAbsente(err)) {
          setErreurEnvoi(err.message);
          return;
        }
      } finally {
        setEnvoi(false);
      }
    }
    setPret(true);
    window.location.href = mailto;
  };
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(`${sujet}\n\n${texte}`);
      setCopie(true);
    } catch {
      setCopie(false);
    }
  };
  const champ = (k, libelle, props = {}) => (
    <label className={`qpl-form-champ ${erreurs[k] ? 'erreur' : ''}`}>
      <span>{libelle}</span>
      <input name={k} value={f[k]} onChange={maj(k)} aria-invalid={Boolean(erreurs[k])} aria-describedby={erreurs[k] ? `er-${k}` : undefined} {...props} />
      {erreurs[k] && <small id={`er-${k}`} role="alert">{erreurs[k]}</small>}
    </label>
  );

  return (
    <Cadre
      titre={contact ? 'Contact' : 'Commencer avec QR Point'}
      sousTitre={contact
        ? 'Une question, une idée, un besoin pour votre établissement ? Écrivez-nous.'
        : 'Les accès sont ouverts par l’équipe Agence Elite. Remplissez ces cases : on prépare votre espace et on vous envoie vos codes d’accès.'}
    >
      <div className="qpl-demande">
        {recue ? (
          <div className="qpl-form qpl-form-merci" role="status">
            <h2>Merci, c’est bien reçu !</h2>
            <p>{contact ? 'Nous répondons à votre question très vite.' : `L’équipe ${EDITEUR_QRPOINT} prépare votre espace et vous contacte avec vos codes d’accès.`}</p>
            <p><a className="qpl-btn principal" href="#/">Retour à l’accueil</a></p>
          </div>
        ) : (
        <form className="qpl-form" onSubmit={envoyer} noValidate>
          {!contact && (
            <fieldset className="qpl-form-offres">
              <legend>Offre souhaitée</legend>
              {Object.values(OFFRES_QRPOINT).map((o) => (
                <label key={o.id} className={f.offre === o.id ? 'choisie' : ''}>
                  <input type="radio" name="offre" value={o.id} checked={f.offre === o.id} onChange={maj('offre')} />
                  <b>{o.nom}</b> <span>{prixQrPoint(o)} {o.periode}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="qpl-form-deux">
            {champ('nom', 'Votre nom', { autoComplete: 'name', maxLength: 80, required: true })}
            {champ('etablissement', contact ? 'Établissement (si vous en avez un)' : 'Nom de l’établissement', { autoComplete: 'organization', maxLength: 80 })}
          </div>
          <div className="qpl-form-deux">
            <label className="qpl-form-champ">
              <span>Métier</span>
              <select name="metier" value={f.metier} onChange={maj('metier')}>
                <option value="">Choisir…</option>
                {SOLUTIONS.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
                <option value="autre">Autre</option>
              </select>
            </label>
            {champ('ville', 'Ville et pays', { placeholder: 'Pointe-Noire, Congo', maxLength: 80, autoComplete: 'address-level2' })}
          </div>
          <div className="qpl-form-deux">
            {champ('telephone', 'Téléphone ou WhatsApp', { type: 'tel', placeholder: '+242 06 123 45 67', maxLength: 25, autoComplete: 'tel' })}
            {champ('email', 'E-mail', { type: 'email', maxLength: 120, autoComplete: 'email' })}
          </div>
          <label className={`qpl-form-champ ${erreurs.message ? 'erreur' : ''}`}>
            <span>{contact ? 'Votre question' : 'Un mot pour nous (facultatif)'}</span>
            <textarea name="message" rows={4} maxLength={800} value={f.message} onChange={maj('message')} aria-invalid={Boolean(erreurs.message)} />
            {erreurs.message && <small role="alert">{erreurs.message}</small>}
          </label>
          {erreurEnvoi && <p className="qpl-form-erreur" role="alert">{erreurEnvoi}</p>}
          <button type="submit" className="qpl-btn principal grand" disabled={envoi}>{envoi ? 'Envoi…' : contact ? 'Envoyer ma question' : 'Envoyer ma demande'} <Icone nom="chevron" taille={18} /></button>
          {pret && (
            <div className="qpl-form-suite" role="status">
              <p><b>Votre application e-mail s’ouvre avec le message prêt.</b> Il ne reste qu’à appuyer sur « Envoyer ».</p>
              <p>Rien ne s’ouvre ? Copiez le message et envoyez-le à <a href={mailto}>{CONTACT_QRPOINT.email}</a>.</p>
              <button type="button" className="qpl-btn petit" onClick={copier}><Icone nom="copier" taille={16} /> {copie ? 'Message copié' : 'Copier le message'}</button>
            </div>
          )}
          <p className="qpl-form-note">Vos informations servent seulement à vous répondre. <a href="#/confidentialite">Confidentialité</a></p>
        </form>
        )}
        <aside className="qpl-demande-cote">
          <h2>Comment ça se passe</h2>
          <ol>
            <li><b>Vous envoyez la demande.</b> Une minute suffit.</li>
            <li><b>On prépare votre espace.</b> L’équipe {EDITEUR_QRPOINT} vous envoie un identifiant et un mot de passe provisoire.</li>
            <li><b>Vous choisissez votre mot de passe</b> à la première connexion.</li>
            <li><b>Vous créez votre premier QR code.</b> Quelques minutes, sans rien installer.</li>
          </ol>
          <p className="qpl-demande-deja">Vous avez déjà un accès ? <a href="#/connexion">Se connecter</a></p>
          <p className="qpl-demande-mail"><Icone nom="message" taille={16} /> <a href={lienWhatsAppQrPoint()} target="_blank" rel="noreferrer">WhatsApp : {CONTACT_QRPOINT.telephone}</a></p>
          <p className="qpl-demande-mail"><Icone nom="message" taille={16} /> <a href={`mailto:${CONTACT_QRPOINT.email}`}>{CONTACT_QRPOINT.email}</a></p>
        </aside>
      </div>
    </Cadre>
  );
}

export function Conditions() {
  return (
    <Cadre titre="Conditions d’utilisation" sousTitre="Les règles simples pour utiliser QR Point." etroit>
      <div className="qpl-texte">
        <p><small>Dernière mise à jour : 30 novembre 2026</small></p>
        <h2>1. Le service</h2>
        <p>QR Point est un service d’{EDITEUR_QRPOINT}. Il permet de créer des QR codes, des pages mobiles, de recevoir des avis et de voir des statistiques de scans.</p>
        <h2>2. Votre accès</h2>
        <p>Les accès sont ouverts par l’équipe {EDITEUR_QRPOINT}. Vous gardez votre mot de passe pour vous. Vous êtes responsable de ce qui est fait avec votre compte.</p>
        <h2>3. Ce qui est interdit</h2>
        <p>Il est interdit d’utiliser QR Point pour tromper des personnes (fausses pages de paiement, vol de mots de passe), pour diffuser des contenus illégaux, haineux ou dangereux, ou pour envoyer des messages en masse à des personnes qui ne l’ont pas demandé. Un QR code qui sert à cela peut être suspendu sans préavis.</p>
        <h2>4. Vos contenus</h2>
        <p>Vos textes, logos et images restent à vous. Vous nous autorisez seulement à les afficher pour faire marcher vos QR codes et vos pages.</p>
        <h2>5. Les offres</h2>
        <p>QR Point coûte 25 000 FCFA pour 12 mois, le même prix pour tous les métiers. Le paiement se fait en une fois, à la commande (espèces contre reçu ou Mobile Money) ; aucun paiement en ligne n’est demandé. Le renouvellement coûte 25 000 FCFA par an. Sans renouvellement, l’accès est suspendu, sans que vos données soient effacées.</p>
        <h2>6. Disponibilité</h2>
        <p>Nous faisons le maximum pour que vos QR codes marchent tout le temps, mais une coupure reste possible (réseau, hébergeur). Nous ne pouvons pas promettre un service sans aucune interruption.</p>
        <h2>7. Contact</h2>
        <p>Une question sur ces règles : <a href={`mailto:${CONTACT_QRPOINT.email}`}>{CONTACT_QRPOINT.email}</a> ou {CONTACT_QRPOINT.telephone} (appel et WhatsApp).</p>
      </div>
    </Cadre>
  );
}

export function Confidentialite() {
  return (
    <Cadre titre="Confidentialité" sousTitre="Ce que QR Point garde, et ce qu’il ne garde pas." etroit>
      <div className="qpl-texte">
        <p><small>Dernière mise à jour : 30 novembre 2026</small></p>
        <h2>Quand un client scanne un QR code</h2>
        <p>Nous comptons le scan : la date, l’heure et le type d’appareil (téléphone, tablette, ordinateur). Nous ne gardons <b>pas</b> la position GPS, ni le nom, ni le numéro de la personne qui scanne. Nous ne montrons jamais d’adresse IP aux établissements.</p>
        <h2>Quand un client laisse un avis</h2>
        <p>Nous gardons la note, les sujets cochés et le petit mot. L’avis est anonyme, sauf si la personne écrit elle-même son nom.</p>
        <h2>Quand un client s’inscrit sur une page</h2>
        <p>Il donne lui-même son nom, son WhatsApp ou son e-mail, avec son accord. Seul l’établissement concerné voit ces informations. Il ne doit pas les utiliser pour envoyer des messages en masse non désirés.</p>
        <h2>Les comptes des établissements</h2>
        <p>Nous gardons le nom, l’e-mail ou l’identifiant et les réglages de l’établissement. Les mots de passe sont chiffrés : personne chez {EDITEUR_QRPOINT} ne peut les lire.</p>
        <h2>Partage</h2>
        <p>Nous ne vendons aucune donnée. Les données sont hébergées chez nos prestataires techniques (base de données et hébergement du site), seulement pour faire marcher le service.</p>
        <h2>Vos droits</h2>
        <p>Vous pouvez demander à voir, corriger ou supprimer vos informations : <a href={`mailto:${CONTACT_QRPOINT.email}`}>{CONTACT_QRPOINT.email}</a> ou {CONTACT_QRPOINT.telephone} (appel et WhatsApp).</p>
      </div>
    </Cadre>
  );
}

export default function PageInfo({ page, donnees = null }) {
  if (page === 'conditions') return <Conditions />;
  if (page === 'confidentialite') return <Confidentialite />;
  if (page === 'inscription') return <React.Suspense fallback={null}><Inscription donnees={donnees} /></React.Suspense>;
  return <DemandeAcces key={page} contact={page === 'contact'} donnees={donnees} />;
}
