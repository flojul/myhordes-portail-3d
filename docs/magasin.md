# Publier sur le Chrome Web Store (extension non listée)

Chrome met alors l'extension à jour tout seul, chez tous ceux qui l'ont installée depuis le magasin.

Publiée le 2026-12-26 : <https://chromewebstore.google.com/detail/portail-3d-pour-myhordes/jlpillfhnojpfhkibjddapbfebmflgbk>

## Une seule fois
1. Créer un compte développeur sur <https://chrome.google.com/webstore/devconsole> : la validation en deux étapes du compte Google est obligatoire, et l'inscription coûte 5 $, une fois.
2. « Nouvel élément », puis envoyer `magasin/portail-3d-myhordes-….zip` (fabriqué par `npm run -s extension && node outils/magasin.mjs`).
3. Remplir la fiche et la page « Confidentialité » avec les textes ci-dessous.
4. « Distribution » : visibilité **Non répertoriée**, gratuit, toutes les régions.
5. Envoyer pour examen. Une fois acceptée, donner le lien de la fiche aux joueurs. Ceux qui avaient installé le ZIP à la main doivent retirer cette copie, sinon le portail serait là deux fois.

## Envoi automatique depuis GitHub
`.github/workflows/magasin.yml` envoie chaque version publiée sur GitHub au magasin et demande l'examen. Le magasin refuse les envois pendant un examen : toutes les six heures, la dernière version est proposée à nouveau si elle n'y est pas encore. Sans les réglages ci-dessous, il n'envoie rien.

Réglé le 2026-12-27. Pour le refaire, avec le même compte Google que le magasin :

1. **Projet.** <https://console.cloud.google.com/projectcreate> : donner un nom, « Créer », puis vérifier que ce projet est choisi dans la liste en haut de la page.
2. **Accès au magasin.** <https://console.cloud.google.com/apis/library/chromewebstore.googleapis.com> : « Activer ».
3. **Compte robot.** <https://console.cloud.google.com/iam-admin/serviceaccounts> → « Créer un compte de service », un nom, puis « OK » sans ajouter de rôle. Copier son adresse (`…@….iam.gserviceaccount.com`).
4. **Clé.** Cliquer cette adresse → onglet « Clés » → « Ajouter une clé » → « Créer une clé » → « JSON » → « Créer ». Le fichier téléchargé est un **secret**, à ne montrer à personne.
5. **Autoriser le robot.** <https://chrome.google.com/webstore/devconsole> → menu de gauche, « Paramètres » (sous « Éditeur ») → tout en bas, champ « Compte de service » (pas « Comptes des testeurs de confiance ») : coller l'adresse, puis « Ajouter un compte de service ». Un seul est permis par éditeur.
6. **Identifiant.** Même page, en haut : copier « ID de l'éditeur ».
7. **GitHub.** Settings → Secrets and variables → Actions : secret `CWS_CLE` (tout le contenu du fichier JSON, accolades comprises) et, dans l'onglet Variables, `CWS_EDITEUR` (l'ID de l'éditeur). Effacer ensuite le fichier JSON.
8. **Essai.** Actions → « Envoyer au Chrome Web Store » → « Run workflow », case « Vérifier l'accès seulement » cochée : l'accès est essayé, rien n'est envoyé.

Clé perdue ou montrée par erreur : la supprimer dans Google Cloud (« Clés »), en créer une autre et remplacer le secret.

## Avant chaque version
Le règlement des scripts de MyHordes demande que le joueur puisse lire ce que fait le script avant de l'installer, et qu'il soit prévenu quand une mise à jour ajoute une fonction importante. Donc : relire la fiche ci-dessous, et écrire ce qui change en haut de `src/nouveautes.js` : la page « Nouveautés » s'ouvre une fois après la mise à jour.

## À chaque version, à la main
Augmenter `version` dans `extension/manifest.json`, refaire le ZIP, « Package » → « Importer un nouveau package », puis envoyer. Chrome l'installe chez les joueurs dans les heures qui suivent l'acceptation.

## Fiche
**Nom :** Portail 3D pour MyHordes (non officiel)

**Catégorie :** Jeux. **Langue :** français.

**Description :**
> Votre ville MyHordes en 3D, derrière les vraies pages du jeu.
>
> **Ce que ça fait.** Un bouton « Jouer en 3D » apparaît dans la marge du jeu. Il ouvre votre ville en 3D derrière la page : maisons selon leur vrai niveau, chantiers, habitants, remparts. Quand vous cliquez un bâtiment, le portail suit le lien du jeu vers cette page, et le panneau qui s'ouvre est la vraie page, avec ses vrais boutons. Le bandeau, le menu de la ville et, dehors, la carte avec ses flèches sont ceux du jeu, seulement déplacés. Dehors, la 3D montre la case où vous êtes ; la vue du ciel reprend la carte que le jeu vous affiche. Dans un hôpital, un hôtel ou un bunker, le couloir est montré en 3D, à la place de l'image du jeu (« Page du jeu » la rend). « Affichage classique » vous ramène au jeu à tout moment.
>
> **Ce que ça ne fait pas.** Aucune action n'est faite ni décidée à votre place : c'est vous qui cliquez. Le portail ne demande rien au jeu de lui-même : la ville se complète avec les pages que vous ouvrez.
>
> **Ce que ça lit.** Seulement ce qui est affiché sur les pages du jeu que vous ouvrez pendant que la 3D est ouverte : votre citoyen, la ville, les citoyens, les chantiers, la banque, votre maison, votre sac, la carte, les registres, l'icône homme ou femme des bulles de profil, l'image du couloir dans un bâtiment. Du forum de votre ville, seulement les titres des sujets ; jamais les messages, ni les messages privés.
>
> **Ce que ça garde.** Dans votre navigateur seulement : la dernière vue de la ville, ces titres, ces icônes, vos réglages et l'apparence de votre personnage. Rien n'est envoyé à personne : ni serveur, ni compte, ni publicité, ni mesure d'audience.
>
> Script non officiel, fait par un fan.
>
> À vos risques : vous utilisez ce portail à vos propres risques. Ses auteurs et contributeurs ne pourront pas être tenus responsables d’une sanction (avertissement, suspension, bannissement), de la perte d’un citoyen, de PA ou d’objets, ni de toute autre conséquence de son utilisation, dans les limites permises par la loi.
>
> Il faut un compte MyHordes et un citoyen en ville. Conçu pour ordinateur.
>
> Gratuit, sans usage commercial, code ouvert (AGPL-3.0) : https://github.com/flojul/myhordes-portail-3d. Images et textes du jeu : MyHordes, d'après Hordes de Motion Twin, CC BY-NC-SA 4.0. Ni fait ni approuvé par l'équipe de MyHordes ou par Motion Twin.

## Ce qui change entre les deux versions
La copie GitHub peut se mettre à jour sur un appui du joueur, jamais toute seule (`extension/maj/`, liste des fichiers écrite par `outils/maj.mjs` dans `site/maj/`). Le magasin interdit d'aller chercher du code ailleurs : `outils/magasin.mjs` enlève tout cela du paquet et s'arrête s'il en reste. Dans les deux, `avis.js` propose de recharger la page du jeu quand l'extension vient d'être remplacée.

## Page « Confidentialité »
- **Objectif unique :** afficher en 3D la ville du joueur sur les sites du jeu MyHordes.
- **Accès aux sites (myhordes.eu, .fr, .de, myhord.es) :** nécessaire pour lire ce qui est affiché sur les pages que le joueur ouvre, sans aucune demande de l'extension au jeu, et placer la 3D derrière la page. Aucun autre site n'est concerné.
- **Code distant :** non. Tout le code et tous les modèles sont dans le paquet. Le code du paquet n'est ni réduit ni masqué ; les sources sont sur GitHub.
- **Données :** cocher « Contenu de sites Web » (l'état de la partie, gardé dans le navigateur seulement). L'extension retient aussi l'icône homme ou femme des bulles de profil affichées par le jeu : si le formulaire la range dans « Informations permettant d'identifier personnellement l'utilisateur », cocher aussi cette case. Cocher les trois engagements : pas de vente, pas d'autre usage, pas de solvabilité.
- **Règles de confidentialité :** https://github.com/flojul/myhordes-portail-3d/blob/main/CONFIDENTIALITE.md

## Images
Toutes dans `magasin/images/` (hors du dépôt), prises dans la **démo** seulement : jamais d'une vraie partie, à cause des pseudos et des images de profil.
- **Icône 128 px :** déjà dans le paquet (le petit zombie du jeu, refait en cubes 3D).
- **Captures 1280 × 800 :** `1-ville`, `2-nuit`, `3-banque`, `4-dehors`, `5-batiment`.
- **Petite vignette 440 × 280 :** `vignette-440x280.png`.
