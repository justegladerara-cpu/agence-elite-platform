// @vitest-environment jsdom
// QR Point : page d'accueil publique (vitrine), demande d'accès, pages légales, offre unique 25 000 FCFA / 12 mois.
import React from 'react';
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import Vitrine from '../src/qrpoint/vitrine/Vitrine.jsx';
import PageInfo, { erreursDemande, messageDemande } from '../src/qrpoint/vitrine/PagesInfo.jsx';
import { FAQ, SECTIONS_VITRINE } from '../src/qrpoint/vitrine/contenu.js';
import { OFFRES_QRPOINT, prixQrPoint } from '../src/qrpoint/offres.js';
import QrPointApp, { ROUTES_INFO, ROUTES_VITRINE } from '../src/qrpoint/QrPointApp.jsx';

beforeAll(() => {
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const ROUTES_CONNUES = new Set([...ROUTES_VITRINE, ...ROUTES_INFO, 'connexion', 'accueil']);

describe('Vitrine (page d’accueil publique)', () => {
  test('toutes les sections du menu existent sur la page', () => {
    const { container } = render(<Vitrine />);
    for (const s of SECTIONS_VITRINE) expect(container.querySelector(`#qpl-${s.id}`), s.id).toBeTruthy();
    expect(container.querySelector('#qpl-probleme')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  });

  test('chaque lien interne mène à une route qui existe (aucun lien fictif)', () => {
    const { container } = render(<Vitrine />);
    const liens = [...container.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href'));
    expect(liens.length).toBeGreaterThan(10);
    for (const h of liens) {
      const route = h.replace(/^#\//, '').split('?')[0].split('/')[0];
      expect(ROUTES_CONNUES.has(route), h).toBe(true);
    }
    expect(container.querySelectorAll('a[href="#"], a[href=""]').length).toBe(0);
  });

  test('pas de compte libre : les boutons d’action mènent à l’inscription (fiche + menu), activée par l’équipe', () => {
    const { container } = render(<Vitrine />);
    expect(container.textContent).not.toMatch(/Créer un compte|Créer mon compte/);
    const commencer = screen.getAllByRole('link', { name: /^(Préparez ma page|Je veux ces résultats)/ });
    expect(commencer.length).toBeGreaterThan(2);
    for (const a of commencer) expect(a.getAttribute('href')).toMatch(/^#\/inscription/);
    // Le résultat est vendu avant les fonctions, avec la garantie et l'emplacement de la vidéo.
    expect(container.querySelector('#qpl-resultats')).toBeTruthy();
    expect(container.querySelector('#qpl-video .qpl-film')).toBeTruthy();
    expect(screen.getByText('Vous voyez votre page avant de payer.', { selector: 'h3' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Connexion' })[0].getAttribute('href')).toBe('#/connexion');
  });

  test('une seule offre : 25 000 FCFA pour 12 mois, jamais « gratuit » ni Premium', () => {
    const { container } = render(<Vitrine />);
    expect(screen.getAllByText('25 000 FCFA').length).toBeGreaterThan(0);
    expect(prixQrPoint('annuel')).toBe('25 000 FCFA');
    expect(Object.keys(OFFRES_QRPOINT)).toEqual(['annuel']);
    expect(container.textContent).not.toMatch(/gratuit|Premium|par mois/i);
  });

  test('page riche : on ne vend que ce qui existe, l’exemple est annoncé comme tel', () => {
    const { container } = render(<Vitrine />);
    for (const id of ['demo', 'fonctionnalites', 'valeur', 'calcul', 'tarifs', 'faq']) expect(container.querySelector(`#qpl-${id}`), id).toBeTruthy();
    expect(container.textContent).not.toMatch(/Bientôt/);
    expect(screen.getByText('Exemple')).toBeTruthy();
  });

  test('FAQ : toutes les questions demandées, en accordéon', () => {
    const { container } = render(<Vitrine />);
    expect(FAQ.length).toBeGreaterThanOrEqual(5);
    expect(container.querySelectorAll('.qpl-faq details').length).toBe(FAQ.length);
  });

  test('menu téléphone : s’ouvre et se ferme', () => {
    render(<Vitrine />);
    const bouton = screen.getByRole('button', { name: 'Ouvrir le menu' });
    fireEvent.click(bouton);
    expect(screen.getByRole('button', { name: 'Fermer le menu' }).getAttribute('aria-expanded')).toBe('true');
  });

  test('une personne connectée voit « Mon espace » au lieu de la connexion', () => {
    render(<Vitrine connecte />);
    expect(screen.getAllByRole('link', { name: 'Mon espace' })[0].getAttribute('href')).toBe('#/accueil');
  });

  test('le QR code dessiné est un vrai QR (SVG)', () => {
    const { container } = render(<Vitrine />);
    expect(container.querySelectorAll('.qpl-vrai-qr svg').length).toBeGreaterThanOrEqual(3);
  });
});

describe('Demande d’accès', () => {
  test('contrôle des champs', () => {
    expect(erreursDemande({})).toMatchObject({ nom: expect.any(String), etablissement: expect.any(String), telephone: expect.any(String) });
    expect(erreursDemande({ nom: 'Aya', etablissement: 'Chez Aya', telephone: '+242 06 123 45 67' })).toEqual({});
    expect(erreursDemande({ nom: 'Aya', etablissement: 'X', email: 'faux' }).email).toBeTruthy();
    expect(erreursDemande({ nom: 'Aya', contact: true, email: 'a@b.cd' }).message).toBeTruthy();
  });

  test('message préparé avec l’offre choisie', () => {
    const m = messageDemande({ nom: 'Aya', etablissement: 'Chez Aya', metier: 'restaurants', offre: 'annuel', telephone: '06' });
    expect(m).toMatch(/accès QR Point \(25 000 FCFA pour 12 mois\)/);
    expect(m).toMatch(/Restaurants et bars/);
  });

  test('l’offre et le métier viennent du lien (#/demande-acces?offre=annuel&metier=salons)', () => {
    window.location.hash = '#/demande-acces?offre=annuel&metier=salons';
    render(<PageInfo page="demande-acces" />);
    expect(screen.getByRole('radio', { name: /QR Point/ }).checked).toBe(true);
    expect(screen.getByRole('combobox').value).toBe('salons');
  });

  test('envoi refusé tant que les champs obligatoires manquent', () => {
    render(<PageInfo page="demande-acces" />);
    fireEvent.click(screen.getByRole('button', { name: /Envoyer ma demande/ }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
  });

  test('pages légales et contact', () => {
    render(<PageInfo page="conditions" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Conditions d’utilisation' })).toBeTruthy();
    cleanup();
    render(<PageInfo page="confidentialite" />);
    expect(screen.getByText(/position GPS/)).toBeTruthy();
    cleanup();
    render(<PageInfo page="contact" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Contact' })).toBeTruthy();
  });
});

describe('Aiguillage dans QrPointApp', () => {
  const sansSession = async () => ({ utilisateur: () => null, rpc: vi.fn(), surFinDeSession: () => () => {} });

  test('visiteur sans session : la vitrine à l’accueil, la connexion sur #/connexion', async () => {
    render(<QrPointApp demarrer={sansSession} />);
    await waitFor(() => expect(document.querySelector('.qpl-hero')).toBeTruthy());
    cleanup();
    window.location.hash = '#/connexion';
    render(<QrPointApp demarrer={sansSession} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Se connecter' })).toBeTruthy());
  });

  test('une route privée sans session reste la connexion (jamais la vitrine)', async () => {
    window.location.hash = '#/tableau';
    render(<QrPointApp demarrer={sansSession} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Se connecter' })).toBeTruthy());
    expect(document.querySelector('.qpl-hero')).toBeNull();
  });

  test('les pages des clients (#/q/…, #/avis/…, #/menu/…) ne chargent jamais la vitrine', () => {
    for (const r of ['q', 'avis', 'menu']) {
      expect(ROUTES_VITRINE).not.toContain(r);
      expect(ROUTES_INFO).not.toContain(r);
    }
    const app = readFileSync('src/qrpoint/QrPointApp.jsx', 'utf8');
    expect(app).toMatch(/lazy\(\(\) => import\('\.\/vitrine\/Vitrine\.jsx'\)\)/);
  });

  test('les routes de la vitrine connues de QrPointApp couvrent toutes les sections', () => {
    for (const s of SECTIONS_VITRINE) expect(ROUTES_VITRINE).toContain(s.id);
  });

  test('CSS de la vitrine : rien de global (sous .qpl ou classes qpl-)', () => {
    const css = readFileSync('src/qrpoint/vitrine/vitrine.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const selecteurs = css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '')
      .match(/(^|\})\s*([^{}@]+)\{/g)
      .map((x) => x.replace(/^\}?\s*/, '').replace(/\{$/, '').trim())
      .flatMap((x) => x.split(','))
      .map((x) => x.trim())
      .filter((x) => x && !/^(from|to|\d+%)/.test(x));
    for (const sel of selecteurs) expect(sel, sel).toMatch(/qpl/);
  });
});

describe('Vitrine sans attendre la base', () => {
  test('sessionProbable : vrai seulement si une clé de session Supabase est gardée', async () => {
    const { sessionProbable } = await import('../src/qrpoint/QrPointApp.jsx');
    const faux = (cles) => ({ length: cles.length, key: (i) => cles[i] });
    expect(sessionProbable(faux([]))).toBe(false);
    expect(sessionProbable(faux(['qrpoint.menu-reduit']))).toBe(false);
    expect(sessionProbable(faux(['sb-xrlfedosaqtffraadmgk-auth-token']))).toBe(true);
    expect(sessionProbable({ get length() { throw new Error('bloqué'); } })).toBe(true);
  });

  test('pendant le démarrage, un visiteur voit déjà la vitrine', async () => {
    const jamais = () => new Promise(() => {});
    render(<QrPointApp demarrer={jamais} />);
    await waitFor(() => expect(document.querySelector('.qpl-hero')).toBeTruthy());
  });
});

describe('Vitrine riche (version finale)', () => {
  test('démo en direct : le métier, le nom et les blocs changent la vraie page', () => {
    const { container } = render(<Vitrine />);
    const demo = container.querySelector('#qpl-demo');
    fireEvent.change(demo.querySelector('input'), { target: { value: 'Démo Chez Awa' } });
    expect(demo.textContent).toMatch(/Bienvenue chez Démo Chez Awa/);
    fireEvent.click(screen.getByRole('button', { name: /Salon de beauté/ }));
    expect(screen.getByRole('button', { name: /Salon de beauté/ }).getAttribute('aria-pressed')).toBe('true');
    expect(demo.querySelector('.page-qr-coupon')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Questions$/ }));
    expect(demo.querySelector('.page-qr-faq')).toBeTruthy();
    expect(demo.textContent).not.toMatch(/Exemple :/);
  });

  test('fonctions : onglets et fenêtre de détail', () => {
    render(<Vitrine />);
    fireEvent.click(screen.getByRole('tab', { name: 'Fidéliser' }));
    fireEvent.click(screen.getByRole('button', { name: /Carte de fidélité à tampons/ }));
    const fenetre = screen.getByRole('dialog', { name: 'Carte de fidélité à tampons' });
    expect(fenetre.textContent).toMatch(/25 000 FCFA/);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('calculateur : fait le calcul avec les chiffres du visiteur', async () => {
    const { calculEconomie } = await import('../src/qrpoint/vitrine/Sections.jsx');
    expect(calculEconomie({ impression: 10000, fois: 3 })).toEqual({ depense: 30000, difference: 5000 });
    expect(calculEconomie({ impression: 'x', fois: 2 })).toEqual({ depense: 0, difference: -25000 });
    render(<Vitrine />);
    fireEvent.change(screen.getByLabelText('Prix d’une impression en FCFA'), { target: { value: '20000' } });
    expect(document.querySelector('.qpl-calcul-resultat').textContent).toMatch(/60 000 FCFA/);
  });

  test('fenêtre « avant de partir » : une seule fois, quand la souris quitte la page', () => {
    window.sessionStorage.clear();
    render(<Vitrine />);
    fireEvent.mouseOut(document, { clientY: 0, relatedTarget: null });
    expect(screen.getByRole('dialog', { name: 'Avant de partir' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.mouseOut(document, { clientY: 0, relatedTarget: null });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
