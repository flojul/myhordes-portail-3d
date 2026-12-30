// Les personnages : corps et animations Rocketbox (MIT, Microsoft), marche de zombie 100STYLE (CC BY 4.0, Ian Mason).
import * as THREE from 'three';
import { scene, pieces, charge } from './base.js';
import IC from '../assets/personnages/clips.json';
import IP from '../assets/personnages/corps.json';
import * as C from './corps.js';
import { MORT } from './postures.js';
import { coiffes } from './coiffes.js';

export const HOMMES = IP.groupes.hommes,
  FEMMES = IP.groupes.femmes,
  ZOMBIES = IP.groupes.zombies;
export const corps = {};
const BRAS = [IC.os.indexOf('L Clavicle'), IC.os.indexOf('R Clavicle'), IC.os.indexOf('L Thigh')],
  NO = IC.os.length,
  PA = IC.pa,
  TYPES = { float32: Float32Array, int16: Int16Array, uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array };
const demi = THREE.DataUtils.toHalfFloat,
  de = (b, T, o, n) => new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * T.BYTES_PER_ELEMENT));
const fois = (a, b, o) => {
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
const poseT = new Float64Array(NO * 3),
  poseR = Array.from({ length: NO }, () => new Float64Array(9)),
  RL = new Float64Array(9);
function rotation(x, y, z, w, o) {
  o[0] = 1 - 2 * (y * y + z * z);
  o[1] = 2 * (x * y - z * w);
  o[2] = 2 * (x * z + y * w);
  o[3] = 2 * (x * y + z * w);
  o[4] = 1 - 2 * (x * x + z * z);
  o[5] = 2 * (y * z - x * w);
  o[6] = 2 * (x * z - y * w);
  o[7] = 2 * (y * z + x * w);
  o[8] = 1 - 2 * (x * x + y * y);
}
// Les clips sont des rotations : chaque corps garde ses propres proportions
// E : gestes fabriqués, { nom, de (clip de départ), n et ips (sinon ceux du clip), image (sinon toutes), fait
// (retouche os par os) }. L0 : première ligne libre
function squelette(I, sexe, zombie, E = null, L0 = 0) {
  const noms = E
      ? E.map((e) => (zombie ? 'z_' : sexe + '_') + e.de)
      : Object.keys(IC.clips)
          .filter((n) => n[0] === (zombie ? 'z' : sexe))
          .flatMap((n) => (zombie ? [n, n + '~bas', n + '~un'] : [n])),
    lignes = noms.reduce((s, n, j) => s + (E?.[j].n || IC.clips[n.split('~')[0]].n), 0),
    T = new Uint16Array(lignes * NO * 12),
    clips = {},
    rest = I.rest,
    ech = rest[0][7] / IC.H[zombie ? 'm' : sexe];
  let L = 0;
  const RR = rest.map((m) => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]),
    RT = rest.map((m) => [m[3], m[7], m[11]]),
    LT = rest.map((m, b) => {
      const p = PA[b];
      if (p < 0) return [0, 0, 0];
      const d = [0, 1, 2].map((k) => RT[b][k] - RT[p][k]);
      return [0, 1, 2].map((k) => RR[p][k] * d[0] + RR[p][3 + k] * d[1] + RR[p][6 + k] * d[2]);
    }),
    S = new Float64Array(9);
  noms.forEach((n, j0) => {
    const e = E?.[j0];
    const [vrai, bras] = n.split('~'),
      K = IC.clips[vrai],
      q = de(C.clips, Int16Array, K.o, K.n * NO * 4),
      p = de(C.clips, Float32Array, K.o + K.n * NO * 8, K.n * 3);
    const A = bras && IC.clips[/marche/.test(n) ? 'm_walk_slow_01' : 'm_idle_neutral_01'],
      qA = A && de(C.clips, Int16Array, A.o, A.n * NO * 4);
    const nf = e?.n || K.n;
    clips[e?.nom || n.slice(2)] = { l: L + L0, n: nf, ips: e?.ips || K.ips, v: K.v * ech * (e?.v || 1) };
    if (A)
      for (let f = 0; f < K.n; f++)
        for (let b = BRAS[0]; b < BRAS[bras === 'un' ? 1 : 2]; b++) {
          const i = (f * NO + b) * 4,
            j = (Math.floor((f / K.n) * A.n) * NO + b) * 4;
          let d = 0;
          for (let k = 0; k < 4; k++) d += q[i + k] * qA[j + k];
          const s = d < 0 ? -1 : 1;
          for (let k = 0; k < 4; k++) q[i + k] = q[i + k] * 0.16 + s * qA[j + k] * 0.84;
        } // bras qui pendent : ceux d'une marche ou d'un repos ordinaires
    const os1 = (f, b) => {
        const i = (f * NO + b) * 4,
          m = Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1,
          a = PA[b],
          R = poseR[b];
        rotation(q[i] / m, q[i + 1] / m, q[i + 2] / m, q[i + 3] / m, a < 0 ? R : RL);
        if (a < 0)
          for (let k = 0; k < 3; k++)
            poseT[k] = (k === 1 ? RT[0][1] : RT[0][k]) + p[f * 3 + k] * ech - (zombie && k === 1 ? 0.016 : 0);
        else {
          const P = poseR[a];
          fois(P, RL, R);
          for (let k = 0; k < 3; k++)
            poseT[b * 3 + k] =
              poseT[a * 3 + k] + P[k * 3] * LT[b][0] + P[k * 3 + 1] * LT[b][1] + P[k * 3 + 2] * LT[b][2];
        }
      },
      bas = () =>
        Math.min(
          poseT[36 * 3 + 1] - 0.055 * ech,
          poseT[37 * 3 + 1],
          poseT[40 * 3 + 1] - 0.055 * ech,
          poseT[41 * 3 + 1],
        );
    let appui = 1e9;
    const G = e && { poseR, poseT, LT, RR, ech, tour: 0 };
    if (e) {
      let haut = -9;
      for (let f = 0; f < K.n; f++) {
        for (let b = 0; b < NO; b++) os1(f, b);
        appui = Math.min(appui, bas());
        const R = poseR[38],
          av = R[6] * LT[39][0] + R[7] * LT[39][1] + R[8] * LT[39][2];
        if (av > haut) {
          haut = av;
          G.tour = f / K.n;
        }
      }
    } // le sol de ce clip, et l'instant où le pied droit se pose
    for (let f = 0; f < nf; f++, L++) {
      const src = e?.image ?? f % K.n;
      for (let b = 0; b < NO; b++) {
        os1(src, b);
        if (e) e.fait(b, poseR[b], Object.assign(G, { u: f / nf, s: f / (e.ips || K.ips) }));
      }
      if (e?.sol !== false && e) {
        const dy = appui - bas();
        for (let b = 0; b < NO; b++) poseT[b * 3 + 1] += dy;
      }
      for (let b = 0; b < NO; b++) {
        const R = poseR[b];
        const Z = RR[b],
          o = (L * NO + b) * 12;
        for (let r = 0; r < 3; r++) {
          let t = poseT[b * 3 + r];
          for (let c = 0; c < 3; c++) {
            S[r * 3 + c] = R[r * 3] * Z[c * 3] + R[r * 3 + 1] * Z[c * 3 + 1] + R[r * 3 + 2] * Z[c * 3 + 2];
            t -= S[r * 3 + c] * RT[b][c];
            T[o + r * 4 + c] = demi(S[r * 3 + c]);
          }
          T[o + r * 4 + 3] = demi(t);
        }
      }
    }
  });
  return { clips, T };
}
const textureOs = (T) => {
  const os = new THREE.DataTexture(T, NO * 3, T.length / NO / 12, THREE.RGBAFormat, THREE.HalfFloatType);
  os.needsUpdate = true;
  return os;
};
// Ajoute des gestes fabriqués à un corps déjà chargé (une seule fois par nom)
export function ajouteGestes(nom, E) {
  const c = corps[nom];
  E = E.filter((e) => !c.clips[e.nom]);
  if (!E.length) return;
  if (!c.pret) {
    c.gestes.push(...E);
    for (const e of E) {
      const K = c.clips[e.de];
      c.clips[e.nom] = { l: 0, n: e.n || K.n, ips: e.ips || K.ips, v: K.v * (e.v || 1) };
    }
    return;
  }
  const { clips, T } = squelette(c, c.sexe, c.z, E, c.T.length / NO / 12),
    N = new Uint16Array(c.T.length + T.length);
  N.set(c.T);
  N.set(T, c.T.length);
  c.T = N;
  Object.assign(c.clips, clips);
  c.os.value.dispose();
  c.os.value = textureOs(N);
}
// Un corps est connu dès le départ (tailles, ancres, durée des clips) et ne se montre qu'une fois arrivé : maille,
// images et os d'un coup, jamais un autre corps en attendant
const RIEN = new THREE.MeshBasicMaterial({ visible: false }),
  arrivees = new Map(),
  enImage = (u8) => {
    let s = '';
    for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192));
    return 'data:image/webp;base64,' + btoa(s);
  };
for (const n in IP.corps) {
  const I = IP.corps[n],
    z = ZOMBIES.includes(n),
    sexe = /Female/.test(n) ? 'f' : 'm',
    ech = I.rest[0][7] / IC.H[z ? 'm' : sexe];
  corps[n] = {
    ...I,
    sexe,
    z,
    pret: false,
    gestes: [],
    attend: new Set(),
    os: { value: null },
    cache: new Map(),
    clips: z
      ? {}
      : Object.fromEntries(
          Object.entries(IC.clips)
            .filter(([k]) => k[0] === sexe)
            .map(([k, K]) => [k.slice(2), { l: 0, n: K.n, ips: K.ips, v: K.v * ech }]),
        ),
  };
}
export const CATALOGUE = {
    m: HOMMES.map((n) => [n, IP.corps[n].lot || 0]),
    f: FEMMES.map((n) => [n, IP.corps[n].lot || 0]),
  },
  DERNIER_LOT = Math.max(...[...CATALOGUE.m, ...CATALOGUE.f].map((c) => c[1]));
export const corpsPret = (n) => {
  if (!arrivees.has(n)) {
    const p = arrive(n);
    p.catch(() => arrivees.delete(n));
    arrivees.set(n, p);
  }
  return arrivees.get(n);
};
async function arrive(n) {
  const I = IP.corps[n],
    c = corps[n],
    b = await C[n],
    t = {},
    im = {};
  for (const [k, [o, l, ty]] of Object.entries(I.tab))
    if (ty === 'webp') im[k.slice(2)] = enImage(b.subarray(o, o + l));
    else t[k] = de(b, TYPES[ty], o, l);
  if (t.pos instanceof Int16Array) t.pos = Float32Array.from(t.pos, (v) => v / 16000);
  const [carte, relief, zones] = await Promise.all([
    charge(im.t || C[n + '_t'], true, false),
    charge(im.n || C[n + '_n'], false, false),
    c.z ? null : charge(im.z || C[n + '_z'], false, false),
  ]);
  for (const x of [carte, relief, zones]) if (x) x.flipY = true;
  const sq = squelette(I, c.sexe, c.z),
    G = c.gestes;
  c.os.value = textureOs(sq.T);
  for (const k in c.clips) delete c.clips[k];
  Object.assign(c.clips, sq.clips);
  Object.assign(c, {
    t,
    T: sq.T,
    mat: matiere(c.os, carte, relief, c.z, I.ancres.tete.p[1] - 0.112, zones, I.moy),
    prof: profondeur(c.os, carte, c.z),
    pret: true,
    gestes: [],
  });
  if (c.z) ajouteGestes(n, [MORT]);
  if (G.length) ajouteGestes(n, G);
  for (const T of c.attend) T.arrive();
  c.attend.clear();
}
export const chargeCorps = () => Promise.all(ZOMBIES.map(corpsPret));
// Les corps que personne ne montre encore : un par un, après l'ouverture
export async function corpsRestants() {
  for (const n of [...HOMMES, ...FEMMES])
    if (!corps[n].pret) {
      await corpsPret(n).catch(() => {});
      await new Promise((f) => setTimeout(f, 90));
    }
}
const DEFORME = (z) => `attribute vec4 jo,we,aA${z ? '' : ',aTeinte'}; attribute vec3 aB; uniform sampler2D osT;
  void une(int l0,int l1,float k,float p,inout vec4 r0,inout vec4 r1,inout vec4 r2){ for(int i=0;i<4;i++){ float w=we[i]*p; if(w<.004) continue; int c=int(jo[i])*3; float w0=w*(1.-k),w1=w*k;
      r0+=texelFetch(osT,ivec2(c,l0),0)*w0+texelFetch(osT,ivec2(c,l1),0)*w1; r1+=texelFetch(osT,ivec2(c+1,l0),0)*w0+texelFetch(osT,ivec2(c+1,l1),0)*w1; r2+=texelFetch(osT,ivec2(c+2,l0),0)*w0+texelFetch(osT,ivec2(c+2,l1),0)*w1; } }
  vec4 r0,r1,r2; void osse(){ r0=r1=r2=vec4(0.); float m=aA.w; if(m<.999) une(int(aA.x),int(aA.y),aA.z,1.-m,r0,r1,r2); if(m>.001) une(int(aB.x),int(aB.y),aB.z,m,r0,r1,r2);${z ? '' : ' r0*=aTeinte.x;'} }`;
const BRUIT = `float hq(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float bq(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec3 a=fract(i*.3183099+.1)*17.,b=fract((i+1.)*.3183099+.1)*17.; vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.y,a.y,b.y,b.y),P=X*Y,S=X+Y,A=fract(P*a.z*(S+a.z)),B=fract(P*b.z*(S+b.z)),M=mix(vec4(A.xz,B.xz),vec4(A.yw,B.yw),f.x); vec2 N=mix(M.xz,M.yw,f.y); return mix(N.x,N.y,f.z); } float fb(vec3 p){ return bq(p)*.5+bq(p.zxy*2.13+4.)*.27+bq(p.yzx*4.37+9.)*.15+bq(p*9.1)*.08; }`;
// Haut, bas, cheveux et toile de chacun : une couleur par nombre (-1 : celle d'origine). On garde les plis, l'usure
// et les motifs du vêtement, on ne change que sa teinture.
const HABIT_V =
  'varying vec4 vHa,vBa,vCh,vTo; vec4 couleur(float n){ if(n<0.) return vec4(0.); vec3 c=floor(mod(vec3(n/65536.,n/256.,n)+.001,256.))/255.; return vec4(pow(c,vec3(2.2)),1.); }';
const HABIT_F =
  ' uniform sampler2D zonesT; uniform vec3 moy; varying vec4 vHa,vBa,vCh,vTo; vec3 teint(vec3 t,vec4 c,float m,float k){ float d=clamp(dot(t,vec3(.3,.55,.15))/m,0.,3.); return mix(t,c.rgb*(.1+.9*pow(d,.82)),k*c.a); }';
function matiere(os, map, normalMap, z, oeil, zones, moy) {
  const m = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.82,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.osT = os;
    if (z) s.uniforms.oeilY = { value: oeil || 1.6 };
    else {
      s.uniforms.zonesT = { value: zones };
      s.uniforms.moy = { value: new THREE.Vector3(...moy.map((v) => Math.max(v, 0.012))) };
    }
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${DEFORME(z)}\nattribute vec4 ${z ? 'aTeinte,' : 'aHabit,'}acc; varying vec4 vTe,vAcc; varying vec3 vR; ${z ? '' : HABIT_V}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nosse(); objectNormal=vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal));',
      )
      .replace(
        '#include <begin_vertex>',
        'vec4 pp=vec4(position,1.); vec3 transformed=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp)); vTe=aTeinte; vAcc=acc; vR=position;' +
          (z ? '' : ' vHa=couleur(aHabit.x); vBa=couleur(aHabit.y); vCh=couleur(aHabit.z); vTo=couleur(aHabit.w);'),
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vTe,vAcc; varying vec3 vR; ${BRUIT}${z ? ' uniform float oeilY;' : HABIT_F}`,
      )
      .replace(
        '#include <map_fragment>',
        `if(vAcc.a>.5) diffuseColor=vec4(vAcc.rgb*${z ? '' : '(vAcc.a<.9?vTo.rgb:vec3(1.))*'}(.72+.36*bq(vR*38.)+.2*bq(vR*vec3(140.,30.,140.))),1.);
        else { vec4 t=texture2D(map,vMapUv); float meche=step(.5714,vMapUv.x)*step(vMapUv.y,.25), tissu=smoothstep(.7,.95,t.a)*(1.-meche); vec3 g=vR+vTe.a*7.; float n1=fb(g*7.),n2=fb(g*vec3(46.,22.,46.)),n3=fb(g*2.6);
          ${z ? 't.rgb*=mix(vec3(1.),vTe.rgb,tissu*.8);' : 'vec3 zo=texture2D(zonesT,vMapUv).rgb; t.rgb=teint(t.rgb,vHa,moy.x,zo.r*.94); t.rgb=teint(t.rgb,vBa,moy.y,zo.g*.94); t.rgb=teint(t.rgb,vCh,moy.z,zo.b*.86);'} float l=dot(t.rgb,vec3(.3,.55,.15));
          ${
            z
              ? `float yx=vR.y-oeilY, creux=exp(-(pow((abs(vR.x)-.033)/.026,2.)+pow(yx/.021,2.)))*step(0.,vR.z)*(1.-tissu); vec3 mort=mix(vec3(.74,.8,.6),vec3(.6,.56,.52),n3);
          t.rgb=mix(t.rgb,l*mort,mix(.82,.3,tissu)); t.rgb*=mix(.72,.6,tissu)*(1.-.75*creux); t.rgb*=mix(1.,.55+.8*n2,.6);
          float bouche=exp(-(vR.x*vR.x/.0035+pow((yx+.085)/.075,2.)))*step(0.,vR.z), sang=smoothstep(.54,.66,n1*.72+n2*.28+.34*bouche+.08*smoothstep(.9,1.4,vR.y)-.05+.09*vTe.a), troue=smoothstep(.6,.625,fb(g*vec3(9.,5.,9.)+3.))*tissu; t.rgb=mix(t.rgb,mort*vec3(.3,.26,.2)*(.5+n2),troue*.92); t.rgb=mix(t.rgb,vec3(.075,.014,.009)*(.55+n2),sang*.9*(1.-meche)); t.rgb*=mix(1.,.62+.5*n3,tissu); t.rgb*=mix(1.,.45,meche);`
              : ''
          }
          float bas=smoothstep(.75,.0,vR.y), sale=clamp(smoothstep(.38,.75,n1)*.28+bas*(.35+.5*n2)+smoothstep(.45,.7,n3)*.16,0.,1.); vec3 terre=vec3(.21,.15,.095); t.rgb=mix(t.rgb,mix(t.rgb*vec3(.78,.68,.56),terre,.3+.45*bas),sale*mix(.45,.95,tissu)*(1.-meche)); t.rgb*=mix(1.,.8+.4*n2,tissu*.5);
          diffuseColor*=t; if(meche<.5) diffuseColor.a=1.; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `if(vAcc.a<.5){\n#include <normal_fragment_maps>\n${z ? '' : 'if(dot(normal,normalize(vViewPosition))<-.12) normal=-normal;'} }`,
      );
  };
  m.customProgramCacheKey = () => 'corps' + z;
  /* la hauteur des yeux est un réglage : les zombies partagent un seul programme */ return m;
}
function profondeur(os, map, z) {
  const m = new THREE.MeshDepthMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.osT = os;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${DEFORME(z)}\nattribute vec4 acc; varying float vAc;`)
      .replace(
        '#include <begin_vertex>',
        'osse(); vAc=acc.a; vec4 pp=vec4(position,1.); vec3 transformed=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp));',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAc;')
      .replace(
        '#include <map_fragment>',
        'vec4 t=texture2D(map,vMapUv); diffuseColor.a=(vAc>.5||step(.5714,vMapUv.x)*step(vMapUv.y,.25)<.5)?1.:t.a;',
      );
  };
  m.customProgramCacheKey = () => 'ombre' + z;
  return m;
}

/* ---------- Métier : des habits ordinaires, un seul signe, une teinte à peine marquée ---------- */
const lanceA = ['m_lance', 'maing', 'umbrella_idle_01'],
  batonA = ['m_baton', 'maing', 'umbrella_idle_01'];
export const METIERS = {
  basic: {
    nom: ['Habitant', 'Habitante'],
    porte: [],
    geste: ['idle_neutral_03', 'idle_dust_01'],
    dit: 'donne un coup de main',
    teinte: '#d8d2c8',
  },
  collec: {
    nom: ['Fouineur', 'Fouineuse'],
    porte: [['fouineur_dos', 'dos']],
    outil: [],
    geste: ['crouch_gestic'],
    dit: 'trie sa dernière fouille',
    teinte: '#e0c8a0',
  },
  guardian: {
    nom: ['Gardien', 'Gardienne'],
    porte: [['bouclier', 'bras', 'idle_neutral_01']],
    geste: ['idle_neutral_01', 'idle_look_around_01'],
    dit: 'surveille la rue',
    teinte: '#c4c8d0',
  },
  hunter: {
    nom: ['Éclaireur', 'Éclaireuse'],
    porte: [['jumelles', 'torse']],
    geste: ['idle_look_around_01', 'idle_neutral_03'],
    dit: 'scrute les dunes',
    teinte: '#c0cca0',
  },
  tamer: {
    nom: ['Apprivoiseur', 'Apprivoiseuse'],
    porte: [['laisse', 'taille']],
    geste: ['crouch_idle'],
    dit: 'cajole son bichon maltais',
    teinte: '#e0b8a4',
  },
  tech: {
    nom: ['Technicien', 'Technicienne'],
    porte: [['ceinture_outils', 'taille']],
    geste: ['work_table'],
    dit: 'bricole à son établi',
    teinte: '#a8bcd0',
  },
  survivalist: {
    nom: ['Ermite', 'Ermite'],
    porte: [['gros_sac', 'dos']],
    outil: [['m_livre', 'maing', 'umbrella_idle_01']],
    geste: ['umbrella_idle_01'],
    dit: 'relit son manuel de survie',
    teinte: '#c8c098',
  },
};
const ALBEDO = {
  bois: [0.42, 0.3, 0.19],
  boisf: [0.3, 0.22, 0.16],
  tole: [0.42, 0.43, 0.43],
  rouille: [0.36, 0.15, 0.08],
  peint: [0.62, 0.5, 0.44],
  brique: [0.4, 0.2, 0.14],
  beton: [0.62, 0.58, 0.5],
  toile: [0.62, 0.58, 0.5],
  peau: [0.9, 0.88, 0.84],
  noir: [0.02, 0.02, 0.02],
  lueur: [2.2, 1.35, 0.5],
  eclat: [1, 1, 1],
};
const lit = THREE.DataUtils.fromHalfFloat,
  borne = (v, a, b) => Math.max(a, Math.min(b, v));
function os0(c, clip, b) {
  const o = (c.clips[clip].l * NO + b) * 12,
    m = [];
  for (let i = 0; i < 12; i++) m.push(lit(c.T[o + i]));
  return m;
}
export const ROLES = {
  shaman: ['Chaman', 'Chamane', 'Chaman'],
  guide: ['Guide de l’Outre-Monde', 'Guide de l’Outre-Monde'],
  cata: ['Responsable de la Catapulte', 'Responsable de la Catapulte'],
};
/* Le dos : la mesure d'origine prenait les cheveux longs pour le dos, et le sac flottait derrière. Ici, surface du buste seul, sous les cheveux. */
const BUSTE = ['Spine', 'Spine1', 'Spine2', 'L Clavicle', 'R Clavicle', 'Pelvis'].map((o) => IC.os.indexOf(o));
function buste(c) {
  if (c.buste) return c.buste;
  const T = c.t,
    V = [];
  for (let i = 0; i < T.pos.length / 3; i++) {
    if (T.uv[i * 2] / 65535 > 0.5714 && T.uv[i * 2 + 1] / 65535 < 0.25) continue;
    let g = 0;
    for (let k = 1; k < 4; k++) if (T.we[i * 4 + k] > T.we[i * 4 + g]) g = k;
    if (BUSTE.includes(T.jo[i * 4 + g])) V.push([T.pos[i * 3], T.pos[i * 3 + 1], T.pos[i * 3 + 2], i]);
  }
  const y0 = c.ancres.dos.p[1],
    b = [];
  for (let h = -0.42; h < -0.08; h += 0.06)
    b.push(Math.min(...V.filter((v) => Math.abs(v[0]) < 0.13 && Math.abs(v[1] - y0 - h) < 0.04).map((v) => v[2])));
  return (c.buste = { V, y0, z: Math.min(...b.filter(Number.isFinite)) + 0.04 });
}
// Contour tendu (enveloppe convexe) d'une tranche du buste
function tendu(P) {
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const f = (Q) => {
    const r = [];
    for (const p of Q) {
      while (
        r.length > 1 &&
        (r.at(-1)[0] - r.at(-2)[0]) * (p[1] - r.at(-2)[1]) - (r.at(-1)[1] - r.at(-2)[1]) * (p[0] - r.at(-2)[0]) <= 0
      )
        r.pop();
      r.push(p);
    }
    return r.slice(0, -1);
  };
  return [...f(P), ...f([...P].reverse())];
}
// Bretelles : du haut du sac, par-dessus l'épaule, devant la poitrine, puis sous le bras jusqu'au bas du sac. Elles
// suivent la peau du corps.
function bretelles(c) {
  if (c.bretelles) return c.bretelles;
  const { V, y0, z } = buste(c),
    pos = [],
    nor = [],
    src = [],
    idx = [];
  const rayon = (H, m, a) => {
    const d = [Math.cos(a), Math.sin(a)];
    let t = 0;
    H.forEach((p, i) => {
      const q = H[(i + 1) % H.length],
        e = [q[0] - p[0], q[1] - p[1]],
        D = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(D) < 1e-9) return;
      const w = [p[0] - m[0], p[1] - m[1]],
        k = (w[0] * e[1] - w[1] * e[0]) / D,
        s = (w[0] * d[1] - w[1] * d[0]) / D;
      if (k > 0 && s >= -1e-6 && s <= 1 + 1e-6) t = Math.max(t, k);
    });
    return [m[0] + d[0] * (t + 0.007), m[1] + d[1] * (t + 0.007), d];
  };
  for (const s of [-1, 1]) {
    const X = s * 0.105,
      S = V.filter((v) => Math.abs(v[0] - X) < 0.03 && v[1] > y0 - 0.3).map((v) => [Math.max(v[2], z), v[1]]),
      H = tendu(S),
      my = y0 - 0.12,
      mz = (Math.min(...S.map((p) => p[0])) + Math.max(...S.map((p) => p[0]))) / 2,
      pts = [];
    for (let k = 0; k <= 12; k++) {
      const a = Math.PI * (0.93 - (0.98 * k) / 12),
        [pz, py, d] = rayon(H, [mz, my], a);
      pts.push([
        [X, py, pz],
        [0, d[1], d[0]],
      ]);
    }
    const [, y1] = pts.at(-1)[0];
    for (let k = 1; k <= 9; k++) {
      const u = k / 9,
        h = y1 - 0.17 * u,
        B = tendu(V.filter((v) => Math.abs(v[1] - h) < 0.035).map((v) => [v[0], Math.max(v[2], z)])),
        pz0 = pts[12][0][2],
        a0 = Math.atan2(pz0 - mz, X),
        a1 = Math.atan2(z - mz, X),
        r = s > 0 ? a0 + (a1 - a0) * u : a0 + (((a1 + 2 * Math.PI) % (2 * Math.PI)) - a0) * u,
        [px, pz, d] = rayon(B, [0, mz], r);
      pts.push([
        [px, h, pz],
        [d[0], 0, d[1]],
      ]);
    }
    pts.forEach(([p, n], i) => {
      const f = Math.min(1, Math.max(0, (i - 10) / 4)),
        g = [Math.cos(f * 1.57), Math.sin(f * 1.57) * s, 0];
      for (const e of [-1, 1]) {
        const w = p.map((v, r) => v + g[r] * e * 0.021);
        let m = 0,
          b = 9;
        for (const v of V) {
          const q = (v[0] - w[0]) ** 2 + (v[1] - w[1]) ** 2 + (v[2] - w[2]) ** 2;
          if (q < b) {
            b = q;
            m = v[3];
          }
        }
        pos.push(w);
        nor.push(n);
        src.push(m);
      }
      if (i) {
        const o = pos.length - 4;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o, o + 2, o + 1, o + 1, o + 2, o + 3);
      }
    });
  }
  return (c.bretelles = { pos, nor, src, idx });
}
export function habille(nom, metier = null, mode = 'porte', role = '', civil = '') {
  const c = corps[nom],
    cle = [metier, mode, role, civil].join();
  if (c.cache.has(cle)) return c.cache.get(cle);
  const W0 = civil ? coiffes(c, civil) : { L: [] },
    T = { ...c.t, pos: W0.pos || c.t.pos, idx: W0.idx || c.t.idx },
    W = METIERS[metier] || { porte: [] };
  let equip =
    mode === 'travail' && W.outil
      ? W.outil
      : mode === 'veille'
        ? [lanceA, ...W.porte.filter((e) => e[1] !== 'bras')]
        : mode === 'nu'
          ? W.porte.filter((e) => e[1] !== 'bras')
          : W.porte;
  if (role === 'shaman') equip = [...equip.filter((e) => e[1] !== 'torse'), ['amulettes', 'torse']];
  const B = equip.some((e) => e[1] === 'dos') ? bretelles(c) : null,
    n = T.pos.length / 3,
    L = equip.flatMap(([p, a, g]) => pieces['acc_' + p].map((x) => ({ ...x, a, ref: g, p0: p }))),
    ns =
      n +
      (B ? B.pos.length : 0) +
      W0.L.reduce((s, q) => s + q.pos.length, 0) +
      L.reduce((s, x) => s + x.g.attributes.position.count, 0),
    pos = new Float32Array(ns * 3),
    nor = new Float32Array(ns * 3),
    uv = new Float32Array(ns * 2),
    jo = new Uint8Array(ns * 4),
    we = new Uint8Array(ns * 4),
    acc = new Float32Array(ns * 4),
    idx = Array.from(T.idx);
  pos.set(T.pos);
  for (let i = 0; i < T.nor.length; i++) nor[i] = T.nor[i] / 127;
  for (let i = 0; i < T.uv.length; i++) uv[i] = T.uv[i] / 65535;
  jo.set(T.jo);
  we.set(T.we);
  let o = n;
  for (const { g, n: mat, a, ref, p0 } of L) {
    const A = c.ancres[a],
      P = g.attributes.position,
      N = g.attributes.normal,
      K = g.attributes.color,
      al = ALBEDO[mat],
      s = [1, 1, 1];
    if (a === 'torse') {
      s[0] = borne(A.d[0] / 0.165, 0.85, 1.25) * 1.03;
      s[2] = borne(A.d[1] / 0.115, 0.9, 1.5) * 1.04;
    } else if (a === 'taille') {
      s[0] = borne(A.d[0] / 0.16, 0.7, 1.35) * 0.985;
      s[2] = borne(A.d[1] / 0.115, 0.7, 1.5) * 0.985;
    } else if (p0 === 'bouclier') s[0] = s[1] = s[2] = 0.72;
    const m = ref ? os0(c, ref, A.os) : null,
      j = A.p,
      zd = a === 'dos' ? buste(c).z - j[2] : 0,
      jm = m && [0, 1, 2].map((r) => m[r * 4] * j[0] + m[r * 4 + 1] * j[1] + m[r * 4 + 2] * j[2] + m[r * 4 + 3]);
    for (let i = 0; i < P.count; i++) {
      let p = [P.getX(i) * s[0], P.getY(i) * s[1], P.getZ(i) * s[2]],
        q = [N.getX(i), N.getY(i), N.getZ(i)];
      if (m) {
        const d = p.map((v, r) => v + jm[r] - m[r * 4 + 3]);
        p = [0, 1, 2].map((k) => m[k] * d[0] + m[4 + k] * d[1] + m[8 + k] * d[2]);
        q = [0, 1, 2].map((k) => m[k] * q[0] + m[4 + k] * q[1] + m[8 + k] * q[2]);
      } else p = p.map((v, r) => v + j[r] + (r === 2 ? zd : 0));
      pos.set(p, (o + i) * 3);
      nor.set(q, (o + i) * 3);
      jo[(o + i) * 4] = A.os;
      we[(o + i) * 4] = 255;
      const cl = K ? [K.getX(i), K.getY(i), K.getZ(i)] : [1, 1, 1];
      acc.set([cl[0] * al[0], cl[1] * al[1], cl[2] * al[2], 1], (o + i) * 4);
    }
    for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o);
    o += P.count;
  }
  if (B) {
    B.pos.forEach((p, i) => {
      pos.set(p, (o + i) * 3);
      nor.set(B.nor[i], (o + i) * 3);
      for (let k = 0; k < 4; k++) {
        jo[(o + i) * 4 + k] = T.jo[B.src[i] * 4 + k];
        we[(o + i) * 4 + k] = T.we[B.src[i] * 4 + k];
      }
      acc.set([0.075, 0.042, 0.022, 1], (o + i) * 4);
    });
    for (const i of B.idx) idx.push(i + o);
    o += B.pos.length;
  }
  for (const q of W0.L) {
    q.pos.forEach((p, i) => {
      pos.set(p, (o + i) * 3);
      nor.set(q.nor[i], (o + i) * 3);
      jo.set(q.jo[i], (o + i) * 4);
      we.set(q.we[i], (o + i) * 4);
      acc.set(q.teinte[i], (o + i) * 4);
    });
    for (const i of q.idx) idx.push(i + o);
    o += q.pos.length;
  }
  const G = {
    index: new THREE.BufferAttribute(new Uint16Array(idx), 1),
    position: new THREE.BufferAttribute(pos, 3),
    normal: new THREE.BufferAttribute(nor, 3),
    uv: new THREE.BufferAttribute(uv, 2),
    jo: new THREE.BufferAttribute(jo, 4),
    we: new THREE.BufferAttribute(we, 4, true),
    acc: new THREE.BufferAttribute(acc, 4),
  };
  c.cache.set(cle, G);
  return G;
}
const boule = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.1);
export class Troupe {
  constructor(nom, n = 1) {
    this.nom = nom;
    this.c = corps[nom];
    const a = (k) => {
      const b = new THREE.InstancedBufferAttribute(new Float32Array(n * k).fill(k === 4 ? 1 : 0), k);
      b.setUsage(THREE.DynamicDrawUsage);
      return b;
    };
    this.a = { aA: a(4), aB: a(3), aTeinte: a(4), ...(!this.c.z && { aHabit: a(4) }) };
    this.m = new THREE.InstancedMesh(new THREE.BufferGeometry(), RIEN, n);
    this.m.castShadow = this.m.receiveShadow = true;
    this.geos = new Map();
    this.m.setMatrixAt(0, new THREE.Matrix4());
    this.civil = '';
    if (this.c.pret) this.arrive();
    else this.c.attend.add(this);
    if (n === 1) this.m.boundingSphere = boule.clone();
    else this.m.frustumCulled = false;
    scene.add(this.m);
  }
  arrive() {
    this.m.material = this.c.mat;
    this.m.customDepthMaterial = this.c.prof;
    if (this.veut) this.tenue(...this.veut);
  }
  // L'apparence de chacun (allure.js) : couleurs, carrure, accessoires. Elle suit la troupe partout : ville, ruine,
  // portrait.
  habits(A) {
    const n = (c) => (c ? parseInt(c.slice(1), 16) : -1);
    this.a.aHabit.setXYZW(0, n(A.haut), n(A.bas), n(A.cheveux), n(A.toile));
    this.a.aHabit.needsUpdate = true;
    this.a.aTeinte.setXYZW(0, A.large, 1, 1, A.graine);
    this.a.aTeinte.needsUpdate = true;
    if (this.civil !== A.acc) {
      this.civil = A.acc;
      this.cle = null;
      if (this.veut) this.tenue(...this.veut);
    }
  }
  tenue(...x) {
    this.veut = x;
    if (!this.c.pret) return;
    const cle = x.join();
    if (this.cle === cle) return;
    this.cle = cle;
    if (!this.geos.has(cle)) {
      const [a, b = 'porte', d = ''] = x,
        G = habille(this.nom, a, b, d, this.civil),
        g = new THREE.BufferGeometry();
      g.setIndex(G.index);
      for (const [k, v] of Object.entries(G)) if (k !== 'index') g.setAttribute(k, v);
      for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, v);
      g.boundingSphere = boule;
      this.geos.set(cle, g);
    }
    this.m.geometry = this.geos.get(cle);
  }
  teinte(i, c, graine) {
    this.a.aTeinte.setXYZW(i, c.r, c.g, c.b, graine);
    this.a.aTeinte.needsUpdate = true;
  }
  ligne(clip, s) {
    const K = this.c.clips[clip],
      f = (((s * K.ips) % K.n) + K.n) % K.n,
      a = Math.floor(f);
    return [K.l + a, K.l + ((a + 1) % K.n), f - a];
  }
  anime(i, clip, s, clip2 = clip, s2 = s, mix = 0) {
    this.a.aA.setXYZW(i, ...this.ligne(clip, s), mix);
    this.a.aB.setXYZ(i, ...this.ligne(clip2, s2));
    this.a.aA.needsUpdate = this.a.aB.needsUpdate = true;
  }
}

/* ---------- Surbrillance d'un personnage survolé ---------- */
const halos = new Map(),
  teinteH = { value: 0 };
export function haloCorps(T, fort) {
  if (!halos.has(T.nom)) {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { osT: T.c.os, k: teinteH },
      vertexShader: `${DEFORME(T.c.z)} varying vec3 n,v; void main(){ osse(); vec4 pp=vec4(position,1.); vec3 p=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp)), q=vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal)); vec4 e=modelViewMatrix*vec4(p+q*.004,1.); n=normalMatrix*q; v=-e.xyz; gl_Position=projectionMatrix*e; }`,
      fragmentShader:
        'varying vec3 n,v; uniform float k; void main(){ float f=1.-abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(vec3(1.,.74,.38)*(.07+.5*f*f)*k,1.); }',
    });
    halos.set(T.nom, new THREE.Mesh(new THREE.BufferGeometry(), m));
    halos.get(T.nom).frustumCulled = false;
  }
  const o = halos.get(T.nom);
  teinteH.value = fort;
  o.geometry = T.m.geometry;
  o.position.copy(T.m.position);
  o.rotation.copy(T.m.rotation);
  o.scale.copy(T.m.scale);
  return o;
}
