import React, { useState } from 'react';
import { useDonnees, useEspace } from '../../noyau/espace.jsx';
import { formatDate } from '../../noyau/format.js';
import { Badge, Bouton, Champ, EmptyState, Erreur, Icone, Modale, PageHeader, Squelette } from '../../ui/composants.jsx';
import { tailleLisible } from '../../ui/communs.jsx';
import { COFFRE_DOCUMENTS, TYPES_DOCUMENTS, cheminDocument, controlerFichier, libelleType } from './mesDocuments.js';

// « Mes documents » : les PDF qu'Agence Elite remet au client (factures, reçus, devis, contrats, bilans…).
// Le super admin d'Agence Elite ajoute, change ou retire ; le patron et le gérant regardent et téléchargent.

function FormulaireDocument({ document: doc, onFermer, onFait }) {
  const { api, etablissement } = useEspace();
  const [v, setV] = useState({
    type: doc?.type ?? 'facture',
    titre: doc?.titre ?? '',
    date_document: doc?.date_document ?? new Date().toISOString().slice(0, 10),
  });
  const [fichier, setFichier] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const choisir = (e) => {
    const f = e.target.files?.[0] ?? null;
    const probleme = f ? controlerFichier(f) : '';
    setErreur(probleme);
    setFichier(probleme ? null : f);
    if (f && !probleme && !v.titre) setV((x) => ({ ...x, titre: f.name.replace(/\.[^.]+$/, '').slice(0, 120) }));
  };
  const valider = async (e) => {
    e.preventDefault();
    if (!doc && !fichier) {
      setErreur('Choisissez le fichier PDF à mettre.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    let chemin = null;
    try {
      const infos = { ...v, titre: v.titre.trim() };
      if (fichier) {
        chemin = cheminDocument(etablissement.id, fichier);
        await api.stockage.envoyer(COFFRE_DOCUMENTS, chemin, fichier, fichier.type);
        Object.assign(infos, { chemin, nom_fichier: fichier.name.slice(0, 160).replace(/[<>/\\]/g, '-'), type_mime: fichier.type, taille: fichier.size });
      }
      if (doc) {
        const ancien = await api.rpc('modifier_document_client', { p_document_id: doc.id, p: infos });
        if (ancien) await api.stockage.retirer(COFFRE_DOCUMENTS, [ancien]).catch(() => {});
      } else {
        await api.rpc('ajouter_document_client', { p_etablissement_id: etablissement.id, p: infos });
      }
      onFait(doc ? 'Document modifié' : 'Document ajouté');
    } catch (err) {
      // Le fichier envoyé sans fiche ne doit pas rester dans le coffre.
      if (chemin) await api.stockage.retirer(COFFRE_DOCUMENTS, [chemin]).catch(() => {});
      setErreur(err.message);
      setEnvoi(false);
    }
  };
  return (
    <Modale titre={doc ? 'Modifier le document' : 'Ajouter un document'} onFermer={onFermer}>
      <form className="formulaire" onSubmit={valider}>
        <Champ libelle={doc ? 'Nouveau fichier (laisser vide pour garder l’actuel)' : 'Fichier PDF'} aide="PDF, ou photo JPG / PNG. 20 Mo au plus.">
          <input type="file" accept="application/pdf,image/png,image/jpeg" onChange={choisir} required={!doc} />
        </Champ>
        <Champ libelle="Sorte de document">
          <select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>
            {TYPES_DOCUMENTS.map(([id, libelle]) => <option key={id} value={id}>{libelle}</option>)}
          </select>
        </Champ>
        <Champ libelle="Nom du document" aide="Exemple : Facture de décembre 2026">
          <input value={v.titre} onChange={(e) => setV({ ...v, titre: e.target.value })} required maxLength={120} />
        </Champ>
        <Champ libelle="Date du document">
          <input type="date" value={v.date_document} onChange={(e) => setV({ ...v, date_document: e.target.value })} required />
        </Champ>
        <Erreur message={erreur} />
        <div className="actions">
          <Bouton type="button" onClick={onFermer}>Annuler</Bouton>
          <Bouton type="submit" variante="principal" chargement={envoi}>{doc ? 'Enregistrer' : 'Ajouter'}</Bouton>
        </div>
      </form>
    </Modale>
  );
}

function ConfirmerSuppression({ document: doc, onFermer, onFait }) {
  const { api } = useEspace();
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const supprimer = async () => {
    setEnvoi(true);
    try {
      const chemin = await api.rpc('supprimer_document_client', { p_document_id: doc.id });
      if (chemin) await api.stockage.retirer(COFFRE_DOCUMENTS, [chemin]).catch(() => {});
      onFait('Document retiré');
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  };
  return (
    <Modale titre="Retirer ce document ?" onFermer={onFermer}>
      <p>« {doc.titre} » ne sera plus visible par le client. Ce choix est définitif.</p>
      <Erreur message={erreur} />
      <div className="actions">
        <Bouton type="button" onClick={onFermer}>Annuler</Bouton>
        <Bouton type="button" variante="danger" chargement={envoi} onClick={supprimer}>Retirer</Bouton>
      </div>
    </Modale>
  );
}

export default function MesDocuments() {
  const { api, etablissement, roleEditeur, notifier } = useEspace();
  const superAdmin = roleEditeur === 'super_admin';
  const enLigne = Boolean(api?.stockage);
  const [filtre, setFiltre] = useState('');
  const [edition, setEdition] = useState(null);
  const [suppression, setSuppression] = useState(null);
  const [erreurOuverture, setErreurOuverture] = useState('');
  const { donnees, erreur, recharger } = useDonnees(
    () => (enLigne ? api.lire('documents_client', { eq: { etablissement_id: etablissement.id }, ordre: ['date_document', 'desc'] }) : Promise.resolve([])),
    [etablissement.id, enLigne],
  );
  const liste = (donnees ?? []).filter((d) => !filtre || d.type === filtre);
  const typesPresents = TYPES_DOCUMENTS.filter(([id]) => (donnees ?? []).some((d) => d.type === id));

  const ouvrir = async (doc, telecharger) => {
    setErreurOuverture('');
    // L'onglet est ouvert tout de suite (sinon le téléphone bloque la fenêtre), puis reçoit le lien signé.
    const onglet = telecharger ? null : window.open('', '_blank');
    try {
      const lien = await api.stockage.lienSigne(COFFRE_DOCUMENTS, doc.chemin, 300, telecharger ? doc.nom_fichier : false);
      if (onglet) onglet.location.href = lien;
      else window.location.assign(lien);
    } catch (err) {
      onglet?.close();
      setErreurOuverture(`Le document n’a pas pu s’ouvrir : ${err.message}`);
    }
  };
  const fait = (texte) => {
    setEdition(null);
    setSuppression(null);
    notifier(texte);
    recharger();
  };

  return (
    <div className="page mes-documents">
      <PageHeader
        titre="Mes documents"
        sousTitre={superAdmin ? 'Les documents que vous mettez ici sont visibles par le patron et le gérant.' : 'Vos factures, reçus, devis et contrats remis par Agence Elite.'}
        actions={superAdmin && enLigne && <Bouton variante="principal" icone="plus" onClick={() => setEdition({})}>Ajouter un document</Bouton>}
      />
      {!enLigne && <div className="bandeau info">Les documents s’ouvrent seulement dans la version en ligne.</div>}
      <Erreur message={erreur || erreurOuverture} />
      {!donnees && !erreur && <Squelette />}
      {typesPresents.length > 1 && (
        <div className="repartition" role="group" aria-label="Sorte de document">
          <button type="button" className={`puce-filtre ${filtre ? '' : 'actif'}`} aria-pressed={!filtre} onClick={() => setFiltre('')}>Tous</button>
          {typesPresents.map(([id, libelle]) => (
            <button key={id} type="button" className={`puce-filtre ${filtre === id ? 'actif' : ''}`} aria-pressed={filtre === id} onClick={() => setFiltre(id)}>{libelle}</button>
          ))}
        </div>
      )}
      {donnees && !liste.length && (
        <EmptyState
          titre="Aucun document pour le moment"
          texte={superAdmin ? 'Cliquez sur « Ajouter un document » pour en mettre un.' : 'Agence Elite mettra ici vos factures, reçus et autres documents.'}
          icone="document"
        />
      )}
      {liste.length > 0 && (
        <div className="liste-simple liste-documents">
          {liste.map((d) => (
            <div key={d.id} className="liste-ligne">
              <Icone nom="document" taille={18} />
              <span className="document-infos">
                <button type="button" className="lien" onClick={() => ouvrir(d, false)}><strong>{d.titre}</strong></button>
                <small className="texte-doux bloc">{[formatDate(d.date_document), tailleLisible(d.taille)].join(' · ')}</small>
              </span>
              <Badge>{libelleType(d.type)}</Badge>
              <span className="document-actions">
                <Bouton icone="oeil" onClick={() => ouvrir(d, false)}>Voir</Bouton>
                <Bouton icone="telecharger" onClick={() => ouvrir(d, true)}>Télécharger</Bouton>
                {superAdmin && <Bouton icone="crayon" onClick={() => setEdition({ document: d })}>Modifier</Bouton>}
                {superAdmin && <Bouton variante="danger" onClick={() => setSuppression(d)}>Retirer</Bouton>}
              </span>
            </div>
          ))}
        </div>
      )}
      {edition && <FormulaireDocument document={edition.document} onFermer={() => setEdition(null)} onFait={fait} />}
      {suppression && <ConfirmerSuppression document={suppression} onFermer={() => setSuppression(null)} onFait={fait} />}
    </div>
  );
}
