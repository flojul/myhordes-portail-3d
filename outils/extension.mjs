// npm run extension : construit le portail puis prépare extension-essai/ (pour les tests). npm run livre : la même
// chose dans extension-prete/, le dossier chargé dans le navigateur
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fait, programme, feuille } from './paquet.mjs';
// Rien n'est compressé dans l'extension : chacun doit pouvoir lire ce qu'il installe. Reconstruire et comparer :
// docs/construire-l-extension.md
const D = process.argv[2] || 'extension-essai';
rmSync(D, { recursive: true, force: true });
mkdirSync(D + '/portail', { recursive: true });
cpSync('extension', D, { recursive: true });
writeFileSync(D + '/portail/portail.js', await programme(false));
writeFileSync(D + '/portail/portail.css', await feuille(false));
for (const f of ['LICENSE', 'LICENCES']) cpSync(f, `${D}/${f}`, { recursive: true });
writeFileSync(D + '/portail/attente.js', await fait('src/attente.js'));
writeFileSync(D + '/portail/attente.css', await fait('src/style/attente.css'));
// Les modèles, sans compression : tout est déjà sur le disque
const F = JSON.parse(readFileSync('site/f/liste.json', 'utf8'));
mkdirSync(D + '/portail/f');
for (const f of Object.values(F)) {
  const d = gunzipSync(readFileSync('site/f/' + f.u));
  f.u = f.u.replace(/\.gz$/, '');
  f.o = d.length;
  delete f.gz;
  writeFileSync(`${D}/portail/f/${f.u}`, d);
}
writeFileSync(
  D + '/portail/chargeur.js',
  readFileSync('src/chargeur.js', 'utf8')
    .replace(/\/\*POIDS\*\/[\s\S]*?\/\*FIN\*\//, () => JSON.stringify({ css: 0, js: 0, f: F }))
    .replace('/*DIRECT*/ false', 'true'),
);
const h = readFileSync('src/index.html', 'utf8'),
  change = (s, a, b) => {
    if (!s.includes(a)) throw new Error('introuvable : ' + a);
    return s.replace(a, () => b);
  };
writeFileSync(
  D + '/portail/index.html',
  [
    ['<head>', '<head><meta name="partie" content="extension">'],
    ['<style>/*ATTENTE*/</style>', '<link rel="stylesheet" href="attente.css">'],
    ['<!--STYLE-->', ''],
    ['<script>/*ATTENTE-JS*/</script>', '<script src="attente.js"></script>'],
    ['<!--SCRIPT-->', '<script src="chargeur.js"></script>'],
    ['MyHordes en 3D, démo non officielle', 'Portail 3D pour MyHordes, script non officiel'],
    [
      'Démo non officielle, faite par un fan. La ville et ses habitants sont inventés.',
      'Script non officiel, fait par un fan. Il lit votre partie et ne joue pas à votre place.',
    ],
  ].reduce((s, [a, b]) => change(s, a, b), h),
);
// L'image du bouton d'ouverture est écrite dans le script : rien à charger, rien d'exposé à la page
writeFileSync(
  D + '/pont.js',
  change(
    readFileSync(D + '/pont.js', 'utf8'),
    '/*TOUR*/',
    'data:image/webp;base64,' + readFileSync('assets/tour-guet.webp').toString('base64'),
  ),
);
// La liste des empreintes, au format de sha256sum : « sha256sum -c empreintes.txt » dans le dossier vérifie une
// copie installée
const tous = (d = '') =>
    readdirSync(D + '/' + d)
      .flatMap((n) => (statSync(D + '/' + d + n).isDirectory() ? tous(d + n + '/') : [d + n]))
      .sort(),
  empreinte = (o) => createHash('sha256').update(o).digest('hex');
const liste = tous()
  .map((f) => `${empreinte(readFileSync(D + '/' + f))}  ${f}\n`)
  .join('');
writeFileSync(D + '/empreintes.txt', liste);
const poids = tous().reduce((n, f) => n + statSync(D + '/' + f).size, 0);
console.log(`${D} : ${(poids / 1048576).toFixed(1)} Mio, empreinte ${empreinte(liste)}`);
