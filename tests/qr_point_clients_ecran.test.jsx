// @vitest-environment jsdom
// QR Point, sprint 6 côté écran : clients regroupés, filtres, message WhatsApp, avis malins sur la page d'avis.
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { filtrerContacts, messagePour, regrouperContacts } from '../src/qrpoint/Clients.jsx';
import { AvisPublic } from '../src/public/AvisPublic.jsx';

afterEach(cleanup);

const I = [
  { id: '1', nom: 'Mireille', telephone: '242061112233', anniversaire: '1990-12-04', qr_code_id: 'a', cree_le: '2026-10-01T10:00:00Z' },
  { id: '2', nom: 'Mireille K.', telephone: '242061112233', message: 'Super soirée', qr_code_id: 'b', cree_le: '2026-11-20T10:00:00Z' },
  { id: '3', nom: 'Jean', email: 'jean@test.cg', qr_code_id: 'a', cree_le: '2026-11-25T10:00:00Z' },
  { id: '4', nom: 'Sans contact', cree_le: '2026-09-01T10:00:00Z' },
];

describe('Mes clients', () => {
  test('une ligne par personne (même numéro ou même e-mail), la plus récente d’abord', () => {
    const c = regrouperContacts(I);
    expect(c.map((x) => x.nom)).toEqual(['Jean', 'Mireille K.', 'Sans contact']);
    expect(c[1]).toMatchObject({ inscriptions: 2, anniversaire: '1990-12-04', qr: ['a', 'b'], messages: ['Super soirée'] });
  });
  test('filtres : recherche, QR, anniversaire du mois, nouveaux, revenus', () => {
    const c = regrouperContacts(I);
    const auj = new Date('2026-12-01T12:00:00Z');
    expect(filtrerContacts(c, { texte: 'mireille' }, auj)).toHaveLength(1);
    expect(filtrerContacts(c, { qr: 'b' }, auj).map((x) => x.nom)).toEqual(['Mireille K.']);
    expect(filtrerContacts(c, { filtre: 'anniversaire' }, auj).map((x) => x.nom)).toEqual(['Mireille K.']);
    expect(filtrerContacts(c, { filtre: 'nouveaux' }, auj).map((x) => x.nom)).toEqual(['Jean']);
    expect(filtrerContacts(c, { filtre: 'fideles' }, auj).map((x) => x.nom)).toEqual(['Mireille K.']);
  });
  test('message avec le prénom', () => {
    expect(messagePour('Bonjour {nom} !', { nom: 'Mireille Koumba' })).toBe('Bonjour Mireille !');
  });
});

describe('Avis malins', () => {
  const noter = async (note, lien) => {
    const donnees = { rpc: vi.fn(async (nom) => (nom === 'qrpoint_lien_avis_google' ? lien : null)) };
    render(<AvisPublic donnees={donnees} jeton="abc" />);
    fireEvent.click(screen.getByRole('button', { name: `${note} sur 5` }));
    fireEvent.click(screen.getByRole('button', { name: /Envoyer mon avis/ }));
    await screen.findByText('Merci !');
    return donnees;
  };
  test('bonne note et lien Google : bouton pour laisser un avis Google', async () => {
    await noter(5, 'https://g.page/awa');
    expect(screen.getByRole('link', { name: 'Laisser un avis sur Google' }).getAttribute('href')).toBe('https://g.page/awa');
  });
  test('mauvaise note : le même lien Google est proposé (pas de tri des avis, règles de Google)', async () => {
    const d = await noter(2, 'https://g.page/awa');
    expect(screen.getByRole('link', { name: 'Laisser un avis sur Google' }).getAttribute('href')).toBe('https://g.page/awa');
    expect(d.rpc).toHaveBeenCalledWith('qrpoint_lien_avis_google', { p_jeton: 'abc' });
  });
  test('pas de lien (offre Agence Elite, ou base pas à jour) : merci simple', async () => {
    await noter(5, null);
    expect(screen.queryByRole('link', { name: /Google/ })).toBeNull();
  });
});
