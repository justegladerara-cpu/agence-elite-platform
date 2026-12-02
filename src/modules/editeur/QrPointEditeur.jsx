// Super admin : QR Point, inscriptions des commerces et suivi des clients qui ont payé (migration 20261202000200).
// Inscriptions : fiche, fichiers déposés (menu, logo, photos), statut (reçue → en préparation → aperçu envoyé → payée →
// active). Paiements : enregistrement, reçu et facture « payée » imprimables (PDF via l'impression), échéance des
// 12 mois et renouvellements. Rien n'est activé automatiquement : l'activation de l'espace reste manuelle.
import React, { useEffect, useMemo, useState } from 'react';
import { useDonnees, useEspace } from '../../noyau/espace.jsx';
import { dateLocale, formatDate, formatDateHeure, formatMontant } from '../../noyau/format.js';
import { Badge, Bouton, Champ, Chargement, EmptyState, Erreur, Modale, PageHeader, Section, StatCard, Tabs } from '../../ui/composants.jsx';
import './qrpoint-editeur.css';

export const STATUTS_INSCRIPTION = {
  recue: { libelle: 'Reçue', ton: 'info' },
  preparation: { libelle: 'En préparation', ton: 'attention' },
  apercu: { libelle: 'Aperçu envoyé', ton: 'attention' },
  payee: { libelle: 'Payée', ton: 'succes' },
  active: { libelle: 'Active', ton: 'succes' },
  refusee: { libelle: 'Refusée', ton: 'neutre' },
};
export const MODES = { especes: 'Espèces', mobile_money: 'Mobile Money', virement: 'Virement', autre: 'Autre' };
const SORTES = { menu: 'Menu', logo: 'Logo', photo: 'Photo' };
export const PRIX_QRPOINT = 25000;

// Mentions des documents imprimés (règle du 02/12 : GROUPE 7M seulement en petit, sur les PDF).
export const MENTIONS_DOCUMENT = 'Agence Elite, marque de GROUPE 7M SERVICES SARL · Capital 1 000 000 FCFA · RCCM CG-PNR-01-2016-B12-00884 · NIU M2016110000159132 · Avenue Marien Ngouabi, KM4, Immeuble Le Kangourou, Pointe-Noire · www.agence-elite.fr';

const jours = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
const ajouterJours = (date, n) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

// État d'un abonnement à une date : actif, à renouveler (30 jours ou moins), expiré.
export function etatEcheance(fin, aujourdhui = dateLocale()) {
  const reste = jours(aujourdhui, fin);
  if (reste < 0) return { cle: 'expire', libelle: `Expiré depuis ${-reste} j`, ton: 'danger', reste };
  if (reste <= 30) return { cle: 'renouveler', libelle: reste === 0 ? 'Finit aujourd’hui' : `À renouveler : ${reste} j`, ton: 'attention', reste };
  return { cle: 'actif', libelle: `Actif jusqu’au ${formatDate(fin)}`, ton: 'succes', reste };
}

// Un client = un commerce (même nom) ; on garde son dernier paiement valable.
export function resumeClients(paiements, aujourdhui = dateLocale()) {
  const parNom = new Map();
  for (const p of paiements) {
    if (p.annule) continue;
    const cle = p.etablissement.trim().toLowerCase();
    const avant = parNom.get(cle);
    parNom.set(cle, {
      etablissement: avant && avant.fin >= p.fin ? avant.etablissement : p.etablissement,
      contact: (avant && avant.fin >= p.fin ? avant.contact : p.contact) || avant?.contact || '',
      telephone: (avant && avant.fin >= p.fin ? avant.telephone : p.telephone) || avant?.telephone || '',
      fin: avant && avant.fin > p.fin ? avant.fin : p.fin,
      total: (avant?.total ?? 0) + p.montant,
      paiements: (avant?.paiements ?? 0) + 1,
      dernier: avant && avant.fin > p.fin ? avant.dernier : p,
    });
  }
  return [...parNom.values()].map((c) => ({ ...c, etat: etatEcheance(c.fin, aujourdhui) })).sort((a, b) => a.fin.localeCompare(b.fin));
}

export const numerosDocuments = (numero) => ({ recu: `AE-REC-${numero}`, facture: `AE-FAC-${numero}` });
const chiffres = (t) => String(t ?? '').replace(/\D/g, '');

export function messageRecu(p) {
  const n = numerosDocuments(p.numero);
  return [
    `Bonjour ${p.contact || ''},`.replace(' ,', ','),
    '',
    `Merci pour votre paiement de ${formatMontant(p.montant)} (${MODES[p.mode] ?? p.mode}) le ${formatDate(p.paye_le)}.`,
    `${p.objet} : du ${formatDate(p.debut)} au ${formatDate(p.fin)}.`,
    `Reçu ${n.recu} · Facture ${n.facture} (payée).`,
    '',
    'Agence Elite',
  ].join('\n');
}

export const lienWhatsApp = (telephone, texte) => `https://wa.me/${chiffres(telephone)}?text=${encodeURIComponent(texte)}`;

// --- Documents imprimables (reçu, facture payée) -----------------------------------------------------------
function DocumentPaiement({ p, sorte }) {
  const n = numerosDocuments(p.numero);
  const facture = sorte === 'facture';
  return (
    <article className="qpe-doc" aria-label={facture ? `Facture ${n.facture}` : `Reçu ${n.recu}`}>
      <header className="qpe-doc-tete">
        <div>
          <b className="qpe-doc-marque">Agence Elite</b>
          <small>QR Point · +242 05 522 29 68 (appel et WhatsApp) · contact@agence-elite.fr</small>
        </div>
        <div className="qpe-doc-titre">
          <h2>{facture ? 'FACTURE' : 'REÇU DE PAIEMENT'}</h2>
          <b>{facture ? n.facture : n.recu}</b>
          <small>Date : {formatDate(p.paye_le)}</small>
        </div>
      </header>
      <section className="qpe-doc-client">
        <small>{facture ? 'Facturé à' : 'Reçu de'}</small>
        <b>{p.etablissement}</b>
        {p.contact && <span>{p.contact}</span>}
        {p.telephone && <span>{p.telephone}</span>}
      </section>
      <table className="qpe-doc-lignes">
        <thead><tr><th>Désignation</th><th>Période</th><th className="nombre">Montant</th></tr></thead>
        <tbody>
          <tr><td>{p.objet}</td><td>du {formatDate(p.debut)} au {formatDate(p.fin)}</td><td className="nombre">{formatMontant(p.montant)}</td></tr>
        </tbody>
        <tfoot><tr><td colSpan={2}>Total {facture ? 'TTC' : 'payé'}</td><td className="nombre">{formatMontant(p.montant)}</td></tr></tfoot>
      </table>
      <p className="qpe-doc-paiement">
        Payé le {formatDate(p.paye_le)} · {MODES[p.mode] ?? p.mode}{p.reference ? ` · Réf. ${p.reference}` : ''}
        {facture && <> · Reçu {n.recu}</>}
      </p>
      {facture ? <p className="qpe-doc-tampon" aria-label="Facture payée">PAYÉE</p> : <p className="qpe-doc-merci">Merci pour votre confiance.</p>}
      {p.annule && <p className="qpe-doc-annule">ANNULÉ{p.motif_annulation ? ` : ${p.motif_annulation}` : ''}</p>}
      <div className="qpe-doc-signature"><span>Pour Agence Elite</span><span className="qpe-doc-trait" /></div>
      <footer className="qpe-doc-pied">{MENTIONS_DOCUMENT}</footer>
    </article>
  );
}

function FenetreDocument({ p, sorte, onFermer }) {
  useEffect(() => {
    document.body.classList.add('qpe-impression');
    return () => document.body.classList.remove('qpe-impression');
  }, []);
  const texte = messageRecu(p);
  return (
    <Modale
      titre={sorte === 'facture' ? 'Facture payée' : 'Reçu'} onFermer={onFermer} large
      pied={(
        <>
          {p.telephone && <a className="bouton secondaire" href={lienWhatsApp(p.telephone, texte)} target="_blank" rel="noreferrer">Message WhatsApp</a>}
          <Bouton variante="principal" icone="imprimer" onClick={() => setTimeout(() => window.print(), 50)}>Imprimer / PDF</Bouton>
        </>
      )}
    >
      <p className="texte-doux qpe-sans-impression">« Imprimer / PDF » puis « Enregistrer en PDF » : envoyez ensuite le fichier sur WhatsApp.</p>
      <DocumentPaiement p={p} sorte={sorte} />
    </Modale>
  );
}

// --- Saisie d'un paiement -----------------------------------------------------------------------------
export function FormulairePaiement({ initial = {}, onFermer, onEnregistre }) {
  const { api, notifier } = useEspace();
  const aujourdhui = dateLocale();
  const [f, setF] = useState(() => ({
    etablissement: '', contact: '', telephone: '', montant: String(PRIX_QRPOINT), mode: 'mobile_money', reference: '',
    paye_le: aujourdhui, debut: '', note: '', ...initial,
  }));
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const maj = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const enregistrer = async (e) => {
    e?.preventDefault();
    setEnCours(true);
    setErreur('');
    try {
      const p = await api.rpc('qrpoint_admin_enregistrer_paiement', { p: { ...f, montant: Number(f.montant), debut: f.debut || f.paye_le } });
      notifier(`Paiement ${p.numero} enregistré`);
      onEnregistre(p);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  };
  return (
    <Modale
      titre="Enregistrer un paiement" onFermer={onFermer}
      pied={<Bouton variante="principal" chargement={enCours} onClick={enregistrer}>Enregistrer et faire le reçu</Bouton>}
    >
      <form className="qpe-form" onSubmit={enregistrer}>
        <Champ libelle="Commerce"><input value={f.etablissement} onChange={maj('etablissement')} maxLength={80} required /></Champ>
        <div className="qpe-deux">
          <Champ libelle="Contact"><input value={f.contact} onChange={maj('contact')} maxLength={80} /></Champ>
          <Champ libelle="Téléphone / WhatsApp"><input value={f.telephone} onChange={maj('telephone')} maxLength={25} type="tel" /></Champ>
        </div>
        <div className="qpe-deux">
          <Champ libelle="Montant (FCFA)"><input value={f.montant} onChange={maj('montant')} type="number" min="1" inputMode="numeric" /></Champ>
          <Champ libelle="Mode de paiement">
            <select value={f.mode} onChange={maj('mode')}>{Object.entries(MODES).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
          </Champ>
        </div>
        <div className="qpe-deux">
          <Champ libelle="Payé le"><input value={f.paye_le} onChange={maj('paye_le')} type="date" /></Champ>
          <Champ libelle="Début des 12 mois" aide="Vide = date du paiement"><input value={f.debut} onChange={maj('debut')} type="date" /></Champ>
        </div>
        <Champ libelle="Référence (facultatif)" aide="N° de transaction Mobile Money, etc."><input value={f.reference} onChange={maj('reference')} maxLength={80} /></Champ>
        <Champ libelle="Note (facultatif)"><input value={f.note} onChange={maj('note')} maxLength={500} /></Champ>
        <Erreur message={erreur} />
      </form>
    </Modale>
  );
}

// --- Inscriptions ------------------------------------------------------------------------------------
function Fichier({ f }) {
  const { api } = useEspace();
  const [contenu, setContenu] = useState(null);
  const [erreur, setErreur] = useState('');
  const ouvrir = async () => {
    setErreur('');
    try {
      setContenu(await api.rpc('qrpoint_admin_inscription_fichier', { p_id: f.id }));
    } catch (err) {
      setErreur(err.message);
    }
  };
  return (
    <li>
      <Badge>{SORTES[f.sorte] ?? f.sorte}</Badge> <span>{f.nom}</span> <small className="texte-doux">{Math.max(1, Math.round(f.taille / 1024))} Ko</small>
      <button type="button" className="lien" onClick={ouvrir}>Voir</button>
      {erreur && <small role="alert"> {erreur}</small>}
      {contenu && (
        <Modale titre={contenu.nom} onFermer={() => setContenu(null)} large
          pied={<a className="bouton principal" href={contenu.contenu} download={contenu.nom}>Télécharger</a>}>
          {contenu.type_mime.startsWith('image/')
            ? <img className="qpe-fichier-image" src={contenu.contenu} alt={contenu.nom} />
            : <p>Fichier PDF : utilisez « Télécharger » pour l’ouvrir.</p>}
        </Modale>
      )}
    </li>
  );
}

function CarteInscription({ d, onChange, onPaiement }) {
  const { api, notifier } = useEspace();
  const [statut, setStatut] = useState(d.statut);
  const [note, setNote] = useState(d.note_admin ?? '');
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const modifie = statut !== d.statut || note !== (d.note_admin ?? '');
  const enregistrer = async () => {
    setEnCours(true);
    setErreur('');
    try {
      await api.rpc('qrpoint_admin_statut_inscription', { p_id: d.id, p_statut: statut, p_note: note });
      notifier(`Dossier ${d.numero} : ${STATUTS_INSCRIPTION[statut].libelle}`);
      onChange();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  };
  const s = STATUTS_INSCRIPTION[d.statut] ?? STATUTS_INSCRIPTION.recue;
  return (
    <article className="carte qpe-inscription">
      <div className="titre-ligne">
        <div>
          <h3>{d.etablissement} <small className="texte-doux">· {d.numero}</small></h3>
          <p className="texte-doux">{[d.metier, d.ville, d.adresse].filter(Boolean).join(' · ')} · reçue le {formatDateHeure(d.cree_le)}</p>
        </div>
        <Badge ton={s.ton}>{s.libelle}</Badge>
      </div>
      <p>
        <b>{d.nom}</b> · <a href={lienWhatsApp(d.telephone, `Bonjour ${d.nom}, ici Agence Elite pour votre dossier QR Point ${d.numero}.`)} target="_blank" rel="noreferrer">{d.telephone}</a>
        {d.email && <> · <a href={`mailto:${d.email}`}>{d.email}</a></>}
      </p>
      {d.message && <p className="qpe-message">« {d.message} »</p>}
      {d.fichiers.length ? <ul className="qpe-fichiers">{d.fichiers.map((f) => <Fichier key={f.id} f={f} />)}</ul> : <p className="texte-doux">Aucun fichier déposé (demandez-le sur WhatsApp).</p>}
      <div className="qpe-actions">
        <Champ libelle="Statut">
          <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label={`Statut du dossier ${d.numero}`}>
            {Object.entries(STATUTS_INSCRIPTION).map(([id, x]) => <option key={id} value={id}>{x.libelle}</option>)}
          </select>
        </Champ>
        <Champ libelle="Note interne"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} /></Champ>
        <Bouton chargement={enCours} disabled={!modifie} onClick={enregistrer}>Enregistrer</Bouton>
        {!['payee', 'active', 'refusee'].includes(d.statut) && <Bouton variante="principal" onClick={() => onPaiement(d)}>Paiement reçu</Bouton>}
      </div>
      <Erreur message={erreur} />
    </article>
  );
}

function Inscriptions({ onPaiement, version }) {
  const { api } = useEspace();
  const [filtre, setFiltre] = useState('ouvertes');
  const { donnees, chargement, erreur, recharger } = useDonnees(() => api.rpc('qrpoint_admin_inscriptions', { p_statut: null }), [version]);
  const liste = useMemo(() => (donnees ?? []).filter((d) => (filtre === 'toutes' ? true : filtre === 'ouvertes' ? ['recue', 'preparation', 'apercu'].includes(d.statut) : d.statut === filtre)), [donnees, filtre]);
  if (chargement && !donnees) return <Chargement />;
  const compte = (st) => (donnees ?? []).filter((d) => st.includes(d.statut)).length;
  return (
    <>
      <Erreur message={erreur} />
      <Tabs
        onglets={[['ouvertes', 'À traiter', compte(['recue', 'preparation', 'apercu'])], ['payee', 'Payées', compte(['payee'])], ['active', 'Actives', compte(['active'])], ['toutes', 'Toutes', (donnees ?? []).length]]}
        actif={filtre} onChange={setFiltre}
      />
      {liste.length ? liste.map((d) => <CarteInscription key={`${d.id}-${d.modifie_le}`} d={d} onChange={recharger} onPaiement={onPaiement} />)
        : <EmptyState titre="Aucune inscription ici" texte="Le lien à envoyer aux commerces : qr-point.agence-elite.fr/#/inscription" />}
    </>
  );
}

// --- Clients et paiements -----------------------------------------------------------------------------
function Paiements({ version, onNouveau }) {
  const { api, notifier } = useEspace();
  const { donnees, chargement, erreur, recharger } = useDonnees(() => api.rpc('qrpoint_admin_paiements'), [version]);
  const [document, setDocument] = useState(null);
  const [filtre, setFiltre] = useState('tous');
  const aujourdhui = dateLocale();
  const paiements = donnees ?? [];
  const clients = useMemo(() => resumeClients(paiements, aujourdhui), [paiements, aujourdhui]);
  if (chargement && !donnees) return <Chargement />;
  const annee = aujourdhui.slice(0, 4);
  const encaisse = paiements.filter((p) => !p.annule && p.paye_le.startsWith(annee)).reduce((s, p) => s + p.montant, 0);
  const annuler = async (p) => {
    const motif = window.prompt(`Annuler le paiement ${p.numero} ? Écrivez le motif :`);
    if (!motif) return;
    try {
      await api.rpc('qrpoint_admin_annuler_paiement', { p_id: p.id, p_motif: motif });
      notifier(`Paiement ${p.numero} annulé`);
      recharger();
    } catch (err) {
      notifier(err.message, 'erreur');
    }
  };
  const visibles = filtre === 'tous' ? clients : clients.filter((c) => c.etat.cle === filtre);
  return (
    <>
      <Erreur message={erreur} />
      <div className="grille-stats">
        <StatCard libelle={`Encaissé en ${annee}`} valeur={formatMontant(encaisse)} icone="caisse" />
        <StatCard libelle="Clients actifs" valeur={String(clients.filter((c) => c.etat.cle === 'actif').length)} icone="clients" />
        <StatCard libelle="À renouveler (30 j)" valeur={String(clients.filter((c) => c.etat.cle === 'renouveler').length)} ton="attention" icone="calendrier" />
        <StatCard libelle="Expirés" valeur={String(clients.filter((c) => c.etat.cle === 'expire').length)} ton="danger" icone="alerte" />
      </div>
      <Section
        titre="Clients" sousTitre="Un client par commerce, avec la fin de ses 12 mois."
        action={<Bouton variante="principal" icone="plus" onClick={() => onNouveau({})}>Nouveau paiement</Bouton>}
      >
        <Tabs onglets={[['tous', 'Tous'], ['actif', 'Actifs'], ['renouveler', 'À renouveler'], ['expire', 'Expirés']]} actif={filtre} onChange={setFiltre} />
        {visibles.length ? (
          <div className="tableau-conteneur">
            <table className="tableau">
              <thead><tr><th>Commerce</th><th>Contact</th><th>Échéance</th><th className="nombre">Total payé</th><th /></tr></thead>
              <tbody>
                {visibles.map((c) => (
                  <tr key={c.etablissement}>
                    <td><b>{c.etablissement}</b></td>
                    <td>{c.contact}{c.telephone && <><br /><small>{c.telephone}</small></>}</td>
                    <td><Badge ton={c.etat.ton}>{c.etat.libelle}</Badge><br /><small>fin le {formatDate(c.fin)}</small></td>
                    <td className="nombre">{formatMontant(c.total)}<br /><small>{c.paiements} paiement{c.paiements > 1 ? 's' : ''}</small></td>
                    <td>
                      {c.etat.cle !== 'actif' && (
                        <Bouton onClick={() => onNouveau({ etablissement: c.etablissement, contact: c.contact, telephone: c.telephone, debut: c.etat.cle === 'expire' ? '' : ajouterJours(c.fin, 1), note: 'Renouvellement' })}>Renouveler</Bouton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState titre="Aucun client ici" texte="Enregistrez un paiement pour voir le client apparaître." />}
      </Section>
      <Section titre="Paiements" sousTitre="Chaque paiement a son reçu et sa facture payée.">
        {paiements.length ? (
          <div className="tableau-conteneur">
            <table className="tableau">
              <thead><tr><th>N°</th><th>Commerce</th><th>Payé le</th><th>Mode</th><th className="nombre">Montant</th><th>Documents</th></tr></thead>
              <tbody>
                {paiements.map((p) => (
                  <tr key={p.id} className={p.annule ? 'qpe-annule' : ''}>
                    <td>{p.numero}{p.annule && <><br /><Badge ton="danger">Annulé</Badge></>}</td>
                    <td>{p.etablissement}</td>
                    <td>{formatDate(p.paye_le)}</td>
                    <td>{MODES[p.mode] ?? p.mode}</td>
                    <td className="nombre">{formatMontant(p.montant)}</td>
                    <td className="qpe-boutons">
                      <Bouton onClick={() => setDocument({ p, sorte: 'recu' })}>Reçu</Bouton>
                      <Bouton onClick={() => setDocument({ p, sorte: 'facture' })}>Facture payée</Bouton>
                      {!p.annule && <button type="button" className="lien" onClick={() => annuler(p)}>Annuler</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState titre="Aucun paiement enregistré" />}
      </Section>
      {document && <FenetreDocument p={document.p} sorte={document.sorte} onFermer={() => setDocument(null)} />}
    </>
  );
}

export default function QrPointEditeur() {
  const { roleEditeur } = useEspace();
  const [onglet, setOnglet] = useState('inscriptions');
  const [paiement, setPaiement] = useState(null);
  const [document, setDocument] = useState(null);
  const [version, setVersion] = useState(0);
  if (roleEditeur !== 'super_admin') return <EmptyState titre="Réservé au super admin" />;
  const depuisInscription = (d) => setPaiement({ inscription_id: d.id, etablissement: d.etablissement, contact: d.nom, telephone: d.telephone });
  return (
    <div className="page qpe">
      <PageHeader titre="QR Point : inscriptions et paiements" sousTitre="Les commerces inscrits, leurs fichiers, leurs paiements, leurs reçus et leurs échéances." />
      <Tabs onglets={[['inscriptions', 'Inscriptions'], ['paiements', 'Clients et paiements']]} actif={onglet} onChange={setOnglet} />
      {onglet === 'inscriptions' ? <Inscriptions version={version} onPaiement={depuisInscription} /> : <Paiements version={version} onNouveau={setPaiement} />}
      {paiement && (
        <FormulairePaiement
          initial={paiement} onFermer={() => setPaiement(null)}
          onEnregistre={(p) => { setPaiement(null); setVersion((v) => v + 1); setDocument(p); }}
        />
      )}
      {document && <FenetreDocument p={document} sorte="recu" onFermer={() => setDocument(null)} />}
    </div>
  );
}
