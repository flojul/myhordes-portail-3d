# Portail 3D pour MyHordes, extension (script non officiel)

**Ce que ça fait :** sur votre ville MyHordes et sur les cases de l'Outre-Monde, un bouton « Portail 3D (script non officiel) » apparaît dans la marge de gauche (tout en bas de la page sur un petit écran). Il ouvre la ville en 3D derrière la page du jeu : quand vous cliquez un lieu, le panneau qui s'affiche est la vraie page du jeu, avec ses vrais boutons. Dehors, la 3D montre la case que la page du jeu affiche : zombies, corps, bâtiment, citoyens présents, fouille en cours, cachette. « Affichage classique », en bas à gauche du portail, vous ramène au jeu à tout moment.

**Le bandeau du haut** est celui du jeu, seulement déplacé : pages, points, états, sac, horloge, annuaire et sortie sont les vrais, avec leurs bulles. Le portail y ajoute la défense de la ville et l'attaque estimée, et le bouton à trois barres du jeu ouvre et ferme le menu de la ville.

**Ce que ça lit :** votre tableau de bord, les citoyens, les chantiers, la banque, votre maison, votre sac, la porte, la carte et les registres, seulement quand vous ouvrez le portail ou un lieu. Pour donner aux personnages la bonne apparence, il lit aussi, une fois par semaine au plus, le pronom choisi dans vos réglages (cette case seulement, rien d'autre de la page), et retient l'icône homme ou femme des bulles de profil que le jeu affiche quand vous cliquez un joueur. Après une action, il relit ce qui a changé pour mettre la ville 3D à jour. Si un texte est en cours d'écriture dans le jeu, le portail ne change pas de page.

**Pour avancer dehors,** les quatre flèches de la carte du jeu sont posées autour de votre personnage, dans la 3D, avec leurs couleurs de danger. Ce sont les vraies : un clic dessus dépense 1 PA et vous déplace, comme sur la page classique. Le portail ne les clique jamais à votre place.

**Dehors :** le portail ne demande rien de plus au jeu. Il relève ce que la page de la case affiche déjà (position, zombies, bâtiment, objets au sol, sac, citoyens présents, chances de survie), jamais les discussions de la zone. Le jeu ne donnant plus la ville quand on est dehors, la dernière vue de celle-ci (citoyens, chantiers, banque) est gardée dans votre navigateur, et nulle part ailleurs. Votre jauge de Goule, si vous en avez une, est affichée comme dans le jeu, à vous seul, et n'est jamais gardée.

**Ce que font les boutons :** ceux du panneau sont ceux du jeu. Cliquer « Participer », « Sortir » ou une flèche de la carte agit donc pour de vrai, exactement comme sur la page classique, avec les mêmes demandes de confirmation.

**Dans un hôpital, un hôtel ou un bunker :** le portail montre l'intérieur en 3D, vu de dessus, à la lampe. Les flèches, l'oxygène, la jauge d'activité, les boutons, le sac et le sol sont les vrais, ceux de la page du jeu, posés sur la scène : c'est vous qui cliquez. Le portail ne demande rien de plus au jeu. Il relève ce que la page affiche à cet instant (forme du couloir, porte, zombies, boutons présents) et la scène suit, un peu après. Il ne montre ni plan, ni case voisine, ni zombie que le jeu ne dessine pas. Les corps et les meubles que le jeu dessine dans ses couloirs (lits, plantes, bancs, barils, grilles…) sont reconnus dans l'image affichée et placés au même endroit ; dans le doute, rien n'est mis. Les gravats, les lampes, les taches et ce qui est accroché aux autres murs sont un décor à nous. Si l'image du jeu n'est pas lisible avec certitude, le portail se retire de lui-même et vous laisse la page classique ; il revient quand vous sortez du bâtiment. Le bandeau du jeu se rentre pour laisser toute la place ; « Menu », en haut à gauche, le ramène. « Page du jeu », juste à côté, fait la même chose à la demande.

**Ce que ça ne fait pas :** le portail ne clique jamais un bouton d'action à votre place (il suit seulement les liens de navigation du lieu que vous ouvrez), ne décide rien, et n'envoie aucune donnée ailleurs qu'au jeu. Le forum et les messages privés s'affichent, mais le portail ne lit pas leur contenu.

## Le bouton n'apparaît pas ?
Il ne se montre que sur les pages de la ville, sur les cases de l'Outre-Monde et dans les bâtiments que l'on explore. Il est absent si votre citoyen est mort ou sans ville, ou si la gazette du matin n'est pas encore lue. Rechargez aussi la page du jeu après l'installation.

## Installer (Chrome, Edge, Brave)
1. Ouvrez `chrome://extensions` et activez « Mode développeur ».
2. Cliquez « Charger l'extension non empaquetée » et choisissez le dossier `extension-prete`.
3. Rechargez la page du jeu.

Pour l'enlever : bouton « Supprimer » sur la même page.

Construire : `npm ci && npm run extension`. Code AGPL-3.0, images du jeu CC BY-NC-SA 4.0 (voir `LICENCES`).
