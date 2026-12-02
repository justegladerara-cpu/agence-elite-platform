// @vitest-environment jsdom
// QR Point, sprint 2 côté écran : période, comparaison, Free (encart Premium, périodes longues fermées), Premium
// (pays, sources, campagnes, historique), et l'ancien écran tant que la base n'a pas la fonction.
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

const espace = { api: null, etablissement: { id: 'e1', nom: 'Chez Awa' } };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));

const { default: Statistiques, datesPeriode, drapeau, evolution, nomPays, regrouperJours } = await import('../src/qrpoint/Statistiques.jsx');

beforeAll(() => {
  window.scrollTo = vi.fn();
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(cleanup);

const jours = (n) => Array.from({ length: n }, (_, i) => ({ jour: `2026-11-${String(i + 1).padStart(2, '0')}`, scans: i === 2 ? 5 : 1, uniques: 1 }));
const base = (avancees, extra = {}) => ({
  periode: { debut: '2026-11-01', fin: '2026-11-30', jours: 30, limitee: false, max_jours: avancees ? 366 : 30 },
  avancees,
  total: 34, uniques: 20, precedent: { total: 17, uniques: 10 },
  jours: jours(30),
  heures: Array.from({ length: 24 }, (_, h) => ({ heure: h, scans: h === 19 ? 9 : 1 })),
  semaine: Array.from({ length: 7 }, (_, d) => ({ jour: d + 1, scans: 4 })),
  appareils: { mobile: 30, tablette: 0, ordinateur: 4, inconnu: 0 },
  codes: [{ id: 'q1', nom: 'Instagram', type: 'lien', scans: 20, uniques: 12 }, { id: 'q2', nom: 'Avis Google', type: 'avis', scans: 14, uniques: 8 }],
  pays: null, villes: null, sources: null, campagnes: null,
  ...extra,
});
const api = (stats, historique = { scans: [] }) => ({
  lire: vi.fn(async (table) => (table === 'qr_codes' ? [{ id: 'q1', nom: 'Instagram', type: 'lien' }, { id: 'q2', nom: 'Avis Google', type: 'avis' }] : [])),
  rpc: vi.fn(async (nom) => {
    if (nom === 'qrpoint_statistiques') {
      if (stats instanceof Error) throw stats;
      return stats;
    }
    if (nom === 'qrpoint_historique_scans') return historique;
    return null;
  }),
});

describe('Petites fonctions', () => {
  test('évolution par rapport à la période d’avant', () => {
    expect(evolution(34, 17)).toEqual({ texte: '+100 % par rapport à avant', ton: 'bon' });
    expect(evolution(5, 10).ton).toBe('attention');
    expect(evolution(3, 0).texte).toMatch(/nouveau/);
    expect(evolution(0, 0).ton).toBe('');
  });
  test('périodes toutes faites et dates choisies', () => {
    expect(datesPeriode('7')).toEqual({ jours: 7 });
    expect(datesPeriode('365')).toEqual({ jours: 366 });
    expect(datesPeriode('perso', { debut: '2026-10-01', fin: '' })).toEqual({ debut: '2026-10-01', fin: undefined });
  });
  test('plus de 92 jours : un bâton par mois', () => {
    expect(regrouperJours(jours(30))).toHaveLength(30);
    const an = Array.from({ length: 120 }, (_, i) => {
      const d = new Date(Date.UTC(2026, 7, 1 + i));
      return { jour: d.toISOString().slice(0, 10), scans: 1 };
    });
    const mois = regrouperJours(an);
    expect(mois.map((m) => m.libelle)).toEqual(['août 26', 'sept. 26', 'oct. 26', 'nov. 26']);
    expect(mois.reduce((n, m) => n + m.valeur, 0)).toBe(120);
  });
  test('pays en français avec drapeau', () => {
    expect(nomPays('CG')).toMatch(/Congo/);
    expect(nomPays('??')).toBe('Pas connu');
    expect(drapeau('FR')).toBe('🇫🇷');
    expect(drapeau(null)).toBe('🌍');
  });
});

describe('Écran', () => {
  test('Free : chiffres, comparaison, encart Premium, périodes longues fermées', async () => {
    espace.api = api(base(false));
    render(<Statistiques />);
    expect(await screen.findByText('+100 % par rapport à avant')).toBeTruthy();
    expect(screen.getByText('Visiteurs différents')).toBeTruthy();
    expect(screen.getByText(/Le plus de scans entre 19 h et 20 h/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: /3 mois/ }).disabled).toBe(true);
    expect(screen.getByRole('radio', { name: /12 mois/ }).disabled).toBe(true);
    expect(screen.getByText('Aller plus loin avec Premium')).toBeTruthy();
    expect(screen.queryByText('Historique des scans')).toBeNull();
    expect(screen.getByRole('link', { name: 'Demander Premium' }).getAttribute('href')).toBe('#/demande-acces?offre=premium');
  });

  test('filtre : un QR code, puis 7 jours', async () => {
    espace.api = api(base(false));
    render(<Statistiques />);
    fireEvent.click(await screen.findByRole('button', { name: 'Instagram' }));
    await waitFor(() => expect(espace.api.rpc).toHaveBeenLastCalledWith('qrpoint_statistiques', expect.objectContaining({ p: expect.objectContaining({ qr_code_id: 'q1' }) })));
    fireEvent.click(screen.getByRole('radio', { name: '7 jours' }));
    await waitFor(() => expect(espace.api.rpc.mock.calls.at(-1)[1].p.jours).toBe(7));
  });

  test('Premium : pays, sources, campagnes et historique', async () => {
    espace.api = api(base(true, {
      pays: [{ pays: 'CG', scans: 30 }, { pays: '??', scans: 4 }],
      villes: [{ ville: 'Brazzaville', pays: 'CG', scans: 25 }],
      sources: [{ source: 'whatsapp', scans: 20 }, { source: 'inconnue', scans: 14 }],
      campagnes: [{ id: 'c1', nom: 'Flyers', couleur: '#a614e3', qr_codes: 2, scans: 12, uniques: 9, precedent: 6, archivee: false }],
    }), { scans: [{ moment: '2026-11-30 19:12', qr: 'Instagram', type: 'lien', appareil: 'mobile', pays: 'CG', ville: 'Brazzaville', source: 'whatsapp' }] });
    render(<Statistiques />);
    expect(await screen.findByText('Villes')).toBeTruthy();
    expect(screen.getAllByText(/Brazzaville/).length).toBeGreaterThan(0);
    expect(screen.getByText('WhatsApp')).toBeTruthy();
    expect(screen.getByText('Flyers')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /12 mois/ }).disabled).toBe(false);
    expect(screen.queryByText('Aller plus loin avec Premium')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Voir les derniers scans' }));
    expect(await screen.findByText('2026-11-30 19:12')).toBeTruthy();
  });

  test('base pas encore à jour : l’ancien écran s’affiche', async () => {
    espace.api = api(new Error('Could not find the function public.qrpoint_statistiques in the schema cache'));
    render(<Statistiques repli={<p>Ancien écran</p>} />);
    expect(await screen.findByText('Ancien écran')).toBeTruthy();
  });
});
