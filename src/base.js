// Le socle de la 3D : rendu, lumière, matières, sol, chargement des modèles.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Ombrage, POSE } from './ombrage.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { bruit, dunes, lisse, ciel, etoiles } from './monde.js';
import { jet, flot } from './eauvive.js';
import { ombreTissu } from './tissus.js';
// Aucune torche ne porte d'ombre : une vraie boucle suffit. three.js recopie sinon tout le calcul pour chacune,
// dans chaque programme
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
  /#pragma unroll_loop_start(\s+for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{[\s\S]*?\n\t\})\s+#pragma unroll_loop_end/,
  (_, b) => b.replace(/#if defined\( USE_SHADOWMAP \)[\s\S]*?#endif/, ''),
);
export const sang = { value: 0 }; // sang séché sur la face extérieure du rempart : monte avec les jours
import * as T from './textures.js';

export const $ = (s) => document.querySelector(s);
export const el = (n, c = '', t = '') => {
  const e = document.createElement(n);
  if (c) e.className = c;
  if (t !== '') e.textContent = t;
  return e;
};
export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const R = 43,
  CASE = 132; // rempart (demi-côté) et côté d'une case du jeu
// Plan de la ville : rond sur la place, presque carré au rempart
export const expo = (r) => 2.2 + 3 * Math.min(1, r / R) ** 1.3;
export const polaire = (r, a) => {
  const n = expo(r),
    s = Math.sin(a),
    c = Math.cos(a),
    k = r / (Math.abs(s) ** n + Math.abs(c) ** n) ** (1 / n);
  return [s * k, c * k];
};
export const normale = (r, a) => {
  const n = expo(r) - 1,
    s = Math.sin(a),
    c = Math.cos(a);
  return Math.atan2(Math.sign(s) * Math.abs(s) ** n, Math.sign(c) * Math.abs(c) ** n);
};
export const norme = (x, z) => {
  let v = Math.hypot(x, z);
  for (let i = 0; i < 2; i++) {
    const n = expo(v);
    v = (Math.abs(x) ** n + Math.abs(z) ** n) ** (1 / n);
  }
  return v;
};
//                       // rempart : rayon et nombre de pans
export const etat = { heure: 16.4, leger: false };

export const rendu = new THREE.WebGLRenderer({
  canvas: $('#scene'),
  antialias: true,
  powerPreference: 'high-performance',
});
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFShadowMap;
rendu.shadowMap.autoUpdate = false;
rendu.toneMapping = THREE.ACESFilmicToneMapping;
rendu.localClippingEnabled = true;
export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#caa', 0.006);
export const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 1500);
export const composeur = new EffectComposer(
  rendu,
  new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
);
const eclat = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.6, 0.9);
export const finale = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    t: { value: 0 },
    ao: { value: null },
    contact: { value: 0 },
    pas: { value: new THREE.Vector2() },
  },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse,ao; uniform float t,contact; uniform vec2 pas; varying vec2 u;
    void main(){ vec3 c=texture2D(tDiffuse,u).rgb; ${POSE} float l=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(l),c,.96); c=mix(c,c*c*(3.-2.*c),.3); c*=mix(vec3(1.05,.945,.99),vec3(1.03,1.,.95),smoothstep(0.,.55,l));
    vec2 q=u-.5; c*=1.-dot(q,q)*.55; c+=(fract(sin(dot(u+t,vec2(12.9898,78.233)))*43758.5)-.5)*.02; gl_FragColor=vec4(c,1.); }`,
});
finale.horloge = { value: 0 };
export const passe = new RenderPass(scene, cam);
composeur.addPass(passe);
composeur.addPass(eclat);
composeur.addPass(new OutputPass());
composeur.addPass(finale);
// Ombrage de contact, à la demande
const contact = new Ombrage(passe);
contact.enabled = false;
composeur.insertPass(contact, 1);
composeur.eclat = eclat;
finale.uniforms.ao.value = contact.demi.texture;
finale.uniforms.pas.value = contact.pas;
let ombre = false;
export function ombrage(v) {
  ombre = v;
  passes();
}
// Le mode léger garde la même cible d'image et coupe l'éclat et l'ombrage (la passe finale reste : elle coûte peu,
// et sans elle l'image est laiteuse) : dessiner droit à l'écran demanderait d'autres programmes, donc de préparer
// la ville une deuxième fois
export function passes() {
  const p = !etat.leger;
  eclat.enabled = p;
  contact.enabled = p && ombre;
  finale.uniforms.contact.value = contact.enabled ? 0.9 : 0;
}
export function taille() {
  const l = innerWidth,
    h = innerHeight,
    r = etat.leger ? Math.min(devicePixelRatio, 1) : Math.min(devicePixelRatio, 1.6);
  cam.aspect = l / h;
  cam.fov = l < h ? 60 : 42;
  cam.updateProjectionMatrix();
  rendu.setPixelRatio(r);
  rendu.setSize(l, h, false);
  composeur.setPixelRatio(r);
  composeur.setSize(l, h);
}
addEventListener('resize', taille);

/* ---------- Lumière ---------- */
export const voute = ciel(),
  soleil = new THREE.DirectionalLight('#fff', 3),
  astres = etoiles();
const appoint = new THREE.HemisphereLight('#fff', '#8a6540', 0.4);
voute.scale.setScalar(2.4);
astres.scale.setScalar(2.4);
soleil.castShadow = true;
soleil.shadow.mapSize.set(4096, 4096);
soleil.shadow.bias = -0.0004;
soleil.shadow.normalBias = 0.05;
scene.add(voute, astres, soleil, soleil.target, appoint);
const pmrem = new THREE.PMREMGenerator(rendu),
  cielSeul = new THREE.Scene();
cielSeul.add(new THREE.Mesh(voute.geometry, voute.material));
let env = null,
  envH = -9;
const PAL = {
  jour: ['#6d9dbb', '#d9c7a4', '#fff1dc'],
  soir: ['#4d4c74', '#d98a55', '#ffb47a'],
  nuit: ['#0a1420', '#1c2c3a', '#9ab4cc'],
};
const A = new THREE.Color(),
  B = new THREE.Color(),
  D = new THREE.Color(),
  mel = (i, s, n) => A.set(PAL.jour[i]).lerp(B.set(PAL.soir[i]), s).lerp(D.set(PAL.nuit[i]), n);
export const jour = { nuit: 0, feux: 0, dir: new THREE.Vector3(0, 1, 0) };
export function heure() {
  const h = etat.heure,
    soir = Math.max(lisse(16.6, 20, h), 1 - lisse(6, 8.5, h)),
    nuit = (jour.nuit = Math.max(lisse(19.3, 21.6, h), 1 - lisse(5, 6.6, h)));
  const az =
      h < 6
        ? 1.25 + h * 0.1417
        : 2.1 + (h - 6) * 0.12 + (h < 9.5 ? 0 : (5.333 + (h - 13) * 0.2 - 2.1 - (h - 6) * 0.12) * lisse(9.5, 14.5, h)),
    ht = nuit > 0.5 ? 0.72 : Math.max(0.24, Math.sin(((21.2 - h) / 15) * Math.PI));
  const dir = jour.dir.set(Math.sin(az), ht, Math.cos(az) * 0.8).normalize(),
    u = voute.material.uniforms;
  u.haut.value.copy(mel(0, soir, nuit));
  u.bas.value.copy(mel(1, soir, nuit));
  u.halo.value.copy(mel(2, soir, nuit));
  u.astre.value.copy(dir);
  scene.fog.color.copy(u.bas.value);
  scene.fog.density = 0.0042 + soir * 0.0014;
  soleil.color.copy(u.halo.value);
  soleil.intensity = 4.2 * (1 - soir * 0.12) * (1 - nuit) + 0.95 * nuit;
  appoint.color.copy(u.haut.value).lerp(D.set('#fff'), 0.25);
  appoint.intensity = 0.5;
  astres.material.opacity = nuit * 0.9;
  jour.feux = Math.max(lisse(17.4, 20, h), 1 - lisse(5.6, 7.4, h));
  if (mats.lueur) {
    mats.lueur.emissiveIntensity = 0.5 + jour.feux * 3;
    mats.braise.emissiveIntensity = 1.5 + jour.feux * 0.7;
  }
  rendu.toneMappingExposure = 0.92 + nuit * 0.38;
  eclat.strength = 0.1 + nuit * 0.32;
  scene.environmentIntensity = 0.75 - nuit * 0.12;
  if (Math.abs(envH - h) > 0.12) {
    envH = h;
    const e = pmrem.fromScene(cielSeul, 0.02, 0.1, 500);
    scene.environment = e.texture;
    env?.dispose();
    env = e;
  }
  const m = Math.floor(h * 60 + 0.01) % 1440;
  $('#heure-txt').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')} h ${String(m % 60).padStart(2, '0')}`;
}
// Ombres nettes de près, larges de loin
let palier = 0;
export function ombres(vise, dist) {
  const p = dist < 17 ? 20 : dist < 40 ? 36 : 74;
  const c = soleil.shadow.camera;
  if (p !== palier) {
    palier = p;
    Object.assign(c, { left: -p, right: p, top: p, bottom: -p, near: 10, far: 260 });
    c.updateProjectionMatrix();
    soleil.shadow.normalBias = p / 900;
  }
  const k = p > 50 && Math.hypot(vise.x, vise.z) < 45 ? 0 : 1;
  soleil.target.position.set(Math.round(vise.x * k), 0, Math.round(vise.z * k));
  soleil.position.copy(jour.dir).multiplyScalar(120).add(soleil.target.position);
}

/* ---------- Matières ---------- */
export const mats = {};
const tl = new THREE.TextureLoader();
// L'image est décodée à part, sans retenir la ville ; une fois sur la carte graphique, sa copie en clair est rendue
// et l'image d'origine reprend sa place
async function decodee(u, retourne) {
  const s = atob(u.slice(u.indexOf(',') + 1)),
    o = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
  const b = await createImageBitmap(new Blob([o], { type: u.slice(5, u.indexOf(';')) }), {
      imageOrientation: retourne ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    }),
    t = new THREE.Texture(b);
  t.needsUpdate = true;
  t.onUpdate = () => {
    t.onUpdate = null;
    const i = new Image();
    i.onload = () => {
      t.source.data = i;
      b.close();
    };
    i.src = u;
  };
  return t;
}
export async function charge(u, couleur, repete = true, retourne = !repete) {
  const t = await (/^data:[^,]*;base64,/.test(u) ? decodee(u, retourne).catch(() => tl.loadAsync(u)) : tl.loadAsync(u));
  if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.flipY = retourne;
  if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const partagees = {};
export const texture = (k, couleur) => (partagees[k] ??= charge(T[k], couleur)); // une texture prise par le sol et par les modèles n'est chargée qu'une fois
export async function matieres() {
  terres(
    ...(await Promise.all([texture('boue_d', true), texture('boue_n'), texture('sable_d', true), texture('sable_n')])),
  );
  const P = {
    bois: [2.3, 1],
    boisf: [2.5, 1],
    tole: [1.75, 0.9, 0.35],
    rouille: [1.5, 1, 0.15],
    peint: [1.45, 0.9, 0.1],
    brique: [2, 1.3],
    beton: [1.55, 1],
    toile: [1.75, 0.6],
  };
  await Promise.all(
    Object.entries(P).map(async ([k, [f, n, metal = 0]]) => {
      const [map, normalMap, roughnessMap] = await Promise.all([
        charge(T[k + '_d'], true),
        charge(T[k + '_n']),
        charge(T[k + '_r']),
      ]);
      mats[k] = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map,
        normalMap,
        roughnessMap,
        metalness: metal,
        side: ['toile', 'tole', 'rouille', 'peint'].includes(k) ? THREE.DoubleSide : THREE.FrontSide,
      });
      mats[k].color.setScalar(f);
      if (k === 'beton') mats[k].color.setRGB(1.72, 1.52, 1.34);
      mats[k].normalScale.setScalar(n);
      const usure = { tole: 0.35, rouille: 1, peint: 0.8 }[k];
      if (usure)
        mats[k].defines.USURE =
          'usure'; /* un réglage, pas une constante : un seul programme pour tous les métaux, bien plus court à préparer dans Firefox */
      else if (k === 'beton') mats[k].defines.GRAIN = '1';
      // grandes taches d'usure à l'échelle du monde : deux murs voisins ne se ressemblent plus
      mats[k].onBeforeCompile = (s) => {
        s.uniforms.sang = sang;
        s.uniforms.usure = { value: usure || 0 };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM,vO;').replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); float e=length(modelMatrix[0].xyz);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; e*=length(instanceMatrix[0].xyz);
        #endif
        vM=(modelMatrix*q).xyz; vO=position*e; }`,
        );
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>\nvarying vec3 vM,vO; uniform float sang,usure; float usH=0.,usR=0.; ${BRUIT3} ${SANG}`,
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
        { float n=b3(vM*.8)*.6+b3(vM*2.7)*.4; diffuseColor.rgb*=.78+.44*n; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.98,.82),smoothstep(.45,.75,b3(vM*.37+7.))*.6); diffuseColor.rgb=clamp(diffuseColor.rgb,0.,4.); if(sang>0.){ float g=taches(vM,normalize(cross(dFdx(vM),dFdy(vM)))); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.055,.008,.006),vec3(.2,.014,.01),b3(vM*5.)),g); } }`,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
        { vec3 nG=nonPerturbedNormal; if(!(dot(nG,nG)>.2)) nG=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); float fl=smoothstep(.06,.4,length(fwidth(vNormalMapUv))); normal=mix(normal,nG,fl); if(!(dot(normal,normal)>.05)) normal=nG; normal=normalize(normal);
        #if defined(USURE)||defined(GRAIN)
          vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,normal), r2=cross(normal,dx); float dt=dot(dx,r1); vec3 u=abs(dt)*normal-sign(dt)*(dFdx(usH)*r1+dFdy(usH)*r2); if(dot(u,u)>0.) normal=normalize(u);
        #endif
        }`,
          )
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + USURE)
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+usR,.12,1.);',
          )
          .replace(
            '#include <opaque_fragment>',
            `outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.)); if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b>=0.)) outgoingLight=diffuseColor.rgb*.3;\n#include <opaque_fragment>`,
          );
      };
    }),
  );
  mats.peau = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  mats.eclat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // feu, eau vive, arcs : leur propre couleur, jour et nuit
  mats.jet = jet;
  mats.flot = flot;
  mats.noir = new THREE.MeshStandardMaterial({ color: '#0a0806', roughness: 1 });
  // la couleur d'instance allume ou éteint chaque maison
  mats.lueur = new THREE.MeshStandardMaterial({ color: '#3a2a18', emissive: '#ffa347', roughness: 0.3 });
  mats.braise = new THREE.MeshStandardMaterial({ color: '#120806', emissive: '#ff5a14', roughness: 0.95 }); // charbons : croûte noire, fentes rouges, jamais blancs
  mats.braise.onBeforeCompile = (s) => {
    s.uniforms.tB = finale.horloge;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vB; uniform float tB; ${BRUIT3}`)
      .replace(
        '#include <emissivemap_fragment>',
        'float bz=b3(vB*17.)*.65+b3(vB*41.)*.35, bp=.8+.2*sin(tB*1.7+b3(vB*5.)*9.); totalEmissiveRadiance*=smoothstep(.36,.7,bz)*bp*mix(vec3(1.,.35,.2),vec3(1.),smoothstep(.55,.8,bz));',
      );
  };
  mats.lueur.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance*=vColor.rgb;\n#endif',
    );
  };
}
// Terre et sable tassé des modèles : les textures du sol, plaquées à l'échelle du monde sur les trois axes (aucune
// UV à prévoir), et un grain fin qui accroche la lumière.
// La couleur des sommets est la vraie couleur voulue ; `moy` est la couleur moyenne de la texture, retirée
// d'avance. reg : échelle, relief de la texture, hauteur et finesse du grain
function terres(bd, bn, sd, sn) {
  const fait = (d, n, moy, ...reg) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }),
      U = {
        tD: { value: d },
        tN: { value: n },
        moy: { value: new THREE.Vector3(...moy) },
        reg: { value: new THREE.Vector4(...reg) },
      };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM,vG;').replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); vec3 g=objectNormal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; g=mat3(instanceMatrix)*g;
        #endif
        vM=(modelMatrix*q).xyz; vG=mat3(modelMatrix)*g; }`,
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vM,vG; uniform sampler2D tD,tN; uniform vec3 moy; uniform vec4 reg; ${BRUIT3}`,
        )
        .replace(
          '#include <map_fragment>',
          `vec3 gT=normalize(vG), wT=pow(abs(gT),vec3(4.)); wT/=wT.x+wT.y+wT.z; vec3 qT=vM*reg.x; float netT=1.-smoothstep(.25,.9,length(fwidth(vM))*reg.w), grT=mix(.5,b3(vM*reg.w)*.6+b3(vM*reg.w*2.3+5.)*.4,netT);
        vec3 cT=(texture2D(tD,qT.zy+.37).rgb*wT.x+texture2D(tD,qT.xz).rgb*wT.y+texture2D(tD,qT.xy+.71).rgb*wT.z)/moy; diffuseColor.rgb*=clamp(cT,.12,3.2)*(.8+.4*b3(vM*.9))*(.72+.56*grT);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `{ vec3 a=texture2D(tN,qT.zy+.37).xyz*2.-1., b=texture2D(tN,qT.xz).xyz*2.-1., c=texture2D(tN,qT.xy+.71).xyz*2.-1.; vec3 n=normalize(gT+reg.y*(vec3(0.,-a.y,a.x)*wT.x+vec3(b.x,0.,-b.y)*wT.y+vec3(c.x,-c.y,0.)*wT.z)); n=normalize((viewMatrix*vec4(n,0.)).xyz);
        vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1), h=grT*reg.z; n=abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2); if(dot(n,n)>0.) normal=normalize(n); }`,
        );
    };
    m.customProgramCacheKey = () => 'terre';
    return m;
  };
  mats.terre = fait(bd, bn, [0.241, 0.146, 0.065], 0.5, 1.35, 0.012, 34);
  mats.sablon = fait(sd, sn, [0.395, 0.307, 0.133], 0.62, 0.8, 0.009, 62);
  mats.feuille = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }); // feuilles et brins : vus des deux côtés
}
// Usure fine, dans le repère de la pièce (elle ne glisse pas quand la pièce bouge) : éclats de peinture aux bords
// nets, coulures, piqûres. S'efface de loin avant de scintiller
const USURE = `
        #if defined(USURE)||defined(GRAIN)
        float px=length(fwidth(vO)), pres=1.-smoothstep(.012,.05,px);
        #endif
        #ifdef USURE
        if(px<.12){ float loin=1.-smoothstep(.05,.12,px), a=b3(vO*3.1+3.), m=b3(vO*11.), f=mix(.5,b3(vO*31.),pres), g=mix(.5,b3(vO*74.),pres), e=a*.4+m*.22+f*.22+g*.16, l=max(.012,px*1.2);
          #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)||defined(USE_INSTANCING_COLOR)
          { // les couleurs peintes fondent d'un sommet à l'autre : on va les lire un peu à côté, au hasard, et le dégradé devient un bord écaillé
            vec3 X=dFdx(vO), Y=dFdy(vO), D=(smoothstep(.36,.64,vec3(m,b3(vO*9.+17.),b3(vO*10.+41.)))-.5)*.42+(vec3(f,m,a)-.5)*.16; float xx=dot(X,X), xy=dot(X,Y), yy=dot(Y,Y), q=xx*yy-xy*xy, dX=dot(D,X), dY=dot(D,Y);
            if(q>1e-16){ vec3 V=max(vColor.rgb,vec3(.02)), gX=dFdx(vColor.rgb), gY=dFdy(vColor.rgb), dV=(gX*(dX*yy-dY*xy)+gY*(dY*xx-dX*xy))/q; float raide=sqrt(max(0.,dot(gX,gX)*yy-2.*dot(gX,gY)*xy+dot(gY,gY)*xx)/q); dV*=1.-smoothstep(1.5,4.,raide);      // une ondulation est déjà nette : on n'y touche pas
            diffuseColor.rgb*=mix(vec3(1.),clamp(V+clamp(dV,-.4*V-.05,.6*V+.05),.015,1.4)/V,loin); } }
          #endif
          float ecl=smoothstep(.57,.57+l,e), bord=smoothstep(.545,.57,e)*(1.-ecl), coul=smoothstep(.56,.8,b3(vec3(vO.x*13.,vO.y*1.1,vO.z*13.)))*smoothstep(.35,.6,a), pit=pres*smoothstep(.62,.8,g), lu=dot(diffuseColor.rgb,vec3(.3,.6,.1));
          vec3 rouil=mix(vec3(.05,.026,.017),vec3(.21,.085,.034),f*.6+m*.4)*(.55+min(lu,1.)*1.2);
          vec3 c=diffuseColor.rgb*(.84+.32*f); c=mix(c,rouil,ecl*.85); c+=bord*min(lu,.5)*.18; c=mix(c,rouil,coul*.5); c*=1.-pit*.2;
          diffuseColor.rgb=mix(diffuseColor.rgb,c,loin*USURE); usH=pres*USURE*(-.0012*ecl-.0006*pit+.002*f); usR=loin*USURE*(ecl*.25-(1.-ecl)*.1); }
        #endif
        #ifdef GRAIN
        if(pres>0.){ float f=b3(vO*38.)*.6+b3(vO*90.)*.4; diffuseColor.rgb*=1.+pres*(f-.5)*.36; usH=pres*.004*f; }
        #endif`;
// Éclaboussures et coulures : seulement au ras du rempart, côté désert
const SANG = `float taches(vec3 p,vec3 n){ float v=length(p.xz); if(v<41.||v>66.||p.y>4.6) return 0.; float r=v; for(int i=0;i<2;i++){ float e=2.2+3.*pow(min(1.,r/${R}.),1.3); r=pow(pow(abs(p.x),e)+pow(abs(p.z),e),1./e); } if(r<${R - 1}.4||r>${R + 1}.9||dot(n.xz,p.xz/v)<.25) return 0.;
  float zone=b3(p*.33+4.), k=b3(p*1.5)*.6+b3(p*4.3)*.3+b3(p*13.)*.1, coul=b3(vec3(p.x*5.5,p.y*.45,p.z*5.5))*.7+b3(vec3(p.x*13.,p.y*.9,p.z*13.))*.3, bas=1.-smoothstep(.6,4.2,p.y), s=1.02-sang*(.3+.22*zone+.16*bas);
  return clamp(max(smoothstep(s-.3,s-.22,k*.75+zone*.2),smoothstep(s-.24,s-.15,coul*.72+zone*.2)*bas),0.,1.)*.9; }`;
const BRUIT3 = `float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float b3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec3 a=fract(i*.3183099+.1)*17.,b=fract((i+1.)*.3183099+.1)*17.; vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.y,a.y,b.y,b.y),P=X*Y,S=X+Y,A=fract(P*a.z*(S+a.z)),B=fract(P*b.z*(S+b.z)),M=mix(vec4(A.xz,B.xz),vec4(A.yw,B.yw),f.x); vec2 N=mix(M.xz,M.yw,f.y); return mix(N.x,N.y,f.z); }`;

/* ---------- Sol ---------- */
export const PLACE = 11.2; // la ville est petite et son rempart ne bouge jamais
// Plan du bidonville, calculé une fois pour toutes puis vérifié (aucun recouvrement, à aucun niveau de maison) :
// toujours le même.
// M : les 40 terrains de maison [x, z, tour] ; C : chantiers et annexes par nom ; N, A : ruelles (carrefours, puis
// [de, à, demi-largeur]) ; V : placettes [x, z, rayon] ; P : arches [x, z, tour, échelle]
// prettier-ignore
export const PLAN = /*PLAN*/{"M":[[9.1,21.02,-2.625],[7.05,-22.57,0.259],[-2.86,-23.1,-0.028],[18.89,-15.26,-1.279],[-10.5,-21.39,0.022],[-18.19,19.76,-3.1],[2.83,25.42,0.603],[27.5,-0.08,1.236],[15.86,18.79,-2.789],[-24.52,-13.63,-1.509],[14.22,-23.59,-2.9],[-29.38,5.87,0.27],[16.03,25.51,0.208],[25.85,-16.57,-2.753],[22.98,24.26,0.207],[-20.55,26.65,-1.141],[-7.52,35.45,-2.961],[36.32,9.67,-1.831],[31.92,23.1,-0.397],[-37.63,3.09,1.584],[-36.77,-4,1.635],[-36.78,-11.76,1.545],[-37.83,11.11,1.589],[12.48,36.8,-3.141],[17.34,-36.4,0.079],[-15.2,-37.44,0.031],[36.33,-19.23,-1.327],[19.65,36.85,-3.025],[-36.8,-19.31,1.416],[-36.71,19,1.322],[24.62,-36.43,-0.029],[-33.3,-26.21,1.208],[31.94,15.87,-1.967],[34.89,-26.09,-1.326],[-22.15,-37.28,0.056],[26.66,35.6,-2.873],[-34.68,27.92,1.995],[-29.71,34.15,2.289],[-31.93,-33.64,1.415],[33.51,-32.97,-1.323]],"C":{"Tour de guet":[10.41,27.32,0.038],"Armurerie":[-14.6,33.93,-3.395],"Catapulte primitive":[36.75,-7.16,-1.736],"Phare":[24.33,9.53,-1.961],"Salle de garde":[22.99,18.15,-2.937],"Décharge publique":[-6.56,-29.98,-1.648],"Cantine centrale":[22.38,-6.04,0.877],"Crémato-Cue":[30.81,-4.96,2.351],"Poulailler":[-23.6,2.78,1.665],"Potence":[-31.38,14.75,0.867],"Laboratoire central":[8.23,-13.12,-3.06],"Porcherie":[37.31,2.98,-1.831],"Potager":[-6.12,24.8,1.568],"Purificateur":[-27.6,-5.93,-1.427],"Douches":[14.52,8.85,0.217],"Derrick":[-14.4,-27.3,-3.129],"Espace nature des Ermites":[-16.64,8.78,-1.57],"Source Purificatrice d'Âme":[0.51,-30.1,0.334],"Infirmerie":[37.1,-12.32,-1.523],"Architectoire":[22.73,-25.94,0.179],"Cinéma":[9.96,-35.03,0.334],"Sanctuaire":[-17.47,-21.14,-0.25],"Grande roue de Grostas":[33.83,31.29,-2.181],"Montgolfière":[27.66,-10.46,1.989],"Statue du Corbeau":[5.82,-30.35,0.334],"Château de sable":[-25.81,22.18,-2.764],"Manufacture":[16.58,-7.6,-1.573],"Projet Éden":[-19.71,-27.78,-1.56],"Tour des Gardiens":[5.97,12.71,0.482],"Repaire des Éclaireurs":[6.18,35.35,-1.576],"Magasin suédois":[-21.84,36.47,-2.652],"Animalerie":[-13.86,27.2,0.153],"Réacteur soviétique":[-23.62,9.31,1.379],"Hamâme":[-15.41,-12.22,1.595],"Bassin":[-8.86,-11.67,-2.957],"Thermes de l'Or bleu":[-20.61,-8.21,0.215],"Boucherie":[35.74,-2.52,-1.448],"Bureau des esclavagistes":[-23.14,-21.78,-0.784],"Croix en chocolat":[-0.7,-12.83,0.444],"Autel de la rédemption":[-9.63,11.59,-2.491],"Guillotine à Bokor":[-25.86,-28.01,0.447],"Brasier Sacrificiel":[-14.29,-7.51,1.471],"Pluie bénite":[19.19,-23.13,0.3],"Détecteur à eau":[2.75,6.75,-1.362],"Pommier de l’Outre-Monde":[-9.83,20.24,-0.441],"Feu de joie":[-7.6,7.6,2.326],"PMV géant":[7.6,-7.6,-0.791],"Poupée vaudou XXL":[-7.6,-7.6,0.821],"Foreuse puits":[8,-1.12,2.6],"Percée":[9.63,-0.26,1.518],"Robinetterie":[10.01,1.26,1.507],"La Bamba":[10.28,5.35,1.284],"Dictature des héros":[18.31,5.62,0.101],"Ville souterraine":[-5.6,13.6,-0.5],"Cercueils sur ressorts":[-0.93,-36.29,-0.406],"Filtre":[-25.37,-5.44,1.722],"Fertilisation sauvage":[-3.45,18.05,2.399],"Pamplemousses explosifs":[-9.9,23.21,1.308],"Registre de chantier":[14.92,5.69,-3.098],"Établi des Techniciens":[20.45,2.73,2.242],"Cantine à bois":[20.65,0.23,0.113],"Carte améliorée":[11.43,24.15,0.199],"Planificateur":[7.5,29.53,0.027],"Meuleuse manuelle":[-12.6,37.88,-2.89],"Lance-bêtes":[39.09,-2.45,-1.056],"Grand déménagement":[-11.26,13.08,1.051],"Plan d'urbanisme":[-2.91,-14.31,-2.319],"Stratégies citoyennes":[18.67,-26.46,1.558]},"N":[[0,37.2],[1.5,32.5],[-2.77,26.87],[-1.54,20.22],[1.69,16.39],[1.16,12.57],[9.6,9.6],[11.68,-7.64],[2,-12.53],[-11.7,-8.26],[-11.79,8.36],[18.94,12.15],[21.48,5.86],[12.43,-17.83],[1.11,-16.8],[-11.96,-15.25],[-20.83,-2.75],[-20.04,13.89],[30.16,28.95],[30.15,8.09],[33.49,-7.42],[27.54,-30.78],[16.68,-30.17],[-10.29,-31.32],[-28.08,-23.09],[-31.17,-8.17],[-30.3,12.46],[-25.07,31.59],[2.8,17.69],[10.41,13.69],[20.19,9.99],[8.6,-16.64],[-1.49,-17.24],[-6.26,-15.37],[-20.18,8.2],[-12.71,13.87],[-6.17,18.99],[4.42,31.36],[12.07,31.84],[30.71,5.81],[33.22,0.29],[31.06,-13.93],[29.72,-20.25],[19.68,-28.43],[-23.9,-32.03],[-22.92,-26.76],[-30.39,-19.28],[-30.74,-13.15],[-27.3,15.01],[-30.56,20.08],[-17.76,30.45],[-12.38,29.96],[-5.1,29.2],[10.64,11.83],[12.48,-10.32],[1.6,-13.46],[-12.16,-10.17],[-13.38,11.52],[23.83,13.78],[26.45,6.35],[26.81,-23.26],[2.17,-24.05],[-22.62,-18.01],[-30.47,0.59],[-23.12,13.27],[0.6,8.6],[-9.2,0],[-0.6,1.4],[4.3,-3.8],[4.45,-7.3],[4.1,-9.8],[9.4,-3],[11.4,-1.5],[11.3,4.6],[-3.11,24.61],[1.96,14.23],[0.6,10.47],[11.33,-5.1],[2.97,-11],[-11.01,-5.76],[-10.85,5.95],[22.97,5.04],[-22.08,-3.48],[32.89,-9.9],[14.65,-30.65],[-31.4,-5.59],[-30.02,11.87],[-23.17,32.28],[5.08,16.44],[12.86,12.93],[21.09,7.64],[6.06,-16.37],[-3.89,-16.78],[-8.67,-14.86],[-20.08,10.79],[-10.48,14.78],[-4.01,20.01],[6.91,31.08],[14.64,31.8],[31.59,3.51],[33.75,-2.17],[30.32,-16.39],[29.24,-22.81],[17.61,-29.05],[-24.69,-30.91],[-23.6,-25.05],[-30.98,-16.87],[-30.83,-10.56],[-27.23,16.77],[-30.8,22.11],[-15.23,30.01],[-9.79,29.78],[-2.72,29.75],[12.46,12.81],[12.77,-12.86],[1.17,-15.2],[-12.3,-12.7],[-15.24,12.94],[25.9,13.19],[28.49,7.24],[27.93,-25.02],[3.55,-25.85],[-24.74,-19.31],[-31.6,-0.15],[-25.67,12.76],[-30.7,0.44],[-31.2,1.2],[-31.8,2],[-30.18,12.2],[-31,11.8],[-31.8,11.4],[-24.44,-31.27],[-25.2,-31.8],[-26,-32.4],[24.2,5.5],[23.95,-2.6]],"A":[[0,1,1.7],[1,2,1.7],[74,3,1.7],[3,4,1.7],[75,5,1.7],[3,28,0.85],[88,29,0.85],[89,11,0.85],[11,30,0.85],[90,12,0.85],[13,31,0.85],[91,14,0.85],[14,32,0.85],[92,33,0.85],[93,15,0.85],[16,34,0.85],[94,17,0.85],[17,35,0.85],[95,36,0.85],[96,3,0.85],[1,37,0.85],[97,38,0.85],[98,18,0.85],[19,39,0.85],[99,40,0.85],[100,20,0.85],[83,41,0.85],[101,42,0.85],[102,21,0.85],[21,43,0.85],[103,22,0.85],[23,44,0.85],[104,45,0.85],[105,24,0.85],[24,46,0.85],[106,47,0.85],[107,25,0.85],[26,48,0.85],[108,49,0.85],[109,27,0.85],[87,50,0.85],[110,51,0.85],[111,52,0.85],[112,1,0.85],[6,53,0.95],[113,11,0.95],[7,54,0.95],[114,13,0.95],[8,55,0.95],[115,14,0.95],[9,56,0.95],[116,15,0.95],[10,57,0.95],[117,17,0.95],[11,58,0.85],[118,19,0.85],[81,134,0.85],[119,19,0.85],[13,60,0.85],[120,21,0.85],[14,61,0.85],[121,84,0.85],[15,62,0.85],[122,24,0.85],[82,63,0.85],[123,85,0.85],[17,64,0.85],[124,86,0.85],[76,65,1.2],[65,67,0.7],[67,66,0.7],[66,80,0.7],[66,79,0.7],[67,68,0.7],[68,69,0.7],[69,70,0.7],[70,78,0.7],[68,71,0.7],[71,72,0.7],[72,77,0.7],[72,73,0.7],[73,6,0.7],[65,6,0.7],[2,74,1.7],[4,75,1.7],[5,76,1.2],[7,77,0.7],[8,78,0.7],[9,79,0.7],[10,80,0.7],[12,81,0.85],[16,82,0.85],[20,83,0.85],[22,84,0.85],[25,85,0.85],[26,128,0.85],[27,87,0.85],[28,88,0.85],[29,89,0.85],[30,90,0.85],[31,91,0.85],[32,92,0.85],[33,93,0.85],[34,94,0.85],[35,95,0.85],[36,96,0.85],[37,97,0.85],[38,98,0.85],[39,99,0.85],[40,100,0.85],[41,101,0.85],[42,102,0.85],[43,103,0.85],[44,131,0.85],[45,105,0.85],[46,106,0.85],[47,107,0.85],[48,108,0.85],[49,109,0.85],[50,110,0.85],[51,111,0.85],[52,112,0.85],[53,113,0.95],[54,114,0.95],[55,115,0.95],[56,116,0.95],[57,117,0.95],[58,118,0.85],[59,119,0.85],[60,120,0.85],[61,121,0.85],[62,122,0.85],[63,125,0.85],[64,124,0.85],[125,123,0.85],[125,126,0.5],[126,127,0.5],[128,86,0.85],[128,129,0.5],[129,130,0.5],[131,104,0.85],[131,132,0.5],[132,133,0.5],[134,59,0.85],[134,135,0.5]],"V":[[-23.99,16.16,2.23],[-7.65,26.43,2.05]],"P":[[1.06,33.87,2.833,1],[9.97,13.92,2.047,1],[3.57,-16.59,-1.657,1],[-26.73,-21.56,-2.418,1]]}; /*FIN*/
// La même distance, seule et sans rien créer : pour les recherches de place, qui la demandent des centaines de
// milliers de fois
let RUES = null;
export function distRuelle(x, z) {
  RUES ||= new Float64Array(
    PLAN.A.flatMap(([i, j, w]) => {
      const [ax, az] = PLAN.N[i],
        ux = PLAN.N[j][0] - ax,
        uz = PLAN.N[j][1] - az;
      return [ax, az, ux, uz, ux * ux + uz * uz, w];
    }),
  );
  let m = 1e9;
  for (let i = 0; i < RUES.length; i += 6) {
    const ax = RUES[i],
      az = RUES[i + 1],
      ux = RUES[i + 2],
      uz = RUES[i + 3],
      t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / RUES[i + 4])),
      dx = x - (ax + ux * t),
      dz = z - (az + uz * t),
      d = Math.sqrt(dx * dx + dz * dz) - RUES[i + 5];
    if (d < m) m = d;
  }
  return m;
}
export function versRuelle(x, z) {
  // la ruelle la plus proche : distance au bord, arête, point sur l'axe
  let m = null;
  PLAN.A.forEach(([i, j, w], e) => {
    const [ax, az] = PLAN.N[i],
      ux = PLAN.N[j][0] - ax,
      uz = PLAN.N[j][1] - az,
      t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))),
      p = [ax + ux * t, az + uz * t],
      d = Math.hypot(x - p[0], z - p[1]) - w;
    if (!m || d < m.d) m = { d, e, p };
  });
  return m;
}
// Terre battue à l'intérieur des murs, dessinée une fois sur une grille : les ruelles visibles sont celles où l'on
// marche
const NB = 384,
  CB = 96,
  battue = new Uint8Array(NB * NB);
function trace(x0, z0, x1, z1, l, fort) {
  // une bande usée, plus ou moins large, jamais tout à fait droite
  const m = l + 2,
    c = (v) => Math.max(0, Math.min(NB - 1, Math.round((v / CB + 0.5) * NB - 0.5))),
    ux = x1 - x0,
    uz = z1 - z0,
    L2 = ux * ux + uz * uz || 1;
  for (let j = c(Math.min(z0, z1) - m); j <= c(Math.max(z0, z1) + m); j++)
    for (let i = c(Math.min(x0, x1) - m); i <= c(Math.max(x0, x1) + m); i++) {
      const x = ((i + 0.5) / NB - 0.5) * CB,
        z = ((j + 0.5) / NB - 0.5) * CB,
        t = Math.max(0, Math.min(1, ((x - x0) * ux + (z - z0) * uz) / L2)),
        d = Math.hypot(x - x0 - ux * t, z - z0 - uz * t) + (bruit(x * 0.55 + 3, z * 0.55) - 0.5) * 0.9,
        v = 255 * fort * Math.exp(-((Math.max(0, d - l * 0.6) / (l * 0.55 + 0.25)) ** 2));
      if (v > battue[j * NB + i]) battue[j * NB + i] = v;
    }
}
function traceRuelles() {
  for (let j = 0; j < NB; j++)
    for (let i = 0; i < NB; i++) {
      const x = ((i + 0.5) / NB - 0.5) * CB,
        z = ((j + 0.5) / NB - 0.5) * CB,
        q = norme(x, z),
        v =
          0.24 + 0.7 * Math.exp(-((Math.max(0, q - PLACE + 1.5 + (bruit(x * 0.3, z * 0.3 + 9) - 0.5) * 3) / 2.2) ** 2));
      battue[j * NB + i] = 255 * Math.min(1, q < R ? v : usure(x, z, q));
    }
  for (const [i, j, w] of PLAN.A) trace(...PLAN.N[i], ...PLAN.N[j], w, 0.97);
  for (const [x, z, q] of PLAN.V) trace(x, z, x, z, q, 0.8);
  for (const [x, z, a] of PLAN.M) {
    const s = Math.sin(a),
      c = Math.cos(a),
      X = x - 0.3 * c + 3.4 * s,
      Z = z + 0.3 * s + 3.4 * c;
    trace(X, Z, ...versRuelle(X + 2 * s, Z + 2 * c).p, 0.6, 0.85);
  }
}
const carteB = new THREE.DataTexture(battue, NB, NB, THREE.RedFormat);
carteB.magFilter = carteB.minFilter = THREE.LinearFilter;
export const plus = {}; // rempli par outremonde.js : relief et dessin du sol hors de la ville
const relief = (x, z) => {
  const d = Math.max(norme(x, z) - R - 7, 0);
  return (
    bruit(x * 0.5, z * 0.5) * 0.1 +
    bruit(x * 0.13 + 5, z * 0.13) * 0.22 -
    0.2 +
    (d && lisse(0, 55, d) * (plus.relief ? plus.relief(x, z) : dunes(x, z) * 1.7))
  );
};
const plats = []; // terrain aplani sous les ruines qu'on visite
export const aplanir = (x, z, dx, dz) => {
    noeuds.clear();
    plats.push([x, z, dx, dz, relief(x, z)]);
  },
  noeuds = new Map();
export const sol = (x, z) => {
  let h = relief(x, z);
  for (const [a, b, dx, dz, y] of plats) {
    const u = Math.max(0, Math.abs(x - a) - dx),
      v = Math.max(0, Math.abs(z - b) - dz);
    if (u < 16 && v < 16) h += (y - h) * (1 - lisse(0, 16, Math.hypot(u, v)));
  }
  return h;
};
const usure = (x, z, r) =>
  Math.max(
    0.75 * Math.exp(-(((r - R - 2.5) / 3.5) ** 2)),
    z > 0 ? 0.9 * Math.exp(-(((x + Math.sin(z * 0.07) * 3) / 2.6) ** 2)) * (1 - lisse(60, 130, z)) : 0,
  ); // hors des murs
export function boue(x, z) {
  const r = norme(x, z);
  return r < R
    ? battue[
        Math.min(NB - 1, Math.floor((z / CB + 0.5) * NB)) * NB + Math.min(NB - 1, Math.floor((x / CB + 0.5) * NB))
      ] / 255
    : Math.min(1, usure(x, z, r));
}
// Hauteur du terrain tel qu'il est dessiné : loin de la ville ses mailles sont larges et s'écartent de sol()
const noeud = (i, j, x, z) => {
  const k = i * 1000 + j;
  let h = noeuds.get(k);
  if (h === undefined) noeuds.set(k, (h = sol(x, z)));
  return h;
}; // le terrain ne bouge pas : chaque nœud n'est calculé qu'une fois
export function solVu(x, z) {
  const n = 220,
    f = (v) => Math.sign(v) * (Math.abs(v) / 940) ** 0.4 * n,
    g = (i) => Math.sign(i) * (Math.abs(i) / n) ** 2.5 * 940,
    i = Math.floor(f(x)),
    j = Math.floor(f(z)),
    x0 = g(i),
    x1 = g(i + 1),
    z0 = g(j),
    z1 = g(j + 1),
    u = (x - x0) / (x1 - x0),
    v = (z - z0) / (z1 - z0);
  return (
    (noeud(i, j, x0, z0) * (1 - u) + noeud(i + 1, j, x1, z0) * u) * (1 - v) +
    (noeud(i, j + 1, x0, z1) * (1 - u) + noeud(i + 1, j + 1, x1, z1) * u) * v
  );
}
export const fosse = { a: { value: new THREE.Vector4(0, 0, 0, 1) }, b: { value: new THREE.Vector4(1, 0, 1, 0) } }; // une ouverture dans le sol de la ville : place et angle, puis bornes en largeur et en longueur
export async function terrain() {
  traceRuelles();
  carteB.needsUpdate = true;
  const [sd, sn, bd, bn] = await Promise.all([
    texture('sable_d', true),
    texture('sable_n'),
    texture('boue_d', true),
    texture('boue_n'),
  ]);
  mats.sable = new THREE.MeshStandardMaterial({ map: sd, normalMap: sn, vertexColors: true, roughness: 0.96 });
  const g = new THREE.PlaneGeometry(2, 2, 440, 440).rotateX(-Math.PI / 2),
    p = g.attributes.position,
    m = new Float32Array(p.count),
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const s = (v) => Math.sign(v) * Math.abs(v) ** 2.5 * 940,
      x = s(p.getX(i)),
      z = s(p.getZ(i));
    p.setXYZ(i, x, sol(x, z), z);
    m[i] = boue(x, z);
    uv.setXY(i, x / 5, z / 5);
  }
  g.setAttribute('boue', new THREE.BufferAttribute(m, 1));
  g.computeVertexNormals();
  const trou = { value: new THREE.Vector3(0, 0, -1) },
    trouM = { value: new THREE.Vector3(0, 0, -1) };
  const plein = { value: new THREE.Vector3(0, 0, -1) },
    sansFosse = { value: new THREE.Vector4(1, 0, 1, 0) };
  /* un sol sans trou est un sol percé nulle part : tous partagent un seul programme */ const fait = (perce, trou) => {
    const mat = new THREE.MeshStandardMaterial({
      map: sd,
      normalMap: sn,
      roughness: 0.96,
      normalScale: new THREE.Vector2(1.1, 1.1),
    });
    mat.onBeforeCompile = (s) => {
      s.uniforms.bd = { value: bd };
      s.uniforms.bn = { value: bn };
      s.uniforms.trou = perce ? trou : plein;
      s.uniforms.fosseA = fosse.a;
      s.uniforms.fosseB = perce ? fosse.b : sansFosse;
      s.uniforms.carteB = { value: carteB };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float boue; varying float vB; varying vec2 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=boue; vP=position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
      uniform sampler2D bd,bn; uniform sampler2D carteB; uniform vec3 trou; uniform vec4 fosseA,fosseB; varying float vB; varying vec2 vP; float kB; vec3 nS,nB;
      vec2 hh2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
      float hh(vec2 p){ return hh2(p).x; }
      float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 k=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453); return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y); }
      // Pavage hexagonal : chaque dalle prend un morceau tourné et décalé au hasard, fondu avec ses voisines
      void hexa(sampler2D c, sampler2D n, vec2 uv, float ech, out vec3 col, out vec3 nor){
        vec2 q=mat2(1.,0.,-.57735027,1.15470054)*uv*ech, b=floor(q), f=fract(q); float t=1.-f.x-f.y; vec3 w; vec2 v1,v2,v3;
        if(t>0.){ w=vec3(t,f.y,f.x); v1=b; v2=b+vec2(0,1); v3=b+vec2(1,0); } else { w=vec3(-t,1.-f.y,1.-f.x); v1=b+1.; v2=b+vec2(1,0); v3=b+vec2(0,1); }
        w=pow(w,vec3(5.)); vec2 dx=dFdx(uv),dy=dFdy(uv); col=vec3(0.); vec2 nn=vec2(0.); vec2 vs[3]; vs[0]=v1; vs[1]=v2; vs[2]=v3; float som=0.;
        for(int i=0;i<3;i++){ vec2 h=hh2(vs[i]); float a=(h.x-.5)*6.28; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 u=r*uv+h*7.3; vec3 k=textureGrad(c,u,r*dx,r*dy).rgb; float p=w[i]*(.25+dot(k,vec3(.6))); col+=k*p; nn+=transpose(r)*(textureGrad(n,u,r*dx,r*dy).xy*2.-1.)*p; som+=p; }
        col/=som; nn/=som; nor=vec3(nn,sqrt(max(.05,1.-dot(nn,nn)))); }`,
        )
        .replace(
          '#include <map_fragment>',
          `{ vec2 d=vP-fosseA.xy, l=vec2(d.x*fosseA.w-d.y*fosseA.z,d.x*fosseA.z+d.y*fosseA.w); if(l.x>fosseB.x&&l.x<fosseB.y&&l.y>fosseB.z&&l.y<fosseB.w) discard; } if(max(abs(vP.x-trou.x),abs(vP.y-trou.y))<trou.z) discard; vec3 s1,b1; hexa(map,normalMap,vMapUv,.62,s1,nS); hexa(bd,bn,vMapUv*1.2,.55,b1,nB);
        float bv=vB; { float dv=max(abs(vP.x),abs(vP.y)), kv=1.-smoothstep(44.,47.,dv); if(kv>0.) bv=mix(vB,texture2D(carteB,vP/96.+.5).r,kv); } float g1=br(vP*.045), g2=br(vP*.17+9.), n=br(vP*.55)*.5+br(vP*1.9)*.3+br(vP*6.)*.2; kB=smoothstep(.36,.64,bv*.95+(n-.5)*.95+(dot(b1,vec3(.33))-.35)*.5);
        vec3 sa=s1*mix(vec3(1.15,.84,.63),vec3(.95,.73,.6),smoothstep(.3,.7,g1))*(.78+.44*g2), bo=b1*mix(vec3(1.02,.92,.84),vec3(.78,.7,.66),smoothstep(.35,.7,g2)); diffuseColor.rgb*=mix(sa,bo,kB)*(.86+.28*br(vP*.09+3.));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=roughness-kB*.14*smoothstep(.55,.8,br(vP*.3+21.));',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `vec3 mapN=normalize(mix(nS,nB,kB)); mapN.xy*=normalScale; normal=normalize(tbn*mapN);`,
        );
      plus.sol?.(s);
    };
    mat.customProgramCacheKey = () => 'sol';
    return mat;
  };
  const t = new THREE.Mesh(g, fait(true, trouM));
  t.receiveShadow = true;
  t.frustumCulled = false;
  scene.add(t);
  {
    // au-delà : une couronne qui reprend exactement les points du bord et s'étire jusqu'à se fondre dans la brume
    const N = 440,
      au = (k) => {
        const c = Math.floor(k / N) % 4,
          i = k % N,
          id = c === 0 ? i : c === 1 ? N + i * (N + 1) : c === 2 ? N * (N + 1) + N - i : (N - i) * (N + 1);
        return [p.getX(id), p.getZ(id)];
      },
      m2 = 4 * N,
      K = 22,
      P2 = [],
      U2 = [],
      I2 = [];
    for (let j = 0; j <= K; j++)
      for (let k = 0; k <= m2; k++) {
        const [x0, z0] = au(k % m2),
          e = 1.075 ** j,
          x = x0 * e,
          z = z0 * e;
        P2.push(x, sol(x, z), z);
        U2.push(x / 5, z / 5);
        if (j < K && k < m2) {
          const a = j * (m2 + 1) + k,
            b = a + m2 + 1;
          I2.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3));
    h.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2));
    h.setAttribute('boue', new THREE.BufferAttribute(new Float32Array(P2.length / 3), 1));
    h.setIndex(I2);
    h.computeVertexNormals();
    if (h.attributes.normal.getY(5) < 0) {
      for (let i = 0; i < I2.length; i += 3) [I2[i], I2[i + 1]] = [I2[i + 1], I2[i]];
      h.setIndex(I2);
      h.computeVertexNormals();
    }
    const o = new THREE.Mesh(h, t.material);
    o.receiveShadow = true;
    o.frustumCulled = false;
    scene.add(o);
  }
  // Deux carrés suivent le joueur dehors, un fin et un moyen : le grand terrain est trop grossier loin de la ville
  const carre = (n, c, trouDe, trouA, y) => {
    const gp = new THREE.PlaneGeometry(1, 1, n, n),
      P = gp.attributes.position,
      U = gp.attributes.uv,
      B = new THREE.BufferAttribute(new Float32Array(P.count), 1);
    gp.setAttribute('boue', B);
    const o = new THREE.Mesh(gp, trouDe ? fait(true, trouDe) : fait(false, trou));
    o.receiveShadow = true;
    o.visible = false;
    o.frustumCulled = false;
    scene.add(o);
    return (x, z) => {
      if (Math.hypot(x, z) < 90) {
        o.visible = false;
        trouA.value.z = -1;
        return;
      }
      for (let k = 0; k < P.count; k++) {
        const a = k % (n + 1),
          b = Math.floor(k / (n + 1)),
          X = x + (a / n - 0.5) * c,
          Z = z + (b / n - 0.5) * c,
          bord = Math.min(a, b, n - a, n - b) === 0;
        P.setXYZ(k, X, sol(X, Z) - (bord ? y : 0), Z);
        B.setX(k, boue(X, Z));
        U.setXY(k, X / 5, Z / 5);
      }
      P.needsUpdate = U.needsUpdate = B.needsUpdate = true;
      gp.computeVertexNormals();
      o.visible = true;
      trouA.value.set(x, z, c / 2 - (c / n) * 1.2);
    };
  };
  const fin = carre(150, 150, null, trou, 0.6),
    moyen = carre(160, 1000, trou, trouM, 4);
  carreFin = (x, z) => {
    fin(x, z);
    moyen(x, z);
  };
  mats.dune = fait(false, trou); // le sable remué des campements est peint comme le sol
  return t;
}
export let carreFin = () => {};

/* ---------- Modèles ---------- */
const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const pieces = {};
// Certains modèles arrivent après l'ouverture (construire.mjs, TARD) : on les attend ici
export const lire = async (m) => {
  const u8 = await m;
  return gl.parseAsync(
    u8.byteLength === u8.buffer.byteLength ? u8.buffer : u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength),
    '',
  );
};
export function parties(racine, matiere) {
  racine.updateMatrixWorld(true);
  const s = [];
  racine.traverse((o) => {
    if (!o.isMesh) return;
    const g = new THREE.BufferGeometry();
    g.setIndex(o.geometry.index);
    for (const [n, a] of Object.entries(o.geometry.attributes)) {
      if (n === 'uv1' || n === 'color_1') continue;
      const t = Math.min(a.itemSize, n === 'color' ? 3 : 9),
        f = new Float32Array(a.count * t);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < t; k++) f[i * t + k] = a.getComponent(i, k);
      g.setAttribute(n, new THREE.BufferAttribute(f, t));
    }
    g.applyMatrix4(o.matrixWorld);
    s.push({ g, m: matiere ? mats[o.material.name] : o.material, n: o.material.name });
  });
  return s;
}
export function pose(nom, change) {
  const o = new THREE.Group();
  for (const { g, m } of pieces[nom]) {
    const k = new THREE.Mesh(g, change ? change(m) : m);
    k.castShadow = m !== mats.noir && m !== mats.eclat && !m.isShaderMaterial;
    if (m === mats.jet) k.renderOrder = 2;
    k.receiveShadow = true;
    o.add(ombreTissu(k));
  }
  return o;
}
const M = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  e = new THREE.Euler();
export function serie(nom, places, { ombre = true, lueurs } = {}) {
  const o = new THREE.Group();
  for (const { g, m } of pieces[nom]) {
    const k = new THREE.InstancedMesh(g, m, places.length);
    places.forEach(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) =>
      k.setMatrixAt(
        i,
        M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(s, s, s)),
      ),
    );
    if (m === mats.lueur)
      places.forEach((_, i) => k.setColorAt(i, new THREE.Color().setScalar(lueurs ? lueurs[i] : 1)));
    k.castShadow = ombre && m !== mats.noir && m !== mats.lueur && !m.isShaderMaterial;
    if (m === mats.jet) k.renderOrder = 2;
    k.receiveShadow = true;
    o.add(ombreTissu(k));
  }
  scene.add(o);
  return o;
}
export function oublie(o) {
  scene.remove(o);
  o.traverse((x) => {
    if (x.isInstancedMesh) x.dispose();
    else if (x.userData.fondu) x.geometry.dispose();
  });
}
// Des séries fixes qui partagent leurs matières ne font plus qu'un maillage par matière : même image, dix fois
// moins d'ordres de dessin.
// Restent à part ce qui s'allume ou flotte un par un, et les grands nombres, où l'exemplaire répété coûte moins de
// mémoire
export function fusionne(L, max = 40000) {
  const lots = new Map(),
    garde = [];
  for (const o of L) {
    for (const k of [...o.children]) {
      const g = k.geometry,
        a = g.attributes,
        m = k.material;
      if (
        !k.isInstancedMesh ||
        k.instanceColor ||
        k.renderOrder ||
        k.customDepthMaterial ||
        Array.isArray(m) ||
        m.transparent ||
        m.isShaderMaterial ||
        m === mats.lueur ||
        a.souple ||
        a.position.count * k.count > max
      )
        continue;
      const noms = Object.keys(a).sort();
      if (Object.values(a).some((x) => x.isInterleavedBufferAttribute || !(x.array instanceof Float32Array))) continue;
      const c = [m.uuid, +k.castShadow, +k.receiveShadow, noms.map((n) => n + a[n].itemSize)].join();
      if (!lots.has(c)) lots.set(c, []);
      lots.get(c).push([o, k]);
    }
  }
  const F = new THREE.Group();
  for (const P of lots.values()) {
    if (P.length < 2) continue;
    let nv = 0,
      ni = 0;
    for (const [, k] of P) {
      const g = k.geometry;
      nv += g.attributes.position.count * k.count;
      ni += (g.index ? g.index.count : g.attributes.position.count) * k.count;
    }
    const k0 = P[0][1],
      I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
      A = Object.entries(k0.geometry.attributes).map(([n, x]) => [n, x.itemSize, new Float32Array(nv * x.itemSize)]);
    let v0 = 0,
      i0 = 0;
    for (const [o, k] of P) {
      const g = k.geometry,
        n = g.attributes.position.count,
        ix = g.index?.array,
        q = ix ? g.index.count : n,
        T = k.instanceMatrix.array;
      for (let c = 0; c < k.count; c++) {
        const e = c * 16;
        for (const [nom, t, D] of A) {
          const S = g.attributes[nom].array;
          if (nom !== 'position' && nom !== 'normal') {
            D.set(S, v0 * t);
            continue;
          }
          const w = nom === 'position' ? 1 : 0,
            a0 = T[e],
            a1 = T[e + 1],
            a2 = T[e + 2],
            b0 = T[e + 4],
            b1 = T[e + 5],
            b2 = T[e + 6],
            c0 = T[e + 8],
            c1 = T[e + 9],
            c2 = T[e + 10],
            d0 = w * T[e + 12],
            d1 = w * T[e + 13],
            d2 = w * T[e + 14];
          for (let i = 0, d = v0 * 3; i < n * 3; i += 3, d += 3) {
            const x = S[i],
              y = S[i + 1],
              z = S[i + 2];
            D[d] = a0 * x + b0 * y + c0 * z + d0;
            D[d + 1] = a1 * x + b1 * y + c1 * z + d1;
            D[d + 2] = a2 * x + b2 * y + c2 * z + d2;
          }
        }
        for (let i = 0; i < q; i++) I[i0 + i] = v0 + (ix ? ix[i] : i);
        v0 += n;
        i0 += q;
      }
      o.remove(k);
      k.dispose();
    }
    const g = new THREE.BufferGeometry();
    for (const [n, t, D] of A) g.setAttribute(n, new THREE.BufferAttribute(D, t));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(g, k0.material);
    m.castShadow = k0.castShadow;
    m.receiveShadow = k0.receiveShadow;
    m.userData.fondu = true;
    F.add(m);
  }
  for (const o of L)
    if (o.children.length) garde.push(o);
    else scene.remove(o);
  if (F.children.length) {
    scene.add(F);
    garde.push(F);
  }
  return garde;
}
