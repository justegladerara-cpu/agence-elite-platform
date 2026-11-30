# QR Point

Produit autonome d'Agence Elite : QR codes, pages mobiles, avis des clients et statistiques de scans,
pour restaurants, bars, commerces et entreprises. Gratuit pour les établissements qui créent leur espace.

## Où il s'ouvre
- `https://qrpoint.agence-elite.fr` (à brancher : domaine personnalisé du Worker `agence-elite-platform`).
- Toute adresse de la plateforme suivie de `/qrpoint` (ex. aperçu de branche `…/qrpoint`). Choix fait dans
  `src/main.jsx` avec `estQrPoint()` (`src/qrpoint/marque.js`) ; ailleurs, la plateforme démarre comme avant.

## Comment c'est construit
- Même base et **mêmes tables** que la plateforme : `qr_codes`, `qr_scans`, `pages_qr`, `inscriptions_qr`,
  `suggestions_clients`. Les QR codes déjà imprimés (`saas.agence-elite.fr/#/q/<jeton>`) ne changent pas, et un QR
  créé dans QR Point marche aussi sur la plateforme.
- `src/qrpoint/` : connexion et inscription, création d'établissement, coquille (menu, marque violette), accueil
  (tableau de bord), avis, pages mobiles, réglages. Les écrans QR existants sont repris tels quels
  (`modules/caisse/QrCodes.jsx` avec `vue` + `sansTables`, `ConstructeurPageQr`, `StatsQr`, inscrits, style).
- Un établissement apparaît dans QR Point quand la personne y a le droit `caisse.menu_qr`.
- Pages des clients : `#/q`, `#/avis`, `#/menu` sont servies aussi par QR Point. Une petite signature
  « Fait avec QR Point · Agence Elite » est en bas des pages mobiles, avis et menu (`src/qrpoint/Signature.jsx`).

## Base (migration `20261130000100_qr_point.sql`)
- Solution `qrpoint` (modules caisse + cloture et leurs dépendances), offre `qrpoint-gratuit` (0 XAF, sans fin).
- `qrpoint_creer_espace(p jsonb)` : une personne connectée crée son établissement (client, établissement, gérant,
  licence gratuite). 3 au plus par personne. Rien ne change pour les établissements existants.
- Tant que la migration n'est pas appliquée, la création d'établissement affiche « pas encore ouverte » ; les
  établissements existants marchent déjà.

## Tests
`tests/qr_point.test.js` (création, QR, scan, stats, avis, isolation, limites). Catalogue mis à jour
(`catalogue`, `centre_modules`).
