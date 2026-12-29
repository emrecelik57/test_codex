# Planète Baston

Jeu de tir en 3D dans le navigateur : on libère des planètes à la sulfateuse et on voyage de l'une à l'autre en navette.

## Lancer le jeu

Ouvrir `index.html` dans un navigateur récent (double-clic). Il n'y a rien à installer ni à compiler, et le jeu fonctionne hors ligne : seules les polices viennent de Google Fonts, avec une police de secours sans connexion.

La progression est gardée dans le navigateur.

## But du jeu

1. Sur chaque planète, détruire les trois foreuses des Grignoteurs.
2. Avec trois planètes libérées, le bouclier de Nécroz tombe.
3. Aller y battre Goinfrax.

Les coffres donnent les deux autres armes, puis des améliorations. Les cristaux s'échangent dans l'atelier (touche P).

## Commandes

| À pied | | En navette | |
| --- | --- | --- | --- |
| Se déplacer | Z Q S D | Diriger | Souris |
| Courir | Maj | Avancer, freiner | Z, S |
| Sauter, puis sac-fusée | Espace | Turbo | Maj |
| Tirer, viser | Clic gauche, clic droit | Canons | Clic gauche |
| Changer d'arme | 1 2 3 ou molette | Missile guidé | Clic droit |
| Recharger | R | Atterrir | E |
| Dash | A | Sauter en planeur | Espace |
| Poser un mur | F | | |
| Ouvrir, monter à bord | E | | |
| Appeler la navette | V | | |
| Pause et atelier | P | | |

Les touches suivent leur position sur le clavier : sur un clavier QWERTY, ce sont W A S D. Sur téléphone et tablette, des commandes tactiles s'affichent.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/outils.js` | Maths, bruit, formes de base, matière cartoon |
| `js/planetes.js` | Les six planètes, leur décor, l'herbe et le ciel |
| `js/modeles.js` | Personnages, armes, navette, ennemis, boss |
| `js/effets.js` | Rendu, particules, projectiles, butin |
| `js/ennemis.js` | Comportement des ennemis, du boss et des soucoupes |
| `js/joueur.js` | Armes, personnage, pilotage de la navette |
| `js/commandes.js` | Clavier, souris, tactile |
| `js/interface.js` | Affichage, atelier, radar |
| `js/son.js` | Sons et musique, générés par le code |
| `js/jeu.js` | Boucle de jeu, missions, sauvegarde |
| `js/three.min.js` | Three.js 0.160.1 (licence MIT) |

Pour ajouter une planète ou une tenue, partir de `PLANETES` dans `js/planetes.js` et de `TENUES` dans `js/modeles.js`.
