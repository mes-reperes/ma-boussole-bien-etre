# Ma boussole – application pour tablette

Application Android qui verrouille une tablette sur Ma boussole bien-être. Elle est prévue pour une tablette partagée :
espace d'apaisement, prêt en chambre.

- **Sans réseau** : tout le site est dans l'application, qui n'a pas l'autorisation d'accéder à Internet.
- **Verrouillée** : on en sort avec le code soignant. Trois façons de l'installer (voir plus bas).
- **Rien n'est gardé** : « Terminer et effacer » remet tout à zéro. C'est aussi automatique après 30 minutes sans
  toucher l'écran, ou si l'écran est resté éteint plus de 2 minutes.
- **Retirés** : partage, appels, liens vers d'autres sites.
- **Masqués par défaut** : questionnaires, PDF et impression. Un soignant les active avec son code, pour une séance.

Mon PCC ne doit pas être utilisé sur une tablette partagée : il garde le plan sur l'appareil.

## Trois façons de l'installer

| | Utilisateur dédié, simple | Utilisateur dédié, complet | Tablette entière, complet |
| --- | --- | --- | --- |
| Ordinateur nécessaire | Non | Oui, une fois | Oui, une fois |
| Contenu de la tablette | Conservé | **Conservé** | **Effacé** |
| Sortie par l'accueil, les applis récentes, les réglages | Bloquée | Bloquée | Bloquée |
| Geste Android qui retire l'épingle | Possible | Bloqué | Bloqué |
| Après un redémarrage | Choisir l'utilisateur, accepter l'épinglage | Choisir l'utilisateur | Revient seule |
| Mode sans échec | Non bloqué | Non bloqué | Bloqué |

**Conseillé : utilisateur dédié, complet.** L'application choisit seule le niveau selon la façon dont la tablette a été
préparée. Le menu soignant affiche le niveau en cours.

## Préparer un utilisateur « Ma Boussole »

Il faut une tablette sous Android 9 ou plus récent qui permet plusieurs utilisateurs (ce n'est pas le cas de tous les modèles).

1. Donner un code de déverrouillage à **tous les autres utilisateurs** de la tablette.
2. Paramètres › Système › Utilisateurs (nom variable) : ajouter l'utilisateur « Ma Boussole ». Au même endroit, désactiver
   l'utilisateur « Invité » et l'ajout d'utilisateurs depuis l'écran verrouillé, si ces options existent.
3. Passer sur « Ma Boussole ». N'y mettre **ni compte** (Google, Samsung…), **ni code**.
4. Y désactiver les applications inutiles : navigateur, appareil photo, boutique, galerie…

### Verrouillage simple (sans ordinateur)

1. Toujours dans l'utilisateur « Ma Boussole » : copier l'APK, l'ouvrir et autoriser l'installation.
2. Ouvrir l'application, choisir le code soignant, puis accepter les deux demandes d'Android : cocher « Ma boussole –
   tablette » comme application d'accueil, puis « OK » pour l'épinglage.

Limite : un geste d'Android peut retirer l'épingle. Ma boussole la redemande dès qu'on touche son écran, mais une personne
décidée peut atteindre les autres applications de cet utilisateur. Les autres utilisateurs restent protégés par leur code.

### Verrouillage complet (avec un ordinateur, sans rien effacer)

Il faut un câble USB et les [outils ADB](https://developer.android.com/tools/releases/platform-tools).

1. Depuis l'utilisateur principal, activer le débogage USB : Paramètres › À propos › toucher 7 fois « Numéro de build »,
   puis Options pour les développeurs › Débogage USB. Brancher la tablette.
2. Passer sur l'utilisateur « Ma Boussole », puis, sur l'ordinateur :

   ```
   adb install ma-boussole-tablette-X.Y.Z.apk
   adb shell pm list users
   adb shell dpm set-profile-owner --user N io.github.rodtrip2.maboussole.tablette/.AdminReceiver
   ```

   Remplacer N par le numéro affiché devant « Ma Boussole » (souvent 10). La dernière commande doit répondre « Success ».
3. **Désactiver le débogage USB** depuis l'utilisateur principal.
4. Dans l'utilisateur « Ma Boussole », ouvrir l'application et choisir le code soignant. Elle se verrouille.

## Sans utilisateur dédié

L'application s'installe aussi dans l'utilisateur principal, en verrouillage simple. Il faut alors un **code Android**,
différent du code soignant : c'est lui qui protège la sortie. L'application le rappelle s'il manque.

## Verrouiller la tablette entière

> **La première étape efface toute la tablette.**

1. Réinitialiser la tablette, sans ajouter de compte (Google, Samsung…) ni de code de déverrouillage.
2. Installer les mises à jour du système, puis vérifier dans Paramètres › Applications que « Android System WebView »
   (ou Chrome) est en version 111 ou plus récente. Sinon : ajouter un compte Google, mettre à jour depuis le Play Store,
   puis **supprimer ce compte**. Android refuse le verrouillage tant qu'un compte est présent.
3. Activer le débogage USB : Paramètres › À propos › toucher 7 fois « Numéro de build », puis Options pour les
   développeurs › Débogage USB.
4. Brancher la tablette, puis, sur l'ordinateur :

   ```
   adb install ma-boussole-tablette-X.Y.Z.apk
   adb shell dpm set-device-owner io.github.rodtrip2.maboussole.tablette/.AdminReceiver
   ```

   La seconde commande doit répondre « Success ».
5. **Désactiver le débogage USB**, couper le Wi-Fi, puis débrancher.
6. Ouvrir Ma boussole et choisir le code soignant (6 à 12 chiffres). La tablette se verrouille.

## Au quotidien

- **Menu soignant** : toucher 5 fois de suite le titre « Ma boussole », puis taper le code.
- **Questionnaires, PDF et impression** : à activer dans ce menu. Ils se désactivent à la fin de la séance (« Terminer et
  effacer », inactivité, écran éteint). Rester avec la personne pendant un questionnaire : la tablette ne prévient personne.
- **PDF** : ils sont rangés dans Téléchargements › Ma boussole, dans l'utilisateur en cours, et y **restent après la fin de
  la séance**. Les récupérer, puis les effacer depuis le menu soignant, qui en affiche le nombre.
- **Imprimer** demande une imprimante déjà configurée sur la tablette.
- **Après avoir quitté**, la tablette reste ouverte jusqu'à ce qu'on relance Ma boussole.
- **Entre deux personnes** : toucher « Terminer et effacer » et nettoyer la tablette.
- **Après 5 codes faux**, il faut attendre 1 minute, puis 5, puis 15.
- **Code oublié** : en verrouillage complet, il faut réinitialiser la tablette depuis le mode de récupération, puis refaire
  l'installation. En verrouillage simple, retirer l'épingle avec le geste d'Android et le code de la tablette, puis effacer
  les données de Ma boussole dans Paramètres › Applications.

## Mettre à jour

Menu soignant › Quitter, réactiver le débogage USB, puis `adb install -r nouvelle-version.apk`. Le code et le verrouillage
sont conservés. La nouvelle version doit être signée avec la **même clé** : une version « test » ne peut pas être mise à jour.

## Publier une version

La clé de signature n'est jamais dans le dépôt. Créer la clé une seule fois et la garder en lieu sûr :

```
keytool -genkeypair -keystore boussole.jks -alias boussole -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 boussole.jks
```

Ajouter ensuite les secrets `BOUSSOLE_KEYSTORE_BASE64`, `BOUSSOLE_KEYSTORE_PASSWORD`, `BOUSSOLE_KEY_ALIAS` et
`BOUSSOLE_KEY_PASSWORD` (Settings › Secrets and variables › Actions), puis créer l'étiquette `tablette-v1.0.0`.

## Développer

```
npm ci && npm run tablette          # construit le site et le copie dans l'application
cd tablette && ./gradlew assembleDebug
```

Les essais (`tablette/tests/emulateur.sh`) installent l'application sur une tablette émulée, la verrouillent, tentent d'en
sortir, puis la redémarrent.
