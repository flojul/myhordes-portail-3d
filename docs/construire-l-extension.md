# Reconstruire l'extension et comparer

L'extension livrée n'est pas compressée : ses fichiers se lisent tels quels. Cette page explique comment refaire exactement la même à partir des sources, puis vérifier que rien n'a été ajouté.

## Ce qu'il faut
- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) 24 (essayé avec la 24.12.0)

## Construire
Remplacez `v0.0.0` par le numéro de la version à vérifier.

```
git clone -c core.autocrlf=false https://github.com/flojul/myhordes-portail-3d.git
cd myhordes-portail-3d
git checkout v0.0.0
npm ci
npm run extension
```

`core.autocrlf=false` compte : sans lui, Git pour Windows change les fins de ligne, et les empreintes avec. `npm ci` installe les versions exactes inscrites dans `package-lock.json`.

Le résultat est dans `extension-essai/`. La dernière ligne affichée donne l'empreinte de l'ensemble.

## Comparer
Chaque copie contient `empreintes.txt` : l'empreinte SHA-256 de tous ses autres fichiers.

1. **La copie est-elle celle qu'annonce sa liste ?** Dans le dossier de l'extension installée, avec Git Bash sous Windows :
   ```
   sha256sum -c --quiet empreintes.txt
   ```
   Rien ne s'affiche si tout est juste. Cette commande ne voit pas un fichier ajouté : l'étape 2, si.
2. **Est-elle celle des sources ?** Comparez les deux dossiers :
   ```
   diff -r extension-essai CHEMIN/DE/LA/COPIE
   ```
   Rien ne s'affiche si elles sont identiques.

Comparez les fichiers, pas les ZIP : un ZIP contient aussi des dates.

**Version du Chrome Web Store.** Elle n'a ni l'adresse d'essai locale, ni la mise à jour depuis GitHub. Après `npm run extension`, lancez `node outils/magasin.mjs` et comparez avec `magasin/paquet/`. Chrome ajoute un dossier `_metadata` et peut réécrire `manifest.json` : ces deux différences sont normales.

## Ce que l'on trouve dans l'extension

| Fichiers | Source |
|---|---|
| `*.js`, `bandeau.css`, `maj/` | copie de `extension/` (dans `pont.js`, l'image du bouton est insérée) |
| `portail/portail.js` | `src/scene.js` et tout ce qu'il appelle, réunis par esbuild ; le nom de chaque fichier d'origine est écrit en commentaire |
| `portail/portail.css`, `portail/attente.css` | `src/style/` |
| `portail/attente.js`, `portail/chargeur.js`, `portail/index.html` | `src/` |
| `portail/f/` | modèles 3D de `assets/`, avec le début de leur empreinte dans leur nom |

- Les très longues lignes de `portail.js` et `portail.css` sont des images et des polices, écrites en base64.
- esbuild retire la plupart des commentaires : pour les lire, ouvrez les fichiers de `src/`.
- La démo en ligne, elle, est compressée. `LISIBLE=1 npm run build` la construit sans compression.
