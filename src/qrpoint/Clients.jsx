import React, { useMemo, useState } from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { formatDate } from '../noyau/format.js';
import { lienWhatsapp } from '../noyau/qrContenus.js';
import { exporterCsv } from '../ui/communs.jsx';
import { Bouton, Champ, EmptyState, Erreur, Section, Squelette, StatCard } from '../ui/composants.jsx';

// Mes clients (QR Point, sprint 6) : les inscriptions des pages mobiles regroupées par personne (même numéro, ou
// même e-mail), avec recherche, filtres (anniversaire ce mois-ci, nouveaux) et un message WhatsApp tout prêt.
// Rien n'est envoyé automatiquement : le gérant touche « WhatsApp » pour chaque client, depuis son téléphone.
// Lecture seule de inscriptions_qr : aucune mise à jour de la base.

const sansAccents = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function regrouperContacts(inscrits = []) {
  const groupes = new Map();
  for (const i of [...inscrits].sort((a, b) => String(a.cree_le).localeCompare(String(b.cree_le)))) {
    const cle = i.telephone ? `t:${i.telephone}` : i.email ? `e:${String(i.email).toLowerCase()}` : `i:${i.id}`;
    const g = groupes.get(cle) ?? { cle, nom: '', telephone: null, email: null, anniversaire: null, inscriptions: 0, premiere: i.cree_le, derniere: i.cree_le, qr: new Set(), messages: [] };
    g.nom = i.nom || g.nom;
    g.telephone = i.telephone || g.telephone;
    g.email = i.email || g.email;
    g.anniversaire = i.anniversaire || g.anniversaire;
    g.inscriptions += 1;
    g.derniere = i.cree_le;
    if (i.qr_code_id) g.qr.add(i.qr_code_id);
    if (i.message) g.messages.push(i.message);
    groupes.set(cle, g);
  }
  return [...groupes.values()].map((g) => ({ ...g, qr: [...g.qr] })).sort((a, b) => String(b.derniere).localeCompare(String(a.derniere)));
}

export function filtrerContacts(contacts, { texte = '', qr = '', filtre = '' } = {}, aujourdhui = new Date()) {
  const t = sansAccents(texte).trim();
  const mois = String(aujourdhui.getMonth() + 1).padStart(2, '0');
  const limite = new Date(aujourdhui.getTime() - 30 * 86400000).toISOString();
  return contacts.filter((c) => {
    if (t && !sansAccents(`${c.nom} ${c.telephone ?? ''} ${c.email ?? ''}`).includes(t)) return false;
    if (qr && !c.qr.includes(qr)) return false;
    if (filtre === 'anniversaire' && String(c.anniversaire ?? '').slice(5, 7) !== mois) return false;
    if (filtre === 'nouveaux' && String(c.premiere) < limite) return false;
    if (filtre === 'fideles' && c.inscriptions < 2) return false;
    return true;
  });
}

export const messagePour = (modele, contact) => String(modele ?? '').replace(/\{nom\}/g, (contact.nom || '').split(' ')[0] || '');

export default function Clients() {
  const { api, etablissement } = useEspace();
  const etab = etablissement.id;
  const { donnees, erreur } = useDonnees(async () => {
    const [inscrits, codes] = await Promise.all([
      api.lire('inscriptions_qr', { eq: { etablissement_id: etab }, ordre: ['cree_le', 'desc'], limite: 5000 }),
      api.lire('qr_codes', { eq: { etablissement_id: etab }, ordre: ['nom'] }),
    ]);
    return { contacts: regrouperContacts(inscrits ?? []), codes: codes ?? [] };
  }, [etab]);
  const [choix, setChoix] = useState({ texte: '', qr: '', filtre: '' });
  const [modele, setModele] = useState('Bonjour {nom} ! ');
  const liste = useMemo(() => (donnees ? filtrerContacts(donnees.contacts, choix) : []), [donnees, choix]);
  if (erreur) return <Erreur message={erreur} />;
  if (!donnees) return <Squelette lignes={6} />;
  const noms = Object.fromEntries(donnees.codes.map((q) => [q.id, q.nom]));
  const { contacts } = donnees;
  const maj = (k) => (e) => setChoix({ ...choix, [k]: e.target.value });
  const mois = String(new Date().getMonth() + 1).padStart(2, '0');
  const exporter = () => exporterCsv(`mes-clients-${new Date().toISOString().slice(0, 10)}.csv`, [
    { libelle: 'Nom', valeur: (c) => c.nom },
    { libelle: 'Téléphone', valeur: (c) => (c.telephone ? `+${c.telephone}` : '') },
    { libelle: 'E-mail', valeur: (c) => c.email ?? '' },
    { libelle: 'Anniversaire', valeur: (c) => c.anniversaire ?? '' },
    { libelle: 'Inscriptions', valeur: (c) => c.inscriptions },
    { libelle: 'Première fois', valeur: (c) => String(c.premiere ?? '').slice(0, 10) },
    { libelle: 'Dernière fois', valeur: (c) => String(c.derniere ?? '').slice(0, 10) },
    { libelle: 'QR codes', valeur: (c) => c.qr.map((id) => noms[id] ?? '').filter(Boolean).join(', ') },
    { libelle: 'Mots laissés', valeur: (c) => c.messages.join(' | ') },
  ], liste);
  if (!contacts.length) {
    return (
      <Section titre="Mes clients">
        <EmptyState icone="clients" titre="Personne pour l’instant" texte="Ajoutez le bloc « Inscription des clients » à la page mobile d’un QR code, puis allumez la page." />
      </Section>
    );
  }
  return (
    <div className="qp-clients">
      <div className="grille-stats">
        <StatCard libelle="Clients" valeur={contacts.length} icone="clients" />
        <StatCard libelle="Nouveaux (30 jours)" valeur={filtrerContacts(contacts, { filtre: 'nouveaux' }).length} icone="plus" />
        <StatCard libelle="Revenus plusieurs fois" valeur={filtrerContacts(contacts, { filtre: 'fideles' }).length} icone="repeter" />
        <StatCard libelle="Anniversaire ce mois-ci" valeur={contacts.filter((c) => String(c.anniversaire ?? '').slice(5, 7) === mois).length} icone="calendrier" />
      </div>
      <Section titre="Mes clients" sousTitre="Une ligne par personne, même si elle s’est inscrite plusieurs fois."
        action={<Bouton icone="telecharger" onClick={exporter}>Télécharger (Excel)</Bouton>}>
        <div className="outils-qr" role="search" aria-label="Chercher un client">
          <label className="outils-qr-recherche"><input type="search" placeholder="Nom, numéro ou e-mail…" aria-label="Chercher un client" value={choix.texte} onChange={maj('texte')} /></label>
          <select aria-label="QR code" value={choix.qr} onChange={maj('qr')}>
            <option value="">Tous les QR codes</option>
            {donnees.codes.filter((q) => contacts.some((c) => c.qr.includes(q.id))).map((q) => <option key={q.id} value={q.id}>{q.nom}</option>)}
          </select>
          <select aria-label="Filtre" value={choix.filtre} onChange={maj('filtre')}>
            <option value="">Tout le monde</option>
            <option value="nouveaux">Nouveaux (30 jours)</option>
            <option value="fideles">Revenus plusieurs fois</option>
            <option value="anniversaire">Anniversaire ce mois-ci</option>
          </select>
          <span className="outils-qr-total" aria-live="polite">{liste.length} sur {contacts.length}</span>
        </div>
        <Champ libelle="Message WhatsApp tout prêt" aide="{nom} est remplacé par le prénom du client. Vous envoyez vous-même, client par client, depuis votre téléphone.">
          <textarea rows={2} maxLength={500} value={modele} onChange={(e) => setModele(e.target.value)} />
        </Champ>
        <div className="tableau-conteneur">
          <table className="tableau" aria-label="Mes clients">
            <thead><tr><th>Nom</th><th>Numéro</th><th>Anniversaire</th><th>Venu</th><th>Dernière fois</th><th /></tr></thead>
            <tbody>
              {liste.map((c) => (
                <tr key={c.cle}>
                  <td><strong>{c.nom}</strong>{c.email && <small className="bloc texte-doux">{c.email}</small>}{c.messages.length > 0 && <small className="bloc texte-doux">« {c.messages.at(-1)} »</small>}</td>
                  <td>{c.telephone ? `+${c.telephone}` : '—'}</td>
                  <td>{c.anniversaire ? formatDate(c.anniversaire) : '—'}</td>
                  <td>{c.inscriptions} fois</td>
                  <td>{formatDate(String(c.derniere).slice(0, 10))}</td>
                  <td>{c.telephone && <a className="bouton secondaire" href={lienWhatsapp(c.telephone, messagePour(modele, c))} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
