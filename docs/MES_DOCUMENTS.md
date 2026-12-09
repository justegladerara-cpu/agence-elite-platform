# Mes documents (2026-12-09)

Écran **Mes documents** (`#/mes-documents`, menu « Pilotage ») : les documents qu'Agence Elite remet à un client
(factures, reçus, devis, contrats, bilans…), rangés par établissement.

| Qui | Ce qu'il peut faire |
|---|---|
| Super admin Agence Elite (`plateforme_admins.role = 'super_admin'`), connecté sur l'établissement (session support ou membre) | ajouter, modifier, remplacer le fichier, retirer |
| Patron (dirigeant du client) et gérant de l'établissement | voir la liste, ouvrir, télécharger |
| Caissières, employés, autres rôles, solutions QR Point | rien (écran absent du menu, base refuse) |

## Technique
- Migration `20261209150000_mes_documents.sql` : table `documents_client` (lecture RLS par `documents_client_lisibles`,
  aucune écriture directe), fonctions `ajouter_document_client`, `modifier_document_client`, `supprimer_document_client`
  (super admin seulement), coffre privé Supabase Storage `documents-clients` (20 Mo par fichier, PDF / JPG / PNG).
- Chemin d'un fichier : `<etablissement_id>/<32 caractères>.pdf`. Le premier dossier décide qui peut lire.
- L'écran envoie d'abord le fichier au coffre, puis crée la fiche ; en cas d'échec le fichier est retiré.
  Ouverture et téléchargement par **lien signé de 5 minutes** (`api.stockage.lienSigne`).
- Mode démo / local : pas de coffre, l'écran l'annonce (« seulement dans la version en ligne »).
- Aucun document chargé d'avance, aucune synchronisation avec le CRM. Aucun fichier client dans ce dépôt (public).
- Tests : `tests/mes_documents.test.js`.
