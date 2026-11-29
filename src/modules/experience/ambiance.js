// Ambiance « The Dream » : noir et or, tirée du logo (nouvelle version, 2026-10-25).
// Les jetons sont posés directement sur <html> (comme la couleur de marque), donc ils passent avant le thème
// clair ou sombre de l'appareil. Quitter l'ambiance retire tout : les autres établissements ne voient rien.

export const PALETTES = {
  nuit: {
    '--fond': '#0B0B0D',
    '--surface': '#16161A',
    '--surface-douce': '#1B1B20',
    '--surface-survol': '#212127',
    '--bordure': '#2A261B',
    '--bordure-forte': '#3D3522',
    '--bordure-champ': '#6E6143',
    '--texte': '#F5F1E6',
    '--texte-doux': '#C4BDAE',
    '--texte-faible': '#A39E93',
    '--accent': '#D4AF37',
    '--accent-fort': '#B8912A',
    '--accent-doux': '#2A2414',
    '--bleu-doux': '#2A2414',
    '--accent-2': '#F3D98B',
    '--accent-3': '#9C7A2B',
    '--vert': '#2FBF71',
    '--vert-doux': '#10291C',
    '--orange': '#F2A93B',
    '--orange-doux': '#33260F',
    '--rouge': '#E5484D',
    '--rouge-doux': '#3A1618',
    '--menu': '#0B0B0D',
    '--menu-texte': '#C4BDAE',
    '--menu-titre': '#8C8577',
    '--menu-survol': '#18171A',
    '--menu-actif': '#2A2414',
    '--menu-bordure': '#1F1C15',
    '--menu-fort': '#F5F1E6',
    '--menu-fort-actif': '#F3D98B',
    '--sur-or': '#0B0B0D',
    '--anneau': 'rgba(212, 175, 55, 0.16)',
    '--anneau-fort': 'rgba(212, 175, 55, 0.30)',
    '--ombre': '0 1px 2px rgba(0, 0, 0, 0.5)',
    '--ombre-carte': '0 0 0 1px rgba(212, 175, 55, 0.14), 0 8px 24px -10px rgba(0, 0, 0, 0.7)',
    '--ombre-survol': '0 0 0 1px rgba(212, 175, 55, 0.35), 0 18px 36px -14px rgba(0, 0, 0, 0.8)',
    '--ombre-bouton': '0 0 0 1px rgba(212, 175, 55, 0.22), 0 2px 6px -2px rgba(0, 0, 0, 0.6)',
    '--ombre-forte': '0 18px 40px rgba(0, 0, 0, 0.7)',
  },
  jour: {
    '--fond': '#FAF7F0',
    '--surface': '#FFFFFF',
    '--surface-douce': '#FBF8F1',
    '--surface-survol': '#F5EFE2',
    '--bordure': '#EDE4CF',
    '--bordure-forte': '#DCCDA8',
    '--bordure-champ': '#8E7A4A',
    '--texte': '#1A1712',
    '--texte-doux': '#5C5446',
    '--texte-faible': '#6F6656',
    '--accent': '#B8912A',
    '--accent-fort': '#8F6F1E',
    '--accent-doux': '#F6EDD4',
    '--bleu-doux': '#F6EDD4',
    '--accent-2': '#D4AF37',
    '--accent-3': '#9C7A2B',
    '--vert': '#1F8A52',
    '--vert-doux': '#E3F4EA',
    '--orange': '#B86E0B',
    '--orange-doux': '#FCF0DC',
    '--rouge': '#C42F34',
    '--rouge-doux': '#FBE6E6',
    '--menu': '#FFFFFF',
    '--menu-texte': '#5C5446',
    '--menu-titre': '#8E846F',
    '--menu-survol': '#F7F1E4',
    '--menu-actif': '#F6EDD4',
    '--menu-bordure': '#EDE4CF',
    '--menu-fort': '#1A1712',
    '--menu-fort-actif': '#8F6F1E',
    '--sur-or': '#1A1712',
    '--anneau': 'rgba(156, 122, 43, 0.16)',
    '--anneau-fort': 'rgba(156, 122, 43, 0.30)',
    '--ombre': '0 1px 2px rgba(60, 45, 10, 0.06)',
    '--ombre-carte': '0 0 0 1px rgba(156, 122, 43, 0.14), 0 8px 22px -10px rgba(60, 45, 10, 0.18)',
    '--ombre-survol': '0 0 0 1px rgba(156, 122, 43, 0.32), 0 18px 34px -14px rgba(60, 45, 10, 0.28)',
    '--ombre-bouton': '0 0 0 1px rgba(156, 122, 43, 0.24), 0 2px 5px -2px rgba(60, 45, 10, 0.18)',
    '--ombre-forte': '0 18px 40px rgba(60, 45, 10, 0.22)',
  },
};


// Ambiance « Futuriste » (2026-11-29, demandée par Juste) : tirée du document « DESIGN SYSTEM — FUTURISTIC PREMIUM UI »
// (copie dans docs/THE_DREAM_FUTURISTE.md). Cockpit de nuit bleu, verre fumé, néons cyan → bleu → violet → magenta.
// Sombre seulement (le document l'interdit en clair). Les textes gardent un contraste d'au moins 4,5 pour 1.
export const PALETTE_FUTUR = {
  '--fond': '#070A15',
  '--surface': '#0E1328',
  '--surface-douce': '#0B1022',
  '--surface-survol': '#151C3A',
  '--bordure': 'rgba(150, 175, 255, 0.10)',
  '--bordure-forte': 'rgba(150, 190, 255, 0.22)',
  '--bordure-champ': 'rgba(150, 190, 255, 0.34)',
  '--texte': '#ECF1FF',
  '--texte-doux': '#8C96B8',
  '--texte-faible': '#7480A3',
  '--accent': '#5B8BFF',
  '--accent-fort': '#2E6BFF',
  '--accent-doux': '#131D44',
  '--bleu-doux': '#131D44',
  '--accent-2': '#22E4FF',
  '--accent-3': '#8B5CFF',
  '--vert': '#2BF5A0',
  '--vert-doux': '#0A2A24',
  '--orange': '#FFB547',
  '--orange-doux': '#2E2312',
  '--rouge': '#FF4D6D',
  '--rouge-doux': '#33121F',
  '--menu': 'transparent',
  '--menu-texte': '#8C96B8',
  '--menu-titre': '#7480A3',
  '--menu-survol': 'rgba(255, 255, 255, 0.035)',
  '--menu-actif': 'rgba(46, 107, 255, 0.18)',
  '--menu-bordure': 'rgba(150, 175, 255, 0.10)',
  '--menu-fort': '#ECF1FF',
  '--menu-fort-actif': '#FFFFFF',
  '--sur-or': '#FFFFFF',
  '--anneau': 'rgba(150, 175, 255, 0.10)',
  '--anneau-fort': 'rgba(150, 190, 255, 0.22)',
  '--ombre': '0 1px 2px rgba(0, 0, 0, 0.5)',
  '--ombre-carte': 'inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 20px 50px -24px rgba(0, 0, 0, 0.8)',
  '--ombre-survol': 'inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 24px 56px -22px rgba(0, 0, 0, 0.85), 0 18px 40px -26px rgba(46, 107, 255, 0.55)',
  '--ombre-bouton': 'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 0 0 1px rgba(150, 190, 255, 0.22)',
  '--ombre-forte': '0 30px 80px -20px rgba(0, 0, 0, 0.85)',
  '--mouvement': 'cubic-bezier(0.22, 1, 0.36, 1)',
};
// Gradients du document (angle 105°) : signature (titres, logo), primaire (boutons), méga (bouton principal de l'écran).
export const DEGRADES_FUTUR = {
  '--degrade-marque': 'linear-gradient(105deg, #2E6BFF, #6A4BFF 55%, #B03DFF)',
  '--ff-grad': 'linear-gradient(105deg, #22E4FF 0%, #2E6BFF 35%, #8B5CFF 68%, #FF3DC8 100%)',
  '--ff-grad-mega': 'linear-gradient(105deg, #1F5BFF, #5B3DFF 45%, #B02BFF 75%, #FF3DC8)',
  '--ff-grad-select': 'linear-gradient(105deg, rgba(46, 107, 255, 0.9), rgba(139, 92, 255, 0.9))',
};

// « Couleur de la marque » : le même dessin, mais les dégradés partent de la couleur de l'établissement
// (chaque client garde sa couleur ; le texte sur le bouton reste blanc car la palette de marque est foncée).
export function degradesMarque(couleur) {
  if (!/^#[0-9a-f]{6}$/i.test(couleur ?? '')) return DEGRADES_FUTUR;
  const c = couleur;
  return {
    '--degrade-marque': `linear-gradient(105deg, ${c}, color-mix(in srgb, ${c} 55%, #8B5CFF) 60%, #8B5CFF)`,
    '--ff-grad': `linear-gradient(105deg, color-mix(in srgb, ${c} 45%, #FFFFFF) 0%, ${c} 40%, #8B5CFF 75%, #FF3DC8 100%)`,
    '--ff-grad-mega': `linear-gradient(105deg, ${c}, color-mix(in srgb, ${c} 50%, #5B3DFF) 45%, #B02BFF 80%, #FF3DC8)`,
    '--ff-grad-select': `linear-gradient(105deg, color-mix(in srgb, ${c} 90%, transparent), rgba(139, 92, 255, 0.9))`,
  };
}

// Dégradé or : champagne → or → bronze, avec le même nom que le dégradé de marque du reste du logiciel.
const DEGRADE = 'linear-gradient(135deg, #F3D98B 0%, #D4AF37 48%, #9C7A2B 100%)';

// Polices au choix (Paramètres > Apparence) : titres, textes, chiffres. Toutes viennent de Google Fonts ; « Système »
// garde la police de l'appareil (rien à télécharger, le plus rapide sur une connexion lente).
export const POLICES = {
  titre: ['Sora', 'Playfair Display', 'Cormorant Garamond', 'DM Serif Display', 'Cinzel', 'Lora', 'Montserrat', 'Poppins', 'Oswald', 'Bebas Neue', 'Inter'],
  texte: ['Inter', 'Sora', 'Poppins', 'Montserrat', 'Nunito', 'Lato', 'Open Sans', 'Roboto', 'Source Sans 3', 'DM Sans', 'Système'],
  chiffres: ['Sora', 'Inter', 'Poppins', 'Montserrat', 'Roboto', 'Space Grotesk', 'Oswald', 'Roboto Mono', 'JetBrains Mono', 'Playfair Display', 'Système'],
};
export const POLICES_DEFAUT = { titre: 'Playfair Display', texte: 'Inter', chiffres: 'Inter' };
// Futuriste : Sora (titres et gros chiffres), Inter (textes) ; JetBrains Mono pour les petites données techniques.
export const POLICES_DEFAUT_FUTUR = { titre: 'Sora', texte: 'Inter', chiffres: 'Sora' };
const POLICE_MONO = 'JetBrains Mono';
export const THEMES = ['futuriste', 'dream'];
export const EFFETS = ['complets', 'reduits'];
export const TAILLES_TEXTE = { normal: 1, grand: 1.12, 'tres-grand': 1.25 };
const TAILLES_BASE = { '--texte-xs': 12, '--texte-sm': 13, '--texte-base': 14, '--texte-md': 15, '--texte-lg': 17, '--texte-xl': 20 };
const SECOURS = { titre: 'Georgia, serif', texte: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", chiffres: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" };
const SERIF = new Set(['Playfair Display', 'Cormorant Garamond', 'DM Serif Display', 'Cinzel', 'Lora']);

// Un nom de police tapé à la main : lettres, chiffres et espaces seulement (rien d'autre n'entre dans le lien).
export function nomPoliceValide(nom) {
  return typeof nom === 'string' && /^[A-Za-zÀ-ÿ0-9 ]{2,40}$/.test(nom.trim());
}

// Chaque style garde ses polices : celles choisies pour le noir et or ne passent pas dans le futuriste.
export function clePolices(theme) {
  return theme === 'futuriste' ? 'polices_futur' : 'polices';
}

export function policesDe(apparence, theme = 'dream') {
  const choix = apparence?.[clePolices(theme)] ?? {};
  const defaut = theme === 'futuriste' ? POLICES_DEFAUT_FUTUR : POLICES_DEFAUT;
  const res = {};
  for (const cle of Object.keys(defaut)) res[cle] = nomPoliceValide(choix[cle]) ? choix[cle].trim() : defaut[cle];
  return res;
}

export function pilePolice(nom, role) {
  if (nom === 'Système') return SECOURS[role];
  const secours = SERIF.has(nom) ? 'Georgia, serif' : SECOURS[role];
  return `'${nom}', ${secours}`;
}

// Lien Google Fonts d'une police. Avec les graisses 400 à 700 ; « simple » = sans graisse (pour une police qui n'a
// qu'une graisse, comme Bebas Neue : Google refuse sinon le lien entier).
export function lienPolice(nom, simple = false) {
  if (!nom || nom === 'Système') return null;
  const famille = nom.trim().replace(/ /g, '+');
  return `https://fonts.googleapis.com/css2?family=${famille}${simple ? '' : ':wght@400;500;600;700'}&display=swap`;
}

const CLES = [...new Set([...Object.keys(PALETTES.nuit), ...Object.keys(PALETTES.jour), ...Object.keys(PALETTE_FUTUR), ...Object.keys(DEGRADES_FUTUR),
  '--police-titre', '--police', '--police-chiffres', '--police-mono', ...Object.keys(TAILLES_BASE)])];

// Réglages lus dans Paramètres > Apparence (module etablissement, clé apparence).
export function ambianceDe(reglages) {
  const etab = reglages?.etablissement ?? {};
  if (etab.nouvelle_version !== true) return null;
  const apparence = etab.apparence ?? {};
  // Un style inconnu (abîmé) revient au noir et or : l'écran reste toujours lisible.
  const theme = THEMES.includes(apparence.theme) ? apparence.theme : 'dream';
  const taille = Object.hasOwn(TAILLES_TEXTE, apparence.taille_texte) ? apparence.taille_texte : 'normal';
  if (theme === 'futuriste') {
    return {
      theme, mode: 'nuit', animations: apparence.animations !== false, polices: policesDe(apparence, theme), taille,
      effets: EFFETS.includes(apparence.effets) ? apparence.effets : 'complets',
      signature: apparence.signature === 'marque' ? 'marque' : 'neon',
    };
  }
  const mode = ['nuit', 'jour', 'auto'].includes(apparence.mode) ? apparence.mode : 'nuit';
  return { theme: 'dream', mode, animations: apparence.animations !== false, polices: policesDe(apparence), taille };
}

function modeEffectif(mode) {
  if (mode !== 'auto') return mode;
  // « Auto » : la nuit dès 18 h (le bar ouvre le soir), le jour le matin.
  const h = new Date().getHours();
  return h >= 18 || h < 7 ? 'nuit' : 'jour';
}

// Un lien par police choisie (seules celles-là sont téléchargées) ; les liens des polices quittées sont retirés.
export function chargerPolices(noms) {
  if (typeof document === 'undefined') return;
  const voulus = [...new Set(noms.filter((n) => n && n !== 'Système'))];
  const presents = [...document.querySelectorAll('link[data-police-dream]')];
  presents.forEach((l) => { if (!voulus.includes(l.dataset.policeDream)) l.remove(); });
  voulus.forEach((nom) => {
    if (presents.some((l) => l.dataset.policeDream === nom && l.isConnected)) return;
    const lien = document.createElement('link');
    lien.rel = 'stylesheet';
    lien.dataset.policeDream = nom;
    lien.href = lienPolice(nom);
    lien.addEventListener('error', () => { if (!lien.dataset.simple) { lien.dataset.simple = '1'; lien.href = lienPolice(nom, true); } });
    document.head.appendChild(lien);
  });
}

// couleurMarque : couleur de l'établissement (pour la signature « Couleur de la marque » du style futuriste).
export function appliquerAmbiance(ambiance, racine = typeof document !== 'undefined' ? document.documentElement : null, couleurMarque = null) {
  if (!racine) return;
  if (!ambiance) {
    if (racine.dataset.ambiance) {
      CLES.forEach((cle) => racine.style.removeProperty(cle));
      delete racine.dataset.ambiance;
      delete racine.dataset.dream;
      delete racine.dataset.look;
      delete racine.dataset.effets;
    }
    return;
  }
  const futur = ambiance.theme === 'futuriste';
  const mode = futur ? 'nuit' : modeEffectif(ambiance.mode);
  // Changer de style retire d'abord les jetons de l'autre (aucune couleur ne reste collée).
  if (racine.dataset.ambiance) CLES.forEach((cle) => racine.style.removeProperty(cle));
  const palette = futur ? PALETTE_FUTUR : PALETTES[mode];
  Object.entries(palette).forEach(([cle, valeur]) => racine.style.setProperty(cle, valeur));
  if (futur) {
    const degrades = ambiance.signature === 'marque' ? degradesMarque(couleurMarque) : DEGRADES_FUTUR;
    Object.entries(degrades).forEach(([cle, valeur]) => racine.style.setProperty(cle, valeur));
    if (ambiance.signature === 'marque' && /^#[0-9a-f]{6}$/i.test(couleurMarque ?? '')) {
      // Texte et icônes actifs : la couleur de marque éclaircie pour rester lisible sur le fond nuit.
      racine.style.setProperty('--accent', `color-mix(in srgb, ${couleurMarque} 60%, #FFFFFF)`);
      racine.style.setProperty('--accent-fort', couleurMarque);
      racine.style.setProperty('--accent-2', `color-mix(in srgb, ${couleurMarque} 45%, #FFFFFF)`);
      racine.style.setProperty('--accent-doux', `color-mix(in srgb, ${couleurMarque} 22%, #0E1328)`);
      racine.style.setProperty('--bleu-doux', `color-mix(in srgb, ${couleurMarque} 22%, #0E1328)`);
    }
    racine.style.setProperty('--police-mono', `'${POLICE_MONO}', 'Cascadia Mono', ui-monospace, monospace`);
  } else {
    racine.style.setProperty('--degrade-marque', DEGRADE);
  }
  const polices = ambiance.polices ?? (futur ? POLICES_DEFAUT_FUTUR : POLICES_DEFAUT);
  racine.style.setProperty('--police-titre', pilePolice(polices.titre, 'titre'));
  racine.style.setProperty('--police', pilePolice(polices.texte, 'texte'));
  racine.style.setProperty('--police-chiffres', pilePolice(polices.chiffres, 'chiffres'));
  const facteur = TAILLES_TEXTE[ambiance.taille] ?? 1;
  Object.entries(TAILLES_BASE).forEach(([cle, px]) => {
    if (facteur === 1) racine.style.removeProperty(cle);
    else racine.style.setProperty(cle, `${Math.round(px * facteur)}px`);
  });
  // data-ambiance reste « dream » pour les deux styles : les règles de forme de la nouvelle version (défilement de la
  // caisse sur tablette, texte sur les boutons) restent les mêmes. data-look porte le style futuriste.
  racine.dataset.ambiance = 'dream';
  racine.dataset.dream = mode;
  if (futur) {
    racine.dataset.look = 'futuriste';
    racine.dataset.effets = ambiance.effets ?? 'complets';
  } else {
    delete racine.dataset.look;
    delete racine.dataset.effets;
  }
  if (typeof document !== 'undefined') {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', futur ? '#05060B' : mode === 'nuit' ? '#0B0B0D' : '#FAF7F0');
    chargerPolices([...Object.values(polices), ...(futur ? [POLICE_MONO] : [])]);
  }
}
