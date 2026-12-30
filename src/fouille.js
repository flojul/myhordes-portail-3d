// La fouille : deux minutes de travail à genoux, écrites comme une petite scène, puis le trou, le tas et la terre
// de chacun.
// Le trou est devant le citoyen, à 62 cm ; le tas de déblais à sa gauche. À mi-parcours il se relève, passe de
// l'autre côté du trou, puis revient : la boucle se referme debout.
import * as THREE from 'three';
import IC from '../assets/personnages/clips.json';
import { alea } from './monde.js';
import { scene, sol, cam } from './base.js';
import { ajouteGestes, corps } from './gens.js';
import { pantin, courbes } from './pantin.js';
import { jette } from './gestes.js';
import { DEBOUT } from './armes-gestes.js';

const pi = Math.PI,
  TROU = [0, 0.62],
  TAS = [0.74, 0.55],
  IPS = 12,
  lisse = (x) => {
    const k = Math.max(0, Math.min(1, x));
    return k * k * (3 - 2 * k);
  };

/* ---------- La scène, geste après geste ---------- */
const { cles, ev, choses, duree, debouts } = (() => {
  const cles = [],
    ev = [],
    choses = [],
    debouts = [],
    r = alea(17),
    h = (a, b) => a + r() * (b - a);
  let t = 0,
    S = [0, 0, 0],
    E = {};
  // S : la place où il se tient [x, z, tourné vers, en miroir]. De l'autre côté du trou, les gestes sont les mêmes
  // à main inversée : la terre va toujours au même tas
  const POINTS = ['D', 'G', 'pD', 'pG', 'b'],
    DIRS = ['DU', 'DF', 'GU', 'GF', 'Dc', 'Gc'],
    tour = (x, z) => {
      const a = (S[2] * pi) / 180;
      return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
    },
    inv = (k) =>
      k[0] === 'D' ? 'G' + k.slice(1) : k[0] === 'G' ? 'D' + k.slice(1) : k === 'pD' ? 'pG' : k === 'pG' ? 'pD' : k;
  const pose = () =>
    Object.fromEntries(
      Object.entries(E).map(([k, v]) => {
        const m = S[3] ? -1 : 1,
          n = m < 0 ? inv(k) : k;
        if (POINTS.includes(k)) {
          const [x, z] = tour(m * v[0], v[2]),
            w = [x + S[0], v[1], z + S[1], ...v.slice(3)];
          if (k[0] === 'p') w[3] = m * (v[3] || 0) + S[2];
          return [n, w];
        }
        if (DIRS.includes(k)) {
          const [x, z] = tour(m * v[0], v[2]);
          return [n, [x, v[1], z]];
        }
        if (k === 'ge') return [k, m < 0 ? [v[1], v[0]] : v];
        return [n, Array.isArray(v) ? [v[0], m * v[1] + (k === 'bo' ? S[2] : 0), m * v[2]] : v];
      }),
    );
  const va = (dt, o = {}) => {
      t += dt;
      E = { ...E, ...o };
      cles.push([t, pose()]);
    },
    ici = (x, y, z) => {
      const [a, b] = tour(S[3] ? -x : x, z);
      return [a + S[0], y, b + S[1]];
    },
    terre = (dt, x, y, z, n, o) => ev.push([t + dt, ici(x, y, z), n, { ...o, vers: (S[3] ? -o.vers : o.vers) + S[2] }]);
  // Mains : qui ratissent (doigts en terre, paume vers soi), qui portent (en coupe), posées à plat, sur les cuisses
  const RAT = {
      DF: [0.12, -0.82, 0.55],
      DU: [1, 0.1, 0],
      GF: [-0.12, -0.82, 0.55],
      GU: [-1, 0.1, 0],
      Dd: 0.42,
      Gd: 0.42,
    },
    COUPE = {
      DF: [0.25, -0.25, 0.95],
      DU: [-0.45, 0.85, 0.15],
      GF: [-0.25, -0.25, 0.95],
      GU: [0.45, 0.85, 0.15],
      Dd: 0.45,
      Gd: 0.45,
    },
    PLATG = { GF: [0.1, -0.12, 1], GU: [-1, 0.05, 0], Gd: 0.08 },
    PLATD = { DF: [-0.1, -0.12, 1], DU: [1, 0.05, 0], Dd: 0.08 };
  const CUISSES = {
      D: [-0.14, 0.5, 0.16],
      DF: [0.15, -0.5, 0.85],
      DU: [1, 0.1, 0],
      G: [0.14, 0.5, 0.16],
      GF: [-0.15, -0.5, 0.85],
      GU: [-1, 0.1, 0],
      Dd: 0.3,
      Gd: 0.3,
      Dc: [-1, -0.1, -0.5],
      Gc: [1, -0.1, -0.5],
    },
    COUDES = { Dc: [-1, 0.1, -0.4], Gc: [1, 0.1, -0.4] };
  const GEN = { ge: [1, 1], pD: [-0.13, 0, -0.46, -7, 84], pG: [0.13, 0, -0.46, 7, 84] },
    PENCHE = { b: [0, 0, 0.13], bo: [44, 0, 0], dos: [50, 0, 0], tete: [-34, 0, 0] },
    ASSIS = { b: [0, 0, -0.13], bo: [6, 0, 0], dos: [16, 0, 0], tete: [4, 0, 0] };
  const deuxMains = (n) => {
    for (let i = 0; i < n; i++) {
      const x = h(-0.07, 0.07),
        z = h(0.56, 0.7),
        v = h(0.88, 1.2),
        c = h(-5, 5);
      va(0.36 * v, {
        ...PENCHE,
        dos: [49, c, 0],
        ...RAT,
        ...COUDES,
        D: [x - 0.12, 0.13, z + 0.05],
        G: [x + 0.12, 0.13, z + 0.05],
      });
      va(0.2 * v, { D: [x - 0.11, -0.015, z], G: [x + 0.11, -0.015, z], dos: [56, c, 0], b: [0, 0, 0.16] });
      va(0.34 * v, { D: [x - 0.08, 0.03, z - 0.17], G: [x + 0.08, 0.03, z - 0.17], b: [0, 0, 0.09], dos: [48, c, 0] });
      terre(-0.17 * v, x, 0.03, z - 0.1, 4, { v: 0.4, haut: 0.5, vers: 180 });
      if (i % 2 || r() < 0.4) {
        va(0.28 * v, { ...COUPE, D: [x - 0.05, 0.1, z - 0.12], G: [x + 0.1, 0.1, z - 0.12] });
        va(0.3 * v, { D: [0.3, 0.27, 0.5], G: [0.47, 0.24, 0.52], dos: [36, 26, 0], tete: [-10, 6, 0] });
        terre(-0.02, 0.46, 0.22, 0.52, 13, { v: 0.9, haut: 0.9, vers: 90 });
      }
    }
  };
  const uneMain = (n, m = 'D') => {
    const s = m === 'D' ? -1 : 1,
      a = m === 'D' ? 'G' : 'D',
      L = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [m + k, v]));
    va(0.5, {
      ...PENCHE,
      dos: [46, s * 8, 0],
      ...COUDES,
      ...(m === 'D' ? PLATG : PLATD),
      [a]: [-s * 0.36, 0.035, 0.5],
    });
    for (let i = 0; i < n; i++) {
      const x = h(-0.08, 0.08),
        v = h(0.8, 1.1),
        z = h(0.58, 0.74);
      va(0.3 * v, {
        ...L({ F: [-s * 0.2, -0.8, 0.55], U: [-s, 0.1, 0], d: 0.45 }),
        [m]: [x, 0.12, z + 0.03],
        dos: [48, s * -6, 0],
      });
      va(0.16 * v, { [m]: [x, -0.02, z], dos: [52, s * -4, 0] });
      va(0.26 * v, { [m]: [x + s * 0.05, 0.02, z - 0.16], dos: [47, s * 5, 0] });
      if (m === 'D') {
        va(0.24 * v, { ...L({ F: [0.3, -0.2, 0.9], U: [-0.8, 0.55, 0] }), D: [0.2, 0.17, 0.56], dos: [42, 16, 0] });
        terre(-0.03, 0.25, 0.15, 0.56, 7, { v: 1, haut: 0.8, vers: 90 });
      } else {
        va(0.22 * v, { ...L({ F: [0.6, -0.6, 0.5], U: [-0.3, 0.3, 0.9] }), G: [0.38, 0.12, 0.56] });
        terre(-0.04, 0.36, 0.1, 0.56, 7, { v: 0.9, haut: 0.7, vers: 90 });
      }
    }
  };
  const gratte = (n) => {
    va(0.45, {
      b: [0, 0, 0.15],
      bo: [46, 0, 0],
      dos: [54, 0, 0],
      tete: [-18, 0, 0],
      ...RAT,
      ...COUDES,
      D: [-0.08, 0.03, 0.68],
      G: [0.14, 0.05, 0.55],
    });
    for (let i = 0; i < n; i++) {
      const p = i % 2,
        z = h(0.6, 0.7),
        v = h(0.17, 0.23);
      va(v, {
        D: [-0.06 + h(-0.03, 0.03), p ? -0.01 : 0.05, p ? z - 0.13 : z],
        G: [0.08 + h(-0.03, 0.03), p ? 0.05 : -0.01, p ? z : z - 0.13],
        dos: [52, p ? 4 : -4, 0],
      });
      terre(0, p ? -0.06 : 0.08, 0.02, z - 0.1, 3, { v: 0.55, haut: 0.6, vers: 180 });
    }
  };
  const pierre = (k, x, z, e) => {
    va(0.55, {
      ...PENCHE,
      dos: [50, 0, 0],
      ...COUDES,
      D: [x - e - 0.05, 0.1, z],
      G: [x + e + 0.05, 0.1, z],
      DF: [0.25, -0.75, 0.6],
      DU: [0.3, 0.6, 0.75],
      GF: [-0.25, -0.75, 0.6],
      GU: [-0.3, 0.6, 0.75],
      Dd: 0.3,
      Gd: 0.3,
    });
    const t0 = t;
    va(0.35, { D: [x - e, 0.035, z], G: [x + e, 0.035, z], dos: [55, 0, 0] });
    va(0.4, { b: [0, 0, 0.12], dos: [53, 3, 0], D: [x - e, 0.045, z - 0.01], G: [x + e, 0.045, z - 0.01] });
    va(0.3, { dos: [54, -3, 0], D: [x - e, 0.04, z], G: [x + e, 0.04, z] });
    terre(-0.1, x, 0.03, z, 6, { v: 0.4, haut: 0.5, vers: 0, large: 3 });
    va(0.6, { D: [x - e, 0.23, z - 0.1], G: [x + e, 0.23, z - 0.1], b: [0, 0, 0], bo: [22, 0, 0], dos: [36, 0, 0] });
    va(0.6, { D: [0.36 - e, 0.26, 0.5], G: [0.36 + e, 0.26, 0.52], dos: [38, 30, 0], tete: [-8, 8, 0] });
    va(0.4, { D: [0.43 - e, 0.17, 0.5], G: [0.43 + e, 0.17, 0.52], dos: [45, 34, 0] });
    choses.push({ k, t0, t1: t, fin: t + 9, e });
    va(0.35, { D: [0.4 - e, 0.27, 0.48], G: [0.5 + e, 0.25, 0.5], dos: [36, 24, 0] });
    terre(-0.3, 0.5, 0.1, 0.52, 5, { v: 0.4, haut: 0.4, vers: 90, large: 3 });
  };
  const front = () => {
    va(0.7, {
      ...ASSIS,
      G: [0.15, 0.5, 0.15],
      GF: [-0.1, -0.45, 0.9],
      GU: [-1, 0.1, 0],
      Gc: [1, -0.1, -0.4],
      D: [-0.2, 0.85, 0.3],
      DF: [0.5, 0.8, 0.2],
      DU: [0, -0.3, 0.9],
      Dd: 0.5,
      Dc: [-1, -0.2, 0.3],
    });
    va(0.45, { D: [0.02, 1.09, 0.2], DF: [0.95, 0.25, 0.1], DU: [0.1, 0.2, -1], dos: [12, 0, 0], tete: [9, 8, 0] });
    va(0.75, { D: [-0.15, 1.12, 0.19], tete: [2, -10, 5] });
    va(0.35, { D: [-0.26, 0.92, 0.3], DF: [0.2, -0.4, 0.9], DU: [0.6, 0.7, 0.2], tete: [4, 0, 0] });
    va(0.28, { D: [-0.36, 0.66, 0.34], DF: [-0.2, -0.75, 0.6], Dd: 0.1 });
    va(0.7);
  };
  const regarde = (g = 1) => {
    va(0.28, {
      b: [0, 0, -0.02],
      bo: [12, 0, 0],
      dos: [22, 0, 0],
      tete: [-16, 0, 0],
      ...COUDES,
      D: [-0.17, 0.4, 0.36],
      G: [0.17, 0.4, 0.36],
      DF: [0.1, -0.5, 0.85],
      GF: [-0.1, -0.5, 0.85],
      Dd: 0.55,
      Gd: 0.55,
    });
    va(0.75);
    va(0.3, { dos: [18, g * 24, 0], tete: [-10, g * 48, 0] });
    va(1.1, { tete: [-13, g * 54, 0] });
    va(0.42, { dos: [18, g * -20, 0], tete: [-10, g * -46, 0] });
    va(0.8, { tete: [-6, g * -52, 0] });
    va(0.25, { dos: [15, g * -30, 0], tete: [-9, g * -58, 0] });
    va(0.95);
    va(0.6, { dos: [24, 0, 0], tete: [0, 0, 0] });
  };
  const souffle = (n) => {
    va(0.8, { ...ASSIS, ...CUISSES, dos: [24, 0, 0], tete: [16, 0, 0] });
    for (let i = 0; i < n; i++) {
      va(0.75, { dos: [15, i, 0], tete: [4 - i, i * 3, 0] });
      va(0.95, { dos: [25, 0, 0], tete: [15, -i * 2, 0] });
    }
  };
  const balaie = (n) => {
    va(0.5, {
      ...PENCHE,
      ...COUDES,
      ...PLATD,
      D: [-0.3, 0.035, 0.52],
      dos: [48, -10, 0],
      G: [0.17, 0.5, 0.24],
      GF: [-0.1, -0.6, 0.8],
      GU: [-1, 0.1, 0],
      Gd: 0.3,
    });
    for (let i = 0; i < n; i++) {
      const z = 0.5 + i * 0.07;
      va(0.25, { DF: [0.35, -0.2, 0.9], DU: [0.2, 0.95, 0.1], D: [-0.24, 0.05, z] });
      va(0.55, { D: [0.27, 0.055, z + 0.02], dos: [47, 24, 0] });
      terre(-0.18, 0.15, 0.03, z, 6, { v: 0.9, haut: 0.5, vers: 90 });
      va(0.4, { D: [-0.1, 0.16, z + 0.03], dos: [46, 0, 0] });
    }
  };
  const frappeMains = () => {
    va(0.6, {
      ...ASSIS,
      bo: [10, 0, 0],
      dos: [22, 0, 0],
      tete: [16, 0, 0],
      ...COUDES,
      Dc: [-1, -0.5, -0.2],
      Gc: [1, -0.5, -0.2],
      D: [-0.1, 0.66, 0.36],
      G: [0.1, 0.66, 0.36],
      DF: [0.25, 0.3, 0.9],
      GF: [-0.25, 0.3, 0.9],
      DU: [0, 0.95, -0.3],
      GU: [0, 0.95, -0.3],
      Dd: 0.1,
      Gd: 0.1,
    });
    for (let i = 0; i < 3; i++) {
      va(0.13, { D: [-0.013, 0.66 + i * 0.01, 0.36], G: [0.013, 0.66 - i * 0.01, 0.36] });
      terre(0, 0, 0.64, 0.37, 3, { v: 0.3, haut: 0.1, vers: 0, large: 3, e: 0.008 });
      va(0.17, { D: [-0.1, 0.67, 0.36], G: [0.1, 0.65, 0.36] });
    }
    va(0.35);
  };
  // Quelque chose de coincé : trois efforts, puis tout vient d'un coup
  const tire = () => {
    va(0.55, {
      ...PENCHE,
      ...COUDES,
      D: [-0.03, 0.1, 0.62],
      G: [0.03, 0.17, 0.62],
      DF: [0.95, -0.2, 0.1],
      DU: [0, 0.95, -0.3],
      GF: [-0.95, -0.2, 0.1],
      GU: [0, 0.95, -0.3],
      Dd: 0.3,
      Gd: 0.3,
    });
    const t0 = t;
    va(0.25, { Dd: 0.92, Gd: 0.92 });
    for (let i = 0; i < 3; i++) {
      va(0.45, {
        b: [0, 0, -0.02 - i * 0.02],
        bo: [22, 0, 0],
        dos: [36 - i * 3, i % 2 ? 9 : -9, 0],
        tete: [-4, 0, i % 2 ? 6 : -6],
        D: [-0.03, 0.13 + i * 0.02, 0.59 - i * 0.01],
        G: [0.03, 0.2 + i * 0.02, 0.59 - i * 0.01],
      });
      va(0.35 + i * 0.15);
      terre(-0.3, 0, 0.02, 0.62, 4, { v: 0.3, haut: 0.5, vers: 0, large: 3 });
      if (i < 2) va(0.35, { ...PENCHE, dos: [44, 0, 0], D: [-0.03, 0.11, 0.62], G: [0.03, 0.18, 0.62] });
    }
    va(0.2, {
      b: [0, 0, -0.17],
      bo: [-4, 0, 0],
      dos: [6, 0, 0],
      tete: [-6, 0, 0],
      D: [-0.05, 0.52, 0.38],
      G: [0.02, 0.59, 0.38],
    });
    terre(-0.1, 0, 0.06, 0.6, 16, { v: 1.1, haut: 1.8, vers: 180, large: 1.2 });
    va(0.5, { b: [0, 0, -0.13], dos: [14, 0, 0] });
    return t0;
  };
  const examine = (t0, k, jete) => {
    va(0.7, {
      ...ASSIS,
      dos: [22, 0, 0],
      tete: [18, 0, 0],
      Dc: [-1, -0.6, -0.2],
      Gc: [1, -0.6, -0.2],
      D: [-0.05, 0.72, 0.32],
      G: [0.05, 0.77, 0.32],
      DF: [0.8, 0.2, 0.5],
      DU: [0, 0.95, -0.2],
      GF: [-0.8, 0.2, 0.5],
      GU: [0, 0.95, -0.2],
      Dd: 0.8,
      Gd: 0.6,
    });
    va(0.8, {
      DU: [0.5, 0.8, -0.1],
      GU: [0.5, 0.8, -0.1],
      tete: [16, 10, 8],
      D: [-0.03, 0.74, 0.31],
      G: [0.06, 0.78, 0.31],
    });
    va(0.35, { G: [0.09, 0.79, 0.31] });
    va(0.3, { G: [0.02, 0.8, 0.31] });
    va(0.8, { DU: [-0.5, 0.8, -0.1], GU: [-0.5, 0.8, -0.1], tete: [18, -8, -8] });
    if (jete) {
      va(0.5, {
        tete: [2, 0, 0],
        G: [0.16, 0.55, 0.22],
        GF: [-0.1, -0.5, 0.9],
        GU: [-1, 0.1, 0],
        Gd: 0.3,
        D: [-0.1, 0.7, 0.22],
        dos: [16, -30, 0],
      });
      va(0.24, {
        D: [-0.44, 0.88, 0.26],
        DF: [-0.6, 0.4, 0.7],
        DU: [0.3, 0.9, 0.2],
        Dd: 0.2,
        dos: [16, -6, 0],
        tete: [0, -30, 0],
      });
      choses.push({ k, t0, t1: t - 0.06, fin: t + 7, main: S[3] ? 'G' : 'D', jete: ici(-1.7, 0, 1.2) });
      va(0.8, { D: [-0.32, 0.6, 0.3], DF: [-0.1, -0.5, 0.85], dos: [18, 0, 0], tete: [4, -20, 0] });
    } else {
      va(0.7, {
        ...PENCHE,
        dos: [44, -26, 0],
        tete: [-4, -10, 0],
        D: [-0.42, 0.09, 0.4],
        DF: [0.1, -0.6, 0.8],
        DU: [0.7, 0.6, 0],
        G: [0.16, 0.3, 0.3],
        GF: [-0.1, -0.6, 0.8],
        GU: [-1, 0.1, 0],
      });
      choses.push({ k, t0, t1: t, fin: t + 16, main: S[3] ? 'G' : 'D' });
      va(0.3, { D: [-0.4, 0.2, 0.38], Dd: 0.1 });
    }
  };
  const debout = { ...DEBOUT, ge: [0, 0], ...COUDES };
  const agenouille = () => {
    va(0.55, {
      b: [0, -0.2, 0.02],
      bo: [14, 0, 0],
      dos: [20, 0, 0],
      tete: [6, 0, 0],
      pD: [-0.13, 0, -0.46, -7, 84],
      pG: [0.13, 0, 0.03, 7, 6],
      G: [0.17, 0.62, 0.3],
      GF: [-0.1, -0.6, 0.8],
      GU: [-1, 0.1, 0],
      D: [-0.3, 0.62, 0.16],
      DF: [0, -1, 0.2],
    });
    va(0.6, {
      ge: [1, 0],
      b: [0, -0.42, 0.04],
      bo: [10, 0, 0],
      dos: [24, 0, 0],
      G: [0.16, 0.56, 0.33],
      pG: [0.13, 0, 0.03, 7, 30],
    });
    va(0.6, {
      ge: [1, 1],
      pG: GEN.pG,
      b: [0, -0.42, 0.02],
      G: [0.15, 0.5, 0.2],
      D: [-0.15, 0.5, 0.2],
      DF: [0.1, -0.5, 0.85],
      DU: [1, 0.1, 0],
    });
  };
  const releve = () => {
    va(0.6, {
      b: [0, -0.42, 0.03],
      bo: [10, 0, 0],
      dos: [26, 0, 0],
      tete: [0, 0, 0],
      ge: [1, 1],
      G: [0.16, 0.55, 0.28],
      GF: [-0.1, -0.5, 0.85],
      GU: [-1, 0.1, 0],
      Gd: 0.3,
      D: [-0.15, 0.5, 0.2],
      DF: [0.1, -0.5, 0.85],
      DU: [1, 0.1, 0],
      Dd: 0.3,
    });
    va(0.6, { ge: [1, 0], pG: [0.13, 0, 0.03, 7, 30], G: [0.17, 0.57, 0.33] });
    va(0.65, {
      ge: [0, 0],
      b: [0, -0.2, 0.05],
      bo: [16, 0, 0],
      dos: [32, 0, 0],
      pG: [0.13, 0, 0.03, 7, 0],
      pD: [-0.12, 0, -0.44, -8, 50],
      G: [0.17, 0.66, 0.28],
      D: [-0.22, 0.62, 0.2],
    });
    va(0.65, { ...debout, tete: [4, 0, 0] });
  };
  const etire = () => {
    va(0.7, {
      D: [-0.13, 1.02, -0.17],
      DF: [0.75, -0.6, 0],
      DU: [0.2, 0.3, -1],
      G: [0.13, 1.02, -0.17],
      GF: [-0.75, -0.6, 0],
      GU: [-0.2, 0.3, -1],
      Dd: 0.2,
      Gd: 0.2,
      Dc: [-1, 0, -0.6],
      Gc: [1, 0, -0.6],
      dos: [0, 0, 0],
    });
    va(0.9, { b: [0, -0.01, 0.07], bo: [-7, 0, 0], dos: [-20, 0, 0], tete: [-12, 0, 0] });
    va(0.9, { dos: [-21, 0, 4], tete: [-10, 12, 6] });
    va(0.7, { b: [0, -0.012, 0], bo: [0, 0, 0], dos: [4, 0, 0], tete: [4, 0, 0] });
    va(0.6, debout);
  };
  // Le tour du trou, quelques pas : pieds l'un après l'autre, le bassin entre les deux
  const marche = (L, fin) => {
    const a0 = S[2],
      [dx, dz] = tour(0.105, 0.02),
      F = { pD: [S[0] - dx, 0, S[1] - dz, a0 - 9, 0], pG: [S[0] + dx, 0, S[1] + dz, a0 + 9, 0] };
    S = [0, 0, 0];
    L.forEach(([x, z, a], i) => {
      const g = i % 2,
        w = g ? 1 : -1,
        A = (a * pi) / 180,
        C = Math.cos(A),
        I = Math.sin(A),
        di = (v) => [v[0] * C + v[2] * I, v[1], -v[0] * I + v[2] * C];
      F[g ? 'pG' : 'pD'] = [x + w * 0.1 * C, 0, z - w * 0.1 * I, a + w * 8, 0];
      const m = [(F.pD[0] + F.pG[0]) / 2, (F.pD[2] + F.pG[2]) / 2],
        main = (c) => {
          const q = di([c * 0.29, 0.86, 0.05 + (g ? -c : c) * 0.12]);
          return [q[0] + m[0], 0.86, q[2] + m[1]];
        };
      va(0.5, {
        ...debout,
        b: [m[0], -0.035, m[1]],
        bo: [2, a, 0],
        dos: [4, 0, 0],
        tete: [14, 0, 0],
        pD: F.pD,
        pG: F.pG,
        D: main(-1),
        G: main(1),
        ...Object.fromEntries(['DU', 'GU', 'DF', 'GF', 'Dc', 'Gc'].map((k) => [k, di(debout[k])])),
      });
    });
    S = fin;
    va(0.5, debout);
  };
  const A = [0, 0, 0],
    B = [0, 1.24, 180, 1];

  E = { ...debout };
  cles.push([0, pose()]);
  debouts.push(0);
  va(0.6, { tete: [12, 0, 0] });
  agenouille();
  deuxMains(5);
  gratte(9);
  pierre('pierre', 0.02, 0.62, 0.11);
  deuxMains(3);
  front();
  uneMain(5);
  regarde(1);
  deuxMains(4);
  examine(tire(), 'racine', true);
  souffle(2);
  balaie(3);
  gratte(7);
  deuxMains(3);
  frappeMains();
  releve();
  etire();
  marche(
    [
      [-0.25, -0.08, -35],
      [-0.55, 0.05, -30],
      [-0.78, 0.35, -5],
      [-0.85, 0.7, 20],
      [-0.7, 1.05, 60],
      [-0.4, 1.26, 110],
      [-0.12, 1.28, 155],
      [0, 1.24, 180],
      [0, 1.24, 180],
    ],
    B,
  );
  debouts.push(t);
  agenouille();
  uneMain(4);
  deuxMains(3);
  regarde(-1);
  gratte(8);
  {
    va(0.5, {
      ...PENCHE,
      ...COUDES,
      D: [-0.03, 0.09, 0.6],
      DF: [0.2, -0.8, 0.5],
      DU: [1, 0.1, 0],
      Dd: 0.3,
      G: [0.3, 0.04, 0.46],
      ...PLATG,
    });
    const t0 = t;
    va(0.35, { D: [-0.03, 0.02, 0.6], Dd: 0.7 });
    examine(t0, 'tesson', false);
  }
  deuxMains(4);
  pierre('caillou', -0.03, 0.6, 0.085);
  uneMain(4, 'G');
  front();
  deuxMains(3);
  balaie(2);
  souffle(1);
  releve();
  marche(
    [
      [-0.25, 1.3, 215],
      [-0.55, 1.15, 215],
      [-0.8, 0.8, 190],
      [-0.85, 0.45, 165],
      [-0.65, 0.12, 120],
      [-0.35, -0.05, 65],
      [-0.1, -0.04, 20],
      [0, 0, 0],
      [0, 0, 0],
    ],
    A,
  );
  va(0.7, { ...debout, tete: [0, 0, 0] });
  return { cles, ev: ev.sort((a, b) => a[0] - b[0]), choses, duree: Math.round(t * IPS) / IPS, debouts };
})();
const lit = courbes(cles),
  CLIP = pantin('fouille', cles, {
    duree,
    ips: IPS,
    bruit(P, s) {
      const w = Math.sin((s / duree) * 2 * pi * Math.round(duree / 3.1));
      P.dos = [P.dos[0] + w * 0.8, P.dos[1], P.dos[2]];
    },
  });
export const DUREE = duree;

/* ---------- Le trou et le tas : un par personne, chacun sa forme ---------- */
const NT = 10,
  formes = new Map();
let mat = null,
  matP = null;
const libres = [],
  TERRE = ['#94805e', '#7a6648', '#b09a74'];
function forme(k) {
  if (formes.has(k)) return formes.get(k);
  const r = alea(63 + k * 7),
    C = new THREE.Color(),
    H = Array.from({ length: 4096 }, () => r()),
    h = (x, y) => H[(((x * 57 + y * 131) % 4096) + 4096) % 4096],
    bruit = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = lisse(x - i),
        v = lisse(y - j);
      return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
    };
  const motte = new THREE.IcosahedronGeometry(1, 1),
    q = motte.attributes.position,
    nq = q.count;
  const fait = (profil, rx, rz, NM, couleur) => {
    const P = [],
      K = [],
      I = [],
      NR = 22,
      NA = 64,
      haut = (d, a, x, z) =>
        profil(d) +
        ((bruit(x * 11 + 40, z * 11 + 7) - 0.5) * 0.05 + (bruit(x * 31 + 90, z * 31 + 60) - 0.5) * 0.03) *
          lisse((1 - d) * 5) *
          (0.4 + d);
    const pt = (d, a) => {
      const bord = 1 + 0.4 * (bruit(Math.cos(a) * 2.4 + 20, Math.sin(a) * 2.4 + 20) - 0.5) * d,
        x = Math.cos(a) * d * bord,
        z = Math.sin(a) * d * bord;
      return [x * rx, haut(d, a, x, z), z * rz, x, z];
    };
    for (let i = 0; i <= NR; i++)
      for (let j = 0; j <= NA; j++) {
        const d = i / NR,
          [x, y, z, u, v] = pt(d, ((j % NA) / NA) * 2 * pi);
        P.push(x, y, z);
        couleur(C, d, bruit(u * 3 + 9, v * 3 + 9), bruit(u * 11 + 40, v * 11 + 7), bruit(u * 31 + 90, v * 31 + 60));
        K.push(C.r, C.g, C.b);
        if (i < NR && j < NA) {
          const o = i * (NA + 1) + j;
          I.push(o, o + 1, o + NA + 1, o + 1, o + NA + 2, o + NA + 1);
        }
      }
    for (let m = 0; m < NM; m++) {
      const a = r() * 6.28,
        d = 0.25 + Math.sqrt(r()) * 0.85,
        [x, y, z] = pt(Math.min(1, d), a),
        f = d > 1 ? d : 1,
        e = 0.007 + r() ** 3 * 0.03,
        o = P.length / 3,
        w = r() * 6;
      C.set('#b08c56').multiplyScalar(0.6 + r() * 0.5);
      for (let i = 0; i < nq; i++) {
        const g = 0.78 + 0.4 * h(Math.round(q.getX(i) * 9) + 31 + m, Math.round(q.getY(i) * 9 + q.getZ(i) * 23) + 17),
          X = q.getX(i) * e * g,
          Z = q.getZ(i) * e * g;
        P.push(
          x * f + X * Math.cos(w) + Z * Math.sin(w),
          Math.max(0, y) + e * 0.3 + q.getY(i) * e * g * 0.8,
          z * f - X * Math.sin(w) + Z * Math.cos(w),
        );
        K.push(C.r, C.g, C.b);
        I.push(o + i);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  };
  const tas = fait(
    (d) => (1 - d) ** 1.25 * 0.25 - 0.02 * d,
    0.56,
    0.48,
    60,
    (c, d, a, b, e) => c.set(e > 0.72 ? '#c2a06a' : '#a07c4c').multiplyScalar(0.62 + 0.3 * a + 0.34 * b),
  );
  const creux = fait(
    (d) =>
      d < 0.66
        ? 0.012 + 0.062 * lisse((d - 0.3) / 0.36)
        : 0.074 * (1 - lisse((d - 0.66) / 0.34)) - 0.02 * lisse((d - 0.8) / 0.2),
    0.5,
    0.43,
    34,
    (c, d, a, b, e) =>
      c
        .set('#241810')
        .lerp(C2.set(e > 0.7 ? '#c2a06a' : '#a88453'), lisse((d - 0.26) / 0.4))
        .multiplyScalar(0.7 + 0.3 * a + 0.25 * b),
  );
  const v = { tas, creux };
  formes.set(k, v);
  return v;
}
const C2 = new THREE.Color();
let trouvailles = null;
function lesTrouvailles() {
  // deux pierres, un bout de racine, un tesson : rien qui ressemble à un objet du jeu
  const r = alea(91),
    dur = (n, sx, sy, sz, teinte) => {
      const g = new THREE.IcosahedronGeometry(1, 5),
        p = g.attributes.position,
        K = [],
        c = new THREE.Color(),
        B = Array.from({ length: n }, () => {
          const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
          return [v, 0.62 + r() * 0.3];
        }),
        v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        let m = 1;
        for (const [b, d] of B) {
          const k = v.dot(b);
          if (k > d) m = Math.min(m, d / k);
        }
        const w = Math.sin(v.x * 21 + v.y * 13) * Math.sin(v.z * 19 - v.y * 9) * 0.012;
        p.setXYZ(i, v.x * (m + w) * sx, v.y * (m + w) * sy, v.z * (m + w) * sz);
        c.set(teinte).multiplyScalar(0.78 + (m - 0.6) * 0.5 + w * 9);
        K.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
      g.computeVertexNormals();
      return g;
    };
  const racine = (() => {
    const P = [],
      K = [],
      I = [],
      c = new THREE.Color(),
      branche = (p, d, l, e, n) => {
        const o = P.length / 3;
        let q = p.clone(),
          v = d.clone();
        for (let i = 0; i <= n; i++) {
          const x = new THREE.Vector3(0, 0, 1).cross(v).normalize(),
            y = v.clone().cross(x),
            w = e * (1 - (i / n) * 0.75) * (0.85 + r() * 0.3);
          for (let j = 0; j <= 7; j++) {
            const a = ((j % 7) / 7) * 2 * pi,
              m = w * (0.8 + (0.35 * ((j * 5) % 7)) / 7);
            P.push(
              q.x + (x.x * Math.cos(a) + y.x * Math.sin(a)) * m,
              q.y + (x.y * Math.cos(a) + y.y * Math.sin(a)) * m,
              q.z + (x.z * Math.cos(a) + y.z * Math.sin(a)) * m,
            );
            c.set(j % 3 ? '#5c4632' : '#7d6448').multiplyScalar(0.75 + r() * 0.4);
            K.push(c.r, c.g, c.b);
            if (i < n && j < 7) {
              const k = o + i * 8 + j;
              I.push(k, k + 8, k + 1, k + 1, k + 8, k + 9);
            }
          }
          if (n > 6 && (i === 5 || i === 8))
            branche(
              q.clone(),
              v
                .clone()
                .add(new THREE.Vector3((r() - 0.5) * 2.4, 0.1, (r() - 0.5) * 2.4))
                .normalize(),
              l * 0.4,
              w * 0.6,
              5,
            );
          q = q.clone().addScaledVector(v, l / n);
          v.add(new THREE.Vector3((r() - 0.5) * 0.55, 0, (r() - 0.5) * 0.55)).normalize();
        }
      };
    branche(new THREE.Vector3(0, 0.13, 0), new THREE.Vector3(0.05, -1, 0.05).normalize(), 0.46, 0.02, 12);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  })();
  const tesson = (() => {
    const g = new THREE.BoxGeometry(1, 1, 1, 12, 9, 2),
      p = g.attributes.position,
      K = [],
      c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        a = x * 1.5 * (1 - 0.35 * (y + 0.5) + 0.1 * Math.sin(y * 17)),
        R = 0.075 + z * 0.009;
      p.setXYZ(i, Math.sin(a) * R, y * 0.085 + 0.012 * Math.sin(x * 14), Math.cos(a) * R - 0.07);
      c.set(Math.abs(y - 0.2) < 0.08 ? '#7a4a30' : '#b0764e').multiplyScalar(
        0.8 + 0.3 * Math.abs(Math.sin(x * 40 + y * 31)),
      );
      K.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.computeVertexNormals();
    return g;
  })();
  return {
    pierre: dur(16, 0.125, 0.085, 0.105, '#a08e74'),
    caillou: dur(12, 0.095, 0.07, 0.08, '#8f8272'),
    racine,
    tesson,
  };
}
function chantier(k) {
  mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  matP ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  trouvailles ||= lesTrouvailles();
  const f = forme(k),
    g = new THREE.Group(),
    maille = (q, m) => {
      const o = new THREE.Mesh(q, m);
      o.castShadow = o.receiveShadow = true;
      return o;
    },
    tas = maille(f.tas, mat),
    creux = maille(f.creux, mat),
    P = Object.fromEntries(
      Object.entries(trouvailles).map(([n, q]) => {
        const o = maille(q, matP);
        o.visible = false;
        return [n, o];
      }),
    );
  tas.position.set(TAS[0], 0, TAS[1]);
  creux.position.set(TROU[0], 0, TROU[1]);
  g.add(tas, creux, ...Object.values(P));
  scene.add(g);
  return { k, g, tas, creux, P };
}

/* ---------- Faire vivre ---------- */
const places = new Map(),
  V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  HAUT = new THREE.Vector3(0, 1, 0),
  N = new THREE.Vector3(),
  X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  M = new THREE.Matrix4();
export const phase = (c, x = 0, y = 0) => (c.id * 37.7 + x * 23.3 + y * 41.9 + duree * 20) % duree; // chacun commence ailleurs, et ailleurs sur chaque case
// Celui qu'on voit s'y mettre commence debout, d'un côté ou de l'autre du trou
export const depart = (c, x = 0, y = 0) => debouts[Math.abs(c.id + x * 3 + y * 5) % debouts.length];
export function prepare(c) {
  ajouteGestes(c.corpsN, [CLIP]);
}
function chose(F, o, s) {
  // la trouvaille suit les mains, puis tombe ou se pose, et la terre la recouvre
  const { k, t0, t1, fin, jete, main = 'D' } = o,
    m = F.P[k];
  const la = s > t0 - 0.05 && s < fin;
  if (m.visible !== la) m.visible = la;
  if (!la) return;
  const u = Math.min(s, t1),
    p = lit(u),
    e = F.ech,
    D = p.D,
    G = p.G,
    deux = k !== 'tesson' && !(jete && u > t1 - 0.75);
  X.set(...(deux ? G.map((x, i) => x - D[i]) : [1, 0, 0]));
  V.set(...(deux ? D.map((x, i) => (x + G[i]) / 2) : p[main])).multiplyScalar(e);
  if (k === 'racine') {
    Y.set(...p[main + 'U']).normalize();
    Q.setFromUnitVectors(HAUT, Y);
  } else if (k === 'tesson') {
    Y.set(...p[main + 'U']).normalize();
    Z.set(...p[main + 'F']);
    X.crossVectors(Y, Z).normalize();
    Z.crossVectors(X, Y);
    Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    V.addScaledVector(Z, 0.045 * e);
  } else {
    X.y *= 0.5;
    X.normalize();
    Z.crossVectors(X, HAUT).normalize();
    Y.crossVectors(Z, X);
    Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  if (s > t1) {
    const w = s - t1;
    if (jete) {
      const v = Math.min(1, w / 0.62);
      V.lerp(N.set(jete[0], 0.02, jete[2]), v);
      V.y += 4 * 0.3 * v * (1 - v);
      Q.multiply(new THREE.Quaternion().setFromAxisAngle(N.set(0.3, 0.2, 1).normalize(), 5 * v));
    } else if (k === 'tesson') {
      const v = Math.min(1, w / 0.2);
      V.y += (0.012 - V.y) * v * v;
      Q.slerp(new THREE.Quaternion().setFromAxisAngle(N.set(1, 0, 0), -pi / 2), v);
    } else V.y -= Math.min(0.06, 4.9 * w * w);
    V.y -= 0.16 * lisse((s - fin + 3) / 3);
  }
  m.position.copy(V);
  m.quaternion.copy(Q);
  m.scale.setScalar(e);
}
// L : ceux qui fouillent, [citoyen, instant dans la boucle]. Dix trous au plus, les plus proches du regard ; un
// trou reste tant qu'on n'est pas loin
export function chantiers(dt, L) {
  const d2 = (c) => (c.pos.x - cam.position.x) ** 2 + (c.pos.z - cam.position.z) ** 2,
    vus = L.filter(([c]) => d2(c) < 110 * 110)
      .sort((a, b) => d2(a[0]) - d2(b[0]))
      .slice(0, NT),
    actifs = new Set(vus.map(([c]) => c.id));
  for (const [id, F] of places) {
    const c = F.c,
      loin = Math.hypot(c.pos.x - F.x, c.pos.z - F.z);
    if (actifs.has(id) && loin < 0.3) continue;
    if (loin > 40 || actifs.has(id) || places.size > NT) {
      F.g.visible = false;
      libres.push(F);
      places.delete(id);
    } else for (const o of Object.values(F.P)) o.visible = false;
  }
  for (const [c, s] of vus) {
    let F = places.get(c.id);
    if (!F) {
      const i = libres.findIndex((f) => f.k === c.id % 4),
        x = c.pos.x,
        z = c.pos.z;
      F = Object.assign(i >= 0 ? libres.splice(i, 1)[0] : chantier(c.id % 4), {
        c,
        x,
        z,
        cap: c.but ?? c.cap,
        w: 40 * lisse(c.deja || 0),
        s,
        ech: (c.taille * corps[c.corpsN].rest[0][7]) / IC.H[corps[c.corpsN].sexe],
      });
      places.set(c.id, F);
      F.g.visible = true;
      const y = sol(x, z),
        e = 0.5;
      Q.setFromUnitVectors(
        HAUT,
        N.set(sol(x - e, z) - sol(x + e, z), 2 * e, sol(x, z - e) - sol(x, z + e)).normalize(),
      );
      F.g.position.set(x, y, z);
      F.g.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(HAUT, F.cap));
    }
    const S = Math.sin(F.cap),
      K = Math.cos(F.cap);
    for (const [t, [x, y, z], n, o] of ev)
      if (F.s <= s ? t > F.s && t <= s : t > F.s || t <= s) {
        F.w += n / 13;
        if (d2(c) > 45 * 45) continue;
        const e = F.ech,
          wx = F.x + (x * K + z * S) * e,
          wz = F.z + (-x * S + z * K) * e,
          cap = F.cap + (o.vers * pi) / 180;
        jette(wx, sol(wx, wz) + y * e, wz, cap, {
          n,
          v: o.v,
          haut: o.haut + 0.5,
          large: o.large || 0.5,
          e: o.e || 0.02,
          couleurs: TERRE,
        });
      }
    F.s = s;
    const g = 1 - Math.exp(-F.w / 10),
      a = 0.35 + 0.65 * g,
      b = 0.5 + 0.5 * g;
    F.tas.scale.set(a, 0.25 + 0.75 * g, a);
    F.creux.scale.set(b, 0.5 + 0.5 * g, b);
    for (const o of choses) chose(F, o, s);
  }
}
export const essai = {
  get places() {
    return places;
  },
  prepare,
  duree,
  cles,
  ev,
  choses,
  debouts,
};
