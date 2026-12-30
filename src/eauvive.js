// L'eau vive : bassins (rides, reflets, écume sous les chutes), jets qui retombent et gouttes. Tout est calculé en direct, rien n'est modelé.
// L'eau n'a pas de lumière à elle : `jour` est ce que l'heure éclaire, `ciel` et `zenith` ce qui s'y reflète, `feux` les torches du rempart.
import * as THREE from 'three';
const FEUX = 24,
  temps = { value: 0 },
  jour = { value: new THREE.Color() },
  vive = { value: new THREE.Color() },
  astre = { value: new THREE.Vector3(0, 1, 0) },
  lueur = { value: new THREE.Color() },
  ciel = { value: new THREE.Color() },
  zenith = { value: new THREE.Color() },
  haut = { value: 800 };
const feux = { value: Array.from({ length: FEUX }, () => new THREE.Vector3(0, -999, 0)) },
  flamme = { value: 0 },
  LUM = { t: temps, jour, astre, lueur, ciel, zenith, feux, flamme };
const BRUIT = `float al(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(al(i),al(i+vec2(1.,0.)),f.x),mix(al(i+vec2(0.,1.)),al(i+vec2(1.,1.)),f.x),f.y); }`,
  CHUTES = 12;
const PRES = 8,
  reflets = (
    F,
  ) => `uniform float t,flamme; uniform vec3 jour,astre,lueur,ciel,zenith,feux[${F}]; vec3 chaud;      // chaud : ce que les feux proches versent sur l'eau
vec3 reflet(vec3 n,vec3 v){ vec3 r=reflect(-v,n); return mix(ciel,zenith,smoothstep(0.,.65,r.y)); }
vec3 eclats(vec3 w,vec3 n,vec3 v,float fin){ chaud=vec3(0.); vec3 r=reflect(-v,n), c=lueur*pow(max(0.,dot(r,astre)),fin)*2.; if(flamme>0.) for(int i=0;i<${F};i++){ vec3 l=feux[i]-w; float d=dot(l,l); if(d<900.){ chaud+=vec3(1.,.5,.2)*flamme*max(0.,l.y*inversesqrt(d))*6.5/(3.+d); c+=vec3(1.,.42,.1)*flamme*pow(max(0.,dot(r,l*inversesqrt(d))),36.)*34./(12.+d); } } return c; }`,
  REFLET = reflets(FEUX),
  REFLET8 = reflets(PRES);
// Une eau dormante de la ville ne regarde que les huit feux les plus proches d'elle, tous feux confondus ; les douves gardent les torches du rempart
const DORMANTES = new Set(),
  P0 = new THREE.Vector3(),
  siens = () => ({ value: Array.from({ length: PRES }, () => new THREE.Vector3(0, -999, 0)) });
const dormante = (o) => {
  DORMANTES.add(o);
  return o;
};
function feuxProches(L) {
  for (const o of DORMANTES) {
    let q = o;
    while (q.parent) q = q.parent;
    if (!q.isScene) {
      DORMANTES.delete(o);
      continue;
    }
    o.getWorldPosition(P0);
    const d = ([x, y, z]) => (x - P0.x) ** 2 + (y - P0.y) ** 2 + (z - P0.z) ** 2,
      k = L.slice().sort((a, b) => d(a) - d(b));
    o.material.uniforms.feux.value.forEach((q, i) => (k[i] ? q.set(...k[i]) : q.set(0, -999, 0)));
  }
}
// Bassin rond : r rayon, chutes [[x, z]] en coordonnées du bassin
export function bassin(r, { chutes = [], fond = '#0d4a5c', clair = '#3f9fae' } = {}) {
  const c = Array.from({ length: CHUTES }, (_, i) => new THREE.Vector2(...(chutes[i] || [99, 99])));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...LUM,
      feux: siens(),
      r: { value: r },
      chutes: { value: c },
      fond: { value: new THREE.Color(fond) },
      clair: { value: new THREE.Color(clair) },
    },
    vertexShader:
      'varying vec2 p; varying vec3 w; void main(){ p=vec2(position.x,-position.y); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `uniform float r; uniform vec3 fond,clair; uniform vec2 chutes[${CHUTES}]; varying vec2 p; varying vec3 w; ${REFLET8} ${BRUIT}
      float h(vec2 q){ float s=(br(q*3.+vec2(t*.5,t*.3))+br(q*6.3-vec2(t*.6,-t*.45))*.5)*.05; for(int i=0;i<${CHUTES};i++){ float d=distance(q,chutes[i]); if(d<2.) s+=sin(d*34.-t*9.)*exp(-d*4.2)*.03; } return s; }
      float maille(vec2 q){ q*=4.; float a=1.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.3+t*.8),cos(q.x*1.1-t*.7))*.6; a=min(a,abs(sin(q.x)*sin(q.y+float(i)))); } return pow(1.-a,9.); }
      void main(){ float e=.012; float k=h(p); vec3 n=normalize(vec3(-(h(p+vec2(e,0.))-k)/e*.55,1.,-(h(p+vec2(0.,e))-k)/e*.55)), v=normalize(cameraPosition-w);
        float bord=smoothstep(r,r*.55,length(p)), fr=.04+.96*pow(1.-max(0.,dot(n,v)),4.); vec3 c=mix(clair,fond,bord*.8+.1); c+=clair*maille(p+n.xz*.3)*.4*(1.-bord*.5); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.3); vec3 e8=eclats(w,n,v,140.); c*=jour+chaud;
        c=mix(c,reflet(n,v),clamp(fr*.8,0.,1.)); c+=e8;
        float ec=0.; for(int i=0;i<${CHUTES};i++){ float d=distance(p,chutes[i]); ec=max(ec,smoothstep(.24,.03,d+br(p*17.+t*2.5)*.13)); } ec=max(ec,smoothstep(r-.09,r,length(p)+br(p*9.-t*.6)*.07)*.35);
        c=mix(c,vec3(.86,.9,.92)*(jour+chaud),ec*.8); gl_FragColor=vec4(c,1.); }`,
  });
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m);
  o.rotation.x = -Math.PI / 2;
  return dormante(o);
}
// Jets : [x0, y0, z0, x1, y1, z1, élan vers le haut, grosseur]
const eauJet = (teinte) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { t: temps, jour: vive, lueur, astre, teinte },
    vertexShader:
      'attribute vec3 q; varying vec3 u,n,v; void main(){ u=q; vec4 m=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*normal); v=cameraPosition-m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }',
    fragmentShader: `uniform float t; uniform vec3 jour,lueur,astre,teinte; varying vec3 u,n,v; ${BRUIT}
    void main(){ float s=sqrt(u.x), a=br(vec2(u.y*7.+u.z*13.,s*9.-t*5.5)), b=br(vec2(u.y*15.+u.z*5.,s*24.-t*11.)), f=abs(dot(normalize(n),normalize(v)));
      float o=.34+.5*a+.3*b-.2; o*=mix(1.,smoothstep(.25,.75,a+b*.5),smoothstep(.45,1.,u.x)); o*=smoothstep(0.,.05,u.x)*(.45+.55*(1.-f)); 
      vec3 c=mix(vec3(.42,.6,.66),vec3(.92,.96,.97),clamp(a*.6+b*.6+(1.-f)*.3,0.,1.))*teinte*jour; c+=lueur*pow(max(0.,dot(reflect(-astre,normalize(n)),normalize(v))),24.)*.6; gl_FragColor=vec4(c,clamp(o*1.25,0.,.92)); }`,
  });
const goutte = (teinte) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: temps, jour: vive, haut, teinte },
    vertexShader:
      'attribute vec4 q; uniform float t,haut; varying float a; void main(){ float k=fract(t*q.w+q.z); vec3 p=position; float g=q.z*39.; p.xz+=vec2(cos(g),sin(g))*q.x*k; p.y+=q.y*4.*k*(1.-k); a=smoothstep(0.,.08,k)*(1.-k); vec4 m=viewMatrix*modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.028/-m.z,1.,5.); }',
    fragmentShader:
      'uniform vec3 jour,teinte; varying float a; void main(){ float d=smoothstep(.5,.15,length(gl_PointCoord-.5)); gl_FragColor=vec4(vec3(.88,.94,.96)*teinte*jour,d*a*.85); }',
  });
const MATIERES = new Map(),
  matiere = (c) => {
    if (!MATIERES.has(c)) {
      const v = { value: new THREE.Color(c) };
      MATIERES.set(c, [eauJet(v), goutte(v)]);
    }
    return MATIERES.get(c);
  };
export function jets(L, teinte = '#fff') {
  const [filet, perle] = matiere(teinte);
  const P = [],
    N = [],
    Q = [],
    I = [],
    G = [],
    GQ = [],
    M = 18,
    C = 7,
    o = new THREE.Group(),
    T = new THREE.Vector3(),
    X = new THREE.Vector3(),
    Y = new THREE.Vector3();
  L.forEach(([x0, y0, z0, x1, y1, z1, elan = 0.1, gros = 0.035], j) => {
    const base = P.length / 3,
      y = (s) => y0 + elan * s - (y0 + elan - y1) * s * s;
    X.set(z1 - z0, 0, x0 - x1).normalize();
    if (!X.lengthSq()) X.set(1, 0, 0);
    for (let i = 0; i <= M; i++) {
      const s = i / M;
      T.set(x1 - x0, elan - 2 * (y0 + elan - y1) * s, z1 - z0).normalize();
      Y.crossVectors(T, X);
      const g = gros * (0.8 + 0.7 * s * s);
      for (let k = 0; k <= C; k++) {
        const a = (k / C) * Math.PI * 2,
          c = Math.cos(a),
          d = Math.sin(a),
          n = [X.x * c + Y.x * d, X.y * c + Y.y * d, X.z * c + Y.z * d];
        P.push(x0 + (x1 - x0) * s + n[0] * g, y(s) + n[1] * g, z0 + (z1 - z0) * s + n[2] * g);
        N.push(...n);
        Q.push(s, k / C, j);
        if (i < M && k < C) {
          const b = base + i * (C + 1) + k;
          I.push(b, b + 1, b + C + 1, b + 1, b + C + 2, b + C + 1);
        }
      }
    }
    for (let k = 0; k < 12; k++) {
      G.push(x1, y1 + 0.01, z1);
      GQ.push(
        0.1 + ((k * 0.37) % 1) * 0.16,
        0.1 + ((k * 0.71) % 1) * 0.16,
        (k * 0.618 + j * 0.29) % 1,
        1.3 + ((k * 0.43) % 1) * 0.8,
      );
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3));
  g.setIndex(I);
  const m = new THREE.Mesh(g, filet);
  m.renderOrder = 2;
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.Float32BufferAttribute(G, 3));
  h.setAttribute('q', new THREE.Float32BufferAttribute(GQ, 4));
  const p = new THREE.Points(h, perle);
  p.renderOrder = 3;
  p.frustumCulled = false;
  o.add(m, p);
  return o;
}
const tour = (n, f, d = 0) =>
  Array.from({ length: n }, (_, i) => f(Math.cos(((i + d) / n) * 6.2832), Math.sin(((i + d) / n) * 6.2832)));
// La fontaine des Thermes : deux vasques qui débordent dans le grand bassin
export function thermes() {
  const o = new THREE.Group(),
    z = 0.3,
    a = tour(8, (c, s) => [c * 0.77, 1.585, z + s * 0.77, c * 1.3, 0.63, z + s * 1.3, 0.1, 0.036]),
    b = tour(6, (c, s) => [c * 0.35, 2.07, z + s * 0.35, c * 0.55, 1.62, z + s * 0.55, 0.04, 0.024], 0.5),
    h = tour(5, (c, s) => [c * 0.02, 2.05, z + s * 0.02, c * 0.22, 2.08, z + s * 0.22, 0.95, 0.02], 0.2);
  const met = (r, y, L) => {
    const x = bassin(r, { chutes: L.map((q) => [q[3], q[5] - z]), clair: '#58b9c4', fond: '#11617a' });
    x.position.set(0, y, z);
    o.add(x);
  };
  met(1.7, 0.625, a);
  met(0.72, 1.605, b);
  met(0.36, 2.07, h);
  o.add(jets([...a, ...b, ...h]));
  return o;
}
// L'autel de la Pluie bénite : l'eau dormante de ses bassines, et les dernières gouttes qui y tombent avec de petits ronds.
// Bassines [x, y, z, rayon] ; gouttes [bassine, x, y du bec, z, période, départ]
const BASSINES = [
    [0.1, 0.872, -0.43, 0.272],
    [0.86, 0.212, 0.45, 0.38],
    [-1.09, 0.186, -0.11, 0.15],
    [-0.2, 0.086, 0.02, 0.238],
  ],
  GOUTTES = [
    [0, 0.19, 1.57, -0.265, 2.9, 0.1],
    [0, -0.03, 1.595, -0.27, 4.7, 0.6],
    [1, 0.9, 0.575, 0.335, 1.7, 0.35],
    [2, -1.1, 0.6, -0.128, 2.3, 0.8],
    [3, -0.2, 0.29, -0.115, 3.7, 0.45],
  ];
export function eauBenite(lent) {
  const o = new THREE.Group(),
    k = lent ? 3 : 1,
    P = [],
    U = [],
    R = [],
    G1 = [],
    G2 = [],
    I = [],
    N = 28,
    de = (i, j) => {
      const g = GOUTTES.filter((q) => q[0] === i)[j];
      return g ? [g[1] - BASSINES[i][0], g[3] - BASSINES[i][2], g[4] * k, g[5]] : [9, 9, 1, 0];
    };
  BASSINES.forEach(([x, y, z, r], i) => {
    const b = P.length / 3;
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * 6.28319,
        c = j ? Math.cos(a) * r : 0,
        s = j ? Math.sin(a) * r : 0;
      P.push(x + c, y, z + s);
      U.push(c, s);
      R.push(r);
      G1.push(...de(i, 0));
      G2.push(...de(i, 1));
      if (j) I.push(b, b + (j % N) + 1, b + j);
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [n, L, t] of [
    ['position', P, 3],
    ['p0', U, 2],
    ['r0', R, 1],
    ['g1', G1, 4],
    ['g2', G2, 4],
  ])
    g.setAttribute(n, new THREE.Float32BufferAttribute(L, t));
  g.setIndex(I);
  o.add(
    dormante(
      new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: { ...LUM, feux: siens() },
          vertexShader:
            'attribute vec2 p0; attribute float r0; attribute vec4 g1,g2; varying vec2 p; varying float r; varying vec4 a,b; varying vec3 w; void main(){ p=p0; r=r0; a=g1; b=g2; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
          fragmentShader: `varying vec2 p; varying float r; varying vec4 a,b; varying vec3 w; ${REFLET8} ${BRUIT}
      float rond(vec2 q,vec4 g){ float s=fract(t/g.z+g.w)*g.z, d=distance(q,g.xy), e=d-.24*s; return (sin(e*95.)*exp(-e*e*900.)*exp(-s*2.1)+.7*exp(-d*d*1400.)*sin(s*22.)*exp(-s*7.))*smoothstep(0.,.04,s); }
      float h(vec2 q){ return (br(q*6.+t*.25)+br(q*13.-t*.3)*.4)*.0035+(rond(q,a)+rond(q,b))*.0042; }
      void main(){ float e=.004, k=h(p); vec3 n=normalize(vec3(-(h(p+vec2(e,0.))-k)/e,1.,-(h(p+vec2(0.,e))-k)/e)), v=normalize(cameraPosition-w); float bord=smoothstep(r,r*.5,length(p));
        vec3 g=eclats(w,n,v,90.), c=mix(vec3(.085,.08,.055),vec3(.028,.05,.05),bord)*(jour+chaud*1.6); c=mix(c,min(reflet(n,v),vec3(.9)),clamp(.02+.7*pow(1.-max(0.,dot(n,v)),4.),0.,.6)); c+=g*.07/(1.+g)+vec3(.022,.012,.005)*flamme*(1.2-bord); c+=vec3(.75,.82,.84)*jour*clamp((rond(p,a)+rond(p,b))*.3,0.,.3); gl_FragColor=vec4(c,1.); }`,
        }),
      ),
    ),
  );
  // la goutte gonfle au bec, tombe, et quatre éclats sautent
  const D = [],
    T = [];
  GOUTTES.forEach(([i, x, y, z, d, f]) => {
    for (let j = 0; j < 5; j++) {
      D.push(x, y, z);
      T.push(BASSINES[i][1], d * k, f, j);
    }
  });
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(D, 3));
  gg.setAttribute('q', new THREE.Float32BufferAttribute(T, 4));
  const m = new THREE.Points(
    gg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: temps, jour: vive, haut },
      vertexShader: `attribute vec4 q; uniform float t,haut; varying float a; void main(){ float s=fract(t/q.y+q.z)*q.y, h=position.y-q.x, f=sqrt(h/4.9), r=q.y-s; vec3 p=position; float d=.013;
      if(q.w<.5){ float u=max(0.,f-r); p.y-=4.9*u*u; a=smoothstep(f+.9,f+.1,r); d*=.5+.5*a; } else { float g=q.w*1.9+floor(t/q.y+q.z)*2.3; p=vec3(position.x+cos(g)*s*.22,q.x+(.75+.2*fract(g))*s-4.9*s*s,position.z+sin(g)*s*.22); a=step(q.x,p.y)*smoothstep(.2,.02,s); d=.007; }
      vec4 m=viewMatrix*modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=a>0.?clamp(d*projectionMatrix[1][1]*haut/-m.z,1.6,16.):0.; a*=smoothstep(26.,12.,-m.z); }`,
      fragmentShader:
        'uniform vec3 jour; varying float a; void main(){ vec2 p=gl_PointCoord-.5; float l=length(p); if(l>.5) discard; gl_FragColor=vec4(mix(vec3(.62,.74,.78),vec3(1.1),smoothstep(.1,-.3,p.y+p.x*.5))*jour,a*smoothstep(.5,.3,l)*.9); }',
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  o.add(m);
  return o;
}
export const refleteFeux = (L) => feux.value.forEach((q, i) => (L[i] ? q.set(...L[i]) : q.set(0, -999, 0)));
const C = new THREE.Color();
let vuA = 0;
export function animeEau(t, H, { dir, feux: f }, soleil, { haut: h, bas: b }, L, vise) {
  if (f > 0) feuxVus(L, vise);
  if (f > 0 && Math.abs(t - vuA) > 0.7) {
    vuA = t;
    feuxProches(L);
  }
  temps.value = t;
  haut.value = H;
  astre.value.copy(dir);
  ciel.value.copy(b.value);
  zenith.value.copy(h.value);
  flamme.value = f;
  lueur.value.copy(soleil.color).multiplyScalar(soleil.intensity / 4.2);
  jour.value.copy(ciel.value).add(zenith.value).multiplyScalar(0.3);
  jour.value.add(C.copy(soleil.color).multiplyScalar((soleil.intensity * dir.y) / Math.PI));
  const j = jour.value,
    l = 0.3 * j.r + 0.59 * j.g + 0.11 * j.b;
  j.lerp(C.setScalar(l), 0.5);
  vive.value.copy(j);
  j.multiplyScalar(Math.min(1, 0.4 + 0.75 * l)); // dans le noir, l'eau dormante rend encore moins que le sol, l'eau qui jaillit reste claire
}

/* ---------- Matières d'eau pour les modèles : filets qui coulent, surfaces qui bougent. La couleur vient du modèle ---------- */
const POSE = `vec4 l=vec4(position,1.); vec3 nn=normal;
#ifdef USE_INSTANCING
  l=instanceMatrix*l; nn=mat3(instanceMatrix)*nn;
#endif
  vec4 q=modelMatrix*l; w=q.xyz; n=normalize(mat3(modelMatrix)*nn); c0=color; gl_Position=projectionMatrix*viewMatrix*q;`;
export const jet = new THREE.ShaderMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: { t: temps, jour: vive, lueur, astre },
  vertexShader: `varying vec2 u; varying vec3 w,n,c0; void main(){ u=uv; ${POSE} }`,
  fragmentShader: `uniform float t; uniform vec3 jour,lueur,astre; varying vec2 u; varying vec3 w,n,c0; ${BRUIT}
    // Nappes : u de 10 à 99, brins fins qui se rompent en gouttes ; u de 100 à 114, lame qui se déchire en tombant ; de 200 à 214, lame pleine dans une goulotte. v vaut 1 à la buse et 0 au sol.
    float brins(float U,float s){ float id=floor(U), h=al(vec2(id,3.7)), k=al(vec2(id,9.1)), e=fwidth(U)*.8+.004, l=mix(.13,.03,sqrt(s))*(.55+.8*k), c=abs(fract((s-t*1.15)*(8.+5.*h)+h*17.)-.5)*2., j=mix(1.35,.34,smoothstep(.1,.7,s+k*.2)), x=abs(fract(U)-.5-(h-.5)*.55*s-.05*sin(s*19.-t*6.+h*40.)*s);
      l*=mix(1.,sqrt(max(0.,1.-c*c/(j*j))),smoothstep(.15,.6,s)); return (1.-smoothstep(max(0.,l-e),l+e,x))*min(1.,l/e)*(1.-smoothstep(j-.12,j,c))*(.92-.3*s)*(.65+.35*k); }
    float lame(float U,float s,float p){ float n=br(vec2(U*.9,s*6.-t*4.6))*.62+br(vec2(U*2.6+7.,s*17.-t*11.))*.46, q=mix(.02,.56,smoothstep(.1,1.,s)*p); return smoothstep(q,q+.34,n)*.86*smoothstep(0.,1.4,U)*smoothstep(14.,12.6,U); }
    void main(){ vec3 v=normalize(cameraPosition-w);
      if(u.x>9.){ float r=1.-u.y, m=step(99.,u.x), p=step(199.,u.x), k=m>.5?lame(u.x-100.-100.*p,r,1.-p):brins(u.x-10.,r); if(k<.01) discard; float ec=br(vec2(u.x*1.7,r*9.-t*7.))*br(vec2(u.x*4.+3.,r*21.-t*15.)); vec3 c=mix(c0*1.1,vec3(.93,.97,1.),m>.5?smoothstep(.2,.55,ec)*.6:.45); gl_FragColor=vec4(c*jour,k); return; }
      float s=1.-u.y, a=br(vec2(u.x*9.+floor(w.x*3.),s*5.-t*7.)), b=br(vec2(u.x*22.,s*15.-t*17.)), f=abs(dot(normalize(n),v));
      float o=smoothstep(.12,.62,a*.75+b*.45)*(.55+.45*(1.-f)); vec3 c=mix(c0*.85,vec3(.97,1.,1.),clamp(a*.55+b*.5-.1,0.,1.)*.75)*jour; c+=lueur*pow(max(0.,dot(reflect(-astre,normalize(n)),v)),20.)*.5;
      gl_FragColor=vec4(c,clamp(.16+o,0.,.93)); }`,
});
// L'eau des modèles (piscine, mares, douves) partage une seule matière : elle reçoit les douze feux les plus proches de l'endroit regardé, qui s'éteignent en douceur en bout de liste
const VUS = 12,
  vus = { value: Array.from({ length: VUS }, () => new THREE.Vector4(0, -999, 0, 0)) };
function feuxVus(L, v) {
  const d = L.map((q) => [(q[0] - v.x) ** 2 + (q[2] - v.z) ** 2, q]).sort((a, b) => a[0] - b[0]),
    m = Math.sqrt(d[Math.min(VUS, d.length - 1)]?.[0] ?? 1) || 1;
  vus.value.forEach((q, i) => {
    const e = d[i];
    if (e) q.set(...e[1], Math.min(1, 4 * (1 - Math.sqrt(e[0]) / m)));
    else q.set(0, -999, 0, 0);
  });
}
export const flot = new THREE.ShaderMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
  uniforms: { ...LUM, vus },
  vertexShader: `varying vec3 w,n,c0; void main(){ ${POSE} }`,
  fragmentShader: `uniform vec4 vus[${VUS}]; varying vec3 w,n,c0; ${REFLET} ${BRUIT}
    float h(vec2 q){ return (br(q*2.2+vec2(t*.55,t*.35))+br(q*5.1-vec2(t*.7,-t*.5))*.5+br(q*11.+vec2(-t*.9,t*.8))*.22)*.07; }
    float maille(vec2 q){ q*=2.6; float a=1.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.3+t*.9),cos(q.x*1.1-t*.8))*.6; a=min(a,abs(sin(q.x)*sin(q.y+float(i)))); } return pow(1.-a,8.); }
    void main(){ vec2 p=w.xz; float d=distance(cameraPosition,w), e=.02+d*.0012, k=h(p), g=1./(1.+d*.02); vec3 m=normalize(vec3(-(h(p+vec2(e,0.))-k)/e*.75*g,1.,-(h(p+vec2(0.,e))-k)/e*.75*g)), v=normalize(cameraPosition-w);
      vec3 e0=mix(c0,vec3(dot(c0,vec3(.3,.5,.2))),.35*clamp((c0.b-c0.r)*8.,0.,1.)), c=e0*mix(.5,1.05,clamp(k*9.,0.,1.)); c+=e0*maille(p+m.xz*.25)*.45*g; c=mix(c,vec3(.8,.84,.82),smoothstep(.74,.92,br(p*3.1+vec2(t*.4,-t*.3))*.7+br(p*13.-t*.5)*.3)*.3*g);
      vec3 feu=vec3(0.); if(flamme>0.) for(int i=0;i<${VUS};i++){ vec3 l=vus[i].xyz-w; float q=dot(l,l); if(q<400.) feu+=vec3(1.,.5,.2)*flamme*vus[i].w*max(0.,l.y*inversesqrt(q))*3.2/(3.+q); } c*=jour+feu;
      float fr=.03+.97*pow(1.-max(0.,dot(m,v)),4.); c=mix(c,reflet(m,v),clamp(fr*.8,0.,.85)); c+=eclats(w,m,v,90.)*(.4+.6*g); gl_FragColor=vec4(c,1.); }`,
});
