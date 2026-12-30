// Ce qui jaillit pendant une attaque : étincelles, jet d'eau, bouffées (feu, fumée, vapeur, poussière), rayon,
// chaîne qui fouette. Peu de dessins, tous réutilisés.
import * as THREE from 'three';
import { mats, sol, scene, jour } from './base.js';
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  ZP = new THREE.Vector3(0, 0, 1),
  C = new THREE.Color(),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
const groupe = new THREE.Group();
groupe.frustumCulled = false;
export const effetsDans = (s) => {
  if (groupe.parent !== s) s.add(groupe);
}; // la scène du combat : la ville ou l'intérieur d'un bâtiment

/* ---------- Grains qui volent et s'étirent dans leur course : étincelles et gouttes ---------- */
function grains(n, mat, forme) {
  const m = new THREE.InstancedMesh(forme, mat, n),
    L = Array.from({ length: n }, () => ({ t: 9, fin: 0 }));
  m.frustumCulled = false;
  m.visible = false;
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, NUL);
    m.setColorAt(i, C.set('#fff'));
  }
  groupe.add(m);
  return { m, L, k: 0 };
}
const feux = grains(
    90,
    new THREE.MeshBasicMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    new THREE.OctahedronGeometry(1, 0),
  ),
  eaux = grains(
    260,
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
    new THREE.IcosahedronGeometry(1, 1),
  );
function lance(G, x, y, z, dir, { n, v, large, e, vie, g, long, couleurs, f = 1 }) {
  G.m.visible = true;
  for (let i = 0; i < n; i++) {
    const k = G.k++ % G.L.length,
      w = v * (0.6 + Math.random() * 0.7);
    Object.assign(G.L[k], {
      t: 0,
      fin: vie * (0.5 + Math.random()),
      x,
      y,
      z,
      vx: (dir.x + (Math.random() - 0.5) * large) * w,
      vy: (dir.y + (Math.random() - 0.5) * large) * w,
      vz: (dir.z + (Math.random() - 0.5) * large) * w,
      e: e * (0.5 + Math.random()),
      g,
      long,
    });
    G.m.setColorAt(k, C.set(couleurs[i % couleurs.length]).multiplyScalar(f));
  }
  G.m.instanceColor.needsUpdate = true;
}
function vole(G, dt) {
  if (!G.m.visible) return;
  let la = false;
  G.L.forEach((q, i) => {
    if (q.t > q.fin) {
      if (q.fin) {
        q.fin = 0;
        q.t = 9;
        G.m.setMatrixAt(i, NUL);
      }
      return;
    }
    la = true;
    q.t += dt;
    q.vy -= q.g * dt;
    const bas = sol(q.x, q.z) + q.e;
    q.x += q.vx * dt;
    q.z += q.vz * dt;
    q.y += q.vy * dt;
    if (q.y < bas) {
      q.y = bas;
      q.vy *= -0.25;
      q.vx *= 0.4;
      q.vz *= 0.4;
    }
    V.set(q.vx, q.vy, q.vz);
    const l = V.length(),
      e = q.e * Math.min(1, (q.fin - q.t) * 6);
    G.m.setMatrixAt(
      i,
      M4.compose(P.set(q.x, q.y, q.z), Q.setFromUnitVectors(ZP, V.divideScalar(l || 1)), S.set(e, e, e + l * q.long)),
    );
  });
  G.m.instanceMatrix.needsUpdate = true;
  G.m.visible = la;
}
const dirde = (cap, pente = 0) =>
  W.set(Math.sin(cap) * Math.cos(pente), Math.sin(pente), Math.cos(cap) * Math.cos(pente));
export const etincelles = (p, cap, o = {}) =>
  lance(feux, p.x, p.y, p.z, dirde(cap, o.pente ?? 0.4), {
    n: 14,
    v: 3,
    large: 1.8,
    e: 0.007,
    vie: 0.35,
    g: 7,
    long: 0.02,
    couleurs: ['#ffb040', '#ffe0a0', '#ff7018'],
    f: 2.4,
    ...o,
  });
export const jetEau = (p, dir, o = {}) =>
  lance(eaux, p.x, p.y, p.z, dir, {
    n: 4,
    v: 9,
    large: 0.05,
    e: 0.012,
    vie: 0.5,
    g: 5,
    long: 0.011,
    couleurs: ['#a8d4e6', '#d8f0f8', '#8cc0d8'],
    ...o,
  });
export const gerbeEau = (p, cap, o = {}) =>
  jetEau(p, dirde(cap, 0.5), { n: 40, v: 2.6, large: 1.9, e: 0.02, vie: 0.8, g: 9, long: 0.012, ...o });

/* ---------- Bouffées : des disques de bruit tournés vers l'œil ---------- */
const NB = 40,
  B = Array.from({ length: NB }, () => ({ t: 9, fin: 0 }));
let kb = 0;
const gb = new THREE.InstancedBufferGeometry(),
  pl = new THREE.PlaneGeometry(1, 1);
gb.index = pl.index;
gb.setAttribute('position', pl.attributes.position);
gb.setAttribute('uv', pl.attributes.uv);
const aP = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4),
  aC = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4),
  aT = new THREE.InstancedBufferAttribute(new Float32Array(NB * 2), 2);
gb.setAttribute('iP', aP);
gb.setAttribute('iC', aC);
gb.setAttribute('iT', aT);
gb.instanceCount = 0;
const nues = new THREE.Mesh(
  gb,
  new THREE.ShaderMaterial({
    uniforms: { lum: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader:
      'attribute vec4 iP,iC; attribute vec2 iT; varying vec2 u; varying vec4 c; varying vec2 q; void main(){ u=uv*2.-1.; c=iC; q=iT; vec4 e=viewMatrix*vec4(iP.xyz,1.); e.xy+=position.xy*iP.w; e.z+=iP.w*.2; gl_Position=projectionMatrix*e; }',
    fragmentShader: `uniform float lum; varying vec2 u; varying vec4 c; varying vec2 q; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float b(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 p=u*1.7+q.y*37.; p+=.5*vec2(b(p*1.7+q.x),b(p*1.7+9.-q.x)); float n=b(p*1.5-q.x*.8)*.55+b(p*3.4+q.x)*.3+b(p*7.1)*.15, r=length(u), a=smoothstep(1.,.25,r+(n-.5)*.95)*smoothstep(1.,.86,r); a*=smoothstep(0.,.08,q.x)*(1.-smoothstep(.35,1.,q.x)); if(a<.004) discard;
      vec3 k=c.rgb*(.62+.75*n)*lum; float feu=max(0.,-c.a); if(c.a<0.){ float v=clamp(a*1.5-q.x*1.1+n*.5-.25,0.,1.); vec3 f=mix(vec3(.5,.05,.01),vec3(2.,.8,.18),smoothstep(.1,.7,v)); f=mix(f,vec3(2.8,2.,.9),smoothstep(.75,1.,v)); k=mix(c.rgb*(.4+.5*n)*lum,f,smoothstep(.05,.3,v)); a*=feu; } else a*=c.a; gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a);
    }`,
  }),
);
nues.frustumCulled = false;
nues.renderOrder = 6;
nues.visible = false;
groupe.add(nues);
// op négatif : feu qui noircit
export function bouffee(
  p,
  { e0 = 0.1, e1 = 0.6, vie = 0.7, couleur = '#cbbfa8', op = 0.5, monte = 0.3, vx = 0, vz = 0, n = 1, large = 0 } = {},
) {
  for (let i = 0; i < n; i++)
    Object.assign(B[kb++ % NB], {
      t: 0,
      fin: vie * (0.75 + Math.random() * 0.5),
      x: p.x + (Math.random() - 0.5) * large,
      y: p.y + (Math.random() - 0.5) * large * 0.7,
      z: p.z + (Math.random() - 0.5) * large,
      e0,
      e1: e1 * (0.7 + Math.random() * 0.6),
      c: new THREE.Color(couleur),
      op,
      monte: monte * (0.6 + Math.random() * 0.8),
      vx,
      vz,
      g: Math.random(),
    });
  nues.visible = true;
}
function souffle(dt) {
  if (!nues.visible) return;
  let n = 0;
  for (const b of B) {
    if (b.t >= b.fin) continue;
    b.t += dt;
    const u = Math.min(1, b.t / b.fin),
      e = b.e0 + (b.e1 - b.e0) * (1 - (1 - u) ** 2.4);
    b.y += b.monte * dt;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    aP.setXYZW(n, b.x, b.y, b.z, e * 2);
    aC.setXYZW(n, b.c.r, b.c.g, b.c.b, b.op);
    aT.setXY(n++, u, b.g);
  }
  gb.instanceCount = n;
  aP.needsUpdate = aC.needsUpdate = aT.needsUpdate = true;
  nues.visible = n > 0;
}

/* ---------- Un rayon ---------- */
const rayon = new THREE.Mesh(
  new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5),
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(6, 0.35, 0.25),
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }),
);
rayon.visible = false;
rayon.frustumCulled = false;
groupe.add(rayon);
export function trait(a, b, r = 0.006) {
  rayon.visible = !!a;
  if (!a) return;
  V.copy(b).sub(a);
  const l = V.length();
  rayon.position.copy(a);
  rayon.quaternion.setFromUnitVectors(ZP, V.divideScalar(l));
  rayon.scale.set(r, r, l);
}

/* ---------- La chaîne : des maillons lourds qui suivent la main ---------- */
const NM = 17,
  PAS = 0.052;
let chaine = null,
  pts = null;
export function fouet(main, vers, dt, repos) {
  // main : où elle est tenue ; vers : où elle pend quand on la prend ; repos : à remettre droite
  if (!main) {
    if (chaine) chaine.visible = false;
    pts = null;
    return null;
  }
  if (!chaine) {
    const g = new THREE.TorusGeometry(0.021, 0.0068, 8, 14);
    g.scale(1, 1.62, 1);
    g.rotateX(Math.PI / 2);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    chaine = new THREE.InstancedMesh(g, mats.rouille, NM);
    chaine.castShadow = true;
    chaine.frustumCulled = false;
    groupe.add(chaine);
  }
  chaine.visible = true;
  if (!pts || repos)
    pts = Array.from({ length: NM + 1 }, (_, i) => {
      const p = main.clone().addScaledVector(vers, i * PAS);
      return { p, q: p.clone() };
    });
  const N = 4,
    h = Math.min(dt, 0.033) / N;
  for (let s = 0; s < N; s++) {
    for (let i = 1; i <= NM; i++) {
      const { p, q } = pts[i];
      V.copy(p).sub(q).multiplyScalar(0.997);
      q.copy(p);
      p.add(V);
      p.y -= 9.8 * h * h;
      const y = sol(p.x, p.z) + 0.012;
      if (p.y < y) {
        p.y = y;
        q.lerp(p, 0.5);
      }
    }
    for (let k = 0; k < 14; k++) {
      pts[0].p.copy(main);
      for (let i = 0; i < NM; i++) {
        const a = pts[i].p,
          b = pts[i + 1].p;
        V.copy(b).sub(a);
        const l = V.length() || 1e-4,
          f = (l - PAS) / l;
        if (i) {
          a.addScaledVector(V, f / 2);
          b.addScaledVector(V, -f / 2);
        } else b.addScaledVector(V, -f);
      }
    }
  }
  for (let i = 0; i < NM; i++) {
    V.copy(pts[i + 1].p)
      .sub(pts[i].p)
      .normalize();
    Q.setFromUnitVectors(ZP, V);
    if (i % 2) Q.multiply(new THREE.Quaternion().setFromAxisAngle(ZP, Math.PI / 2));
    chaine.setMatrixAt(
      i,
      M4.compose(
        P.copy(pts[i].p)
          .add(pts[i + 1].p)
          .multiplyScalar(0.5),
        Q,
        S.setScalar(1),
      ),
    );
  }
  chaine.instanceMatrix.needsUpdate = true;
  return pts[NM].p;
}
export function animeEffets(dt) {
  if (!groupe.parent) return;
  nues.material.uniforms.lum.value = groupe.parent === scene ? 1 - 0.82 * jour.nuit : 0.16;
  vole(feux, dt);
  vole(eaux, dt);
  souffle(dt);
}
export const rangeEffets = () => {
  trait(null);
  fouet(null);
};
