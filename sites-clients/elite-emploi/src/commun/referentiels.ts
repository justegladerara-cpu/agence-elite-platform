// Référentiels partagés par le site et le serveur. Ajouter un pays, une devise ou un métier ici suffit.

export const PAYS: { code: string; nom: string; devise: string }[] = [
  { code: 'CG', nom: 'Congo', devise: 'XAF' },
  { code: 'CD', nom: 'RD Congo', devise: 'CDF' },
  { code: 'GA', nom: 'Gabon', devise: 'XAF' },
  { code: 'CM', nom: 'Cameroun', devise: 'XAF' },
  { code: 'TD', nom: 'Tchad', devise: 'XAF' },
  { code: 'CF', nom: 'Centrafrique', devise: 'XAF' },
  { code: 'GQ', nom: 'Guinée équatoriale', devise: 'XAF' },
  { code: 'AO', nom: 'Angola', devise: 'AOA' },
  { code: 'CI', nom: "Côte d'Ivoire", devise: 'XOF' },
  { code: 'SN', nom: 'Sénégal', devise: 'XOF' },
  { code: 'BJ', nom: 'Bénin', devise: 'XOF' },
  { code: 'TG', nom: 'Togo', devise: 'XOF' },
  { code: 'BF', nom: 'Burkina Faso', devise: 'XOF' },
  { code: 'ML', nom: 'Mali', devise: 'XOF' },
  { code: 'MA', nom: 'Maroc', devise: 'MAD' },
  { code: 'FR', nom: 'France', devise: 'EUR' },
  { code: 'BE', nom: 'Belgique', devise: 'EUR' },
  { code: 'CH', nom: 'Suisse', devise: 'CHF' },
  { code: 'CA', nom: 'Canada', devise: 'CAD' },
]

export const DEVISES: Record<string, { symbole: string; decimales: number }> = {
  XAF: { symbole: 'FCFA', decimales: 0 },
  XOF: { symbole: 'FCFA', decimales: 0 },
  CDF: { symbole: 'FC', decimales: 0 },
  AOA: { symbole: 'Kz', decimales: 0 },
  MAD: { symbole: 'MAD', decimales: 0 },
  EUR: { symbole: '€', decimales: 0 },
  CHF: { symbole: 'CHF', decimales: 0 },
  CAD: { symbole: '$ CA', decimales: 0 },
  USD: { symbole: '$', decimales: 0 },
}

export const CONTRATS: Record<string, string> = {
  cdi: 'CDI',
  cdd: 'CDD',
  stage: 'Stage',
  alternance: 'Alternance',
  interim: 'Intérim',
  freelance: 'Freelance',
  consultant: 'Consultant',
}

export const TELETRAVAIL: Record<string, string> = { non: 'Sur site', partiel: 'Hybride', total: 'Télétravail' }

export const METIERS = [
  'Administration et secrétariat',
  'Comptabilité et finance',
  'Commercial et vente',
  'Marketing et communication',
  'Informatique et digital',
  'Ressources humaines',
  'Logistique et transport',
  'Industrie et maintenance',
  'Pétrole, gaz et offshore',
  'BTP et construction',
  'Hygiène, sécurité, environnement',
  'Santé et social',
  'Hôtellerie et restauration',
  'Juridique',
  'Enseignement et formation',
  'Direction et management',
  'Autre',
]

export const NIVEAUX_ETUDES: Record<string, string> = {
  aucun: 'Sans diplôme exigé',
  bepc: 'BEPC / Brevet',
  bac: 'Bac',
  bac2: 'Bac +2',
  bac3: 'Bac +3 (Licence)',
  bac5: 'Bac +5 (Master)',
  doctorat: 'Doctorat',
}

export const DISPONIBILITES: Record<string, string> = {
  immediate: 'Immédiate',
  un_mois: 'Sous 1 mois',
  trois_mois: 'Sous 3 mois',
  en_poste: 'En poste, ouvert aux opportunités',
}

export const TAILLES_ENTREPRISE = ['1 à 10', '11 à 50', '51 à 200', '201 à 1000', 'Plus de 1000']

// Étapes du suivi des candidatures (pipeline).
export const ETAPES: { code: string; nom: string; candidat: string }[] = [
  { code: 'nouvelle', nom: 'Nouvelles', candidat: 'Envoyée' },
  { code: 'preselection', nom: 'Présélection', candidat: 'En cours d’étude' },
  { code: 'test', nom: 'Tests', candidat: 'Tests demandés' },
  { code: 'entretien', nom: 'Entretiens', candidat: 'Entretien' },
  { code: 'offre', nom: 'Proposition', candidat: 'Proposition en cours' },
  { code: 'embauche', nom: 'Embauchés', candidat: 'Retenue' },
  { code: 'refusee', nom: 'Non retenus', candidat: 'Non retenue' },
  { code: 'retiree', nom: 'Retirées', candidat: 'Retirée' },
]
export const ETAPES_ACTIVES = ['nouvelle', 'preselection', 'test', 'entretien', 'offre', 'embauche']

export const STATUTS_OFFRE: Record<string, string> = {
  brouillon: 'Brouillon',
  en_validation: 'En validation',
  publiee: 'Publiée',
  fermee: 'Fermée',
  refusee: 'Refusée',
  archivee: 'Archivée',
}

export const TYPES_QUESTION: Record<string, string> = {
  choix_unique: 'Choix unique',
  choix_multiple: 'Choix multiples',
  vrai_faux: 'Vrai ou faux',
  numerique: 'Réponse chiffrée (corrigée automatiquement, avec tolérance)',
  texte: 'Réponse rédigée (corrigée à la main)',
}

export const DIFFICULTES: Record<string, string> = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile', expert: 'Expert' }

export const RECOMMANDATIONS: Record<string, string> = {
  fort_oui: 'Fortement recommandé',
  oui: 'Recommandé',
  reserve: 'Avec réserves',
  non: 'Non recommandé',
}

export const CRITERES_ENTRETIEN = [
  'Compétences techniques',
  'Communication',
  'Motivation',
  'Adéquation au poste',
  'Savoir-être',
]

export function nomPays(code?: string | null) {
  return PAYS.find((p) => p.code === code)?.nom ?? code ?? ''
}

export function formatSalaire(min?: number | null, max?: number | null, devise?: string | null) {
  if (!min && !max) return ''
  const d = DEVISES[devise ?? 'XAF']?.symbole ?? devise ?? ''
  const f = (n: number) => new Intl.NumberFormat('fr-FR').format(n)
  if (min && max && min !== max) return `${f(min)} à ${f(max)} ${d}`
  return `${f((min || max) as number)} ${d}`
}

export function slugifier(t: string) {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

// ---------- Sourcing : demandes de recrutement, répertoire des entreprises, retours ----------
export const PRESTATIONS: Record<string, string> = {
  recrutement: 'Recrutement (CDI, CDD)',
  interim: 'Intérim, missions temporaires',
  mise_a_disposition: 'Mise à disposition de personnel',
  sourcing: 'Sourcing de profils',
  preselection: 'Présélection de candidats',
  evaluation: 'Évaluation de candidats',
}
export const URGENCES: Record<string, string> = { faible: 'Faible', normale: 'Normale', haute: 'Haute', critique: 'Critique' }
export const STATUTS_DEMANDE: Record<string, string> = {
  soumise: 'Soumise',
  analysee: 'Analysée, à valider',
  validee: 'Validée, recrutement lancé',
  en_cours: 'Sourcing en cours',
  presentee: 'Profils présentés',
  pourvue: 'Pourvue',
  suspendue: 'Suspendue',
  annulee: 'Annulée',
}
export const HONORAIRES_STATUTS: Record<string, string> = { non_defini: 'Non défini', devis: 'Devis envoyé', accepte: 'Accepté', facture: 'Facturé', paye: 'Payé' }
export const ETAPES_SOURCING: Record<string, string> = {
  recue: 'Reçue',
  etudiee: 'En étude',
  preselectionnee: 'Présélectionnée',
  presentee: 'Présentée au recruteur',
  entretien: 'Entretien',
  retenue: 'Retenue',
  non_retenue: 'Non retenue',
}
export const DECISIONS_RETOUR: Record<string, string> = {
  retenu: 'Profil retenu',
  entretien: 'Entretien demandé',
  informations: 'Informations demandées',
  refuse: 'Profil non retenu',
  recrute: 'Recruté',
  commentaire: 'Commentaire',
}
export const RELATIONS_ENTREPRISE: Record<string, string> = { aucune: 'Aucune', prospect: 'À prospecter', contactee: 'Contactée', cliente: 'Cliente', partenaire: 'Partenaire' }
