// Clins d'œil cachés aux jeux de Motion Twin : de petits décors dessinés ici, que rien ne signale. Aucun effet sur
// la partie, aucune donnée lue ni gardée ; un clic ne leur arrive que s'il ne vise rien d'autre.
// Modèles : assets/modeles/secrets.glb, lu après l'ouverture de la ville. Tant qu'on est loin, un décor n'est ni
// dessiné ni animé.
import * as THREE from 'three';
import {
  scene,
  cam,
  rendu,
  composeur,
  pieces,
  lire,
  parties,
  pose,
  mats,
  sol,
  solVu,
  jour,
  calme,
  etat,
} from './base.js';
import { vent } from './atmosphere.js';
import { drapeau } from './tissus.js';
import { essaiSons } from './sons.js';
import { REEL } from './partie.js';
import modeles from '../assets/modeles/secrets.glb';

const pi = Math.PI,
  h = (a, b) => a + Math.random() * (b - a),
  borne = (v, a, b) => Math.min(b, Math.max(a, v)),
  lisse = (a, b, x) => {
    x = borne((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  tire = (L) => L[Math.floor(Math.random() * L.length)],
  ecart = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  V = new THREE.Vector3(),
  V2 = new THREE.Vector3(),
  Q = new THREE.Quaternion();

/* ---------- Matière des corps : grain et relief calculés dans la pose de repos ---------- */
const GRAIN = `
  varying vec3 vO; varying float vB; uniform vec4 sG; uniform float sEcaille,sFroid; float sH=0.;
  float bh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float bb(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec3 a=fract(i*.3183099+.1)*17.,b=fract((i+1.)*.3183099+.1)*17.; vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.y,a.y,b.y,b.y),P=X*Y,S=X+Y,A=fract(P*a.z*(S+a.z)),B=fract(P*b.z*(S+b.z)),M=mix(vec4(A.xz,B.xz),vec4(A.yw,B.yw),f.x); vec2 N=mix(M.xz,M.yw,f.y); return mix(N.x,N.y,f.z); }
  void grain(inout vec3 c){ vec3 q=vO*sG.x; float p=1.-smoothstep(.25,.9,length(fwidth(q))),a=bb(q),b=bb(q*.23+7.),m=1.-step(.55,vB);
    if(sEcaille>0.){ vec3 u=q; u.x+=.5*mod(floor(u.z),2.); vec3 f=fract(u)-.5; float e=max(abs(f.x),max(abs(f.y),abs(f.z))); a=mix(a,(1.-smoothstep(.28,.5,e))*(.7+.3*bh(floor(u))),sEcaille); }
    c*=1.+((a-.5)*sG.y*p+(b-.5)*sG.y*.8)*m; c=mix(c,vec3(.20,.52,.95)*(.75+.5*a),sFroid*(.55+.35*b)); sH=a*sG.z*p*m; }
  vec3 bosse(vec3 p,vec3 N,float h){ vec3 x=dFdx(p),y=dFdy(p),A=cross(y,N),B=cross(N,x); float d=dot(x,A); vec3 g=sign(d)*(dFdx(h)*A+dFdy(h)*B); return normalize(abs(d)*N-g); }`;
//                       finesse du grain, contraste, relief (m), rugosité ; écailles
const GENRES = {
  coquille: [210, 0.42, 0.0012, 0.72, 0],
  ecailles: [150, 0.5, 0.0016, 0.62, 0.85],
  platre: [240, 0.3, 0.001, 0.7, 0],
  neige: [95, 0.16, 0.0034, 0.82, 0],
  duvet: [320, 0.4, 0.0008, 0.95, 0],
  paille: [260, 0.62, 0.0022, 0.97, 0],
  fruit: [420, 0.2, 0.0005, 0.42, 0],
  champi: [180, 0.24, 0.001, 0.5, 0],
};
function matiere(genre) {
  const [f, c, r, rug, ec] = GENRES[genre],
    m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rug, side: THREE.DoubleSide }),
    froid = { value: 0 };
  m.userData.froid = froid;
  m.customProgramCacheKey = () => 'secret';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { sG: { value: new THREE.Vector4(f, c, r, 0) }, sEcaille: { value: ec }, sFroid: froid });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float brille; varying vec3 vO; varying float vB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vO=position; vB=brille;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + GRAIN)
      .replace('#include <color_fragment>', '#include <color_fragment>\n grain(diffuseColor.rgb);')
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=mix(roughness,.12,smoothstep(.3,1.,vB)); roughnessFactor=mix(roughnessFactor,.25,sFroid);',
      )
      .replace('#include <normal_fragment_maps>', 'normal=bosse(-vViewPosition,normal,sH);');
  };
  return m;
}
/* ---------- Un corps et ses os. Tourner un os : x penche vers l'avant (+), y vers la gauche, z sur le côté ---------- */
const C = {}; // nom -> { g, os }
class Corps {
  constructor(nom, genre, vers, ech = 1) {
    const { g, os } = C[nom];
    this.os = {};
    this.r = {};
    this.but = {};
    this.a = {};
    const L = os.map(([n, p, x, y, z]) => {
      const b = new THREE.Bone(),
        q = os.find((o) => o[0] === p);
      b.position.set(x - (q ? q[2] : 0), y - (q ? q[3] : 0), z - (q ? q[4] : 0));
      this.os[n] = b;
      this.r[n] = b.position.clone();
      this.a[n] = [0, 0, 0];
      if (q) this.os[p].add(b);
      return b;
    });
    this.m = new THREE.SkinnedMesh(g, matiere(genre));
    os.forEach(([n, p]) => {
      if (!p) this.m.add(this.os[n]);
    });
    this.m.updateMatrixWorld(true);
    this.m.bind(new THREE.Skeleton(L), this.m.matrixWorld);
    this.m.frustumCulled = false;
    this.m.castShadow = this.m.receiveShadow = true;
    this.o = new THREE.Group();
    this.o.add(this.m);
    this.o.scale.setScalar(ech);
    vers.add(this.o);
  }
  vise(p) {
    this.but = p;
  } // pose à rejoindre : { os: [x, y, z] }, le reste revient au repos
  suit(dt, k = 9) {
    const f = 1 - Math.exp(-dt * k);
    for (const n in this.a) {
      const a = this.a[n],
        b = this.but[n] || [0, 0, 0];
      for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * f;
      this.os[n].rotation.set(a[0], a[1], a[2]);
    }
  }
}
// Jambes : au sol, le pied recule exactement comme le corps avance ; en l'air, le genou plie et le ramène
function jambe(u, amp) {
  u -= Math.floor(u);
  if (u < 0.5) return [-Math.asin(amp * (1 - 4 * u)), 0];
  const w = (u - 0.5) * 2;
  return [-Math.asin(amp * -Math.cos(pi * w)), 1.15 * Math.sin(pi * w) * Math.min(1, amp * 2.2)];
}

/* ---------- Poussière, fumée, spores, flocons, étincelles : une seule réserve de points ---------- */
const NP = 220,
  grains = (() => {
    const g = new THREE.BufferGeometry(),
      a = (k) => new THREE.BufferAttribute(new Float32Array(NP * k), k).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', a(3));
    g.setAttribute('teinte', a(4));
    g.setAttribute('taille', a(2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { haut: { value: 800 }, clair: { value: 1 } },
      vertexShader:
        'attribute vec4 teinte; attribute vec2 taille; varying vec4 vT; varying float vG; uniform float haut; void main(){ vT=teinte; vG=taille.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(400.,taille.x*haut*projectionMatrix[1][1]*.5/max(.05,-p.z)); }',
      fragmentShader:
        'varying vec4 vT; varying float vG; uniform float clair; float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 k=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453); return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y); }\nvoid main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q),b=fract(abs(vG)),d=vG<0.?smoothstep(1.,.15,r):smoothstep(1.,.2,r+.55*(n(q*2.3+b*40.)*.65+n(q*5.1+b*90.)*.35)-.2); if(d<.01||vT.a<.004) discard; gl_FragColor=vec4(vT.rgb*(vG<0.?1.:clair*(.82+.3*(1.-gl_PointCoord.y))),vT.a*d);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const o = new THREE.Points(g, m);
    o.visible = false;
    o.renderOrder = 3;
    return o;
  })(),
  L = Array.from({ length: NP }, () => ({ v: 9, d: 1, p: new THREE.Vector3(), s: new THREE.Vector3() }));
let suiv = 0,
  vifs = 0;
// t0, t1 : tailles ; g : pesanteur (négative : monte) ; f : freinage ; lum : éclaire par lui-même
const SABLE = [0.5, 0.39, 0.24],
  NEIGE = [0.78, 0.86, 0.94],
  SPORE = [1.5, 0.55, 1.25];
function grain(p, s, { c = SABLE, a = 0.5, d = 1.2, t0 = 0.05, t1 = 0.25, g = 0, f = 1.5, lum = false }) {
  const q = L[(suiv = (suiv + 1) % NP)];
  q.p.copy(p);
  q.s.set(...s);
  Object.assign(q, { c, a, d: d * h(0.75, 1.25), t0, t1, g, f, lum, v: 0, b: Math.random() * 0.98 + 0.01 });
  vifs = 1;
}
function bouffee(p, n, e, o = {}) {
  if (calme) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const a = h(0, 2 * pi),
      r = Math.sqrt(Math.random()) * e;
    grain(
      V2.set(p.x + Math.cos(a) * r, p.y + h(0, e * 0.3), p.z + Math.sin(a) * r),
      [Math.cos(a) * e * (o.vif || 1.6), h(0.2, 1) * e * (o.haut || 1.5), Math.sin(a) * e * (o.vif || 1.6)],
      { t0: e * 0.25, t1: e * 1.1, a: 0.42, ...o },
    );
  }
}
function animeGrains(dt) {
  if (!vifs) {
    grains.visible = false;
    return;
  }
  vifs = 0;
  const P = grains.geometry.attributes,
    w = vent.force * 1.1;
  L.forEach((q, i) => {
    if (q.v >= q.d) {
      P.teinte.array[i * 4 + 3] = 0;
      P.taille.array[i * 2] = 0;
      return;
    }
    vifs = 1;
    q.v += dt;
    const k = Math.min(1, q.v / q.d),
      fr = Math.exp(-dt * q.f);
    q.s.multiplyScalar(fr);
    q.s.y -= q.g * dt;
    if (q.g <= 0) q.s.x += w * dt * (q.lum ? 0.2 : 0.6);
    q.p.addScaledVector(q.s, dt);
    P.position.setXYZ(i, q.p.x, q.p.y, q.p.z);
    P.teinte.setXYZW(i, ...q.c, q.a * Math.min(1, k * 9) * (1 - k) ** 1.2);
    P.taille.setXY(i, q.t0 + (q.t1 - q.t0) * Math.sqrt(k), q.lum ? -q.b : q.b);
  });
  for (const k in P) P[k].needsUpdate = true;
  grains.visible = true;
  const u = grains.material.uniforms;
  u.haut.value = rendu.getDrawingBufferSize(TAILLE).y;
  u.clair.value = 1 - 0.86 * jour.nuit;
}
const TAILLE = new THREE.Vector2();

/* ---------- Petits sons : seulement si le joueur a allumé les sons ---------- */
let bruitB = null;
function son(p, genre, vol = 1, dans = 0) {
  if (!essaiSons.etat()?.marche || !p) return;
  const G = essaiSons.G(),
    x = G.x,
    d = V2.copy(p).distanceTo(cam.position),
    k = vol * borne(1.5 / (1 + d * 0.16), 0, 1) * 0.5;
  if (k < 0.02) return;
  const t = x.currentTime + 0.01 + dans,
    pan = x.createStereoPanner();
  pan.pan.value = borne(V2.copy(p).project(cam).x, -1, 1) * 0.7;
  pan.connect(G.frein);
  const env = (a, l, v) => {
    const g = x.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * k, t + a);
    g.gain.exponentialRampToValueAtTime(0.0004, t + l);
    g.connect(pan);
    return g;
  };
  const ton = (type, f0, f1, l, v, a = 0.008, q = 0) => {
    const o = x.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t + q);
    o.frequency.exponentialRampToValueAtTime(f1, t + q + l * 0.8);
    o.connect(env(a, q + l, v));
    o.start(t + q);
    o.stop(t + q + l + 0.05);
  };
  const souffle = (type, f0, f1, l, v, Qf = 1, a = 0.004) => {
    bruitB ||= (() => {
      const b = x.createBuffer(1, x.sampleRate, x.sampleRate),
        D = b.getChannelData(0);
      for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1;
      return b;
    })();
    const s = x.createBufferSource(),
      f = x.createBiquadFilter();
    s.buffer = bruitB;
    s.loop = true;
    f.type = type;
    f.Q.value = Qf;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + l);
    s.connect(f).connect(env(a, l, v));
    s.start(t, Math.random() * 0.5);
    s.stop(t + l + 0.05);
  };
  ({
    craque: () => {
      souffle('bandpass', 2600, 900, 0.07, 1.3, 1.5);
      souffle('highpass', 3800, 2500, 0.16, 0.35);
      ton('triangle', 420, 160, 0.07, 0.5);
    },
    eclat: () => {
      souffle('bandpass', 1900, 500, 0.3, 1.4, 0.8);
      ton('triangle', 300, 90, 0.16, 0.7);
    },
    cri: () => {
      const f = h(560, 700);
      ton('sawtooth', f, f * 1.9, 0.13, 0.28, 0.02);
      ton('sawtooth', f * 1.7, f * 0.9, 0.24, 0.3, 0.1, 0.1);
    },
    pas: () => souffle('lowpass', 700, 260, 0.07, 0.5),
    choc: () => {
      ton('sine', h(150, 200), 62, 0.13, 1);
      souffle('bandpass', h(900, 1500), 400, 0.07, 0.9);
    },
    tinte: () => {
      ton('triangle', h(1500, 1900), 1300, 0.32, 0.3);
      ton('sine', h(3100, 3600), 3000, 0.22, 0.16);
    },
    fouette: () => souffle('bandpass', 700, 2200, 0.14, 0.4, 1.4, 0.05),
    tombe: () => {
      ton('sine', 105, 44, 0.26, 1.1);
      souffle('lowpass', 900, 200, 0.3, 0.8);
    },
    hourra: () => {
      ton('sawtooth', 210, 330, 0.22, 0.24, 0.04);
      ton('sawtooth', 330, 280, 0.4, 0.24, 0.24, 0.2);
    },
    boum: () => {
      ton('sine', 170, 40, 0.4, 1.3);
      souffle('lowpass', 2400, 180, 0.5, 1.1);
    },
    gel: () => {
      for (let i = 0; i < 7; i++) ton('sine', h(2200, 5200), h(2000, 4800), 0.35, 0.11, 0.004, i * 0.055);
      souffle('highpass', 5200, 3000, 0.7, 0.2, 0.7, 0.1);
    },
    siffle: () => souffle('highpass', 3400, 5200, 0.55, 0.42, 0.8, 0.12),
    gobe: () => ton('sine', 190, 520, 0.11, 0.8, 0.02),
    aie: () => {
      ton('square', 720, 260, 0.2, 0.2);
    },
    piou: () => {
      const f = h(2300, 2900);
      ton('sine', f, f * 1.35, 0.06, 0.42, 0.01);
      ton('sine', f * 1.35, f * 0.85, 0.09, 0.36, 0.05, 0.05);
    },
    blop: () => {
      ton('sine', h(120, 160), h(300, 380), 0.16, 0.8, 0.03);
      souffle('lowpass', 500, 1200, 0.12, 0.4, 3);
    },
    passe: () => {
      ton('sawtooth', 62, 48, 5, 0.3, 1.6);
      souffle('lowpass', 420, 240, 5, 0.6, 0.8, 1.8);
    },
    chute: () => ton('sine', 1500, 260, 2.6, 0.22, 0.3),
    porte: () => {
      souffle('bandpass', 1400, 600, 0.5, 0.5, 2, 0.05);
      ton('sawtooth', 90, 130, 0.4, 0.25, 0.1);
    },
    spores: () => souffle('lowpass', 1500, 380, 0.55, 0.7, 0.8, 0.03),
  })[genre]?.();
}

/* ---------- Un décor caché : son groupe, ses points sensibles, sa distance de vue ---------- */
const DECORS = [];
let pret = false;
class Decor {
  constructor(nom, x, z, ry, loin = 26) {
    this.nom = nom;
    this.g = new THREE.Group();
    this.y0 = solVu(x, z);
    this.g.position.set(x, this.y0, z);
    this.g.rotation.y = ry;
    this.g.updateMatrixWorld(true);
    this.loin = loin;
    this.s = [];
    this.t = 0;
    this.e = 'attend';
    this.n = 0;
    scene.add(this.g);
    DECORS.push(this);
  }
  monde(x, y, z, v = new THREE.Vector3()) {
    return this.g.localToWorld(v.set(x, y, z));
  }
  sol(x, z) {
    const s = Math.sin(this.g.rotation.y),
      c = Math.cos(this.g.rotation.y);
    return solVu(this.g.position.x + x * c + z * s, this.g.position.z - x * s + z * c) - this.y0;
  } // le relief, dans le repère du décor
  met(nom, x, z, ry = 0, ech = 1) {
    // une pièce fixe, qui suit le relief
    const o = pose('s_' + nom);
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    o.scale.setScalar(ech);
    const s = Math.sin(ry),
      c = Math.cos(ry);
    for (const m of o.children) {
      m.geometry = m.geometry.clone();
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i) * ech,
          b = p.getZ(i) * ech;
        p.setY(i, p.getY(i) + this.sol(x + a * c + b * s, z - a * s + b * c) / ech);
      }
      m.geometry.computeBoundingSphere();
      m.receiveShadow = true;
    }
    this.g.add(o);
    o.updateWorldMatrix(true, true);
    for (const m of o.children)
      if (m.material === mats.dune) {
        const g = m.geometry.applyMatrix4(m.matrixWorld),
          p = g.attributes.position,
          U = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) {
          U[i * 2] = p.getX(i) / 5;
          U[i * 2 + 1] = p.getZ(i) / 5;
        }
        g.setAttribute('boue', new THREE.BufferAttribute(new Float32Array(p.count), 1));
        g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        g.deleteAttribute('color');
        g.computeBoundingSphere();
        m.matrix.copy(m.matrixWorld).invert();
        m.matrixAutoUpdate = false;
      }
    return o; // le sable remué est peint comme le sol, qui se lit en mètres de la ville
  }
  passe(e) {
    this.e = e;
    this.t = 0;
  }
}
const lointain = (d, m) => d.g.position.distanceTo(cam.position) > m; // on ne remet rien en place sous les yeux du joueur

/* ---------- 1. L'œuf tacheté, dans le désert (DinoRPG) ---------- */
const nidH = (r, c = 0.45) => {
  const v = Math.min(1, r);
  return 0.26 * (1 - v * v) ** 1.1 * (1 - c * Math.exp(-((v / 0.45) ** 2)));
};
function oeuf() {
  const D = new Decor('oeuf', 54, -53, 1.99, 60),
    oeuf = new Corps('oeuf', 'coquille', D.g),
    dino = new Corps('dino', 'ecailles', D.g),
    noms = Object.keys(oeuf.os).filter((n) => n !== 'base');
  D.met('nid', 0, 0);
  oeuf.o.position.set(0, 0.06, 0);
  oeuf.o.rotation.set(0.1, 0.4, 0.13);
  dino.o.visible = false;
  let secousse = 0,
    bosse = 14,
    ouvre = 0,
    vu = {},
    chemin = 0,
    cap = 0,
    rate = 0;
  for (const n of noms) {
    const b = oeuf.os[n],
      r = oeuf.r[n];
    vu[n] = {
      d: r
        .clone()
        .sub(V.set(0, 0.36, 0))
        .normalize(),
      k: h(0.5, 1.3),
      v: new THREE.Vector3(),
      w: new THREE.Vector3(),
      libre: false,
    };
    b.rotation.order = 'YXZ';
  }
  const ferme = () => {
    D.n = 0;
    ouvre = 0;
    for (const n of noms) {
      vu[n].libre = false;
      oeuf.os[n].position.copy(oeuf.r[n]);
      oeuf.os[n].rotation.set(0, 0, 0);
    }
    dino.o.visible = false;
    dino.o.position.set(0, 0.14, 0);
    dino.o.rotation.set(0, 0.3, 0);
    D.passe('attend');
    D.s = [[0, 0.5, 0, 0.48]];
  };
  ferme();
  const lache = (n, f) => {
    const q = vu[n];
    if (q.libre) return;
    q.libre = true;
    q.pose = 0;
    q.plat = Math.random() < 0.5 ? 1 : -1;
    q.v.set(q.d.x * h(0.8, 1.7) * f, h(1.2, 2.4) * f, q.d.z * h(0.8, 1.7) * f);
    q.w.set(h(-7, 7), h(-4, 4), h(-7, 7));
  };
  D.touche = () => {
    if (D.e !== 'attend') return;
    D.n++;
    secousse = 1;
    const p = D.monde(0, 0.55, 0);
    son(p, D.n > 3 ? 'eclat' : 'craque');
    bouffee(p, 5 + D.n * 2, 0.2, { c: [0.7, 0.62, 0.44], a: 0.3, d: 0.7 });
    if (D.n === 2) lache('e2', 0.7);
    if (D.n === 3) {
      lache('e4', 0.8);
      son(p, 'cri', 0.4, 0.35);
    }
    if (D.n > 3) {
      noms.forEach((n) => lache(n, 1));
      dino.o.visible = true;
      D.passe('sort');
      D.s = [];
      son(p, 'cri', 1, 0.5);
      bouffee(p, 10, 0.35, { c: [0.7, 0.62, 0.44], a: 0.35 });
    }
  };
  D.maj = (dt, t, d) => {
    if (D.e === 'attend' && !D.n && (bosse -= dt) < 0) {
      bosse = h(9, 22);
      if (d < 22) secousse = 0.45;
    } // il bouge parfois tout seul
    secousse *= Math.exp(-dt * 2.6);
    const a = secousse * Math.sin(t * 27) * 0.1;
    oeuf.o.rotation.set(0.1 + a, 0.4, 0.13 + a * 0.7);
    ouvre += (([0, 0.009, 0.02, 0.038][D.n] ?? 0.038) - ouvre) * Math.min(1, dt * 16);
    for (const n of noms) {
      const q = vu[n],
        b = oeuf.os[n];
      if (!q.libre) {
        b.position.copy(oeuf.r[n]).addScaledVector(q.d, ouvre * q.k);
        b.rotation.set(q.d.z * ouvre * q.k * 1.4, 0, -q.d.x * ouvre * q.k * 1.4);
      } else if (q.v.lengthSq() > 0) {
        q.v.y -= 9 * dt;
        b.position.addScaledVector(q.v, dt);
        b.rotation.x += q.w.x * dt;
        b.rotation.y += q.w.y * dt;
        b.rotation.z += q.w.z * dt;
        const w = D.g.worldToLocal(oeuf.o.localToWorld(V.copy(b.position))),
          s = D.sol(w.x, w.z) + nidH(Math.hypot(w.x, w.z) / 0.95) + 0.035 - w.y;
        if (s > 0) {
          b.position.y += s;
          if (Math.abs(q.v.y) > 1) {
            q.v.set(q.v.x * 0.45, -q.v.y * 0.28, q.v.z * 0.45);
            q.w.multiplyScalar(0.5);
          } else {
            q.v.set(0, 0, 0);
            q.pose = 1.2;
          }
        }
      } else if (q.pose > 0) {
        q.pose -= dt;
        b.quaternion.slerp(
          Q.setFromUnitVectors(q.d, V.set(q.d.x * 0.15, q.plat, q.d.z * 0.15).normalize()),
          Math.min(1, dt * 9),
        );
      }
    }
    if (dino.o.visible) petit(dt, t, d);
    if (D.e === 'parti' && D.t > 60 && lointain(D, 45)) ferme();
  };
  const petit = (dt, t) => {
    const T = D.t,
      P = dino.o.position;
    let pas = 0,
      v = 0;
    const pose = {};
    if (D.e === 'sort') {
      // il s'ébroue, regarde autour, puis saute de la coquille
      const s = T < 0.5 ? 0.8 + 0.2 * lisse(0, 0.5, T) : 1;
      dino.o.scale.setScalar(s);
      P.y = 0.1 + 0.06 * lisse(0, 0.5, T);
      const f = T < 1.1 ? Math.sin(t * 34) * 0.16 * lisse(1.1, 0.4, T) : 0;
      pose.bassin = [-0.05, f, f * 0.5];
      pose.tete = [T < 1.2 ? 0.3 : -0.1, T > 1.2 ? 1.0 * Math.sin((T - 1.2) * 2.5) : f * 2, 0.18 * Math.sin(T * 3)];
      pose.cou = [0, T > 1.2 ? 0.4 * Math.sin((T - 1.2) * 2.5) : 0, 0];
      pose.machoire = [(T > 0.45 && T < 0.95) || (T > 2.2 && T < 2.7) ? 0.45 : 0, 0, 0];
      pose.brasg = pose.brasd = [-0.5, 0, 0];
      for (const k of ['q1', 'q2', 'q3']) pose[k] = [0.05, 0.25 * Math.sin(t * 5 - k[1] * 0.7), 0];
      if (T > 3.1) {
        const k = Math.min(1, (T - 3.1) / 0.5);
        P.y = 0.16 + (nidH(0.95) - 0.13) * k + 0.42 * Math.sin(pi * k);
        P.z = 0.95 * k * Math.cos(0.3);
        P.x = 0.95 * k * Math.sin(0.3);
        pose.cuisseg = pose.cuissed = [-0.7 + 1.1 * Math.sin(pi * k), 0, 0];
        pose.tibiag = pose.tibiad = [1 * Math.sin(pi * k), 0, 0];
        if (k === 1) {
          D.passe('fuit');
          chemin = 0;
          cap = 0.3;
          bouffee(D.monde(P.x, P.y, P.z), 6, 0.16);
          son(D.monde(0, 0.2, 1), 'pas');
        }
      } else if (T > 2.75) {
        pose.bassin = [0.25, 0, 0];
        pose.cuisseg = pose.cuissed = [-0.5, 0, 0];
        pose.tibiag = pose.tibiad = [0.8, 0, 0];
      }
    } else if (D.e === 'fuit') {
      // course en zigzag vers les dunes, puis il s'enfouit
      const fin = chemin > 27;
      v = fin ? 0 : 2.3 * lisse(0, 0.6, T);
      if (T > 2.2 && T < 3.4) v = 0;
      chemin += v * dt;
      cap = 0.15 + 0.55 * Math.sin(chemin * 0.32) + 0.2 * Math.sin(chemin * 0.9);
      P.x += Math.sin(cap) * v * dt;
      P.z += Math.cos(cap) * v * dt;
      P.y = D.sol(P.x, P.z) + Math.max(0, nidH(Math.hypot(P.x, P.z) / 0.95) - 0.02);
      dino.o.rotation.y = cap;
      pas = chemin / 0.43;
      if (v > 0.1) {
        const A = 0.6,
          [g1, g2] = jambe(pas, A),
          [d1, d2] = jambe(pas + 0.5, A),
          bond = Math.abs(Math.sin(pas * 2 * pi));
        pose.cuisseg = [g1, 0, 0];
        pose.tibiag = [g2, 0, 0];
        pose.piedg = [-g1 - g2 * 0.4, 0, 0];
        pose.cuissed = [d1, 0, 0];
        pose.tibiad = [d2, 0, 0];
        pose.piedd = [-d1 - d2 * 0.4, 0, 0];
        P.y += bond * 0.022;
        const r = Math.sin(pas * 2 * pi);
        pose.bassin = [0.16, 0.1 * r, 0.05 * r];
        pose.torse = [0, -0.14 * r, 0];
        pose.tete = [-0.12, 0.05 * r, 0];
        pose.brasg = [-0.6 + 0.3 * r, 0, 0];
        pose.brasd = [-0.6 - 0.3 * r, 0, 0];
        pose.q1 = [-0.1, -0.22 * r, 0];
        pose.q2 = [-0.05, -0.26 * r, 0];
        pose.q3 = [0, -0.3 * r, 0];
        const m = Math.floor(pas * 2);
        if (m !== rate) {
          rate = m;
          const w = D.monde(P.x, D.sol(P.x, P.z) + 0.02, P.z);
          bouffee(w, 1, 0.09, { d: 0.7, a: 0.3 });
          son(w, 'pas', 0.5);
        }
      } else if (!fin) {
        pose.bassin = [-0.12, 0, 0];
        pose.cou = [0, 1.0, 0];
        pose.torse = [0, 0.5, 0];
        pose.tete = [0, 1.1, 0];
        pose.machoire = [T > 2.7 && T < 3.1 ? 0.5 : 0, 0, 0];
        if (!D.crie && T > 2.7) {
          D.crie = true;
          son(D.monde(P.x, 0.3, P.z), 'cri', 0.8);
        }
      } // un dernier regard en arrière
      else {
        D.creuse = (D.creuse || 0) + dt;
        const k = D.creuse / 1.5;
        P.y -= 0.5 * lisse(0.15, 1, k);
        pose.bassin = [0.75 * Math.min(1, k * 3), 0.2 * Math.sin(t * 22), 0];
        pose.brasg = [-1 + Math.sin(t * 30) * 0.8, 0, 0];
        pose.brasd = [-1 - Math.sin(t * 30) * 0.8, 0, 0];
        if (Math.random() < dt * 26) bouffee(D.monde(P.x, D.sol(P.x, P.z) + 0.03, P.z), 1, 0.22, { haut: 3 });
        if (k > 1) {
          dino.o.visible = false;
          D.creuse = 0;
          D.crie = false;
          D.passe('parti');
        }
      }
    }
    dino.vise(pose);
    dino.suit(dt, D.e === 'fuit' && v > 0.1 ? 40 : 14);
  };
  D.essai = { dino, oeuf };
}

/* ---------- 2. Les deux brutes, dans leur arène (La Brute) ---------- */
function arene() {
  const D = new Decor('arene', -37.5, -27, pi / 2),
    EC = 0.92;
  D.met('arene', 0, 0);
  D.s = [[0, 0.15, 0, 0.62]];
  let jeu = null;
  const B = [-1, 1].map((s, i) => {
    const c = new Corps(i ? 'brute2' : 'brute1', 'platre', D.g, EC),
      b = { c, s, i, x: s * 0.34, z: 0, cap: (s * -pi) / 2, armes: {}, pas: 0, recul: 0, haut: 0, chute: 0 };
    for (const [n, m] of [
      ['massue', 'maind'],
      ['sabre', 'maind'],
      ['rondache', 'avantg'],
    ]) {
      const o = pose('s_' + n);
      o.visible = false;
      if (n === 'rondache') {
        o.position.set(-0.028, -0.02, 0.004);
        o.rotation.y = -pi / 2;
      } else {
        o.position.set(0, -0.012, 0.004);
        o.rotation.x = pi / 2;
      }
      c.os[m].add(o);
      b.armes[n] = o;
    }
    return b;
  });
  const arme = (b) => {
    const k = Math.random();
    b.arme = k < 0.4 ? 'massue' : k < 0.8 ? 'sabre' : null;
    b.bouclier = Math.random() < 0.4;
    for (const n in b.armes) b.armes[n].visible = n === b.arme || (n === 'rondache' && b.bouclier);
  };
  B.forEach(arme);
  const GARDE = (b, t) => ({
      torse: [0.1, b.i ? 0.15 : -0.1, 0.03 * Math.sin(t * 5 + b.i)],
      brasd: [-0.75, 0, 0.12],
      avantd: [-1.1 + 0.06 * Math.sin(t * 6 + b.i * 2), 0, 0],
      brasg: [-0.85, 0, -0.1],
      avantg: [-1.2, 0, 0],
      cuisseg: [-0.28, 0, 0],
      tibiag: [0.34, 0, 0],
      cuissed: [0.14, 0, 0],
      tibiad: [0.24, 0, 0],
      tete: [-0.05, 0, 0],
    }),
    REPOS = (b, t) => ({
      torse: [0.02 + 0.015 * Math.sin(t * 1.7 + b.i), 0, 0],
      tete: [0.04, 0.12 * Math.sin(t * 0.6 + b.i * 2), 0],
      brasd: [-0.12, 0, 0.05],
      avantd: [-0.35, 0, 0],
      brasg: [-0.06, 0, -0.05],
      avantg: [-0.25, 0, 0],
    });
  D.touche = () => {
    if (D.e !== 'attend') return;
    B.forEach((b) => {
      arme(b);
      b.vie = Math.round(h(1.6, 4.4));
      b.chute = 0;
    });
    jeu = { tour: Math.random() < 0.5 ? 0 : 1, t: 0, a: null };
    D.passe('approche');
    son(D.monde(0, 0.2, 0), 'tinte');
  };
  const marche = (b, x, v, dt, p) => {
    const e = x - b.x,
      k = Math.min(Math.abs(e), v * dt) * Math.sign(e);
    b.x += k;
    if (Math.abs(e) < 0.004) return false;
    const av = Math.sign(e) === -b.s ? 1 : -1;
    b.pas += (Math.abs(k) * av) / (0.12 * EC * 2.6);
    const A = 0.62,
      [g1, g2] = jambe(b.pas, A),
      [d1, d2] = jambe(b.pas + 0.5, A),
      r = Math.sin(b.pas * 2 * pi);
    Object.assign(p, {
      cuisseg: [g1, 0, 0],
      tibiag: [g2, 0, 0],
      piedg: [-g1 - g2, 0, 0],
      cuissed: [d1, 0, 0],
      tibiad: [d2, 0, 0],
      piedd: [-d1 - d2, 0, 0],
      bassin: [0, 0.12 * r, 0],
    });
    return true;
  };
  D.maj = (dt, t) => {
    const P = B.map((b) => (D.e === 'attend' ? REPOS : GARDE)(b, t));
    let vite = 10;
    if (D.e === 'approche') {
      const m = B.map((b, i) => marche(b, b.s * 0.115, 0.22, dt, P[i]));
      if (!m[0] && !m[1]) {
        D.passe('combat');
        jeu.t = 0;
      }
    } else if (D.e === 'combat') {
      jeu.t += dt;
      if (!jeu.a) {
        const i = jeu.tour,
          a = B[i],
          d = B[1 - i],
          k = Math.random();
        jeu.a = {
          a,
          d,
          r: k < 0.24 ? 'esquive' : k < (d.bouclier ? 0.48 : 0.32) ? 'pare' : 'touche',
          haut: Math.random() < 0.5,
          fait: false,
          dur: h(0.62, 0.85),
        };
        jeu.t = 0;
        son(D.monde(a.x, 0.25, 0), 'fouette', 0.8, 0.16);
      }
      const { a, d, r, haut, dur } = jeu.a,
        k = jeu.t / dur,
        pa = P[a.i],
        pd = P[d.i];
      vite = 24;
      if (k < 0.38) {
        pa.brasd = haut ? [-2.7, 0, 0.2] : [-0.5, 0, 1.2];
        pa.avantd = haut ? [-0.9, 0, 0] : [-0.8, 0, 0];
        pa.torse = [-0.12, haut ? 0 : -0.65, 0];
        vite = 13;
      } else if (k < 0.75) {
        pa.brasd = haut ? [-1.15, 0, 0] : [-1.4, 0.5, -0.4];
        pa.avantd = [-0.15, 0, 0];
        pa.torse = [0.38, haut ? 0 : 0.7, 0];
        pa.cuisseg = [-0.75, 0, 0];
        pa.tibiag = [0.55, 0, 0];
        pa.cuissed = [0.45, 0, 0];
        vite = 32;
      }
      a.x += ((k > 0.3 && k < 0.75 ? a.s * 0.075 : a.s * 0.115) - a.x) * Math.min(1, dt * 14);
      if (r === 'esquive' && k > 0.3) {
        d.haut = 0.055 * Math.sin(pi * borne((k - 0.3) / 0.45, 0, 1));
        d.x += (d.s * 0.22 - d.x) * Math.min(1, dt * 9);
        pd.torse = [-0.25, 0, 0];
        pd.cuisseg = pd.cuissed = [-0.8, 0, 0];
        pd.tibiag = pd.tibiad = [1.2, 0, 0];
      }
      if (r === 'pare' && k > 0.25) {
        pd.brasg = [-1.7, 0.5, -0.2];
        pd.avantg = [-0.9, 0.3, 0];
        pd.torse = [0.15, 0.3, 0];
      }
      if (!jeu.a.fait && k > 0.48) {
        jeu.a.fait = true;
        const w = D.monde((a.x + d.x) / 2, 0.24, 0);
        if (r === 'touche') {
          d.vie--;
          d.recul = 1;
          son(w, 'choc');
          bouffee(w, 6, 0.07, { a: 0.5, d: 0.5 });
          for (let i = 0; i < 5; i++)
            grain(w, [h(-0.7, 0.7), h(0.4, 1.1), h(-0.7, 0.7)], {
              c: [1.9, 1.25, 0.35],
              a: 0.9,
              d: 0.35,
              t0: 0.022,
              t1: 0.006,
              g: 3,
              lum: true,
            });
        } else if (r === 'pare') {
          son(w, 'tinte');
          for (let i = 0; i < 7; i++)
            grain(w, [h(-0.8, 0.8), h(0.2, 1), h(-0.8, 0.8)], {
              c: [2.4, 1.6, 0.6],
              a: 1,
              d: 0.28,
              t0: 0.014,
              t1: 0.004,
              g: 4,
              lum: true,
            });
        }
      }
      if (k >= 1) {
        if (d.vie <= 0) {
          jeu.g = a;
          jeu.p = d;
          const fin = Math.random();
          jeu.fin = D.essai.fin || (fin < 0.1 ? 'deux' : fin < 0.28 ? 'fuit' : 'tombe');
          if (jeu.fin === 'deux') a.chute = 0.001;
          if (jeu.fin !== 'fuit') d.chute = 0.001;
          D.passe('fin');
          jeu.dit = false;
        } else {
          jeu.tour = Math.random() < 0.34 ? jeu.tour : 1 - jeu.tour;
          jeu.a = null;
        }
      }
      B.forEach((b) => {
        if (b !== a && !(r === 'esquive' && k > 0.3 && k < 0.8 && b === d))
          b.x += (b.s * 0.115 - b.x) * Math.min(1, dt * 7);
      });
    } else if (D.e === 'fin') {
      const { g, p, fin } = jeu,
        T = D.t;
      if (!jeu.dit && T > 0.42) {
        jeu.dit = true;
        if (fin !== 'fuit') {
          const w = D.monde(p.x + p.s * 0.12, 0.04, 0);
          bouffee(w, 9, 0.14);
          son(w, 'tombe');
        }
        if (fin !== 'deux') son(D.monde(g.x, 0.3, 0), 'hourra', 0.8, 0.25);
      }
      if (fin === 'fuit') {
        p.cap = (p.s * pi) / 2;
        marche(p, p.s * 0.5, 0.42, dt, P[p.i]);
        P[p.i].brasd = [-2.6, 0, 0.5];
        P[p.i].brasg = [-2.6, 0, -0.5];
        P[p.i].avantd = P[p.i].avantg = [0, 0, 0];
        if (Math.abs(p.x) > 0.49) {
          P[p.i].bassin = [0.2, 0, 0];
          P[p.i].torse = [0.7, 0, 0];
        }
      } // le vaincu détale se cacher au bord
      if (fin !== 'deux' && T > 0.4 && T < 4.2) {
        const q = P[g.i],
          s = Math.abs(Math.sin((T - 0.4) * 5.2));
        g.haut = 0.035 * s;
        q.brasd = [-2.8, 0, 0.35];
        q.brasg = [-2.8, 0, -0.35];
        q.avantd = q.avantg = [-0.3 * s, 0, 0];
        q.torse = [-0.12, 0, 0];
        q.cuisseg = q.cuissed = [-0.25 * (1 - s), 0, 0];
        q.tibiag = q.tibiad = [0.45 * (1 - s), 0, 0];
      }
      if (T > 5.2) {
        B.forEach((b) => {
          b.leve = b.chute > 0;
        });
        D.passe('rentre');
      }
    } else if (D.e === 'rentre') {
      const m = B.map((b, i) => {
        if (b.chute > 0) return true;
        b.cap = (b.s * -pi) / 2;
        return marche(b, b.s * 0.34, 0.16, dt, P[i]);
      });
      if (!m[0] && !m[1] && D.t > 1.4) {
        D.passe('attend');
        jeu = null;
      }
    }
    B.forEach((b, i) => {
      if (b.chute > 0) {
        b.chute = b.leve ? b.chute - dt * 0.9 : Math.min(1, b.chute + dt * (1.2 + b.chute * 5));
        if (b.leve && b.chute <= 0) {
          b.chute = 0;
          b.leve = false;
        }
        const k = b.leve ? lisse(0, 1, b.chute) : b.chute,
          q = P[i];
        q.cuisseg = [-0.3 * k, 0, 0];
        q.tibiag = [0.5 * k, 0, 0];
        q.cuissed = [-0.1 * k, 0, 0];
        q.tibiad = [0.1, 0, 0];
        q.brasd = [-2.2 * k, 0, 0.9];
        q.brasg = [-1.6 * k, 0, -1.1];
        q.avantd = q.avantg = [-0.2, 0, 0];
        q.torse = [-0.08, 0, 0];
        q.tete = [-0.1, 0.5 * k, 0];
      } else if (b.haut > 0 && D.e !== 'combat' && D.e !== 'fin') b.haut = 0;
      if (D.e === 'combat' && jeu?.a?.d !== b) b.haut = 0;
      if (D.e === 'combat' && jeu?.t > 0.8 * (jeu?.a?.dur || 1)) b.haut = 0;
      if (b.recul > 0.01) {
        const k = b.recul;
        P[i].torse = [-0.55 * k, 0.35 * k, 0.2 * k];
        P[i].tete = [-0.5 * k, 0.4 * k, 0];
        b.recul *= Math.exp(-dt * 6);
      }
      b.c.vise(P[i]);
      b.c.suit(dt, vite);
      const o = b.c.o,
        k = b.leve ? lisse(0, 1, b.chute) : Math.min(1, b.chute),
        a = ((k * pi) / 2) * 0.97;
      o.rotation.order = 'YXZ';
      o.rotation.y += ecart(b.cap - o.rotation.y) * Math.min(1, dt * 9);
      o.rotation.x = -a;
      const pl = b.c.a,
        bas = Math.max(
          ...['g', 'd'].map(
            (q) => 0.08 * Math.cos(pl['cuisse' + q][0]) + 0.055 * Math.cos(pl['cuisse' + q][0] + pl['tibia' + q][0]),
          ),
        );
      o.position.set(b.x, D.sol(b.x, b.z) + 0.052 + b.haut + (bas - 0.135) * EC * (1 - k) + 0.042 * k, b.z);
    });
  };
  B.forEach((b) => {
    b.c.o.rotation.y = b.cap;
  });
  D.essai = { B, jeu: () => jeu };
}

/* ---------- 3. Le bonhomme de neige et ses fruits, dans un coin d'ombre (Hammerfest) ---------- */
function igloo() {
  const D = new Decor('igloo', 38.52, 24.45, -pi / 2 - 0.35),
    IG = new Corps('igloo', 'neige', D.g, 0.84),
    N = new Corps('bonhomme', 'neige', D.g, 0.95),
    F = new Corps('fruits', 'fruit', D.g, 1.1);
  IG.o.position.set(-0.34, D.sol(-0.34, -0.42) - 0.02, -0.42);
  IG.o.rotation.y = 0.25;
  N.o.position.set(0.46, D.sol(0.46, -0.12) - 0.02, -0.12);
  N.o.rotation.y = -0.2;
  F.o.position.set(0.04, 0, 0.24);
  D.s = [
    [-0.34, 0.2, -0.42, 0.42],
    [0.46, 0.34, -0.12, 0.32],
    [0.08, 0.06, 0.3, 0.22],
  ];
  const bombe = pose('s_bombe');
  bombe.visible = false;
  bombe.scale.setScalar(1.15);
  D.g.add(bombe);
  const OU = [0.3, 0.62],
    gel = { value: 0 },
    fr = new THREE.PlaneGeometry(2.5, 2.5, 44, 44).rotateX(-pi / 2);
  {
    const p = fr.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, D.sol(p.getX(i) + OU[0], p.getZ(i) + OU[1]) + 0.012);
    fr.computeVertexNormals();
  }
  const glace = new THREE.MeshStandardMaterial({
    color: '#b9d4e6',
    roughness: 0.16,
    metalness: 0.05,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  glace.customProgramCacheKey = () => 'secret-glace';
  glace.onBeforeCompile = (s) => {
    s.uniforms.gel = gel;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vG;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vG=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec2 vG; uniform float gel; vec2 gh(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
      float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i).x,gh(i+vec2(1,0)).x,f.x),mix(gh(i+vec2(0,1)).x,gh(i+vec2(1,1)).x,f.x),f.y); }
      float gf(vec2 p){ vec2 n=floor(p),f=fract(p); float a=9.,b=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); float d=length(g+gh(n+g)-f); if(d<a){ b=a; a=d; } else b=min(b,d); } return b-a; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float r=length(vG)/1.2, an=atan(vG.y,vG.x), bord=gn(vG*5.)*.22+gn(vG*17.)*.12+.10*gn(vec2(an*5.,2.)), d=gel*1.12-r-bord+.12; if(d<0.) discard; float fi=smoothstep(.06,.0,gf(vG*4.6+gn(vG*3.)*.7)), gi=gn(vG*46.)*.6+gn(vG*110.)*.4, pl=smoothstep(.16,.0,d);
      diffuseColor.rgb=mix(vec3(.09,.28,.46),vec3(.44,.70,.90),clamp(.30+.55*gi*gn(vG*4.+9.)+fi*.65+pl,0.,1.)); diffuseColor.a=smoothstep(0.,.05,d)*(.58+.28*fi+.34*pl+.18*gi)*smoothstep(0.,.25,gel);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.10,.62,clamp(gi*.7+fi+pl,0.,1.));');
  };
  const nappe = new THREE.Mesh(fr, glace);
  nappe.receiveShadow = true;
  nappe.position.set(OU[0], 0, OU[1]);
  nappe.visible = false;
  D.g.add(nappe);
  const cg = new THREE.CylinderGeometry(0.0, 0.03, 0.16, 6, 1).translate(0, 0.1, 0),
    cb = new THREE.CylinderGeometry(0.03, 0.022, 0.05, 6, 1).translate(0, 0, 0);
  const jo = (() => {
    const a = cg.toNonIndexed(),
      b = cb.toNonIndexed(),
      g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3),
    );
    g.computeVertexNormals();
    return g;
  })();
  const CR = Array.from({ length: 34 }, (_, i) => {
      const a = i * 2.4 + h(-0.3, 0.3),
        r = h(0.35, 1.02);
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        r,
        e: h(0.45, 1.25),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(h(-0.6, 0.6), h(0, 6), h(-0.6, 0.6))),
      };
    }),
    pics = new THREE.InstancedMesh(
      jo,
      new THREE.MeshStandardMaterial({
        color: '#9fd4f4',
        emissive: '#3f9fe0',
        emissiveIntensity: 1.1,
        roughness: 0.12,
        transparent: true,
        opacity: 0.84,
        flatShading: true,
      }),
      CR.length,
    );
  pics.castShadow = true;
  pics.frustumCulled = false;
  nappe.add(pics);
  const M4 = new THREE.Matrix4();
  let saut = [0, 0, 0, 0],
    froid = 0,
    prochain = 3,
    boum = false,
    geste = 0;
  D.touche = () => {
    if (D.e !== 'attend') return;
    D.passe('lance');
    boum = false;
  };
  D.maj = (dt, t, d) => {
    const T = D.t,
      p = {
        ventre: [0.02 * Math.sin(t * 1.3), 0.05 * Math.sin(t * 0.7), 0],
        tete: [0, 0.25 * Math.sin(t * 0.45), 0.05 * Math.sin(t * 0.9)],
        brasg: [0, 0, 0.06 * Math.sin(t * 1.1)],
        brasd: [0, 0, -0.06 * Math.sin(t * 1.2)],
      };
    if (D.e === 'lance') {
      // il se penche, lève la bombe, la jette
      if (T < 0.75) {
        bombe.visible = T > 0.18;
        p.ventre = [-0.22, -0.35, 0.1];
        p.brasd = [-0.3, 0.2, 1.15];
        p.tete = [0.12, 0.3, 0];
      } else if (T < 1.15) {
        p.ventre = [0.38, 0.35, -0.12];
        p.brasd = [0.4, -0.7, -0.35];
        p.tete = [0, 0, 0];
      }
      N.vise(p);
      N.suit(dt, T < 0.75 ? 8 : 20);
      N.o.updateMatrixWorld(true);
      const main = D.g.worldToLocal(N.os.brasd.localToWorld(V.set(0.155, 0.075, 0.035)));
      if (T < 0.84) {
        bombe.position.copy(main);
        D.main = main.clone();
      } else {
        const k = Math.min(1, (T - 0.84) / 0.55),
          r = Math.min(1, Math.max(0, (T - 1.39) / 0.35)),
          y1 = D.sol(OU[0], OU[1]) + 0.01;
        bombe.position.set(
          D.main.x + (OU[0] - D.main.x) * k,
          D.main.y + (y1 - D.main.y) * k + 0.42 * Math.sin(pi * k) * (k < 1 ? 1 : 0) + 0.05 * Math.sin(pi * r),
          D.main.z + (OU[1] - D.main.z) * k,
        );
        bombe.rotation.x = k * 6.28;
        if (k === 1 && !D.pose) {
          D.pose = true;
          son(D.monde(...bombe.position), 'pas', 1);
        }
        bombe.scale.setScalar(1.15 * (1 + (T > 1.7 ? 0.1 * Math.sin((T - 1.7) * 26) : 0)));
      }
      if (bombe.visible && Math.random() < dt * 60)
        grain(bombe.localToWorld(V.set(0.026, 0.112, 0.002)), [h(-0.3, 0.3), h(0.1, 0.6), h(-0.3, 0.3)], {
          c: [3, 1.7, 0.5],
          a: 1,
          d: 0.25,
          t0: 0.02,
          t1: 0.005,
          g: 2,
          lum: true,
        });
      if (T > 1.5) saut = saut.map((s, i) => (s > 0 ? s : i < 3 ? 0.001 : 0)); // les fruits tremblent
      if (T > 2.25) {
        D.pose = false;
        bombe.visible = false;
        bombe.scale.setScalar(1.15);
        const w = D.monde(OU[0], D.sol(...OU) + 0.08, OU[1]);
        son(w, 'boum', 0.8);
        son(w, 'gel', 1, 0.05);
        bouffee(w, 22, 0.5, { c: NEIGE, a: 0.5, haut: 1.3, vif: 2 });
        for (let i = 0; i < (calme ? 10 : 34); i++) {
          const a = h(0, 6.28);
          grain(w, [Math.cos(a) * h(0.4, 1.9), h(0.8, 2.6), Math.sin(a) * h(0.4, 1.9)], {
            c: [0.9, 0.97, 1.05],
            a: 0.95,
            d: 1.3,
            t0: 0.02,
            t1: 0.014,
            g: 3.2,
            f: 0.8,
          });
        }
        nappe.visible = true;
        D.passe('gele');
      }
    } else {
      N.vise(p);
      if (D.e === 'gele' && T < 2.4) {
        const s = Math.sin(T * 13);
        p.ventre = [0, 0, 0.13 * s];
        p.brasg = [0, 0, -0.7 + 0.2 * s];
        p.brasd = [0, 0, 0.7 + 0.2 * s];
        p.tete = [-0.2, 0, -0.1 * s];
      }
      N.suit(dt, 11);
    }
    if (D.e === 'gele') {
      gel.value = T < 6.5 ? 1 - Math.exp(-T * 4.2) : 1 - lisse(6.5, 10, T);
      if (T > 10) {
        nappe.visible = false;
        D.passe('attend');
      }
      if (T > 6.5 && Math.random() < dt * 5) {
        const a = h(0, 6.28),
          r = h(0.2, 0.9);
        grain(D.monde(OU[0] + Math.cos(a) * r, D.sol(OU[0], OU[1]) + 0.04, OU[1] + Math.sin(a) * r), [0, 0.18, 0], {
          c: [0.7, 0.74, 0.78],
          a: 0.16,
          d: 1.6,
          t0: 0.1,
          t1: 0.34,
        });
      }
      CR.forEach((c, i) => {
        const s =
          c.e *
          lisse(c.r / 1.2 + 0.1, c.r / 1.2 + 0.38, gel.value * 1.3) *
          (T < 6.5 ? 1 + 0.25 * Math.exp(-T * 5) * Math.sin(T * 20) : 1);
        pics.setMatrixAt(
          i,
          M4.compose(V.set(c.x, D.sol(c.x + OU[0], c.z + OU[1]) + 0.005, c.z), c.q, V2.setScalar(Math.max(1e-4, s))),
        );
      });
      pics.instanceMatrix.needsUpdate = true;
    }
    froid += ((D.e === 'gele' && T < 7.6 ? 1 : 0) - froid) * Math.min(1, dt * (D.e === 'gele' && T < 2 ? 7 : 1.3));
    F.m.material.userData.froid.value = froid;
    if (D.e === 'attend' && (prochain -= dt) < 0) {
      prochain = h(4, 10);
      saut[Math.floor(h(0, 3))] = 0.001;
    }
    ['f0', 'f1', 'f2', 'f3'].forEach((n, i) => {
      const b = F.os[n],
        r = F.r[n],
        gele = froid > 0.5;
      if (saut[i] > 0 && !gele) {
        saut[i] += dt * 2.6;
        if (saut[i] >= 1) saut[i] = 0;
      }
      const k = gele ? 0 : saut[i],
        y = Math.sin(pi * k);
      b.position.set(r.x, D.sol(F.o.position.x + r.x * 1.1, F.o.position.z + r.z * 1.1) / 1.1 + y * 0.07, r.z);
      b.rotation.set(0, gele ? 0 : 0.3 * Math.sin(t * 0.5 + i * 2), y * 0.2);
      const s = k > 0 && k < 0.15 ? 1 - 0.15 * Math.sin((pi * k) / 0.15) : 1;
      b.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    });
  };
  D.essai = { N, F, gel };
}

/* ---------- 4. La nuit, un vaisseau passe parfois au ras de l'horizon ; touché, il lâche une capsule (AlphaBounce, Mush) ---------- */
function vaisseau() {
  const D = new Decor('vaisseau', -54, -53, 0.75, 1e9),
    PO = D.g.position,
    coque = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.25,
      fog: false,
      emissive: '#5a6a80',
      emissiveIntensity: 0.035,
    }),
    hublot = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.15, 0.42), fog: false }),
    S = new THREE.Group(),
    nef = pose('s_vaisseau', (m) => (m === mats.lueur ? hublot : coque));
  nef.children.forEach((o) => {
    o.castShadow = o.receiveShadow = false;
  });
  S.add(nef);
  S.visible = false;
  scene.add(S);
  const cap = new THREE.Group(),
    fixe = pose('s_capsule'),
    battant = pose('s_capsule_porte'),
    ch = new Corps('champi', 'champi', cap, 1.25);
  battant.position.set(0, 0.22, 0.458);
  ch.o.position.set(0, 0.2, 0.02);
  ch.m.material.emissive.set('#5a1c48');
  ch.m.material.emissiveIntensity = 0.35;
  cap.add(fixe, battant);
  cap.visible = false;
  D.g.add(cap);
  D.S = S;
  D.vol = null;
  D.attente = h(50, 110);
  let ouvre = 0,
    pouf = 0,
    but = 0,
    fume = 0,
    chute = null;
  const dir = new THREE.Vector3();
  const part = () => {
    // en travers de ce que le joueur regarde, au-dessus de l'horizon
    cam.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    const s = Math.random() < 0.5 ? -1 : 1,
      l = V.set(dir.z * s, 0, -dir.x * s).clone(),
      m = cam.position.clone().addScaledVector(dir, 235);
    m.y = Math.max(46, cam.position.y + 235 * h(0.17, 0.23));
    D.vol = { a: m.clone().addScaledVector(l, -235), l, t: 0, long: 470, son: false };
    S.rotation.set(0, Math.atan2(l.x, l.z), 0);
    S.visible = true;
  };
  D.voit = () => {
    cam.getWorldDirection(dir);
    return Math.asin(dir.y) + (cam.fov * pi) / 360 > 0.15;
  }; // le ciel est dans l'image
  D.maj = (dt, t) => {
    if (!D.vol && !chute && (!cap.visible || lointain(D, 40)) && jour.nuit > 0.8) {
      D.attente -= dt;
      if (D.attente < 0 && D.voit()) {
        part();
        D.attente = h(240, 420);
      }
    }
    if (D.vol) {
      const v = D.vol;
      v.t += dt;
      const k = v.t * 12.5;
      S.position.copy(v.a).addScaledVector(v.l, k);
      S.position.y += Math.sin(v.t * 0.5) * 1.1;
      S.rotation.z = Math.sin(v.t * 0.37) * 0.05;
      hublot.color.setRGB(2.2, 1.15, 0.42).multiplyScalar(1 + 0.12 * Math.sin(t * 9));
      if (!v.son && v.t > 9) {
        v.son = true;
        son(S.position.clone().lerp(cam.position, 0.94), 'passe', 0.7);
      }
      if (k > v.long || jour.nuit < 0.3) {
        D.vol = null;
        S.visible = false;
      }
    }
    if (chute) {
      chute.t += dt;
      const k = Math.min(1, chute.t / 3.6),
        p = chute.p0,
        y1 = PO.y + 0.1,
        f = (q, o) =>
          o.set(
            p.x + (PO.x - p.x) * q,
            p.y + (y1 - p.y) * q ** 2.2 + 14 * Math.sin(pi * q) * (1 - q),
            p.z + (PO.z - p.z) * q,
          ),
        w = f(k, new THREE.Vector3());
      cap.position.copy(D.g.worldToLocal(w.clone()));
      cap.rotation.set(k * 5, k * 7, 0.16);
      const n = w.distanceTo(chute.av),
        L0 = Math.min(9, Math.ceil(n / 1.4));
      for (let i = 0; i < L0; i++) {
        const q = chute.av.clone().lerp(w, i / L0);
        grain(q, [h(-0.5, 0.5), h(0, 0.6), h(-0.5, 0.5)], {
          c: [0.12, 0.105, 0.1],
          a: 0.55,
          d: 2.6,
          t0: 0.9,
          t1: 3.4,
          g: -0.1,
          lum: true,
        });
        if (i % 2)
          grain(q, [h(-0.6, 0.6), h(-0.6, 0.6), h(-0.6, 0.6)], {
            c: [2.6, 1.05, 0.28],
            a: 0.85,
            d: 0.35,
            t0: 1.2,
            t1: 0.3,
            lum: true,
          });
      }
      chute.av.copy(w);
      if (k === 1) {
        chute = null;
        cap.rotation.set(0.1, 0, 0.16);
        D.passe('posee');
        bouffee(PO, 26, 1.1, { a: 0.5, d: 2, vif: 2.2 });
        son(PO, 'boum', 1.6);
        D.s = [[0, 0.55, 0, 0.62]];
      }
    }
    if (D.e === 'posee' && cap.visible) {
      if ((fume -= dt) < 0) {
        fume = 0.16;
        grain(D.monde(h(-0.2, 0.2), 1.1, h(-0.2, 0.2)), [h(-0.1, 0.1), h(0.5, 0.9), h(-0.1, 0.1)], {
          c: [0.1, 0.095, 0.1],
          a: 0.34 * lisse(260, 30, D.t),
          d: 4.2,
          t0: 0.22,
          t1: 1.5,
          g: -0.12,
          f: 0.35,
          lum: jour.nuit > 0.5,
        });
      }
      if (but === 0 && D.t > 14 && !lointain(D, 9)) but = 1;
      ouvre += (but - ouvre) * Math.min(1, dt * 2.6);
      battant.rotation.x = ouvre * 2.08 + (ouvre > 0.9 ? 0.04 * Math.sin(t * 20) * (1 - ouvre) * 10 : 0);
      pouf *= Math.exp(-dt * 2.4);
      const s = pouf * Math.sin(D.t * 17);
      ch.vise({
        haut: [0.05 * Math.sin(t * 1.1), 0, 0.07 * Math.sin(t * 0.8)],
        chapeau: [0.04 * Math.sin(t * 1.4 + 1), 0, 0],
      });
      ch.suit(dt, 6);
      ch.o.scale.set(1.25 * (1 + 0.1 * s), 1.25 * (1 - 0.16 * s), 1.25 * (1 + 0.1 * s));
      if (ouvre > 0.5 && Math.random() < dt * 5) spore(1);
      if (jour.nuit < 0.15 && lointain(D, 60)) {
        cap.visible = false;
        D.s = [];
        but = ouvre = 0;
        D.passe('attend');
      }
    }
  };
  const spore = (n) => {
    for (let i = 0; i < n; i++)
      grain(D.monde(h(-0.12, 0.12), h(0.45, 0.62), h(0.1, 0.5)), [h(-0.25, 0.25), h(0.05, 0.5), h(-0.1, 0.6)], {
        c: SPORE,
        a: 0.85,
        d: 3.4,
        t0: 0.022,
        t1: 0.014,
        g: -0.05,
        f: 0.9,
        lum: true,
      });
  };
  D.touche = () => {
    if (D.e !== 'posee') return;
    const p = D.monde(0, 0.5, 0.4);
    if (!but) {
      but = 1;
      son(p, 'porte');
      bouffee(p, 6, 0.25);
      return;
    }
    pouf = 1;
    D.t = Math.max(D.t, 1);
    spore(26);
    son(p, 'spores');
    bouffee(p, 7, 0.22, { c: [0.42, 0.2, 0.36], a: 0.3, d: 1.6 });
  };
  D.toucheNef = () => {
    if (!D.vol || D.vol.lache || chute) return;
    D.vol.lache = true;
    cap.visible = true;
    ouvre = but = 0;
    battant.rotation.x = 0;
    D.s = [];
    D.passe('chute');
    chute = { t: 0, p0: S.position.clone(), av: S.position.clone() };
    son(S.position.clone().lerp(cam.position, 0.94), 'chute', 1);
  };
  D.essai = { part, cap, S };
}

/* ---------- 5. Le serpent qui grandit de fruit en fruit, puis se mord la queue (Snake) ---------- */
function serpent() {
  const D = new Decor('serpent', -26, -18.5, 0.3),
    S = new Corps('serpent', 'ecailles', D.g),
    F = new Corps('fruits', 'fruit', D.g, 0.82),
    NB = Object.keys(S.os).length - 1,
    PAS = 1 / 26,
    OU = [
      [0.62, 0.3],
      [-0.58, 0.42],
      [-0.3, -0.62],
      [0.55, -0.48],
    ],
    fr = OU.map((p) => ({ x: p[0], z: p[1], e: 1, k: 1 })),
    tr = [];
  let long = 0.72,
    but = 0.72,
    ep = 0.82,
    tete = { x: 0, z: 0, a: 0, d: 0 },
    tour = 0,
    bosses = [],
    n = 0,
    langue = 0,
    mot = 2;
  const avance = (l) => {
    tete.x += Math.sin(tete.a) * l;
    tete.z += Math.cos(tete.a) * l;
    tete.d += l;
    tr.unshift([tete.x, tete.z]);
    if (tr.length > 230) tr.pop();
  };
  tete.x = -0.3;
  tete.z = -0.42;
  for (let i = 0; i < 200; i++) {
    tete.a = 0.45 + 1.25 * Math.sin(i * 0.085);
    avance(0.0085);
  }
  {
    const [x, z] = tr[40];
    tr.forEach((p) => {
      p[0] -= x;
      p[1] -= z;
    });
    tete.x -= x;
    tete.z -= z;
  }
  D.s = [[0, 0.05, 0, 0.34]];
  const PT = 0.0085,
    la = (d, o) => {
      const q = borne(d / PT, 0, tr.length - 2),
        i = Math.floor(q),
        f = q - i,
        a = tr[i],
        b = tr[Math.min(tr.length - 1, i + 1)];
      o.x = a[0] + (b[0] - a[0]) * f;
      o.z = a[1] + (b[1] - a[1]) * f;
      const c = tr[Math.min(tr.length - 1, i + 3)],
        e = tr[Math.max(0, i - 2)];
      o.a = Math.atan2(e[0] - c[0], e[1] - c[1]);
      return o;
    },
    O = {};
  let reste = 0;
  D.touche = () => {
    if (D.e !== 'attend' && !(D.e === 'avale' && D.t > 0.4)) return;
    son(D.monde(tete.x, 0.05, tete.z), 'siffle');
    D.passe(n < 4 ? 'chasse' : 'mord');
    D.d0 = tete.d;
  };
  D.maj = (dt, t) => {
    let v = 0;
    if (D.e === 'chasse') {
      const f = fr[n],
        dx = f.x - tete.x,
        dz = f.z - tete.z,
        d = Math.hypot(dx, dz),
        e = ecart(Math.atan2(dx, dz) - tour);
      v = 0.66 * lisse(0, 0.35, D.t) + 0.04;
      tour += borne(e, -dt * 4.2, dt * 4.2);
      tete.a = tour + 0.62 * Math.sin((tete.d - D.d0) * 17) * lisse(0.03, 0.22, d) * lisse(0, 0.1, tete.d - D.d0);
      if (d < 0.055) {
        f.k = 0;
        n++;
        bosses.push(0);
        but += 0.16;
        const w = D.monde(f.x, 0.05, f.z);
        son(w, 'gobe');
        bouffee(w, 4, 0.07);
        D.passe('avale');
      }
    } else if (D.e === 'avale') {
      v = 0.22 * (1 - lisse(0, 1.1, D.t));
      tour += dt * 0.9;
      tete.a = tour;
      if (D.t > 1.3) D.passe('attend');
    } else if (D.e === 'mord') {
      v = 0.52 * lisse(0, 0.4, D.t);
      const L = long * 0.93;
      tour += (v * dt) / (L / (2 * pi));
      tete.a = tour;
      if (tete.d - D.d0 > L * 1.04) {
        const w = D.monde(tete.x, 0.09, tete.z);
        son(w, 'aie');
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * 6.28;
          grain(w, [Math.cos(a) * 0.8, h(0.6, 1.1), Math.sin(a) * 0.8], {
            c: [2.4, 1.7, 0.4],
            a: 1,
            d: 0.7,
            t0: 0.035,
            t1: 0.008,
            g: 1.6,
            f: 2,
            lum: true,
          });
        }
        bouffee(w, 7, 0.13);
        but = 0.72;
        n = 0;
        D.passe('retrecit');
      }
    } else if (D.e === 'retrecit') {
      if (D.t > 1.5) {
        fr.forEach((f, i) => {
          f.e = -i * 0.22;
          f.k = 1;
        });
        D.passe('attend');
      }
    } else {
      tour = tete.a;
    }
    for (reste += v * dt; reste >= PT; reste -= PT) avance(PT);
    long += (but - long) * Math.min(1, dt * (but < long ? 3.2 : 1.5));
    ep = 0.98 + 0.2 * long;
    bosses = bosses.map((b) => b + dt * 0.3).filter((b) => b < long);
    mot -= dt;
    if (mot < 0) {
      mot = h(1.5, 4);
      langue = 0.5;
    }
    langue = Math.max(0, langue - dt);
    const secoue = D.e === 'retrecit' && D.t < 0.8 ? 0.4 * Math.sin(D.t * 34) * (1 - D.t / 0.8) : 0,
      leve =
        D.e === 'attend'
          ? 0.03 + 0.006 * Math.sin(t * 1.6)
          : D.e === 'avale'
            ? 0.05 * Math.sin(pi * borne(D.t / 1, 0, 1))
            : 0.012,
      gueule = tr[0],
      frac = reste;
    for (let i = 0; i < NB; i++) {
      const b = S.os['s' + i],
        d = i * PAS * long;
      la(Math.max(0, d + PT - frac), O);
      let bo = 0;
      for (const x of bosses)
        bo += Math.exp(-(((d - x) / 0.045) ** 2)) * lisse(0, 0.05, x) * lisse(long, long * 0.7, x);
      const g = ep * (1 + 0.75 * bo + (D.e === 'attend' ? 0.025 * Math.sin(t * 1.9 - i * 0.4) : 0)),
        hau = leve * Math.max(0, 1 - d / 0.13) ** 1.6;
      b.position.set(O.x, D.sol(O.x, O.z) + 0.028 * g - 0.004 + hau, O.z);
      b.rotation.set(i === 0 ? 0.1 : hau * -3, O.a + (i < 2 ? secoue : 0), 0);
      b.scale.set(g, g, Math.max(0.55, long));
    }
    S.os.s0.scale.z = ep;
    S.os.langue.scale.set(1, 1, langue > 0 ? 0.4 + 0.8 * Math.abs(Math.sin(langue * 26)) : 0.02);
    fr.forEach((f, i) => {
      f.e = Math.min(1, f.e + dt * 1.6);
      const b = F.os['f' + i],
        e = lisse(0, 1, f.e),
        r = f.e < 1 && f.k ? 1 + 0.25 * Math.sin(pi * e) : 1;
      b.position.set(f.x / 0.82, D.sol(f.x, f.z) / 0.82 - 0.05 * (1 - e), f.z / 0.82);
      b.rotation.y = i * 1.7 + 0.6;
      b.scale.setScalar(Math.max(1e-3, f.k ? e * r : 0));
    });
    if (D.e === 'attend')
      D.s = [
        [tr[20][0], 0.05, tr[20][1], 0.22],
        [tr[70][0], 0.05, tr[70][1], 0.2],
      ];
  };
  tour = tete.a;
  D.essai = { S, etat: () => ({ e: D.e, n, long }) };
}

/* ---------- 6. Les oisillons qui marchent droit devant eux, jusqu'à la petite porte (Pioupiouz) ---------- */
function oisillons() {
  const D = new Decor('oisillons', 0.85, -38.25, 0);
  D.met('nid_piou', -1.42, 0, pi / 2);
  D.met('porte_piou', 1.35, 0, -pi / 2);
  D.s = [[-1.42, 0.16, 0, 0.34]];
  const L = Array.from({ length: 6 }, (_, i) => {
      const c = new Corps('piou', 'duvet', D.g, h(0.92, 1.12));
      c.m.material.color.setHSL(0.11 + 0.012 * (i % 3), 0.3, 0.84 + 0.05 * (i % 4));
      return {
        c,
        i,
        x: 0,
        z: 0,
        a: 0,
        pas: Math.random(),
        e: 'nid',
        t: 0,
        saut: 0,
        but: 0,
        heurt: 0,
        prochain: h(1, 5),
      };
    }),
    range = () =>
      L.forEach((b, i) => {
        b.e = 'nid';
        b.x = -1.44 + 0.06 * (i % 3);
        b.z = -0.15 + 0.06 * i;
        b.a = pi / 2 + h(-0.5, 0.5);
        b.t = 0;
        b.c.o.visible = true;
        b.cache = i > 2;
      });
  range();
  D.touche = (p) => {
    // la caisse : ils sortent ; un oisillon touché saute et repart du bon côté
    if (D.e === 'attend') {
      D.passe('marche');
      L.forEach((b, i) => {
        b.e = 'part';
        b.t = -i * 0.75;
      });
      son(D.monde(-1.4, 0.1, 0), 'piou', 1);
      return;
    }
    const q = D.g.worldToLocal(V.copy(p)),
      b = L.filter((o) => o.e === 'va').sort(
        (a, c) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(c.x - q.x, c.z - q.z),
      )[0];
    if (b) {
      b.saut = 1;
      b.but = Math.atan2(1.12 - b.x, -b.z);
      son(D.monde(b.x, 0.08, b.z), 'piou', 1.2);
    }
  };
  D.maj = (dt, t, d) => {
    L.forEach((b) => {
      const o = b.c.o,
        p = {};
      let v = 0;
      if (b.e === 'part') {
        b.t += dt;
        if (b.t > 0) {
          b.e = 'va';
          b.x = -1.42;
          b.z = h(-0.1, 0.1);
          b.a = pi / 2;
          b.but = pi / 2 + h(-0.55, 0.55);
          b.cache = false;
          b.t = 0;
          son(D.monde(b.x, 0.1, b.z), 'piou', 0.7, h(0, 0.3));
        }
      } else if (b.e === 'va') {
        b.t += dt;
        v = b.heurt > 0.3 ? 0 : 0.23;
        if (b.t > 7 && b.heurt < 0 && b.x < 1.02) b.but = Math.atan2(1.0 - b.x + 0.15, -b.z);
        b.a += borne(ecart(b.but - b.a), -dt * 4, dt * 4);
        const nx = b.x + Math.sin(b.a) * v * dt,
          nz = b.z + Math.cos(b.a) * v * dt,
          bloc =
            Math.abs(nz) > (nx < -1.12 ? 0.11 : 0.46) ||
            (nx > 1.1 && Math.abs(nz) > 0.062) ||
            (nx < -1.1 && Math.sin(b.a) < 0) ||
            (b.t < 16 &&
              L.some(
                (q) =>
                  q !== b &&
                  q.e === 'va' &&
                  Math.hypot(q.x - nx, q.z - nz) < 0.075 &&
                  Math.hypot(q.x - nx, q.z - nz) < Math.hypot(q.x - b.x, q.z - b.z),
              ));
        if (bloc) {
          if (b.heurt <= 0) {
            b.heurt = 0.55;
            const sort = nx > 1.0 ? Math.atan2(0.02, -b.z) : 0;
            b.but =
              nx > 1.0
                ? Math.abs(b.z) < 0.1
                  ? pi / 2 + b.z * 9
                  : sort + h(-0.2, 0.2)
                : b.t > 9
                  ? Math.atan2(1.14 - b.x, -b.z)
                  : b.but + pi * h(0.45, 0.8) * (Math.random() < 0.5 ? -1 : 1);
            if (Math.sin(b.but) < -0.3 && b.t > 6) b.but = pi / 2 + b.z;
            if (Math.random() < 0.5) son(D.monde(b.x, 0.08, b.z), 'piou', 0.5);
          }
          v = 0;
          if (b.heurt < 0.1) {
            b.z -= Math.sign(b.z) * dt * 0.05;
          }
        } else {
          b.x = nx;
          b.z = nz;
        }
        b.heurt -= dt;
        if (b.x > 1.02 && Math.abs(b.z) < 0.1) b.but = pi / 2 + b.z * 7;
        if (b.x > 1.46) {
          b.e = 'dedans';
          b.cache = true;
        }
      } else if (b.e === 'nid') {
        if ((b.prochain -= dt) < 0) {
          b.prochain = h(2, 7);
          b.saut = 0.6;
          if (d < 9) son(D.monde(b.x, 0.1, b.z), 'piou', 0.35);
        }
        p.tete = [0.2 * Math.sin(t * 0.9 + b.i * 2), 0.8 * Math.sin(t * 0.6 + b.i * 1.7), 0];
      }
      b.saut = Math.max(0, b.saut - dt * 2.4);
      b.pas += (v * dt) / 0.062;
      const A = 0.55,
        u = b.pas,
        [g] = jambe(u, A),
        [dr] = jambe(u + 0.5, A),
        r = Math.sin(u * 2 * pi) * (v ? 1 : 0),
        f = b.heurt > 0.3 ? Math.sin(t * 40) * 0.5 : 0,
        y = Math.sin(pi * b.saut);
      p.patteg = [v ? g : 0, 0, 0];
      p.patted = [v ? dr : 0, 0, 0];
      p.corps = [0.06 * (v ? 1 : 0) - (b.heurt > 0.3 ? 0.35 : 0), 0, 0.13 * r];
      p.tete ||= [-0.1 * Math.abs(r), 0, -0.12 * r];
      p.aileg = [0, 0, -(1.2 * y + Math.abs(f))];
      p.ailed = [0, 0, 1.2 * y + Math.abs(f)];
      p.bec = [b.saut > 0.3 ? 0.5 : 0, 0, 0];
      b.c.vise(p);
      b.c.suit(dt, 30);
      o.visible = !b.cache;
      o.position.set(b.x, D.sol(b.x, b.z) + 0.002 + 0.008 * Math.abs(r) + (b.x < -1.18 ? 0.022 : 0) + 0.07 * y, b.z);
      o.rotation.y = b.a;
    });
    if (D.e === 'marche') {
      const va = L.filter((b) => b.e === 'va');
      D.s = [[-1.42, 0.16, 0, 0.34], ...va.map((b) => [b.x, 0.07, b.z, 0.1])];
      if (L.every((b) => b.e === 'dedans')) {
        D.passe('fini');
        D.s = [];
        son(D.monde(1.4, 0.1, 0), 'piou', 1, 0.5);
      }
    }
    if (((D.e === 'fini' && D.t > 25) || (D.e === 'marche' && D.t > 60)) && lointain(D, 12)) {
      range();
      D.s = [[-1.42, 0.16, 0, 0.34]];
      D.passe('attend');
    }
  };
  D.essai = { L };
}

/* ---------- 7. La goutte de lumière qui emprunte un mannequin de paille (Dead Cells) ---------- */
function mannequin() {
  const D = new Decor('mannequin', -37.82, 24, pi / 2 - 0.25),
    M = new Corps('mannequin', 'paille', D.g, 0.92),
    J = [0.52, 0.02],
    bou = (x) => D.sol(x[0], x[1]);
  D.met('jarre', J[0], J[1], 0.25);
  const te = { value: 0 },
    gm = new THREE.MeshStandardMaterial({
      color: '#2a5a52',
      emissive: '#2fd6b0',
      emissiveIntensity: 0.55,
      roughness: 0.12,
    });
  gm.customProgramCacheKey = () => 'secret-goutte';
  gm.onBeforeCompile = (s) => {
    s.uniforms.te = te;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float te; varying float vR; float go(vec3 p){ return .12*sin(p.x*3.2+te*3.1)+.10*sin(p.y*3.9-te*2.3+p.x*1.6)+.09*sin(p.z*3.6+te*2.7+p.y*2.)+.02*sin(p.x*8.+p.z*7.-te*5.); }',
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 g0=normalize(position), g1=normalize(abs(g0.y)<.9?cross(g0,vec3(0.,1.,0.)):vec3(1.,0.,0.)), g2=cross(g0,g1); float e=.05; vec3 P0=g0*(1.+go(g0)), P1=normalize(g0+g1*e), P2=normalize(g0+g2*e); P1*=1.+go(P1); P2*=1.+go(P2); vec3 objectNormal=normalize(cross(P1-P0,P2-P0)); if(dot(objectNormal,g0)<0.) objectNormal=-objectNormal; vR=go(g0);',
      )
      .replace('#include <begin_vertex>', 'vec3 transformed=P0*.07;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vR;')
      .replace(
        '#include <emissivemap_fragment>',
        'float bordV=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); totalEmissiveRadiance*=mix(.35,2.2,smoothstep(.15,.95,bordV))*(1.+vR*1.8); totalEmissiveRadiance+=vec3(1.1,.62,.16)*smoothstep(.42,.0,length(vNormal.xy-vec2(-.15,.2)))*.55;',
      );
  };
  const G = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 14), gm);
  G.castShadow = true;
  G.frustumCulled = false;
  D.g.add(G);
  D.s = [
    [0.55, 0.13, 0.12, 0.26],
    [0, 0.25, 0.1, 0.3],
  ];
  const ASSIS = {
      bassin: [-0.1, 0, 0],
      torse: [0.42, 0.1, 0.1],
      cuisseg: [-1.42, 0, -0.1],
      cuissed: [-1.5, 0, 0.16],
      tibiag: [0.05, 0, 0],
      tibiad: [0.28, 0, 0],
      brasg: [-0.35, 0, -0.22],
      brasd: [-0.2, 0, 0.3],
      avantg: [-0.4, 0, 0],
      avantd: [-0.3, 0, 0],
      piedg: [-0.2, 0, -0.2],
      piedd: [-0.1, 0, 0.3],
    },
    DEBOUT = (t) => ({
      torse: [0.06, 0, 0.03 * Math.sin(t * 2)],
      brasg: [-0.1, 0, -0.12],
      brasd: [-0.1, 0, 0.12],
      avantg: [-0.25, 0, 0],
      avantd: [-0.25, 0, 0],
    });
  const mond = (o, x, y, z) => D.g.worldToLocal(o.localToWorld(new THREE.Vector3(x, y, z))),
    chemin = () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(J[0] + 0.02, 0.13, J[1] + 0.06),
        new THREE.Vector3(J[0] + 0.1, 0.1, J[1] + 0.4),
        new THREE.Vector3(J[0] - 0.08, bou([J[0] - 0.08, 0.6]) + 0.035, 0.6),
        new THREE.Vector3(0.2, bou([0.2, 0.52]) + 0.035, 0.52),
        mond(M.os.tibiad, 0.0, -0.02, 0.07),
        mond(M.os.cuissed, 0.0, -0.08, 0.08),
        mond(M.os.torse, 0.02, 0.03, 0.13),
        mond(M.os.torse, 0.0, 0.19, 0.12),
        mond(M.os.cou, 0, 0.05, 0),
      ]);
  let route = null,
    z0 = 0,
    pasM = 0,
    av = 0,
    dernier = 0;
  D.touche = () => {
    if (D.e !== 'attend') return;
    M.o.updateMatrixWorld(true);
    route = chemin();
    D.passe('sort');
    son(D.monde(J[0], 0.1, 0.3), 'blop');
  };
  D.maj = (dt, t, d) => {
    te.value = t;
    const T = D.t;
    let p = ASSIS,
      vite = 7,
      e = [1, 1, 1];
    const cou = () => {
      M.o.updateMatrixWorld(true);
      return mond(M.os.cou, 0, 0.07, 0);
    };
    if (D.e === 'attend') {
      G.position.set(J[0] + 0.02, 0.115, J[1] + 0.1 + 0.015 * Math.sin(t * 0.8));
      e = [0.8, 0.7, 0.8];
    } else if (D.e === 'sort' || D.e === 'revient') {
      const D0 = D.e === 'sort' ? 4.2 : 3.4,
        k = borne(T / D0, 0, 1),
        u = D.e === 'sort' ? k : 1 - k,
        w = Math.sin(k * 40),
        q = borne(u + 0.012 * w, 0, 1);
      route.getPointAt(q, G.position);
      const l = 1 + 0.28 * w;
      e = [1 / Math.sqrt(l), 0.8 / Math.sqrt(l), l];
      const g = route.getTangentAt(q);
      G.quaternion.setFromUnitVectors(V.set(0, 0, 1), g);
      const n = Math.floor((k * 40) / 6.28);
      if (n !== dernier) {
        dernier = n;
        son(D.monde(...G.position), 'blop', 0.35);
      }
      if (k === 1) {
        if (D.e === 'sort') {
          D.passe('leve');
          son(D.monde(0, 0.5, 0), 'blop', 1.2);
          for (let i = 0; i < 14; i++)
            grain(D.monde(...G.position), [h(-0.6, 0.6), h(0.2, 1), h(-0.6, 0.6)], {
              c: [0.3, 1.9, 1.5],
              a: 0.9,
              d: 0.6,
              t0: 0.02,
              t1: 0.006,
              g: 2,
              lum: true,
            });
        } else D.passe('attend');
      }
    } else {
      G.quaternion.identity();
      e = [0.86, 0.95, 0.86];
      if (D.e === 'leve') {
        const k = lisse(0.5, 1.9, T),
          acc = Math.sin(pi * lisse(0.4, 1.9, T));
        p = {
          torse: [0.42 + 0.5 * acc - 0.36 * k, 0.1 * (1 - k), 0.1 * (1 - k)],
          cuisseg: [-1.42 * (1 - k) - 1.0 * acc * k, 0, 0],
          cuissed: [-1.5 * (1 - k) - 1.0 * acc * k, 0, 0],
          tibiag: [2.1 * acc, 0, 0],
          tibiad: [2.1 * acc, 0, 0],
          brasg: [-0.35 - 0.9 * acc, 0, -0.2],
          brasd: [-0.2 - 0.9 * acc, 0, 0.2],
          avantg: [-0.3, 0, 0],
          avantd: [-0.3, 0, 0],
        };
        vite = 16;
        if (T > 2) {
          D.passe('vit');
          av = 0;
        }
      } else if (D.e === 'vit') {
        p = DEBOUT(t);
        vite = 11;
        const marche = (s) => {
          const v = 0.3;
          av += v * dt * s;
          pasM += (v * dt * s) / 0.52;
          const [a, b] = jambe(pasM, 0.36),
            [c, f] = jambe(pasM + 0.5, 0.36),
            r = Math.sin(pasM * 2 * pi);
          Object.assign(p, {
            cuisseg: [a, 0, 0],
            tibiag: [b * 0.9, 0, 0],
            piedg: [-a - b * 0.9, 0, 0],
            cuissed: [c, 0, 0],
            tibiad: [f * 0.9, 0, 0],
            piedd: [-c - f * 0.9, 0, 0],
            brasg: [-0.5 * r, 0, -0.2],
            brasd: [0.5 * r, 0, 0.2],
            torse: [0.1, 0.12 * r, 0.05 * r],
          });
          vite = 28;
        };
        if (T < 1.7) {
          p.brasg = [-1.0, 0, -0.1];
          p.brasd = [-1.0, 0, 0.1];
          p.avantg = [-1.0, 0.5 * Math.sin(T * 4), 0];
          p.avantd = [-1.0, -0.5 * Math.sin(T * 4), 0];
          p.torse = [0.22, 0.2 * Math.sin(T * 3), 0];
        } else if (T < 3.1) marche(1);
        else if (T < 4.6) {
          const k = T - 3.1,
            u = Math.min(1, k / 0.45) - lisse(0.45, 0.62, k) * 2.1 + lisse(0.75, 1.4, k) * 1.1;
          p.brasd = [-1.5 - u * 1.0, 0, 0.2];
          p.avantd = [-0.5 - Math.max(0, u), 0, 0];
          p.torse = [0.12 - 0.15 * u, -0.5 * u, 0];
          p.brasg = [-0.7, 0, -0.3];
          p.avantg = [-1.2, 0, 0];
          vite = 26;
          if (k > 0.5 && !D.coup) {
            D.coup = true;
            son(D.monde(0, 0.6, 0.5), 'fouette', 1.1);
          }
        } else if (T < 6.0) {
          D.coup = false;
          marche(-1);
        } else if (T < 7.1) {
          const f = Math.sin(T * 38) * 0.12 * lisse(6, 7, T);
          p.torse = [0.1, f, f];
          p.brasg = [-0.2, 0, -0.4 + f];
          p.brasd = [-0.2, 0, 0.4 + f];
        } else {
          D.passe('tombe');
        }
      } else {
        vite = 9;
        if (T > 0.3 && !D.bruit) {
          D.bruit = true;
          const w = D.monde(0, 0.06, 0.1);
          son(w, 'tombe', 0.7);
          bouffee(w, 9, 0.28);
          for (let i = 0; i < 10; i++)
            grain(D.monde(0, 0.5, 0), [h(-0.6, 0.6), h(0.2, 1), h(-0.6, 0.6)], {
              c: [0.62, 0.47, 0.2],
              a: 0.9,
              d: 1.2,
              t0: 0.018,
              t1: 0.014,
              g: 1.6,
            });
        }
        if (T > 1.2) {
          D.bruit = false;
          M.o.updateMatrixWorld(true);
          route = chemin();
          D.passe('revient');
        }
      }
    }
    M.vise(p);
    M.suit(dt, vite);
    const a = M.a,
      haut = (q) =>
        0.035 + 0.19 * Math.cos(a['cuisse' + q][0]) + 0.205 * Math.cos(a['cuisse' + q][0] + a['tibia' + q][0]) + 0.035,
      y = Math.max(0.105, Math.max(haut('g'), haut('d'))),
      pied = 0.19 * Math.sin(-a.cuisseg[0]) + 0.205 * Math.sin(-(a.cuisseg[0] + a.tibiag[0]));
    if (D.e === 'vit') z0 += (0.36 - z0) * Math.min(1, dt * 12);
    else z0 = 0.36 - pied;
    M.os.bassin.position.set(0, y, 0);
    M.o.position.set(0, bou([0, z0 + av]) - 0.004, z0 * 0.92 + av);
    if (D.e === 'tombe' || D.e === 'attend') av *= Math.exp(-dt * 3);
    if (D.e === 'leve' || D.e === 'vit') G.position.copy(cou());
    else if (D.e === 'tombe') {
      G.position.copy(cou());
    }
    G.scale.set(...e);
    if (D.e !== 'attend' && Math.random() < dt * 4)
      grain(D.monde(G.position.x, G.position.y + 0.03, G.position.z), [h(-0.05, 0.05), 0.22, h(-0.05, 0.05)], {
        c: [0.25, 1.5, 1.2],
        a: 0.7,
        d: 1.1,
        t0: 0.016,
        t1: 0.005,
        lum: true,
        g: -0.1,
      });
    if (D.e === 'attend')
      D.s = [
        [J[0] + 0.05, 0.13, 0.14, 0.26],
        [0, 0.25, 0.1, 0.3],
      ];
    else D.s = [];
  };
  D.essai = { M, G };
}

/* ---------- Mise en place, animation, clics ---------- */
// Dans une vraie partie, seuls restent ceux qui ne peuvent passer pour un objet, une bête ou un corps du jeu :
// l'arène, le bonhomme de neige et le vaisseau
const souffle = () => new Promise(requestAnimationFrame);
export async function chargeSecrets() {
  const m = await lire(modeles);
  for (const n of m.scene.children) {
    const nom = n.name || n.userData.name;
    if (n.userData.os) {
      const { g } = parties(n)[0],
        a = g.attributes._osa,
        b = g.attributes._osb,
        N = a.count,
        I = new Uint16Array(N * 4),
        P = new Float32Array(N * 4),
        Br = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const s = b.getX(i) + b.getY(i) + b.getZ(i) || 1;
        I.set([Math.round(a.getX(i) * 32), Math.round(a.getY(i) * 32), Math.round(a.getZ(i) * 32), 0], i * 4);
        P.set([b.getX(i) / s, b.getY(i) / s, b.getZ(i) / s, 0], i * 4);
        Br[i] = b.getW(i);
      }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(P, 4));
      g.setAttribute('brille', new THREE.BufferAttribute(Br, 1));
      g.deleteAttribute('_osa');
      g.deleteAttribute('_osb');
      C[nom.slice(2)] = { g, os: n.userData.os };
    } else pieces[nom] = parties(n, true);
    await souffle();
  }
  for (const { g, n } of pieces.s_arene)
    if (n === 'toile') drapeau(g, (m) => (m.l < 0.2 && m.h > 0.1 ? (m.b.min.x > 0 ? m.b.min.x : m.b.max.x) : null)); // les deux fanions de l'arène
  for (const f of REEL.actif
    ? [] // rien dans une vraie partie : ils ne parlent pas de MyHordes
    : [arene, igloo, vaisseau, oeuf, serpent, oisillons, mannequin]) {
    f();
    await souffle();
  }
  scene.add(grains);
  grains.visible = true;
  for (const D of DECORS) {
    const S = D.S;
    if (S) S.visible = true;
    D.g.visible = true;
    D.maj(0.016, 1, 99);
    rendu.setRenderTarget(composeur.readBuffer);
    const q = [rendu.compileAsync(D.g, cam, scene), S && rendu.compileAsync(S, cam, scene)];
    rendu.setRenderTarget(null);
    await Promise.all(q);
    D.g.visible = false;
    if (S) S.visible = false;
  }
  pret = true; // les programmes sont prêts avant qu'on s'approche
}
// Un décor qui se trompe est retiré : jamais il n'arrête l'image
function essaie(D, f) {
  try {
    f();
  } catch (e) {
    console.error('décor caché « ' + D.nom + ' »', e);
    D.g.visible = false;
    if (D.S) D.S.visible = false;
    DECORS.splice(DECORS.indexOf(D), 1);
  }
}
export function secrets(dt, t) {
  if (!pret) return;
  for (const D of [...DECORS]) {
    const d = D.g.position.distanceTo(cam.position),
      la = d < D.loin || D.nom === 'vaisseau' || (D.e !== 'attend' && d < D.loin * 2.5);
    if (D.g.visible !== la) D.g.visible = la;
    D.t += dt;
    if (la || (D.e !== 'attend' && D.t > 60)) essaie(D, () => D.maj(dt, t, d));
  }
  animeGrains(dt);
}
const seg = new THREE.Vector3();
export function toucheSecret(r, doigt) {
  // le clic ne visait rien : y avait-il un décor caché dessous ?
  if (!pret) return false;
  let m = null,
    k = 1e9;
  const vise = (c, ray, D, nef) => {
    const t = seg.copy(c).sub(r.origin).dot(r.direction);
    if (t < 0 || t > k) return;
    r.at(t, seg);
    if (seg.distanceTo(c) < ray + t * (doigt ? 0.014 : 0.006)) {
      k = t;
      m = [D, seg.clone(), nef];
    }
  };
  for (const D of DECORS) {
    if (D.S?.visible) for (const z of [-9, 0, 8]) vise(D.S.localToWorld(V.set(0, 0, z)).clone(), 5.5, D, true);
    if (D.g.visible && D.g.position.distanceTo(cam.position) < 45)
      for (const [x, y, z, q] of D.s) vise(D.monde(x, y, z), q, D);
  }
  if (!m) return false;
  essaie(m[0], () => (m[2] ? m[0].toucheNef() : m[0].touche(m[1])));
  return true;
}
export const essaiSecrets = { DECORS, grain: L, son, pret: () => pret, un: (n) => DECORS.find((D) => D.nom === n) };
