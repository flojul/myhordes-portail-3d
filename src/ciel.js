// La carte de l'Outre-Monde vue du ciel : une maquette posée sur une table, une dalle par case, et les couches que le joueur choisit.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { $, el, CASE, rendu, scene, charge, mats, pieces, pose, serie } from './base.js';
import { bruit, alea } from './monde.js';
import * as T from './textures.js';
import * as M from './jeu.js';
import { AFF, garde } from './affichage.js';

const D = 10, S = D / CASE, pi = Math.PI;             // une dalle fait 10 unités
export const COUCHES = [['danger', 'Dangers', 'g_small_warning'], ['zombies', 'Zombies', 'g_small_zombie'], ['citoyens', 'Citoyens', 'g_small_human'], ['batiments', 'Bâtiments', 'g_home'], ['noms', 'Noms des bâtiments', null], ['objets', 'Objets au sol', 'o_bag'], ['epuise', 'Zones épuisées', 'g_small_minus'], ['marques', 'Marques', 'g_map_pin'], ['expeditions', 'Expéditions', 'g_planner'], ['pa', 'Limites en PA', null], ['km', 'Limites en km', null], ['grille', 'Quadrillage', null]];
let sc = null, cam, ctl, monde, dyn, donnees, B, vise = null, img0 = (k) => k, zoom = null, entree = 0, choisie = null;
export const ciel = { actif: false };
const images = new Map(), image = (k) => { if (!k) return null; if (!images.has(k)) { const i = new Image(); images.set(k, i); i.onload = () => { if (ciel.actif) prevoit(); }; i.src = img0(k); } const i = images.get(k); return i.complete && i.naturalWidth ? i : null; };
let prevu = 0; const prevoit = () => { clearTimeout(prevu); prevu = setTimeout(couches, 60); };
const haut = (x, z) => bruit(x * .16 + 9, z * .16) * .55 + bruit(x * .5, z * .5 + 4) * .2 - .3, ciblé = (c) => [c.x * D, -c.y * D];
const bornes = () => { let a = 0, b = 0, c = 0, d = 0; for (const q of M.carte.values()) { a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } return { x0: a, x1: b, y0: c, y1: d, l: b - a + 1, h: d - c + 1 }; };

async function batit() {
  sc = new THREE.Scene(); sc.background = new THREE.Color('#1a110b'); sc.environment = scene.environment; sc.environmentIntensity = .55; cam = new THREE.PerspectiveCamera(38, 1, 1, 900); B = bornes(); const L = B.l * D, H = B.h * D, cx = (B.x0 + B.x1) / 2 * D, cz = -(B.y0 + B.y1) / 2 * D;
  const sun = new THREE.DirectionalLight('#ffe2b4', 3.1); sun.position.set(cx - 70, 90, cz + 45); sun.target.position.set(cx, 0, cz); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .08; const o = Math.max(L, H) * .75; Object.assign(sun.shadow.camera, { left: -o, right: o, top: o, bottom: -o, near: 1, far: 320 }); sc.add(sun, sun.target, new THREE.HemisphereLight('#cfe0ff', '#7a5a38', .55));
  donnees = new THREE.DataTexture(new Uint8Array(B.l * B.h * 4), B.l, B.h, THREE.RGBAFormat); donnees.magFilter = donnees.minFilter = THREE.NearestFilter;
  const [sd, sn] = await Promise.all([charge(T.sable_d, true), charge(T.sable_n)]), n = 9, g = new THREE.PlaneGeometry(L, H, B.l * n, B.h * n).rotateX(-pi / 2).translate(cx, 0, cz), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, haut(x, z)); uv.setXY(i, x / 13, z / 13); } g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: sd, normalMap: sn, roughness: .95 }), u = monde = { etats: { value: donnees }, org: { value: new THREE.Vector4(B.x0 * D - D / 2, B.y1 * -D - D / 2, L, H) }, nb: { value: new THREE.Vector2(B.l, B.h) }, danger: { value: 1 }, grille: { value: 1 }, vise: { value: new THREE.Vector2(-99, -99) }, choix: { value: new THREE.Vector2(-99, -99) }, t: { value: 0 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec2 vP; uniform sampler2D etats; uniform vec4 org; uniform vec2 nb,vise,choix; uniform float danger,grille,t;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float b2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
    vec2 q=(vP-org.xy)/org.zw*nb, k=floor(q), f=fract(q); vec4 e=texture2D(etats,(k+.5)/nb)*255.; float bord=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
    diffuseColor.rgb*=vec3(1.12,.86,.62)*(.82+.36*b2(vP*.21));
    if(e.r<.5){ float fu=b2(vP*.35+t*.12)*.6+b2(vP*.9-t*.17)*.4; diffuseColor.rgb=mix(vec3(.020,.014,.010),vec3(.085,.062,.044),fu); }
    else if(e.r<1.5){ float r=step(.5,fract((vP.x+vP.y)*.55)); diffuseColor.rgb*=mix(.34,.5,r); }
    if(danger>.5&&e.r>1.5&&e.g>.5){ vec3 c=e.g<1.5?vec3(.42,.62,.12):e.g<2.5?vec3(.95,.72,.08):e.g<3.5?vec3(1.,.4,.04):vec3(.92,.08,.04); float cad=smoothstep(.0,.42,.5-bord)*.55+.28; diffuseColor.rgb=mix(diffuseColor.rgb,c*(.35+.65*dot(diffuseColor.rgb,vec3(.8))),cad); }
    if(e.b>.5&&e.r>.5){ float tr=smoothstep(.62,.7,b2(vP*1.7)); diffuseColor.rgb*=1.-.35*tr; }
    if(grille>.5) diffuseColor.rgb*=1.-.55*smoothstep(.022,.008,bord);
    vec2 dv=abs(k-vise), dc=abs(k-choix); if(max(dv.x,dv.y)<.5) diffuseColor.rgb+=vec3(.30,.2,.07)*(.35+smoothstep(.09,.03,bord)); if(max(dc.x,dc.y)<.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.8,.4),smoothstep(.075,.045,bord));`); };
  const ter = new THREE.Mesh(g, m); ter.receiveShadow = true; ter.name = 'terrain'; sc.add(ter);
  // Le plateau : cadre de planches et table sombre
  const planche = (l, h, pr, x, y, z, coul) => { const q = new THREE.BoxGeometry(l, h, pr, 24, 1, 2), P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) { P.setY(i, P.getY(i) + bruit(P.getX(i) * .4 + x, P.getZ(i) * .4 + z) * .12); U.setXY(i, (l > pr ? P.getX(i) : P.getZ(i)) * .12, (l > pr ? P.getZ(i) : P.getX(i)) * .12 + P.getY(i) * .1); } q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(coul), 3)); q.computeVertexNormals(); const k = new THREE.Mesh(q, mats.bois); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; sc.add(k); };
  planche(L + 7, 3.2, 3.4, cx, -.5, cz - H / 2 - 1.7, .5); planche(L + 7, 3.2, 3.4, cx, -.5, cz + H / 2 + 1.7, .5); planche(3.4, 3.2, H, cx - L / 2 - 1.7, -.6, cz, .44); planche(3.4, 3.2, H, cx + L / 2 + 1.7, -.6, cz, .44); for (let i = -9; i <= 9; i++) planche(L * 3, 1, 21, cx, -3.2 - (i & 1) * .08, cz + i * 21.3, .13 + (i % 3) * .02);
  // Coordonnées gravées sur le cadre
  const grave = (t, x, z) => { const c = document.createElement('canvas'); c.width = 96; c.height = 64; const k = c.getContext('2d'); k.font = '700 46px Nunito'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#f0d79e'; k.fillText(t, 48, 34); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; const e = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshBasicMaterial({ map: q, transparent: true, opacity: .85, toneMapped: false })); e.rotation.x = -pi / 2; e.position.set(x, 1.32, z); sc.add(e); };
  for (let x = B.x0; x <= B.x1; x++) { grave(x, x * D, cz + H / 2 + 1.7); grave(x, x * D, cz - H / 2 - 1.7); } for (let y = B.y0; y <= B.y1; y++) { grave(y, cx - L / 2 - 1.7, -y * D); grave(y, cx + L / 2 + 1.7, -y * D); }
  // La ville en miniature : son rempart et ses toits, un peu grossis
  const v = new THREE.Group(), e = S * 1.12; const avant = scene.children.length, met = (n, L2) => { if (L2.length) { const o2 = serie(n, L2); scene.remove(o2); v.add(o2); } }; void avant;
  met('muraille', ciel.murs().filter((_, i) => i % 2 === 0).map(([x, , z, ry]) => [x, 0, z, ry, 2])); const par = {}; M.citoyens.forEach((c, i) => { if (i % 2) return; (par['m' + Math.max(2, c.niveau)] ||= []).push([c.x, 0, c.z, c.ry, 1.45]); }); for (const [n, L2] of Object.entries(par)) if (pieces[n]) met(n, L2); for (const [n, x, z] of [['tour', 12, 30], ['phare4', -12, 30], ['derrick', -30, -10], ['banque3', -15, 0]]) if (pieces[n]) met(n, [[x, 0, z, 0, 1.5]]);
  v.scale.setScalar(e); v.position.y = haut(0, 0) + .12; sc.add(v);
  const r = alea(77), ro = [], ar = []; for (const c of M.carte.values()) { if (!c.x && !c.y) continue; const [X, Z] = ciblé(c); for (let i = 0; i < 3; i++) { const x = X + (r() - .5) * 9, z = Z + (r() - .5) * 9, k = r(); if (Math.hypot(x - X, z - Z) < 2.4) continue; (k < .75 ? ro : ar).push([x, haut(x, z) - .05, z, r() * 6.3, (k < .75 ? .1 + r() * .3 : .16 + r() * .1), 0, 0, c]); } } decorC = [ro, ar];
  ctl = new OrbitControls(cam, $('#scene')); Object.assign(ctl, { enableDamping: true, dampingFactor: .06, minDistance: 26, maxDistance: Math.max(L, H) * 1.7, maxPolarAngle: 1.22, screenSpacePanning: false, enabled: false, rotateSpeed: .5, zoomSpeed: .7 }); ctl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; ctl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
}
let decorC = [[], []];
const jette = (o) => o?.traverse((x) => { if (x.isInstancedMesh) x.dispose(); if (x.userData.jetable) { x.geometry?.dispose(); x.material.map?.dispose(); x.material.dispose(); } });
function etiq(L, taille = 1) {            // une plaquette : icônes du jeu et nombres
  const u = 34, w = L.reduce((s, [i, n]) => s + (i ? u + 4 : 0) + (n !== '' && n != null ? String(n).length * (typeof n === 'number' ? 17 : 14) + 8 : 0), 14), c = document.createElement('canvas'); c.width = w; c.height = 48; const k = c.getContext('2d'); k.fillStyle = 'rgba(70,32,22,.93)'; k.strokeStyle = '#d8ae72'; k.lineWidth = 3; k.beginPath(); k.roundRect(1.5, 1.5, w - 3, 45, 7); k.fill(); k.stroke(); k.imageSmoothingEnabled = false; k.textBaseline = 'middle'; k.fillStyle = '#fff'; let x = 8;
  for (const [i, n] of L) { if (i) { const q = image(i); if (q) { const f = Math.min(u / q.naturalWidth, u / q.naturalHeight); k.drawImage(q, x + (u - q.naturalWidth * f) / 2, 24 - q.naturalHeight * f / 2, q.naturalWidth * f, q.naturalHeight * f); } x += u + 4; } if (n !== '' && n != null) { k.font = `700 ${typeof n === 'number' ? 28 : 25}px Nunito`; k.fillText(n, x, 26); x += String(n).length * (typeof n === 'number' ? 17 : 14) + 8; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, transparent: true })), h = 2.5 * taille; s.scale.set(h * w / 48, h, 1); s.center.set(.5, 0); s.renderOrder = 9; s.userData.jetable = true; return s;
}
const limite = (val, niveaux, coul, y) => { const P = []; for (const c of M.carte.values()) for (const [dx, dy] of [[1, 0], [0, 1]]) { const v = M.carte.get(M.cle(c.x + dx, c.y + dy)); if (!v) continue; const a = val(c), b = val(v); if (!niveaux.some((n) => (a <= n) !== (b <= n))) continue; const X = c.x * D + dx * D / 2, Z = -c.y * D - dy * D / 2; for (let i = 0; i < 5; i++) { const t0 = (i / 5 - .5) * D, t1 = ((i + 1) / 5 - .5) * D, q = (t) => (dx ? [X, Z + t] : [X + t, Z]), [x0, z0] = q(t0), [x1, z1] = q(t1), l = .16, [ex, ez] = dx ? [l, 0] : [0, l], p = (x, z, s) => [x + ex * s, haut(x, z) + y, z + ez * s]; P.push(...p(x0, z0, -1), ...p(x1, z1, -1), ...p(x1, z1, 1), ...p(x0, z0, -1), ...p(x1, z1, 1), ...p(x0, z0, 1)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: coul, side: THREE.DoubleSide, toneMapped: false })); m.userData.jetable = true; return m; };
function couches() {                  // tout ce qui dépend de l'état de la partie ou des cases à cocher
  if (!sc) return; const A = AFF.carte, d = donnees.image.data, sait = (c) => c.etat !== 'inconnue'; for (const c of M.carte.values()) { const i = ((B.y1 - c.y) * B.l + c.x - B.x0) * 4, ville = !c.x && !c.y; d[i] = c.etat === 'vue' ? 2 : c.etat === 'passee' ? 1 : 0; d[i + 1] = ville || c.etat !== 'vue' ? 0 : (c.danger ?? M.danger(c.z)) + 1; d[i + 2] = A.epuise && c.epuise && !ville ? 1 : 0; d[i + 3] = 255; } donnees.needsUpdate = true; monde.danger.value = A.danger ? 1 : 0; monde.grille.value = A.grille ? 1 : 0;
  if (dyn) { sc.remove(dyn); jette(dyn); } dyn = new THREE.Group(); sc.add(dyn); const met = (n, L) => { if (!L.length) return; const o = serie(n, L); scene.remove(o); dyn.add(o); }; met('rocher', decorC[0].filter((q) => sait(q[7]))); met('arbre', decorC[1].filter((q) => sait(q[7])));
  for (const c of M.carte.values()) {
    const [X, Z] = ciblé(c), ville = !c.x && !c.y, ici = M.J.lieu !== 'ville' && M.J.x === c.x && M.J.y === c.y; let y = haut(X, Z) + .5; if (!sait(c) && !ici) continue; const L = [];
    if (ville) { y += 3.4; } else if (c.bat && A.batiments) { const n = !c.bat.sable && pieces[c.bat.m] ? c.bat.m : 'r_enfoui', o = pose(n); const bx = new THREE.Box3().setFromObject(o), t = bx.getSize(new THREE.Vector3()), f = Math.min(6.4 / Math.max(t.x, t.z), 5 / t.y); o.scale.setScalar(f); o.position.set(X - (bx.min.x + bx.max.x) / 2 * f, haut(X, Z) - .05, Z - (bx.min.z + bx.max.z) / 2 * f); dyn.add(o); y += t.y * f; if (A.noms) L.push([c.bat.sable ? 'g_buried' : c.bat.i ? 'r_' + c.bat.i : null, c.bat.sable ? 'Enseveli' : c.bat.n]); }
    if (A.zombies && !ville && c.etat === 'vue' && (c.z ?? c.danger)) L.push(['g_small_zombie', c.z ?? '?']); const G = M.surCase(c).filter((q) => q !== M.moi() || !ici); if (A.citoyens && G.length) L.push(['g_small_human', G.length]); if (A.objets && c.sol?.length) L.push(['o_bag', M.compte(c.sol)]); if (A.marques && c.marque) L.push(['g_map_pin', '']); if (A.epuise && c.epuise && !ville) L.push(['g_small_minus', '']); if (ici) L.push([null, 'Vous']); if (ville && A.noms) L.push(['g_home', M.VILLE]);
    if (L.length) { const s = etiq(L); s.position.set(X, y, Z); dyn.add(s); }
  }
  if (A.pa) dyn.add(limite((c) => Math.abs(c.x) + Math.abs(c.y), [3, 6, 9, 12], '#ffd24a', .16)); if (A.km) dyn.add(limite((c) => M.km(c.x, c.y), [2, 5, 9, 14], '#5fb4ff', .22));
  if (A.expeditions) M.EXPE.forEach((e, i) => { const dec = (i % 3 - 1) * .9, P = e.c.map(([x, y]) => new THREE.Vector3(x * D + dec, haut(x * D, -y * D) + .7, -y * D + dec)); if (P.length < 2) return; const cv = new THREE.CurvePath(); for (let k = 1; k < P.length; k++) cv.add(new THREE.LineCurve3(P[k - 1], P[k])); const m = new THREE.Mesh(new THREE.TubeGeometry(cv, P.length * 8, .2, 6), new THREE.MeshStandardMaterial({ color: ['#e8d7a0', '#7fd0c0', '#e79a6a', '#c79ae0'][i % 4], roughness: .6 })); m.castShadow = true; m.userData.jetable = true; dyn.add(m); });
  rendu.shadowMap.needsUpdate = true;
}
function barre() {
  const b = $('#couches'); b.replaceChildren(); const t = (n, f, c = '') => { const x = el('button', 'bouton ' + c, n); x.onclick = f; return x; };
  const cs = el('div', 'liste-couches'); for (const [k, n, i] of COUCHES) { const x = el('button', 'couche'), im = i && el('img'); if (im) { im.src = img0(i); im.alt = ''; x.append(im); } x.append(el('span', '', n)); const maj = () => { x.classList.toggle('la', AFF.carte[k]); x.setAttribute('aria-pressed', AFF.carte[k]); }; maj(); x.onclick = () => { AFF.carte[k] = !AFF.carte[k]; garde(); maj(); couches(); }; cs.append(x); } b.append(cs, t('Vue de dessus', () => { zoom = { phi: .02, th: 0, r: null }; }), t('Vue inclinée', () => { zoom = { phi: .72, th: 0, r: null }; }), t('Retour à la ville', () => ciel.ferme(), 'retour'));
}
const large = () => Math.max(B.l, B.h) * D * (innerWidth < innerHeight ? 1.62 : 1.18);
ciel.ouvre = async (o) => { if (ciel.actif) return; img0 = o.img; if (!ciel.murs) ciel.murs = o.murs; if (!sc) await batit(); ciel.actif = true; document.body.classList.add('ciel'); couches(); barre(); choisie = null; monde.choix.value.set(-99, -99); ctl.enabled = true; const cx = (B.x0 + B.x1) / 2 * D, cz = -(B.y0 + B.y1) / 2 * D; ctl.target.set(0, 0, 0); cam.position.set(0, 34, 16); zoom = { phi: .62, th: 0, r: large(), x: cx, z: cz, v: 1.7 }; entree = 0; };
ciel.ferme = () => { if (!ciel.actif) return; ciel.sort?.(); };
ciel.quitte = () => { ciel.actif = false; ctl.enabled = false; document.body.classList.remove('ciel'); vise = null; };
ciel.maj = () => { if (ciel.actif) couches(); };
ciel.montre = (c) => { choisie = c; monde.choix.value.set(c ? c.x - B.x0 : -99, c ? B.y1 - c.y : -99); };
const ray = new THREE.Raycaster(), sou = new THREE.Vector2(), plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V = new THREE.Vector3();
ciel.vise = (e) => { sou.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(sou, cam); const c = ray.ray.intersectPlane(plan, V) && M.carte.get(M.cle(Math.round(V.x / D), -Math.round(V.z / D))) || null; vise = c; monde.vise.value.set(c ? c.x - B.x0 : -99, c ? B.y1 - c.y : -99); return c; };
ciel.molette = () => { zoom = null; };
ciel.image = (dt, t, dx, dy) => {
  monde.t.value = t; entree += dt; cam.aspect = innerWidth / innerHeight; if (Math.abs(dx) > .4 || Math.abs(dy) > .4) cam.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset(); cam.updateProjectionMatrix();
  if (zoom) { const s = new THREE.Spherical().setFromVector3(V.copy(cam.position).sub(ctl.target)), a = 1 - Math.exp(-dt * (zoom.v || 3.4)); s.phi += (zoom.phi - s.phi) * a; s.theta += Math.atan2(Math.sin(zoom.th - s.theta), Math.cos(zoom.th - s.theta)) * a; if (zoom.r) s.radius += (zoom.r - s.radius) * a; if (zoom.x != null) { ctl.target.x += (zoom.x - ctl.target.x) * a; ctl.target.z += (zoom.z - ctl.target.z) * a; } cam.position.setFromSpherical(s).add(ctl.target); if (Math.abs(zoom.phi - s.phi) < .004 && (!zoom.r || Math.abs(zoom.r - s.radius) < .2)) zoom = null; }
  ctl.target.x = Math.max(B.x0 * D, Math.min(B.x1 * D, ctl.target.x)); ctl.target.z = Math.max(-B.y1 * D, Math.min(-B.y0 * D, ctl.target.z)); ctl.update(); rendu.render(sc, cam);
};
ciel.libre = () => { zoom = null; };
export const essaiCiel = () => ({ sc, cam, ctl, dyn });
