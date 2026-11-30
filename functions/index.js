// Cloudflare Pages, page d'accueil « / » : sur qr-point.agence-elite.fr, en-tête QR Point envoyé par le serveur
// (aperçu WhatsApp et réseaux sociaux sans JavaScript). Sur toute autre adresse, la page passe sans changement.
import { servirTeteQrPoint } from '../serveur/qrpoint/tete.js';

export const onRequestGet = (contexte) => servirTeteQrPoint(contexte);
