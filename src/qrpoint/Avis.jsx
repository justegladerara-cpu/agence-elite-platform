import React, { useState } from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { formatDateHeure } from '../noyau/format.js';
import { ImageQr, telechargerPng, telechargerSvg } from '../modules/caisse/qrOutils.jsx';
import { Bouton, Champ, EmptyState, Erreur, Squelette, StatCard } from '../ui/composants.jsx';

// Avis des clients (table suggestions_clients) : la page #/avis/<jeton d'un QR code> reçoit une note de 1 à 5, des
// sujets et un mot, sans nom ni numéro. Ici : la note moyenne, les sujets qui reviennent, la liste, et le lien à partager.
const origine = () => `${window.location.origin}${window.location.pathname}`;

export default function Avis({ naviguer }) {
  const { api, etablissement, peut, notifier } = useEspace();
  const etab = etablissement.id;
  const [filtre, setFiltre] = useState('nouveaux');
  const [lues, setLues] = useState({});
  const [choix, setChoix] = useState('');
  const { donnees, chargement, erreur } = useDonnees(async () => {
    const [codes, avis] = await Promise.all([
      api.lire('qr_codes', { eq: { etablissement_id: etab }, ordre: ['cree_le'] }),
      api.lire('suggestions_clients', { eq: { etablissement_id: etab }, ordre: ['cree_le', 'desc'], limite: 500 }).catch(() => []),
    ]);
    return { codes: codes.filter((q) => q.actif && q.type !== 'wifi'), avis };
  }, [etab]);
  if (chargement && !donnees) return <Squelette lignes={6} />;
  if (erreur) return <Erreur message={erreur} />;
  const { codes } = donnees;
  const avis = donnees.avis.map((x) => ({ ...x, lue: x.lue || lues[x.id] }));
  const qr = codes.find((q) => q.id === choix) ?? codes[0] ?? null;
  const lienAvis = qr ? `${origine()}#/avis/${qr.jeton}` : null;
  const nomQr = qr ? `Avis ${qr.nom}` : '';
  const visibles = avis.filter((x) => filtre === 'tous' || (filtre === 'nouveaux' ? !x.lue : x.note <= 2));
  const moyenne = avis.length ? avis.reduce((s, x) => s + x.note, 0) / avis.length : null;
  const nonLus = avis.filter((x) => !x.lue).length;
  const sujets = {};
  avis.forEach((x) => (x.sujets ?? []).forEach((s) => { sujets[s] = (sujets[s] ?? 0) + 1; }));
  const sujetsTries = Object.entries(sujets).sort((x, y) => y[1] - x[1]).slice(0, 6);
  const parNote = [5, 4, 3, 2, 1].map((n) => [n, avis.filter((x) => x.note === n).length]);
  const nomsQr = Object.fromEntries(donnees.codes.map((q) => [q.id, q.nom]));
  const marquer = async (x) => {
    setLues((l) => ({ ...l, [x.id]: true }));
    await api.rpc('marquer_suggestion_lue', { p_suggestion_id: x.id }).catch((err) => notifier(err.message, 'erreur'));
  };
  const copier = async (texte) => {
    try {
      await navigator.clipboard.writeText(texte);
      notifier('Lien copié');
    } catch {
      notifier(texte);
    }
  };

  return (
    <div className="qp-avis-page">
      <div className="grille-stats">
        <StatCard libelle="Note moyenne" valeur={moyenne == null ? '—' : `${moyenne.toFixed(1).replace('.', ',')} / 5`} icone="etoile" />
        <StatCard libelle="Nombre d’avis" valeur={avis.length} icone="message" />
        <StatCard libelle="Pas encore lus" valeur={nonLus} icone="cloche" />
        <StatCard libelle="Mauvaises notes (1 ou 2)" valeur={avis.filter((x) => x.note <= 2).length} icone="alerte" />
      </div>

      <div className="qp-deux">
        <section className="qp-carte">
          <h2>Lien pour recevoir des avis</h2>
          {qr ? (
            <div className="qp-lien-avis">
              <div className="qp-qr-blanc"><ImageQr texte={lienAvis} libelle={nomQr} /></div>
              <div className="formulaire">
                {codes.length > 1 && (
                  <Champ libelle="Avis rattachés au QR code">
                    <select value={qr.id} onChange={(e) => setChoix(e.target.value)}>
                      {codes.map((q) => <option key={q.id} value={q.id}>{q.nom}</option>)}
                    </select>
                  </Champ>
                )}
                <p className="texte-doux">Le client scanne ou ouvre ce lien, touche un visage, choisit des sujets et peut écrire un mot.</p>
                <code className="qp-lien">{lienAvis}</code>
                <div className="qp-actions">
                  <Bouton icone="lien" onClick={() => copier(lienAvis)}>Copier le lien</Bouton>
                  <Bouton icone="telecharger" onClick={() => telechargerPng(lienAvis, nomQr, { taille: 1024 })}>QR code PNG</Bouton>
                  <Bouton onClick={() => telechargerSvg(lienAvis, nomQr)}>SVG</Bouton>
                </div>
                <small className="texte-doux">Astuce : ajoutez un bouton « Donner mon avis » sur votre page mobile avec ce lien.</small>
              </div>
            </div>
          ) : (
            <EmptyState icone="qr" titre="Créez d’abord un QR code" texte="Les avis sont rattachés à un de vos QR codes."
              action={<Bouton variante="principal" onClick={() => naviguer('qr-codes')}>Créer un QR code</Bouton>} />
          )}
        </section>
        <section className="qp-carte">
          <h2>Ce que disent les clients</h2>
          <div className="qp-barres">
            {parNote.map(([n, nb]) => (
              <div key={n} className="qp-barre">
                <span>{n} ★</span>
                <span className="qp-barre-fond"><span className={`n${n}`} style={{ width: `${avis.length ? Math.round((nb / avis.length) * 100) : 0}%` }} /></span>
                <strong>{nb}</strong>
              </div>
            ))}
          </div>
          {sujetsTries.length > 0 && (
            <>
              <h3>Les sujets qui reviennent</h3>
              <div className="qp-puces">
                {sujetsTries.map(([s, nb]) => <span key={s} className="qp-puce">{s} <strong>{nb}</strong></span>)}
              </div>
            </>
          )}
        </section>
      </div>

      <section className="qp-carte">
        <h2>
          Les avis
          <span className="qp-segments" role="group" aria-label="Filtre">
            {[['nouveaux', 'Pas lus'], ['mauvais', 'Mauvais'], ['tous', 'Tous']].map(([v, l]) => (
              <button key={v} type="button" className={filtre === v ? 'actif' : ''} aria-pressed={filtre === v} onClick={() => setFiltre(v)}>{l}</button>
            ))}
          </span>
        </h2>
        {visibles.length ? (
          <ul className="qp-avis">
            {visibles.map((x) => (
              <li key={x.id} className={x.lue ? 'lue' : ''}>
                <span className={`qp-note n${x.note}`}>{x.note} ★</span>
                <span>
                  <strong>{x.message || 'Sans commentaire'}</strong>
                  <small>{(x.sujets ?? []).join(' · ')}{x.sujets?.length ? ' · ' : ''}{formatDateHeure(x.cree_le)}{x.qr_code_id && nomsQr[x.qr_code_id] ? ` · ${nomsQr[x.qr_code_id]}` : ''}</small>
                </span>
                {!x.lue && (peut('cloture.cloturer') || (etablissement?.solution_id === 'qrpoint' && peut('caisse.menu_qr'))) && <button type="button" className="lien" onClick={() => marquer(x)}>Marquer lu</button>}
              </li>
            ))}
          </ul>
        ) : <p className="texte-doux">Rien ici pour le moment.</p>}
      </section>
    </div>
  );
}
