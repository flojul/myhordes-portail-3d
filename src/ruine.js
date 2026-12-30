// L'intérieur d'un hôpital, d'un hôtel ou d'un bunker abandonné : une scène à part, vue de dessus, un tronçon à la
// fois, à la lampe.
// Ce fichier ne sait rien des règles : il montre ce que dit P (ruine-demo.js) et lui transmet les gestes du joueur.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { alea } from './monde.js';
import {
  $,
  el,
  calme,
  etat,
  rendu,
  composeur,
  passe,
  aplanir,
  sol,
  mats,
  charge,
  lire,
  parties,
  pieces,
} from './base.js';
import { ajouteGestes, corps, Troupe, ZOMBIES } from './gens.js';
import { O, bras, penche, pivote } from './postures.js';
import { jette, jetsDans, animeGestes, poseMort } from './gestes.js';
import { coupRuine } from './arme-reelle.js';
import { engage, avance as avanceCombat, finis, animeEffets } from './armes.js';
import { hache } from './jeu.js';
import { E, N, S, O as W } from './ruine-etat.js';
import { DU_JEU, LIEUX, PIECES, EAUX } from './ruine-decors.js';
import { ecran } from './ruine-ecran.js';
import * as TX from './ruine-textures.js';
import { creeFuite } from './ruine-fuite.js';
import { creePortes } from './ruine-portes.js';
import v11 from '../assets/modeles/v11.glb';

const PAS = 6.6,
  M = 1.1,
  B = 2.2,
  H = 2.35,
  X0 = 6000,
  Z0 = 6000,
  pi = Math.PI;
aplanir(X0, Z0, 130, 130); // loin de tout, un sol parfaitement plat : gestes.js pose les corps sur sol()
const V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  HAUT = new THREE.Vector3(0, 1, 0),
  borne = (v, a, b) => Math.max(a, Math.min(b, v)),
  tourne = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  lisse = (x) => {
    const k = borne(x, 0, 1);
    return k * k * (3 - 2 * k);
  };
const SENS = { [N]: [0, -1], [E]: [1, 0], [S]: [0, 1], [W]: [-1, 0] },
  INV = { [N]: S, [S]: N, [E]: W, [W]: E },
  MOT = { [N]: 'au nord', [E]: 'à l’est', [S]: 'au sud', [W]: 'à l’ouest' }; // à l'écran : le nord est en haut, z augmente vers le bas
// Où sont les murs d'un tronçon : [bras fermé ou longé, x, z, orientation, porte n°, décos du jeu (murs)]
const FERME = { [N]: [0, -M, 0, 2], [S]: [0, M, pi, 7], [E]: [M, 0, -pi / 2, 5], [W]: [-M, 0, pi / 2, 4] };
const LONGE = {
  [N]: [
    [-M, -B, pi / 2, 0, 1],
    [M, -B, -pi / 2, 0, 3],
  ],
  [S]: [
    [-M, B, pi / 2, 0, 14],
    [M, B, -pi / 2, 0, 16],
  ],
  [E]: [
    [B, -M, 0, 3, 7],
    [B, M, pi, 8, 13],
  ],
  [W]: [
    [-B, -M, 0, 1, 4],
    [-B, M, pi, 6, 10],
  ],
};
const PORTES = {
    1: [-B, -M, 0],
    2: [0, -M, 0],
    3: [B, -M, 0],
    4: [-M, 0, pi / 2],
    5: [M, 0, -pi / 2],
    6: [-B, M, pi],
    7: [0, M, pi],
    8: [B, M, pi],
  },
  SOLS = { [N]: 2, [S]: 15, [E]: 9, [W]: 8 };

/* ---------- Matières : photos de carrelage, de faïence, de papier peint… salies, mouillées et avalées par le noir ---------- */
const vu = { value: new THREE.Vector4(0, 0, 3.6, 6.2) },
  org = { value: new THREE.Vector3(X0, 0, Z0) },
  tempsU = { value: 0 };
let MT = null; // vu : centre et rayons de ce que l'on distingue
const BRUIT = `float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float b3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec3 a=fract(i*.3183099+.1)*17.,b=fract((i+1.)*.3183099+.1)*17.; vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.y,a.y,b.y,b.y),P=X*Y,S=X+Y,A=fract(P*a.z*(S+a.z)),B=fract(P*b.z*(S+b.z)),M=mix(vec4(A.xz,B.xz),vec4(A.yw,B.yw),f.x); vec2 N=mix(M.xz,M.yw,f.y); return mix(N.x,N.y,f.z); }`;
function vieillit(m, { proj = 0, crasse = 1, mouille = 0, v0 = 0 } = {}) {
  // proj : mètres par image, plaquée sur les murs et les sols sans couture
  m.onBeforeCompile = (s) => {
    s.uniforms.vu = vu;
    s.uniforms.org = org;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform vec3 org;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\n vL=(modelMatrix*vec4(position,1.)).xyz-org; ${proj ? `{ vec3 a=abs(normal); vec2 u=a.y>.7?vL.xz:a.x>a.z?vec2(vL.z*sign(normal.x),-vL.y):vec2(vL.x*sign(normal.z),-vL.y); u=u/${proj.toFixed(3)}+vec2(0.,${v0.toFixed(3)}); vMapUv=u; vNormalMapUv=u; }` : ''}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vL; uniform vec4 vu; float eau; ${BRUIT}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        { vec3 q=vL; float g=b3(q*.9)*.55+b3(q*2.6+3.)*.3+b3(q*9.)*.15, pied=smoothstep(.75,0.,q.y)*step(.02,q.y), coul=b3(vec3(q.x*6.,q.y*.55,q.z*6.)+7.)*.65+b3(vec3(q.x*15.,q.y*1.1,q.z*15.))*.35, haut=smoothstep(.4,2.2,q.y);
          float sale=clamp(smoothstep(.42,.78,g)*.75+pied*(.35+.5*g)+smoothstep(.55,.78,coul)*haut*.8,0.,1.)*${crasse.toFixed(2)};
          diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.25,.19),sale); eau=${mouille ? `smoothstep(.55,.72,b3(q*.55+11.)*.62+b3(q*1.9)*.26+b3(q*7.)*.12)*step(q.y,.05)*${mouille.toFixed(2)}` : '0.'}; diffuseColor.rgb*=1.-.36*eau; }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.13,eau*eau);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,eau*.9));',
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight=clamp(outgoingLight,vec3(0.),vec3(6.))*(1.-smoothstep(vu.z,vu.w,length((vL.xz-vu.xy)*vec2(1.,1.06))));\n#include <opaque_fragment>',
      );
  };
  m.customProgramCacheKey = () => ['ruine', proj, crasse, mouille, v0].join();
  return m;
}
async function matieres() {
  const T = Object.fromEntries(
    await Promise.all(
      ['carreau', 'faience', 'platre', 'damier', 'papier', 'moquette', 'beton', 'orange'].map(async (k) => [
        k,
        await Promise.all([charge(TX[k + '_d'], true), charge(TX[k + '_n'])]),
      ]),
    ),
  );
  const s = (k, ech, c, r, o = {}, p = {}) => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: T[k][0],
      normalMap: T[k][1],
      color: c,
      roughness: r,
      side: THREE.DoubleSide,
      ...p,
    });
    m.normalScale.set(1.15, -1.15);
    return vieillit(m, { proj: ech, ...o });
  };
  const r = (k, c, f = 1, rug = 1) => {
    const m0 = mats[k],
      m = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: m0.map,
        normalMap: m0.normalMap,
        roughnessMap: m0.roughnessMap,
        roughness: rug,
        metalness: k === 'tole' ? 0.35 : k === 'rouille' ? 0.15 : 0,
        side: THREE.DoubleSide,
        color: new THREE.Color(c).multiplyScalar(f),
      });
    m.normalScale.setScalar(1);
    return vieillit(m, { crasse: 0.8 });
  };
  const uni = (c, rug, o = {}) =>
      vieillit(
        new THREE.MeshStandardMaterial({ vertexColors: true, color: c, roughness: rug, side: THREE.DoubleSide, ...o }),
        { crasse: 0.7 },
      ),
    brille = (c, f) => {
      const m = new THREE.MeshStandardMaterial({
        color: '#111',
        emissive: c,
        emissiveIntensity: f,
        roughness: 0.4,
        side: THREE.DoubleSide,
      });
      m.userData.f = f;
      return vieillit(m, { crasse: 0 });
    };
  const bois2 = (c) => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: mats.boisf.map,
      normalMap: mats.boisf.normalMap,
      color: c,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    return vieillit(m, { proj: 1.3 });
  };
  const taches = await charge(TX.taches, true, false, false);
  const t = vieillit(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: taches,
      transparent: true,
      depthWrite: false,
      roughness: 0.34,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      side: THREE.DoubleSide,
    }),
    { crasse: 0.25 },
  );
  MT = {
    commun: {
      bois: r('bois', '#fff', 1.1),
      boisf: r('boisf', '#fff', 1),
      tole: r('tole', '#fff', 1.1, 0.8),
      rouille: r('rouille', '#fff', 0.9),
      peint: r('peint', '#fff', 1),
      brique: r('brique', '#fff', 1),
      beton: r('beton', '#fff', 0.9),
      toile: r('toile', '#fff', 1),
      peau: uni('#fff', 0.8),
      laque: uni('#fff', 0.38),
      laq1: uni('#fff', 0.38),
      noir: new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide }),
      verre: uni('#8fa8a4', 0.12, { transparent: true, opacity: 0.34, depthWrite: false }),
      eclats: uni('#b8d0cc', 0.1),
      tube: brille('#d8ecff', 2.6),
      veille: brille('#ffc27a', 2.2),
      rouge: brille('#ff2a14', 2.4),
      vert: brille('#2cff6a', 1.7),
      jour: brille('#a9c4bb', 0.42),
      taches: t,
    },
    hospital: {
      mur: s('platre', 2.4, '#c9d2cf', 0.85),
      bas: s('faience', 1.25, '#c6cec8', 0.38, { v0: 0.03 }),
      sol: s('carreau', 2.5, '#b4beb8', 0.5, { mouille: 1 }),
      sol2: s('carreau', 1.5, '#d2d8cc', 0.42, { mouille: 1 }),
      cadre: r('peint', '#9fb0ac', 1),
    },
    hotel: {
      mur: s('papier', 1.9, '#d0c4b0', 0.9),
      bas: bois2('#c2b28e'),
      sol: s('damier', 1.65, '#b8ada0', 0.34, { mouille: 0.8 }),
      sol2: s('moquette', 2.1, '#d8c8c0', 1),
      sol3: s('carreau', 1.5, '#d8bf98', 0.42, { mouille: 1 }),
      cadre: bois2('#a88a5e'),
    },
    bunker: {
      mur: s('beton', 2.6, '#c4bcae', 0.95),
      bas: s('orange', 2.2, '#c8b0a0', 0.62),
      sol: s('beton', 2.2, '#c2beb2', 0.8, { mouille: 1.1 }),
      sol2: s('beton', 3.1, '#a8aa9e', 0.85, { mouille: 1 }),
      cadre: r('rouille', '#c89a80', 1),
    },
  };
}

/* ---------- La scène ---------- */
let pret = null,
  Sc = null,
  cam = null,
  lampe,
  halo,
  lueurs,
  fond,
  L = null,
  P = null,
  moi = null,
  Y0 = 0,
  V11 = {};
const R = { actif: false, fps: 0 };
const PH = Math.min(6, ZOMBIES.length),
  NPT = 8;
let foule = [];
async function prepare() {
  await Promise.all([
    matieres(),
    lire(v11).then((g) => {
      for (const n of g.scene.children) V11[n.name] = parties(n);
    }),
  ]);
  Y0 = sol(X0, Z0);
  org.value.set(X0, Y0, Z0);
  Sc = new THREE.Scene();
  Sc.background = new THREE.Color('#000');
  cam = new THREE.PerspectiveCamera(58, 1, 0.2, 60);
  lampe = new THREE.SpotLight('#ffe9c4', 60, 13, 0.56, 0.75, 1.25);
  lampe.castShadow = true;
  lampe.shadow.mapSize.setScalar(etat.leger ? 512 : 1024);
  lampe.shadow.camera.near = 0.12;
  lampe.shadow.bias = -0.0012;
  lampe.shadow.normalBias = 0.03;
  halo = new THREE.PointLight('#ffdcb0', 2.2, 5.2, 1.4);
  fond = new THREE.HemisphereLight('#8fa8b0', '#40382c', 0.1);
  lueurs = [0, 1].map(() => new THREE.PointLight('#fff', 0, 6.5, 1.6));
  Sc.add(lampe, lampe.target, halo, fond, ...lueurs);
  jetsDans(Sc);
  for (const n of ZOMBIES.slice(0, PH)) {
    const T = new Troupe(n, NPT);
    T.tenue(null, 'porte');
    Sc.add(T.m);
    foule.push(T);
  }
}
const TAILLE = { l: 0, h: 0 };
function taille() {
  const l = innerWidth,
    h = innerHeight,
    c = P?.reel ? P.cadre : null,
    k = c && [c.x, c.y, c.l].join();
  if (TAILLE.l === l && TAILLE.h === h && TAILLE.k === k) return;
  TAILLE.l = l;
  TAILLE.h = h;
  TAILLE.k = k;
  cam.aspect = l / h;
  cam.fov = l < h ? 64 : 58;
  const t = Math.tan((cam.fov * pi) / 360);
  cam.userData.h = Math.max(4.0 / t, 3.1 / (t * cam.aspect));
  if (c) {
    cam.userData.h = (PAS * h) / (2 * t * c.l);
    cam.setViewOffset(l, h, l / 2 - c.x - c.l / 2, h / 2 - c.y - c.l / 2, l, h);
  } else cam.clearViewOffset();
  /* vraie partie : un tronçon tient exactement dans la carte du jeu, ses flèches et sa porte tombent sur les nôtres */ cam.updateProjectionMatrix();
}

/* ---------- Assembler un tronçon : une maille par matière ---------- */
const mat4 = (x, y, z, ry = 0, s = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(HAUT, ry),
    new THREE.Vector3(s, s, s),
  );
class Lot {
  constructor(cx, cz) {
    this.cx = cx;
    this.cz = cz;
    this.G = new Map();
    this.lum = [];
    this.g = new THREE.Group();
  }
  met(n, g) {
    let l = this.G.get(n);
    if (!l) this.G.set(n, (l = []));
    l.push(g);
  }
  piece(nom, x, z, ry = 0, s = 1, y = 0) {
    const p = V11[nom];
    if (!p) {
      (R.manque ||= new Set()).add(nom);
      return false;
    }
    const m = mat4(this.cx + x, y, this.cz + z, ry, s);
    for (const { g, n } of p) this.met(n, g.clone().applyMatrix4(m));
    const l = EAUX[nom];
    if (l) {
      V.set(...l.p).applyMatrix4(m);
      this.lum.push({ x: V.x, y: V.y, z: V.z, c: l.c, i: l.i, g: l.g });
    }
    return true;
  }
  // Une plaque de sol, assombrie au pied des murs
  dalle(n, x, z, l, p, ombre) {
    const k = 7,
      g = new THREE.PlaneGeometry(l, p, k, k).rotateX(-pi / 2).translate(x, 0, z),
      q = g.attributes.position,
      c = new Float32Array(q.count * 3);
    for (let i = 0; i < q.count; i++) c.fill(ombre(q.getX(i), q.getZ(i)), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.met(n, g.translate(this.cx, 0, this.cz));
  }
  // Une tache de l'atlas, au sol (ry = null) ou sur un mur
  tache(i, x, y, z, t, a, coul, op = 0.9, ry = null, etire = 1) {
    const g = new THREE.PlaneGeometry(t * etire, t),
      uv = g.attributes.uv,
      u0 = (i % 4) / 4,
      v0 = Math.floor(i / 4) / 2;
    for (let k = 0; k < 4; k++) uv.setXY(k, u0 + (0.004 + uv.getX(k) * 0.992) / 4, v0 + (1 - uv.getY(k)) / 2);
    g.rotateZ(a);
    if (ry == null) g.rotateX(-pi / 2);
    else g.rotateY(ry);
    const c = new THREE.Color(coul),
      C = new Float32Array(16);
    for (let k = 0; k < 4; k++) C.set([c.r, c.g, c.b, op], k * 4);
    g.setAttribute('color', new THREE.BufferAttribute(C, 4));
    g.translate(this.cx + x, y, this.cz + z);
    this.met('taches', g);
  }
  pose(LM) {
    for (const [n, L2] of this.G) {
      const m = LM[n] || MT.commun[n];
      if (!m) {
        console.warn('matière', n);
        continue;
      }
      const o = new THREE.Mesh(mergeGeometries(L2), m),
        clair = ['tube', 'veille', 'rouge', 'vert', 'jour', 'verre', 'taches', 'noir'].includes(n);
      o.castShadow = !clair && n !== 'sol';
      o.receiveShadow = !clair || n === 'taches';
      if (n === 'taches') o.renderOrder = 1;
      if (n === 'verre') o.renderOrder = 2;
      this.g.add(o);
    }
    this.g.position.set(X0, Y0, Z0);
    this.G.clear();
    Sc.add(this.g);
    return this;
  }
  oublie() {
    Sc.remove(this.g);
    this.g.traverse((o) => o.isMesh && o.geometry.dispose());
  }
}
const tireP = (r, T) => {
  let s = 0;
  for (const [, p] of T) s += p;
  let k = r() * s;
  for (const q of T) if ((k -= q[1]) <= 0) return q[0];
  return T[0][0];
};
const SANG = ['#36060a', '#2b0506', '#200405', '#160404'],
  MOISI = '#141a0c',
  SUIE = '#0b0a08';
// Le sang et la crasse d'un pan de mur
function salit(T, r, x, z, ry, fort) {
  const s = Math.sin(ry),
    c = Math.cos(ry),
    met = (i, u, y, t, a, col, op) => T.tache(i, x + c * u + s * 0.012, y, z - s * u + c * 0.012, t, a, col, op, ry);
  const k = r();
  if (r() < 0.55)
    met(6, (r() - 0.5) * 1.5, 0.5 + r() * 1.5, 0.9 + r() * 0.8, r() * 6, r() < 0.6 ? MOISI : SUIE, 0.55 + r() * 0.35);
  if (k < 0.16 * fort) met(4, (r() - 0.5) * 1.5, 1.05 + r() * 0.4, 0.42, (r() - 0.5) * 0.5, SANG[(r() * 3) | 0], 0.92);
  else if (k < 0.34 * fort) met(5, (r() - 0.5) * 1.2, 1.0 + r() * 0.3, 1.15 + r() * 0.5, 0, SANG[(r() * 3) | 0], 0.95);
  else if (k < 0.46 * fort)
    met(3, (r() - 0.5) * 1.3, 0.7 + r() * 0.7, 0.9 + r() * 0.5, r() * 6, SANG[(r() * 3) | 0], 0.95);
}
function mur(T, r, x, z, ry, type = 'mur') {
  const n = `${L.p}_${type}`;
  if (type === 'mur') {
    const v = (r() * L.murs) | 0;
    if (!T.piece(n + v, x, z, ry)) T.piece(n + '0', x, z, ry);
  } else T.piece(n, x, z, ry);
}
// Un tronçon : status et tileset du jeu, rien de plus. cx, cz : sa place depuis l'entrée ; cor : bits des couloirs
function troncon(z, cx, cz) {
  const { tile, door, deco } = z.tileset,
    cor = tile < 0 ? S : tile,
    T = new Lot(cx * PAS, cz * PAS),
    r = alea(hache('t' + z.status.rid + ',' + (P.reel ? 0 : deco))),
    a = (d) => !!(cor & d),
    T2 = Object.assign(T, {
      cx0: cx,
      cz0: cz,
      cor,
      porte: door,
      entree: tile < 0,
      amorces: {},
      points: [],
      corps: [],
      meubles: [],
    });
  const bit = (i) => (deco >>> (i - 1)) & 1,
    autre = (i) => (deco >>> (i + 15)) & 1,
    pD = door && PORTES[door.t],
    jeu = P.reel && DU_JEU[P.lieu],
    dit = (i) => bit(i) && (jeu[i + 'ab'[autre(i)]] || jeu[i]); // jeu : en vraie partie, seulement ce que le jeu dessine, là où il le dessine
  const ouvert = (x, y) =>
    (Math.abs(x) <= M && Math.abs(y) <= M) ||
    (a(E) && x > 0 && Math.abs(y) <= M) ||
    (a(W) && x < 0 && Math.abs(y) <= M) ||
    (a(S) && y > 0 && Math.abs(x) <= M) ||
    (a(N) && y < 0 && Math.abs(x) <= M);
  const ombre = (x, y) => {
    let p = 0;
    for (let i = 0; i < 8; i++)
      for (const d of [0.12, 0.3, 0.5])
        p += ouvert(x + Math.cos((i * pi) / 4) * d, y + Math.sin((i * pi) / 4) * d) ? 1 : 0;
    return 0.3 + (0.7 * p) / 24;
  };
  T.dalle('sol', 0, 0, B, B, ombre);
  const libres = [];
  for (const d of [N, E, S, W]) {
    const [dx, dz] = SENS[d];
    if (!a(d)) {
      const [x, y, ry, n] = FERME[d];
      if (T.entree && d === N) issue(T);
      else if (door?.t === n) porte(T, r, door, x, y, ry);
      else {
        mur(T, r, x, y, ry);
        libres.push([x, y, ry, 0, n]);
      }
      continue;
    }
    T.dalle('sol', dx * B, dz * B, B, B, ombre);
    for (const [x, y, ry, n, b] of LONGE[d])
      if (n && door?.t === n) porte(T, r, door, x, y, ry);
      else {
        mur(T, r, x, y, ry);
        libres.push([x, y, ry, b, n]);
      }
    // l'amorce du tronçon voisin : le jeu n'en dit rien, sinon que le couloir continue
    const A = new Lot(T.cx, T.cz),
      ra = alea(hache('a' + (cx * 2 + dx) + ',' + (cz * 2 + dz) + z.status.rid));
    A.dalle('sol', dx * B * 2, dz * B * 2, B, B, (x, y) => ombre(x - dx * B, y - dz * B));
    for (const [x, y, ry] of LONGE[d]) mur(A, ra, x + dx * B, y + dz * B, ry);
    T.amorces[d] = A.pose(MT[P.lieu]);
  }
  // Les décors que le jeu tire (32 bits : seize places, deux variantes), traduits dans le vocabulaire de chaque lieu
  let morts = 0;
  const meuble = new Set();
  for (let [x, y, ry, b, n] of libres) {
    const s = Math.sin(ry),
      c = Math.cos(ry),
      exact = jeu && b && dit(b),
      voulu = jeu ? exact : b && bit(b) && L.deco[b]?.[autre(b)];
    if (exact?.[0] === 'corps') {
      T.tache(5, x + s * 0.013, 1.0, y + c * 0.013, 1.5, 0, SANG[0], 0.95, ry);
      continue;
    }
    if (exact) {
      if (c > -0.5 && c < 0.5) y = exact[2];
      else x = exact[2];
    }
    if (voulu === 'mort') {
      if (morts++ < 1) T.corps.push(assis(x + s * 0.32, y + c * 0.32, ry, r));
      T.tache(5, x + s * 0.013, 1.0, y + c * 0.013, 1.5, 0, SANG[0], 0.95, ry);
      T.tache(0, x + s * 0.6, 0.008, y + c * 0.6, 1.3, r() * 6, SANG[1], 0.95);
      continue;
    }
    if (exact?.[0] === 'h_lit') {
      T.piece('h_lit', x + s * 0.6, y - 0.85, 0, 0.85);
      T.tache(2, x + s * 0.6, 0.6, y - 0.1, 0.95, r() * 6, SANG[0], 0.95);
      meuble.add(b);
      T.meubles.push([x + s * 0.6, y]);
    } else if (voulu) {
      const [m, e = 0.02] = [].concat(voulu),
        g = exact && { b_trappe: [1.5, -0.8], c_grille: [1.6, 0.2] }[m];
      T.piece(m, x + s * e, y + c * e, ry, ...(g || []));
      if (exact && m === 'b_tuyaux') {
        T.tache(6, x + s * 0.6, 0.009, y + c * 0.6, 1.7, r() * 6, '#33561c', 0.95);
        T.tache(6, x + s * 0.014, 1.1, y + c * 0.014, 1.7, r() * 6, '#33561c', 0.95, ry);
      }
      if (e > 0.1) {
        meuble.add(b);
        T.meubles.push([x + s * e, y + c * e]);
      }
    } else if (r() < 0.62) {
      const m = tireP(r, L.mural);
      if (m && !(jeu && /tuyaux|trappe/.test(m))) T.piece(m, x + s * 0.01, y + c * 0.01, ry);
    }
    salit(T, r, x, y, ry, T.entree ? 0.4 : 1);
  }
  if (jeu)
    for (let i = 1; i < 17; i++) {
      const q = dit(i);
      if (q?.[0] === 'corps') gisant(T, r, ...q.slice(1));
    }
  else {
    for (const d of [N, E, S, W])
      if (a(d) && bit(SOLS[d])) {
        const [dx, dz] = SENS[d],
          x = dx * B + (r() - 0.5) * 0.5,
          y = dz * B + (r() - 0.5) * 0.5,
          q = L.deco[SOLS[d]]?.[autre(SOLS[d])] || 'taches';
        auSol(T, r, q, x, y, () => morts++ < 1);
      }
    [
      [5, -1, -1],
      [6, 1, -1],
      [11, -1, 1],
      [12, 1, 1],
    ].forEach(([b, x, y]) => {
      if (T.entree || !bit(b)) return;
      const q = L.deco[b]?.[autre(b)] || 'taches';
      if (q === 'corps') {
        const [cx2, cz2] = bras3(T, r);
        auSol(T, r, q, cx2, cz2, () => morts++ < 1);
      } else auSol(T, r, q, x * 0.55, y * 0.55);
    });
  }
  {
    const n = 2 + ((r() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const d = [0, N, E, S, W].filter((q) => !q || a(q))[(r() * 5) | 0] || 0,
        [dx, dz] = SENS[d] || [0, 0],
        k = (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.4),
        l = (r() - 0.5) * 1.6,
        x = dx * B + (dz ? k : l),
        y = dz * B + (dz ? l : k);
      if (ouvert(x, y)) T.piece(menu(tireP(r, L.debris)), x, y, r() * 6.28, 0.8 + r() * 0.4);
    }
  }
  if (r() < 0.5 && !T.entree) {
    const d = [N, E, S, W].filter(a)[(r() * 4) | 0];
    if (d) {
      const [dx, dz] = SENS[d];
      T.piece(r() < 0.5 ? 'c_neon_pendu' : 'c_cables', dx * B, dz * B, dx ? pi / 2 : 0);
    }
  }
  if (!T.lum.length && !T.entree && libres.length && r() < L.vif) {
    const [x, y, ry] = libres[(r() * libres.length) | 0],
      s = Math.sin(ry),
      c = Math.cos(ry);
    T.piece(tireP(r, L.lampes), x + s * 0.02, y + c * 0.02, ry);
  }
  if (pD) T.seuil = [pD[0] + Math.sin(pD[2]) * 0.62, pD[1] + Math.cos(pD[2]) * 0.62, pD[2]];
  else if (T.entree) T.seuil = [0, -0.35, 0];
  T.r = r;
  T.pose(MT[P.lieu]);
  return T;
}
// Un corps dessiné par le jeu : son milieu, la direction de sa tête, et la traînée de sang jusqu'à l'endroit d'où
// il a rampé
function gisant(T, r, x, y, hx, hy, rampe) {
  const n = Math.hypot(hx, hy),
    u = hx / n,
    v = hy / n;
  T.corps.push(
    neuf(x - u * 0.8, y - v * 0.8, Math.atan2(-u, -v), r, {
      tombe: 9,
      decor: true,
      loge: true,
      T: foule[T.corps.length % foule.length],
    }),
  );
  T.tache(
    r() < 0.6 ? 0 : 2,
    x + u * 0.3,
    0.007 + r() * 0.004,
    y + v * 0.3,
    1.2 + r() * 0.5,
    r() * 6.28,
    SANG[(r() * 4) | 0],
    0.94,
  );
  if (rampe)
    for (let i = 0; i < 4; i++)
      T.tache(
        i % 2 ? 2 : 0,
        x - u * (0.75 + i * 0.45),
        0.011 + i * 0.001,
        y - v * (0.75 + i * 0.45),
        0.72 - i * 0.09,
        u ? 0 : pi / 2,
        '#5a0c10',
        0.95,
        null,
        1.9,
      );
}
// Un corps gît dans une branche du couloir, jamais au croisement où l'on s'arrête
function bras3(T, r) {
  const D = [N, E, S, W].filter((d) => T.cor & d),
    [dx, dz] = SENS[D[(r() * D.length) | 0]] || [0, 0],
    l = 1.75 + r() * 0.8,
    u = (r() - 0.5) * 0.7;
  return [dx * l + dz * u, dz * l + dx * u];
}
const menu = (m) => (P.reel && /caisse|valise/.test(m) ? 'c_papiers' : m); // vraie partie : rien de haut au milieu, un zombie peut s'y tenir
function auSol(T, r, q, x, y, mort) {
  const flaque = (v) => {
    const t = v ? 1.1 + r() * 0.9 : 1.0 + r() * 0.7;
    T.tache(v ? 1 : r() < 0.6 ? 0 : 2, x, 0.007 + r() * 0.004, y, t, r() * 6.28, SANG[(r() * 4) | 0], 0.94, null, 1);
    if (r() < 0.6)
      T.tache(3, x + (r() - 0.5), 0.012, y + (r() - 0.5) * 0.8, 0.9 + r() * 0.7, r() * 6, SANG[(r() * 3) | 0], 0.95);
  };
  if (q === 'corps') {
    flaque(0);
    if (mort()) T.corps.push(couche(x, y, r));
  } else if (q === 'taches') flaque(r() < 0.5);
  else if (q === 'pas') T.tache(7, x, 0.01, y, 1.7, r() * 6.28, SANG[1], 0.85);
  else {
    T.piece(q, x, y, r() * 6.28);
    if (r() < 0.4) flaque(1);
  }
}
function porte(T, r, d, x, y, ry) {
  T.piece(`${L.p}_porte`, x, y, ry);
  const s = Math.sin(ry),
    c = Math.cos(ry),
    v = (u, w) => [x + c * u + s * w, y - s * u + c * w];
  if (d.l) T.piece(d.l > 0 ? 'c_monte' : 'c_descend', x, y, ry);
  else {
    const [fx, fz] = v(0, -0.8);
    T.dalle('sol', fx, fz, c ? 1.12 : 1.6, c ? 1.6 : 1.12, () => 0.5);
    const [hx, hz] = v(-0.5, -0.14);
    T.vantail = [hx, hz, ry];
    T.piece(`${L.p}_vantail`, hx, hz, ry + (d.o ? 1.9 : 0));
    if (!d.o) {
      const [kx, kz] = v(0, -0.1);
      T.piece('c_chaine', kx, kz, ry);
    }
  }
  {
    const [tx, tz] = v(0, 0.13),
      g = new THREE.PlaneGeometry(1.1, 0.2)
        .rotateX(-pi / 2)
        .rotateY(ry)
        .translate(T.cx + tx, 0.012, T.cz + tz),
      c4 = new Float32Array(12).fill(0.3);
    g.setAttribute('color', new THREE.BufferAttribute(c4, 3));
    T.met('tole', g);
  } // la barre de seuil : on la voit même quand la porte est sur le mur du bas
  const [px, pz] = v(0.78, 0.02);
  if (d.o || d.l) T.lum.push({ x: T.cx + px, y: 1.9, z: T.cz + pz, c: d.l ? '#ff5a30' : '#ffb870', i: 1.9, g: 0 });
  T.piece(d.l ? 'c_veille_r' : d.o ? 'c_veille' : 'c_veille_m', px, pz, ry, 1, 1.75);
}
function issue(T) {
  T.piece(`${L.p}_issue`, 0, -M, 0);
  T.lum.push({
    x: T.cx,
    y: 1.5,
    z: T.cz - M - 0.25,
    c: { h: '#a4d2c4', o: '#f2c78c', b: '#bcc8c6' }[L.p],
    i: 3.2,
    g: 0,
  });
  T.dalle('sol', 0, -M - 0.3, B, 0.6, () => 0.8);
}
// Une pièce : trois modules de côté, la porte au sud, un aménagement selon ce qu'elle est
function salle(z) {
  const d = z.tileset.door,
    nom = d.genre in PIECES[P.lieu] ? d.genre : Object.keys(PIECES[P.lieu])[0],
    A = PIECES[P.lieu][nom],
    T = new Lot(0, 0),
    r = alea(hache('s' + z.status.rid)),
    D = PAS / 2,
    e = L.p;
  Object.assign(T, { salle: true, corps: [], amorces: {}, cx0: 0, cz0: 0 });
  const ombre = (x, y) => 0.3 + 0.7 * lisse(Math.min(D - Math.abs(x), D - Math.abs(y)) / 0.8);
  for (const x of [-B, 0, B]) for (const y of [-B, 0, B]) T.dalle(A.sol || 'sol', x, y, B, B, ombre);
  for (const u of [-B, 0, B]) {
    for (const [x, y, ry] of [
      [u, -D, 0],
      [-D, u, pi / 2],
      [D, u, -pi / 2],
      [u, D, pi],
    ])
      if (y === D && !u) {
        porte(T, r, { o: true, l: 0 }, x, y, ry);
      } else {
        mur(T, r, x, y, ry);
        if (r() < 0.7) salit(T, r, x, y, ry, 1);
      }
  }
  T.lum.length = 0;
  for (const [n, x, y, ry = 0, s = 1, h = 0] of A.L)
    if (n === 'corps') {
      if (!P.reel) T.corps.push(couche(x, y, r));
    } else if (n === 'taches' || n === 'pas') auSol(T, r, n, x, y);
    else
      T.piece(
        n.includes('_') ? n : `${e}_${n}`,
        x + (r() - 0.5) * 0.06,
        y + (r() - 0.5) * 0.06,
        ry + (r() - 0.5) * 0.05,
        s,
        h,
      );
  for (let i = 0; i < 4; i++)
    T.piece(tireP(r, L.debris), (r() - 0.5) * 4.6, (r() - 0.5) * 4, r() * 6.28, 0.8 + r() * 0.4);
  T.tache(1, (r() - 0.5) * 3, 0.006, (r() - 0.5) * 3, 1.8, r() * 6, SANG[2], 0.8);
  T.tache(6, (r() - 0.5) * 4, 0.005, (r() - 0.5) * 4, 2.6, r() * 6, SUIE, 0.7);
  T.point = A.point || [0, -1.4, pi];
  T.pose(MT[P.lieu]);
  return T;
}

/* ---------- Les corps : réserve partagée entre zombies debout, tués et cadavres du décor ---------- */
let eblouit = 1;
let zs = [],
  decM = 0;
const marches = (T) => Object.keys(T.c.clips).filter((n) => /^marche\d/.test(n));
function neuf(x, z, cap, r, plus = {}) {
  const T = plus.T || foule[(r() * foule.length) | 0],
    b = r() < 0.6 ? '~bas' : r() < 0.5 ? '~un' : '',
    ms = marches(T).filter((n) => !n.includes('~'));
  return {
    T,
    x,
    z,
    cap,
    s: 0.95 + r() * 0.12,
    ph: r() * 40,
    pas: r() * 4,
    marche: ms[(r() * ms.length) | 0] + b,
    repos: `repos${(r() * 2) | 0}` + b,
    m: 1,
    gr: r(),
    col: new THREE.Color().setHSL(r() * 0.1 + 0.04, 0.12 + r() * 0.15, 0.5 + r() * 0.3),
    ...plus,
  };
}
const couche = (x, y, r) => neuf(x, y, r() * 6.28, r, { tombe: 9, decor: true }),
  assis = (x, y, ry, r) => neuf(x, y, ry + pi + (r() - 0.5) * 0.8, r, { tombe: 9, decor: true });
function peuple(T, z, venu) {
  // les vivants attendent dans le noir, loin de la main par laquelle on arrive
  T.zs = T.corps.map((q) => ((q.x += X0 + T.cx), (q.z += Z0 + T.cz), q.loge ? couloir(T, q) : q));
  const r = T.r || alea(3),
    n = z.status.zombies,
    k = T.memoire;
  if (T.salle) return;
  if (z.zs) {
    T.zs.push(...posesJeu(T, z.zs, r));
    return;
  }
  const bras2 = [N, E, S, W].filter((d) => T.cor & d && d !== venu),
    L2 = bras2.length ? bras2 : [0];
  for (let i = 0; i < n.killed; i++) {
    const [x, y] = bras3(T, r);
    T.zs.push(couloir(T, neuf(X0 + T.cx + x, Z0 + T.cz + y, r() * 6.28, r, { tombe: 9 })));
  }
  for (let i = 0; i < n.active; i++) {
    const [dx, dz] = SENS[L2[i % L2.length]] || [0, 0],
      l = 1.0 + r() * 1.7 + (i >= L2.length ? 0.7 : 0),
      u = (r() - 0.5) * 1.1;
    T.zs.push(
      neuf(X0 + T.cx + dx * l + dz * u, Z0 + T.cz + dz * l + dx * u, r() * 6.28, r, {
        vif: true,
        eveil: 0.5 + r() * 1.3,
        loin: 1.15 + r() * 0.35 + i * 0.16,
      }),
    );
  }
  void k;
}
// Vraie partie : chaque zombie est là où le jeu le dessine, et il y reste
const posesJeu = (T, L2, r) =>
  L2.map((q, k) => {
    const c = neuf(X0 + T.cx + (q.x - 0.5) * PAS, Z0 + T.cz + (q.y - 0.5) * PAS, r() * 6.28, r, {
      k,
      ...(q.d ? { tombe: 9 } : { vif: true, eveil: 0.2 + r() * 0.8, loin: 99 }),
    });
    if (q.d) tacheMort(couloir(T, c), T, 1);
    return c;
  });
// Un mort tient en entier dans le couloir : il se couche dans la direction libre la plus proche, jamais à travers
// un mur
function couloir(T, z, vite = 1) {
  if (T.salle) return z;
  const m = M - 0.2,
    k = X0 + T.cx,
    l = Z0 + T.cz,
    dans = (x, y) =>
      (Math.abs(x) <= m && Math.abs(y) <= m) ||
      (Math.abs(y) <= m && T.cor & (x > 0 ? E : W)) ||
      (Math.abs(x) <= m && T.cor & (y > 0 ? S : N));
  let x = z.x - k,
    y = z.z - l;
  if (!dans(x, y)) {
    if (Math.abs(x) > Math.abs(y) && T.cor & (x > 0 ? E : W)) y = borne(y, -m, m);
    else if (T.cor & (y > 0 ? S : N)) x = borne(x, -m, m);
    else {
      x = borne(x, -m, m);
      y = borne(y, -m, m);
    }
    z.x = x + k;
    z.z = y + l;
  }
  if (z.couche == null) {
    z.couche = z.cap;
    for (let i = 0; i < 32; i++) {
      const a = z.cap + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * pi) / 16;
      if ([0.6, 1.2, 1.7].every((d) => dans(x - Math.sin(a) * d, y - Math.cos(a) * d))) {
        z.couche = a;
        break;
      }
    }
  }
  z.cap += tourne(z.couche - z.cap) * vite;
  return z;
}
function animeCorps(dt, t) {
  const n = new Map(foule.map((T) => [T, 0])),
    T0 = R.t,
    L2 = [...(T0?.zs || []), ...(R.vieux?.zs || [])];
  let duelZ = R.duel?.z;
  for (const z of L2) {
    if (z.vif && z.tombe == null && z !== duelZ) {
      const dx = moi.pos.x - z.x,
        dz = moi.pos.z - z.z,
        d = Math.hypot(dx, dz) || 1,
        but = Math.atan2(dx, dz);
      if (d < 5 && T0.zs.includes(z)) z.eveil -= dt;
      const v = z.eveil < 0;
      if (v) z.cap += borne(tourne(but - z.cap), -dt * 2.1, dt * 2.1);
      const face = Math.abs(tourne(but - z.cap)) < 0.7,
        va = v && face && d > z.loin && !R.marche;
      z.m += ((va ? 0 : 1) - z.m) * Math.min(1, dt * 3);
      if (va) {
        const k = z.T.c.clips[z.marche].v * z.s * 1.5 * (1 - z.m) * dt;
        z.x += (dx / d) * k;
        z.z += (dz / d) * k;
        z.pas += dt * 1.5 * (1 - z.m);
      }
      if (d < 0.62) {
        z.x -= (dx / d) * (0.62 - d);
        z.z -= (dz / d) * (0.62 - d);
      }
      const X = z.x - X0 - T0.cx,
        Y = z.z - Z0 - T0.cz;
      if (T0.zs.includes(z) && !(T0.cor & (Math.abs(X) > Math.abs(Y) ? (X > 0 ? E : W) : Y > 0 ? S : N))) {
        z.x = X0 + T0.cx + borne(X, -0.8, 0.8);
        z.z = Z0 + T0.cz + borne(Y, -0.8, 0.8);
      }
      for (const q of L2)
        if (q !== z && q.vif && q.tombe == null) {
          const a = z.x - q.x,
            b = z.z - q.z,
            e = Math.hypot(a, b) || 0.01;
          if (e < 0.6) {
            z.x += (a / e) * dt * 0.8;
            z.z += (b / e) * dt * 0.8;
          }
        }
    }
    const i = n.get(z.T);
    if (i >= NPT) continue;
    n.set(z.T, i + 1);
    z.T.m.setMatrixAt(
      i,
      z.tombe != null
        ? poseMort(z, MZ)
        : MZ.compose(V.set(z.x, Y0, z.z), Q.setFromAxisAngle(HAUT, z.cap), new THREE.Vector3().setScalar(z.s)),
    );
    z.anim
      ? z.T.anime(i, z.anim.a, z.anim.sa ?? t * 0.8 + z.ph, z.anim.b, z.anim.sb, z.anim.m)
      : z.T.anime(i, z.marche, z.pas, z.tombe != null ? 'mort' : z.repos, t * 0.8 + z.ph, z.m);
    z.T.teinte(i, z.col, z.gr);
  }
  for (const [T, k] of n) {
    T.m.count = k;
    T.m.visible = k > 0;
    T.m.instanceMatrix.needsUpdate = true;
  }
  void decM;
}
const MZ = new THREE.Matrix4();

/* ---------- Le joueur : penché, pressé, la lampe tenue devant soi ---------- */
const MAIN = [-0.2, 1.2, 0.43],
  tangue = (Ro, l) => {
    const y = Ro[3] * l[0] + Ro[4] * l[1] + Ro[5] * l[2],
      z = Ro[6] * l[0] + Ro[7] * l[1] + Ro[8] * l[2];
    return (Math.atan2(z, -y) * 180) / pi;
  };
const tient = (b, Ro, G, bob) =>
  bras(b, Ro, G, 'D', [MAIN[0] * G.ech, (MAIN[1] + bob) * G.ech, MAIN[2] * G.ech], [-1, -0.7, -0.3], [0.05, 0.02, 1]);
const GESTES = (marche) => [
  {
    nom: 'r_marche',
    de: marche,
    v: 1.4,
    fait(b, Ro, G) {
      if (b === O.dos || b === O.dos1) penche(Ro, 6);
      if (b === O.tete) penche(Ro, -7);
      if (b === O.Gcuisse) penche(Ro, -tangue(Ro, G.LT[O.Gmollet]) * 0.4);
      if (b === O.Dcuisse) penche(Ro, -tangue(Ro, G.LT[O.Dmollet]) * 0.4);
      if (b === O.Gmollet || b === O.Dmollet) penche(Ro, 7);
      tient(b, Ro, G, 0.015 * Math.sin(G.u * 4 * pi));
    },
  },
  {
    nom: 'r_repos',
    de: 'idle_look_around_01',
    fait(b, Ro, G) {
      if (b === O.dos || b === O.dos1) penche(Ro, 5);
      if (b === O.tete) penche(Ro, -4);
      if (b === O.Gcuisse) penche(Ro, -7);
      if (b === O.Dcuisse) penche(Ro, 5);
      if (b === O.Dmollet) penche(Ro, 8);
      tient(b, Ro, G, 0.008 * Math.sin(G.u * 2 * pi));
    },
  },
  {
    nom: 'r_saisi',
    de: 'idle_neutral_01',
    fait(b, Ro, G) {
      if (b === O.dos || b === O.dos1) penche(Ro, -5);
      if (b === O.Dcuisse) penche(Ro, 12);
      if (b === O.Dmollet) penche(Ro, 12);
      if (b === O.Gcuisse) penche(Ro, -12);
      if (b === O.tete) pivote(Ro, 9 * Math.sin(G.u * 6 * pi));
      tient(b, Ro, G, 0.02 * Math.sin(G.u * 10 * pi));
      bras(b, Ro, G, 'G', [0.22 * G.ech, 1.3 * G.ech, 0.34 * G.ech], [1, -0.5, -0.2]);
    },
  },
];
function geste(clip, deb = null) {
  if (moi.clip !== clip) {
    moi.clip2 = moi.clip;
    moi.deb2 = moi.deb;
    moi.clip = clip;
    moi.deb = deb;
    moi.mix = 1;
  }
}
const tempsDe = (c, deb, t) => {
  const K = moi.T.c.clips[c];
  return c === 'r_marche' ? moi.pas : deb == null ? t : borne(t - deb, 0, (K.n - 1.01) / K.ips);
};
function animeMoi(dt, t) {
  const W2 = R.marche;
  let vise = R.regard ?? moi.cap;
  if (W2) {
    const c = moi.T.c.clips.r_marche.v * moi.taille,
      pasV = W2.v;
    moi.elan += (1 - moi.elan) * Math.min(1, dt * 7);
    let reste = pasV * moi.elan * dt;
    while (reste > 0 && W2.i < W2.L.length) {
      const [x, z] = W2.L[W2.i],
        dx = x - moi.pos.x,
        dz = z - moi.pos.z,
        d = Math.hypot(dx, dz);
      if (d <= reste) {
        moi.pos.x = x;
        moi.pos.z = z;
        reste -= d;
        W2.i++;
      } else {
        moi.pos.x += (dx / d) * reste;
        moi.pos.z += (dz / d) * reste;
        moi.but = Math.atan2(dx, dz);
        reste = 0;
      }
    }
    moi.pas += (dt * pasV * moi.elan) / c;
    geste('r_marche');
    W2.fait += pasV * moi.elan * dt;
    W2.suivi?.(W2.fait);
    vise = moi.but + borne(tourne(vise - moi.but), -0.7, 0.7);
    if (W2.i >= W2.L.length) {
      R.marche = null;
      const f = W2.fin;
      f();
    }
  } else {
    moi.elan = Math.max(0, moi.elan - dt * 6);
    const D = R.duel;
    if (D) {
      moi.but = D.face;
      vise = D.face;
      geste(D.clip);
      moi.deb = t - D.s;
    } else if (R.cherche) {
      geste('crouch_gestic');
      moi.but = R.cherche.cap;
      vise = moi.but + Math.sin(t * 1.3) * 0.3;
    } else {
      geste(R.cerne ? 'r_saisi' : 'r_repos');
      if (R.regard != null && Math.abs(tourne(R.regard - moi.but)) > 0.45) moi.but = R.regard;
    }
  }
  moi.cap += tourne(moi.but - moi.cap) * Math.min(1, dt * 8);
  moi.mix = Math.max(0, moi.mix - dt * 4.5);
  const m = lisse(moi.mix);
  moi.T.anime(0, moi.clip, tempsDe(moi.clip, moi.deb, t), moi.clip2, tempsDe(moi.clip2, moi.deb2, t), m);
  moi.T.m.position.set(moi.pos.x, Y0, moi.pos.z);
  moi.T.m.rotation.y = moi.cap;
  moi.T.m.scale.setScalar(moi.taille);
  moi.lampe += tourne(vise - moi.lampe) * Math.min(1, dt * (R.duel ? 12 : 7));
  const bas = R.cherche || R.duel ? 1 : 0;
  moi.bas += (bas - moi.bas) * Math.min(1, dt * 5);
  const s = Math.sin(moi.cap),
    k = Math.cos(moi.cap),
    e = moi.taille,
    [hx, hy, hz] = [MAIN[0] * e, (MAIN[1] - 0.35 * moi.bas) * e, (MAIN[2] + 0.14) * e];
  const tr = calme ? 0 : 1,
    a =
      moi.lampe +
      tr * (Math.sin(t * 2.1) * 0.018 + Math.sin(t * 5.3) * 0.009 + (W2 ? Math.sin(moi.pas * 6.3) * 0.035 : 0)),
    x = moi.pos.x + k * hx + s * hz,
    z = moi.pos.z - s * hx + k * hz;
  lampe.position.set(x, Y0 + hy, z);
  lampe.target.position.set(x + Math.sin(a) * 4, Y0 + hy - 1.15 + tr * Math.sin(t * 3.1) * 0.05, z + Math.cos(a) * 4);
  torche.position.set(x, Y0 + hy, z);
  torche.lookAt(lampe.target.position);
  torche.scale.setScalar(1.35);
  faisceau.position.copy(torche.position);
  faisceau.rotation.y = a;
  if (R.t) {
    const T = R.t,
      g = (d) => (T.cor & d ? 1 : 0);
    murs4.value.set(g(N), g(E), g(S), g(W));
    ici2.value.set(X0 + T.cx, Z0 + T.cz, T.salle ? PAS / 2 - 0.04 : 0);
  }
  forceF.value = R.force ?? 1;
  torche.visible = !R.duel && !R.cherche;
  halo.position.set(moi.pos.x + s * 0.35, Y0 + 2.05, moi.pos.z + k * 0.35 + 0.2);
}
let torche = null;
const mailleTorche = () => {
  const g = new THREE.Group(),
    a = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.019, 0.15, 14).rotateX(pi / 2).translate(0, 0, -0.1),
      new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.4, metalness: 0.6 }),
    ),
    b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.022, 0.05, 16).rotateX(pi / 2).translate(0, 0, -0.02),
      a.material,
    ),
    c = new THREE.Mesh(
      new THREE.CircleGeometry(0.031, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.4, 5) }),
    );
  c.position.z = 0.006;
  g.add(a, b, c);
  return g;
};

// Le faisceau dans la poussière : un éventail à hauteur de main, arrêté par les murs du tronçon
let faisceau = null;
const murs4 = { value: new THREE.Vector4() },
  ici2 = { value: new THREE.Vector3() },
  forceF = { value: 1 };
function mailleFaisceau() {
  const g = new THREE.CircleGeometry(4.2, 36, -pi / 2 - 0.62, 1.24).rotateX(pi / 2).rotateY(pi),
    m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { t: tempsU, murs4, ici: ici2, f: forceF },
      vertexShader:
        'varying vec3 p,l; void main(){ l=position; vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 p,l; uniform float t,f; uniform vec4 murs4; uniform vec3 ici; ${BRUIT}
      void main(){ vec2 q=p.xz-ici.xy, a=abs(q); float m=1.08, d=length(l.xz), an=abs(atan(l.x,abs(l.z))); bool k=ici.z>0.?max(a.x,a.y)<ici.z:(a.x<m&&a.y<m)||(a.y<m&&(q.x>0.?murs4.y:murs4.w)>.5)||(a.x<m&&(q.y>0.?murs4.z:murs4.x)>.5); if(!k) discard;
        float n=b3(vec3(q*1.5,t*.12))*.7+b3(vec3(q*4.+t*.05,t*.2))*.3, grain=smoothstep(.9,1.,b3(vec3(q*34.,t*.5)+vec3(t*.3,0.,0.))); float v=smoothstep(.58,.12,an)*smoothstep(4.2,.3,d)*smoothstep(0.,.25,d)/(1.+d*.55); gl_FragColor=vec4(vec3(1.,.83,.6)*v*f*((.35+n)*.115+grain*.35),1.); }`,
    });
  const o = new THREE.Mesh(g, m);
  o.renderOrder = 5;
  o.frustumCulled = false;
  return o;
}

/* ---------- S'enfuir : la scène est dans ruine-fuite.js ---------- */
const fuites = creeFuite({
  R,
  calme,
  get moi() {
    return moi;
  },
  X: (T) => X0 + T.cx,
  Z: (T) => Z0 + T.cz,
  SENS: (x, z) => (x ? (x > 0 ? E : W) : z > 0 ? S : N),
});
// Les deux mains prises, la lampe pend au-dessus de l'épaule et éclaire celui qu'on repousse
const lampePend = (k, la) => {
  if (la) {
    torche.visible = false;
    faisceau.visible = false;
  }
  const s = Math.sin(moi.cap),
    c = Math.cos(moi.cap);
  lampe.position.lerp(V.set(moi.pos.x + c * 0.55 - s * 0.3, Y0 + 2.75, moi.pos.z - s * 0.55 - c * 0.3), k);
  lampe.target.position.lerp(V.set(moi.pos.x + s * 1.5, Y0 + 0.7, moi.pos.z + c * 1.5), k);
};
async function fuit(a) {
  const n = a.f();
  if (n.fait !== 'fuite') return;
  R.occupe = true;
  R.suite = null;
  R.E.libere();
  R.E.maj();
  await fuites.pousse();
  if (perdu()) return;
  R.occupe = false;
  R.E.message(n.t);
  R.E.maj();
  const s = R.suite;
  R.suite = null;
  if (s) pas(s); // la direction choisie pendant la bousculade
}
// Vraie partie : le joueur a cliqué « S'enfuir » et le jeu a dit oui ; s'il est déjà reparti, on va plus vite
async function bouscule(q) {
  const z = await q.lue;
  if (!q.fui || !z || R.t.salle) return true;
  q.passe(z);
  R.occupe = true;
  await fuites.pousse({ presse: q.presse });
  if (perdu()) return false;
  R.occupe = false;
  return true;
}

/* ---------- Avancer ---------- */
const marche = (L2, v, suivi) =>
    new Promise((fin) => {
      R.marche = { L: L2, i: 0, v, fait: 0, suivi, fin };
    }),
  attend = (s) => new Promise((f) => R.apres.push([s, f])),
  VIT = 2.75,
  VITR = 4.2,
  AVANCE = 0.62; // VITR, AVANCE : vraie partie, au rythme du jeu ; on s'avance de 62 % du pas pendant que son image glisse
const monde = (T, x, z) => [X0 + T.cx + x, Z0 + T.cz + z],
  local = (T) => [moi.pos.x - X0 - T.cx, moi.pos.z - Z0 - T.cz];
const cerne = () => {
  const s = P.R.zone().status;
  return s.zombies.active > 0 && !s.escaping;
};
// Un pas : le jeu dit si c'est permis, puis on marche jusqu'au tronçon suivant, construit pendant que l'on part
async function pas(d) {
  if (!R.actif || R.ferme || P.reel) return;
  if (R.t.salle) {
    if (d === S) return fais(P.actions().find((q) => q.k === 'dehors'));
    return;
  }
  if (R.occupe) {
    if ((R.marche || R.fuite) && !R.saute) R.suite = d;
    return;
  }
  const T = R.t,
    [dx, dz] = SENS[d];
  if (!(T.cor & d)) return;
  const fuit = P.R.zone().status.escaping;
  if (!P.R.bouge(dx, -dz)) {
    if (cerne()) R.E.secoue(P.phrase());
    return;
  }
  R.occupe = true;
  R.E.libere();
  R.E.maj();
  R.court = fuit;
  const z = P.R.zone(),
    T2 = troncon(z, T.cx0 + dx, T.cz0 + dz),
    v = INV[d];
  peuple(T2, z, v);
  T.amorces[d].g.visible = false;
  T2.amorces[v].g.visible = false;
  const [x, y] = local(T),
    droit = (dx ? Math.abs(y) : Math.abs(x)) < 0.35 && x * dx + y * dz > -0.4,
    C = [];
  if (!droit) {
    if (Math.abs(x) > 0.5 && Math.abs(y) > 0.2) C.push([x, 0]);
    else if (Math.abs(y) > 0.5 && Math.abs(x) > 0.2) C.push([0, y]);
    C.push([0, 0]);
  }
  const vifs = z.status.zombies.active,
    l = vifs ? PAS - 1.5 : PAS,
    L2 = [...C.map((p) => monde(T, ...p)), monde(T, dx * l, dz * l)];
  let passe2 = false;
  R.vieux = T2;
  await marche(L2, fuit ? VIT * 1.3 : VIT, () => {
    if (!passe2 && Math.hypot(moi.pos.x - X0 - T2.cx, moi.pos.z - Z0 - T2.cz) < PAS * 0.52) {
      passe2 = true;
      R.t = T2;
      R.vieux = T;
      R.E.maj();
    }
  });
  if (!passe2) {
    R.t = T2;
    R.vieux = T;
  }
  R.vieux = null;
  for (const A of Object.values(T.amorces)) A.oublie();
  T.oublie();
  T2.amorces[v].g.visible = true;
  R.occupe = false;
  const s = R.suite;
  R.suite = null;
  if (vifs) surpris(z);
  R.E.maj();
  if (s && !vifs && R.actif) pas(s);
}
function surpris(z) {
  if (!calme) R.choc = 1;
  R.E.message(P.phrase?.(), true);
  void z;
}
// Entrer dans une pièce, en sortir, prendre l'escalier : on marche jusqu'au seuil, le noir, puis l'autre décor
const perdu = () => R.ferme || !R.actif; // plus d'air pendant le geste : la sortie a déjà pris la main
async function passage(a) {
  const T = R.t;
  R.court = false;
  R.occupe = true;
  R.saute = true;
  R.E.libere();
  R.E.maj();
  if (T.salle) await marche([monde(T, 0, 2.9)], VIT);
  else if (T.seuil) {
    const [sx, sz, ry] = T.seuil,
      [x, y] = local(T),
      L2 = [];
    if (Math.hypot(x - sx, y - sz) > 0.3) {
      if (Math.abs(sx) > 1.2) {
        if (Math.abs(y) > 1.2) L2.push([0, 0]);
        L2.push([sx, 0]);
      }
      L2.push([sx, sz]);
    }
    L2.push([sx - Math.sin(ry) * 0.7, sz - Math.cos(ry) * 0.7]);
    await marche(
      L2.map((p) => monde(T, ...p)),
      VIT,
    );
  }
  await R.E.voile(true, 0.3);
  if (perdu()) return;
  if (!(await P.R.bouge(...a.bouge))) {
    if (perdu()) return;
    await R.E.voile(false, 0.3);
    R.occupe = R.saute = false;
    return R.E.maj();
  }
  const z = P.R.zone(),
    dedans = a.bouge[3] === 1;
  for (const A of Object.values(T.amorces)) A.oublie();
  T.oublie();
  R.t = null;
  const T2 = (R.t = dedans ? salle(z) : troncon(z, a.bouge[2] ? 0 : R.dehors.cx, a.bouge[2] ? 0 : R.dehors.cz));
  if (dedans) R.dehors = { cx: T.cx0, cz: T.cz0 };
  peuple(T2, z, 0);
  const [sx, sz, ry] = dedans ? [0, 2.7, pi] : T2.seuil || [0, 0, 0],
    u = Math.sin(ry),
    w = Math.cos(ry);
  placeMoi(T2, sx - u * (dedans ? 0 : 0.3), sz - w * (dedans ? 0 : 0.3), dedans ? pi : ry);
  cale();
  await attend(0.12);
  if (perdu()) return;
  R.E.maj();
  R.E.voile(false, 0.45);
  const s = z.status.zombies.active;
  if (dedans) await marche([monde(T2, 0, 1.35)], 1.6);
  else if (!s || P.reel)
    await marche(
      [monde(T2, sx + u * 0.1, sz + w * 0.1), ...(Math.abs(sx) > 1.2 ? [monde(T2, sx, 0)] : []), monde(T2, 0, 0)],
      1.9,
    );
  if (perdu()) return;
  R.occupe = R.saute = false;
  R.suite = null;
  if (s) surpris(z);
  R.E.maj();
}
async function fais(a) {
  if (!a || a.non || R.occupe || R.ferme) return;
  if (a.bouge) return passage(a);
  if (a.k === 'sort') return sort();
  if (a.k === 'fuite') return fuit(a);
  if (a.k === 'fouille') {
    const T = R.t;
    R.occupe = true;
    R.E.maj();
    const [px, pz, cap] = T.point;
    await marche([monde(T, px, pz)], VIT);
    R.cherche = { cap };
    await attend(2.6);
    R.cherche = null;
    if (perdu()) return;
  }
  const n = a.f();
  R.occupe = false;
  if (n.fait === 'tue' || n.fait === 'rate') await duel(n.fait === 'tue', undefined, n.coup);
  if (perdu()) return;
  if (n.fait === 'fuite') R.E.eclair();
  if (n.fait === 'ouvre') {
    const T = R.t,
      z = P.R.zone();
    await refait(T, z);
  }
  if (n.t) R.E.message(n.t, n.fait === 'rate');
  R.E.maj();
}
async function refait(T, z) {
  const T2 = troncon(z, T.cx0, T.cz0);
  T2.zs = T.zs;
  for (const A of Object.values(T.amorces)) A.oublie();
  T.oublie();
  R.t = T2;
}
const plusPres = () =>
  R.t.zs
    .filter((q) => q.vif && q.tombe == null)
    .sort((a, b) => Math.hypot(a.x - moi.pos.x, a.z - moi.pos.z) - Math.hypot(b.x - moi.pos.x, b.z - moi.pos.z))[0];
// Le bouclier du gardien, au bras, gênerait le geste : il est posé le temps du coup
async function duel(tue, z = plusPres(), coup = {}) {
  if (!z) return;
  R.occupe = true;
  R.E.maj();
  const [metier, mode, role] = moi.T.cle.split(',');
  moi.T.tenue(metier, 'nu', role);
  R.duel = engage(z, moi, cam.position, { ...(P.reel ? coupRuine() : coup), tue });
  R.duel.v = 1.5;
  await new Promise((f) => {
    R.finDuel = f;
  });
  moi.T.tenue(metier, mode, role);
  R.occupe = false;
  if (tue) z.vif = false;
  else z.eveil = 0;
}
// Dessiner pendant que la carte graphique prépare ses matières l'obligerait à tout finir d'un coup (1 à 2 s
// d'arrêt) : la boucle attend, sous le voile (R.prepare)
// Toutes les matières du lieu et tous les corps passent une fois devant la carte graphique, dans le noir : sinon le
// premier pas accroche
function toutesMatieres() {
  const G = new THREE.Group(),
    g = new THREE.BoxGeometry(0.01, 0.01, 0.01),
    g4 = g.clone(),
    n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g4.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4));
  for (const [k, m] of [...Object.entries(MT.commun), ...Object.entries(MT[P.lieu])]) {
    const o = new THREE.Mesh(k === 'taches' ? g4 : g, m);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.position.set(moi.pos.x, Y0 - 0.5, moi.pos.z);
    G.add(o);
  }
  for (const T of foule) {
    T.m.count = 1;
    T.m.visible = true;
    T.m.frustumCulled = false;
  }
  Sc.add(G);
  return G;
}
function placeMoi(T, x, z, cap) {
  const [X, Z] = monde(T, x, z);
  moi.pos.set(X, Y0, Z);
  moi.cap = moi.but = moi.lampe = cap;
  moi.elan = 0;
}
const portes = creePortes({
  R,
  calme,
  get cam() {
    return cam;
  },
  get moi() {
    return moi;
  },
  Y0: () => Y0,
  X: (T) => X0 + T.cx,
  Z: (T) => Z0 + T.cz,
  cote: PAS / 2,
});
let vueX = 0,
  vueZ = 0;
const cale = () => {
  const T = R.t;
  vueX = X0 + T.cx;
  vueZ = Z0 + T.cz;
};

/* ---------- Entrer, sortir ---------- */
export async function entre(partie, joueur, fini) {
  R.finiF = fini;
  const E2 = (R.E ||= Object.assign(ecran({ pas, fais, menu: joueur.menu }), { etat: () => R }));
  E2.classique = joueur.classique;
  await E2.voile(true, calme ? 0.15 : 0.55);
  pret ||= prepare();
  try {
    await pret;
  } catch (e) {
    pret = null;
    E2.voile(false, 0.5);
    throw e;
  }
  P = partie;
  L = LIEUX[P.lieu];
  R.partie = P;
  if (!torche) Sc.add((torche = mailleTorche()), (faisceau = mailleFaisceau()));
  if (!moi || moi.nom !== joueur.corps) {
    if (moi) Sc.remove(moi.T.m);
    const T = new Troupe(joueur.corps);
    Sc.add(T.m);
    ajouteGestes(joueur.corps, GESTES(joueur.marche));
    moi = {
      T,
      nom: joueur.corps,
      pos: new THREE.Vector3(),
      clip: 'r_repos',
      clip2: 'r_repos',
      deb: null,
      deb2: null,
      mix: 0,
      pas: 0,
      elan: 0,
      bas: 0,
    };
  }
  Object.assign(moi, { taille: joueur.taille });
  moi.T.tenue(...joueur.tenue);
  joueur.teinte(moi.T);
  moi.T.m.visible = true;
  Object.assign(R, {
    actif: true,
    ferme: false,
    occupe: true,
    saute: false,
    suite: null,
    marche: null,
    duel: null,
    cherche: null,
    regard: null,
    vieux: null,
    apres: [],
    choc: 0,
    avant: { scene: passe.scene, cam: passe.camera, eclat: composeur.eclat.strength, expo: rendu.toneMappingExposure },
  });
  taille();
  const z = P.R.zone();
  R.dehors = { cx: 0, cz: 0 };
  R.t = z.status.shifted ? salle(z) : troncon(z, 0, 0);
  peuple(R.t, z, 0);
  placeMoi(R.t, 0, P.reel ? 0 : -0.75, 0);
  cale();
  passe.scene = Sc;
  passe.camera = cam;
  composeur.eclat.strength = 0.32;
  rendu.toneMappingExposure = 1.35;
  E2.ouvre(P);
  image(0.016, R.temps || 0, true);
  rendu.setRenderTarget(composeur.readBuffer);
  const essaiM = toutesMatieres(),
    f = rendu.compileAsync(Sc, cam);
  rendu.setRenderTarget(null);
  R.prepare = true;
  try {
    await f;
  } finally {
    R.prepare = false;
  }
  dessine(0.016, true);
  Sc.remove(essaiM);
  essaiM.children[0].geometry.dispose();
  joueur.pose?.();
  E2.voile(false, 0.9);
  await marche([monde(R.t, 0, 0.1)], 1.5);
  R.occupe = false;
  E2.maj();
}
// Vraie partie : le jeu a déjà bougé, la scène le suit. q : { genre, d, l, lue (le tronçon, dès qu'il est lu),
// presse(), passe(z) }. Rend faux si le tronçon n'a pas pu être lu.
export async function rejoue(q) {
  if (!R.actif || R.ferme) return false;
  const lu = async () => {
    const z = await q.lue;
    return !!z && !R.ferme && R.actif && q.passe(z);
  };
  P.R.bouge = lu;
  const T = R.t;
  if (q.genre === 'surplace') return (await bouscule(q)) && surplace(q);
  if (q.genre === 'piece' || q.genre === 'dehors' || (q.genre === 'etage' && T.seuil)) {
    if (!T.salle && !T.seuil) return fondu(lu);
    await passage({ bouge: q.genre === 'etage' ? [0, 0, q.l, 0] : [0, 0, 0, q.genre === 'piece' ? 1 : -1] });
    return !!(await q.lue);
  }
  if (q.genre !== 'pas' || T.salle || !(T.cor & q.d)) return fondu(lu);
  const [dx, dz] = SENS[q.d],
    v = INV[q.d],
    [x, y] = local(T),
    C = Math.hypot(x, y) > 0.4 && (dx ? Math.abs(y) : Math.abs(x)) > 0.35 ? [monde(T, 0, 0)] : [];
  R.court = P.R.zone().status.escaping;
  R.occupe = true;
  const part = marche([...C, monde(T, dx * PAS * AVANCE, dz * PAS * AVANCE)], VITR);
  if (!(await lu())) {
    if (perdu()) return false;
    await part;
    R.occupe = false;
    return false;
  }
  const z = P.R.zone(),
    T2 = troncon(z, T.cx0 + dx, T.cz0 + dz);
  if (!T2.amorces[v]) {
    T2.oublie();
    await part;
    return fondu(lu);
  }
  peuple(T2, z, v);
  T.amorces[q.d].g.visible = false;
  T2.amorces[v].g.visible = false;
  R.vieux = T2;
  await part;
  if (perdu()) return false;
  R.t = T2;
  R.vieux = T;
  await marche([monde(T2, 0, 0)], VITR * (q.presse() ? 1.7 : 1.2));
  if (perdu()) return false;
  R.vieux = null;
  for (const A of Object.values(T.amorces)) A.oublie();
  T.oublie();
  T2.amorces[v].g.visible = true;
  R.occupe = false;
  if (z.status.zombies.active && !calme) R.choc = 1;
  return true;
}
async function fondu(lu) {
  R.occupe = R.saute = true;
  await R.E.voile(true, 0.3);
  const ok = !perdu() && (await lu());
  if (perdu()) return false;
  if (ok) {
    const z = P.R.zone(),
      T = R.t;
    for (const A of Object.values(T.amorces)) A.oublie();
    T.oublie();
    R.t = z.status.shifted ? salle(z) : troncon(z, 0, 0);
    R.dehors = { cx: 0, cz: 0 };
    peuple(R.t, z, 0);
    placeMoi(R.t, 0, 0, 0);
    cale();
  }
  await R.E.voile(false, 0.45);
  R.occupe = R.saute = false;
  return ok;
}
async function surplace(q) {
  // un zombie est tombé, une serrure a cédé
  const z = await q.lue,
    T = R.t;
  q.passe(z);
  if (T.salle) return true;
  if (JSON.stringify(q.av.tileset) !== JSON.stringify(z.tileset)) await refait(T, z);
  const L2 = R.t.zs.filter((c) => c.k != null);
  if (L2.length !== z.zs.length || L2.some((c) => c.tombe != null && !z.zs[c.k].d))
    R.t.zs = [...R.t.zs.filter((c) => c.k == null), ...posesJeu(R.t, z.zs, alea(hache(z.status.rid)))];
  else
    for (const c of L2)
      if (c.vif && z.zs[c.k].d) {
        await duel(true, c);
        if (perdu()) return false;
      }
  R.occupe = true;
  await marche([monde(R.t, 0, 0)], 1.6);
  R.occupe = false;
  return !perdu();
}
export async function sort(force = false) {
  if (!R.actif || R.ferme) return;
  R.ferme = true;
  R.occupe = true;
  R.E.maj();
  let t = '';
  if (!force) {
    await marche([monde(R.t, 0, -0.95)], VIT);
    if (!P.fin(false)) {
      R.ferme = R.occupe = false;
      return R.E.maj();
    }
  } else {
    t = P.fin?.(true);
    R.marche = null;
  }
  const rouge = force && !P.reel;
  await R.E.voile(true, rouge ? 1.1 : 0.5, rouge ? 'rouge' : '');
  fermeTout();
  R.finiF(force, t);
  await R.E.voile(false, 0.8);
}
function fermeTout() {
  if (!R.actif) return;
  R.actif = false;
  if (R.duel) finis(R.duel);
  R.E.cache();
  for (const T of [R.t, R.vieux])
    if (T) {
      for (const A of Object.values(T.amorces)) A.oublie();
      T.oublie();
    }
  R.t = R.vieux = null;
  R.duel = R.marche = null;
  fuites.oublie();
  portes.oublie();
  passe.scene = R.avant.scene;
  passe.camera = R.avant.cam;
  composeur.eclat.strength = R.avant.eclat;
  rendu.toneMappingExposure = R.avant.expo;
  jetsDans(R.avant.scene);
}

/* ---------- Boucle ---------- */
const plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  rayon = new THREE.Raycaster(),
  souris = new THREE.Vector2();
let air = 1;
const auPlan = (e, h) => {
  souris.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  rayon.setFromCamera(souris, cam);
  plan.constant = -(Y0 + h);
  return rayon.ray.intersectPlane(plan, V) ? V : null;
};
export function image(dt, t, seul) {
  R.temps = t;
  tempsU.value = t;
  taille();
  for (let i = R.apres.length - 1; i >= 0; i--) if ((R.apres[i][0] -= dt) <= 0) R.apres.splice(i, 1)[0][1]();
  const s = P.R.zone().status;
  R.cerne = s.zombies.active > 0;
  if (R.souris && !R.tactile) {
    const p = auPlan(R.souris, 1);
    if (p && Math.hypot(p.x - moi.pos.x, p.z - moi.pos.z) > 0.35)
      R.regard = Math.atan2(p.x - moi.pos.x, p.z - moi.pos.z);
  } else if (R.cerne && !R.marche && (R.tactile || !R.souris)) {
    const z = plusPres();
    if (z) R.regard = Math.atan2(z.x - moi.pos.x, z.z - moi.pos.z);
  }
  if (R.duel) {
    const D = R.duel,
      fini = !avanceCombat(D, dt);
    if (fini) {
      R.duel = null;
      finis(D);
    }
    if (D.z.tombe != null) couloir(R.t, D.z, fini ? 1 : Math.min(1, dt * 9));
    if (fini) {
      if (D.tue) {
        D.z.sang = 0;
        tacheMort(D.z);
      }
      R.finDuel?.();
    }
  }
  if (R.duel?.touche && !R.duel.vu) {
    R.duel.vu = true;
    if (!calme) R.choc = 0.7;
  }
  fuites.avance(dt, t);
  faisceau.visible = true;
  animeMoi(dt, t);
  animeCorps(dt, t);
  animeGestes(dt);
  animeEffets(dt);
  animeSang(dt);
  fuites.corps(dt, t, tempsDe, lampePend);
  // La caméra : presque à la verticale, elle glisse d'un tronçon à l'autre avec le joueur
  const T = R.t,
    k = R.occupe && R.marche && !R.saute ? 0.82 : T.salle ? 0.22 : 0.3,
    cx = X0 + T.cx,
    cz = Z0 + T.cz,
    bx = cx + (moi.pos.x - cx) * k,
    bz = cz + (moi.pos.z - cz) * k,
    a = Math.min(1, dt * (P.reel ? 6 : 3.4));
  vueX += (bx - vueX) * a;
  vueZ += (bz - vueZ) * a;
  R.choc = Math.max(0, R.choc - dt * 1.6);
  const q = R.choc * R.choc * 0.16,
    h = cam.userData.h * (T.salle ? 1.17 : 1),
    ox = calme ? 0 : Math.sin(t * 0.37) * 0.05,
    oz = calme ? 0 : Math.sin(t * 0.53) * 0.04;
  cam.position.set(vueX + ox + Math.sin(t * 61) * q, Y0 + h, vueZ + 0.62 + oz + Math.cos(t * 53) * q);
  cam.up.set(0, 0, -1);
  cam.lookAt(vueX + ox * 0.4, Y0, vueZ + 0.02);
  vu.value.set(vueX - X0, vueZ - Z0, T.salle ? 5.6 : 3.7, T.salle ? 8 : 6.1);
  // L'air qui manque : la lampe faiblit, l'image se resserre et respire
  const o = lisse(s.timeout / 60);
  air += ((s.timeout < 60 ? 0.28 + 0.72 * o : 1) - air) * Math.min(1, dt * 2);
  const coup = calme
    ? 1
    : 1 -
      0.06 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 2.7)) -
      (Math.sin(t * 0.83) * Math.sin(t * 1.9 + 1) > 0.93 ? 0.4 * (Math.sin(t * 47) > 0) : 0) -
      (air < 0.9 && Math.sin(t * 23) * Math.sin(t * 3.1) > 0.55 ? 0.45 : 0);
  R.force = air * coup;
  if (!seul) {
    let pres = R.fuite ? 1.15 : 9;
    if (!R.duel)
      for (const q of R.t.zs)
        if (q.vif && q.tombe == null) pres = Math.min(pres, Math.hypot(q.x - lampe.position.x, q.z - lampe.position.z));
    const but = borne((pres / 3.8) ** 1.8, 0.08, 1);
    eblouit += (but - eblouit) * Math.min(1, dt * 9);
  } // un corps tout contre la lampe ne doit pas devenir blanc : l'œil s'y fait
  lampe.intensity = R.lampe * R.force * eblouit;
  halo.intensity = R.halo * (0.55 + 0.45 * air) * (0.35 + 0.65 * eblouit);
  fond.intensity = R.fond * (L.clair || 1) * (T.salle ? 1.5 : 1);
  const lu = T.lum;
  lueurs.forEach((l, i) => {
    const e = lu[i],
      c = e ? e.i * (e.g ? neon(t + i * 3) : 1) * 0.8 : 0;
    if (e) {
      if (l.userData.e !== e) {
        l.intensity *= 0.0;
        l.userData.e = e;
      }
      l.position.set(X0 + e.x, Y0 + e.y, Z0 + e.z);
      l.color.set(e.c);
    }
    l.intensity += (c - l.intensity) * Math.min(1, dt * (e?.g ? 40 : 4));
  });
  MT.commun.tube.emissiveIntensity = MT.commun.tube.userData.f * neon(t);
  MT.commun.rouge.emissiveIntensity = MT.commun.rouge.userData.f * (0.75 + 0.25 * Math.sin(t * 2.4));
  if (seul) return;
  portes.suit(
    P,
    vueX,
    vueZ,
    h,
    cx + (moi.pos.x - cx) * (T.salle ? 0.22 : 0.3),
    cz + (moi.pos.z - cz) * (T.salle ? 0.22 : 0.3),
  );
  R.E.suit(s, dt, t);
  R.E.menace(R.cerne);
  if (s.timeout <= 0 && !R.ferme) sort(true);
}
export function dessine(dt, pair) {
  if (R.prepare) return;
  if (!etat.leger || pair) rendu.shadowMap.needsUpdate = true;
  composeur.render(dt);
}
const neon = (t) => {
  if (calme) return 1;
  const a = Math.sin(t * 1.7) * Math.sin(t * 0.61 + 2),
    b = Math.sin(t * 37) * Math.sin(t * 13.3);
  return a > 0.35 ? (b > -0.1 ? 1 : 0.12) : a < -0.6 ? 0.08 : 0.92 + 0.08 * b;
};
/* Le sang qui s'étale sous un zombie qu'on vient d'abattre */
const nappes = [];
function tacheMort(z, L2 = R.t, t = 0) {
  const x = z.x - Math.sin(z.cap) * 1.1 - X0,
    y = z.z - Math.cos(z.cap) * 1.1 - Z0,
    T = new Lot(x, y);
  T.tache(0, 0, 0.013, 0, 1.7, z.gr * 6, '#5c0b0d', 0.96);
  T.pose(MT[P.lieu]);
  const g = T.g.children[0].geometry;
  g.translate(-x, 0, -y);
  T.g.position.set(X0 + x, Y0, Z0 + y);
  L2.g.add(T.g);
  T.g.position.sub(L2.g.position);
  nappes.push({ o: T.g, t });
}
function animeSang(dt) {
  for (let i = nappes.length - 1; i >= 0; i--) {
    const n = nappes[i];
    n.t += dt / 3.5;
    const e = 0.15 + 0.85 * (1 - (1 - Math.min(1, n.t)) ** 2);
    n.o.scale.set(e, 1, e);
    if (n.t >= 1) nappes.splice(i, 1);
  }
}
Object.assign(R, { lampe: 62, halo: 7.5, fond: 0.62 });

/* ---------- Toucher la scène : le couloir ou la porte où l'on veut aller ; glisser du doigt avance ---------- */
export function touche(e, bas) {
  if (!R.actif || P.reel) return;
  const dx = e.clientX - bas[0],
    dy = e.clientY - bas[1];
  if (Math.hypot(dx, dy) > 34) {
    if (e.pointerType !== 'mouse') pas(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? E : W) : dy > 0 ? S : N);
    return;
  }
  if (Math.hypot(dx, dy) > 10) return;
  const p = auPlan(e, 0);
  if (!p) return;
  const T = R.t,
    x = p.x - X0 - T.cx,
    z = p.z - Z0 - T.cz,
    A = P.actions();
  if (e.pointerType !== 'mouse') R.regard = Math.atan2(p.x - moi.pos.x, p.z - moi.pos.z);
  if (T.salle) {
    if (z > 2.6) fais(A.find((q) => q.k === 'dehors'));
    return;
  }
  if (T.seuil) {
    const [sx, sz, ry] = T.seuil,
      ux = x - (sx - Math.sin(ry) * 0.7),
      uz = z - (sz - Math.cos(ry) * 0.7);
    if (Math.hypot(ux, uz) < 0.68) {
      const a = A.find((q) => ['entre', 'escalier', 'sort'].includes(q.k));
      if (a?.k === 'sort')
        return R.E.demande('Quitter le bâtiment ? Une seule visite est possible par jour.', () => fais(a));
      if (a) return fais(a);
      if (Math.hypot(ux, uz) < 0.6) return R.E.message(P.phrase());
    }
  }
  if (Math.max(Math.abs(x), Math.abs(z)) > 1.3) pas(Math.abs(x) > Math.abs(z) ? (x > 0 ? E : W) : z > 0 ? S : N);
}
export function clavier(e) {
  if (!R.actif || P.reel || e.ctrlKey || e.metaKey || e.altKey) return false;
  const d =
    { ArrowUp: N, ArrowDown: S, ArrowLeft: W, ArrowRight: E }[e.key] || { KeyW: N, KeyS: S, KeyA: W, KeyD: E }[e.code];
  if (d) {
    e.preventDefault();
    pas(d);
    return true;
  }
  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest?.('button, a, [role="button"]')) {
    const a = P.actions().find((q) => !q.non && !q.conf && !['dehors', 'sort'].includes(q.k));
    if (a) {
      e.preventDefault();
      fais(a);
    }
    return true;
  }
  return false;
}
addEventListener('pointermove', (e) => {
  if (R.actif) {
    R.tactile = e.pointerType !== 'mouse';
    R.souris = e.target.id === 'scene' ? { clientX: e.clientX, clientY: e.clientY } : null;
  }
});
export const menace = () => (R.actif && !R.ferme ? P.R.zone().status.zombies.active : null),
  actif = () => R.actif,
  arrete = fermeTout;

/* ---------- Pour les essais : poser n'importe quel tronçon, porte, pièce, nombre de zombies ---------- */
export const essai = {
  R,
  pousse: (o) => fuites.pousse(o),
  MT: () => MT,
  V11,
  cam: () => cam,
  Sc: () => Sc,
  pas,
  fais,
  sort,
  moi: () => moi,
  lampe: () => lampe,
  async montre({ tile = 10, door = null, deco = 0, z = 0, morts = 0, cap = null, piece = false, x = 0, y = 0 } = {}) {
    const zone = {
      status: { rid: 'e' + tile + deco, zombies: { active: z, killed: morts } },
      tileset: { tile, door, deco },
      sol: [],
    };
    for (const A of Object.values(R.t.amorces)) A.oublie();
    R.t.oublie();
    R.t = piece ? salle(zone) : troncon(zone, 0, 0);
    peuple(R.t, zone, 0);
    placeMoi(R.t, x, y, cap ?? 0);
    if (cap != null) {
      R.regard = cap;
      R.souris = null;
    }
    cale();
  },
  tris: () => {
    let n = 0,
      m = 0;
    Sc.traverse((o) => {
      if (o.isMesh && o.visible) {
        m++;
        n +=
          ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
      }
    });
    return [Math.round(n), m];
  },
};
