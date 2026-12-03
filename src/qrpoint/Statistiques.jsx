import React, { useMemo, useState } from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { formatDate } from '../noyau/format.js';
import { TYPES_QR } from '../noyau/qrContenus.js';
import { exporterCsv } from '../ui/communs.jsx';
import { Bouton, Champ, Erreur, GraphiqueBarres, Section, Squelette, StatCard } from '../ui/composants.jsx';
import { fonctionAbsente } from './vitrine/PagesInfo.jsx';

const Comparaison = React.lazy(() => import('./Comparaison.jsx'));

// Rapport imprimable (sprint 8) : le navigateur imprime la page ou l'enregistre en PDF. Pendant l'impression,
// le menu, les filtres et la liste des scans sont cachés et un en-tête (établissement, période) apparaît.
export function imprimerRapport(fenetre = window) {
  const corps = fenetre.document.body;
  corps.classList.add('qp-impression-rapport');
  const fin = () => { corps.classList.remove('qp-impression-rapport'); fenetre.removeEventListener('afterprint', fin); };
  fenetre.addEventListener('afterprint', fin);
  fenetre.print();
}

// Statistiques de QR Point (sprint 2, migration 20261201000200) : période au choix, visiteurs uniques, comparaison avec
// la période d'avant, jours, heures, jours de la semaine, appareils, meilleurs QR codes ; avec l'offre complète : pays, villes,
// sources, campagnes et historique des scans (export CSV). Tant que la base n'a pas la fonction, l'ancien écran
// (« repli ») s'affiche : rien ne casse.

export const PERIODES = [
  { id: '7', libelle: '7 jours', jours: 7 },
  { id: '30', libelle: '30 jours', jours: 30 },
  { id: '90', libelle: '3 mois', jours: 90, premium: true },
  { id: '365', libelle: '12 mois', jours: 366, premium: true },
  { id: 'perso', libelle: 'Autres dates' },
];

export const SOURCES = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', google: 'Google',
  direct: 'Scan direct', autre: 'Autre site', inconnue: 'Pas connue',
};

const JOURS_SEMAINE = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// Ce qu'on envoie à la base : les N derniers jours (comptés avec la date du lieu de l'établissement) ou des dates
// choisies. La base ramène tout aux limites de l'offre.
export function datesPeriode(id, perso = {}) {
  if (id === 'perso') return { debut: perso.debut || undefined, fin: perso.fin || undefined };
  const p = PERIODES.find((x) => x.id === id) ?? PERIODES[1];
  return { jours: p.jours };
}

// « +25 % » par rapport à la période d'avant (ou « nouveau » si rien avant).
export function evolution(total, precedent) {
  const t = Number(total) || 0;
  const a = Number(precedent) || 0;
  if (!a) return t ? { texte: 'nouveau par rapport à avant', ton: 'bon' } : { texte: 'pas de scan avant non plus', ton: '' };
  const p = Math.round(((t - a) / a) * 100);
  if (p === 0) return { texte: 'pareil qu’avant', ton: '' };
  return { texte: `${p > 0 ? '+' : ''}${p} % par rapport à avant`, ton: p > 0 ? 'bon' : 'attention' };
}

// Plus de 92 jours : un bâton par mois, sinon un par jour.
export function regrouperJours(jours = []) {
  if (jours.length <= 92) {
    return jours.map((j) => ({ libelle: String(Number(j.jour.slice(8, 10))), valeur: j.scans, titre: `${formatDate(j.jour)} : ${j.scans} scan(s)` }));
  }
  const mois = new Map();
  for (const j of jours) {
    const cle = j.jour.slice(0, 7);
    mois.set(cle, (mois.get(cle) ?? 0) + j.scans);
  }
  return [...mois].map(([cle, n]) => {
    const nom = `${MOIS[Number(cle.slice(5, 7)) - 1]} ${cle.slice(2, 4)}`;
    return { libelle: nom, valeur: n, titre: `${nom} : ${n} scan(s)` };
  });
}

let noms;
export function nomPays(code) {
  if (!code || code === '??') return 'Pas connu';
  try {
    noms ??= new Intl.DisplayNames(['fr'], { type: 'region' });
    return noms.of(code) ?? code;
  } catch {
    return code;
  }
}

export function drapeau(code) {
  if (!/^[A-Z]{2}$/.test(code ?? '')) return '🌍';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

const pourcent = (n, total) => (total ? `${Math.round((n / total) * 100)} %` : '—');

function Barres({ lignes, total, libelle }) {
  return (
    <ul className="qp-barres" aria-label={libelle}>
      {lignes.map((l) => (
        <li key={l.cle}>
          <span className="qp-barres-nom">{l.nom}</span>
          <span className="qp-barres-piste"><span style={{ width: total ? `${Math.max(2, (l.valeur / total) * 100)}%` : 0 }} /></span>
          <span className="qp-barres-val">{l.valeur} <small>{pourcent(l.valeur, total)}</small></span>
        </li>
      ))}
    </ul>
  );
}

function Historique({ etab, filtres }) {
  const { api } = useEspace();
  const [etat, setEtat] = useState({ ouvert: false, lignes: null, erreur: '', charge: false });
  const [vus, setVus] = useState(20);
  const charger = async (limite) => {
    const r = await api.rpc('qrpoint_historique_scans', { p_etablissement_id: etab, p: { ...filtres, limite } });
    return r?.scans ?? [];
  };
  const ouvrir = async () => {
    setEtat({ ouvert: true, lignes: null, erreur: '', charge: true });
    try {
      setEtat({ ouvert: true, lignes: await charger(200), erreur: '', charge: false });
    } catch (e) {
      setEtat({ ouvert: true, lignes: null, erreur: e.message, charge: false });
    }
  };
  const exporter = async () => {
    try {
      const lignes = await charger(5000);
      exporterCsv(`scans-qr-${new Date().toISOString().slice(0, 10)}.csv`, [
        { libelle: 'Date et heure', valeur: (l) => l.moment },
        { libelle: 'QR code', valeur: (l) => l.qr },
        { libelle: 'Sorte', valeur: (l) => TYPES_QR[l.type]?.libelle ?? l.type },
        { libelle: 'Campagne', valeur: (l) => l.campagne ?? '' },
        { libelle: 'Appareil', valeur: (l) => l.appareil },
        { libelle: 'Pays', valeur: (l) => (l.pays ? nomPays(l.pays) : '') },
        { libelle: 'Ville', valeur: (l) => l.ville ?? '' },
        { libelle: 'Source', valeur: (l) => (l.source ? SOURCES[l.source] ?? l.source : '') },
      ], lignes);
    } catch (e) {
      setEtat((x) => ({ ...x, erreur: e.message }));
    }
  };
  return (
    <Section className="qp-historique" titre="Historique des scans" sousTitre="Chaque scan, du plus récent au plus ancien. Aucune donnée personnelle : ni adresse IP, ni position GPS."
      action={<Bouton icone="telecharger" onClick={exporter}>Télécharger (CSV)</Bouton>}>
      <Erreur message={etat.erreur} />
      {!etat.ouvert && <Bouton onClick={ouvrir}>Voir les derniers scans</Bouton>}
      {etat.charge && <Squelette lignes={4} />}
      {etat.lignes && (etat.lignes.length === 0 ? <p className="texte-doux">Aucun scan sur cette période.</p> : (
        <div className="tableau-conteneur">
          <table className="tableau" aria-label="Historique des scans">
            <thead><tr><th>Date et heure</th><th>QR code</th><th>Appareil</th><th>Pays</th><th>Ville</th><th>Source</th></tr></thead>
            <tbody>
              {etat.lignes.slice(0, vus).map((l, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <tr key={i}>
                  <td>{l.moment}</td><td>{l.qr}{l.campagne && <small className="texte-doux"> · {l.campagne}</small>}</td>
                  <td>{l.appareil}</td><td>{l.pays ? `${drapeau(l.pays)} ${nomPays(l.pays)}` : '—'}</td>
                  <td>{l.ville ?? '—'}</td><td>{l.source ? SOURCES[l.source] ?? l.source : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {etat.lignes.length > vus && <p><Bouton onClick={() => setVus((n) => n + 50)}>Afficher plus ({etat.lignes.length - vus} de plus)</Bouton></p>}
          {etat.lignes.length >= 200 && vus >= 200 && <p className="texte-doux">Les 200 derniers scans. Le fichier CSV en contient jusqu’à 5 000.</p>}
        </div>
      ))}
    </Section>
  );
}

function Premium() {
  return (
    <Section className="qp-stats-premium" titre="Statistiques complètes">
      <p>L’offre QR Point comprend aussi <strong>les pays et les villes</strong> de vos clients, <strong>d’où ils viennent</strong> (WhatsApp, Instagram, Facebook…), <strong>la comparaison de vos campagnes</strong>, <strong>un an d’historique</strong> et la liste de chaque scan en fichier Excel (CSV).</p>
      <p>Si elles ne sont pas encore actives dans votre espace, écrivez-nous. <a className="bouton principal" href="#/demande-acces">Nous écrire</a></p>
    </Section>
  );
}

export default function Statistiques({ repli = null }) {
  const { api, etablissement, etablissements = [] } = useEspace();
  const etab = etablissement.id;
  const [periode, setPeriode] = useState('30');
  const [perso, setPerso] = useState({ debut: '', fin: '' });
  const [qr, setQr] = useState('');
  const [campagne, setCampagne] = useState('');
  const filtres = useMemo(() => ({ ...datesPeriode(periode, perso), qr_code_id: qr || undefined, campagne_id: campagne || undefined }), [periode, perso, qr, campagne]);
  const listes = useDonnees(async () => {
    const [codes, campagnes] = await Promise.all([
      api.lire('qr_codes', { eq: { etablissement_id: etab }, ordre: ['nom'] }),
      api.lire('qr_campagnes', { eq: { etablissement_id: etab }, ordre: ['nom'] }).catch(() => []),
    ]);
    return { codes: codes ?? [], campagnes: campagnes ?? [] };
  }, [etab]);
  const { donnees: s, chargement, erreur } = useDonnees(() => api.rpc('qrpoint_statistiques', { p_etablissement_id: etab, p: filtres }), [etab, filtres]);

  if (erreur && fonctionAbsente(erreur)) return repli;
  if (erreur) return <Erreur message={erreur} />;
  if (!s) return <Squelette lignes={8} />;

  const codes = (listes.donnees?.codes ?? []).filter((c) => c.type !== 'wifi');
  const campagnes = listes.donnees?.campagnes ?? [];
  const evo = evolution(s.total, s.precedent?.total);
  const moyenne = s.periode.jours ? (s.total / s.periode.jours) : 0;
  const meilleur = (s.jours ?? []).reduce((m, j) => (j.scans > (m?.scans ?? 0) ? j : m), null);
  const pic = (s.heures ?? []).reduce((m, h) => (h.scans > (m?.scans ?? 0) ? h : m), null);
  const a = s.appareils ?? {};
  const appareils = [['mobile', 'Téléphone'], ['tablette', 'Tablette'], ['ordinateur', 'Ordinateur'], ['inconnu', 'Pas connu']]
    .map(([k, nom]) => ({ cle: k, nom, valeur: Number(a[k] ?? 0) })).filter((l) => l.valeur > 0);
  const listePays = (s.pays ?? []).map((p) => ({ cle: p.pays, nom: `${drapeau(p.pays)} ${nomPays(p.pays)}`, valeur: p.scans }));
  const listeSources = (s.sources ?? []).map((x) => ({ cle: x.source, nom: SOURCES[x.source] ?? x.source, valeur: x.scans }));
  const connus = (s.pays ?? []).filter((p) => p.pays !== '??').reduce((n, p) => n + p.scans, 0);

  return (
    <div className="qp-stats" aria-busy={chargement}>
      <div className="qp-stats-filtres" role="group" aria-label="Période et filtres">
        <div className="qp-periodes" role="radiogroup" aria-label="Période">
          {PERIODES.map((p) => {
            const ferme = p.premium && !s.avancees;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={periode === p.id} disabled={ferme}
                className={`qp-periode ${periode === p.id ? 'actif' : ''}`} title={ferme ? 'Pas encore actif dans votre espace' : undefined}
                onClick={() => setPeriode(p.id)}>
                {p.libelle}{ferme && <small> à activer</small>}
              </button>
            );
          })}
        </div>
        {periode === 'perso' && (
          <div className="qp-dates">
            <Champ libelle="Du"><input type="date" value={perso.debut} max={perso.fin || undefined} onChange={(e) => setPerso((x) => ({ ...x, debut: e.target.value }))} /></Champ>
            <Champ libelle="Au"><input type="date" value={perso.fin} min={perso.debut || undefined} onChange={(e) => setPerso((x) => ({ ...x, fin: e.target.value }))} /></Champ>
          </div>
        )}
        <div className="qp-dates">
          <Champ libelle="QR code">
            <select value={qr} onChange={(e) => setQr(e.target.value)}>
              <option value="">Tous les QR codes</option>
              {codes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </Champ>
          {s.avancees && campagnes.length > 0 && (
            <Champ libelle="Campagne">
              <select value={campagne} onChange={(e) => setCampagne(e.target.value)}>
                <option value="">Toutes</option>
                {campagnes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </select>
            </Champ>
          )}
        </div>
        <p className="texte-doux qp-stats-periode">
          Du {formatDate(s.periode.debut)} au {formatDate(s.periode.fin)} ({s.periode.jours} jour{s.periode.jours > 1 ? 's' : ''}).
          {s.periode.limitee && <> Votre espace regarde pour l’instant les {s.periode.max_jours} derniers jours au plus.</>}
        </p>
      </div>

      <div className="qp-rapport-entete" aria-hidden="true">
        <strong>Rapport des scans · {etablissement.nom}</strong>
        <span>Du {formatDate(s.periode.debut)} au {formatDate(s.periode.fin)}{qr && ` · QR code : ${codes.find((c) => c.id === qr)?.nom ?? ''}`}</span>
        <small>Fait avec QR Point le {formatDate(new Date().toISOString().slice(0, 10))}</small>
      </div>
      {s.avancees && (
        <div className="qp-rapport-action">
          <Bouton icone="imprimer" onClick={() => imprimerRapport()}>Imprimer le rapport (ou PDF)</Bouton>
        </div>
      )}

      <div className="grille-stats">
        <StatCard libelle="Scans" valeur={s.total} detail={evo.texte} ton={evo.ton} icone="qr" />
        <StatCard libelle="Visiteurs différents" valeur={s.uniques} detail={`avant : ${s.precedent?.uniques ?? 0}`} icone="clients" />
        <StatCard libelle="Par jour en moyenne" valeur={moyenne.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} icone="graphique" />
        <StatCard libelle="Meilleur jour" valeur={meilleur ? formatDate(meilleur.jour) : '—'} detail={meilleur ? `${meilleur.scans} scan(s)` : 'pas encore de scan'} icone="calendrier" />
      </div>

      <Section titre="Scans dans le temps" sousTitre={s.periode.jours > 92 ? 'Un bâton par mois' : 'Un bâton par jour'}>
        <GraphiqueBarres libelle="Scans dans le temps" vide="Aucun scan sur cette période" donnees={regrouperJours(s.jours)} />
      </Section>

      <div className="qp-stats-duo">
        <Section titre="Heures de pointe" sousTitre={pic ? `Le plus de scans entre ${pic.heure} h et ${pic.heure + 1} h.` : 'Pas encore assez de scans.'}>
          <GraphiqueBarres libelle="Scans par heure" hauteur={150} vide="Pas encore assez de scans"
            donnees={(s.heures ?? []).map((h) => ({ libelle: h.heure % 3 === 0 ? `${h.heure}h` : '', valeur: h.scans, titre: `${h.heure} h – ${h.heure + 1} h : ${h.scans} scan(s)` }))} />
        </Section>
        <Section titre="Jours de la semaine">
          <GraphiqueBarres libelle="Scans par jour de la semaine" hauteur={150} vide="Pas encore assez de scans"
            donnees={(s.semaine ?? []).map((d) => ({ libelle: JOURS_SEMAINE[d.jour - 1].slice(0, 3), valeur: d.scans, titre: `${JOURS_SEMAINE[d.jour - 1]} : ${d.scans} scan(s)` }))} />
        </Section>
      </div>

      <div className="qp-stats-duo">
        <Section titre="Appareils">
          {appareils.length ? <Barres libelle="Scans par appareil" lignes={appareils} total={s.total} /> : <p className="texte-doux">Pas encore de scan.</p>}
        </Section>
        <Section titre="QR codes les plus scannés" sousTitre="Touchez un nom pour ne voir que lui.">
          {s.codes?.length ? (
            <ol className="qp-top">
              {s.codes.map((c) => (
                <li key={c.id}>
                  <button type="button" className="lien" onClick={() => setQr(qr === c.id ? '' : c.id)}>{c.nom}</button>
                  <small className="texte-doux">{TYPES_QR[c.type]?.libelle ?? c.type}</small>
                  <strong>{c.scans}</strong>
                </li>
              ))}
            </ol>
          ) : <p className="texte-doux">Pas encore de scan.</p>}
        </Section>
      </div>

      {etablissements.length > 1 && (
        <React.Suspense fallback={null}><Comparaison filtres={filtres} /></React.Suspense>
      )}

      {s.avancees ? (
        <>
          <div className="qp-stats-duo">
            <Section titre="Pays" sousTitre={connus < s.total ? 'Le pays est connu pour les scans passés par le lien court de QR Point.' : undefined}>
              {listePays.length ? <Barres libelle="Scans par pays" lignes={listePays} total={s.total} /> : <p className="texte-doux">Pas encore de scan.</p>}
            </Section>
            <Section titre="Villes">
              {s.villes?.length ? (
                <Barres libelle="Scans par ville" total={s.total}
                  lignes={s.villes.map((v) => ({ cle: `${v.ville}-${v.pays}`, nom: `${v.ville}${v.pays ? ` (${nomPays(v.pays)})` : ''}`, valeur: v.scans }))} />
              ) : <p className="texte-doux">Pas encore de ville connue.</p>}
            </Section>
          </div>
          <Section titre="D’où viennent les clients" sousTitre="Le site ou l’application où le lien a été ouvert : WhatsApp, Instagram… « Scan direct » : avec l’appareil photo.">
            {listeSources.length ? <Barres libelle="Scans par source" lignes={listeSources} total={s.total} /> : <p className="texte-doux">Pas encore de scan.</p>}
          </Section>
          {s.campagnes?.length > 0 && (
            <Section titre="Campagnes" sousTitre="Comparez vos campagnes sur la même période.">
              <div className="tableau-conteneur">
                <table className="tableau" aria-label="Scans par campagne">
                  <thead><tr><th>Campagne</th><th>QR codes</th><th>Scans</th><th>Visiteurs différents</th><th>Évolution</th></tr></thead>
                  <tbody>
                    {s.campagnes.map((c) => {
                      const e = evolution(c.scans, c.precedent);
                      return (
                        <tr key={c.id} className={c.archivee ? 'texte-doux' : ''}>
                          <td><span className="campagnes-qr-pastille" style={{ background: c.couleur || '#5a17d0' }} /> {c.nom}{c.archivee && ' (archivée)'}</td>
                          <td>{c.qr_codes}</td><td><strong>{c.scans}</strong></td><td>{c.uniques}</td>
                          <td className={e.ton === 'bon' ? 'texte-bon' : e.ton === 'attention' ? 'texte-attention' : ''}>{e.texte}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
          <Historique etab={etab} filtres={filtres} />
        </>
      ) : <Premium />}
      <p className="texte-doux qp-stats-vie-privee">Nous ne gardons jamais la position GPS ni l’adresse IP de vos clients. Un même téléphone qui scanne plusieurs fois en 30 minutes n’est compté qu’une fois.</p>
    </div>
  );
}
