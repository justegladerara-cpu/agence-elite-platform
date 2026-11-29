// @vitest-environment jsdom
// Style « Futuriste » de la nouvelle version (The Dream, 2026-11-29) : choix, jetons, effets réduits, garde-fous CSS.
import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { ambianceDe, appliquerAmbiance, degradesMarque, PALETTE_FUTUR, policesDe } from '../src/modules/experience/ambiance.js';
import { mouvementCoupe } from '../src/modules/experience/Futuriste.jsx';

const etab = (apparence, nouvelle = true) => ({ etablissement: { nouvelle_version: nouvelle, apparence } });

describe('choix du style', () => {
  test('les autres clients (sans nouvelle version) ne reçoivent jamais le style', () => {
    expect(ambianceDe(etab({ theme: 'futuriste' }, false))).toBeNull();
    expect(ambianceDe({})).toBeNull();
  });
  test('futuriste : sombre seulement, effets complets et néons par défaut', () => {
    expect(ambianceDe(etab({ theme: 'futuriste' }))).toMatchObject({ theme: 'futuriste', mode: 'nuit', effets: 'complets', signature: 'neon' });
    expect(ambianceDe(etab({ theme: 'futuriste', mode: 'jour', effets: 'reduits', signature: 'marque' })))
      .toMatchObject({ mode: 'nuit', effets: 'reduits', signature: 'marque' });
    expect(ambianceDe(etab({ theme: 'futuriste', effets: 'n’importe quoi' })).effets).toBe('complets');
  });
  test('un style inconnu ou absent reste le noir et or (rien ne change pour un réglage déjà enregistré)', () => {
    expect(ambianceDe(etab({ theme: 'autre' })).theme).toBe('dream');
    expect(ambianceDe(etab({})).theme).toBe('dream');
    expect(ambianceDe(etab({ theme: 'dream', mode: 'jour' }))).toMatchObject({ theme: 'dream', mode: 'jour' });
  });
  test('chaque style garde ses polices', () => {
    expect(policesDe({}, 'futuriste')).toEqual({ titre: 'Sora', texte: 'Inter', chiffres: 'Sora' });
    expect(policesDe({ polices: { titre: 'Cinzel' } }, 'futuriste').titre).toBe('Sora');
    expect(policesDe({ polices_futur: { titre: 'Oswald' } }, 'futuriste').titre).toBe('Oswald');
    expect(policesDe({ polices_futur: { titre: 'Oswald' } }).titre).toBe('Playfair Display');
  });
});

describe('jetons posés sur la page', () => {
  test('futuriste → noir et or → rien : aucune couleur ne reste collée', () => {
    const racine = document.createElement('div');
    appliquerAmbiance(ambianceDe(etab({ theme: 'futuriste', effets: 'reduits' })), racine);
    expect(racine.dataset.look).toBe('futuriste');
    expect(racine.dataset.effets).toBe('reduits');
    expect(racine.dataset.ambiance).toBe('dream');
    expect(racine.style.getPropertyValue('--fond')).toBe(PALETTE_FUTUR['--fond']);
    expect(racine.style.getPropertyValue('--ff-grad')).toContain('#22E4FF');
    expect(racine.style.getPropertyValue('--police-titre')).toContain('Sora');

    appliquerAmbiance(ambianceDe(etab({ theme: 'dream', mode: 'nuit' })), racine);
    expect(racine.dataset.look).toBeUndefined();
    expect(racine.dataset.effets).toBeUndefined();
    expect(racine.style.getPropertyValue('--ff-grad')).toBe('');
    expect(racine.style.getPropertyValue('--fond')).toBe('#0B0B0D');

    appliquerAmbiance(null, racine);
    expect(racine.dataset.ambiance).toBeUndefined();
    expect(racine.style.getPropertyValue('--fond')).toBe('');
  });
  test('« Couleur du bar » : les dégradés partent de la couleur de l’établissement', () => {
    const racine = document.createElement('div');
    appliquerAmbiance(ambianceDe(etab({ theme: 'futuriste', signature: 'marque' })), racine, '#b45309');
    expect(racine.style.getPropertyValue('--degrade-marque')).toContain('#b45309');
    expect(racine.style.getPropertyValue('--accent-fort')).toBe('#b45309');
    // Couleur abîmée : on garde les néons.
    expect(degradesMarque('rouge')['--ff-grad']).toContain('#22E4FF');
  });
});

describe('effets réduits', () => {
  test('aucun mouvement avec « Effets réduits » ou les animations réduites de l’appareil', () => {
    const r = document.documentElement;
    r.dataset.effets = 'reduits';
    expect(mouvementCoupe()).toBe(true);
    r.dataset.effets = 'complets';
    r.dataset.animations = 'reduit';
    expect(mouvementCoupe()).toBe(true);
    delete r.dataset.effets;
    delete r.dataset.animations;
  });
});

describe('garde-fous de la feuille futuriste.css', () => {
  const css = readFileSync('src/modules/experience/futuriste.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // Sélecteurs de règles (hors @keyframes, @property) : chacun doit viser le style futuriste ou un élément .ff-*.
  const selecteurs = [];
  const sansImages = css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@property[^{]+\{[^{}]*\}/g, '');
  for (const m of sansImages.matchAll(/([^{};]+)\{[^{}]*\}/g)) {
    const groupe = m[1].trim().replace(/^@media[^{]*$/, '');
    if (!groupe || groupe.startsWith('@')) continue;
    // Virgules hors parenthèses seulement (« :is(.a, .b) » reste un seul sélecteur).
    let profondeur = 0;
    let courant = '';
    for (const c of groupe) {
      if (c === '(') profondeur += 1;
      if (c === ')') profondeur -= 1;
      if (c === ',' && profondeur === 0) { selecteurs.push(courant.trim()); courant = ''; } else courant += c;
    }
    if (courant.trim()) selecteurs.push(courant.trim());
  }
  test('la feuille contient des règles', () => {
    expect(selecteurs.length).toBeGreaterThan(100);
  });
  test.each(selecteurs)('« %s » ne touche que le style futuriste', (s) => {
    expect(s).toMatch(/^(:root\[data-look='futuriste'\]|\.ff-|@media)/);
  });
  test('tout le style est pour l’écran (rien dans les impressions)', () => {
    expect(css).not.toMatch(/@media print/);
    expect(css).toMatch(/@media screen \{/);
  });
  test('pas de flou d’arrière-plan sur les cartes (coûteux sur une tablette, le document l’interdit)', () => {
    const regleCartes = css.match(/:root\[data-look='futuriste'\] \.carte,\n[^{]*\{[^}]*\}/)?.[0] ?? '';
    expect(regleCartes).not.toMatch(/backdrop-filter/);
  });
});
