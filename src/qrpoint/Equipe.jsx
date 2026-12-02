// Équipe QR Point (version finale, migration 20261202000100) : le gérant ajoute une personne avec un identifiant et un
// mot de passe provisoire, choisit son rôle (gérant ou responsable) et peut couper ou rouvrir son accès.
// La base garde le vrai verrou : un membre d'un espace QR Point n'a jamais que les droits QR Point.
import React, { useState } from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { Bouton, Champ, Erreur, Modale, Squelette } from '../ui/composants.jsx';
import { CopierTexte } from '../modules/etablissement/Equipe.jsx';
import { erreurNouveauMotDePasse } from './Connexion.jsx';
import { NOM_QRPOINT } from './marque.js';

export const ROLES_EQUIPE_QRPOINT = [
  ['gerant', 'Gérant', 'Tout faire, y compris gérer l’équipe'],
  ['responsable', 'Responsable', 'QR codes, pages, statistiques, avis, clients et fidélité'],
];
const nomRole = (id) => ROLES_EQUIPE_QRPOINT.find(([r]) => r === id)?.[1] ?? id;

export const identifiantAffiche = (email) => (String(email ?? '').endsWith('@identifiants.agence-elite.fr') ? email.split('@')[0] : email);

export function messageAccesQrPoint({ etablissement, identifiant, motDePasse, lien }) {
  return `Bonjour, votre accès à « ${etablissement} » sur ${NOM_QRPOINT} est prêt.\n\n`
    + `Site : ${lien}\n`
    + `Identifiant : ${identifiant}\n`
    + `Mot de passe provisoire : ${motDePasse}\n\n`
    + 'À la première connexion, vous choisirez votre propre mot de passe.';
}

function NouveauMembre({ onFermer, onCree }) {
  const { api, etablissement } = useEspace();
  const [v, setV] = useState({ nom: '', identifiant: '', mdp: '', role: 'responsable' });
  const [cree, setCree] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const changer = (c) => (e) => setV((x) => ({ ...x, [c]: e.target.value }));
  const creer = async (e) => {
    e.preventDefault();
    setErreur('');
    const faible = erreurNouveauMotDePasse(v.mdp, v.mdp);
    if (faible) return setErreur(faible);
    setEnvoi(true);
    try {
      const r = await api.rpc('creer_membre_sans_email', {
        p_etablissement_id: etablissement.id, p_identifiant: v.identifiant.trim(), p_nom: v.nom.trim(), p_role_id: v.role,
        p_mot_de_passe_temporaire: v.mdp, p_hubs: null,
      });
      setCree({ identifiant: r?.identifiant ?? v.identifiant.trim(), motDePasse: v.mdp });
      onCree();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
    return undefined;
  };
  const lien = `${window.location.origin}${window.location.pathname}#/connexion`;
  return (
    <Modale titre="Ajouter une personne" onFermer={onFermer}>
      {cree ? (
        <div className="formulaire">
          <p>Le compte <strong>{cree.identifiant}</strong> est prêt. Envoyez-lui ce message (WhatsApp, SMS…) :</p>
          <CopierTexte texte={messageAccesQrPoint({ etablissement: etablissement.nom, identifiant: cree.identifiant, motDePasse: cree.motDePasse, lien })} />
          <div className="actions"><Bouton variante="principal" onClick={onFermer}>Terminé</Bouton></div>
        </div>
      ) : (
        <form className="formulaire" onSubmit={creer}>
          <Champ libelle="Nom et prénom"><input required maxLength={80} value={v.nom} onChange={changer('nom')} autoFocus /></Champ>
          <Champ libelle="Identifiant" aide="Lettres, chiffres, point ou tiret. Ex. : awa.mbemba">
            <input required maxLength={40} value={v.identifiant} onChange={changer('identifiant')} autoCapitalize="none" autoComplete="off" />
          </Champ>
          <Champ libelle="Mot de passe provisoire" aide="8 caractères au moins, avec une lettre et un chiffre. La personne le changera à sa première connexion.">
            <input required minLength={8} maxLength={72} value={v.mdp} onChange={changer('mdp')} autoComplete="new-password" />
          </Champ>
          <Champ libelle="Rôle">
            <select value={v.role} onChange={changer('role')}>
              {ROLES_EQUIPE_QRPOINT.map(([id, nom, detail]) => <option key={id} value={id}>{nom} : {detail}</option>)}
            </select>
          </Champ>
          <Erreur message={erreur} />
          <div className="actions">
            <Bouton type="button" onClick={onFermer}>Annuler</Bouton>
            <Bouton type="submit" variante="principal" chargement={envoi}>Créer le compte</Bouton>
          </div>
        </form>
      )}
    </Modale>
  );
}

export default function EquipeQrPoint() {
  const { api, etablissement, notifier } = useEspace();
  const [ajout, setAjout] = useState(false);
  const [erreurAction, setErreurAction] = useState('');
  const { donnees, chargement, erreur, recharger } = useDonnees(
    () => api.rpc('equipe_etablissement', { p_etablissement_id: etablissement.id }),
    [etablissement.id],
  );
  const basculer = async (m) => {
    setErreurAction('');
    try {
      await api.rpc('modifier_membre', {
        p_etablissement_id: etablissement.id, p_user_id: m.user_id, p_role_id: m.role_id,
        p_permissions_ajustees: m.permissions_ajustees ?? {}, p_actif: !m.actif,
      });
      notifier?.(m.actif ? 'Accès coupé' : 'Accès rouvert');
      recharger();
    } catch (e) {
      setErreurAction(e.message);
    }
  };
  if (chargement && !donnees) return <Squelette lignes={4} />;
  if (erreur) return <Erreur message={/Permission/.test(String(erreur)) ? 'Seul un gérant peut voir l’équipe.' : String(erreur)} />;
  const membres = donnees?.membres ?? [];
  return (
    <div className="qp-equipe">
      <section className="qp-carte" aria-labelledby="qp-equipe-titre">
        <div className="qp-equipe-tete">
          <h2 id="qp-equipe-titre">Les personnes de {etablissement.nom}</h2>
          <Bouton variante="principal" icone="plus" onClick={() => setAjout(true)}>Ajouter une personne</Bouton>
        </div>
        <p className="texte-doux">Chaque personne a son propre identifiant. Elle voit seulement cet établissement et seulement QR Point.</p>
        <ul className="qp-equipe-liste">
          {membres.map((m) => (
            <li key={m.user_id} className={m.actif ? '' : 'inactif'}>
              <span>
                <strong>{m.nom || identifiantAffiche(m.email)}</strong>
                <small className="texte-doux">{identifiantAffiche(m.email)} · {nomRole(m.role_id)}{m.actif ? '' : ' · accès coupé'}{m.moi ? ' · vous' : ''}</small>
              </span>
              {!m.moi && <Bouton onClick={() => basculer(m)}>{m.actif ? 'Couper l’accès' : 'Rouvrir l’accès'}</Bouton>}
            </li>
          ))}
        </ul>
        <Erreur message={erreurAction} />
      </section>
      {ajout && <NouveauMembre onFermer={() => setAjout(false)} onCree={recharger} />}
    </div>
  );
}
