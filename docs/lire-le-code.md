# Lire le code

Cette page dit par où commencer, à quoi sert chaque fichier, et ce que veulent dire les noms courts. Rien n'est compressé ni caché, ni ici ni dans l'extension livrée.

## Par où commencer

Pour savoir **ce que l'extension fait sur la page du jeu**, sept fichiers suffisent, dans cet ordre :

| Fichier | Rôle |
|---|---|
| `extension/pont.js` | Le lien entre la page du jeu et la 3D. Il pose le bouton « Jouer en 3D », place la page du jeu par-dessus la ville, suit un lien du jeu quand le joueur ouvre un lieu, et donne à la 3D une copie inerte de la page affichée. |
| `src/partie.js` | Lit cette copie (eau, porte, citoyens, banque, chantiers, carte…) et remplit l'état que la 3D dessine. |
| `src/dehors.js` | La même lecture pour une case de l'Outre-Monde. |
| `extension/bandeau.js` | Déplace le bandeau et le menu du jeu. |
| `extension/colonne.js` | Dehors, pose la colonne de la carte du jeu à gauche. Les flèches restent sur la carte. |
| `extension/exploration.js` | Dans un bâtiment : décrit à la 3D ce que le jeu dessine à cet instant. |
| `extension/agression.js` | Reconnaît le message que le jeu affiche après une agression : « rien », « blesse » ou « tombe ». |

`extension/avis.js` propose de recharger la page quand l'extension vient d'être remplacée.

## Vérifier soi-même

| Question | Où regarder |
|---|---|
| Le portail demande-t-il quelque chose au jeu ? | Non. `npm run verifie` échoue si une façon de le faire apparaît dans le code. |
| D'où viennent les pages ? | Des liens du jeu : `suisLien()` dans `extension/pont.js`, une page au plus par appui du joueur. |
| Que lit-il ? | `LECTEURS` dans `src/partie.js`, une fonction par page, et `lisDehors()` dans `src/dehors.js`. |
| Lit-il autre chose que la page ? | Une seule chose, dans un bâtiment : la place des zombies, que le jeu garde dans l'onglet (`sessionStorage`, clés `mh_rex_zc_…`). Elle ne sert que pour le couloir affiché : `faits()` dans `extension/exploration.js`, `zombies()` dans `src/ruine-reelle.js`. |
| Que laisse-t-il de côté ? | `copie()` dans `extension/pont.js` : messages du forum, courrier et discussions de la zone sont retirés avant la lecture. |
| Que garde-t-il ? | La dernière vue de la ville et les réglages, dans le navigateur (`localStorage`, clés `portail3d.…`) ; pour l'onglet seulement, si la 3D était ouverte et les couloirs déjà vus (`sessionStorage`). |
| À qui parle-t-il ? | À GitHub seulement, quand le joueur appuie sur « Chercher une nouvelle version » : `extension/maj/moteur.js`. Ce dossier n'est pas dans la version du Chrome Web Store. |
| L'extension livrée vient-elle de ce code ? | [Construire l'extension et comparer](construire-l-extension.md). |

## Comment tout s'enchaîne

1. Le joueur appuie sur « Jouer en 3D ». `pont.js` ouvre un cadre derrière la page du jeu et y charge le portail.
2. `src/chargeur.js` charge la 3D aussitôt. Ce que le portail affiche, lit et garde est écrit dans `extension/LISEZMOI.md` et `CONFIDENTIALITE.md`, à lire avant d'installer.
3. `src/chargeur.js` charge le programme et les modèles, qui sont dans l'extension, puis lance `src/scene.js`.
4. `partie.js` demande au pont la page **déjà affichée**, la lit, et la ville se dessine.
5. Le joueur clique un lieu : le pont clique le lien du jeu, la page du jeu s'affiche dans le panneau, et la 3D suit.
6. Les actions se font sur les vrais boutons du jeu. Le portail ne les clique jamais.

La démo en ligne utilise les mêmes fichiers de `src/`, avec une ville inventée et sans aucun lien avec le jeu.

## Les messages entre la page et la 3D

Ils passent par `postMessage`, marqués `portail3d: 1`, et chaque côté vérifie d'où ils viennent. `quoi` dit de quoi il s'agit.

- **De la 3D vers la page :** `ici` (la page affichée), `va` (ouvrir un lieu), `place` (où poser le panneau), `bandeau`, `foyer`, `gauche`, `explore`, `ferme`.
- **De la page vers la 3D :** `change` (la page affichée a changé), `haut`, `bandeau`, `colonne`, `ouvre`, `menu`, `pied`, `explore`, `arme`, `agression`, `sexe`, `croix`, `echap`, `ouvert`, `rouvre`.

## Les autres fichiers de `src/`

**Interface**
- `pages.js` : les panneaux ; `ui.js` : leurs petites pièces ; `bandeau.js` : le haut de l'écran ; `affichage.js` : les réglages du joueur ; `nouveautes.js` : ce qui change à chaque version ; `base.js` : le rendu 3D et les outils communs ; `cadrage.js` : la vue sur petit écran.
- `ciel.js`, `ciel-vue.js`, `ciel-plaques.js` : la carte vue du ciel.
- `attente.js`, `chargeur.js` : l'ouverture ; `sons.js` : les sons, coupés par défaut.

**État et règles**
- `decouverte.js` : dans la démo seulement, la ville « à découvrir » : ce qui n'a pas encore été vu reste caché jusqu'à l'ouverture de la page qui le montre, comme dans une vraie partie.
- `jeu.js` : l'état de la ville et les règles utiles à l'interface ; `donnees.js` : la ville inventée de la démo ; `jeu.json`, `noms.json` : objets, bâtiments, chantiers et leurs noms dans les quatre langues.
- `godmode.js` : tout régler, dans la démo seulement ; `avatars.js` : portraits inventés de la démo.

**Ville et désert**
- `scene.js` : le programme principal ; `monde.js` : outils de construction ; `ameliorations.js`, `usure.js` : chantiers et vieillissement ; `outremonde.js`, `camps.js`, `emprises.js` : le désert.
- `atmosphere.js`, `ombrage.js`, `eauvive.js`, `feu.js`, `arcs.js`, `souffles.js`, `tissus.js`, `veillee.js` : ciel, ombres, eau, feu, éclairs, fumées, tissus, nuit.
- `objets3d.js` : les objets ; `betes.js`, `chien.js` : les animaux ; `secrets.js` : les clins d'œil.

**Personnages**
- `gens.js`, `allure.js`, `coiffes.js`, `corps.js` : corps et apparence ; `pantin.js`, `postures.js`, `gestes.js` : mouvements ; `fouille.js`, `veilleurs.js`, `agression.js` : scènes jouées.
- `armes.js`, `armes-gestes.js`, `armes-effets.js`, `armes-regles.js`, `arme-reelle.js` : les attaques.

**Intérieur d'un bâtiment**
- `ruine.js` : la scène ; `ruine-decors.js`, `ruine-portes.js`, `ruine-ecran.js`, `ruine-fuite.js` : décors, portes, écran, fuite.
- `ruine-reelle.js` et `ruine-lit.js` : la vraie partie, lue dans l'image affichée ; `ruine-demo.js` et `ruine-etat.js` : la démo.

**Listes d'images :** `images*.js`, `icones*.js`, `textures.js`, `ruine-textures.js` ne font que donner un nom à des fichiers de `assets/`.

## Les fichiers écrits par des outils

Ils ne se lisent pas ligne par ligne. Chacun se refait à partir d'une copie de MyHordes :

| Fichier | Contenu | Outil |
|---|---|---|
| `src/ruine-empreintes.js` | images réduites des décors des bâtiments, en base64 | `outils/empreintes-ruine.py` |
| `src/ruine-signatures.js` | petits tableaux de nombres : forme des couloirs et des portes, en base64 | `outils/signatures-ruine.py` |
| `src/style/origine.css` | les règles utiles de la feuille de style du jeu | `npm run css` |

Le base64 est la façon habituelle d'écrire une image ou des octets dans un fichier texte. Pour en revoir une image : `Buffer.from(texte, 'base64')` dans Node.js.

## Les noms courts

Ils reviennent partout, surtout dans la 3D :

| Nom | Sens |
|---|---|
| `J` | le joueur : `pa`, `sac`, `coffre`, `jour`, `heure`, `lieu`, `x`, `y` |
| `T` | la ville (« town ») : `eau`, `porte`, `defense`, `attaque` |
| `O` | les objets du jeu, par clé ; `n` le nom, `i` l'icône |
| `CH` | les chantiers : `n` nom, `pa` coût, `fait` PA posés, `niv` niveau, `reco` recommandé |
| `M` | tout ce qu'exporte `jeu.js` |
| `REEL` | la vraie partie ; `REEL.actif` est faux dans la démo |
| `AFF` | les réglages d'affichage |
| `G`, `X`, `Y`, `I` | les listes d'images |
| `carte` | les cases de l'Outre-Monde, par clé « x,y » ; `z` : les zombies de la case |
| `quoi`, `lieu`, `chemin` | le sujet d'un message, un lieu du jeu, l'adresse d'une page |

Dans les calculs 3D, `x`, `y`, `z` sont des positions, `r` un rayon ou un tirage, `t` un temps, `V`, `V2`… des vecteurs réutilisés.

## Mise en forme

`npm run forme` remet le code en forme avec [Prettier](https://prettier.io). Les commentaires sont en français, comme les noms.
