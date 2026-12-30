// Une agression, jouée à deux : l'agresseur rejoint la victime, la bagarre se règle comme le jeu l'a dit, chacun
// retourne à ses affaires.
// Les issues sont celles du jeu (generic_attack_api) et rien d'autre : « rien » (on échange des coups, chacun s'en
// tire), « blesse » (la victime garde une blessure),
// « tombe » (le jeu dit que la victime s'effondre et meurt). Un refus du jeu ne montre rien. L'issue est décidée
// avant : passer la scène n'y change rien.
import * as THREE from 'three';
import { ajouteGestes, corps } from './gens.js';
import { O, bras, penche, roule, pivote, gestesPlaie } from './postures.js';
import { jette } from './gestes.js';

const { PI: pi, sin, cos, min, max, hypot, acos, atan2, sqrt, floor } = Math,
  D = pi / 180,
  borne = (v, a, b) => max(a, min(b, v)),
  tourne = (d) => atan2(sin(d), cos(d));
const lisse = (x) => {
    const k = borne(x, 0, 1);
    return k * k * (3 - 2 * k);
  },
  SABLE = ['#a98a58', '#8a6842', '#c4a672'];
const suit = (s, L) => {
  if (s <= L[0][0]) return L[0].slice(1);
  let i = 0;
  while (i < L.length - 2 && s > L[i + 1][0]) i++;
  const [a, ...p] = L[i],
    [b, ...q] = L[i + 1],
    k = lisse((s - a) / (b - a));
  return p.map((v, j) => v + (q[j] - v) * k);
};

/* ---------- Écrire un geste : le bassin avance de z(s), les pieds restent plantés au sol entre deux pas, les mains vont où on leur dit ---------- */
// Repère de la scène : z vers l'adversaire, compté depuis la place de départ. Mains : [t] pend, [t, x, y, z] devant
// soi, [t, x, y, z, 1] posée sur son propre buste.
const N = 42,
  dans = (R, v) => [0, 1, 2].map((k) => R[k * 3] * v[0] + R[k * 3 + 1] * v[1] + R[k * 3 + 2] * v[2]),
  envers = (R, v) => [0, 1, 2].map((k) => R[k] * v[0] + R[3 + k] * v[1] + R[6 + k] * v[2]);
function vers(R, l, d) {
  const a = dans(R, l),
    n = hypot(...a) || 1,
    m = hypot(...d) || 1,
    u = a.map((v) => v / n),
    w = d.map((v) => v / m),
    x = u[1] * w[2] - u[2] * w[1],
    y = u[2] * w[0] - u[0] * w[2],
    z = u[0] * w[1] - u[1] * w[0],
    s = hypot(x, y, z);
  if (s > 1e-6) autour(R, x / s, y / s, z / s, atan2(s, u[0] * w[0] + u[1] * w[1] + u[2] * w[2]));
}
function autour(R, x, y, z, a) {
  const c = cos(a),
    s = sin(a),
    t = 1 - c,
    M = [
      t * x * x + c,
      t * x * y - s * z,
      t * x * z + s * y,
      t * x * y + s * z,
      t * y * y + c,
      t * y * z - s * x,
      t * x * z - s * y,
      t * y * z + s * x,
      t * z * z + c,
    ];
  for (let k = 0; k < 3; k++) {
    const v = [R[k], R[3 + k], R[6 + k]];
    for (let r = 0; r < 3; r++) R[r * 3 + k] = M[r * 3] * v[0] + M[r * 3 + 1] * v[1] + M[r * 3 + 2] * v[2];
  }
}
// Une jambe dont la cheville est en p, le genou du côté de h
function jambe(b, R, G, cuisse, p, h) {
  const { poseT: T, LT } = G,
    e = [0, 1, 2].map((k) => T[b * 3 + k]),
    v = p.map((q, k) => q - e[k]);
  if (b === cuisse + 1) return vers(R, LT[cuisse + 2], v);
  const l1 = hypot(...LT[cuisse + 1]),
    l2 = hypot(...LT[cuisse + 2]),
    L = hypot(...v) || 1,
    d = min(L, (l1 + l2) * 0.997),
    n = v.map((q) => q / L),
    a = acos(borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)),
    k = h[0] * n[0] + h[1] * n[1] + h[2] * n[2],
    q = h.map((w, i) => w - k * n[i]),
    Q = hypot(...q) || 1;
  vers(
    R,
    LT[cuisse + 1],
    n.map((w, i) => w * cos(a) + (q[i] / Q) * sin(a)),
  );
}
const releves = new Map(); // position des os à l'instant des contacts : c'est elle qui règle la distance entre les deux
export const IPS = 30,
  avance = (S, s) => {
    const f = borne(s * IPS, 0, S.n - 1),
      a = floor(f),
      z = (k) => suit(k / IPS, S.z)[0];
    return z(a) + (z(min(S.n - 1, a + 1)) - z(a)) * (f - a);
  }; // suivie image par image, comme le corps : les pieds ne glissent pas
function pied(s, P, talon, B, OR) {
  // P : [début, fin, z, x] de chaque pas ; talon : [t, degrés] ; rend [cheville, degrés]
  let z = 0,
    x = 0,
    h = 0;
  for (const [a, b, z1, x1 = x] of P) {
    if (s >= b) {
      z = z1;
      x = x1;
      continue;
    }
    if (s > a) {
      const k = lisse((s - a) / (b - a));
      h = sin((pi * (s - a)) / (b - a)) * min(0.09, 0.03 + abs(z1 - z) * 0.14);
      z += (z1 - z) * k;
      x += (x1 - x) * k;
    }
    break;
  }
  const a = suit(s, talon)[0] * D,
    v = [-OR[1], -OR[2]];
  return [
    [B[0] + x, B[1] + OR[1] + h + v[0] * cos(a) - v[1] * sin(a), B[2] + OR[2] + z + v[1] * cos(a) + v[0] * sin(a)],
    a,
  ];
}
const { abs } = Math;
function geste(nom, S) {
  S.n = Math.ceil(S.d * IPS) + 1;
  let B = null,
    r = null,
    jambes = null;
  const RIEN = [
      [0, 0, 0, 0],
      [1, 0, 0, 0],
    ],
    P0 = [
      [0, 0],
      [1, 0],
    ];
  return {
    nom,
    de: 'idle_neutral_01',
    n: S.n,
    ips: IPS,
    image: 0,
    sol: false,
    fait(b, R, G) {
      const { s, poseT: T, poseR, LT } = G;
      if (!b && !s) {
        B = { T: Float64Array.from(T), R: poseR.map((q) => Float64Array.from(q)) };
        r = {};
        releves.set(this.cle, r);
      } // la pose de repos, encore en place à la première image
      if (!b) {
        const [dy, dx, dz] = suit(s, S.bas || RIEN);
        T[0] += dx;
        T[1] += dy * (dy < -0.25 ? 1 : 0.6 + 0.4 * lisse((-dy - 0.13) / 0.12));
        T[2] += dz;
        const [p, t, l] = suit(s, S.hanche || RIEN);
        penche(R, p);
        pivote(R, t);
        roule(R, l);
        const av = avance(S, s);
        jambes = [
          [O.Gcuisse, S.pg, S.tg],
          [O.Dcuisse, S.pd, S.td],
        ].map(([cu, P, tl]) => {
          const q = pied(
            s,
            P || [],
            tl || P0,
            [0, 1, 2].map((j) => B.T[(cu + 2) * 3 + j]),
            dans(B.R[cu + 2], LT[cu + 3]),
          );
          q[0][2] -= av;
          return q;
        });
        // Le bassin descend de lui-même quand un pied est loin : la jambe reste assez longue pour garder ce pied au sol
        jambes.forEach(([q], i) => {
          const h = dans(R, LT[i ? O.Dcuisse : O.Gcuisse]),
            L = (hypot(...LT[O.Gmollet]) + hypot(...LT[O.Gpied])) * 0.994,
            u = q[0] - T[0] - h[0],
            w = q[2] - T[2] - h[2],
            y = q[1] - h[1] + sqrt(max(0.01, L * L - u * u - w * w));
          if (T[1] > y) T[1] = y;
        });
      }
      if (b === O.dos || b === O.dos1) {
        const [p, t, l] = suit(s, S.dos || RIEN);
        roule(R, l / 2);
        penche(R, p / 2);
        pivote(R, t / 2);
      }
      if (b === O.tete) {
        const [p, t, l] = suit(s, S.tete || RIEN);
        roule(R, l);
        penche(R, p);
        pivote(R, t);
      }
      for (const [c, H, Dir, bs] of [
        ['G', S.mg, S.vg, O.Gbras],
        ['D', S.md, S.vd, O.Dbras],
      ])
        if (H && b >= bs && b <= bs + 2) {
          const buste = (p, q = O.dos2) =>
              dans(
                poseR[q],
                envers(
                  B.R[q],
                  p.map((v, k) => v - B.T[q * 3 + k]),
                ),
              ).map((v, k) => v + T[q * 3 + k]),
            val = (k) =>
              k.length < 4
                ? buste([0, 1, 2].map((j) => B.T[(bs + 2) * 3 + j]))
                : k[4]
                  ? buste(k.slice(1, 4), O.dos1)
                  : k.slice(1, 4);
          let i = 0;
          while (i < H.length - 2 && s > H[i + 1][0]) i++;
          const p = val(H[i]),
            q = val(H[i + 1]),
            k = lisse((s - H[i][0]) / (H[i + 1][0] - H[i][0])),
            g = c === 'G' ? 1 : -1,
            u = Dir && suit(s, Dir);
          bras(
            b,
            R,
            G,
            c,
            p.map((v, j) => v + (q[j] - v) * k),
            [g * 0.75, -1, -0.35],
            u && hypot(...u) > 0.05 ? u : null,
          );
        }
      {
        const g = b >= 12 && b <= 19,
          d = b >= 26 && b <= 33;
        if ((g || d) && S.poing) {
          const k = suit(s, S.poing)[g ? 0 : 1],
            m = g ? O.Gmain : O.Dmain,
            l = LT[m + 9].map((v, j) => v - LT[m + 3][j]),
            a = dans(poseR[m], l),
            n = hypot(...a) || 1;
          if (k > 0.01) autour(R, a[0] / n, a[1] / n, a[2] / n, (g ? 1 : -1) * k * (b % 2 ? 88 : 68) * D);
        }
      }
      for (const cu of [O.Gcuisse, O.Dcuisse])
        if (b >= cu && b <= cu + 3) {
          const [p, a] = jambes[cu === O.Gcuisse ? 0 : 1];
          if (b < cu + 2)
            jambe(
              b,
              R,
              G,
              cu,
              p,
              suit(
                s,
                S.genou || [
                  [0, 0, 0.1, 1],
                  [1, 0, 0.1, 1],
                ],
              ).map((v, j) => (j ? v : v + (cu === O.Gcuisse ? 0.12 : -0.12))),
            );
          else {
            R.set(B.R[b]);
            if (b === cu + 2) penche(R, a / D);
          }
        }
      if (b === N - 1)
        S.flotte = max(
          S.flotte || 0,
          ...jambes.map(([p], i) => hypot(...p.map((v, k) => v - T[(i ? O.Dpied : O.Gpied) * 3 + k]))),
        );
      if (b === N - 1)
        for (const [k, ti] of Object.entries(S.contact || {}))
          if (Math.round(ti * IPS) === Math.round(s * IPS)) r[k] = Float64Array.from(T);
    },
  };
}

/* ---------- Les chorégraphies : a l'agresseur, v la victime. choc : [instant, os de celui qui touche, os touché, épaisseur du corps, « v » si c'est la victime qui touche] ---------- */
const garde = (t, h = 1.2) => [
    [t, 0.17, h, 0.3],
    [t, -0.17, h - 0.02, 0.32],
  ],
  VOIR = [
    [0, 0, 0, 0],
    [1, 0, 0, 0],
  ];
const SCENES = {
  // On échange des coups : le poing passe à côté, la victime repousse des deux mains, chacun reste sur ses gardes
  // puis lâche l'affaire
  esquive: {
    issue: 'rien',
    regle: 1,
    chocs: [[1.14, O.Dmain, O.dos2, 0.15, 'v']],
    a: {
      d: 4.2,
      z: [
        [0, 0],
        [0.3, -0.06],
        [0.64, 0.46],
        [1.12, 0.46],
        [1.6, -0.2],
        [2, -0.34],
        [4.2, -0.34],
      ],
      pg: [
        [0.34, 0.62, 0.54],
        [1.28, 1.58, -0.1],
        [2.3, 2.6, -0.34],
      ],
      pd: [
        [1.14, 1.42, -0.6],
        [2.7, 3, -0.34],
      ],
      td: [
        [0, 0],
        [0.34, 8],
        [0.62, 34],
        [1.05, 30],
        [1.16, 0],
        [4, 0],
      ],
      tg: [
        [0, 0],
        [1.2, 0],
        [1.3, -8],
        [1.5, 0],
        [2, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.32, -0.05, 0, 0],
        [0.64, -0.12, 0, 0],
        [1.1, -0.09, 0, 0],
        [1.45, -0.1, 0, 0],
        [2.1, -0.05, 0, 0],
        [3.4, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.34, -5, -34, 0],
        [0.62, 20, 32, 0],
        [0.85, 17, 26, 0],
        [1.12, 5, 4, 0],
        [1.4, -15, -8, 0],
        [2, 9, 0, 0],
        [3, 5, 0, 0],
        [4.2, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.34, 4, 28, 0],
        [0.62, -14, -28, 0],
        [0.95, -8, -18, 0],
        [1.4, 10, 6, 0],
        [2, -6, 0, 0],
        [3.4, 0, 0, 0],
      ],
      md: [
        [0],
        [0.32, -0.36, 1.27, -0.04],
        [0.62, 0.1, 1.52, 0.57],
        [0.78, 0.14, 1.45, 0.55],
        [1.05, -0.14, 1.2, 0.34],
        [1.38, -0.42, 1.22, 0.22],
        [1.95, -0.14, 1.36, 0.3],
        [2.8, -0.15, 1.26, 0.28],
        [3.7],
      ],
      mg: [
        [0],
        [0.3, 0.13, 1.4, 0.3],
        [0.62, 0.24, 1.16, 0.16],
        [1.05, 0.22, 1.18, 0.26],
        [1.38, 0.44, 1.2, 0.2],
        [1.95, 0.13, 1.4, 0.32],
        [2.8, 0.14, 1.28, 0.3],
        [3.7],
      ],
      poing: [
        [0, 0, 0],
        [0.3, 0.8, 1],
        [2.9, 0.8, 0.9],
        [3.6, 0, 0],
      ],
    },
    v: {
      d: 4.2,
      z: [
        [0, 0],
        [0.6, -0.03],
        [0.95, 0],
        [1.14, 0.06],
        [1.4, 0.22],
        [1.8, 0.24],
        [2.3, 0.24],
        [2.9, 0.06],
        [4.2, 0.06],
      ],
      pg: [
        [0.92, 1.18, 0.3],
        [2.3, 2.6, 0.06],
      ],
      pd: [[2.7, 2.95, 0.06]],
      td: [
        [0, 0],
        [1, 0],
        [1.3, 26],
        [1.9, 14],
        [2.3, 0],
        [4, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.34, -0.02, 0, 0],
        [0.6, -0.17, 0.13, 0],
        [0.9, -0.1, 0.05, 0],
        [1.16, -0.08, 0, 0],
        [2.2, -0.05, 0, 0],
        [3.4, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.34, -6, 0, 0],
        [0.6, 14, -8, -26],
        [0.88, 6, 0, -8],
        [1.14, 12, 0, 0],
        [1.4, 20, 0, 0],
        [2.2, 6, 0, 0],
        [3.4, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.6, -10, 4, 8],
        [0.9, -6, 0, 0],
        [1.4, -14, 0, 0],
        [2.4, -4, 0, 0],
        [3.4, 0, 0, 0],
      ],
      mg: [
        [0],
        [0.36, 0.18, 1.24, 0.3],
        [0.6, 0.3, 1.2, 0.24],
        [0.92, 0.16, 1.18, 0.24],
        [1.14, 0.13, 1.2, 0.38],
        [1.42, 0.13, 1.22, 0.52],
        [2, 0.17, 1.18, 0.32],
        [2.9, 0.18, 1.12, 0.3],
        [3.8],
      ],
      md: [
        [0],
        [0.36, -0.18, 1.24, 0.3],
        [0.6, -0.18, 1.2, 0.24],
        [0.92, -0.16, 1.18, 0.24],
        [1.14, -0.13, 1.2, 0.38],
        [1.42, -0.13, 1.22, 0.52],
        [2, -0.17, 1.18, 0.34],
        [2.9, -0.18, 1.12, 0.3],
        [3.8],
      ],
      vg: [
        [0, 0, 0, 0],
        [0.36, -0.1, 1, 0.3],
        [1.14, -0.1, 1, 0.35],
        [1.5, -0.1, 1, 0.4],
        [2, -0.2, 0.7, 0.6],
        [3, 0, 0, 0],
      ],
      vd: [
        [0, 0, 0, 0],
        [0.36, 0.1, 1, 0.3],
        [1.14, 0.1, 1, 0.35],
        [1.5, 0.1, 1, 0.4],
        [2, 0.2, 0.7, 0.6],
        [3, 0, 0, 0],
      ],
    },
  },
  // L'agresseur bouscule, la victime encaisse, revient d'une gifle qui tombe sur l'avant-bras levé ; on s'écarte
  bousculade: {
    issue: 'rien',
    regle: 0,
    chocs: [
      [0.6, O.Dmain, O.dos2, 0.15, 'a'],
      [2.02, O.Dmain, O.Gavant, 0.06, 'v'],
    ],
    a: {
      d: 5,
      z: [
        [0, 0],
        [0.3, -0.05],
        [0.6, 0.42],
        [0.84, 0.56],
        [1.2, 0.5],
        [1.7, 0.34],
        [2.02, 0.3],
        [2.2, 0.22],
        [2.9, -0.22],
        [5, -0.22],
      ],
      pd: [
        [0.26, 0.56, 0.62],
        [1.35, 1.62, 0.26],
        [2.55, 2.85, -0.44],
        [3.2, 3.5, -0.22],
      ],
      pg: [[2.25, 2.55, -0.22]],
      tg: [
        [0, 0],
        [0.4, 0],
        [0.64, 30],
        [1.2, 22],
        [1.6, 0],
        [4, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.3, -0.05, 0, 0],
        [0.6, -0.1, 0, 0],
        [1.2, -0.07, 0, 0],
        [2, -0.1, 0, 0],
        [2.9, -0.05, 0, 0],
        [3.8, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.3, -4, 0, 0],
        [0.6, 14, 0, 0],
        [0.84, 22, 0, 0],
        [1.4, 6, 0, 0],
        [1.8, 2, -14, 0],
        [2.04, -4, -24, 4],
        [2.3, -6, -16, 0],
        [3, 6, 0, 0],
        [4.2, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.7, -14, 0, 0],
        [1.4, -2, 0, 0],
        [2.04, 12, 16, -8],
        [2.7, -2, 6, 0],
        [3.6, 0, 0, 0],
      ],
      md: [
        [0],
        [0.32, -0.18, 1.22, 0.18],
        [0.6, -0.13, 1.2, 0.38],
        [0.82, -0.13, 1.22, 0.55],
        [1.3, -0.17, 1.18, 0.3],
        [2.04, -0.24, 1.14, 0.16],
        [2.9, -0.17, 1.16, 0.3],
        [3.6, -0.18, 1.1, 0.28],
        [4.4],
      ],
      mg: [
        [0],
        [0.32, 0.18, 1.22, 0.18],
        [0.6, 0.13, 1.2, 0.38],
        [0.82, 0.13, 1.22, 0.55],
        [1.3, 0.17, 1.18, 0.3],
        [1.75, 0.2, 1.4, 0.28],
        [2, 0.19, 1.62, 0.27],
        [2.22, 0.16, 1.58, 0.2],
        [2.9, 0.17, 1.18, 0.3],
        [3.6, 0.18, 1.12, 0.28],
        [4.4],
      ],
      vg: [
        [0, 0, 0, 0],
        [0.4, -0.1, 1, 0.3],
        [0.85, -0.1, 1, 0.4],
        [1.3, 0, 0, 0],
        [2, 0, 0, 0],
      ],
      vd: [
        [0, 0, 0, 0],
        [0.4, 0.1, 1, 0.3],
        [0.85, 0.1, 1, 0.4],
        [1.3, 0, 0, 0],
        [2, 0, 0, 0],
      ],
      poing: [
        [0, 0, 0],
        [1.2, 0, 0],
        [1.7, 0.85, 0.85],
        [3.4, 0.7, 0.7],
        [4.4, 0, 0],
      ],
    },
    v: {
      d: 5,
      z: [
        [0, 0],
        [0.6, 0],
        [0.86, -0.2],
        [1.2, -0.38],
        [1.6, -0.3],
        [2.02, -0.06],
        [2.3, -0.04],
        [2.7, -0.16],
        [3.1, -0.24],
        [5, -0.24],
      ],
      pd: [
        [0.66, 0.9, -0.52],
        [1.62, 1.96, 0.22],
        [2.5, 2.8, -0.24],
      ],
      pg: [
        [0.92, 1.2, -0.3],
        [2.95, 3.25, -0.24],
      ],
      td: [
        [0, 0],
        [4, 0],
      ],
      tg: [
        [0, 0],
        [1.6, 0],
        [2, 24],
        [2.6, 0],
        [4, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.9, -0.1, 0, 0],
        [1.3, -0.09, 0, 0],
        [2, -0.08, 0, 0],
        [3, -0.04, 0, 0],
        [3.8, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.6, -4, 0, 0],
        [0.8, -18, 0, 0],
        [1.2, 12, 0, 0],
        [1.66, 0, -36, 0],
        [2.02, 14, 26, 0],
        [2.24, 14, 30, 0],
        [2.9, 6, 0, 0],
        [4.2, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.8, 16, 0, 0],
        [1.2, -10, 0, 0],
        [1.66, 0, 28, 0],
        [2.02, -8, -22, 0],
        [2.9, -4, 0, 0],
        [3.8, 0, 0, 0],
      ],
      md: [
        [0],
        [0.45, -0.24, 1.1, 0.2],
        [0.84, -0.52, 1.22, 0.12],
        [1.25, -0.2, 1.15, 0.28],
        [1.68, -0.52, 1.36, 0.02],
        [2.02, -0.2, 1.5, 0.43],
        [2.2, -0.14, 1.46, 0.42],
        [2.9, -0.17, 1.18, 0.3],
        [3.6, -0.18, 1.12, 0.28],
        [4.4],
      ],
      mg: [
        [0],
        [0.45, 0.24, 1.1, 0.2],
        [0.84, 0.52, 1.18, 0.12],
        [1.25, 0.2, 1.18, 0.28],
        [2.02, 0.24, 1.12, 0.2],
        [2.9, 0.17, 1.2, 0.3],
        [3.6, 0.18, 1.12, 0.28],
        [4.4],
      ],
      poing: [
        [0, 0, 0],
        [1.3, 0, 0],
        [1.7, 0.5, 0.15],
        [2.4, 0.6, 0.3],
        [3.4, 0.6, 0.6],
        [4.4, 0, 0],
      ],
    },
  },
  // Le coup au ventre : le souffle coupé, un genou à terre ; elle se relève en se tenant le côté
  ventre: {
    issue: 'blesse',
    mal: 'cote',
    regle: 0,
    chocs: [[0.62, O.Dmain, O.dos1, 0.15, 'a']],
    a: {
      d: 5.2,
      z: [
        [0, 0],
        [0.32, -0.05],
        [0.62, 0.44],
        [0.86, 0.46],
        [1.3, 0.26],
        [2, -0.12],
        [5.2, -0.12],
      ],
      pg: [
        [0.32, 0.6, 0.6],
        [1.5, 1.8, -0.12],
      ],
      pd: [
        [1.06, 1.36, -0.2],
        [2.3, 2.6, -0.12],
      ],
      td: [
        [0, 0],
        [0.34, 8],
        [0.62, 36],
        [0.95, 26],
        [1.1, 0],
        [4, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.34, -0.12, 0, 0],
        [0.62, -0.14, 0, 0],
        [0.9, -0.1, 0, 0],
        [1.6, -0.05, 0, 0],
        [2.6, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.34, 14, -34, 6],
        [0.62, 17, 28, 0],
        [0.86, 13, 24, 0],
        [1.4, 4, 0, 0],
        [2.4, 4, 0, 0],
        [3.4, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.34, -8, 28, 0],
        [0.62, -10, -24, 0],
        [1.4, 4, 0, 0],
        [2.6, 12, 0, 0],
        [4.6, 8, 0, 0],
        [5.3, 0, 0, 0],
      ],
      md: [
        [0],
        [0.34, -0.34, 0.98, -0.08],
        [0.62, -0.02, 1.12, 0.5],
        [0.8, 0, 1.15, 0.52],
        [1.2, -0.16, 1.16, 0.3],
        [1.9, -0.2, 1.05, 0.26],
        [2.8],
      ],
      mg: [[0], [0.34, 0.16, 1.24, 0.32], [0.62, 0.2, 1.2, 0.2], [1.2, 0.17, 1.18, 0.3], [1.9, 0.2, 1.05, 0.26], [2.8]],
      poing: [
        [0, 0, 0],
        [0.3, 0.8, 1],
        [2, 0.7, 0.9],
        [3, 0, 0],
      ],
    },
    v: {
      d: 5.2,
      z: [
        [0, 0],
        [0.6, 0],
        [0.8, -0.12],
        [1.15, -0.34],
        [1.7, -0.4],
        [5.2, -0.4],
      ],
      pd: [
        [0.68, 0.98, -0.72],
        [4.5, 4.8, -0.4],
      ],
      pg: [
        [1.02, 1.28, -0.16],
        [4.05, 4.35, -0.4],
      ],
      td: [
        [0, 0],
        [1.1, 0],
        [1.6, 62],
        [2.9, 62],
        [3.5, 26],
        [4.4, 14],
        [4.5, 0],
        [5, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.85, -0.1, 0, 0],
        [1.2, -0.17, 0, 0],
        [1.75, -0.45, 0, 0],
        [2.9, -0.45, 0, 0],
        [3.7, -0.12, 0, 0],
        [4.6, -0.01, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.5, -4, 0, 0],
        [0.62, 2, 0, 0],
        [0.86, 50, 0, 0],
        [1.3, 42, 0, 4],
        [1.8, 34, 0, 5],
        [2.3, 40, 0, 5],
        [2.9, 32, 0, 5],
        [3.7, 30, 0, 6],
        [4.8, 13, 0, 7],
        [5.2, 13, 0, 7],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.9, 14, 0, 0],
        [1.8, 16, 0, 0],
        [2.3, 20, 0, 0],
        [3.1, -8, 0, 0],
        [3.8, -4, 0, 0],
        [4.8, 4, 0, 0],
        [5.2, 4, 0, 0],
      ],
      md: [
        [0],
        [0.5, -0.2, 1.05, 0.24],
        [0.66, -0.2, 1.1, 0.3],
        [0.95, -0.09, 1.1, 0.17, 1],
        [5.2, -0.13, 1.1, 0.16, 1],
      ],
      mg: [
        [0],
        [0.5, 0.2, 1.08, 0.26],
        [0.66, 0.24, 1.12, 0.3],
        [0.98, 0.09, 1.06, 0.18, 1],
        [2.9, 0.08, 1.06, 0.18, 1],
        [3.4, 0.2, 0.86, 0.32],
        [4.1, 0.22, 0.9, 0.2],
        [4.9],
      ],
      vd: [
        [0, 0, 0, 0],
        [0.7, 0, 0, 0],
        [0.95, 0.9, 0.05, 0.3],
        [5.2, 0.9, -0.1, 0.25],
      ],
      vg: [
        [0, 0, 0, 0],
        [0.7, 0, 0, 0],
        [0.98, -0.9, 0.1, 0.3],
        [2.9, -0.9, 0.1, 0.3],
        [3.4, 0, 0, 0],
        [5, 0, 0, 0],
      ],
    },
  },
  // Le coup à l'épaule : la victime pivote, manque de tomber, se retient, puis se tient le bras
  epaule: {
    issue: 'blesse',
    mal: 3,
    regle: 0,
    chocs: [[0.62, O.Dmain, O.Gbras, 0.1, 'a']],
    a: {
      d: 4.6,
      z: [
        [0, 0],
        [0.34, -0.06],
        [0.62, 0.42],
        [0.85, 0.48],
        [1.3, 0.3],
        [2, -0.1],
        [4.6, -0.1],
      ],
      pg: [
        [0.32, 0.6, 0.6],
        [1.5, 1.8, -0.1],
      ],
      pd: [
        [1.06, 1.36, -0.18],
        [2.3, 2.6, -0.1],
      ],
      td: [
        [0, 0],
        [0.34, 8],
        [0.62, 34],
        [0.95, 26],
        [1.1, 0],
        [4, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.34, -0.03, 0, 0],
        [0.62, -0.1, 0, 0],
        [0.95, -0.1, 0, 0],
        [1.6, -0.05, 0, 0],
        [2.6, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.34, -10, -36, 0],
        [0.62, 18, 24, 0],
        [0.86, 26, 34, 0],
        [1.4, 6, 6, 0],
        [2.4, 3, 0, 0],
        [3.4, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.34, 6, 30, 0],
        [0.62, -12, -20, 0],
        [0.9, -16, -28, 0],
        [1.6, 0, 0, 0],
        [2.6, 6, 0, 0],
        [4, 6, 0, 0],
        [4.6, 0, 0, 0],
      ],
      md: [
        [0],
        [0.2, -0.4, 1.4, 0.02],
        [0.36, -0.3, 1.72, -0.1],
        [0.62, -0.16, 1.44, 0.52],
        [0.84, 0.1, 1.12, 0.5],
        [1.4, -0.16, 1.12, 0.3],
        [2.1, -0.2, 1.02, 0.24],
        [3],
      ],
      mg: [
        [0],
        [0.34, 0.17, 1.28, 0.34],
        [0.62, 0.24, 1.14, 0.14],
        [1.4, 0.18, 1.14, 0.28],
        [2.1, 0.2, 1.04, 0.24],
        [3],
      ],
      poing: [
        [0, 0, 0],
        [0.3, 0.8, 1],
        [2, 0.7, 0.9],
        [3, 0, 0],
      ],
    },
    v: {
      d: 4.6,
      z: [
        [0, 0],
        [0.6, 0],
        [0.82, -0.18],
        [1.15, -0.46],
        [1.6, -0.66],
        [2.1, -0.62],
        [4.6, -0.62],
      ],
      pg: [
        [0.66, 0.92, -0.66, 0.02],
        [1.5, 1.78, -0.9, 0],
        [2.9, 3.2, -0.62, 0],
      ],
      pd: [
        [1.04, 1.34, -0.72, -0.08],
        [3.4, 3.7, -0.62, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.9, -0.1, 0, 0],
        [1.4, -0.24, 0.03, 0],
        [1.9, -0.16, 0, 0],
        [2.6, -0.12, 0, 0],
        [3.6, -0.02, 0, 0],
      ],
      hanche: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.95, 0, 24, 0],
        [1.5, 0, 14, 0],
        [2.4, 0, 4, 0],
        [3.4, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.6, -4, 0, 0],
        [0.84, 6, 48, 10],
        [1.2, 26, 40, 8],
        [1.7, 32, 16, 4],
        [2.3, 24, 6, 0],
        [3.2, 17, 0, 0],
        [4.6, 12, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.86, 8, 16, -12],
        [1.4, 10, -6, 0],
        [2.2, 10, 0, 0],
        [3, -8, 0, 0],
        [4, 4, 0, 0],
        [4.6, 5, 0, 0],
      ],
      mg: [
        [0],
        [0.45, 0.2, 1.1, 0.24],
        [0.62, 0.24, 1.12, 0.24],
        [0.88, 0.5, 1.02, -0.06],
        [1.3, 0.34, 0.92, 0.22],
        [1.8, -0.06, 1.06, 0.24, 1],
        [4.6, -0.13, 1.16, 0.2, 1],
      ],
      md: [
        [0],
        [0.45, -0.2, 1.12, 0.26],
        [0.9, -0.32, 1.24, 0.34],
        [1.35, -0.02, 1.24, 0.3],
        [1.75, 0.14, 1.12, 0.22, 1],
        [4.6, 0.04, 0.99, 0.24, 1],
      ],
      vd: [
        [0, 0, 0, 0],
        [1.2, 0, 0, 0],
        [1.75, 1, 0.1, 0.1],
        [4.6, 1, -0.05, 0.25],
      ],
      vg: [
        [0, 0, 0, 0],
        [1.2, 0, 0, 0],
        [1.8, -1, 0.1, 0.1],
        [4.6, -1, 0.12, -0.3],
      ],
    },
  },
  // Le jeu dit que la victime s'effondre : les deux genoux, puis le côté. Elle ne se relève pas
  effondre: {
    issue: 'tombe',
    regle: 0,
    chocs: [[0.62, O.Dmain, O.dos1, 0.15, 'a']],
    a: {
      d: 5.6,
      z: [
        [0, 0],
        [0.32, -0.05],
        [0.62, 0.44],
        [0.86, 0.46],
        [1.3, 0.26],
        [2, -0.06],
        [2.7, -0.2],
        [3.3, -0.62],
        [5.6, -0.62],
      ],
      pg: [
        [0.32, 0.6, 0.6],
        [1.5, 1.8, -0.14],
        [2.95, 3.25, -0.62],
      ],
      pd: [
        [1.06, 1.36, -0.2],
        [2.55, 2.9, -0.7],
        [3.7, 4, -0.62],
      ],
      td: [
        [0, 0],
        [0.34, 8],
        [0.62, 36],
        [0.95, 26],
        [1.1, 0],
        [4, 0],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.34, -0.12, 0, 0],
        [0.62, -0.14, 0, 0],
        [0.9, -0.1, 0, 0],
        [1.6, -0.05, 0, 0],
        [3.2, -0.06, 0, 0],
        [4.4, 0, 0, 0],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.34, 14, -34, 6],
        [0.62, 17, 28, 0],
        [0.86, 13, 24, 0],
        [1.4, 4, 0, 0],
        [2.4, 5, 0, 0],
        [3.2, -8, 0, 0],
        [4.6, 0, 0, 0],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.34, -8, 28, 0],
        [0.62, -10, -24, 0],
        [1.4, 4, 0, 0],
        [2.6, 12, 0, 0],
        [3.4, 18, 0, 0],
        [5.6, 16, 0, 0],
      ],
      md: [
        [0],
        [0.34, -0.34, 0.98, -0.08],
        [0.62, -0.02, 1.12, 0.5],
        [0.8, 0, 1.15, 0.52],
        [1.2, -0.16, 1.16, 0.3],
        [2.4, -0.2, 1.05, 0.26],
        [3.1, -0.26, 1.28, 0.3],
        [4, -0.24, 1.12, 0.26],
        [5.2],
      ],
      mg: [
        [0],
        [0.34, 0.16, 1.24, 0.32],
        [0.62, 0.2, 1.2, 0.2],
        [1.2, 0.17, 1.18, 0.3],
        [2.4, 0.2, 1.05, 0.26],
        [3.1, 0.27, 1.26, 0.3],
        [4, 0.24, 1.1, 0.26],
        [5.2],
      ],
      poing: [
        [0, 0, 0],
        [0.3, 0.8, 1],
        [1.6, 0.7, 0.9],
        [2.8, 0, 0],
      ],
    },
    v: {
      d: 5.6,
      z: [
        [0, 0],
        [0.6, 0],
        [0.8, -0.12],
        [1.15, -0.34],
        [1.7, -0.4],
        [5.6, -0.4],
      ],
      pd: [[0.68, 0.98, -0.72]],
      pg: [
        [1.02, 1.28, -0.16],
        [1.8, 2.2, -0.74],
      ],
      td: [
        [0, 0],
        [1.1, 0],
        [1.6, 62],
        [5, 72],
      ],
      tg: [
        [0, 0],
        [1.8, 0],
        [2.2, 62],
        [5, 72],
      ],
      bas: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.85, -0.1, 0, 0],
        [1.2, -0.17, 0, 0],
        [1.75, -0.45, 0, 0],
        [2.8, -0.47, 0, 0.02],
        [3.25, -0.6, -0.14, 0.02],
        [3.5, -0.755, -0.26, 0.02],
        [5.6, -0.76, -0.26, 0.02],
      ],
      hanche: [
        [0, 0, 0, 0],
        [2.75, 0, 0, 0],
        [3.2, 0, 0, 34],
        [3.5, 4, 0, 80],
        [5.6, 4, 0, 80],
      ],
      dos: [
        [0, 0, 0, 0],
        [0.5, -4, 0, 0],
        [0.62, 2, 0, 0],
        [0.86, 50, 0, 0],
        [1.3, 42, 0, 4],
        [1.8, 34, 0, 5],
        [2.4, 16, 0, -4],
        [2.8, 22, 0, 6],
        [3.2, 24, 0, 14],
        [3.54, 22, 0, 12],
        [3.7, 20, 0, 9],
        [5.6, 20, 0, 9],
      ],
      tete: [
        [0, 0, 0, 0],
        [0.6, 0, 0, 0],
        [0.9, 14, 0, 0],
        [1.8, 16, 0, 0],
        [2.4, -14, 0, -10],
        [2.8, 20, 0, 8],
        [3.3, 14, 0, -14],
        [3.54, 10, 0, 6],
        [3.75, 12, 0, 0],
        [5.6, 12, 0, 0],
      ],
      md: [
        [0],
        [0.5, -0.2, 1.05, 0.24],
        [0.66, -0.2, 1.1, 0.3],
        [0.95, -0.09, 1.1, 0.17, 1],
        [2.3, -0.1, 1.08, 0.17, 1],
        [2.9, -0.28, 0.78, 0.2],
        [3.45, -0.6, 0.1, 0.3],
        [5.6, -0.62, 0.06, 0.32],
      ],
      mg: [
        [0],
        [0.5, 0.2, 1.08, 0.26],
        [0.66, 0.24, 1.12, 0.3],
        [0.98, 0.09, 1.06, 0.18, 1],
        [2.3, 0.08, 1.06, 0.18, 1],
        [2.9, 0.22, 0.74, 0.16],
        [3.5, -0.3, 0.2, 0.38],
        [3.7, -0.36, 0.07, 0.42],
        [5.6, -0.36, 0.07, 0.42],
      ],
    },
  },
};
const PAR = (issue) => Object.keys(SCENES).filter((k) => SCENES[k].issue === issue);
// Se tenir le côté : debout et en marchant. Le jeu ne dit pas où est la blessure : une seule posture, retenue
const cote = (marche) =>
  function (b, R, G) {
    const { u, ech: e, poseT: T, poseR } = G,
      o = marche ? 0 : sin(pi * lisse((u - 0.4) / 0.18));
    if (b === O.dos || b === O.dos1) {
      penche(R, 6.5 + o * 4);
      roule(R, 3.5);
    }
    if (b === O.tete) penche(R, 4 + o * 6);
    const p = [-0.13, 0.02, 0.16].map((v) => v * e),
      q = O.dos1,
      M = poseR[q],
      n = hypot(M[2], M[8]) || 1;
    if (b >= O.Dbras && b <= O.Dmain)
      bras(
        b,
        R,
        G,
        'D',
        [
          T[q * 3] + (p[0] * M[8]) / n + (p[2] * M[2]) / n,
          T[q * 3 + 1] + p[1],
          T[q * 3 + 2] - (p[0] * M[2]) / n + (p[2] * M[8]) / n,
        ],
        [-1, -0.6, -0.4],
        [0.9, -0.1, 0.25],
      );
  };
const gestesMal = (w, marche) =>
  w === 'cote'
    ? [
        { nom: 'idle!cote', de: 'idle_neutral_03', fait: cote(false) },
        { nom: marche + '!cote', de: marche, fait: cote(true) },
      ]
    : gestesPlaie(w, marche);
// Le geste d'un citoyen dont on vient de voir la blessure. Rien n'est gardé au-delà de la page ouverte.
export function clipMal(c, clip) {
  const w = c.mal;
  if (!w || (performance.now() > c.malFin && !(c.mal = 0)) || clip.includes('!') || clip.startsWith('agr_'))
    return clip;
  ajouteGestes(c.corpsN, gestesMal(w, c.marche));
  return clip === c.marche ? clip + '!' + w : /^(idle|gestic|work|documents|newspaper)/.test(clip) ? 'idle!' + w : clip;
}

/* ---------- La distance juste : là où la main de l'un arrive exactement sur l'autre, quelles que soient les tailles ---------- */
function pret(c, nom, role) {
  const S = SCENES[nom],
    cle = `agr_${nom}_${role}`,
    g = geste(cle, S[role]);
  S[role].contact = Object.fromEntries(S.chocs.map(([t], i) => [i, t]));
  g.cle = c.corpsN + cle;
  ajouteGestes(c.corpsN, [g]);
  return releves.get(g.cle);
}
const EPAIS = { m: 0, f: 0.012 };
function ecart(nom, a, v, i = SCENES[nom].regle ? 0 : 0) {
  // distance entre les deux places de départ
  const S = SCENES[nom],
    ra = pret(a, nom, 'a'),
    rv = pret(v, nom, 'v'),
    [t, main, os, ep, qui] = S.chocs[i],
    [f, rf, r, rr] = qui === 'v' ? [v, rv, a, ra] : [a, ra, v, rv],
    Sf = S[qui],
    Sr = S[qui === 'v' ? 'a' : 'v'],
    paume = Sf.poing && suit(t, Sf.poing)[1] > 0.5 ? 0.09 : 0.045;
  return (
    (rf[i][main * 3 + 2] + avance(Sf, t) + paume) * f.taille +
    (rr[i][os * 3 + 2] + avance(Sr, t) + ep + EPAIS[r.sexe]) * r.taille
  );
}

/* ---------- Ce qui se dresse autour : une petite grille remplie avec les vrais triangles de la ville, pour choisir où se battre et d'où regarder ---------- */
function releve(scene, sol, X, Z, gens, H = 6.5) {
  const e = 0.13,
    n = Math.ceil((2 * H) / e),
    h = 20,
    g = new Uint8Array(n * n * h),
    x0 = X - H,
    z0 = Z - H,
    M = new THREE.Matrix4(),
    W = new THREE.Matrix4(),
    S = new THREE.Sphere(),
    y0 = sol(X, Z),
    boite = new THREE.Sphere(new THREE.Vector3(X, y0 + 1, Z), H * 1.42),
    t = new Float64Array(9);
  const met = (x, y, z) => {
    const i = floor((x - x0) / e),
      j = floor((z - z0) / e),
      k = floor((y - y0) / e);
    if (i >= 0 && j >= 0 && k >= 0 && i < n && j < n && k < h) g[(j * n + i) * h + k] = 1;
  };
  const maille = (o, m) => {
    const G = o.geometry;
    if (!G.boundingSphere) G.computeBoundingSphere();
    if (!S.copy(G.boundingSphere).applyMatrix4(m).intersectsSphere(boite)) return;
    const p = G.attributes.position,
      I = G.index,
      c = I ? I.count : p.count,
      E = m.elements;
    for (let i = 0; i < c; i += 3) {
      let a = 1e9,
        b = -1e9,
        d = 1e9,
        f = -1e9,
        u = 1e9;
      for (let q = 0; q < 3; q++) {
        const k = I ? I.getX(i + q) : i + q,
          x = p.getX(k),
          y = p.getY(k),
          z = p.getZ(k),
          wx = E[0] * x + E[4] * y + E[8] * z + E[12],
          wz = E[2] * x + E[6] * y + E[10] * z + E[14],
          wy = E[1] * x + E[5] * y + E[9] * z + E[13];
        t[q * 3] = wx;
        t[q * 3 + 1] = wy;
        t[q * 3 + 2] = wz;
        a = min(a, wx);
        b = max(b, wx);
        d = min(d, wz);
        f = max(f, wz);
        u = min(u, wy);
      }
      if (b < x0 || a > x0 + 2 * H || f < z0 || d > z0 + 2 * H || max(t[1], t[4], t[7]) < y0 + 0.2 || u > y0 + h * e)
        continue;
      const l = max(
          hypot(t[0] - t[3], t[1] - t[4], t[2] - t[5]),
          hypot(t[0] - t[6], t[1] - t[7], t[2] - t[8]),
          hypot(t[3] - t[6], t[4] - t[7], t[5] - t[8]),
        ),
        k = min(90, Math.ceil(l / (e * 0.8)) || 1);
      for (let r = 0; r <= k; r++)
        for (let s = 0; s <= k - r; s++) {
          const A = r / k,
            B = s / k,
            C = 1 - A - B;
          met(t[0] * A + t[3] * B + t[6] * C, t[1] * A + t[4] * B + t[7] * C, t[2] * A + t[5] * B + t[8] * C);
        }
    }
  };
  scene.traverseVisible((o) => {
    if (
      !o.isMesh ||
      o.geometry.attributes.jo ||
      !o.geometry.attributes.position ||
      o.geometry.isInstancedBufferGeometry
    )
      return;
    const m = [o.material].flat()[0];
    if (m.isShaderMaterial || m.visible === false || m.depthWrite === false) return;
    if (o.isInstancedMesh)
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M);
        maille(o, W.multiplyMatrices(o.matrixWorld, M));
      }
    else maille(o, o.matrixWorld);
  });
  for (const [x, z] of gens)
    for (let a = 0; a < 6.28; a += 0.4)
      for (let y = 0.3; y < 1.75; y += e) {
        met(x + sin(a) * 0.25, y0 + y, z + cos(a) * 0.25);
        met(x, y0 + y, z);
      }
  const mur = (x, z, r = 0.3) => {
    const q = Math.ceil(r / e),
      i0 = floor((x - x0) / e),
      j0 = floor((z - z0) / e);
    for (let j = -q; j <= q; j++)
      for (let i = -q; i <= q; i++) {
        const a = i0 + i,
          b = j0 + j;
        if (hypot(i, j) * e > r || a < 0 || b < 0 || a >= n || b >= n) continue;
        for (let k = 2; k < 14; k++) if (g[(b * n + a) * h + k]) return true;
      }
    return false;
  };
  const voie = (a, b, r) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      k = Math.ceil(l / 0.12) || 1;
    let m = 0;
    for (let i = 0; i <= k; i++) if (mur(a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k, r)) m++;
    return m / (k + 1);
  };
  const voit = (a, b) => {
    const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      k = Math.ceil(l / 0.08);
    for (let i = 0; i <= k; i++) {
      const x = floor((a[0] + ((b[0] - a[0]) * i) / k - x0) / e),
        y = floor((a[1] + ((b[1] - a[1]) * i) / k - y0) / e),
        z = floor((a[2] + ((b[2] - a[2]) * i) / k - z0) / e);
      if (x >= 0 && y >= 0 && z >= 0 && x < n && y < h && z < n && g[(z * n + x) * h + y]) return false;
    }
    return true;
  };
  return { mur, voie, voit, y0 };
}

/* ---------- La scène ---------- */
export function agression(K) {
  // K : ce que la ville prête (voir scene.js)
  let A = null,
    fige = null;
  const tronc = new THREE.Frustum(),
    M4 = new THREE.Matrix4(),
    S = new THREE.Sphere(new THREE.Vector3(), 1.1),
    dernier = {};
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.id = 'passer';
  bouton.className = 'bouton';
  bouton.textContent = 'Passer';
  bouton.style.cssText =
    'position:fixed;z-index:602;width:auto;height:auto;margin:0;transform:translateX(-50%);display:none';
  bouton.onclick = () => passe();
  document.body.append(bouton);
  const vu = (x, y, z) => {
    S.center.set(x, y + 0.9, z);
    return tronc.intersectsSphere(S) && S.center.distanceTo(K.cam.position) < 60;
  };
  const long = (L) => {
    let l = 0;
    for (let i = 1; i < L.length; i++) l += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
    return l;
  };
  const marche = (c, L, vite = 1.45) => ({ c, L: L.map((p) => [p[0], p[1]]), i: 0, vite: K.allure(c, vite) }),
    reste = (m) => long([[m.c.pos.x, m.c.pos.z], ...m.L.slice(m.i)]);
  const hauteur = (x, z) => (A.haut != null ? A.haut : K.sol(x, z));
  // Un pas : on n'avance que dans le sens où l'on regarde, donc on tourne d'abord sur place ; rend faux une fois arrivé
  function pas(m, dt) {
    const { c } = m;
    let v = 0;
    while (m.i < m.L.length && hypot(m.L[m.i][0] - c.pos.x, m.L[m.i][1] - c.pos.z) < 0.02) m.i++;
    if (m.i >= m.L.length) return false;
    const [x, z] = m.L[m.i],
      dx = x - c.pos.x,
      dz = z - c.pos.z,
      d = hypot(dx, dz);
    c.but = atan2(dx, dz);
    const face = max(0, cos(tourne(c.but - c.cap))) ** 3;
    v = min(d, K.naturelle(c) * m.vite * c.elan * dt * face);
    c.pos.x += (dx / d) * v;
    c.pos.z += (dz / d) * v;
    if (d - v < 0.02) m.i++;
    K.geste(c, c.marche, 'porte');
    return true;
  }
  const debout = (c, but) => {
    if (but != null) c.but = but;
    K.geste(c, 'idle_neutral_01', 'porte');
  };

  /* Où et comment : la place, l'axe, la caméra */
  function choisit(a, v, sort) {
    const J = K.J(),
      ville = J.lieu === 'ville',
      c0 = sort ? sort.seuil : [v.pos.x, v.pos.z],
      C = [[...c0, 0]];
    if (sort) C.splice(0, 1, ...sort.places.map((p, i) => [...p, i * 0.25]));
    else if (ville && A.haut == null) {
      const b = v.act?.k === 'travail' ? K.chezLui(v).bouts[1] : K.chemin({ bouts: [c0] }, { bouts: [c0] })[1];
      if (b) C.push([...b, 0.5]);
      if (b && v.act?.k === 'travail') C.push([(b[0] + c0[0]) / 2, (b[1] + c0[1]) / 2, 0.3]);
    }
    const [mx, mz] = [C.reduce((s, p) => s + p[0], 0) / C.length, C.reduce((s, p) => s + p[1], 0) / C.length],
      gens = K.citoyens
        .filter((c) => c !== a && c !== v && c.t.m.visible && hypot(c.pos.x - mx, c.pos.z - mz) < 8)
        .map((c) => [c.pos.x, c.pos.z]);
    const R = releve(K.scene, A.haut != null ? () => A.haut : K.sol, mx, mz, gens),
      y = R.y0,
      d = A.d,
      f = K.largeur() / innerHeight,
      r = borne(1.75 / (Math.tan((K.cam.fov * D) / 2) * f), 3.5, 7.5);
    let mieux = null;
    for (const [x, z, prix] of C)
      for (let i = 0; i < 16; i++) {
        const th = A.haut != null ? A.axe + (i % 2) * pi : (i * pi) / 8,
          s = sin(th),
          k = cos(th),
          pt = (u) => [x + s * u, z + k * u];
        if (A.haut != null && i > 1) break;
        const m = pt(d * 0.5),
          ar = [a.pos.x - x, a.pos.z - z],
          la = hypot(...ar) || 1,
          tourneA = 1 - (ar[0] * s + ar[1] * k) / la;
        let q =
          prix +
          tourneA * 0.35 +
          R.voie(pt(0.45), pt(d + 0.95), 0.3) * 9 +
          R.voie(pt(0), pt(-0.95), 0.3) * 7 +
          (sort ? 0 : R.voie(c0, [x, z], 0.22) * 4);
        if (mieux && q > mieux.q) continue;
        let cam = null;
        for (const w of [pi / 2, -pi / 2])
          for (const [o, h, pr] of [
            [0, 1.55, 0],
            [0.35, 1.6, 0.08],
            [-0.35, 1.6, 0.12],
            [0.7, 1.8, 0.3],
            [-0.7, 1.8, 0.35],
            [0, 2.5, 0.4],
            [0.4, 3, 0.6],
            [-0.4, 3, 0.6],
            [0, 3.8, 1],
          ]) {
            const az = th + w + o,
              l = sqrt(max(1, r * r - (h - 1) ** 2)),
              p = [m[0] + sin(az) * l, y + h, m[1] + cos(az) * l],
              cache = [-0.9, -0.65, -0.4, -0.2, 0, 0.2, 0.4, 0.65, 0.9].reduce(
                (n, u) => n + !R.voit([m[0] + s * u + sin(az) * 0.45, y + 1.15, m[1] + k * u + cos(az) * 0.45], p),
                0,
              ),
              tour = abs(tourne(az - atan2(K.cam.position.x - m[0], K.cam.position.z - m[1]))) * 0.12,
              Q = pr + cache * 0.45 + tour;
            if (!cam || Q < cam.Q) cam = { Q, p };
          }
        q += cam.Q;
        if (!mieux || q < mieux.q) mieux = { q, x, z, th, cam: cam.p, m, pt };
      }
    return mieux;
  }

  // a : l'agresseur ; v : la victime ; issue : « rien », « blesse » ou « tombe » ; o : { nom : une chorégraphie
  // précise, fin : appelé quand tout est fini }
  function lance(a, v, issue, o = {}) {
    if (A) termine(true);
    const L = PAR(issue);
    if (!L.length || !a || !v || a === v || !K.libre() || !a.vivant) return false;
    const J = K.J(),
      ville = J.lieu === 'ville';
    if (!ville && (J.lieu !== 'dehors' || (!v.t.m.visible && !v.campe))) return false;
    const nom =
        o.nom ||
        (issue === 'rien' &&
          v.metier === 'guardian' &&
          'bousculade') /* son bouclier gênerait une esquive de si près */ ||
        L[(dernier[issue] = ((dernier[issue] ?? floor(Math.random() * L.length)) + 1) % L.length)],
      t0 = performance.now();
    A = {
      a,
      v,
      issue,
      nom,
      S: SCENES[nom],
      o,
      lieu: J.lieu,
      s: 0,
      ph: 'vient',
      t: 0,
      mix: 0,
      avant: K.camAvant(),
      libre: false,
      touche: 0,
    };
    // De garde sur le rempart : tout se passe sur le chemin de ronde
    const g = ville && K.ronde(v);
    if (g) {
      A.haut = g.y;
      A.axe = g.axe;
      A.ronde = g;
    }
    const entree = v.t.m.visible ? null : K.entree(v);
    A.entree = entree;
    v.act ||= null;
    A.d = ecart(nom, a, v);
    const P = (A.P = choisit(a, v, entree));
    A.th = P.th;
    A.va = [P.x, P.z];
    A.org = [v.pos.x, v.pos.z, v.cap];
    A.stop = P.pt(A.d);
    const Q = P.pt(A.d + 1.1),
      de = [a.pos.x, a.pos.z];
    let ch;
    if (g) ch = g.vers(P.x, P.z, sin(P.th) * g.t[0] + cos(P.th) * g.t[1] > 0 ? 1 : -1, A.d);
    else if (!ville) ch = [de, K.libreDehors(...Q), A.stop];
    else {
      const pres = hypot(de[0] - Q[0], de[1] - Q[1]) < 3;
      ch = pres
        ? [de, Q, A.stop]
        : [...K.chemin(a.act?.k === 'travail' ? K.chezLui(a) : { bouts: [de] }, { bouts: [Q] }), A.stop];
    }
    A.ma = marche(a, ch, 1.7);
    if (g) A.ailleurs = ch;
    else if (ville && reste(A.ma) > 6.5) A.saut = 5.6;
    if (entree) {
      v.pos.set(...entree.dedans);
      v.cap = v.but = entree.cap;
      v.elan = 0;
      K.geste(v, 'idle_neutral_01', 'porte');
      A.mv = marche(v, [[entree.dedans[0], entree.dedans[2]], entree.seuil, A.va], 1.2);
      A.org = [entree.dedans[0], entree.dedans[2], entree.cap + pi];
      entree.pose();
    } else A.mv = hypot(v.pos.x - P.x, v.pos.z - P.z) > 0.15 ? marche(v, [A.va], 1.2) : null;
    if (a.act?.lieu) {
      K.lache(a.act.lieu);
    }
    a.act = null;
    K.vole(P.cam, [P.m[0], P.cam && hauteur(...P.m) + 1.02, P.m[1]]);
    A.calcul = performance.now() - t0;
    return true;
  }
  const tient = (c) => !!A && ((c === A.a && !A.aLache) || (c === A.v && !A.vLache)),
    actif = () => !!A;

  /* Une image : tout avance ici, avant que les corps ne soient posés */
  function avanceTout(dt) {
    if (!A) return;
    const { a, v } = A;
    if (K.J().lieu !== A.lieu || !K.libre() || !a.vivant) return termine(true);
    if (fige != null && A.ph === 'duel') {
      A.s = fige;
    }
    A.t += dt;
    tronc.setFromProjectionMatrix(M4.multiplyMatrices(K.cam.projectionMatrix, K.cam.matrixWorldInverse));
    bouton.style.display = A.ph === 'fin' ? 'none' : '';
    if (A.t > (A.pose ||= 0)) {
      A.pose = A.t + 0.5;
      const x = K.milieu(),
        q = document.querySelector('#temps')?.getBoundingClientRect(),
        d = bouton.offsetWidth / 2 + 8;
      bouton.style.left = x + 'px';
      bouton.style.bottom =
        (q?.width && x + d > q.left && x - d < q.right ? innerHeight - q.top + 10 : 18 + (innerWidth < 700 ? 22 : 0)) +
        'px';
    } // au-dessus du panneau de la démo s'il est dessous
    for (const c of [a, v]) c.pasAg = false;
    if (A.ph === 'vient') {
      if (A.t > 15) return termine(true); // l'un des deux n'arrive pas : on rend la ville
      // Trop loin pour tout voir : le trajet n'est montré que sur sa fin. On ne se rapproche que hors de la vue, au
      // départ comme à l'arrivée
      if (A.saut || A.ailleurs) {
        const l = A.saut || 5.5,
          [x, z, i] = depuisFin(A.ma.L, l),
          y = A.haut ?? K.sol(x, z);
        if ((!vu(a.pos.x, a.pos.y, a.pos.z) && !vu(x, y, z)) || A.t > 9) {
          a.pos.set(x, y, z);
          A.ma.i = i;
          a.but = a.cap = atan2(A.ma.L[i][0] - x, A.ma.L[i][1] - z);
          A.saut = A.ailleurs = null;
        } else if (!A.ailleurs && reste(A.ma) < l) A.saut = null;
      }
      const r = A.ailleurs ? 9 : reste(A.ma) / (K.naturelle(a) * A.ma.vite);
      a.pasAg = !A.ailleurs && pas(A.ma, dt);
      if (!a.pasAg) debout(a, A.ailleurs ? null : A.th + pi);
      if (A.mv && (A.part ||= r < reste(A.mv) / (K.naturelle(v) * A.mv.vite) + 0.5)) {
        v.pasAg = pas(A.mv, dt);
        if (!v.pasAg) A.mv = null;
      } else if (!A.mv) debout(v, r < 2.4 ? A.th : null);
      else if (v.clip.startsWith('walk')) debout(v);
      A.entree?.ouvre(A.part ? 1 : 0, dt);
      const droit = abs(tourne(A.th - v.cap)) < 0.12 && abs(tourne(A.th + pi - a.cap)) < 0.12;
      if (!a.pasAg && !A.ailleurs && !A.mv && droit && a.elan < 0.08 && v.elan < 0.08) {
        A.ph = 'duel';
        A.s = 0;
        A.base = [[...A.stop], [v.pos.x, v.pos.z]];
      }
    }
    if (A.ph === 'duel') {
      const Sa = A.S.a,
        Sv = A.S.v;
      if (fige == null) A.s += dt;
      for (const [c, R, [x, z], th] of [
        [a, Sa, A.base[0], A.th + pi],
        [v, Sv, A.base[1], A.th],
      ]) {
        const l = avance(R, A.s) * c.taille;
        c.pos.set(x + sin(th) * l, 0, z + cos(th) * l);
        c.but = c.cap = th;
      }
      A.S.chocs.forEach(([t, , , , qui], i) => {
        if (A.touche <= i && A.s >= t) {
          A.touche = i + 1;
          const c = qui === 'v' ? a : v,
            u = qui === 'v' ? A.th : A.th + pi,
            e = 0.2;
          jette(c.pos.x - sin(c.cap) * -e, hauteur(c.pos.x, c.pos.z) + 1.2, c.pos.z - cos(c.cap) * -e, u, {
            n: 5,
            v: 0.9,
            haut: 0.7,
            large: 1.2,
            e: 0.008,
            couleurs: SABLE,
          });
        }
      });
      for (const [k, c, R] of [
        ['pa', a, Sa],
        ['pv', v, Sv],
      ])
        for (const [, fin, , x = 0] of [...(R.pg || []), ...(R.pd || [])])
          if (A.s >= fin && !(A[k] ||= new Set()).has(fin)) {
            A[k].add(fin);
            const s = sin(c.cap),
              q = cos(c.cap);
            jette(c.pos.x + x * q, hauteur(c.pos.x, c.pos.z) + 0.03, c.pos.z - x * s, c.cap + pi, {
              n: 4,
              v: 0.7,
              haut: 0.8,
              large: 1.4,
              e: 0.011,
              couleurs: SABLE,
            });
          }
      if (A.issue === 'tombe' && A.s > 3.5 && !A.chute) {
        A.chute = true;
        K.nuage(v.pos.x, v.pos.z, 0.7, 9, hauteur(v.pos.x, v.pos.z) - 0.1);
      }
      if (A.s >= min(Sa.d, Sv.d) - 0.04 && fige == null) termine(false);
    }
    if (A?.ph === 'fin') {
      if (A.mv && !(v.pasAg = pas(A.mv, dt))) A.mv = null;
      if (!A.mv && !A.vLache) {
        if (A.issue === 'tombe') disparait(dt);
        else {
          debout(v, A.org[2]);
          A.entree?.ouvre(0, dt);
          if (!A.entree || A.entree.fermee()) lacheV();
        }
      }
      if (A.ma && !(a.pasAg = pas(A.ma, dt))) A.ma = null;
      if (!A.aLache) {
        if (A.haut != null) {
          if (!vu(a.pos.x, a.pos.y, a.pos.z)) A.aLache = true;
        } else if (!A.ma) {
          A.aLache = true;
          a.but = null;
        }
        if (!A.aLache && !A.ma) debout(a);
      }
      if (A.aLache && A.vLache) {
        const fin = A.o.fin;
        A.entree?.ote();
        A = null;
        bouton.style.display = 'none';
        fin?.();
      }
    }
    if (A)
      for (const c of [a, v])
        if (tient(c)) {
          if (A.ph !== 'duel') c.cap += tourne((c.but ?? c.cap) - c.cap) * min(1, dt * 6);
          c.pos.y = hauteur(c.pos.x, c.pos.z) - ((c === v && A.fond) || 0);
        }
  }
  function depuisFin(L, l) {
    for (let i = L.length - 1; i > 0; i--) {
      const d = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
      if (d >= l) {
        const k = l / d;
        return [L[i][0] + (L[i - 1][0] - L[i][0]) * k, L[i][1] + (L[i - 1][1] - L[i][1]) * k, i];
      }
      l -= d;
    }
    return [...L[0].slice(0, 2), 1];
  }
  // La victime tombée : elle reste un moment, puis la poussière la prend. Rien d'autre que ce que dit le jeu
  function disparait(dt) {
    const v = A.v;
    A.reste = (A.reste ?? (A.presse ? 0.1 : 1.6)) - dt;
    if (A.reste > 0) return;
    if (!A.fond) {
      A.fond = 0.001;
      K.nuage(v.pos.x, v.pos.z, 0.8, 26, hauteur(v.pos.x, v.pos.z) - 0.1);
    }
    A.fond += dt * 0.45;
    if (A.fond > 0.7) {
      v.t.m.visible = false;
      lacheV();
      K.meurt?.(v);
    }
  }
  function lacheV() {
    const { v } = A;
    A.vLache = true;
    if (A.entree) {
      v.act = null;
      v.elan = 0;
    }
    if (A.issue !== 'tombe') v.but = A.org[2];
  }
  // Fin de la bagarre, jouée ou passée : même résultat, chacun repart d'où il est
  function termine(presse, garde) {
    if (!A || A.ph === 'fin') return;
    const { a, v } = A,
      avantDuel = A.ph === 'vient';
    A.ph = 'fin';
    A.presse = presse;
    A.ma = A.mv = null;
    if (A.issue === 'blesse') {
      v.mal = A.S.mal;
      v.malFin = v.agresse === K.J().jour ? Infinity : performance.now() + K.memoire * 1000;
      v.malJour = K.J().jour;
    }
    const revient = [[A.org[0], A.org[1]]];
    if (A.issue !== 'tombe') {
      debout(v);
      if (A.entree) A.mv = avantDuel && !A.part ? null : marche(v, [A.entree.seuil, ...revient], 1);
      else if (hypot(v.pos.x - A.org[0], v.pos.z - A.org[1]) > 0.04) A.mv = marche(v, revient, 1);
    }
    debout(a);
    if (A.haut != null) {
      if (A.ailleurs) A.aLache = true;
      else A.ma = marche(a, A.ronde.loin(a.pos.x, a.pos.z, A.P.pt(1)), 1.4);
    } else if (A.lieu === 'ville') {
      A.aLache = true;
      a.but = null;
      a.act = K.rentre(a);
    } else {
      const [x, z] = K.placeMoi();
      A.ma = marche(a, [[x, z]], 1.3);
    }
    if (!garde && !A.libre) K.camApres(A.avant, A.lieu);
    bouton.style.display = 'none';
  }
  const passe = () => {
    if (!A || A.ph === 'fin') return false;
    termine(true);
    return true;
  };
  // Le corps d'un des deux, dans la boucle des citoyens : rend l'allure de ses pas, 0 s'il ne marche pas
  function joue(c, t) {
    if (A.ph === 'duel') {
      K.geste(c, `agr_${A.nom}_${c === A.a ? 'a' : 'v'}`, 'porte', t - A.s);
      c.deb = t - A.s;
    } else if (A.ph === 'fin' && c === A.v && A.issue === 'tombe') {
      K.geste(c, `agr_${A.nom}_v`, 'porte', t - 99);
    }
    return c.pasAg ? (c === A.a ? A.ma : A.mv)?.vite || 1 : 0;
  }
  // Écart, en mètres, entre la main et sa cible à l'instant du choc : pour les essais
  function juge(nom, a, v) {
    const S = SCENES[nom],
      d = ecart(nom, a, v);
    return S.chocs.map(([t, main, os, ep, qui], i) => {
      const [f, r] = qui === 'v' ? [v, a] : [a, v],
        pf = releves.get(f.corpsN + `agr_${nom}_${qui}`)[i],
        pr = releves.get(r.corpsN + `agr_${nom}_${qui === 'v' ? 'a' : 'v'}`)[i],
        Sf = S[qui],
        Sr = S[qui === 'v' ? 'a' : 'v'],
        paume = Sf.poing && suit(t, Sf.poing)[1] > 0.5 ? 0.09 : 0.045;
      const P = (T, b, S0, k, m, e = 0) => {
          const z = (T[b * 3 + 2] + avance(S0, t) + e) * k;
          return [T[b * 3] * k * (m ? -1 : 1), T[b * 3 + 1] * k, m ? d - z : z];
        },
        M = P(pf, main, Sf, f.taille, true, paume),
        U = P(pr, os, Sr, r.taille),
        W = P(pr, os + 1, Sr, r.taille),
        u = W.map((x, i) => x - U[i]),
        g = borne(u.reduce((n, x, i) => n + x * (M[i] - U[i]), 0) / u.reduce((n, x) => n + x * x, 0), 0, 1),
        vec = M.map((x, i) => +(x - U[i] - u[i] * g).toFixed(3));
      return {
        vec,
        g: +g.toFixed(2),
        d: +d.toFixed(3),
        jeu: +(
          d -
          (pf[main * 3 + 2] + avance(Sf, t) + paume) * f.taille -
          (pr[os * 3 + 2] + avance(Sr, t) + ep) * r.taille
        ).toFixed(3),
        dx: +(pf[main * 3] * f.taille + pr[os * 3] * r.taille).toFixed(3),
        dy: +(pf[main * 3 + 1] * f.taille - pr[os * 3 + 1] * r.taille).toFixed(3),
      };
    });
  }
  return {
    lance,
    avance: avanceTout,
    tient,
    joue,
    passe,
    actif,
    cede: () => {
      if (A && A.ph !== 'fin') termine(true, true);
    },
    touche: () => {
      if (A) A.libre = true;
    },
    essai: {
      SCENES,
      juge,
      etat: () => A,
      fige: (s) => {
        fige = s;
      },
    },
  };
}

/* ---------- La démo suit la règle du jeu : refus d'abord, sans rien dépenser ; sinon 5 PA et une chance sur deux de blesser ---------- */
export function regleAgression(M, c) {
  // rend { refus } ou { issue, dit, note }
  const { J } = M,
    moi = M.moi(),
    e = c.sexe === 'f' ? 'e' : '';
  if (moi.banni && !c.dehors)
    return {
      refus: `Impossible de faire cela alors que vous avez été banni${moi.sexe === 'f' ? 'e' : ''} de la communauté !`,
    };
  if (J.blesse)
    return {
      refus:
        'Au moment de passer à l’action, votre blessure vous arrache un hurlement et vous arrête net. Soignez-vous avant de pouvoir faire ça…',
    };
  if (J.pa < 5) return { refus: 'Vous n’avez pas assez de PA.' };
  if (c.blesse || c.agresse === J.jour)
    return { refus: 'Vous ne pouvez pas sérieusement vouloir agresser une personne déjà blessée… n’est-ce pas ?' };
  J.pa -= 5;
  const touche = Math.random() < 0.5; // vrai hasard : celui de la démo repart de la même graine à chaque visite
  if (touche) c.agresse = J.jour; // sa posture ne change qu'au coup reçu (v.mal)
  return touche
    ? {
        issue: 'blesse',
        dit: `Vous avez violemment attaqué ${c.nom} ! La bagarre a rapidement dégénéré et vous avez fini par blesser gravement ce citoyen !`,
        note: `Vous avez violemment agressé ${c.nom} et l’avez blessé${e} !`,
      }
    : {
        issue: 'rien',
        dit: `De toutes vos forces, vous attaquez ${c.nom} ! Vous échangez des coups pendant un certain temps, jusqu’à ce que vous vous sépariez enfin, en grande partie indemnes.`,
        note: `Vous avez violemment agressé ${c.nom} !`,
      };
}
