import { defineNuxtConfig } from "nuxt/config";
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { addCsp } from "./scripts/csp.mjs";

/** Liste des fichiers audio français, pour une mise hors ligne complète (utilisée par Mon PCC) */
function writeOfflineAudioList() {
  const root = join(process.cwd(), "public");
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(mp3|ogg|m4a|wav)$/i.test(name)) out.push(relative(root, p).split("\\").join("/"));
    }
  };
  walk(join(root, "audios"));
  const fr = out.filter((f) => !/\/en\//.test(f)).sort();
  const en = out.filter((f) => !/\/fr\//.test(f)).sort();
  writeFileSync(join(root, "audios", "offline-fr.json"), JSON.stringify({ files: fr }, null, 2) + "\n");
  writeFileSync(join(root, "audios", "offline-en.json"), JSON.stringify({ files: en }, null, 2) + "\n");
}

/**
 * Adresses des pages gardées hors ligne : « grounding/ », celle de l'ouverture directe et de Mon PCC.
 * (Par défaut, la page serait gardée sous « grounding » et ne s'ouvrirait hors ligne que grâce
 * au cache temporaire du navigateur.)
 */
function precachePages(entries) {
  const manifest = entries.map((entry) =>
    entry.url.endsWith("index.html") ? { ...entry, url: entry.url.replace(/index\.html$/, "") || "./" } : entry
  );
  return { manifest, warnings: [] };
}

// Site construit pour l'application Android verrouillée (dossier tablette/)
const TABLETTE = process.env.NUXT_PUBLIC_TABLETTE === 'true';

// Thème clair ou sombre, appliqué avant l'affichage de la page (classe « dark », voir tailwind.config.ts) :
// choix fait dans les Réglages (composables/useTheme.js), sinon thème de l'appareil, suivi s'il change.
// Dans Mon PCC, c'est le thème choisi dans Mon PCC, donné par le nom du cadre (« theme-dark » ou « theme-light »),
// sinon celui de l'appareil. Sur la tablette, le choix n'est pas gardé.
const THEME = `(function(){var root=document.documentElement,dark=matchMedia('(prefers-color-scheme: dark)'),choice=null;
function show(){root.classList.toggle('dark',choice==='dark'||(choice!=='light'&&dark.matches))}
${TABLETTE ? '' : "try{choice=root.hasAttribute('data-integre')?window.name.replace('theme-',''):localStorage.getItem('mbb-theme')}catch(e){}"}
window.__mbbTheme=function(value){choice=value;show()};
if(dark.addEventListener)dark.addEventListener('change',show);
show()})()`;

// Adresse du site sans son dossier (NUXT_SITE_URL) : les modules de référencement ajoutent eux-mêmes
// NUXT_APP_BASE_URL. Donner le dossier dans les deux l'écrirait deux fois dans les adresses des pages.
const SITE_URL = process.env.NUXT_SITE_URL || 'http://localhost:3000';
const BASE_URL = process.env.NUXT_APP_BASE_URL || '/';
if (new URL(SITE_URL).pathname !== '/') throw new Error("NUXT_SITE_URL ne doit pas contenir de dossier : le mettre dans NUXT_APP_BASE_URL.");

export default defineNuxtConfig({
  ssr: true,
  devtools: { enabled: false },
  sourcemap: {
    client: false,
    server: false
  },

  runtimeConfig: {
    public: {
      baseUrl: SITE_URL,
      // Variante incluse dans l'application pour tablette : voir composables/useTablette.js
      tablette: TABLETTE,
    }
  },

  nitro: {
    preset: "static",
    logLevel: 4,
    prerender: {
      autoSubfolderIndex: true,
      crawlLinks: true,
      failOnError: false,
      routes: ['/']
    },
    hooks: {
      // Politique de sécurité du contenu, propre à chaque page
      "prerender:generate": (route) => {
        // L'accueil est visité deux fois quand le site est dans un sous-dossier (« / » et « /dossier/ ») :
        // sans cela, il figure aussi dans le plan du site avec le dossier en double.
        if (BASE_URL !== '/' && route.route.replace(/\/$/, '') === BASE_URL.replace(/\/$/, '')) {
          route.skip = true;
          return;
        }
        if (route.fileName?.endsWith(".html") && route.contents) route.contents = addCsp(route.contents);
      },
    }
  },
  vite: {
    server: {
      allowedHosts: true
    },
    define: {
      // URL de base (sous-dossier éventuel), utilisée par utils/asset.js
      __APP_BASE_URL__: JSON.stringify(process.env.NUXT_APP_BASE_URL || '/'),
    },
  },

  modules: [
    "@nuxt/eslint",
    "@nuxt/icon",
    "@nuxtjs/tailwindcss",
    "@nuxtjs/seo",
    "@nuxtjs/i18n",
    "@vite-pwa/nuxt",
  ],

  tailwindcss: {
    cssPath: "~/assets/css/tailwind.css",
    configPath: "tailwind.config.ts",
    exposeConfig: false,
    viewer: true,
  },

  postcss: {
    plugins: {
      "postcss-import": {},
      tailwindcss: {},
      autoprefixer: {},
    },
  },

  app: {
    head: {
      htmlAttrs: TABLETTE ? { 'data-tablette': '' } : {},
      viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
      script: [
        // Options choisies par le soignant, données par l'application Android
        ...(TABLETTE ? [{ src: '/tablette-options.js', tagPosition: 'head' as const }] : []),
        {
          // Capte au plus tôt l'autorisation d'installer envoyée par Chrome / Edge (Android),
          // avant le chargement de l'application ; utilisée par composables/usePwaInstall.js
          innerHTML: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__mbbInstall=e;window.dispatchEvent(new Event('mbb-installable'))});",
          tagPosition: 'head',
        },
        {
          // Mode intégré : page affichée dans une autre application (ex. Mon PCC, même site).
          // On masque immédiatement l'en-tête, le pied de page et les bandeaux (attribut data-integre).
          innerHTML: "try{if(window.self!==window.top||/[?&]integre=1/.test(location.search))document.documentElement.setAttribute('data-integre','')}catch(e){document.documentElement.setAttribute('data-integre','')}",
          tagPosition: 'head',
        },
        // Après le script précédent, dont il a besoin
        { innerHTML: THEME, tagPosition: 'head' },
      ],
      meta: [
        // Installation sur l'écran d'accueil de l'iPhone
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Ma boussole' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      ],
    },
  },

  // Police Inter embarquée localement (aucun appel à Google Fonts)
  css: ['@fontsource-variable/inter'],

  // Icônes intégrées au bundle (aucun appel à l'API Iconify)
  icon: {
    provider: 'none',
    fallbackToApi: false,
    clientBundle: {
      scan: { globInclude: ['components/**', 'pages/**', 'composables/**', 'layouts/**', 'utils/**', 'data/**', '*.vue'] },
      icons: ['material-symbols:landscape', 'ph:bell-ringing', 'ph:warning', 'ph:arrows-clockwise', 'ph:lightning', 'ph:door', 'ph:hand-heart', 'ph:first-aid-kit'],
    },
  },

  // Les liens « sms: » ne sont pas des pages : à ne pas vérifier
  linkChecker: {
    excludeLinks: [/^sms:/],
  },

  site: {
    url: SITE_URL,
    name: 'Ma boussole bien-être',
  },

  ogImage: {
    enabled: false,
    defaults: {
      component: 'NuxtSeo',
    },
  },

  seo: {
    meta: {
      // Adresse complète, nécessaire aux aperçus de lien
      ogImage: new URL(`${BASE_URL.replace(/\/?$/, '/')}og.png`, SITE_URL).href,
      twitterCard: 'summary_large_image',
      themeColor: '#ffffff',
    }
  },

  // robots.txt impossible à générer quand le site est dans un sous-dossier
  robots: {
    robotsTxt: !process.env.NUXT_APP_BASE_URL || process.env.NUXT_APP_BASE_URL === '/',
  },

  schemaOrg: {
    identity: 'Organization',
  },

  // Modules ajoutés par @nuxtjs/seo 6, inutiles ici :
  // copies des pages pour les IA (llms.txt), et second service worker
  aiReady: { enabled: false },
  skewProtection: { enabled: false },

  i18n: {
    baseUrl: SITE_URL,
    compilation: {
      strictMessage: false,
    },
    detectBrowserLanguage: false,
    locales: [
      {
        code: 'en',
        language: 'en-US',
        name: 'English',
        files: [
          'en/navigation.json',
          'en/techniques.json',
          'en/pages.json',
          'en/meta.json',
          'en/legal.json',
          'en/breathing.json',
          'en/guided-breathing.json',
          'en/grounding.json',
          'en/body-scan.json',
          'en/peaceful-visualization.json',
          'en/progressive-muscle-relaxation.json',
          'en/sound-therapy.json',
          'en/nature-sounds.json',
          'en/stress-ball.json',
          'en/stress-relief-bubbles.json',
          'en/thought-labeling.json',
          'en/fidget-spinner.json',
          'en/self-tests.json',
          'en/worry-time.json',
          'en/leaves.json',
          'en/self-compassion.json',
          'en/understanding.json',
          'en/thought-record.json',
          'en/small-activities.json',
          'en/better-sleep.json',
          'en/carnet.json'
        ]
      },
      {
        code: 'fr',
        language: 'fr',
        name: 'Français',
        files: [
          'fr/navigation.json',
          'fr/techniques.json',
          'fr/pages.json',
          'fr/meta.json',
          'fr/legal.json',
          'fr/breathing.json',
          'fr/guided-breathing.json',
          'fr/grounding.json',
          'fr/body-scan.json',
          'fr/peaceful-visualization.json',
          'fr/progressive-muscle-relaxation.json',
          'fr/sound-therapy.json',
          'fr/nature-sounds.json',
          'fr/stress-ball.json',
          'fr/stress-relief-bubbles.json',
          'fr/thought-labeling.json',
          'fr/fidget-spinner.json',
          'fr/self-tests.json',
          'fr/worry-time.json',
          'fr/leaves.json',
          'fr/self-compassion.json',
          'fr/understanding.json',
          'fr/thought-record.json',
          'fr/small-activities.json',
          'fr/better-sleep.json',
          'fr/carnet.json'
        ]
      },
    ],
    defaultLocale: 'fr',
    strategy: 'prefix_except_default'
  },

  compatibilityDate: "2024-12-26",

  hooks: {
    "build:before": writeOfflineAudioList,
  },

  pwa: {
    // Dans l'application pour tablette, tous les fichiers sont déjà sur l'appareil
    disable: TABLETTE,
    registerType: 'autoUpdate',
    generateSW: {
      navigateFallback: null,
      // _i18n/<version>/<langue>/messages.json : textes des deux langues, indispensables hors ligne
      // (ceux en anglais servent aussi à Mon PCC, qui garde lui-même les pages anglaises)
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}', '_i18n/**/messages.json'],
      // Hors ligne : uniquement les pages françaises et les ressources communes
      globIgnores: ['en/**', '**/_payload.json', '200.html', '404.html'],
      // Le module ajoute lui-même le motif « _payload.json », exclu juste au-dessus
      globStrict: false,
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      manifestTransforms: [precachePages],
      // ?integre=1 (mode intégré) ne doit pas empêcher l'usage hors ligne
      ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^integre$/],
      // Sons et narrations : gardés en mémoire au premier usage (hors ligne ensuite)
      runtimeCaching: [
        // Adresse sans barre finale (liens internes) : hors ligne, on ouvre la page « grounding/ »
        {
          urlPattern: ({ request, url }) => request.mode === "navigate" && !url.pathname.endsWith("/"),
          handler: async ({ request, url }) => {
            try {
              return await fetch(request);
            } catch (error) {
              const page = await caches.match(`${url.origin}${url.pathname}/`, { ignoreSearch: true });
              if (page) return page;
              throw error;
            }
          },
        },
        // Pages et textes anglais : gardés au premier usage, ou préparés par Mon PCC
        // (cache « mbb-pages-en ») pour un usage hors ligne en anglais
        {
          urlPattern: ({ url }) => /\/(en|_i18n\/en)\//.test(url.pathname) && !url.pathname.endsWith("_payload.json"),
          handler: "StaleWhileRevalidate",
          options: {
            cacheName: "mbb-pages-en",
            cacheableResponse: { statuses: [0, 200] },
          },
        },
        {
          urlPattern: ({ url }) => url.pathname.includes("/audios/") && !url.pathname.endsWith(".json"),
          handler: "CacheFirst",
          options: {
            cacheName: "mbb-audios",
            rangeRequests: true,
            cacheableResponse: { statuses: [0, 200] },
          },
        },
      ],
    },
    client: {
      // Invitation à l'installation gérée par components/InstallBanner.vue
      installPrompt: false,
    },
    manifest: {
      name: 'Ma boussole bien-être',
      short_name: 'Ma boussole',
      description: "Exercices d'apaisement et questionnaires d'auto-évaluation",
      id: process.env.NUXT_APP_BASE_URL || '/',
      lang: 'fr',
      theme_color: '#ffffff',
      background_color: '#ffffff',
      display: 'standalone',
      scope: process.env.NUXT_APP_BASE_URL || '/',
      start_url: process.env.NUXT_APP_BASE_URL || '/',
      icons: [
        { src: 'web-app-manifest-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'web-app-manifest-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'web-app-manifest-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
        { src: 'web-app-manifest-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: 'aat.svg', sizes: 'any', type: 'image/svg+xml' }
      ]
    }
  },
});
