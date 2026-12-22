// Essai 3, personnages : corps et clips Rocketbox (MIT, Microsoft), marche de zombie 100STYLE (CC BY 4.0, Ian Mason). Code jetable.
import * as THREE from 'three';
import { scene, pieces, charge } from './base.js';
import IC from '../assets/personnages/clips.json'; import IP from '../assets/personnages/corps.json'; import * as C from './corps.js';

export const HOMMES = IP.groupes.hommes, FEMMES = IP.groupes.femmes, ZOMBIES = IP.groupes.zombies; export const corps = {}; const BRAS = [IC.os.indexOf('L Clavicle'), IC.os.indexOf('R Clavicle'), IC.os.indexOf('L Thigh')], NO = IC.os.length, PA = IC.pa, TYPES = { float32: Float32Array, uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array };
const demi = THREE.DataUtils.toHalfFloat, de = (b, T, o, n) => new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * T.BYTES_PER_ELEMENT));
const fois = (a, b, o) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; };
const poseT = new Float64Array(NO * 3), poseR = Array.from({ length: NO }, () => new Float64Array(9)), RL = new Float64Array(9);
function rotation(x, y, z, w, o) { o[0] = 1 - 2 * (y * y + z * z); o[1] = 2 * (x * y - z * w); o[2] = 2 * (x * z + y * w); o[3] = 2 * (x * y + z * w); o[4] = 1 - 2 * (x * x + z * z); o[5] = 2 * (y * z - x * w); o[6] = 2 * (x * z - y * w); o[7] = 2 * (y * z + x * w); o[8] = 1 - 2 * (x * x + y * y); }
// Les clips sont des rotations : chaque corps garde ses propres proportions
function squelette(I, sexe, zombie) {
  const noms = Object.keys(IC.clips).filter((n) => n[0] === (zombie ? 'z' : sexe)).flatMap((n) => zombie ? [n, n + '~bas', n + '~un'] : [n]), lignes = noms.reduce((s, n) => s + IC.clips[n.split('~')[0]].n, 0), T = new Uint16Array(lignes * NO * 12), clips = {}, rest = I.rest, ech = rest[0][7] / IC.H[zombie ? 'm' : sexe]; let L = 0;
  const RR = rest.map((m) => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]), RT = rest.map((m) => [m[3], m[7], m[11]]), LT = rest.map((m, b) => { const p = PA[b]; if (p < 0) return [0, 0, 0]; const d = [0, 1, 2].map((k) => RT[b][k] - RT[p][k]); return [0, 1, 2].map((k) => RR[p][k] * d[0] + RR[p][3 + k] * d[1] + RR[p][6 + k] * d[2]); }), S = new Float64Array(9);
  for (const n of noms) {
    const [vrai, bras] = n.split('~'), K = IC.clips[vrai], q = de(C.clips, Int16Array, K.o, K.n * NO * 4), p = de(C.clips, Float32Array, K.o + K.n * NO * 8, K.n * 3); const A = bras && IC.clips[/marche/.test(n) ? 'm_walk_slow_01' : 'm_idle_neutral_01'], qA = A && de(C.clips, Int16Array, A.o, A.n * NO * 4); clips[n.slice(2)] = { l: L, n: K.n, ips: K.ips, v: K.v * ech };
    if (A) for (let f = 0; f < K.n; f++) for (let b = BRAS[0]; b < BRAS[bras === 'un' ? 1 : 2]; b++) { const i = (f * NO + b) * 4, j = (Math.floor(f / K.n * A.n) * NO + b) * 4; let d = 0; for (let k = 0; k < 4; k++) d += q[i + k] * qA[j + k]; const s = d < 0 ? -1 : 1; for (let k = 0; k < 4; k++) q[i + k] = q[i + k] * .16 + s * qA[j + k] * .84; }   // bras qui pendent : ceux d'une marche ou d'un repos ordinaires
    for (let f = 0; f < K.n; f++, L++) for (let b = 0; b < NO; b++) {
      const i = (f * NO + b) * 4, m = Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1, a = PA[b], R = poseR[b]; rotation(q[i] / m, q[i + 1] / m, q[i + 2] / m, q[i + 3] / m, a < 0 ? R : RL);
      if (a < 0) for (let k = 0; k < 3; k++) poseT[k] = (k === 1 ? RT[0][1] : RT[0][k]) + p[f * 3 + k] * ech - (zombie && k === 1 ? .016 : 0); else { const P = poseR[a]; fois(P, RL, R); for (let k = 0; k < 3; k++) poseT[b * 3 + k] = poseT[a * 3 + k] + P[k * 3] * LT[b][0] + P[k * 3 + 1] * LT[b][1] + P[k * 3 + 2] * LT[b][2]; }
      const Z = RR[b], o = (L * NO + b) * 12; for (let r = 0; r < 3; r++) { let t = poseT[b * 3 + r]; for (let c = 0; c < 3; c++) { S[r * 3 + c] = R[r * 3] * Z[c * 3] + R[r * 3 + 1] * Z[c * 3 + 1] + R[r * 3 + 2] * Z[c * 3 + 2]; t -= S[r * 3 + c] * RT[b][c]; T[o + r * 4 + c] = demi(S[r * 3 + c]); } T[o + r * 4 + 3] = demi(t); }
    }
  }
  const os = new THREE.DataTexture(T, NO * 3, lignes, THREE.RGBAFormat, THREE.HalfFloatType); os.needsUpdate = true; return { os, clips, T };
}
export async function chargeCorps() {
  await Promise.all(Object.keys(IP.corps).map(async (n) => {
    const I = IP.corps[n], t = {}; for (const [k, [o, l, ty]] of Object.entries(I.tab)) t[k] = de(C[n], TYPES[ty], o, l); const z = ZOMBIES.includes(n), sexe = /Female/.test(n) ? 'f' : 'm', sq = squelette(I, sexe, z);
    const [carte, relief] = await Promise.all([charge(C[n + '_t'], true, false), charge(C[n + '_n'], false, false)]); for (const x of [carte, relief]) x.flipY = true; corps[n] = { ...I, t, ...sq, z, mat: matiere(sq.os, carte, relief, z, I.ancres.tete.p[1] - .112), prof: profondeur(sq.os, carte), cache: new Map() };
  }));
}
const DEFORME = `attribute vec4 jo,we,aA; attribute vec3 aB; uniform sampler2D osT;
  void une(int l0,int l1,float k,float p,inout vec4 r0,inout vec4 r1,inout vec4 r2){ for(int i=0;i<4;i++){ float w=we[i]*p; if(w<.004) continue; int c=int(jo[i])*3; float w0=w*(1.-k),w1=w*k;
      r0+=texelFetch(osT,ivec2(c,l0),0)*w0+texelFetch(osT,ivec2(c,l1),0)*w1; r1+=texelFetch(osT,ivec2(c+1,l0),0)*w0+texelFetch(osT,ivec2(c+1,l1),0)*w1; r2+=texelFetch(osT,ivec2(c+2,l0),0)*w0+texelFetch(osT,ivec2(c+2,l1),0)*w1; } }
  vec4 r0,r1,r2; void osse(){ r0=r1=r2=vec4(0.); float m=aA.w; if(m<.999) une(int(aA.x),int(aA.y),aA.z,1.-m,r0,r1,r2); if(m>.001) une(int(aB.x),int(aB.y),aB.z,m,r0,r1,r2); }`;
const BRUIT = `float hq(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float bq(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z); } float fb(vec3 p){ return bq(p)*.5+bq(p.zxy*2.13+4.)*.27+bq(p.yzx*4.37+9.)*.15+bq(p*9.1)*.08; }`;
function matiere(os, map, normalMap, z, oeil) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(.9, .9), roughness: .82, alphaTest: .42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.osT = { value: os };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DEFORME}\nattribute vec4 aTeinte,acc; varying vec4 vTe,vAcc; varying vec3 vR;`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nosse(); objectNormal=vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal));')
      .replace('#include <begin_vertex>', 'vec4 pp=vec4(position,1.); vec3 transformed=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp)); vTe=aTeinte; vAcc=acc; vR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vTe,vAcc; varying vec3 vR; ${BRUIT}`)
      .replace('#include <map_fragment>', `if(vAcc.a>.5) diffuseColor=vec4(vAcc.rgb*(.72+.36*bq(vR*38.)+.2*bq(vR*vec3(140.,30.,140.))),1.);
        else { vec4 t=texture2D(map,vMapUv); float meche=step(.5714,vMapUv.x)*step(vMapUv.y,.25), tissu=smoothstep(.7,.95,t.a)*(1.-meche); vec3 g=vR+vTe.a*7.; float n1=fb(g*7.),n2=fb(g*vec3(46.,22.,46.)),n3=fb(g*2.6);
          t.rgb*=mix(vec3(1.),vTe.rgb,tissu*.8); float l=dot(t.rgb,vec3(.3,.55,.15));
          ${z ? `float yx=vR.y-(${(oeil || 1.6).toFixed(4)}), creux=exp(-(pow((abs(vR.x)-.033)/.026,2.)+pow(yx/.021,2.)))*step(0.,vR.z)*(1.-tissu); vec3 mort=mix(vec3(.74,.8,.6),vec3(.6,.56,.52),n3);
          t.rgb=mix(t.rgb,l*mort,mix(.82,.3,tissu)); t.rgb*=mix(.72,.6,tissu)*(1.-.75*creux); t.rgb*=mix(1.,.55+.8*n2,.6);
          float bouche=exp(-(vR.x*vR.x/.0035+pow((yx+.085)/.075,2.)))*step(0.,vR.z), sang=smoothstep(.54,.66,n1*.72+n2*.28+.34*bouche+.08*smoothstep(.9,1.4,vR.y)-.05+.09*vTe.a), troue=smoothstep(.6,.625,fb(g*vec3(9.,5.,9.)+3.))*tissu; t.rgb=mix(t.rgb,mort*vec3(.3,.26,.2)*(.5+n2),troue*.92); t.rgb=mix(t.rgb,vec3(.075,.014,.009)*(.55+n2),sang*.9*(1.-meche)); t.rgb*=mix(1.,.62+.5*n3,tissu); t.rgb*=mix(1.,.45,meche);` : ''}
          float bas=smoothstep(.75,.0,vR.y), sale=clamp(smoothstep(.38,.75,n1)*.28+bas*(.35+.5*n2)+smoothstep(.45,.7,n3)*.16,0.,1.); vec3 terre=vec3(.21,.15,.095); t.rgb=mix(t.rgb,mix(t.rgb*vec3(.78,.68,.56),terre,.3+.45*bas),sale*mix(.45,.95,tissu)*(1.-meche)); t.rgb*=mix(1.,.8+.4*n2,tissu*.5);
          diffuseColor*=t; if(meche<.5) diffuseColor.a=1.; }`)
      .replace('#include <normal_fragment_maps>', 'if(vAcc.a<.5){\n#include <normal_fragment_maps>\n}');
  }; m.customProgramCacheKey = () => 'corps' + z + (z ? oeil : ''); return m;
}
function profondeur(os, map) {
  const m = new THREE.MeshDepthMaterial({ map, alphaTest: .42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.osT = { value: os }; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DEFORME}\nattribute vec4 acc; varying float vAc;`).replace('#include <begin_vertex>', 'osse(); vAc=acc.a; vec4 pp=vec4(position,1.); vec3 transformed=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAc;').replace('#include <map_fragment>', 'vec4 t=texture2D(map,vMapUv); diffuseColor.a=(vAc>.5||step(.5714,vMapUv.x)*step(vMapUv.y,.25)<.5)?1.:t.a;'); }; return m;
}

/* ---------- Métier : des habits ordinaires, un seul signe, une teinte à peine marquée ---------- */
const lanceA = ['m_lance', 'maing', 'umbrella_idle_01'], batonA = ['m_baton', 'maing', 'umbrella_idle_01'];
export const METIERS = {
  basic: { nom: ['Habitant', 'Habitante'], porte: [], geste: ['idle_neutral_03', 'idle_dust_01'], dit: 'donne un coup de main', teinte: '#d8d2c8' },
  collec: { nom: ['Fouineur', 'Fouineuse'], porte: [['fouineur_dos', 'dos']], outil: [], geste: ['crouch_gestic'], dit: 'trie sa dernière fouille', teinte: '#e0c8a0' },
  guardian: { nom: ['Gardien', 'Gardienne'], porte: [['bouclier', 'bras', 'idle_neutral_01']], geste: ['idle_neutral_01', 'idle_look_around_01'], dit: 'surveille la rue', teinte: '#c4c8d0' },
  hunter: { nom: ['Éclaireur', 'Éclaireuse'], porte: [['jumelles', 'torse']], geste: ['idle_look_around_01', 'idle_neutral_03'], dit: 'scrute les dunes', teinte: '#c0cca0' },
  tamer: { nom: ['Apprivoiseur', 'Apprivoiseuse'], porte: [['laisse', 'taille']], geste: ['crouch_idle'], dit: 'cajole son bichon maltais', teinte: '#e0b8a4' },
  tech: { nom: ['Technicien', 'Technicienne'], porte: [['ceinture_outils', 'taille']], geste: ['work_table'], dit: 'bricole à son établi', teinte: '#a8bcd0' },
  survivalist: { nom: ['Ermite', 'Ermite'], porte: [['gros_sac', 'dos']], outil: [['m_livre', 'maing', 'umbrella_idle_01']], geste: ['umbrella_idle_01'], dit: 'relit son manuel de survie', teinte: '#c8c098' },
};
const ALBEDO = { bois: [.42, .3, .19], boisf: [.3, .22, .16], tole: [.42, .43, .43], rouille: [.36, .15, .08], peint: [.62, .5, .44], brique: [.4, .2, .14], beton: [.62, .58, .5], toile: [.62, .58, .5], peau: [.9, .88, .84], noir: [.02, .02, .02], lueur: [2.2, 1.35, .5], eclat: [1, 1, 1] };
const lit = THREE.DataUtils.fromHalfFloat, borne = (v, a, b) => Math.max(a, Math.min(b, v)); function os0(c, clip, b) { const o = (c.clips[clip].l * NO + b) * 12, m = []; for (let i = 0; i < 12; i++) m.push(lit(c.T[o + i])); return m; }
export const ROLES = { shaman: ['Chaman', 'Chamane', 'Chaman'], guide: ['Guide de l’Outre-Monde', 'Guide de l’Outre-Monde'], cata: ['Responsable de la Catapulte', 'Responsable de la Catapulte'] };
export function habille(nom, metier = null, mode = 'porte', role = '') {
  const c = corps[nom], cle = [metier, mode, role].join(); if (c.cache.has(cle)) return c.cache.get(cle); const T = c.t, W = METIERS[metier] || { porte: [] }; let equip = mode === 'travail' && W.outil ? W.outil : mode === 'veille' ? [lanceA, ...W.porte.filter((e) => e[1] !== 'bras')] : W.porte; if (role === 'shaman') equip = [...equip.filter((e) => e[1] !== 'torse'), ['amulettes', 'torse']];
  const n = T.pos.length / 3, L = equip.flatMap(([p, a, g]) => pieces['acc_' + p].map((x) => ({ ...x, a, ref: g, p0: p }))), ns = n + L.reduce((s, x) => s + x.g.attributes.position.count, 0), pos = new Float32Array(ns * 3), nor = new Float32Array(ns * 3), uv = new Float32Array(ns * 2), jo = new Uint8Array(ns * 4), we = new Uint8Array(ns * 4), acc = new Float32Array(ns * 4), idx = Array.from(T.idx);
  pos.set(T.pos); for (let i = 0; i < T.nor.length; i++) nor[i] = T.nor[i] / 127; for (let i = 0; i < T.uv.length; i++) uv[i] = T.uv[i] / 65535; jo.set(T.jo); we.set(T.we); let o = n;
  for (const { g, n: mat, a, ref, p0 } of L) {
    const A = c.ancres[a], P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, al = ALBEDO[mat], s = [1, 1, 1]; if (a === 'torse') { s[0] = borne(A.d[0] / .165, .85, 1.25) * 1.03; s[2] = borne(A.d[1] / .115, .9, 1.5) * 1.04; } else if (a === 'taille') { s[0] = borne(A.d[0] / .16, .7, 1.35) * .985; s[2] = borne(A.d[1] / .115, .7, 1.5) * .985; } else if (p0 === 'bouclier') s[0] = s[1] = s[2] = .72;
    const m = ref ? os0(c, ref, A.os) : null, j = A.p, jm = m && [0, 1, 2].map((r) => m[r * 4] * j[0] + m[r * 4 + 1] * j[1] + m[r * 4 + 2] * j[2] + m[r * 4 + 3]);
    for (let i = 0; i < P.count; i++) {
      let p = [P.getX(i) * s[0], P.getY(i) * s[1], P.getZ(i) * s[2]], q = [N.getX(i), N.getY(i), N.getZ(i)];
      if (m) { const d = p.map((v, r) => v + jm[r] - m[r * 4 + 3]); p = [0, 1, 2].map((k) => m[k] * d[0] + m[4 + k] * d[1] + m[8 + k] * d[2]); q = [0, 1, 2].map((k) => m[k] * q[0] + m[4 + k] * q[1] + m[8 + k] * q[2]); } else p = p.map((v, r) => v + j[r]);
      pos.set(p, (o + i) * 3); nor.set(q, (o + i) * 3); jo[(o + i) * 4] = A.os; we[(o + i) * 4] = 255; const cl = K ? [K.getX(i), K.getY(i), K.getZ(i)] : [1, 1, 1]; acc.set([cl[0] * al[0], cl[1] * al[1], cl[2] * al[2], 1], (o + i) * 4);
    } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); o += P.count;
  }
  const G = { index: new THREE.BufferAttribute(new Uint16Array(idx), 1), position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3), uv: new THREE.BufferAttribute(uv, 2), jo: new THREE.BufferAttribute(jo, 4), we: new THREE.BufferAttribute(we, 4, true), acc: new THREE.BufferAttribute(acc, 4) }; c.cache.set(cle, G); return G;
}
const boule = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.1);
export class Troupe {
  constructor(nom, n = 1) {
    this.nom = nom; this.c = corps[nom]; const a = (k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * k).fill(k === 4 ? 1 : 0), k); b.setUsage(THREE.DynamicDrawUsage); return b; }; this.a = { aA: a(4), aB: a(3), aTeinte: a(4) }; this.m = new THREE.InstancedMesh(new THREE.BufferGeometry(), this.c.mat, n); this.m.customDepthMaterial = this.c.prof; this.m.castShadow = this.m.receiveShadow = true; this.geos = new Map(); this.m.setMatrixAt(0, new THREE.Matrix4());
    if (n === 1) this.m.boundingSphere = boule.clone(); else this.m.frustumCulled = false; scene.add(this.m);
  }
  tenue(...x) { const cle = x.join(); if (this.cle === cle) return; this.cle = cle; if (!this.geos.has(cle)) { const G = habille(this.nom, ...x), g = new THREE.BufferGeometry(); g.setIndex(G.index); for (const [k, v] of Object.entries(G)) if (k !== 'index') g.setAttribute(k, v); for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, v); g.boundingSphere = boule; this.geos.set(cle, g); } this.m.geometry = this.geos.get(cle); }
  teinte(i, c, graine) { this.a.aTeinte.setXYZW(i, c.r, c.g, c.b, graine); this.a.aTeinte.needsUpdate = true; }
  ligne(clip, s) { const K = this.c.clips[clip], f = (((s * K.ips) % K.n) + K.n) % K.n, a = Math.floor(f); return [K.l + a, K.l + (a + 1) % K.n, f - a]; }
  anime(i, clip, s, clip2 = clip, s2 = s, mix = 0) { this.a.aA.setXYZW(i, ...this.ligne(clip, s), mix); this.a.aB.setXYZ(i, ...this.ligne(clip2, s2)); this.a.aA.needsUpdate = this.a.aB.needsUpdate = true; }
}

/* ---------- Le bichon ---------- */
export class Chien {
  constructor() {
    this.g = new THREE.Group(); this.u = { t: { value: 0 }, v: { value: 0 } };
    for (const { g, n } of pieces.chien) { const m = new THREE.MeshStandardMaterial(n === 'peau' ? { color: '#cdc6ba', vertexColors: true, roughness: .95, side: THREE.DoubleSide } : n === 'noir' ? { color: '#0a0806', roughness: .3 } : { vertexColors: true, roughness: .7 }); m.onBeforeCompile = (s) => { s.uniforms.t = this.u.t; s.uniforms.v = this.u.v; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t,v;').replace('#include <begin_vertex>', `vec3 transformed=position; { float ja=smoothstep(.2,.02,position.y), sg=sign(position.x)*sign(position.z); transformed.z+=sin(t*13.+(sg>0.?0.:3.14))*ja*.07*v; transformed.y+=abs(sin(t*13.))*.018*v; float qu=smoothstep(-.19,-.27,position.z)*step(.24,position.y); transformed.x+=sin(t*(9.+v*4.))*qu*.07; float te=smoothstep(.12,.24,position.z)*step(.27,position.y); transformed.y+=sin(t*1.7)*te*.012; transformed.x+=sin(t*.9)*te*.02; }`); }; const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; this.g.add(k); }
    this.g.scale.setScalar(.95); scene.add(this.g); this.p = new THREE.Vector3(); this.ry = 0;
  }
  suis(x, y, z, ry, dt, t, libre) {
    const dx = x - this.p.x, dz = z - this.p.z, d = Math.hypot(dx, dz); if (!this.la || d > 12) { this.p.set(x, y, z); this.ry = ry; this.la = true; } const v = d > .12 ? Math.min(3.2, d * 2.4) : 0; if (v) { this.p.x += dx / d * v * dt; this.p.z += dz / d * v * dt; } this.p.y = y; const but = v > .25 ? Math.atan2(dx, dz) : ry; let e = but - this.ry; e = Math.atan2(Math.sin(e), Math.cos(e)); this.ry += e * Math.min(1, dt * 7);
    this.u.t.value = t + (libre || 0); this.u.v.value += ((v > .25 ? 1 : 0) - this.u.v.value) * Math.min(1, dt * 6); this.g.position.copy(this.p); this.g.rotation.y = this.ry;
  }
}

/* ---------- Surbrillance d'un personnage survolé ---------- */
const halos = new Map(), teinteH = { value: 0 };
export function haloCorps(T, fort) {
  if (!halos.has(T.nom)) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { osT: { value: T.c.os }, k: teinteH }, vertexShader: `${DEFORME} varying vec3 n,v; void main(){ osse(); vec4 pp=vec4(position,1.); vec3 p=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp)), q=vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal)); vec4 e=modelViewMatrix*vec4(p+q*.004,1.); n=normalMatrix*q; v=-e.xyz; gl_Position=projectionMatrix*e; }`, fragmentShader: 'varying vec3 n,v; uniform float k; void main(){ float f=1.-abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(vec3(1.,.74,.38)*(.07+.5*f*f)*k,1.); }' }); halos.set(T.nom, new THREE.Mesh(new THREE.BufferGeometry(), m)); halos.get(T.nom).frustumCulled = false; }
  const o = halos.get(T.nom); teinteH.value = fort; o.geometry = T.m.geometry; o.position.copy(T.m.position); o.rotation.copy(T.m.rotation); o.scale.copy(T.m.scale); return o;
}
