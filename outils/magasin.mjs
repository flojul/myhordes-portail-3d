// npm run -s extension && node outils/magasin.mjs : prépare magasin/, le dossier à envoyer au Chrome Web Store
// (sans l'adresse d'essai locale), et son ZIP
import { readFileSync, writeFileSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
rmSync('magasin/paquet', { recursive: true, force: true }); // magasin/images (captures et vignettes) est gardé
cpSync('extension-essai', 'magasin/paquet', { recursive: true });
const f = 'magasin/paquet/manifest.json',
  m = JSON.parse(readFileSync(f, 'utf8')),
  enLigne = (L) => L.filter((u) => !/localhost/.test(u));
for (const q of [...m.content_scripts, ...m.web_accessible_resources]) q.matches = enLigne(q.matches);
// Le magasin met l'extension à jour lui-même et interdit d'aller chercher du code ailleurs : tout ce qui sert à la
// mise à jour depuis GitHub est enlevé, et on s'en assure
rmSync('magasin/paquet/maj', { recursive: true, force: true });
delete m.background;
delete m.options_page;
m.content_security_policy.extension_pages = m.content_security_policy.extension_pages.replace(
  ' https://flojul.github.io',
  '',
);
if (
  existsSync('magasin/paquet/maj') ||
  /maj\/|background|github|https?:\/\/(?!myhord)/.test(JSON.stringify(m)) ||
  readdirSync('magasin/paquet').some(
    (n) => n.endsWith('.js') && /github\.io/.test(readFileSync('magasin/paquet/' + n, 'utf8')),
  )
)
  throw new Error('la mise à jour depuis GitHub est encore dans le paquet du magasin');
if (m.description.length > 132) throw new Error('description trop longue : ' + m.description.length);
if (!m.icons?.[128]) throw new Error('icône de 128 px absente');
if (/localhost/.test(JSON.stringify(m))) throw new Error('adresse locale encore présente');
writeFileSync(f, JSON.stringify(m, null, 2));
// Les empreintes, refaites pour ce paquet : le manifeste a changé et maj/ n'y est plus
const P = 'magasin/paquet/';
writeFileSync(
  P + 'empreintes.txt',
  readFileSync(P + 'empreintes.txt', 'utf8')
    .split('\n')
    .map((l) => l.slice(66))
    .filter((n) => n && existsSync(P + n))
    .map(
      (n) =>
        `${createHash('sha256')
          .update(readFileSync(P + n))
          .digest('hex')}  ${n}\n`,
    )
    .join(''),
);
const z = `portail-3d-myhordes-${m.version}-magasin.zip`;
execFileSync(process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar', [
  '-a',
  '-c',
  '-f',
  `magasin/${z}`,
  '-C',
  'magasin/paquet',
  ...readdirSync('magasin/paquet'),
]);
console.log('magasin/' + z);
