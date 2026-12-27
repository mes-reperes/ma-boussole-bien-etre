<div align="center">

<img src="public/aat.svg" alt="Logo Ma boussole bien-être" width="140" height="140" />

# Ma boussole bien-être

**Exercices d’apaisement et questionnaires d’auto-évaluation — gratuits, sans inscription, sans pistage**

[**Ouvrir le site**](https://mes-reperes.github.io/ma-boussole-bien-etre/) · Licence GPL-3.0

</div>

## Ce que propose le site

- **19 exercices et outils** : « Petites activités » (repartir de tout petit quand le moral est bas) et « Mieux dormir » (nuit, soir, journée), en version adulte ou ado selon les Réglages, avec un suivi facultatif sur plusieurs jours, bruits blancs et sons de la nature (21 sons, de 5 à 60 minutes), scan corporel guidé (3 voix en français, 4 en anglais ; 5, 10 ou 15 minutes), respiration en 2 minutes, respiration guidée (dont la cohérence cardiaque et le soupir cyclique), temps d’inquiétude, feuilles sur la rivière, pause d’autocompassion, fiche « Questionner une pensée » (TCC, export PDF), ancrage 5-4-3-2-1, relaxation musculaire
  progressive, visualisations apaisantes narrées en français, étiquetage des pensées, thérapie sonore, bulles,
  balle anti-stress (rebond doux, moyen ou fort), toupie.
- **Accueil en deux catégories** : « Pour s’apaiser maintenant » (à ouvrir sans préparation) et « Cultiver son apaisement »
  (des habitudes à installer pas à pas). Les suggestions en bas d’un exercice viennent d’abord de la même catégorie.
- **5 questionnaires d’auto-évaluation** en versions françaises validées : PHQ-9 (humeur), GAD-7 (anxiété),
  WHO-5 (bien-être), AUDIT (alcool), échelle d’estime de soi de Rosenberg. Résultat selon les seuils des auteurs,
  export PDF, message d’aide (3114) pour la question 9 du PHQ-9.
- **Comprendre l’anxiété** : page d’explications (alarme normale, cercle vicieux, crise d’angoisse, évitement, ce qui aide).
- **Trouver de l’aide** : page des numéros d’urgence, d’écoute et des services d’aide de 10 pays (France, Belgique, Suisse, Québec, Canada, Royaume-Uni, Irlande, États-Unis, Australie, Nouvelle-Zélande), reprise de Mon PCC. Le pays est déduit de l’appareil et se change sur la page ou dans les Réglages ; les messages d’aide des autres pages suivent ce pays.
- **Respect de la vie privée** : aucune inscription, aucune statistique de visite, aucune requête vers un
  service extérieur ; les réponses ne sont enregistrées que si la personne le demande, sur son appareil.
- **Carnet de bord facultatif** (`/notebook/`, réglages dans `/settings/`) : notes, humeur du jour en un appui (avec sa courbe), historique des exercices, questionnaires remplis (et leur évolution), fiches
  « Questionner une pensée », « Le temps d’inquiétude », « Petites activités » et « Mieux dormir » à reprendre un autre jour. Gardé uniquement sur l’appareil, avec un code
  facultatif demandé à l’ouverture (carnet chiffré), et un export pour changer de téléphone. Absent de la version tablette ;
  sans effet sur les exercices ouverts dans Mon PCC.
- **Thème clair ou sombre** : celui de l’appareil par défaut, ou au choix dans les Réglages.
- Français par défaut et version anglaise ; utilisable hors ligne une fois visité.
- **Installable sur téléphone** : bandeau proposé sur smartphone (« Plus tard » = 30 jours, « Ne plus proposer » = définitif),
  menu « Installer l’application » et guide pas à pas pour iPhone, iPad et Android (page `/install/`).
- **Version tablette** : application Android verrouillée et sans réseau, pour une tablette partagée dans un service
  de soins. Installation et usage : [tablette/README.md](tablette/README.md).
- **Dans Mon PCC** : les exercices s’affichent aussi dans [Mon PCC](https://github.com/mes-reperes/mon-pcc), aide à la
  rédaction d’un plan de crise conjoint (mode intégré, sans en-tête ni pied de page).

## Changement d’adresse

Depuis décembre 2026, le site est à `mes-reperes.github.io/ma-boussole-bien-etre`. L’ancienne adresse
(`rodtrip2.github.io/ma-boussole-bien-etre`) reste en ligne et mène à la même page de la nouvelle : les liens et QR codes
déjà diffusés fonctionnent toujours. La redirection se trouve dans l’ancien dépôt, pas dans celui-ci.

> Ce site aide à faire le point et à s’apaiser ; il ne remplace pas un avis médical.

## Installer ou héberger

Le site est un ensemble de pages HTML statiques, hébergeables sur n’importe quel serveur web.

```bash
npm ci
npx nuxt generate        # site complet dans .output/public
npm test                 # tests des calculs des questionnaires
python tests/e2e.py      # tests dans un navigateur (pip install playwright pypdf)
```

- **GitHub Pages** : publication automatique à chaque modification de `main`
  (`.github/workflows/pages.yml`, source « GitHub Actions » dans Settings → Pages).
- **Adresse** : compiler avec `NUXT_SITE_URL=https://exemple.org` (sans dossier) et, si le site est dans un sous-dossier,
  `NUXT_APP_BASE_URL=/nom-du-dossier/`.
- **Docker** : `docker compose up -d`, puis http://localhost:8080.
- **Développement** : `npm run dev`.

## Organisation du code

| Dossier | Contenu |
| --- | --- |
| `pages/` | Pages du site (exercices, `self-tests/` pour les questionnaires) |
| `components/` | Composants des exercices, en-tête, pied de page, message d’aide |
| `data/assessments.js` | Textes des questionnaires (versions validées, ne pas modifier sans vérifier la source) |
| `utils/` | Calcul des scores, export PDF, sons |
| `i18n/locales/` | Traductions |
| `public/audios/` | Narrations et sons |
| `utils/carnet.js`, `composables/useCarnet.js` | Carnet de bord : format, chiffrement, import ; lecture et écriture |
| `tablette/` | Application Android verrouillée ([guide](tablette/README.md)) |
| `tests/` | Calculs des questionnaires et tests dans un navigateur |

## Crédits

Ce projet est dérivé d’[Anxiety Aid Tools](https://github.com/alvinunreal/anxiety-aid-tools)
(Alvin Unreal et contributeurs), dont il reprend la dernière version libre (v2.0, novembre 2025) sous licence
GPL-3.0. Les illustrations du projet d’origine sont distribuées sous la même licence GPL-3.0.

Les voix du scan corporel et des visualisations sont des voix de synthèse, créées avec
[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) sans imiter de personne réelle. Pour les refaire :
`scripts/body-scan-audio/` et `scripts/visualization-audio/`.

Les sons de la nature sont de vrais enregistrements du domaine public (CC0 1.0), déposés sur
[Freesound](https://freesound.org) :

- vagues (392643, corkob), océan (500642, zachrau), plage et mouettes (410323, suukadi), côte bretonne (570928, bruno.auzet), petites vagues (518637, jackmichaelking) ;
- ruisseau (275627, hanneswannerberger), petit ruisseau (437319, Celtenator), filet d’eau (381202, kaydinhamby) ;
- gouttes et averse (572267, TRP), pluie en forêt (452230, kyles), pluie fine (587360, jordir) ;
- vent dans les herbes (197232, felix.blume), vent dans la savane (171445, felix.blume), vent du soir (245824, 1ratatosk1) ;
- forêt (575380, Cinetony, et 548234, bruno.auzet), sous-bois (523389, arpeggio1980), oiseaux du matin (474836, Kirschsaft), oiseaux du soir (383394, emanuele.caro) ;
- oiseaux ajoutés dans la forêt et le sous-bois : pinson (332851, Travesia_Sonora, et 351666, FrancoisTJP), coucou (475049, SiliconeSound), mésange charbonnière (389404, BeeProductive), pic vert (554804, Tom Corax), rouge-gorge et pic épeiche (418425 et 428146, naturenotesuk), pigeon ramier (607224, D4XX), grive musicienne (517477, Artemis_R_Swann).

Les bruits blanc, rose et brun sont calculés. Pour les refaire : `scripts/nature-sounds-audio/`.

Les questionnaires restent la propriété de leurs auteurs ; leurs sources et conditions d’utilisation sont
indiquées sur chaque page du site.

## Licence

GPL-3.0 : vous pouvez utiliser, modifier et redistribuer ce projet, à condition de conserver la même licence.
