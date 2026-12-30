// Tissus qui vivent avec le vent de la ville : drapeaux et fanions tenus par une hampe, linge, rideaux et
// guirlandes pendus à leur corde. Tout se passe dans le nuanceur, et l'ombre suit.
import * as THREE from 'three';
import { mats } from './base.js';
// souple (x, y, z, w) : x > 0, un drapeau, à x mètres de sa hampe ; x < 0, un tissu pendu, à -x mètres sous son
// attache, qui se balance selon (z, w) ; y : décalage, pour que deux voisins ne battent pas ensemble
export const flotte = { value: new THREE.Vector2() }; // x : phase, y : force
const DEBUT = '#include <common>\nattribute vec4 souple; uniform vec2 flotte;',
  BOUGE = `#include <begin_vertex>
    if(souple.x!=0.){ float d=position.x*2.*step(0.,souple.x)+souple.y, f=flotte.y, p=flotte.x; mat4 pM=modelMatrix;
      #ifdef USE_INSTANCING
        pM=pM*instanceMatrix;
      #endif
      d+=pM[3].x*.7+pM[3].z*.9;
      if(souple.x>0.){ float s=souple.x; transformed.z+=s*(sin(s*7.-p+d)*(.05+.2*f)+sin(s*13.-p*1.7+d)*.07*f); transformed.y-=s*(1.-f)*.5+s*.06*f*sin(p*.8+d); transformed.x-=s*(1.-f)*.18; }
      else { float s=-souple.x; vec3 n=vec3(souple.z,0.,souple.w); float c=(pM*vec4(n,0.)).x/length(pM[0].xyz), l=s*(c*f*(.42+.16*sin(p*.3+d))+sin(p*.4+d*1.3)*(.012+.05*f)+sin(s*5.5-p*.9+d+position.x*2.6+position.z*2.6)*(.008+.085*f)); transformed+=n*l; transformed.y+=l*l/max(s,.05)*.5; } }`;
const plie = (s) => {
  s.uniforms.flotte = flotte;
  s.vertexShader = s.vertexShader.replace('#include <common>', DEBUT).replace('#include <begin_vertex>', BOUGE);
};
const ombre = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
ombre.customProgramCacheKey = () => 'toile-vent-ombre';
ombre.onBeforeCompile = plie;
export const ombreTissu = (k) => {
  if (k.geometry.attributes.souple) k.customDepthMaterial = ombre;
  return k;
};

/* ---------- Les morceaux d'une pièce : tout ce qui se touche ---------- */
function morceaux(g) {
  const p = g.attributes.position,
    n = p.count,
    de = Array.from({ length: n }, (_, i) => i),
    tete = (i) => {
      while (de[i] !== i) i = de[i] = de[de[i]];
      return i;
    },
    vu = new Map(),
    I = g.index.array;
  for (let i = 0; i < n; i++) {
    const c = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`,
      v = vu.get(c);
    if (v === undefined) vu.set(c, i);
    else de[tete(i)] = tete(v);
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = tete(I[i]);
    de[tete(I[i + 1])] = a;
    de[tete(I[i + 2])] = a;
  }
  const L = new Map();
  for (let i = 0; i < n; i++) {
    const t = tete(i);
    let m = L.get(t);
    if (!m) L.set(t, (m = { v: [], b: new THREE.Box3() }));
    m.v.push(i);
    m.b.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i));
  }
  return [...L.values()].map(({ v, b }) => ({
    v,
    n: v.length,
    b,
    l: b.max.x - b.min.x,
    h: b.max.y - b.min.y,
    p: b.max.z - b.min.z,
  }));
}
// Drapeaux : [pièce, quels morceaux, matière]. La hampe est toujours du côté des x les plus petits
const HAMPES = [
  ['piquet', () => true],
  ['borne', (m) => m.b.min.y > 0.5],
  ['m8', (m) => m.b.max.y > 9],
  ['m8a', (m) => m.b.max.y > 9],
  ['m8b', (m) => m.b.max.y > 9],
  ['chateau_sable', () => true],
  ['detecteur_eau', (m) => m.n === 24],
  ['pieges_chats', (m) => m.n === 12],
];
// Tissus pendus : fins, attachés par le haut
const PENDUS = [
    'p_us_linge1',
    'p_us_linge2',
    'source',
    'douches',
    'infirmerie',
    'sanctuaire',
    'hamame',
    'm8',
    'm8a',
    'm8b',
    'p_fausse_ville',
    'cantine',
    'p_rideau',
  ],
  pendu = (m) =>
    Math.min(m.l, m.p) < 0.26 &&
    Math.max(m.l, m.p) < 1.8 &&
    Math.max(m.l, m.p) > 0.12 &&
    m.h > 0.22 &&
    m.b.min.y > 0.1 &&
    m.b.max.y < 5;
export function tissus(pieces) {
  const pose = (g, m, f) => {
      let a = g.attributes.souple;
      if (!a)
        g.setAttribute('souple', (a = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)));
      for (const i of m.v) a.setXYZW(i, ...f(g.attributes.position, i));
    },
    ph = (m) => (m.b.min.x * 3.7 + m.b.min.y * 5.3 + m.b.min.z * 2.9) % 6.28;
  const toile = (n) =>
    (pieces[n] || [])
      .filter((q) => q.n === 'toile' && q.g.index)
      .map((q) => [q.g, (q.g.userData.morceaux ||= morceaux(q.g))]);
  for (const [n, qui] of HAMPES)
    for (const [g, L] of toile(n))
      for (const m of L) if (qui(m)) pose(g, m, (p, i) => [Math.max(1e-4, p.getX(i) - m.b.min.x), ph(m), 0, 0]);
  for (const n of PENDUS)
    for (const [g, L] of toile(n)) {
      const T = L.filter(pendu),
        G = [];
      for (const m of T) {
        const b = m.b.clone().expandByScalar(0.03),
          k = G.filter((q) => q.b.intersectsBox(b));
        const u = { L: [m], b };
        for (const q of k) {
          u.L.push(...q.L);
          u.b.union(q.b);
          G.splice(G.indexOf(q), 1);
        }
        G.push(u);
      } // un vêtement fait de plusieurs morceaux se balance d'un bloc
      for (const u of G) {
        const l = u.L.reduce((a, b) => (a.n > b.n ? a : b)),
          N = g.attributes.normal,
          d = [0, 0];
        for (const i of l.v) {
          const x = N.getX(i),
            z = N.getZ(i),
            s = x * d[0] + z * d[1] < 0 ? -1 : 1;
          d[0] += x * s;
          d[1] += z * s;
        }
        const k = Math.hypot(...d) || 1,
          y0 = u.b.max.y - 0.05;
        for (const m of u.L) pose(g, m, (p, i) => [-Math.max(1e-4, y0 - p.getY(i)), ph(u), d[0] / k, d[1] / k]);
      }
    }
  for (const L of Object.values(pieces)) for (const q of L) delete q.g.userData.morceaux;
  const m = mats.toile,
    av = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'toile-vent';
  m.onBeforeCompile = (s, r) => {
    av(s, r);
    plie(s);
  };
}
// Un fanion ajouté après coup : hampe(morceau) donne le x de sa hampe, ou rien si ce morceau n'en est pas un
export function drapeau(g, hampe) {
  const p = g.attributes.position,
    a = new THREE.BufferAttribute(new Float32Array(p.count * 4), 4);
  g.setAttribute('souple', a);
  morceaux(g).forEach((m, k) => {
    const x = hampe(m);
    if (x != null) for (const i of m.v) a.setXYZW(i, Math.max(1e-4, Math.abs(p.getX(i) - x)), k * 1.9, 0, 0);
  });
}
