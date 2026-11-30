// @vitest-environment jsdom
// QR Point, sprint 3 côté écran : modèles (QR Point seulement), retour à la page d'avant, copie d'un bloc,
// glisser-déposer. Pour une offre Agence Elite, pas de modèles : l'écran ne change pas, à part la copie et la poignée.
import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

const espace = { api: null, etablissement: null };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));
const { ConstructeurPageQr } = await import('../src/modules/caisse/ConstructeurPageQr.jsx');

beforeAll(() => {
  window.scrollTo = vi.fn();
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(cleanup);

const preparer = (solution) => {
  espace.etablissement = { id: 'e1', nom: 'Chez Awa', solution_id: solution, devise: 'XAF', identite: { telephone: '+242 06 111 22 33' } };
  espace.api = { lire: vi.fn(async () => []), rpc: vi.fn(async () => null) };
};
const blocs = () => [...document.querySelectorAll('.blocs-ticket > li .bloc-ticket-tete > .lien strong')].map((n) => n.textContent);
const qr = { id: 'q1', nom: 'Avis', type: 'avis' };

describe('Constructeur de pages', () => {
  test('QR Point : un modèle remplace la page, on peut revenir en arrière', async () => {
    preparer('qrpoint');
    render(<ConstructeurPageQr qr={qr} onFermer={() => {}} onFait={() => {}} pleinePage />);
    fireEvent.click(await screen.findByRole('button', { name: /Partir d’un modèle/ }));
    const avant = blocs();
    fireEvent.click(screen.getByRole('button', { name: /Salon de beauté/ }));
    expect(blocs()[0]).toBe('En-tête');
    expect(blocs()).toContain('Liste avec prix');
    expect(blocs()).toContain('Bouton');
    expect(screen.getByRole('note').textContent).toMatch(/Exemple/);
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à ma page d’avant' }));
    expect(blocs()).toEqual(avant);
  });

  test('copier un bloc et glisser-déposer', async () => {
    preparer('qrpoint');
    render(<ConstructeurPageQr qr={qr} onFermer={() => {}} onFait={() => {}} pleinePage />);
    await screen.findByRole('button', { name: /Partir d’un modèle/ });
    const depart = blocs();
    fireEvent.click(screen.getByRole('button', { name: 'Copier : En-tête' }));
    expect(blocs()).toEqual([depart[0], ...depart]);
    expect(screen.queryByRole('button', { name: 'Copier : Inscription des clients' })).toBeNull();
    const items = document.querySelectorAll('.blocs-ticket > li');
    const poignee = items[0].querySelector('.poignee-bloc');
    const donnees = { setData: vi.fn(), effectAllowed: '' };
    fireEvent.dragStart(poignee, { dataTransfer: donnees });
    fireEvent.dragOver(items[items.length - 1], { dataTransfer: donnees });
    fireEvent.drop(items[items.length - 1], { dataTransfer: donnees });
    expect(blocs().at(-1)).toBe('En-tête');
  });

  test('offre Agence Elite : pas de modèles', async () => {
    preparer('commerce');
    render(<ConstructeurPageQr qr={qr} onFermer={() => {}} onFait={() => {}} pleinePage />);
    await screen.findByRole('button', { name: /Enregistrer la page/ });
    expect(screen.queryByRole('button', { name: /Partir d’un modèle/ })).toBeNull();
  });
});
