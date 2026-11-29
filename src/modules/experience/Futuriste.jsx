import React, { useEffect, useRef, useState } from 'react';

// Style « Futuriste » (2026-11-29) : le décor et les gestes vivants du document « FUTURISTIC PREMIUM UI ».
// Couche d'affichage seulement : aucune donnée, aucun droit, aucun appel à la base. Rien n'est monté quand le style
// n'est pas choisi ; tout s'arrête avec « Effets réduits », le réglage « Animations » de l'appareil ou
// « réduire les animations » du téléphone. Les impressions (tickets, Z, factures) ne voient jamais ce décor.

const racine = () => (typeof document === 'undefined' ? null : document.documentElement);

// Vrai quand il ne faut aucun mouvement : effets réduits, animations réduites sur l'appareil, ou système.
export function mouvementCoupe() {
  const r = racine();
  if (!r) return true;
  if (r.dataset.effets === 'reduits' || r.dataset.animations === 'reduit') return true;
  try {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

const COULEURS_PARTICULES = ['34, 228, 255', '46, 107, 255', '139, 92, 255', '255, 61, 200'];

// Particules reliées (« constellation ») : 34 points, 20 images par seconde au plus, arrêt quand l'onglet est caché.
function Particules() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return undefined;
    let largeur = 0;
    let hauteur = 0;
    let points = [];
    let minuteur = null;
    let dernier = 0;
    const echelle = Math.min(window.devicePixelRatio || 1, 2);
    const taille = () => {
      largeur = window.innerWidth;
      hauteur = window.innerHeight;
      canvas.width = Math.round(largeur * echelle);
      canvas.height = Math.round(hauteur * echelle);
      ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
    };
    const semer = () => {
      // Moins de points sur un petit écran (téléphone) : même effet, moins de calcul.
      const nombre = largeur < 700 ? 18 : 34;
      points = Array.from({ length: nombre }, () => ({
        x: Math.random() * largeur,
        y: Math.random() * hauteur,
        r: 0.4 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.05 - Math.random() * 0.18,
        c: COULEURS_PARTICULES[Math.floor(Math.random() * COULEURS_PARTICULES.length)],
      }));
    };
    const dessiner = () => {
      ctx.clearRect(0, 0, largeur, hauteur);
      for (let i = 0; i < points.length; i += 1) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j += 1) {
          const b = points[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 126) {
            ctx.strokeStyle = `rgba(140, 170, 255, ${0.09 * (1 - d / 126)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const p of points) {
        ctx.fillStyle = `rgba(${p.c}, 0.75)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const bouger = () => {
      for (const p of points) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -4) { p.y = hauteur + 4; p.x = Math.random() * largeur; }
        if (p.x < -4) p.x = largeur + 4;
        if (p.x > largeur + 4) p.x = -4;
      }
    };
    const boucle = (t) => {
      minuteur = requestAnimationFrame(boucle);
      if (t - dernier < 50) return;
      dernier = t;
      bouger();
      dessiner();
    };
    const arreter = () => { if (minuteur) cancelAnimationFrame(minuteur); minuteur = null; };
    const relancer = () => {
      arreter();
      if (document.visibilityState === 'hidden') return;
      if (mouvementCoupe()) { dessiner(); return; }
      minuteur = requestAnimationFrame(boucle);
    };
    const auRedimensionnement = () => { taille(); semer(); relancer(); };
    taille();
    semer();
    relancer();
    window.addEventListener('resize', auRedimensionnement);
    document.addEventListener('visibilitychange', relancer);
    // Le réglage « Effets » ou « Animations » peut changer pendant que l'écran est ouvert.
    const observateur = new MutationObserver(relancer);
    observateur.observe(document.documentElement, { attributes: true, attributeFilter: ['data-effets', 'data-animations'] });
    return () => {
      arreter();
      window.removeEventListener('resize', auRedimensionnement);
      document.removeEventListener('visibilitychange', relancer);
      observateur.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="ff-particules" aria-hidden="true" />;
}

// Fond vivant en 6 couches : base dégradée, 3 halos qui dérivent, grille technique, particules, vignette.
export function FondFuturiste() {
  return (
    <div className="ff-fond" aria-hidden="true">
      <div className="ff-base" />
      <div className="ff-halo ff-halo-1" />
      <div className="ff-halo ff-halo-2" />
      <div className="ff-halo ff-halo-3" />
      <div className="ff-grille" />
      <Particules />
      <div className="ff-vignette" />
    </div>
  );
}

// Éléments qui reçoivent le projecteur et le liseré lumineux qui suivent le doigt ou la souris.
export const SURFACES_ECLAIREES = [
  '.carte', '.xp-tuile', '.xp-carte', '.kpi', '.stat-card', '.tuile-article', '.xp-produit', '.xp-moyen', '.xp-serveur',
  '.xp-modele', '.cockpit-domaine', '.carte-app', '.carte-fonction', '.indicateur',
].join(',');

// Éléments qui font une onde au toucher (retour immédiat, comme un vrai bouton).
const ONDES = ['.bouton', '.xp-moyen', '.tuile-article', '.xp-billets button', '.xp-serveur', '.xp-tuile.cliquable', '.xp-segments button',
  '.puces button', '.menu nav button', '.onglets-mobile button'].join(',');

function onde(cible, x, y) {
  // Un élément « static » devient « relative » pour porter l'onde ; un élément déjà placé (fixe, collé) ne change pas.
  if (getComputedStyle(cible).position === 'static') cible.style.position = 'relative';
  const r = cible.getBoundingClientRect();
  const d = Math.max(r.width, r.height) * 2.2;
  const cadre = document.createElement('span');
  cadre.className = 'ff-onde-cadre';
  cadre.setAttribute('aria-hidden', 'true');
  const el = document.createElement('span');
  el.className = 'ff-onde';
  el.style.width = `${d}px`;
  el.style.height = `${d}px`;
  el.style.left = `${x - r.left - d / 2}px`;
  el.style.top = `${y - r.top - d / 2}px`;
  cadre.appendChild(el);
  cible.appendChild(cadre);
  setTimeout(() => cadre.remove(), 720);
}

// Pilule lumineuse du menu : un seul indicateur qui glisse vers l'écran choisi (ressort).
function placerIndicateur() {
  const nav = document.querySelector('.menu nav');
  if (!nav) return;
  let ind = nav.querySelector(':scope > .ff-indicateur');
  const actif = nav.querySelector('button.actif');
  if (!actif) { if (ind) ind.style.opacity = '0'; return; }
  if (!ind) {
    ind = document.createElement('span');
    ind.className = 'ff-indicateur';
    ind.setAttribute('aria-hidden', 'true');
    nav.prepend(ind);
  }
  const rn = nav.getBoundingClientRect();
  const ra = actif.getBoundingClientRect();
  ind.style.opacity = '1';
  ind.style.height = `${ra.height}px`;
  ind.style.width = `${ra.width}px`;
  ind.style.transform = `translate(${ra.left - rn.left}px, ${ra.top - rn.top + nav.scrollTop}px)`;
}

// Gestes vivants posés sur tout le document (un seul écouteur, une mise à jour par image).
export function useGestesFuturistes(actif) {
  useEffect(() => {
    if (!actif || typeof document === 'undefined') return undefined;
    let enAttente = null;
    const survol = (e) => {
      if (enAttente) { enAttente = e; return; }
      enAttente = e;
      requestAnimationFrame(() => {
        const ev = enAttente;
        enAttente = null;
        if (!ev || mouvementCoupe()) return;
        const c = ev.target?.closest?.(SURFACES_ECLAIREES);
        if (!c) return;
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${ev.clientX - r.left}px`);
        c.style.setProperty('--my', `${ev.clientY - r.top}px`);
      });
    };
    const toucher = (e) => {
      if (mouvementCoupe() || e.button > 0) return;
      const c = e.target?.closest?.(ONDES);
      if (!c || c.disabled || c.closest('.zone-impression')) return;
      onde(c, e.clientX, e.clientY);
    };
    document.addEventListener('pointermove', survol, { passive: true });
    document.addEventListener('pointerdown', toucher, { passive: true });

    // Indicateur du menu : suit les changements d'écran, de taille et le défilement du menu.
    let image = null;
    const replacer = () => { if (image) return; image = requestAnimationFrame(() => { image = null; placerIndicateur(); }); };
    const obs = new MutationObserver(replacer);
    const brancher = () => {
      const menu = document.querySelector('.menu');
      if (menu) obs.observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    };
    brancher();
    replacer();
    window.addEventListener('resize', replacer);
    window.addEventListener('hashchange', replacer);
    return () => {
      document.removeEventListener('pointermove', survol);
      document.removeEventListener('pointerdown', toucher);
      window.removeEventListener('resize', replacer);
      window.removeEventListener('hashchange', replacer);
      obs.disconnect();
      if (image) cancelAnimationFrame(image);
      document.querySelectorAll('.ff-indicateur').forEach((el) => el.remove());
    };
  }, [actif]);
}

// Ouverture : anneaux lumineux et nom lettre par lettre, 1,3 s, une fois par ouverture de l'application.
// Le clic passe toujours au travers (la caissière n'attend jamais).
const CLE_OUVERTURE = 'ae-ouverture-futuriste';
export function OuvertureFuturiste({ nom }) {
  const [visible, setVisible] = useState(() => {
    try {
      if (mouvementCoupe() || sessionStorage.getItem(CLE_OUVERTURE)) return false;
      sessionStorage.setItem(CLE_OUVERTURE, '1');
      return true;
    } catch {
      return false;
    }
  });
  const [sortie, setSortie] = useState(false);
  useEffect(() => {
    if (!visible) return undefined;
    const a = setTimeout(() => setSortie(true), 1300);
    const b = setTimeout(() => setVisible(false), 1900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [visible]);
  if (!visible) return null;
  const lettres = [...(nom || 'The Dream')];
  return (
    <div className={`ff-ouverture ${sortie ? 'sortie' : ''}`} aria-hidden="true">
      <div className="ff-ouverture-anneaux"><i /><i /></div>
      <div className="ff-ouverture-nom">
        {lettres.map((l, i) => <span key={i} style={{ '--i': i }}>{l === ' ' ? ' ' : l}</span>)}
      </div>
      <div className="ff-ouverture-barre"><span /></div>
    </div>
  );
}

// Célébration d'un encaissement (appelée par effets.js) : onde verte et 18 particules autour de la coche.
export function particulesSucces(conteneur) {
  if (!conteneur || mouvementCoupe() || racine()?.dataset.look !== 'futuriste') return;
  const onde = document.createElement('i');
  onde.className = 'ff-succes-onde';
  conteneur.appendChild(onde);
  const couleurs = ['#22E4FF', '#2E6BFF', '#8B5CFF', '#FF3DC8', '#2BF5A0'];
  for (let i = 0; i < 18; i += 1) {
    const p = document.createElement('i');
    p.className = 'ff-succes-particule';
    const angle = (i / 18) * Math.PI * 2;
    const distance = 90 + Math.random() * 60;
    p.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
    p.style.background = couleurs[i % couleurs.length];
    p.style.boxShadow = `0 0 10px ${couleurs[i % couleurs.length]}`;
    conteneur.appendChild(p);
  }
}
