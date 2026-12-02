import React, { useState } from 'react';
import { useDonnees, useEspace } from '../noyau/espace.jsx';
import { Bouton, Champ, Erreur, Section, Squelette } from '../ui/composants.jsx';
import { fonctionAbsente } from './vitrine/PagesInfo.jsx';

// Ma page vitrine (QR Point, sprint 5, migration 20261201000400) : une page publique « #/p/<adresse> » qui réunit
// présentation, contacts, horaires, liens et les QR codes choisis. Un seul lien pour la bio Instagram ou WhatsApp.

export function adresseProposee(nom) {
  const a = String(nom ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return a.length >= 3 ? a : '';
}

export const adresseValide = (a) => /^[a-z0-9](-?[a-z0-9]){2,39}$/.test(a ?? '');

const VIDE = { adresse: '', actif: false, titre: '', description: '', whatsapp: '', telephone: '', email: '', lieu: '', horaires: '', couleur: '#5A17D0', liens: [], qr_visibles: [] };

export default function MaVitrine() {
  const { api, etablissement, notifier } = useEspace();
  const etab = etablissement.id;
  const { donnees, erreur, recharger } = useDonnees(async () => {
    const [vitrines, codes] = await Promise.all([
      api.lire('qrpoint_vitrines', { eq: { etablissement_id: etab } }),
      api.lire('qr_codes', { eq: { etablissement_id: etab }, ordre: ['nom'] }),
    ]);
    return { vitrine: vitrines?.[0] ?? null, codes: (codes ?? []).filter((q) => q.type !== 'wifi') };
  }, [etab]);
  const [f, setF] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreurEnvoi, setErreurEnvoi] = useState('');
  if (erreur && fonctionAbsente(erreur)) {
    return <Section titre="Ma page vitrine"><p className="texte-doux">La page vitrine arrive très bientôt dans votre espace.</p></Section>;
  }
  if (erreur) return <Erreur message={erreur} />;
  if (!donnees) return <Squelette lignes={6} />;
  if (!f) {
    const v = donnees.vitrine;
    const nom = etablissement.identite?.nom_commercial || etablissement.nom;
    setF(v ? { ...VIDE, ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x ?? VIDE[k] ?? ''])), liens: v.liens ?? [], qr_visibles: v.qr_visibles ?? [] }
      : { ...VIDE, adresse: adresseProposee(nom), titre: nom ?? '', couleur: etablissement.identite?.couleur_principale || VIDE.couleur });
    return null;
  }
  const maj = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const lien = `${window.location.origin}${window.location.pathname}#/p/${f.adresse}`;
  const enregistrer = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    setErreurEnvoi('');
    try {
      await api.rpc('enregistrer_vitrine_qrpoint', { p_etablissement_id: etab, p: f });
      notifier?.(f.actif ? 'Page vitrine enregistrée : elle est visible' : 'Page vitrine enregistrée (pas encore visible)');
      await recharger();
    } catch (err) {
      setErreurEnvoi(err.message);
    }
    setEnvoi(false);
  };
  const changerLien = (i, c) => setF({ ...f, liens: f.liens.map((l, k) => (k === i ? { ...l, ...c } : l)) });
  const basculerQr = (id) => setF({ ...f, qr_visibles: f.qr_visibles.includes(id) ? f.qr_visibles.filter((x) => x !== id) : [...f.qr_visibles, id] });
  return (
    <form className="qp-vitrine-editeur" onSubmit={enregistrer}>
      <Section titre="Ma page vitrine" sousTitre="Un seul lien pour tout : à mettre dans votre bio Instagram, votre statut WhatsApp ou sur votre carte de visite.">
        <label className="case-grande">
          <input type="checkbox" checked={f.actif} onChange={maj('actif')} />
          <span><strong>Page visible</strong><small className="bloc texte-doux">Sinon, personne ne peut l’ouvrir.</small></span>
        </label>
        <Champ libelle="Adresse de la page" aide={adresseValide(f.adresse) ? lien : '3 à 40 lettres sans accent, chiffres ou tirets (ex. chez-awa)'}
          erreur={f.adresse && !adresseValide(f.adresse) ? 'Adresse pas encore valable' : ''}>
          <input value={f.adresse} maxLength={40} onChange={(e) => setF({ ...f, adresse: e.target.value.toLowerCase() })} />
        </Champ>
        {donnees.vitrine?.actif && (
          <p className="qp-vitrine-lien">
            <a className="bouton secondaire" href={`#/p/${donnees.vitrine.adresse}`} target="_blank" rel="noopener noreferrer">Voir ma page</a>
            {navigator.clipboard && <Bouton type="button" icone="copier" onClick={() => navigator.clipboard.writeText(lien).then(() => notifier?.('Lien copié'))}>Copier le lien</Bouton>}
          </p>
        )}
      </Section>
      <Section titre="Présentation">
        <div className="grille-champs">
          <Champ libelle="Nom affiché"><input value={f.titre} maxLength={80} onChange={maj('titre')} /></Champ>
          <Champ libelle="Couleur"><input type="color" value={f.couleur || '#5A17D0'} onChange={(e) => setF({ ...f, couleur: e.target.value.toUpperCase() })} /></Champ>
        </div>
        <Champ libelle="Quelques mots sur vous"><textarea rows={3} maxLength={600} value={f.description} onChange={maj('description')} placeholder="Ex. : Le meilleur poulet braisé de Poto-Poto, depuis 2015." /></Champ>
      </Section>
      <Section titre="Contacts et horaires">
        <div className="grille-champs">
          <Champ libelle="WhatsApp"><input value={f.whatsapp} maxLength={25} onChange={maj('whatsapp')} placeholder="+242 06 123 45 67" /></Champ>
          <Champ libelle="Téléphone"><input value={f.telephone} maxLength={25} onChange={maj('telephone')} placeholder="+242 06 123 45 67" /></Champ>
          <Champ libelle="E-mail"><input type="email" value={f.email} maxLength={254} onChange={maj('email')} /></Champ>
        </div>
        <Champ libelle="Adresse du lieu"><input value={f.lieu} maxLength={200} onChange={maj('lieu')} placeholder="Ex. : avenue de la Paix, Brazzaville" /></Champ>
        <Champ libelle="Horaires"><textarea rows={2} maxLength={400} value={f.horaires} onChange={maj('horaires')} placeholder="Ex. : du lundi au samedi, 9 h – 20 h" /></Champ>
      </Section>
      <Section titre="Liens" sousTitre="Instagram, Facebook, TikTok, votre site… (12 au plus)">
        {f.liens.map((l, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={i} className="qp-vitrine-ligne">
            <input aria-label={`Nom du lien ${i + 1}`} value={l.libelle ?? ''} maxLength={40} placeholder="Instagram" onChange={(e) => changerLien(i, { libelle: e.target.value })} />
            <input aria-label={`Adresse du lien ${i + 1}`} value={l.url ?? ''} maxLength={300} placeholder="https://instagram.com/…" onChange={(e) => changerLien(i, { url: e.target.value })} />
            <button type="button" className="lien" onClick={() => setF({ ...f, liens: f.liens.filter((_, k) => k !== i) })}>Enlever</button>
          </div>
        ))}
        <Bouton type="button" icone="plus" disabled={f.liens.length >= 12} onClick={() => setF({ ...f, liens: [...f.liens, { libelle: '', url: '' }] })}>Ajouter un lien</Bouton>
      </Section>
      <Section titre="QR codes à montrer" sousTitre="Les QR Wi-Fi ne sont jamais montrés (le mot de passe resterait public).">
        {donnees.codes.length === 0 ? <p className="texte-doux">Aucun QR code pour l’instant.</p> : (
          <div className="qp-vitrine-qr">
            {donnees.codes.map((q) => (
              <label key={q.id} className="case"><input type="checkbox" checked={f.qr_visibles.includes(q.id)} onChange={() => basculerQr(q.id)} disabled={!q.actif} /> {q.nom}{!q.actif && ' (en pause)'}</label>
            ))}
          </div>
        )}
      </Section>
      <Erreur message={erreurEnvoi} />
      <div className="actions"><Bouton type="submit" variante="principal" chargement={envoi} disabled={!adresseValide(f.adresse)}>Enregistrer</Bouton></div>
    </form>
  );
}
