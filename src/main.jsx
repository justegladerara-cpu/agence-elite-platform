import React, { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { appliquerAffichage } from './noyau/affichage.js';
import { inscrireOuvertureHorsLigne } from './noyau/horsLigne.js';
import { appliquerAnimations, suivreSysteme } from './motion/preferences.js';
import { estQrPoint } from './qrpoint/marque.js';
import './styles.css';
// Elite Motion System (docs/motion/) : retirer cette ligne retire toutes les animations ajoutées.
import './motion/motion.css';
// Nouvelle version (The Dream) : formes des écrans en tuiles et ambiance noir et or (inactives ailleurs).
import './modules/experience/experience.css';
// Style « Futuriste » de la nouvelle version (actif seulement avec data-look="futuriste").
import './modules/experience/futuriste.css';

// QR Point (qrpoint.agence-elite.fr ou /qrpoint) : produit autonome, chargé à part. Partout ailleurs : la plateforme,
// exactement comme avant.
const qrPoint = estQrPoint();

if (!qrPoint) {
  // Thème, taille du texte, contraste et gros boutons choisis sur cet appareil (avant le premier affichage).
  appliquerAffichage();
  // Niveau d'animation de cet appareil (réglage « Animations », sinon celui du système), avant le premier affichage.
  appliquerAnimations();
  suivreSysteme();
}
// Ouverture de l'application sans réseau (production seulement).
inscrireOuvertureHorsLigne();

const QrPointApp = qrPoint ? React.lazy(() => import('./qrpoint/QrPointApp.jsx')) : null;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {qrPoint ? <Suspense fallback={null}><QrPointApp /></Suspense> : <App />}
  </StrictMode>
);
