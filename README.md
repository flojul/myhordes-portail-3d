# MyHordes en 3D (démo non officielle)

Une ville [MyHordes](https://myhordes.eu) à visiter en 3D dans le navigateur, avec les pages du jeu posées par-dessus.

**[Ouvrir la démo](https://flojul.github.io/myhordes-portail-3d/)** : rien à installer. Le premier chargement est lourd (plusieurs dizaines de Mo), mieux vaut être en Wi-Fi et sur ordinateur.

![La gazette ouverte au-dessus de la ville](docs/gazette.jpg)

## Ce que c'est, et ce que ce n'est pas

- C'est une **démo**. La ville de Fort-Gamelle, ses habitants, son forum et ses messages sont inventés.
- Elle **ne se connecte pas** à MyHordes : pas de compte, pas de mot de passe, aucune donnée envoyée. On n'y joue pas ses vraies parties : c'est le rôle de l'[extension de navigateur](extension/LISEZMOI.md), encore à l'essai.
- C'est un projet de fan. Il n'est ni fait ni approuvé par l'équipe de MyHordes ou par Motion Twin.

## Jouer ses vraies parties : l'extension

L'extension pose la ville en 3D derrière les vraies pages du jeu, sur Chrome, Edge ou Brave. Elle est encore à l'essai : [télécharger le ZIP](https://github.com/flojul/myhordes-portail-3d/releases/latest), puis suivre l'[installation](extension/LISEZMOI.md#installer-chrome-edge-brave-sur-ordinateur). Avant de l'installer, lisez [ce qu'elle lit, ce qu'elle fait et ce qu'elle ne fait pas](extension/LISEZMOI.md).

**Ce qui a changé avec la version 0.7.0 :** l'extension ne demande plus rien au jeu. Elle lit seulement ce qui est affiché sur les pages que vous ouvrez, et n'envoie rien de votre partie à personne. Elle a été réécrite pour suivre le règlement des scripts de MyHordes, mais **l'équipe du jeu ne l'a pas validée** et reste seule à décider.

**Si vous avez une version plus ancienne,** remplacez-la ou supprimez-la : les versions 0.6 demandaient elles-mêmes des pages et des données au jeu, ce que les règles de MyHordes n'autorisent pas.

## Fait avec l'aide d'une IA

Le code de ce portail est écrit en grande partie avec Claude, une IA d'Anthropic, sous la direction de l'auteur du projet. Les modèles 3D des bâtiments, des chantiers et de la plupart des objets, ainsi que l'icône, viennent aussi de ce code. Les images du jeu, les personnages, leurs animations et les matières ne sont pas générés par une IA : leur origine est indiquée dans les [crédits](#licences-et-crédits).

## Responsabilité

**Vous utilisez ce portail à vos propres risques. Ses auteurs et contributeurs ne pourront pas être tenus responsables d’une sanction (avertissement, suspension, bannissement), de la perte d’un citoyen, de PA ou d’objets, ni de toute autre conséquence de son utilisation, dans les limites permises par la loi.** Le portail est écrit pour respecter les règles des scripts de MyHordes, mais il n’est pas validé par l’équipe du jeu, qui reste seule à décider. En cas de doute, n’utilisez pas l’extension.

## Ce qu'on peut faire

- Tourner autour de la ville, cliquer une maison, le puits ou la banque pour ouvrir sa page, un bâtiment pour lire sa fiche.
- Voir à la banque et au sol les vrais objets du jeu, chacun avec son modèle 3D.
- Changer l'heure et le jour (réglage en bas à gauche, dans la démo seulement).
- Tout régler avec le « God mode », juste au-dessus (dans la démo seulement) : PA, états, objets, habitants, chantiers, zombies, carte.
- Lire la gazette, le registre et le forum, prendre son eau, participer à un chantier, fabriquer à l'atelier.
- Sortir par la Grande Porte, se déplacer dans l'Outre-Monde, fouiller, explorer un hôpital, un hôtel et un bunker abandonnés.
- Passer la nuit et découvrir la gazette du lendemain.
- Dans la démo seulement : trouver les clins d'œil cachés aux autres jeux de Motion Twin (dessinés pour ce projet, sans image reprise).

![L'écran de chargement](docs/chargement.jpg)

## Donner son avis

Ouvrez un [ticket](https://github.com/flojul/myhordes-portail-3d/issues/new?template=bug.yml), ou cliquez « Signaler un bug » en bas à gauche du portail : ce qui plaît, ce qui gêne, ce qui rame (avec votre navigateur et votre appareil).

## Pour les développeurs

Il faut [Node.js](https://nodejs.org) 24.

```sh
npm ci
npm run build   # écrit site/ et portail-hors-ligne.html (un seul fichier, à ouvrir sans serveur)
npm start       # http://127.0.0.1:8940
```

**Pour lire le code,** commencez par [docs/lire-le-code.md](docs/lire-le-code.md) : le rôle de chaque fichier, ce que l'extension fait sur la page du jeu, et le sens des noms courts.

| Dossier | Contenu |
|---|---|
| `src/scene.js` | la ville, l'Outre-Monde, la caméra |
| `src/pages.js`, `src/ui.js` | les pages du jeu et leurs éléments |
| `src/ruine*.js` | l'exploration des bâtiments |
| `src/objets3d.js` | les objets, à la banque et au sol |
| `src/jeu.js`, `src/donnees.js` | les règles simplifiées et la ville inventée |
| `src/attente.js`, `src/chargeur.js` | l'écran de chargement et le téléchargement |
| `extension/` | l'extension : le pont entre la page du jeu et la 3D ([ce qu'elle fait et ne fait pas](extension/LISEZMOI.md)) |
| `assets/` | modèles, matières, personnages et images du jeu |

`npm run css` refait `src/style/origine.css` à partir d'une copie de MyHordes déjà construite (variable `MYHORDES`).

`npm run forme` remet le code en forme, `npm run verifie` contrôle que le portail ne demande rien au jeu.

Chaque envoi sur `main` remet la démo en ligne.

## Licences et crédits

| Élément | Origine | Licence |
|---|---|---|
| Code de ce dépôt, et feuille de style reprise du jeu | ce projet, [MyHordes](https://gitlab.com/eternaltwin/myhordes/myhordes) | [AGPL-3.0-or-later](LICENSE) |
| Images et textes du jeu (`assets/jeu`, `src/jeu.json`) | MyHordes, d'après *Hordes* de Motion Twin | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr) |
| Personnages et leurs animations | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), convertis et allégés | [MIT](LICENCES/MIT-Microsoft-Rocketbox.txt) |
| Marche des zombies | [100STYLE](https://www.ianxmason.com/100style/), Ian Mason, adaptée aux personnages | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) |
| Matières et quelques objets | [Poly Haven](https://polyhaven.com) | CC0 |
| Moteur 3D | [three.js](https://threejs.org) | [MIT](LICENCES/MIT-three.js.txt) |
| Polices Nunito et Courier Prime | Google Fonts | [SIL OFL 1.1](LICENCES/OFL-Nunito-CourierPrime.txt) |
| Police Rye | Sorkin Type, Google Fonts | [SIL OFL 1.1](LICENCES/Rye-OFL.txt) |
| Police Silkscreen (écran des bâtiments) | Jason Kottke, Google Fonts | [SIL OFL 1.1](LICENCES/OFL-Silkscreen.txt) |
| Police Special Elite | Astigmatic, Google Fonts | [Apache 2.0](LICENCES/Apache-2.0-SpecialElite.txt) |

À cause des images du jeu, l'ensemble ne peut pas être utilisé à des fins commerciales.
