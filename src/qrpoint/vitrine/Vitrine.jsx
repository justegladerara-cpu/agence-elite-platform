import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icone } from '../../ui/composants.jsx';
import { svgQr } from '../../noyau/qr.js';
import { LogoQrPoint } from '../Signature.jsx';
import { EDITEUR_QRPOINT, SITE_QRPOINT } from '../marque.js';
import { OFFRES_QRPOINT, estBientot, prixQrPoint } from '../offres.js';
import {
  BLOCS_BIENTOT, BLOCS_DISPONIBLES, DESTINATIONS, FAQ, PARCOURS, SECTIONS_VITRINE, SOLUTIONS,
} from './contenu.js';
import './vitrine.css';

// Page d'accueil publique de QR Point (visiteur non connecté). Chargée à part : un scan de QR code (#/q/…) ne la
// charge jamais. Les ancres sont des routes « #/tarifs », « #/faq »… : un lien partagé ouvre la bonne section.
// Aucune inscription libre : « Commencer gratuitement » mène à la demande d'accès (#/demande-acces).

const allerSection = (id, e) => {
  e?.preventDefault();
  const cible = document.getElementById(`qpl-${id}`);
  if (!cible) return;
  try {
    window.history.replaceState(null, '', `#/${id}`);
  } catch {
    /* adresse non mise à jour : sans gravité */
  }
  const doux = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  cible.scrollIntoView({ behavior: doux ? 'smooth' : 'auto', block: 'start' });
};

function Lien({ vers, children, className = '', onClick }) {
  return <a href={`#/${vers}`} className={className} onClick={(e) => { onClick?.(); allerSection(vers, e); }}>{children}</a>;
}

// Les blocs apparaissent doucement quand on arrive dessus (rien si l'appareil demande moins d'animations).
function useApparition(racine) {
  useEffect(() => {
    const el = racine.current;
    if (!el) return undefined;
    const elements = el.querySelectorAll('.qpl-apparait');
    if (!('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((x) => x.classList.add('vu'));
      return undefined;
    }
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('vu');
          obs.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    elements.forEach((x) => obs.observe(x));
    return () => obs.disconnect();
  }, [racine]);
}

// Un vrai QR code (il mène à QR Point), dessiné par le même moteur que celui des clients.
function VraiQr({ texte = SITE_QRPOINT, couleur = '#1c0b46', degrade = '#5a17d0', className = '', titre = 'QR code vers QR Point' }) {
  const svg = useMemo(() => svgQr(texte, { style: { modules: 'arrondi', yeux: 'arrondi', couleur, degrade, fond: '#ffffff', marge: 1 } }), [texte, couleur, degrade]);
  return <span className={`qpl-vrai-qr ${className}`} role="img" aria-label={titre} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Badge({ etat }) {
  return etat === 'bientot'
    ? <span className="qpl-badge bientot">Bientôt</span>
    : <span className="qpl-badge dispo">Disponible</span>;
}

function Exemple() {
  return <span className="qpl-exemple" title="Ces chiffres sont un exemple, pas des résultats réels">Données d’exemple</span>;
}

export default function Vitrine({ section = '', connecte = false }) {
  const racine = useRef(null);
  const [menu, setMenu] = useState(false);
  const [defile, setDefile] = useState(false);
  useApparition(racine);

  useEffect(() => {
    document.documentElement.classList.add('qpl-html');
    // Police des grands titres, seulement sur cette page.
    if (!document.querySelector('link[data-qpl-police]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.dataset.qplPolice = '1';
      l.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&display=swap';
      document.head.appendChild(l);
    }
    const surDefilement = () => setDefile(window.scrollY > 12);
    surDefilement();
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      window.removeEventListener('scroll', surDefilement);
      document.documentElement.classList.remove('qpl-html');
    };
  }, []);

  useEffect(() => {
    if (section && section !== 'decouvrir') {
      // Lien direct (#/tarifs…) : on va à la section, puis encore une fois quand la police est chargée (hauteurs finales).
      let fini = false;
      const t = setTimeout(() => allerSection(section), 60);
      document.fonts?.ready?.then(() => { if (!fini) setTimeout(() => !fini && allerSection(section), 50); });
      return () => { fini = true; clearTimeout(t); };
    }
    window.scrollTo?.(0, 0);
    return undefined;
  }, [section]);

  useEffect(() => {
    document.body.classList.toggle('qpl-menu-ouvert', menu);
    return () => document.body.classList.remove('qpl-menu-ouvert');
  }, [menu]);

  return (
    <div className="qpl" ref={racine}>
      <a className="qpl-saut" href="#qpl-contenu" onClick={(e) => { e.preventDefault(); document.getElementById('qpl-contenu')?.focus(); }}>Aller au contenu</a>
      <header className={`qpl-nav ${defile ? 'defile' : ''} ${menu ? 'ouvert' : ''}`}>
        <div className="qpl-nav-in">
          <a href="#/" className="qpl-nav-logo" aria-label="QR Point, accueil" onClick={(e) => { e.preventDefault(); setMenu(false); window.history.replaceState(null, '', '#/'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <LogoQrPoint hauteur={34} />
          </a>
          <nav className="qpl-nav-liens" aria-label="Menu principal">
            {SECTIONS_VITRINE.map((s) => <Lien key={s.id} vers={s.id} onClick={() => setMenu(false)}>{s.libelle}</Lien>)}
          </nav>
          <div className="qpl-nav-actions">
            {connecte
              ? <a className="qpl-btn principal petit" href="#/accueil">Mon espace</a>
              : (
                <>
                  <a className="qpl-nav-connexion" href="#/connexion">Connexion</a>
                  <a className="qpl-btn principal petit" href="#/demande-acces">Commencer gratuitement</a>
                </>
              )}
            <button type="button" className="qpl-burger" aria-label={menu ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menu} aria-controls="qpl-tiroir" onClick={() => setMenu((x) => !x)}>
              <span /><span />
            </button>
          </div>
        </div>
        <div id="qpl-tiroir" className="qpl-tiroir" hidden={!menu}>
          {SECTIONS_VITRINE.map((s) => <Lien key={s.id} vers={s.id} onClick={() => setMenu(false)}>{s.libelle}</Lien>)}
          <div className="qpl-tiroir-actions">
            {connecte ? <a className="qpl-btn principal" href="#/accueil">Mon espace</a> : (
              <>
                <a className="qpl-btn principal" href="#/demande-acces">Commencer gratuitement</a>
                <a className="qpl-btn" href="#/connexion">Connexion</a>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="qpl-contenu" tabIndex={-1}>
        <Hero />
        <Bande />
        <Parcours />
        <Dynamique />
        <Fonctions />
        <Createur />
        <Statistiques />
        <Avis />
        <Fidelisation />
        <Solutions />
        <Tarifs connecte={connecte} />
        <Questions />
        <Final connecte={connecte} />
      </main>
      <PiedDePage />
    </div>
  );
}

function Hero() {
  return (
    <section className="qpl-hero" aria-labelledby="qpl-hero-titre">
      <div className="qpl-hero-fond" aria-hidden="true" />
      <div className="qpl-cadre qpl-hero-grille">
        <div className="qpl-hero-texte">
          <p className="qpl-surtitre"><span className="qpl-point" /> QR codes modifiables · pages · avis · statistiques</p>
          <h1 id="qpl-hero-titre">Votre QR code ne montre plus seulement un lien. <em>Il fait revenir vos clients.</em></h1>
          <p className="qpl-hero-sous">Créez un QR code, imprimez-le une seule fois, et changez ce qu’il affiche quand vous voulez. Une page à vos couleurs, WhatsApp en un geste, des avis, et le nombre de scans chaque jour.</p>
          <div className="qpl-hero-actions">
            <a className="qpl-btn principal grand" href="#/demande-acces">Commencer gratuitement <Icone nom="chevron" taille={18} /></a>
            <Lien vers="parcours" className="qpl-btn grand fantome">Voir comment ça marche</Lien>
          </div>
          <ul className="qpl-hero-preuves">
            <li><Icone nom="coche" taille={16} /> 0 FCFA pour commencer</li>
            <li><Icone nom="coche" taille={16} /> Rien à installer pour vos clients</li>
            <li><Icone nom="coche" taille={16} /> Pour tous les métiers</li>
          </ul>
        </div>
        <div className="qpl-hero-scene" aria-hidden="true">
          <div className="qpl-chevalet">
            <div className="qpl-chevalet-carte">
              <small>Chez Mama Ngudi</small>
              <strong>Scannez pour voir le menu</strong>
              <VraiQr titre="" />
              <span className="qpl-chevalet-pied">Wi-Fi · Avis · WhatsApp</span>
            </div>
          </div>
          <div className="qpl-faisceau" />
          <div className="qpl-tel">
            <div className="qpl-tel-ecran">
              <div className="qpl-tel-tete" style={{ '--c': '#5a17d0' }}>
                <span className="qpl-tel-logo">MN</span>
                <strong>Chez Mama Ngudi</strong>
                <small>Restaurant · Pointe-Noire</small>
              </div>
              <div className="qpl-tel-corps">
                <div className="qpl-tel-liste">
                  <p><span>Poulet braisé</span><b>4 500</b></p>
                  <p><span>Saka-saka</span><b>2 500</b></p>
                  <p><span>Jus de bissap</span><b>1 000</b></p>
                </div>
                <span className="qpl-tel-bouton wa">Écrire sur WhatsApp</span>
                <span className="qpl-tel-bouton">Laisser un avis</span>
                <span className="qpl-tel-bouton clair">Code Wi-Fi</span>
              </div>
            </div>
          </div>
          <div className="qpl-pastille scan"><Icone nom="activite" taille={16} /> <span><b>+1 scan</b> · il y a 2 min</span></div>
          <div className="qpl-pastille avis"><span className="qpl-etoiles">★★★★★</span> <span>« Service rapide ! »</span></div>
          <span className="qpl-legende-exemple">Exemple</span>
        </div>
      </div>
    </section>
  );
}

function Bande() {
  const metiers = ['Restaurants', 'Hôtels', 'Boutiques', 'Salons de beauté', 'Entreprises', 'Événements', 'Églises', 'Artisans', 'Pharmacies', 'Écoles'];
  return (
    <div className="qpl-bande" aria-label="Pour tous les métiers">
      <div className="qpl-bande-piste">
        {[...metiers, ...metiers].map((m, i) => <span key={`${m}-${i}`} aria-hidden={i >= metiers.length ? 'true' : undefined}>{m}</span>)}
      </div>
    </div>
  );
}

function Parcours() {
  const [actif, setActif] = useState(0);
  const liste = useRef(null);
  useEffect(() => {
    const el = liste.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => { if (en.isIntersecting) setActif(Number(en.target.dataset.i)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    el.querySelectorAll('[data-i]').forEach((x) => obs.observe(x));
    return () => obs.disconnect();
  }, []);
  return (
    <section id="qpl-parcours" className="qpl-section qpl-parcours" aria-labelledby="qpl-parcours-titre">
      <div className="qpl-cadre qpl-parcours-grille">
        <div className="qpl-parcours-colle">
          <p className="qpl-surtitre">Le chemin d’un client</p>
          <h2 id="qpl-parcours-titre">Du papier imprimé au client qui revient.</h2>
          <p className="qpl-intro">Un QR code QR Point n’est pas une image figée. C’est le début d’une relation avec votre client.</p>
          <div className="qpl-parcours-compteur" aria-hidden="true">
            <span className="qpl-parcours-num">{String(actif + 1).padStart(2, '0')}</span>
            <span className="qpl-parcours-total">/ 08</span>
            <span className="qpl-parcours-barre"><span style={{ transform: `scaleX(${(actif + 1) / PARCOURS.length})` }} /></span>
          </div>
        </div>
        <ol className="qpl-parcours-liste" ref={liste}>
          {PARCOURS.map((p, i) => (
            <li key={p.titre} data-i={i} className={i === actif ? 'actif' : ''}>
              <span className="qpl-parcours-icone"><Icone nom={p.icone} taille={20} /></span>
              <div>
                <h3><span className="qpl-mini-num">{i + 1}.</span> {p.titre}</h3>
                <p>{p.texte}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Dynamique() {
  const [i, setI] = useState(0);
  const [pause, setPause] = useState(false);
  useEffect(() => {
    if (pause || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % DESTINATIONS.length), 3200);
    return () => clearInterval(t);
  }, [pause]);
  const d = DESTINATIONS[i];
  return (
    <section className="qpl-section qpl-sombre qpl-dynamique" aria-labelledby="qpl-dyn-titre">
      <div className="qpl-cadre qpl-dyn-grille">
        <div className="qpl-apparait">
          <p className="qpl-surtitre clair">QR code modifiable</p>
          <h2 id="qpl-dyn-titre">Imprimé une fois.<br /><em>Modifiable pour toujours.</em></h2>
          <p className="qpl-intro clair">Le menu change ? La promo est finie ? Vous voulez des avis ? Changez la destination dans votre espace. Le QR code collé sur la table reste le même, et chaque scan est compté.</p>
          <div className="qpl-dyn-onglets" role="tablist" aria-label="Destination du QR code">
            {DESTINATIONS.map((x, n) => (
              <button key={x.jour} type="button" role="tab" aria-selected={n === i} className={n === i ? 'actif' : ''} onClick={() => { setI(n); setPause(true); }}>
                <small>{x.jour}</small>{x.titre}
              </button>
            ))}
          </div>
        </div>
        <div className="qpl-dyn-scene qpl-apparait" aria-live="polite">
          <div className="qpl-dyn-qr">
            <VraiQr couleur="#1c0b46" degrade="#a614e3" titre="Le même QR code imprimé" />
            <span>Le même QR imprimé</span>
          </div>
          <div className="qpl-dyn-fleche" aria-hidden="true"><span /></div>
          <div className="qpl-dyn-page" key={d.jour} style={{ '--c': d.couleur }}>
            <div className="qpl-dyn-url"><Icone nom="lien" taille={14} /> {d.adresse}</div>
            <strong>{d.titre}</strong>
            {d.lignes.map((l) => <p key={l}>{l}</p>)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Fonctions() {
  const types = [
    ['lien', 'Lien web'], ['etoile', 'Avis Google'], ['message', 'WhatsApp'], ['telephone', 'Appel'], ['message', 'SMS'],
    ['document', 'E-mail'], ['utilisateur', 'Fiche contact'], ['globe', 'Wi-Fi'], ['editeur', 'Page mobile'],
  ];
  return (
    <section id="qpl-fonctionnalites" className="qpl-section qpl-fonctions" aria-labelledby="qpl-fonctions-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section qpl-apparait">
          <p className="qpl-surtitre">Fonctionnalités</p>
          <h2 id="qpl-fonctions-titre">Un QR pour chaque geste de votre client.</h2>
        </div>
        <div className="qpl-fonctions-grille">
          <article className="qpl-fonction large qpl-apparait">
            <h3>9 sortes de QR codes</h3>
            <p>Chacune fait une seule chose, et la fait bien.</p>
            <ul className="qpl-types">
              {types.map(([ic, t]) => <li key={t}><Icone nom={ic} taille={16} /> {t}</li>)}
            </ul>
          </article>
          <article className="qpl-fonction design qpl-apparait">
            <div className="qpl-design-qrs" aria-hidden="true">
              <VraiQr couleur="#1c0b46" degrade="" titre="" />
              <VraiQr couleur="#a614e3" degrade="#5a17d0" titre="" />
              <VraiQr couleur="#0f766e" degrade="" titre="" />
            </div>
            <h3>À votre image, toujours lisible</h3>
            <p>Couleurs, dégradé, formes des points et des coins, cadre « Scannez-moi », votre logo au milieu. QR Point vérifie la lecture avant le téléchargement.</p>
            <Badge etat="disponible" />
          </article>
          <article className="qpl-fonction qpl-apparait">
            <Icone nom="telecharger" taille={22} />
            <h3>Prêt à imprimer</h3>
            <p>PNG en 512, 1024 ou 2048 pixels, SVG pour les imprimeurs, impression directe.</p>
            <Badge etat="disponible" />
          </article>
          <article className="qpl-fonction qpl-apparait">
            <Icone nom="pause" taille={22} />
            <h3>Gardez la main</h3>
            <p>Mettez un QR en pause, réactivez-le, dupliquez-le, retrouvez-le d’un coup d’œil.</p>
            <Badge etat="disponible" />
          </article>
          <article className="qpl-fonction qpl-apparait">
            <Icone nom="dossier" taille={22} />
            <h3>Campagnes et dossiers</h3>
            <p>Rangez vos QR par campagne (Noël, flyers, tables) et comparez-les.</p>
            <Badge etat="bientot" />
          </article>
        </div>
      </div>
    </section>
  );
}

function Createur() {
  const [vue, setVue] = useState('mobile');
  return (
    <section id="qpl-createur" className="qpl-section qpl-createur" aria-labelledby="qpl-createur-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section deux qpl-apparait">
          <div>
            <p className="qpl-surtitre">Créateur de pages</p>
            <h2 id="qpl-createur-titre">Votre page professionnelle, sans écrire une ligne de code.</h2>
          </div>
          <p className="qpl-intro">Choisissez des blocs, mettez-les dans l’ordre, prenez vos couleurs. La page s’ouvre sur le téléphone du client au moment du scan.</p>
        </div>
        <div className="qpl-editeur qpl-apparait" aria-label="Exemple de l’écran du créateur de pages">
          <div className="qpl-editeur-barre">
            <span className="qpl-editeur-points" aria-hidden="true"><i /><i /><i /></span>
            <strong>Page · Salon Belle Nzinga</strong>
            <span className="qpl-editeur-etat">Enregistré</span>
            <div className="qpl-editeur-vues" role="group" aria-label="Taille d’aperçu">
              {[['mobile', 'Téléphone'], ['tablette', 'Tablette']].map(([v, t]) => (
                <button key={v} type="button" aria-pressed={vue === v} className={vue === v ? 'actif' : ''} onClick={() => setVue(v)}>{t}</button>
              ))}
            </div>
            <span className="qpl-editeur-publier">Publier</span>
          </div>
          <div className="qpl-editeur-corps">
            <aside className="qpl-editeur-blocs">
              <small>Ajouter un bloc</small>
              {BLOCS_DISPONIBLES.map((b) => <span key={b} className="qpl-bloc">{b}</span>)}
              <small className="qpl-editeur-bientot">Bientôt</small>
              {BLOCS_BIENTOT.map((b) => <span key={b} className="qpl-bloc bientot">{b}</span>)}
            </aside>
            <div className="qpl-editeur-canevas">
              <div className={`qpl-editeur-apercu ${vue}`}>
                <div className="qpl-ap-tete"><span className="qpl-tel-logo rose">BN</span><strong>Salon Belle Nzinga</strong><small>Coiffure · Brazzaville</small></div>
                <div className="qpl-ap-bloc selection"><span className="qpl-ap-etiquette">Liste avec prix</span>
                  <p><span>Tresses</span><b>8 000</b></p><p><span>Brushing</span><b>3 000</b></p><p><span>Manucure</span><b>4 000</b></p>
                </div>
                <div className="qpl-ap-bouton">Prendre rendez-vous sur WhatsApp</div>
                <div className="qpl-ap-reseaux" aria-hidden="true"><i /><i /><i /></div>
              </div>
            </div>
            <aside className="qpl-editeur-proprietes">
              <small>Bloc choisi</small>
              <strong>Liste avec prix</strong>
              <label>Titre<span className="qpl-champ">Nos prestations</span></label>
              <label>Couleur<span className="qpl-couleurs"><i style={{ background: '#a614e3' }} className="choisie" /><i style={{ background: '#5a17d0' }} /><i style={{ background: '#0f766e' }} /><i style={{ background: '#1c0b46' }} /></span></label>
              <label>Ordre<span className="qpl-champ">⠿ glisser</span></label>
            </aside>
          </div>
        </div>
        <div className="qpl-dispo-ligne qpl-apparait">
          <p><Badge etat="disponible" /> Blocs, glisser-déposer, 7 modèles par métier, couleurs, logo, aperçu, publication sur le QR, mode HTML/CSS (Premium)</p>
          <p><Badge etat="bientot" /> Galerie, vidéo, horaires, carte, FAQ, coupon, historique des versions</p>
        </div>
      </div>
    </section>
  );
}

function Statistiques() {
  const jours = [18, 24, 21, 30, 27, 41, 52, 38, 34, 45, 49, 61, 58, 72];
  const max = Math.max(...jours);
  const pts = jours.map((v, n) => `${(n / (jours.length - 1)) * 300},${100 - (v / max) * 88}`).join(' ');
  const heures = [2, 1, 1, 2, 4, 8, 12, 9, 7, 10, 14, 18, 22, 16, 9, 6];
  return (
    <section id="qpl-statistiques" className="qpl-section qpl-stats" aria-labelledby="qpl-stats-titre">
      <div className="qpl-cadre qpl-stats-grille">
        <div className="qpl-stats-texte qpl-apparait">
          <p className="qpl-surtitre">Statistiques</p>
          <h2 id="qpl-stats-titre">Sachez enfin si vos affiches marchent.</h2>
          <p className="qpl-intro">Chaque scan est compté. Vous voyez quel QR attire le plus, quels jours et à quelles heures vos clients scannent, et sur quel téléphone.</p>
          <ul className="qpl-liste-etat">
            <li><Badge etat="disponible" /> Scans par jour, par heure, par appareil</li>
            <li><Badge etat="disponible" /> Classement de vos QR codes</li>
            <li><Badge etat="bientot" /> Pays et ville approximative (jamais le GPS)</li>
            <li><Badge etat="bientot" /> Source : WhatsApp, Instagram, Facebook…</li>
            <li><Badge etat="bientot" /> Comparaison de périodes et de campagnes</li>
          </ul>
        </div>
        <div className="qpl-tableau qpl-apparait" aria-label="Exemple de tableau de statistiques, données d’exemple">
          <div className="qpl-tableau-tete"><strong>Scans · 14 derniers jours</strong><Exemple /></div>
          <div className="qpl-kpis">
            <div><small>Scans</small><b>570</b><span className="hausse">+18 %</span></div>
            <div><small>Aujourd’hui</small><b>72</b></div>
            <div><small>QR actifs</small><b>6</b></div>
            <div><small>Avis</small><b>4,6 ★</b></div>
          </div>
          <svg className="qpl-courbe" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="qpl-aire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a17d0" stopOpacity=".28" /><stop offset="1" stopColor="#5a17d0" stopOpacity="0" /></linearGradient></defs>
            <polygon points={`0,100 ${pts} 300,100`} fill="url(#qpl-aire)" />
            <polyline points={pts} fill="none" stroke="#5a17d0" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <div className="qpl-tableau-bas">
            <div>
              <small>Heures</small>
              <div className="qpl-heures" aria-hidden="true">{heures.map((h, n) => <i key={n} style={{ height: `${(h / 22) * 100}%` }} />)}</div>
            </div>
            <div>
              <small>Appareils</small>
              <div className="qpl-appareils">
                <p><span>Téléphone</span><i style={{ width: '86%' }} /><b>86 %</b></p>
                <p><span>Ordinateur</span><i style={{ width: '9%' }} /><b>9 %</b></p>
                <p><span>Tablette</span><i style={{ width: '5%' }} /><b>5 %</b></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Avis() {
  const etapes = [['qr', 'Scan'], ['telephone', 'Expérience'], ['etoile', 'Avis'], ['graphique', 'Analyse']];
  return (
    <section className="qpl-section qpl-avis" aria-labelledby="qpl-avis-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">Avis et clients</p>
          <h2 id="qpl-avis-titre">Écoutez vos clients pendant qu’ils sont encore là.</h2>
        </div>
        <ol className="qpl-avis-chemin qpl-apparait">
          {etapes.map(([ic, t], n) => <li key={t}><span><Icone nom={ic} taille={20} /></span><b>{t}</b>{n < etapes.length - 1 && <i aria-hidden="true" />}</li>)}
        </ol>
        <div className="qpl-avis-grille">
          <div className="qpl-avis-carte qpl-apparait" aria-label="Exemple de formulaire d’avis">
            <strong>Comment s’est passée votre visite ?</strong>
            <div className="qpl-etoiles grand" aria-hidden="true">★★★★<span>★</span></div>
            <div className="qpl-puces"><span className="choisie">Accueil</span><span className="choisie">Rapidité</span><span>Propreté</span><span>Prix</span></div>
            <span className="qpl-champ long">Très bon accueil, on reviendra !</span>
            <span className="qpl-tel-bouton">Envoyer</span>
            <small className="qpl-note">Et le lien Google reste proposé à tous, quelle que soit la note.</small>
          </div>
          <div className="qpl-avis-points qpl-apparait">
            <article><h3>Les avis arrivent dans votre espace</h3><p>La note, les sujets cochés et le petit mot. Vous les lisez et vous les marquez « lus ». <Badge etat="disponible" /></p></article>
            <article><h3>Les clients s’inscrivent s’ils le veulent</h3><p>Nom, WhatsApp, e-mail, avec leur accord. Export en fichier CSV pour Excel. <Badge etat="disponible" /></p></article>
            <article><h3>Sujets adaptés à votre métier</h3><p>Chambre et confort pour un hôtel, résultat pour un salon, produit et prix pour une boutique. <Badge etat="bientot" /></p></article>
          </div>
        </div>
      </div>
    </section>
  );
}

function Fidelisation() {
  return (
    <section className="qpl-section qpl-fidelite" aria-labelledby="qpl-fid-titre">
      <div className="qpl-cadre qpl-fid-grille">
        <div className="qpl-fid-cartes qpl-apparait" aria-hidden="true">
          <div className="qpl-carte-fid">
            <small>Carte fidélité · exemple</small>
            <strong>Chez Mama Ngudi</strong>
            <div className="qpl-tampons">{Array.from({ length: 10 }, (_, n) => <i key={n} className={n < 7 ? 'plein' : ''} />)}</div>
            <span>7 visites sur 10 · un plat offert à 10</span>
          </div>
          <div className="qpl-coupon">
            <b>-20 %</b>
            <span>Offre de bienvenue<br /><small>Code WELCOME20</small></span>
          </div>
        </div>
        <div className="qpl-apparait">
          <p className="qpl-surtitre">Fidélisation</p>
          <h2 id="qpl-fid-titre">Un client qui revient vaut plus qu’un nouveau client.</h2>
          <p className="qpl-intro">Vous gardez le contact des clients inscrits, vous leur écrivez sur WhatsApp, et avec Premium vous donnez une carte de fidélité à tampons. C’est toujours vous qui tamponnez : rien n’est donné au hasard.</p>
          <ul className="qpl-liste-etat">
            <li><Badge etat="disponible" /> Inscription des clients avec leur accord</li>
            <li><Badge etat="disponible" /> Offres et promotions affichées sur votre page</li>
            <li><Badge etat="disponible" /> Carte fidélité à tampons, cadeau après X visites (Premium)</li>
            <li><Badge etat="disponible" /> Vos clients regroupés, message WhatsApp tout prêt</li>
            <li><Badge etat="bientot" /> Coupons et offre de bienvenue</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Solutions() {
  const [actif, setActif] = useState(SOLUTIONS[0].id);
  const s = SOLUTIONS.find((x) => x.id === actif) ?? SOLUTIONS[0];
  return (
    <section id="qpl-solutions" className="qpl-section qpl-solutions" aria-labelledby="qpl-sol-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section qpl-apparait">
          <p className="qpl-surtitre">Solutions</p>
          <h2 id="qpl-sol-titre">Fait pour votre métier.</h2>
        </div>
        <div className="qpl-sol qpl-apparait">
          <div className="qpl-sol-onglets" role="tablist" aria-label="Métiers">
            {SOLUTIONS.map((x) => (
              <button key={x.id} id={`qpl-sol-${x.id}`} type="button" role="tab" aria-selected={x.id === actif} aria-controls="qpl-sol-panneau" className={x.id === actif ? 'actif' : ''} onClick={() => setActif(x.id)}>
                <Icone nom={x.icone} taille={18} /> {x.nom}
              </button>
            ))}
          </div>
          <div id="qpl-sol-panneau" className="qpl-sol-panneau" role="tabpanel" aria-labelledby={`qpl-sol-${s.id}`} key={s.id}>
            <h3>{s.phrase}</h3>
            <ul>{s.points.map((p) => <li key={p}><Icone nom="coche" taille={18} /> {p}</li>)}</ul>
            <a className="qpl-btn principal" href={`#/demande-acces?metier=${s.id}`}>Commencer gratuitement</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tarifs({ connecte }) {
  return (
    <section id="qpl-tarifs" className="qpl-section qpl-tarifs" aria-labelledby="qpl-tarifs-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">Tarifs</p>
          <h2 id="qpl-tarifs-titre">Une offre gratuite. Une offre Premium. C’est tout.</h2>
          <p className="qpl-intro">Pas de choix compliqué entre cinq formules. Premium réunit toutes les fonctions professionnelles.</p>
        </div>
        <div className="qpl-offres">
          {Object.values(OFFRES_QRPOINT).map((o) => (
            <article key={o.id} className={`qpl-offre ${o.id} qpl-apparait`}>
              {o.id === 'premium' && <span className="qpl-offre-ruban">Pour les professionnels</span>}
              <h3>{o.nom}</h3>
              <p className="qpl-prix"><b>{prixQrPoint(o)}</b> <span>{o.periode}</span></p>
              <p className="qpl-offre-phrase">{o.phrase}</p>
              <a className={`qpl-btn ${o.id === 'premium' ? 'principal' : 'contour'} large`} href={connecte && o.id === 'free' ? '#/accueil' : `#/demande-acces?offre=${o.id}`}>{connecte && o.id === 'free' ? 'Ouvrir mon espace' : o.action}</a>
              <ul>
                {o.fonctions.map((f) => (
                  <li key={f.texte} className={estBientot(f) ? 'bientot' : ''}>
                    <Icone nom={estBientot(f) ? 'horloge' : 'coche'} taille={16} /> <span>{f.texte}</span> {estBientot(f) && <span className="qpl-badge bientot">Bientôt</span>}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p className="qpl-tarifs-note">Aucun paiement en ligne pour le moment : l’équipe Agence Elite ouvre votre accès et vous accompagne. Arrêt de Premium possible à tout moment.</p>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="qpl-faq" className="qpl-section qpl-faq" aria-labelledby="qpl-faq-titre">
      <div className="qpl-cadre qpl-faq-grille">
        <div className="qpl-apparait">
          <p className="qpl-surtitre">Questions</p>
          <h2 id="qpl-faq-titre">Vous vous posez sûrement ces questions.</h2>
          <p className="qpl-intro">Une autre question ? <a href="#/contact">Écrivez-nous</a>.</p>
        </div>
        <div className="qpl-faq-liste">
          {FAQ.map((f) => (
            <details key={f.q} className="qpl-apparait">
              <summary>{f.q}<span aria-hidden="true" /></summary>
              <p>{f.r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Final({ connecte }) {
  return (
    <section className="qpl-final" aria-labelledby="qpl-final-titre">
      <div className="qpl-cadre qpl-final-in qpl-apparait">
        <div>
          <h2 id="qpl-final-titre">Votre premier QR code peut être collé demain matin.</h2>
          <p>Demandez votre accès gratuit. On vous ouvre votre espace et vous créez votre premier QR code en quelques minutes.</p>
          <div className="qpl-hero-actions">
            {connecte
              ? <a className="qpl-btn blanc grand" href="#/accueil">Ouvrir mon espace</a>
              : <a className="qpl-btn blanc grand" href="#/demande-acces">Commencer gratuitement <Icone nom="chevron" taille={18} /></a>}
            <a className="qpl-btn grand fantome-clair" href="#/connexion">J’ai déjà un accès</a>
          </div>
        </div>
        <div className="qpl-final-qr" aria-hidden="true"><VraiQr couleur="#1c0b46" degrade="#5a17d0" titre="" /><small>Scannez : vous êtes déjà sur QR Point</small></div>
      </div>
    </section>
  );
}

export function PiedDePage() {
  const annee = new Date().getFullYear();
  return (
    <footer className="qpl-pied">
      <div className="qpl-cadre qpl-pied-grille">
        <div className="qpl-pied-marque">
          <LogoQrPoint hauteur={36} />
          <p>QR codes modifiables, pages mobiles, avis et statistiques pour tous les métiers. Un produit {EDITEUR_QRPOINT}.</p>
        </div>
        <nav aria-label="Produit">
          <h3>Produit</h3>
          <a href="#/fonctionnalites">Fonctionnalités</a>
          <a href="#/createur">Créateur de pages</a>
          <a href="#/statistiques">Statistiques</a>
          <a href="#/tarifs">Tarifs</a>
        </nav>
        <nav aria-label="Solutions">
          <h3>Solutions</h3>
          {SOLUTIONS.slice(0, 5).map((s) => <a key={s.id} href="#/solutions">{s.nom}</a>)}
        </nav>
        <nav aria-label="Aide">
          <h3>Aide</h3>
          <a href="#/faq">Questions</a>
          <a href="#/contact">Contact</a>
          <a href="#/connexion">Connexion</a>
          <a href="#/demande-acces">Demander un accès</a>
        </nav>
        <nav aria-label="Informations légales">
          <h3>Légal</h3>
          <a href="#/conditions">Conditions d’utilisation</a>
          <a href="#/confidentialite">Confidentialité</a>
        </nav>
      </div>
      <div className="qpl-cadre qpl-pied-bas">
        <small>© {annee} {EDITEUR_QRPOINT}. Tous droits réservés.</small>
        <small>Pointe-Noire · Brazzaville · partout</small>
      </div>
    </footer>
  );
}
