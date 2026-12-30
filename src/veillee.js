// La nuit : torches sur le rempart, fenêtres qui vacillent, insectes autour des lampes, yeux dans le noir, et la
// horde qui se masse au loin à l'approche de minuit.
import * as THREE from 'three';
import { alea, lisse } from './monde.js';
import { R, etat, jour, polaire, sol, solVu, scene, soleil, mats, pieces, serie } from './base.js';
import { corps, ZOMBIES, Troupe } from './gens.js';
const temps = { value: 0 },
  nuit = { value: 0 },
  haut = { value: 800 };

/* ---------- Torches : une tous les quatre pans, côté chemin de ronde ---------- */
export const TORCHES = [];
export function torches(murs) {
  if (!pieces.p_torche) return;
  murs.forEach((p, i) => {
    if (i % 4 !== 2) return;
    const s = Math.sin(p[3]),
      c = Math.cos(p[3]),
      x = 2.75,
      z = -0.34;
    TORCHES.push([p[0] + x * c + z * s, p[1], p[2] - x * s + z * c, p[3], 1]);
  });
  serie('p_torche', TORCHES);
}
export const feuxTorches = () =>
  jour.feux < 0.12
    ? []
    : TORCHES.map(([x, y, z]) => [x, y + 4.98, z, 0.15, 0.35 + 0.45 * Math.min(1, Math.round(jour.feux * 4) / 4)]);
export const lumieresTorches = () =>
  TORCHES.map(([x, y, z, ry]) => [x - Math.sin(ry) * 0.5, y + 5.1, z - Math.cos(ry) * 0.5]);

/* ---------- Nappes : le sol éclairé sous chaque lampe, sans vraie lumière. Il éclaircit ce qui est déjà dessiné et laisse la place aux vraies lumières proches ---------- */
const VRAIES = 6,
  vraies = { value: Array.from({ length: VRAIES }, () => new THREE.Vector4(0, -999, 0, 0)) },
  feuN = { value: 0 };
let nappe = null;
const nappeM = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.DstColorFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
  uniforms: { vraies, feu: feuN, t: temps },
  vertexShader: `attribute vec3 foyer; uniform vec4 vraies[${VRAIES}]; uniform float t; varying vec3 v; varying float k; void main(){ k=1.; for(int i=0;i<${VRAIES};i++) if(distance(vraies[i].xyz,foyer)<.3) k=1.-vraies[i].w; k*=.93+.07*sin(t*7.+foyer.x*5.+foyer.z*3.); v=foyer-position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader:
    'uniform float feu; varying vec3 v; varying float k; void main(){ float d=length(v.xz), h=clamp(v.y,1.2,4.); gl_FragColor=vec4(vec3(1.,.52,.2)*feu*k*26.*h/pow(h*h+d*d,1.4)*smoothstep(7.,4.,d),1.); }',
});
export function nappes(L) {
  nappe?.geometry.dispose();
  const N = 10,
    P = [],
    F = [],
    I = [];
  for (const [x, y, z] of L) {
    if (y - solVu(x, z) > 7) continue;
    const b = P.length / 3;
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const X = x + ((i / N) * 2 - 1) * 7,
          Z = z + ((j / N) * 2 - 1) * 7;
        P.push(X, solVu(X, Z) + 0.035, Z);
        F.push(x, y, z);
        if (i < N && j < N) {
          const a = b + j * (N + 1) + i;
          I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
        }
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('foyer', new THREE.Float32BufferAttribute(F, 3));
  g.setIndex(I);
  if (!nappe) {
    nappe = new THREE.Mesh(g, nappeM);
    nappe.frustumCulled = false;
    nappe.renderOrder = -1;
    nappe.raycast = () => {};
    scene.add(nappe);
  } else nappe.geometry = g;
}
export function animeNappes(lampes) {
  if (!nappe) return;
  nappe.visible = jour.feux > 0.02;
  feuN.value = jour.feux;
  lampes.forEach((l, i) =>
    vraies.value[i].set(l.position.x, l.position.y, l.position.z, l.userData.but ? l.userData.k : 0),
  );
}

/* ---------- Fenêtres : chaque foyer a son souffle ---------- */
export function vacille() {
  const m = mats.lueur,
    av = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    av?.(s, r);
    s.uniforms.tv = temps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      { vec4 q=vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vF=(modelMatrix*q).xz; }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vF; uniform float tv;')
      .replace(
        '#include <lights_physical_fragment>',
        `{ float a=dot(floor(vF*4.),vec2(1.37,2.71)); totalEmissiveRadiance*=.86+.09*sin(tv*2.3+a)+.05*sin(tv*7.1+a*3.)+.05*sin(tv*13.7+a*7.); }\n#include <lights_physical_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'lueur-vacille';
}

/* ---------- Insectes autour des lampes, yeux des zombies ---------- */
const PAR = 7,
  MAXI = 90 * PAR,
  gi = new THREE.BufferGeometry(),
  pi3 = new THREE.BufferAttribute(new Float32Array(MAXI * 3), 3);
gi.setAttribute('position', pi3);
gi.setDrawRange(0, 0);
const insectes = new THREE.Points(
  gi,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { t: temps, n: nuit, haut },
    vertexShader: `uniform float t,n,haut; varying float a; float h(float x){ return fract(sin(x*127.1)*43758.5); } void main(){ float i=float(gl_VertexID), s=h(i), q=h(i+.5), v=1.1+s*2.2; vec3 p=position; float r=.16+.5*q; p+=vec3(sin(t*v+s*40.)*r+sin(t*v*2.7+q*9.)*.09,sin(t*v*1.3+q*30.)*r*.6+.1,cos(t*v*.9+s*70.)*r+cos(t*v*3.1+q*5.)*.09); vec4 m=viewMatrix*vec4(p,1.); float d=-m.z; a=n*(1.-smoothstep(16.,34.,d))*(.45+.55*sin(t*(9.+s*8.)+q*20.)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.013/d,1.,4.); }`,
    fragmentShader:
      'varying float a; void main(){ float f=a*smoothstep(.5,.1,length(gl_PointCoord-.5)); if(f<.01) discard; gl_FragColor=vec4(vec3(1.,.72,.36)*f*.8,1.); }',
  }),
);
insectes.frustumCulled = false;
insectes.renderOrder = 4;
let cleI = -1;
function semeInsectes(feux) {
  if (feux.length === cleI) return;
  cleI = feux.length;
  let n = 0;
  for (const [x, y, z] of feux.slice(0, 90)) for (let k = 0; k < PAR; k++) pi3.setXYZ(n++, x, y, z);
  pi3.needsUpdate = true;
  gi.setDrawRange(0, n);
}
/* ---------- Yeux des zombies : posés sur la tête, dans la pose en cours ---------- */
// Pour chaque ligne d'animation d'un corps, la place de ses deux yeux : l'os de la tête appliqué au creux des
// orbites. Calculé une fois par corps
const lit = THREE.DataUtils.fromHalfFloat,
  ECART = 0.033,
  tables = new Map(),
  Y6 = new Float32Array(6);
const oeilY = (c) => c.ancres.tete.p[1] - 0.112;
function tableYeux(c) {
  const av = tables.get(c);
  if (av?.T === c.T) return av.Y;
  const no = c.os.value.image.width / 3,
    b = c.ancres.tete.os,
    y = oeilY(c),
    P = c.t.pos,
    U = c.t.uv,
    E = [],
    lignes = c.T.length / no / 12,
    Y = new Float32Array(lignes * 6);
  for (const s of [1, -1]) {
    let z = 0;
    for (let i = 0; i < P.length; i += 3)
      if (
        Math.hypot(P[i] - s * ECART, P[i + 1] - y) < 0.016 &&
        !(U[(i / 3) * 2] / 65535 > 0.5714 && U[(i / 3) * 2 + 1] / 65535 < 0.25)
      )
        z = Math.max(z, P[i + 2]);
    E.push([s * ECART, y, z || 0.1]);
  }
  for (let l = 0; l < lignes; l++) {
    const o = (l * no + b) * 12;
    for (let r = 0; r < 3; r++) {
      const m = [0, 1, 2, 3].map((k) => lit(c.T[o + r * 4 + k]));
      for (let e = 0; e < 2; e++) Y[l * 6 + e * 3 + r] = m[0] * E[e][0] + m[1] * E[e][1] + m[2] * E[e][2] + m[3];
    }
  }
  tables.set(c, { T: c.T, Y });
  return Y;
}
// Les yeux du corps i de la troupe, tels que la carte graphique va le dessiner : mêmes lignes, mêmes mélanges
export function yeuxPose(T, i, o = Y6) {
  const Y = tableYeux(T.c),
    a = T.a.aA.array,
    b = T.a.aB.array,
    p = i * 4,
    q = i * 3,
    m = a[p + 3],
    k = a[p + 2],
    n = b[q + 2];
  for (let e = 0; e < 6; e++)
    o[e] =
      (Y[a[p] * 6 + e] * (1 - k) + Y[a[p + 1] * 6 + e] * k) * (1 - m) +
      (Y[b[q] * 6 + e] * (1 - n) + Y[b[q + 1] * 6 + e] * n) * m;
  return o;
}
const YEUX = 1600,
  gy = new THREE.BufferGeometry(),
  py = new THREE.BufferAttribute(new Float32Array(YEUX * 3), 3),
  pg = new THREE.BufferAttribute(new Float32Array(YEUX), 1),
  brouille = { value: 0.004 };
for (const a of [py, pg]) a.setUsage(THREE.DynamicDrawUsage);
gy.setAttribute('position', py);
gy.setAttribute('gr', pg);
gy.setDrawRange(0, 0);
const CLIN = 'step(.05,fract(t*(.13+.05*fract(gr*37.))+gr*9.7))',
  BRAISE = 'vec3(1.,.36,.1)'; // un clignement de temps en temps
// De loin, un point par œil ; de près, c'est l'œil du corps lui-même qui rougeoie
const yeux = new THREE.Points(
  gy,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { t: temps, n: nuit, haut, dens: brouille },
    vertexShader: `attribute float gr; uniform float t,n,haut,dens; varying float a; void main(){ vec4 m=viewMatrix*vec4(position,1.); float d=-m.z; m.xyz*=1.-.03/max(d,.1); a=n*smoothstep(8.,15.,d)*(1.-smoothstep(120.,230.,d))*exp(-dens*dens*d*d*1.6)*${CLIN}; gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.034/d,1.5,3.); }`,
    fragmentShader: `varying float a; void main(){ float f=a*smoothstep(.5,.05,length(gl_PointCoord-.5)); if(f<.01) discard; gl_FragColor=vec4(${BRAISE}*f*1.1,1.); }`,
  }),
);
yeux.frustumCulled = false;
yeux.renderOrder = 4;
let nY = 0;
const VY = new THREE.Vector3();
export const debutYeux = () => {
  nY = 0;
};
export function regard(T, i, M, gr) {
  if (nuit.value < 0.05 || nY + 2 > YEUX) return;
  yeuxPose(T, i);
  for (let e = 0; e < 6; e += 3) {
    VY.fromArray(Y6, e).applyMatrix4(M);
    pg.setX(nY, gr);
    py.setXYZ(nY++, VY.x, VY.y, VY.z);
  }
}
export function finYeux() {
  gy.setDrawRange(0, nY);
  py.needsUpdate = pg.needsUpdate = nY > 0;
  yeux.visible = nY > 0;
}
// L'œil du corps : seulement dehors (ni portrait, ni photo, ni ruine) et debout (pas les corps à terre)
const nuitM = { value: 0 };
function allumeYeux() {
  scene.onBeforeRender = () => {
    nuitM.value = nuit.value;
  };
  scene.onAfterRender = () => {
    nuitM.value = 0;
  };
  for (const z of ZOMBIES) {
    const c = corps[z],
      m = c.mat,
      av = m.onBeforeCompile,
      cle = m.customProgramCacheKey();
    m.customProgramCacheKey = () => cle + 'yeux';
    m.onBeforeCompile = (s, r) => {
      av(s, r);
      s.uniforms.nY = nuitM;
      s.uniforms.t = temps;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float t; varying float vY;')
        .replace(
          'vR=position;',
          `vR=position; vY=0.;
      #ifdef USE_INSTANCING
        { float gr=aTeinte.a; vY=smoothstep(.6,.9,instanceMatrix[1].y)*${CLIN}; }
      #endif`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float nY; varying float vY;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
      if(nY*vY>.01&&vAcc.a<.5&&vR.z>0.){ vec2 q=vec2(abs(vR.x)-${ECART},vR.y-oeilY); float r=dot(q,q); totalEmissiveRadiance+=${BRAISE}*nY*vY*(1.5*exp(-r/.00004)+.16*exp(-r/.0004)); }`,
        );
    };
  }
}

/* ---------- La horde : des silhouettes prises sur les vrais zombies, de plus en plus nombreuses jusqu'à minuit ---------- */
const LIGNES = 8,
  NB = 900,
  CL = 72,
  CH = 128,
  RANGS = ZOMBIES.length * 2,
  LQ = 1.16,
  HQ = 2.06;
let foule = null;
// Chaque zombie de face, huit temps d'une même attente. Prise après l'ouverture, un zombie par image : la carte
// graphique prépare chaque modèle sans rien bloquer (3 s de moins à l'ouverture)
export async function photoHorde(rendu) {
  const cible = new THREE.WebGLRenderTarget(CL * LIGNES, CH * RANGS, { samples: 4 });
  cible.texture.generateMipmaps = true;
  cible.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const s = new THREE.Scene(),
    c = new THREE.OrthographicCamera(-0.58, 0.58, 2.0, -0.06, 0.1, 10);
  c.position.set(0, 0, 4);
  s.add(new THREE.HemisphereLight('#fff', '#a08a70', 2.6));
  const d = new THREE.DirectionalLight('#fff', 1.6);
  d.position.set(1, 2, 2);
  s.add(d);
  cible.scissorTest = true;
  const pose = (f) => {
    const av = [rendu.getRenderTarget(), rendu.autoClear, rendu.toneMapping, rendu.getClearAlpha()],
      coul = rendu.getClearColor(new THREE.Color());
    rendu.setClearColor('#4a4036', 0);
    rendu.toneMapping = THREE.NoToneMapping;
    rendu.autoClear = true;
    rendu.setRenderTarget(cible);
    try {
      return f();
    } finally {
      rendu.setRenderTarget(av[0]);
      rendu.autoClear = av[1];
      rendu.toneMapping = av[2];
      rendu.setClearColor(coul, av[3]);
    }
  };
  const po = foule.material.uniforms.po.value,
    pause = (ms) => new Promise((f) => setTimeout(f, ms));
  for (let j = 0; j < RANGS; j++) {
    const T = new Troupe(ZOMBIES[j >> 1]),
      tous = Object.keys(T.c.clips).filter((n) => n.startsWith('repos') && n.endsWith(j % 2 ? '~un' : '~bas')),
      clip = tous[j % tous.length];
    T.tenue(null, 'porte');
    T.teinte(0, new THREE.Color('#d8cbb8'), 0.4);
    T.m.castShadow = T.m.receiveShadow = false;
    s.add(T.m);
    T.anime(0, clip, 0);
    await pose(() => rendu.compileAsync(s, c));
    if (!(j % 2)) await pause(1200); // annoncé prêt avant de l'être vraiment : dessiner tout de suite figerait l'image près d'une demi-seconde
    pose(() => {
      for (let i = 0; i < LIGNES; i++) {
        T.anime(0, clip, i * 0.32);
        const Y = yeuxPose(T, 0);
        for (const [k, v] of [
          [0, Y[0]],
          [1, Y[1] - 0.97],
          [2, Y[3]],
          [3, Y[4] - 0.97],
        ])
          po.image.data[(j * LIGNES + i) * 4 + k] = v;
        cible.viewport.set(i * CL, j * CH, CL, CH);
        cible.scissor.set(i * CL, j * CH, CL, CH);
        rendu.setRenderTarget(cible);
        rendu.render(s, c);
      }
    });
    s.remove(T.m);
    T.m.dispose();
    await pause(30);
  }
  po.needsUpdate = true;
  const u = foule.material.uniforms;
  u.m.value = cible.texture;
  u.vu.value = 0;
}
export function dresseHorde() {
  allumeYeux();
  scene.add(insectes, yeux);
  const r = alea(1312),
    g = new THREE.InstancedBufferGeometry(),
    b = new THREE.PlaneGeometry(LQ, HQ).translate(0, 0.97, 0);
  g.index = b.index;
  g.setAttribute('position', b.attributes.position);
  g.setAttribute('uv', b.attributes.uv);
  const A = new Float32Array(NB * 4),
    B = new Float32Array(NB * 4),
    grappes = Array.from({ length: 44 }, () => [r() * 6.283, r()]);
  for (let i = 0; i < NB; i++) {
    const [a0, q] = grappes[i % 44],
      u = (r() + r() + r()) / 3 - 0.5,
      a = a0 + u * (0.5 + q * 0.3),
      d = R + 40 + q * 26 + r() * r() * 42,
      [x, z] = polaire(d, a);
    A.set([x, sol(x, z) - 0.05, z, 0.93 + r() * 0.16], i * 4);
    B.set([r() * 40, Math.floor(r() * ZOMBIES.length) * 2 + (r() < 0.3 ? 1 : 0), i / NB, 0.6 + r() * 0.5], i * 4);
  }
  g.setAttribute('ou', new THREE.InstancedBufferAttribute(A, 4));
  g.setAttribute('q', new THREE.InstancedBufferAttribute(B, 4));
  g.instanceCount = NB;
  foule = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      alphaTest: 0.3,
      uniforms: {
        t: temps,
        n: nuit,
        m: { value: null },
        part: { value: 0 },
        vu: { value: 0 },
        clair: { value: new THREE.Color() },
        fog: { value: scene.fog.color },
        dens: brouille,
        po: {
          value: new THREE.DataTexture(
            new Float32Array(LIGNES * RANGS * 4),
            LIGNES,
            RANGS,
            THREE.RGBAFormat,
            THREE.FloatType,
          ),
        },
      },
      vertexShader: `attribute vec4 ou,q; uniform float t,part,n; uniform sampler2D po; varying vec2 u,u2,p2; varying vec4 oe; varying float k,d,c,e,ye; void main(){ float f=t*.55+q.x, ph=abs(mod(f,2.)-1.)*${LIGNES - 1}., i=floor(ph); k=ph-i; vec2 v=(uv*vec2(${CL - 2}.,${CH - 2}.)+1.)/vec2(${CL}.,${CH}.); u=vec2((v.x+i)/${LIGNES}.,(v.y+q.y)/${RANGS}.); u2=vec2((v.x+min(i+1.,${LIGNES - 1}.))/${LIGNES}.,u.y);
      // les yeux sont dans l'image même : la silhouette les porte, ils paraissent et s'effacent avec elle
      oe=mix(texelFetch(po,ivec2(int(i),int(q.y)),0),texelFetch(po,ivec2(int(min(i+1.,${LIGNES - 1}.)),int(q.y)),0),k); p2=(position.xy-vec2(0.,.97))*vec2(${(CL - 2) / CL},${(CH - 2) / CH}); float gr=fract(q.x*.731); ye=n*step(.45,fract(q.x*7.31))*${CLIN};
      vec3 w=cameraPosition-ou.xyz; d=length(w); vec2 h=normalize(w.xz); e=smoothstep(q.z,q.z+.05,part*1.05)*smoothstep(18.,32.,d); c=q.w; vec3 p=ou.xyz+vec3(h.y,0.,-h.x)*(position.x*ou.w+sin(t*.6+q.x)*.04*position.y)+vec3(0.,position.y*ou.w,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D m; uniform vec3 clair,fog; uniform float dens,vu; varying vec2 u,u2,p2; varying vec4 oe; varying float k,d,c,e,ye; void main(){ vec4 x=mix(texture2D(m,u),texture2D(m,u2),k); float a=x.a*e*vu, f=1.-exp(-dens*dens*d*d*1.6), y=0.; if(ye>.01){ vec2 g=vec2(length(p2-oe.xy),length(p2-oe.zw)); float r=max(.016,fwidth(p2.y)*.62); g=exp(-g*g/(r*r)); y=max(g.x,g.y)*ye*e*vu*(1.-f)*(1.-smoothstep(120.,230.,d)); }
      if(max(a-.3,y-.06)<0.) discard; float s=smoothstep(.3,.6,a), w=max(s,min(1.,y)); gl_FragColor=vec4((mix(x.rgb/max(x.a,.01)*clair*c,fog,f)*s+${BRAISE}*y*.95)/w,w);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }),
  );
  foule.frustumCulled = false;
  foule.visible = false;
  scene.add(foule);
}
// La part de la horde déjà là : elle vient en fin d'après-midi, elle est au complet à minuit, elle s'en va après
// l'attaque
export const partHorde = (h) => (h > 12 ? lisse(16.5, 23.6, h) ** 1.25 : 1 - lisse(0.05, 1.6, h));
// Le nombre montré suit l'attaque estimée par le jeu ; sans estimation, un petit groupe qui ne dit rien
export const nombreHorde = ([a, b] = [0, 0]) => {
  const z = (a + b) / 2;
  return z ? Math.min(NB, Math.round(30 + 26 * Math.sqrt(z))) : 80;
};
export function animeVeillee(dt, t, { attaque, ville, feux, hauteur }) {
  temps.value = t;
  nuit.value = jour.nuit;
  haut.value = hauteur;
  semeInsectes(feux);
  insectes.visible = jour.nuit > 0.05 && !etat.leger;
  if (!foule) return;
  const u = foule.material.uniforms;
  u.vu.value += ((ville ? 1 : 0) - u.vu.value) * Math.min(1, dt * 2.5);
  const but = ((partHorde(etat.heure) * nombreHorde(attaque)) / NB) * (etat.leger ? 0.5 : 1);
  u.part.value += (but - u.part.value) * Math.min(1, dt * 1.2);
  foule.visible = !!u.m.value && u.part.value > 0.004 && u.vu.value > 0.02;
  brouille.value = scene.fog.density;
  u.clair.value.copy(soleil.color).multiplyScalar(0.3 + 0.24 * soleil.intensity * (1 - jour.nuit * 0.45));
}

/* ---------- Le projecteur de la tour de guet fouille le désert ---------- */
// Au bout du faisceau, l peut dépasser 1 d'un cheveu : sans le max, la puissance d'un nombre négatif donnait un
// anneau de points noirs
const V = new THREE.Vector3(),
  rayon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.075, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { n: nuit },
      vertexShader:
        'varying float l; varying vec3 k,v; void main(){ l=abs(position.z); k=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
      fragmentShader:
        'varying float l; varying vec3 k,v; uniform float n; void main(){ float a=pow(abs(dot(normalize(k),v)),2.)*pow(max(0.,1.-l),1.4)*.3*n; gl_FragColor=vec4(vec3(1.,.86,.6)*a,1.); }',
    }),
  );
const rond = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1, 14, 14).rotateX(-Math.PI / 2),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: { n: nuit },
    vertexShader:
      'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'varying vec2 u; uniform float n; void main(){ float r=length(u), a=pow(1.-smoothstep(.1,1.,r),1.3)*.2*n; if(a<.004) discard; gl_FragColor=vec4(vec3(1.,.8,.5)*a,1.); }',
  }),
);
rayon.frustumCulled = rond.frustumCulled = false;
rayon.renderOrder = rond.renderOrder = 4;
rayon.visible = rond.visible = false;
scene.add(rayon, rond);
// La lampe d'où part le faisceau : un vieux phare sur sa fourche et son pied, au milieu de la plate-forme. Elle
// reste là le jour, éteinte
let lampe = null;
function faitLampe() {
  const P = new THREE.Group(),
    T2 = new THREE.Group(),
    cyl = (a, b, h, m, dans, x = 0, y = 0, z = 0, rx = 0, ouvert = false) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 24, 1, ouvert).rotateX(rx), m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      dans.add(o);
      return o;
    },
    A = Math.PI / 2,
    metal = new THREE.MeshStandardMaterial({
      color: '#4a4a44',
      roughness: 0.55,
      metalness: 0.6,
      side: THREE.DoubleSide,
    }),
    rouille = new THREE.MeshStandardMaterial({ color: '#5c3a26', roughness: 0.9, metalness: 0.2 });
  cyl(0.37, 0.33, 0.42, metal, T2, 0, 0, -0.12, A, true);
  cyl(0.33, 0.2, 0.16, metal, T2, 0, 0, -0.41, -A);
  cyl(0.4, 0.4, 0.05, rouille, T2, 0, 0, 0.08, A, true);
  cyl(0.34, 0.34, 0.04, rouille, T2, 0, 0, -0.3, A, true);
  cyl(0.05, 0.05, 0.1, rouille, T2, 0, 0.36, -0.15);
  const verre = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, 28),
    new THREE.MeshStandardMaterial({ color: '#8a8574', emissive: '#ffd9a0', roughness: 0.2 }),
  );
  verre.position.z = 0.05;
  T2.add(verre);
  for (const x of [-0.12, 0.12]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.68, 0.018), rouille);
    b.position.set(x, 0, 0.1);
    T2.add(b);
  }
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.09), rouille);
    b.position.set(s * 0.43, -0.24, 0);
    b.castShadow = true;
    P.add(b);
    cyl(0.05, 0.05, 0.08, metal, P, s * 0.43, 0, 0).rotation.z = A;
  }
  {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.06, 0.12), rouille);
    b.position.y = -0.52;
    P.add(b);
  }
  const pied = new THREE.Group();
  cyl(0.05, 0.06, PIED - 0.5, metal, pied, 0, -0.5 - (PIED - 0.5) / 2, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094,
      q = cyl(0.025, 0.03, 0.75, rouille, pied, Math.sin(a) * 0.24, -PIED + 0.28, Math.cos(a) * 0.24);
    q.rotation.set(Math.cos(a) * -0.75, 0, Math.sin(a) * 0.75);
  }
  scene.add(P, T2, pied);
  return { P, T2, pied, verre };
}
const PIED = 1.4;
export function projecteur(t, k, ry) {
  // k : [x, y, z] du projecteur, ou rien si la tour n'est pas construite
  if (k) lampe ||= faitLampe();
  if (lampe) {
    lampe.P.visible = lampe.T2.visible = lampe.pied.visible = !!k;
    if (k) {
      lampe.verre.material.emissiveIntensity = jour.nuit > 0.05 ? 1 + jour.nuit * 2.5 : 0;
      for (const q of [lampe.P, lampe.T2, lampe.pied]) q.position.set(...k);
      if (!rayon.visible) {
        lampe.P.rotation.y = ry;
        lampe.T2.rotation.set(0, ry, 0);
      }
    }
  }
  const la = !!k && jour.nuit > 0.05;
  rayon.visible = rond.visible = la;
  if (!la) return;
  const a = ry + 0.85 * Math.sin(t * 0.11) + 0.2 * Math.sin(t * 0.37),
    d = R + 22 + 9 * Math.sin(t * 0.083 + 1),
    [x, z] = polaire(d, a),
    l = Math.hypot(x - k[0], z - k[2]) * 1.02,
    e = 5.6;
  V.set(x, solVu(x, z), z);
  rayon.position.set(...k);
  rayon.lookAt(V);
  rayon.scale.setScalar(l);
  lampe.T2.quaternion.copy(rayon.quaternion);
  lampe.P.rotation.y = Math.atan2(x - k[0], z - k[2]);
  const p = rond.geometry.attributes.position;
  for (let j = 0, i = 0; j < 15; j++)
    for (let q = 0; q < 15; q++, i++) {
      const X = (q / 14 - 0.5) * e * 1.7,
        Z = (j / 14 - 0.5) * e * 1.7;
      p.setXYZ(i, X, solVu(x + X, z + Z) + 0.06, Z);
    }
  p.needsUpdate = true;
  rond.position.set(x, 0, z);
}
