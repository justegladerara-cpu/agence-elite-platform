# The Dream : style « Futuriste » (2026-11-29)

Demande de Juste du 2026-11-29 : appliquer à The Dream le document « DESIGN SYSTEM — FUTURISTIC PREMIUM UI » (langage
visuel extrait d'un autre logiciel : cockpit de nuit en verre fumé, néons cyan → bleu → violet → magenta). Le document
complet est dans le dossier du Projet (`plateforme/the-dream-futuriste/DESIGN_SYSTEM_FUTURISTIC.md`).

## Principe

- C'est un **style** de la nouvelle version, à côté du « Noir et or » : Paramètres › Apparence › Style. Réglage
  `etablissement.apparence.theme` = `futuriste` | `dream` (clé JSON qui existait déjà : **aucune migration**).
- Seuls les établissements avec `nouvelle_version` peuvent l'avoir. Les autres clients (Hôtel 2i…) ne voient rien.
- `ambiance.js` pose les jetons (`PALETTE_FUTUR`, `DEGRADES_FUTUR`) sur `<html>` et `data-look="futuriste"`,
  `data-effets="complets|reduits"`. `data-ambiance` reste `dream` : les règles de forme de la nouvelle version
  (défilement de la caisse sur tablette…) restent les mêmes.
- `futuriste.css` : tout est sous `:root[data-look='futuriste']` ou `.ff-*`, et **dans `@media screen`** : aucune
  impression (ticket, ticket Z, facture, badge, rapport) ne voit le décor ni les dégradés. Garde-fous dans
  `tests/experience_futuriste.test.js`.
- `Futuriste.jsx` : fond vivant, gestes (projecteur, onde, pilule du menu), ouverture, particules de succès.

## Réglages (Paramètres › Apparence)

| Réglage | Clé | Valeurs |
| --- | --- | --- |
| Style | `apparence.theme` | `futuriste`, `dream` (défaut, et tout style inconnu) |
| Couleur des néons | `apparence.signature` | `neon` (défaut) ; `marque` = dégradés tirés de la couleur de l'établissement |
| Effets | `apparence.effets` | `complets` (défaut) ; `reduits` = pas de halos, particules ni boucles, cartes opaques |
| Polices | `apparence.polices_futur` | Sora / Inter / Sora par défaut (les polices du noir et or restent dans `apparence.polices`) |

Le réglage « Animations » de l'appareil (`data-animations="reduit"`) et « réduire les animations » du téléphone
(`prefers-reduced-motion`) coupent aussi tout mouvement, même sur « Complets ».

## Correspondance document → The Dream

| Document | Dans The Dream |
| --- | --- |
| Fond vivant 6 couches (base, 3 halos 38/46/52 s, grille 56 px masquée, 34 particules reliées à 20 i/s, vignette) | `FondFuturiste` (18 particules sur téléphone, pause onglet caché) |
| Carte verre + projecteur + liseré qui suivent la souris | `.carte`, `.xp-tuile`, `.xp-carte`, `.kpi`, `.xp-produit`, tuiles de caisse, moyens de paiement… (`--mx/--my`, `@property --ff-spot`) |
| Héros + chiffre en dégradé signature (un seul par écran) | Bloc « Ce soir, en ce moment » du tableau de bord |
| KPI : tuile icône dégradée, reflet de coin, chiffre Sora | Tuiles (4 paires de couleurs qui tournent) |
| Indicateur de menu qui glisse + barre néon | `.ff-indicateur` (ressort 0,55 s) |
| Boutons primaire / ghost / danger, reflet au survol, ripple, `scale(.96)` | `.bouton`, onde `.ff-onde` |
| Méga-CTA à reflet permanent | « Encaisser », « Valider » de l'encaissement |
| Barre de commande à anneau conique rotatif | Recherche de la caisse (7 s, 3 s quand on écrit) |
| Segments, chips, interrupteurs à ressort | Périodes, onglets, catégories de la caisse, interrupteurs |
| Progression vivante (piste creusée, dégradé, reflet, tête blanche) | Barres « Ce qui se vend », serveurs, jauges de stock |
| Système d'état `--sc` | Verdicts et badges (vert, ambre, rouge, cyan) |
| Modale pop ressort, voile flouté ; toasts flous à halo | Toutes les fenêtres, panneau latéral, notifications |
| Célébration du succès (onde, 18 particules, coche) | Après chaque encaissement |
| Splash (≤ 1,5 s) | `OuvertureFuturiste` : 1,3 s, une fois par ouverture, ne bloque jamais le clic |
| Entrées en cascade 50 ms | Blocs des écrans et grilles de tuiles |

## Écarts assumés

- `--texte-faible` = `#7480A3` au lieu de `#59627F` : petits textes lisibles (contraste ≥ 4,5:1) pour les tablettes
  du bar.
- `--accent` = `#5B8BFF` (bleu clair) pour les liens et icônes ; le bleu `#2E6BFF` sert aux dégradés.
- Pas de menu réduit à 84 px sous 1060 px : la tablette garde le menu et la caisse telle qu'elle est aujourd'hui.
- Pas d'orbe orbitale ni de « vol vers le panier » : effet gadget sur une caisse qui doit aller vite.
- Le « Encaisser » garde sa grande taille (20 px) au lieu des 15,5 px du méga-CTA.
- Polices chargées depuis Google Fonts (comme le reste des polices au choix), pas embarquées.

## Mise en service chez The Dream

Script `donnees/corrections/the-dream/20261129_style_futuriste.sql` (workflow « Corriger des données » : sauvegarde,
simulation, appliquer). Ne change que `apparence.theme` et `apparence.effets`. Retour : un clic sur « Noir et or ».
