import React, { lazy, useState } from 'react';
import { nomUtilisateur, useEspace } from '../noyau/espace.jsx';
import { Bouton, Champ, Erreur, lireImageReduite } from '../ui/composants.jsx';
import { EDITEUR_QRPOINT, NOM_QRPOINT, SITE_QRPOINT } from './marque.js';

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
