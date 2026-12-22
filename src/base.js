// Essai 4, socle : rendu, lumière, matières, sol. Code jetable.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { bruit, dunes, lisse, ciel, etoiles } from './monde.js';
import * as T from './textures.js';

export const $ = (s) => document.querySelector(s);
export const el = (n, c = '', t = '') => { const e = document.createElement(n); if (c) e.className = c; if (t !== '') e.textContent = t; return e; };
export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const R = 43, CASE = 132;                      // rempart (demi-côté) et côté d'une case du jeu
// Plan de la ville : rond sur la place, presque carré au rempart
export const expo = (r) => 2.2 + 3 * Math.min(1, r / R) ** 1.3;
export const polaire = (r, a) => { const n = expo(r), s = Math.sin(a), c = Math.cos(a), k = r / (Math.abs(s) ** n + Math.abs(c) ** n) ** (1 / n); return [s * k, c * k]; };
export const normale = (r, a) => { const n = expo(r) - 1, s = Math.sin(a), c = Math.cos(a); return Math.atan2(Math.sign(s) * Math.abs(s) ** n, Math.sign(c) * Math.abs(c) ** n); };
export const norme = (x, z) => { let v = Math.hypot(x, z); for (let i = 0; i < 2; i++) { const n = expo(v); v = (Math.abs(x) ** n + Math.abs(z) ** n) ** (1 / n); } return v; };
//                       // rempart : rayon et nombre de pans
export const etat = { heure: 16.4, leger: false };

export const rendu = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' });
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false; rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.localClippingEnabled = true;
export const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#caa', .006);
export const cam = new THREE.PerspectiveCamera(42, 1, .1, 1500);
export const composeur = new EffectComposer(rendu, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const eclat = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .6, .9);
export const finale = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t; varying vec2 u;
    void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(l),c,.96); c=mix(c,c*c*(3.-2.*c),.3); c*=mix(vec3(1.05,.945,.99),vec3(1.03,1.,.95),smoothstep(0.,.55,l));
    vec2 q=u-.5; c*=1.-dot(q,q)*.55; c+=(fract(sin(dot(u+t,vec2(12.9898,78.233)))*43758.5)-.5)*.02; gl_FragColor=vec4(c,1.); }` });
export const passe = new RenderPass(scene, cam); composeur.addPass(passe); composeur.addPass(eclat); composeur.addPass(new OutputPass()); composeur.addPass(finale);
export function taille() {
  const l = innerWidth, h = innerHeight, r = etat.leger ? Math.min(devicePixelRatio, 1) : Math.min(devicePixelRatio, 1.6);
  cam.aspect = l / h; cam.fov = l < h ? 60 : 42; cam.updateProjectionMatrix(); rendu.setPixelRatio(r); rendu.setSize(l, h, false); composeur.setPixelRatio(r); composeur.setSize(l, h);
}
addEventListener('resize', taille);

/* ---------- Lumière ---------- */
export const voute = ciel(), soleil = new THREE.DirectionalLight('#fff', 3); const astres = etoiles(), appoint = new THREE.HemisphereLight('#fff', '#8a6540', .4);
voute.scale.setScalar(2.4); astres.scale.setScalar(2.4);
soleil.castShadow = true; soleil.shadow.mapSize.set(4096, 4096); soleil.shadow.bias = -.0004; soleil.shadow.normalBias = .05; scene.add(voute, astres, soleil, soleil.target, appoint);
const pmrem = new THREE.PMREMGenerator(rendu), cielSeul = new THREE.Scene(); cielSeul.add(new THREE.Mesh(voute.geometry, voute.material)); let env = null, envH = -9;
const PAL = { jour: ['#6d9dbb', '#d9c7a4', '#fff1dc'], soir: ['#4d4c74', '#d98a55', '#ffb47a'], nuit: ['#0b1724', '#25394a', '#9cc0dc'] };
const A = new THREE.Color(), B = new THREE.Color(), D = new THREE.Color(), mel = (i, s, n) => A.set(PAL.jour[i]).lerp(B.set(PAL.soir[i]), s).lerp(D.set(PAL.nuit[i]), n);
export const jour = { nuit: 0, feux: 0, dir: new THREE.Vector3(0, 1, 0) };
export function heure() {
  const h = etat.heure, soir = Math.max(lisse(16.6, 20, h), 1 - lisse(6, 8.5, h)), nuit = jour.nuit = Math.max(lisse(19.3, 21.6, h), 1 - lisse(5, 6.6, h));
  const az = h < 12 ? 2.1 + (h - 6) * .12 : -.95 + (h - 13) * .2, ht = nuit > .5 ? .72 : Math.max(.24, Math.sin(((21.2 - h) / 15) * Math.PI));
  const dir = jour.dir.set(Math.sin(az), ht, Math.cos(az) * .8).normalize(), u = voute.material.uniforms;
  u.haut.value.copy(mel(0, soir, nuit)); u.bas.value.copy(mel(1, soir, nuit)); u.halo.value.copy(mel(2, soir, nuit)); u.astre.value.copy(dir);
  scene.fog.color.copy(u.bas.value); scene.fog.density = .0042 + soir * .0014;
  soleil.color.copy(u.halo.value); soleil.intensity = 4.2 * (1 - soir * .12) * (1 - nuit) + 1.5 * nuit;
  appoint.color.copy(u.haut.value).lerp(D.set('#fff'), .25); appoint.intensity = .5 + nuit * .35; astres.material.opacity = nuit * .9;
  jour.feux = Math.max(lisse(17.4, 20, h), 1 - lisse(5.6, 7.4, h)); if (mats.lueur) mats.lueur.emissiveIntensity = .5 + jour.feux * 3;
  rendu.toneMappingExposure = .92 + nuit * .38; eclat.strength = .1 + nuit * .32; scene.environmentIntensity = .75;
  if (Math.abs(envH - h) > .12) { envH = h; const e = pmrem.fromScene(cielSeul, .02, .1, 500); scene.environment = e.texture; env?.dispose(); env = e; }
  const m = Math.floor(h * 60 + .01) % 1440; $('#heure-txt').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')} h ${String(m % 60).padStart(2, '0')}`;
}
// Ombres nettes de près, larges de loin
let palier = 0;
export function ombres(vise, dist) {
  const p = dist < 17 ? 20 : dist < 40 ? 36 : 74; const c = soleil.shadow.camera;
  if (p !== palier) { palier = p; Object.assign(c, { left: -p, right: p, top: p, bottom: -p, near: 10, far: 260 }); c.updateProjectionMatrix(); soleil.shadow.normalBias = p / 900; }
  const k = p > 50 && Math.hypot(vise.x, vise.z) < 45 ? 0 : 1; soleil.target.position.set(Math.round(vise.x * k), 0, Math.round(vise.z * k)); soleil.position.copy(jour.dir).multiplyScalar(120).add(soleil.target.position);
}

/* ---------- Matières ---------- */
export const mats = {}; const tl = new THREE.TextureLoader();
export async function charge(u, couleur, repete = true) { const t = await tl.loadAsync(u); if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = !repete; if (couleur) t.colorSpace = THREE.SRGBColorSpace; return t; }
export async function matieres() {
  const P = { bois: [2.3, 1], boisf: [2.5, 1], tole: [1.75, .9, .35], rouille: [1.5, 1, .15], peint: [1.45, .9, .1], brique: [2, 1.3], beton: [1.55, 1], toile: [1.75, .6] };
  await Promise.all(Object.entries(P).map(async ([k, [f, n, metal = 0]]) => {
    const [map, normalMap, roughnessMap] = await Promise.all([charge(T[k + '_d'], true), charge(T[k + '_n']), charge(T[k + '_r'])]);
    mats[k] = new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap, roughnessMap, metalness: metal, side: ['toile', 'tole', 'rouille', 'peint'].includes(k) ? THREE.DoubleSide : THREE.FrontSide });
    mats[k].color.setScalar(f); if (k === 'beton') mats[k].color.setRGB(1.72, 1.52, 1.34); mats[k].normalScale.setScalar(n);
    // grandes taches d'usure à l'échelle du monde : deux murs voisins ne se ressemblent plus
    mats[k].onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        vM=(modelMatrix*q).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vM; ${BRUIT3}`).replace('#include <map_fragment>', `#include <map_fragment>
        { float n=b3(vM*.8)*.6+b3(vM*2.7)*.4; diffuseColor.rgb*=.78+.44*n; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.98,.82),smoothstep(.45,.75,b3(vM*.37+7.))*.6); diffuseColor.rgb=clamp(diffuseColor.rgb,0.,4.); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 nG=nonPerturbedNormal; if(!(dot(nG,nG)>.2)) nG=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); float fl=smoothstep(.06,.4,length(fwidth(vNormalMapUv))); normal=mix(normal,nG,fl); if(!(dot(normal,normal)>.05)) normal=nG; normal=normalize(normal); }`)
        .replace('#include <opaque_fragment>', `outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.)); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b>=0.)) outgoingLight=diffuseColor.rgb*.3;\n#include <opaque_fragment>`);
    };
  }));
  mats.peau = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  mats.eclat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });      // feu, eau vive, arcs : leur propre couleur, jour et nuit
  mats.noir = new THREE.MeshStandardMaterial({ color: '#0a0806', roughness: 1 });
  // la couleur d'instance allume ou éteint chaque maison
  mats.lueur = new THREE.MeshStandardMaterial({ color: '#3a2a18', emissive: '#ffa347', roughness: .3 });
  mats.lueur.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance*=vColor.rgb;\n#endif'); };
}
const BRUIT3 = `float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float b3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/* ---------- Sol ---------- */
export const RUES = [19.6, 26.8, 33.9], PLACE = 11.2;      // rues étroites : la ville est petite et son rempart ne bouge jamais
const relief = (x, z) => { const d = Math.max(norme(x, z) - R - 7, 0); return bruit(x * .5, z * .5) * .1 + bruit(x * .13 + 5, z * .13) * .22 - .2 + lisse(0, 55, d) * dunes(x, z) * 1.7; };
const plats = [];                                        // terrain aplani sous les ruines qu'on visite
export const aplanir = (x, z, dx, dz) => plats.push([x, z, dx, dz, relief(x, z)]);
export const sol = (x, z) => { let h = relief(x, z); for (const [a, b, dx, dz, y] of plats) { const u = Math.max(0, Math.abs(x - a) - dx), v = Math.max(0, Math.abs(z - b) - dz); if (u < 16 && v < 16) h += (y - h) * (1 - lisse(0, 16, Math.hypot(u, v))); } return h; };
export function boue(x, z) {
  const r = norme(x, z), g = (v, l) => Math.exp(-((v / l) ** 2)); let m = 0;
  if (r < R) { m = .26 + .8 * g(Math.max(0, r - PLACE + 2), 2.4) * .85; for (const q of RUES) m = Math.max(m, .95 * g(r - q, 1.5)); m = Math.max(m, .95 * g(x, 2.3), .8 * g(z, 2.1)); }
  else m = Math.max(.75 * g(r - R - 2.5, 3.5), z > 0 ? .9 * g(x + Math.sin(z * .07) * 3, 2.6) * (1 - lisse(60, 130, z)) : 0);
  return Math.min(1, m);
}
// Hauteur du terrain tel qu'il est dessiné : loin de la ville ses mailles sont larges et s'écartent de sol()
export function solVu(x, z) { const n = 220, f = (v) => Math.sign(v) * (Math.abs(v) / 940) ** .4 * n, g = (i) => Math.sign(i) * (Math.abs(i) / n) ** 2.5 * 940, i = Math.floor(f(x)), j = Math.floor(f(z)), x0 = g(i), x1 = g(i + 1), z0 = g(j), z1 = g(j + 1), u = (x - x0) / (x1 - x0), v = (z - z0) / (z1 - z0); return (sol(x0, z0) * (1 - u) + sol(x1, z0) * u) * (1 - v) + (sol(x0, z1) * (1 - u) + sol(x1, z1) * u) * v; }
export async function terrain() {
  const [sd, sn, bd, bn] = await Promise.all([charge(T.sable_d, true), charge(T.sable_n), charge(T.boue_d, true), charge(T.boue_n)]);
  mats.sable = new THREE.MeshStandardMaterial({ map: sd, normalMap: sn, vertexColors: true, roughness: .96 });
  const g = new THREE.PlaneGeometry(2, 2, 440, 440).rotateX(-Math.PI / 2), p = g.attributes.position, m = new Float32Array(p.count), uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const s = (v) => Math.sign(v) * Math.abs(v) ** 2.5 * 940, x = s(p.getX(i)), z = s(p.getZ(i)); p.setXYZ(i, x, sol(x, z), z); m[i] = boue(x, z); uv.setXY(i, x / 5, z / 5); }
  g.setAttribute('boue', new THREE.BufferAttribute(m, 1)); g.computeVertexNormals();
  const trou = { value: new THREE.Vector3(0, 0, -1) }; const fait = (perce) => { const mat = new THREE.MeshStandardMaterial({ map: sd, normalMap: sn, roughness: .96, normalScale: new THREE.Vector2(1.1, 1.1) });
  mat.onBeforeCompile = (s) => {
    s.uniforms.bd = { value: bd }; s.uniforms.bn = { value: bn }; s.uniforms.trou = trou;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float boue; varying float vB; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=boue; vP=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D bd,bn; uniform vec3 trou; varying float vB; varying vec2 vP; float kB; vec3 nS,nB;
      vec2 hh2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
      float hh(vec2 p){ return hh2(p).x; }
      float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      // Pavage hexagonal : chaque dalle prend un morceau tourné et décalé au hasard, fondu avec ses voisines
      void hexa(sampler2D c, sampler2D n, vec2 uv, float ech, out vec3 col, out vec3 nor){
        vec2 q=mat2(1.,0.,-.57735027,1.15470054)*uv*ech, b=floor(q), f=fract(q); float t=1.-f.x-f.y; vec3 w; vec2 v1,v2,v3;
        if(t>0.){ w=vec3(t,f.y,f.x); v1=b; v2=b+vec2(0,1); v3=b+vec2(1,0); } else { w=vec3(-t,1.-f.y,1.-f.x); v1=b+1.; v2=b+vec2(1,0); v3=b+vec2(0,1); }
        w=pow(w,vec3(5.)); vec2 dx=dFdx(uv),dy=dFdy(uv); col=vec3(0.); vec2 nn=vec2(0.); vec2 vs[3]; vs[0]=v1; vs[1]=v2; vs[2]=v3; float som=0.;
        for(int i=0;i<3;i++){ vec2 h=hh2(vs[i]); float a=(h.x-.5)*6.28; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 u=r*uv+h*7.3; vec3 k=textureGrad(c,u,r*dx,r*dy).rgb; float p=w[i]*(.25+dot(k,vec3(.6))); col+=k*p; nn+=transpose(r)*(textureGrad(n,u,r*dx,r*dy).xy*2.-1.)*p; som+=p; }
        col/=som; nn/=som; nor=vec3(nn,sqrt(max(.05,1.-dot(nn,nn)))); }`)
      .replace('#include <map_fragment>', `${perce ? 'if(max(abs(vP.x-trou.x),abs(vP.y-trou.y))<trou.z) discard;' : ''} vec3 s1,b1; hexa(map,normalMap,vMapUv,.62,s1,nS); hexa(bd,bn,vMapUv*1.2,.55,b1,nB);
        float g1=br(vP*.045), g2=br(vP*.17+9.), n=br(vP*.55)*.5+br(vP*1.9)*.3+br(vP*6.)*.2; kB=smoothstep(.36,.64,vB*.95+(n-.5)*.95+(dot(b1,vec3(.33))-.35)*.5);
        vec3 sa=s1*mix(vec3(1.15,.84,.63),vec3(.95,.73,.6),smoothstep(.3,.7,g1))*(.78+.44*g2), bo=b1*mix(vec3(1.02,.92,.84),vec3(.78,.7,.66),smoothstep(.35,.7,g2)); diffuseColor.rgb*=mix(sa,bo,kB)*(.86+.28*br(vP*.09+3.));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness-kB*.14*smoothstep(.55,.8,br(vP*.3+21.));')
      .replace('#include <normal_fragment_maps>', `vec3 mapN=normalize(mix(nS,nB,kB)); mapN.xy*=normalScale; normal=normalize(tbn*mapN);`);
  };
  mat.customProgramCacheKey = () => 'sol' + perce; return mat; };
  const t = new THREE.Mesh(g, fait(true)); t.receiveShadow = true; t.frustumCulled = false; scene.add(t);
  // Un carré de sable fin suit le joueur dehors : le grand terrain est trop grossier loin de la ville
  const n = 150, gp = new THREE.PlaneGeometry(1, 1, n, n), P = gp.attributes.position, U = gp.attributes.uv; gp.setAttribute('boue', new THREE.BufferAttribute(new Float32Array(P.count), 1)); const pt = new THREE.Mesh(gp, fait(false)); pt.receiveShadow = true; pt.visible = false; pt.frustumCulled = false; scene.add(pt);
  carreFin = (x, z) => { if (Math.hypot(x, z) < 90) { pt.visible = false; trou.value.z = -1; return; } const c = 150, i = gp.index; for (let k = 0; k < P.count; k++) { const a = k % (n + 1), b = Math.floor(k / (n + 1)), X = x + (a / n - .5) * c, Z = z + (b / n - .5) * c, bord = Math.min(a, b, n - a, n - b) === 0; P.setXYZ(k, X, sol(X, Z) - (bord ? .6 : 0), Z); gp.attributes.boue.setX(k, boue(X, Z)); U.setXY(k, X / 5, Z / 5); } P.needsUpdate = U.needsUpdate = gp.attributes.boue.needsUpdate = true; gp.computeVertexNormals(); pt.visible = true; trou.value.set(x, z, c / 2 - 1.2); };
  return t;
}
export let carreFin = () => {};

/* ---------- Modèles ---------- */
const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); export const pieces = {};
export const lire = (u8) => gl.parseAsync(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength), '');
export function parties(racine, matiere) {
  racine.updateMatrixWorld(true); const s = [];
  racine.traverse((o) => {
    if (!o.isMesh) return; const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index);
    for (const [n, a] of Object.entries(o.geometry.attributes)) { if (n === 'uv1' || n === 'color_1') continue; const t = Math.min(a.itemSize, n === 'color' ? 3 : 9), f = new Float32Array(a.count * t); for (let i = 0; i < a.count; i++) for (let k = 0; k < t; k++) f[i * t + k] = a.getComponent(i, k); g.setAttribute(n, new THREE.BufferAttribute(f, t)); }
    g.applyMatrix4(o.matrixWorld); s.push({ g, m: matiere ? mats[o.material.name] : o.material, n: o.material.name });
  }); return s;
}
export function pose(nom, change) { const o = new THREE.Group(); for (const { g, m } of pieces[nom]) { const k = new THREE.Mesh(g, change ? change(m) : m); k.castShadow = m !== mats.noir && m !== mats.eclat; k.receiveShadow = true; o.add(k); } return o; }
const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
export function serie(nom, places, { ombre = true, lueurs } = {}) {
  const o = new THREE.Group();
  for (const { g, m } of pieces[nom]) {
    const k = new THREE.InstancedMesh(g, m, places.length); places.forEach(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) => k.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(s, s, s))));
    if (m === mats.lueur) places.forEach((_, i) => k.setColorAt(i, new THREE.Color().setScalar(lueurs ? lueurs[i] : 1)));
    k.castShadow = ombre && m !== mats.noir && m !== mats.lueur; k.receiveShadow = true; o.add(k);
  }
  scene.add(o); return o;
}
export function oublie(o) { scene.remove(o); o.traverse((x) => x.isInstancedMesh && x.dispose()); }
