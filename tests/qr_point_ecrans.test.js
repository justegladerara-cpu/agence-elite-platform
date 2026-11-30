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

describe('Comptes créés par Agence Elite : écrans QR Point', async () => {
  const { etapeQrPoint } = await import('../src/qrpoint/marque.js');
  const { erreurNouveauMotDePasse, forceMotDePasse } = await import('../src/qrpoint/Connexion.jsx');

  test('l’écran suit ce que répond la base', () => {
    const avec = { etablissements: [{ id: 1 }] };
    const sans = { etablissements: [] };
    expect(etapeQrPoint({ compte: { doit_changer_mot_de_passe: true } }, avec, { statut: 'actif' })).toBe('mot-de-passe');
    expect(etapeQrPoint({ compte: {} }, sans, { statut: 'suspendu' })).toBe('suspendu');
    expect(etapeQrPoint({ compte: {} }, sans, { statut: 'supprime' })).toBe('suspendu');
    expect(etapeQrPoint({ compte: {} }, avec, { statut: 'actif', peut_creer_etablissement: true })).toBe('espace');
    expect(etapeQrPoint({ compte: {} }, sans, { statut: 'actif', peut_creer_etablissement: true })).toBe('creation');
    // Inscription libre (aucune fiche QR Point) ou fonction absente : page d'information, jamais la création.
    expect(etapeQrPoint({ compte: {} }, sans, { compte_qrpoint: false, peut_creer_etablissement: false })).toBe('sans-acces');
    expect(etapeQrPoint({ compte: {} }, sans, null)).toBe('sans-acces');
  });

  test('nouveau mot de passe : longueur, lettres et chiffres, confirmation identique', () => {
    expect(erreurNouveauMotDePasse('abc1', 'abc1')).toMatch(/8 caractères/);
    expect(erreurNouveauMotDePasse('abcdefghij', 'abcdefghij')).toMatch(/chiffres/);
    expect(erreurNouveauMotDePasse('abcdefgh12', 'abcdefgh13')).toMatch(/pas les mêmes/);
    expect(erreurNouveauMotDePasse('abcdefgh12', 'abcdefgh12')).toBe('');
    expect(forceMotDePasse('abc').niveau).toBe(1);
    expect(forceMotDePasse('abcdefg1').niveau).toBe(2);
    expect(forceMotDePasse('Abcdefgh12!x').niveau).toBe(3);
  });

  test('plus aucun formulaire d’inscription dans QR Point', () => {
    const connexion = readFileSync('src/qrpoint/Connexion.jsx', 'utf8');
    expect(connexion).not.toMatch(/creerCompte|signUp|Créer un compte|Créer mon compte/);
    expect(connexion).toMatch(/accessible sur création de compte par l’équipe Agence Elite/);
    for (const f of ['src/qrpoint/QrPointApp.jsx', 'src/qrpoint/CreationEspace.jsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/creerCompte|signUp/);
  });
});
