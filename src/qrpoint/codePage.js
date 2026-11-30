// Mode code (QR Point, sprint 4) : mêmes refus que la base (code_page_qr_refus), pour prévenir tout de suite.
export const MAX_HTML = 50000;
export const MAX_CSS = 20000;

export function refusCode(html = '', css = '') {
  const h = String(html ?? '');
  const c = String(css ?? '');
  if (/<\s*\/?\s*(script|iframe|frame|frameset|object|embed|applet|form|meta|base|link|portal)\b/i.test(h)) {
    return 'Ce code contient une balise interdite (script, iframe, form, meta, link…). Seuls le HTML et le CSS sont permis.';
  }
  if (/<[^>]*[\s/"']on[a-z]+\s*=/i.test(h)) return 'Ce code contient du JavaScript (onclick, onload…). Seuls le HTML et le CSS sont permis.';
  if (/(java|vb)script\s*:/i.test(h + c)) return 'Ce code contient un lien « javascript: ». Il est interdit.';
  if (/@import|expression\s*\(|behavior\s*:|-moz-binding/i.test(c)) return 'Ce CSS contient une règle interdite (@import, expression…).';
  if (/<\s*\/?\s*style/i.test(c)) return 'Écrivez le CSS sans la balise <style>.';
  if (h.length > MAX_HTML) return 'HTML trop long (50 000 caractères au plus).';
  if (c.length > MAX_CSS) return 'CSS trop long (20 000 caractères au plus).';
  return null;
}

export const EXEMPLE_CODE = {
  html: '<div class="promo">\n  <h2>Offre du moment</h2>\n  <p>-20 % sur tout, ce week-end.</p>\n  <a href="https://wa.me/242000000000">Réserver</a>\n</div>',
  css: '.promo { padding: 20px; border-radius: 16px; background: #f3ecff; text-align: center; }\n.promo h2 { margin: 0 0 6px; color: #5a17d0; }\n.promo a { display: inline-block; margin-top: 10px; padding: 10px 18px; border-radius: 999px; background: #5a17d0; color: #fff; text-decoration: none; }',
};
