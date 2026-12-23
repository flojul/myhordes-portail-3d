// npm run build : écrit site/ (version en ligne) et portail-hors-ligne.html (un seul fichier à ouvrir)
import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'; import { createHash } from 'node:crypto';
const o = { bundle: true, minify: true, write: false, logLevel: 'warning', charset: 'utf8', target: 'es2022', loader: { '.woff2': 'dataurl', '.ttf': 'dataurl', '.gif': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.glb': 'binary', '.bin': 'binary' } };
const fait = async (f, plus) => (await build({ ...o, ...plus, entryPoints: [f] })).outputFiles[0].text, sur = (s) => s.replace(/<\/script/gi, '<\\/script');
// Une image citée plusieurs fois n'est écrite qu'une fois, dans une variable CSS
const uneFois = (c) => { const V = new Map(), P = c.split(/(@font-face\{[^}]*\})/); const corps = P.map((b) => (b.startsWith('@font-face') ? b : b.replace(/url\(("?)(data:[^")]+)\1\)/g, (m) => { if (!V.has(m)) V.set(m, `--u${V.size}`); return `var(${V.get(m)})`; }))).join(''); return `:root{${[...V].map(([u, n]) => `${n}:${u}`).join(';')}}` + corps; };
const [js, css0, attCss, attJs, chargeur] = await Promise.all([fait('src/scene.js', { format: 'iife' }), fait('src/style/portail.css'), fait('src/style/attente.css'), fait('src/attente.js'), readFileSync('src/chargeur.js', 'utf8')]);
const css = uneFois(css0);
const base = readFileSync('src/index.html', 'utf8').replace('/*ATTENTE*/', () => attCss).replace('/*ATTENTE-JS*/', () => sur(attJs));
const version = createHash('sha256').update(js).update(css).digest('hex').slice(0, 10), poids = JSON.stringify({ css: Buffer.byteLength(css), js: Buffer.byteLength(js) });
const lance = chargeur.replace(/\/\*POIDS\*\/.*?\/\*FIN\*\//, () => poids).replaceAll('/*VERSION*/', version);
rmSync('site', { recursive: true, force: true }); mkdirSync('site'); writeFileSync('site/.nojekyll', ''); writeFileSync('site/portail.js', js); writeFileSync('site/portail.css', css);
writeFileSync('site/index.html', base.replace('<!--STYLE-->', '').replace('<!--SCRIPT-->', () => `<script>${sur(lance)}</script>`));
const seul = base.replace('<!--STYLE-->', () => `<style>${css}</style>`).replace('<!--SCRIPT-->', () => `<script>${sur(js)}</script>`); writeFileSync('portail-hors-ligne.html', seul);
const m = (s) => (Buffer.byteLength(s) / 1048576).toFixed(1); console.log(`version ${version} ; portail.js ${m(js)} Mio, portail.css ${m(css)} Mio, hors ligne ${m(seul)} Mio`);
