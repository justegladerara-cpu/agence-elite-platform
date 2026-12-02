import React, { useEffect, useState } from 'react';
import { lienEmail, lienTelephone, lienWhatsapp } from '../noyau/qrContenus.js';
import { SignatureQrPoint } from '../qrpoint/Signature.jsx';
import './page-qr.css';

// Page vitrine d'un établissement (QR Point, sprint 5, migration 20261201000400) : « #/p/<adresse> », sans compte.
// Un seul lien à mettre dans la bio Instagram, sur WhatsApp ou une carte de visite. Rien n'est écrit dans la base.
export function VitrinePublique({ donnees, adresse }) {
  const [etat, setEtat] = useState({ v: null, erreur: '' });
  useEffect(() => {
    let actif = true;
    donnees.rpc('vitrine_qrpoint', { p_adresse: adresse })
      .then((v) => actif && setEtat({ v, erreur: '' }))
      .catch(() => actif && setEtat({ v: null, erreur: 'Cette page n’existe pas ou n’est pas encore ouverte.' }));
    return () => { actif = false; };
  }, [donnees, adresse]);
  useEffect(() => {
    if (etat.v?.titre) document.title = etat.v.titre;
  }, [etat.v]);
  if (etat.erreur) return <div className="page-qr"><section className="page-qr-bloc"><p>{etat.erreur}</p></section></div>;
  if (!etat.v) return <div className="ecran-centre" aria-busy="true">Chargement…</div>;
  const v = etat.v;
  const origine = `${window.location.origin}${window.location.pathname}`;
  return (
    <div className="page-qr vitrine-publique" style={{ '--page-qr-couleur': v.couleur || '#5a17d0' }}>
      <header className="page-qr-bloc page-qr-entete">
        {v.logo && <img src={v.logo} alt="" />}
        <h1>{v.titre}</h1>
        {v.description && <p>{v.description}</p>}
      </header>
      {v.whatsapp && <a className="page-qr-bouton" href={lienWhatsapp(v.whatsapp, 'Bonjour ! Je viens de voir votre page.')} target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a>}
      {v.telephone && <a className="page-qr-bouton secondaire" href={lienTelephone(v.telephone)}>Appeler</a>}
      {v.email && <a className="page-qr-bouton secondaire" href={lienEmail(v.email)}>Envoyer un e-mail</a>}
      {(v.liens ?? []).map((l) => (
        <a key={l.url} className="page-qr-bouton secondaire" href={l.url} target="_blank" rel="noopener noreferrer">{l.libelle}</a>
      ))}
      {(v.qr ?? []).length > 0 && (
        <section className="page-qr-bloc">
          <h2>À découvrir</h2>
          <ul className="vitrine-publique-liste">
            {v.qr.map((q) => <li key={q.jeton}><a href={`${origine}#/q/${q.jeton}`}>{q.nom}</a></li>)}
          </ul>
        </section>
      )}
      {(v.lieu || v.horaires) && (
        <section className="page-qr-bloc">
          {v.lieu && <><h2>Adresse</h2><p className="page-qr-texte">{v.lieu}</p></>}
          {v.horaires && <><h2>Horaires</h2><p className="page-qr-texte">{v.horaires}</p></>}
        </section>
      )}
      <SignatureQrPoint className="page-qr-signature" visible={Boolean(v.signature)} />
    </div>
  );
}
