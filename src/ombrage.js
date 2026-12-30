// Ombrage de contact : le sol s'assombrit au pied de ce qui est posé dessus, dans les coins et sous les auvents.
// Calculé en demi-définition d'après la profondeur de l'image, lissé, puis multiplié à l'image dans la dernière
// passe. Coupé en mode léger ou par le réglage du joueur.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const COMMUN = `varying vec2 u; uniform sampler2D prof; uniform mat4 pi; uniform vec2 px; const float LOIN=150.;
  vec3 vue(vec2 q){ vec4 p=pi*vec4(vec3(q,textureLod(prof,q,0.).x)*2.-1.,1.); return p.xyz/p.w; }`;
export class Ombrage extends Pass {
  constructor(passe) {
    super();
    this.passe = passe;
    this.needsSwap = false;
    this.pas = new THREE.Vector2();
    this.demi = new THREE.WebGLRenderTarget(4, 4, {
      format: THREE.RGFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    const u = {
      prof: { value: null },
      pi: { value: new THREE.Matrix4() },
      px: { value: new THREE.Vector2() },
      pr: { value: 1 },
    };
    const fait = (fragmentShader) =>
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: VS,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
    this.u = u;
    // Dix points en spirale, deux portées : le contact serré et l'ombre large au pied des murs
    this.calcul = fait(`${COMMUN} uniform float pr;
      void main(){ vec3 p=vue(u); float d=-p.z; if(d>LOIN||d<.05){ gl_FragColor=vec4(1.,d,0.,1.); return; }
        vec3 a=vue(u+vec2(px.x,0.))-p, b=p-vue(u-vec2(px.x,0.)), c=vue(u+vec2(0.,px.y))-p, e=p-vue(u-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
        float g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832, som=0.;
        for(int i=0;i<10;i++){ float k=(float(i)+.5)/10., r=mix(.12,1.7,k*k), w=g+float(i)*2.39996; vec2 dq=vec2(cos(w),sin(w))*min(vec2(r*pr/d)*vec2(px.x/px.y,1.),.16);
          vec3 v=vue(u+dq)-p; float l=dot(v,v), h=dot(v,n)-.012-.0016*d; som+=max(0.,h)/sqrt(l+.0004)*(1.-smoothstep(r*r*1.4,r*r*4.+.05,l)); }
        gl_FragColor=vec4(1.-min(1.,som*.3),d,0.,1.); }`);
    this.plein = new FullScreenQuad(this.calcul);
  }
  setSize(l, h) {
    this.demi.setSize(Math.ceil(l / 2), Math.ceil(h / 2));
    this.pas.set(2 / l, 2 / h);
    this.u.px.value.set(1 / l, 1 / h);
  }
  render(rendu, sortie, entree) {
    const c = this.passe.camera,
      u = this.u;
    if (!entree.depthTexture) return;
    u.prof.value = entree.depthTexture;
    u.pi.value.copy(c.projectionMatrixInverse);
    u.pr.value = c.projectionMatrix.elements[5] * 0.5;
    rendu.setRenderTarget(this.demi);
    this.plein.render(rendu);
  }
}
// Dans la dernière passe : lissé à la profondeur près (l'ombre d'un poteau ne bave pas sur le ciel derrière lui),
// effacé au loin et sur ce qui éclaire
export const POSE = `if(contact>0.){ float d=texture2D(ao,u).y; if(d<150.){ float s=0.,m=0.; for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ vec2 q=texture2D(ao,u+(vec2(x,y)+.5)*pas).xy; float w=1./(.02+abs(q.y-d)/(.03*d+.05)); s+=q.x*w; m+=w; }
      c*=mix(vec3(1.),mix(vec3(.12,.07,.04),vec3(1.),s/m),contact*(1.-smoothstep(65.,150.,d))*(1.-.85*smoothstep(.75,1.,dot(c,vec3(.3,.59,.11))))); } }`;
