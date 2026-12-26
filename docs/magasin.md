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
`.github/workflows/magasin.yml` envoie chaque version publiée sur GitHub au magasin et demande l'examen. Sans les réglages ci-dessous, il n'envoie rien.

1. Sur <https://console.cloud.google.com> : créer un projet, puis chercher « Chrome Web Store API » et l'activer.
2. « IAM et administration » → « Comptes de service » → créer un compte, sans lui donner de rôle. Copier son adresse (`…@….iam.gserviceaccount.com`).
3. Dans ce compte de service : « Clés » → « Ajouter une clé » → « JSON ». Un fichier est téléchargé : c'est un **secret**, à ne montrer à personne.
4. Tableau de bord du magasin → « Compte » (Account) : ajouter l'adresse du compte de service. Un seul est permis par éditeur.
5. Tableau de bord du magasin → « Éditeur » → « Paramètres » (Publisher → Settings) : copier l'identifiant d'éditeur.
6. GitHub → Settings → Secrets and variables → Actions : secret `CWS_CLE` (tout le contenu du fichier JSON) et, dans l'onglet Variables, `CWS_EDITEUR` (l'identifiant d'éditeur). Effacer ensuite le fichier JSON.
7. GitHub → Actions → « Envoyer au Chrome Web Store » → « Run workflow », case « Vérifier l'accès seulement » cochée : l'accès est essayé, rien n'est envoyé.

Clé perdue ou montrée par erreur : la supprimer dans Google Cloud (« Clés »), en créer une autre et remplacer le secret.

## À chaque version, à la main
Augmenter `version` dans `extension/manifest.json`, refaire le ZIP, « Package » → « Importer un nouveau package », puis envoyer. Chrome l'installe chez les joueurs dans les heures qui suivent l'acceptation.

## Fiche
**Nom :** Portail 3D pour MyHordes (non officiel)

**Catégorie :** Jeux. **Langue :** français.

**Description :**
> Votre ville MyHordes en 3D, derrière les vraies pages du jeu.
>
> Un bouton « Jouer en 3D » apparaît dans la marge du jeu. Il ouvre votre ville en 3D : maisons selon leur vrai niveau, chantiers, habitants, remparts, désert, zombies et bâtiments à explorer. Quand vous cliquez un lieu, le panneau qui s'ouvre est la vraie page du jeu, avec ses vrais boutons.
>
> Script non officiel, fait par un fan. Il ne joue pas à votre place : aucune action n'est faite ni décidée automatiquement. Il n'envoie rien ailleurs qu'au jeu : ni serveur, ni compte, ni publicité, ni mesure d'audience. « Affichage classique » vous ramène au jeu à tout moment.
>
> À vos risques : vous utilisez ce portail à vos propres risques. Ses auteurs et contributeurs ne pourront pas être tenus responsables d’une sanction (avertissement, suspension, bannissement), de la perte d’un citoyen, de PA ou d’objets, ni de toute autre conséquence de son utilisation, dans les limites permises par la loi.
>
> Il faut un compte MyHordes et un citoyen en ville. Conçu pour ordinateur.
>
> Gratuit, sans usage commercial, code ouvert (AGPL-3.0) : https://github.com/flojul/myhordes-portail-3d. Images et textes du jeu : MyHordes, d'après Hordes de Motion Twin, CC BY-NC-SA 4.0. Ni fait ni approuvé par l'équipe de MyHordes ou par Motion Twin.

## Page « Confidentialité »
- **Objectif unique :** afficher en 3D la ville du joueur sur les sites du jeu MyHordes.
- **Accès aux sites (myhordes.eu, .fr, .de, myhord.es) :** nécessaire pour lire l'état de la partie que le jeu affiche déjà et placer la 3D derrière la page. Aucun autre site n'est concerné.
- **Code distant :** non. Tout le code et tous les modèles sont dans le paquet. Le code est réduit, pas masqué ; les sources sont sur GitHub.
- **Données :** cocher « Contenu de sites Web » (l'état de la partie, gardé dans le navigateur seulement). L'extension lit aussi le pronom choisi dans les réglages du jeu : si le formulaire le range dans « Informations permettant d'identifier personnellement l'utilisateur », cocher aussi cette case. Cocher les trois engagements : pas de vente, pas d'autre usage, pas de solvabilité.
- **Règles de confidentialité :** https://github.com/flojul/myhordes-portail-3d/blob/main/CONFIDENTIALITE.md

## Images
Toutes dans `magasin/images/` (hors du dépôt), prises dans la **démo** seulement : jamais d'une vraie partie, à cause des pseudos et des images de profil.
- **Icône 128 px :** déjà dans le paquet (le petit zombie du jeu, refait en cubes 3D).
- **Captures 1280 × 800 :** `1-ville`, `2-nuit`, `3-banque`, `4-dehors`, `5-batiment`.
- **Petite vignette 440 × 280 :** `vignette-440x280.png`.
