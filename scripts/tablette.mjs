/**
 * Copie le site construit (.output/public) dans l'application pour tablette.
 * Usage : npm run tablette (construit d'abord le site avec NUXT_PUBLIC_TABLETTE=true).
 */
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";

const from = ".output/public";
const to = "tablette/app/src/main/assets/www";
if (!readFileSync(`${from}/index.html`, "utf8").includes("data-tablette")) {
  throw new Error("Le site n'a pas été construit pour la tablette (NUXT_PUBLIC_TABLETTE=true).");
}
if (existsSync(`${from}/sw.js`)) throw new Error("Le service worker ne doit pas être présent dans la version tablette.");
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
// Inutiles hors d'un site public
for (const f of ["200.html", "404.html", "robots.txt", "_robots.txt", "sitemap.xml", "__sitemap__", "og.png"]) {
  rmSync(`${to}/${f}`, { recursive: true, force: true });
}
console.log(`Site copié dans ${to}`);
