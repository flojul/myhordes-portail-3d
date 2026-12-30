// Les veilleurs, la nuit, sur le chemin de ronde : chacun tient sa lance, guette, se réchauffe, tape du pied, se
// penche au-dessus du mur, parle au voisin, fait quelques pas.
// Les gestes sont fabriqués sur la pose « lance en main » : la main gauche et les deux pieds restent où ils sont
// pendant que le reste du corps bouge. Une seule fois par corps, un geste par image.
import * as THREE from 'three';
import { alea } from './monde.js';
import { calme, pieces } from './base.js';
import { corps, ajouteGestes } from './gens.js';
import { O, penche, roule, pivote } from './postures.js';
import { melange } from './allure.js';
const { PI: pi, sin, cos, min, max, hypot, acos, atan2, abs } = Math,
  lisse = (x) => {
    const k = max(0, min(1, x));
    return k * k * (3 - 2 * k);
  },
  borne = (v, a, b) => max(a, min(b, v)),
  tourne = (d) => atan2(sin(d), cos(d));

/* ---------- Gestes ---------- */
const dirDe = (R, l) => {
  const d = [0, 3, 6].map((r) => R[r] * l[0] + R[r + 1] * l[1] + R[r + 2] * l[2]),
    n = hypot(...d) || 1;
  return d.map((v) => v / n);
};
function vers(R, l, d) {
  // tourne l'os au plus court pour qu'il pointe vers d
  const a = dirDe(R, l),
    n = hypot(...d) || 1,
    b = d.map((v) => v / n),
    x = a[1] * b[2] - a[2] * b[1],
    y = a[2] * b[0] - a[0] * b[2],
    z = a[0] * b[1] - a[1] * b[0],
    s = hypot(x, y, z);
  if (s < 1e-6) return;
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    t = (1 - c) / (s * s),
    M = [
      t * x * x + c,
      t * x * y - z,
      t * x * z + y,
      t * x * y + z,
      t * y * y + c,
      t * y * z - x,
      t * x * z - y,
      t * y * z + x,
      t * z * z + c,
    ];
  for (let k = 0; k < 3; k++) {
    const p = R[k],
      q = R[3 + k],
      r = R[6 + k];
    for (let i = 0; i < 3; i++) R[i * 3 + k] = M[i * 3] * p + M[i * 3 + 1] * q + M[i * 3 + 2] * r;
  }
}
// Bras ou jambe dont le bout va en p, pli du côté de h ; k : part du mouvement (0, la pose du clip ; 1, la cible)
function membre(b, R, G, B, p, h, k = 1) {
  if (k <= 0 || (b !== B && b !== B + 1)) return;
  const { poseT: T, LT } = G,
    e = [T[b * 3], T[b * 3 + 1], T[b * 3 + 2]],
    v = p.map((q, i) => q - e[i]),
    av = k < 1 ? Float64Array.from(R) : null;
  if (b === B + 1) vers(R, LT[B + 2], v);
  else {
    const l1 = hypot(...LT[B + 1]),
      l2 = hypot(...LT[B + 2]),
      d = min(hypot(...v), (l1 + l2) * 0.995),
      n = v.map((q) => q / (hypot(...v) || 1)),
      a = acos(borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)),
      m = h[0] * n[0] + h[1] * n[1] + h[2] * n[2],
      q = h.map((w, i) => w - m * n[i]),
      Q = hypot(...q) || 1;
    vers(
      R,
      LT[B + 1],
      n.map((w, i) => w * cos(a) + (q[i] / Q) * sin(a)),
    );
  }
  if (av) fond(R, av, k);
}
// Mélange deux orientations proches, puis redresse les axes
function fond(R, av, k) {
  const c = [0, 1, 2].map((j) => [0, 1, 2].map((i) => av[i * 3 + j] + (R[i * 3 + j] - av[i * 3 + j]) * k)),
    un = (v) => {
      const n = hypot(...v) || 1;
      return v.map((x) => x / n);
    },
    x = un(c[0]),
    s = c[1][0] * x[0] + c[1][1] * x[1] + c[1][2] * x[2],
    y = un(c[1].map((v, i) => v - s * x[i])),
    z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  for (let i = 0; i < 3; i++) {
    R[i * 3] = x[i];
    R[i * 3 + 1] = y[i];
    R[i * 3 + 2] = z[i];
  }
}
const TENU = [O.Gmain, O.Gpied, O.Dpied],
  DE = 'umbrella_idle_01',
  IPS = 10;
function gestesGarde() {
  const ref = [],
    a = (G) => ref[Math.round(G.s * IPS) % ref.length];
  // Lance et pieds fixes ; pas : [pied gauche, pied droit] levés, en mètres
  const ancre = (b, R, G, pas = [0, 0], m = [0, 0, 0], h = [0.8, -0.7, -0.35]) => {
    const r = a(G),
      e = G.ech;
    membre(
      b,
      R,
      G,
      O.Gbras,
      r[O.Gmain].p.map((v, i) => v + m[i] * e),
      h,
    );
    for (const [i, B, H] of [
      [0, O.Gcuisse, O.Gpied],
      [1, O.Dcuisse, O.Dpied],
    ]) {
      const p = r[H].p,
        l = pas[i];
      membre(b, R, G, B, [p[0], p[1] + l * e, p[2] + l * 0.35 * e], [i ? -0.12 : 0.12, 0, 1]);
      if (b === H) {
        R.set(r[H].R);
        if (l) penche(R, l * 130);
      }
    }
    if (b === O.Gmain) R.set(r[O.Gmain].R);
  };
  const bassin = (b, G, x, y = 0, z = 0) => {
    if (b === 0) {
      G.poseT[0] += x * G.ech;
      G.poseT[1] += y * G.ech;
      G.poseT[2] += z * G.ech;
    }
  };
  const regarde = (b, R, d, bas = 0) => {
    if (b === O.dos1) pivote(R, d * 0.1);
    if (b === O.dos2) pivote(R, d * 0.12);
    if (b === O.cou) {
      pivote(R, d * 0.3);
      penche(R, bas * 0.4);
    }
    if (b === O.tete) {
      pivote(R, d * 0.48);
      penche(R, bas * 0.6);
    }
  };
  const tete = (G, x, y, z) => {
    const H = G.poseR[O.tete],
      Z = G.RR[O.tete],
      v = [0, 1, 2].map((j) => Z[j] * x + Z[3 + j] * y + Z[6 + j] * z);
    return [0, 1, 2].map(
      (k) => G.poseT[O.tete * 3 + k] + (H[k * 3] * v[0] + H[k * 3 + 1] * v[1] + H[k * 3 + 2] * v[2]) * G.ech,
    );
  };
  const droit = (b, R, G, p, h, k, m) => {
      membre(b, R, G, O.Dbras, p, h, k);
      if (b === O.Dmain && m && k > 0) {
        const av = Float64Array.from(R);
        vers(R, G.LT[O.Dmain + 5], m);
        if (k < 1) fond(R, av, k);
      }
    },
    env = (s, d, m = 0.9, f = 0.9) => lisse(s / m) * lisse((d - s) / f);
  const un = (nom, d, fait) => ({
      nom,
      de: DE,
      n: Math.round(d * IPS),
      ips: IPS,
      sol: false,
      fait: (b, R, G) => fait(b, R, G, G.s),
    }),
    boucle = (nom, fait) => ({ nom, de: DE, sol: false, fait: (b, R, G) => fait(b, R, G, G.u * 2 * pi) });
  const cause = (c) =>
    un('v_dit' + c, 7.6, (b, R, G, s) => {
      const k = env(s, 7.6),
        e = G.ech,
        g = lisse((s - 0.7) / 0.7) * lisse((6.4 - s) / 0.8),
        w = s * 3.1;
      bassin(b, G, 0.015 * c * k);
      regarde(b, R, (62 + 5 * sin(s * 1.7)) * c * k, (3 * sin(s * 2.6) + 2) * k);
      ancre(b, R, G);
      droit(
        b,
        R,
        G,
        [(-0.27 + 0.05 * sin(w)) * e, (1.1 + 0.06 * sin(w * 1.3 + 1)) * e, (0.25 + 0.05 * sin(w * 0.8)) * e],
        [-0.8, -1, -0.35],
        g,
        [0.25 + 0.3 * sin(w), 0.1 + 0.35 * sin(w * 1.3), 1],
      );
    });
  const ecoute = (c) =>
    un('v_ecoute' + c, 7.6, (b, R, G, s) => {
      const k = env(s, 7.6),
        oui = max(0, sin((s - 2.2) * 5)) * +((s > 2.2 && s < 4.1) || (s > 5.3 && s < 6.6));
      bassin(b, G, -0.02 * c * k, -0.004 * k);
      regarde(b, R, 56 * c * k, (9 * oui + 2) * k);
      ancre(b, R, G);
    });
  return [
    {
      nom: 'v_repos',
      de: DE,
      sol: false,
      fait(b, R, G) {
        if (TENU.includes(b))
          (ref[Math.round(G.s * IPS)] ||= {})[b] = {
            R: Float64Array.from(R),
            p: [0, 1, 2].map((k) => G.poseT[b * 3 + k]),
          };
      },
    },
    boucle('v_guet', (b, R, G, w) => {
      bassin(b, G, 0.022 * sin(w), -0.003);
      regarde(b, R, 36 * sin(w) + 9 * sin(2 * w + 1), 3 * sin(w + 2));
      ancre(b, R, G);
    }),
    // Tout le poids sur la jambe gauche, la main droite sur la hanche
    boucle('v_appui', (b, R, G, w) => {
      bassin(b, G, 0.042 + 0.006 * sin(w), -0.012);
      if (b === 0) roule(R, -4.5);
      if (b === O.dos) roule(R, 3);
      if (b === O.dos2) roule(R, 2.5);
      regarde(b, R, -14 + 26 * sin(w + 1.2), 2);
      ancre(b, R, G);
      const e = G.ech,
        T = G.poseT;
      droit(b, R, G, [T[0] - 0.185 * e, T[1] + 0.075 * e, T[2] - 0.01 * e], [-1, -0.1, -0.55], 1, [0.6, -0.75, 0.35]);
    }),
    // Souffle deux fois dans sa main, puis la glisse sous son bras
    un('v_mains', 7, (b, R, G, s) => {
      const e = G.ech,
        k = env(s, 7),
        g = lisse((s - 0.2) / 0.9) * lisse((6.7 - s) / 0.9),
        souffle = max(0, sin((s - 1.1) * 2.4)) * +(s > 1.1 && s < 3.7),
        sous = lisse((s - 3.9) / 0.8),
        fr = 0.006 * sin(s * 21) * k;
      bassin(b, G, fr * 0.4, -0.014 * k);
      if (b === O.dos || b === O.dos1) penche(R, 5 * k + 1.5 * souffle);
      if (b === O.dos2) pivote(R, 5 * sous * k);
      regarde(b, R, 6 * sous * k, (10 + 7 * souffle) * k * (1 - 0.7 * sous));
      ancre(b, R, G);
      const m = tete(G, -0.03, -0.085, 0.165),
        q = [0.1 * e, 1.2 * e, 0.19 * e];
      droit(
        b,
        R,
        G,
        m.map((v, i) => v + (q[i] - v) * sous + (i ? 0 : fr)),
        [-0.7, -1, 0.1],
        g,
        [0.75, 0.5 - 0.5 * sous, 0.1 - 0.1 * sous],
      );
    }),
    // Tape du pied, épaules rentrées
    un('v_pieds', 5, (b, R, G, s) => {
      const k = env(s, 5, 0.6, 0.7),
        q = (s - 0.5) / 0.48,
        n = Math.floor(q),
        f = q - n,
        h = n >= 0 && n < 8 ? 0.1 * sin(pi * min(1, f * 1.15)) ** 1.3 : 0,
        g = n % 2 === 0;
      bassin(b, G, n >= 0 && n < 8 ? (g ? -1 : 1) * 0.02 * sin(pi * f) : 0, -0.012 * k + 0.008 * (h / 0.1));
      if (b === O.dos1) penche(R, 6 * k);
      if (b === O.Dbras) roule(R, -5 * k);
      regarde(b, R, 0, 9 * k);
      ancre(b, R, G, [g ? h : 0, g ? 0 : h]);
    }),
    // Se penche au-dessus du mur, regarde au pied de part et d'autre
    un('v_penche', 7.4, (b, R, G, s) => {
      const k = lisse(s / 1.3) * lisse((7.4 - s) / 1.3),
        e = G.ech,
        w = 34 * sin((s - 1.4) * 1.25) * k;
      bassin(b, G, 0, -0.012 * k, -0.02 * k);
      if (b === 0) penche(R, 6 * k);
      if (b === O.dos || b === O.dos1) {
        penche(R, 8 * k);
        pivote(R, 9 * k);
      }
      if (b === O.dos2) {
        penche(R, 4 * k);
        pivote(R, 6 * k);
      }
      regarde(b, R, w - 14 * k, 19 * k);
      ancre(b, R, G, [0, 0], [0.05 * k, 0.05 * k, 0.06 * k], [0.8 - 0.3 * k, -0.7 - 0.3 * k, -0.35]);
      droit(
        b,
        R,
        G,
        [-0.27 * e, 1.13 * e, 0.4 * e],
        [-0.9, -0.3, -0.5],
        lisse((s - 0.3) / 1.1) * lisse((7 - s) / 1.1),
        [0.15, -0.25, 1],
      );
    }),
    // La main en visière, cherche au loin
    un('v_loin', 7, (b, R, G, s) => {
      const k = env(s, 7, 1, 1),
        w = 30 * sin((s - 1) * 0.95) * k;
      bassin(b, G, 0.012 * sin(s), 0, 0.015 * k);
      regarde(b, R, w, -3 * k);
      ancre(b, R, G);
      droit(
        b,
        R,
        G,
        tete(G, -0.115, 0.085, 0.115),
        [-1, -0.25, 0.1],
        lisse((s - 0.2) / 0.9) * lisse((6.7 - s) / 0.9),
        [0.95, 0.2, 0.25],
      );
    }),
    cause(1),
    cause(-1),
    ecoute(1),
    ecoute(-1),
    // La ronde : le pas ordinaire, la lance portée droite, un peu décollée des planches
    {
      nom: 'walk_ronde',
      de: 'walk_slow_01',
      fait(b, R, G) {
        const r = ref[0][O.Gmain],
          e = G.ech;
        membre(
          b,
          R,
          G,
          O.Gbras,
          [r.p[0] + 0.05 * e, r.p[1] + (0.07 + 0.012 * cos(G.u * 4 * pi)) * e, r.p[2] + 0.07 * e],
          [0.22, -1, -0.4],
        );
        if (b === O.Gmain) R.set(r.R);
      },
    },
  ];
}
const faits = new Map(); // corps -> gestes encore à fabriquer
function prets(nom) {
  let f = faits.get(nom);
  if (!f) {
    if (!corps[nom].pret) return false;
    faits.set(nom, (f = gestesGarde()));
  }
  return !f.length;
}
let imageG = -1;
function fabrique(t) {
  if (imageG === t) return;
  imageG = t;
  for (const [n, L] of faits)
    if (L.length) {
      ajouteGestes(n, [L.shift()]);
      return;
    }
}

/* ---------- Postes : la plus longue travée libre de chaque pan, ni arme, ni tonneau, ni torche ---------- */
const Z = -0.86,
  P = new THREE.Vector3(),
  bouche = new Map();
let clePans = null,
  pans = [],
  sol0 = null;
const chaque = (nom, f) => {
  for (const { g } of pieces[nom] || []) {
    const p = g.attributes.position,
      I = g.index,
      n = I ? I.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const k = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j));
      f(
        k.map((j) => p.getX(j)),
        k.map((j) => p.getY(j)),
        k.map((j) => p.getZ(j)),
      );
    }
  }
};
function gene(nom) {
  if (!bouche.has(nom)) {
    const L = [];
    chaque(nom, (x, y, z) => {
      if (max(...z) > -1.2 && min(...z) < -0.52 && max(...y) > 3.12 && min(...y) < 4.7) L.push([min(...x), max(...x)]);
    });
    L.sort((a, b) => a[0] - b[0]);
    const R = [];
    for (const l of L)
      if (R.length && l[0] <= R.at(-1)[1] + 0.02) R.at(-1)[1] = max(R.at(-1)[1], l[1]);
      else R.push([...l]);
    bouche.set(nom, R);
  }
  return bouche.get(nom);
}
function planche() {
  if (sol0 == null) {
    const h = [];
    chaque('muraille', (x, y, z) => {
      const m = y.reduce((a, b) => a + b) / 3,
        c = z.reduce((a, b) => a + b) / 3;
      if (c < -0.5 && c > -1.3 && m > 2.7 && m < 3.2 && max(...y) - min(...y) < 0.03) h.push(m);
    });
    h.sort((a, b) => a - b);
    sol0 = h.length ? h[Math.floor(h.length * 0.9)] : 2.98;
  }
  return sol0;
}
function releve(murs, vus) {
  if (clePans === vus && pans.length === murs.length) return pans;
  clePans = vus;
  pans = murs.map((p, i) => {
    const L = gene('muraille').map((l) => [...l]);
    for (const V of vus?.values() || [])
      for (const [n, q] of V) if (hypot(q[0] - p[0], q[2] - p[2]) < 0.05) L.push(...gene(n));
    if (i % 4 === 2) L.push([2.55, 2.95]);
    L.sort((a, b) => a[0] - b[0]);
    let x = -2.75,
      m = [0, 0];
    for (const [a, b] of [...L, [2.75, 9]]) {
      if (a - x > m[1] - m[0]) m = [x, a];
      x = max(x, b);
    }
    const [a, b] = [m[0] + 0.34, m[1] - 0.34],
      s = p[4] ?? 1,
      mat = new THREE.Matrix4().compose(
        new THREE.Vector3(p[0], p[1], p[2]),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(p[5] || 0, p[3], p[6] || 0)),
        new THREE.Vector3(s, s, s),
      );
    return { i, a, b, ry: p[3], mat, libre: b - a > 0.5 };
  });
  return pans;
}
const lieu = (p, x, z = Z) => P.set(x, planche(), z).applyMatrix4(p.mat);

/* ---------- La garde ---------- */
const BOUCLES = ['v_guet', 'v_appui', 'v_repos'],
  SEULS = calme ? [] : ['v_loin', 'v_mains', 'v_pieds', 'v_penche'],
  DUREES = { v_mains: 7, v_pieds: 5, v_penche: 7.4, v_loin: 7, v_dit: 7.6, v_ecoute: 7.6 };
function poste(c, V, murs, vus) {
  const L = releve(murs, vus),
    pris = new Set(V.filter((q) => q !== c && q.act?.k === 'veille').map((q) => q.act.pan));
  if (c.act?.k === 'veille' && L[c.act.pan]?.libre) return L[c.act.pan];
  for (let i = 0; i < L.length; i++) {
    const p = L[i % 2 ? L.length - 1 - (i >> 1) : i >> 1];
    if (p.libre && !pris.has(p.i)) return p;
  }
  return L[0];
}
/* Une image de la vie d'un veilleur. V : tous les veilleurs. Rend l'allure de la marche, 0 s'il est arrêté. */
export function veille(c, V, dt, t, { geste, murs, vus }) {
  fabrique(t);
  const p = poste(c, V, murs, vus);
  let A = c.act;
  if (A?.k !== 'veille' || A.pan !== p.i) {
    const r = alea(melange('garde' + c.id)),
      x = p.a + (p.b - p.a) * (0.2 + 0.6 * r());
    A = c.act = {
      k: 'veille',
      pan: p.i,
      r,
      x,
      cap: (r() - 0.5) * 0.3,
      geste: 'v_repos',
      fin: t + 1 + r() * 6,
      deb: null,
      suite: [],
      av: '',
    };
    c.cap = p.ry + A.cap;
    c.elan = 0;
  }
  A.x = borne(A.x, p.a, p.b);
  let allure = 0;
  const r = A.r;
  if (!prets(c.corpsN)) {
    geste(c, DE, 'veille');
    A.fin = max(A.fin, t + 1 + r() * 4);
  } else {
    const prend = (g, d = null) => {
      A.geste = g;
      A.vers = null;
      const b = BOUCLES.includes(g);
      A.deb = b ? null : t;
      A.fin = t + (d ?? (b ? 5 + r() * 8 : DUREES[g.replace(/-?1$/, '')]));
    };
    if (A.vers == null && t > A.fin) {
      const s = A.suite.shift();
      if (s) prend(...s);
      else {
        const h = r(),
          voisin =
            !calme &&
            V.find(
              (q) =>
                q !== c &&
                q.act?.k === 'veille' &&
                prets(q.corpsN) &&
                q.act.vers == null &&
                !q.act.suite.length &&
                BOUCLES.includes(q.act.geste) &&
                hypot(q.pos.x - c.pos.x, q.pos.z - c.pos.z) < 8.5,
            );
        if (voisin && h < 0.2) {
          // on se parle d'un poste à l'autre, chacun son tour
          const cote = (q, o) => (tourne(atan2(o.pos.x - q.pos.x, o.pos.z - q.pos.z) - q.cap) > 0 ? 1 : -1),
            a = cote(c, voisin),
            b = cote(voisin, c),
            B = voisin.act;
          B.suite.push(['v_ecoute' + b], ['v_dit' + b]);
          if (r() < 0.5) B.suite.push(['v_ecoute' + b]);
          B.fin = t;
          prend('v_dit' + a);
          A.suite.push(['v_ecoute' + a]);
          if (B.suite.length > 2) A.suite.push(['v_dit' + a]);
        } else if (h < 0.46 && !calme && p.b - p.a > 1.3) {
          const g = A.x - p.a,
            d = p.b - A.x,
            sens = g > d ? -1 : 1,
            m = max(g, d);
          A.vers = A.x + sens * min(m, 0.9 + r() * (m - 0.6));
          A.geste = 'walk_ronde';
          A.deb = null;
          A.pause = 0;
        } else {
          let L = h < 0.74 && SEULS.length ? SEULS : BOUCLES;
          L = L.filter((g) => g !== A.av);
          const g = L[Math.floor(r() * L.length)];
          A.av = g;
          prend(g);
        }
      }
    }
    let but = p.ry + A.cap;
    if (A.vers != null) {
      // il se tourne, fait ses pas, ralentit, se remet face au dehors : la foulée suit toujours l'avancée
      const d = A.vers - A.x,
        s = Math.sign(d) || 1;
      but = p.ry + (s * pi) / 2;
      const ecart = abs(tourne(but - c.cap));
      allure = borne(abs(d) / 0.4, 0.35, 0.92) * (ecart > 0.9 ? 0.6 : 1);
      const v = corps[c.corpsN].clips.walk_ronde.v * c.taille * c.elan * allure * dt * lisse(1.2 - ecart);
      if (abs(d) <= v + 0.004) {
        A.x = A.vers;
        A.vers = null;
        A.cap = (r() - 0.5) * 0.3;
        prend(r() < 0.5 ? 'v_guet' : 'v_repos');
        allure = 0;
      } else A.x += s * v;
    }
    c.cap += tourne(but - c.cap) * min(1, dt * 3.2);
    geste(c, A.geste, 'veille', A.deb);
  }
  const q = lieu(p, A.x);
  c.pos.copy(q);
  A.sens = A.vers != null ? Math.sign(A.vers - A.x) : A.sens || (A.x > (p.a + p.b) / 2 ? 1 : -1);
  const xc = A.x - A.sens * 0.85,
    dans = xc > -2.7 && xc < 2.7 ? xc : A.x + A.sens * 0.85,
    k = lieu(p, dans, -1.02);
  A.chien = [k.x, k.z];
  return allure;
}
export const essaiVeille = { pans: () => pans, gene, planche, faits };
