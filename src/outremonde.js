// L'Outre-Monde : un terrain par case, la route et les lits à sec, les restes de l'ancien monde, et les pistes vers
// les cases déjà vues.
// Tout est tiré des coordonnées : rien ici ne se clique, ne se fouille, ni ne renseigne sur ce que cache une case.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plus, R, CASE, norme, sol, scene, pieces, lire, parties, serie, fusionne, oublie, mats } from './base.js';
import { alea, bruit, dunes, lisse } from './monde.js';
import { carte, cle } from './jeu.js';
import { COIN } from './camps.js';
import { poseDecor } from './emprises.js';
import v9 from '../assets/modeles/v9.glb';

const pi = Math.PI,
  mel = (a, b, t) => a + (b - a) * t,
  borne = (v, a, b) => Math.min(b, Math.max(a, v));
const tirage = (x, y, s = 0) => {
  let h = Math.imul(x + 4096, 374761393) ^ Math.imul(y + 4096, 668265263) ^ Math.imul(s + 17, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2654435761);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/* ---------- Un terrain par case, toujours le même ---------- */
const PARTS = [
  ['sable', 0.27],
  ['dunes', 0.19],
  ['craquele', 0.07],
  ['sable', 0.06],
  ['dunes', 0.04],
  ['rocaille', 0.16],
  ['ossuaire', 0.08],
  ['bois', 0.13],
];
export const terrainDe = (x, y) => {
  if (!x && !y) return 'sable';
  let t = tirage(x, y);
  for (const [n, p] of PARTS) if ((t -= p) < 0) return n;
  return 'sable';
};
// La route suit la limite des cases au sud de la ville ; un lit à sec tous les cinq rangs. Mêmes formules dans le
// sol dessiné (GLSL).
const route = (x) => 66 + 22 * Math.cos(x * 0.0113) + 4 * Math.sin(x * 0.031),
  pente = (x) => -0.2486 * Math.sin(x * 0.0113) + 0.124 * Math.cos(x * 0.031);
const lit = (z, k) => 198 + 660 * k + 20 * Math.sin(z * 0.0149 + k) + 8 * Math.sin(z * 0.041 + 2 * k),
  penteL = (z, k) => 0.298 * Math.cos(z * 0.0149 + k) + 0.328 * Math.cos(z * 0.041 + 2 * k),
  rang = (x) => Math.round((x - 198) / 660);
export const loinRoute = (x, z) => Math.abs(z - route(x)) / Math.hypot(1, pente(x)),
  loinLit = (x, z) => {
    const k = rang(x);
    return Math.abs(x - lit(z, k)) / Math.hypot(1, penteL(z, k));
  };
// Le mélange des terrains est calculé une fois, sur une grille : le relief et le semis lisent le tableau, le sol
// dessiné lit la même image
const NC = 45,
  PT = 8,
  L = NC * PT;
let champ = null,
  image = null;
function peint() {
  champ = new Float32Array(L * L * 4);
  const oct = new Uint8Array(L * L * 4),
    C = { craquele: [0, 1], rocaille: [1, 1], ossuaire: [2, 1], bois: [2, -1], dunes: [3, 1] };
  for (let j = 0; j < L; j++)
    for (let i = 0; i < L; i++) {
      const x = ((i + 0.5) / PT - NC / 2) * CASE,
        z = ((j + 0.5) / PT - NC / 2) * CASE,
        m = lisse(24, 66, norme(x, z) - R - 7),
        o = (j * L + i) * 4;
      oct[o + 2] = 128;
      if (!m) continue;
      const u = (x + (bruit(x * 0.013 + 3, z * 0.013) - 0.5) * 104 + (bruit(x * 0.05, z * 0.05 + 8) - 0.5) * 40) / CASE,
        v =
          (z + (bruit(x * 0.013 + 41, z * 0.013 + 6) - 0.5) * 104 + (bruit(x * 0.05 + 5, z * 0.05) - 0.5) * 40) / CASE,
        a = Math.floor(u),
        b = Math.floor(v),
        fu = lisse(0.2, 0.8, u - a),
        fv = lisse(0.2, 0.8, v - b);
      for (const [q, w, p] of [
        [a, b, (1 - fu) * (1 - fv)],
        [a + 1, b, fu * (1 - fv)],
        [a, b + 1, (1 - fu) * fv],
        [a + 1, b + 1, fu * fv],
      ]) {
        const k = C[terrainDe(q, -w)];
        if (k) champ[o + k[0]] += k[1] * p * m;
      }
      for (let k = 0; k < 4; k++) oct[o + k] = Math.round(k === 2 ? 128 + champ[o + 2] * 127 : champ[o + k] * 255);
    }
  image = new THREE.DataTexture(oct, L, L, THREE.RGBAFormat);
  image.magFilter = image.minFilter = THREE.LinearFilter;
  image.needsUpdate = true;
}
const F4 = [0, 0, 0, 0];
function nature(x, z) {
  // [craquelé, rocaille, os (+) ou bois mort (-), dunes]
  if (!champ) peint();
  const u = borne((x / CASE + NC / 2) * PT - 0.5, 0, L - 1.001),
    v = borne((z / CASE + NC / 2) * PT - 0.5, 0, L - 1.001),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    o = (j * L + i) * 4;
  const p = (1 - a) * (1 - b),
    q = a * (1 - b),
    r = (1 - a) * b,
    s = a * b,
    w = o + L * 4;
  for (let k = 0; k < 4; k++) F4[k] = champ[o + k] * p + champ[o + 4 + k] * q + champ[w + k] * r + champ[w + 4 + k] * s;
  return F4;
}

/* ---------- Relief : seulement de grandes formes, le détail est peint ---------- */
const brut = (x, z) => {
  const N = nature(x, z),
    c = N[0],
    r = N[1],
    o = N[2],
    d = N[3];
  let h = dunes(x, z) * 1.7;
  if (d > 0.01) {
    const s = (x * 0.8 + z * 0.6) * 0.017 + bruit(x * 0.009, z * 0.009) * 2.6,
      f = s - Math.floor(s),
      p = f < 0.7 ? lisse(0, 0.7, f) : 1 - lisse(0.7, 1, f);
    h += d * p * (2.4 + 5 * bruit(x * 0.016 + 7, z * 0.016));
  }
  if (c > 0.01) h = mel(h, 3 + bruit(x * 0.02, z * 0.02 + 3) * 1.4, c * 0.86);
  if (r > 0.01) h += r * ((1 - Math.abs(2 * bruit(x * 0.045 + 30, z * 0.045) - 1)) ** 2 * 3.4 - 0.9);
  if (o > 0.01) h = mel(h, 3.4 + bruit(x * 0.025 + 9, z * 0.025) * 1.6, o * 0.7);
  else if (o < -0.01) h = mel(h, 4.4 + bruit(x * 0.03, z * 0.03) * 2.4, -o * 0.5);
  return h;
};
const cales = new Map(),
  calme = (a, b) => {
    const k = a * 1000 + b;
    let h = cales.get(k);
    if (h == null) {
      const X = a * CASE,
        Z = b * CASE;
      h = 0;
      for (let i = 0; i < 12; i++)
        h += brut(X + Math.sin(i * 0.5236) * (i % 2 ? 26 : 50), Z - 5 + Math.cos(i * 0.5236) * (i % 2 ? 26 : 50)) / 12;
      cales.set(k, h);
    }
    return h;
  };
const bas = (z, k) => 2.2 + (bruit(z * 0.008, 3 + k) - 0.5) * 1.6;
plus.relief = (x, z) => {
  let h = brut(x, z);
  const a = Math.round(x / CASE),
    b = Math.round(z / CASE);
  if (a || b) {
    const w = 1 - lisse(16, 46, Math.sqrt((x - a * CASE) ** 2 + (z - b * CASE + 5) ** 2));
    if (w > 0) h = mel(h, calme(a, b), w * 0.85);
  }
  const pr = Math.abs(z - 66) < 53,
    k = rang(x),
    u = Math.abs(x - 198 - 660 * k);
  if (!pr && u > 71) return h; // ni route ni lit alentour
  const v = u < 100 ? loinLit(x, z) : 99,
    n = bas(z, k);
  if (v < 42) h = mel(h, n + 2.7, 0.85 * (1 - lisse(13, 42, v)));
  if (pr) {
    const t = loinRoute(x, z);
    if (t < 26) h = mel(mel(n + 2.7, 5.2 + (bruit(x * 0.011, 7) - 0.5) * 4.6, lisse(15, 60, v)), h, lisse(4.6, 26, t));
  }
  if (v < 14) h = mel(n + bruit(x * 0.2, z * 0.2) * 0.3, h, lisse(5.5, 14, v));
  return h;
};

/* ---------- Le sol dessiné ---------- */
const NP = 1024,
  LP = 9 * CASE,
  grille = new Uint8Array(NP * NP * 2),
  pistes = new THREE.DataTexture(grille, NP, NP, THREE.RGFormat),
  cadre = { value: new THREE.Vector3(0, 0, LP) };
pistes.magFilter = THREE.LinearFilter;
pistes.minFilter = THREE.LinearFilter;
const greffe = (s, avant, apres) => {
  if (!s.includes(avant)) console.warn('sol : repère perdu', avant);
  return s.replace(avant, () => apres);
};
plus.sol = (s) => {
  if (!champ) peint();
  Object.assign(s.uniforms, { champ: { value: image }, pistes: { value: pistes }, cadre });
  let f = greffe(
    s.fragmentShader,
    'uniform sampler2D bd,bn;',
    `uniform sampler2D bd,bn,champ,pistes; uniform vec3 cadre; vec2 dN; float apl;`,
  );
  f = greffe(
    f,
    'void main() {',
    `
    // Dalles irrégulières : x = proximité d'une fente, yz = pente propre à la dalle, w = sa teinte
    vec4 dalles(vec2 p){ vec2 i=floor(p),f=p-i,m=vec2(0.); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=g+hh2(i+g)*.86+.07-f; float d=dot(q,q); if(d<a){ b=a; a=d; m=i+g; } else if(d<b) b=d; } vec2 h=hh2(m+17.); return vec4(sqrt(b)-sqrt(a),h-.5,h.x); }
    void main() {`,
  );
  f = greffe(
    f,
    '*(.86+.28*br(vP*.09+3.));',
    `*(.86+.28*br(vP*.09+3.));
      dN=vec2(0.); apl=1.; { float px=length(fwidth(vP)), pres=1.-smoothstep(.05,.32,px), mi=1.-smoothstep(.3,1.6,px), bruite=(n-.5)*.55+(g2-.5)*.3; vec4 F=texture2D(champ,(vP/${CASE}.+${NC / 2})/${NC}.); float ob=(F.z*255.-128.)/127.;
      float large=(g1-.5)*.5+(br(vP*.021+60.)-.5)*.3, cr=F.x>.02?smoothstep(.3,.9,F.x*1.1+bruite+large)*smoothstep(.47,.66,br(vP*.043+70.)*.72+br(vP*.16+15.)*.28+bruite*.16):0., ro=smoothstep(.2,.9,F.y*1.1+bruite+large*step(.02,F.y)), os=smoothstep(.2,.9,ob*1.1+bruite*.8+large*step(.02,ob)), bm=smoothstep(.2,.9,-ob*1.1+bruite*.8+large*step(.02,-ob)), du=smoothstep(.15,.8,F.w); vec3 c=diffuseColor.rgb; float gs=dot(s1,vec3(.33)), gb=dot(b1,vec3(.33));
      float k=floor((vP.x-198.)/660.+.5), lx=vP.x-(198.+660.*k+20.*sin(vP.y*.0149+k)+8.*sin(vP.y*.041+2.*k)), lp=.298*cos(vP.y*.0149+k)+.328*cos(vP.y*.041+2.*k), v=abs(lx)/sqrt(1.+lp*lp);
      float rz=vP.y-(66.+22.*cos(vP.x*.0113)+4.*sin(vP.x*.031)), rp=-.2486*sin(vP.x*.0113)+.124*cos(vP.x*.031), ra=rz/sqrt(1.+rp*rp), t=abs(ra);
      float li=1.-smoothstep(5.2,7.6,v+(n-.5)*3.), ri=(1.-smoothstep(9.,16.,v+(g2-.5)*5.))*(1.-li), bt=(1.-smoothstep(3.1,3.75,t+(n-.5)*1.1))*smoothstep(12.,14.5,v);
      if(du>.01){ c=mix(c,c*vec3(1.13,.99,.82),du); float ph=dot(vP,vec2(.8,.6)), o1=ph*13.+br(vP*.5)*9.+br(vP*1.7)*2.5, o2=ph*1.7+br(vP*.13)*8.; vec2 dir=vec2(.8,.6); dN+=dir*du*(cos(o1)*.3*pres*smoothstep(.25,.6,g2+.1)+cos(o2)*.13*mi); c*=1.+du*(sin(o1)*.05*pres+sin(o2)*.045*mi); apl=mix(apl,.6,du); }
      if(ro>.01){ vec3 q=mix(vec3(.40,.27,.17),vec3(.52,.40,.28),smoothstep(.35,.7,br(vP*.21+5.)))*(.35+1.7*gb)*(.8+.4*n); c=mix(c,q,ro*(.55+.35*smoothstep(.35,.6,n+(g1-.5)*.5))); apl=mix(apl,1.35,ro); }
      if(os>.01){ c=mix(c,vec3(.63,.455,.275)*(.40+1.1*gs)*(.88+.24*n),os*.55); }
      if(bm>.01){ vec2 w=vP+vec2(br(vP*.55),br(vP*.55+27.))*2.6; float br1=(smoothstep(.80,.86,br(mat2(.8,.6,-.6,.8)*w*vec2(1.9,21.)))+smoothstep(.82,.88,br(mat2(.2,.98,-.98,.2)*w*vec2(2.3,24.)+7.)))*smoothstep(.4,.7,br(vP*.4+90.)); c=mix(c,mix(c*vec3(.66,.63,.60),vec3(.27,.22,.17)*(.4+1.6*gb),.5*smoothstep(.3,.7,g2+n-.5)),bm*.85); c*=1.-.45*bm*min(1.,br1)*pres; }
      if(ri>.01){ c=mix(c,c*vec3(.74,.67,.6)*(.86+.28*br(vec2(v*2.6,vP.y*.08))),ri); }
      float ech=li>.02?2.3:1.75; vec4 D=vec4(.25,0.,0.,.5); if((cr>.02||li>.02)&&px<.7) D=dalles((vP+vec2(br(vP*.9),br(vP*.9+31.))*.45)*ech);
      if(cr>.01){ float ep=.35+1.1*smoothstep(.25,.75,br(vP*1.3+40.)), fe=1.-smoothstep(.01*ep,.06*ep+px*2.,D.x), cre=(1.-smoothstep(.05,.24,D.x))*pres, vu=1.-smoothstep(.08,.4,px); c=mix(c,c*vec3(.93,.90,.86)*(.86+.28*mix(.5,D.w,vu)),cr*.8); c*=1.-cr*(.1*cre+.46*fe*vu+.07*(1.-vu)); dN+=D.yz*.2*cr*pres*(1.-li); apl=mix(apl,.7,cr); }
      if(li>.01){ float g=smoothstep(.02,.2,D.x), vase=smoothstep(.5,.66,br(vP*.11+13.)); vec3 q=mix(vec3(.21,.15,.10),mix(vec3(.36,.265,.18),vec3(.56,.42,.285),D.w),mix(.72,g,1.-smoothstep(.1,.5,px)))*(.72+.6*gb); q=mix(q,vec3(.50,.355,.22)*(.45+1.1*gs),vase*.8); c=mix(c,q,li*.92); dN+=D.yz*.7*li*pres*(1.-vase); }
      if(bt>.005){ float sa=smoothstep(.44,.66,br(vP*.055+2.)*.5+br(vP*.23)*.32+n*.24+smoothstep(1.8,3.6,t)*.13), fi=1.-smoothstep(.0,.022+px*.8,dalles(vP*vec2(.52,.7)+vec2(br(vP*2.1),br(vP*2.1+9.))*.3).x)*smoothstep(.38,.6,br(vP*.3+33.)), nid=smoothstep(.66,.72,br(vP*.38+50.)*.72+br(vP*1.9)*.2+n*.12); vec3 q=vec3(.150,.116,.085)*(.5+1.2*gb+.35*n)*(.8+.4*g2);
        float raie=(1.-smoothstep(.06,.075+px,abs(ra)))*step(fract(vP.x/9.),.36)+(1.-smoothstep(.05,.065+px,abs(t-2.95))); q=mix(q,vec3(.46,.37,.26),clamp(raie,0.,1.)*.62*smoothstep(.36,.62,br(vP*vec2(.7,2.6)+80.)*.6+n*.45)); q*=1.-.55*fi*(1.-smoothstep(.2,.9,px)); q=mix(q,c*.72,nid*.9); q=mix(q,c*.94,sa*.93); c=mix(c,q,bt); apl=mix(apl,.45,bt*(1.-sa)); dN*=1.-bt; }
      else if(t<9.){ c*=1.-.13*(1.-smoothstep(4.,9.,t))*smoothstep(12.,14.5,v)*smoothstep(.3,.6,n); }
      vec2 pu=(vP-cadre.xy)/cadre.z+.5; if(max(abs(pu.x-.5),abs(pu.y-.5))<.497){ vec2 P=texture2D(pistes,pu).rg; if(max(P.x,P.y)>.02){ float larg=(n-.5)*1.1+(g2-.5)*.5, a=P.x>.02?1.-smoothstep(.35,1.15,(1.-P.x)*4.+larg):0., b=P.y>.02?1.-smoothstep(.25,.95,(1.-P.y)*4.+larg):0., tr=max(a*.9,b*.46)*(1.-.75*bt); c=mix(c,mix(c*vec3(.66,.61,.56),vec3(.36,.275,.195)*(.45+1.5*gb),.45),tr); apl=mix(apl,.6,tr); dN*=1.-.8*tr; } }
      diffuseColor.rgb=c; }`,
  );
  s.fragmentShader = greffe(f, 'mapN.xy*=normalScale;', 'mapN.xy=mapN.xy*normalScale*apl+dN; mapN=normalize(mapN);');
};

/* ---------- Pistes : seulement ce que la carte dit déjà avoir été vu ---------- */
const PORTE = [0, R + 6],
  but = (x, y) => [x * CASE + 2, -y * CASE + 9];
let troncons = [],
  signature = '';
const detour = (x, y) => [
  [x * CASE + 23, -y * CASE - 8],
  [x * CASE + 25, -y * CASE - 24],
  [x * CASE + 12, -y * CASE - 60],
]; // contourne le bâtiment de la case, au nord du point d'arrivée
function chemin(a, b) {
  // du point d'arrivée de a (plus près de la ville) à celui de b
  const B = but(b.x, b.y);
  let P;
  if (!a.x && !a.y) {
    P = [PORTE, [1, 62], [0, 76]];
    if (b.y < 0) P.push(...detour(b.x, b.y).reverse().slice(1));
    else if (b.x) P.push([b.x * 34, 88], [b.x * 70, 70], [b.x * 96, 36]);
    else P.push([34, 88], [70, 70], [90, 34], [93, -20], [78, -72], [36, -106]);
    P.push(B);
  } else {
    const A = but(a.x, a.y);
    P = b.y > a.y ? [A, ...detour(a.x, a.y), B] : b.y < a.y ? [A, ...detour(b.x, b.y).reverse(), B] : [A, B];
  }
  const c = new THREE.CatmullRomCurve3(
      P.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      'centripetal',
    ),
    n = Math.ceil(c.getLength()),
    Q = c.getSpacedPoints(n);
  return Q.map((p, i) => {
    const q = Q[Math.min(n, i + 1)],
      o = Q[Math.max(0, i - 1)],
      l = Math.hypot(q.x - o.x, q.z - o.z) || 1,
      w =
        Math.min(1, i / 14, (n - i) / 14) *
        ((bruit(p.x * 0.045 + 60, p.z * 0.045) - 0.5) * 8 + (bruit(p.x * 0.16, p.z * 0.16 + 60) - 0.5) * 1.6);
    return [p.x - ((q.z - o.z) / l) * w, p.z + ((q.x - o.x) / l) * w];
  });
}
function releve() {
  // de proche en proche depuis la ville, par les seules cases connues ; une case isolée n'a pas de chemin inventé
  const su = (c) => c && (c.etat !== 'inconnue' || (!c.x && !c.y)),
    S = [...carte.values()]
      .filter(su)
      .map((c) => cle(c.x, c.y) + c.etat[0])
      .join(' ');
  if (S === signature) return false;
  signature = S;
  troncons = [];
  const vus = new Set(['0,0']),
    file = [{ x: 0, y: 0 }];
  for (let i = 0; i < file.length; i++) {
    const a = file[i];
    for (const [u, v] of [
      [0, -1],
      [1, 0],
      [-1, 0],
      [0, 1],
    ]) {
      const k = cle(a.x + u, a.y + v),
        b = carte.get(k);
      if (vus.has(k) || !su(b)) continue;
      vus.add(k);
      file.push(b);
      troncons.push({ a, b, neuf: b.etat === 'vue', P: chemin(a, b) });
    }
  }
  for (const c of carte.values())
    if (su(c) && (c.x || c.y)) {
      const [X, Z] = but(c.x, c.y),
        P = [];
      for (let i = 0; i <= 70; i++) {
        const d = 5.4 * Math.sqrt(i / 70) * (0.75 + 0.5 * tirage(i, c.x * 31 + c.y, 7)),
          a = i * 2.4;
        P.push([X + Math.sin(a) * d, Z + 1 + Math.cos(a) * d * 0.8]);
      }
      troncons.push({ a: c, b: c, neuf: c.etat === 'vue', P, tour: true });
    }
  return true;
}
export const compte = () => [troncons.filter((t) => !t.tour).length, troncons.filter((t) => !t.tour && t.neuf).length]; // [pistes, pistes du jour]
let centreP = [0, 0],
  traceS = [],
  pasM = null;
const semelle = () => {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const x = c.getContext('2d');
  x.filter = 'blur(1.5px)';
  x.fillStyle = '#fff';
  for (const [y, h, l] of [
    [21, 17, 9],
    [49, 9, 7],
  ]) {
    x.globalAlpha = 0.5;
    x.beginPath();
    x.ellipse(16, y, l, h, 0, 0, 7);
    x.fill();
    x.globalAlpha = 0.5;
    for (let k = -h + 3; k < h - 2; k += 5) x.fillRect(16 - l * 0.7, y + k, l * 1.4, 2.4);
  }
  return new THREE.CanvasTexture(c);
};
export function traces(ancre) {
  const neuf = releve();
  if (ancre) centreP = ancre;
  else if (!neuf) return;
  const [ax, ay] = centreP,
    X0 = ax * CASE,
    Z0 = -ay * CASE,
    ech = NP / LP,
    ray = 4 * ech;
  cadre.value.set(X0, Z0, LP);
  grille.fill(0);
  traceS.forEach(oublie);
  traceS = [];
  const pas = [],
    jal = [];
  for (const { b, neuf, P, tour } of troncons) {
    const canal = neuf ? 0 : 1,
      d0 = Math.max(Math.abs(b.x - ax), Math.abs(b.y - ay));
    if (d0 > 5) continue;
    for (const [x, z] of P) {
      const u = (x - X0) * ech + NP / 2 - 0.5,
        v = (z - Z0) * ech + NP / 2 - 0.5;
      for (let j = Math.max(0, Math.ceil(v - ray)); j <= Math.min(NP - 1, v + ray); j++)
        for (let i = Math.max(0, Math.ceil(u - ray)); i <= Math.min(NP - 1, u + ray); i++) {
          const q = 255 * (1 - (Math.hypot(i - u, j - v) + (tour ? 0.55 * ech : 0)) / ray),
            o = (j * NP + i) * 2 + canal;
          if (q > grille[o]) grille[o] = q;
        }
    }
    for (let i = 2; i < P.length - 2; i++) {
      const [x, z] = P[i],
        cap = Math.atan2(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1]),
        s = Math.sin(cap),
        c = Math.cos(cap),
        h = tirage(Math.round(x * 9), Math.round(z * 9), 3),
        g = Math.hypot(x - X0, z - Z0);
      if (neuf && !(tour && i % 2) && g < 96 && h > 0.12 && loinRoute(x, z) > 4)
        for (const w of [-1, 1])
          if (w < 0 || h > 0.35)
            for (const p of [0, 0.5]) {
              const o = w * (0.5 + h * 0.35) + (p ? 0.11 : -0.11),
                a = p + h * 0.3,
                ret = w > 0 && !tour ? pi : 0;
              pas.push([x + c * o + s * a, z - s * o + c * a, cap + ret + (h - 0.5) * 0.5]);
            }
      if (!tour && d0 < 3 && (i + b.x * 7) % (neuf ? 27 : 44) === 13 && loinLit(x, z) > 9 && norme(x, z) > R + 14) {
        const o = (h < 0.5 ? -1 : 1) * 1.9,
          a = x + c * o,
          e = z - s * o;
        if (loinRoute(a, e) > 5)
          jal.push([
            a,
            sol(a, e),
            e,
            h * 6.28,
            0.9 + h * 0.25,
            (h - 0.5) * (neuf ? 0.16 : 0.7),
            (0.5 - ((h * 1.7) % 1)) * (neuf ? 0.16 : 0.6),
          ]);
      }
    }
  }
  pistes.needsUpdate = true;
  if (jal.length && pieces.d_jalon) traceS.push(serie('d_jalon', jal));
  if (pas.length) {
    pasM ||= [
      new THREE.PlaneGeometry(0.17, 0.36).rotateX(-pi / 2),
      new THREE.MeshStandardMaterial({
        color: '#2e2015',
        map: semelle(),
        transparent: true,
        opacity: 0.62,
        roughness: 1,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    ];
    const m = new THREE.InstancedMesh(...pasM, pas.length),
      q = new THREE.Quaternion(),
      t = new THREE.Quaternion(),
      M = new THREE.Matrix4(),
      N = new THREE.Vector3(),
      H = new THREE.Vector3(0, 1, 0),
      U = new THREE.Vector3(1, 1, 1),
      V = new THREE.Vector3();
    pas.forEach(([x, z, a], i) => {
      const y = sol(x, z);
      q.setFromUnitVectors(H, N.set(y - sol(x + 0.6, z), 0.6, y - sol(x, z + 0.6)).normalize()).multiply(
        t.setFromAxisAngle(H, a),
      );
      m.setMatrixAt(i, M.compose(V.set(x, y + 0.03, z), q, U));
    });
    m.receiveShadow = true;
    const g = new THREE.Group();
    g.add(m);
    scene.add(g);
    traceS.push(g);
  }
}

/* ---------- Semis : ce que chaque terrain porte, et ce qui borde la route ---------- */
const seg = (x, z, a, b) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    t = borne(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v), 0, 1);
  return Math.hypot(x - a[0] - u * t, z - a[1] - v * t);
};
const DET = [
  [2, 9],
  [23, -8],
  [25, -24],
  [12, -60],
  [2, -123],
];
function libre(x, z, r, petit) {
  // laisse la ville, l'arrivée du joueur, le bâtiment et les passages dégagés
  if (norme(x, z) < R + (petit ? 13 : 37) + r) return false;
  const a = Math.round(x / CASE),
    b = Math.round(z / CASE),
    u = x - a * CASE,
    v = z - b * CASE;
  if ((Math.abs(u) < 21 + r && v > -32 - r && v < 2 + r) || Math.hypot(u - 2, v - 10) < (petit ? 6 : 15) + r)
    return false;
  const e = (petit ? 1.2 : 4) + r;
  if (Math.abs(v - 9) < e) return false;
  for (let i = 0; i < 4; i++)
    if (seg(u, v, DET[i], DET[i + 1]) < e || (i > 1 && seg(u, v - CASE, DET[i], DET[i + 1]) < e)) return false;
  return true;
}
const PETITS = new Set(['d_os', 'd_crane', 'd_dalles', 'd_souche']); // invisibles au-delà d'une case
let obstacles = [];
const barre = (x, z, r) => obstacles.push([x, z, r]);
const GARDE = {
  rocher: [0.6, 0.2, 0.16, 1, 0.3, 0.4],
  arbre: [0.45, 0.1, 0.25, 0.3, 0.2, 1],
  touffe: [0.9, 0.4, 0.12, 0.6, 0.3, 1],
  caillou: [0.8, 0.12, 0.3, 1, 0.6, 0.7],
};
const part = (g, x, z) => {
  const [c, r, o, d] = nature(x, z),
    b = Math.max(0, -o),
    q = Math.max(0, o),
    s = Math.max(0, 1 - c - r - b - q - d);
  return g[0] * s + g[1] * d + g[2] * c + g[3] * r + g[4] * q + g[5] * b;
};
const pli = (x, z, cap, l) => {
  const s = Math.cos(cap) * l,
    c = -Math.sin(cap) * l;
  return Math.atan2(sol(x + s, z + c) - sol(x - s, z - c), 2 * l);
}; // une pièce longue suit la pente
// ancre : case regardée ; E : rayon affiché ; base : [pièce, places] du semis commun de scene.js
export function dresse([ax, ay], E, leger, base) {
  obstacles = [];
  for (let j = -E; j <= E; j++)
    for (let i = -E; i <= E; i++)
      if (ax + i || ay + j) barre((ax + i) * CASE + COIN[0], -(ay + j) * CASE + COIN[1], 3.4); // la place d'un campement
  const S = {},
    C2 = [],
    met = (n, p, r = 0) => {
      (S[n] ||= []).push(p);
      if (r) barre(p[0], p[2], r);
    },
    X0 = ax * CASE,
    Z0 = -ay * CASE,
    prox = (x, z) => Math.max(Math.abs(x - X0), Math.abs(z - Z0)) / CASE - 0.5;
  const pose = (n, x, z, cap, e = 1, enf = 0.05, l = 0, r = 0) =>
    met(n, [x, sol(x, z) - enf, z, cap, e, 0, l ? pli(x, z, cap, l) : 0], r);
  for (let j = -E; j <= E; j++)
    for (let i = -E; i <= E; i++) {
      const cx = ax + i,
        cy = ay + j,
        X = cx * CASE,
        Z = -cy * CASE,
        r = alea(Math.floor(tirage(cx, cy, 1) * 4e9)),
        p1 = Math.max(Math.abs(i), Math.abs(j)) < 2,
        T = terrainDe(cx, cy);
      const seme = (n, nb, ray, f, { petit, enf = 0.05, l = 0, ob = 0, partout } = {}) => {
          for (let k = 0; k < nb; k++) {
            const x = X + (r() - 0.5) * 158,
              z = Z + (r() - 0.5) * 158,
              a = r() * 6.28,
              e = f(r),
              q = r();
            if (nb < 1 && q > nb) continue;
            const N = nature(x, z),
              w = { craquele: N[0], rocaille: N[1], ossuaire: N[2], bois: -N[2], dunes: N[3], sable: 1 }[T];
            if (
              (!partout && w < 0.42) ||
              !libre(x, z, ray * e, petit) ||
              loinRoute(x, z) < 5.5 + ray * e ||
              loinLit(x, z) < 9 + ray * e
            )
              continue;
            if (!petit && obstacles.some((o) => Math.hypot(o[0] - x, o[1] - z) < (ob || ray) * e + 1.5)) continue;
            pose(n, x, z, a, e, enf * e, l, ob * e);
          }
        },
        un = () => 1,
        uni = (a, b) => (q) => a + q() * (b - a);
      if (T === 'rocaille') {
        seme('d_strates', 20, 3.4, uni(0.6, 1.5), { enf: 0.12, l: 2, ob: 4.6 });
        seme('rocher', 60, 1.3, (q) => 0.5 + q() ** 2 * 4.2, { enf: 0.14 });
        if (p1) seme('caillou', leger ? 90 : 260, 0.3, (q) => 0.06 + q() ** 3 * 0.2, { petit: true, enf: 0.2 });
        seme('d_mort_b', 2, 1, uni(0.6, 0.9));
      }
      if (T === 'ossuaire') {
        seme('d_cotes', 16, 3.4, uni(0.7, 1.15), { enf: 0.2, ob: 7 });
        seme('d_carcasse', 20, 1.6, uni(0.9, 1.15), { ob: 2.5 });
        if (p1) {
          seme('d_crane', 44, 0.6, uni(0.85, 1.15), { petit: true, enf: 0.06 });
          seme('d_os', leger ? 60 : 170, 0.7, uni(0.7, 1.3), { petit: true, enf: 0.02 });
        }
      }
      if (T === 'bois') {
        seme('d_mort', 26, 1, uni(0.75, 1.5), { enf: 0.1, ob: 1.2 });
        seme('d_mort_b', 24, 1, uni(0.8, 1.5), { enf: 0.1, ob: 1.2 });
        seme('d_souche', 18, 0.8, uni(0.7, 1.2), { enf: 0.08 });
        seme('d_tronc', 18, 2, uni(0.7, 1.3), { enf: 0.1, l: 1.6, ob: 2.6 });
      }
      if (T === 'craquele') {
        seme('d_mort_b', 2, 1, uni(0.6, 1), { ob: 1.2 });
        seme('d_carcasse', 2, 1.6, un, { ob: 2.5 });
        seme('d_tronc', 1, 2, uni(0.6, 1), { l: 1.6, ob: 2.6 });
        if (p1) seme('d_os', 6, 0.7, un, { petit: true, enf: 0.02 });
      }
      if (T === 'sable') {
        seme('d_mort', 2, 1, uni(0.6, 1), { ob: 1.2 });
        seme('d_carcasse', 1, 1.6, un, { ob: 2.5 });
        seme('d_souche', 2, 0.8, uni(0.7, 1));
        if (p1) seme('d_os', 4, 0.7, un, { petit: true, enf: 0.02 });
      }
      seme('d_camp', 0.3, 3.4, un, { enf: 0.04, l: 2, ob: 4.5, partout: true });
      if ((T === 'sable' || T === 'craquele' || T === 'bois') && tirage(cx, cy, 8) < 0.55) {
        let a = r() * 6.28,
          x = X + (r() - 0.5) * 90,
          z = Z + (r() < 0.5 ? -1 : 1) * (38 + r() * 14);
        const n = 5 + Math.floor(r() * 6),
          g = r() < 0.5 ? 'd_cloture' : 'd_cloture_b';
        a = (r() - 0.5) * 0.8;
        for (let k = 0; k < n; k++, a += (r() - 0.5) * 0.16) {
          x += Math.cos(a) * 6;
          z -= Math.sin(a) * 6;
          if (r() < 0.2 || !libre(x, z, 3) || loinRoute(x, z) < 8 || loinLit(x, z) < 14) continue;
          pose(g, x, z, a, 1, 0.04, 3, 3.4);
        }
      }
    }
  // Le long de la route
  const x1 = X0 - (E + 0.5) * CASE,
    x2 = X0 + (E + 0.5) * CASE,
    vis = (z) => Math.abs(z - Z0) < (E + 0.5) * CASE,
    cap = (x) => -Math.atan(pente(x)),
    poteaux = [];
  for (let k = Math.ceil(x1 / 38); k * 38 < x2; k++) {
    const x = k * 38,
      a = cap(x),
      h = (s) => tirage(k, 9, s),
      cote = route(x) < 66 ? 1 : -1,
      z = route(x) + cote * 8.6;
    if (!vis(z)) continue;
    const v = loinLit(x, z),
      ok = k && norme(x, z) > R + 30; // rien devant la porte
    if (v > 16 && ok) {
      const c = h(1) < 0.2,
        p = [x, sol(x, z) - 0.05, z, a + pi / 2, 1, (h(2) - 0.5) * (h(3) < 0.25 ? 0.3 : 0.08), (h(4) - 0.5) * 0.1];
      met(c ? 'd_poteau_casse' : 'd_poteau', p, c ? 3.6 : 1);
      poteaux.push({ k, p, c });
    }
    if (h(5) < 0.3 && v > 24) {
      const w = x + 14 + h(6) * 8,
        d = (h(7) - 0.5) * 9,
        y = route(w) + d,
        n = ['d_berline', 'd_pickup', 'd_flanc'][Math.floor(h(8) * 3)],
        b = cap(w) + (h(10) - 0.5) * 1.5 + (h(11) < 0.5 ? pi : 0);
      pose(n, w, y, b, 1, 0.06, 1.5, 9.5);
    }
    if (h(12) < 0.55 && v > 20) {
      const w = x + h(13) * 30,
        y = route(w) + (h(14) - 0.5) * 6;
      pose('d_dalles', w, y, h(15) * 6.28, 0.9 + h(16) * 0.3, 0.03, 1);
    }
    if (h(17) < 0.22 && v > 20) {
      const w = x + 6 + h(18) * 9,
        g = h(19),
        y = route(w) - cote * 5.6;
      if (norme(w, y) > R + 30)
        pose(
          g < 0.4 ? 'd_panneau_tri' : g < 0.7 ? 'd_panneau_rond' : 'd_panneau_dir',
          w,
          y,
          cap(w) + ((h(20) < 0.5 ? 1 : -1) * pi) / 2 + (h(21) - 0.5) * 0.5,
          1,
          0.02,
          0,
          1.4,
        );
      S[g < 0.4 ? 'd_panneau_tri' : g < 0.7 ? 'd_panneau_rond' : 'd_panneau_dir']
        ?.at(-1)
        ?.splice(5, 2, (h(22) - 0.5) * 0.3, (h(23) - 0.5) * 0.3);
    }
    if (h(24) < 0.2 && v > 26 && Math.abs(x + 6) > 16)
      for (let q = 0; q < 3; q++) {
        const w = x + q * 6,
          y = route(w) + cote * 4.6;
        if (norme(w, y) > R + 30) pose('d_glissiere', w, y, cap(w) + (cote < 0 ? pi : 0), 1, 0.03, 3, 0);
      }
  }
  for (let k = rang(x1); k <= rang(x2); k++) {
    let x = lit(66, k);
    for (let i = 0; i < 9; i++) x = lit(route(x), k);
    const z = route(x);
    if (x > x1 && x < x2 && vis(z)) {
      met('d_pont', [x, bas(z, k) + 2.72, z, cap(x), 1], 16);
      for (const s of [-1, 1])
        for (const c of [-1, 1])
          for (const q of [0, 1]) {
            const w = x + s * (16.6 + q * 6),
              y = route(w) + c * 4.3;
            pose('d_glissiere', w, y, cap(w) + (c > 0 ? 0 : pi), 1, 0.03, 3, 0);
          }
    }
    for (let m = Math.ceil((Z0 - (E + 0.5) * CASE) / 9); m * 9 < Z0 + (E + 0.5) * CASE; m++) {
      const h = (s) => tirage(m, k, 40 + s),
        z2 = m * 9,
        x3 = lit(z2, k);
      if (Math.abs(x3 - X0) > (E + 0.5) * CASE) continue;
      if (h(1) < 0.5) {
        const x = x3 + (h(2) - 0.5) * 16,
          e = 0.4 + h(3) ** 2 * 1.6;
        if (loinRoute(x, z2) > 9 && Math.abs(((((z2 + CASE / 2) % CASE) + CASE) % CASE) - CASE / 2 - 9) > 5)
          met('rocher', [x, sol(x, z2) - e * 0.14, z2, h(4) * 6.28, e]);
      }
      if (h(5) < 0.1) {
        const x = x3 + (h(6) - 0.5) * 8;
        if (loinRoute(x, z2) > 14) pose('d_tronc', x, z2, h(7) * 6.28, 1, 0.06, 1.6, 2.6);
      }
      if (prox(x3, z2) < 1)
        for (let q = 0; q < (leger ? 4 : 9); q++) {
          const x = x3 + (h(10 + q) - 0.5) * 14,
            z = z2 + h(30 + q) * 9,
            e = 0.08 + h(50 + q) ** 2 * 0.34;
          met('caillou', [x, sol(x, z) - e * 0.2, z, h(70 + q) * 6.28, e]);
        }
    }
  }
  // Le semis commun, clairsemé selon le terrain et retiré de la chaussée et des passages
  for (const [n, P] of base)
    for (const p of P) {
      const g = GARDE[n],
        x = p[0],
        z = p[2],
        borneP = n === 'piquet' || n === 'borne';
      if (loinRoute(x, z) < 4.4 + (g ? p[4] : 0) || (borneP && loinLit(x, z) < 6.5)) continue;
      if (
        (g && tirage(Math.round(x * 7), Math.round(z * 7), 6) > part(g, x, z)) ||
        (!borneP && n !== 'touffe' && n !== 'caillou' && obstacles.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2]))
      )
        continue;
      if ((n === 'rocher' || n === 'arbre') && !libre(x, z, 1.2 * p[4], norme(x, z) < R + 40)) continue;
      met(n, p);
    }
  poseDecor(S);
  const O = [];
  for (const [n, P] of Object.entries(S)) {
    if (!pieces[n]) continue;
    if (n === 'piquet' || n === 'borne') {
      O.push(serie(n, P));
      continue;
    }
    const a = P.filter((p) => prox(p[0], p[2]) < 1),
      b = P.filter((p) => prox(p[0], p[2]) >= 1);
    if (a.length) {
      const o = serie(n, a, { ombre: n !== 'd_dalles' && n !== 'd_os' && !ombres[n] });
      O.push(o);
      if (ombres[n]) {
        const k = new THREE.InstancedMesh(ombres[n], ombreM, a.length);
        k.instanceMatrix.copy(o.children[0].instanceMatrix);
        k.castShadow = true;
        o.add(k);
      }
    }
    if (b.length && !PETITS.has(n)) O.push(serie(pieces[n + '_l'] ? n + '_l' : n, b, { ombre: false }));
  }
  const w = fils(poteaux.filter((q) => prox(q.p[0], q.p[2]) < 2));
  if (w) O.push(w);
  return fusionne(O);
}
let filM = null;
function fils(P) {
  // d'un poteau à l'autre : quelques fils tiennent, les autres pendent jusqu'au sol
  const T = [],
    M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    U = new THREE.Vector3(1, 1, 1),
    pts = P.map(({ k, p, c }) => {
      M.compose(new THREE.Vector3(p[0], p[1], p[2]), q.setFromEuler(e.set(p[5], p[3], p[6])), U);
      return { k, c, a: [-1.05, -0.5, 0.5, 1.05].map((x) => new THREE.Vector3(x, 7.62, 0.13).applyMatrix4(M)) };
    });
  const tube = (L) => {
    const n = L.length;
    for (let i = 0; i < n - 1; i++) T.push(L[i], L[i + 1]);
  };
  for (let i = 0; i < pts.length; i++) {
    const A = pts[i],
      B = pts[i + 1];
    if (A.c) continue;
    for (let f = 0; f < 4; f++) {
      const h = tirage(A.k, f, 60),
        a = A.a[f],
        b = B && B.k === A.k + 1 && !B.c ? B.a[f] : null;
      if (b && h < 0.42) {
        const L = [];
        for (let j = 0; j <= 12; j++) {
          const t = j / 12,
            p = a.clone().lerp(b, t);
          p.y -= (1.1 + h * 2) * 4 * t * (1 - t);
          L.push(p);
        }
        tube(L);
      } else if (h < 0.86) {
        const s = h < 0.64 ? 1 : -1,
          l = 2 + h * 6,
          L = [];
        for (let j = 0; j <= 16; j++) {
          const t = j / 16,
            e = Math.max(0, t - 0.45) / 0.55,
            x = a.x + s * l * (0.18 * t + 1.5 * e ** 1.7),
            z = a.z + (tirage(A.k, f, 61) - 0.5) * 3 * t + Math.sin(e * 7 + f) * 0.5 * e,
            y0 = sol(x, z) + 0.025,
            k = Math.min(1, t / 0.62);
          L.push(new THREE.Vector3(x, y0 + (a.y - y0) * (1 - k) ** 1.35, z));
        }
        tube(L);
      }
    }
  }
  if (!T.length) return null;
  const V = [],
    I = [],
    d = new THREE.Vector3(),
    u = new THREE.Vector3(),
    v = new THREE.Vector3();
  for (let i = 0; i < T.length; i += 2) {
    d.subVectors(T[i + 1], T[i]).normalize();
    u.set(d.z, 0, -d.x).normalize();
    if (!u.lengthSq()) u.set(1, 0, 0);
    v.crossVectors(d, u);
    const o = V.length / 3;
    for (const p of [T[i], T[i + 1]])
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094,
          c = Math.cos(a) * 0.012,
          s = Math.sin(a) * 0.012;
        V.push(p.x + u.x * c + v.x * s, p.y + u.y * c + v.y * s, p.z + u.z * c + v.z * s);
      }
    for (let k = 0; k < 3; k++) {
      const n = (k + 1) % 3;
      I.push(o + k, o + n, o + 3 + k, o + n, o + 3 + n, o + 3 + k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  filM ||= new THREE.MeshStandardMaterial({ color: '#1d1a17', roughness: 0.8, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, filM),
    o = new THREE.Group();
  m.castShadow = true;
  o.add(m);
  o.userData.g = g;
  scene.add(o);
  return o;
}
export const range = (o) => {
  oublie(o);
  o.userData.g?.dispose();
};
// Vu de loin, un modèle à plusieurs matières devient une seule maille, chaque matière réduite à sa teinte moyenne :
// un appel de dessin au lieu de cinq
const teintes = new Map(),
  teinte = (m) => {
    let c = teintes.get(m);
    if (c) return c;
    c = m.color.clone();
    if (m.map) {
      const t = document.createElement('canvas'),
        n = 32;
      t.width = t.height = n;
      const x = t.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(m.map.image, 0, 0, n, n);
      const d = x.getImageData(0, 0, n, n).data,
        q = new THREE.Color(),
        s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) {
        q.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace);
        s[0] += q.r;
        s[1] += q.g;
        s[2] += q.b;
      }
      c.r *= s[0] / n / n;
      c.g *= s[1] / n / n;
      c.b *= s[2] / n / n;
    }
    teintes.set(m, c);
    return c;
  };
const ombres = {},
  ombreM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); // une seule maille porte l'ombre des modèles à plusieurs matières
let uniM = null;
const fond = (P) => {
  uniM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  return [
    {
      g: mergeGeometries(
        P.map(({ g, m }) => {
          const t = teinte(m),
            n = g.attributes.position.count,
            C = new Float32Array(n * 3),
            v = m.vertexColors && g.attributes.color,
            o = new THREE.BufferGeometry();
          for (let i = 0; i < n; i++) {
            C[i * 3] = t.r * (v ? v.getX(i) : 1);
            C[i * 3 + 1] = t.g * (v ? v.getY(i) : 1);
            C[i * 3 + 2] = t.b * (v ? v.getZ(i) : 1);
          }
          o.setIndex(g.index);
          o.setAttribute('position', g.attributes.position);
          o.setAttribute('normal', g.attributes.normal);
          o.setAttribute('color', new THREE.BufferAttribute(C, 3));
          return o;
        }),
      ),
      m: uniM,
    },
  ];
};
// De près, les grandes surfaces gardent leur matière ; la petite quincaillerie est fondue de la même façon
const aire = (g) => {
  const p = g.attributes.position,
    I = g.index,
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  let s = 0;
  for (let i = 0; i < I.count; i += 3) {
    a.fromBufferAttribute(p, I.getX(i));
    s += b
      .fromBufferAttribute(p, I.getX(i + 1))
      .sub(a)
      .cross(c.fromBufferAttribute(p, I.getX(i + 2)).sub(a))
      .length();
  }
  return s;
};
export async function chargeDesert() {
  for (const n of (await lire(v9)).scene.children) {
    const P = parties(n, true);
    pieces[n.name] = P.length > 1 && (n.name.endsWith('_l') || n.name === 'd_jalon') ? fond(P) : P;
    if (P.length > 2 && pieces[n.name] === P) {
      ombres[n.name] = fond(P)[0].g;
      const Q = P.map((q) => [aire(q.g), q])
          .sort((a, b) => b[0] - a[0])
          .map((q) => q[1]),
        k = /berline|pickup|flanc/.test(n.name) ? 2 : 1;
      if (Q.length > k + 1) pieces[n.name] = [...Q.slice(0, k), ...fond(Q.slice(k))];
    }
  }
}
