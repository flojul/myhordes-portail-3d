// Fabrique le programme et la feuille de style du portail. Deux versions des mêmes sources : compressée pour la
// démo en ligne, lisible pour l'extension
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const VERSION = JSON.parse(readFileSync('package.json', 'utf8')).version;
// preserveSymlinks : le chemin des bibliothèques, écrit en commentaire dans la version lisible, reste «
// node_modules/… » même si ce dossier est un lien
const REGLES = {
  bundle: true,
  write: false,
  logLevel: 'warning',
  preserveSymlinks: true,
  define: { __VERSION__: JSON.stringify(VERSION) },
  charset: 'utf8',
  target: 'es2022',
  loader: {
    '.woff2': 'dataurl',
    '.ttf': 'dataurl',
    '.gif': 'dataurl',
    '.png': 'dataurl',
    '.jpg': 'dataurl',
    '.webp': 'dataurl',
    '.svg': 'dataurl',
    '.glb': 'binary',
    '.bin': 'binary',
  },
};
export const fait = async (f, plus) => (await build({ ...REGLES, ...plus, entryPoints: [f] })).outputFiles[0].text;
// Une image citée plusieurs fois n'est écrite qu'une fois, dans une variable CSS (sauf les polices : une variable
// n'y est pas permise)
const uneFois = (c) => {
  const V = new Map(),
    P = c.split(/(@font-face\s*\{[^}]*\})/);
  const corps = P.map((b) =>
    b.startsWith('@font-face')
      ? b
      : b.replace(/url\(("?)(data:[^")]+)\1\)/g, (m) => {
          if (!V.has(m)) V.set(m, `--u${V.size}`);
          return `var(${V.get(m)})`;
        }),
  ).join('');
  return `:root {\n${[...V].map(([u, n]) => `${n}: ${u};`).join('\n')}\n}\n` + corps;
};
// Les modèles et les corps sont des fichiers à part : le programme les trouve dans window.modeles
export const nomModele = (chemin) => basename(chemin).replace(/\.\w+$/, '');
const aPart = (vu) => ({
  name: 'a-part',
  setup(b) {
    b.onLoad({ filter: /\.(glb|bin)$/ }, ({ path }) => {
      vu?.(path);
      return { contents: `export default window.modeles[${JSON.stringify(nomModele(path))}];`, loader: 'js' };
    });
  },
});
export const programme = (minify, vu) => fait('src/scene.js', { format: 'iife', minify, plugins: [aPart(vu)] });
export const feuille = async (minify) => uneFois(await fait('src/style/portail.css', { minify }));
