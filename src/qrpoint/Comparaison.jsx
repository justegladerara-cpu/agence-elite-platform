import React, { useEffect, useState } from 'react';
import { useEspace } from '../noyau/espace.jsx';
import { Section } from '../ui/composants.jsx';
import { evolution } from './Statistiques.jsx';

// Comparer mes établissements (QR Point, sprint 8) : quand un compte a plusieurs établissements, les mêmes chiffres
// côte à côte sur la même période. Aucune nouvelle fonction en base : on appelle qrpoint_statistiques pour chacun
// (la base vérifie le droit et les limites de l'offre de chaque établissement).

export function lignesComparaison(resultats = []) {
  const lignes = resultats.map(({ etablissement, stats, erreur }) => {
    if (erreur || !stats) return { id: etablissement.id, nom: etablissement.nom, erreur: true };
    const jours = stats.periode?.jours || 0;
    const meilleur = (stats.codes ?? [])[0] ?? null;
    return {
      id: etablissement.id,
      nom: etablissement.nom,
      scans: Number(stats.total) || 0,
      uniques: Number(stats.uniques) || 0,
      moyenne: jours ? (Number(stats.total) || 0) / jours : 0,
      evolution: evolution(stats.total, stats.precedent?.total),
      meilleur: meilleur ? `${meilleur.nom} (${meilleur.scans})` : '—',
      limitee: Boolean(stats.periode?.limitee),
    };
  });
  const total = lignes.reduce((n, l) => n + (l.scans ?? 0), 0);
  return lignes
    .map((l) => ({ ...l, part: l.erreur || !total ? null : Math.round((l.scans / total) * 100) }))
    .sort((a, b) => (b.scans ?? -1) - (a.scans ?? -1));
}

export default function Comparaison({ filtres }) {
  const { api, etablissements = [], etablissement } = useEspace();
  const [resultats, setResultats] = useState(null);
  const plusieurs = etablissements.length > 1;
  // Le filtre « QR code » ou « campagne » ne vaut que pour l'établissement ouvert : on ne garde que la période.
  const cle = JSON.stringify({ jours: filtres?.jours, debut: filtres?.debut, fin: filtres?.fin });

  useEffect(() => {
    if (!plusieurs) return undefined;
    let fini = false;
    const p = JSON.parse(cle);
    Promise.all(etablissements.map((e) => api.rpc('qrpoint_statistiques', { p_etablissement_id: e.id, p })
      .then((stats) => ({ etablissement: e, stats }), () => ({ etablissement: e, erreur: true }))))
      .then((r) => { if (!fini) setResultats(r); });
    return () => { fini = true; };
  }, [api, cle, plusieurs, etablissements]);

  if (!plusieurs) return null;
  const lignes = resultats ? lignesComparaison(resultats) : null;
  return (
    <Section className="qp-comparaison" titre="Comparer mes établissements" sousTitre="Les mêmes chiffres, sur la même période, pour chacun de vos établissements.">
      {!lignes ? <p className="texte-doux">Calcul en cours…</p> : (
        <div className="tableau-conteneur">
          <table className="tableau" aria-label="Comparaison des établissements">
            <thead><tr><th>Établissement</th><th>Scans</th><th>Part</th><th>Visiteurs différents</th><th>Par jour</th><th>Évolution</th><th>QR le plus scanné</th></tr></thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id} className={l.id === etablissement.id ? 'qp-comparaison-ouvert' : ''}>
                  <td><strong>{l.nom}</strong>{l.id === etablissement.id && <small className="texte-doux"> (ouvert)</small>}</td>
                  {l.erreur ? <td colSpan={6} className="texte-doux">Chiffres pas disponibles pour cet établissement.</td> : (
                    <>
                      <td><strong>{l.scans}</strong></td>
                      <td>{l.part === null ? '—' : `${l.part} %`}</td>
                      <td>{l.uniques}</td>
                      <td>{l.moyenne.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</td>
                      <td className={l.evolution.ton === 'bon' ? 'texte-bon' : l.evolution.ton === 'attention' ? 'texte-attention' : ''}>{l.evolution.texte}</td>
                      <td>{l.meilleur}{l.limitee && <small className="texte-doux"> · 30 jours au plus (Free)</small>}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
