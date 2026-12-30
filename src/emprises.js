// Les emprises : ce que chaque modèle du dehors occupe au sol, relevé sur ses propres triangles. Zombies et
// citoyens le contournent.
import { CASE, pieces } from './base.js';
import { COIN } from './camps.js';

const AUTOUR = 1.8,
  RESERVE = 3.6,
  BAS = 0.15,
  HAUT = 1.9,
  PAS = 8; // marge relevée autour d'un modèle ; place gardée d'un campement ; tranche où passe un corps ; maille du décor
const LAISSE = /^(touffe|caillou|piquet|borne|d_os|d_crane|d_dalles|d_jalon|d_pont)$/; // on marche dessus, ou dessous
const formes = new Map(),
  fixes = { bat: new Map(), camp: new Map() };
let decor = new Map(),
  gens = [];
const num = (a, b) => (a + 5000) * 10007 + b + 5000,
  caseDe = (x, z) => num(Math.round(x / CASE), Math.round(z / CASE)),
  maille = (x, z) => num(Math.floor(x / PAS), Math.floor(z / PAS));

/* Distance signée au contour, vue de dessus : négative dedans. L'intérieur d'une tente ou d'une maison compte comme plein. */
function forme(noms, bas = BAS) {
  const cle = noms.join() + bas;
  if (formes.has(cle)) return formes.get(cle);
  const T = [];
  let x0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    z1 = -1e9,
    haut = 0;
  for (const n of noms)
    for (const { g } of pieces[n] || []) {
      const p = g.attributes.position,
        I = g.index,
        n3 = I ? I.count : p.count;
      for (let i = 0; i < n3; i += 3) {
        const t = [0, 1, 2].map((k) => {
            const j = I ? I.getX(i + k) : i + k;
            return [p.getX(j), p.getY(j), p.getZ(j)];
          }),
          ya = Math.min(t[0][1], t[1][1], t[2][1]),
          yb = Math.max(t[0][1], t[1][1], t[2][1]);
        haut = Math.max(haut, yb);
        if (yb < bas || ya > HAUT) continue;
        T.push(t);
        for (const [x, , z] of t) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          z0 = Math.min(z0, z);
          z1 = Math.max(z1, z);
        }
      }
    }
  if (!T.length) {
    formes.set(cle, null);
    return null;
  }
  x0 -= AUTOUR;
  z0 -= AUTOUR;
  x1 += AUTOUR;
  z1 += AUTOUR;
  const e = Math.max(0.08, Math.max(x1 - x0, z1 - z0) / 110),
    L = Math.ceil((x1 - x0) / e) + 1,
    H = Math.ceil((z1 - z0) / e) + 1,
    plein = new Uint8Array(L * H);
  for (const t of T) {
    const l = Math.max(
        ...t.map((a, i) => Math.hypot(a[0] - t[(i + 1) % 3][0], a[1] - t[(i + 1) % 3][1], a[2] - t[(i + 1) % 3][2])),
      ),
      n = Math.max(1, Math.ceil((l / e) * 1.5));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const a = i / n,
          b = j / n,
          c = 1 - a - b,
          y = t[0][1] * a + t[1][1] * b + t[2][1] * c;
        if (y < bas || y > HAUT) continue;
        plein[
          Math.round((t[0][2] * a + t[1][2] * b + t[2][2] * c - z0) / e) * L +
            Math.round((t[0][0] * a + t[1][0] * b + t[2][0] * c - x0) / e)
        ] = 1;
      }
  }
  // Ce que l'on n'atteint pas depuis le bord, un corps de 60 cm ne passant pas par une porte ou un trou, est dedans
  const N = Math.max(L, H),
    F = new Float64Array(N),
    v = new Int32Array(N),
    z = new Float64Array(N + 1),
    ligne = (n, w, a, pas) => {
      let k = -1;
      for (let q = 0; q < n; q++) {
        const fq = F[q];
        if (fq > 1e8) continue;
        let s = -1e9;
        while (k >= 0) {
          const o = v[k];
          s = (fq + q * q - F[o] - o * o) / (2 * q - 2 * o);
          if (s > z[k]) break;
          k--;
        }
        k++;
        v[k] = q;
        z[k] = k ? s : -1e9;
      }
      for (let q = 0, j = 0; q < n; q++) {
        if (k < 0) {
          w[a + q * pas] = 1e9;
          continue;
        }
        while (j < k && z[j + 1] < q) j++;
        const o = v[j];
        w[a + q * pas] = (q - o) ** 2 + F[o];
      }
    };
  const loin = (vers) => {
    const D = new Float32Array(L * H);
    for (let i = 0; i < L; i++) {
      for (let q = 0; q < H; q++) F[q] = vers[q * L + i] ? 0 : 1e9;
      ligne(H, D, i, L);
    }
    const R = new Float64Array(L);
    for (let j = 0; j < H; j++) {
      for (let q = 0; q < L; q++) F[q] = D[j * L + q];
      ligne(L, R, 0, 1);
      for (let q = 0; q < L; q++) D[j * L + q] = Math.sqrt(R[q]) * e;
    }
    return D;
  };
  const large = loin(plein),
    dehors = new Uint8Array(L * H),
    file = [0];
  dehors[0] = 1;
  while (file.length) {
    const k = file.pop(),
      i = k % L,
      j = (k - i) / L;
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const a = i + u,
        b = j + v,
        q = b * L + a;
      if (a < 0 || b < 0 || a >= L || b >= H || dehors[q] || large[q] < 0.3) continue;
      dehors[q] = 1;
      file.push(q);
    }
  }
  const libre = loin(dehors),
    D = loin(libre.map((d) => (d > 0.3 + e * 0.5 ? 1 : 0))),
    DI = loin(libre.map((d) => (d > 0.3 + e * 0.5 ? 0 : 1)));
  for (let i = 0; i < D.length; i++) if (!D[i]) D[i] = -DI[i];
  const f = { x0, z0, e, L, H, D, haut, r: Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) };
  formes.set(cle, f);
  return f;
}
const lit = (f, x, z) => {
  const u = (x - f.x0) / f.e,
    v = (z - f.z0) / f.e,
    i = Math.floor(u),
    j = Math.floor(v);
  if (i < 0 || j < 0 || i >= f.L - 1 || j >= f.H - 1) return 9;
  const a = u - i,
    b = v - j,
    k = j * f.L + i,
    D = f.D;
  return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + f.L] * (1 - a) + D[k + f.L + 1] * a) * b;
};
const objet = (noms, x, z, cap = 0, t = 1, bas) => {
  const f = forme(noms, bas);
  return f && f.haut * t > 0.3 ? { f, x, z, s: Math.sin(cap), c: Math.cos(cap), t } : null;
};
const place = ({ f, x, z, s, c, t }, X, Z) => {
  const u = (X - x) / t,
    v = (Z - z) / t;
  return lit(f, u * c - v * s, u * s + v * c) * t;
};

/* ---------- Ce qui est posé en ce moment ---------- */
export function poseBat(x, z, noms) {
  fixes.bat.set(caseDe(x, z), objet(noms, x, z));
}
export function poseCamp(cx, cz, n, cap, objets) {
  fixes.camp.set(
    caseDe(cx, cz),
    [objet(['p_camp' + n], cx, cz, cap, 1, 0.12), ...objets.map(([p, x, z, a, t]) => objet([p], x, z, a, t))].filter(
      Boolean,
    ),
  );
}
export const oteEmprise = (genre, x, z) => fixes[genre].delete(caseDe(x, z));
export function poseDecor(S) {
  decor = new Map();
  for (const [n, P] of Object.entries(S))
    if (!LAISSE.test(n) && pieces[n])
      for (const [x, , z, a, t = 1] of P) {
        const o = objet([n], x, z, a, t);
        if (!o) continue;
        const r = o.f.r * t;
        for (let j = Math.floor((z - r) / PAS); j <= Math.floor((z + r) / PAS); j++)
          for (let i = Math.floor((x - r) / PAS); i <= Math.floor((x + r) / PAS); i++) {
            const k = num(i, j);
            if (decor.has(k)) decor.get(k).push(o);
            else decor.set(k, [o]);
          }
      }
}
export const gensLa = (L) => {
  gens = L;
}; // [x, z] de ceux qui se tiennent dehors

/* ---------- Distance au plus proche obstacle, négative dedans ---------- */
export function distance(x, z, aussiGens) {
  const a = Math.round(x / CASE),
    b = Math.round(z / CASE),
    k = num(a, b),
    B = fixes.bat.get(k),
    C = fixes.camp.get(k),
    D = decor.get(maille(x, z));
  let d = 9;
  if (B) d = Math.min(d, place(B, x, z));
  if (C) for (const o of C) d = Math.min(d, place(o, x, z));
  else if (a || b) d = Math.min(d, Math.hypot(x - a * CASE - COIN[0], z - b * CASE - COIN[1]) - RESERVE);
  if (D) for (const o of D) d = Math.min(d, place(o, x, z));
  if (aussiGens) for (const [u, v] of gens) d = Math.min(d, Math.hypot(x - u, z - v) - 0.35);
  return d;
}
const pente = (x, z, g) => {
  const h = 0.12,
    a = distance(x + h, z, g) - distance(x - h, z, g),
    b = distance(x, z + h, g) - distance(x, z - h, g),
    l = Math.hypot(a, b) || 1;
  return [a / l, b / l];
};
// Le point libre le plus proche, à « marge » de tout
export function ecarte(x, z, marge = 0.5, aussiGens) {
  let X = x,
    Z = z;
  for (let i = 0; i < 40; i++) {
    const d = distance(X, Z, aussiGens);
    if (d >= marge) return [X, Z];
    const [u, v] = pente(X, Z, aussiGens),
      p = Math.max(0.1, Math.min(1, marge - d + 0.02));
    X += u * p;
    Z += v * p;
  }
  for (let r = 1; r < 24; r += 0.75)
    for (let i = 0; i < 16; i++) {
      const u = x + Math.sin(i * 0.393) * r,
        v = z + Math.cos(i * 0.393) * r;
      if (distance(u, v, aussiGens) >= marge) return [u, v];
    }
  return [X, Z];
}
// Un pas de longueur « v » ; contre un obstacle on glisse le long, et qui s'y trouve pris en sort à la même allure
export function pasLibre(x, z, cap, v) {
  const X = x + Math.sin(cap) * v,
    Z = z + Math.cos(cap) * v,
    d = distance(X, Z, true);
  if (d > 0.4 || d > distance(x, z, true)) return [X, Z];
  const [a, b] = ecarte(X, Z, 0.42, true),
    l = Math.hypot(a - x, b - z);
  return l <= v || !l ? [a, b] : [x + ((a - x) / l) * v, z + ((b - z) / l) * v];
}
export function voieLibre(x, z, X, Z, marge = 0.3) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.3);
  for (let i = 0; i <= n; i++) if (distance(x + ((X - x) * i) / n, z + ((Z - z) * i) / n) < marge) return false;
  return true;
}
// Un marcheur qui arrive sur un obstacle prend le côté le plus proche de son cap, et le longe. Rend le cap à suivre.
export function longe(x, z, cap) {
  const d = distance(x, z, true);
  if (d > 1.5) return cap;
  const [u, v] = pente(x, z, true),
    s = Math.sin(cap),
    c = Math.cos(cap),
    face = s * u + c * v;
  if (face > 0.15) return cap;
  const cote = s * v - c * u > 0 ? 1 : -1,
    k = Math.max(0, 1 - d / 0.9) * 0.5;
  return Math.atan2(v * cote + u * k, -u * cote + v * k);
}
