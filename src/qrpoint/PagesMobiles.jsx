import React from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { lienQr, lienQrImprime, TYPES_QR } from '../noyau/qr.js';
import { ImageQr } from '../modules/caisse/qrOutils.jsx';
import { Bouton, EmptyState, Erreur, Squelette } from '../ui/composants.jsx';

// Pages mobiles : la page que le client voit en scannant (constructeur de la plateforme, ConstructeurPageQr).
// Page éteinte = le scan mène directement à la destination du QR code, comme avant.
export default function PagesMobiles({ naviguer }) {
  const { api, etablissement } = useEspace();
  const etab = etablissement.id;
  const { donnees, chargement, erreur } = useDonnees(async () => {
    const [codes, pages] = await Promise.all([
      api.lire('qr_codes', { eq: { etablissement_id: etab }, ordre: ['cree_le'] }),
      api.lire('pages_qr', { eq: { etablissement_id: etab }, colonnes: ['qr_code_id', 'active', 'modifie_le'] }).catch(() => []),
    ]);
    return { codes: codes.filter((q) => q.type !== 'wifi'), pages: Object.fromEntries(pages.map((p) => [p.qr_code_id, p])) };
  }, [etab]);
  if (chargement && !donnees) return <Squelette lignes={6} />;
  if (erreur) return <Erreur message={erreur} />;
  const { codes, pages } = donnees;
  if (!codes.length) {
    return (
      <EmptyState icone="telephone" titre="Pas encore de QR code" texte="Une page mobile s’ouvre quand on scanne un de vos QR codes. Créez d’abord un QR code."
        action={<Bouton variante="principal" onClick={() => naviguer('qr-codes')}>Créer un QR code</Bouton>} />
    );
  }
  return (
    <div className="qp-pages">
      <p className="texte-doux">Allumez une page pour qu’un client voie, en scannant, votre logo, vos boutons (tarifs, menu, WhatsApp, appel, avis…), vos photos, vos réseaux et le Wi-Fi. Éteinte, le scan va directement à la destination du QR code.</p>
      <div className="qp-grille-pages">
        {codes.map((q) => {
          const page = pages[q.id];
          const allumee = Boolean(page?.active);
          return (
            <article key={q.id} className={`qp-carte qp-page ${q.actif ? '' : 'inactive'}`}>
              <div className="qp-telephone" aria-hidden="true">
                <div className="qp-qr-blanc"><ImageQr texte={lienQrImprime(q.jeton)} libelle={q.nom} style={q.style} /></div>
              </div>
              <div className="qp-page-corps">
                <strong>{q.nom}</strong>
                <small>{TYPES_QR[q.type]?.libelle ?? q.type}{q.actif ? '' : ' · en pause'}</small>
                <span className={`qp-etat ${allumee ? 'allume' : ''}`}>{allumee ? 'Page allumée' : page ? 'Page éteinte' : 'Pas encore de page'}</span>
                <div className="qp-actions">
                  <Bouton variante="principal" icone="crayon" onClick={() => naviguer(`qr-codes/page/${q.id}`)}>{page ? 'Modifier la page' : 'Créer la page'}</Bouton>
                  {allumee && <a className="bouton secondaire" href={lienQr(q.jeton)} target="_blank" rel="noopener noreferrer">Voir</a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
