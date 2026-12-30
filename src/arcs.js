// Les arcs électriques des chantiers : rien de modelé. De courtes rafales, puis quelques secondes de silence, à des
// moments différents d'un chantier à l'autre.
// Tous les arcs tiennent dans un seul dessin. Leur tracé n'est calculé qu'à l'amorce ; éteints ou hors de vue, il
// ne reste rien à calculer ni à dessiner.
import * as THREE from 'three';
import { cam, sol, calme, etat } from './base.js';
// Par modèle : bornes [x, y, z], trajets [de, vers, grosseur] entre ces bornes ; `terre` : bornes d'où l'arc peut
// filer jusqu'au sol, et de quel côté
const SOURCES = {
  reacteur: {
    bornes: [
      [2.6, 3.6, 1.1],
      [2.6, 3.6, -1.7],
      [-3, 3, 1.7],
      [0.2, 2.8, 2],
      [1.24, 2.02, -0.5],
      [1.16, 2.6, -0.1],
    ],
    trajets: [
      [0, 1, 1.25],
      [0, 4, 1],
      [1, 4, 1],
      [3, 0, 1],
      [2, 3, 0.9],
      [1, 5, 0.8],
      [3, 5, 0.8],
    ],
    terre: [
      [0, 1.3, 0.9],
      [3, -0.4, 1.5],
      [2, -0.9, 1.1],
    ],
  },
};
const NOMBRE = 72,
  ECART = 0.36,
  VIE = calme ? 0.7 : 0.34; // jamais plus de trois éclats par seconde, tous chantiers confondus
const temps = { value: 0 },
  force = { value: 0 },
  nuit = { value: 0 },
  pixel = { value: 0.001 };
const g = new THREE.InstancedBufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
g.setIndex([0, 1, 2, 0, 2, 3]);
const champ = (n, t) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(NOMBRE * t), t);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(n, a);
    return a;
  },
  A = champ('a', 4),
  B = champ('b', 4),
  Q = champ('genre', 2);
g.instanceCount = 0;
export const arcs = new THREE.Mesh(
  g,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { t: temps, force, nuit, pixel },
    // a, b : les deux bouts d'un segment et leur grosseur ; genre : 0 segment, 1 lueur face à l'œil, 2 lueur posée
    // au sol ; et sa clarté
    vertexShader: `attribute vec4 a,b; attribute vec2 genre; uniform float t,pixel; varying vec2 q; varying float L,R,w,k,c;
    vec3 vit(vec3 p){ return p+.03*vec3(sin(p.y*8.+t*23.),sin(p.z*7.+t*19.),sin(p.x*9.+t*27.)); }
    void main(){ k=genre.x; c=genre.y; vec3 p; if(k<.5){ vec3 A=(viewMatrix*vec4(vit(a.xyz),1.)).xyz, B=(viewMatrix*vec4(vit(b.xyz),1.)).xyz, d=B-A; L=max(length(d),1e-4); d/=L; vec3 m=mix(A,B,position.x), s=normalize(cross(d,m)); w=max(mix(a.w,b.w,position.x),-m.z*pixel*.9); R=w*9.; q=vec2(mix(-w,L+w,position.x),position.y*R); p=A+d*q.x+s*q.y; }
      else { R=a.w; L=0.; w=0.; q=vec2(position.x*2.-1.,position.y); p=k<1.5?(viewMatrix*vec4(a.xyz,1.)).xyz+vec3(q*R,0.):(viewMatrix*vec4(a.xyz+vec3(q.x*R,0.,q.y*R),1.)).xyz; }
      gl_Position=projectionMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float force,nuit; varying vec2 q; varying float L,R,w,k,c;
    void main(){ vec3 v; if(k<.5){ float h=q.x<0.?-q.x:max(0.,q.x-L), d=length(vec2(h,q.y))/w, y=abs(q.y)/R; v=vec3(.78,.93,1.)*2.1*smoothstep(1.15,.45,d); if(h<=0.) v+=vec3(.16,.42,1.)*(.2+.18*nuit)*pow(max(0.,1.-y),2.5); }
      else { float d=max(0.,1.-length(q)); v=vec3(.2,.5,1.)*d*d*(k<1.5?.3+.2*nuit:.1+.24*nuit); }
      gl_FragColor=vec4(v*c*force,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }),
);
arcs.frustumCulled = false;
arcs.renderOrder = 4;
arcs.visible = false;

let L = [],
  cle = '',
  ne = -9;
const V = new THREE.Vector3(),
  boule = new THREE.Sphere(),
  champVu = new THREE.Frustum(),
  M = new THREE.Matrix4(),
  h = (a, b) => a + Math.random() * (b - a);
const silence = () => (calme ? h(50, 110) : h(3.5, 10)),
  rafale = () => (calme ? 1 : 1 + Math.floor(Math.random() * 3.4));
export const essaiArcs = { journal: [], sources: () => L.length }; // instants des dernières amorces
export function placeArcs(P) {
  // P : ouvrages terminés, [modèle, x, y, z, tour, échelle]
  P = P.filter(([m]) => SOURCES[m]);
  const c = JSON.stringify(P);
  if (c === cle) return;
  cle = c;
  arcs.visible = false;
  L = P.map(([m, X, Y, Z, ry, e]) => {
    const s = Math.sin(ry),
      k = Math.cos(ry),
      S = SOURCES[m],
      au = ([x, y, z]) => new THREE.Vector3(X + (x * k + z * s) * e, Y + y * e, Z + (z * k - x * s) * e);
    return {
      S,
      e,
      bornes: S.bornes.map(au),
      au,
      centre: new THREE.Vector3(X, Y + 2 * e, Z),
      a: temps.value + h(0.6, 5),
      reste: rafale(),
      av: -1,
    };
  });
}
let n = 0;
const met = (p, r, q, s, genre, clair) => {
  if (n >= NOMBRE) return;
  A.setXYZW(n, p.x, p.y, p.z, r);
  B.setXYZW(n, q.x, q.y, q.z, s);
  Q.setXY(n++, genre, clair);
};
// Une ligne brisée : on casse chaque moitié, de moins en moins fort
function brise(p, q, pas, ecart) {
  let P = [p, q];
  for (let k = 0; k < pas; k++, ecart *= 0.54) {
    const N = [P[0]];
    for (let i = 1; i < P.length; i++) {
      const l = P[i].distanceTo(P[i - 1]) * ecart * 2;
      N.push(
        P[i]
          .clone()
          .lerp(P[i - 1], h(0.38, 0.62))
          .add(V.set(h(-l, l), h(-l, l) * 0.8, h(-l, l))),
        P[i],
      );
    }
    P = N;
  }
  return P;
}
function trace(p, q, gros, e) {
  const P = brise(p, q, 4, 0.2),
    r = 0.013 * gros * e;
  for (let i = 1; i < P.length; i++) met(P[i - 1], r, P[i], r, 0, 1);
  for (let k = 1 + Math.floor(Math.random() * 2); k--;) {
    const i = 3 + Math.floor(Math.random() * 10),
      d = P[i + 1]
        .clone()
        .sub(P[i - 1])
        .normalize(),
      o = P[i]
        .clone()
        .addScaledVector(d, h(0.25, 0.7) * e)
        .add(V.set(h(-0.4, 0.4), h(-0.6, 0.15), h(-0.4, 0.4)).multiplyScalar(e)),
      F = brise(P[i], o, 2, 0.26);
    for (let j = 1; j < F.length; j++)
      met(F[j - 1], r * (1 - j * 0.17), F[j], r * (0.83 - j * 0.17), 0, 0.8 - j * 0.13);
  }
}
function amorce(o) {
  n = 0;
  const T = o.S.trajets,
    terre = Math.random() < 0.16;
  let i, p, q;
  if (terre) {
    const [b, dx, dz] = o.S.terre[Math.floor(Math.random() * o.S.terre.length)],
      [x, , z] = o.S.bornes[b];
    p = o.bornes[b];
    q = o.au([x + dx * h(0.6, 1.1), 0, z + dz * h(0.6, 1.1)]);
    q.y = sol(q.x, q.z) + 0.03;
    trace(p, q, 1, o.e);
  } else {
    do i = Math.floor(Math.random() * T.length);
    while (T.length > 1 && i === o.av);
    o.av = i;
    p = o.bornes[T[i][0]];
    q = o.bornes[T[i][1]];
    trace(p, q, T[i][2], o.e);
    if (Math.random() < 0.3) {
      const k = (i + 2) % T.length;
      trace(o.bornes[T[k][0]], o.bornes[T[k][1]], T[k][2] * 0.8, o.e);
    }
  }
  met(p, 0.42 * o.e, p, 0, 1, 1);
  met(q, 0.42 * o.e, q, 0, 1, terre ? 1.3 : 1);
  const m = p.clone().lerp(q, 0.5);
  met(m, 2.1 * o.e, m, 0, 1, 0.4);
  m.y = sol(m.x, m.z) + 0.1;
  met(m, 3.6 * o.e, m, 0, 2, 1);
  g.instanceCount = n;
  for (const a of [A, B, Q]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * a.itemSize);
    a.needsUpdate = true;
  }
}
export function animeArcs(t, haut, noir) {
  temps.value = t;
  if (!L.length) return;
  if (arcs.visible) {
    const u = (t - ne) / VIE;
    if (u >= 1) arcs.visible = false;
    else force.value = Math.min(1, u / 0.14) * (1 - u) ** 1.4 * (0.86 + 0.14 * Math.sin(t * 47)) * (calme ? 0.6 : 1);
  }
  for (const o of L)
    if (t >= o.a) {
      if (t - ne < ECART) {
        o.a = ne + ECART + Math.random() * 0.1;
        continue;
      }
      if (
        cam.position.distanceTo(o.centre) > 130 ||
        !champVu
          .setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
          .intersectsSphere(boule.set(o.centre, 4.5 * o.e))
      ) {
        o.a = t + h(0.6, 1.6);
        continue;
      }
      amorce(o);
      ne = t;
      arcs.visible = true;
      force.value = 0;
      nuit.value = noir;
      pixel.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / haut;
      essaiArcs.journal.push(t);
      if (essaiArcs.journal.length > 400) essaiArcs.journal.shift();
      if (--o.reste > 0) o.a = t + h(ECART + 0.02, 0.75);
      else {
        o.reste = rafale();
        o.a = t + silence() * (etat.leger ? 2 : 1);
      }
    }
}
