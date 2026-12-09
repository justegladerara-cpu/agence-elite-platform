// Socle « Établissement » : Hubs, mise en service, applications, paramètres.
import { lazy } from 'react';
import { voitMesDocuments } from './mesDocuments.js';

// Écrans chargés à la demande : l'application démarre plus vite (moins de code au premier affichage).
const Hubs = lazy(() => import('../hubs/Hubs.jsx'));
const Applications = lazy(() => import('./Applications.jsx'));
const MiseEnService = lazy(() => import('./MiseEnService.jsx'));
const Parametres = lazy(() => import('./Parametres.jsx'));
const MesDocuments = lazy(() => import('./MesDocuments.jsx'));

export default {
  module: 'etablissement',
  pages: [
    // Un petit commerce à un seul Hub ne voit les Hubs que s'il peut en créer un.
    { id: 'hubs', libelle: 'Hubs', icone: 'hub', groupe: 'Organisation', ordre: 10, permission: 'etablissement.lire', composant: Hubs, horsMenuSi: (e, espace) => !espace?.multiHub && !espace?.peut('etablissement.gerer_hubs') },
    { id: 'mise-en-service', libelle: 'Mise en service', icone: 'fusee', groupe: 'Organisation', ordre: 30, permission: 'etablissement.modifier', composant: MiseEnService, horsMenuSi: (e) => Boolean(e.mis_en_service_le) },
    { id: 'applications', libelle: 'Applications', icone: 'modules', groupe: 'Organisation', ordre: 40, permission: 'etablissement.lire', composant: Applications },
    // Documents remis par Agence Elite (factures, reçus…) : super admin, patron et gérant seulement.
    { id: 'mes-documents', libelle: 'Mes documents', icone: 'document', groupe: 'Pilotage', ordre: 80, permission: 'etablissement.lire', composant: MesDocuments, seulementSi: voitMesDocuments },
    { id: 'parametres', libelle: 'Paramètres', icone: 'parametres', groupe: 'Organisation', ordre: 50, permission: 'etablissement.lire', composant: Parametres },
  ],
  widgets: [],
};
