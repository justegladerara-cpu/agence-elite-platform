// Cloudflare Pages, « /m/<jeton> » : lien court d'un QR code (voir serveur/qrpoint/redirection.js).
import { servirLienCourt } from '../../serveur/qrpoint/redirection.js';

export const onRequestGet = (contexte) => servirLienCourt(contexte);
