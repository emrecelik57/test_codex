# Planète Baston pour Android

Application qui affiche le jeu de `../planete_baston` en plein écran, en paysage. Elle embarque tout le jeu, ne demande aucune permission et marche sans Internet. Android 8 ou plus récent.

## Fabriquer l'APK

Il faut Java 17 ou plus, Gradle et le SDK Android 35 (`ANDROID_HOME`).

```bash
gradle assembleRelease
```

Le fichier est créé dans `app/build/outputs/apk/release/app-release.apk`. Le jeu n'est pas copié ici : modifier `../planete_baston` puis relancer la commande suffit. Augmenter `versionCode` dans `app/build.gradle` à chaque nouvelle version.

## Signature

Android n'installe une mise à jour par-dessus l'ancienne que si les deux sont signées avec la même clé. La clé n'est pas dans le dépôt, qui est public. Placer ici `planete-baston.jks` et `signature.properties` :

```properties
fichier=planete-baston.jks
motdepasse=...
alias=baston
```

Sans eux, l'APK est signé avec la clé de test de la machine.

## Comportement

- Le bouton Retour met en pause, puis reprend. Depuis le menu, il quitte le jeu.
- Quitter l'application met la partie en pause et coupe le son.
- L'interface s'écarte de la caméra frontale.
- La progression est enregistrée dans l'application. Elle est séparée de celle du navigateur.
