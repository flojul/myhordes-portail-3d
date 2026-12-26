// npm run -s extension && node outils/magasin.mjs : prépare magasin/, le dossier à envoyer au Chrome Web Store (sans l'adresse d'essai locale), et son ZIP
import { readFileSync, writeFileSync, rmSync, cpSync, readdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
rmSync('magasin/paquet', { recursive: true, force: true }); // magasin/images (captures et vignettes) est gardé
 cpSync('extension-essai', 'magasin/paquet', { recursive: true });
const f = 'magasin/paquet/manifest.json', m = JSON.parse(readFileSync(f, 'utf8')), enLigne = (L) => L.filter((u) => !/localhost/.test(u)); for (const q of [...m.content_scripts, ...m.web_accessible_resources]) q.matches = enLigne(q.matches);
if (m.description.length > 132) throw new Error('description trop longue : ' + m.description.length); if (!m.icons?.[128]) throw new Error('icône de 128 px absente'); if (/localhost/.test(JSON.stringify(m))) throw new Error('adresse locale encore présente');
writeFileSync(f, JSON.stringify(m, null, 2)); const z = `portail-3d-myhordes-${m.version}-magasin.zip`; execFileSync(process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar', ['-a', '-c', '-f', `magasin/${z}`, '-C', 'magasin/paquet', ...readdirSync('magasin/paquet')]); console.log('magasin/' + z);
