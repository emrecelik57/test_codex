# Brumegarde : Cendres

Jeu d'action 3D réaliste et sombre, jouable au téléphone dans un navigateur.
Une veilleuse en armure traverse une ville fortifiée en ruine, abat trois géants,
les Mornes, puis sonne le glas pour affronter le Sonneur. L'univers, les noms,
les personnages, les décors et la musique sont originaux.

## Jouer en local

    cd cendres
    python3 -m http.server 8000

Puis ouvrir `http://localhost:8000`. Sur un téléphone relié au même Wi-Fi :
`http://<adresse-de-l-ordinateur>:8000`. Environ 15 Mo à charger.

## Commandes

| Action | Téléphone | Clavier et souris |
| --- | --- | --- |
| Avancer | pouce gauche | ZQSD ou flèches |
| Regarder | glisser à droite, même depuis un bouton | souris |
| Frapper (trois coups) | toucher **Marteau** | clic gauche |
| Coup lourd | garder **Marteau** appuyé | clic gauche gardé, ou C |
| Esquiver | **Roulade** | Maj |
| Sauter | **Saut** | Espace |
| Grappin | garder **Grappin** appuyé | E ou clic droit gardé |
| Fondre sur un point faible | **Marteau** en vol | clic gauche en vol |
| Cierge de soin | **Cierge** | R |
| Viser | **Cible** | A, Tab ou clic du milieu |
| Sonner le glas | bouton affiché au beffroi | F ou Entrée |
| Pause | en haut à droite | Échap ou P |

Les braseros soignent, rechargent les cierges et servent de point de reprise.
Chaque Morne abattu rend la veilleuse plus forte. Quand sa jauge claire est vide,
un Morne s'agenouille : son cœur prend alors bien plus de dégâts.
La progression est gardée dans le navigateur.

## Fichiers

- `js/matter.js` : matières, brume, humidité, usure
- `js/view.js` : ciel, ombres, halo, rayons, étalonnage, niveaux de qualité
- `js/city.js` : placement de la ville, collisions, niveaux de détail
- `js/actor.js` : personnages à 21 os et animations
- `js/hero.js` : la veilleuse, le grappin, la cape simulée, la caméra
- `js/foes.js` : les Mornes, le Sonneur, les cendreux et leurs attaques
- `js/fx.js`, `js/sound.js`, `js/input.js`, `js/main.js` : effets, son synthétisé, commandes, déroulé
- `data/` : modèles, animations et textures au format du jeu

## Crédits

- Modèles : sculptés par programme pour ce jeu.
- Textures et ciel : tirés de [Poly Haven](https://polyhaven.com) (CC0), retravaillés.
- Animations : adaptées de la base de capture de mouvement de l'université
  Carnegie Mellon (mocap.cs.cmu.edu), créée avec le soutien de la NSF (EIA-0196217).
- [three.js](https://threejs.org) r160, licence MIT.
