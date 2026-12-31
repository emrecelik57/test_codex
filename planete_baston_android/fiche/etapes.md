# Mettre Orbrawl sur le Play Store

Dans l'ordre. Les étapes 1 à 3 demandent le titulaire du compte : identité, paiement et adresse.

## 1. Le compte

- Créer un compte développeur Google Play : 25 $ une seule fois, 18 ans ou plus, pièce d'identité possible.
- Créer le profil de paiement, qui reçoit l'argent des skins.
- À savoir avant de vendre : l'adresse e-mail du développeur est publique, et l'adresse postale complète le devient aussi dès que l'appli rapporte de l'argent.

## 2. L'application

- Créer l'application : nom « Orbrawl: Planet Shooter », français, Jeu, gratuite.
- Accepter la signature par Google, puis envoyer `orbrawl-play-store.aab` dans un **test fermé**.
- Garder précieusement le fichier de clé `planete-baston-cle-a-garder.zip` : il servira à chaque mise à jour.

## 3. La politique de confidentialité

- Compléter les trois passages entre crochets de `confidentialite.html` : date, nom, e-mail.
- La mettre en ligne à une adresse publique en `https://`, puis coller le lien dans la Play Console. Elle est aussi lisible dans le jeu, dans Réglages.

## 4. La fiche

Copier les textes de `textes.md` et envoyer les images.

## 5. Les déclarations

Réponses proposées. Relire chaque question avant de valider, car c'est le développeur qui s'engage.

| Question | Réponse proposée |
| --- | --- |
| Publicités | Non |
| Accès restreint, identifiants | Non, tout le jeu est accessible |
| Public visé | 13 ans et plus. Viser les enfants déclenche les règles « Familles », plus strictes |
| Violence | Oui, dessin animé, contre des monstres, des robots et des personnages d'autres joueurs, sans sang |
| Sexe, drogue, gros mots, jeux d'argent | Non |
| Achats numériques | Oui, des skins au prix affiché, sans tirage au sort |
| Échanges entre joueurs | Sans jeu en ligne : non. Avec le jeu en ligne : oui, des inconnus jouent ensemble, mais sans discussion, et les noms sont tirés au hasard |
| Données collectées par le jeu | Sans jeu en ligne : aucune. Le formulaire est obligatoire même dans ce cas. Avec le jeu en ligne : relire chaque ligne, car le nom de jeu et les mouvements passent par le serveur, sans y être gardés |

Pour les données, un point est à relire au moment de remplir : le paiement est géré par Google Play et le jeu n'accède ni à la carte ni à l'adresse de l'acheteur. L'aide de Google semble dispenser de le déclarer, mais je n'ai pas pu lire la phrase exacte.

## 6. Les dix skins

Une fois l'appli envoyée, créer dix produits à achat unique, à 5,00 €, puis les activer. L'identifiant doit être exactement celui-ci et ne peut plus être changé.

| Identifiant | Nom | Description |
| --- | --- | --- |
| `skin_kitsune` | Neon Kitsune | Skin de renarde au néon |
| `skin_dragon` | Ruby Dragon | Skin de dragon rouge ailé |
| `skin_shogun` | Nova Shogun | Skin de samouraï de l'espace |
| `skin_empress` | Frost Empress | Skin de reine des glaces |
| `skin_reaper` | Astral Reaper | Skin de faucheur cosmique |
| `skin_solaire` | Solar Knight | Skin de chevalier solaire |
| `skin_loup` | Cyber Wolf | Skin de loup mécanique |
| `skin_dj` | DJ Supernova | Skin de DJ à boule disco |
| `skin_kraken` | Abyss Kraken | Skin de pieuvre des abysses |
| `skin_panda` | Turbo Panda | Skin de panda à fusées |

Ajouter son propre compte dans les « testeurs de licence » de la Play Console : il pourra acheter un skin sans être débité, pour vérifier que tout marche.

## 7. Le jeu en ligne

Il est prêt mais caché, car il lui faut un serveur à ton nom. Le guide est dans `orbrawl_serveur/README.md`. On peut sortir le jeu sans, et l'ajouter dans une mise à jour.

## 8. Le test fermé, puis la sortie

- Pour un compte personnel récent, au moins 12 testeurs doivent rester inscrits 14 jours de suite.
- Ensuite, demander l'accès à la production et sortir le jeu.
