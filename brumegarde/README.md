# Brumegarde

Jeu d'action 3D jouable au téléphone, dans un navigateur. On se balance au grappin
entre les toits d'une ville fortifiée pour arrêter des géants de pierre avant
qu'ils n'atteignent le Grand Carillon. Univers, personnages, décors et musique
sont originaux.

## Jouer en local

    cd brumegarde
    python3 -m http.server 8000

Puis ouvrir `http://localhost:8000`. Pour jouer sur un téléphone relié au même
Wi-Fi, ouvrir `http://<adresse-de-l-ordinateur>:8000`.

## Commandes

| Action | Téléphone | Clavier et souris |
| --- | --- | --- |
| Courir | pouce gauche | ZQSD ou flèches |
| Regarder | glisser à droite, même depuis un bouton | souris |
| Grappin | maintenir **Grappin**, relâcher pour s'envoler | maintenir E ou clic droit |
| Sauter, bourrasque en l'air | **Saut** | Espace |
| Foncer sur un cœur d'ambre | **Frapper** | clic gauche ou F |
| Pause | bouton en haut à droite | Échap |

Plus on va vite, plus on frappe fort. Enchaîner les coups sans toucher le sol
multiplie le score.

## Fichiers

- `js/world.js` : la ville (maisons, canal, remparts), collisions, effondrements
- `js/hero.js` : Isaure, grappin, physique et caméra
- `js/giants.js` : les Mornes, leurs animations et leurs attaques
- `js/fx.js` : ciel, heures du jour, particules
- `js/sound.js` : sons et musique synthétisés
- `js/input.js` : tactile, clavier, souris
- `js/main.js` : vagues, score, affichage, qualité automatique
- `vendor/three.min.js` : three.js r160 (licence MIT)
