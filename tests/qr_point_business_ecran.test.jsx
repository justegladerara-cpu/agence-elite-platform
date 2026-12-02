// @vitest-environment jsdom
// QR Point, sprint 8 : comparer ses établissements (mêmes chiffres, même période) et rapport imprimable (Premium).
import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

const espace = { api: null, etablissement: { id: 'e1', nom: 'Chez Awa' }, etablissements: [{ id: 'e1', nom: 'Chez Awa' }] };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));

const { default: Statistiques, imprimerRapport } = await import('../src/qrpoint/Statistiques.jsx');
const { lignesComparaison } = await import('../src/qrpoint/Comparaison.jsx');
const { OFFRES_QRPOINT } = await import('../src/qrpoint/offres.js');

beforeAll(() => {
  window.scrollTo = vi.fn();
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(() => { cleanup(); espace.etablissements = [{ id: 'e1', nom: 'Chez Awa' }]; });

const stats = (total, avancees = false, extra = {}) => ({
  periode: { debut: '2026-11-01', fin: '2026-11-30', jours: 30, limitee: !avancees, max_jours: avancees ? 366 : 30 },
  avancees, total, uniques: Math.ceil(total / 2), precedent: { total: 10, uniques: 5 },
  jours: [], heures: [], semaine: [], appareils: {},
  codes: total ? [{ id: 'q1', nom: 'Menu', type: 'lien', scans: total, uniques: 1 }] : [],
  ...extra,
});
const api = (parEtab, avancees) => ({
  lire: vi.fn(async () => []),
  rpc: vi.fn(async (nom, args) => {
    if (nom !== 'qrpoint_statistiques') return { scans: [] };
    const v = parEtab[args.p_etablissement_id];
    if (v instanceof Error) throw v;
    return stats(v, avancees);
  }),
});

describe('Comparer mes établissements', () => {
  test('calcul : tri par scans, part du total, établissement en erreur', () => {
    const l = lignesComparaison([
      { etablissement: { id: 'a', nom: 'A' }, stats: stats(10) },
      { etablissement: { id: 'b', nom: 'B' }, stats: stats(30) },
      { etablissement: { id: 'c', nom: 'C' }, erreur: true },
    ]);
    expect(l.map((x) => x.nom)).toEqual(['B', 'A', 'C']);
    expect(l[0]).toMatchObject({ scans: 30, part: 75, uniques: 15, meilleur: 'Menu (30)', limitee: true });
    expect(l[0].evolution.texte).toBe('+200 % par rapport à avant');
    expect(l[1].moyenne).toBeCloseTo(10 / 30);
    expect(l[2]).toMatchObject({ erreur: true, part: null });
  });

  test('un seul établissement : pas de comparaison', async () => {
    espace.api = api({ e1: 12 }, false);
    render(<Statistiques />);
    await screen.findByText('Heures de pointe');
    expect(screen.queryByText('Comparer mes établissements')).toBeNull();
  });

  test('plusieurs établissements : un tableau avec chacun, sur la même période, sans le filtre QR', async () => {
    espace.etablissements = [{ id: 'e1', nom: 'Chez Awa' }, { id: 'e2', nom: 'Awa Plateau' }];
    espace.api = api({ e1: 12, e2: new Error('Accès refusé') }, false);
    render(<Statistiques />);
    const tableau = await screen.findByRole('table', { name: 'Comparaison des établissements' });
    expect(within(tableau).getByText('Chez Awa')).toBeTruthy();
    expect(within(tableau).getByText('Chiffres pas disponibles pour cet établissement.')).toBeTruthy();
    const appels = espace.api.rpc.mock.calls.filter(([n, a]) => n === 'qrpoint_statistiques' && a.p_etablissement_id === 'e2');
    expect(appels.length).toBeGreaterThan(0);
    expect(appels[0][1].p).toEqual({ jours: 30 });
  });
});

describe('Rapport imprimable', () => {
  test('Free : pas de bouton (Premium seulement)', async () => {
    espace.api = api({ e1: 12 }, false);
    render(<Statistiques />);
    await screen.findByText('Heures de pointe');
    expect(screen.queryByRole('button', { name: /Imprimer le rapport/ })).toBeNull();
  });

  test('Premium : le bouton lance l’impression avec la mise en page du rapport', async () => {
    espace.api = api({ e1: 12 }, true);
    const print = vi.spyOn(window, 'print').mockImplementation(() => {
      expect(document.body.classList.contains('qp-impression-rapport')).toBe(true);
    });
    render(<Statistiques />);
    fireEvent.click(await screen.findByRole('button', { name: /Imprimer le rapport/ }));
    expect(print).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('afterprint'));
    expect(document.body.classList.contains('qp-impression-rapport')).toBe(false);
    print.mockRestore();
  });

  test('imprimerRapport retire la mise en page après impression', () => {
    const f = { document: { body: document.createElement('body') }, print: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
    imprimerRapport(f);
    expect(f.document.body.classList.contains('qp-impression-rapport')).toBe(true);
    f.addEventListener.mock.calls[0][1]();
    expect(f.document.body.classList.contains('qp-impression-rapport')).toBe(false);
  });

  test('l’offre Premium annonce le rapport comme disponible', () => {
    const l = OFFRES_QRPOINT.premium.fonctions.find((x) => /Rapport des statistiques/.test(x.texte));
    expect(l?.etat).toBe('disponible');
  });
});
