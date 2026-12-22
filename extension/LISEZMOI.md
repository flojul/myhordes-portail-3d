# Portail 3D pour MyHordes, extension (script non officiel)

**Ce que ça fait :** sur votre ville MyHordes, un bouton « Portail 3D (script non officiel) » apparaît dans la marge de gauche (tout en bas de la page sur un petit écran). Il ouvre la ville en 3D derrière la page du jeu : quand vous cliquez un lieu, le panneau qui s'affiche est la vraie page du jeu, avec ses vrais boutons. « Affichage classique », en bas à gauche du portail, vous ramène au jeu à tout moment.

**Ce que ça lit :** votre tableau de bord, les citoyens, les chantiers, la banque, votre maison, votre sac, la porte, la carte et les registres, seulement quand vous ouvrez le portail ou un lieu. Après une action, il relit ce qui a changé pour mettre la ville 3D à jour. Si un texte est en cours d'écriture dans le jeu, le portail ne change pas de page.

**Ce que font les boutons :** ceux du panneau sont ceux du jeu. Cliquer « Participer » ou « Sortir » agit donc pour de vrai, exactement comme sur la page classique, avec les mêmes demandes de confirmation.

**Ce que ça ne fait pas :** le portail ne clique jamais un bouton d'action à votre place (il suit seulement les liens de navigation du lieu que vous ouvrez), ne décide rien, et n'envoie aucune donnée ailleurs qu'au jeu. Le forum et les messages privés s'affichent, mais le portail ne lit pas leur contenu.

## Le bouton n'apparaît pas ?
Il ne se montre que sur les pages de la ville. Il est absent si votre citoyen est dehors, mort ou sans ville, ou si la gazette du matin n'est pas encore lue. Rechargez aussi la page du jeu après l'installation.

## Installer (Chrome, Edge, Brave)
1. Ouvrez `chrome://extensions` et activez « Mode développeur ».
2. Cliquez « Charger l'extension non empaquetée » et choisissez le dossier `extension-prete`.
3. Rechargez la page du jeu.

Pour l'enlever : bouton « Supprimer » sur la même page.

Construire : `npm ci && npm run extension`. Code AGPL-3.0, images du jeu CC BY-NC-SA 4.0 (voir `LICENCES`).
