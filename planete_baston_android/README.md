# Orbrawl pour Android

Application qui affiche le jeu de `../planete_baston` en plein écran, en paysage. Elle embarque tout le jeu, qui marche sans Internet, sauf les matchs en ligne. Android 8 ou plus récent, conçue pour Android 16 (API 36).

## Deux versions

| Version | Usage | Skins | Permissions |
| --- | --- | --- | --- |
| `play` | Play Store | Paiement Google Play | Réseau, et paiement ajouté par la bibliothèque de Google |
| `essai` | Installer soi-même pour tester | Achat simulé, rien n'est débité | Réseau |

Les deux ont le même identifiant, `fr.planetebaston` : une seule des deux peut être installée à la fois. Ne pas distribuer la version `essai`, qui donne les skins.

## Fabriquer

Il faut Java 17 ou plus, Gradle et le SDK Android 36 (`ANDROID_HOME`).

```bash
gradle bundlePlayRelease      # app/build/outputs/bundle/playRelease/app-play-release.aab, à envoyer au Play Store
gradle assembleEssaiRelease   # app/build/outputs/apk/essai/release/app-essai-release.apk, à installer pour tester
```

Le jeu n'est pas copié ici : modifier `../planete_baston` puis relancer la commande suffit. Augmenter `versionCode` dans `app/build.gradle` à chaque envoi au Play Store.

## Signature

Android n'installe une mise à jour par-dessus l'ancienne que si les deux sont signées avec la même clé. La clé n'est pas dans le dépôt, qui est public. Placer ici `planete-baston.jks` et `signature.properties` :

```properties
fichier=planete-baston.jks
motdepasse=...
alias=baston
```

Sans eux, l'application est signée avec la clé de test de la machine, que le Play Store refuse.

## Skins payants

Chaque skin est un achat unique à créer dans la Play Console, avec ces identifiants exacts : `skin_kitsune`, `skin_dragon`, `skin_shogun`, `skin_empress`, `skin_reaper`, `skin_solaire`, `skin_loup`, `skin_dj`, `skin_kraken`, `skin_panda`. Le prix affiché dans le jeu vient de la Play Console.

`PontBoutique.java` relie le jeu au paiement. `Achats.java` existe en deux exemplaires, dans `src/play` et `src/essai`. Il n'y a pas de serveur : l'application fait confiance à la réponse de Google Play sur le téléphone.

## Comportement

- Le geste ou le bouton Retour ferme la fenêtre ouverte, met en pause ou reprend. Depuis le menu, il quitte le jeu.
- Quitter l'application met la partie en pause et coupe le son. En ligne, le match continue sans le joueur.
- L'interface s'écarte de la caméra frontale.
- La progression est enregistrée dans l'application. Elle est séparée de celle du navigateur.

## Jeu en ligne

Il reste caché tant que `SERVEUR` est vide dans `../planete_baston/js/reseau.js`. Mettre en route le serveur : voir `../orbrawl_serveur`. Ensuite, écrire son adresse dans `SERVEUR`, augmenter `versionCode` et refaire l'application.

## Fiche du Play Store

Tout est dans `fiche/` : textes, icône, bannière, captures et politique de confidentialité.
