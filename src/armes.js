// Une attaque : l'arme sort, le zombie arrive ou se jette sur vous, le geste propre à l'arme (armes-gestes.js), ce
// qu'elle projette, ce que le zombie encaisse, sa chute.
import * as THREE from 'three';
import { sol } from './base.js';
import { voieLibre } from './emprises.js';
import { ajouteGestes, corps } from './gens.js';
import { tenus } from './objets3d.js';
import { jette } from './gestes.js';
import { pantin, courbes, manques, PAUME } from './pantin.js';
import { GESTES, REACTIONS, DEBOUT } from './armes-gestes.js';
import {
  effetsDans,
  etincelles,
  jetEau,
  gerbeEau,
  bouffee,
  trait,
  fouet,
  animeEffets,
  rangeEffets,
} from './armes-effets.js';

const V = THREE.Vector3,
  V0 = new V(),
  HAUT = new V(0, 1, 0),
  lisse = (x) => {
    const k = Math.max(0, Math.min(1, x));
    return k * k * (3 - 2 * k);
  },
  borne = (v, a, b) => Math.max(a, Math.min(b, v));
const SORT = 0.5,
  GARDE = 1.2,
  RANGE = 0.5,
  MAIN = 23; // sortir l’arme, attendre le zombie, la ranger ; os de la main droite dans clips.json

/* ---------- Le geste entier : sortir l'arme, la garde qui respire, le coup, ranger ---------- */
function clipArme(k, A) {
  const g = A.cles[0][1],
    f = Object.assign({}, ...A.cles.map((c) => c[1])),
    deux = !!g.tient,
    bas = A.prend === 'sol',
    pris = A.prend === 'pousse',
    garde = { ...DEBOUT, ...g, gl: g.gl ?? 0 };
  const main = bas
    ? {
        D: [g.D[0], 0.36, 0.44],
        ...(deux ? {} : { G: DEBOUT.G }),
        b: [0, -0.32, -0.1],
        bo: [18, 0, 0],
        dos: [44, 0, 0],
        tete: [-20, 0, 0],
        ...(deux ? { tient: g.tient, gl: 1 } : {}),
      }
    : pris
      ? { b: [0, -0.1, -0.04] }
      : { D: [-0.27, 0.95, -0.17], DU: [0, -0.2, 1], DF: [0, -1, 0], dos: [4, -6, 0] };
  const part = !!(A.lance || A.bete || A.bascule),
    S0 = SORT + GARDE,
    L = [
      [
        0,
        {
          ...garde,
          ...(pris ? {} : DEBOUT),
          ...(deux ? { tient: g.tient, tU: g.tU, tF: g.tF, gl: g.gl } : {}),
          ...main,
        },
      ],
      [SORT * 0.5, { pD: garde.pD }],
      [SORT, garde],
      [S0, garde],
      ...A.cles.map(([t, p]) => [t + S0, p]).filter(([t]) => t > S0),
    ];
  for (const x of L) for (const c of ['tU', 'tF', 'tient', 'vib']) if (x[1][c] === undefined) delete x[1][c];
  const fin = { ...DEBOUT, ...Object.fromEntries(Object.entries(f).filter(([n]) => !(n in DEBOUT))) },
    F = S0 + A.fin;
  delete fin.gl;
  delete fin.tient;
  delete fin.tU;
  delete fin.tF;
  if (!part) {
    L.push([
      F + RANGE * 0.7,
      bas ? { b: main.b, bo: main.bo, dos: main.dos, tete: main.tete, D: main.D } : { ...main },
    ]);
    if (bas) L.push([F + RANGE * 1.3, { dos: main.dos, D: main.D, pD: DEBOUT.pD, pG: DEBOUT.pG }]);
    else L.push([F + RANGE, { pD: DEBOUT.pD, pG: DEBOUT.pG, bo: DEBOUT.bo, b: DEBOUT.b, tete: DEBOUT.tete }]);
  }
  const duree = F + (part ? 0.1 : bas ? RANGE * 1.3 : RANGE),
    ix = A.vib;
  return {
    duree,
    e: pantin(
      'arme_' + k,
      L.map(([t, p]) => [t, Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined))]).sort(
        (a, b) => a[0] - b[0],
      ),
      {
        duree: duree + 1 / 24,
        bruit(P, s) {
          if (s > SORT && s < S0) {
            const w = Math.sin(((s - SORT) / GARDE) * 2 * Math.PI);
            P.dos = [P.dos[0] + w * 0.9, P.dos[1], P.dos[2]];
            P.D = [P.D[0], P.D[1] + w * 0.006, P.D[2]];
          }
          if (ix && s > S0 + ix[0] && s < S0 + ix[1]) {
            const a = s * 97,
              d = [Math.sin(a), Math.sin(a * 1.7 + 1), Math.sin(a * 1.31 + 2)];
            P.D = P.D.map((x, i) => x + d[i] * ix[2]);
            P.dos = [P.dos[0] + d[1] * 0.5, P.dos[1] + d[0] * 0.5, P.dos[2]];
            P.tete = P.tete.map((x, i) => x + d[i] * 0.8);
          }
        },
      },
    ),
  };
}
const faits = new Map(),
  geste = (k) => {
    if (!faits.has(k)) faits.set(k, clipArme(k, GESTES[k]));
    return faits.get(k);
  };
// Le pas en arrière du zombie qu'on a manqué : ses pieds restent à leur place pendant que le corps recule
const RECULE = { d: 0.95, r: 0.62 },
  avanceR = (t) => RECULE.r * lisse(t / RECULE.d);
function clipRecule() {
  const p = courbes([
    [0, { b: [0, 0, 0], dos: [0, 0, 0], tete: [0, 0, 0] }],
    [0.18, { b: [0, -0.03, 0.02], dos: [-9, 0, 0], tete: [6, 0, 8] }],
    [0.6, { b: [0, -0.04, 0], dos: [6, 5, -4], tete: [-8, 0, -6] }],
    [1.1, { b: [0, 0, 0], dos: [0, 0, 0], tete: [0, 0, 0] }],
  ]);
  const pied = (x, z0, a, b, t, ya) => {
    const w = lisse((t - a) / (b - a));
    return [
      x,
      0.1 * Math.sin(Math.PI * borne((t - a) / (b - a), 0, 1)),
      z0 - RECULE.r * w + avanceR(t),
      ya,
      14 * Math.sin(Math.PI * w),
    ];
  };
  return pantin(
    'z_recule',
    (t) => ({ ...p(t), pD: pied(-0.12, -0.05, 0.06, 0.48, t, -12), pG: pied(0.12, 0.05, 0.42, 0.9, t, 12) }),
    { duree: 1.2, ips: 20, de: 'repos0' },
  );
}
const reactions = [
  ...Object.entries(REACTIONS).map(([n, L]) => pantin('z_' + n, L, { duree: 1.15, ips: 20, de: 'repos0' })),
  clipRecule(),
];

/* ---------- L'objet en main : le modèle de la banque, sans ce qui traîne à côté ---------- */
const objets = new Map(),
  boite = new THREE.Box3();
function morceaux(g) {
  // triangles qui se tiennent, regroupés par la place de leurs sommets
  const p = g.attributes.position,
    I = g.index.array,
    m = new Map(),
    R = Array.from({ length: p.count }, (_, i) => {
      const c = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 4000)).join();
      if (!m.has(c)) m.set(c, i);
      return m.get(c);
    }),
    t = (i) => {
      while (R[i] !== i) i = R[i] = R[R[i]];
      return i;
    };
  for (let i = 0; i < I.length; i += 3) {
    const a = t(I[i]);
    R[t(I[i + 1])] = a;
    R[t(I[i + 2])] = t(a);
  }
  const L = new Map();
  for (let i = 0; i < p.count; i++) {
    const r = t(i);
    if (!L.has(r)) L.set(r, []);
    L.get(r).push(i);
  }
  return [...L.values()].map((s) => {
    const b = new THREE.Box3();
    s.forEach((i) => b.expandByPoint(V0.fromBufferAttribute(p, i)));
    return { s, b, c: b.getCenter(new V()) };
  });
}
function objet(k) {
  if (objets.has(k)) return objets.get(k);
  const q = tenus.get(k),
    A = GESTES[k];
  if (!q || !(A.prise || A.pose || A.bascule)) return null;
  const o = new THREE.Group(),
    tout = new THREE.Box3();
  const L = q.L.map((g0) => {
    const g = g0.clone(),
      M = morceaux(g);
    let otes = new Set();
    if (A.ote) otes = new Set(M.filter((m) => A.ote(m.c.x, m.c.y, m.c.z)).flatMap((m) => m.s));
    if (A.seul) {
      const v = (m) => {
          const s = m.b.getSize(V0);
          return s.x * s.y * s.z;
        },
        x = M.reduce((a, b) => (v(b) > v(a) ? b : a));
      otes = new Set(M.filter((m) => m !== x).flatMap((m) => m.s));
    }
    if (otes.size) g.setIndex([...g.index.array].filter((_, i, T) => !otes.has(T[i - (i % 3)])));
    if (A.plie) {
      const [q2, hx, hz, a] = A.plie,
        m = q2 === 'L' ? (c) => c.x > 0.05 && c.z > -0.02 : (c) => c.x > 0.02 && c.z < -0.03,
        R = (a * Math.PI) / 180,
        P = g.attributes.position,
        N = g.attributes.normal;
      for (const { s, c } of M)
        if (m(c))
          for (const i of s)
            for (const [T, x0, z0] of [
              [P, hx, hz],
              [N, 0, 0],
            ]) {
              const x = T.getX(i) - x0,
                z = T.getZ(i) - z0;
              T.setX(i, x0 + x * Math.cos(R) + z * Math.sin(R));
              T.setZ(i, z0 - x * Math.sin(R) + z * Math.cos(R));
            }
    }
    const garde = new Set(g.index.array);
    for (const i of garde) tout.expandByPoint(V0.fromBufferAttribute(g.attributes.position, i));
    return g;
  });
  for (const g of L) {
    const m = new THREE.Mesh(g, q.m);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    o.add(m);
  }
  o.matrixAutoUpdate = false;
  const c = tout.getCenter(new V()),
    t = tout.getSize(new V());
  let p = A.prise;
  if (p === 'cotes') p = { p: [tout.min.x + 0.02, c.y, c.z], u: [0, 1, 0], f: [0, 0, 1] };
  if (p) p = { ...p, p: p.p.map((x, i) => x ?? c.getComponent(i)) };
  const u = p && new V(...p.u).normalize(),
    f = p && new V(...p.f),
    n = p && new V().crossVectors(u, f).normalize();
  if (p) f.crossVectors(n, u);
  const base =
    p &&
    new THREE.Matrix4()
      .makeBasis(u, f, n)
      .setPosition(...p.p)
      .invert();
  const r = { o, c, t, base, bout: new V(...(A.bout || [c.x, c.y, c.z])) };
  objets.set(k, r);
  return r;
}
const NL = 504,
  lit = THREE.DataUtils.fromHalfFloat; // 42 os × 12 demi-flottants par ligne
function osDe(T, os, M) {
  // la même moyenne que sur la carte graphique
  const {
      aA: { array: a },
      aB: { array: b },
    } = T.a,
    m = new Float64Array(12),
    ajoute = (l, w) => {
      if (w < 0.001) return;
      const o = l * NL + os * 12;
      for (let i = 0; i < 12; i++) m[i] += lit(T.c.T[o + i]) * w;
    };
  ajoute(a[0], (1 - a[2]) * (1 - a[3]));
  ajoute(a[1], a[2] * (1 - a[3]));
  ajoute(b[0], (1 - b[2]) * a[3]);
  ajoute(b[1], b[2] * a[3]);
  return M.set(...m, 0, 0, 0, 1);
}
// Repère du creux de la main droite, dans le corps au repos : pouce, doigts, paume
function paume(c) {
  if (c.paume) return c.paume;
  const at = (b) => new V(c.rest[b][3], c.rest[b][7], c.rest[b][11]),
    h = at(MAIN),
    f = at(MAIN + 5)
      .sub(h)
      .normalize(),
    u = at(MAIN + 3).sub(at(MAIN + 9));
  u.addScaledVector(f, -u.dot(f)).normalize();
  const n = new V().crossVectors(u, f);
  return (c.paume = new THREE.Matrix4()
    .makeBasis(u, f, n)
    .setPosition(h.addScaledVector(f, PAUME[0]).addScaledVector(n, PAUME[1])));
}
const Mo = new THREE.Matrix4(),
  Mb = new THREE.Matrix4(),
  UN = new V(1, 1, 1),
  E = new THREE.Euler();
const mainDe = (T, M) => {
  T.m.updateMatrix();
  return M.copy(T.m.matrix)
    .multiply(osDe(T, MAIN, Mo))
    .multiply(paume(T.c));
};
// La place de l'objet est refaite au moment de dessiner : après le corps, quelle que soit la scène
function suit(B) {
  const { A, T, ob, coup: s } = B,
    o = ob.o,
    M = o.matrixWorld;
  if (B.pos) M.copy(B.pos);
  else if (A.bascule) {
    const { z, bord, t0, t1 } = A.bascule,
      u = borne((s - t0) / (t1 - t0), 0, 1),
      a = (Math.PI / 2) * (u < 0.45 ? u * u * 1.1 : 0.2228 + (u - 0.45) * 0.99 + (u - 0.45) ** 2 * 0.77);
    T.m.updateMatrix();
    M.copy(T.m.matrix)
      .multiply(Mo.makeTranslation(0, 0, z + bord))
      .multiply(Mb.makeRotationX(Math.min(a, Math.PI / 2)))
      .multiply(Mo.makeTranslation(0, 0, -bord));
  } else if (A.pose) {
    T.m.updateMatrix();
    M.copy(T.m.matrix).multiply(Mo.makeTranslation(A.pose[0], 0, A.pose[1]));
    M.elements[13] = sol(M.elements[12], M.elements[14]);
  } else {
    mainDe(T, M).multiply(ob.base);
    if (A.roule) M.elements[13] = B.y0 = sol(M.elements[12], M.elements[14]);
  }
  if (B.taille < 1) M.scale(V0.setScalar(Math.max(0.001, B.taille)));
  for (const m of o.children) m.matrixWorld.copy(M);
}

/* ---------- Le combat ---------- */
// z : le zombie ; c : le citoyen ; tue : faux si le coup ne suffit pas (il s’arrête alors un peu plus loin, et le
// coup est trop court) ; arme : clé d'ARMES ; casse : l'arme se casse ; autres : ceux qui tombent avec lui
export function engage(z, c, camera, { tue, arme = 'inconnu', casse = false, autres = [] }) {
  const T = c.T || c.t,
    k = GESTES[arme] ? arme : 'inconnu',
    A = GESTES[k],
    G = geste(k);
  let dx = z.x - c.pos.x,
    dz = z.z - c.pos.z,
    d = Math.hypot(dx, dz),
    sort = false;
  if (d > 7 || !voieLibre(z.x, z.z, c.pos.x, c.pos.z)) {
    sort = true;
    d = 4.2;
    let a = Math.atan2(camera.x - c.pos.x, camera.z - c.pos.z) - 1.3;
    for (let i = 0; i < 9 && !voieLibre(c.pos.x + Math.sin(a) * d, c.pos.z + Math.cos(a) * d, c.pos.x, c.pos.z); i++)
      a -= 0.7;
    dx = Math.sin(a) * d;
    dz = Math.cos(a) * d;
    z.x = c.pos.x + dx;
    z.z = c.pos.z + dz;
  }
  ajouteGestes(T.nom, [G.e]);
  ajouteGestes(z.T.nom, reactions);
  effetsDans(T.m.parent);
  rangeEffets();
  z.cap = Math.atan2(-dx, -dz);
  z.chute = A.chute || 0.62;
  const ob = objet(k);
  const B = {
    z,
    c,
    T,
    A,
    k,
    ob,
    tue,
    casse,
    autres,
    t: 0,
    d,
    da: A.d + (tue || A.lance || A.tir || A.jet || A.rayon || A.bete ? 0 : 0.36),
    sort,
    s: 0,
    coup: -1,
    frappe: -1,
    touche: false,
    apres: 0,
    face: Math.atan2(dx, dz),
    v: 1.75,
    clip: 'arme_' + k,
    fin: SORT + GARDE + A.fin,
    duree: G.duree,
    ev: [...(A.ev || [])],
    taille: 1,
    lourd: !!A.lance?.sol && !!ob && Math.min(ob.t.x, ob.t.y, ob.t.z) > 0.22,
    x0: z.x,
    z0: z.z,
  };
  if (ob) {
    T.m.parent.add(ob.o);
    ob.o.visible = true;
    ob.o.updateMatrixWorld = () => suit(B);
  }
  return (essai.B = B);
}
const recule = (B) => Math.max(B.A.recul ?? 0.5, B.lourd || B.A.bascule ? 0.95 : 0); // un gros objet reçu de plein fouet : il est renversé en arrière, pas dedans
const HAUTEUR = { crane: 1.72, tete: 1.58, cou: 1.44, torse: 1.26, ventre: 1.06, jambes: 0.42, pieds: 0.06 };
const cible = (B, ou = B.A.sur) => {
  const { z } = B,
    e = z.s || 1,
    r = B.tue ? 0 : 0.42;
  return new V(
    z.x - Math.sin(B.face) * 0.1 + Math.cos(B.face) * r,
    sol(z.x, z.z) + HAUTEUR[ou] * e,
    z.z - Math.cos(B.face) * 0.1 - Math.sin(B.face) * r,
  );
};
const bout = (B, p = B.ob?.bout) =>
  B.ob ? (suit(B), p.clone().applyMatrix4(B.ob.o.matrixWorld)) : new V().setFromMatrixPosition(mainDe(B.T, Mb));
const sang = (p, cap, n, v = 2.6) =>
    n > 0 &&
    jette(p.x, p.y, p.z, cap, { n, v, haut: 1.7, large: 0.8, e: 0.022, couleurs: ['#5a0c08', '#3a0705', '#7a120c'] }),
  terre = (p, cap, n = 16) => {
    jette(p.x, p.y + 0.05, p.z, cap, { n, v: 1.5, haut: 1.1, large: 3, e: 0.024, couleurs: ['#a98a58', '#8a6842'] });
    bouffee(p, { n: 3, large: 0.5, e1: 0.55, op: 0.32, vie: 0.8, couleur: '#b79a6c' });
  };
const FX = {
  poussiere: (B) => terre(cible(B, 'pieds'), B.face),
  choc: (B) => {
    terre(cible(B, 'pieds'), B.face, 22);
    B.secousse = 1;
  },
  pique: (B) => B.tue && sang(cible(B), B.face + Math.PI, 3, 1),
  taille: (B) => B.tue && sang(cible(B), B.face + 1.4, 8, 2),
  embrase: (B) => {
    const p = B.tue ? cible(B) : bout(B);
    bouffee(p, { n: 3, large: 0.16, e0: 0.08, e1: 0.26, vie: 0.5, op: -0.9, couleur: '#2a2320', monte: 0.9 });
    etincelles(p, B.face, { n: 8, v: 1.6, pente: 1.1 });
  },
  etincelle: (B) => {
    const p = B.vol?.p || cible(B);
    etincelles(p, B.face + Math.PI, { n: 18, couleurs: ['#bfe4ff', '#ffffff', '#ffd080'] });
  },
  arc: (B) => {
    const p = B.tue ? cible(B) : bout(B);
    etincelles(p, B.face + Math.random() * 6, {
      n: 7,
      v: 1.8,
      e: 0.006,
      vie: 0.16,
      g: 1,
      long: 0.03,
      couleurs: ['#9fd4ff', '#ffffff', '#5aa8ff'],
      f: 4,
    });
  },
  moteur: (B) => bouffee(bout(B, B.ob?.c), { n: 3, large: 0.2, e1: 0.3, couleur: '#6a655e', op: 0.35 }),
  crachote: (B) => bouffee(bout(B, B.ob?.c), { n: 1, e1: 0.16, couleur: '#5a554e', op: 0.4 }),
  scie: (B) => {
    const p = B.tue ? cible(B) : bout(B);
    if (B.tue) {
      sang(p, B.face + Math.PI + (Math.random() - 0.5) * 2, 7, 2.2);
      bouffee(p, { n: 1, e0: 0.06, e1: 0.24, vie: 0.35, couleur: '#5a0c08', op: 0.55, monte: 0.1 });
    }
    etincelles(p, B.face + 2, { n: 4, v: 2 });
    bouffee(bout(B, B.ob?.c), { n: 1, e1: 0.22, couleur: '#77716a', op: 0.22 });
  },
  hache: (B) => {
    const p = cible(B, 'jambes');
    if (B.tue) sang(p, B.face + (Math.random() < 0.5 ? 1.5 : -1.5), 10, 3);
    terre(cible(B, 'pieds'), B.face + 1.5, 5);
  },
  melange: (B) => B.tue && sang(cible(B), Math.random() * 6.28, 5, 1.7),
  bouche: (B) => {
    const p = bout(B);
    etincelles(p, B.face, { n: 9, v: 3, pente: 0.1, vie: 0.14 });
    bouffee(p, {
      n: 2,
      e0: 0.04,
      e1: 0.2,
      vie: 0.5,
      couleur: '#cfc8bc',
      op: 0.45,
      vx: Math.sin(B.face) * 0.8,
      vz: Math.cos(B.face) * 0.8,
    });
  },
  fumee: (B) => {
    for (const x of [0.3, 0.7])
      bouffee(bout(B), {
        n: 1,
        e0: 0.02,
        e1: 0.13,
        vie: 0.9,
        couleur: '#d6d0c6',
        op: 0.4 * x + 0.2,
        monte: 0.5,
        vx: Math.sin(B.face) * x,
        vz: Math.cos(B.face) * x,
      });
  },
  canon: (B) => {
    const p = bout(B);
    etincelles(p, B.face, { n: 22, v: 5, pente: 0.1, vie: 0.22 });
    bouffee(p, { n: 2, e0: 0.08, e1: 0.3, vie: 0.28, op: -1, couleur: '#4a4038' });
    bouffee(p, {
      n: 4,
      large: 0.2,
      e1: 0.5,
      vie: 0.9,
      couleur: '#bdb5a8',
      op: 0.5,
      vx: Math.sin(B.face) * 1.4,
      vz: Math.cos(B.face) * 1.4,
    });
    terre(new V(B.c.pos.x, B.c.pos.y, B.c.pos.z), B.face + Math.PI, 8);
    B.secousse = 1;
  },
  grille: (B) => {
    if (!B.tue) return;
    const p = cible(B, 'tete');
    bouffee(p, { n: 2, large: 0.08, e0: 0.03, e1: 0.2, vie: 0.9, couleur: '#8a837a', op: 0.45, monte: 0.7 });
    etincelles(p, B.face + Math.PI, { n: 3, v: 1 });
  },
  eau: (B) => {
    const p = cible(B);
    gerbeEau(p, B.face + Math.PI, { n: 14, v: 1.9 });
    if (B.tue) bouffee(p, { n: 1, large: 0.2, e1: 0.34, vie: 0.8, couleur: '#dfe6e2', op: 0.4, monte: 0.6 });
  },
  plouf: (B) => {
    const p = B.vol?.p || cible(B);
    gerbeEau(p, B.face, { n: 90, v: 3.2, large: 2.4 });
    bouffee(p, { n: 5, large: 0.5, e1: 0.55, vie: 1, couleur: '#dfe8e6', op: 0.42, monte: 0.5 });
    B.cache = true;
  },
  meche: (B) => etincelles(bout(B), Math.random() * 6, { n: 7, v: 1, vie: 0.25, pente: 1 }),
  explose: (B, pulpe) => {
    const p = B.vol?.p.clone() || cible(B, 'pieds');
    p.y = sol(p.x, p.z) + 0.35;
    B.cache = true;
    B.secousse = 1.6;
    bouffee(p, {
      n: 5,
      large: 0.7,
      e0: 0.25,
      e1: pulpe ? 1 : 1.35,
      vie: 0.55,
      op: -1,
      couleur: pulpe ? '#6a3208' : '#3a2a20',
      monte: 1.5,
    });
    bouffee(p, { n: 9, large: 1.3, e0: 0.3, e1: 1.5, vie: 1.9, couleur: '#6d6050', op: 0.55, monte: 1.1 });
    etincelles(p, 0, { n: 46, v: 7, large: 2.4, vie: 0.7, pente: 1.2 });
    jette(p.x, p.y, p.z, 0, {
      n: 40,
      v: 4.5,
      haut: 5,
      large: 3.14,
      e: 0.04,
      couleurs: pulpe ? ['#e8a020', '#c8421a', '#f0c850'] : ['#a98a58', '#8a6842', '#5a0c08'],
    });
    if (!pulpe) gerbeEau(p, 0, { n: 70, v: 5, large: 2.6 });
  },
  pulpe: (B) => FX.explose(B, true),
};
const DEBRIS = {
    small_knife: 'm',
    knife: 'm',
    swiss_knife: 'm',
    cutter: 'j',
    screw: 'm',
    can_opener: 'm',
    cutcut: 'm',
    wrench: 'm',
    bone: 'o',
    staff: 'b',
    torch_off: 'c',
    hurling_stick: 'b',
    chair_basic: 'b',
    chain: 'm',
  },
  TEINTES = {
    m: ['#8d9092', '#b0b4b6', '#5c5f61'],
    b: ['#8a6a45', '#a98658', '#64492d'],
    o: ['#cfc3a2', '#e2d9be', '#9c8f70'],
    j: ['#d8c04a', '#a8acae', '#3a3a3a'],
    c: ['#2c2622', '#4a3c30', '#1a1614'],
  };
function brise(B) {
  const p = bout(B),
    t = DEBRIS[B.k];
  if (!t) return;
  B.cache = true;
  jette(p.x, p.y, p.z, B.face + Math.PI, {
    n: t === 'b' || t === 'o' ? 26 : 12,
    v: 2.2,
    haut: 2.2,
    large: 1.8,
    e: t === 'b' || t === 'o' ? 0.03 : 0.014,
    couleurs: TEINTES[t],
  });
  if (t !== 'c') etincelles(p, B.face + Math.PI, { n: t === 'm' ? 12 : 0 });
  else bouffee(p, { n: 3, e1: 0.25, couleur: '#3a332c', op: 0.5 });
}

/* ---------- Ce qui quitte la main ---------- */
const Q0 = new THREE.Quaternion(),
  Q1 = new THREE.Quaternion(),
  P1 = new V(),
  centre = (B, p, q) => {
    P1.copy(B.ob.c).applyQuaternion(q);
    (B.pos ||= new THREE.Matrix4()).compose(V0.copy(p).sub(P1), q, UN);
  };
function detache(B, L) {
  suit(B);
  const p = new V(),
    q = new THREE.Quaternion();
  B.ob.o.matrixWorld.decompose(p, q, V0);
  p.copy(B.ob.c).applyMatrix4(B.ob.o.matrixWorld);
  B.vol = { ...L, t: 0, p0: p.clone(), p, q0: q, dur: Math.max(0.05, B.A.coup - (L.t ?? 0)) };
}
function vole(B, dt) {
  // lancé : une cloche jusqu'au zombie, puis il retombe à ses pieds
  const L = B.vol,
    f = B.face;
  L.t += dt;
  const u = Math.min(1, L.t / L.dur),
    a = cible(B),
    ax = new V(Math.cos(f), 0, -Math.sin(f));
  if (L.roule) a.y = sol(a.x, a.z) + B.ob.c.y * 0.9;
  const tour = Q0.setFromAxisAngle(ax, (L.spin?.[0] || 0) * L.t).multiply(
    Q1.setFromAxisAngle(HAUT, (L.spin?.[1] || 0) * L.t),
  );
  if (L.t <= L.dur) {
    L.p.lerpVectors(L.p0, a, u);
    L.p.y += 4 * L.haut * u * (1 - u);
    if (L.roule) L.p.y = Math.max(sol(L.p.x, L.p.z) + 0.1, L.p0.y + (a.y - L.p0.y) * Math.min(1, u * 4));
    L.a = a;
    centre(B, L.p, (L.q ||= new THREE.Quaternion()).copy(tour).multiply(L.q0));
    return;
  }
  L.a ||= a;
  L.q ||= L.q0.clone();
  if (!L.sol && B.tue) return;
  const r = L.t - L.dur,
    but = (L.but ||= new V(
      L.a.x + Math.sin(f) * (B.tue ? (B.lourd ? -0.3 : 0.15) : 1.4),
      0,
      L.a.z + Math.cos(f) * (B.tue ? (B.lourd ? -0.3 : 0.15) : 1.4),
    )),
    plat = B.k === 'iphone',
    h = plat ? 0.012 : Math.min(B.ob.t.x, B.ob.t.y, B.ob.t.z) / 2,
    bas = sol(but.x, but.z) + h,
    y = Math.max(bas, L.a.y + (B.lourd ? 0 : 1.2) * r - 4.9 * r * r),
    w = Math.min(1, (L.a.y - y) / Math.max(0.01, L.a.y - bas));
  L.p.set(L.a.x + (but.x - L.a.x) * Math.min(1, r * 2.4), y, L.a.z + (but.z - L.a.z) * Math.min(1, r * 2.4));
  if (!L.couche) {
    const X = new V(1, 0, 0),
      t = B.ob.t;
    L.couche = new THREE.Quaternion().setFromAxisAngle(HAUT, f + 0.4);
    if (!plat && t.y > Math.min(t.x, t.z))
      L.couche.multiply(new THREE.Quaternion().setFromAxisAngle(t.z <= t.x ? X : new V(0, 0, 1), Math.PI / 2));
    L.q1 = L.q.clone();
  }
  centre(B, L.p, Q0.slerpQuaternions(L.q1, L.couche, lisse(w * 1.1)));
  if (!L.pose && y === bas) {
    L.pose = true;
    if (!plat) terre(L.p.clone().setY(bas - h), f, 10);
  }
}
function court(B, dt) {
  // l'animal : il y va à sa façon, s'accroche, puis lâche prise
  const L = B.vol,
    { bete: A } = B.A,
    f = B.face,
    s = Math.sin(f),
    k = Math.cos(f);
  L.t += dt;
  const u = Math.min(1, L.t / L.dur),
    a = cible(B, A.cheville ? 'pieds' : A.charge ? 'pieds' : B.A.sur),
    c = B.ob.c,
    qF = (cap, tang = 0, rou = 0) => Q0.setFromEuler(E.set(tang, cap, rou, 'YXZ'));
  const av = A.enroule ? 0 : A.charge || A.cheville ? 0.5 : B.ob.t.z * 0.28;
  a.x -= s * av;
  a.z -= k * av;
  const sous = (x, z) => sol(x, z) + c.y;
  if (u < 1) {
    L.p.lerpVectors(L.p0, a, u);
    if (A.vol) {
      L.p.y += 4 * A.saut * u * (1 - u);
      const bat = B.A.plumes ? Math.sin(L.t * 46) * 0.3 : 0;
      centre(B, L.p, qF(f + (A.tourne || 0) * L.t, -0.5 + u * 0.8 + (A.tourne ? Math.sin(L.t * 9) * 0.4 : 0), bat));
      if (B.A.plumes && Math.random() < 0.4) plumes(L.p, 1);
    } else {
      const bond = A.charge || A.cheville ? 1 : 0.68,
        y0 = sous(L.p.x, L.p.z),
        w = Math.min(1, u / bond),
        pas = Math.abs(Math.sin(L.t * (A.cheville ? 17 : 13))),
        tang = Math.cos(L.t * (A.cheville ? 17 : 13)) * (A.cheville ? 0.1 : 0.18);
      let y = L.p0.y + (y0 - L.p0.y) * Math.min(1, L.t / 0.16) + pas * (A.pas || 0);
      if (u > bond) {
        const v = (u - bond) / (1 - bond);
        y = y0 + (a.y - y0) * lisse(v) + A.saut * 0.5 * Math.sin(Math.PI * v) * (1 - v * 0.4);
      }
      L.p.y = y;
      centre(
        B,
        L.p,
        qF(f, u > bond ? -0.75 * Math.sin(((Math.PI * (u - bond)) / (1 - bond)) * 0.8) : tang + (A.charge ? 0.16 : 0)),
      );
      if (u < bond && Math.random() < dt * 22)
        jette(L.p.x, y0 - c.y + 0.03, L.p.z, f + Math.PI, {
          n: 2,
          v: 1,
          haut: 0.8,
          large: 0.8,
          e: 0.014,
          couleurs: ['#a98a58', '#8a6842'],
        });
    }
    L.a = L.p.clone();
    return;
  }
  L.a ||= a;
  const r = L.t - L.dur,
    tient = B.A.tient + 0.1;
  if (B.tue && r < tient) {
    const v = Math.sin(r * (A.furie ? 60 : 38)),
      w = Math.cos(r * 27);
    if (A.enroule)
      centre(
        B,
        a.clone().add(V0.set(s * 0.06, -0.02 - r * 0.04, k * 0.06)),
        qF(f + 5 * (1 - Math.exp(-r * 5)), 0.12 * w),
      );
    else
      centre(
        B,
        a.clone().add(V0.set(v * 0.025, w * 0.02, 0)),
        qF(f + v * 0.16, A.cheville || A.charge ? 0.1 * w : -0.9 + 0.16 * w, 0.14 * v),
      );
    L.a = a;
    if (Math.random() < dt * 26 && !A.enroule) sang(a, f + Math.PI + v, 3, 1.4);
    if (B.A.plumes && Math.random() < dt * 30) plumes(a, 2);
    return;
  }
  // il retombe, s'ébroue, puis revient ou s'en va
  const q = r - (B.tue ? tient : 0),
    lx = L.a.x - s * 0.35 + k * 0.3,
    lz = L.a.z - k * 0.35 - s * 0.3,
    y = Math.max(sous(lx, lz), L.a.y + 0.6 * q - 4.9 * q * q),
    v = lisse(q / 0.3);
  L.p.set(L.a.x + (lx - L.a.x) * v, y, L.a.z + (lz - L.a.z) * v);
  let cap = f;
  if (q > 0.45) {
    const w = q - 0.45,
      D = Math.min(2.4 * w, A.revient ? Math.hypot(lx - B.c.pos.x, lz - B.c.pos.z) - 0.6 : 9),
      dir = A.revient ? Math.atan2(B.c.pos.x - lx, B.c.pos.z - lz) : f + 1.9;
    cap = f + Math.atan2(Math.sin(dir - f), Math.cos(dir - f)) * lisse(w / 0.25);
    L.p.x += Math.sin(dir) * Math.max(0, D);
    L.p.z += Math.cos(dir) * Math.max(0, D);
    L.p.y = sous(L.p.x, L.p.z) + Math.abs(Math.sin(w * 13)) * 0.05;
    L.loin = w;
  }
  centre(B, L.p, qF(cap, Math.cos(q * 13) * 0.08));
}
const plumes = (p, n) =>
  jette(p.x, p.y, p.z, Math.random() * 6, {
    n,
    v: 0.9,
    haut: 0.5,
    large: 3,
    e: 0.02,
    couleurs: ['#f0ece2', '#dcd6c8'],
  });
/* ---------- Tirs : une pile file ; l'eau coule ---------- */
let pile = null;
const balles = [];
function tire(B, q) {
  if (!pile) {
    const g = new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10).rotateX(Math.PI / 2);
    pile = [0, 1].map(() => {
      const m = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({ color: '#c08a3a', metalness: 0.7, roughness: 0.35 }),
      );
      m.visible = false;
      return m;
    });
  }
  (q.quoi === 'pile2' ? [0, 1] : [0]).forEach((i) => {
    const m = pile[i],
      a = bout(B),
      b = cible(B);
    if (q.quoi === 'pile2') {
      const d = i ? 0.07 : -0.07;
      a.x += Math.cos(B.face) * d;
      a.z -= Math.sin(B.face) * d;
      b.y += i * 0.2;
    }
    if (!B.tue) b.addScaledVector(V0.copy(b).sub(a), 1.2);
    B.T.m.parent.add(m);
    m.visible = true;
    m.lookAt(V0.copy(b));
    balles.push({ m, a, b, t: 0, d: q.v * (B.tue ? 1 : 2.2) });
  });
}
function animeBalles(dt) {
  for (let i = balles.length - 1; i >= 0; i--) {
    const b = balles[i];
    b.t += dt;
    b.m.position.lerpVectors(b.a, b.b, Math.min(1, b.t / b.d));
    if (b.t >= b.d) {
      b.m.visible = false;
      balles.splice(i, 1);
    }
  }
}
function coule(B, s) {
  for (const [a, b, gros = 1] of B.A.jet)
    if (s >= a && s < b) {
      const p = bout(B),
        c = cible(B);
      if (B.k.startsWith('watergun_opt')) c.y += 0.3 * (s - a);
      const v = 8.5,
        d = c.sub(p),
        t = d.length() / v;
      d.y += 2.5 * t * t;
      jetEau(p, d.normalize(), {
        n: Math.round(6 * gros),
        v: v / 0.95,
        large: 0.035 * gros,
        vie: t / 0.85,
        e: 0.012 * Math.sqrt(gros),
        long: 0.014,
      });
    }
}

/* ---------- Avancer : rend faux quand tout est fini ---------- */
export function avance(B, dt) {
  const { z, c, A } = B,
    S0 = SORT + GARDE;
  B.t += dt;
  z.pas ||= 0;
  const leve = B.sort ? 1.15 : 0;
  z.enfonce = B.sort ? 1.75 * (1 - lisse(B.t / leve)) : 0;
  if (B.sort && B.t < leve && (B.gerbe = (B.gerbe || 0) - dt) < 0) {
    B.gerbe = 0.12;
    jette(z.x, sol(z.x, z.z) + 0.05, z.z, Math.random() * 6.28, {
      n: 6,
      v: 1.3,
      haut: 2.3,
      large: 3,
      e: 0.035,
      couleurs: ['#a98a58', '#8a6842', '#c4a672'],
    });
  }
  if (!B.touche && B.t > leve * 0.8 && B.d > B.da) {
    const pas = Math.min(B.v * dt, B.d - B.da);
    B.d -= pas;
    z.x = c.pos.x + Math.sin(B.face) * B.d;
    z.z = c.pos.z + Math.cos(B.face) * B.d;
    z.m = Math.max(0, z.m - dt * 4);
    z.pas += pas / (z.T.c.clips[z.marche].v * z.s);
  } else if (!B.touche) z.m = Math.min(1, z.m + dt * 4);
  B.s += dt;
  if (B.frappe < 0) {
    if (B.s > S0) B.s -= GARDE;
    if (B.s >= SORT && B.t > leve && B.d <= B.da + B.v * A.coup * 0.9) {
      B.frappe = 0;
      B.s = S0;
    }
  } else B.frappe += dt;
  const s = (B.coup = B.frappe < 0 ? -1 : B.frappe);
  B.s = Math.min(B.s, B.duree);
  while (B.ev.length && s >= B.ev[0][0]) FX[B.ev.shift()[1]](B);
  if (A.feu && !B.cache && (B.braise = (B.braise || 0) - dt) < 0 && B.s > 0.1) {
    B.braise = 0.045;
    bouffee(bout(B), { n: 1, e0: 0.05, e1: 0.1, vie: 0.34, op: -1, couleur: '#3a2a20', monte: 1 });
  }
  if (A.jet) coule(B, s);
  if (A.tir)
    while (B.tirs !== A.tir.length && s >= A.tir[B.tirs || 0].t) {
      tire(B, A.tir[B.tirs || 0]);
      B.tirs = (B.tirs || 0) + 1;
    }
  animeBalles(dt);
  if (A.rayon) {
    if (s > A.rayon[0] && s < A.rayon[1]) {
      const p = cible(B);
      p.x += Math.sin(s * 19) * 0.03;
      p.y += Math.sin(s * 23) * 0.03;
      trait(bout(B), p, 0.005 + 0.002 * Math.sin(s * 70));
    } else trait(null);
  }
  if (A.chaine) {
    const M = mainDe(B.T, Mb),
      p = new V().setFromMatrixPosition(M),
      pend = B.s < 0.12;
    B.t > 0.02 && B.s < B.fin + RANGE * 0.8 && !B.cache ? fouet(p, new V(0, -1, 0), dt, pend) : fouet(null);
  }
  if (B.ob) {
    const L = A.lance || A.bete;
    if (L && !B.vol && s >= L.t) detache(B, L);
    if (B.vol) (A.bete ? court : vole)(B, dt);
  }
  if (!B.touche && s >= A.coup) {
    B.touche = true;
    const p = cible(B);
    if (B.tue) {
      sang(p, B.face, A.sang);
      z.tombe = null;
    } else if (A.sang && !A.lance && !A.tir) sang(p, B.face, 2, 1);
    if (B.casse) brise(B);
    if (A.eclats)
      jette(p.x, p.y, p.z, B.face, {
        n: 16,
        v: 1.8,
        haut: 1.8,
        large: 2,
        e: 0.016,
        couleurs: ['#b8b2a2', '#5f625f', '#8d9092'],
      });
    if (B.plumes) plumes(p, 20);
  }
  if (B.touche) {
    const a = (B.apres += dt),
      r = (z.anim ||= { a: z.m > 0.5 ? z.repos : z.marche, sa: z.m > 0.5 ? null : z.pas, m: 0 });
    r.m = Math.min(1, a / 0.1);
    if (B.tue) {
      r.b = 'z_' + A.reac;
      r.sb = Math.min(1.1, a);
      if (a > 0.1) {
        r.a = r.b;
        r.sa = r.sb;
        r.m = 0;
      }
    } else {
      r.b = 'z_recule';
      r.sb = Math.min(1.14, a);
    }
    if (B.tue && a >= A.tient) {
      z.tombe = a - A.tient;
      const u = Math.min(1, z.tombe / z.chute);
      r.a = 'z_' + A.reac;
      r.sa = Math.min(1.1, a);
      r.b = 'mort';
      r.sb = 0;
      r.m = lisse((u - 0.25) / 0.7);
      z.cap = B.face + Math.PI + (((A.tour || 0) * Math.PI) / 180) * lisse(u);
    }
    const d =
      B.d +
      (B.tue ? recule(B) * (1 - Math.exp(-Math.max(0, a - (A.recul > 0.6 ? 0 : A.tient) * 0.6) * 5)) : avanceR(a));
    z.x = c.pos.x + Math.sin(B.face) * d;
    z.z = c.pos.z + Math.cos(B.face) * d;
    B.dz = d;
    if (B.tue && !B.sol && z.tombe > z.chute) {
      B.sol = true;
      terre(new V(z.x - Math.sin(z.cap) * 0.9, sol(z.x, z.z), z.z - Math.cos(z.cap) * 0.9), z.cap + Math.PI);
      if (A.sang > 8)
        sang(
          new V(z.x - Math.sin(z.cap) * 1.5, sol(z.x, z.z) + 0.1, z.z - Math.cos(z.cap) * 1.5),
          z.cap + Math.PI,
          6,
          1,
        );
    }
    B.autres.forEach((o, i) => {
      const q = a - 0.04 - i * 0.07;
      if (q < 0) return;
      if (o.tombe == null) {
        sang(new V(o.x, sol(o.x, o.z) + 1.3, o.z), Math.atan2(o.x - z.x, o.z - z.z), 10);
        o.va = false;
      }
      o.tombe = q;
      o.m = Math.min(1, o.m + dt * 6);
    });
  }
  if (B.ob) {
    const parti = A.lance || A.bete || A.bascule,
      F = B.fin + (A.prend === 'sol' ? RANGE * 0.75 : RANGE * 0.7),
      visible = !B.cache && B.t > 0.03 && (parti ? true : B.s < F);
    if (parti && s > A.fin) B.taille = Math.max(0, 1 - (s - A.fin) / 0.3);
    if (B.vol?.loin > 0.8 && !B.vol.parti) B.vol.parti = true;
    if (B.ob.o.visible !== visible) B.ob.o.visible = visible;
  }
  return !(
    B.touche &&
    B.s >= B.duree - 0.02 &&
    s > A.fin + (A.lance || A.bete || A.bascule ? 0.32 : 0) &&
    (B.tue ? z.tombe > z.chute + 0.15 : B.apres > RECULE.d)
  );
}
// Fin nette, même au milieu du geste : le mort est à terre, le vivant reprend sa route de là, l'arme est rangée
export function finis(B) {
  const { z, c, face, tue, A } = B,
    e = B.touche && B.dz ? B.dz : Math.min(B.d, B.da) + (tue ? recule(B) : RECULE.r);
  z.enfonce = 0;
  z.m = 1;
  z.anim = null;
  z.x = c.pos.x + Math.sin(face) * e;
  z.z = c.pos.z + Math.cos(face) * e;
  if (tue) {
    z.tombe = 9;
    z.cap = face + Math.PI + ((A.tour || 0) * Math.PI) / 180;
  } else {
    z.x0 = z.x;
    z.z0 = z.z;
    z.va = false;
    z.fin = 0;
  }
  B.autres.forEach((o) => {
    o.tombe = 9;
    o.m = 1;
  });
  if (B.ob) {
    B.ob.o.visible = false;
    B.ob.o.removeFromParent();
    B.pos = null;
  }
  balles.forEach((b) => {
    b.m.visible = false;
  });
  balles.length = 0;
  rangeEffets();
}
export { animeEffets };
export const essai = { tenus, GESTES, corps, objet, geste, manques, B: null };
