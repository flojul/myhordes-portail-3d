// Les flammes : rien de modelé, un feu calculé en direct (langues de bruit qui montent, cœur clair, pointe rouge)
// et ses étincelles.
import * as THREE from 'three';
const temps = { value: 0 },
  vif = { value: 1 },
  haut = { value: 800 },
  NOMBRE = 48,
  PLANS = 4,
  ETINC = 26;
const BRUIT = `float al(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(al(i),al(i+vec2(1.,0.)),f.x),mix(al(i+vec2(0.,1.)),al(i+vec2(1.,1.)),f.x),f.y); }
float fb(vec2 p){ return br(p)*.55+br(p*2.03+3.1)*.28+br(p*4.1+7.7)*.17; }`;
const g = new THREE.InstancedBufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
g.setIndex([0, 1, 2, 0, 2, 3]);
const A = new THREE.InstancedBufferAttribute(new Float32Array(NOMBRE * PLANS * 4), 4),
  B = new THREE.InstancedBufferAttribute(new Float32Array(NOMBRE * PLANS * 4), 4);
g.setAttribute('ou', A);
g.setAttribute('quoi', B);
const C = new THREE.InstancedBufferAttribute(new Float32Array(NOMBRE * PLANS), 1);
g.setAttribute('bleu', C);
g.instanceCount = 0;
const melange = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};
const flammes = new THREE.Mesh(
  g,
  new THREE.ShaderMaterial({
    ...melange,
    side: THREE.DoubleSide,
    uniforms: { t: temps, force: vif },
    // chaque feu a quelques plans tournés vers l'œil, décalés autour du foyer, ce qui lui donne du volume
    vertexShader: `attribute vec4 ou, quoi; attribute float bleu; varying vec2 u; varying float s, e, bl;
    void main(){ u=position.xy; bl=bleu; s=quoi.y; e=quoi.x/ou.w; vec3 c=ou.xyz, v=cameraPosition-c; vec2 f=normalize(v.xz+vec2(.0001)); vec3 d=vec3(f.y,0.,-f.x), pr=vec3(f.x,0.,f.y);
      float inc=clamp(v.y/length(v),0.,1.)*.45; vec3 h=normalize(vec3(0.,1.,0.)-pr*inc);
      vec3 p=c+d*(position.x*ou.w*1.5+quoi.z*ou.w)+pr*quoi.w*ou.w+h*position.y*quoi.x; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float t, force; varying vec2 u; varying float s, e, bl; ${BRUIT}
    void main(){ float y=u.y, x=u.x*1.5, T=t*(1.15+.25*fract(s*7.3)); 
      float lent=fb(vec2(x*.9+s,y*1.3*e*.6-T*.9)), vif=fb(vec2(x*2.6+s*3.,y*2.1*e*.6-T*2.1));
      x+=(lent-.5)*1.5*y+(vif-.5)*.55*y;
      float l=.98*pow(max(0.,1.-y),.62)*(.55+.45*smoothstep(0.,.22,y)), f=1.-abs(x)/max(l,.02);
      f+=(vif-.52)*(.7+2.3*y)-.42*y*y; f*=smoothstep(1.,.72,y);
      float a=smoothstep(.02,.34,f)*smoothstep(0.,.07,y), k=clamp(f*(1.15-.62*y),0.,1.);
      vec3 c=mix(vec3(.55,.03,.0),vec3(1.5,.27,.015),smoothstep(.02,.3,k)); c=mix(c,vec3(2.3,.95,.12),smoothstep(.28,.62,k)); c=mix(c,vec3(2.7,1.9,.75),smoothstep(.62,1.,k));
      c=bl<0.?vec3(c.r,c.g*.16,c.b*.3+c.r*.05):mix(c,vec3(c.b*.5+c.r*.06,c.g*.75+c.r*.12,c.r*.95+.1),bl); a*=.62+.38*k; if(a<.004) discard; gl_FragColor=vec4(c*a*force,a*.72); }`,
  }),
);
flammes.frustumCulled = false;
flammes.renderOrder = 3;
const ge = new THREE.BufferGeometry(),
  P = new THREE.BufferAttribute(new Float32Array(NOMBRE * ETINC * 3), 3),
  Q = new THREE.BufferAttribute(new Float32Array(NOMBRE * ETINC * 4), 4),
  D = new THREE.BufferAttribute(new Float32Array(NOMBRE * ETINC), 1);
ge.setAttribute('bleu', D);
ge.setAttribute('position', P);
ge.setAttribute('q', Q);
ge.setDrawRange(0, 0);
const etincelles = new THREE.Points(
  ge,
  new THREE.ShaderMaterial({
    ...melange,
    uniforms: { t: temps, haut },
    vertexShader: `attribute vec4 q; attribute float bleu; uniform float t, haut; varying float v, bl; void main(){ bl=bleu; float k=fract(t*q.w+q.z), a=q.z*41.; v=k; vec3 p=position; float r=q.x*(.25+.6*fract(q.z*17.));
      p.x+=cos(a)*r+sin(t*1.9+a)*.16*q.x*k+k*k*.5; p.z+=sin(a)*r+cos(t*1.6+a*2.)*.16*q.x*k; p.y+=k*q.y*1.45; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.03*(1.-k*.6)/-m.z,1.,6.); }`,
    fragmentShader:
      'varying float v, bl; void main(){ float a=smoothstep(.5,.1,length(gl_PointCoord-.5))*smoothstep(0.,.12,v)*(1.-v); gl_FragColor=vec4((bl<0.?vec3(2.6,.2,.15):mix(vec3(2.6,.85,.12),vec3(.2,.9,2.4),bl))*a,a*.5); }',
  }),
);
etincelles.frustumCulled = false;
etincelles.renderOrder = 4;
export let foyers = []; // feux qu'on entend, les âmes sont muettes : [x, y, z, rayon, hauteur]
export const feuVif = new THREE.Group();
feuVif.add(flammes, etincelles);
let cle = '';
export function allumeFeux(L) {
  // L : [x, y, z, rayon, hauteur, bleu], bleu à 1 pour une âme, à -1 pour une âme rouge
  const c = JSON.stringify(L);
  if (c === cle) return;
  cle = c;
  L = L.slice(0, NOMBRE);
  foyers = L.filter((f) => f.length < 6);
  let n = 0,
    m = 0;
  L.forEach(([x, y, z, r, h, b = 0], i) => {
    for (let k = 0; k < PLANS; k++, n++) {
      const s = i * 3.7 + k * 1.93,
        q = [
          [0, 0, 1],
          [-0.34, 0.3, 0.72],
          [0.36, 0.22, 0.66],
          [0.05, -0.35, 0.85],
        ][k];
      A.setXYZW(n, x, y, z, r * (k ? 0.78 : 1));
      B.setXYZW(n, h * q[2], s, q[0], q[1]);
      C.setX(n, b);
    }
    for (let k = 0; k < ETINC; k++, m++) {
      P.setXYZ(m, x, y + h * 0.25, z);
      D.setX(m, b);
      Q.setXYZW(m, r, h, (k * 0.618 + i * 0.37) % 1, 0.28 + ((k * 0.37) % 1) * 0.3);
    }
  });
  g.instanceCount = n;
  ge.setDrawRange(0, m);
  for (const a of [A, B, C, P, Q, D]) a.needsUpdate = true;
}
export function animeFeux(t, h, nuit) {
  temps.value = t;
  haut.value = h;
  vif.value = 1 - nuit * 0.5;
} // la nuit l'image est plus exposée : le feu garde sa couleur
