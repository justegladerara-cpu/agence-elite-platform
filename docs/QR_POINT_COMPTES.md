# QR Point : comptes créés par Agence Elite (2026-11-30)

Depuis ce changement, **personne ne crée seul son compte QR Point**. Seul le super administrateur d'Agence Elite
crée les comptes, depuis le centre d'administration (CRM, `#/editeur/comptes`, onglet **« QR Point »**).

## Le parcours en 5 étapes
1. Le super admin clique **« Créer un compte QR Point »** : nom complet, e-mail, téléphone, entreprise et note
   interne (facultatifs ; si l'entreprise est remplie, son établissement QR Point est préparé tout de suite), mot de passe provisoire **généré** (12 caractères,
   lettres et chiffres, sans 0/O/1/l/I) ou **tapé à la main** (10 caractères au moins, lettres et chiffres).
2. La base crée le compte (`qrpoint_admin_creer_compte`) : adresse **déjà confirmée**, **aucun e-mail envoyé**,
   mot de passe rangé seulement sous forme chiffrée (bcrypt dans `auth.users`), validité 14 jours.
3. Une fenêtre montre **une seule fois** les identifiants avec 4 boutons : Copier l'email, Copier le mot de passe,
   Copier les identifiants, Copier le message de transmission (fait dans le navigateur). Elle se ferme seule après
   10 minutes ; le mot de passe n'est jamais réaffiché.
4. Le super admin transmet lui-même le message (WhatsApp, SMS…). Rien n'est envoyé automatiquement.
5. Première connexion sur `…/qrpoint` : écran **« Sécurisez votre compte »** (nouveau mot de passe + confirmation,
   indicateur de force, voir/masquer). Tant que ce n'est pas fait, **la base** refuse tout (`compte_pret()` faux) :
   on ne peut pas contourner l'écran en changeant l'adresse ou le navigateur.

## Ce que la base garantit (pas le navigateur)
- `comptes_connexion.doit_changer_mot_de_passe` ne repasse à faux que lors d'un **vrai** changement de mot de passe
  (déclencheur existant `controler_changement_mot_de_passe`) ; le client ne peut pas écrire ce champ.
- Mot de passe provisoire expiré : connexion refusée, le super admin en refait un.
- **Suspension** : `banned_until` (Supabase refuse connexion et renouvellement), sessions et jetons supprimés, et
  `compte_pret()` faux même avec un ancien jeton encore valide. Aucune donnée effacée ; les QR codes imprimés
  continuent de marcher pour les clients du commerçant.
- **Suppression** : fermeture définitive de l'accès (statut `supprime` + blocage), confirmée en retapant l'e-mail.
  Rien n'est effacé (QR codes, avis, statistiques gardés).
- Toutes les fonctions `qrpoint_admin_*` vérifient `exiger_super_admin()` dans la base. Elles refusent : soi-même,
  un compte de l'équipe Agence Elite, un compte qui n'est pas QR Point.
- **Plus d'inscription publique** : l'écran ne propose plus de formulaire, et `qrpoint_creer_espace` exige une
  fiche `qrpoint_comptes` active. Un compte créé ailleurs (inscription Supabase directe) n'obtient rien : page
  « Accès à QR Point ».
- **Journal** `qrpoint_journal` : création, modification, suspension, réactivation, nouveau mot de passe, demande
  de changement, coupure des sessions, suppression, activation. Jamais de mot de passe dedans. Le journal ne se
  modifie pas et ne s'efface pas.

## Fonctions (migration `20261130000200_qr_point_comptes.sql`)
| Fonction | Rôle |
|---|---|
| `qrpoint_admin_creer_compte(p jsonb)` | créer (nom, email, telephone, entreprise, note, mot_de_passe, expire_jours) ; entreprise remplie = établissement préparé |
| `qrpoint_admin_comptes()` | liste avec état réel (actif, mot_de_passe_requis, activation_expiree, suspendu, supprime) |
| `qrpoint_admin_modifier(id, p)` | nom, téléphone, entreprise, note |
| `qrpoint_admin_suspendre(id, motif)` / `qrpoint_admin_reactiver(id)` | couper / rendre l'accès |
| `qrpoint_admin_forcer_changement(id)` | le client doit choisir un nouveau mot de passe |
| `qrpoint_admin_reinitialiser(id, mdp, jours)` | nouveau mot de passe provisoire |
| `qrpoint_admin_revoquer_sessions(id)` | déconnecter partout |
| `qrpoint_admin_supprimer(id, email)` | fermer l'accès pour de bon (sans rien effacer) |
| `qrpoint_admin_journal(id?, limite)` | historique |
| `qrpoint_mon_compte()` | pour l'écran QR Point : statut et droit de créer un établissement |

## Réglages Supabase (non modifiés)
- « Allow new users to sign up » est un réglage **global** du projet (il touche aussi la plateforme et STP2i).
  Il n'a pas été changé. La protection est dans la base : un compte inscrit seul n'a accès à rien.
  À décider par Juste : couper l'inscription libre pour tout le projet, si aucun autre produit n'en a besoin.
- Captcha (Turnstile / hCaptcha) : réglage **global** aussi, non activé. Inutile tant que l'écran QR Point n'a plus
  de formulaire d'inscription ; à envisager pour la page de connexion si des essais en masse apparaissent.
- E-mails, SMTP, modèles d'e-mail, confirmation d'adresse : rien n'a changé.

## Mise en service (faite le 2026-11-30, accord de Juste)
- Annonce sur l'issue #83 (base partagée avec STP2i), sauvegarde chiffrée + restauration de contrôle (run 46501842369).
- Migrations `20261130000100` puis `20261130000200` appliquées par le workflow (run 46503871138) ; base « à jour » depuis `main`.
- PR #107 fusionnée (96989d3, contient #106), PR CRM #34 fusionnée (b4eb819) ; Cloudflare Pages vert sur les deux.
- Domaine **https://qr-point.agence-elite.fr** ajouté au projet Pages `agence-elite-saas` par l'API « Adresses web »
  (la ligne DNS générique `*` pointait déjà vers la plateforme) : HTTPS valide. `saas.agence-elite.fr/qrpoint` marche aussi.
- « Pilote en production » (comptes fictifs `…@pilote.agence-elite.fr`, neutralisés à la fin) : parcours QR Point complet
  vert, y compris dans un vrai navigateur (`scripts/pilote_qrpoint.mjs`, lancé par `scripts/pilote_production.sh`).

## Tests
`tests/qr_point_comptes.test.js` (base, 21 tests), `tests/qr_point_ecrans.test.js` (écrans), et côté CRM
`tests/qrpoint_comptes.test.js` (mot de passe généré, message de transmission, rien de gardé dans le navigateur).
