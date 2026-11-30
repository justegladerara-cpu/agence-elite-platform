import { describe, expect, test } from 'vitest';
import { lienQrImprime } from '../src/noyau/qrContenus.js';

// Nouveaux QR de QR Point : lien court /m/<jeton> seulement sur l'adresse qr-point.… (racine = QR Point).
const lieu = (url) => new URL(url);
const J = '0123456789abcdef0123';

describe('lienQrImprime', () => {
  test('sur qr-point.agence-elite.fr : lien court', () => {
    expect(lienQrImprime(J, lieu('https://qr-point.agence-elite.fr/'))).toBe(`https://qr-point.agence-elite.fr/m/${J}`);
  });
  test('ailleurs (The Dream, aperçu /qrpoint) : la page habituelle #/q/', () => {
    expect(lienQrImprime(J, lieu('https://thedream.agence-elite.fr/'))).toBe(`https://thedream.agence-elite.fr/#/q/${J}`);
    expect(lienQrImprime(J, lieu('https://claude-x.agence-elite-saas.pages.dev/qrpoint'))).toBe(`https://claude-x.agence-elite-saas.pages.dev/qrpoint#/q/${J}`);
  });
  test('jeton inattendu : page habituelle', () => {
    expect(lienQrImprime('abc', lieu('https://qr-point.agence-elite.fr/'))).toBe('https://qr-point.agence-elite.fr/#/q/abc');
  });
});
