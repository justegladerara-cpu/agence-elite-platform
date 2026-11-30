import React from 'react';
import { NOM_QRPOINT } from './marque.js';

// Compte « QR Point seulement » ouvert sur le logiciel de gestion : on lui montre le chemin de QR Point. Ce n'est pas
// la protection (la base lui refuse déjà caisse, ventes, factures, stock…), c'est juste la bonne porte.
export function VersQrPoint({ onDeconnexion }) {
  const adresse = `${window.location.origin}/qrpoint`;
  return (
    <div className="ecran-centre">
      <div className="carte vers-qrpoint" style={{ maxWidth: 440, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
        <img src="/qr-point/logo-qr-point-480.png" width="240" height="69" alt={NOM_QRPOINT} />
        <h1 style={{ margin: 0, fontSize: 22 }}>Votre compte est un compte {NOM_QRPOINT}</h1>
        <p className="texte-doux" style={{ margin: 0 }}>Vos QR codes, vos pages mobiles et vos avis sont dans {NOM_QRPOINT}.</p>
        <a className="bouton principal" href={adresse}>Ouvrir {NOM_QRPOINT}</a>
        <button type="button" className="lien" onClick={() => onDeconnexion()}>Se déconnecter</button>
      </div>
    </div>
  );
}
