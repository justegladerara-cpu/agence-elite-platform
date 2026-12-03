// Sections riches de la page d'accueil QR Point (version finale, 2026-12-02) : démo en direct (le vrai moteur des
// pages mobiles), toutes les fonctions avec fenêtres de détail, offre empilée, calculateur, barre d'action collante,
// fenêtre avant de partir. Rien d'inventé : pas de chiffre de vente, pas de témoignage, pas de garantie.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icone } from '../../ui/composants.jsx';
import { svgQr } from '../../noyau/qr.js';
import { PageQr } from '../../public/PageQr.jsx';
import { nouveauBloc } from '../../modules/caisse/pageQr.js';
import { MODELES_PAGES, blocsModele } from '../modelesPages.js';
import { SITE_QRPOINT } from '../marque.js';
import { OFFRE_QRPOINT, prixQrPoint } from '../offres.js';
import { BONUS, GROUPES_FONCTIONS, PILE_VALEUR, RESULTATS, VIDEO_QRPOINT } from './contenu.js';

const reduit = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const formatF = (n) => `${new Intl.NumberFormat('fr-FR').format(Math.max(0, Math.round(n))).replace(/[\u202f\u00a0]/g, ' ')} FCFA`;

// Un vrai QR code (il mène à QR Point), dessiné par le même moteur que celui des clients.
export function VraiQr({ texte = SITE_QRPOINT, couleur = '#1c0b46', degrade = '#5a17d0', className = '', titre = 'QR code vers QR Point' }) {
  const svg = useMemo(() => svgQr(texte, { style: { modules: 'arrondi', yeux: 'arrondi', couleur, degrade, fond: '#ffffff', marge: 1 } }), [texte, couleur, degrade]);
  return <span className={`qpl-vrai-qr ${className}`} role="img" aria-label={titre} dangerouslySetInnerHTML={{ __html: svg }} />;
}

// Fenêtre (pop-up) accessible : Échap ou clic à côté pour fermer, le focus va dans la fenêtre.
export function Fenetre({ titre, onFermer, children, className = '' }) {
  const boite = useRef(null);
  useEffect(() => {
    const avant = document.activeElement;
    boite.current?.focus();
    const touche = (e) => { if (e.key === 'Escape') onFermer(); };
    document.addEventListener('keydown', touche);
    document.body.classList.add('qpl-fenetre-ouverte');
    return () => {
      document.removeEventListener('keydown', touche);
      document.body.classList.remove('qpl-fenetre-ouverte');
      avant?.focus?.();
    };
  }, [onFermer]);
  return (
    <div className="qpl-voile" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div className={`qpl-fenetre ${className}`} role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1} ref={boite}>
        <button type="button" className="qpl-fenetre-fermer" aria-label="Fermer" onClick={onFermer}><Icone nom="fermer" taille={18} /></button>
        {children}
      </div>
    </div>
  );
}

// --- Démo en direct ------------------------------------------------------------------------------------------------
const EXTRAS = [
  ['horaires', 'Horaires'],
  ['coupon', 'Coupon'],
  ['faq', 'Questions'],
  ['carte', 'Adresse'],
];
const COULEURS = ['#5a17d0', '#a614e3', '#0f766e', '#c2410c', '#1d4ed8', '#1c0b46'];

export function blocsDemo(metier, nom, extras = []) {
  const base = (blocsModele(metier, { nom: nom || 'Votre commerce', numero: '242060000000' }) ?? [])
    .map((b) => (b.sections ? { ...b, sections: b.sections.map((s) => ({ ...s, lignes: (s.lignes ?? []).map((l) => ({ ...l, nom: String(l.nom ?? '').replace(/^Exemple : /, '') })) })) } : b))
    .map((b) => (typeof b.texte === 'string' ? { ...b, texte: b.texte.replace(/^Exemple : /, '') } : b));
  const ajouts = extras.map((t) => {
    if (t === 'faq') return { ...nouveauBloc('faq'), questions: [{ q: 'Livrez-vous ?', r: 'Oui, écrivez-nous sur WhatsApp.' }, { q: 'Acceptez-vous Mobile Money ?', r: 'Oui.' }] };
    if (t === 'carte') return { ...nouveauBloc('carte'), adresse: 'Votre adresse, votre quartier' };
    return nouveauBloc(t);
  });
  const i = base.findIndex((b) => b.type === 'formulaire');
  return i < 0 ? [...base, ...ajouts] : [...base.slice(0, i), ...ajouts, ...base.slice(i)];
}

export function Demo() {
  const [metier, setMetier] = useState(MODELES_PAGES[0].id);
  const [nom, setNom] = useState('');
  const [couleur, setCouleur] = useState(COULEURS[0]);
  const [extras, setExtras] = useState(['horaires', 'coupon']);
  const basculer = (t) => setExtras((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]));
  const page = useMemo(() => ({ couleur, blocs: blocsDemo(metier, nom.trim(), extras) }), [metier, nom, couleur, extras]);
  const modele = MODELES_PAGES.find((m) => m.id === metier);
  return (
    <section id="qpl-demo" className="qpl-section qpl-demo" aria-labelledby="qpl-demo-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">Démo en direct</p>
          <h2 id="qpl-demo-titre">Voyez <em>votre</em> page, maintenant.</h2>
          <p className="qpl-intro">Choisissez votre métier, écrivez le nom de votre commerce : c’est la vraie page que vos clients verront en scannant.</p>
        </div>
        <div className="qpl-demo-grille">
          <div className="qpl-demo-reglages qpl-apparait">
            <p className="qpl-demo-etape"><b>1</b> Votre métier</p>
            <div className="qpl-puces" role="group" aria-label="Votre métier">
              {MODELES_PAGES.map((m) => (
                <button key={m.id} type="button" className={m.id === metier ? 'actif' : ''} aria-pressed={m.id === metier} onClick={() => setMetier(m.id)}>
                  <span aria-hidden="true">{m.icone}</span> {m.nom}
                </button>
              ))}
            </div>
            <p className="qpl-demo-phrase">{modele?.phrase}</p>
            <label className="qpl-demo-champ">
              <span className="qpl-demo-etape"><b>2</b> Le nom de votre commerce</span>
              <input value={nom} maxLength={40} placeholder="Ex. : Chez Mama Ngudi" onChange={(e) => setNom(e.target.value)} />
            </label>
            <p className="qpl-demo-etape"><b>3</b> Votre couleur</p>
            <div className="qpl-demo-couleurs" role="group" aria-label="Votre couleur">
              {COULEURS.map((c) => (
                <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={c === couleur} className={c === couleur ? 'actif' : ''} style={{ background: c }} onClick={() => setCouleur(c)} />
              ))}
            </div>
            <p className="qpl-demo-etape"><b>4</b> Ajoutez des blocs</p>
            <div className="qpl-puces" role="group" aria-label="Blocs en plus">
              {EXTRAS.map(([t, l]) => (
                <button key={t} type="button" className={extras.includes(t) ? 'actif' : ''} aria-pressed={extras.includes(t)} onClick={() => basculer(t)}>
                  {extras.includes(t) ? '✓' : '+'} {l}
                </button>
              ))}
            </div>
            <a className="qpl-btn principal grand" href={`#/inscription?metier=${encodeURIComponent(metierVersSolution(metier))}`}>Je veux cette page <Icone nom="chevron" taille={18} /></a>
            <small className="qpl-demo-note">Exemple de démonstration. Votre vraie page est préparée avec vos prix, votre logo et votre WhatsApp.</small>
          </div>
          <div className="qpl-demo-scene qpl-apparait" aria-label="Aperçu de la page sur un téléphone">
            <div className="qpl-demo-tel">
              <div className="qpl-demo-tel-ecran" key={`${metier}-${couleur}`}>
                <PageQr apercu page={page} nom={nom || 'Votre commerce'} niveauTitre={2} />
              </div>
            </div>
            <div className="qpl-demo-qr">
              <VraiQr couleur="#1c0b46" degrade={couleur} titre="QR code de démonstration" />
              <small>Le QR imprimé sur vos tables</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Modèle de page → métier du formulaire de demande d'accès.
const metierVersSolution = (id) => ({ restaurant: 'restaurants', salon: 'salons', boutique: 'boutiques', hotel: 'hotels', evenement: 'evenements', artisan: 'services', carte: 'entreprises' }[id] ?? '');

// --- Toutes les fonctions -------------------------------------------------------------------------------------------
export function Fonctions() {
  const [groupe, setGroupe] = useState(GROUPES_FONCTIONS[0].id);
  const [ouverte, setOuverte] = useState(null);
  const g = GROUPES_FONCTIONS.find((x) => x.id === groupe);
  return (
    <section id="qpl-fonctionnalites" className="qpl-section qpl-fonctions" aria-labelledby="qpl-fonctions-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">Comment on obtient ces résultats</p>
          <h2 id="qpl-fonctions-titre">Les outils derrière vos résultats, tous compris.</h2>
          <p className="qpl-intro">Vous n’avez pas à tout apprendre : l’équipe installe pour vous. Touchez un outil pour voir à quoi il sert.</p>
        </div>
        <div className="qpl-onglets qpl-apparait" role="tablist" aria-label="Familles de fonctions">
          {GROUPES_FONCTIONS.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === groupe} className={x.id === groupe ? 'actif' : ''} onClick={() => setGroupe(x.id)}>{x.nom}</button>
          ))}
        </div>
        <p className="qpl-fonctions-phrase" key={`p-${groupe}`}>{g.phrase}</p>
        <div className="qpl-fonctions-grille" role="tabpanel" key={groupe}>
          {g.fonctions.map((f, n) => (
            <button key={f.titre} type="button" className="qpl-fonction" style={{ '--n': n }} onClick={() => setOuverte(f)}>
              <span className="qpl-fonction-icone"><Icone nom={f.icone} taille={22} /></span>
              <strong>{f.titre}</strong>
              <span>{f.texte}</span>
              <small>Voir le détail <Icone nom="chevron" taille={14} /></small>
            </button>
          ))}
        </div>
      </div>
      {ouverte && (
        <Fenetre titre={ouverte.titre} onFermer={() => setOuverte(null)}>
          <span className="qpl-fonction-icone grand"><Icone nom={ouverte.icone} taille={28} /></span>
          <h3>{ouverte.titre}</h3>
          <p>{ouverte.texte}</p>
          <ul className="qpl-liste-coches">
            {ouverte.details.map((d) => <li key={d}><Icone nom="coche" taille={16} /> {d}</li>)}
          </ul>
          <p className="qpl-fenetre-prix">Compris dans {OFFRE_QRPOINT.nom} : <b>{prixQrPoint(OFFRE_QRPOINT)}</b> pour 12 mois.</p>
          <a className="qpl-btn principal large" href="#/inscription">Préparez ma page</a>
        </Fenetre>
      )}
    </section>
  );
}

// --- Offre empilée ----------------------------------------------------------------------------------------------------
export function Valeur() {
  return (
    <section id="qpl-valeur" className="qpl-section qpl-sombre qpl-valeur" aria-labelledby="qpl-valeur-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre clair">Ce que vous recevez</p>
          <h2 id="qpl-valeur-titre">Tout ça remplace des dépenses et des soucis <em>que vous avez déjà.</em></h2>
        </div>
        <ol className="qpl-pile">
          {PILE_VALEUR.map(([quoi, remplace], n) => (
            <li key={quoi} className="qpl-apparait" style={{ '--n': n }}>
              <span className="qpl-pile-coche" aria-hidden="true"><Icone nom="coche" taille={16} /></span>
              <b>{quoi}</b>
              <span className="qpl-pile-remplace">À la place de : {remplace.charAt(0).toLowerCase() + remplace.slice(1)}</span>
            </li>
          ))}
        </ol>
        <h3 className="qpl-bonus-titre qpl-apparait">Et en plus, offerts avec votre accès</h3>
        <div className="qpl-bonus">
          {BONUS.map((b, n) => (
            <article key={b.titre} className="qpl-bonus-carte qpl-apparait" style={{ '--n': n }}>
              <span className="qpl-bonus-etiquette">Bonus {n + 1}</span>
              <Icone nom={b.icone} taille={24} />
              <strong>{b.titre}</strong>
              <p>{b.texte}</p>
            </article>
          ))}
        </div>
        <div className="qpl-total qpl-apparait">
          <p>Tout cela, pour 12 mois : <b>{prixQrPoint(OFFRE_QRPOINT)}</b>.</p>
          <p className="qpl-total-jour">Soit <b>{formatF(OFFRE_QRPOINT.prix / 365)}</b> par jour, moins qu’un jus.</p>
          <a className="qpl-btn blanc grand" href="#/inscription">Préparez ma page <Icone nom="chevron" taille={18} /></a>
        </div>
      </div>
    </section>
  );
}

// --- Calculateur (avec les chiffres du commerçant) -------------------------------------------------------------------
export function calculEconomie({ impression, fois }) {
  const depense = Math.max(0, Number(impression) || 0) * Math.max(0, Number(fois) || 0);
  return { depense, difference: depense - OFFRE_QRPOINT.prix };
}

export function Calculateur() {
  const [impression, setImpression] = useState(10000);
  const [fois, setFois] = useState(3);
  const { depense, difference } = calculEconomie({ impression, fois });
  return (
    <section id="qpl-calcul" className="qpl-section qpl-calcul" aria-labelledby="qpl-calcul-titre">
      <div className="qpl-cadre qpl-calcul-grille">
        <div className="qpl-apparait">
          <p className="qpl-surtitre">Calculez vous-même</p>
          <h2 id="qpl-calcul-titre">Combien vous coûtent vos menus et affiches papier ?</h2>
          <p className="qpl-intro">Mettez vos propres chiffres. Les valeurs de départ ne sont qu’un exemple.</p>
        </div>
        <div className="qpl-calcul-carte qpl-apparait">
          <label>
            <span>Prix d’une impression de vos menus, tarifs ou affiches</span>
            <input type="number" min={0} step={500} inputMode="numeric" value={impression} onChange={(e) => setImpression(e.target.value)} aria-label="Prix d’une impression en FCFA" />
            <input type="range" min={0} max={100000} step={1000} value={Number(impression) || 0} onChange={(e) => setImpression(e.target.value)} aria-hidden="true" tabIndex={-1} />
          </label>
          <label>
            <span>Nombre de fois où vous réimprimez dans l’année (prix qui changent, papier abîmé…)</span>
            <input type="number" min={0} max={52} inputMode="numeric" value={fois} onChange={(e) => setFois(e.target.value)} aria-label="Nombre de réimpressions par an" />
            <input type="range" min={0} max={24} value={Number(fois) || 0} onChange={(e) => setFois(e.target.value)} aria-hidden="true" tabIndex={-1} />
          </label>
          <div className="qpl-calcul-resultat" aria-live="polite">
            <p>Vos réimpressions sur un an : <b>{formatF(depense)}</b></p>
            <p>QR Point pour un an : <b>{prixQrPoint(OFFRE_QRPOINT)}</b>, et vous changez vos prix autant de fois que vous voulez.</p>
            <p className={`qpl-calcul-verdict ${difference >= 0 ? 'bon' : ''}`}>
              {difference >= 0
                ? <>Avec vos chiffres, QR Point vous laisse <b>{formatF(difference)}</b> de plus dans la poche, sans compter les avis, la fidélité et les statistiques.</>
                : <>Avec vos chiffres, il reste <b>{formatF(-difference)}</b> à couvrir sur l’année : une poignée de clients en plus grâce au WhatsApp, au coupon ou à la carte de fidélité.</>}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// --- Barre d'action collante et barre de progression ------------------------------------------------------------------
export function BarreAction({ connecte }) {
  const [visible, setVisible] = useState(false);
  const [progres, setProgres] = useState(0);
  useEffect(() => {
    const maj = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgres(h > 0 ? Math.min(1, window.scrollY / h) : 0);
      setVisible(window.scrollY > window.innerHeight * 0.8 && (h <= 0 || window.scrollY < h - 260));
    };
    maj();
    window.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('resize', maj);
    return () => { window.removeEventListener('scroll', maj); window.removeEventListener('resize', maj); };
  }, []);
  return (
    <>
      <div className="qpl-progression" aria-hidden="true" style={{ transform: `scaleX(${progres})` }} />
      {!connecte && (
        <div className={`qpl-barre-action ${visible ? 'visible' : ''}`} aria-hidden={!visible}>
          <span><b>Vous voyez votre page avant de payer</b> · {prixQrPoint(OFFRE_QRPOINT)} pour 12 mois</span>
          <a className="qpl-btn principal" href="#/inscription" tabIndex={visible ? 0 : -1}>Préparez ma page</a>
        </div>
      )}
    </>
  );
}

// --- Fenêtre « avant de partir » : une seule fois par visite ---------------------------------------------------------
const CLE_SORTIE = 'qrpoint.fenetre-sortie';
const dejaVue = () => { try { return window.sessionStorage.getItem(CLE_SORTIE) === '1'; } catch { return false; } };
const marquerVue = () => { try { window.sessionStorage.setItem(CLE_SORTIE, '1'); } catch { /* sans gravité */ } };

export function FenetreSortie({ connecte, delai = 45000 }) {
  const [ouverte, setOuverte] = useState(false);
  useEffect(() => {
    if (connecte || dejaVue()) return undefined;
    const ouvrir = () => { if (!dejaVue()) { marquerVue(); setOuverte(true); } };
    const sortie = (e) => { if (e.clientY <= 0 && !e.relatedTarget) ouvrir(); };
    document.addEventListener('mouseout', sortie);
    const t = setTimeout(ouvrir, delai);
    return () => { document.removeEventListener('mouseout', sortie); clearTimeout(t); };
  }, [connecte, delai]);
  if (!ouverte) return null;
  const fermer = () => setOuverte(false);
  return (
    <Fenetre titre="Avant de partir" onFermer={fermer} className="qpl-fenetre-sortie">
      <p className="qpl-surtitre">Avant de partir</p>
      <h3>Voyez QR Point sur votre propre téléphone, avant de payer.</h3>
      <p>Envoyez juste une photo de votre menu. On prépare votre page, vous la recevez sur WhatsApp et vous décidez ensuite. Rien à payer pour l’inscription.</p>
      <ul className="qpl-liste-coches">
        <li><Icone nom="coche" taille={16} /> {prixQrPoint(OFFRE_QRPOINT)} pour 12 mois, tout compris</li>
        <li><Icone nom="coche" taille={16} /> Installation faite pour vous, prête sous 48 heures</li>
        <li><Icone nom="coche" taille={16} /> Aucun paiement en ligne</li>
      </ul>
      <a className="qpl-btn principal large" href="#/inscription" onClick={fermer}>Préparez ma page</a>
      <a className="qpl-btn large fantome" href="#/demo" onClick={(e) => { e.preventDefault(); fermer(); document.getElementById('qpl-demo')?.scrollIntoView({ behavior: reduit() ? 'auto' : 'smooth' }); }}>Essayer la démo ici</a>
    </Fenetre>
  );
}

// --- Résultats (ce qu'on vend) -----------------------------------------------------------------------------------------
function SceneResultat({ scene }) {
  // Petites scènes animées en CSS, purement illustratives (aria-hidden) : aucun chiffre réel.
  switch (scene) {
    case 'menu':
      return <div className="qpl-sc qpl-sc-menu"><i /><p><span>Poulet braisé</span><b>4 500</b></p><p><span>Saka-saka</span><b>2 500</b></p><p><span>Jus de bissap</span><b>1 000</b></p></div>;
    case 'whatsapp':
      return <div className="qpl-sc qpl-sc-wa"><p className="a">Bonjour, 2 poulets à emporter 🙏</p><p className="b">C’est noté, prêt dans 20 min ✅</p><p className="a">Merci !</p></div>;
    case 'marque':
      return <div className="qpl-sc qpl-sc-marque"><span className="logo">MN</span><b>Chez Mama Ngudi</b><small>Restaurant · Pointe-Noire</small><span className="ligne" /><span className="ligne courte" /></div>;
    case 'fidelite':
      return <div className="qpl-sc qpl-sc-fid">{[0, 1, 2, 3, 4].map((n) => <span key={n} style={{ '--n': n }}>★</span>)}<small>Encore une visite : cadeau !</small></div>;
    case 'prix':
      return <div className="qpl-sc qpl-sc-prix"><p><span>Poulet braisé</span><b><s>4 000</s> <em>4 500</em></b></p><small>Modifié · le QR ne change pas</small></div>;
    default:
      return <div className="qpl-sc qpl-sc-stats">{[40, 65, 50, 85, 70, 95, 60].map((h, n) => <span key={n} style={{ '--h': `${h}%`, '--n': n }} />)}</div>;
  }
}

export function Resultats() {
  return (
    <section id="qpl-resultats" className="qpl-section qpl-resultats" aria-labelledby="qpl-resultats-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre">Ce que vous obtenez</p>
          <h2 id="qpl-resultats-titre">Vous n’achetez pas un QR code. <em>Vous achetez des clients qui commandent.</em></h2>
          <p className="qpl-intro">Voici ce qui change dans votre commerce, dès que vos QR codes sont sur les tables.</p>
        </div>
        <div className="qpl-resultats-grille">
          {RESULTATS.map((r, n) => (
            <article key={r.id} className="qpl-resultat qpl-apparait" style={{ '--n': n }}>
              <div className="qpl-resultat-scene" aria-hidden="true"><SceneResultat scene={r.scene} /></div>
              <span className="qpl-resultat-icone"><Icone nom={r.icone} taille={20} /></span>
              <h3>{r.titre}</h3>
              <p>{r.texte}</p>
            </article>
          ))}
        </div>
        <div className="qpl-centre qpl-apparait">
          <a className="qpl-btn principal grand" href="#/inscription">Je veux ces résultats <Icone nom="chevron" taille={18} /></a>
          <p className="qpl-sous-bouton">Vous voyez votre page avant de payer.</p>
        </div>
      </div>
    </section>
  );
}

// --- Vidéo explicative -------------------------------------------------------------------------------------------------
const ETAPES_FILM = [
  { titre: 'Le client scanne', texte: 'Le QR code sur la table', icone: 'qr' },
  { titre: 'Il voit votre menu', texte: 'Photos, prix, promos', icone: 'telephone' },
  { titre: 'Il vous écrit', texte: 'Commande sur WhatsApp', icone: 'message' },
  { titre: 'Il revient', texte: 'Fidélité et avis', icone: 'etoile' },
];

export function Video({ video = VIDEO_QRPOINT }) {
  const [etape, setEtape] = useState(0);
  useEffect(() => {
    if (video.mp4 || reduit()) return undefined;
    const t = setInterval(() => setEtape((x) => (x + 1) % ETAPES_FILM.length), 2200);
    return () => clearInterval(t);
  }, [video.mp4]);
  return (
    <section id="qpl-video" className="qpl-section qpl-sombre qpl-video" aria-labelledby="qpl-video-titre">
      <div className="qpl-cadre">
        <div className="qpl-tete-section centre qpl-apparait">
          <p className="qpl-surtitre clair">En vidéo</p>
          <h2 id="qpl-video-titre">Comprendre QR Point <em>en un coup d’œil.</em></h2>
        </div>
        <div className="qpl-video-cadre qpl-apparait">
          {video.mp4 ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video className="qpl-video-lecteur" src={video.mp4} poster={video.affiche || undefined} controls playsInline preload="metadata" aria-label="Vidéo de présentation de QR Point" />
          ) : (
            <div className="qpl-film" role="img" aria-label="Animation : le client scanne, voit le menu, vous écrit sur WhatsApp et revient">
              <div className="qpl-film-scene" key={etape}>
                <span className="qpl-film-icone"><Icone nom={ETAPES_FILM[etape].icone} taille={44} /></span>
                <strong>{ETAPES_FILM[etape].titre}</strong>
                <small>{ETAPES_FILM[etape].texte}</small>
              </div>
              <ol className="qpl-film-etapes" aria-hidden="true">
                {ETAPES_FILM.map((x, n) => <li key={x.titre} className={n === etape ? 'actif' : n < etape ? 'fait' : ''}><span>{n + 1}</span>{x.titre}</li>)}
              </ol>
              <span className="qpl-film-lecture" aria-hidden="true"><Icone nom="chevron" taille={28} /></span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// --- Garantie ----------------------------------------------------------------------------------------------------------
export function Garantie() {
  return (
    <div className="qpl-garantie qpl-apparait">
      <span className="qpl-garantie-sceau" aria-hidden="true"><Icone nom="coche" taille={30} /></span>
      <div>
        <h3>Vous voyez votre page avant de payer.</h3>
        <p>Vous envoyez votre menu, on prépare votre page et vos QR codes, vous recevez l’aperçu sur WhatsApp. Elle ne vous plaît pas ? Vous ne payez rien.</p>
      </div>
    </div>
  );
}
