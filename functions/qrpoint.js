// Cloudflare Pages, « /qrpoint » (QR Point ouvert depuis une adresse de la plateforme ou un aperçu de branche) :
// même en-tête QR Point que qr-point.agence-elite.fr, envoyé par le serveur.
import { servirTeteQrPoint } from '../serveur/qrpoint/tete.js';

export const onRequestGet = (contexte) => servirTeteQrPoint(contexte);
