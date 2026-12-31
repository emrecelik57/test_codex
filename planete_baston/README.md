# Planète Baston

Jeu de tir en 3D dans le navigateur : on libère des planètes à la sulfateuse et on voyage de l'une à l'autre en navette.

## Lancer le jeu

Ouvrir `index.html` dans un navigateur récent (double-clic). Il n'y a rien à installer ni à compiler, et le jeu fonctionne entièrement hors ligne, polices comprises.

Pour en faire une application Android, voir `../planete_baston_android`.

La progression est gardée dans le navigateur.

## But du jeu

### Campagne

Chaque planète a sa mission. Avec trois planètes libérées, le bouclier de Nécroz tombe et on peut aller battre Goinfrax.

| Planète | Mission |
| --- | --- |
| Verdane | Détruire trois foreuses |
| Ambrelune | Vaincre le ver des dunes, qui bondit puis serpente en surface |
| Givrale | Rallumer douze phares volants contre la montre, au grappin |
| Sucrelin | Défendre le Grand Gâteau pendant cinq vagues |
| Fournaise | Battre trois champions, à pied, pendant que la lave monte et descend |
| Nécroz | Battre Goinfrax, à pied : les tirs de navette ne lui font rien |

Les coffres donnent les quatre autres armes, puis des améliorations. Les cristaux s'échangent dans l'atelier (touche P).

### Pouvoirs

Chaque ennemi vaincu donne de l'expérience, et enchaîner les K.-O. la multiplie. À chaque niveau, on choisit un pouvoir parmi trois : il y en a 18, et cinq couples débloquent une fusion.

### Survie

Des vagues sans fin sur la planète de son choix, avec une zone qui se déplace, un pouvoir après chaque vague, un largage toutes les deux vagues et un champion ou le ver toutes les cinq. Le meilleur score est gardé pour chaque planète. La campagne n'est pas touchée.

## Commandes

| À pied | | En navette | |
| --- | --- | --- | --- |
| Se déplacer | Z Q S D | Diriger | Souris |
| Courir | Maj | Avancer, freiner | Z, S |
| Sauter, puis sac-fusée | Espace | Turbo | Maj |
| Tirer, viser | Clic gauche, clic droit | Canons | Clic gauche |
| Changer d'arme | 1 à 5 ou molette | Missile guidé | Clic droit |
| Recharger | R | Atterrir | E |
| Dash | A | Sauter en planeur | Espace |
| Grappin | C ou clic molette | | |
| Mur, rampe, tour | F, G, X | | |
| Choisir un pouvoir | T, puis 1 2 3 | | |
| Ouvrir, monter à bord | E | | |
| Appeler la navette | V | | |
| Pause et atelier | P | | |

En gardant G appuyé, les rampes s'enchaînent. Le grappin ramène les petits ennemis, arrache les boucliers et tire le joueur vers le décor ou les gros ennemis.

Les touches suivent leur position sur le clavier : sur un clavier QWERTY, ce sont W A S D.

Sur téléphone et tablette, le pouce gauche marche et le pouce droit tourne la vue. Six petites touches entourent le tir :

- un appui sur Viser garde la visée, un second la relâche ;
- le marteau ouvre mur, rampe et tour ;
- toucher l'arme affichée en change ;
- on peut tirer, viser ou sauter en glissant pour tourner en même temps.

Leur taille se règle dans Réglages.

## Qualité de l'image

En automatique, l'image est rendue jusqu'à 2 pixels par point d'écran, puis un filtre de netteté compense l'agrandissement. Si l'image rame, le jeu essaie une résolution plus basse et ne la garde que si elle accélère vraiment. Le choix se force dans Réglages.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/outils.js` | Maths, bruit, formes de base, matière cartoon |
| `js/planetes.js` | Les six planètes, leur décor, l'herbe et le ciel |
| `js/modeles.js` | Personnages, armes, navette, ennemis, boss |
| `js/effets.js` | Rendu, particules, projectiles, butin |
| `js/construction.js` | Murs, rampes, tours, câble du grappin, trou noir |
| `js/pouvoirs.js` | Pouvoirs, fusions, expérience, combo |
| `js/ennemis.js` | Comportement des ennemis, du boss et des soucoupes |
| `js/missions.js` | Mission de chaque planète, survie, zone, largages |
| `js/joueur.js` | Armes, grappin, construction, pilotage de la navette |
| `js/commandes.js` | Clavier, souris, tactile |
| `js/interface.js` | Affichage, atelier, radar |
| `js/son.js` | Sons et musique, générés par le code |
| `js/jeu.js` | Boucle de jeu, collisions des tirs, sauvegarde |
| `js/three.min.js` | Three.js 0.160.1 (licence MIT) |

Pour ajouter du contenu, partir de `PLANETES` dans `js/planetes.js`, de `TENUES` dans `js/modeles.js`, de `POUVOIRS` et `FUSIONS` dans `js/pouvoirs.js`.
