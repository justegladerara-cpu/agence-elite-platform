import React, { useEffect, useState } from 'react';
import { SignatureQrPoint } from '../qrpoint/Signature.jsx';
import './page-qr.css';

// Carte de fidélité du client (QR Point, sprint 7) : « #/carte/<jeton> », sans compte. Prénom et tampons seulement.
export function CarteFidelite({ donnees, jeton }) {
  const [etat, setEtat] = useState({ c: null, erreur: '' });
  useEffect(() => {
    let actif = true;
    donnees.rpc('carte_fidelite_qrpoint', { p_jeton: jeton })
      .then((c) => actif && setEtat({ c, erreur: '' }))
      .catch(() => actif && setEtat({ c: null, erreur: 'Cette carte n’existe pas.' }));
    return () => { actif = false; };
  }, [donnees, jeton]);
  if (etat.erreur) return <div className="page-qr vitrine-publique"><section className="page-qr-bloc"><p>{etat.erreur}</p></section></div>;
  if (!etat.c) return <div className="ecran-centre" aria-busy="true">Chargement…</div>;
  const c = etat.c;
  const pret = c.tampons >= c.requis;
  return (
    <div className="page-qr vitrine-publique" style={{ '--page-qr-couleur': c.couleur || '#5a17d0' }}>
      <header className="page-qr-bloc page-qr-entete">
        {c.logo && <img src={c.logo} alt="" />}
        <h1>{c.etablissement}</h1>
        <p>Carte de fidélité de {c.prenom}</p>
      </header>
      <section className="page-qr-bloc carte-fidelite">
        <div className="carte-fidelite-tampons" role="img" aria-label={`${Math.min(c.tampons, c.requis)} tampons sur ${c.requis}`}>
          {Array.from({ length: c.requis }, (_, i) => <span key={i} className={i < c.tampons ? 'plein' : ''}>{i < c.tampons ? '★' : ''}</span>)}
        </div>
        <p className="carte-fidelite-texte"><strong>{c.tampons} / {c.requis}</strong> {pret ? '— votre cadeau est prêt ! Montrez cette page.' : `— encore ${c.requis - c.tampons} pour : ${c.recompense ?? 'votre cadeau'}`}</p>
        {c.recompenses > 0 && <p className="texte-doux">Cadeaux déjà reçus : {c.recompenses}</p>}
        {!c.actif && <p className="texte-doux">Le programme de fidélité est en pause pour l’instant.</p>}
      </section>
      <SignatureQrPoint className="page-qr-signature" visible={Boolean(c.signature)} />
    </div>
  );
}
