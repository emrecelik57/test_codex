# Orbrawl

Jeu de tir en 3D dans le navigateur : on récolte, on remplit des contrats et on bat des titans sur de petites planètes rondes, reliées par une navette. Le dossier garde l'ancien nom du jeu, Planète Baston.

## Lancer le jeu

Ouvrir `index.html` dans un navigateur récent (double-clic). Il n'y a rien à installer ni à compiler, et le jeu fonctionne entièrement hors ligne, polices comprises.

Pour l'application Android et la fiche du Play Store, voir `../planete_baston_android`.

La progression est gardée dans le navigateur. Une sauvegarde de l'ancienne campagne est reprise : une planète libérée compte comme un titan déjà battu.

## But du jeu

### Farming

Chaque planète a son minerai, ses camps ennemis, ses contrats et son titan. Trois contrats remplis chargent la balise, qui appelle le titan. Le battre débloque le niveau de danger suivant : ennemis plus forts, titan muté et meilleur butin. Trois titans différents battus ouvrent Nécroz.

| Planète | Minerai | Titan |
| --- | --- | --- |
| Verdane | Jadrine | Barbaque fonce tout droit : lui faire percuter un mur ou un rocher |
| Ambrelune | Ambre | Grande Nouille, le ver, bondit puis serpente en surface |
| Givrale | Givrite | Blizzarde pique du ciel et se pose pour souffler |
| Sucrelin | Sucrine | Maxi Gélatine se coupe en morceaux |
| Fournaise | Magmatite | Le Colosse cache son cœur derrière quatre plaques |
| Nécroz | Nécrium | Goinfrax, à pied : les tirs de navette ne lui font rien |

Un extracteur se construit près du point de départ de chaque planète et produit même quand le jeu est fermé. Cristaux et minerais paient les améliorations de l'atelier (touche P). L'onglet Planète règle le danger et permet de changer de contrat.

### Pouvoirs

Chaque ennemi vaincu donne de l'expérience, et enchaîner les K.-O. la multiplie. À chaque niveau, on choisit un pouvoir parmi trois : il y en a 21, et six couples débloquent une fusion. Robot, tourelles de poche et murs réflexes se battent aux côtés du joueur.

### Survie

Des vagues sans fin sur la planète de son choix, avec une zone qui se déplace, un pouvoir après chaque vague, un largage toutes les deux vagues, et un champion ou un titan toutes les cinq. Le premier choix propose toujours des alliés. Le meilleur score est gardé pour chaque planète. Le mode farming n'est pas touché.

### Skins

Quatre skins gratuits et dix premium, purement visuels. Les achats se font seulement dans l'application Android ; dans le navigateur, on peut les essayer dans la boutique.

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
| `js/skins.js` | Les dix skins premium |
| `js/effets.js` | Rendu, particules, projectiles, butin |
| `js/construction.js` | Murs, rampes, tours, câble du grappin, trou noir |
| `js/pouvoirs.js` | Pouvoirs, fusions, expérience, combo |
| `js/allies.js` | Robot et tourelles de poche |
| `js/ennemis.js` | Comportement des ennemis, du boss et des soucoupes |
| `js/missions.js` | Contrats à mission, ver des dunes, survie, zone, largages |
| `js/titans.js` | Titans et leurs mutations |
| `js/ferme.js` | Mode farming : contrats, camps, balise, extracteurs, danger |
| `js/joueur.js` | Armes, grappin, construction, pilotage de la navette |
| `js/commandes.js` | Clavier, souris, tactile |
| `js/boutique.js` | Skins possédés et lien avec le paiement de l'application |
| `js/interface.js` | Affichage, atelier, radar |
| `js/son.js` | Sons et musique, générés par le code |
| `js/jeu.js` | Boucle de jeu, collisions des tirs, sauvegarde |
| `js/three.min.js` | Three.js 0.160.1 (licence MIT) |

Pour ajouter du contenu, partir de `PLANETES` dans `js/planetes.js`, de `TENUES` dans `js/modeles.js` et `js/skins.js`, de `TITANS` dans `js/titans.js`, de `POUVOIRS` et `FUSIONS` dans `js/pouvoirs.js`.
