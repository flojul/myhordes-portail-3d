// Les objets : un modèle pour chacun des objets du jeu (assets/modeles/objets.glb), rangés à la banque ou posés sur
// le sable.
// Le fichier est lu après l'ouverture de la ville ; en attendant, scene.js montre ses pièces générales.
import * as THREE from 'three';
import { etat, rendu, scene, cam, composeur, pieces, lire, parties, serie, oublie } from './base.js';
import { O, id } from './jeu.js';
import { hauteur } from './camps.js';
import { ARMES } from './armes-regles.js';
import modeles from '../assets/modeles/objets.glb'; // pas d'import() ici : il fait recopier tout le programme en mémoire (près de 400 Mo)

const LOT_MAX = 1024,
  CASSE = new THREE.Color(0.62, 0.56, 0.5),
  NEUF = new THREE.Color(1, 1, 1);
export const tenus = new Map(); // les armes, pour les mettre en main (armes.js) : clé -> [géométries], matière
let lot = null;
const P = {}; // un seul dessin pour tous les objets ; P : clé -> géométrie et taille
/* Ce que l'objet montre : son modèle, ou la pièce générale (u_…) d'un objet inconnu */
const GENRE = { Rsc: 'u_planches', Food: 'u_vivres', Drug: 'u_vivres' };
function modele(k) {
  const o = O[id(k)],
    i = (o?.i || k).replace(/_#\d+$/, ''),
    n = i.replace(/\.b$/, '');
  if (P[n]) return { ...P[n], q: n, casse: n !== i };
  const u = GENRE[o?.c] || 'u_caisse';
  if (!P[u]) {
    const b = new THREE.Box3();
    for (const { g } of pieces[u]) {
      g.computeBoundingBox();
      b.union(g.boundingBox);
    }
    P[u] = { u, ...taille(b) };
  }
  return P[u];
}
const taille = (b) => ({ l: 2 * Math.max(b.max.x, -b.min.x), h: b.max.y, p: 2 * Math.max(b.max.z, -b.min.z) });

const souffle = () => new Promise(requestAnimationFrame);
export async function chargeObjets() {
  const m = await lire(modeles);
  await souffle();
  const L = m.scene.children
      .map((n) => {
        const { g, m: matiere } = parties(n)[0];
        g.computeBoundingBox();
        return [n.userData.name.slice(2), g, matiere, n.userData];
      })
      .sort((a, b) => !!a[3].base - !!b[3].base),
    M1 = L[0][2];
  await souffle();
  M1.color.setScalar(1.35);
  for (const t of [M1.map, M1.normalMap, M1.roughnessMap, M1.emissiveMap]) {
    t.anisotropy = 4;
    rendu.initTexture(t);
    await souffle();
  }
  const n = new THREE.BatchedMesh(
    LOT_MAX,
    L.reduce((s, [, g]) => s + g.attributes.position.count, 0),
    L.reduce((s, [, g]) => s + g.index.count, 0),
    M1,
  );
  n.castShadow = n.receiveShadow = true;
  n.frustumCulled = false;
  for (let i = 0; i < L.length; i++) {
    const [k, g, , { pas, base }] = L[i],
      q = P[base];
    P[k] = q
      ? { ...q, plus: n.addGeometry(g), ...taille(g.boundingBox.union(q.b)) }
      : { g: n.addGeometry(g), b: g.boundingBox, ...taille(g.boundingBox), pas };
    if (ARMES[k]) tenus.set(k, { L: base ? [L.find((x) => x[0] === base)[1], g] : [g], m: M1 });
    if (i % 50 === 49) await souffle();
  }
  n.setColorAt(n.addInstance(0), NEUF);
  n.deleteInstance(0);
  scene.add(n);
  rendu.setRenderTarget(composeur.readBuffer);
  const prete = rendu.compileAsync(n, cam, scene);
  rendu.setRenderTarget(null);
  await prete;
  lot = n;
}

/* Un groupe d'objets affichés ensemble : on le vide d'un coup avant de le refaire */
const nouveau = () => ({ ids: [], gen: {}, autres: [], feux: [] }),
  banque = nouveau(),
  sable = nouveau();
export const feuxObjets = () => [...sable.feux, ...banque.feux].slice(0, 8);
function vide(G) {
  for (const i of G.ids) lot.deleteInstance(i);
  G.autres.forEach(oublie);
  G.ids = [];
  G.gen = {};
  G.autres = [];
  G.feux = [];
}
function general(G) {
  G.autres = Object.entries(G.gen).map(([u, L]) => serie(u, L));
  return true;
} // une seule série par pièce générale
const UN = new THREE.Vector3(1, 1, 1),
  HAUT = new THREE.Vector3(0, 1, 0),
  M4 = new THREE.Matrix4(),
  V = new THREE.Vector3(),
  QY = new THREE.Quaternion(),
  QZ = new THREE.Quaternion(),
  AVANT = new THREE.Vector3(0, 0, 1);
function pose(G, m, x, y, z, q) {
  if (m.u) {
    const e = new THREE.Euler().setFromQuaternion(q);
    (G.gen[m.u] ||= []).push([x, y, z, e.y, 1, e.x, e.z]);
    return;
  }
  if (G.ids.length + (G === banque ? sable : banque).ids.length + 1 >= LOT_MAX) return;
  M4.compose(V.set(x, y, z), q, UN);
  for (const g of m.plus === undefined ? [m.g] : [m.g, m.plus]) {
    const i = lot.addInstance(g);
    lot.setMatrixAt(i, M4);
    lot.setColorAt(i, m.casse ? CASSE : NEUF);
    G.ids.push(i);
  } // plus : ce qui s'ajoute au même objet (charge, eau, lumière)
  if (m.q.startsWith('soul_')) G.feux.push([x, y + 0.05, z, 0.075, 0.34, { soul_blue: 1, soul_red: -1 }[m.q] || 0]); // une âme brûle
  if (m.q === 'flare') G.feux.push([x, y + m.h - 0.02, z, 0.035, 0.16, 0]);
}

/* ---------- La banque : le vrai stock ---------- */
/* Repère de la banque : x le long des étagères, z vers la place. Trois travées de quatre planches, puis le plancher, puis les murs des côtés. */
// `pas` (fichier des modèles) : de combien monter le suivant d'une pile pour qu'il touche celui du dessous sans y
// entrer
const NIVEAUX = [0.38, 1.08, 1.76, 2.45],
  PLANCHER = 0.075,
  ALLEE = 0.05,
  MUR = 5.08,
  INCL = 1.43;
const ETAGERES = [-3.35, 0, 3.4].flatMap((x, b) =>
  NIVEAUX.map((y, n) => ({ x0: x - 1.5, x1: x + 1.5, z0: -2.07, z1: -2.83, y, h: n === 3 ? 0.5 : 0.58, b, n })),
);
const SOLS = [
  { x0: 1.95, x1: 4.2, z0: 1.55, z1: -1.75, y: PLANCHER, h: 1.3 },
  { x0: -4.2, x1: -1.6, z0: 0.7, z1: -1.75, y: PLANCHER, h: 1.3 },
  { x0: -1.5, x1: 1.85, z0: -0.7, z1: -1.75, y: PLANCHER, h: 0.7 },
];
const PENCHE =
  /^(door|plate|plate_raw|home_def|fence|shield|shield_off|concrete_wall|wood_plate(_part)?|car_door_part|staff|bike_part)$/;
const PAR_TERRE = /^(pet_|tamed_pet|tekel|renne|angryc|safe|cello_box|wood_log)/;
const RAYON = { Rsc: 0, Food: 2, Drug: 2 };
/* Remplit des emplacements par colonnes : un type d'objet, puis le suivant derrière lui s'il reste de la place */
function range(L, zones, ordre, max) {
  const R = [],
    exclus = [];
  for (const t of L) {
    const veut = Math.min(t.n, max);
    let n = veut;
    const { l, h, p } = t.m,
      Z = zones
        .filter((z) => z.h >= h && z.x1 - z.x0 >= l && z.z0 - z.z1 >= p)
        .sort((a, b) => ordre(t, a) - ordre(t, b)),
      la = (z, c) => c.l >= l && c.l < l * 1.7 + 0.06 && c.z - z.z1 >= p;
    while (n > 0) {
      let z = Z.find((q) => q.col.some((c) => la(q, c))),
        c = z?.col.find((q) => la(z, q));
      if (!c) {
        z = Z.find((q) => (q.col.at(-1)?.fin ?? q.x0) + l <= q.x1);
        if (!z) break;
        const x = z.col.at(-1)?.fin ?? z.x0;
        c = { x: x + l / 2, l, fin: x + l + ALLEE, z: z.z0 };
        z.col.push(c);
      }
      const k = Math.min(n, t.m.pas ? 1 + Math.floor((z.h - h) / t.m.pas) : 1),
        a = (((R.length * 0.37) % 1) - 0.5) * 0.07;
      for (let i = 0; i < k; i++) R.push([t.m, c.x, z.y + i * t.m.pas || z.y, c.z - p / 2, a]);
      n -= k;
      c.z -= p + ALLEE;
    }
    if (veut && n === veut) exclus.push(t);
    t.n -= veut - n;
  }
  return { R, exclus };
}
/* Du plus grand nombre d'exemplaires au plus petit : le premier rangement où chaque sorte d'objet a sa place ; puis les autres exemplaires, là où il reste un trou */
function auMieux(L, zones, ordre) {
  let r, N;
  const n0 = L.map((t) => t.n);
  for (const max of etat.leger ? [12, 6, 3, 2, 1] : [40, 24, 16, 10, 6, 4, 3, 2, 1]) {
    zones.forEach((z) => {
      z.col = [];
    });
    L.forEach((t, i) => {
      t.n = n0[i];
    });
    r = range(L, zones, ordre, (N = max));
    if (!r.exclus.length) break;
  }
  if (!etat.leger) for (let i = 0; i < 4 && N < 24; i++) r.R.push(...range(L, zones, ordre, N).R);
  return r;
}
export function rangeObjets(stock, B) {
  if (!lot) return false;
  vide(banque);
  const s = Math.sin(B.ry),
    c = Math.cos(B.ry),
    met = (m, x, y, z, q) => pose(banque, m, B.x + x * c + z * s, B.y + y, B.z - x * s + z * c, q),
    T = [[], [], []];
  for (const [k, n] of stock) {
    const m = modele(k),
      o = O[id(k)] || {},
      q = m.q || m.u,
      lourd = o.l && m.l * m.h * m.p > 0.11;
    T[PENCHE.test(q) ? 2 : lourd || PAR_TERRE.test(q) || m.h > 0.56 || m.p > 0.72 || m.l > 1.3 ? 1 : 0].push({
      m,
      n,
      c: o.c,
      b: RAYON[o.c] ?? 1,
      plat: m.h < 0.17,
    });
  }
  T[1].sort((a, b) => a.m.h - b.m.h);
  const auSol = auMieux(T[1], SOLS, (t, z) => SOLS.indexOf(z));
  T[0].push(...auSol.exclus.filter(({ m }) => m.h < 0.58 && m.p < 0.76 && m.l < 3)); // plus de place par terre : sur les étagères
  T[0].sort((a, b) => a.b - b.b || a.plat - b.plat || b.m.l * b.m.p - a.m.l * a.m.p);
  const RANG = [
      [2, 3, 1, 0],
      [1, 0, 2, 3],
    ],
    droit = ([m, x, y, z, a]) => met(m, x, y, z, QY.setFromAxisAngle(HAUT, B.ry + a)); // ce qui est plat se voit d'en haut : planches du bas
  auMieux(T[0], ETAGERES, (t, z) => RANG[+t.plat].indexOf(z.n) + (t.b === z.b ? 0 : 1.6)).R.forEach(droit);
  auSol.R.forEach(droit);
  // contre les murs des côtés : ce qui est grand et plat, l'un devant l'autre
  let cote = 1,
    z = -1.75;
  for (const { m, n } of T[2]) {
    const velo = m.q === 'bike_part',
      l = velo ? m.p : m.l,
      p = velo ? m.l : m.p;
    if (z + p > 1.75) {
      if (cote < 0) break;
      cote = -1;
      z = -1.75;
    }
    for (let i = 0, e = 0; i < Math.min(n, 4) && e + m.h < 0.62; i++, e += m.h + 0.012) {
      QY.setFromAxisAngle(HAUT, B.ry + (cote < 0 ? Math.PI : 0)).multiply(QZ.setFromAxisAngle(AVANT, INCL));
      if (velo) QY.multiply(QZ.setFromAxisAngle(HAUT, -Math.PI / 2));
      met(
        m,
        cote * (MUR - (l / 2) * Math.cos(INCL) - e / Math.sin(INCL)),
        PLANCHER + (l / 2) * Math.sin(INCL),
        z + p / 2,
        QY,
      );
    }
    z += p + 0.07;
  }
  return general(banque);
}

/* ---------- Sur le sable, dehors ---------- */
const NORM = new THREE.Vector3();
export function poseSable(L, X, Z) {
  // chaque objet épouse la pente, sans toucher ses voisins ; false : modèles pas encore lus
  if (!lot) return false;
  vide(sable);
  if (!L.length) return true;
  const h = hauteur(X, Z, X + 5.5, Z + 7.5),
    mis = [[X + 2, Z + 9, 0.6]]; // d'abord celui qui se tient là
  for (const m of L.map(modele).sort((a, b) => b.l * b.p - a.l * a.p)) {
    const r = Math.hypot(m.l, m.p) / 2;
    let x,
      z,
      t = 0;
    do {
      x = X + 5.5 + Math.sin(t * 2.4) * 0.3 * Math.sqrt(t);
      z = Z + 7.5 + Math.cos(t * 2.4) * 0.3 * Math.sqrt(t);
      t++;
    } while (t < 230 && mis.some(([a, b, q]) => Math.hypot(a - x, b - z) < r + q + 0.08));
    if (t >= 230) continue;
    mis.push([x, z, r]);
    const e = r * 0.7,
      gx = (h(x + e, z) - h(x - e, z)) / (2 * e),
      gz = (h(x, z + e) - h(x, z - e)) / (2 * e),
      y = Math.max(h(x, z), (h(x + e, z) + h(x - e, z)) / 2, (h(x, z + e) + h(x, z - e)) / 2);
    pose(
      sable,
      m,
      x,
      y - 0.012,
      z,
      new THREE.Quaternion()
        .setFromUnitVectors(HAUT, NORM.set(-gx, 1, -gz).normalize())
        .multiply(QY.setFromAxisAngle(HAUT, ((mis.length * 2.1) % 1.8) - 0.9)),
    );
  }
  return general(sable);
}
export const quitteSable = () => {
  if (lot) vide(sable);
};
