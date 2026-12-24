# Ma boussole – application pour tablette

Application Android qui verrouille une tablette sur Ma boussole bien-être. Elle est prévue pour une tablette partagée :
espace d'apaisement, prêt en chambre.

- **Sans réseau** : tout le site est dans l'application, qui n'a pas l'autorisation d'accéder à Internet.
- **Verrouillée** : on en sort avec un code. Deux niveaux au choix, simple ou complet (voir plus bas).
- **Rien n'est gardé** : « Terminer et effacer » remet tout à zéro. C'est aussi automatique après 30 minutes sans
  toucher l'écran, ou si l'écran est resté éteint plus de 2 minutes.
- **Retirés** : export PDF, impression, partage, appels, liens vers d'autres sites.

Mon PCC ne doit pas être utilisé sur une tablette partagée : il garde le plan sur l'appareil.

## Deux façons de l'installer

| | Verrouillage simple | Verrouillage complet |
| --- | --- | --- |
| Ordinateur nécessaire | Non | Oui |
| Contenu de la tablette | Conservé | **Effacé** |
| Sortie par l'accueil, les applis récentes, les réglages | Bloquée | Bloquée |
| Ce qui protège la sortie | Le code Android de la tablette | Le code soignant seul |
| Après un redémarrage | Un soignant tape le code Android, puis confirme l'épinglage | Revient seule, verrouillée |
| Notifications des autres applications | Peuvent apparaître tablette éteinte ou verrouillée | Aucune |
| Mode sans échec, câble USB | Protégés par le code Android | Bloqués |

L'application est la même : elle choisit le verrouillage complet si la tablette a été préparée pour cela, sinon le simple.

## Installer en verrouillage simple (rien n'est effacé)

Il faut une tablette sous Android 9 ou plus récent.

1. Sur la tablette, retirer les comptes et applications personnels, ou au moins masquer leurs notifications sur l'écran
   verrouillé (Paramètres › Notifications).
2. Choisir un code de déverrouillage Android (Paramètres › Sécurité), **différent du code soignant**. C'est lui qui
   protège la sortie : sans lui, un simple geste suffit pour quitter.
3. Dans Paramètres › Sécurité, « Épinglage d'application » (nom variable selon la marque) : si l'option « Demander le code
   avant de retirer l'épingle » est présente, l'activer.
4. Copier l'APK sur la tablette, l'ouvrir et autoriser l'installation. Android peut avertir que l'application ne vient pas
   du Play Store.
5. Ouvrir Ma boussole, choisir le code soignant, puis accepter les deux demandes d'Android : cocher « Ma boussole –
   tablette » comme application d'accueil par défaut, puis toucher « OK » pour l'épinglage.

À refaire par le soignant après chaque sortie ou redémarrage : rouvrir Ma boussole et accepter l'épinglage. Vérifier qu'on
ne peut plus sortir **avant** de confier la tablette. Après avoir quitté avec le code soignant, la tablette demande son
code Android.

Pour désinstaller : menu soignant › Quitter, puis Paramètres › Applications.

## Installer en verrouillage complet (une fois par tablette)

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
