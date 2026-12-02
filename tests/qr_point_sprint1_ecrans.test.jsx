// @vitest-environment jsdom
// QR Point, sprint 1 côté écran : recherche / filtres / tri / favoris, demande d'accès enregistrée dans la base
// (avec repli e-mail avant la migration), « Mon offre » (offre unique, liste de offres.js tant que la base n'est pas à jour).
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { filtrerQr } from '../src/modules/caisse/OutilsQr.jsx';
import PageInfo, { fonctionAbsente } from '../src/qrpoint/vitrine/PagesInfo.jsx';

beforeAll(() => {
  window.scrollTo = vi.fn();
});
afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const CODES = [
  { id: 'a', nom: 'Instagram', type: 'lien', cible: 'https://instagram.com/x', actif: true, cree_le: '2026-11-01', favori: false, campagne_id: null },
  { id: 'b', nom: 'Avis Google', type: 'avis', cible: 'https://g.page/x', actif: false, cree_le: '2026-11-03', favori: true, campagne_id: 'c1' },
  { id: 'c', nom: 'Écrire sur WhatsApp', type: 'whatsapp', actif: true, cree_le: '2026-11-02', favori: false, campagne_id: 'c1' },
];
const SCANS = { a: { total: 40, dernier: '2026-11-29' }, b: { total: 3, dernier: '2026-11-30' }, c: { total: 12, dernier: '2026-11-10' } };
const ids = (l) => l.map((q) => q.id);

describe('filtrerQr', () => {
  test('recherche sans accents ni majuscules, sur le nom, la cible et la sorte', () => {
    expect(ids(filtrerQr(CODES, { texte: 'ecrire' }))).toEqual(['c']);
    expect(ids(filtrerQr(CODES, { texte: 'INSTAGRAM.com' }))).toEqual(['a']);
    expect(ids(filtrerQr(CODES, { texte: 'avis google' }))).toEqual(['b']);
  });
  test('filtres : sorte, état, favoris, campagne', () => {
    expect(ids(filtrerQr(CODES, { type: 'lien' }))).toEqual(['a']);
    expect(ids(filtrerQr(CODES, { statut: 'pause' }))).toEqual(['b']);
    expect(ids(filtrerQr(CODES, { favoris: true }))).toEqual(['b']);
    expect(ids(filtrerQr(CODES, { campagne: 'c1' })).sort()).toEqual(['b', 'c']);
    expect(ids(filtrerQr(CODES, { campagne: 'aucune' }))).toEqual(['a']);
  });
  test('tri : favoris d’abord, puis récents, nom, scans, activité', () => {
    expect(ids(filtrerQr(CODES, { tri: 'recents' }, SCANS))).toEqual(['b', 'c', 'a']);
    expect(ids(filtrerQr(CODES, { tri: 'scans' }, SCANS))).toEqual(['b', 'a', 'c']);
    expect(ids(filtrerQr(CODES, { tri: 'nom' }, SCANS))).toEqual(['b', 'c', 'a']);
    const sansFavori = CODES.map((q) => ({ ...q, favori: false }));
    expect(ids(filtrerQr(sansFavori, { tri: 'activite' }, SCANS))).toEqual(['b', 'a', 'c']);
    expect(ids(filtrerQr(sansFavori, { tri: 'anciens' }, SCANS))).toEqual(['a', 'c', 'b']);
  });
});

describe('Demande d’accès enregistrée', () => {
  const remplir = () => {
    fireEvent.change(screen.getByLabelText('Votre nom'), { target: { value: 'Mireille' } });
    fireEvent.change(screen.getByLabelText('Nom de l’établissement'), { target: { value: 'Salon Mimi' } });
    fireEvent.change(screen.getByLabelText('Téléphone ou WhatsApp'), { target: { value: '+242 06 111 22 33' } });
    fireEvent.click(screen.getByRole('button', { name: /Envoyer ma demande/ }));
  };

  test('la demande part dans la base : message de remerciement', async () => {
    const donnees = { rpc: vi.fn(async () => ({ ok: true })) };
    render(<PageInfo page="demande-acces" donnees={donnees} />);
    remplir();
    await waitFor(() => expect(screen.getByText('Merci, c’est bien reçu !')).toBeTruthy());
    expect(donnees.rpc).toHaveBeenCalledWith('qrpoint_demander_acces', { p: expect.objectContaining({ nom: 'Mireille', etablissement: 'Salon Mimi', type: 'acces', offre: 'annuel' }) });
  });

  test('refus de la base (déjà reçue…) : le message est affiché, pas d’e-mail', async () => {
    const donnees = { rpc: vi.fn(async () => { throw new Error('Nous avons déjà reçu votre demande. Nous vous répondons bientôt.'); }) };
    render(<PageInfo page="demande-acces" donnees={donnees} />);
    remplir();
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/déjà reçu/));
  });

  test('base pas encore à jour : repli sur l’e-mail préparé', async () => {
    const donnees = { rpc: vi.fn(async () => { throw new Error('Could not find the function public.qrpoint_demander_acces in the schema cache'); }) };
    render(<PageInfo page="demande-acces" donnees={donnees} />);
    remplir();
    await waitFor(() => expect(screen.getByText(/Votre application e-mail s’ouvre/)).toBeTruthy());
    expect(fonctionAbsente(new Error('PGRST202'))).toBe(true);
    expect(fonctionAbsente(new Error('Écrivez votre nom'))).toBe(false);
  });
});
