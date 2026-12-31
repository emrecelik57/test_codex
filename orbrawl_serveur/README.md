# Serveur en ligne d'Orbrawl

Petit serveur pour les matchs en ligne. Il réunit jusqu'à six joueurs dans un salon et fait passer leurs messages. Il n'enregistre rien et ne vérifie pas les triches. Il sert aussi le jeu lui-même : son adresse ouvre Orbrawl dans un navigateur, et peut se partager.

Il est prévu pour Cloudflare Workers, dont l'offre gratuite suffit pour commencer : environ 100 matchs complets de quatre minutes par jour, d'après les limites annoncées par Cloudflare. Au-delà, les matchs en ligne s'arrêtent jusqu'au lendemain ; le reste du jeu continue de marcher.

## Mise en route

1. Créer un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com).
2. Ouvrir **Workers & Pages**, puis **Create application**, puis **GitHub**. Se connecter et choisir le dépôt `test_codex`.
3. Régler le projet :

   | Réglage | Valeur |
   | --- | --- |
   | Nom du Worker | `orbrawl` (exactement, sinon la construction échoue) |
   | Root directory | `orbrawl_serveur` |
   | Deploy command | `npx wrangler deploy` (déjà rempli) |

4. Choisir **Save and Deploy**.
5. Si la construction échoue parce que le dossier est introuvable, c'est que Cloudflare lit une autre branche. Dans **Settings**, **Build**, **Branch control**, choisir la branche qui contient `orbrawl_serveur`, puis relancer.
6. Noter l'adresse, de la forme `https://orbrawl.NOM.workers.dev`, et l'ouvrir : dans **En équipe**, le bouton **En ligne** doit apparaître.

Ces étapes suivent la documentation de Cloudflare. Elles n'ont pas été essayées sur un vrai compte.

## Relier l'application Android

Écrire l'adresse dans `SERVEUR`, en haut de `../planete_baston/js/reseau.js`, sans barre finale. Augmenter `versionCode`, puis refaire l'application. Mettre aussi à jour la fiche et les déclarations du Play Store : voir `../planete_baston_android/fiche/etapes.md`.

## Essayer sur son ordinateur

```bash
cd orbrawl_serveur
npx wrangler dev
```

Puis ouvrir `http://localhost:8787` dans deux fenêtres.

## Comment ça marche

- `/api/rapide?mode=` donne le code d'un salon public où il reste de la place. `/api/prive` donne un code neuf.
- `/api/salon/CODE` ouvre la connexion. Les messages envoyés ont la forme `destinataire|contenu` : `*` pour tous les autres, `j2` pour un joueur, `0` pour le serveur.
- Le plus ancien du salon est l'hôte : son appareil fait vivre les robots, l'objectif et le score. S'il part ou se tait, un autre prend sa place.
- Chaque joueur est limité à 45 messages par seconde et à six places par salon. Une connexion muette 25 secondes est fermée.
