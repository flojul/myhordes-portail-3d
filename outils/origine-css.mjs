// Tire de la vraie feuille de style du jeu les seules règles utiles aux pages du portail (thème normal, sans
// saisons ni autres jeux).
// Usage : MYHORDES=/chemin/vers/myhordes npm run css   (dépôt du jeu avec public/build construit)
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname } from 'node:path';
import * as css from 'css-tree';
if (!process.env.MYHORDES) {
  console.error('Indiquez le dossier du jeu dans la variable MYHORDES.');
  process.exit(1);
}
const B = process.env.MYHORDES.replace(/\\/g, '/').replace(/\/$/, '') + '/public/build/',
  ICI = 'assets/jeu/build/',
  nomCss = readdirSync(B).find((f) => /^app\..*\.css$/.test(f));
const mots = new Set(
  ['src/ui.js', 'src/pages.js', 'outils/classes-origine.txt', 'src/index.html']
    .filter(existsSync)
    .flatMap((f) => readFileSync(f, 'utf8').match(/[A-Za-z][\w-]*/g)),
);
// La carte de l'Outre-Monde (src/carte-jeu.js) : ses mots ne comptent que dans les règles de la carte
const motsCarte = new Set(readFileSync('src/carte-jeu.js', 'utf8').match(/[A-Za-z][\w-]*/g));
const CORPS = {
    'data-theme-name': 'none',
    'data-theme-daytime': 'day',
    'data-theme-primary-modifier': 'small',
    'data-theme-secondary-modifier': 'none',
    'data-theme-container': '1',
    'data-theme-mods': '',
  },
  seuls = new Set([
    'online_body',
    'icon-zoom-1-00',
    'forum-font-normal',
    'lang-base-fr',
    'lang-fr',
    ...Array.from({ length: 24 }, (_, i) => 'time-' + i),
  ]);
const garde = (sel) => {
  const deCarte = /\.react_map_area/.test(css.generate(sel)),
    connu = (n) => mots.has(n) || seuls.has(n) || (deCarte && motsCarte.has(n));
  let ok = true,
    non = 0;
  css.walk(sel, {
    enter(n) {
      if (n.type === 'PseudoClassSelector' && n.name === 'not') non++;
      if (non) return;
      if (n.type === 'ClassSelector' || n.type === 'IdSelector') {
        if (!connu(n.name)) ok = false;
      } else if (n.type === 'TypeSelector') {
        if (n.name.startsWith('hordes-') && !mots.has(n.name)) ok = false;
      } else if (n.type === 'AttributeSelector') {
        const a = n.name.name,
          v = n.value && (n.value.value ?? n.value.name);
        if (a in CORPS ? v != null && v !== CORPS[a] : a.startsWith('data-theme') || a === 'lang') ok = false;
      }
    },
    leave(n) {
      if (n.type === 'PseudoClassSelector' && n.name === 'not') non--;
    },
  });
  return ok;
};
const a = css.parse(readFileSync(B + nomCss, 'utf8'));
let vu = 0,
  reste = 0;
css.walk(a, {
  visit: 'Rule',
  leave(n, item, list) {
    if (n.prelude.type !== 'SelectorList' || this.atrule?.name === 'keyframes') return;
    n.prelude.children.forEach((s, i, l) => {
      vu++;
      if (!garde(s)) l.remove(i);
      else reste++;
    });
    if (!n.prelude.children.size) list.remove(item);
  },
});
css.walk(a, {
  visit: 'Atrule',
  leave(n, item, list) {
    if (n.block && !n.block.children.size) list.remove(item);
    if (n.name === 'font-face' && !/Nunito|Courier Prime|visitor2/.test(css.generate(n))) list.remove(item);
    if (n.name === 'media' && /print/.test(css.generate(n.prelude))) list.remove(item);
  },
});
css.walk(a, {
  visit: 'Selector',
  enter(sel) {
    sel.children.forEach((n, i, l) => {
      if (n.type === 'TypeSelector' && n.name === 'button') {
        const x = i.next?.data;
        void x;
        l.insertData({ type: 'ClassSelector', name: 'bouton' }, i.next);
      }
    });
  },
});
let t = css.generate(a);
const anims = new Set(
  t
    .match(/animation(?:-name)?:[^;}]*/g)
    ?.join(' ')
    .match(/[\w-]+/g),
);
t = t.replace(/@(?:-webkit-)?keyframes ([\w-]+)\{(?:[^{}]*\{[^{}]*\})*\}/g, (m, k) => (anims.has(k) ? m : ''));
let gros = 0;
const absents = new Set();
t = t.replace(/url\(["']?(\/build\/[^"')?#]+)[^)]*\)( format\("[^"]*"\))?/g, (m, u, f) => {
  const p = B + u.slice(7);
  if (!existsSync(p)) {
    absents.add(u);
    return 'none';
  }
  const c = ICI + u.slice(7);
  if (!existsSync(c)) {
    mkdirSync(dirname(c), { recursive: true });
    copyFileSync(p, c);
  }
  return `url("../../${c}")${f || ''}`;
});
t = t.replace(/@font-face\{[^}]*\}/g, (m) => {
  const w = m.match(/url\("[^"]*\.woff2"\)( format\("woff2"\))?/);
  return w ? m.replace(/src:[^;}]*(;|\})/g, (x, e) => (/woff2/.test(x) ? `src:${w[0]}${e}` : e === '}' ? '}' : '')) : m;
});
const U = [...new Set(t.match(/url\("[^"]+"\)/g))].map((x) => x.slice(11, -2));
U.forEach((p) => {
  gros += existsSync(p) ? statSync(p).size : 0;
});
writeFileSync(
  'src/style/origine.css',
  '/* Extrait de la feuille de style de MyHordes (AGPL-3.0-or-later), tiré par outils/origine-css.mjs */\n' + t,
);
console.log(
  `${vu} sélecteurs, ${reste} gardés ; ${(t.length / 1024).toFixed(0)} Kio ; ${U.length} fichiers, ${(gros / 1048576).toFixed(1)} Mio ; absents ${absents.size}`,
);
console.log(
  U.map((p) => [existsSync(p) ? statSync(p).size : 0, p.split('/').pop()])
    .sort((x, y) => y[0] - x[0])
    .slice(0, 12)
    .join(' | '),
);
