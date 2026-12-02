import React, { useEffect, useRef, useState } from 'react';
import { Icone } from '../../ui/composants.jsx';
import { LogoQrPoint } from '../Signature.jsx';
import { EDITEUR_QRPOINT, SITE_QRPOINT } from '../marque.js';
import { OFFRE_QRPOINT, prixQrPoint } from '../offres.js';
import { CONTACT_QRPOINT, DESTINATIONS, FAQ, SECTIONS_VITRINE, lienWhatsAppQrPoint } from './contenu.js';
import { BarreAction, Calculateur, Demo, FenetreSortie, Fonctions, Garantie, Resultats, Valeur, Video, VraiQr } from './Sections.jsx';
import './vitrine.css';

// Page d'accueil publique de QR Point (visiteur non connecté). Chargée à part : un scan de QR code (#/q/…) ne la
// charge jamais. Les ancres sont des routes « #/tarifs », « #/faq »… : un lien partagé ouvre la bonne section.
// « Préparez ma page » mène à l’inscription (#/inscription) : fiche + menu, rien n’est activé sans l’équipe.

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
                  <a className="qpl-btn principal petit" href="#/inscription">Préparez ma page</a>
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
                <a className="qpl-btn principal" href="#/inscription">Préparez ma page</a>
                <a className="qpl-btn" href="#/connexion">Connexion</a>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="qpl-contenu" tabIndex={-1}>
        <Hero connecte={connecte} />
        <Resultats />
        <Video />
        <AvantApres />
        <Demo />
        <Dynamique />
        <Valeur />
        <Fonctions />
        <Calculateur />
        <Tarifs connecte={connecte} />
        <Questions />
        <Final connecte={connecte} />
      </main>
      <PiedDePage />
      <BarreAction connecte={connecte} />
      <FenetreSortie connecte={connecte} />
    </div>
  );
}

function Hero({ connecte }) {
  return (
    <section className="qpl-hero" aria-labelledby="qpl-hero-titre">
      <div className="qpl-hero-fond" aria-hidden="true" />
      <div className="qpl-cadre qpl-hero-grille">
        <div className="qpl-hero-texte">
          <p className="qpl-surtitre"><span className="qpl-point" /> Restaurants · bars · salons · hôtels · boutiques</p>
          <h1 id="qpl-hero-titre">Plus de clients qui commandent. <em>Plus de messages sur votre WhatsApp.</em></h1>
          <p className="qpl-hero-sous">Envoyez-nous juste une photo de votre menu. On crée votre page, votre menu en ligne et vos QR codes. Vos clients scannent, choisissent et vous écrivent. Vous, vous servez.</p>
          <div className="qpl-hero-actions">
            {connecte
              ? <a className="qpl-btn principal grand" href="#/accueil">Ouvrir mon espace</a>
              : <a className="qpl-btn principal grand" href="#/inscription">Préparez ma page <Icone nom="chevron" taille={18} /></a>}
            <Lien vers="demo" className="qpl-btn grand fantome">Essayer la démo en direct</Lien>
          </div>
          <ul className="qpl-hero-preuves">
            <li><Icone nom="coche" taille={16} /> Vous voyez votre page avant de payer</li>
            <li><Icone nom="coche" taille={16} /> On fait tout le travail</li>
            <li><Icone nom="coche" taille={16} /> 25 000 FCFA pour 12 mois</li>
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
          <div className="qpl-pastille wa"><Icone nom="message" taille={16} /> <span><b>Nouveau message</b> · 2 poulets à emporter</span></div>
          <span className="qpl-legende-exemple">Exemple</span>
        </div>
      </div>
    </section>
  );
}

// Le problème du commerçant, puis ce que QR Point change. Pas de chiffre inventé.
function AvantApres() {
  const lignes = [
    ['Le menu papier est abîmé, perdu ou plus à jour.', 'Vos prix à jour dans le téléphone du client, changés en une minute.'],
    ['On vous demande sans arrêt les prix, le Wi-Fi, votre numéro.', 'Un scan : menu, Wi-Fi, WhatsApp et appel en un geste.'],
    ['Vous ne savez pas ce que vos clients pensent, ni s’ils reviennent.', 'Leurs avis, leurs numéros WhatsApp (s’ils le veulent) et vos scans chaque jour.'],
  ];
  return (
    <section id="qpl-probleme" className="qpl-section qpl-avant-apres" aria-labelledby="qpl-probleme-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">Le problème</p>
          <h2 id="qpl-probleme-titre">Ce qui vous fait perdre des clients aujourd’hui.</h2>
        </div>
        <div className="qpl-aa">
          {lignes.map(([avant, apres]) => (
            <div key={avant} className="qpl-aa-ligne qpl-apparait">
              <p className="qpl-aa-avant"><span>Aujourd’hui</span>{avant}</p>
              <Icone nom="chevron" taille={20} />
              <p className="qpl-aa-apres"><span>Avec QR Point</span>{apres}</p>
            </div>
          ))}
        </div>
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
    <section id="qpl-comment" className="qpl-section qpl-sombre qpl-dynamique" aria-labelledby="qpl-dyn-titre">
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

function Tarifs({ connecte }) {
  const o = OFFRE_QRPOINT;
  return (
    <section id="qpl-tarifs" className="qpl-section qpl-tarifs" aria-labelledby="qpl-tarifs-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">L’offre</p>
          <h2 id="qpl-tarifs-titre">Le pack « Menu QR clé en main » : {prixQrPoint(o)} pour 12 mois.</h2>
          <p className="qpl-intro">Un seul prix, le même pour tous les métiers. Moins de 70 FCFA par jour. Pas d’abonnement mensuel.</p>
        </div>
        <div className="qpl-offres">
          <article className="qpl-offre premium qpl-apparait">
            <span className="qpl-offre-ruban">Fait pour vous</span>
            <h3>Menu QR clé en main</h3>
            <p className="qpl-prix"><b>{prixQrPoint(o)}</b> <span>{o.periode}</span></p>
            <ul>
              {o.fonctions.map((f) => <li key={f.texte}><Icone nom="coche" taille={16} /> <span>{f.texte}</span></li>)}
            </ul>
            {connecte
              ? <a className="qpl-btn principal large" href="#/accueil">Ouvrir mon espace</a>
              : <a className="qpl-btn principal large" href="#/inscription">Préparez ma page</a>}
          </article>
        </div>
        <Garantie />
        <ul className="qpl-rassurance qpl-apparait">
          <li><Icone nom="telephone" taille={18} /> <span><b>Rien à faire de votre côté.</b> Une photo de votre menu suffit.</span></li>
          <li><Icone nom="coche" taille={18} /> <span><b>Aucun paiement en ligne.</b> Espèces contre reçu ou Mobile Money.</span></li>
          <li><Icone nom="horloge" taille={18} /> <span><b>Prêt sous 48 heures</b> après le paiement. Renouvellement : 25 000 FCFA par an.</span></li>
        </ul>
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
          <h2 id="qpl-final-titre">Chaque jour sans QR Point, des clients repartent sans avoir vu votre menu.</h2>
          <p>Inscrivez votre commerce en deux minutes et envoyez une photo de votre menu. On prépare votre page, vous la voyez avant de payer. 25 000 FCFA pour 12 mois.</p>
          <div className="qpl-hero-actions">
            {connecte
              ? <a className="qpl-btn blanc grand" href="#/accueil">Ouvrir mon espace</a>
              : <a className="qpl-btn blanc grand" href="#/inscription">Préparez ma page <Icone nom="chevron" taille={18} /></a>}
            <a className="qpl-btn grand fantome-clair" href={lienWhatsAppQrPoint()} target="_blank" rel="noreferrer">WhatsApp {CONTACT_QRPOINT.telephone}</a>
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
          <a href="#/demo">Démo en direct</a>
          <a href="#/comment">Comment ça marche</a>
          <a href="#/fonctionnalites">Toutes les fonctions</a>
          <a href="#/tarifs">L’offre</a>
          <a href="#/faq">Questions</a>
        </nav>
        <nav aria-label="Aide">
          <h3>Aide</h3>
          <a href="#/faq">Questions</a>
          <a href="#/contact">Contact</a>
          <a href={lienWhatsAppQrPoint()} target="_blank" rel="noreferrer">WhatsApp {CONTACT_QRPOINT.telephone}</a>
          <a href="#/connexion">Connexion</a>
          <a href="#/inscription">S’inscrire</a>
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
