// @vitest-environment jsdom
// QR Point, sprint 4 côté écran : cadre isolé sans JavaScript, panneau « Mode code » (Premium), refus immédiat.
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { CSP_CODE, SANDBOX_CODE, SectionCode, documentCode } from '../src/public/SectionCode.jsx';

const espace = { api: null, etablissement: null };
vi.mock('../src/noyau/espace.jsx', async (original) => ({ ...(await original()), useEspace: () => espace }));
const { ConstructeurPageQr } = await import('../src/modules/caisse/ConstructeurPageQr.jsx');

beforeAll(() => {
  window.scrollTo = vi.fn();
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(cleanup);

describe('Cadre isolé', () => {
  test('jamais allow-scripts ; règle de sécurité qui interdit scripts, formulaires et connexions', () => {
    expect(SANDBOX_CODE).not.toMatch(/allow-scripts|allow-forms|allow-top-navigation/);
    expect(CSP_CODE).toMatch(/default-src 'none'/);
    expect(CSP_CODE).not.toMatch(/script-src/);
    const doc = documentCode('<p>Bonjour</p>', 'p{color:red}</style><script>x</script>');
    expect(doc).toContain('Content-Security-Policy');
    expect(doc).toContain('<base target="_blank">');
    expect(doc).not.toContain('</style><script>');
  });
  test('la section s’affiche dans un iframe sandbox', () => {
    const { container } = render(<SectionCode code={{ html: '<h2>Promo</h2>', css: '' }} />);
    const f = container.querySelector('iframe');
    expect(f.getAttribute('sandbox')).toBe(SANDBOX_CODE);
    expect(f.getAttribute('srcdoc')).toContain('<h2>Promo</h2>');
    expect(render(<SectionCode code={null} />).container.innerHTML).toBe('');
  });
});

describe('Panneau Mode code', () => {
  const preparer = (permise) => {
    espace.etablissement = { id: 'e1', nom: 'Chez Awa', solution_id: 'qrpoint', devise: 'XAF', identite: {} };
    espace.api = {
      lire: vi.fn(async (table) => (table === 'pages_qr' ? [{ qr_code_id: 'q1', active: true, blocs: [{ type: 'entete', titre: 'Chez Awa' }] }] : [])),
      rpc: vi.fn(async (nom) => (nom === 'qrpoint_fonction_permise' ? permise : null)),
    };
  };
  const qr = { id: 'q1', nom: 'Page', type: 'lien' };

  test('Free : présenté avec le mot Premium, pas d’éditeur', async () => {
    preparer(false);
    render(<ConstructeurPageQr qr={qr} onFermer={() => {}} onFait={() => {}} pleinePage />);
    expect(await screen.findByText('Mode code')).toBeTruthy();
    expect(screen.getByText('À activer')).toBeTruthy();
    expect(screen.queryByLabelText(/^HTML/)).toBeNull();
  });

  test('Premium : refus immédiat du JavaScript, puis enregistrement de la page et du code', async () => {
    preparer(true);
    const onFait = vi.fn();
    render(<ConstructeurPageQr qr={qr} onFermer={() => {}} onFait={onFait} pleinePage />);
    fireEvent.click(await screen.findByText('Mode code'));
    fireEvent.change(screen.getByLabelText(/^HTML/), { target: { value: '<img src=x onerror=alert(1)>' } });
    expect(screen.getByRole('alert').textContent).toMatch(/JavaScript/);
    fireEvent.change(screen.getByLabelText(/^HTML/), { target: { value: '<h2>Promo</h2>' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByLabelText('Montrer cette section sur la page'));
    expect(document.querySelector('.telephone-apercu iframe')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer la page/ }));
    await vi.waitFor(() => expect(onFait).toHaveBeenCalled());
    expect(espace.api.rpc).toHaveBeenCalledWith('enregistrer_code_page_qr', { p_qr_code_id: 'q1', p: { html: '<h2>Promo</h2>', css: '', actif: true } });
  });
});
