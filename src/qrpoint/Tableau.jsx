import React from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { formatDateHeure } from '../noyau/format.js';
import { TYPES_QR } from '../noyau/qr.js';
import { Bouton, Erreur, GraphiqueBarres, Squelette, StatCard } from '../ui/composants.jsx';

// Accueil de QR Point : les scans (jour, semaine, mois), l'heure la plus chargée, les appareils, les QR codes les plus
// scannés et les derniers avis. Quand rien n'existe encore : trois étapes pour démarrer.
const APPAREILS = [['mobile', 'Téléphone'], ['tablette', 'Tablette'], ['ordinateur', 'Ordinateur']];

export default function Tableau({ naviguer }) {
  const { api, etablissement } = useEspace();
  const etab = etablissement.id;
  const { donnees, chargement, erreur } = useDonnees(async () => {
    const [codes, stats, avis, pages] = await Promise.all([
      api.lire('qr_codes', { eq: { etablissement_id: etab }, ordre: ['cree_le'] }),
      api.rpc('statistiques_qr', { p_etablissement_id: etab }),
      api.lire('suggestions_clients', { eq: { etablissement_id: etab }, ordre: ['cree_le', 'desc'], limite: 300 }).catch(() => []),
      api.lire('pages_qr', { eq: { etablissement_id: etab }, colonnes: ['qr_code_id', 'active'] }).catch(() => []),
    ]);
    return { codes, stats, avis, pages };
  }, [etab]);
  if (chargement && !donnees) return <Squelette lignes={8} />;
  if (erreur) return <Erreur message={erreur} />;
  const { codes, stats, avis, pages } = donnees;
  const actifs = codes.filter((q) => q.actif);
  const pagesAllumees = pages.filter((p) => p.active).length;
  const moyenne = avis.length ? avis.reduce((s, a) => s + a.note, 0) / avis.length : null;
  const nonLus = avis.filter((a) => !a.lue).length;
  const max = Math.max(0, ...stats.heures.map((h) => h.scans));
  const pic = max > 0 ? stats.heures.find((h) => h.scans === max).heure : null;
  const a = stats.appareils ?? {};
  const totalAppareils = APPAREILS.reduce((n, [k]) => n + (a[k] ?? 0), 0) + (a.inconnu ?? 0);
  const top = stats.codes.filter((c) => c.genre === 'qr' && c.type !== 'wifi').sort((x, y) => y.trente_jours - x.trente_jours).slice(0, 5);

  if (!codes.length) {
    return (
      <div className="qp-demarrage">
        <div className="qp-carte qp-bienvenue">
          <h2>Bienvenue sur QR Point</h2>
          <p>Trois petites étapes et vos clients peuvent scanner.</p>
          <ol className="qp-etapes">
            <li><strong>Créez votre premier QR code</strong><span>Site, réseaux sociaux, WhatsApp, Wi-Fi, tarifs, avis…</span></li>
            <li><strong>Allumez sa page mobile</strong><span>Une belle page avec vos boutons, vos tarifs ou votre menu, et vos réseaux.</span></li>
            <li><strong>Imprimez-le</strong><span>Posez-le à l’accueil, au comptoir, sur la vitrine ou sur vos flyers.</span></li>
          </ol>
          <Bouton variante="principal" icone="plus" onClick={() => naviguer('qr-codes?nouveau=1')}>Créer mon premier QR code</Bouton>
        </div>
      </div>
    );
  }

  return (
    <div className="qp-tableau">
      <div className="grille-stats">
        <StatCard libelle="Scans aujourd’hui" valeur={stats.aujourdhui} icone="qr" />
        <StatCard libelle="Scans sur 7 jours" valeur={stats.sept_jours} icone="graphique" />
        <StatCard libelle="Scans sur 30 jours" valeur={stats.trente_jours} icone="calendrier" />
        <StatCard libelle="Note des clients" valeur={moyenne == null ? '—' : `${moyenne.toFixed(1).replace('.', ',')} / 5`}
          detail={avis.length ? `${avis.length} avis${nonLus ? ` · ${nonLus} pas lus` : ''}` : 'Pas encore d’avis'} icone="etoile"
          onClick={() => naviguer('avis-clients')} />
      </div>

      <div className="qp-deux">
        <section className="qp-carte">
          <h2>Scans des 30 derniers jours</h2>
          <GraphiqueBarres libelle="Scans par jour" vide="Aucun scan sur les 30 derniers jours"
            donnees={stats.jours.map((j) => ({ libelle: String(Number(j.jour.slice(8, 10))), valeur: j.scans, titre: `${j.jour.slice(8, 10)}/${j.jour.slice(5, 7)} : ${j.scans} scan(s)` }))} />
        </section>
        <section className="qp-carte">
          <h2>À quelle heure on scanne</h2>
          <GraphiqueBarres libelle="Scans par heure" hauteur={150} vide="Pas encore assez de scans"
            donnees={stats.heures.map((h) => ({ libelle: h.heure % 3 === 0 ? `${h.heure}h` : '', valeur: h.scans, titre: `${h.heure} h – ${h.heure + 1} h : ${h.scans} scan(s)` }))} />
          <p className="texte-doux">{pic == null ? 'Pas encore assez de scans.' : `Le plus de scans entre ${pic} h et ${pic + 1} h : vos informations doivent être à jour avant.`}</p>
        </section>
      </div>

      <div className="qp-trois">
        <section className="qp-carte">
          <h2>Sur quel appareil</h2>
          <div className="qp-barres">
            {APPAREILS.map(([k, libelle]) => {
              const part = totalAppareils ? (a[k] ?? 0) / totalAppareils : 0;
              return (
                <div key={k} className="qp-barre">
                  <span>{libelle}</span>
                  <span className="qp-barre-fond"><span style={{ width: `${Math.round(part * 100)}%` }} /></span>
                  <strong>{totalAppareils ? `${Math.round(part * 100)} %` : '—'}</strong>
                </div>
              );
            })}
          </div>
        </section>
        <section className="qp-carte">
          <h2>QR codes les plus scannés <small>30 jours</small></h2>
          {top.length ? (
            <ol className="qp-top">
              {top.map((c) => (
                <li key={c.id}>
                  <button type="button" className="lien" onClick={() => naviguer(`statistiques?qr=${c.id}`)}>{c.nom}</button>
                  <small>{TYPES_QR[c.type]?.libelle ?? c.type}</small>
                  <strong>{c.trente_jours}</strong>
                </li>
              ))}
            </ol>
          ) : <p className="texte-doux">Pas encore de scans.</p>}
        </section>
        <section className="qp-carte">
          <h2>En bref</h2>
          <ul className="qp-bref">
            <li><strong>{actifs.length}</strong> QR code(s) en marche</li>
            <li><strong>{pagesAllumees}</strong> page(s) mobile(s) allumée(s)</li>
            <li><strong>{stats.codes.reduce((n, c) => n + (c.total ?? 0), 0)}</strong> scans depuis le début</li>
          </ul>
          <div className="qp-actions">
            <Bouton variante="principal" icone="plus" onClick={() => naviguer('qr-codes')}>Nouveau QR code</Bouton>
            <Bouton icone="telephone" onClick={() => naviguer('pages-mobiles')}>Pages mobiles</Bouton>
          </div>
        </section>
      </div>

      <section className="qp-carte">
        <h2>Derniers avis <button type="button" className="lien" onClick={() => naviguer('avis-clients')}>Tout voir</button></h2>
        {avis.length ? (
          <ul className="qp-avis">
            {avis.slice(0, 4).map((x) => (
              <li key={x.id}>
                <span className={`qp-note n${x.note}`}>{x.note} ★</span>
                <span><strong>{x.message || 'Sans commentaire'}</strong><small>{(x.sujets ?? []).join(' · ')}{x.sujets?.length ? ' · ' : ''}{formatDateHeure(x.cree_le)}</small></span>
              </li>
            ))}
          </ul>
        ) : <p className="texte-doux">Pas encore d’avis. Partagez le lien des avis depuis la page « Avis des clients ».</p>}
      </section>
    </div>
  );
}
