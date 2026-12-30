// Gestes fabriqués sur les clips existants : le corps relâché d'un mort, et la posture de chaque blessure.
// Repère du corps : x vers sa gauche, y en haut, z devant. Chaque « fait » reçoit l'os b, sa rotation R (3 × 3, à
// modifier) et G { u : avancée 0-1, s : secondes, tour, ech, poseR, poseT, LT }.
const { PI: pi, sin, cos, min, max, hypot, acos, atan2 } = Math,
  D = pi / 180;
export const O = {
  bassin: 0,
  dos: 1,
  dos1: 2,
  dos2: 3,
  cou: 4,
  tete: 5,
  Gbras: 7,
  Gavant: 8,
  Gmain: 9,
  Dbras: 21,
  Davant: 22,
  Dmain: 23,
  Gcuisse: 34,
  Gmollet: 35,
  Gpied: 36,
  Dcuisse: 38,
  Dmollet: 39,
  Dpied: 40,
};
const M = new Float64Array(9);
export const axe = (R, x, y, z, a) => {
  // R tournée de a autour de l'axe (x, y, z) du corps
  const c = cos(a),
    s = sin(a),
    t = 1 - c;
  M[0] = t * x * x + c;
  M[1] = t * x * y - s * z;
  M[2] = t * x * z + s * y;
  M[3] = t * x * y + s * z;
  M[4] = t * y * y + c;
  M[5] = t * y * z - s * x;
  M[6] = t * x * z - s * y;
  M[7] = t * y * z + s * x;
  M[8] = t * z * z + c;
  for (let k = 0; k < 3; k++) {
    const a0 = R[k],
      a1 = R[3 + k],
      a2 = R[6 + k];
    for (let r = 0; r < 3; r++) R[r * 3 + k] = M[r * 3] * a0 + M[r * 3 + 1] * a1 + M[r * 3 + 2] * a2;
  }
};
export const penche = (R, d) => axe(R, 1, 0, 0, d * D),
  roule = (R, d) => axe(R, 0, 0, 1, d * D),
  pivote = (R, d) => axe(R, 0, 1, 0, d * D); // en avant, vers sa droite, vers sa gauche
const dirDe = (R, l) => {
  const x = R[0] * l[0] + R[1] * l[1] + R[2] * l[2],
    y = R[3] * l[0] + R[4] * l[1] + R[5] * l[2],
    z = R[6] * l[0] + R[7] * l[1] + R[8] * l[2],
    n = hypot(x, y, z) || 1;
  return [x / n, y / n, z / n];
};
export function vers(R, l, d) {
  // tourne l'os au plus court pour qu'il pointe vers d
  const a = dirDe(R, l),
    n = hypot(...d) || 1,
    b = d.map((v) => v / n),
    x = a[1] * b[2] - a[2] * b[1],
    y = a[2] * b[0] - a[0] * b[2],
    z = a[0] * b[1] - a[1] * b[0],
    s = hypot(x, y, z);
  if (s > 1e-6) axe(R, x / s, y / s, z / s, atan2(s, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
}
// Bras droit ou gauche dont le poignet va en p ; coude du côté de h ; doigts vers m
export function bras(b, R, G, c, p, h, m) {
  const g = c === 'G',
    B = g ? O.Gbras : O.Dbras,
    A = B + 1,
    H = B + 2;
  if (b !== B && b !== A && b !== H) return;
  const { poseT: T, LT } = G,
    e = [0, 1, 2].map((k) => T[b * 3 + k]),
    v = p.map((q, k) => q - e[k]);
  if (b === A) return vers(R, LT[H], v);
  if (b === H) return m && vers(R, LT[H + 5], m);
  const l1 = hypot(...LT[A]),
    l2 = hypot(...LT[H]),
    d = min(hypot(...v), (l1 + l2) * 0.985),
    n = v.map((q) => q / (hypot(...v) || 1)),
    a = acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))),
    k = h[0] * n[0] + h[1] * n[1] + h[2] * n[2],
    q = h.map((w, i) => w - k * n[i]),
    Q = hypot(...q) || 1;
  vers(
    R,
    LT[A],
    n.map((w, i) => w * cos(a) + (q[i] / Q) * sin(a)),
  );
}
const lisse = (x) => {
  const k = max(0, min(1, x));
  return k * k * (3 - 2 * k);
};
const tangue = (R, l) => {
  const d = dirDe(R, l);
  return atan2(d[2], -d[1]) / D;
}; // angle d'une jambe, positif vers l'avant

/* ---------- Un corps à terre : bras écartés, un genou plié, la tête de côté ---------- */
export const MORT = {
  nom: 'mort',
  de: 'repos0',
  n: 1,
  image: 0,
  sol: false,
  fait(b, R, G) {
    const l = G.LT[b + 1];
    if (b === O.dos1) roule(R, 5);
    if (b === O.tete) {
      pivote(R, 38);
      penche(R, -8);
    }
    if (b === O.Gbras) vers(R, l, [0.85, -0.55, -0.12]);
    if (b === O.Gavant) vers(R, l, [0.45, -0.9, -0.02]);
    if (b === O.Dbras) vers(R, l, [-0.95, 0.12, -0.12]);
    if (b === O.Davant) vers(R, l, [-0.5, 0.85, 0.02]);
    if (b === O.Gcuisse) vers(R, l, [0.2, -0.95, 0.02]);
    if (b === O.Gmollet) vers(R, l, [0.12, -1, 0.0]);
    if (b === O.Dcuisse) vers(R, l, [-0.42, -0.85, 0.2]);
    if (b === O.Dmollet) vers(R, l, [0.25, -0.95, -0.22]);
  },
};

/* ---------- Les six blessures du jeu : status_wound1 à 6 ---------- */
export const PLAIES = ['', 'Tête', 'Main', 'Bras', 'Jambe', 'Œil', 'Pied'];
const elance = (u) => sin(pi * lisse((u - 0.42) / 0.16)); // un élancement par boucle
function plaie(w, marche) {
  return (b, R, G) => {
    const { u, ech: e, poseT: T, poseR, LT } = G,
      o = marche ? 0 : elance(u),
      souffle = sin(u * 2 * pi * (marche ? 1 : 3)),
      J = w === 4 || w === 6,
      tete = (x, y, z) => {
        const H = poseR[O.tete],
          Z = G.RR[O.tete],
          v = [0, 1, 2].map((j) => Z[j] * x + Z[3 + j] * y + Z[6 + j] * z);
        return [0, 1, 2].map(
          (k) => T[O.tete * 3 + k] + (H[k * 3] * v[0] + H[k * 3 + 1] * v[1] + H[k * 3 + 2] * v[2]) * e,
        );
      };
    const pli = (J ? 8 : w === 1 || w === 5 ? 7 : 11) + o * 13 + souffle * 0.8;
    if (b === O.dos || b === O.dos1) penche(R, pli / 2);
    if (b === O.tete) penche(R, (w === 1 ? 14 : w === 5 ? 10 : 5) + o * 9);
    if (w === 1) {
      if (marche && b === O.dos) roule(R, 5 * sin((u - G.tour) * 2 * pi + 0.6));
      if (b === O.cou) roule(R, 9);
      bras(b, R, G, 'D', tete(-0.15, 0.015, 0.06), [-1, -0.35, 0.35], [0.35, 0.9, 0.1]);
    }
    if (w === 5) {
      if (b === O.cou) pivote(R, -8);
      bras(b, R, G, 'G', tete(0.09, -0.018, 0.155), [0.8, -0.7, 0.4], [-0.5, 0.84, -0.12]);
    }
    if (w === 2) {
      bras(b, R, G, 'G', [0.04 * e, (1.1 + 0.02 * o) * e, 0.31 * e], [1, -0.55, -0.2], [-1, 0.15, 0.05]);
      bras(b, R, G, 'D', [-0.1 * e, (1.13 + 0.02 * o) * e, 0.27 * e], [-1, -0.6, -0.2], [0.55, 0.8, 0.2]);
    }
    if (w === 3) {
      bras(b, R, G, 'G', [-0.13 * e, (1.17 + 0.015 * o) * e, 0.23 * e], [0.7, -0.8, 0.5], [-1, 0.12, -0.45]);
      bras(b, R, G, 'D', [0.02 * e, 0.98 * e, 0.25 * e], [-0.8, -1, -0.25], [1, -0.05, 0.25]);
    }
    if (w === 4) bras(b, R, G, 'D', [-0.17 * e, 0.72 * e, 0.2 * e], [-1, 0.1, -0.6], [0.15, -1, 0.15]);
    if (w === 6 && !marche) {
      if (b === O.Gbras) roule(R, 9);
      if (b === O.Dbras) roule(R, -14);
    }
    if (!J) return;
    const porte = max(0, sin((((u - G.tour + 1) % 1) / 0.6) * pi)) * +((u - G.tour + 1) % 1 < 0.6); // le temps d'appui sur la jambe droite
    if (marche) {
      if (b === O.dos) {
        roule(R, (w === 4 ? 11 : 8) * porte - 2);
        penche(R, 5 * porte);
      }
      if (b === O.tete) penche(R, 5 * porte);
      if (b === O.Dcuisse) {
        G.dc = tangue(R, LT[39]);
        penche(R, G.dc * 0.5 - 4);
        G.dn = tangue(R, LT[39]);
      }
      if (b === O.Dmollet) {
        const m = tangue(R, LT[40]),
          but = G.dn + (m - G.dn) * (w === 4 ? 0.3 : 0.62);
        penche(R, m - but);
      }
      if (b === O.Dpied && w === 6) penche(R, -14 * porte);
      if (b === O.Dbras && w === 6) roule(R, -12);
      if (b === O.Gbras) roule(R, 8 * (1 - porte));
    } else {
      if (b === O.dos) roule(R, w === 4 ? -10 : -7);
      if (b === O.cou) roule(R, 6);
      if (b === O.Dcuisse) {
        penche(R, w === 4 ? -20 : -27 - 3 * o);
        roule(R, -4);
      }
      if (b === O.Dmollet) penche(R, w === 4 ? 33 : 52 + 5 * o);
      if (b === O.Dpied) penche(R, w === 4 ? 4 : 4 + 6 * o);
      if (b === O.Gcuisse) penche(R, -5);
      if (b === O.Gmollet) penche(R, 9);
      if (b === O.Gpied) penche(R, -4);
    }
  };
}
export const gestesPlaie = (w, marche) => [
  { nom: 'idle!' + w, de: 'idle_neutral_03', fait: plaie(w, false) },
  { nom: marche + '!' + w, de: marche, v: w === 4 || w === 6 ? 0.62 : 0.9, fait: plaie(w, true) },
];

/* ---------- La terreur : accroupi, rentré dans les épaules, les mains sur la tête, et ça tremble ---------- */
export const EFFROI = {
  nom: 'effroi',
  de: 'crouch_idle',
  ips: 20,
  n: 160,
  fait(b, R, G) {
    const { s, ech: e, poseT: T } = G,
      fort = 0.55 + 0.45 * sin((s / 8) * 2 * pi * 2),
      f = (k) => sin(s * k * 2 * pi) * fort,
      tete = (x, y, z) => [x, y, z].map((v, k) => T[O.tete * 3 + k] + v * e);
    if (b === O.dos || b === O.dos1) {
      penche(R, 9 + f(5.5) * 0.8);
      roule(R, f(4.75) * 0.7);
    }
    if (b === O.cou) penche(R, 12);
    if (b === O.tete) {
      penche(R, 10 + f(6.25) * 1.2);
      pivote(R, f(5) * 1.4);
    }
    bras(b, R, G, 'D', tete(-0.13 + f(7) * 0.004, 0.13, -0.01), [-1, -0.35, 0.5], [0.75, 0.45, -0.5]);
    bras(b, R, G, 'G', tete(0.13, 0.12 + f(6.5) * 0.004, -0.02), [1, -0.35, 0.5], [-0.75, 0.45, -0.5]);
  },
};
