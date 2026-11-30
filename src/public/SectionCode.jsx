import React, { useRef, useState } from 'react';

// Section de code d'une page mobile (QR Point, mode code, migration 20261201000300). Le HTML et le CSS du gérant
// s'affichent dans un cadre isolé : iframe « sandbox » SANS allow-scripts (aucun JavaScript ne peut tourner), et une
// règle de sécurité (CSP) qui interdit scripts, formulaires, cadres et connexions. Les liens s'ouvrent dans un nouvel
// onglet. La base refuse déjà le JavaScript ; ce cadre est une deuxième protection.

export const CSP_CODE = "default-src 'none'; img-src https: data:; media-src https:; style-src 'unsafe-inline'; font-src https: data:; form-action 'none'; frame-src 'none'; base-uri 'none'";

const echapperBalise = (t) => String(t ?? '').replace(/<\/style/gi, '<\\/style');

export function documentCode(html = '', css = '') {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP_CODE}">`
    + '<meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank">'
    + '<style>html,body{margin:0;padding:0}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5;color:#1c1b2e;overflow-wrap:anywhere}img,video{max-width:100%;height:auto}</style>'
    + `<style>${echapperBalise(css)}</style></head><body>${html}</body></html>`;
}

export const SANDBOX_CODE = 'allow-same-origin allow-popups allow-popups-to-escape-sandbox';

export function SectionCode({ code }) {
  const cadre = useRef(null);
  const [hauteur, setHauteur] = useState(240);
  if (!code?.html) return null;
  const mesurer = () => {
    try {
      const doc = cadre.current?.contentDocument;
      const h = Math.max(doc?.documentElement?.scrollHeight ?? 0, doc?.body?.scrollHeight ?? 0);
      if (h > 0) setHauteur(Math.min(h + 4, 6000));
    } catch {
      // Hauteur par défaut si le cadre ne se laisse pas mesurer.
    }
  };
  return (
    <section className="page-qr-bloc page-qr-section-code">
      <iframe ref={cadre} title="Contenu de la page" sandbox={SANDBOX_CODE} referrerPolicy="no-referrer" loading="lazy"
        srcDoc={documentCode(code.html, code.css)} style={{ width: '100%', height: hauteur, border: 0, display: 'block' }} onLoad={mesurer} />
    </section>
  );
}
