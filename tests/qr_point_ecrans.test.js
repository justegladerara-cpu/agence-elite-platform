import { describe, expect, test } from 'vitest';
import { nouveauBloc, pageDeDepart, partiesListe, TYPES_BLOCS } from '../src/modules/caisse/pageQr.js';
import { compteQrPointSeulement, contexteQrPoint, estQrPoint, LOGOS_QRPOINT, SITE_QRPOINT } from '../src/qrpoint/marque.js';
import { existsSync, readFileSync } from 'node:fs';

// QR Point côté écran : adresse, logos, bloc « liste », compte QR Point seulement.
describe('QR Point : adresse et marque', () => {
  test('s’ouvre sur qr-point.agence-elite.fr (et l’ancienne forme), ou sur /qrpoint', () => {
    expect(SITE_QRPOINT).toBe('https://qr-point.agence-elite.fr');
    expect(estQrPoint({ hostname: 'qr-point.agence-elite.fr', pathname: '/' })).toBe(true);
    expect(estQrPoint({ hostname: 'qrpoint.agence-elite.fr', pathname: '/' })).toBe(true);
    expect(estQrPoint({ hostname: 'saas.agence-elite.fr', pathname: '/qrpoint' })).toBe(true);
    expect(estQrPoint({ hostname: 'saas.agence-elite.fr', pathname: '/' })).toBe(false);
    expect(estQrPoint({ hostname: 'thedream.agence-elite.fr', pathname: '/' })).toBe(false);
  });

  test('les fichiers du logo existent, avec leurs vraies proportions', () => {
    for (const l of Object.values(LOGOS_QRPOINT)) {
      const fichier = `public${l.src}`;
      expect(existsSync(fichier), fichier).toBe(true);
      const png = readFileSync(fichier);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([l.largeur, l.hauteur]);
    }
    const manifeste = JSON.parse(readFileSync('public/qr-point/manifest.webmanifest', 'utf8'));
    expect(manifeste.name).toBe('QR Point');
    for (const i of manifeste.icons) expect(existsSync(`public${i.src}`), i.src).toBe(true);
  });

  test('compte QR Point seulement : tous ses établissements sont sur QR Point', () => {
    expect(compteQrPointSeulement({ etablissements: [{ solution_id: 'qrpoint' }] })).toBe(true);
    expect(compteQrPointSeulement({ etablissements: [{ solution_id: 'qrpoint' }, { solution_id: 'commerce' }] })).toBe(false);
    expect(compteQrPointSeulement({ etablissements: [] })).toBe(false);
    const c = contexteQrPoint({ etablissements: [{ id: 1, permissions: ['caisse.menu_qr'] }, { id: 2, permissions: ['caisse.utiliser'] }] });
    expect(c.etablissements.map((e) => e.id)).toEqual([1]);
  });
});

describe('Bloc « liste » des pages mobiles', () => {
  test('proposé dans le constructeur, avec une première ligne vide', () => {
    expect(TYPES_BLOCS.liste.libelle).toBe('Liste avec prix');
    expect(nouveauBloc('liste')).toEqual({ type: 'liste', titre: 'Nos tarifs', sections: [{ titre: '', lignes: [{ nom: '', prix: '', detail: '' }] }] });
  });

  test('QR Point démarre avec une liste, la plateforme garde le menu des articles', () => {
    expect(pageDeDepart(null, 'Chez Awa', { sansArticles: true }).map((b) => b.type)).toEqual(['entete', 'liste', 'formulaire']);
    expect(pageDeDepart(null, 'The Dream').map((b) => b.type)).toEqual(['entete', 'menu', 'formulaire']);
  });

  test('lignes sans nom et parties vides ignorées à l’affichage', () => {
    expect(partiesListe({ sections: [{ titre: ' Coiffure ', lignes: [{ nom: 'Tresses', prix: '15 000 F' }, { nom: ' ' }] }, { titre: 'Vide', lignes: [] }] }))
      .toEqual([{ titre: 'Coiffure', lignes: [{ nom: 'Tresses', prix: '15 000 F' }] }]);
    expect(partiesListe({})).toEqual([]);
  });
});
