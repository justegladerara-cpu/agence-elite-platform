import React, { lazy, useEffect, useState } from 'react';
import { nomUtilisateur, useEspace } from '../noyau/espace.jsx';
import { Bouton, Champ, Erreur, lireImageReduite } from '../ui/composants.jsx';
import { EDITEUR_QRPOINT, NOM_QRPOINT, SITE_QRPOINT } from './marque.js';
import { OFFRE_QRPOINT, prixQrPoint } from './offres.js';

const QrCodes = lazy(() => import('../modules/caisse/QrCodes.jsx'));

// Réglages de QR Point : style par défaut et logo des QR codes (écran de la plateforme), l'établissement, le compte.
export default function Reglages({ naviguer }) {
  const { api, etablissement, utilisateur, contexte, notifier } = useEspace();
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const changer = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      await api.changerMotDePasse(mdp);
      setMdp('');
      notifier('Mot de passe changé');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  };
  return (
    <div className="qp-reglages">
      <MonOffre />
      <MaMarque />
      <QrCodes key={etablissement.id} naviguer={naviguer} integre vue="style" sansTables />
      <div className="qp-deux">
        <MonEtablissement />
        <section className="qp-carte">
          <h2>Mon compte</h2>
          <dl className="qp-infos">
            <dt>Nom</dt><dd>{nomUtilisateur(utilisateur, '—')}</dd>
            <dt>E-mail</dt><dd>{utilisateur?.email ?? contexte.compte?.identifiant ?? '—'}</dd>
          </dl>
          {typeof api.changerMotDePasse === 'function' && (
            <form className="formulaire" onSubmit={changer}>
              <Champ libelle="Nouveau mot de passe" aide="8 caractères au moins">
                <input type="password" minLength={8} required autoComplete="new-password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
              </Champ>
              <Erreur message={erreur} />
              <Bouton type="submit" chargement={enCours}>Changer le mot de passe</Bouton>
            </form>
          )}
        </section>
      </div>
      <p className="texte-doux qp-apropos">{NOM_QRPOINT} est un produit {EDITEUR_QRPOINT} · <a className="lien" href={SITE_QRPOINT} target="_blank" rel="noopener noreferrer">{SITE_QRPOINT.replace('https://', '')}</a></p>
    </div>
  );
}

// Nom, téléphone, couleur et logo : modifiables ici seulement pour un établissement QR Point. Un établissement qui a
// aussi le logiciel de gestion les change dans son logiciel (ils servent aussi aux reçus et factures).
function MonEtablissement() {
  const { api, etablissement, peut, notifier, recharger } = useEspace();
  const id = etablissement.identite ?? {};
  const qrPoint = etablissement.solution_id === 'qrpoint';
  const modifiable = qrPoint && peut('etablissement.modifier');
  const [v, setV] = useState({ nom_commercial: id.nom_commercial ?? etablissement.nom, telephone: id.telephone ?? '', couleur_principale: id.couleur_principale ?? '#5b3df5', logo_url: id.logo_url ?? '' });
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      // La fonction remplace toute l'identité : on renvoie aussi les champs non affichés, sans les changer.
      const { etablissement_id: _e, modifie_le: _m, ...reste } = id;
      await api.rpc('enregistrer_identite', { p_etablissement_id: etablissement.id, p_identite: { ...reste, ...v } });
      notifier('Établissement enregistré');
      await recharger();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  };
  return (
    <section className="qp-carte">
      <h2>Mon établissement</h2>
      {!modifiable ? (
        <>
          <dl className="qp-infos">
            <dt>Nom</dt><dd>{etablissement.nom}</dd>
            {etablissement.ville && <><dt>Ville</dt><dd>{etablissement.ville}</dd></>}
            <dt>Formule</dt><dd>{qrPoint ? `${NOM_QRPOINT} · 25 000 FCFA pour 12 mois` : `Comprise dans votre logiciel ${EDITEUR_QRPOINT}`}</dd>
          </dl>
          <small className="texte-doux">{qrPoint ? 'Seul le responsable peut changer ces informations.' : 'Le nom et le logo se changent dans votre logiciel (ils servent aussi aux reçus).'}</small>
        </>
      ) : (
        <form className="formulaire" onSubmit={enregistrer}>
          <Champ libelle="Nom affiché aux clients"><input required maxLength={120} value={v.nom_commercial} onChange={(e) => setV({ ...v, nom_commercial: e.target.value })} /></Champ>
          <Champ libelle="Téléphone"><input inputMode="tel" maxLength={40} value={v.telephone} onChange={(e) => setV({ ...v, telephone: e.target.value })} /></Champ>
          <div className="grille-champs">
            <Champ libelle="Couleur"><input type="color" value={v.couleur_principale || '#5b3df5'} onChange={(e) => setV({ ...v, couleur_principale: e.target.value })} /></Champ>
            <Champ libelle="Logo" aide="Il peut aller au centre de vos QR codes">
              <input type="file" accept="image/*" onChange={async (e) => {
                const fichier = e.target.files?.[0];
                if (!fichier) return;
                try {
                  setV({ ...v, logo_url: await lireImageReduite(fichier, 300) });
                } catch (err) {
                  setErreur(err.message);
                }
              }} />
            </Champ>
          </div>
          {v.logo_url && <img className="qp-logo-apercu" src={v.logo_url} alt="Logo" />}
          <Erreur message={erreur} />
          <Bouton type="submit" variante="principal" chargement={enCours}>Enregistrer</Bouton>
        </form>
      )}
    </section>
  );
}

// Mon offre : l'offre unique QR Point (25 000 FCFA pour 12 mois), avec la liste des fonctions lue dans la base.
// Avant la mise à jour de la base, la liste vient de offres.js.
export function MonOffre() {
  const { api, etablissement } = useEspace();
  const [offre, setOffre] = useState(null);
  useEffect(() => {
    let actif = true;
    api.rpc('qrpoint_mon_offre', { p_etablissement_id: etablissement.id })
      .then((o) => actif && setOffre(o))
      .catch(() => actif && setOffre({ fonctions: null }));
    return () => { actif = false; };
  }, [api, etablissement.id]);
  // Seulement pour un établissement QR Point (pas pour un client d'une offre Agence Elite).
  if (!offre || (etablissement.solution_id && etablissement.solution_id !== 'qrpoint')) return null;
  const fonctions = offre.fonctions ?? OFFRE_QRPOINT.fonctions.map((f) => ({ id: f.texte, libelle: f.texte, permise: true, etat: f.etat }));
  return (
    <section className="qp-carte qp-offre" aria-labelledby="qp-offre-titre">
      <h2 id="qp-offre-titre">Mon offre</h2>
      <div className="qp-offre-tete">
        <span className="qp-offre-nom">{OFFRE_QRPOINT.nom}</span>
        <span className="qp-offre-badge premium">{prixQrPoint(OFFRE_QRPOINT)} {OFFRE_QRPOINT.periode}</span>
      </div>
      {offre.limites?.qr_codes != null && <p className="texte-doux">{offre.qr_codes ?? 0} QR code(s) sur {offre.limites.qr_codes} possibles.</p>}
      <ul>
        {fonctions.map((f) => (
          <li key={f.id} className={f.permise ? '' : 'non'}>
            <span aria-hidden="true">{f.permise ? '✓' : '○'}</span> {f.libelle}
            {!f.permise && <small>à activer</small>}
          </li>
        ))}
      </ul>
      <p className="texte-doux">Renouvellement : {prixQrPoint(OFFRE_QRPOINT)} par an. Besoin d’aide ? L’équipe {EDITEUR_QRPOINT} vous répond.</p>
    </section>
  );
}

// Votre marque seule : retirer la petite signature « Fait avec QR Point » des pages vues par les clients.
export function MaMarque() {
  const { api, etablissement } = useEspace();
  const [sans, setSans] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  useEffect(() => {
    let actif = true;
    Promise.resolve()
      .then(() => api.lire('qrpoint_marque', { eq: { etablissement_id: etablissement.id } }))
      .then((r) => actif && setSans(Boolean((Array.isArray(r) ? r[0] : r)?.sans_signature)))
      .catch(() => actif && setSans(false));
    return () => { actif = false; };
  }, [api, etablissement.id]);
  if (sans === null || (etablissement.solution_id && etablissement.solution_id !== 'qrpoint')) return null;
  const changer = async (valeur) => {
    setEnvoi(true);
    setErreur('');
    try {
      await api.rpc('qrpoint_regler_signature', { p_etablissement_id: etablissement.id, p_sans_signature: valeur });
      setSans(valeur);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <section className="qp-carte" aria-labelledby="qp-marque-titre">
      <h2 id="qp-marque-titre">Votre marque seule</h2>
      <label className="case">
        <input type="checkbox" checked={sans} disabled={envoi} onChange={(e) => changer(e.target.checked)} />
        {' '}Retirer la mention « Fait avec QR Point » de mes pages
      </label>
      <p className="texte-doux">Vos clients ne voient plus que votre nom, votre logo et vos couleurs.</p>
      <Erreur message={erreur} />
    </section>
  );
}
