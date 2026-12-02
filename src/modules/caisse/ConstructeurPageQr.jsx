// Constructeur de la page mobile d'un QR code (demande de Juste, 2026-10-23) : blocs à ajouter, ranger, remplir,
// aperçu dans un téléphone, page allumée ou éteinte. Enregistré par enregistrer_page_qr (migration 20261023200160).
import React, { useState } from 'react';
import { useDonnees, useEspace } from '../../noyau/espace.jsx';
import { Bouton, Champ, Erreur, Icone, lireImageReduite, Modale, PageHeader, Squelette } from '../../ui/composants.jsx';
import { PageQr } from '../../public/PageQr.jsx';
import { MODELES_PAGES, blocsModele, resteDesExemples } from '../../qrpoint/modelesPages.js';
import { EXEMPLE_CODE, MAX_CSS, MAX_HTML, refusCode } from '../../qrpoint/codePage.js';
import { ACTIONS_BOUTON, ajouter, JOURS_SEMAINE, MAX_PHOTOS_GALERIE, CLE_SANS_RAYON, deplacer, deplacerVers, dupliquer, MAX_BLOCS, pageDeDepart, RESEAUX, retirer, titreCarteParDefaut, TYPES_BLOCS } from './pageQr.js';
import '../recus/recu.css';

function ChampsBloc({ bloc, changer, rayons = [] }) {
  const texte = (cle, libelle, max, props = {}) => (
    <Champ libelle={libelle} aide={props.aide}>
      {props.long
        ? <textarea rows={3} maxLength={max} value={bloc[cle] ?? ''} placeholder={props.placeholder} onChange={(e) => changer({ [cle]: e.target.value })} />
        : <input maxLength={max} value={bloc[cle] ?? ''} placeholder={props.placeholder} onChange={(e) => changer({ [cle]: e.target.value })} />}
    </Champ>
  );
  const coche = (cle, libelle) => (
    <label className="case"><input type="checkbox" checked={Boolean(bloc[cle])} onChange={(e) => changer({ [cle]: e.target.checked })} /> {libelle}</label>
  );
  switch (bloc.type) {
    case 'entete':
      return (<>{texte('titre', 'Titre', 80)}{texte('texte', 'Petite phrase', 600, { placeholder: 'Ex. : Ouvert tous les jours, 24 h/24' })}{coche('logo', 'Montrer mon logo')}</>);
    case 'texte':
      return (<>{texte('titre', 'Titre (facultatif)', 80)}{texte('texte', 'Texte', 600, { long: true, placeholder: 'Horaires, adresse, soirée du vendredi…' })}</>);
    case 'bouton':
      return (
        <>
          {texte('libelle', 'Texte du bouton', 40)}
          <Champ libelle="Ce que le bouton ouvre">
            <select value={bloc.action} onChange={(e) => changer({ action: e.target.value, valeur: '' })}>
              {ACTIONS_BOUTON.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Champ>
          {['whatsapp', 'appel'].includes(bloc.action) && texte('valeur', 'Numéro (avec l’indicatif du pays)', 25, { placeholder: '+242 06 123 45 67' })}
          {bloc.action === 'whatsapp' && texte('texte', 'Message tout prêt', 600, {
            long: true, placeholder: 'Bonjour ! Je viens de scanner votre QR code…',
            aide: 'Le client touche le bouton : WhatsApp s’ouvre avec ce message déjà écrit. Il n’a plus qu’à appuyer sur Envoyer.',
          })}
          {bloc.action === 'lien' && texte('valeur', 'Adresse du lien', 300, { placeholder: 'https://instagram.com/…' })}
        </>
      );
    case 'menu':
      return <ReglagesMenu bloc={bloc} changer={changer} rayons={rayons} champTitre={texte('titre', 'Titre', 80)} />;
    case 'formulaire':
      return (
        <>
          {texte('titre', 'Titre', 80)}
          {texte('texte', 'Petite phrase', 600, { long: true })}
          <p className="texte-doux petit">Toujours demandés : nom et numéro. En plus :</p>
          <div className="cases-infos">{coche('anniversaire', 'Anniversaire')}{coche('email', 'E-mail')}{coche('message', 'Un mot')}</div>
          {texte('bouton', 'Texte du bouton', 40)}
          {texte('merci', 'Message après l’envoi', 200)}
        </>
      );
    case 'reseaux':
      return (
        <>
          {texte('titre', 'Titre', 80)}
          <p className="texte-doux petit">Remplissez seulement vos réseaux. Les autres ne s’affichent pas.</p>
          {RESEAUX.map(([cle, nom, exemple]) => <React.Fragment key={cle}>{texte(cle, nom, cle === 'whatsapp' ? 25 : 300, { placeholder: exemple })}</React.Fragment>)}
        </>
      );
    case 'liste':
      return <ReglagesListe bloc={bloc} changer={changer} champTitre={texte('titre', 'Titre', 80, { placeholder: 'Nos tarifs, Nos services, Notre carte…' })} />;
    case 'wifi':
      return (
        <>
          {texte('titre', 'Titre', 80)}
          {texte('reseau', 'Nom du Wi-Fi', 64, { placeholder: 'TheDream-Clients' })}
          {texte('mot_de_passe', 'Mot de passe', 64, { placeholder: 'Laissez vide si le Wi-Fi est ouvert' })}
        </>
      );
    case 'galerie':
      return <ReglagesGalerie bloc={bloc} changer={changer} champTitre={texte('titre', 'Titre (facultatif)', 80)} />;
    case 'video':
      return (
        <>
          {texte('titre', 'Titre (facultatif)', 80)}
          {texte('lien', 'Lien de la vidéo', 300, { placeholder: 'https://youtube.com/watch?v=…', aide: 'Copiez le lien de votre vidéo YouTube, TikTok, Facebook ou Instagram. Le client la regarde sur la plateforme.' })}
          {texte('texte', 'Petite phrase (facultatif)', 600)}
        </>
      );
    case 'horaires':
      return <ReglagesLignes bloc={bloc} changer={changer} champTitre={texte('titre', 'Titre', 80)} cle="lignes" max={14}
        champs={[['jour', 'Jour', 30, 'Lundi'], ['heures', 'Heures', 40, '08:00 – 20:00 ou Fermé']]}
        vide={{ jour: '', heures: '' }} ajouter="Ajouter une ligne" apres={texte('texte', 'Remarque (facultatif)', 600, { placeholder: 'Ex. : ouvert les jours fériés' })} />;
    case 'carte':
      return (
        <>
          {texte('titre', 'Titre', 80)}
          {texte('adresse', 'Adresse ou quartier', 200, { placeholder: 'Avenue …, quartier …, ville' })}
          {texte('lien', 'Lien Google Maps (facultatif)', 300, { placeholder: 'https://maps.app.goo.gl/…', aide: 'Sans lien, le bouton « Itinéraire » cherche votre adresse dans Google Maps.' })}
          {texte('texte', 'Repère (facultatif)', 600, { placeholder: 'Ex. : en face de la pharmacie' })}
        </>
      );
    case 'faq':
      return <ReglagesLignes bloc={bloc} changer={changer} champTitre={texte('titre', 'Titre', 80)} cle="questions" max={20}
        champs={[['q', 'Question', 160, 'Livrez-vous à domicile ?'], ['r', 'Réponse', 600, 'Oui, dans tout Pointe-Noire.']]}
        vide={{ q: '', r: '' }} ajouter="Ajouter une question" />;
    case 'coupon':
      return (
        <>
          {texte('titre', 'L’offre', 80, { placeholder: '-10 % sur votre première visite' })}
          {texte('texte', 'Comment en profiter', 600, { placeholder: 'Montrez ce coupon à la caisse.' })}
          {texte('code', 'Code (facultatif)', 30, { placeholder: 'BIENVENUE' })}
          {texte('validite', 'Validité (facultatif)', 60, { placeholder: 'jusqu’au 31 décembre' })}
          <p className="texte-doux petit">Le client montre le coupon sur son téléphone : c’est vous qui l’acceptez à la caisse.</p>
        </>
      );
    default:
      return null;
  }
}

// Galerie : photos réduites sur le téléphone (720 px, JPEG) avant l'enregistrement, 6 au plus.
function ReglagesGalerie({ bloc, changer, champTitre }) {
  const photos = Array.isArray(bloc.photos) ? bloc.photos : [];
  const [erreur, setErreur] = useState('');
  const ajouterPhotos = async (fichiers) => {
    setErreur('');
    const place = MAX_PHOTOS_GALERIE - photos.length;
    const choisis = [...fichiers].filter((f) => f.type.startsWith('image/')).slice(0, place);
    try {
      const nouvelles = [];
      for (const f of choisis) {
        let image = await lireImageReduite(f, 720);
        if (image.length > 150000) image = await lireImageReduite(f, 480);
        if (image.length <= 150000) nouvelles.push(image);
      }
      changer({ photos: [...photos, ...nouvelles] });
      if (fichiers.length > place) setErreur(`${MAX_PHOTOS_GALERIE} photos au plus.`);
    } catch (e) {
      setErreur(e.message);
    }
  };
  return (
    <>
      {champTitre}
      <div className="bloc-galerie-photos">
        {photos.map((src, i) => (
          <figure key={i}>
            <img src={src} alt={`Photo ${i + 1}`} />
            <button type="button" className="lien" onClick={() => changer({ photos: photos.filter((_, k) => k !== i) })}>Enlever</button>
          </figure>
        ))}
      </div>
      {photos.length < MAX_PHOTOS_GALERIE && (
        <label className="bouton">
          <input type="file" accept="image/*" multiple className="sr-only" aria-label="Ajouter des photos" onChange={(e) => { ajouterPhotos(e.target.files ?? []); e.target.value = ''; }} />
          Ajouter des photos ({photos.length}/{MAX_PHOTOS_GALERIE})
        </label>
      )}
      <Erreur message={erreur} />
    </>
  );
}

// Lignes répétées (horaires, questions) : chaque ligne a les mêmes champs, on en ajoute ou on en enlève.
function ReglagesLignes({ bloc, changer, champTitre, cle, champs, vide, max, ajouter: libelleAjouter, apres }) {
  const lignes = Array.isArray(bloc[cle]) ? bloc[cle] : [];
  const ecrire = (liste) => changer({ [cle]: liste });
  return (
    <>
      {champTitre}
      {lignes.map((l, j) => (
        <div key={j} className="bloc-liste-ligne">
          {champs.map(([c, libelle, taille, exemple]) => (
            c === 'r'
              ? <textarea key={c} className="bloc-liste-detail" rows={2} aria-label={`${libelle}, ligne ${j + 1}`} maxLength={taille} value={l[c] ?? ''} placeholder={exemple} onChange={(e) => ecrire(lignes.map((x, k) => (k === j ? { ...x, [c]: e.target.value } : x)))} />
              : <input key={c} aria-label={`${libelle}, ligne ${j + 1}`} maxLength={taille} value={l[c] ?? ''} placeholder={exemple} list={c === 'jour' ? 'jours-semaine' : undefined} onChange={(e) => ecrire(lignes.map((x, k) => (k === j ? { ...x, [c]: e.target.value } : x)))} />
          ))}
          <button type="button" className="lien" aria-label={`Enlever la ligne ${j + 1}`} onClick={() => ecrire(lignes.filter((_, k) => k !== j))}>Enlever</button>
        </div>
      ))}
      <datalist id="jours-semaine">{JOURS_SEMAINE.map((j) => <option key={j} value={j} />)}</datalist>
      <Bouton type="button" icone="plus" disabled={lignes.length >= max} onClick={() => ecrire([...lignes, { ...vide }])}>{libelleAjouter}</Bouton>
      {apres}
    </>
  );
}

// Liste avec prix (tarifs, services, menu écrit à la main) : des parties, chacune avec ses lignes nom / prix / détail.
// Le prix est un texte libre (« 15 000 F », « dès 5 000 F », « sur devis »).
function ReglagesListe({ bloc, changer, champTitre }) {
  const sections = Array.isArray(bloc.sections) && bloc.sections.length ? bloc.sections : [{ titre: '', lignes: [] }];
  const ecrire = (liste) => changer({ sections: liste });
  const changerPartie = (i, c) => ecrire(sections.map((s, k) => (k === i ? { ...s, ...c } : s)));
  const changerLigne = (i, j, c) => changerPartie(i, { lignes: (sections[i].lignes ?? []).map((l, k) => (k === j ? { ...l, ...c } : l)) });
  return (
    <>
      {champTitre}
      {sections.map((s, i) => (
        <fieldset key={i} className="bloc-liste-partie">
          <legend>Partie {i + 1}</legend>
          <Champ libelle="Titre de la partie (facultatif)">
            <input maxLength={60} value={s.titre ?? ''} placeholder="Ex. : Coiffure, Boissons, Livraison…" onChange={(e) => changerPartie(i, { titre: e.target.value })} />
          </Champ>
          {(s.lignes ?? []).map((l, j) => (
            <div key={j} className="bloc-liste-ligne">
              <input aria-label={`Nom, ligne ${j + 1}`} maxLength={80} value={l.nom ?? ''} placeholder="Nom" onChange={(e) => changerLigne(i, j, { nom: e.target.value })} />
              <input aria-label={`Prix, ligne ${j + 1}`} maxLength={30} value={l.prix ?? ''} placeholder="Prix" onChange={(e) => changerLigne(i, j, { prix: e.target.value })} />
              <button type="button" className="lien" aria-label={`Enlever la ligne ${j + 1}`} onClick={() => changerPartie(i, { lignes: s.lignes.filter((_, k) => k !== j) })}>Enlever</button>
              <input className="bloc-liste-detail" aria-label={`Détail, ligne ${j + 1}`} maxLength={160} value={l.detail ?? ''} placeholder="Détail (facultatif)" onChange={(e) => changerLigne(i, j, { detail: e.target.value })} />
            </div>
          ))}
          <div className="actions">
            <Bouton type="button" icone="plus" disabled={(s.lignes ?? []).length >= 60} onClick={() => changerPartie(i, { lignes: [...(s.lignes ?? []), { nom: '', prix: '', detail: '' }] })}>Ajouter une ligne</Bouton>
            {sections.length > 1 && <button type="button" className="lien" onClick={() => ecrire(sections.filter((_, k) => k !== i))}>Enlever la partie</button>}
          </div>
        </fieldset>
      ))}
      <Bouton type="button" icone="plus" disabled={sections.length >= 20} onClick={() => ecrire([...sections, { titre: '', lignes: [{ nom: '', prix: '', detail: '' }] }])}>Ajouter une partie</Bouton>
    </>
  );
}

// Menu en cartes (Juste, 2026-10-24) : une carte par rayon ; ici on choisit le titre de chaque carte, les rayons
// montrés et leur ordre. Les photos se mettent dans Articles › Catégories (rayon) et dans la fiche de chaque article.
function ReglagesMenu({ bloc, changer, rayons, champTitre }) {
  const cartes = bloc.cartes ?? {};
  const ordre = [...rayons].sort((a, b) => {
    const o = bloc.ordre ?? [];
    const ia = o.indexOf(a.id); const ib = o.indexOf(b.id);
    return (ia < 0 ? o.length : ia) - (ib < 0 ? o.length : ib) || a.position - b.position;
  });
  const changerCarte = (id, c) => {
    const une = { ...(cartes[id] ?? {}), ...c };
    if (!une.titre) delete une.titre;
    if (!une.cache) delete une.cache;
    const toutes = { ...cartes, [id]: une };
    if (!Object.keys(une).length) delete toutes[id];
    changer({ cartes: toutes });
  };
  const bouger = (i, sens) => {
    const ids = ordre.map((r) => r.id);
    const j = i + sens;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    changer({ ordre: ids });
  };
  return (
    <>
      {champTitre}
      <Champ libelle="Comment montrer le menu">
        <select value={bloc.affichage === 'liste' ? 'liste' : 'cartes'} onChange={(e) => changer({ affichage: e.target.value })}>
          <option value="cartes">En cartes : une carte par rayon, avec photo (conseillé)</option>
          <option value="liste">En liste : tous les articles l’un sous l’autre</option>
        </select>
      </Champ>
      <label className="case"><input type="checkbox" checked={bloc.recherche !== false} onChange={(e) => changer({ recherche: e.target.checked })} /> Barre « Chercher une boisson, un plat… »</label>
      {ordre.length > 0 ? (
        <div className="reglages-cartes-menu">
          <p className="texte-doux petit">Vos rayons (catégories d’articles). Changez le titre de la carte, cachez un rayon ou changez l’ordre. La caisse ne change pas.</p>
          {ordre.map((r, i) => (
            <div key={r.id} className={`reglage-carte-menu ${cartes[r.id]?.cache ? 'cachee' : ''}`}>
              <span className="reglage-carte-ordre">
                <button type="button" aria-label={`Monter ${r.nom}`} disabled={i === 0} onClick={() => bouger(i, -1)}>↑</button>
                <button type="button" aria-label={`Descendre ${r.nom}`} disabled={i === ordre.length - 1} onClick={() => bouger(i, 1)}>↓</button>
              </span>
              <span className="reglage-carte-nom">
                <input aria-label={`Titre de la carte ${r.nom}`} maxLength={60} value={cartes[r.id]?.titre ?? ''} placeholder={titreCarteParDefaut(r.nom)}
                  onChange={(e) => changerCarte(r.id, { titre: e.target.value })} />
                <small className="texte-doux">{r.nom} · {r.articles.length} article(s){r.photo ? ' · avec photo' : ''}</small>
              </span>
              <label className="case"><input type="checkbox" checked={!cartes[r.id]?.cache} onChange={(e) => changerCarte(r.id, { cache: !e.target.checked })} /> Montrer</label>
            </div>
          ))}
          <p className="texte-doux petit">Photo d’un rayon : Articles › Catégories › Modifier. Photo d’un article : sa fiche dans Articles.</p>
        </div>
      ) : <p className="texte-doux petit">Montre les articles « visibles sur le menu » (Articles), rangés par rayon, avec leur prix.</p>}
    </>
  );
}

// Menu de l'aperçu, rangé comme celui que voit le client (page_qr_publique).
function menuApercu(articles, categories) {
  const parId = Object.fromEntries((categories ?? []).map((c) => [c.id, c]));
  const groupes = new Map();
  for (const a of articles ?? []) {
    if (!(Number(a.prix_vente) > 0) || a.disponible === false || a.epuise) continue;
    const c = parId[a.categorie_id];
    if (a.categorie_id && c && !c.actif) continue;
    const cle = c ? c.id : CLE_SANS_RAYON;
    if (!groupes.has(cle)) groupes.set(cle, { id: cle, nom: c?.nom ?? 'Autres', description: c?.description ?? null, photo: c?.photo ?? null, ordre: c?.ordre ?? null, articles: [] });
    groupes.get(cle).articles.push({ id: a.id, nom: a.variante ? `${a.nom} — ${a.variante}` : a.nom, prix: a.prix_vente, description: a.description ?? null, photo: a.photo ?? null });
  }
  return [...groupes.values()].sort((x, y) => (x.ordre ?? 1e9) - (y.ordre ?? 1e9) || x.nom.localeCompare(y.nom, 'fr'));
}

export function ConstructeurPageQr({ qr, onFermer, onFait, pleinePage = false }) {
  const { api, etablissement } = useEspace();
  // QR Point : pas de catalogue d'articles (refusé par la base), donc pas de bloc « Menu » tiré des articles.
  const sansArticles = etablissement.solution_id === 'qrpoint';
  const { donnees, chargement, erreur } = useDonnees(async () => {
    const [pages, articles, categories, codes, codePermis] = await Promise.all([
      api.lire('pages_qr', { eq: { qr_code_id: qr.id } }).catch(() => []),
      api.lire('articles', { eq: { etablissement_id: etablissement.id, actif: true, visible_menu: true }, ordre: ['nom'], limite: 300 }).catch(() => []),
      api.lire('categories_articles', { eq: { etablissement_id: etablissement.id }, ordre: ['ordre'] }).catch(() => []),
      // Mode code (QR Point seulement) : null si la base ne le connaît pas encore (le panneau ne s'affiche pas).
      sansArticles ? api.lire('pages_qr_code', { eq: { qr_code_id: qr.id } }).catch(() => null) : null,
      sansArticles ? api.rpc('qrpoint_fonction_permise', { p_etablissement_id: etablissement.id, p_fonction: 'pages.code' }).catch(() => false) : false,
    ]);
    return {
      page: pages[0] ?? null, menu: menuApercu(articles, categories.filter((c) => !c.archivee_le)),
      code: codes ? (codes[0] ?? { html: '', css: '', actif: false }) : null, codePermis: codePermis === true,
    };
  }, [qr.id]);
  const [etat, setEtat] = useState(null);
  const [ouvert, setOuvert] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [erreurEnvoi, setErreurEnvoi] = useState('');
  // Glisser-déposer : bloc pris et place survolée. Modèles (QR Point) : panneau ouvert et page d'avant (pour annuler).
  const [glisse, setGlisse] = useState(null);
  const [survol, setSurvol] = useState(null);
  const [modeles, setModeles] = useState(false);
  const [avantModele, setAvantModele] = useState(null);
  const [code, setCode] = useState(null);
  if (donnees && !etat) {
    const p = donnees.page;
    setEtat({
      active: p ? p.active : true,
      couleur: p?.couleur ?? etablissement.identite?.couleur_principale ?? '#1F6FEB',
      blocs: p?.blocs?.length ? p.blocs : pageDeDepart(qr, etablissement.identite?.nom_commercial || etablissement.nom, { sansArticles }),
    });
    if (donnees.code) setCode({ html: donnees.code.html ?? '', css: donnees.code.css ?? '', actif: Boolean(donnees.code.actif) });
  }
  const refus = code ? refusCode(code.html, code.css) : null;
  const codeChange = code && donnees?.code && (code.html !== (donnees.code.html ?? '') || code.css !== (donnees.code.css ?? '') || code.actif !== Boolean(donnees.code.actif));
  const changerBloc = (i, changement) => setEtat((e) => ({ ...e, blocs: e.blocs.map((b, k) => (k === i ? { ...b, ...changement } : b)) }));
  const enregistrer = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    setErreurEnvoi('');
    try {
      if (codeChange && refus) throw new Error(refus);
      await api.rpc('enregistrer_page_qr', { p_qr_code_id: qr.id, p: etat });
      if (codeChange && donnees.codePermis) await api.rpc('enregistrer_code_page_qr', { p_qr_code_id: qr.id, p: code });
      onFait(etat.active ? `Page de « ${qr.nom} » enregistrée : les clients la voient en scannant` : `Page de « ${qr.nom} » enregistrée (éteinte)`);
    } catch (err) {
      setErreurEnvoi(err.message);
      setEnvoi(false);
    }
  };
  const appliquerModele = (id) => {
    const blocs = blocsModele(id, { nom: etablissement.identite?.nom_commercial || etablissement.nom, numero: etablissement.identite?.telephone });
    if (!blocs) return;
    setAvantModele(etat.blocs);
    setEtat({ ...etat, blocs });
    setOuvert(0);
    setModeles(false);
  };
  const deposer = (i) => {
    if (glisse != null && glisse !== i) {
      setEtat((e) => ({ ...e, blocs: deplacerVers(e.blocs, glisse, i) }));
      setOuvert(i);
    }
    setGlisse(null);
    setSurvol(null);
  };
  const apercuMenu = donnees?.menu ?? [];
  const rayons = apercuMenu.map((r, position) => ({ ...r, position }));

  const contenu = (
    <>
      {chargement && !donnees && <Squelette />}
      <Erreur message={erreur} />
      {etat && (
        <form className="constructeur-page-qr" onSubmit={enregistrer}>
          <div className="formulaire">
            <p className="texte-doux">Ce que le client voit quand il scanne ce QR code. Le QR code déjà imprimé ne change pas.</p>
            <label className="case-grande">
              <input type="checkbox" checked={etat.active} onChange={(e) => setEtat({ ...etat, active: e.target.checked })} />
              <span><strong>Page allumée</strong><small className="bloc texte-doux">Éteinte : le client part directement vers la destination du QR code, comme avant.</small></span>
            </label>
            <Champ libelle="Couleur de la page"><input type="color" value={etat.couleur} onChange={(e) => setEtat({ ...etat, couleur: e.target.value.toUpperCase() })} /></Champ>
            {sansArticles && (
              <div className="modeles-page">
                <div className="modeles-page-tete">
                  <Bouton type="button" icone="editeur" aria-expanded={modeles} onClick={() => setModeles((x) => !x)}>Partir d’un modèle</Bouton>
                  {avantModele && <button type="button" className="lien" onClick={() => { setEtat({ ...etat, blocs: avantModele }); setAvantModele(null); }}>Revenir à ma page d’avant</button>}
                </div>
                {modeles && (
                  <div className="modeles-page-liste" role="group" aria-label="Modèles de page">
                    <p className="texte-doux petit">Le modèle remplace les blocs ci-dessous. Vous pourrez revenir en arrière tant que vous n’avez pas enregistré.</p>
                    {MODELES_PAGES.map((m) => (
                      <button key={m.id} type="button" className="carte-ajout-bloc" onClick={() => appliquerModele(m.id)}>
                        <span aria-hidden="true">{m.icone}</span> {m.nom}<small>{m.phrase}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {resteDesExemples(etat.blocs) && <p className="alerte-exemples" role="note">Il reste des textes « Exemple » : remplacez-les par vos vrais textes et prix avant d’enregistrer.</p>}
            <ol className="blocs-ticket">
              {etat.blocs.map((b, i) => (
                <li key={i} className={`bloc-ticket ${glisse === i ? 'glisse' : ''} ${survol === i && glisse !== i ? 'survol' : ''}`}
                  onDragOver={(e) => { if (glisse != null) { e.preventDefault(); setSurvol(i); } }}
                  onDrop={(e) => { e.preventDefault(); deposer(i); }}>
                  <div className="bloc-ticket-tete">
                    <span className="poignee-bloc" draggable title="Glisser pour ranger" aria-hidden="true"
                      onDragStart={(e) => { setGlisse(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); }}
                      onDragEnd={() => { setGlisse(null); setSurvol(null); }}>⠿</span>
                    <button type="button" className="lien" aria-expanded={ouvert === i} onClick={() => setOuvert(ouvert === i ? -1 : i)}>
                      <strong>{TYPES_BLOCS[b.type]?.libelle}</strong>{b.titre || b.libelle ? ` · ${b.titre || b.libelle}` : ''}
                    </button>
                    <span className="bloc-ticket-actions">
                      <button type="button" aria-label={`Monter : ${TYPES_BLOCS[b.type]?.libelle}`} disabled={i === 0} onClick={() => { setEtat({ ...etat, blocs: deplacer(etat.blocs, i, -1) }); setOuvert(i - 1); }}>↑</button>
                      <button type="button" aria-label={`Descendre : ${TYPES_BLOCS[b.type]?.libelle}`} disabled={i === etat.blocs.length - 1} onClick={() => { setEtat({ ...etat, blocs: deplacer(etat.blocs, i, 1) }); setOuvert(i + 1); }}>↓</button>
                      {b.type !== 'formulaire' && (
                        <button type="button" aria-label={`Copier : ${TYPES_BLOCS[b.type]?.libelle}`} title="Copier ce bloc" disabled={etat.blocs.length >= MAX_BLOCS}
                          onClick={() => { setEtat({ ...etat, blocs: dupliquer(etat.blocs, i) }); setOuvert(i + 1); }}>⧉</button>
                      )}
                      <button type="button" aria-label={`Enlever : ${TYPES_BLOCS[b.type]?.libelle}`} onClick={() => { setEtat({ ...etat, blocs: retirer(etat.blocs, i) }); setOuvert(-1); }}>✕</button>
                    </span>
                  </div>
                  {ouvert === i && <ChampsBloc bloc={b} rayons={rayons} changer={(c) => changerBloc(i, c)} />}
                </li>
              ))}
            </ol>
            {code && (
              <details className="mode-code">
                <summary><strong>Mode code</strong> <small className="texte-doux">HTML et CSS, sous vos blocs</small>{!donnees.codePermis && <span className="mode-code-premium">À activer</span>}</summary>
                {!donnees.codePermis ? (
                  <p className="texte-doux">Écrivez une partie de votre page en HTML et CSS, pour un design tout à fait à vous. Le mode code est compris dans l’offre QR Point : s’il n’est pas encore actif dans votre espace, écrivez-nous. <a href="#/demande-acces">Nous écrire</a></p>
                ) : (
                  <>
                    <p className="texte-doux petit">Pour les personnes qui savent écrire du HTML. Le JavaScript est interdit : le code s’affiche dans un cadre isolé, pour la sécurité de vos clients. Les liens s’ouvrent dans un nouvel onglet.</p>
                    <label className="case"><input type="checkbox" checked={code.actif} onChange={(e) => setCode({ ...code, actif: e.target.checked })} /> Montrer cette section sur la page</label>
                    <Champ libelle={`HTML (${code.html.length} / ${MAX_HTML})`}>
                      <textarea className="mode-code-zone" rows={10} spellCheck={false} value={code.html} placeholder="<h2>Bonjour</h2>" onChange={(e) => setCode({ ...code, html: e.target.value })} />
                    </Champ>
                    <Champ libelle={`CSS (${code.css.length} / ${MAX_CSS})`}>
                      <textarea className="mode-code-zone" rows={7} spellCheck={false} value={code.css} placeholder="h2 { color: #5a17d0; }" onChange={(e) => setCode({ ...code, css: e.target.value })} />
                    </Champ>
                    {refus && <p className="alerte-exemples" role="alert">{refus}</p>}
                    {!code.html && <button type="button" className="lien" onClick={() => setCode({ ...code, ...EXEMPLE_CODE })}>Mettre un exemple</button>}
                  </>
                )}
              </details>
            )}
            <div className="ajouter-bloc" role="group" aria-label="Ajouter un bloc">
              {Object.entries(TYPES_BLOCS).filter(([type]) => !(sansArticles && type === 'menu')).map(([type, t]) => (
                <button key={type} type="button" className="carte-ajout-bloc" title={t.detail}
                  disabled={etat.blocs.length >= MAX_BLOCS || (type === 'formulaire' && etat.blocs.some((b) => b.type === 'formulaire'))}
                  onClick={() => { setEtat({ ...etat, blocs: ajouter(etat.blocs, type) }); setOuvert(etat.blocs.length); }}>
                  + {t.libelle}<small>{t.detail}</small>
                </button>
              ))}
            </div>
            <Erreur message={erreurEnvoi} />
            <div className="actions">
              <Bouton type="button" onClick={onFermer}>Annuler</Bouton>
              <Bouton type="submit" variante="principal" chargement={envoi}>Enregistrer la page</Bouton>
            </div>
          </div>
          <div className="telephone-apercu" aria-label="Aperçu sur un téléphone">
            <PageQr apercu page={{ ...etat, logo: etablissement.identite?.logo_url || null, devise: etablissement.devise, menu: apercuMenu,
              code: code?.actif && donnees?.codePermis && !refus ? code : null }}
              reponse={null} nom={etablissement.nom} signature={sansArticles} />
          </div>
        </form>
      )}
    </>
  );
  // Page entière (Juste, 2026-10-24) : plus de place pour les blocs, le téléphone reste visible à droite.
  if (pleinePage) {
    return (
      <div className="page constructeur-page-qr-page">
        <button type="button" className="lien-retour-qr" onClick={onFermer}><Icone nom="retour" taille={16} /> QR codes</button>
        <PageHeader titre={`Page de « ${qr.nom} »`} sousTitre="Ce que le client voit quand il scanne. Ajoutez des blocs à gauche, regardez le téléphone à droite." />
        {contenu}
      </div>
    );
  }
  return <Modale titre={`Page mobile de « ${qr.nom} »`} onFermer={onFermer} large>{contenu}</Modale>;
}
