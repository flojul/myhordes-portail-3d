// node outils/maj.mjs, après npm run extension : écrit site/maj/, la liste des fichiers de l'extension et ceux qui
// ne sont pas déjà en ligne. Les copies installées à la main y prennent leurs mises à jour (extension/maj/)
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
const D = 'extension-essai',
  tous = (d) =>
    readdirSync(D + '/' + d).flatMap((n) => {
      const c = d ? d + '/' + n : n;
      return statSync(D + '/' + c).isDirectory() ? tous(c) : [c];
    }),
  fichiers = {};
let poids = 0;
rmSync('site/maj', { recursive: true, force: true });
mkdirSync('site/maj/f', { recursive: true });
for (const c of tous('').sort()) {
  const o = readFileSync(D + '/' + c),
    s = createHash('sha256').update(o).digest('hex'),
    modele = c.replace(/^portail\/f\//, 'f/') + '.gz';
  let u = modele;
  if (!c.startsWith('portail/f/') || !existsSync('site/' + modele)) {
    u = `maj/f/${s}.gz`;
    const z = gzipSync(o, { level: 9 });
    poids += z.length;
    writeFileSync('site/' + u, z);
  }
  fichiers[c] = { s, o: o.length, u };
}
const { version } = JSON.parse(readFileSync(D + '/manifest.json', 'utf8'));
writeFileSync('site/maj/version.json', JSON.stringify({ version, fichiers }));
console.log(
  `site/maj : version ${version}, ${Object.keys(fichiers).length} fichiers, ${(poids / 1048576).toFixed(1)} Mio en plus`,
);
