# Orbrawl

Jeu de tir en 3D dans le navigateur, sur de petites planètes rondes : combats en équipe, survie de planète en planète, et un mode farming avec contrats, titans et maîtres d'armes. Le dossier garde l'ancien nom du jeu, Planète Baston.

## Lancer le jeu

Ouvrir `index.html` dans un navigateur récent (double-clic). Il n'y a rien à installer ni à compiler, et le jeu fonctionne hors ligne, polices comprises. Seuls les matchs en ligne ont besoin d'un serveur : voir `../orbrawl_serveur`.

Pour l'application Android et la fiche du Play Store, voir `../planete_baston_android`.

La progression est gardée dans le navigateur. Une sauvegarde de l'ancienne campagne est reprise : une planète libérée compte comme un titan déjà battu.

## But du jeu

### En équipe

Trois contre trois sur Mastoc, une planète une fois et demie plus large que les autres et symétrique. Les places vides sont prises par des robots, dont le niveau suit les étoiles gagnées.

| Mode | Pour gagner |
| --- | --- |
| Rapt de Bidou | Prendre la mascotte dans le nid adverse et la ramener trois fois |
| Météoboule | Pousser la météorite trois fois dans le trou noir adverse, à coups de tirs, d'épaule et de dash |
| Trois Phares | Tenir les phares : chacun rapporte des points, le premier à 100 gagne |

Tout le monde a la même vie et les mêmes dégâts : les améliorations du farming ne comptent pas.

En ligne, chaque appareil calcule son personnage et ses tirs. Le plus ancien du salon fait vivre les robots, l'objectif et le score ; s'il part, un autre prend le relais. Le serveur ne vérifie pas les triches.

### Farming

Chaque planète a son minerai, ses camps ennemis, ses contrats et son titan. Trois contrats remplis chargent la balise, qui appelle un adversaire : le titan de la planète, puis son maître d'armes, à tour de rôle. Le bouton « Affronter » de Pause > Planète permet de choisir. Le battre débloque le niveau de danger suivant : ennemis plus forts, titan muté et meilleur butin. Trois planètes différentes où un adversaire est battu ouvrent Nécroz.

| Planète | Minerai | Titan |
| --- | --- | --- |
| Verdane | Jadrine | Barbaque fonce tout droit : lui faire percuter un mur ou un rocher |
| Ambrelune | Ambre | Grande Nouille, le ver, bondit puis serpente en surface |
| Givrale | Givrite | Blizzarde pique du ciel et se pose pour souffler |
| Sucrelin | Sucrine | Maxi Gélatine se coupe en morceaux |
| Fournaise | Magmatite | Le Colosse cache son cœur derrière quatre plaques |
| Nécroz | Nécrium | Goinfrax, à pied : les tirs de navette ne lui font rien |

### Les maîtres d'armes

Ce sont des duels : chaque maître a ses propres coups et change de façon de se battre à mi-vie. Tirer pendant qu'il attaque ou réussir une esquive de justesse remplit sa barre de garde. Pleine, elle le met à genoux et tous les tirs deviennent critiques.

| Planète | Maître | Sa façon de se battre |
| --- | --- | --- |
| Verdane | Sakura Tranchevent, sabreuse | Ruées au sabre, lames de vent, parade qui renvoie les balles |
| Ambrelune | Colt Cactus, cow-boy | Monté puis à pied, viseur, dynamite, lasso |
| Givrale | Dame Boréale, reine des glaces | Reste en l'air, rideaux d'orbes, rayon, cercle de glace |
| Sucrelin | Ouistiti Ier, roi singe | Bâton qui s'allonge, copies, nuage, puis géant |
| Fournaise | Enclume et Clou | Deux adversaires ; le dernier debout hérite de l'autre |
| Nécroz | Ton Reflet | Ta tenue, tes armes, tes ruées, puis une ombre |

Un extracteur se construit près du point de départ de chaque planète et produit même quand le jeu est fermé. Cristaux et minerais paient les améliorations de l'atelier (touche P). L'onglet Planète règle le danger et permet de changer de contrat.

### Pouvoirs

Chaque ennemi vaincu donne de l'expérience, et enchaîner les K.-O. la multiplie. À chaque niveau, on choisit un pouvoir parmi trois : il y en a 21, et six couples débloquent une fusion. Robot, tourelles de poche et murs réflexes se battent aux côtés du joueur.

### Survie

Des vagues sans fin, en partant de la planète de son choix. Toutes les cinq vagues, des portails mènent à une autre planète : vague, score, pouvoirs et difficulté sont gardés. Il y a une zone qui se déplace, un pouvoir après chaque vague, et un champion, un titan ou un maître toutes les cinq. Après la vague 9, la difficulté monte plus doucement. Le premier choix propose toujours des alliés. Le meilleur score est gardé pour chaque planète de départ. Le mode farming n'est pas touché.

Entre deux boss, les vagues spéciales sont tirées au sort sans répétition. Réussir une épreuve rapporte des points et un largage ; la rater n'enlève rien.

| Épreuves | Caprices |
| --- | --- |
| Protéger un village que les ennemis viennent croquer | Pluie de météores |
| Attraper le Chapardeur avant qu'il file | Lâcher de ballons : les crever fait tomber les ennemis |
| Activer trois relais pour réveiller un satellite | Marée de minis |
| Abattre une soucoupe qui largue des renforts | Gravité plume |
| Casser des œufs avant qu'ils n'éclosent | Les gros bras, puis la nuit noire |

Le Chapardeur, la soucoupe et les œufs existent aussi en contrats de farming.

### Villages et objets

Chaque planète a ses villages, dans son propre style : maisons où l'on entre, escaliers, toits, belvédères et un grand monument. Les maisons s'écroulent sous les tirs. On peut s'y servir de presque tout :

- la machine du monument, un canon à bonhomme, des tonneaux, des caisses, une grosse boule à conduire ;
- un objet propre à la planète : ruche, gong, cristal, bonbon qui fait grandir, cratère, tombe ;
- une créature géante à monter, une par planète ;
- des habitants, qui se cachent quand ça chauffe et offrent un cadeau.

### Creuser

La foreuse ouvre le sol, sous ses pieds ou droit devant. La terre part vite, la roche plus lentement, et le cœur de la planète ne se casse pas : on descend de six à sept mètres au plus. L'eau, la lave, les villages, les tours et les objets sont protégés, et le nombre de trous par endroit est limité. On ne creuse pas de tunnel fermé : les grottes sont déjà dans le décor.

Le détecteur affiche des barres en approchant d'une trouvaille : jarre, filon, fossile, coffre, geyser, nid, robot endormi ou relique.

### Nature

- Grottes éclairées avec un grand coffre ; parfois des ennemis y dorment. Au bout d'un moment, en plein combat, le plafond s'effrite.
- Îlots volants, reliés au sol par une colonne d'air et des tyroliennes. Ils redescendent si on y reste trop longtemps pendant un combat.
- Épaves à fouiller, avec une tourelle à réparer.
- Quatre plantes à manger : dégâts, vitesse, saut ou résistance, pendant une demi-minute.
- Feux de camp qui soignent et champignons qui font rebondir.
- Une petite bête à apprivoiser sur chaque planète. Elle suit, mord et flaire les trésors.
- Une météo propre à chaque planète : elle gêne tout le monde, ennemis compris.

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
| Creuser | B | | |
| Choisir un pouvoir | T, puis 1 2 3 | | |
| Ouvrir, monter à bord | E | | |
| Appeler la navette | V | | |
| Pause et atelier | P | | |

En gardant G appuyé, les rampes s'enchaînent. Le grappin ramène les petits ennemis, arrache les boucliers et tire le joueur vers le décor ou les gros ennemis.

Les touches suivent leur position sur le clavier : sur un clavier QWERTY, ce sont W A S D.

Sur téléphone et tablette, le pouce gauche marche et le pouce droit tourne la vue. Six petites touches entourent le tir :

- un appui sur Viser garde la visée, un second la relâche ;
- le marteau ouvre mur, rampe, tour et foreuse ;
- toucher l'arme affichée en change ;
- on peut tirer, viser ou sauter en glissant pour tourner en même temps.

Leur taille se règle dans Réglages.

L'aide à la visée s'active aussi dans Réglages, sur tous les appareils. Le viseur ralentit près d'un ennemi et le suit pendant qu'on tire ou qu'on vise ; un geste franc reprend toujours la main. Elle est coupée par défaut.

## Qualité de l'image

En automatique, l'image est rendue jusqu'à 2 pixels par point d'écran, puis un filtre de netteté compense l'agrandissement. Si l'image rame, le jeu essaie une résolution plus basse et ne la garde que si elle accélère vraiment. Le choix se force dans Réglages.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/outils.js` | Maths, bruit, formes de base, matière cartoon |
| `js/planetes.js` | Les six planètes et Mastoc, leur décor, l'herbe et le ciel |
| `js/lieux.js` | Villages, maisons, monuments et leurs collisions |
| `js/creuser.js` | Foreuse, trous dans le sol, trésors enfouis, détecteur |
| `js/merveilles.js` | Objets utilisables, machines, habitants, créatures à monter |
| `js/nature.js` | Grottes, îlots, tyroliennes, épaves, plantes, petites bêtes, météo |
| `js/modeles.js` | Personnages, armes, navette, ennemis, boss |
| `js/skins.js` | Les dix skins premium |
| `js/effets.js` | Rendu, particules, projectiles, butin |
| `js/construction.js` | Murs, rampes, tours, câble du grappin, trou noir |
| `js/pouvoirs.js` | Pouvoirs, fusions, expérience, combo |
| `js/allies.js` | Robot et tourelles de poche |
| `js/ennemis.js` | Comportement des ennemis, du boss et des soucoupes |
| `js/missions.js` | Contrats à mission, ver des dunes, survie, zone, largages |
| `js/epreuves.js` | Vagues spéciales de la survie |
| `js/titans.js` | Titans et leurs mutations |
| `js/pantins.js` | Corps articulés des maîtres d'armes, poses, tissus |
| `js/maitres.js` | Maîtres d'armes : garde, esquive parfaite, traces au sol, six styles de combat |
| `js/tours.js` | Tours à étages : neuf niveaux, armes, montée et tir depuis le haut |
| `js/arene.js` | Combats en équipe : robots, trois modes, score |
| `js/reseau.js` | Jeu en ligne : salons et synchronisation des matchs |
| `js/ferme.js` | Mode farming : contrats, camps, balise, extracteurs, danger |
| `js/joueur.js` | Armes, grappin, construction, pilotage de la navette |
| `js/commandes.js` | Clavier, souris, tactile |
| `js/boutique.js` | Skins possédés et lien avec le paiement de l'application |
| `js/interface.js` | Affichage, atelier, radar |
| `js/son.js` | Sons et musique, générés par le code |
| `js/jeu.js` | Boucle de jeu, collisions des tirs, sauvegarde |
| `js/three.min.js` | Three.js 0.160.1 (licence MIT) |

Pour ajouter du contenu, partir de `PLANETES` dans `js/planetes.js`, de `TENUES` dans `js/modeles.js` et `js/skins.js`, de `TITANS` dans `js/titans.js`, de `POUVOIRS` et `FUSIONS` dans `js/pouvoirs.js`.
