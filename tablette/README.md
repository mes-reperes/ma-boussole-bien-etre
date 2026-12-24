# Ma boussole – application pour tablette

Application Android qui verrouille une tablette sur Ma boussole bien-être. Elle est prévue pour une tablette partagée :
espace d'apaisement, prêt en chambre.

- **Sans réseau** : tout le site est dans l'application, qui n'a pas l'autorisation d'accéder à Internet.
- **Verrouillée** : on n'en sort qu'avec le code soignant. Elle revient seule après un redémarrage.
- **Rien n'est gardé** : « Terminer et effacer » remet tout à zéro. C'est aussi automatique après 30 minutes sans
  toucher l'écran, ou si l'écran est resté éteint plus de 2 minutes.
- **Retirés** : export PDF, impression, partage, appels, liens vers d'autres sites.

Mon PCC ne doit pas être utilisé sur une tablette partagée : il garde le plan sur l'appareil.

## Installer (une fois par tablette)

Il faut une tablette sous Android 9 ou plus récent, un câble USB et un ordinateur avec les
[outils ADB](https://developer.android.com/tools/releases/platform-tools).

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

- **Menu soignant** : toucher 5 fois de suite le titre « Ma boussole », puis taper le code. Il permet de quitter, de
  changer le code ou de rendre la tablette.
- **Après avoir quitté**, la tablette reste ouverte jusqu'à ce qu'on relance Ma boussole.
- **Entre deux personnes** : toucher « Terminer et effacer » et nettoyer la tablette.
- **Après 5 codes faux**, il faut attendre 1 minute, puis 5, puis 15.
- **Code oublié** : il faut réinitialiser la tablette depuis le mode de récupération, puis refaire l'installation.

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
