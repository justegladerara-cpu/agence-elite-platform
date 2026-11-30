import React from 'react';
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
export function SignatureQrPoint({ className = '' }) {
  return (
    <p className={`signature-qrpoint ${className}`}>
      <a href={SITE_QRPOINT} target="_blank" rel="noopener noreferrer">
        <LogoQrPoint variante="symbole" hauteur={14} decoratif /> Fait avec <strong>{NOM_QRPOINT}</strong> · {EDITEUR_QRPOINT}
      </a>
    </p>
  );
}
