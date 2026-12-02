// @vitest-environment jsdom
// QR Point, version finale côté écran : nouveaux blocs de la page mobile, offre unique, « votre marque seule », équipe.
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { PageQr } from '../src/public/PageQr.jsx';
import { idYoutube, lienCarte, lignesHoraires, nouveauBloc, questionsFaq, sourceVideo, TYPES_BLOCS } from '../src/modules/caisse/pageQr.js';
import { OFFRE_QRPOINT, OFFRES_QRPOINT } from '../src/qrpoint/offres.js';

const espace = { api: null, etablissement: { id: 'e1', nom: 'Démo Chez Awa', solution_id: 'qrpoint', identite: {} }, notifier: vi.fn() };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));
const { MaMarque, MonOffre } = await import('../src/qrpoint/Reglages.jsx');
const { default: EquipeQrPoint, identifiantAffiche } = await import('../src/qrpoint/Equipe.jsx');
const { PAGES_QRPOINT } = await import('../src/qrpoint/QrPointApp.jsx');

const PHOTO = `data:image/jpeg;base64,${'A'.repeat(40)}`;
beforeAll(() => { window.scrollTo = vi.fn(); });
afterEach(cleanup);

describe('Offre unique', () => {
  test('une seule offre à 25 000 FCFA, plus aucune fonction « bientôt »', () => {
    expect(Object.keys(OFFRES_QRPOINT)).toEqual(['annuel']);
    expect(OFFRE_QRPOINT.prix).toBe(25000);
    expect(OFFRE_QRPOINT.fonctions.filter((f) => f.etat !== 'disponible')).toEqual([]);
    const tout = OFFRE_QRPOINT.fonctions.map((f) => f.texte).join(' ');
    for (const mot of ['galerie', 'vidéo', 'horaires', 'coupon', 'fidélité', 'équipe', 'Fait avec QR Point', 'rapport']) expect(tout).toContain(mot);
  });

  test('« Mon offre » : nom, prix pour 12 mois, fonctions lues dans la base, jamais Premium', async () => {
    espace.api = { rpc: vi.fn(async () => ({ plan: 'free', limites: { qr_codes: 2000 }, qr_codes: 3, fonctions: [{ id: 'equipe', libelle: 'Plusieurs établissements et une équipe', permise: true, etat: 'disponible' }] })) };
    render(<MonOffre />);
    expect(await screen.findByText('Plusieurs établissements et une équipe')).toBeTruthy();
    expect(screen.getByText(/25 000 FCFA pour 12 mois/)).toBeTruthy();
    expect(screen.queryByText(/Premium|Free/)).toBeNull();
  });
});

describe('Nouveaux blocs de page mobile', () => {
  test('outils : vidéo YouTube, plateforme, lien de carte, horaires et questions', () => {
    expect(idYoutube('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(idYoutube('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(idYoutube('https://www.tiktok.com/@demo/video/1')).toBeNull();
    expect(sourceVideo('https://www.tiktok.com/@demo/video/1')).toBe('TikTok');
    expect(lienCarte({ adresse: 'Rond-point Démo, Pointe-Noire' })).toBe('https://www.google.com/maps/search/?api=1&query=Rond-point%20D%C3%A9mo%2C%20Pointe-Noire');
    expect(lienCarte({ adresse: 'X', lien: 'https://maps.app.goo.gl/demo' })).toBe('https://maps.app.goo.gl/demo');
    expect(lignesHoraires({ lignes: [{ jour: 'Lundi', heures: '' }, { jour: '' }] })).toEqual([{ jour: 'Lundi', heures: 'Fermé' }]);
    expect(questionsFaq({ questions: [{ q: ' Q ', r: 'R' }, { q: '' }] })).toEqual([{ q: 'Q', r: 'R' }]);
    for (const t of ['galerie', 'video', 'horaires', 'carte', 'faq', 'coupon']) {
      expect(TYPES_BLOCS[t]).toBeTruthy();
      expect(nouveauBloc(t).type).toBe(t);
    }
  });

  test('page vue par le client : photos, vidéo, horaires, itinéraire, questions et coupon à copier', async () => {
    const page = { couleur: '#a614e3', blocs: [
      { type: 'galerie', titre: 'En images', photos: [PHOTO, PHOTO] },
      { type: 'video', titre: 'Notre vidéo', lien: 'https://youtu.be/dQw4w9WgXcQ' },
      { type: 'horaires', titre: 'Horaires', lignes: [{ jour: 'Lundi', heures: '08:00 – 20:00' }, { jour: 'Dimanche', heures: 'Fermé' }] },
      { type: 'carte', titre: 'Nous trouver', adresse: 'Avenue Démo' },
      { type: 'faq', titre: 'Questions', questions: [{ q: 'Livrez-vous ?', r: 'Oui, partout.' }] },
      { type: 'coupon', titre: '-10 % première visite', code: 'BIENVENUE', validite: 'jusqu’au 31/12' },
    ] };
    Object.assign(navigator, { clipboard: { writeText: vi.fn(async () => {}) } });
    render(<PageQr page={page} nom="Démo Chez Awa" />);
    expect(screen.getAllByRole('img', { name: /En images/ })).toHaveLength(2);
    expect(screen.getByRole('link', { name: /Regarder la vidéo sur YouTube/ }).getAttribute('href')).toBe('https://youtu.be/dQw4w9WgXcQ');
    expect(screen.getByText('08:00 – 20:00')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Itinéraire' }).getAttribute('href')).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
    expect(screen.getByText('Livrez-vous ?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /BIENVENUE/ }));
    await waitFor(() => expect(screen.getByText('Copié')).toBeTruthy());
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('BIENVENUE');
  });

  test('blocs vides : rien chez le client, une aide dans l’aperçu', () => {
    const page = { blocs: [nouveauBloc('galerie'), nouveauBloc('video'), nouveauBloc('faq')] };
    const { container } = render(<PageQr page={page} />);
    expect(container.querySelectorAll('.page-qr-bloc')).toHaveLength(0);
    cleanup();
    render(<PageQr page={page} apercu />);
    expect(screen.getByText(/Ajoutez vos photos/)).toBeTruthy();
    expect(screen.getByText(/Collez le lien de votre vidéo/)).toBeTruthy();
  });
});

describe('Votre marque seule', () => {
  test('la case retire la signature (fonction de la base)', async () => {
    espace.api = { lire: vi.fn(async () => []), rpc: vi.fn(async () => ({ sans_signature: true })) };
    render(<MaMarque />);
    const caseSignature = await screen.findByRole('checkbox', { name: /Retirer la mention « Fait avec QR Point »/ });
    fireEvent.click(caseSignature);
    await waitFor(() => expect(espace.api.rpc).toHaveBeenCalledWith('qrpoint_regler_signature', { p_etablissement_id: 'e1', p_sans_signature: true }));
    await waitFor(() => expect(screen.getByRole('checkbox').checked).toBe(true));
  });
});

describe('Équipe', () => {
  test('page « Équipe » dans le menu de QR Point', () => {
    expect(PAGES_QRPOINT.map((p) => p.id)).toContain('equipe');
    expect(identifiantAffiche('demo.resp@identifiants.agence-elite.fr')).toBe('demo.resp');
  });

  test('liste, ajout d’une personne (identifiant et mot de passe provisoire), message à envoyer, couper l’accès', async () => {
    const membres = [
      { user_id: 'u1', email: 'awa@demo.test', nom: 'Démo Awa', role_id: 'gerant', actif: true, moi: true },
      { user_id: 'u2', email: 'demo.resp@identifiants.agence-elite.fr', nom: 'Démo Responsable', role_id: 'responsable', actif: true, moi: false, permissions_ajustees: {} },
    ];
    espace.api = { rpc: vi.fn(async (nom) => {
      if (nom === 'equipe_etablissement') return { membres, invitations: [] };
      if (nom === 'creer_membre_sans_email') return { user_id: 'u3', identifiant: 'demo.caisse' };
      return null;
    }) };
    render(<EquipeQrPoint />);
    expect(await screen.findByText('Démo Responsable')).toBeTruthy();
    expect(screen.getByText(/demo\.resp · Responsable/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Couper l’accès' }));
    await waitFor(() => expect(espace.api.rpc).toHaveBeenCalledWith('modifier_membre', expect.objectContaining({ p_user_id: 'u2', p_actif: false, p_role_id: 'responsable' })));
    fireEvent.click(screen.getByRole('button', { name: /Ajouter une personne/ }));
    fireEvent.change(screen.getByLabelText('Nom et prénom'), { target: { value: 'Démo Caisse' } });
    fireEvent.change(screen.getByLabelText(/^Identifiant/), { target: { value: 'demo.caisse' } });
    fireEvent.change(screen.getByLabelText(/Mot de passe provisoire/), { target: { value: 'court' } });
    fireEvent.click(screen.getByRole('button', { name: /Créer le compte/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/8 caractères au moins/));
    fireEvent.change(screen.getByLabelText(/Mot de passe provisoire/), { target: { value: 'Provisoire2026' } });
    fireEvent.click(screen.getByRole('button', { name: /Créer le compte/ }));
    expect(await screen.findByText(/Envoyez-lui ce message/)).toBeTruthy();
    expect(espace.api.rpc).toHaveBeenCalledWith('creer_membre_sans_email', expect.objectContaining({ p_identifiant: 'demo.caisse', p_role_id: 'responsable', p_hubs: null }));
    expect(screen.getByLabelText('Message à envoyer').value).toMatch(/Identifiant : demo\.caisse/);
  });
});
