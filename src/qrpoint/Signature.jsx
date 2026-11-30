import React from 'react';
import { EDITEUR_QRPOINT, NOM_QRPOINT, SITE_QRPOINT } from './marque.js';
import './signature.css';

// Petite signature discrète en bas des pages vues par les clients (page mobile, avis, menu) : fait connaître QR Point.
export function SignatureQrPoint({ className = '' }) {
  return (
    <p className={`signature-qrpoint ${className}`}>
      <a href={SITE_QRPOINT} target="_blank" rel="noopener noreferrer">
        <LogoQrPoint taille={14} /> Fait avec <strong>{NOM_QRPOINT}</strong> · {EDITEUR_QRPOINT}
      </a>
    </p>
  );
}

// Logo QR Point : un carré « QR » avec un point au centre.
export function LogoQrPoint({ taille = 28 }) {
  return (
    <svg className="logo-qrpoint" width={taille} height={taille} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="currentColor" />
      <g fill="#fff">
        <rect x="6" y="6" width="8" height="8" rx="2" />
        <rect x="18" y="6" width="8" height="8" rx="2" />
        <rect x="6" y="18" width="8" height="8" rx="2" />
        <circle cx="22" cy="22" r="4" />
      </g>
    </svg>
  );
}
