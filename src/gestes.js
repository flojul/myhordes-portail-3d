// Ce que font les corps dehors : le coup porté à un zombie, sa chute, le sang et la terre qui volent, le trou de celui qui fouille.
import * as THREE from 'three';
import { alea } from './monde.js';
import { scene, sol } from './base.js';
import { voieLibre } from './emprises.js';
const HAUT = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3();
const lisse = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const penche = (x, z) => Q.setFromUnitVectors(HAUT, N.set(sol(x - .4, z) - sol(x + .4, z), .8, sol(x, z - .4) - sol(x, z + .4)).normalize());

/* ---------- Gouttes et mottes : une seule maille, chacune suit sa chute ---------- */
const NJ = 120, vol = []; let jets = null, suiv = 0;
function mailleJets() { jets = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .7 }), NJ); jets.frustumCulled = false; jets.castShadow = true; jets.setColorAt(0, new THREE.Color()); for (let i = 0; i < NJ; i++) { vol.push({ t: 9 }); jets.setMatrixAt(i, M4.makeScale(0, 0, 0)); } jets.visible = false; scene.add(jets); }
export function jette(x, y, z, cap, { n = 14, v = 2.4, haut = 1.8, large = 1.1, e = .022, couleurs = ['#4a0a07'] } = {}) {
  if (!jets) mailleJets(); jets.visible = true; const c = new THREE.Color();
  for (let i = 0; i < n; i++) { const k = suiv++ % NJ, a = cap + (Math.random() - .5) * large * 2, w = v * (.35 + Math.random() * .8); Object.assign(vol[k], { t: 0, x, y, z, vx: Math.sin(a) * w, vz: Math.cos(a) * w, vy: haut * (.4 + Math.random() * .8), e: e * (.5 + Math.random()), fin: 1.1 + Math.random() * .5 }); jets.setColorAt(k, c.set(couleurs[i % couleurs.length])); } jets.instanceColor.needsUpdate = true;
}
function animeJets(dt) {
  if (!jets?.visible) return; let la = false;
  vol.forEach((g, i) => { if (g.t > 5) return; g.t += dt; if (g.t > g.fin) { g.t = 9; jets.setMatrixAt(i, M4.makeScale(0, 0, 0)); la = true; return; } la = true; const bas = sol(g.x, g.z) + g.e * .4; if (g.y > bas || g.vy > 0) { g.vy -= 9.8 * dt; g.x += g.vx * dt; g.y = Math.max(bas, g.y + g.vy * dt); g.z += g.vz * dt; } const s = g.e * Math.min(1, (g.fin - g.t) * 5); jets.setMatrixAt(i, M4.compose(P.set(g.x, g.y, g.z), Q.identity(), S.set(s, s, s))); });
  jets.instanceMatrix.needsUpdate = true; jets.visible = la;
}

/* ---------- Flaques sous les corps ---------- */
const NF = 80; let flaques = null;
export function poseFlaques(L, tache) {       // [x, z, taille, angle]
  if (!flaques) { flaques = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3a0705', map: tache, transparent: true, opacity: .88, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), NF); flaques.receiveShadow = true; flaques.frustumCulled = false; scene.add(flaques); }
  flaques.count = Math.min(NF, L.length); flaques.visible = L.length > 0; L.slice(0, NF).forEach(([x, z, e, a], i) => { penche(x, z).multiply(new THREE.Quaternion().setFromAxisAngle(HAUT, a)); flaques.setMatrixAt(i, M4.compose(P.set(x, sol(x, z) + .03, z), Q, S.set(e, 1, e * .8))); }); flaques.instanceMatrix.needsUpdate = true;
}

/* ---------- Le trou de la fouille : terre retournée devant soi, tas de déblais à côté ---------- */
let trou = null, fouille = { t: 0, ou: null, jet: 0 };
function mailleTrou(tache) {
  const r = alea(63), g = new THREE.Group(), tas = new THREE.SphereGeometry(1, 72, 40, 0, Math.PI * 2, 0, Math.PI * .56), p = tas.attributes.position, c = [], k = new THREE.Color(), H = Array.from({ length: 4096 }, () => r()), h = (x, y) => H[((x * 57 + y * 131) % 4096 + 4096) % 4096], bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = lisse(x - i), v = lisse(y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.min(1, Math.hypot(x, z)), a = bruit(x * 3 + 9, z * 3 + 9), b = bruit(x * 11 + 40, z * 11 + 7), e = bruit(x * 31 + 90, z * 31 + 60), bord = 1 + .5 * (bruit(x / (d || 1) * 2.4 + 20, z / (d || 1) * 2.4 + 20) - .5) * d; p.setXYZ(i, x * bord * .6, Math.max(-.04, (1 - d) ** 1.25 * .24 * (.7 + .6 * a) + (b - .5) * .055 + (e - .5) * .034), z * bord * .5); k.set(e > .72 ? '#b09a74' : '#8c7554').multiplyScalar(.62 + .3 * a + .34 * b); c.push(k.r, k.g, k.b); }
  tas.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); tas.computeVertexNormals(); const m = new THREE.Mesh(tas, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.position.set(.72, .01, .55); m.castShadow = m.receiveShadow = true;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#33241a', map: tache, transparent: true, opacity: .85, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); f.position.set(0, .03, .62); f.receiveShadow = true; g.add(m, f);
  const motte = new THREE.IcosahedronGeometry(1, 1), q = motte.attributes.position; for (let i = 0; i < q.count; i++) { const e = .78 + .4 * h(Math.round(q.getX(i) * 9) + 31, Math.round(q.getY(i) * 9 + q.getZ(i) * 23) + 17); q.setXYZ(i, q.getX(i) * e, q.getY(i) * e, q.getZ(i) * e); } motte.computeVertexNormals();
  const NM = 90, mottes = new THREE.InstancedMesh(motte, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), NM); for (let i = 0; i < NM; i++) { const surTas = i % 3, a = r() * 6.28, d = surTas ? .2 + r() * .5 : .4 + r() * .42, e = .008 + r() ** 3 * .034, x = surTas ? .72 + Math.cos(a) * d : Math.cos(a) * d, z = surTas ? .55 + Math.sin(a) * d * .85 : .62 + Math.sin(a) * d * .75; mottes.setMatrixAt(i, M4.compose(P.set(x, e * .4 + (surTas ? Math.max(0, .15 * (1 - d / .6)) : 0), z), Q.setFromAxisAngle(HAUT, r() * 6), S.set(e, e * .8, e * (.7 + r() * .6)))); mottes.setColorAt(i, k.set('#a08762').multiplyScalar(.6 + r() * .55)); } mottes.castShadow = mottes.receiveShadow = true; g.add(mottes); g.userData.tas = m; scene.add(g); return g;
}
export function creuse(dt, actif, c, tache) {
  if (!actif) { if (trou && fouille.ou && (Math.hypot(c.pos.x - fouille.ou[0], c.pos.z - fouille.ou[1]) > 40)) { trou.visible = false; fouille.ou = null; } return; }
  if (!trou) trou = mailleTrou(tache); const F = fouille; if (!F.ou || Math.hypot(c.pos.x - F.ou[0], c.pos.z - F.ou[1]) > .3) { F.ou = [c.pos.x, c.pos.z]; F.t = 0; F.jet = .8; F.cap = c.but ?? c.cap; trou.visible = true; }
  F.t += dt; trou.position.set(F.ou[0], sol(F.ou[0], F.ou[1]), F.ou[1]); trou.rotation.y = F.cap; const e = .35 + .65 * (1 - Math.exp(-F.t / 9)); trou.userData.tas.scale.setScalar(e);
  if ((F.jet -= dt) < 0) { F.jet = .75 + Math.random() * .7; const s = Math.sin(F.cap), k = Math.cos(F.cap); jette(F.ou[0] + s * .62, trou.position.y + .1, F.ou[1] + k * .62, F.cap + Math.PI / 2 - .3, { n: 9, v: 1.1, haut: 1.9, large: .45, e: .026, couleurs: ['#94805e', '#7a6648', '#b09a74'] }); }
}
export const animeGestes = animeJets, jetsDans = (s) => { if (!jets) mailleJets(); s.add(jets); };      // les gouttes suivent la scène que l'on regarde

/* ---------- Un combat : le zombie surgit ou se jette sur vous, prend le coup, tombe et reste là ---------- */
export const DUREE = 1.25;
const PORTEE = 1.05, COUP = .52, CHUTE = .62;
export function combat(z, c, camera, tue) {        // z : le zombie ; c : le citoyen ; tue : faux si le coup ne suffit pas
  let dx = z.x - c.pos.x, dz = z.z - c.pos.z, d = Math.hypot(dx, dz), sort = false; if (d > 7 || !voieLibre(z.x, z.z, c.pos.x, c.pos.z)) { sort = true; d = 4.2; let a = Math.atan2(camera.x - c.pos.x, camera.z - c.pos.z) - 1.3; for (let i = 0; i < 9 && !voieLibre(c.pos.x + Math.sin(a) * d, c.pos.z + Math.cos(a) * d, c.pos.x, c.pos.z); i++) a -= .7; dx = Math.sin(a) * d; dz = Math.cos(a) * d; z.x = c.pos.x + dx; z.z = c.pos.z + dz; }
  z.cap = Math.atan2(-dx, -dz); return { z, c, tue, t: 0, d, sort, frappe: -1, touche: false, face: Math.atan2(dx, dz), v: 1.75 };
}
// Avance le combat ; rend faux quand tout est fini
export function avanceCombat(B, dt) {
  const { z, c } = B; B.t += dt; z.pas ||= 0; const leve = B.sort ? 1.15 : 0; z.enfonce = B.sort ? 1.75 * (1 - lisse(B.t / leve)) : 0;
  if (B.sort && B.t < leve && (B.gerbe = (B.gerbe || 0) - dt) < 0) { B.gerbe = .12; jette(z.x, sol(z.x, z.z) + .05, z.z, Math.random() * 6.28, { n: 6, v: 1.3, haut: 2.3, large: 3, e: .035, couleurs: ['#a98a58', '#8a6842', '#c4a672'] }); }
  if (!B.touche && B.t > leve * .8 && B.d > PORTEE) { const pas = Math.min(B.v * dt, B.d - PORTEE); B.d -= pas; z.x = c.pos.x + Math.sin(B.face) * B.d; z.z = c.pos.z + Math.cos(B.face) * B.d; z.m = Math.max(0, z.m - dt * 4); z.pas += pas / (z.T.c.clips[z.marche].v * z.s); }
  if (B.frappe < 0 && B.d <= PORTEE + B.v * COUP) B.frappe = 0; else if (B.frappe >= 0) B.frappe += dt;
  if (!B.touche && B.frappe >= COUP) { B.touche = true; B.apres = 0; if (B.tue) z.tombe = 0; const y = sol(z.x, z.z) + 1.45; jette(z.x, y, z.z, B.face, { n: B.tue ? 26 : 7, v: 2.6, haut: 1.7, large: .8, e: .024, couleurs: ['#5a0c08', '#3a0705', '#7a120c'] }); }
  if (B.touche) { B.apres += dt; if (B.tue) z.tombe = B.apres; z.m = Math.min(1, z.m + dt * 5); const recul = (B.tue ? .5 : .75) * (1 - Math.exp(-B.apres * 5)); z.x = c.pos.x + Math.sin(B.face) * (B.d + recul); z.z = c.pos.z + Math.cos(B.face) * (B.d + recul); if (B.tue && !B.sol && z.tombe > CHUTE) { B.sol = true; jette(z.x + Math.sin(B.face) * .9, sol(z.x, z.z) + .1, z.z + Math.cos(B.face) * .9, B.face, { n: 16, v: 1.4, haut: 1, large: 3, e: .024, couleurs: ['#a98a58', '#8a6842'] }); } }
  return !(B.touche && B.frappe > DUREE && B.apres > CHUTE + .15);
}
// Fin nette, même au milieu du geste : le mort est à terre, le vivant reprend sa route de là
export function finCombat({ z, c, d, face, tue }) { z.enfonce = 0; z.m = 1; const e = Math.min(d, PORTEE) + (tue ? .5 : .75); z.x = c.pos.x + Math.sin(face) * e; z.z = c.pos.z + Math.cos(face) * e; if (tue) z.tombe = 9; else { z.x0 = z.x; z.z0 = z.z; z.va = false; z.fin = 0; } }
export const bascule = (z) => { if (z.tombe == null) return 0; const u = Math.min(1, z.tombe / CHUTE); return u < 1 ? u * u * (.35 + .65 * u) : 1; };      // 0 debout, 1 à terre : la chute accélère
// Pose d'un corps qui bascule en arrière sur ses talons et épouse la pente
export function poseMort(z, M) {
  const b = bascule(z), u = Math.sin(z.cap), v = Math.cos(z.cap), y = sol(z.x, z.z), pente = Math.atan2(sol(z.x - u * 1.7, z.z - v * 1.7) - y, 1.7); return M.compose(P.set(z.x, y + .12 * b, z.z), Q.setFromEuler(new THREE.Euler(-(Math.PI / 2 - pente) * b, z.cap, (z.roule || 0) * b, 'YXZ')), S.setScalar(z.s));
}
