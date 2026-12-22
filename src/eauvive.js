// L'eau vive : bassins (rides, reflets, écume sous les chutes), jets qui retombent et gouttes. Tout est calculé en direct, rien n'est modelé.
import * as THREE from 'three';
const temps = { value: 0 }, nuit = { value: 0 }, astre = { value: new THREE.Vector3(0, 1, 0) }, ciel = { value: new THREE.Color('#9fc3d6') }, haut = { value: 800 };
const BRUIT = `float al(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(al(i),al(i+vec2(1.,0.)),f.x),mix(al(i+vec2(0.,1.)),al(i+vec2(1.,1.)),f.x),f.y); }`, CHUTES = 12;
// Bassin rond : r rayon, chutes [[x, z]] en coordonnées du bassin
export function bassin(r, { chutes = [], fond = '#0d4a5c', clair = '#3f9fae' } = {}) {
  const c = Array.from({ length: CHUTES }, (_, i) => new THREE.Vector2(...(chutes[i] || [99, 99])));
  const m = new THREE.ShaderMaterial({ uniforms: { t: temps, nuit, astre, ciel, r: { value: r }, chutes: { value: c }, fond: { value: new THREE.Color(fond) }, clair: { value: new THREE.Color(clair) } },
    vertexShader: 'varying vec2 p; varying vec3 w; void main(){ p=vec2(position.x,-position.y); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `uniform float t,nuit,r; uniform vec3 astre,ciel,fond,clair; uniform vec2 chutes[${CHUTES}]; varying vec2 p; varying vec3 w; ${BRUIT}
      float h(vec2 q){ float s=(br(q*3.+vec2(t*.5,t*.3))+br(q*6.3-vec2(t*.6,-t*.45))*.5)*.05; for(int i=0;i<${CHUTES};i++){ float d=distance(q,chutes[i]); if(d<2.) s+=sin(d*34.-t*9.)*exp(-d*4.2)*.03; } return s; }
      float maille(vec2 q){ q*=4.; float a=1.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.3+t*.8),cos(q.x*1.1-t*.7))*.6; a=min(a,abs(sin(q.x)*sin(q.y+float(i)))); } return pow(1.-a,9.); }
      void main(){ float e=.012; float k=h(p); vec3 n=normalize(vec3(-(h(p+vec2(e,0.))-k)/e*.55,1.,-(h(p+vec2(0.,e))-k)/e*.55)), v=normalize(cameraPosition-w);
        float bord=smoothstep(r,r*.55,length(p)), fr=.04+.96*pow(1.-max(0.,dot(n,v)),4.); vec3 c=mix(clair,fond,bord*.8+.1); c+=clair*maille(p+n.xz*.3)*.55*(1.-bord*.5);
        c=mix(c,ciel*1.15,clamp(fr*.75,0.,1.)); float l=pow(max(0.,dot(reflect(-astre,n),v)),140.); c+=vec3(1.,.95,.82)*l*2.2;
        float ec=0.; for(int i=0;i<${CHUTES};i++){ float d=distance(p,chutes[i]); ec=max(ec,smoothstep(.24,.03,d+br(p*17.+t*2.5)*.13)); } ec=max(ec,smoothstep(r-.09,r,length(p)+br(p*9.-t*.6)*.07)*.35);
        c=mix(c,vec3(.92,.97,1.),ec*.8); c*=mix(1.,.3,nuit); gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m); o.rotation.x = -Math.PI / 2; return o;
}
// Jets : [x0, y0, z0, x1, y1, z1, élan vers le haut, grosseur]
const eauJet = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: temps, nuit, astre }, vertexShader: 'attribute vec3 q; varying vec3 u,n,v; void main(){ u=q; vec4 m=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*normal); v=cameraPosition-m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }',
  fragmentShader: `uniform float t,nuit; uniform vec3 astre; varying vec3 u,n,v; ${BRUIT}
    void main(){ float s=sqrt(u.x), a=br(vec2(u.y*7.+u.z*13.,s*9.-t*5.5)), b=br(vec2(u.y*15.+u.z*5.,s*24.-t*11.)), f=abs(dot(normalize(n),normalize(v)));
      float o=.34+.5*a+.3*b-.2; o*=mix(1.,smoothstep(.25,.75,a+b*.5),smoothstep(.45,1.,u.x)); o*=smoothstep(0.,.05,u.x)*(.45+.55*(1.-f)); 
      vec3 c=mix(vec3(.42,.68,.78),vec3(.97,1.,1.),clamp(a*.6+b*.6+(1.-f)*.3,0.,1.)); c+=pow(max(0.,dot(reflect(-astre,normalize(n)),normalize(v))),24.)*.7; c*=mix(1.,.36,nuit); gl_FragColor=vec4(c,clamp(o*1.25,0.,.92)); }` });
const goutte = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: temps, nuit, haut }, vertexShader: 'attribute vec4 q; uniform float t,haut; varying float a; void main(){ float k=fract(t*q.w+q.z); vec3 p=position; float g=q.z*39.; p.xz+=vec2(cos(g),sin(g))*q.x*k; p.y+=q.y*4.*k*(1.-k); a=smoothstep(0.,.08,k)*(1.-k); vec4 m=viewMatrix*modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(haut*.028/-m.z,1.,5.); }',
  fragmentShader: 'uniform float nuit; varying float a; void main(){ float d=smoothstep(.5,.15,length(gl_PointCoord-.5)); gl_FragColor=vec4(vec3(.9,.97,1.)*mix(1.,.4,nuit),d*a*.85); }' });
export function jets(L) {
  const P = [], N = [], Q = [], I = [], G = [], GQ = [], M = 18, C = 7, o = new THREE.Group(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  L.forEach(([x0, y0, z0, x1, y1, z1, elan = .1, gros = .035], j) => {
    const base = P.length / 3, y = (s) => y0 + elan * s - (y0 + elan - y1) * s * s; X.set(z1 - z0, 0, x0 - x1).normalize(); if (!X.lengthSq()) X.set(1, 0, 0);
    for (let i = 0; i <= M; i++) { const s = i / M; T.set(x1 - x0, elan - 2 * (y0 + elan - y1) * s, z1 - z0).normalize(); Y.crossVectors(T, X); const g = gros * (.8 + .7 * s * s); for (let k = 0; k <= C; k++) { const a = k / C * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), n = [X.x * c + Y.x * d, X.y * c + Y.y * d, X.z * c + Y.z * d]; P.push(x0 + (x1 - x0) * s + n[0] * g, y(s) + n[1] * g, z0 + (z1 - z0) * s + n[2] * g); N.push(...n); Q.push(s, k / C, j); if (i < M && k < C) { const b = base + i * (C + 1) + k; I.push(b, b + 1, b + C + 1, b + 1, b + C + 2, b + C + 1); } } }
    for (let k = 0; k < 12; k++) { G.push(x1, y1 + .01, z1); GQ.push(.1 + (k * .37 % 1) * .16, .1 + (k * .71 % 1) * .16, (k * .618 + j * .29) % 1, 1.3 + (k * .43 % 1) * .8); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); const m = new THREE.Mesh(g, eauJet); m.renderOrder = 2;
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); h.setAttribute('q', new THREE.Float32BufferAttribute(GQ, 4)); const p = new THREE.Points(h, goutte); p.renderOrder = 3; p.frustumCulled = false; o.add(m, p); return o;
}
const tour = (n, f, d = 0) => Array.from({ length: n }, (_, i) => f(Math.cos((i + d) / n * 6.2832), Math.sin((i + d) / n * 6.2832)));
// La fontaine des Thermes : deux vasques qui débordent dans le grand bassin
export function thermes() {
  const o = new THREE.Group(), z = .3, a = tour(8, (c, s) => [c * .77, 1.585, z + s * .77, c * 1.3, .63, z + s * 1.3, .1, .036]), b = tour(6, (c, s) => [c * .35, 2.07, z + s * .35, c * .55, 1.62, z + s * .55, .04, .024], .5), h = tour(5, (c, s) => [c * .02, 2.05, z + s * .02, c * .22, 2.08, z + s * .22, .95, .02], .2);
  const met = (r, y, L) => { const x = bassin(r, { chutes: L.map((q) => [q[3], q[5] - z]), clair: '#58b9c4', fond: '#11617a' }); x.position.set(0, y, z); o.add(x); }; met(1.7, .625, a); met(.72, 1.605, b); met(.36, 2.07, h); o.add(jets([...a, ...b, ...h])); return o;
}
export function animeEau(t, n, dir, bas, H) { temps.value = t; nuit.value = n; astre.value.copy(dir); ciel.value.copy(bas); haut.value = H; }
