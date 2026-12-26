// Les bêtes de l'animalerie, de la porcherie et du poulailler. Un maillage par espèce et par bâtiment, répété pour chaque bête ; les articulations plient dans le nuanceur,
// d'après le poids de chaque sommet (_osa : cou, tête, queue, oreille ; _osb : cuisse, tibia, numéro de patte, brillant). Les bêtes sont accrochées au bâtiment fini : elles s'en vont avec lui.
import * as THREE from 'three';
import { calme, etat, cam, jour, pieces, mats, solVu } from './base.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), borne = (v, a, b) => Math.max(a, Math.min(b, v)), tourne = (d) => Math.atan2(Math.sin(d), Math.cos(d)), hasard = (a, b) => a + Math.random() * (b - a), APPUI = .62;
/* ---------- Espèces : pivots [hauteur, avant] dans la pose de repos ; part : ce que le cou prend du mouvement de tête ; genre : 0 peau, 1 poil, 2 plume, 3 écaille ---------- */
const COCHON = { cou: [.53, .38], tete: [.55, .54], queue: [.60, -.59], oreille: [.69, .60], hanche: [[.47, -.43], [.45, .27]], genou: [[.215, -.475], [.215, .275]], souffle: [.50, -.05, .30, .016], part: .5, genre: 0, jambe: .44, pas: .30, vitesse: .30, corps: [[-.48, .24], [-.12, .24], [.24, .24], [.55, .20], [.82, .16]] };
const POULE = { cou: [.285, .10], tete: [.40, .150], queue: [.33, -.165], oreille: [0, 0], hanche: [[.165, .018], [.165, .018]], genou: [[.095, .014], [.095, .014]], souffle: [.23, .02, .10, .02], part: .72, genre: 2, jambe: .165, pas: .48, vitesse: .34, corps: [[-.20, .10], [0, .12], [.20, .08]] };
const ESPECES = {
  cochon: COCHON, cochon_couche: { ...COCHON, cou: [.27, .38], tete: [.29, .54], queue: [.33, -.59], oreille: [.43, .60], souffle: [.24, -.05, .30, .028] }, poule: POULE, coq: POULE,
  chien: { cou: [.50, .24], tete: [.625, .37], queue: [.50, -.33], oreille: [.71, .37], hanche: [[.39, -.235], [.37, .185]], genou: [[.165, -.335], [.24, .16]], souffle: [.42, .10, .18, .035], part: .45, genre: 1, corps: [[-.25, .15], [.1, .15], [.42, .15]] },
  chat: { cou: [.24, .03], tete: [.32, .08], queue: [.022, .12], oreille: [.40, .08], hanche: [[0, 0], [0, 0]], genou: [[0, 0], [0, 0]], souffle: [.15, -.03, .10, .035], part: .3, genre: 1, corps: [[0, .16]] },
  rat: { cou: [.08, .09], tete: [.085, .14], queue: [.03, -.17], oreille: [.106, .128], hanche: [[0, 0], [0, 0]], genou: [[0, 0], [0, 0]], souffle: [.085, -.04, .08, .05], part: .4, genre: 1, corps: [[-.1, .1], [.15, .08]] },
  serpent: { cou: [.17, .0], tete: [.255, .11], queue: [0, 0], oreille: [0, 0], hanche: [[0, 0], [0, 0]], genou: [[0, 0], [0, 0]], souffle: [.05, 0, .2, .012], part: .7, genre: 3, corps: [[0, .3]] },
};
const TETE = `#include <common>
  attribute vec4 _osa,_osb,i1,i2,i3; uniform vec2 bCou,bTete,bQueue,bOreille,bHan[2],bGen[2]; uniform vec4 bSouffle; uniform float bPart,bGenre;
  void bx(inout vec3 p,inout vec3 n,vec2 c,float a){ float s=sin(a),k=cos(a); mat2 m=mat2(k,s,-s,k); p.yz=c+m*(p.yz-c); n.yz=m*n.yz; }
  void by(inout vec3 p,inout vec3 n,float z,float a){ float s=sin(a),k=cos(a); mat2 m=mat2(k,-s,s,k); p.xz=vec2(0.,z)+m*(p.xz-vec2(0.,z)); n.xz=m*n.xz; }
  void bete(inout vec3 p,inout vec3 n){
    bx(p,n,bOreille,i1.w*_osa.w); p.x+=sign(p.x)*.12*i1.w*_osa.w*_osa.w*bTete.x*.3;
    if(_osa.y>0.){ vec3 c=vec3(0.,bTete); p=c+(p-c)*mix(1.,i3.x,_osa.y); bx(p,n,bTete,i1.y*(1.-bPart)*_osa.y); by(p,n,bTete.y,i1.x*(1.-bPart)*_osa.y); }
    if(_osa.x>0.){ bx(p,n,bCou,i1.y*bPart*_osa.x); by(p,n,bCou.y,i1.x*bPart*_osa.x); }
    if(bGenre>2.5) p.z-=.045*_osa.z*(1.-i1.z); else if(_osa.z>0.){ by(p,n,bQueue.y,i1.z*_osa.z); bx(p,n,bQueue,-.25*abs(i1.z)*_osa.z); }
    { vec2 d=(p.yz-bSouffle.xy)/bSouffle.z; float g=exp(-dot(d,d))*i2.z*bSouffle.w*(1.-_osb.x); p.x*=1.+g; p.y+=(p.y-bSouffle.x)*g*.5; }
    bx(p,n,.5*(bHan[0]+bHan[1]),i2.w*(1.-_osb.x));
    if(_osb.x>0.&&i2.y>.001){ int k=int(floor(_osb.z*4.+.5)); bool av=k==1||k==3; float u=fract(i2.x+(bGenre>1.5?(k>1?.5:0.):(k==0?0.:k==1?.25:k==2?.5:.75))),a,f; vec2 h=av?bHan[1]:bHan[0],q=av?bGen[1]:bGen[0];
      if(u<${APPUI}){ a=mix(-1.,1.,u/${APPUI}); f=0.; } else { float w=(u-${APPUI})/${(1 - APPUI).toFixed(2)}; a=cos(3.14159*w); f=sin(3.14159*w); }
      bx(p,n,q,f*1.15*i2.y*_osb.y/max(_osb.x,.01)*(bGenre>1.5?1.5:1.)); bx(p,n,h,(a-f*.35)*i2.y*_osb.x); } }`;
const uniformes = (E) => ({ bCou: { value: new THREE.Vector2(...E.cou) }, bTete: { value: new THREE.Vector2(...E.tete) }, bQueue: { value: new THREE.Vector2(...E.queue) }, bOreille: { value: new THREE.Vector2(...E.oreille) }, bHan: { value: E.hanche.map((h) => new THREE.Vector2(...h)) }, bGen: { value: E.genou.map((h) => new THREE.Vector2(...h)) }, bSouffle: { value: new THREE.Vector4(...E.souffle) }, bPart: { value: E.part }, bGenre: { value: E.genre } });
// Pelage, peau, plumes et écailles : relief et teintes calculés dans la pose de repos, donc collés à la bête ; ils s'effacent de loin
const MATIERE = `
  varying vec3 vO,vI; varying vec2 vP; varying float vB; uniform float bGenre;
  float bh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float bb(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec3 a=fract(i*.3183099+.1)*17.,b=fract((i+1.)*.3183099+.1)*17.; vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.y,a.y,b.y,b.y),P=X*Y,S=X+Y,A=fract(P*a.z*(S+a.z)),B=fract(P*b.z*(S+b.z)),M=mix(vec4(A.xz,B.xz),vec4(A.yw,B.yw),f.x); vec2 N=mix(M.xz,M.yw,f.y); return mix(N.x,N.y,f.z); }
  float bRelief,bBoue,bPres;
  void robe(inout vec3 c){ vec3 q=vO,g=q+vI.y*7.; bPres=1.-smoothstep(.0018,.0075,length(fwidth(q))); bRelief=0.; bBoue=0.; float mat=1.-step(.3,vB);
    if(bGenre<.5){ float a=bb(g*6.),b=bb(g*34.),s=bb(vec3(q.x*170.,q.y*170.,q.z*48.)); c*=.72+.56*a; c*=1.+(b-.5)*.34*bPres; c*=1.+(s-.5)*.26*bPres;
      float t=smoothstep(.60,.66,bb(g*vec3(3.4,3.1,3.2)+a*.4)+vI.z*.30-.18)*step(.01,vI.z); c=mix(c,vec3(.050,.040,.036)*(.7+.7*s),t*.92*mat);
      float d=vI.x*1.25-q.y*1.35+(bb(g*8.)-.5)*.95+(b-.5)*.25; bBoue=smoothstep(.02,.20,d)*mat; c=mix(c,mix(vec3(.082,.052,.030),vec3(.17,.118,.072),bb(g*13.))*(.6+.8*b),bBoue*.92); bRelief=(b*.0050+s*.0016+a*.004)+bBoue*(.004+.006*bb(g*21.)); }
    else if(bGenre<1.5){ vec3 e=vec3(q.x*190.,q.y*92.,q.z*62.); float s=bb(e+bb(g*17.)*5.),a=bb(g*9.); c*=.80+.40*a; c*=mix(1.,.50+s*1.0,bPres*.85*mat); bRelief=s*.0024+a*.004; float d=vI.x*.55-q.y*1.6+(bb(g*11.)-.5)*.7; c=mix(c,vec3(.13,.092,.058),smoothstep(0.,.35,d)*.75*mat); }
    else if(bGenre<2.5){ float m=smoothstep(.135,.165,q.y)*(1.-smoothstep(.385,.405,q.y))*(1.-step(.08,vB)); vec2 u=vP/vec2(.021,.024); float r=floor(u.y); u.x+=.5*mod(r,2.); vec2 f=vec2(fract(u.x)-.5,fract(u.y)); float e=f.y-1.05*f.x*f.x*1.6,a=bb(vec3(floor(u.x),r,vI.y)*1.7),b=bb(g*24.); c*=.80+.40*b; c*=mix(1.,(.78+.44*a)*(1.-.48*smoothstep(.16,.0,e)-.18*smoothstep(.03,.0,abs(f.x))),m*bPres); bRelief=m*(smoothstep(.0,.22,e)*.0030+e*.001)+b*.0008; c=mix(c,vec3(.16,.115,.07),smoothstep(.13,.0,q.y-vI.x*.14)*.45); }
    else { vec2 u=vec2(vP.x*110.,vP.y*78.); u.x+=.5*mod(floor(u.y),2.); vec2 f=fract(u)-.5; float e=max(abs(f.x),abs(f.y)*.9); float a=bb(vec3(floor(u),3.)); c*=mix(1.,(.75+.5*a)*(1.-.6*smoothstep(.30,.5,e)),bPres); c*=.8+.4*bb(g*14.); bRelief=(1.-smoothstep(.22,.5,e))*.0016; } }
  vec3 bosse(vec3 p,vec3 N,float h){ vec3 x=dFdx(p),y=dFdy(p),A=cross(y,N),B=cross(N,x); float d=dot(x,A); vec3 g=sign(d)*(dFdx(h)*A+dFdy(h)*B); return normalize(abs(d)*N-g); }`;
const plie = (s, E) => { Object.assign(s.uniforms, uniformes(E)); s.vertexShader = s.vertexShader.replace('#include <common>', TETE); };
function matiere(E) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: THREE.DoubleSide }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customProgramCacheKey = () => 'bete'; d.customProgramCacheKey = () => 'bete-ombre';
  m.onBeforeCompile = (s) => { plie(s, E); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vO,vI; varying vec2 vP; varying float vB;\nvoid main() {').replace('#include <beginnormal_vertex>', 'vec3 bP=position,objectNormal=normal; bete(bP,objectNormal); vO=position; vI=i3.yzw; vP=(uv-.5)*4.; vB=_osb.w;').replace('#include <begin_vertex>', 'vec3 transformed=bP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + MATIERE).replace('#include <color_fragment>', '#include <color_fragment>\n robe(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness-bBoue*.30,.10,vB);').replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal); /* mèches éclairées comme la peau dessous */ if(bPres>.01) normal=bosse(-vViewPosition,normal,bRelief*bPres);'); };
  d.onBeforeCompile = (s) => { plie(s, E); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,bN=vec3(0.); bete(transformed,bN);'); };
  return [m, d];
}

/* ---------- Troupeaux, en mètres du bâtiment (x, z vers la façade) : [espèce, x, z, cap, taille, teinte, { libre, y, tete, sale, tache }] ---------- */
const TROUPES = {
  porcherie: { sol: .070, zones: [[-3.3, -.22, 3.2, 2.42], [1.4, -1.1, 3.2, 0]], gene: [[-2.75, 2.12, .32], [-2.3, 2.12, .32], [-1.85, 2.12, .32], [-3.28, 1.62, .22], [-1.2, -.42, .15]], betes: [
    ['cochon', .75, .55, -1.25, .90, '#ffffff', { libre: 1, sale: .60 }], ['cochon', -1.75, .95, 2.5, .84, '#d8c4b8', { libre: 1, sale: .68, tache: .55 }], ['cochon_couche', 2.42, .62, 2.55, .94, '#f0dcd0', { sale: .62, y: -.03 }], ['cochon', -.45, 1.75, 1.2, .47, '#fff0e8', { libre: 1, tete: 1.24, sale: .40 }], ['cochon', .75, 1.95, -.6, .43, '#ecd4c8', { libre: 1, tete: 1.26, sale: .42, tache: .4 }]] },
  animalerie: { sol: .025, zones: [[-3.26, .12, -1.04, 2.38], [-.24, -.40, 3.12, 2.36]], gene: [[-3.0, .42, .30], [-1.62, 2.24, .20], [-1.32, 2.24, .20], [-1.02, 2.24, .20], [.28, .42, .50], [.78, 1.62, .38], [.95, 2.02, .34], [.95, 1.1, .16], [2.22, 2.2, .17], [2.55, 2.2, .17], [2.88, 2.2, .17], [1.18, .62, .12]], betes: [
    ['cochon', -2.2, 1.25, 1.1, .74, '#e4ccc0', { libre: 1, sale: .64, tache: .5 }], ['cochon', -2.55, 2.12, -1.5, .42, '#fff0e8', { libre: 1, tete: 1.26, sale: .32 }], ['chien', .66, 1.62, .35, .95, '#ffffff', { sale: .25 }],
    ['poule', 2.3, 1.0, -.6, 1.12, '#ffffff', { libre: 1 }], ['poule', 2.85, 1.72, 2.4, 1.06, '#e8dccc', { libre: 1 }], ['poule', 1.75, 1.75, 1.0, 1.10, '#b8a090', { libre: 1 }], ['poule', 2.6, -1.10, .35, 1.08, '#c8a088', { y: .205 }],
    ['chat', 1.53, -1.06, .25, 1.18, '#ffffff', { y: 1.262 }], ['rat', 1.56, -.98, -.9, 1.38, '#ffffff', { y: .215 }], ['rat', 1.52, -1.36, 1.9, 1.22, '#b8a8a0', { y: .215 }], ['serpent', 2.56, -1.0, .1, 1.18, '#ffffff', { y: 1.245 }]] },
  poulailler: { sol: .025, zones: [[-3.36, -2.36, 3.36, 2.52]], gene: [[-2.75, -.05, .16], [-.45, -.05, .16], [-2.75, -1.75, .16], [-.45, -1.75, .16], ...[.2, .55, .9, 1.25, 1.6].map((z) => [-.9, z, .27]), [1.8, 2.05, .2], [2.1, 2.05, .2], [2.5, 2.05, .2], [2.8, 2.05, .2], [.75, -.35, .26], [2.75, -.35, .55], [1.15, -1.5, .1], [2.95, -1.5, .1], [1.15, -1.86, .1], [2.95, -1.86, .1]], betes: [
    ['poule', 1.0, 1.2, .5, 1.12, '#ffffff', { libre: 1 }], ['poule', 2.3, 1.0, 2.0, 1.06, '#e8d8c8', { libre: 1 }], ['poule', -.1, 1.9, 3.6, 1.10, '#b8a090', { libre: 1 }], ['poule', -2.2, 1.7, 5.0, 1.04, '#ffffff', { libre: 1 }], ['poule', 1.9, -1.1, 1.2, 1.08, '#c89c84', { libre: 1 }], ['poule', -1.8, -.9, 2.6, 1.0, '#f4e4d4', { libre: 1 }], ['coq', -2.4, .7, .8, 1.16, '#ffffff', { libre: 1 }], ['poule', 1.75, -1.5, .15, 1.04, '#f0e4d8', { y: .925 }]] },
};
const matieres = new Map(), troupes = new Map(), MZ = new THREE.Matrix4(), PZ = V(), QZ = new THREE.Quaternion(), SZ = V(), HAUT = V(0, 1, 0), CZ = new THREE.Color(); let eau = null, terre = null, tour = 0;

class Bete {
  constructor(T, [espece, x, z, ry, e, teinte, o]) { Object.assign(this, { T, espece, E: ESPECES[espece], x, z, ry, e, teinte, y: o.y ?? 0, auSol: o.y == null || o.y < 0, dy: o.y ?? 0, libre: !!o.libre && !calme, tete: o.tete ?? 1, sale: o.sale ?? .3, tache: o.tache ?? 0, graine: Math.random(), t: hasard(0, 40), fin: hasard(.5, 5), mode: 'pose', phase: Math.random(), ampleur: 0, v: 0, chemin: null, regard: [0, 0], but: [0, 0], vire: 0, bascule: 0, coup: -9, queue: 0, fouette: 0, langue: 0, pic: 0 }); if (this.auSol) this.y = T.sol + this.dy + T.relief(x, z); this.cercles = this.place(x, z, ry); }
  place(x, z, ry) { const s = Math.sin(ry) * this.e, c = Math.cos(ry) * this.e; return this.E.corps.map(([f, r]) => [x + s * f, z + c * f, r * this.e]); }
  passe(x, z, ry) { // tout le corps dans l'enclos, sans toucher ni meuble ni voisine
    for (const [cx, cz, r] of this.place(x, z, ry)) { if (!this.T.zones.some(([a, b, c, d]) => cx - r > a && cx + r < c && cz - r > b && cz + r < d || cx > a && cx < c && cz > b && cz < d && this.T.zones.length > 1 && this.dedans(cx, cz, r))) return false; for (const [gx, gz, gr] of this.T.gene) if (Math.hypot(cx - gx, cz - gz) < r + gr) return false; for (const b of this.T.betes) if (b !== this && Math.abs(b.y - this.y) < .3) for (const [gx, gz, gr] of b.cercles) if (Math.hypot(cx - gx, cz - gz) < r + gr) return false; } return true;
  }
  dedans(x, z, r) { for (let i = 0; i < 8; i++) { const X = x + Math.cos(i * .785) * r, Z = z + Math.sin(i * .785) * r; if (!this.T.zones.some(([a, b, c, d]) => X > a && X < c && Z > b && Z < d)) return false; } return true; }
  cherche() { // un but tout droit devant après un demi-tour sur place ; la place du trajet est retenue, aucune autre ne la prend
    for (let i = 0; i < 24; i++) {
      const r0 = this.ry, dr = (Math.random() - .5) * (i < 5 ? 2.2 : 6), l = hasard(.5, 2.6) * (this.E === POULE ? .8 : 1) * Math.sqrt(this.e), ry = r0 + dr, s = Math.sin(ry), c = Math.cos(ry), C = []; let ok = true;
      for (let k = 1, n = Math.ceil(Math.abs(dr) / .16); ok && k <= n; k++) { ok = this.passe(this.x, this.z, r0 + dr * k / n); C.push(...this.place(this.x, this.z, r0 + dr * k / n)); } let d = 0; for (; ok && d < l; d += .1) { if (!this.passe(this.x + s * (d + .1), this.z + c * (d + .1), ry)) break; C.push(...this.place(this.x + s * (d + .1), this.z + c * (d + .1), ry)); }
      if (ok && d > .25) { this.cercles.push(...C); return { ry, x: this.x + s * d, z: this.z + c * d, d }; }
    } return null;
  }
  avance(dt) {
    const E = this.E, nuit = jour.nuit > .6, vole = E === POULE; this.t += dt;
    if (this.chemin) { // tourner, puis marcher droit ; les pattes avancent de la distance parcourue
      const C = this.chemin, e = tourne(C.ry - this.ry), k = Math.sign(C.dr); let fait = 0;
      if (Math.abs(C.reste) > .01) { const w = Math.min(Math.abs(C.reste), dt * (vole ? 2.6 : 1.1)) * k; this.ry += w; C.reste -= w; fait = Math.abs(w) * .26 * this.e; if (Math.abs(C.reste) <= .01) this.ry = C.ry; }
      else { const D = Math.hypot(C.x - this.x, C.z - this.z), vb = E.vitesse * this.e ** .5 * (this.e < .6 && !vole ? 1.5 : 1) * borne(D / (.25 * this.e), .25, 1); this.v += (vb - this.v) * Math.min(1, dt * 5); const l = Math.min(D, this.v * dt); this.x += Math.sin(this.ry) * l; this.z += Math.cos(this.ry) * l; this.y = this.T.sol + this.T.relief(this.x, this.z); fait = l; if (D - l < .008) { this.chemin = null; this.v = 0; this.cercles = this.place(this.x, this.z, this.ry); this.suite(); } } void e;
      this.phase = (this.phase + fait * APPUI / (2 * E.jambe * this.e * Math.sin(E.pas))) % 1; this.ampleur += (E.pas * (Math.abs(C.reste) > .01 ? .55 : 1) - this.ampleur) * Math.min(1, dt * 8);
    } else { this.ampleur += (0 - this.ampleur) * Math.min(1, dt * 7); if (this.t > this.fin) { if (this.libre && Math.random() < (nuit ? .08 : .85)) { const c = this.cherche(); if (c) { c.dr = c.ry - this.ry; c.reste = c.dr; this.chemin = c; this.mode = 'marche'; } else this.suite(); } else this.suite(); } }
    this.gestes(dt, nuit, vole);
  }
  suite() { const r = Math.random(), nuit = jour.nuit > .6; this.mode = nuit ? 'pose' : this.E === POULE ? (r < .68 ? 'pique' : 'pose') : this.espece === 'cochon' ? (r < .58 ? 'fouille' : 'pose') : 'pose'; this.fin = this.t + (this.mode === 'pique' ? hasard(2, 5.5) : this.mode === 'fouille' ? hasard(3, 9) : hasard(1.5, 5)) * (nuit ? 3 : 1); this.pic = this.t + hasard(.1, .5); }
  gestes(dt, nuit, vole) {
    const t = this.t, S = Math.sin, esp = this.espece, m = this.mode;
    if (t > this.vire) { this.vire = t + (vole ? hasard(.35, 1.7) : esp === 'rat' ? hasard(.4, 2) : hasard(1.6, 5.5)) * (nuit ? 3 : 1); const l = { cochon: .55, cochon_couche: .35, chien: 1.0, chat: 1.0, rat: .45, serpent: .55 }[esp] ?? .85; this.but = [hasard(-l, l), nuit ? hasard(.05, .25) : hasard(-.12, .16)]; if (Math.random() < .55) this.coup = t + hasard(0, 1); if (Math.random() < .45) this.fouette = t + hasard(1, 4); }
    let [bl, bp] = this.but, bb = 0, vif = vole ? 13 : esp === 'rat' ? 9 : esp === 'serpent' ? 1.3 : 3; if (this.chemin) { bl *= .3; bp = vole ? S(this.phase * Math.PI * 4) * .22 : .10 + S(this.phase * Math.PI * 4) * .03; }
    if (m === 'fouille' && !this.chemin) { bp = .92 / this.tete ** .5 + S(t * 3.1) * .06 + Math.max(0, S(t * .9)) * .06; bl = S(t * .8) * .22 + S(t * 2.3) * .05; }      // il laboure la boue du groin
    if (m === 'pique' && !this.chemin) { const u = (t - this.pic) / .62; if (u > 1) this.pic = t + (Math.random() < .3 ? hasard(.5, 1.3) : hasard(.02, .16)); else if (u > 0) { const k = S(Math.PI * borne(u, 0, 1)) ** .7; bp = 1.98 * k; bb = .50 * k; bl *= 1 - k; vif = 22; } else { bp = .55; bb = .18; } }      // elle picore, puis relève la tête
    if (esp === 'rat') bp += S(t * 11) * .035 * (S(t * .7) > 0); if (esp === 'serpent') { bl += S(t * .55) * .22; bp += S(t * .43) * .10; }
    const a = Math.min(1, dt * vif); this.regard[0] += (bl - this.regard[0]) * a; this.regard[1] += (bp - this.regard[1]) * a; this.bascule += (bb - this.bascule) * a;
    const f = t < this.fouette ? 1 : 0; this.agite = (this.agite ?? 0) + (f - (this.agite ?? 0)) * Math.min(1, dt * 3); this.queue = esp === 'chien' ? S(t * 10.5) * .55 * this.agite : esp === 'chat' ? S(t * 1.7) * (.10 + .30 * this.agite) : esp === 'rat' ? S(t * .9) * .16 : esp === 'serpent' ? Math.max(0, S(Math.min(Math.PI, Math.max(0, (t % 4.3) * 5)))) * (.7 + .3 * S(t * 40)) : vole ? S(t * 1.3) * .07 : S(t * 7.5) * .45 * this.agite + S(t * 1.1) * .08;
  }
  ecrit(M, i, A) {
    const t = this.t, S = Math.sin, u = (t - this.coup) / .5, o = u > 0 && u < 1 ? S(u * 9.4) * (1 - u) * .55 : 0, r = { cochon: 1.7, cochon_couche: 1.25, chien: 2.6, chat: 1.8, rat: 6, serpent: .9 }[this.espece] ?? 2.2;
    PZ.set(this.x, this.y + (this.ampleur > .02 ? Math.abs(S(this.phase * Math.PI * 2)) * .008 * this.e : 0), this.z); QZ.setFromAxisAngle(HAUT, this.ry); M.setMatrixAt(i, MZ.compose(PZ, QZ, SZ.setScalar(this.e)));
    A[0].setXYZW(i, this.regard[0], this.regard[1], this.queue, o + (this.chemin ? S(this.phase * 12.57) * .08 : 0)); A[1].setXYZW(i, this.phase, this.ampleur, S(t * r), this.bascule); A[2].setXYZW(i, this.tete, this.sale, this.graine, this.tache);
  }
}
function cree(nom, k) {
  const e0 = k.em ?? 1, co = Math.cos(k.ry), si = Math.sin(k.ry), relief = (x, z) => (solVu(k.x3 + (x * co + z * si) * e0, k.z3 + (z * co - x * si) * e0) - k.y) / e0;
  const D = TROUPES[nom], T = { relief, g: new THREE.Group(), sol: D.sol, zones: D.zones, gene: D.gene, betes: [], series: [], vu: -9, pret: false }; T.betes = []; for (const b of D.betes) T.betes.push(new Bete(T, b));
  for (const esp of new Set(D.betes.map((b) => b[0]))) {
    const L = T.betes.filter((b) => b.espece === esp), s = pieces['bete_' + esp][0].g, g = new THREE.BufferGeometry(), E = ESPECES[esp]; g.setIndex(s.index); for (const k of ['position', 'normal', 'color', 'uv', '_osa', '_osb']) g.setAttribute(k, s.attributes[k]);
    const A = ['i1', 'i2', 'i3'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); if (!matieres.has(esp)) matieres.set(esp, matiere(E)); const [m, d] = matieres.get(esp), M = new THREE.InstancedMesh(g, m, L.length);
    M.customDepthMaterial = d; M.castShadow = M.receiveShadow = true; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); L.forEach((b, i) => M.setColorAt(i, CZ.set(b.teinte))); const loin = pieces['bete_' + esp + '_l']?.[0].g.index, gl = loin ? new THREE.BufferGeometry() : g; if (loin) { gl.setIndex(loin); for (const [k, a] of Object.entries(g.attributes)) gl.setAttribute(k, a); }      // mêmes sommets, cinq fois moins de triangles
    M.boundingSphere = new THREE.Sphere(V(0, .8, 0), 5); M.onBeforeRender = () => { T.vu = tour; }; T.g.add(M); T.series.push({ M, A, L, g, gl });
  }
  { // la terre épouse le terrain, son bord se fond dans le sable
    const { g: s } = pieces[nom + '_terre'][0], g = new THREE.BufferGeometry(), p = s.attributes.position.clone(), c = s.attributes.color, a = s.attributes._osa, n = p.count, C = new Float32Array(n * 4), U = new Float32Array(n * 2), u = s.attributes.uv; for (let i = 0; i < n; i++) { p.setY(i, p.getY(i) + T.relief(p.getX(i), p.getZ(i))); C.set([c.getX(i), c.getY(i), c.getZ(i), a.getX(i)], i * 4); U.set([u.getX(i) * 8, u.getY(i) * 8], i * 2); }
    if (!terre) { const b = mats.beton; terre = b.clone(); terre.onBeforeCompile = b.onBeforeCompile; terre.customProgramCacheKey = () => 'terre'; terre.transparent = true; terre.alphaTest = .02; } g.setIndex(s.index); g.setAttribute('position', p); g.setAttribute('normal', s.attributes.normal); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); const m = new THREE.Mesh(g, terre); m.receiveShadow = true; m.renderOrder = -2; T.g.add(m);
  }
  const e = pieces[nom + '_eau']; if (e) { eau ||= new THREE.MeshStandardMaterial({ color: '#33291d', roughness: .24, transparent: true, opacity: .86, depthWrite: false }); const g = e[0].g, p = g.attributes.position; if (!g.userData.cale) { g.userData.cale = true; for (let i = 0; i < p.count; i++) if (p.getY(i) < .06) p.setY(i, p.getY(i) + T.relief(p.getX(i), p.getZ(i))); } const n = new THREE.Mesh(g, eau); n.receiveShadow = true; n.renderOrder = -1; T.g.add(n); }
  if (calme) for (const b of T.betes) { b.suite(); for (let i = 0; i < 20; i++) b.gestes(.05, false, b.E === POULE); } return T;
}
const pose = (T, dt) => { for (const { M, A, L } of T.series) { L.forEach((b, i) => { if (dt) b.avance(dt); b.ecrit(M, i, A); }); M.instanceMatrix.needsUpdate = true; for (const a of A) a.needsUpdate = true; } };
// Les bêtes d'un bâtiment fini, à accrocher à lui ; rien pour les autres
export function troupeau(k) { const nom = k.m[0]; if (!TROUPES[nom]) return null; let T = troupes.get(nom); if (!T) { T = cree(nom, k); troupes.set(nom, T); pose(T, 0); } T.g.scale.setScalar(k.em ?? 1); return T.g; }
// Une image : seulement les bâtiments debout, vus à l'image précédente et pas trop loin
export function animeBetes(dt) {
  tour++; for (const T of troupes.values()) { if (!T.g.parent?.parent) continue; const d = T.g.getWorldPosition(PZ).distanceTo(cam.position); if (T.leger ? d < 15 : d > 17) { T.leger = !T.leger; for (const s of T.series) s.M.geometry = T.leger ? s.gl : s.g; } if (calme) continue; T.du = (T.du || 0) + dt; if (tour - T.vu > 3 || d > 75) { T.du = 0; continue; } if (tour % (etat.leger || d > 35 ? 3 : 1)) continue; pose(T, Math.min(.12, T.du)); T.du = 0; }
}
export const essaiBetes = { troupes, pose, TROUPES, matieres };
