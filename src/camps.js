// Les campements : huit abris (p_camp0 à p_camp7), du trou gratté à la cache introuvable, choisis selon les chances de survie de la case.
// L'abri épouse le sol : ses sommets sont levés de la hauteur du terrain, et son sable est peint par la matière même du désert.
import * as THREE from 'three';
import { CASE, sol, scene, pieces, lire, parties, serie, oublie, mats } from './base.js';
import { J, carte, cle, ici, moi, palierCamp } from './jeu.js';
import { poseCamp, oteEmprise } from './emprises.js';
import v10 from '../assets/modeles/v10.glb';

export const COIN = [-3.6, 3.4];                           // place de l'abri dans sa case ; outremonde.js n'y sème rien
const CAP = .42, ECART = 200;                            // l'entrée regarde l'endroit où l'on arrive
// Où l'on se tient, caché : [x, z, cap] dans le repère de l'abri (l'entrée est en +z)
const DEDANS = [[0, -.1, 0], [-.5, .5, 0], [-.1, .3, 0], [.3, .55, 0], [0, .15, 0], [0, .1, 0], [0, .1, 0], [0, -.3, 0]];
// Objets du décor remis en place autour : [pièce, x, y, z, cap, taille, rx] (le pneu est debout : 1.57 le couche)
const cercle = (n, a, b, y, z0 = 0, q0 = 0) => Array.from({ length: n }, (_, i) => { const q = q0 + i / n * 6.28 + Math.sin(i * 7.3) * .25, t = .09 + .055 * (1 + Math.sin(i * 12.9)); return ['rocher', Math.cos(q) * a, y, z0 + Math.sin(q) * b, i * 2.1, t, 0]; });
const AUTOUR = [
  cercle(7, 1.32, 1.5, .06, 0, .4),
  [['pneu', -1.15, .06, -.75, .4, 1, 1.2], ...[-1.4, -.95, -.5, -.02, .45, .9, 1.38].map((x, i) => ['rocher', x, -.01, -1.33 - .05 * (i % 2), i * 1.7, .12 + .035 * (i % 3), 0])],
  [['pneu', -.85, 1.0, -.35, 0, 1, .93], ['caisse', 1.75, -.03, .1, .5, 1, 0], ...[-1.35, -.95, -.5, -.1, .35, .8, 1.25].map((x, i) => ['rocher', x, -.02, -1.5 - .06 * (i % 2), i * 2.3, .13 + .04 * (i % 3), 0])],
  [['bidon', 1.05, 0, 1.95, .6, 1, 0], ['caisse', -1.95, -.04, -1.7, .3, 1, 0]],
  [['rocher', -.9, 2.15, .3, 1, .13, 0], ['rocher', .2, 2.16, .32, 2.6, .15, 0], ['rocher', 1.0, 2.14, .3, 4, .12, 0]],
  [['pneu', .3, 1.62, -.05, 0, 1, 1.36], ['bidon', -1.35, .02, 1.75, .8, 1, 0], ['rocher', -.95, 1.68, .8, 1, .15, .2], ['rocher', .98, 1.64, .62, 3, .16, .2], ['rocher', 1.08, 1.41, -.5, 5, .13, .2]],
  [['touffe', -1.5, 1.0, .5, 0, 1.1, 0], ['touffe', 1.7, .7, -.4, 2, 1.2, 0], ['touffe', .3, 1.6, -.9, 1, 1, 0], ['touffe', -2.2, .3, -.6, 3, 1.3, 0], ...cercle(7, 2.35, 2.1, -.02, -.35, .3)],
  // la dalle de la fente et ses deux pieds, puis ce qu'on croirait tombé là
  [['rocher', -.05, .2, 1.22, .1, .56, 0], ['rocher', -.66, -.04, 1.34, 1.3, .33, 0], ['rocher', .68, -.04, 1.3, 1.9, .36, 0], ['rocher', -1.95, .1, .35, .5, .5, 0], ['rocher', 1.45, .42, -.7, 2.4, .55, 0], ['rocher', 1.5, .0, 1.5, .8, .14, 0], ['rocher', -.5, .0, 2.0, 2.8, .1, 0], ['touffe', -.95, .45, .8, 0, 1.3, 0], ['touffe', 1.05, .35, .85, 2, 1.2, 0], ['touffe', -.5, .95, -.5, 1, 1.2, 0], ['touffe', 1.7, .4, -1.3, 1, 1.3, 0], ['touffe', -2.2, .1, -.7, 3, 1.4, 0]],
];
const E = new THREE.Euler(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), HAUT = new THREE.Vector3(0, 1, 0), COTE = new THREE.Vector3(1, 0, 0), la = new Map(); let pret = 0, cachee = false;       // la : abris posés, par case

// Hauteur du sol dessiné autour du joueur : ses mailles font un mètre, calées sur le centre de la case
export function hauteur(X, Z, cx, cz) {
  const N = 9, x0 = X + Math.floor(cx - X) - 4, z0 = Z + Math.floor(cz - Z) - 4, H = Array.from({ length: (N + 1) ** 2 }, (_, i) => sol(x0 + i % (N + 1), z0 + Math.floor(i / (N + 1)))), b = (v) => Math.max(0, Math.min(N - .001, v));
  return (x, z) => { const u = b(x - x0), v = b(z - z0), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * (N + 1) + i; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N + 1] * (1 - f) + H[k + N + 2] * f) * g; };
}
function dresse(c, n) {
  const X = c.x * CASE, Z = -c.y * CASE, cx = X + COIN[0], cz = Z + COIN[1], h = hauteur(X, Z, cx, cz), s = Math.sin(CAP), k = Math.cos(CAP), au = (x, z) => [cx + x * k + z * s, cz - x * s + z * k], o = new THREE.Group(); o.name = 'p_camp' + n;
  for (const { g, m } of pieces[o.name]) {
    const q = g.clone(), P = q.attributes.position, V = q.attributes.normal, C = q.attributes.color, dune = m === mats.dune, B = dune && new Float32Array(P.count), U = dune && new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const [x, z] = au(P.getX(i), P.getZ(i)), a = V.getX(i), b = V.getZ(i); P.setXYZ(i, x, P.getY(i) + h(x, z), z); V.setXYZ(i, a * k + b * s, V.getY(i), b * k - a * s); if (dune) { B[i] = Math.max(0, Math.min(1, (.62 - C.getX(i)) * 1.7)); U[i * 2] = x / 5; U[i * 2 + 1] = z / 5; } }
    if (dune) { q.setAttribute('boue', new THREE.BufferAttribute(B, 1)); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.deleteAttribute('color'); }
    const e = new THREE.Mesh(q, m); e.castShadow = m !== mats.noir; e.receiveShadow = true; o.add(e);
  }
  scene.add(o); const S = {};
  for (const [p, x, y, z, a, t, rx] of AUTOUR[n]) { const [u, v] = au(x, z); E.setFromQuaternion(Q1.setFromAxisAngle(HAUT, CAP).multiply(Q2.setFromAxisAngle(COTE, rx)).multiply(Q2.setFromAxisAngle(HAUT, a))); (S[p] ||= []).push([u, y + h(u, v), v, E.y, t, E.x, E.z]); }
  const R = Object.entries(S).map(([p, L]) => serie(p, L)); poseCamp(cx, cz, n, CAP, Object.entries(S).flatMap(([p, L]) => L.map(([x, , z, a, t]) => [p, x, z, a, t])));
  return { n, o, R, cx, cz, place: ([x, z, a]) => { const [u, v] = au(x, z); return [u, h(u, v) + .04, v, a + CAP]; } };
}
function ote(k) { const a = la.get(k); oteEmprise('camp', a.cx, a.cz); a.o.children.forEach((e) => e.geometry.dispose()); scene.remove(a.o); a.R.forEach(oublie); la.delete(k); }

// Ne refait que ce qui a changé : appelée quand le sol change et, sans signal du jeu (heure, zombies, cachette), cinq fois par seconde
export const campIci = () => la.get(cle(J.x, J.y));        // l'abri posé sur la case du joueur
export function camps() {
  if (J.lieu === 'ville') { [...la.keys()].forEach(ote); cachee = J.cache = false; return; }
  if (pret < 2) { if (!pret) { pret = 1; lire(v10).then((m) => { for (const n of m.scene.children) pieces[n.name] = parties(n, true); pret = 2; }); setInterval(camps, ECART); } return; }
  const vus = new Set(); let neuf = false;
  for (let y = J.y - 1; y <= J.y + 1; y++) for (let x = J.x - 1; x <= J.x + 1; x++) {
    const k = cle(x, y), c = carte.get(k), moiLa = x === J.x && y === J.y; if (!c || !x && !y || !(c.camp > 0 || moiLa && J.cache)) continue; vus.add(k);
    const n = palierCamp(moiLa || c.etat === 'vue' ? c : { ...c, z: 0 }); if (la.get(k)?.n === n) continue;      // case pas revue : ses zombies ne se devinent pas à l'abri
    if (la.has(k)) ote(k); la.set(k, dresse(c, n)); neuf ||= moiLa;
  }
  for (const k of [...la.keys()]) if (!vus.has(k)) ote(k);
  const c = moi(); if (J.cache && (neuf || !cachee)) { const a = la.get(cle(J.x, J.y)), [x, y, z, r] = a.place(DEDANS[a.n]); c.pos.set(x, y, z); c.but = c.cap = r; }
  else if (!J.cache && cachee) { const x = J.x * CASE + 2, z = -J.y * CASE + 9; c.pos.set(x, sol(x, z), z); }
  cachee = !!J.cache;
}
