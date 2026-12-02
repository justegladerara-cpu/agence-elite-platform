import React, { useMemo, useRef, useState } from 'react';
import { Icone, lireImageReduite } from '../../ui/composants.jsx';
import { lireParametres } from '../../noyau/routes.js';
import { EDITEUR_QRPOINT } from '../marque.js';
import { CONTACT_QRPOINT, SOLUTIONS, lienWhatsAppQrPoint } from './contenu.js';
import { Cadre } from './PagesInfo.jsx';

// Inscription d'un commerce (#/inscription), sans compte : fiche + dépôt du menu (photos ou PDF), du logo et de photos.
// Rien n'est activé automatiquement : l'équipe prépare la page, envoie l'aperçu, encaisse puis active (écran
// d'administration « QR Point : inscriptions et paiements »). Fonctions de la base : migration 20261202000200.

export const MAX_FICHIERS = 12;
const MAX_PDF = 5 * 1024 * 1024;
const TYPES_IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
// Taille des images après réduction : le menu doit rester lisible, le logo et les photos peuvent être plus petits.
const TAILLE_IMAGE = { menu: 1600, logo: 600, photo: 1000 };
const SORTES = [
  { id: 'menu', libelle: 'Votre menu ou vos prix', aide: 'Photos des pages ou fichier PDF. Le plus important.', accept: 'image/*,application/pdf', multiple: true },
  { id: 'logo', libelle: 'Votre logo (facultatif)', aide: 'Une photo ou une image suffit.', accept: 'image/*', multiple: false },
  { id: 'photo', libelle: 'Photos de vos plats, produits ou de la salle (facultatif)', aide: 'Jusqu’à 6 photos, elles rendent la page plus belle.', accept: 'image/*', multiple: true },
];

export function erreursInscription(f) {
  const e = {};
  if (String(f.etablissement ?? '').trim().length < 2) e.etablissement = 'Écrivez le nom de votre commerce';
  if (String(f.nom ?? '').trim().length < 2) e.nom = 'Écrivez votre nom';
  if (String(f.telephone ?? '').replace(/\D/g, '').length < 8) e.telephone = 'Écrivez votre numéro WhatsApp (avec l’indicatif)';
  const mail = String(f.email ?? '').trim();
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) e.email = 'Cette adresse e-mail paraît fausse';
  return e;
}

const lireDataUrl = (fichier) => new Promise((resoudre, rejeter) => {
  const lecteur = new FileReader();
  lecteur.onerror = () => rejeter(new Error('Fichier illisible'));
  lecteur.onload = () => resoudre(lecteur.result);
  lecteur.readAsDataURL(fichier);
});

// Prépare un fichier pour l'envoi : image réduite en JPEG, PDF gardé tel quel (5 Mo au plus).
export async function preparerFichier(fichier, sorte, { reduire = lireImageReduite, lire = lireDataUrl } = {}) {
  if (fichier.type === 'application/pdf') {
    if (sorte !== 'menu') throw new Error('Le PDF est accepté seulement pour le menu');
    if (fichier.size > MAX_PDF) throw new Error(`${fichier.name} : PDF trop lourd (5 Mo au plus). Envoyez des photos des pages.`);
    return { sorte, nom: fichier.name, contenu: await lire(fichier) };
  }
  if (!TYPES_IMAGES.includes(fichier.type) && !/^image\//.test(fichier.type)) throw new Error(`${fichier.name} : envoyez une photo ou un PDF`);
  return { sorte, nom: fichier.name.replace(/\.[^.]+$/, '') + '.jpg', contenu: await reduire(fichier, TAILLE_IMAGE[sorte] ?? 1000) };
}

const taille = (o) => (o < 1024 * 1024 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`);

function Depot({ sorte, fichiers, onAjouter, onRetirer, plein }) {
  const entree = useRef(null);
  const miens = fichiers.filter((x) => x.sorte === sorte.id);
  return (
    <div className="qpl-depot">
      <div className="qpl-depot-tete">
        <b>{sorte.libelle}</b>
        <small>{sorte.aide}</small>
      </div>
      {miens.length > 0 && (
        <ul className="qpl-depot-liste">
          {miens.map((x) => (
            <li key={x.cle}>
              {x.apercu ? <img src={x.apercu} alt="" /> : <span className="qpl-depot-pdf">PDF</span>}
              <span>{x.fichier.name}<small>{taille(x.fichier.size)}</small></span>
              <button type="button" onClick={() => onRetirer(x.cle)} aria-label={`Retirer ${x.fichier.name}`}><Icone nom="fermer" taille={14} /></button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={entree} type="file" accept={sorte.accept} multiple={sorte.multiple} hidden
        aria-label={sorte.libelle}
        onChange={(e) => { onAjouter(sorte.id, Array.from(e.target.files ?? [])); e.target.value = ''; }}
      />
      {(!miens.length || sorte.multiple) && (
        <button type="button" className="qpl-btn petit" onClick={() => entree.current?.click()} disabled={plein}>
          <Icone nom="plus" taille={16} /> {miens.length ? 'Ajouter encore' : sorte.id === 'menu' ? 'Ajouter mon menu' : 'Ajouter'}
        </button>
      )}
    </div>
  );
}

export default function Inscription({ donnees = null }) {
  const params = useMemo(() => lireParametres(), []);
  const [f, setF] = useState(() => ({
    etablissement: '', metier: SOLUTIONS.some((s) => s.id === params.get('metier')) ? params.get('metier') : '',
    ville: '', adresse: '', nom: '', telephone: '', email: '', message: '', site: '',
  }));
  const [fichiers, setFichiers] = useState([]);
  const [erreurs, setErreurs] = useState({});
  const [etat, setEtat] = useState({ envoi: false, progression: '', erreur: '', fin: null });
  const maj = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const ajouter = (sorte, liste) => {
    setFichiers((avant) => {
      const places = MAX_FICHIERS - avant.length;
      const photos = avant.filter((x) => x.sorte === 'photo').length;
      let nouveaux = liste.slice(0, Math.max(0, places)).map((fichier, i) => ({
        cle: `${Date.now()}-${i}-${fichier.name}`, sorte, fichier,
        apercu: /^image\//.test(fichier.type) && typeof URL?.createObjectURL === 'function' ? URL.createObjectURL(fichier) : '',
      }));
      if (sorte === 'photo') nouveaux = nouveaux.slice(0, Math.max(0, 6 - photos));
      if (sorte === 'logo') return [...avant.filter((x) => x.sorte !== 'logo'), ...nouveaux.slice(0, 1)];
      return [...avant, ...nouveaux];
    });
  };
  const retirer = (cle) => setFichiers((avant) => avant.filter((x) => x.cle !== cle));

  const envoyer = async (e) => {
    e.preventDefault();
    if (etat.envoi) return;
    const er = erreursInscription(f);
    setErreurs(er);
    if (Object.keys(er).length) {
      document.querySelector(`[name="${Object.keys(er)[0]}"]`)?.focus();
      return;
    }
    if (typeof donnees?.rpc !== 'function') {
      setEtat({ envoi: false, progression: '', erreur: 'Connexion impossible pour le moment. Réessayez dans un instant.', fin: null });
      return;
    }
    setEtat({ envoi: true, progression: 'Envoi de votre fiche…', erreur: '', fin: null });
    let dossier;
    try {
      dossier = await donnees.rpc('qrpoint_inscrire', { p: f });
    } catch (err) {
      setEtat({ envoi: false, progression: '', erreur: err.message, fin: null });
      return;
    }
    const rates = [];
    for (let i = 0; i < fichiers.length; i += 1) {
      const x = fichiers[i];
      setEtat((s) => ({ ...s, progression: `Envoi des fichiers : ${i + 1} sur ${fichiers.length}…` }));
      try {
        const pret = await preparerFichier(x.fichier, x.sorte);
        await donnees.rpc('qrpoint_inscription_fichier', { p_jeton: dossier.jeton, p: pret });
      } catch (err) {
        rates.push(`${x.fichier.name} (${err.message})`);
      }
    }
    setEtat({ envoi: false, progression: '', erreur: '', fin: { numero: dossier.numero, envoyes: fichiers.length - rates.length, rates } });
    window.scrollTo?.(0, 0);
  };

  const champ = (k, libelle, props = {}) => (
    <label className={`qpl-form-champ ${erreurs[k] ? 'erreur' : ''}`}>
      <span>{libelle}</span>
      <input name={k} value={f[k]} onChange={maj(k)} aria-invalid={Boolean(erreurs[k])} aria-describedby={erreurs[k] ? `er-${k}` : undefined} {...props} />
      {erreurs[k] && <small id={`er-${k}`} role="alert">{erreurs[k]}</small>}
    </label>
  );

  if (etat.fin) {
    const { numero, envoyes, rates } = etat.fin;
    return (
      <Cadre titre="Inscription reçue" sousTitre="Merci ! Votre dossier est entre de bonnes mains." etroit>
        <div className="qpl-form qpl-form-merci qpl-inscription-fin" role="status">
          <p className="qpl-dossier">Votre numéro de dossier<b>{numero}</b></p>
          <p>{envoyes ? `${envoyes} fichier${envoyes > 1 ? 's' : ''} bien reçu${envoyes > 1 ? 's' : ''}.` : 'Aucun fichier joint : envoyez votre menu sur WhatsApp en rappelant ce numéro.'}</p>
          {rates.length > 0 && (
            <div className="qpl-form-erreur" role="alert">
              <p>Ces fichiers ne sont pas passés : envoyez-les sur WhatsApp avec votre numéro de dossier.</p>
              <ul>{rates.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          )}
          <h2>La suite</h2>
          <ol className="qpl-etapes-fin">
            <li><b>On prépare votre page</b> avec votre menu et vos photos.</li>
            <li><b>Vous recevez l’aperçu sur WhatsApp</b> : vous voyez votre page avant de payer.</li>
            <li><b>Elle vous plaît ?</b> Vous payez 25 000 FCFA pour 12 mois (espèces contre reçu ou Mobile Money) et on l’active.</li>
          </ol>
          <p><a className="qpl-btn principal" href={lienWhatsAppQrPoint(`Bonjour, voici les fichiers de mon dossier QR Point ${numero}.`)} target="_blank" rel="noreferrer">Envoyer d’autres photos sur WhatsApp</a></p>
          <p>Notre numéro (appel et WhatsApp) : <b>{CONTACT_QRPOINT.telephone}</b></p>
          <p><a className="qpl-btn" href="#/">Retour à l’accueil</a></p>
        </div>
      </Cadre>
    );
  }

  const plein = fichiers.length >= MAX_FICHIERS;
  return (
    <Cadre
      titre="Inscrivez votre commerce"
      sousTitre="Deux minutes : vos coordonnées et une photo de votre menu. On prépare votre page, vous la voyez avant de payer."
    >
      <div className="qpl-demande">
        <form className="qpl-form qpl-inscription" onSubmit={envoyer} noValidate>
          <h2 className="qpl-form-titre">1. Votre commerce</h2>
          <div className="qpl-form-deux">
            {champ('etablissement', 'Nom du commerce', { autoComplete: 'organization', maxLength: 80, required: true })}
            <label className="qpl-form-champ">
              <span>Métier</span>
              <select name="metier" value={f.metier} onChange={maj('metier')}>
                <option value="">Choisir…</option>
                {SOLUTIONS.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
                <option value="autre">Autre</option>
              </select>
            </label>
          </div>
          <div className="qpl-form-deux">
            {champ('ville', 'Ville', { placeholder: 'Pointe-Noire', maxLength: 80, autoComplete: 'address-level2' })}
            {champ('adresse', 'Quartier ou adresse (facultatif)', { maxLength: 200, autoComplete: 'street-address' })}
          </div>
          <h2 className="qpl-form-titre">2. Vous</h2>
          <div className="qpl-form-deux">
            {champ('nom', 'Votre nom', { autoComplete: 'name', maxLength: 80, required: true })}
            {champ('telephone', 'Numéro WhatsApp', { type: 'tel', placeholder: '+242 06 123 45 67', maxLength: 25, autoComplete: 'tel', required: true })}
          </div>
          {champ('email', 'E-mail (facultatif)', { type: 'email', maxLength: 120, autoComplete: 'email' })}
          <h2 className="qpl-form-titre">3. Votre menu et vos photos</h2>
          {SORTES.map((s) => <Depot key={s.id} sorte={s} fichiers={fichiers} onAjouter={ajouter} onRetirer={retirer} plein={plein} />)}
          <p className="qpl-form-note">{fichiers.length} / {MAX_FICHIERS} fichiers. Pas de photo sous la main ? Envoyez la fiche, vous pourrez nous l’envoyer sur WhatsApp.</p>
          <label className="qpl-form-champ">
            <span>Un mot pour nous (facultatif)</span>
            <textarea name="message" rows={3} maxLength={1000} value={f.message} onChange={maj('message')} placeholder="Ex. : on livre à domicile, ouvert jusqu’à minuit…" />
          </label>
          <label className="qpl-piege" aria-hidden="true">Site<input name="site" tabIndex={-1} autoComplete="off" value={f.site} onChange={maj('site')} /></label>
          {etat.erreur && <p className="qpl-form-erreur" role="alert">{etat.erreur}</p>}
          <button type="submit" className="qpl-btn principal grand" disabled={etat.envoi}>
            {etat.envoi ? etat.progression : 'Envoyer mon inscription'} <Icone nom="chevron" taille={18} />
          </button>
          <p className="qpl-form-note">Rien à payer maintenant. Vos informations servent seulement à préparer votre page. <a href="#/confidentialite">Confidentialité</a></p>
        </form>
        <aside className="qpl-demande-cote">
          <h2>Comment ça se passe</h2>
          <ol>
            <li><b>Vous envoyez votre menu.</b> Une photo suffit, même prise au téléphone.</li>
            <li><b>On fait tout le travail.</b> L’équipe {EDITEUR_QRPOINT} crée votre page, votre menu en ligne et vos QR codes.</li>
            <li><b>Vous voyez votre page avant de payer.</b> L’aperçu arrive sur WhatsApp.</li>
            <li><b>Elle vous plaît ?</b> 25 000 FCFA pour 12 mois, et c’est en ligne.</li>
          </ol>
          <p className="qpl-demande-deja">Vous avez déjà un accès ? <a href="#/connexion">Se connecter</a></p>
<p className="qpl-demande-mail"><Icone nom="message" taille={16} /> <a href={lienWhatsAppQrPoint()} target="_blank" rel="noreferrer">WhatsApp : {CONTACT_QRPOINT.telephone}</a></p>
          <p className="qpl-demande-mail"><Icone nom="message" taille={16} /> <a href={`mailto:${CONTACT_QRPOINT.email}`}>{CONTACT_QRPOINT.email}</a></p>
        </aside>
      </div>
    </Cadre>
  );
}
