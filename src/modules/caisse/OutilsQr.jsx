import React, { useMemo, useState } from 'react';
import { Icone } from '../../ui/composants.jsx';
import { TYPES_QR } from '../../noyau/qrContenus.js';

// Recherche, filtres, tri, favoris et campagnes de la liste « Mes QR codes » (QR Point, sprint 1, 2026-12-01).
// Affichés seulement là où on les demande (QR Point) : les écrans des clients Agence Elite ne changent pas.
// Favoris et campagnes n'apparaissent que si la base les connaît (migration 20261201000100) : avant, rien ne casse.

export const TRIS_QR = {
  recents: 'Plus récents',
  anciens: 'Plus anciens',
  nom: 'Nom (A → Z)',
  scans: 'Plus scannés',
  activite: 'Dernière activité',
};

const sansAccents = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Liste filtrée et triée (fonction pure, testée).
export function filtrerQr(codes, { texte = '', type = '', statut = '', favoris = false, campagne = '', tri = 'recents' } = {}, scans = {}) {
  const t = sansAccents(texte).trim();
  const liste = codes.filter((q) => {
    if (t && !sansAccents(`${q.nom} ${q.cible ?? ''} ${TYPES_QR[q.type]?.libelle ?? ''}`).includes(t)) return false;
    if (type && q.type !== type) return false;
    if (statut === 'actif' && !q.actif) return false;
    if (statut === 'pause' && q.actif) return false;
    if (favoris && !q.favori) return false;
    if (campagne === 'aucune' && q.campagne_id) return false;
    if (campagne && campagne !== 'aucune' && q.campagne_id !== campagne) return false;
    return true;
  });
  const total = (q) => Number(scans[q.id]?.total ?? 0);
  const dernier = (q) => scans[q.id]?.dernier_scan ?? scans[q.id]?.dernier ?? '';
  const comparer = {
    recents: (a, b) => String(b.cree_le).localeCompare(String(a.cree_le)),
    anciens: (a, b) => String(a.cree_le).localeCompare(String(b.cree_le)),
    nom: (a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }),
    scans: (a, b) => total(b) - total(a) || a.nom.localeCompare(b.nom, 'fr'),
    activite: (a, b) => String(dernier(b)).localeCompare(String(dernier(a))) || total(b) - total(a),
  }[tri] ?? (() => 0);
  // Favoris toujours en tête quand on ne filtre pas sur eux.
  return [...liste].sort((a, b) => (Number(Boolean(b.favori)) - Number(Boolean(a.favori))) || comparer(a, b));
}

export function useOutilsQr(codes, scans, campagnes = []) {
  const [choix, setChoix] = useState({ texte: '', type: '', statut: '', favoris: false, campagne: '', tri: 'recents' });
  const liste = useMemo(() => filtrerQr(codes, choix, scans), [codes, choix, scans]);
  const rangement = codes.some((q) => 'favori' in q);
  const maj = (k) => (e) => setChoix((c) => ({ ...c, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));
  const filtre = Boolean(choix.texte || choix.type || choix.statut || choix.favoris || choix.campagne);
  const types = [...new Set(codes.map((q) => q.type))];
  const barre = (
    <div className="outils-qr" role="search" aria-label="Chercher dans mes QR codes">
      <label className="outils-qr-recherche">
        <Icone nom="recherche" taille={16} />
        <input type="search" placeholder="Chercher un QR code…" value={choix.texte} onChange={maj('texte')} aria-label="Chercher un QR code" />
      </label>
      <select value={choix.type} onChange={maj('type')} aria-label="Sorte de QR code">
        <option value="">Toutes les sortes</option>
        {types.map((t) => <option key={t} value={t}>{TYPES_QR[t]?.libelle ?? t}</option>)}
      </select>
      <select value={choix.statut} onChange={maj('statut')} aria-label="État">
        <option value="">En marche et en pause</option>
        <option value="actif">En marche</option>
        <option value="pause">En pause</option>
      </select>
      {rangement && campagnes.length > 0 && (
        <select value={choix.campagne} onChange={maj('campagne')} aria-label="Campagne">
          <option value="">Toutes les campagnes</option>
          {campagnes.filter((c) => !c.archivee).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
          <option value="aucune">Sans campagne</option>
        </select>
      )}
      <select value={choix.tri} onChange={maj('tri')} aria-label="Trier">
        {Object.entries(TRIS_QR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      {rangement && (
        <label className="outils-qr-favoris">
          <input type="checkbox" checked={choix.favoris} onChange={maj('favoris')} /> Favoris seulement
        </label>
      )}
      <span className="outils-qr-total" aria-live="polite">{filtre ? `${liste.length} sur ${codes.length}` : `${codes.length} QR code(s)`}</span>
      {filtre && <button type="button" className="lien" onClick={() => setChoix((c) => ({ ...c, texte: '', type: '', statut: '', favoris: false, campagne: '' }))}>Tout afficher</button>}
    </div>
  );
  return { liste, barre, rangement, filtre };
}

// Étoile « favori » et choix de la campagne sur une tuile.
export function RangementQr({ qr, campagnes = [], onRanger }) {
  return (
    <div className="rangement-qr">
      <button type="button" className={`rangement-qr-favori ${qr.favori ? 'actif' : ''}`} aria-pressed={Boolean(qr.favori)}
        aria-label={qr.favori ? `Retirer ${qr.nom} des favoris` : `Mettre ${qr.nom} en favori`} title={qr.favori ? 'Retirer des favoris' : 'Mettre en favori'}
        onClick={() => onRanger({ p_qr_code_id: qr.id, p_favori: !qr.favori })}>
        {qr.favori ? '★' : '☆'}
      </button>
      {campagnes.length > 0 && (
        <select value={qr.campagne_id ?? ''} aria-label={`Campagne de ${qr.nom}`}
          onChange={(e) => onRanger({ p_qr_code_id: qr.id, p_campagne_id: e.target.value || null, p_changer_campagne: true })}>
          <option value="">Sans campagne</option>
          {campagnes.filter((c) => !c.archivee || c.id === qr.campagne_id).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
      )}
    </div>
  );
}

// Petite gestion des campagnes (comprise dans l'offre QR Point) : liste, nouvelle campagne, archiver.
export function Campagnes({ campagnes, codes, scans, permise, onEnregistrer, onPremium }) {
  const [nom, setNom] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const stats = (id) => {
    const qrs = codes.filter((q) => q.campagne_id === id);
    return { qrs: qrs.length, scans: qrs.reduce((s, q) => s + Number(scans[q.id]?.total ?? 0), 0) };
  };
  return (
    <details className="campagnes-qr" open={ouvert} onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary><Icone nom="dossier" taille={16} /> Campagnes {campagnes.length > 0 && <span className="campagnes-qr-nb">{campagnes.filter((c) => !c.archivee).length}</span>}
        {!permise && <span className="campagnes-qr-premium">À activer</span>}
      </summary>
      {!permise ? (
        <p className="texte-doux">Rangez vos QR codes par campagne (Noël, flyers, tables…) et comparez leurs scans. Les campagnes sont comprises dans l’offre QR Point.
          {' '}<button type="button" className="lien" onClick={onPremium}>Voir mon offre</button></p>
      ) : (
        <>
          {campagnes.length > 0 && (
            <ul className="campagnes-qr-liste">
              {campagnes.map((c) => {
                const s = stats(c.id);
                return (
                  <li key={c.id} className={c.archivee ? 'archivee' : ''}>
                    <span className="campagnes-qr-pastille" style={{ background: c.couleur || '#5a17d0' }} />
                    <strong>{c.nom}</strong>
                    <small>{s.qrs} QR · {s.scans} scan(s)</small>
                    <button type="button" className="lien" onClick={() => onEnregistrer({ id: c.id, nom: c.nom, couleur: c.couleur, description: c.description, archivee: !c.archivee })}>
                      {c.archivee ? 'Remettre' : 'Archiver'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form className="campagnes-qr-ajout" onSubmit={(e) => { e.preventDefault(); if (nom.trim()) onEnregistrer({ nom: nom.trim() }).then(() => setNom('')).catch(() => {}); }}>
            <input value={nom} maxLength={60} placeholder="Nouvelle campagne (ex. Noël)" onChange={(e) => setNom(e.target.value)} aria-label="Nom de la nouvelle campagne" />
            <button type="submit" className="bouton" disabled={!nom.trim()}>Ajouter</button>
          </form>
        </>
      )}
    </details>
  );
}
