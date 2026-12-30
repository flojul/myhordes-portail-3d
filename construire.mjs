// npm run build : écrit site/ (version en ligne) et portail-hors-ligne.html (un seul fichier à ouvrir)
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fait, programme, feuille, nomModele } from './outils/paquet.mjs';
// La démo en ligne est compressée ; LISIBLE=1 la laisse lisible, comme l'extension l'est toujours
// (outils/extension.mjs)
const minify = !process.env.LISIBLE,
  sur = (s) => s.replace(/<\/script/gi, '<\\/script');
// En ligne et dans l'extension, les modèles et les corps sont des fichiers à part (site/f/) : le programme les
// trouve dans window.modeles. TARD : arrivent après l'ouverture
const TARD = ['objets', 'v10', 'v11', 'secrets'],
  F = {},
  B = {};
const aPart = (path) => {
  const n = nomModele(path);
  if (B[n] && B[n].path !== path) throw new Error('deux modèles du même nom : ' + n);
  if (B[n]) return;
  const d = readFileSync(path),
    z = gzipSync(d, { level: 9 }),
    u = `${n}.${createHash('sha256').update(d).digest('hex').slice(0, 8)}`;
  B[n] = { path, d, z };
  F[n] = { u: u + '.gz', o: z.length, gz: 1, ...((TARD.includes(n) || n.startsWith('hab_')) && { tard: 1 }) };
};
const [js, jsSeul, css, attCss, attJs, chargeur] = await Promise.all([
  programme(minify, aPart),
  fait('src/scene.js', { format: 'iife', minify }),
  feuille(minify),
  fait('src/style/attente.css', { minify }),
  fait('src/attente.js', { minify }),
  readFileSync('src/chargeur.js', 'utf8'),
]);
const range = Object.fromEntries(Object.entries(F).sort(([a], [b]) => (a < b ? -1 : 1))); // les modèles arrivent dans n'importe quel ordre : rangés, deux constructions donnent les mêmes fichiers
const base = readFileSync('src/index.html', 'utf8')
  .replace('/*ATTENTE*/', () => attCss)
  .replace('/*ATTENTE-JS*/', () => sur(attJs));
const version = createHash('sha256').update(js).update(css).update(JSON.stringify(range)).digest('hex').slice(0, 10),
  poids = JSON.stringify({ css: Buffer.byteLength(css), js: Buffer.byteLength(js), f: range });
const lance = chargeur.replace(/\/\*POIDS\*\/[\s\S]*?\/\*FIN\*\//, () => poids).replaceAll('/*VERSION*/', version);
rmSync('site', { recursive: true, force: true });
mkdirSync('site');
writeFileSync('site/.nojekyll', '');
mkdirSync('site/f');
for (const n in F) writeFileSync('site/f/' + F[n].u, B[n].z);
writeFileSync('site/f/liste.json', JSON.stringify(range));
writeFileSync('site/portail.js', js);
writeFileSync('site/portail.css', css);
writeFileSync(
  'site/index.html',
  base.replace('<!--STYLE-->', '').replace('<!--SCRIPT-->', () => `<script>${sur(lance)}</script>`),
);
const seul = base
  .replace('<!--STYLE-->', () => `<style>${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<script>${sur(jsSeul)}</script>`);
writeFileSync('portail-hors-ligne.html', seul);
const m = (s) => (Buffer.byteLength(s) / 1048576).toFixed(1);
console.log(
  `version ${version} ; portail.js ${m(js)} Mio, modèles ${(Object.values(F).reduce((s, f) => s + (f.tard ? 0 : f.o), 0) / 1048576).toFixed(1)} + ${(Object.values(F).reduce((s, f) => s + (f.tard ? f.o : 0), 0) / 1048576).toFixed(1)} Mio plus tard, portail.css ${m(css)} Mio, hors ligne ${m(seul)} Mio`,
);
