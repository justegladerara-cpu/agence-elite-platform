// @vitest-environment jsdom
// QR Point, corrections de l'audit pré-production (2026-11-30) côté écran et serveur Cloudflare Pages :
// signature réservée à QR Point, retour après l'e-mail de confirmation, aperçu de partage sans JavaScript,
// type « Menu » retiré de QR Point.
import React from 'react';
import { readFileSync } from 'node:fs';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { PageQr } from '../src/public/PageQr.jsx';
import { SignatureQrPoint, useSignatureQrPoint } from '../src/qrpoint/Signature.jsx';
import { adresseRetourQrPoint } from '../src/qrpoint/marque.js';
import { typesQrProposes } from '../src/modules/caisse/QrCodes.jsx';
import { servirTeteQrPoint, teteQrPoint, TITRE_PARTAGE_QRPOINT } from '../serveur/qrpoint/tete.js';

afterEach(cleanup);

const PAGE = { couleur: '#0E9F6E', devise: 'XAF', logo: null, blocs: [{ type: 'entete', titre: 'Bienvenue' }], menu: [] };

describe('Signature « Fait avec QR Point »', () => {
  test('cachée par défaut (pages des clients Agence Elite), visible seulement si demandée', () => {
    const { container, rerender } = render(<SignatureQrPoint />);
    expect(container.textContent).toBe('');
    rerender(<SignatureQrPoint visible />);
    expect(screen.getByText(/Fait avec/)).toBeTruthy();
  });

  test('page mobile : sans signature par défaut (The Dream, Hôtel 2i…), avec signature pour QR Point', () => {
    const { rerender } = render(<PageQr page={PAGE} reponse={null} origine="https://x.test/" />);
    expect(screen.queryByText(/Fait avec/)).toBeNull();
    rerender(<PageQr page={PAGE} reponse={null} origine="https://x.test/" signature />);
    expect(screen.getByText(/Fait avec/)).toBeTruthy();
  });

  function Sonde({ donnees, jeton }) {
    return <span>{useSignatureQrPoint(donnees, jeton) ? 'oui' : 'non'}</span>;
  }

  test('la page publique demande à la base (jeton_qrpoint) ; erreur ou réponse négative = pas de signature', async () => {
    const qrpoint = { rpc: vi.fn(async () => true) };
    render(<Sonde donnees={qrpoint} jeton="abc" />);
    await waitFor(() => expect(screen.getByText('oui')).toBeTruthy());
    expect(qrpoint.rpc).toHaveBeenCalledWith('jeton_qrpoint', { p_jeton: 'abc' });
    cleanup();
    render(<Sonde donnees={{ rpc: vi.fn(async () => false) }} jeton="abc" />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText('non')).toBeTruthy();
    cleanup();
    render(<Sonde donnees={{ rpc: vi.fn(async () => { throw new Error('fonction absente'); }) }} jeton="abc" />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText('non')).toBeTruthy();
  });
});

describe('Retour après l’e-mail de confirmation', () => {
  test('toujours la porte QR Point, jamais l’accueil de la plateforme', () => {
    expect(adresseRetourQrPoint({ origin: 'https://qr-point.agence-elite.fr', pathname: '/' })).toBe('https://qr-point.agence-elite.fr/');
    expect(adresseRetourQrPoint({ origin: 'https://saas.agence-elite.fr', pathname: '/qrpoint' })).toBe('https://saas.agence-elite.fr/qrpoint');
    expect(adresseRetourQrPoint({ origin: 'https://saas.agence-elite.fr', pathname: '/qrpoint/' })).toBe('https://saas.agence-elite.fr/qrpoint');
    expect(adresseRetourQrPoint(null)).toBe('https://qr-point.agence-elite.fr');
  });

  // 2026-11-30 : plus d'inscription libre dans QR Point (comptes créés par Agence Elite, voir qr_point_comptes).
  // L'adresse de retour reste prête dans la couche de données si une inscription revient un jour.
  test('QR Point n’appelle plus l’inscription ; l’adresse de retour reste disponible', () => {
    const source = readFileSync('src/qrpoint/Connexion.jsx', 'utf8');
    expect(source).not.toMatch(/creerCompte/);
    expect(readFileSync('src/noyau/donnees/supabase.js', 'utf8')).toMatch(/emailRedirectTo = redirection/);
  });
});

describe('Aperçu WhatsApp et réseaux sociaux, envoyé par le serveur', () => {
  const index = readFileSync('index.html', 'utf8');

  test('la page index.html reçoit le titre, la description, l’image et les icônes de QR Point', () => {
    const html = teteQrPoint(index, 'https://qr-point.agence-elite.fr');
    expect(html).toContain(`<title>${TITRE_PARTAGE_QRPOINT}</title>`);
    expect(html).not.toContain('Solution Commerce');
    expect(html).toContain('<meta property="og:title" content="QR Point · QR codes et avis des clients" />');
    expect(html).toContain('<meta property="og:image" content="https://qr-point.agence-elite.fr/qr-point/partage-1200x630.png" />');
    expect(html).toContain('<meta property="og:url" content="https://qr-point.agence-elite.fr/" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain('href="/qr-point/manifest.webmanifest"');
    expect(html.match(/name="theme-color"/g)).toHaveLength(1);
    expect(html.match(/rel="manifest"/g)).toHaveLength(1);
    expect(html).not.toContain('/icones/icone-192.png');
    // Le reste de la page (application) ne bouge pas.
    expect(html).toContain('<div id="root"></div>');
  });

  const reponseHtml = () => new Response(index, { headers: { 'content-type': 'text/html; charset=utf-8', etag: '"x"' } });

  test('qr-point.agence-elite.fr et …/qrpoint : en-tête QR Point ; ailleurs, réponse intacte', async () => {
    const r = await servirTeteQrPoint({ request: new Request('https://qr-point.agence-elite.fr/'), next: async () => reponseHtml() });
    const html = await r.text();
    expect(html).toContain('og:title');
    expect(r.headers.get('etag')).toBeNull();
    const chemin = await (await servirTeteQrPoint({ request: new Request('https://saas.agence-elite.fr/qrpoint'), next: async () => reponseHtml() })).text();
    expect(chemin).toContain('<meta property="og:url" content="https://saas.agence-elite.fr/qrpoint" />');
    for (const adresse of ['https://saas.agence-elite.fr/', 'https://thedream.agence-elite.fr/']) {
      const original = reponseHtml();
      expect(await servirTeteQrPoint({ request: new Request(adresse), next: async () => original })).toBe(original);
    }
    const image = new Response('png', { headers: { 'content-type': 'image/png' } });
    expect(await servirTeteQrPoint({ request: new Request('https://qr-point.agence-elite.fr/'), next: async () => image })).toBe(image);
  });

  test('fonctions Cloudflare Pages branchées sur « / » et « /qrpoint »', () => {
    for (const f of ['functions/index.js', 'functions/qrpoint.js']) {
      expect(readFileSync(f, 'utf8')).toMatch(/export const onRequestGet = \(contexte\) => servirTeteQrPoint\(contexte\)/);
    }
  });
});

describe('Type de QR code « Menu »', () => {
  test('retiré de QR Point (catalogue fermé), gardé pour les clients Agence Elite', () => {
    expect(typesQrProposes('qrpoint').map(([id]) => id)).not.toContain('menu');
    expect(typesQrProposes('qrpoint').map(([id]) => id)).toContain('lien');
    expect(typesQrProposes('commerce').map(([id]) => id)).toContain('menu');
    expect(typesQrProposes(undefined).map(([id]) => id)).toContain('menu');
  });
});
