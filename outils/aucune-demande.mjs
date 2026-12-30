// Vérifie que le portail ne fait lui-même aucune demande au jeu, pas même une lecture : il ne montre que ce que les
// pages ouvertes par le joueur affichent.
// Lancé seul (npm run verifie). Il échoue si une façon de demander quelque chose au réseau apparaît ailleurs que
// dans les fichiers connus ci-dessous.
import { readFileSync, readdirSync, statSync } from 'node:fs';
const RESEAU = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|WebTransport/,
  JEU = /\/rest\/v1|\/api\/|X-Toaster|data-ticket/i;
const CONNUS = {
  'src/chargeur.js': 'les modèles et images de l’extension elle-même',
  'extension/maj/moteur.js': 'mise à jour de l’extension depuis GitHub, absente du magasin',
};
const sansNotes = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const fichiers = (d) =>
  readdirSync(d).flatMap((n) => {
    const f = `${d}/${n}`;
    return statSync(f).isDirectory() ? fichiers(f) : /\.(m?js|html)$/.test(n) ? [f] : [];
  });
const fautes = [];
for (const f of [...fichiers('src'), ...fichiers('extension')])
  sansNotes(readFileSync(f, 'utf8'))
    .split('\n')
    .forEach((l, i) => {
      const r = l.match(RESEAU),
        j = l.match(JEU);
      if (r && !CONNUS[f]) fautes.push(`${f}:${i + 1} demande au réseau : ${r[0]}`);
      if (j) fautes.push(`${f}:${i + 1} adresse ou jeton du jeu : ${j[0]}`);
    });
if (fautes.length) {
  console.error('Interdit :\n' + fautes.join('\n'));
  process.exit(1);
}
console.log('Aucune demande au jeu. Fichiers qui utilisent le réseau pour autre chose :');
for (const [f, p] of Object.entries(CONNUS)) console.log(`- ${f} : ${p}`);
