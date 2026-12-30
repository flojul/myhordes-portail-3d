# Portail 3D pour MyHordes, extension (script non officiel)

> **Extension suspendue depuis le 30 décembre 2026 :** elle lit elle-même des pages et des données du jeu depuis le navigateur du joueur, ce que les règles de MyHordes n'autorisent pas. Elle n'est plus proposée au téléchargement en attendant l'avis de l'équipe du jeu. Si vous l'avez installée, désactivez-la ou supprimez-la.

**À vos risques :** vous utilisez ce portail à vos propres risques. Ses auteurs et contributeurs ne pourront pas être tenus responsables d’une sanction (avertissement, suspension, bannissement), de la perte d’un citoyen, de PA ou d’objets, ni de toute autre conséquence de son utilisation, dans les limites permises par la loi. Le portail est écrit pour respecter les règles des scripts de MyHordes, mais il n’est pas validé par l’équipe du jeu, qui reste seule à décider. En cas de doute, n’utilisez pas l’extension.

**Ce que ça fait :** sur votre ville MyHordes et sur les cases de l'Outre-Monde, un bouton « Jouer en 3D » (script non officiel) apparaît dans la marge de gauche (tout en bas de la page sur un petit écran). Il ouvre la ville en 3D derrière la page du jeu : quand vous cliquez un lieu, le panneau qui s'affiche est la vraie page du jeu, avec ses vrais boutons. Dehors, la 3D montre la case que la page du jeu affiche : zombies, corps, bâtiment, citoyens présents, fouille en cours, cachette. « Affichage classique », en bas à gauche du portail, vous ramène au jeu à tout moment.

**Le bandeau du haut** est celui du jeu, seulement déplacé : pages, points, états, sac, horloge, annuaire et sortie sont les vrais, avec leurs bulles. Le portail y ajoute la défense de la ville et l'attaque estimée, et le bouton à trois barres du jeu ouvre et ferme le menu de la ville.

**Ce que ça lit :** votre tableau de bord, les citoyens, les chantiers, la banque, votre maison, votre sac, la porte, la carte et les registres, seulement quand vous ouvrez le portail ou un lieu. Pour donner aux personnages la bonne apparence, il lit aussi, une fois par semaine au plus, le pronom choisi dans vos réglages (cette case seulement, rien d'autre de la page), et retient l'icône homme ou femme des bulles de profil que le jeu affiche quand vous cliquez un joueur. Après une action, il relit ce qui a changé pour mettre la ville 3D à jour. Quand vous agressez un citoyen, il reconnaît le message que le jeu affiche (rien, blessé, effondré) pour jouer la scène, sans le garder. Si un texte est en cours d'écriture dans le jeu, le portail ne change pas de page.

**Pour avancer dehors,** quatre flèches de bois sont posées sur le sable autour de votre personnage, avec leur nom, le prix (1 PA) et les zombies que la carte annonce (« ? » : rien de connu aujourd'hui). Les couleurs de danger et l'itinéraire restent sur les flèches de la carte. Les vraies flèches du jeu sont posées dessus, transparentes ; quand la souris va sur la carte, à gauche de l'écran, elles y reprennent leur place habituelle. Un clic dépense 1 PA et vous déplace, comme sur la page classique. Le portail ne les clique jamais à votre place.

**Le numéro de version** est écrit en bas à gauche de la 3D et sur la pancarte « Jouer en 3D ».

**Fata Morgana (option, version GitHub).** « Affichage » → « Notes des joueurs sur les cases » montre ce que les joueurs de cette carte partagée ont noté dans votre ville. Rien n'est demandé tout seul : la lecture part quand vous appuyez sur « Lire les notes » ou « Actualiser ». Le site reçoit le numéro de la ville et votre adresse IP, rien d'autre. Pour écrire une note, un lien ouvre leur carte. Tant que l'option est éteinte, une petite bulle du portail le rappelle quand la souris passe sur « Fata Morgana » dans l'annuaire du jeu ; « Non merci » la fait disparaître pour de bon.

**Dehors :** le portail ne demande rien de plus au jeu. Il relève ce que la page de la case affiche déjà (position, zombies, bâtiment, objets au sol, sac, citoyens présents, chances de survie), jamais les discussions de la zone. Quand vous attaquez un zombie, il note aussi l'image du bouton que vous venez de cliquer, pour montrer le geste de la bonne arme. Le jeu ne donnant plus la ville quand on est dehors, la dernière vue de celle-ci (citoyens, chantiers, banque) est gardée dans votre navigateur, et nulle part ailleurs. Votre jauge de Goule, si vous en avez une, est affichée comme dans le jeu, à vous seul, et n'est jamais gardée.

**Ce que font les boutons :** ceux du panneau sont ceux du jeu. Cliquer « Participer », « Sortir » ou une flèche de la carte agit donc pour de vrai, exactement comme sur la page classique, avec les mêmes demandes de confirmation.

**Dans un hôpital, un hôtel ou un bunker :** le portail montre l'intérieur en 3D, vu de dessus, à la lampe. Les flèches, l'oxygène, la jauge d'activité, les boutons, le sac et le sol sont les vrais, ceux de la page du jeu, posés sur la scène : c'est vous qui cliquez. Le portail ne demande rien de plus au jeu. Il relève ce que la page affiche à cet instant (forme du couloir, porte, zombies, boutons présents) et la scène suit, un peu après. Il ne montre ni plan, ni case voisine, ni zombie que le jeu ne dessine pas. Les corps et les meubles que le jeu dessine dans ses couloirs (lits, plantes, bancs, barils, grilles…) sont reconnus dans l'image affichée et placés au même endroit ; dans le doute, rien n'est mis. Les gravats, les lampes, les taches et ce qui est accroché aux autres murs sont un décor à nous. Si l'image du jeu n'est pas lisible avec certitude, le portail se retire de lui-même et vous laisse la page classique ; il revient quand vous sortez du bâtiment. Le bandeau du jeu se rentre pour laisser toute la place ; « Menu », en haut à gauche, le ramène. « Page du jeu », juste à côté, fait la même chose à la demande.

**Décors à nous :** les feuilles du tableau du forum, sur la place, portent les titres des sujets de votre ville, tels que vous les avez vus la dernière fois que vous avez ouvert le forum dans la 3D. Avant la première fois, ce sont les quatre sujets que le jeu épingle dans toute ville neuve. Les feuilles sans titre sont un décor. L'apparence des citoyens (visage, habits, coiffe) est tirée de leur numéro dans la ville : elle ne change pas de la partie et ne dit rien d'eux. Quelques clins d'œil aux autres jeux de Motion Twin sont cachés dans la ville et le ciel ; ils n'ont aucun effet sur votre partie.

**Ce que ça ne fait pas :** le portail ne clique jamais un bouton d'action à votre place (il suit seulement les liens de navigation du lieu que vous ouvrez), ne décide rien, et n'envoie aucune donnée de votre partie ailleurs qu'au jeu (sauf le numéro de la ville, si vous demandez les notes de Fata Morgana, et ce que vous envoyez vous-même avec « Envoyer cette case », une option éteinte au départ). Le forum et les messages privés s'affichent, mais le portail ne lit pas leur contenu, sauf les titres des sujets du forum de votre ville, quand vous l'ouvrez : ni les messages, ni leurs auteurs.

## Le bouton n'apparaît pas ?
Il ne se montre que sur les pages de la ville, sur les cases de l'Outre-Monde et dans les bâtiments que l'on explore. Il est absent si votre citoyen est mort ou sans ville, ou si la gazette du matin n'est pas encore lue. Rechargez aussi la page du jeu après l'installation.

## Installer (Chrome, Edge, Brave, sur ordinateur)
**Le plus simple :** [le Chrome Web Store](https://chromewebstore.google.com/detail/portail-3d-pour-myhordes/jlpillfhnojpfhkibjddapbfebmflgbk). L'extension se met ensuite à jour toute seule. Si vous l'aviez installée à la main, retirez d'abord cette copie, sinon le portail serait là deux fois.

**À la main**, pour avoir une nouvelle version sans attendre :

1. Téléchargez `portail-3d-myhordes-….zip` sur la [page des versions](https://github.com/flojul/myhordes-portail-3d/releases/latest) et décompressez-le dans un endroit où il pourra rester : si le dossier est déplacé ou effacé, l'extension s'arrête.
2. Ouvrez `chrome://extensions` (`edge://extensions` dans Edge, `brave://extensions` dans Brave) et activez « Mode développeur ».
3. Cliquez « Charger l'extension non empaquetée » et choisissez le dossier `portail-3d-myhordes`, celui qui contient `manifest.json`.
4. Rechargez la page du jeu : le bouton « Jouer en 3D » (script non officiel) apparaît dans la marge de gauche.

5. Un onglet « Mises à jour du Portail 3D » s'est ouvert : cliquez « Choisir le dossier de l'extension », prenez le même dossier et acceptez. L'onglet revient : cliquez « Activer les mises à jour » et choisissez **« Autoriser à chaque visite »**.

**Mises à jour d'une copie installée à la main :** après l'étape 5, elles se font toutes seules au démarrage du navigateur ou à l'ouverture du jeu. Si le portail est ouvert à ce moment-là, rien n'est coupé : un avis « Nouvelle version » apparaît en bas à droite, avec un bouton pour l'installer. Pour cela, l'extension demande à GitHub, toutes les trois heures au plus, s'il existe une nouvelle version, vérifie l'empreinte des fichiers changés et ne remplace que les siens, dans son dossier. Rien de votre partie n'est envoyé. Une version qui demanderait plus d'accès ne s'installe jamais seule.

Vous avez sauté l'étape 5 ? Fiche de l'extension dans `chrome://extensions` → « Détails » → « Options de l'extension ». Sans elle, l'avis en jeu vous y mènera. Brave peut bloquer le choix du dossier : prenez alors la version du magasin, ou remplacez le dossier à la main, cliquez ↻ sur la carte de l'extension et rechargez la page du jeu.

**Version 0.6.4 ou plus ancienne, installée à la main :** remplacez le dossier une dernière fois à la main, au même endroit, puis cliquez ↻ et passez à l'étape 5 par « Options de l'extension ».

**Un bug ?** Le lien « Signaler un bug », en bas à gauche du portail, ouvre un [ticket sur GitHub](https://github.com/flojul/myhordes-portail-3d/issues/new?template=bug.yml) dans un nouvel onglet. Rien n'y est joint. Le ticket est public : n'y mettez ni pseudo, ni message du jeu.

**Enlever :** bouton « Supprimer » sur la même page, puis effacez le dossier.

Construire soi-même : `npm ci && npm run extension`, puis choisir le dossier `extension-essai`.

## Licences et crédits
Script de fan, ni fait ni approuvé par l'équipe de MyHordes ou par Motion Twin. Pas d'usage commercial, à cause des images du jeu. Code source : [github.com/flojul/myhordes-portail-3d](https://github.com/flojul/myhordes-portail-3d).

- Code, et feuille de style reprise de [MyHordes](https://gitlab.com/eternaltwin/myhordes/myhordes) : AGPL-3.0-or-later (`LICENSE`).
- Icône de l'extension : le petit zombie de MyHordes, refait en volume (CC BY-NC-SA 4.0, comme l'original).
- Images et textes du jeu : MyHordes, d'après *Hordes* de Motion Twin, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr).
- Personnages et animations : [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), convertis et allégés, MIT.
- Marche des zombies : [100STYLE](https://www.ianxmason.com/100style/), Ian Mason, adaptée aux personnages, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).
- Matières et quelques objets : [Poly Haven](https://polyhaven.com), CC0. Moteur 3D : [three.js](https://threejs.org), MIT.
- Polices Nunito, Courier Prime, Rye et Silkscreen (SIL OFL 1.1), Special Elite (Apache 2.0). Textes des licences dans `LICENCES`.
