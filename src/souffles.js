// Les souffles des chantiers terminés : fumées, vapeurs, gaz, jets d'acide, bombes à eau et le petit nuage de la Pluie bénite.
// Rien n'est modelé : toutes les bouffées tiennent dans un seul dessin, déplacées par la carte graphique.
import * as THREE from 'three';
import { jets } from './eauvive.js';
import { pieces, mats, solVu } from './base.js';
import { vent } from './atmosphere.js';
const temps = { value: 0 }, clair = { value: new THREE.Color() }, feux = { value: 0 }, brise = { value: 1 }, brume = { value: new THREE.Color() }, dens = { value: 0 }, astre = { value: new THREE.Vector3(0, 1, 0) }, NOMBRE = 640;
const BRUIT = `float al(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(al(i),al(i+vec2(1.,0.)),f.x),mix(al(i+vec2(0.,1.)),al(i+vec2(1.,1.)),f.x),f.y); }`;
const SORTIE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const nuees = new THREE.Group();

/* ---------- D'où sort quoi. [x, y, z départ, x, y, z chemin parcouru, taille au départ, taille à la fin, durée, couleur, opacité, bouffées, dispersion, rougi par le feu] ---------- */
const SUIE = '#5d5650', FUMEE = '#a39b92', VAPEUR = '#eceae4', POISON = '#a57fc4', ACIDE = '#a9c53c';
const cinq = (y, z, X, f) => X.map((x, i) => f(x, y, z, i));
const SOUFFLES = {
  cantine: [[-3.3, 4, -1.68, .3, 2.6, 0, .2, .95, 6, FUMEE, .6, 11], [-2.78, 1.12, 1.18, 0, 1.35, .15, .32, .7, 3.2, VAPEUR, .62, 12, .16, .5]],                   // le poêle et la marmite
  cremato: [[0, 4.6, -.75, .5, 3.4, 0, .34, 1.5, 6, SUIE, .8, 15], [2.2, .85, .97, 0, 1.5, 0, .3, .75, 2.8, FUMEE, .45, 11, .42], [0, 1.25, 1.05, 0, 1.3, .55, .18, .55, 2.6, SUIE, .5, 6, .1, 1]],      // la cheminée du four, le gril, la gueule du four
  laboratoire: [[-2.1, 4.6, -1.4, .3, 2.3, 0, .2, .85, 6, FUMEE, .5, 9], [2.9, 1.5, 2.45, 0, 1.6, .1, .26, .75, 3.6, VAPEUR, .55, 10, .16, .5], [2.95, .7, .75, 0, 1.3, .35, .2, .5, 2.6, FUMEE, .4, 6, .12, 1], [-.95, 1.25, 1.55, 0, .75, 0, .07, .26, 2.6, '#8fd6b4', .55, 6, .05], [1, 1.35, .32, 0, .7, .1, .07, .26, 2.4, '#d79a86', .5, 6, .04]],      // cheminée, alambic, foyer, fioles
  pluie: [[0, 1.05, 0, 0, 3.7, 0, .28, 1.05, 5, '#c9ccd2', .42, 12, .06, 1]],                                                                            // la fumée du feu nourrit le nuage
  hamame: [[2.95, 3.5, -1.4, .3, 2.8, 0, .3, 1.25, 6, VAPEUR, .55, 11]],
  manufacture: [[2.75, 5.6, -.9, .4, 3, 0, .3, 1.4, 6, SUIE, .7, 13]],
  brasier: [[0, 2.7, 0, .5, 4.4, 0, .5, 2, 6.5, SUIE, .75, 18, .12, 1]],                                                                                 // « beaucoup de fumée »
  feu_joie: [[0, 2.9, 0, .5, 4, 0, .55, 1.9, 6, FUMEE, .5, 14, .2, 1]],
  thermes: [[0, .75, .3, 0, 1.3, 0, .45, 1, 5, VAPEUR, .26, 14, 1.35]],
  pulverisateur: cinq(.95, 1.84, [-1.47, -.85, .05, .94, 1.65], (x, y, z, i) => [x, y, z, 0, .55, 1.9, .08, .7, 2.2, [VAPEUR, '#d9b6cf', VAPEUR, '#b9d8b4', VAPEUR][i], .52, 8]),      // la vapeur et ses « amusants produits chimiques »
  p_vaporisateur: [...cinq(.47, 1.02, [-.58, -.29, 0, .29, .58], (x, y, z) => [x, y, z, x * .5, .75, 3, .06, .8, 1.9, VAPEUR, .34, 10]), [.02, 1.9, -.97, .2, 1.6, 0, .12, .55, 4, FUMEE, .5, 7]],
  p_neurotoxine: [[.53, 1.45, 1.95, 0, -.35, 4.6, .22, 1.7, 3.6, POISON, .5, 22, .04]],
  p_acide: [[0, .1, 2.8, 0, 1.1, 0, .3, .7, 3, ACIDE, .5, 13, .5]],
  aqua: [-1, 1].flatMap((s) => [[s * 2.76, 1.95, 2.33, s * .9, -.7, 3.6, .1, .85, 1.3, VAPEUR, .5, 11], [s * 3.68, .1, 5.8, s * .3, 1, .7, .35, 1.1, 2.4, VAPEUR, .5, 9, .22]]),
  pluviocanons: [-1, 1].map((s) => [s * .87, 1.83, .95, s * .35, -1.2, 2.2, .1, .75, 1.7, VAPEUR, .36, 9]),
};
// Les filets d'acide : [départ, arrivée, élan], du bec à la flaque
const ACIDES = [[-.55, 2.6, .5], [0, 3.05, .62], [.5, 2.7, .42]].map(([x, z, e]) => [0, 1.37, 1.02, x, .04, z, e, .04]);

/* ---------- Les bouffées ---------- */
const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
const champ = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NOMBRE * 4), 4); g.setAttribute(n, a); return a; }, OU = champ('ou'), VA = champ('va'), QUOI = champ('quoi'), TON = champ('ton'); g.instanceCount = 0;
const bouffees = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: temps, clair, feux, brise, brume, dens },
  // ou : départ et phase ; va : chemin et durée ; quoi : tailles, opacité, rougi ; ton : couleur et graine
  vertexShader: `attribute vec4 ou,va,quoi,ton; uniform float t,brise; varying vec2 p; varying float u,a,s,d; varying vec3 c; varying float feu;
    void main(){ p=position.xy; s=ton.w; u=fract(t/va.w+ou.w); float jet=length(va.xz)/max(length(va.xyz),.01), k=mix(u,1.-pow(1.-u,2.6),smoothstep(.35,.9,jet)), r=mix(quoi.x,quoi.y,pow(u,.7));
      vec3 o=ou.xyz+va.xyz*k; o+=vec3(sin(t*.7+s*40.),0.,cos(t*.6+s*31.))*.16*r*u; o.x+=brise*u*u*.55*quoi.y;
      vec4 m=viewMatrix*vec4(o,1.); d=-m.z; float w=s*20.+u*(s>.5?1.1:-1.1); m.xy+=mat2(cos(w),sin(w),-sin(w),cos(w))*p*r; p=mat2(cos(w),sin(w),-sin(w),cos(w))*p; gl_Position=projectionMatrix*m;
      a=quoi.z*smoothstep(0.,.1,u)*pow(1.-u,1.15)*smoothstep(.4,1.6,d); c=ton.rgb; feu=quoi.w*exp(-u*4.5); }`,
  fragmentShader: `uniform vec3 clair,brume; uniform float t,feux,dens; varying vec2 p; varying float u,a,s,d,feu; varying vec3 c; ${BRUIT}
    void main(){ float l=length(p); if(l>1.) discard; vec2 q=p*1.5+s*37.; float n=br(q+vec2(0.,-t*.35))*.6+br(q*2.3-vec2(t*.2,t*.5))*.4, f=smoothstep(1.,.1,l+(n-.5)*.9)*(.55+.75*n)*a; if(f<.004) discard;
      vec3 k=c*clair*(.72+.5*(p.y*.5+.5)*n+.2*n); k+=vec3(1.,.33,.07)*feu*(.25+.75*feux)*(.6-.4*p.y); k=mix(k,brume,1.-exp(-dens*dens*d*d)); gl_FragColor=vec4(k,min(1.,f)); ${SORTIE} }` })); bouffees.frustumCulled = false; bouffees.renderOrder = 3; nuees.add(bouffees);

/* ---------- Bombes à eau : une boule part de la tourelle, retombe devant le rempart et éclate ---------- */
const BOMBE = 190, gb = new THREE.BufferGeometry(), bombes = new THREE.Points(gb, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: temps, clair },
  // de, vers : départ (et phase), arrivée (et rang de la goutte) ; six secondes entre deux tirs
  vertexShader: `attribute vec4 de,vers; uniform float t; varying float a; float h(float x){ return fract(sin(x*91.7)*4375.5); }
    void main(){ float T=fract(t/6.+de.w)*6., i=vers.w, vol=1.5, e=T-vol; vec3 o=normalize(vec3(h(i),h(i+7.),h(i+13.))-.5+1e-4), p; float q=i<60.?0.:h(i+3.)*h(i+4.)*.3, k=clamp((T-q)/vol,0.,1.); p=mix(de.xyz,vers.xyz,k); p.y+=k*(1.-k)*5.2;
      p+=o*(i<60.?.2*h(i+9.):.06+q*.9); p.y-=q*q*4.; a=step(q,T)*step(e,0.)*(1.-q*2.2); float r=i<60.?.085:.022+.03*h(i+2.); if(e>0.){ float v=1.4+h(i+21.)*3.; p=vers.xyz+vec3(o.x,0.,o.z)*v*e*(1.6-e); p.y=max(vers.y+.02,vers.y+(.8+h(i+5.)*h(i+6.)*5.)*e-4.9*e*e); a=smoothstep(.85,.1,e)*(p.y>vers.y+.03?1.:.35); r=.016+.035*h(i+2.); }
      vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=a>0.?clamp(r*projectionMatrix[1][1]*700./-m.z,1.5,46.):0.; }`,
  fragmentShader: `uniform vec3 clair; varying float a; void main(){ vec2 p=gl_PointCoord-.5; float l=length(p); if(l>.5||a<=0.) discard; gl_FragColor=vec4(mix(vec3(.5,.68,.74),vec3(.95,.99,1.),smoothstep(.1,-.4,p.y+p.x*.4))*clair,a*smoothstep(.5,.3,l)*.8); ${SORTIE} }` })); bombes.frustumCulled = false; bombes.renderOrder = 3; bombes.visible = false; nuees.add(bombes);

/* ---------- Pluie bénite : un petit nuage calculé en volume, sa pluie fine et ses éclaboussures ---------- */
const NUAGE = [3.5, 1.7, 3.1], ondee = new THREE.Group(); ondee.visible = false; nuees.add(ondee);
{ const m = new THREE.Mesh(new THREE.BoxGeometry(...NUAGE), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { t: temps, clair, feux, oeil: { value: new THREE.Vector3() }, astre: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t,feux; uniform vec3 clair,oeil,astre; varying vec3 p; const vec3 B=vec3(${NUAGE.map((v) => (v / 2).toFixed(3))});
      float h(vec3 q){ q=fract(q*.3183099+.1); q*=17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); } float b(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float boule(vec3 q,vec3 c,float r){ return 1.-length((q-c)*vec3(1.,1.25,1.))/r; }
      // quelques masses rondes au ventre plat, rongées par un bruit qui roule sur lui-même
      float forme(vec3 q){ float f=max(max(boule(q,vec3(-.15,.0,.0),.95),boule(q,vec3(.75,-.2,.2),.78)),max(boule(q,vec3(-.95,-.25,-.1),.7),boule(q,vec3(.2,-.2,-.75),.72))); return min(f,(q.y+.72)*2.2); }
      float dense(vec3 q){ float f=forme(q); if(f<-.5) return 0.; vec3 s=q+vec3(t*.05,-t*.07,t*.03); return clamp((f-.06+(b(s*2.6)-.5)*.75+(b(s*6.1+t*.06)-.5)*.34)*3.4,0.,1.); }
      void main(){ vec3 d=normalize(p-oeil), i=1./d, a=(-B-oeil)*i, c=(B-oeil)*i, m0=min(a,c), m1=max(a,c); float n=max(0.,max(m0.x,max(m0.y,m0.z))), f=min(m1.x,min(m1.y,m1.z)), pas=(f-n)/18., x=n+pas*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5), T=1.; vec3 L=vec3(0.);
        for(int k=0;k<18;k++){ vec3 q=oeil+d*x; float v=dense(q); if(v>.01){ float o=1.-exp(-v*pas*6.5), l=exp(-max(0.,dense(q+astre*.34))*1.7), bas=smoothstep(-.75,.45,q.y); L+=T*o*(clair*mix(vec3(.2,.23,.29),vec3(.92,.92,.9),l*bas*bas)+vec3(1.,.36,.09)*(.05+.2*feux)*(1.-bas)*exp(-dot(q.xz,q.xz)*1.4)); T*=1.-o; if(T<.03) break; } x+=pas; }
        if(T>.985) discard; gl_FragColor=vec4(L/(1.-T),1.-T); ${SORTIE} }` })); m.position.y = 5.1; m.renderOrder = 4; m.onBeforeRender = (r, s, c) => { m.worldToLocal(m.material.uniforms.oeil.value.copy(c.position)); m.material.uniforms.astre.value.copy(astre.value).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -ondee.rotation.y); }; ondee.add(m);
  const N = 190, r = new THREE.InstancedBufferGeometry(), A = new Float32Array(N * 4), E = [], Q = []; r.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); r.setIndex([0, 1, 2, 0, 2, 3]);
  for (let k = 0; k < N; k++) { const a = k * 2.39996, d = .42 + 1.05 * Math.sqrt((k + .5) / N); A.set([Math.cos(a) * d * 1.12, Math.sin(a) * d, (k * .618) % 1, .8 + (k * .37 % 1) * .4], k * 4); if (k % 2) { E.push(Math.cos(a) * d * 1.12, .04, Math.sin(a) * d); Q.push((k * .71) % 1, .8 + (k * .37 % 1) * .4); } }
  r.setAttribute('q', new THREE.InstancedBufferAttribute(A, 4)); r.instanceCount = N;
  const pluie = new THREE.Mesh(r, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: temps, clair },
    vertexShader: 'attribute vec4 q; uniform float t; varying vec2 u; varying float a; void main(){ float k=fract(t*1.25*q.w+q.z), y=4.55*(1.-k); vec3 w=(modelMatrix*vec4(q.x,y,q.y,1.)).xyz, v=cameraPosition-w; vec2 f=normalize(v.xz+vec2(1e-4)); float d=length(v); w+=vec3(f.y,0.,-f.x)*position.x*max(.009,d*.0009); w.y+=position.y*min(.42,4.6-y); u=position.xy; a=smoothstep(0.,.08,k)*min(1.,9./d+.25); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `uniform vec3 clair; varying vec2 u; varying float a; void main(){ gl_FragColor=vec4(vec3(.86,.95,1.)*(clair*1.15+.05),a*(1.-abs(u.x))*(1.-u.y)); ${SORTIE} }` })); pluie.frustumCulled = false; pluie.renderOrder = 3; ondee.add(pluie);
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(E, 3)); e.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2));
  const eclats = new THREE.Points(e, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: temps, clair }, vertexShader: 'attribute vec2 q; uniform float t; varying float a; void main(){ float k=fract(t*2.5*q.y+q.x), i=float(gl_VertexID)+floor(t*2.5*q.y+q.x)*17., g=i*2.4; vec3 p=position+vec3(cos(g),0.,sin(g))*.09*k; p.y+=.5*k*(1.-k); a=1.-k; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(16./-m.z,1.,5.); }', fragmentShader: `uniform vec3 clair; varying float a; void main(){ gl_FragColor=vec4(vec3(.85,.95,1.)*clair,a*.8*smoothstep(.5,.2,length(gl_PointCoord-.5))); ${SORTIE} }` })); eclats.frustumCulled = false; eclats.renderOrder = 3; ondee.add(eclats); }

/* ---------- Mise en place : seulement quand la liste des ouvrages terminés change ---------- */
export const debouche = () => { pieces.p_acide = pieces.p_acide.filter((q) => q.m !== mats.jet); };      // les gouttes blanches du modèle laissent la place aux vrais filets d'acide
let cle = '', acide = null; const C = new THREE.Color();
export function souffles(L) {       // L : ouvrages terminés, [modèle, x, y, z, tour, échelle]
  L = L.filter(([m]) => SOUFFLES[m] || m === 'w_tourelle_eau'); const neuve = JSON.stringify(L); if (neuve === cle) return; cle = neuve;
  const A = [], D = [], V = []; let n = 0; ondee.visible = false; if (acide) { nuees.remove(acide); acide.children.forEach((o) => o.geometry.dispose()); acide = null; }
  for (const [m, X, Y, Z, ry, e] of L) {
    const s = Math.sin(ry), c = Math.cos(ry), au = (x, y, z) => [X + (x * c + z * s) * e, Y + y * e, Z + (z * c - x * s) * e];
    for (const [x, y, z, dx, dy, dz, t0, t1, vie, coul, o, nb, r = 0, feu = 0] of SOUFFLES[m] || []) { C.set(coul); for (let i = 0; i < nb && n < NOMBRE; i++, n++) { const a = i * 2.39996, d = r * Math.sqrt((i + .5) / nb); OU.setXYZW(n, ...au(x + Math.cos(a) * d, y, z + Math.sin(a) * d), (i * .618034 + n * .013) % 1); VA.setXYZW(n, (dx * c + dz * s) * e, dy * e, (dz * c - dx * s) * e, vie * (.9 + .2 * (i * .37 % 1))); QUOI.setXYZW(n, t0 * e, t1 * e, o, feu); TON.setXYZW(n, C.r, C.g, C.b, (n * .7548777) % 1); } }
    if (m === 'pluie') { ondee.visible = true; ondee.position.set(X, Y, Z); ondee.rotation.y = ry; }
    if (m === 'p_acide') A.push(...ACIDES.map(([x, y, z, x1, y1, z1, ...q]) => [...au(x, y, z), ...au(x1, y1, z1), ...q]));
    if (m === 'w_tourelle_eau') { const [x, , z] = au(.1, 0, 10.6), de = au(.1, 4.65, .3), y = solVu(x, z), ph = V.length / 4 * .37 % 1; for (let i = 0; i < BOMBE; i++) { D.push(...de, ph); V.push(x, y, z, i); } }
  }
  for (const a of [OU, VA, QUOI, TON]) a.needsUpdate = true; g.instanceCount = n; if (A.length) nuees.add(acide = jets(A, '#b9e03a'));
  bombes.visible = D.length > 0; if (D.length) { gb.setAttribute('position', new THREE.BufferAttribute(new Float32Array(D.length / 4 * 3), 3)); gb.setAttribute('de', new THREE.Float32BufferAttribute(D, 4)); gb.setAttribute('vers', new THREE.Float32BufferAttribute(V, 4)); }
}
export function animeSouffles(t, { dir, feux: f }, soleil, { haut: h, bas: b }, fog) {
  temps.value = t; feux.value = f; brise.value = vent.k; astre.value.copy(dir); brume.value.copy(fog.color); dens.value = fog.density;
  clair.value.copy(h.value).add(b.value).multiplyScalar(.26).addScalar(.03).add(C.copy(soleil.color).multiplyScalar(soleil.intensity * .15)); const g = clair.value, l = .3 * g.r + .59 * g.g + .11 * g.b; g.lerp(C.setScalar(l), .45);      // une fumée diffuse la lumière : elle en garde peu la couleur
}
