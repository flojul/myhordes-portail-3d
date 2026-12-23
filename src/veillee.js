// La nuit : torches sur le rempart, fenêtres qui vacillent, insectes autour des lampes, yeux dans le noir, et la horde qui se masse au loin à l'approche de minuit.
import * as THREE from 'three';
import { alea, lisse } from './monde.js';
import { R, etat, jour, polaire, sol, solVu, scene, soleil, mats, pieces, serie } from './base.js';
import { corps, ZOMBIES, Troupe } from './gens.js';
const temps = { value: 0 }, nuit = { value: 0 }, haut = { value: 800 };

/* ---------- Torches : une tous les quatre pans, côté chemin de ronde ---------- */
export const TORCHES = [];
export function torches(murs) {
  if (!pieces.p_torche) return; murs.forEach((p, i) => { if (i % 4 !== 2) return; const s = Math.sin(p[3]), c = Math.cos(p[3]), x = 2.75, z = -.34; TORCHES.push([p[0] + x * c + z * s, p[1], p[2] - x * s + z * c, p[3], 1]); }); serie('p_torche', TORCHES);
}
export const feuxTorches = () => (jour.feux < .12 ? [] : TORCHES.map(([x, y, z]) => [x, y + 4.98, z, .15, .35 + .45 * Math.min(1, Math.round(jour.feux * 4) / 4)]));
export const lumieresTorches = () => TORCHES.map(([x, y, z, ry]) => [x - Math.sin(ry) * .5, y + 5.1, z - Math.cos(ry) * .5]);

/* ---------- Fenêtres : chaque foyer a son souffle ---------- */
export function vacille() {
  const m = mats.lueur, av = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { av?.(s, r); s.uniforms.tv = temps; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vF=(modelMatrix*q).xz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF; uniform float tv;').replace('#include <lights_physical_fragment>', `{ float a=dot(floor(vF*4.),vec2(1.37,2.71)); totalEmissiveRadiance*=.86+.09*sin(tv*2.3+a)+.05*sin(tv*7.1+a*3.)+.05*sin(tv*13.7+a*7.); }\n#include <lights_physical_fragment>`); }; m.customProgramCacheKey = () => 'lueur-vacille';
}

/* ---------- Insectes autour des lampes, yeux des zombies ---------- */
const PAR = 7, MAXI = 90 * PAR, gi = new THREE.BufferGeometry(), pi3 = new THREE.BufferAttribute(new Float32Array(MAXI * 3), 3); gi.setAttribute('position', pi3); gi.setDrawRange(0, 0);
const insectes = new THREE.Points(gi, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: temps, n: nuit, haut },
  vertexShader: `uniform float t,n,haut; varying float a; float h(float x){ return fract(sin(x*127.1)*43758.5); } void main(){ float i=float(gl_VertexID), s=h(i), q=h(i+.5), v=1.1+s*2.2; vec3 p=position; float r=.16+.5*q; p+=vec3(sin(t*v+s*40.)*r+sin(t*v*2.7+q*9.)*.09,sin(t*v*1.3+q*30.)*r*.6+.1,cos(t*v*.9+s*70.)*r+cos(t*v*3.1+q*5.)*.09); vec4 m=viewMatrix*vec4(p,1.); float d=-m.z; a=n*(1.-smoothstep(16.,34.,d))*(.45+.55*sin(t*(9.+s*8.)+q*20.)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.013/d,1.,4.); }`,
  fragmentShader: 'varying float a; void main(){ float f=a*smoothstep(.5,.1,length(gl_PointCoord-.5)); if(f<.01) discard; gl_FragColor=vec4(vec3(1.,.72,.36)*f*.8,1.); }' })); insectes.frustumCulled = false; insectes.renderOrder = 4;
let cleI = -1; function semeInsectes(feux) { if (feux.length === cleI) return; cleI = feux.length; let n = 0; for (const [x, y, z] of feux.slice(0, 90)) for (let k = 0; k < PAR; k++) pi3.setXYZ(n++, x, y, z); pi3.needsUpdate = true; gi.setDrawRange(0, n); }
const YEUX = 1600, gy = new THREE.BufferGeometry(), py = new THREE.BufferAttribute(new Float32Array(YEUX * 3), 3); py.setUsage(THREE.DynamicDrawUsage); gy.setAttribute('position', py); gy.setDrawRange(0, 0);
const yeux = new THREE.Points(gy, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: temps, n: nuit, haut },
  vertexShader: `uniform float t,n,haut; varying float a; void main(){ vec4 m=viewMatrix*vec4(position,1.); float d=-m.z, i=floor(float(gl_VertexID)/2.); a=n*smoothstep(3.,14.,d)*(1.-smoothstep(120.,230.,d))*step(.05,fract(t*(.13+.05*fract(i*.37))+i*.618)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.05/d,1.5,5.); }`,
  fragmentShader: 'varying float a; void main(){ float f=a*smoothstep(.5,.05,length(gl_PointCoord-.5)); if(f<.01) discard; gl_FragColor=vec4(vec3(1.,.36,.1)*f*1.3,1.); }' })); yeux.frustumCulled = false; yeux.renderOrder = 4;
let nY = 0; export const debutYeux = () => { nY = 0; };
export function regard(x, y, z, cap, s = 1) { if (nuit.value < .05 || nY + 2 > YEUX) return; const c = Math.cos(cap) * .035 * s, q = Math.sin(cap) * .035 * s, X = x + Math.sin(cap) * .13 * s, Z = z + Math.cos(cap) * .13 * s; py.setXYZ(nY++, X + c, y, Z - q); py.setXYZ(nY++, X - c, y, Z + q); }
export function finYeux() { gy.setDrawRange(0, nY); py.needsUpdate = nY > 0; yeux.visible = nY > 0; }

/* ---------- La horde : des silhouettes prises sur les vrais zombies, de plus en plus nombreuses jusqu'à minuit ---------- */
const LIGNES = 8, NB = 900, CL = 72, CH = 128, RANGS = ZOMBIES.length * 2; let foule = null; const P0 = [];
// Chaque zombie de face, huit temps d'une même attente. Prise après l'ouverture, un zombie par image : la carte graphique prépare chaque modèle sans rien bloquer (3 s de moins à l'ouverture)
export async function photoHorde(rendu) {
  const cible = new THREE.WebGLRenderTarget(CL * LIGNES, CH * RANGS, { samples: 4 }); cible.texture.generateMipmaps = true; cible.texture.minFilter = THREE.LinearMipmapLinearFilter; const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-.58, .58, 2.0, -.06, .1, 10); c.position.set(0, 0, 4); s.add(new THREE.HemisphereLight('#fff', '#a08a70', 2.6)); const d = new THREE.DirectionalLight('#fff', 1.6); d.position.set(1, 2, 2); s.add(d);
  cible.scissorTest = true; const pose = (f) => { const av = [rendu.getRenderTarget(), rendu.autoClear, rendu.toneMapping, rendu.getClearAlpha()], coul = rendu.getClearColor(new THREE.Color()); rendu.setClearColor('#4a4036', 0); rendu.toneMapping = THREE.NoToneMapping; rendu.autoClear = true; rendu.setRenderTarget(cible); try { return f(); } finally { rendu.setRenderTarget(av[0]); rendu.autoClear = av[1]; rendu.toneMapping = av[2]; rendu.setClearColor(coul, av[3]); } };
  const pause = (ms) => new Promise((f) => setTimeout(f, ms));
  for (let j = 0; j < RANGS; j++) { const T = new Troupe(ZOMBIES[j >> 1]), tous = Object.keys(T.c.clips).filter((n) => n.startsWith('repos') && n.endsWith(j % 2 ? '~un' : '~bas')), clip = tous[j % tous.length]; T.tenue(null, 'porte'); T.teinte(0, new THREE.Color('#d8cbb8'), .4); T.m.castShadow = T.m.receiveShadow = false; s.add(T.m); T.anime(0, clip, 0); await pose(() => rendu.compileAsync(s, c)); if (!(j % 2)) await pause(1200);   // annoncé prêt avant de l'être vraiment : dessiner tout de suite figerait l'image près d'une demi-seconde
    pose(() => { for (let i = 0; i < LIGNES; i++) { T.anime(0, clip, i * .32); cible.viewport.set(i * CL, j * CH, CL, CH); cible.scissor.set(i * CL, j * CH, CL, CH); rendu.setRenderTarget(cible); rendu.render(s, c); } }); s.remove(T.m); T.m.dispose(); await pause(30); }
  const u = foule.material.uniforms; u.m.value = cible.texture; u.vu.value = 0;
}
export function dresseHorde() {
  scene.add(insectes, yeux); const r = alea(1312), g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1.16, 2.06).translate(0, .97, 0); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); const A = new Float32Array(NB * 4), B = new Float32Array(NB * 4), grappes = Array.from({ length: 44 }, () => [r() * 6.283, r()]);
  for (let i = 0; i < NB; i++) { const [a0, q] = grappes[i % 44], u = (r() + r() + r()) / 3 - .5, a = a0 + u * (.5 + q * .3), d = R + 40 + q * 26 + r() * r() * 42, [x, z] = polaire(d, a); A.set([x, sol(x, z) - .05, z, .93 + r() * .16], i * 4); B.set([r() * 40, Math.floor(r() * ZOMBIES.length) * 2 + (r() < .3 ? 1 : 0), i / NB, .6 + r() * .5], i * 4); P0.push([x, sol(x, z) - .05, z, A[i * 4 + 3]]); }
  g.setAttribute('ou', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('q', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = NB;
  foule = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, alphaTest: .3, uniforms: { t: temps, n: nuit, m: { value: null }, part: { value: 0 }, vu: { value: 0 }, clair: { value: new THREE.Color() }, fog: { value: scene.fog.color }, dens: { value: .004 } },
    vertexShader: `attribute vec4 ou,q; uniform float t,part; varying vec2 u,u2; varying float k,d,c,e; void main(){ float f=t*.55+q.x, ph=abs(mod(f,2.)-1.)*${LIGNES - 1}., i=floor(ph); k=ph-i; vec2 v=(uv*vec2(${CL - 2}.,${CH - 2}.)+1.)/vec2(${CL}.,${CH}.); u=vec2((v.x+i)/${LIGNES}.,(v.y+q.y)/${RANGS}.); u2=vec2((v.x+min(i+1.,${LIGNES - 1}.))/${LIGNES}.,u.y);
      vec3 w=cameraPosition-ou.xyz; d=length(w); vec2 h=normalize(w.xz); e=smoothstep(q.z,q.z+.05,part*1.05)*smoothstep(18.,32.,d); c=q.w; vec3 p=ou.xyz+vec3(h.y,0.,-h.x)*(position.x*ou.w+sin(t*.6+q.x)*.04*position.y)+vec3(0.,position.y*ou.w,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform sampler2D m; uniform vec3 clair,fog; uniform float dens,vu; varying vec2 u,u2; varying float k,d,c,e; void main(){ vec4 x=mix(texture2D(m,u),texture2D(m,u2),k); float a=x.a*e*vu; if(a<.3) discard; float f=1.-exp(-dens*dens*d*d*1.6); gl_FragColor=vec4(mix(x.rgb/max(x.a,.01)*clair*c,fog,f),smoothstep(.3,.6,a));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); foule.frustumCulled = false; foule.visible = false; scene.add(foule);
}
// La part de la horde déjà là : elle vient en fin d'après-midi, elle est au complet à minuit, elle s'en va après l'attaque
export const partHorde = (h) => (h > 12 ? lisse(16.5, 23.6, h) ** 1.25 : 1 - lisse(.05, 1.6, h));
// Le nombre montré suit l'attaque estimée par le jeu ; sans estimation, un petit groupe qui ne dit rien
export const nombreHorde = ([a, b] = [0, 0]) => { const z = (a + b) / 2; return z ? Math.min(NB, Math.round(30 + 26 * Math.sqrt(z))) : 80; };
export function animeVeillee(dt, t, { attaque, ville, feux, hauteur }) {
  temps.value = t; nuit.value = jour.nuit; haut.value = hauteur; semeInsectes(feux); insectes.visible = jour.nuit > .05 && !etat.leger; if (!foule) return; const u = foule.material.uniforms; u.vu.value += ((ville ? 1 : 0) - u.vu.value) * Math.min(1, dt * 2.5);
  const but = partHorde(etat.heure) * nombreHorde(attaque) / NB * (etat.leger ? .5 : 1); u.part.value += (but - u.part.value) * Math.min(1, dt * 1.2); foule.visible = !!u.m.value && u.part.value > .004 && u.vu.value > .02; u.dens.value = scene.fog.density; u.clair.value.copy(soleil.color).multiplyScalar(.3 + .24 * soleil.intensity * (1 - jour.nuit * .45));
  if (foule.visible && jour.nuit > .05) { const n = Math.floor(u.part.value * NB); for (let i = 0; i < n; i += 2) { const [x, y, z, s] = P0[i]; regard(x, y + 1.53 * s, z, Math.atan2(-x, -z), 1.5); } }
}

/* ---------- Le projecteur de la tour de guet fouille le désert ---------- */
// Au bout du faisceau, l peut dépasser 1 d'un cheveu : sans le max, la puissance d'un nombre négatif donnait un anneau de points noirs
const V = new THREE.Vector3(), rayon = new THREE.Mesh(new THREE.CylinderGeometry(.004, .075, 1, 28, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { n: nuit }, vertexShader: 'varying float l; varying vec3 k,v; void main(){ l=abs(position.z); k=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float l; varying vec3 k,v; uniform float n; void main(){ float a=pow(abs(dot(normalize(k),v)),2.)*pow(max(0.,1.-l),1.4)*.3*n; gl_FragColor=vec4(vec3(1.,.86,.6)*a,1.); }' }));
const rond = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 14, 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { n: nuit }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float n; void main(){ float r=length(u), a=pow(1.-smoothstep(.1,1.,r),1.3)*.2*n; if(a<.004) discard; gl_FragColor=vec4(vec3(1.,.8,.5)*a,1.); }' }));
rayon.frustumCulled = rond.frustumCulled = false; rayon.renderOrder = rond.renderOrder = 4; rayon.visible = rond.visible = false; scene.add(rayon, rond);
export function projecteur(t, k, ry) {     // k : [x, y, z] du projecteur, ou rien si la tour n'est pas construite
  const la = !!k && jour.nuit > .05; rayon.visible = rond.visible = la; if (!la) return; const a = ry + .85 * Math.sin(t * .11) + .2 * Math.sin(t * .37), d = R + 22 + 9 * Math.sin(t * .083 + 1), [x, z] = polaire(d, a), l = Math.hypot(x - k[0], z - k[2]) * 1.02, e = 5.6;
  V.set(x, solVu(x, z), z); rayon.position.set(...k); rayon.lookAt(V); rayon.scale.setScalar(l); const p = rond.geometry.attributes.position; for (let j = 0, i = 0; j < 15; j++) for (let q = 0; q < 15; q++, i++) { const X = (q / 14 - .5) * e * 1.7, Z = (j / 14 - .5) * e * 1.7; p.setXYZ(i, X, solVu(x + X, z + Z) + .06, Z); } p.needsUpdate = true; rond.position.set(x, 0, z);
}
