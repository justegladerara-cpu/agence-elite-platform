// @vitest-environment jsdom
// QR Point : page d'inscription (#/inscription) et admin « inscriptions et paiements » (reçu, facture payée, échéances).
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import Inscription, { erreursInscription, preparerFichier } from '../src/qrpoint/vitrine/Inscription.jsx';
import { ROUTES_INFO } from '../src/qrpoint/QrPointApp.jsx';

const espace = { api: null, roleEditeur: 'super_admin', notifier: vi.fn() };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));
const { default: QrPointEditeur, etatEcheance, messageRecu, numerosDocuments, resumeClients } = await import('../src/modules/editeur/QrPointEditeur.jsx');

beforeAll(() => { window.scrollTo = vi.fn(); });
afterEach(cleanup);

const fichier = (nom, type, taille = 1000) => {
  const f = new File(['x'], nom, { type });
  Object.defineProperty(f, 'size', { value: taille });
  return f;
};

describe('Page d’inscription', () => {
  test('route à part, contrôles des champs', () => {
    expect(ROUTES_INFO).toContain('inscription');
    expect(Object.keys(erreursInscription({}))).toEqual(['etablissement', 'nom', 'telephone']);
    expect(erreursInscription({ etablissement: 'Démo Bar', nom: 'Démo', telephone: '+242 06 000 00 01', email: 'faux' })).toEqual({ email: 'Cette adresse e-mail paraît fausse' });
  });

  test('fichiers : image réduite, PDF gardé, PDF trop lourd refusé', async () => {
    const reduire = vi.fn(async () => 'data:image/jpeg;base64,AAA');
    const lire = vi.fn(async () => 'data:application/pdf;base64,JVBE');
    expect(await preparerFichier(fichier('menu.png', 'image/png'), 'menu', { reduire, lire })).toEqual({ sorte: 'menu', nom: 'menu.jpg', contenu: 'data:image/jpeg;base64,AAA' });
    expect(reduire).toHaveBeenCalledWith(expect.anything(), 1600);
    expect((await preparerFichier(fichier('carte.pdf', 'application/pdf'), 'menu', { reduire, lire })).contenu).toMatch(/^data:application\/pdf/);
    await expect(preparerFichier(fichier('gros.pdf', 'application/pdf', 6 * 1024 * 1024), 'menu', { reduire, lire })).rejects.toThrow(/trop lourd/);
    await expect(preparerFichier(fichier('logo.pdf', 'application/pdf'), 'logo', { reduire, lire })).rejects.toThrow(/seulement pour le menu/);
    await expect(preparerFichier(fichier('x.txt', 'text/plain'), 'menu', { reduire, lire })).rejects.toThrow(/photo ou un PDF/);
  });

  test('envoi : fiche puis fichiers, numéro de dossier affiché', async () => {
    const donnees = { rpc: vi.fn(async (nom) => (nom === 'qrpoint_inscrire' ? { numero: 'QP-ABC123', jeton: 'a'.repeat(32) } : { ok: true })) };
    render(<Inscription donnees={donnees} />);
    fireEvent.click(screen.getByRole('button', { name: /Envoyer mon inscription/ }));
    expect(await screen.findByText('Écrivez le nom de votre commerce')).toBeTruthy();
    expect(donnees.rpc).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/^Nom du commerce/), { target: { value: 'Démo Maquis' } });
    fireEvent.change(screen.getByLabelText(/^Votre nom/), { target: { value: 'Démo Gérant' } });
    fireEvent.change(screen.getByLabelText(/^Numéro WhatsApp/), { target: { value: '+242 06 000 00 01' } });
    fireEvent.click(screen.getByRole('button', { name: /Envoyer mon inscription/ }));
    expect(await screen.findByText('QP-ABC123')).toBeTruthy();
    expect(donnees.rpc).toHaveBeenCalledWith('qrpoint_inscrire', { p: expect.objectContaining({ etablissement: 'Démo Maquis', telephone: '+242 06 000 00 01' }) });
    expect(screen.getByText(/vous voyez votre page avant de payer/)).toBeTruthy();
  });
});

describe('Admin QR Point', () => {
  test('échéances, clients, numéros et message du reçu', () => {
    expect(etatEcheance('2027-12-01', '2026-12-02').cle).toBe('actif');
    expect(etatEcheance('2026-12-20', '2026-12-02')).toMatchObject({ cle: 'renouveler', reste: 18 });
    expect(etatEcheance('2026-11-30', '2026-12-02')).toMatchObject({ cle: 'expire', libelle: 'Expiré depuis 2 j' });
    const paiements = [
      { numero: 'QP-2025-0004', etablissement: 'Démo Bar', montant: 25000, fin: '2026-12-10', contact: 'Démo A', telephone: '1' },
      { numero: 'QP-2026-0001', etablissement: 'démo bar ', montant: 25000, fin: '2027-12-10', contact: '', telephone: '' },
      { numero: 'QP-2026-0002', etablissement: 'Démo Salon', montant: 25000, fin: '2027-01-01', annule: true },
    ];
    const clients = resumeClients(paiements, '2026-12-02');
    expect(clients).toHaveLength(1);
    expect(clients[0]).toMatchObject({ fin: '2027-12-10', total: 50000, paiements: 2, contact: 'Démo A' });
    expect(numerosDocuments('QP-2026-0001')).toEqual({ recu: 'AE-REC-QP-2026-0001', facture: 'AE-FAC-QP-2026-0001' });
    const m = messageRecu({ numero: 'QP-2026-0001', contact: 'Démo A', montant: 25000, mode: 'mobile_money', paye_le: '2026-12-02', debut: '2026-12-02', fin: '2027-12-01', objet: 'QR Point' });
    expect(m).toMatch(/25 000 FCFA \(Mobile Money\)/);
    expect(m).toMatch(/AE-REC-QP-2026-0001/);
  });

  test('inscription : fichiers, statut, paiement puis reçu', async () => {
    const dossier = { id: 'i1', numero: 'QP-ABC123', etablissement: 'Démo Maquis', metier: 'restaurants', ville: 'Pointe-Noire', nom: 'Démo Gérant', telephone: '+242 06 000 00 01', statut: 'recue', cree_le: '2026-12-02T10:00:00Z', modifie_le: 'a',
      fichiers: [{ id: 'f1', sorte: 'menu', nom: 'menu.jpg', type_mime: 'image/jpeg', taille: 2048 }] };
    const paiement = { id: 'p1', numero: 'QP-2026-0001', etablissement: 'Démo Maquis', contact: 'Démo Gérant', telephone: '+242 06 000 00 01', objet: 'QR Point : offre tout compris, 12 mois', montant: 25000, mode: 'especes', paye_le: '2026-12-02', debut: '2026-12-02', fin: '2027-12-01' };
    espace.api = { rpc: vi.fn(async (nom) => {
      if (nom === 'qrpoint_admin_inscriptions') return [dossier];
      if (nom === 'qrpoint_admin_inscription_fichier') return { nom: 'menu.jpg', type_mime: 'image/jpeg', contenu: 'data:image/jpeg;base64,AAA' };
      if (nom === 'qrpoint_admin_enregistrer_paiement') return paiement;
      return null;
    }) };
    render(<QrPointEditeur />);
    expect(await screen.findByText(/Démo Maquis/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Voir' }));
    expect(await screen.findByRole('img', { name: 'menu.jpg' })).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Fermer/ })[0]);
    fireEvent.change(screen.getByLabelText('Statut du dossier QP-ABC123'), { target: { value: 'apercu' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(espace.api.rpc).toHaveBeenCalledWith('qrpoint_admin_statut_inscription', { p_id: 'i1', p_statut: 'apercu', p_note: '' }));
    fireEvent.click(screen.getByRole('button', { name: 'Paiement reçu' }));
    fireEvent.click(await screen.findByRole('button', { name: /Enregistrer et faire le reçu/ }));
    await waitFor(() => expect(espace.api.rpc).toHaveBeenCalledWith('qrpoint_admin_enregistrer_paiement', { p: expect.objectContaining({ inscription_id: 'i1', montant: 25000, etablissement: 'Démo Maquis' }) }));
    const recu = await screen.findByRole('article', { name: 'Reçu AE-REC-QP-2026-0001' });
    expect(within(recu).getByText(/GROUPE 7M SERVICES SARL/)).toBeTruthy();
    expect(within(recu).getAllByText('25 000 FCFA').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Message WhatsApp' }).getAttribute('href')).toMatch(/^https:\/\/wa\.me\/242060000001\?text=/);
  });

  test('clients et paiements : à renouveler, facture payée', async () => {
    const aujourdhui = new Date();
    const fin = new Date(aujourdhui.getTime() + 10 * 86400000).toISOString().slice(0, 10);
    const p = { id: 'p1', numero: 'QP-2026-0001', etablissement: 'Démo Bar', contact: 'Démo B', telephone: '', objet: 'QR Point', montant: 25000, mode: 'virement', paye_le: '2026-01-01', debut: '2026-01-01', fin };
    espace.api = { rpc: vi.fn(async (nom) => (nom === 'qrpoint_admin_paiements' ? [p] : [])) };
    render(<QrPointEditeur />);
    fireEvent.click(screen.getByRole('tab', { name: 'Clients et paiements' }));
    expect(await screen.findByText(/À renouveler : /)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Renouveler' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Facture payée' }));
    const facture = await screen.findByRole('article', { name: 'Facture AE-FAC-QP-2026-0001' });
    expect(within(facture).getByText('PAYÉE')).toBeTruthy();
  });

  test('réservé au super admin', () => {
    espace.roleEditeur = 'admin';
    render(<QrPointEditeur />);
    expect(screen.getByText('Réservé au super admin')).toBeTruthy();
    espace.roleEditeur = 'super_admin';
  });
});
