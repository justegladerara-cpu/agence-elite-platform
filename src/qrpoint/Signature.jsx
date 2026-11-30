import React, { useEffect, useState } from 'react';
import { EDITEUR_QRPOINT, LOGOS_QRPOINT, NOM_QRPOINT, SITE_QRPOINT } from './marque.js';
import './signature.css';

// Logo officiel de QR Point (fichier image fourni, jamais redessiné). « variante » : horizontal (logo complet) ou
// symbole (le QR code seul). On donne une hauteur : la largeur suit, les proportions ne bougent jamais.
export function LogoQrPoint({ variante = 'horizontal', hauteur = 32, className = '', decoratif = false }) {
  const petit = hauteur <= 48;
  const logo = variante === 'symbole'
    ? (hauteur <= 32 ? LOGOS_QRPOINT.symbolePetit : LOGOS_QRPOINT.symbole)
    : (petit ? LOGOS_QRPOINT.horizontalPetit : LOGOS_QRPOINT.horizontal);
  const largeur = Math.round((hauteur * logo.largeur) / logo.hauteur);
  return (
    <img
      className={`logo-qrpoint logo-qrpoint-${variante} ${className}`}
      src={logo.src}
      width={largeur}
      height={hauteur}
      alt={decoratif ? '' : NOM_QRPOINT}
      decoding="async"
      draggable="false"
    />
  );
}

// Petite signature discrète en bas des pages vues par les clients (page mobile, avis, menu) : fait connaître QR Point
// sans prendre la place de l'identité de l'établissement (couleurs héritées de la page, pas de violet imposé).
// Seulement pour un établissement QR Point : jamais sur les pages des clients Agence Elite (The Dream, Hôtel 2i…).
export function SignatureQrPoint({ className = '', visible = false }) {
  if (!visible) return null;
  return (
    <p className={`signature-qrpoint ${className}`}>
      <a href={SITE_QRPOINT} target="_blank" rel="noopener noreferrer">
        <LogoQrPoint variante="symbole" hauteur={14} decoratif /> Fait avec <strong>{NOM_QRPOINT}</strong> · {EDITEUR_QRPOINT}
      </a>
    </p>
  );
}

// Page publique : la base dit si le jeton (QR code ou table) appartient à un établissement QR Point
// (fonction jeton_qrpoint, migration 20261130000100). En cas de doute ou d'erreur : pas de signature.
export function useSignatureQrPoint(donnees, jeton) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let actif = true;
    setVisible(false);
    if (!jeton || typeof donnees?.rpc !== 'function') return undefined;
    Promise.resolve()
      .then(() => donnees.rpc('jeton_qrpoint', { p_jeton: jeton }))
      .then((r) => { if (actif) setVisible(r === true); })
      .catch(() => { if (actif) setVisible(false); });
    return () => { actif = false; };
  }, [donnees, jeton]);
  return visible;
}
