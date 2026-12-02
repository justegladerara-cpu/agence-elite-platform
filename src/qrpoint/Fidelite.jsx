import React, { useState } from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { formatDate } from '../noyau/format.js';
import { lienWhatsapp } from '../noyau/qrContenus.js';
import { Bouton, Champ, Erreur, Section, Squelette, StatCard } from '../ui/composants.jsx';
import { fonctionAbsente } from './vitrine/PagesInfo.jsx';

// Carte de fidélité à tampons (comprise dans l'offre QR Point, sprint 7, migration 20261201000600). Une personne de l'établissement
// donne le tampon en tapant le numéro du client. Le client reçoit par WhatsApp le lien de sa carte (#/carte/<jeton>).

export const lienCarte = (jeton, origine = `${window.location.origin}${window.location.pathname}`) => `${origine}#/carte/${jeton}`;
export const messageCarte = (carte, nomEtab) => `Bonjour ${String(carte.nom ?? '').split(' ')[0]} ! Voici votre carte de fidélité ${nomEtab} : ${lienCarte(carte.jeton)}`;

export default function Fidelite() {
  const { api, etablissement, notifier } = useEspace();
  const etab = etablissement.id;
  const nomEtab = etablissement.identite?.nom_commercial || etablissement.nom;
  const { donnees, erreur, recharger } = useDonnees(async () => {
    const [permise, reglages, cartes] = await Promise.all([
      api.rpc('qrpoint_fonction_permise', { p_etablissement_id: etab, p_fonction: 'fidelite' }).catch(() => false),
      api.lire('qrpoint_fidelite_reglages', { eq: { etablissement_id: etab } }),
      api.lire('qrpoint_cartes', { eq: { etablissement_id: etab }, ordre: ['dernier_tampon', 'desc'], limite: 1000 }),
    ]);
    // Offres Agence Elite : permise avec le droit QR (la base applique la même règle). QR Point : comprise dans l'offre unique.
    return { permise: permise === true || etablissement.solution_id !== 'qrpoint', reglages: reglages?.[0] ?? null, cartes: cartes ?? [] };
  }, [etab]);
  const [reglage, setReglage] = useState(null);
  const [tampon, setTampon] = useState({ telephone: '', nom: '' });
  const [resultat, setResultat] = useState(null);
  const [deja, setDeja] = useState(false);
  const [erreurAction, setErreurAction] = useState('');
  const [texte, setTexte] = useState('');
  if (erreur && fonctionAbsente(erreur)) return <Section titre="Fidélité"><p className="texte-doux">La carte de fidélité arrive très bientôt dans votre espace.</p></Section>;
  if (erreur) return <Erreur message={erreur} />;
  if (!donnees) return <Squelette lignes={6} />;
  if (!donnees.permise) {
    return (
      <Section titre="Carte de fidélité" className="qp-stats-premium">
        <p>Vos clients gagnent un tampon à chaque visite. Au bout de 10 (ou le nombre que vous choisissez), ils reçoivent un cadeau. Pas de carte en papier à perdre : la carte est sur leur téléphone.</p>
        <p>La carte de fidélité est comprise dans l’offre QR Point. Si elle n’est pas encore active dans votre espace, écrivez-nous. <a className="bouton principal" href="#/demande-acces">Nous écrire</a></p>
      </Section>
    );
  }
  const r = reglage ?? donnees.reglages ?? { tampons_requis: 10, recompense: '', actif: true };
  const action = async (fn, message) => {
    setErreurAction('');
    try {
      const x = await fn();
      if (message) notifier?.(message);
      await recharger();
      return x;
    } catch (e) {
      setErreurAction(e.message);
      return null;
    }
  };
  const donnerTampon = async (e, forcer = false) => {
    e?.preventDefault();
    setDeja(false);
    setErreurAction('');
    try {
      const c = await api.rpc('qrpoint_tamponner', { p_etablissement_id: etab, p: { ...tampon, forcer } });
      setResultat(c);
      setTampon({ telephone: '', nom: '' });
      await recharger();
    } catch (err) {
      if (/moins d.une heure/.test(err.message)) setDeja(true);
      else setErreurAction(err.message);
    }
  };
  const cartes = donnees.cartes.filter((c) => !texte || `${c.nom} ${c.telephone}`.toLowerCase().includes(texte.toLowerCase()));
  const pretes = donnees.cartes.filter((c) => c.tampons >= (donnees.reglages?.tampons_requis ?? 99)).length;
  return (
    <div className="qp-clients">
      <div className="grille-stats">
        <StatCard libelle="Cartes" valeur={donnees.cartes.length} icone="carte" />
        <StatCard libelle="Cadeaux prêts" valeur={pretes} icone="etoile" />
        <StatCard libelle="Cadeaux déjà remis" valeur={donnees.cartes.reduce((n, c) => n + c.recompenses, 0)} icone="coche" />
      </div>
      <Erreur message={erreurAction} />
      {donnees.reglages && (
        <Section titre="Donner un tampon" sousTitre="Tapez le numéro du client. Nouveau client : ajoutez son prénom, sa carte est créée.">
          <form className="qp-tampon" onSubmit={donnerTampon}>
            <Champ libelle="Numéro du client"><input inputMode="tel" value={tampon.telephone} maxLength={25} placeholder="+242 06 123 45 67" onChange={(e) => setTampon({ ...tampon, telephone: e.target.value })} /></Champ>
            <Champ libelle="Prénom (nouveau client)"><input value={tampon.nom} maxLength={80} onChange={(e) => setTampon({ ...tampon, nom: e.target.value })} /></Champ>
            <Bouton type="submit" variante="principal" icone="plus" disabled={tampon.telephone.replace(/\D/g, '').length < 8}>Donner un tampon</Bouton>
          </form>
          {deja && (
            <p className="alerte-exemples" role="alert">Ce client a déjà reçu un tampon il y a moins d’une heure.{' '}
              <button type="button" className="lien" onClick={() => donnerTampon(null, true)}>Donner quand même</button></p>
          )}
          {resultat && (
            <div className="qp-tampon-resultat" role="status">
              <strong>{resultat.nom} : {resultat.tampons} / {resultat.requis} tampons</strong>
              {resultat.prete ? <span> · Cadeau prêt : {resultat.recompense} !</span> : <span> · encore {resultat.requis - resultat.tampons}</span>}
              <a className="bouton secondaire" href={lienWhatsapp(resultat.telephone, messageCarte(resultat, nomEtab))} target="_blank" rel="noopener noreferrer">Envoyer sa carte sur WhatsApp</a>
            </div>
          )}
        </Section>
      )}
      <Section titre="Réglages" sousTitre="Combien de tampons pour un cadeau, et lequel.">
        <div className="grille-champs">
          <Champ libelle="Tampons pour un cadeau"><input type="number" min={3} max={30} value={r.tampons_requis} onChange={(e) => setReglage({ ...r, tampons_requis: Number(e.target.value) })} /></Champ>
          <Champ libelle="Le cadeau"><input value={r.recompense} maxLength={120} placeholder="Ex. : un plat offert" onChange={(e) => setReglage({ ...r, recompense: e.target.value })} /></Champ>
        </div>
        <Bouton onClick={() => action(() => api.rpc('qrpoint_regler_fidelite', { p_etablissement_id: etab, p: r }), 'Réglages enregistrés').then(() => setReglage(null))}
          disabled={!String(r.recompense ?? '').trim()}>Enregistrer les réglages</Bouton>
      </Section>
      {donnees.cartes.length > 0 && (
        <Section titre="Cartes des clients">
          <div className="outils-qr"><label className="outils-qr-recherche"><input type="search" placeholder="Nom ou numéro…" aria-label="Chercher une carte" value={texte} onChange={(e) => setTexte(e.target.value)} /></label></div>
          <div className="tableau-conteneur">
            <table className="tableau" aria-label="Cartes des clients">
              <thead><tr><th>Client</th><th>Tampons</th><th>Cadeaux remis</th><th>Dernier tampon</th><th /></tr></thead>
              <tbody>
                {cartes.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.nom}</strong><small className="bloc texte-doux">+{c.telephone}</small></td>
                    <td>{c.tampons} / {donnees.reglages?.tampons_requis ?? '—'}</td>
                    <td>{c.recompenses}</td>
                    <td>{c.dernier_tampon ? formatDate(String(c.dernier_tampon).slice(0, 10)) : '—'}</td>
                    <td className="qp-actions-ligne">
                      {c.tampons >= (donnees.reglages?.tampons_requis ?? 99) && (
                        <Bouton variante="principal" onClick={() => action(() => api.rpc('qrpoint_donner_recompense', { p_carte_id: c.id }), `Cadeau remis à ${c.nom}`)}>Cadeau remis</Bouton>
                      )}
                      <a className="bouton secondaire" href={lienWhatsapp(c.telephone, messageCarte(c, nomEtab))} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
