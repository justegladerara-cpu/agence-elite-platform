// @vitest-environment jsdom
// QR Point, sprint 5 côté écran : adresse proposée, page publique (contacts, liens, QR, signature), page introuvable.
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { adresseProposee, adresseValide } from '../src/qrpoint/MaVitrine.jsx';
import { VitrinePublique } from '../src/public/VitrinePublique.jsx';

afterEach(cleanup);

describe('Adresse', () => {
  test('proposée depuis le nom, sans accents', () => {
    expect(adresseProposee('Chez Awa — Poto-Poto')).toBe('chez-awa-poto-poto');
    expect(adresseProposee('Café Élite')).toBe('cafe-elite');
    expect(adresseProposee('A')).toBe('');
    expect(adresseValide('chez-awa')).toBe(true);
    expect(adresseValide('chez--awa')).toBe(false);
    expect(adresseValide('ab')).toBe(false);
  });
});

describe('Page publique', () => {
  test('présentation, WhatsApp, liens, QR, horaires et signature', async () => {
    const donnees = { rpc: vi.fn(async () => ({
      titre: 'Chez Awa', description: 'Poulet braisé', whatsapp: '242061112233', telephone: null, email: null,
      lieu: 'Poto-Poto', horaires: '11 h – 23 h', couleur: '#5A17D0', logo: null, signature: true,
      liens: [{ libelle: 'Instagram', url: 'https://instagram.test/awa' }], qr: [{ nom: 'Notre menu', type: 'page', jeton: 'abc' }],
    })) };
    render(<VitrinePublique donnees={donnees} adresse="chez-awa" />);
    expect(await screen.findByRole('heading', { name: 'Chez Awa' })).toBeTruthy();
    expect(donnees.rpc).toHaveBeenCalledWith('vitrine_qrpoint', { p_adresse: 'chez-awa' });
    expect(screen.getByRole('link', { name: 'Écrire sur WhatsApp' }).getAttribute('href')).toMatch(/wa\.me\/242061112233/);
    expect(screen.getByRole('link', { name: 'Instagram' }).getAttribute('href')).toBe('https://instagram.test/awa');
    expect(screen.getByRole('link', { name: 'Notre menu' }).getAttribute('href')).toMatch(/#\/q\/abc$/);
    expect(screen.queryByRole('link', { name: 'Appeler' })).toBeNull();
    expect(screen.getByText('11 h – 23 h')).toBeTruthy();
  });
  test('vitrine éteinte ou inconnue : message simple', async () => {
    render(<VitrinePublique donnees={{ rpc: vi.fn(async () => { throw new Error('Vitrine introuvable'); }) }} adresse="x" />);
    expect(await screen.findByText(/n’existe pas ou n’est pas encore ouverte/)).toBeTruthy();
  });
});
