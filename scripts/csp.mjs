/**
 * Politique de sécurité du contenu (CSP), ajoutée à chaque page au moment de la génération.
 * GitHub Pages ne permet pas d'envoyer d'en-têtes : la règle est donc placée dans une balise <meta>.
 *
 * - Scripts : seulement ceux du site, et les scripts en ligne reconnus par leur empreinte (SHA-256).
 * - Connexions, images, sons : seulement le site lui-même (aucun envoi possible vers l'extérieur).
 * - Styles en ligne autorisés : Vue en a besoin (barres de progression, animations).
 */
import { createHash } from "node:crypto";

export function addCsp(html) {
  const hashes = new Set();
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    // Fichier externe, ou données JSON (non exécutées) : pas d'empreinte nécessaire
    if (/\ssrc=/i.test(attrs) || /type="?application\/(ld\+)?json/i.test(attrs) || !code) continue;
    hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  }
  const policy = [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
  // Juste après <head> : la règle doit précéder tous les scripts
  return html.replace(/<head\b[^>]*>/i, (head) => `${head}<meta http-equiv="Content-Security-Policy" content="${policy}">`);
}
