// @vitest-environment jsdom
// QR Point, sprint 7 côté écran : carte du client (tampons, cadeau prêt), écran Fidélité (Premium, tampon, déjà tamponné).
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { CarteFidelite } from '../src/public/CarteFidelite.jsx';

const espace = { api: null, etablissement: { id: 'e1', nom: 'Chez Awa', solution_id: 'qrpoint', identite: {} }, notifier: vi.fn() };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));
const { default: Fidelite, lienCarte } = await import('../src/qrpoint/Fidelite.jsx');

beforeAll(() => { window.scrollTo = vi.fn(); });
afterEach(cleanup);

describe('Carte du client', () => {
  test('tampons et cadeau prêt', async () => {
    const donnees = { rpc: vi.fn(async () => ({ prenom: 'Mireille', tampons: 3, requis: 3, recompense: 'Un jus', recompenses: 0, actif: true, etablissement: 'Chez Awa', signature: true })) };
    render(<CarteFidelite donnees={donnees} jeton={'a'.repeat(24)} />);
    expect(await screen.findByText(/votre cadeau est prêt/)).toBeTruthy();
    expect(screen.getByRole('img', { name: '3 tampons sur 3' })).toBeTruthy();
  });
});

describe('Écran Fidélité', () => {
  const preparer = (permise, { deja = false } = {}) => {
    espace.api = {
      lire: vi.fn(async (table) => (table === 'qrpoint_fidelite_reglages' ? [{ tampons_requis: 5, recompense: 'Un jus', actif: true }] : [])),
      rpc: vi.fn(async (nom) => {
        if (nom === 'qrpoint_fonction_permise') return permise;
        if (nom === 'qrpoint_tamponner') {
          if (deja) throw new Error('Ce client a déjà reçu un tampon il y a moins d\'une heure');
          return { id: 'c1', jeton: 'b'.repeat(24), nom: 'Mireille', telephone: '242061112233', tampons: 1, requis: 5, recompense: 'Un jus', prete: false };
        }
        return null;
      }),
    };
  };
  test('Free : présentation et Premium', async () => {
    preparer(false);
    render(<Fidelite />);
    expect(await screen.findByText(/fait partie de QR Point Premium/)).toBeTruthy();
  });
  test('Premium : donner un tampon puis envoyer la carte sur WhatsApp', async () => {
    preparer(true);
    render(<Fidelite />);
    fireEvent.change(await screen.findByLabelText('Numéro du client'), { target: { value: '+242 06 111 22 33' } });
    fireEvent.change(screen.getByLabelText('Prénom (nouveau client)'), { target: { value: 'Mireille' } });
    fireEvent.click(screen.getByRole('button', { name: /Donner un tampon/ }));
    expect(await screen.findByText(/Mireille : 1 \/ 5 tampons/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Envoyer sa carte sur WhatsApp' }).getAttribute('href')).toContain(encodeURIComponent('#/carte/' + 'b'.repeat(24)));
  });
  test('déjà tamponné il y a moins d’une heure : on propose de forcer', async () => {
    preparer(true, { deja: true });
    render(<Fidelite />);
    fireEvent.change(await screen.findByLabelText('Numéro du client'), { target: { value: '+242 06 111 22 33' } });
    fireEvent.click(screen.getByRole('button', { name: /Donner un tampon/ }));
    expect(await screen.findByRole('button', { name: 'Donner quand même' })).toBeTruthy();
  });
  test('lien de la carte', () => {
    expect(lienCarte('abc', 'https://qr-point.agence-elite.fr/')).toBe('https://qr-point.agence-elite.fr/#/carte/abc');
  });
});
