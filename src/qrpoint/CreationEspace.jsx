import React, { useState } from 'react';
import { Bouton, Champ, Erreur } from '../ui/composants.jsx';
import { CadreQrPoint } from './Connexion.jsx';

const ACTIVITES = ['Restaurant', 'Bar ou lounge', 'Hôtel', 'Boutique ou commerce', 'Salon (coiffure, beauté)', 'Entreprise ou bureau', 'Église ou association', 'Autre'];

// Création d'un établissement QR Point (gratuit) : nom, activité, ville. Fonction de base qrpoint_creer_espace.
export function CreationEspace({ donnees, premiere = false, onFait, onAnnuler, onDeconnexion }) {
  const [nom, setNom] = useState('');
  const [activite, setActivite] = useState(ACTIVITES[0]);
  const [ville, setVille] = useState('Brazzaville');
  const [pays, setPays] = useState('Congo');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const envoyer = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      await donnees.rpc('qrpoint_creer_espace', { p: { nom: nom.trim(), activite, ville: ville.trim(), pays: pays.trim() } });
      await donnees.attendreEcriture?.().catch(() => {});
      await onFait();
    } catch (err) {
      setErreur(/could not find the function|schema cache|does not exist/i.test(err.message)
        ? 'La création d’établissement n’est pas encore ouverte. Contactez Agence Elite : on le crée pour vous.'
        : err.message);
    } finally {
      setEnCours(false);
    }
  };
  const formulaire = (
    <form className="formulaire" onSubmit={envoyer}>
      <Champ libelle="Nom de l’établissement" aide="Comme vos clients le connaissent">
        <input required minLength={2} maxLength={120} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : Chez Maman Rose" />
      </Champ>
      <Champ libelle="Activité">
        <select value={activite} onChange={(e) => setActivite(e.target.value)}>
          {ACTIVITES.map((a) => <option key={a}>{a}</option>)}
        </select>
      </Champ>
      <div className="grille-champs">
        <Champ libelle="Ville"><input maxLength={80} value={ville} onChange={(e) => setVille(e.target.value)} /></Champ>
        <Champ libelle="Pays"><input maxLength={60} value={pays} onChange={(e) => setPays(e.target.value)} /></Champ>
      </div>
      <Erreur message={erreur} />
      <Bouton type="submit" variante="principal" chargement={enCours}>Créer mon établissement</Bouton>
      {onAnnuler && <button type="button" className="lien" onClick={onAnnuler}>Annuler</button>}
      {onDeconnexion && <button type="button" className="lien" onClick={onDeconnexion}>Se déconnecter</button>}
    </form>
  );
  if (premiere) {
    return (
      <CadreQrPoint titre="Votre établissement" sousTitre="C’est gratuit. Vous pourrez changer ces informations plus tard.">
        {formulaire}
      </CadreQrPoint>
    );
  }
  return (
    <div className="qp-carte qp-etroite">
      <h2>Ajouter un établissement</h2>
      <p className="texte-doux">Chaque établissement a ses propres QR codes, ses statistiques et ses avis.</p>
      {formulaire}
    </div>
  );
}
