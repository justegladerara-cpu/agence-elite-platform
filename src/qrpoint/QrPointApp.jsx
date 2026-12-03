import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { demarrerDonnees } from '../noyau/donnees/index.js';
import { FournisseurEspace, nomUtilisateur, useEspace } from '../noyau/espace.jsx';
import { useRoute } from '../noyau/routes.js';
import { Chargement, Erreur, Icone, Squelette } from '../ui/composants.jsx';
import { AccesQrPoint, Connexion, NouveauMotDePasse } from './Connexion.jsx';
import { CreationEspace } from './CreationEspace.jsx';
import { LogoQrPoint } from './Signature.jsx';
import { appliquerTeteQrPoint, contexteQrPoint, EDITEUR_QRPOINT, etapeQrPoint } from './marque.js';
import './qrpoint.css';

// QR Point : application autonome (marque, connexion, menu et tableau de bord à elle), construite sur les écrans QR
// de la plateforme. Les pages des clients (#/q, #/avis, #/menu) restent les mêmes : un QR code déjà imprimé marche
// sur les deux adresses.
function pagePublique(charger, nom) {
  const Page = lazy(() => charger().then((m) => ({ default: m[nom] })));
  return function PagePublique(props) {
    return <Suspense fallback={<div className="ecran-centre"><Chargement /></div>}><Page {...props} /></Suspense>;
  };
}
const QrPublic = pagePublique(() => import('../public/QrPublic.jsx'), 'QrPublic');
const AvisPublic = pagePublique(() => import('../public/AvisPublic.jsx'), 'AvisPublic');
const MenuPublic = pagePublique(() => import('../public/MenuPublic.jsx'), 'MenuPublic');
const CarteFidelite = pagePublique(() => import('../public/CarteFidelite.jsx'), 'CarteFidelite');
const VitrinePublique = pagePublique(() => import('../public/VitrinePublique.jsx'), 'VitrinePublique');

// Page d'accueil publique (vitrine) et pages d'information : chargées seulement pour un visiteur, jamais lors d'un scan.
const Vitrine = lazy(() => import('./vitrine/Vitrine.jsx'));
const PageInfo = lazy(() => import('./vitrine/PagesInfo.jsx'));
// Routes de la vitrine (gardées ici pour ne pas charger la vitrine afin de les connaître).
export const ROUTES_VITRINE = ['', 'resultats', 'video', 'decouvrir', 'demo', 'comment', 'valeur', 'calcul', 'tarifs', 'faq', 'fonctionnalites', 'createur', 'statistiques', 'solutions', 'parcours'];
export const ROUTES_INFO = ['inscription', 'demande-acces', 'contact', 'conditions', 'confidentialite'];
// Une session Supabase est peut-être gardée dans ce navigateur (clé « sb-…-auth-token ») : on attend alors la base
// avant de choisir entre la vitrine et l'espace, pour ne pas montrer la vitrine une seconde à une personne connectée.
export function sessionProbable(stockage = typeof window !== 'undefined' ? window.localStorage : null) {
  try {
    for (let i = 0; i < (stockage?.length ?? 0); i += 1) if (/^sb-.+-auth-token$/.test(stockage.key(i) ?? '')) return true;
  } catch {
    return true;
  }
  return false;
}
const enAttente = <div className="ecran-centre qp-public"><Chargement texte="Ouverture de QR Point…" /></div>;

const QrCodes = lazy(() => import('../modules/caisse/QrCodes.jsx'));
const Tableau = lazy(() => import('./Tableau.jsx'));
const Statistiques = lazy(() => import('./Statistiques.jsx'));
const MaVitrine = lazy(() => import('./MaVitrine.jsx'));
const Clients = lazy(() => import('./Clients.jsx'));
const Fidelite = lazy(() => import('./Fidelite.jsx'));
const Avis = lazy(() => import('./Avis.jsx'));
const PagesMobiles = lazy(() => import('./PagesMobiles.jsx'));
const Reglages = lazy(() => import('./Reglages.jsx'));
const EquipeQrPoint = lazy(() => import('./Equipe.jsx'));

// Menu de QR Point : id de route, libellé, icône, titre et phrase d'aide de la page.
export const PAGES_QRPOINT = [
  { id: 'accueil', libelle: 'Accueil', icone: 'tableau', titre: 'Accueil', aide: 'Vos chiffres en un coup d’œil.' },
  { id: 'qr-codes', libelle: 'Mes QR codes', icone: 'qr', titre: 'Mes QR codes', aide: 'Créez, changez, téléchargez et imprimez vos QR codes.' },
  { id: 'pages-mobiles', libelle: 'Pages mobiles', icone: 'telephone', titre: 'Pages mobiles', aide: 'La page que le client voit sur son téléphone quand il scanne.' },
  { id: 'vitrine', libelle: 'Ma page vitrine', icone: 'globe', titre: 'Ma page vitrine', aide: 'Un seul lien pour tout : présentation, contacts, liens et QR codes.' },
  { id: 'statistiques', libelle: 'Statistiques', icone: 'graphique', titre: 'Statistiques des scans', aide: 'Combien de scans, quels jours, à quelle heure, sur quel appareil.' },
  { id: 'avis-clients', libelle: 'Avis des clients', icone: 'etoile', titre: 'Avis des clients', aide: 'Les notes et les mots laissés par vos clients, sans nom ni numéro.' },
  { id: 'inscrits', libelle: 'Mes clients', icone: 'contacts', titre: 'Mes clients', aide: 'Les clients qui ont laissé leurs coordonnées, un par personne, avec un message WhatsApp tout prêt.' },
  { id: 'fidelite', libelle: 'Fidélité', icone: 'carte', titre: 'Carte de fidélité', aide: 'Un tampon à chaque visite, un cadeau au bout. La carte est sur le téléphone du client.' },
  { id: 'equipe', libelle: 'Équipe', icone: 'membres', titre: 'Équipe', aide: 'Les personnes qui travaillent avec vous sur QR Point, chacune avec son identifiant.' },
  { id: 'reglages', libelle: 'Réglages', icone: 'parametres', titre: 'Réglages', aide: 'Le style de vos QR codes, votre logo et votre compte.' },
];

export default function QrPointApp({ demarrer = demarrerDonnees }) {
  const [donnees, setDonnees] = useState(null);
  const [contexte, setContexte] = useState(null);
  const [etape, setEtape] = useState('demarrage');
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');
  const [route] = useRoute();
  const [compteQr, setCompteQr] = useState(null);
  const [recuperation, setRecuperation] = useState(false);

  useEffect(() => {
    appliquerTeteQrPoint(document);
  }, []);

  const chargerContexte = useCallback(async (source) => {
    if (!source.utilisateur()) {
      setEtape('connexion');
      return;
    }
    try {
      const resultat = await source.rpc('mon_contexte');
      // Fiche QR Point du compte (créé par Agence Elite, suspendu…). Fonction absente : ancien comportement prudent.
      const fiche = await source.rpc('qrpoint_mon_compte').catch(() => null);
      const reduit = contexteQrPoint(resultat);
      setContexte(reduit);
      setCompteQr(fiche);
      setEtape(etapeQrPoint(resultat, reduit, fiche));
    } catch (err) {
      setErreur(err.message);
      setEtape('connexion');
    }
  }, []);

  useEffect(() => {
    let arret;
    demarrer()
      .then(async (source) => {
        if (!source) throw new Error('Aucune source de données configurée.');
        setDonnees(source);
        arret = source.surFinDeSession?.(() => {
          setContexte(null);
          setMessage('Votre session est terminée : reconnectez-vous.');
          setEtape('connexion');
        });
        if (source.recuperation) {
          setRecuperation(true);
          setEtape('mot-de-passe');
          return;
        }
        await chargerContexte(source);
      })
      .catch((err) => {
        setErreur(err.message);
        setEtape('erreur');
      });
    return () => arret?.();
  }, [demarrer, chargerContexte]);

  const recharger = useCallback(() => chargerContexte(donnees), [chargerContexte, donnees]);
  const deconnecter = useCallback(async () => {
    await donnees.deconnecter();
    setContexte(null);
    setMessage('');
    setEtape('connexion');
  }, [donnees]);

  // Un visiteur sans session voit la vitrine tout de suite, sans attendre la connexion à la base.
  const [routeDebut] = route.split('/');
  if (etape === 'demarrage' && ROUTES_INFO.includes(routeDebut)) return <Suspense fallback={enAttente}><PageInfo page={routeDebut} /></Suspense>;
  if (etape === 'demarrage' && ROUTES_VITRINE.includes(routeDebut) && !sessionProbable()) {
    return <Suspense fallback={enAttente}><Vitrine section={routeDebut} /></Suspense>;
  }
  if (etape === 'demarrage') return enAttente;
  if (etape === 'erreur') return <div className="ecran-centre"><Erreur message={erreur} /></div>;

  // Pages des clients (sans compte) : mêmes adresses que sur la plateforme.
  const [publique, cle] = route.split('/');
  if (publique === 'q' && cle) return <QrPublic key={cle} donnees={donnees} jeton={cle.toLowerCase()} />;
  if (publique === 'avis' && cle) return <AvisPublic key={cle} donnees={donnees} jeton={cle.toLowerCase()} />;
  if (publique === 'menu' && cle) return <MenuPublic key={cle} donnees={donnees} jeton={cle.toLowerCase()} />;
  if (publique === 'carte' && cle) return <CarteFidelite key={cle} donnees={donnees} jeton={cle.toLowerCase()} />;
  if (publique === 'p' && cle) return <VitrinePublique key={cle} donnees={donnees} adresse={cle.toLowerCase()} />;

  // Pages d'information (demande d'accès, contact, conditions, confidentialité) : ouvertes à tous.
  if (ROUTES_INFO.includes(publique)) return <Suspense fallback={enAttente}><PageInfo page={publique} donnees={donnees} /></Suspense>;
  // Vitrine : un visiteur sans session arrive sur la page d'accueil ; « #/decouvrir » l'ouvre aussi une fois connecté.
  if ((etape === 'connexion' && ROUTES_VITRINE.includes(publique)) || publique === 'decouvrir') {
    return <Suspense fallback={enAttente}><Vitrine section={publique} connecte={etape !== 'connexion'} /></Suspense>;
  }

  if (etape === 'connexion') return <Connexion donnees={donnees} message={message || erreur} onConnecte={() => { setErreur(''); chargerContexte(donnees); }} />;
  if (etape === 'mot-de-passe') return <NouveauMotDePasse donnees={donnees} premiere={!recuperation} onFait={() => { setRecuperation(false); recharger(); }} onDeconnexion={deconnecter} />;
  if (etape === 'suspendu') {
    return <AccesQrPoint titre="Compte suspendu" texte="Votre accès à QR Point est suspendu. Contactez l’équipe Agence Elite." onDeconnexion={deconnecter} />;
  }
  if (etape === 'sans-acces') return <AccesQrPoint onDeconnexion={deconnecter} />;
  if (etape === 'creation') return <CreationEspace donnees={donnees} premiere onFait={recharger} onDeconnexion={deconnecter} />;
  return (
    <FournisseurEspace api={donnees} contexte={contexte} onRecharger={recharger} onDeconnexion={deconnecter}>
      <Coquille peutAjouter={Boolean(compteQr?.peut_creer_etablissement)} />
    </FournisseurEspace>
  );
}

function Coquille({ peutAjouter = false }) {
  const { etablissement, etablissements, choisirEtablissement, utilisateur, deconnecter, api, recharger } = useEspace();
  const [route, naviguer] = useRoute();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [reduit, setReduit] = useState(() => {
    try {
      return window.localStorage.getItem('qrpoint.menu-reduit') === '1';
    } catch {
      return false;
    }
  });
  const basculerReduit = () => setReduit((x) => {
    try {
      window.localStorage.setItem('qrpoint.menu-reduit', x ? '0' : '1');
    } catch {
      /* préférence non gardée : sans gravité */
    }
    return !x;
  });
  const section = route.split('/')[0] || 'accueil';
  const ajout = section === 'nouvel-etablissement' && peutAjouter;
  const page = PAGES_QRPOINT.find((p) => p.id === section) ?? (ajout ? null : PAGES_QRPOINT[0]);
  const aller = (id) => {
    setMenuOuvert(false);
    naviguer(id);
  };
  useEffect(() => {
    window.scrollTo?.(0, 0);
    appliquerTeteQrPoint(document, page?.titre ?? 'Nouvel établissement');
  }, [section, page]);
  // Le constructeur de page mobile s'ouvre en page entière depuis « Mes QR codes ».
  const constructeur = section === 'qr-codes' && route.split('/')[1] === 'page';
  let contenu;
  if (ajout) {
    contenu = <CreationEspace donnees={api} onFait={async () => { await recharger(); aller('accueil'); }} onAnnuler={() => aller('accueil')} />;
  } else if (page.id === 'accueil') contenu = <Tableau naviguer={aller} />;
  else if (page.id === 'qr-codes') contenu = <QrCodes key={etablissement.id} naviguer={aller} integre vue="codes" sansTables outils />;
  else if (page.id === 'statistiques') contenu = (
    <Statistiques key={etablissement.id} repli={<QrCodes naviguer={aller} integre vue="stats" sansTables />} />
  );
  else if (page.id === 'inscrits') contenu = <Clients key={etablissement.id} />;
  else if (page.id === 'pages-mobiles') contenu = <PagesMobiles naviguer={aller} />;
  else if (page.id === 'vitrine') contenu = <MaVitrine key={etablissement.id} />;
  else if (page.id === 'fidelite') contenu = <Fidelite key={etablissement.id} />;
  else if (page.id === 'equipe') contenu = <EquipeQrPoint key={etablissement.id} />;
  else if (page.id === 'avis-clients') contenu = <Avis naviguer={aller} />;
  else contenu = <Reglages naviguer={aller} />;

  return (
    <div className={`qp-app ${menuOuvert ? 'menu-ouvert' : ''} ${reduit ? 'menu-reduit' : ''}`}>
      <header className="qp-barre-mobile">
        <button type="button" className="qp-burger" aria-label="Ouvrir le menu" aria-expanded={menuOuvert} onClick={() => setMenuOuvert((x) => !x)}>
          <Icone nom="menu" />
        </button>
        <span className="qp-marque"><LogoQrPoint hauteur={30} /></span>
      </header>
      <nav className="qp-menu" aria-label="Menu QR Point">
        <div className="qp-tete-menu">
          <div className="qp-marque">
            {reduit ? <LogoQrPoint variante="symbole" hauteur={40} /> : <LogoQrPoint hauteur={44} />}
            <small>par {EDITEUR_QRPOINT}</small>
          </div>
          <button type="button" className="qp-reduire" onClick={basculerReduit} aria-label={reduit ? 'Agrandir le menu' : 'Réduire le menu'} title={reduit ? 'Agrandir le menu' : 'Réduire le menu'}>
            <Icone nom={reduit ? 'chevron' : 'retour'} taille={16} />
          </button>
        </div>
        {etablissements.length > 1 ? (
          <label className="qp-etablissement">
            <span>Établissement</span>
            <select value={etablissement.id} onChange={(e) => { choisirEtablissement(e.target.value); aller('accueil'); }}>
              {etablissements.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
            </select>
          </label>
        ) : (
          <div className="qp-etablissement"><span>Établissement</span><strong>{etablissement.nom}</strong></div>
        )}
        <div className="qp-liens">
          {PAGES_QRPOINT.map((p) => (
            <button key={p.id} type="button" className={p.id === page?.id ? 'actif' : ''} aria-current={p.id === page?.id ? 'page' : undefined} title={reduit ? p.libelle : undefined} onClick={() => aller(p.id)}>
              <Icone nom={p.icone} /> <span className="qp-libelle">{p.libelle}</span>
            </button>
          ))}
        </div>
        {peutAjouter && (
          <button type="button" className="qp-ajout" title={reduit ? 'Ajouter un établissement' : undefined} onClick={() => aller('nouvel-etablissement')}>
            <Icone nom="plus" /> <span className="qp-libelle">Ajouter un établissement</span>
          </button>
        )}
        <div className="qp-compte">
          <span className="qp-compte-nom" title={utilisateur?.email}>{nomUtilisateur(utilisateur, '') || 'Mon compte'}</span>
          <button type="button" className="lien" onClick={() => deconnecter()}>Se déconnecter</button>
        </div>
      </nav>
      <button type="button" className="qp-voile" aria-label="Fermer le menu" tabIndex={-1} onClick={() => setMenuOuvert(false)} />
      <main className="qp-contenu">
        {page && !constructeur && (
          <header className="qp-entete">
            <h1>{page.titre}</h1>
            <p>{page.aide}</p>
          </header>
        )}
        <Suspense fallback={<Squelette lignes={6} />}>
          <Garde key={`${etablissement.id}-${section}`}>{contenu}</Garde>
        </Suspense>
      </main>
    </div>
  );
}

class Garde extends React.Component {
  constructor(props) {
    super(props);
    this.state = { erreur: null };
  }

  static getDerivedStateFromError(erreur) {
    return { erreur };
  }

  render() {
    if (!this.state.erreur) return this.props.children;
    return <Erreur message={`Cette page a un problème : ${this.state.erreur.message}`} />;
  }
}
