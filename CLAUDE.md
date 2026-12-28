# Ma boussole bien-être — règles du projet

Ce fichier s'adresse à toute personne (ou assistant IA) qui modifie le dépôt. **À relire avant tout changement, à mettre à jour quand une décision est prise.** Le README décrit le site, `tablette/README.md` l'application pour tablette.

## 1. Confidentialité

- **Aucune donnée ne quitte l'appareil** : pas de compte, de cookie, de statistique de visite ni de ressource extérieure. Les réponses aux questionnaires et aux exercices ne sont enregistrées que dans le carnet de bord, si la personne le demande (section 1 bis).
- La politique de sécurité du contenu (`scripts/csp.mjs`) est propre à chaque page. Ne l'élargir qu'au strict nécessaire.
- **La page Confidentialité doit rester exacte**, en français et en anglais (`i18n/locales/*/legal.json`), version tablette comprise. Si un délai d'effacement, un fichier gardé ou une option change dans le code, corriger cette page et sa date (`legalCommon.date`, commune aux trois pages légales).

## 1 bis. Carnet de bord (décision du porteur du projet, 26 décembre 2026)

- **Uniquement sur l'appareil**, dans `localStorage` (`mbb-carnet`). Rien n'est écrit avant que la personne ait commencé un carnet ; une fiche n'y entre que par « Garder dans mon carnet ». Seul l'historique des exercices est automatique, et il se désactive.
- **Tablette partagée : aucun enregistrement**, pour le moment (choix du porteur du projet ; une protection adaptée sera étudiée plus tard).
- **Mon PCC : le carnet ne doit jamais bloquer un exercice.** En mode intégré, ni code, ni bouton, ni enregistrement.
- **Code facultatif**, demandé à l'ouverture ; le carnet est alors chiffré (PBKDF2 + AES-GCM). Les exercices et les numéros d'aide restent accessibles sans code (« Continuer sans mon carnet », `WITHOUT_CODE` dans `plugins/carnet.client.js`) ; « Mieux dormir » s'ouvre sans le demander, pour servir la nuit. Le carnet se referme après 5 minutes d'absence, sans interrompre l'exercice en cours. Si une fiche du carnet est affichée à ce moment-là, l'écran du code la recouvre jusqu'au code (`held`, `useNotebookEntry()`) ; l'écran de nuit de « Mieux dormir » reste ouvert. Nouveaux codes, fichier exporté compris : 6 caractères au moins, demandés deux fois ; les codes plus courts d'avant restent acceptés (décision du porteur du projet, 27 décembre 2026).
- **Questionnaires** (accord du porteur du projet, 26 décembre 2026) : gardés seulement par « Garder dans mon carnet ». On garde les réponses, pas le score, qui est recalculé. Le carnet n'affiche que le score brut ; l'interprétation et les messages d'aide (question 9 du PHQ-9) s'affichent en rouvrant le questionnaire.
- **Pas de note donnée à la personne, de série de jours ni de relance** : on garde une trace, on n'évalue pas.
- **Humeur du jour et courbes** (demande du porteur du projet, 27 décembre 2026) : de 0 à 10, une seule valeur par jour (`moodId`), notée en un appui dans le carnet. Courbes de l'humeur et des questionnaires gardés au moins deux fois (`utils/moodCurve.js`), dessinées sur l'appareil : aucune moyenne, tendance, seuil ni commentaire sur les valeurs, seulement le sens de l'échelle. Les jours sans note ne sont ni comptés ni signalés. Le lien vers l'aide sous l'humeur est toujours affiché, quelle que soit la note. Sous la courbe du PHQ-9, le message d'aide s'affiche si le dernier questionnaire gardé l'appelle (question 9).
- **Garder les données d'un nouvel outil** : ajouter son type et son nettoyage dans `ENTRY_TYPES` (`utils/carnet.js`), afficher `<KeepInNotebook>`, le rouvrir avec `useNotebookEntry()`, et l'ajouter à `SHEETS` (`pages/notebook.vue`). L'outil doit fonctionner sans carnet. Mettre à jour la page Confidentialité.
- **Fichier importé = fichier non fiable** : tout passe par `cleanEntry()`. L'import ajoute, il n'efface rien. Si le format change, augmenter `FORMAT` et continuer à lire l'ancien.

## 2. Contenus

- Français par défaut, anglais sous `/en/`. Tout texte affiché existe dans les deux langues.
- **Questionnaires** (`data/assessments.js`) : versions validées, à ne pas modifier sans vérifier la source.
- **Ressources d'aide** (`data/helpResources.js`), reprises de Mon PCC à la demande du porteur du projet (son auteur) : par pays, en rubriques accessibles par des étiquettes, textes en « vous ». Les revérifier sur les sites officiels avant toute modification, mettre à jour `VERIFIED`, et **reporter la correction dans Mon PCC** (`js/resources.js`).
- **Pays** (`composables/useCountry.js`) : déduit du fuseau horaire, sinon choisi sur la page d'aide ou dans les Réglages. Ne jamais écrire un numéro d'aide en dur dans un écran : utiliser `crisisLine()`, `dangerText()` ou `<CrisisNotice>`. Un pays inconnu donne « Autre pays », pas la France. Exceptions, en texte fixe : pages légales et « Comprendre l'anxiété », qui précisent que le numéro est celui de la France.

- **Tri des outils** (décision du porteur du projet, 27 décembre 2026) : deux catégories sur l'accueil, « Pour s'apaiser maintenant » (scan corporel et relaxation musculaire compris) et « Cultiver son apaisement » (outils qui demandent plus d'anticipation) ; titres choisis par le porteur du projet. Ne pas parler d'apaisement « durable » (« lasting calm », « lasting peace »), qui peut évoquer la mort. Tout nouvel outil est rangé dans un groupe de `TOOL_CATEGORIES` (`composables/useTechniques.js`), sinon il n'apparaît pas sur l'accueil.
- **Choix visibles** : un élément sélectionné se voit sans dépendre de la couleur seule (contour épais, fond et coche) et l'indique aux lecteurs d'écran (`aria-pressed` ou `aria-checked`). Ne pas mettre de style `hover:` sur l'élément sélectionné.
- **Installation sur téléphone** : comme dans Mon PCC, un bandeau (« Installer », « Plus tard », « Guide pas à pas », « Ne plus proposer »), le menu et la page `/install/`. « Ne plus proposer » ne masque que le bandeau. Il ne s'affiche pas de lui-même sur la page d'un exercice, dont il recouvrirait les boutons : il attend que la personne en sorte. Rien de tout cela dans la version tablette ni dans le mode intégré.
- **Scan corporel** : on invite à remarquer, jamais à se détendre ou à réussir ; la personne peut toujours passer une zone ou arrêter. Voix de synthèse au choix : Élise, Victor et Simon, plus Arthur en anglais (choix du porteur du projet), signalées comme telles, et trois durées. Le texte affiché est exactement celui qui est lu : si on change un passage, refaire son enregistrement pour toutes les voix de la langue (`scripts/body-scan-audio/`), sous un autre nom de fichier (`soundPath`). Respirations : voir « Visualisation apaisante ». Voix : seulement des modèles compatibles avec la GPL, jamais « non commercial ».
- Une séance guidée (scan corporel, visualisation apaisante) est **un seul son** : passages et silences mis bout à bout sur le téléphone (`joinSession`, `data/joinAudio.js`), sans minuterie ni changement de son. Écran éteint, Android met l'exercice en pause dès qu'un nouveau son commence (constaté par le porteur du projet). Les MP3 d'une même séance doivent donc avoir le même format, à débit constant.
- **Visualisation apaisante** : 9 lieux, voix d'Élise en français et de Simon en anglais, sans fond sonore (choix du porteur du projet), environ 5 minutes : 16 passages, 5 puis 7,5 secondes de silence. Le texte invite sans promettre (« Si une pensée arrive, elle peut passer »), propose des choix et garde des appuis solides ; retour à la pièce à la fin. Texte affiché = texte lu : si on change un passage, refaire son enregistrement (`scripts/visualization-audio/`) **sous un autre nom de fichier** (numéro dans `data/visualizationVersions.json`) : les téléphones gardent en mémoire les sons déjà écoutés. Ne jamais ajouter de silence entre une respiration et le mot suivant, ni entre des mots rapprochés : le défaut s'entend.
- **Version adulte ou ado** : choisie dans les **Réglages** (décision du porteur du projet), jamais en haut des outils, « Adulte » par défaut. Pour l'instant, seulement dans « Petites activités » et « Mieux dormir ». Dans leurs textes, `teen` ne contient que ce qui diffère de `adult` (`composables/useTextVersion.js`). Le choix est gardé sur l'appareil (`mbb-version`), sauf sur la tablette, où il vaut jusqu'à l'effacement.
- **Thème** : « Comme l'appareil » par défaut, « Clair » ou « Sombre » au choix dans les **Réglages** (demande du porteur du projet), gardé sur l'appareil (`mbb-theme`), sauf sur la tablette. Dans Mon PCC, les exercices prennent le thème choisi dans Mon PCC, donné par le nom du cadre (`theme-dark` ou `theme-light`), sinon celui de l'appareil ; jamais celui des Réglages de Ma boussole. Le thème sombre est la classe `dark` sur `<html>` : utiliser `dark:` ou `.dark`, jamais `prefers-color-scheme`. L'impression reste claire.
- **« Petites activités » et « Mieux dormir »** : textes français relus et modifiés par le porteur du projet, à ne pas reformuler sans lui. Les exemples ne s'affichent qu'à la demande. Pas d'heure d'endormissement ni de nombre de réveils (surveiller son sommeil peut inquiéter) ; ne pas proposer de réduire le temps passé au lit. Un essai de sommeil dure deux semaines au plus. **Alcool et cannabis : une information, jamais un essai** (demande du porteur du projet, 27 décembre 2026), avec le rappel de demander un avis médical avant un arrêt. Un essai s'affiche par une phrase d'action (`goal`), jamais par le titre de la carte. Ce qui est écrit la nuit et la liste de tâches du soir ne vont pas dans le carnet, sauf demande pour la nuit. L'écran de nuit reste sombre dans les deux thèmes, avec le 3114.
- **Bruits blancs et sons de la nature** : 21 sons en 6 catégories à ouvrir, 5 à 60 minutes, choisis à l'oreille par le porteur du projet : pluie et vent **légers et variables**, oiseaux variés et lointains, jamais au premier plan. Pour la pluie, le vent et les mouettes, prendre des enregistrements entiers : cris ajoutés par montage et sons trop retouchés ont été jugés « pas naturels ». Vrais enregistrements du **domaine public (CC0) seulement**, ou bruits calculés ; auteur·es cité·es dans le README et les mentions légales. L'écoute est **un seul son** (`buildSound`), comme le scan corporel. Garder le format de `scripts/nature-sounds-audio/preparer.py` (48 kHz, stéréo, 112 kbit/s constants, sans réservoir) et des durées multiples de 5 minutes.

## 3. Adresses

- Le site est à `https://mes-reperes.github.io/ma-boussole-bien-etre/` (organisation `mes-reperes`, décembre 2026).
- **`NUXT_SITE_URL` sans dossier** (`https://mes-reperes.github.io`), le dossier dans `NUXT_APP_BASE_URL` : sinon il apparaît deux fois dans les adresses données aux moteurs de recherche et dans le plan du site.
- **L'ancien dépôt, `rodtrip2/ma-boussole-bien-etre`, reste en ligne** : il redirige vers la même page de la nouvelle adresse (liens et QR codes déjà diffusés). Cette redirection n'est pas dans ce dépôt.
- **Identifiant de l'application tablette** : `io.github.rodtrip2.maboussole.tablette` n'est pas une adresse. Le changer ferait une autre application : tablettes déjà préparées à refaire, commandes `dpm` du guide à corriger.

## 4. Lien avec Mon PCC

- Mon PCC (`mes-reperes/mon-pcc`) affiche les exercices dans un cadre, à la même adresse (`mes-reperes.github.io`). Il dépend du mode intégré (`?integre=1`, `data-integre`, classe `.mbb-chrome`, nom du cadre `theme-dark` ou `theme-light`), des caches `mbb-audios` et `mbb-pages-en`, et des listes `audios/offline-fr.json` et `audios/offline-en.json`. **Ne pas les renommer sans modifier Mon PCC.**
- Les deux sites partagent `localStorage` et les caches : ne jamais appeler `localStorage.clear()` ni effacer les caches `mon-pcc-*`.
- Licences différentes (GPL-3.0 ici, CC BY-NC-SA pour Mon PCC) : ne pas copier de code de l'un à l'autre.

## 5. Version tablette

- Construite avec `NUXT_PUBLIC_TABLETTE=true` ; le site public n'est pas concerné. Application **sans autorisation internet**.
- Questionnaires, PDF et impression : **masqués par défaut**, activés par un soignant avec son code, pour une séance.
- Deux installations possibles : verrouillage complet, ou verrouillage simple sans effacer la tablette.
- La clé de signature n'est jamais dans le dépôt (secrets `BOUSSOLE_KEYSTORE_*`).

## 6. Méthode de travail

- **`overrides` dans `package.json`** : impose `tar` 8 à `@mapbox/node-pre-gyp` (outil de construction), qui demande encore la version 7, vulnérable. Seule sa fonction de recherche sert ici : `tar` 8 a changé d'utilisation, donc installer un module avec `node-pre-gyp` ne marcherait plus. À retirer quand il acceptera `tar` 8.
- **Ne jamais pousser sur `main`** : elle est protégée. Travailler sur une branche, puis ouvrir une demande de fusion (PR). Messages de commit en français.
- Une PR n'est fusionnée que si le test « e2e » réussit, **uniquement en « Squash and merge »**, par le porteur du projet : GitHub signe alors le changement.
- Avant une PR : `npm test`, `npx nuxt generate` avec `NUXT_APP_BASE_URL=/ma-boussole-bien-etre/`, puis `python tests/e2e.py`. Ajouter un test pour chaque nouvelle fonctionnalité.
- Le site est publié par `.github/workflows/pages.yml` à chaque fusion dans `main`.
