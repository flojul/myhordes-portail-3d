// Lire, dans l'image que le jeu affiche déjà, la forme du couloir et la porte. Aucun calcul sur ce que le jeu ne montre pas : une image douteuse rend null.
import { SIGNES } from './ruine-signatures.js';
import { E, N, S, O } from './ruine-etat.js';
export const COTE = 150; const octets = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), PRETS = {};      // l'image reçue : 150 x 150, RVBA
const signes = (l) => (PRETS[l] ||= SIGNES[l] && SIGNES[l].map(octets));
const PLACE = [[.17, .32], [.45, .32], [.7286, .32], [.34, .45], [.5586, .4486], [.17, .5786], [.4486, .5786], [.7286, .5786]];      // coin haut gauche des portes 1 à 8, comme le jeu les pose
const places = (c) => [...(c & E ? [3, 8] : [5]), ...(c & O ? [1, 6] : [4]), ...(c & N ? [] : [2]), ...(c & S ? [] : [7])];
// Ressemblance entre deux suites de nombres, de -1 à 1, insensible à la lumière et au contraste
function pareil(a, b) { const n = a.length; let ma = 0, mb = 0, ab = 0, aa = 0, bb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; ab += x * y; aa += x * x; bb += y * y; } return aa && bb ? ab / Math.sqrt(aa * bb) : 0; }
// La forme : la tuile la plus ressemblante, et l'écart avec la suivante. Le milieu (joueur, zombies) et les coins (le nom, l'oxygène) comptent comme le reste : leur effet est petit.
export function forme(px, lieu) {
  const T = signes(lieu)?.[0]; if (!T) return null; const g = new Float32Array(625); for (let y = 0; y < 150; y++) for (let x = 0; x < 150; x++) { const i = (y * 150 + x) * 4; g[(y / 6 | 0) * 25 + (x / 6 | 0)] += px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; }
  const a = g.map((v) => Math.sqrt(v)), R = []; for (let k = 1; k < 16; k++) R.push([pareil(a, Float32Array.from(T.subarray((k - 1) * 625, k * 625), Math.sqrt)), k]); R.sort((p, q) => q[0] - p[0]); return { tuile: R[0][1], sur: R[0][0], ecart: R[0][0] - R[1][0] };
}
// La porte : parmi les places possibles de ce tronçon, celle dont le dessin (bord vert, rouge ou bleu) ressemble le plus à l'image
export function porte(px, lieu, tuile, etats = [0, 1, 2, 3]) {
  const Q = signes(lieu)?.[1]; if (!Q) return null; const R = [];
  for (const t of places(tuile)) for (const e of etats) {
    const s = Q.subarray((e * 8 + t - 1) * 900, (e * 8 + t) * 900); let haut = -1; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const x0 = Math.round(PLACE[t - 1][0] * 150) + dx, y0 = Math.round(PLACE[t - 1][1] * 150) + dy, a = [], b = []; for (let i = 0; i < 225; i++) if (s[i * 4 + 3] > 90) { const j = ((y0 + (i / 15 | 0)) * 150 + x0 + i % 15) * 4, m = (px[j] + px[j + 1] + px[j + 2]) / 3, n = (s[i * 4] + s[i * 4 + 1] + s[i * 4 + 2]) / 3; for (let c = 0; c < 3; c++) { a.push(px[j + c] - m * .7); b.push(s[i * 4 + c] - n * .7); } } haut = Math.max(haut, pareil(a, b)); } R.push([haut, t, e]);
  }
  R.sort((p, q) => q[0] - p[0]); const autre = R.find((r) => r[1] !== R[0][1]); return { t: R[0][1], etat: R[0][2], sur: R[0][0], ecart: R[0][0] - (autre?.[0] ?? 0), ecartE: R[0][0] - (R.find((r) => r[1] === R[0][1] && r[2] !== R[0][2])?.[0] ?? 0) };
}
