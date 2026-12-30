// Ciel, vent et poussière : tout est calculé ici, rien n'est téléchargé. Un seul vent, vers +x comme les fumées,
// avec ses rafales et ses accalmies.
import * as THREE from 'three';
import { alea, lisse } from './monde.js';
import { flotte } from './tissus.js';
import {
  R,
  calme,
  etat,
  scene,
  cam,
  composeur,
  finale,
  rendu,
  voute,
  astres,
  jour,
  soleil,
  sol,
  norme,
  mats,
} from './base.js';
const borne = (v, a, b) => Math.min(b, Math.max(a, v)),
  pi = Math.PI,
  T0 = { value: 0 },
  V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  M = new THREE.Matrix4(),
  S = new THREE.Vector3();

/* ---------- Le vent ---------- */
const hz = (i) => {
    const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  },
  onde = (t) => {
    const i = Math.floor(t),
      f = t - i,
      u = f * f * (3 - 2 * f);
    return hz(i) * (1 - u) + hz(i + 1) * u;
  };
export const vent = { force: 0, brut: 0, rafale: 0, k: 1, loin: 0, fixe: null }; // force : 0 (rien) à 1 (grosse rafale) ; k : vitesse des poussières et fumées, 1 en moyenne ; fixe : essais seulement
export const ventA = (t) => {
  const lent = lisse(0.3, 0.72, onde(t / 34)),
    raf = onde(t / 5.3 + 60) * 0.7 + onde(t / 2.1 + 9) * 0.3;
  return borne(0.07 + lent * (0.2 + 0.95 * lisse(0.35, 0.85, raf)), 0, 1);
};
function souffle(dt, t) {
  vent.brut = vent.fixe ?? ventA(t);
  vent.force = vent.brut * (calme ? 0.55 : 1);
  vent.rafale = lisse(0.42, 0.85, vent.force);
  vent.k = 0.35 + vent.force * 1.9;
  vent.loin += dt * (0.8 + 9 * vent.force);
}

/* ---------- Grain : quatre bruits qui se répètent sans couture ---------- */
const grain = (() => {
  const n = 256,
    d = new Uint8Array(n * n * 4),
    r = alea(271),
    tab = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) tab[i] = r();
  const v = (x, y, px, py, g) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      h = y - j,
      a = f * f * f * (f * (f * 6 - 15) + 10),
      b = h * h * h * (h * (h * 6 - 15) + 10),
      q = (k, l) => tab[((((k % px) + px) % px) * 131 + (((l % py) + py) % py) * 517 + g * 7919) & 65535];
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
  };
  const f = (x, y, px, py, g, o) => {
      let s = 0,
        a = 0.5,
        t = 0;
      for (let k = 0; k < o; k++) {
        s += v(x * px, y * py, px, py, g + k) * a;
        t += a;
        a *= 0.52;
        px *= 2;
        py *= 2;
      }
      return s / t;
    },
    net = (x) => borne((x - 0.5) * 1.75 + 0.5, 0, 1);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n,
        k = (j * n + i) * 4;
      d[k] = 255 * net(f(x, y, 4, 4, 1, 5));
      d[k + 1] = 255 * net(f(x, y, 9, 9, 20, 4));
      d[k + 2] = 255 * net(f(x, y, 4, 16, 40, 4));
      d[k + 3] = 255 * net(1 - Math.abs(f(x, y, 3, 5, 60, 5) * 2 - 1) * 1.6);
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
})();

/* ---------- Le mirage du chaman : une oasis et une ville qui n'existent pas, à peine devinées dans l'air chaud ---------- */
// Une seule image floue, peinte ici : palmeraie et tentes d'un côté, dômes et minarets de l'autre. Le ciel la pose
// sur l'horizon : toutes les dunes passent devant
export const mirage = { la: false };
const reve = (() => {
  const l = 1024,
    h = 128,
    c = document.createElement('canvas'),
    r = alea(58);
  c.width = l;
  c.height = h;
  const x = c.getContext('2d'),
    B = h - 2;
  x.filter = 'blur(1.6px)';
  x.fillStyle = x.strokeStyle = '#fff';
  x.lineCap = 'round';
  const palme = (X, H, p) => {
    x.lineWidth = 2.6;
    x.beginPath();
    x.moveTo(X, B);
    const tx = X + p * H * 0.3;
    x.quadraticCurveTo(X + p * H * 0.02, B - H * 0.6, tx, B - H);
    x.stroke();
    for (let k = 0; k < 9; k++) {
      const a = -2.95 + k * 0.345 + (r() - 0.5) * 0.2,
        L = H * (0.36 + r() * 0.12),
        ex = tx + Math.cos(a) * L,
        ey = B - H + Math.sin(a) * L * 0.5 + L * 0.3;
      x.lineWidth = 2.4;
      x.beginPath();
      x.moveTo(tx, B - H);
      x.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, B - H + Math.sin(a) * L * 0.85, ex, ey);
      x.stroke();
    }
  };
  const bosse = (X, L, H) => {
      x.beginPath();
      x.ellipse(X, B, L, H, 0, Math.PI, 0);
      x.fill();
    },
    mur = (X, L, H) => x.fillRect(X - L / 2, B - H, L, H),
    dome = (X, L, H) => {
      mur(X, L, H);
      x.beginPath();
      x.ellipse(X, B - H, L * 0.46, L * 0.5, 0, Math.PI, 0);
      x.fill();
      x.fillRect(X - 0.8, B - H - L * 0.72, 1.6, L * 0.3);
    },
    tour = (X, H) => {
      mur(X, 6, H);
      mur(X, 9, H * 0.74);
      x.beginPath();
      x.moveTo(X - 4.5, B - H);
      x.lineTo(X, B - H - 13);
      x.lineTo(X + 4.5, B - H);
      x.fill();
    };
  for (let i = 0; i < 26; i++) {
    const u = r() + r() + r() - 1.5,
      X = 235 + u * 130;
    bosse(X, 9 + r() * 16, 6 + r() * 12);
  }
  for (let i = 0; i < 19; i++) {
    const u = r() + r() - 1;
    palme(235 + u * 165, (44 + r() * 46) * (1 - Math.abs(u) * 0.45), r() * 2 - 1);
  }
  for (let i = 0; i < 30; i++) {
    const u = r() + r() - 1;
    mur(760 + u * 150, 12 + r() * 20, (14 + r() * 26) * (1 - Math.abs(u) * 0.6));
  }
  for (const [X, L, H] of [
    [742, 46, 40],
    [806, 30, 30],
    [690, 26, 26],
    [860, 20, 18],
  ])
    dome(X, L, H);
  for (const [X, H] of [
    [712, 74],
    [776, 84],
    [838, 58],
  ])
    tour(X, H);
  for (const [X, H] of [
    [628, 40],
    [646, 32],
    [898, 36],
    [915, 27],
  ])
    palme(X, H, r() * 2 - 1);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
})();

/* ---------- La voûte ---------- */
// Les couleurs restent celles de base.js (haut, bas, halo : mêmes objets). À l'horizon et dessous, le ciel vaut
// exactement « bas », la couleur du brouillard : aucune couture possible.
const cielU = {
  ...voute.material.uniforms,
  grain: { value: grain },
  sol: { value: new THREE.Vector3(0, 1, 0) },
  lune: { value: new THREE.Vector3(0, 1, 0) },
  fS: { value: 1 },
  fL: { value: 0 },
  soir: { value: 0 },
  nuit: { value: 0 },
  aube: { value: 0 },
  couv: { value: 0.5 },
  g1: { value: new THREE.Vector2() },
  g2: { value: new THREE.Vector2() },
  tourne: { value: new THREE.Matrix3() },
  fin: { value: 1 },
  reve: { value: reve },
  mir: { value: 0 },
  tm: T0,
};
const NUAGES = `uniform sampler2D grain; uniform vec2 g1,g2; uniform float couv;
  float nuages(vec3 n){ vec2 q=n.xz/(max(n.y,0.)+.2)*vec2(.05,.135); vec2 w=textureLod(grain,q*1.3+g2,0.).rg-.5; q+=w*vec2(.03,.045);
    float a=textureLod(grain,q+g1,0.).a, b=textureLod(grain,q*vec2(3.,2.)+g2*2.+w*.12,0.).g; float f=textureLod(grain,q*vec2(1.,3.)+g1*2.+w*.07,0.).b; return smoothstep(couv,couv+.46,a*.62+b*.2+f*.2)*(.25+.45*b+.5*smoothstep(.25,.8,f))*smoothstep(.035,.17,n.y); }`;
const riche = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: cielU,
  vertexShader:
    'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
  fragmentShader: `varying vec3 d; uniform vec3 haut,bas,halo,sol,lune; uniform float fS,fL,soir,nuit,aube,fin,mir,tm; uniform sampler2D reve; uniform mat3 tourne; ${NUAGES}
    void main(){ vec3 n=normalize(d), c=bas; float y=n.y;
      if(y>0.){ float pied=smoothstep(0.,.075,y), s=max(dot(n,sol),0.), l=max(dot(n,lune),0.); c=mix(bas,haut,pow(min(y*1.15,1.),.55)*pied);
        vec2 az=normalize(n.xz+vec2(1e-5)), as=normalize(sol.xz+vec2(1e-5)); float vers=dot(az,as)*.5+.5, lueur=soir*(1.-smoothstep(.35,1.,nuit));
        c*=mix(vec3(1.),vec3(.6,.79,.98),smoothstep(.02,.6,y)*(1.-soir)*(1.-nuit));
        // aube et crépuscule : braise du côté du soleil, bande rose et mauve à l'opposé
        c+=pied*lueur*(mix(vec3(.95,.34,.08),vec3(.86,.4,.24),aube)*pow(vers,4.)*exp(-y*6.5)*.62+mix(vec3(.3,.11,.12),vec3(.3,.15,.2),aube)*pow(1.-vers,1.5)*exp(-pow((y-.17)/.1,2.))*.55);
        c+=pied*halo*fS*(pow(s,9.)*.26+pow(s,70.)*.24+pow(s,900.)*.5)+pied*vec3(.5,.62,.8)*fL*(pow(l,60.)*.012+pow(l,900.)*.035);
        float cache=0.;
        if(nuit>.3){ vec3 m=tourne*n; float bande=exp(-m.y*m.y*20.)*(.45+.55*smoothstep(-.7,.9,m.x)); if(bande>.01){ vec2 q=vec2(atan(m.z,m.x)*.95493,m.y*.95); float a=textureLod(grain,q,0.).r, b=textureLod(grain,q*vec2(3.,3.)+.37,0.).g;
            float trou=smoothstep(.42,.72,a*.62+b*.38+.16*exp(-m.y*m.y*260.)-.1); c+=mix(vec3(.05,.062,.1),vec3(.098,.082,.078),smoothstep(0.,.9,m.x))*bande*(.35+.95*b)*(1.-.82*trou*exp(-m.y*m.y*30.))*smoothstep(.3,1.,nuit)*smoothstep(.02,.17,y)*(1.-.75*fL*smoothstep(.45,.95,l)); } }      // la clarté de la lune éteint la Voie lactée autour d'elle
        // disques : la poussière les avale avant l'horizon
        c+=halo*vec3(1.5,1.3,1.05)*2.4*fS*smoothstep(.99988,.99993,s)*smoothstep(.012,.07,y);
        if(fL>.01&&l>.999){ vec3 dr=normalize(cross(vec3(0.,1.,0.),lune)), ha=cross(lune,dr); vec2 p=vec2(dot(n,dr),dot(n,ha))/.0195; float r2=dot(p,p); if(r2<1.){ vec3 nm=vec3(p,sqrt(1.-r2)); float cl=smoothstep(-.05,.35,dot(nm,normalize(vec3(-.62,.3,.6)))); 
            float mer=textureLod(grain,p*.13+.31,0.).r*.7+textureLod(grain,p*.4+.6,0.).g*.3; c=mix(c,mix(c*.8,vec3(.56,.55,.5)*(1.12-.62*smoothstep(.38,.72,mer)),max(cl,.03)),fL*smoothstep(1.,.93,r2)); } }
        float k=nuages(n)*fin; if(k>.003){ float o=textureLod(grain,n.xz/(y+.2)*vec2(.05,.135)+g1+as*.02,0.).a, e=clamp(.62-o*.45+k*.2,0.,1.);
          vec3 cj=mix(mix(bas,haut,.4)*.92,vec3(1.28,1.2,1.07),e), cs=mix(mix(haut,vec3(.34,.17,.17),.55),mix(halo,vec3(1.,.42,.22),.35)*1.02,e*(.35+.65*vers)), cn=mix(haut*.8,vec3(.042,.054,.073)+vec3(.028,.033,.039)*pow(l,8.)*fL,e);
          vec3 cc=mix(mix(cj,cs,soir),cn,nuit)+halo*pow(s,14.)*.35*fS; c=mix(c,cc,k*mix(.88,.7,nuit)); }
        // mirage : trois places autour de l'horizon ; chacune vient et s'efface à son heure, et par morceaux
        if(mir>.005&&y<.1){ float az1=atan(n.z,n.x)*.4775+.016, id=floor(az1), x=fract(az1), h=(y-.016)/.062;
          float vu=smoothstep(.35,.75,.5+.5*sin(tm*.045+id*2.1))*smoothstep(.25,.6,textureLod(grain,vec2(az1*1.7+tm*.0011,tm*.0016+id*.3),0.).r);
          if(vu>.01&&abs(x-.5)<.13){ float o=sin(y*900.-tm*2.1+sin(x*60.+tm*.7)*1.6)*.5+(textureLod(grain,vec2(x*3.,y*9.-tm*.03),0.).g-.5)*1.6; vec2 q=vec2(x*4.-1.5+o*.0016,h+o*.012);
            float bordx=smoothstep(0.,.03,q.x)*smoothstep(1.,.97,q.x), s=h>0.?textureLod(reve,vec2(q.x,max(q.y,.02)),0.).a*(1.-.45*h):textureLod(reve,vec2(q.x+o*.003,max(-q.y*3.2,.02)),0.).a*.55*smoothstep(-.26,-.08,h);
            float eau=smoothstep(-.26,-.12,h)*smoothstep(.05,-.03,h)*smoothstep(.0,.16,q.x)*smoothstep(1.,.84,q.x)*(.6+.4*o); s*=bordx*smoothstep(1.2,.8,h);
            c+=mir*vu*(c*eau*vec3(.05,.12,.18)*bordx+(mix(bas,haut,.75)*.62-c)*s*.8); } }
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.004;
    }`,
});
const simple = voute.material;
voute.material = riche;
voute.renderOrder = 1;
astres.visible = false;
scene.remove(astres);

/* ---------- Étoiles ---------- */
const etoiles = (() => {
  const r = alea(77),
    n = 6500,
    p = [],
    q = [],
    c = new THREE.Color(),
    C = [];
  for (let i = 0; i < n; i++) {
    const b = i % 5 < 2,
      y = b ? (r() + r() + r() - 1.5) * 0.42 : r() * 2 - 1,
      a = r() * 6.2832,
      h = Math.sqrt(Math.max(0, 1 - y * y));
    p.push(Math.cos(a) * h, y, Math.sin(a) * h);
    const e = r() ** 9 * (b ? 0.55 : 1);
    q.push(0.17 + e * 0.83 + r() * 0.1, r() * 40);
    const k = r();
    c.setHSL(k < 0.22 ? 0.08 : k < 0.7 ? 0.13 : 0.6, k < 0.22 ? 0.7 : k < 0.7 ? 0.2 : 0.55, 0.82);
    C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2));
  g.setAttribute('c', new THREE.Float32BufferAttribute(C, 3));
  const o = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...cielU, t: T0, px: { value: 1 } },
      vertexShader: `attribute vec2 q; attribute vec3 c; varying vec3 k; uniform mat3 tourne; uniform vec3 lune; uniform float nuit,fL,t,px,fin; ${NUAGES}
      void main(){ vec3 n=position*tourne; float e=q.x, air=1.-smoothstep(.05,.6,n.y); e*=1.+sin(t*(1.6+fract(q.y)*2.6)+q.y)*(.07+.2*air); e*=smoothstep(.02,.17,n.y)*smoothstep(.55,1.,nuit)*(1.-smoothstep(.9994,.9997,dot(n,lune))*fL)*(1.-.45*smoothstep(.9,1.,dot(n,lune))*fL); if(e>.01) e*=1.-.95*min(1.,nuages(n)*1.5*fin);
      k=c*min(e*3.4,1.05); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*n*700.,1.); gl_PointSize=(1.9+2.3*smoothstep(.2,1.,q.x))*px; if(e<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec3 k; void main(){ gl_FragColor=vec4(k*smoothstep(.5,.12,length(gl_PointCoord-.5)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = -3;
  scene.add(o);
  return o;
})();

/* ---------- Étoile filante : une toutes les une à deux minutes ---------- */
const filante = (() => {
  const g = new THREE.PlaneGeometry(1, 1),
    o = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          a: { value: new THREE.Vector3(0, 1, 0) },
          b: { value: new THREE.Vector3(1, 1, 0) },
          f: { value: 0 },
        },
        vertexShader:
          'uniform vec3 a,b; varying vec2 u; void main(){ u=uv; vec3 l=normalize(cross(a,b)); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(mix(a,b,uv.x)*690.+l*position.y*2.6*uv.x),1.); }',
        fragmentShader: `uniform float f; varying vec2 u; void main(){ float a=pow(u.x,2.2)*smoothstep(.5,.0,abs(u.y-.5))*f; gl_FragColor=vec4(vec3(1.1,1.15,1.2)*a,1.);
      #include <colorspace_fragment>
      }`,
      }),
    );
  o.frustumCulled = false;
  o.renderOrder = -2;
  o.userData = { v: 9, prochain: 25, de: new THREE.Vector3(), vers: new THREE.Vector3() };
  scene.add(o);
  return o;
})();
function etoileFilante(dt, force) {
  const u = filante.userData,
    m = filante.material.uniforms;
  if (u.v > 1) {
    m.f.value = 0;
    if (jour.nuit < 0.9) return;
    u.prochain -= dt;
    if (u.prochain > 0 && !force) return;
    u.prochain = 50 + Math.random() * 80;
    u.v = 0;
    const c = cam.getWorldDirection(V),
      a = Math.atan2(c.x, c.z) + (Math.random() - 0.5) * 1.5,
      h = 0.2 + Math.random() * 0.16;
    u.de.set(Math.sin(a), h, Math.cos(a)).normalize();
    const s = Math.random() < 0.5 ? -1 : 1;
    u.vers.set(Math.sin(a + s * 0.32), h - 0.05 - Math.random() * 0.1, Math.cos(a + s * 0.32)).normalize();
  }
  u.v += dt / 0.85;
  const k = Math.min(1, u.v);
  m.b.value.copy(u.de).lerp(u.vers, k).normalize();
  m.a.value
    .copy(u.de)
    .lerp(u.vers, Math.max(0, k - 0.42))
    .normalize();
  m.f.value = Math.sin(k * pi) ** 0.7 * jour.nuit;
}

/* ---------- Corbeaux : très haut, en rond au-dessus de la ville ---------- */
export const NC = 6;
const corbeaux = (() => {
    const L = [
        [0, 0.2],
        [0.12, 0.2],
        [0.3, 0.3],
        [0.52, 0.33],
        [0.74, 0.27],
        [0.98, 0.16],
        [0.8, 0.13],
        [1.0, 0.03],
        [0.79, 0.03],
        [0.96, -0.1],
        [0.74, -0.06],
        [0.84, -0.2],
        [0.62, -0.12],
        [0.4, -0.17],
        [0.2, -0.14],
        [0.09, -0.2],
        [0.1, -0.4],
        [0.17, -0.62],
        [0.08, -0.67],
        [0, -0.7],
      ],
      P = [],
      I = [];
    for (const s of [1, -1]) {
      const f = new THREE.Shape(L.map(([x, z]) => new THREE.Vector2(x, z))),
        g = new THREE.ShapeGeometry(f),
        p = g.attributes.position,
        d = P.length / 3;
      for (let i = 0; i < p.count; i++) P.push(p.getX(i) * s, 0, p.getY(i));
      for (const i of g.index.array) I.push(i + d);
    }
    const b = new THREE.SphereGeometry(1, 10, 8),
      p = b.attributes.position,
      d = P.length / 3;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      P.push(p.getX(i) * 0.095 * (1 - 0.35 * z), p.getY(i) * 0.085, z * 0.42 + 0.1);
    }
    for (const i of b.index.array) I.push(i + d);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.setAttribute(
      'ph',
      new THREE.InstancedBufferAttribute(
        new Float32Array(NC).map((_, i) => i * 2.31),
        1,
      ),
    );
    const m = new THREE.MeshBasicMaterial({ color: '#17130f', side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.t = T0;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float ph; uniform float t;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
    { float a=abs(position.x), bat=smoothstep(.55,.8,sin(t*.37+ph*3.)*.5+.5), an=.16+sin(t*7.5+ph)*.55*bat+sin(t*.9+ph)*.04; float e=max(a-.08,0.); transformed.y+=sin(an)*e+(.1-an*.35)*e*e*bat; transformed.x=sign(position.x)*(min(a,.08)+cos(an)*e); }`,
        );
    };
    const o = new THREE.InstancedMesh(g, m, NC);
    o.frustumCulled = false;
    scene.add(o);
    return o;
  })(),
  OISEAUX = Array.from({ length: NC }, (_, i) => ({
    a: i * 1.9,
    r: 30 + ((i * 13) % 34),
    h: 27 + ((i * 11) % 19),
    s: i === 4 ? -1 : 1,
    p: new THREE.Vector3(),
  })),
  E = new THREE.Euler(0, 0, 0, 'YXZ');
export const corbeauPres = () =>
  OISEAUX.reduce((a, b) => (a.p.distanceTo(cam.position) < b.p.distanceTo(cam.position) ? a : b)).p;
function volent(dt, t) {
  const la = 1 - lisse(0.25, 0.8, jour.nuit);
  corbeaux.visible = la > 0.01;
  if (!corbeaux.visible) return;
  OISEAUX.forEach((o, i) => {
    const r = o.r + Math.sin(t * 0.05 + i * 2) * 5;
    o.a += (o.s * dt * 6.2) / r;
    o.p.set(
      Math.sin(o.a) * r + Math.sin(t * 0.021 + i) * 9,
      o.h + Math.sin(t * 0.11 + i * 1.7) * 4,
      Math.cos(o.a) * r + Math.cos(t * 0.017 + i) * 9,
    );
    E.set(0, o.a + (o.s * pi) / 2, -o.s * 0.38);
    corbeaux.setMatrixAt(
      i,
      M.compose(o.p, Q.setFromEuler(E), S.setScalar((1 + (i % 3) * 0.12) * la * (etat.leger && i > 2 ? 0 : 1))),
    );
  });
  corbeaux.instanceMatrix.needsUpdate = true;
}

/* ---------- Sable au ras du sol : deux nappes qui épousent le terrain ---------- */
const COULS = { value: new THREE.Color() },
  BR = { value: 0 },
  melange = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
const N = 54,
  COTE = 150,
  nappe = (() => {
    const g = new THREE.PlaneGeometry(COTE, COTE, N, N).rotateX(-pi / 2);
    g.setAttribute('abri', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const u = { grain: { value: grain }, c: COULS, f: { value: 0 }, o: { value: new THREE.Vector3() }, br: BR },
      L = [0.16, 0.5].map((h, k) => {
        const m = new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({
            ...melange,
            uniforms: { ...u, h: { value: h }, k: { value: k } },
            vertexShader:
              'attribute float abri; uniform float h; varying float a, z; varying vec2 w; void main(){ a=abri; vec4 v=viewMatrix*vec4(position+vec3(0.,h,0.),1.); w=position.xz; z=length(v.xyz); gl_Position=projectionMatrix*v; }',
            fragmentShader: `uniform sampler2D grain; uniform vec3 c,o; uniform float f,k,br; varying float a, z; varying vec2 w;
      void main(){ float q=a*f*(k>.5?.38:.52)*smoothstep(1.5,7.,z)*exp(-br*br*z*z); if(q<.012) discard; float s=(texture2D(grain,w*.011).r-.5)*.2, r=texture2D(grain,vec2(w.x*.0125-o.y,w.y*.0125+s*.2)).r*.7+texture2D(grain,vec2(w.x*.0375-o.x*1.5+.4,w.y*.05+k*.3)).g*.3;
      q*=smoothstep(.76-f*.4,1.04-f*.36,r); if(q<.008) discard; float v=texture2D(grain,vec2(w.x*.025-o.x+k*.37,w.y*.17+s+k*.21)).b*.72+texture2D(grain,vec2(w.x*.1-o.x*4.,w.y*.46+s*3.)).b*.28, p=q*smoothstep(.36,.95,v); if(p<.004) discard; gl_FragColor=vec4(c,p);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
          }),
        );
        m.frustumCulled = false;
        m.renderOrder = 4;
        scene.add(m);
        return m;
      });
    return { g, L, u, x: 1e9, z: 1e9 };
  })();
function etale(x, z) {
  const p = nappe.g.attributes.position,
    b = nappe.g.attributes.abri;
  nappe.x = x;
  nappe.z = z;
  for (let i = 0; i < p.count; i++) {
    const X = x + ((i % (N + 1)) / N - 0.5) * COTE,
      Z = z + (Math.floor(i / (N + 1)) / N - 0.5) * COTE,
      n = norme(X, Z);
    p.setXYZ(i, X, sol(X, Z), Z);
    b.setX(
      i,
      (1 - lisse(0.62, 1, Math.hypot(X - x, Z - z) / (COTE / 2))) *
        (n < R - 1 ? 0.42 : n < R + 1.5 ? 0 : lisse(R + 1.5, R + 9, n)),
    );
  }
  p.needsUpdate = b.needsUpdate = true;
}

/* ---------- Bouffées soulevées par les rafales, et tourbillon ---------- */
const NV = 18,
  volutes = (() => {
    const g = new THREE.InstancedBufferGeometry(),
      b = new THREE.PlaneGeometry(1, 1);
    g.index = b.index;
    g.setAttribute('position', b.attributes.position);
    const A = new THREE.InstancedBufferAttribute(new Float32Array(NV * 4), 4),
      B = new THREE.InstancedBufferAttribute(new Float32Array(NV * 2), 2);
    g.setAttribute('ou', A);
    g.setAttribute('q', B);
    g.instanceCount = NV;
    const o = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        ...melange,
        uniforms: { grain: { value: grain }, c: COULS, br: BR, t: T0 },
        vertexShader:
          'attribute vec4 ou; attribute vec2 q; varying vec2 u; varying float a, s; uniform float br; void main(){ u=position.xy*2.; s=q.y; vec4 v=viewMatrix*vec4(ou.xyz,1.); float z=length(v.xyz); a=q.x*exp(-br*br*z*z)*smoothstep(3.,12.,z); v.xy+=position.xy*ou.w*vec2(1.7,1.); gl_Position=projectionMatrix*v; }',
        fragmentShader: `uniform sampler2D grain; uniform vec3 c; uniform float t; varying vec2 u; varying float a, s; void main(){ float n=texture2D(grain,u*.17+vec2(s,s*1.7-t*.012)).r*.65+texture2D(grain,u*.3+vec2(s*3.-t*.02,s)).g*.35, p=a*smoothstep(1.,.1,length(u))*smoothstep(.28,.75,n)*smoothstep(-1.,-.35,u.y); if(p<.004) discard; gl_FragColor=vec4(c*(.86+.28*n),p);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
      }),
    );
    o.frustumCulled = false;
    o.renderOrder = 5;
    scene.add(o);
    return {
      o,
      A,
      B,
      L: Array.from({ length: NV }, () => ({ v: 9, x: 0, y: 0, z: 0, t: 1, a: 0, s: 0, d: 1 })),
      i: 0,
      att: 0,
    };
  })();
function bouffee(x, z, taille, a, d) {
  const b = volutes.L[volutes.i++ % NV];
  if (b.v < 1) return;
  Object.assign(b, { v: 0, x, z, y: sol(x, z), t: taille, a, d, s: Math.random() * 7 });
}
const trombe = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 36, 26, true).translate(0, 0.5, 0),
    o = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        ...melange,
        uniforms: { grain: { value: grain }, c: COULS, br: BR, t: T0, f: { value: 0 } },
        vertexShader: `uniform float t; varying vec2 u; varying float a; varying float z; void main(){ u=uv; float h=position.y; float r=.9+2.3*pow(h,1.2)+.22*sin(h*9.-t*2.3); vec3 n=normalize(vec3(position.x,0.,position.z)), p=vec3(position.x*r+sin(h*3.4-t*1.1)*h*1.5+h*h*2.2,h*17.,position.z*r+cos(h*2.7-t*.9)*h*1.3); vec4 v=modelMatrix*vec4(p,1.); vec3 o=normalize(cameraPosition-v.xyz); a=pow(abs(dot(n,normalize(vec3(o.x,0.,o.z)))),2.3); z=length(cameraPosition-v.xyz); gl_Position=projectionMatrix*viewMatrix*v; }`,
        fragmentShader: `uniform sampler2D grain; uniform vec3 c; uniform float t,f,br; varying vec2 u; varying float a, z; void main(){ float n=texture2D(grain,vec2(u.x*2.-t*.55+u.y*1.4,u.y*1.1-t*.16)).r*.6+texture2D(grain,vec2(u.x*3.-t*.9+u.y*2.,u.y*2.2-t*.3)).g*.4, p=f*a*smoothstep(.22,.7,n)*(1.-smoothstep(.3,1.,u.y))*smoothstep(0.,.03,u.y)*.95*exp(-br*br*z*z); if(p<.004) discard; gl_FragColor=vec4(c*(.56+.3*n),p);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
      }),
    );
  o.frustumCulled = false;
  o.renderOrder = 5;
  o.userData = { v: 9, prochain: 40 };
  scene.add(o);
  return o;
})();
function tourbillon(dt, t, cx, cz, force) {
  const u = trombe.userData,
    m = trombe.material.uniforms.f;
  if (u.v > 1) {
    m.value = 0;
    trombe.visible = false;
    if (calme || etat.leger || jour.nuit > 0.4 || cam.position.y > 70) return;
    u.prochain -= dt;
    if (u.prochain > 0 && !force) return;
    u.prochain = 80 + Math.random() * 110;
    const d = cam.getWorldDirection(V),
      a = Math.atan2(d.x, d.z) + (Math.random() - 0.5) * 0.6,
      l = 55 + Math.random() * 45,
      x = cam.position.x + Math.sin(a) * l,
      z = cam.position.z + Math.cos(a) * l;
    if (norme(x, z) < R + 18) return;
    Object.assign(u, { v: 0, x, z });
  }
  u.v += dt / 24;
  u.x += dt * (1 + 2.6 * vent.force);
  u.z += dt * Math.sin(t * 0.4) * 1.3;
  const n = norme(u.x, u.z);
  if (n < R + 16) {
    u.x *= (R + 16) / n;
    u.z *= (R + 16) / n;
  }
  trombe.visible = true;
  trombe.position.set(u.x, sol(u.x, u.z) - 0.1, u.z);
  m.value = lisse(0, 0.15, u.v) * (1 - lisse(0.8, 1, u.v));
  if (Math.random() < dt * 2.5)
    bouffee(u.x + (Math.random() - 0.5) * 2, u.z + (Math.random() - 0.5) * 2, 3, 0.26 * m.value, 0.4);
}
function poussieres(dt, t, cx, cz) {
  const bas = lisse(70, 30, cam.position.y - sol(cx, cz));
  if ((volutes.att -= dt) < 0) {
    volutes.att = 0.22 + Math.random() * 0.3;
    if (bas > 0.05 && vent.force > 0.42 && !(etat.leger && Math.random() < 0.6)) {
      const a = Math.random() * 6.28,
        d = 10 + Math.random() * 55,
        x = cx + Math.cos(a) * d,
        z = cz + Math.sin(a) * d;
      if (norme(x, z) > R + 6 || norme(x, z) < 8)
        bouffee(x, z, 3.5 + Math.random() * 5, vent.rafale * (0.2 + Math.random() * 0.22) * bas, 1);
    }
  }
  volutes.L.forEach((b, i) => {
    if (b.v < 1) {
      b.v += dt / 4.2;
      b.x += dt * (1 + 6 * vent.force) * b.d;
      const e = b.t * (0.55 + b.v * 1.1),
        n = norme(b.x, b.z);
      b.y += (sol(b.x, b.z) - b.y) * Math.min(1, dt * 4);
      if (n > R - 3 && n < R + 4) b.a *= Math.exp(-dt * 4);
      volutes.A.setXYZW(i, b.x, b.y + e * 0.3, b.z, e);
      volutes.B.setXY(i, Math.sin(Math.min(1, b.v) * pi) * b.a, b.s);
    } else volutes.B.setXY(i, 0, 0);
  });
  volutes.A.needsUpdate = volutes.B.needsUpdate = true;
}

/* ---------- Buissons secs et vieux papiers ---------- */
const NB = 7,
  NP = 12,
  roulants = (() => {
    const r = alea(404),
      P = [],
      C = [],
      col = new THREE.Color(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3(),
      u = new THREE.Vector3(),
      w = new THREE.Vector3(),
      n = new THREE.Vector3(),
      hasard = (v) => v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    const brin = (p, e0, e1, l) => {
      for (let k = 0; k + 1 < p.length; k++) {
        u.copy(p[k + 1])
          .sub(p[k])
          .normalize();
        hasard(w).cross(u).normalize();
        for (const q of e0 > 0.015 ? [w, n.copy(w).cross(u)] : [w]) {
          const x = p[k],
            y = p[k + 1],
            f = (k) => e0 + ((e1 - e0) * k) / (p.length - 1),
            g = f(k),
            h = f(k + 1);
          for (const [v, s, e] of [
            [x, -1, g],
            [x, 1, g],
            [y, 1, h],
            [x, -1, g],
            [y, 1, h],
            [y, -1, h],
          ]) {
            P.push(v.x + q.x * s * e, v.y + q.y * s * e, v.z + q.z * s * e);
            col.setHSL(0.085 + r() * 0.025, 0.42 + r() * 0.1, l * (0.7 + 0.5 * v.length()));
            C.push(col.r, col.g, col.b);
          }
        }
      }
    };
    for (let i = 0; i < 92; i++) {
      hasard(a);
      hasard(b);
      b.cross(a).normalize();
      const p = [],
        tour = 0.5 + r() * 1.3,
        ec = 0.5 + r() * 0.5;
      for (let k = 0; k <= 6; k++) {
        const s = k / 6,
          ang = s * tour;
        p.push(
          c
            .copy(a)
            .multiplyScalar(Math.cos(ang))
            .addScaledVector(b, Math.sin(ang))
            .multiplyScalar(Math.min(1, 0.12 + s * 1.7) * ec * (0.92 + r() * 0.16))
            .clone(),
        );
      }
      brin(p, 0.022, 0.007, 0.17);
      for (let k = 2; k < 6; k += 1 + (r() < 0.4)) {
        hasard(c);
        const d = p[k].clone().addScaledVector(c, 0.1 + r() * 0.16);
        if (d.length() < 1.05)
          brin([p[k], p[k].clone().lerp(d, 0.5).addScaledVector(hasard(c), 0.025), d], 0.01, 0.003, 0.21);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    {
      const q = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 3) {
        const l = Math.hypot(P[i], P[i + 1], P[i + 2]) || 1;
        q[i] = P[i] / l;
        q[i + 1] = P[i + 1] / l;
        q[i + 2] = P[i + 2] / l;
      }
      g.setAttribute('normal', new THREE.BufferAttribute(q, 3));
    }
    const bu = new THREE.InstancedMesh(
      g,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
      NB,
    );
    bu.castShadow = bu.receiveShadow = true;
    const pg = new THREE.PlaneGeometry(0.3, 0.42, 5, 6).rotateX(-pi / 2),
      pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i),
        z = pp.getZ(i);
      pp.setY(i, x * x * 1.5 + Math.sin(z * 9 + x * 5) * 0.02 + Math.max(0, z - 0.1) * 0.5);
    }
    pg.computeVertexNormals();
    const cv = document.createElement('canvas');
    cv.width = 96;
    cv.height = 128;
    const x = cv.getContext('2d');
    x.fillStyle = '#c9b88f';
    x.fillRect(0, 0, 96, 128);
    for (let i = 0; i < 260; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? '95,66,34' : '240,226,190'},${r() * 0.16})`;
      x.fillRect(r() * 96, r() * 128, 2 + r() * 14, 1 + r() * 5);
    }
    x.fillStyle = 'rgba(45,32,20,.75)';
    x.fillRect(10, 10, 76, 9);
    x.fillStyle = 'rgba(55,40,26,.5)';
    for (let y = 27; y < 118; y += 5)
      for (const c0 of [10, 52]) if (c0 !== 52 || y < 52 || y > 82) x.fillRect(c0, y, 28 + r() * 6, 2);
    x.fillStyle = 'rgba(70,50,32,.5)';
    x.fillRect(52, 53, 34, 27);
    const ct = new THREE.CanvasTexture(cv);
    ct.colorSpace = THREE.SRGBColorSpace;
    ct.anisotropy = 4;
    const pa = new THREE.InstancedMesh(
      pg,
      new THREE.MeshStandardMaterial({ map: ct, roughness: 0.95, side: THREE.DoubleSide }),
      NP,
    );
    pa.castShadow = true;
    for (const o of [bu, pa]) {
      o.frustumCulled = false;
      scene.add(o);
    }
    return {
      bu,
      pa,
      B: Array.from({ length: NB }, (_, i) => ({
        x: r() * 120,
        z: r() * 120,
        y: 0,
        vy: 0,
        v: 0,
        e: 0.3 + r() * 0.24,
        s: r() * 9,
        q: new THREE.Quaternion(r(), r(), r(), r()).normalize(),
      })),
      P: Array.from({ length: NP }, (_, i) => ({
        x: i < 3 ? -4 + i * 2 : r() * 120,
        z: i < 3 ? 1 + i : r() * 120,
        h: 0,
        v: 0,
        s: r() * 9,
        a: r() * 6,
        t: 0,
        place: i < 3,
      })),
    };
  })(),
  X1 = new THREE.Vector3(1, 0, 0),
  Z1 = new THREE.Vector3(0, 0, 1),
  Q2 = new THREE.Quaternion();
const DEMI = 58,
  enroule = (v, c) => c + ((((v - c + DEMI) % (2 * DEMI)) + 2 * DEMI) % (2 * DEMI)) - DEMI,
  bord = (o, cx, cz) =>
    (1 - lisse(DEMI - 12, DEMI - 1, Math.abs(o.x - cx))) * (1 - lisse(DEMI - 12, DEMI - 1, Math.abs(o.z - cz)));
const contourne = (o) => {
  const n = norme(o.x, o.z),
    l = R + 11;
  if (n < l) {
    const k = l / Math.max(n, 1);
    o.x = o.x * k + (n < 1 ? l : 0);
    o.z *= k;
  }
}; // le rempart, son fossé et ses pieux : ils glissent autour
function roulent(dt, t, cx, cz) {
  const { bu, pa, B, P } = roulants,
    la = cam.position.y - sol(cx, cz) < 60,
    lent = calme ? 0.45 : 1;
  bu.visible = pa.visible = la;
  if (!la) return;
  bu.castShadow = pa.castShadow = !etat.leger;
  B.forEach((o, i) => {
    const but = vent.force > 0.34 ? (vent.force - 0.2) * 7.5 * lent * (0.75 + 0.5 * hz(i)) : 0;
    o.v += (but - o.v) * Math.min(1, dt * (but > o.v ? 0.9 : 0.6));
    const dz = Math.sin(t * 0.5 + o.s) * 0.25 * o.v;
    o.x += o.v * dt;
    o.z += dz * dt;
    o.vy -= 9 * dt;
    o.y += o.vy * dt;
    if (o.y <= 0) {
      o.y = 0;
      o.vy = o.v > 1.6 && Math.random() < 0.5 ? o.v * (0.2 + Math.random() * 0.32) : 0;
    }
    o.x = enroule(o.x, cx);
    o.z = enroule(o.z, cz);
    contourne(o);
    Q2.setFromAxisAngle(Z1, (-o.v * dt) / o.e);
    o.q.premultiply(Q2);
    Q2.setFromAxisAngle(X1, (dz * dt) / o.e);
    o.q.premultiply(Q2);
    const e = o.e * bord(o, cx, cz) * (etat.leger && i > 2 ? 0 : 1);
    bu.setMatrixAt(i, M.compose(V.set(o.x, sol(o.x, o.z) + o.y + e * 0.86, o.z), o.q, S.setScalar(Math.max(e, 1e-4))));
  });
  P.forEach((o, i) => {
    const f = vent.force * lent,
      vole = lisse(0.36, 0.7, f * (0.8 + 0.4 * hz(i + 20)));
    o.v += ((vole ? 1 + f * 6 : 0) * vole - o.v) * Math.min(1, dt * 1.3);
    const h = vole * (0.25 + 1.7 * onde(t * 0.8 + o.s)) * lent;
    o.h += (h - o.h) * Math.min(1, dt * (h > o.h ? 2.4 : 1.2));
    o.t += dt * o.v * 1.5;
    if (o.place) {
      const r = 3 + Math.sin(t * 0.13 + o.s) * 1.2;
      o.a += ((dt * o.v) / r) * 0.7;
      const bx = -3.5 + Math.sin(o.a) * r,
        bz = 1.2 + Math.cos(o.a) * r;
      o.x += (bx - o.x) * Math.min(1, dt * o.v);
      o.z += (bz - o.z) * Math.min(1, dt * o.v);
    } else {
      o.x = enroule(o.x + o.v * dt, cx);
      o.z = enroule(o.z + Math.sin(t * 0.7 + o.s) * o.v * 0.3 * dt, cz);
      contourne(o);
    }
    const l = Math.min(1, o.h * 3);
    E.set(Math.sin(o.t * 1.7) * 1.1 * l, o.s + o.t * 0.35, Math.sin(o.t * 1.3 + 1) * 1.3 * l);
    const e = (o.place ? 1 : bord(o, cx, cz)) * (etat.leger && i > 6 ? 0 : 1);
    pa.setMatrixAt(
      i,
      M.compose(V.set(o.x, sol(o.x, o.z) + 0.03 + o.h, o.z), Q.setFromEuler(E), S.setScalar(Math.max(e, 1e-4))),
    );
  });
  bu.instanceMatrix.needsUpdate = pa.instanceMatrix.needsUpdate = true;
}

/* ---------- Drapeaux, linge et guirlandes : voir tissus.js ---------- */
export { tissus as drapeaux } from './tissus.js';

/* ---------- Air qui tremble : à midi, au loin seulement, là où la profondeur de l'image le dit ---------- */
const prof = new THREE.DepthTexture(4, 4),
  chaud = { value: 0 },
  hor = { value: 0.5 };
{
  const m = finale.material;
  Object.assign(finale.uniforms, { prof: { value: prof }, chaud, hor, tv: T0 });
  const av = 'vec3 c=texture2D(tDiffuse,u).rgb;';
  if (m.fragmentShader.includes(av))
    m.fragmentShader = m.fragmentShader
      .replace(
        'void main(){',
        'uniform sampler2D prof; uniform float chaud,hor,tv; float loin(vec2 p){ return 300./(1500.1-(texture2D(prof,p).r*2.-1.)*1499.9); }\n    void main(){',
      )
      .replace(
        av,
        `vec2 v=u; float bd=chaud*smoothstep(.075,.01,abs(u.y-hor)); if(bd>.01){ float l=smoothstep(75.,230.,loin(u)); if(l>0.){ vec2 o=vec2(sin(u.y*410.-tv*6.+sin(u.x*70.+tv*1.7)*2.2)*.0015,sin(u.y*230.-tv*4.3+sin(u.x*120.-tv*2.3)*1.8)*.0018)*bd*l; if(loin(u+o)>75.) v=u+o; } } vec3 c=texture2D(tDiffuse,v).rgb;`,
      );
}

/* ---------- Chaque image ---------- */
const AXE = new THREE.Vector3(0.25, 0.62, -0.74).normalize(),
  INC = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.02, 0.3, 0.55)),
  MR = new THREE.Matrix4(),
  TEINTE = new THREE.Color(1, 0.9, 0.74);
function leCiel(t) {
  const h = etat.heure % 24,
    u = cielU,
    d = jour.dir,
    soir = Math.max(lisse(16.6, 20, h), 1 - lisse(6, 8.5, h)),
    n = jour.nuit;
  u.soir.value = soir;
  u.nuit.value = n;
  u.aube.value = h < 12 ? 1 : 0;
  // le soleil suit la lumière, puis descend jusqu'à l'horizon quand la nuit prend le relais ; la lune est là où
  // vient la clarté de la nuit
  const l = Math.hypot(d.x, d.z) || 1,
    ht = Math.atan2(d.y, l),
    b = h > 12 ? lisse(17.6, 20.4, h) : 1 - lisse(5.8, 8, h),
    e = (n > 0.5 ? 0.24 : ht) * (1 - b) - 0.03 * b;
  u.sol.value.set((d.x / l) * Math.cos(e), Math.sin(e), (d.z / l) * Math.cos(e));
  u.fS.value = 1 - lisse(0.3, 0.5, n);
  {
    const v = ((h + 6) % 24) / 11.5,
      el = 0.08 + 0.125 * Math.sin(borne(v - 0.1, 0, 1) * pi);
    u.lune.value.set((d.x / l) * Math.cos(el), Math.sin(el), (d.z / l) * Math.cos(el));
  }
  /* même azimut que la clarté, mais assez bas pour la voir : la caméra ne lève jamais les yeux */ u.fL.value = lisse(
    0.55,
    0.95,
    n,
  );
  u.mir.value = mirage.la ? 1 - 0.93 * n : 0;
  u.couv.value = 0.46 + 0.1 * Math.sin(h * 0.9 + 1.3) + 0.05 * Math.sin(t * 0.011);
  const g = t * 0.00105;
  u.g1.value.set(-g % 1, 0.13);
  u.g2.value.set(-(g * 1.25) % 1, 0.57 + ((g * 0.1) % 1));
  u.fin.value = 1;
  MR.makeRotationAxis(AXE, (h / 24) * 2 * pi).multiply(INC);
  u.tourne.value.setFromMatrix4(MR);
  etoiles.visible = n > 0.5;
  etoiles.geometry.setDrawRange(0, etat.leger ? 1800 : 6500);
  etoiles.material.uniforms.px.value = rendu.getPixelRatio();
}
let pasSol = 0;
export function atmosphere(dt, t, vise, abri) {
  // abri : on visite une ruine, le sable et ce qui roule restent dehors
  if (essaiAtmo.eteint) return;
  T0.value = t % 3600;
  souffle(dt, t);
  flotte.value.set((flotte.value.x + dt * (2.5 + 11 * vent.force)) % (20 * pi), borne(0.15 + vent.force * 1.5, 0, 1));
  leCiel(t);
  etoileFilante(dt);
  volent(dt, t);
  const dir = cam.getWorldDirection(V),
    lh = Math.hypot(dir.x, dir.z) || 1,
    av = Math.min(28, cam.position.distanceTo(vise)),
    cx = cam.position.x + (dir.x / lh) * av,
    cz = cam.position.z + (dir.z / lh) * av;
  {
    const c = COULS.value.copy(scene.fog.color).lerp(soleil.color, 0.32);
    c.multiply(TEINTE).multiplyScalar(1.02 - jour.nuit * 0.74);
    BR.value = scene.fog.density;
  }
  {
    const bas = 1 - lisse(28, 55, cam.position.y - sol(cx, cz)),
      f = abri ? 0 : lisse(0.16, 0.9, vent.force) * bas,
      L = nappe.L;
    L[0].visible = f > 0.02;
    L[1].visible = f > 0.15 && !etat.leger && norme(cx, cz) > R - 6;
    nappe.u.f.value = f;
    if (f > 0.02 && Math.hypot(cx - nappe.x, cz - nappe.z) > 16) etale(cx, cz);
    const o = nappe.u.o.value;
    o.set((vent.loin * 0.025) % 2, (vent.loin * 0.0125 * 0.8) % 1, 0);
  }
  tourbillon(dt, t, cx, cz);
  poussieres(dt, t, cx, cz);
  roulent(dt, t, cx, cz);
  volutes.o.visible = !abri;
  if (abri) roulants.bu.visible = roulants.pa.visible = trombe.visible = false;
  const h = etat.heure;
  chaud.value =
    calme || etat.leger ? 0 : lisse(10, 12.2, h) * (1 - lisse(15.2, 17.2, h)) * (1 - lisse(20, 45, cam.position.y));
  {
    const rt = composeur.renderTarget2,
      v = chaud.value > 0 || finale.uniforms.contact.value > 0;
    if (v !== !!rt.depthTexture) {
      rt.dispose();
      rt.depthTexture = v ? prof : null;
    }
  } // la profondeur n'est gardée qu'aux heures chaudes ou pour l'ombrage
  if (chaud.value) {
    V.set(cam.position.x + (dir.x / lh) * 1000, cam.position.y, cam.position.z + (dir.z / lh) * 1000).project(cam);
    hor.value = V.y * 0.5 + 0.5;
  }
}
// Essais et mesures seulement : eteindre(true) remet le ciel d'avant et cache tout le reste, pour comparer les
// temps dans la même page
const eteindre = (v) => {
  essaiAtmo.eteint = v;
  voute.material = v ? simple : riche;
  for (const o of [etoiles, filante, corbeaux, ...nappe.L, volutes.o, trombe, roulants.bu, roulants.pa]) o.visible = !v;
  chaud.value = 0;
  composeur.renderTarget2.dispose();
  composeur.renderTarget2.depthTexture = v ? null : prof;
};
export const essaiAtmo = {
  eteint: false,
  eteindre,
  filante,
  vent,
  ventA,
  volutes,
  trombe,
  roulants,
  nappe,
  etoileFilante: () => {
    filante.userData.v = 9;
    etoileFilante(0, true);
  },
  trombeIci: (x, z) => Object.assign(trombe.userData, { v: 0, x, z }),
  corbeaux: OISEAUX,
  chaud,
  cielU,
};
