// Ce que font les corps dehors : la chute d'un zombie, le sang et la terre qui volent.
import * as THREE from 'three';
import { scene, sol } from './base.js';
const HAUT = new THREE.Vector3(0, 1, 0),
  M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  N = new THREE.Vector3();
const lisse = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
const penche = (x, z) =>
  Q.setFromUnitVectors(
    HAUT,
    N.set(sol(x - 0.4, z) - sol(x + 0.4, z), 0.8, sol(x, z - 0.4) - sol(x, z + 0.4)).normalize(),
  );

/* ---------- Gouttes et mottes : une seule maille, chacune suit sa chute ---------- */
const NJ = 260,
  vol = [];
let jets = null,
  suiv = 0;
function mailleJets() {
  jets = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    NJ,
  );
  jets.frustumCulled = false;
  jets.castShadow = true;
  jets.setColorAt(0, new THREE.Color());
  for (let i = 0; i < NJ; i++) {
    vol.push({ t: 9 });
    jets.setMatrixAt(i, M4.makeScale(0, 0, 0));
  }
  jets.visible = false;
  scene.add(jets);
}
export function jette(
  x,
  y,
  z,
  cap,
  { n = 14, v = 2.4, haut = 1.8, large = 1.1, e = 0.022, couleurs = ['#4a0a07'] } = {},
) {
  if (!jets) mailleJets();
  jets.visible = true;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const k = suiv++ % NJ,
      a = cap + (Math.random() - 0.5) * large * 2,
      w = v * (0.35 + Math.random() * 0.8);
    Object.assign(vol[k], {
      t: 0,
      x,
      y,
      z,
      vx: Math.sin(a) * w,
      vz: Math.cos(a) * w,
      vy: haut * (0.4 + Math.random() * 0.8),
      e: e * (0.5 + Math.random()),
      fin: 1.1 + Math.random() * 0.5,
    });
    jets.setColorAt(k, c.set(couleurs[i % couleurs.length]));
  }
  jets.instanceColor.needsUpdate = true;
}
function animeJets(dt) {
  if (!jets?.visible) return;
  let la = false;
  vol.forEach((g, i) => {
    if (g.t > 5) return;
    g.t += dt;
    if (g.t > g.fin) {
      g.t = 9;
      jets.setMatrixAt(i, M4.makeScale(0, 0, 0));
      la = true;
      return;
    }
    la = true;
    const bas = sol(g.x, g.z) + g.e * 0.4;
    if (g.y > bas || g.vy > 0) {
      g.vy -= 9.8 * dt;
      g.x += g.vx * dt;
      g.y = Math.max(bas, g.y + g.vy * dt);
      g.z += g.vz * dt;
    }
    const s = g.e * Math.min(1, (g.fin - g.t) * 5);
    jets.setMatrixAt(i, M4.compose(P.set(g.x, g.y, g.z), Q.identity(), S.set(s, s, s)));
  });
  jets.instanceMatrix.needsUpdate = true;
  jets.visible = la;
}

/* ---------- Flaques sous les corps ---------- */
const NF = 80;
let flaques = null;
export function poseFlaques(L, tache) {
  // [x, z, taille, angle]
  if (!flaques) {
    flaques = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: '#3a0705',
        map: tache,
        transparent: true,
        opacity: 0.88,
        roughness: 0.5,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
      NF,
    );
    flaques.receiveShadow = true;
    flaques.frustumCulled = false;
    scene.add(flaques);
  }
  flaques.count = Math.min(NF, L.length);
  flaques.visible = L.length > 0;
  L.slice(0, NF).forEach(([x, z, e, a], i) => {
    penche(x, z).multiply(new THREE.Quaternion().setFromAxisAngle(HAUT, a));
    flaques.setMatrixAt(i, M4.compose(P.set(x, sol(x, z) + 0.03, z), Q, S.set(e, 1, e * 0.8)));
  });
  flaques.instanceMatrix.needsUpdate = true;
}

export const animeGestes = animeJets,
  jetsDans = (s) => {
    if (!jets) mailleJets();
    s.add(jets);
  }; // les gouttes suivent la scène que l'on regarde

/* ---------- Un corps qui tombe : z.tombe, secondes depuis le début de la chute ; z.chute, sa durée (armes.js) ---------- */
const CHUTE = 0.62;
export const bascule = (z) => {
  if (z.tombe == null) return 0;
  const u = Math.min(1, z.tombe / (z.chute || CHUTE));
  return u < 1 ? u * u * (0.35 + 0.65 * u) : 1;
}; // 0 debout, 1 à terre : la chute accélère
// Pose d'un corps qui bascule en arrière sur ses talons et épouse la pente
export function poseMort(z, M) {
  const b = bascule(z),
    u = Math.sin(z.cap),
    v = Math.cos(z.cap),
    y = sol(z.x, z.z),
    pente = Math.atan2(sol(z.x - u * 1.7, z.z - v * 1.7) - y, 1.7);
  return M.compose(
    P.set(z.x, y + 0.12 * b, z.z),
    Q.setFromEuler(new THREE.Euler(-(Math.PI / 2 - pente) * b, z.cap, (z.roule || 0) * b, 'YXZ')),
    S.setScalar(z.s),
  );
}
