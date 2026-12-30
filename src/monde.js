// Outils de construction 3D partagés : tirage au sort répétable, bruit, formes simples.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function alea(graine) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const h2 = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function bruit(x, y) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const f = (v) => v * v * (3 - 2 * v);
  const u = f(x - xi),
    v = f(y - yi);
  const a = h2(xi, yi),
    b = h2(xi + 1, yi),
    c = h2(xi, yi + 1),
    d = h2(xi + 1, yi + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
export const dunes = (x, z) =>
  bruit(x * 0.035, z * 0.035) * 5 + bruit(x * 0.11 + 9, z * 0.11) * 1.3 + bruit(x * 0.4, z * 0.4 + 4) * 0.25;

export const lisse = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Assemble des formes simples colorées en un seul maillage : un bâtiment = un appel de dessin.
export class Kit {
  constructor(graine = 1) {
    this.g = [];
    this.r = alea(graine);
  }
  ajoute(geo, couleur, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    const c = new THREE.Color(couleur);
    c.offsetHSL(0, 0, (this.r() - 0.5) * 0.05);
    const n = g.attributes.position.count,
      t = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      t[i * 3] = c.r;
      t[i * 3 + 1] = c.g;
      t[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(t, 3));
    this.g.push(g);
    return this;
  }
  boite(l, h, p, couleur, x, y, z, ry = 0, rx = 0, rz = 0) {
    return this.ajoute(new THREE.BoxGeometry(l, h, p), couleur, x, y + h / 2, z, rx, ry, rz);
  }
  tube(r1, r2, h, couleur, x, y, z, cotes = 8, rx = 0, rz = 0) {
    return this.ajoute(new THREE.CylinderGeometry(r1, r2, h, cotes), couleur, x, y + h / 2, z, rx, 0, rz);
  }
  boule(r, couleur, x, y, z) {
    return this.ajoute(new THREE.IcosahedronGeometry(r, 0), couleur, x, y, z, this.r(), this.r(), 0);
  }
  geometrie() {
    const g = mergeGeometries(this.g);
    g.computeVertexNormals();
    return g;
  }
  maille(matiere) {
    const m = new THREE.Mesh(this.geometrie(), matiere);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

export const matiere = (o = {}) =>
  new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0.02, ...o });

export const TEINTES = {
  bois: '#7a5636',
  boisClair: '#a07a4c',
  boisSombre: '#4a3524',
  tole: '#7e8c8b',
  rouille: '#9c4f2c',
  petrole: '#2f5a63',
  toile: '#c9b68c',
  beton: '#8f8a7c',
  sable: '#c49a62',
  noir: '#22252a',
  rouge: '#a8342a',
  ocre: '#d39a36',
  os: '#d9d0b4',
  peau: '#b98d6b',
  mort: '#7f8f6a',
};

export function geoZombie() {
  const k = new Kit(5),
    T = TEINTES;
  k.boite(0.28, 0.75, 0.28, '#3b4038', -0.18, 0, 0).boite(0.28, 0.75, 0.28, '#34392f', 0.18, 0, 0.1);
  k.boite(0.72, 0.85, 0.4, '#5a5547', 0, 0.72, 0.05, 0, 0.16);
  k.boite(0.18, 0.18, 0.85, T.mort, -0.36, 1.25, 0.5).boite(0.18, 0.18, 0.7, T.mort, 0.36, 1.12, 0.42);
  k.boite(0.44, 0.46, 0.44, T.mort, 0.05, 1.56, 0.16, 0.25);
  return k.geometrie();
}
export function geoCitoyen(veste = '#3f6f78') {
  const k = new Kit(6),
    T = TEINTES;
  k.boite(0.26, 0.75, 0.26, '#3a352e', -0.17, 0, 0).boite(0.26, 0.75, 0.26, '#3a352e', 0.17, 0, 0);
  k.boite(0.7, 0.8, 0.42, veste, 0, 0.72, 0);
  k.boite(0.16, 0.7, 0.2, veste, -0.44, 0.78, 0).boite(0.16, 0.7, 0.2, veste, 0.44, 0.78, 0);
  k.boite(0.42, 0.42, 0.42, T.peau, 0, 1.55, 0).boite(0.5, 0.14, 0.5, '#5b3d27', 0, 1.9, 0);
  k.boite(0.5, 0.56, 0.24, '#6a5a34', 0, 0.88, -0.32);
  return k.geometrie();
}

export function ciel() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      haut: { value: new THREE.Color() },
      bas: { value: new THREE.Color() },
      astre: { value: new THREE.Vector3(0, 1, 0) },
      halo: { value: new THREE.Color() },
    },
    vertexShader:
      'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 haut,bas,astre,halo;
      void main(){ vec3 n=normalize(d); float h=pow(clamp(n.y*1.15,0.,1.),.55);
      float s=max(dot(n,normalize(astre)),0.);
      gl_FragColor=vec4(mix(bas,haut,h)+halo*(pow(s,9.)*.45+smoothstep(.9985,.9992,s)*1.6),1.); }`,
  });
  const c = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), m);
  c.frustumCulled = false;
  return c;
}

export function etoiles() {
  const r = alea(77),
    p = [];
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2,
      y = r() * 0.95 + 0.04,
      q = Math.sqrt(1 - y * y);
    p.push(Math.cos(a) * q * 280, y * 280, Math.sin(a) * q * 280);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({
      color: '#dfe8ee',
      size: 1.5,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
}

export function poussiere(n, rayon, haut) {
  const r = alea(12),
    p = [];
  for (let i = 0; i < n; i++) p.push((r() - 0.5) * rayon * 2, r() * haut, (r() - 0.5) * rayon * 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const pts = new THREE.Points(
    g,
    new THREE.PointsMaterial({ color: '#e8cf9e', size: 0.14, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  pts.userData.avance = (dt) => {
    const a = g.attributes.position;
    for (let i = 0; i < n; i++) {
      let x = a.getX(i) + dt * (1.4 + (i % 5) * 0.3);
      if (x > rayon) x = -rayon;
      a.setX(i, x);
    }
    a.needsUpdate = true;
  };
  return pts;
}
