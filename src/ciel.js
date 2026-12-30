// La carte de l'Outre-Monde vue du ciel : une maquette posée sur une table, une dalle par case, et les couches que
// le joueur choisit.
import * as THREE from 'three';
import { inconnu } from './decouverte.js';
import { $, el, CASE, rendu, mats, pieces, jour, texture } from './base.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bruit, alea } from './monde.js';
import * as M from './jeu.js';
import { AFF, garde } from './affichage.js';
import { REEL } from './partie.js';
import { vueDuCiel } from './ciel-vue.js';
import { plaquesDuCiel } from './ciel-plaques.js';

const D = 10,
  S = D / CASE,
  pi = Math.PI; // une dalle fait 10 unités
export const COUCHES = [
  ['danger', 'Dangers', 'g_small_warning'],
  ['zombies', 'Zombies', 'g_small_zombie'],
  ['citoyens', 'Citoyens', 'g_small_human'],
  ['batiments', 'Bâtiments', 'g_home'],
  ['noms', 'Noms des bâtiments', null],
  ['objets', 'Objets au sol', 'o_bag'],
  ['epuise', 'Zones épuisées', 'g_small_minus'],
  ['marques', 'Marques', 'g_map_pin'],
  ['expeditions', 'Expéditions', 'g_planner'],
  ['pa', 'Limites en PA', null],
  ['km', 'Limites en km', null],
  ['grille', 'Quadrillage', null],
];
// Vraie partie : seulement ce que la carte du jeu montre elle-même. Ces trois-là restent dans la démo.
const DEMO_SEULE = new Set(['objets', 'pa', 'km']),
  calque = (k) => AFF.carte[k] && !(REEL.actif && DEMO_SEULE.has(k));
let sc = null,
  cam,
  vue,
  plaques,
  monde,
  dyn,
  donnees,
  B,
  vise = null,
  img0 = (k) => k,
  choisie = null,
  soleilC,
  voileC,
  prete = null,
  bati = '';
export const ciel = { actif: false };
const images = new Map(),
  image = (k) => {
    if (!k) return null;
    if (!images.has(k)) {
      const u = img0(k);
      if (!u) return null;
      const i = new Image();
      images.set(k, i);
      i.onload = () => plaques?.neuf();
      i.src = u;
    }
    const i = images.get(k);
    return i.complete && i.naturalWidth ? i : null;
  };
const haut = (x, z) => bruit(x * 0.16 + 9, z * 0.16) * 0.55 + bruit(x * 0.5, z * 0.5 + 4) * 0.2 - 0.3,
  ciblé = (c) => [c.x * D, -c.y * D];
const bornes = () => {
  let a = 0,
    b = 0,
    c = 0,
    d = 0;
  for (const q of M.carte.values()) {
    a = Math.min(a, q.x);
    b = Math.max(b, q.x);
    c = Math.min(c, q.y);
    d = Math.max(d, q.y);
  }
  return { x0: a, x1: b, y0: c, y1: d, l: b - a + 1, h: d - c + 1 };
};

// Les pièces de la ville, avec une seule matière simple pour toutes : vues d'aussi haut, rien ne change à l'œil, et
// la carte graphique n'a presque rien à préparer
const simples = new Map(),
  blanc = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
blanc.needsUpdate = true;
const simple = (m) => {
  if (!simples.has(m)) {
    const q = new THREE.MeshLambertMaterial({ map: m.map || blanc, vertexColors: true, side: THREE.DoubleSide });
    q.color
      .copy(m === mats.lueur ? new THREE.Color('#ffb45e') : m.color || q.color)
      .multiplyScalar(1 - 0.35 * (m.metalness || 0));
    simples.set(m, q);
  }
  return simples.get(m);
};
const peintes = new Map(),
  peinte = (g) => {
    if (g.attributes.color) return g;
    if (!peintes.has(g)) {
      const q = new THREE.BufferGeometry();
      q.setIndex(g.index);
      for (const [n, a] of Object.entries(g.attributes)) q.setAttribute(n, a);
      q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
      peintes.set(g, q);
    }
    return peintes.get(g);
  };
const M4 = new THREE.Matrix4(),
  Q4 = new THREE.Quaternion(),
  E4 = new THREE.Euler();
function pieceC(nom, L, dans) {
  if (!L.length) return;
  for (const { g, m } of pieces[nom] || []) {
    if (m.isShaderMaterial || m === mats.eclat || !g.attributes.uv) continue;
    const k = new THREE.InstancedMesh(peinte(g), simple(m), L.length);
    L.forEach(([x, y, z, ry = 0, s = 1], i) =>
      k.setMatrixAt(
        i,
        M4.compose(new THREE.Vector3(x, y, z), Q4.setFromEuler(E4.set(0, ry, 0)), new THREE.Vector3(s, s, s)),
      ),
    );
    k.castShadow = m !== mats.noir;
    k.receiveShadow = true;
    dans.add(k);
  }
}
const jette = (o) =>
  o?.traverse((x) => {
    if (x.isInstancedMesh) x.dispose();
  });

async function batit() {
  const [sd, sn] = await Promise.all([texture('sable_d', true), texture('sable_n')]);
  if (sc) {
    jette(sc);
    sc.getObjectByName('terrain').geometry.dispose();
    soleilC.shadow.map?.dispose();
    donnees.dispose();
  }
  sc = new THREE.Scene();
  dyn = null;
  bati = '';
  sc.background = new THREE.Color('#1a110b');
  cam ||= new THREE.PerspectiveCamera(38, 1, 1, 900);
  B = bornes();
  const L = B.l * D,
    H = B.h * D,
    cx = ((B.x0 + B.x1) / 2) * D,
    cz = (-(B.y0 + B.y1) / 2) * D;
  const o = Math.max(L, H) * 0.75,
    ec = o / 80,
    sun = (soleilC = new THREE.DirectionalLight('#ffe2b4', 2.5));
  sun.position.set(cx - 70 * ec, 90 * ec, cz + 45 * ec);
  sun.target.position.set(cx, 0, cz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.08 * ec;
  Object.assign(sun.shadow.camera, { left: -o, right: o, top: o, bottom: -o, near: 1, far: 320 * ec });
  sc.add(sun, sun.target, (voileC = new THREE.HemisphereLight('#cfe0ff', '#7a5a38', 1.05)));
  donnees = new THREE.DataTexture(new Uint8Array(B.l * B.h * 4), B.l, B.h, THREE.RGBAFormat);
  donnees.magFilter = donnees.minFilter = THREE.NearestFilter;
  const n = 5,
    g = new THREE.PlaneGeometry(L, H, B.l * n, B.h * n).rotateX(-pi / 2).translate(cx, 0, cz),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, haut(x, z));
    uv.setXY(i, x / 13, z / 13);
  }
  g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ map: sd, normalMap: sn }),
    u = (monde = {
      etats: { value: donnees },
      org: { value: new THREE.Vector4(B.x0 * D - D / 2, B.y1 * -D - D / 2, L, H) },
      nb: { value: new THREE.Vector2(B.l, B.h) },
      danger: { value: 1 },
      grille: { value: 1 },
      vise: { value: new THREE.Vector2(-99, -99) },
      t: { value: 0 },
    });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
    varying vec2 vP; uniform sampler2D etats; uniform vec4 org; uniform vec2 nb,vise; uniform float danger,grille,t;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float b2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
    vec2 q=(vP-org.xy)/org.zw*nb, k=floor(q), f=fract(q); vec4 e=texture2D(etats,(k+.5)/nb)*255.; float bord=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
    diffuseColor.rgb*=vec3(1.12,.86,.62)*(.82+.36*b2(vP*.21));
    if(e.r<.5){ float fu=b2(vP*.28+vec2(t*.10,-t*.03))*.55+b2(vP*.75-vec2(t*.15,t*.05))*.3+b2(vP*2.1+t*.2)*.15; diffuseColor.rgb=mix(vec3(.030,.023,.018),vec3(.125,.095,.070),smoothstep(.15,.95,fu)); }
    else if(e.r<1.5){ float gr=dot(diffuseColor.rgb,vec3(.33)), r=smoothstep(.42,.5,abs(fract((q.x+q.y)*3.)-.5)*2.-.05); diffuseColor.rgb=mix(vec3(gr)*vec3(.62,.60,.60),vec3(gr)*vec3(.36,.35,.36),r); }
    if(danger>.5&&e.g>8.5){ vec2 gp=fract(q*6.)-.5; diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.12,1.08,1.),vec3(.12,.10,.09),.6*smoothstep(.2,.14,length(gp))); }
    else if(danger>.5&&e.r>1.5&&e.g>.5){ vec3 c=e.g<1.5?vec3(.40,.60,.12):e.g<2.5?vec3(.95,.72,.08):e.g<3.5?vec3(1.,.38,.03):e.g<4.5?vec3(.88,.05,.03):vec3(.42,.0,.03); float cad=smoothstep(.0,.42,.5-bord)*.5+(e.g<1.5?.06:.26); diffuseColor.rgb=mix(diffuseColor.rgb,c*(.35+.65*dot(diffuseColor.rgb,vec3(.8))),cad); }
    if(e.b>.5&&e.r>.5){ float tr=smoothstep(.62,.7,b2(vP*1.7)); diffuseColor.rgb*=1.-.35*tr; }
    float un=fwidth(q.x); if(grille>.5) diffuseColor.rgb*=1.-.6*(1.-smoothstep(un*.5,un*1.4,bord));
    vec2 dv=abs(k-vise); if(max(dv.x,dv.y)<.5) diffuseColor.rgb+=vec3(.22,.14,.05)*(.3+(1.-smoothstep(un*2.,un*3.,bord)));`,
      );
  };
  const ter = new THREE.Mesh(g, m);
  ter.receiveShadow = true;
  ter.name = 'terrain';
  sc.add(ter);
  // Le plateau : cadre de planches et table sombre, d'une pièce
  const PL = [],
    planche = (l, h, pr, x, y, z, coul) => {
      const q = new THREE.BoxGeometry(l, h, pr, 24, 1, 2),
        P = q.attributes.position,
        U = q.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        P.setY(i, P.getY(i) + bruit(P.getX(i) * 0.4 + x, P.getZ(i) * 0.4 + z) * 0.12);
        U.setXY(i, (l > pr ? P.getX(i) : P.getZ(i)) * 0.12, (l > pr ? P.getZ(i) : P.getX(i)) * 0.12 + P.getY(i) * 0.1);
      }
      q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(coul), 3));
      q.computeVertexNormals();
      PL.push(q.translate(x, y, z));
    };
  planche(L + 7, 3.2, 3.4, cx, -0.5, cz - H / 2 - 1.7, 0.3);
  planche(L + 7, 3.2, 3.4, cx, -0.5, cz + H / 2 + 1.7, 0.3);
  planche(3.4, 3.2, H, cx - L / 2 - 1.7, -0.6, cz, 0.26);
  planche(3.4, 3.2, H, cx + L / 2 + 1.7, -0.6, cz, 0.26);
  const NP = Math.ceil(H / 21.3) + 3;
  for (let i = -NP; i <= NP; i++)
    planche(L * 5, 1, 21, cx, -3.2 - (i & 1) * 0.08, cz + i * 21.3, 0.055 + (((i % 3) + 3) % 3) * 0.012);
  const plateau = new THREE.InstancedMesh(mergeGeometries(PL), simple(mats.bois), 1);
  PL.forEach((q) => q.dispose());
  plateau.setMatrixAt(0, M4.identity());
  plateau.castShadow = plateau.receiveShadow = true;
  plateau.frustumCulled = false;
  sc.add(plateau);
  // La ville en miniature : son rempart et ses toits, un peu grossis
  const v = new THREE.Group(),
    e = S * 1.12,
    met = (n, L2) => pieceC(n, L2, v);
  met(
    'muraille',
    ciel
      .murs()
      .filter((_, i) => i % 2 === 0)
      .map(([x, , z, ry]) => [x, 0, z, ry, 2]),
  );
  const par = {};
  M.citoyens.forEach((c, i) => {
    if (i % 2) return;
    (par['m' + Math.max(2, c.niveau)] ||= []).push([c.x, 0, c.z, c.ry, 1.45]);
  });
  for (const [n, L2] of Object.entries(par)) met(n, L2);
  for (const [n, x, z] of [
    ['tour', 12, 30],
    ['phare4', -12, 30],
    ['derrick', -30, -10],
    ['banque3', -15, 0],
  ])
    met(n, [[x, 0, z, 0, 1.5]]);
  v.scale.setScalar(e);
  v.position.y = haut(0, 0) + 0.12;
  sc.add(v);
  const r = alea(77),
    ro = [],
    ar = [],
    dense = Math.min(1, 200 / M.carte.size);
  for (const c of M.carte.values()) {
    if (!c.x && !c.y) continue;
    const [X, Z] = ciblé(c);
    for (let i = 0; i < 3; i++) {
      const x = X + (r() - 0.5) * 9,
        z = Z + (r() - 0.5) * 9,
        k = r();
      if (Math.hypot(x - X, z - Z) < 2.4 || r() > dense) continue;
      (k < 0.75 ? ro : ar).push([
        x,
        haut(x, z) - 0.05,
        z,
        r() * 6.3,
        k < 0.75 ? 0.1 + r() * 0.3 : 0.16 + r() * 0.1,
        0,
        0,
        c,
      ]);
    }
  }
  decorC = [ro, ar];
  vue ||= vueDuCiel(cam, $('#scene'), () => ciel.actif);
  Object.assign(vue, { L, H, cx, cz });
  plaques ||= plaquesDuCiel(vue, image, D);
}
let decorC = [[], []],
  ecran = '',
  E = { cases: [], limites: [], traces: [] };
const limite = (val, n) => {
  const P = [];
  for (const c of M.carte.values())
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ]) {
      const v = M.carte.get(M.cle(c.x + dx, c.y + dy));
      if (!v || val(c) <= n === val(v) <= n) continue;
      const x = c.x + dx / 2,
        y = c.y + dy / 2;
      P.push(dx ? [x, y - 0.5, x, y + 0.5] : [x - 0.5, y, x + 0.5, y]);
    }
  return P;
};
// Taille d'un bâtiment posé sur sa case, mesurée une fois
const tailles = new Map(),
  taille = (n) => {
    if (!tailles.has(n)) {
      const b = new THREE.Box3();
      for (const { g } of pieces[n]) {
        if (!g.boundingBox) g.computeBoundingBox();
        b.union(g.boundingBox);
      }
      const t = b.getSize(new THREE.Vector3());
      tailles.set(n, {
        f: Math.min(6.4 / Math.max(t.x, t.z), 5 / t.y),
        x: (b.min.x + b.max.x) / 2,
        z: (b.min.z + b.max.z) / 2,
      });
    }
    return tailles.get(n);
  };
// Le jeu ne dit pas toujours le danger d'une case vue aujourd'hui : on écrit « ? », jamais un nombre inventé
const icB = (b) => (b.sable ? 'g_buried' : b.i ? 'r_' + b.i : ''),
  flou = (c) => c.exact === false && c.danger == null,
  nombre = (c) => (flou(c) ? '?' : c.exact === false ? '' : String(c.z)); // le jeu ne dit qu'un danger : l'image seule
function couches() {
  // tout ce qui dépend de l'état de la partie ou des cases à cocher
  if (!sc) return;
  const A = Object.fromEntries(COUCHES.map(([k]) => [k, calque(k)])),
    d = donnees.image.data,
    sait = (c) => c.etat !== 'inconnue',
    ville = (c) => !c.x && !c.y;
  for (const c of M.carte.values()) {
    const i = ((B.y1 - c.y) * B.l + c.x - B.x0) * 4;
    if (c.x < B.x0 || c.x > B.x1 || c.y < B.y0 || c.y > B.y1) continue;
    d[i] = c.etat === 'vue' || ville(c) ? 2 : c.etat === 'passee' ? 1 : 0;
    d[i + 1] = ville(c) || c.etat !== 'vue' ? 0 : flou(c) ? 9 : (c.danger ?? M.danger(c.z)) + 1;
    d[i + 2] = A.epuise && c.epuise && !ville(c) ? 1 : 0;
    d[i + 3] = 255;
  }
  donnees.needsUpdate = true;
  monde.danger.value = A.danger ? 1 : 0;
  monde.grille.value = A.grille ? 1 : 0;
  // Le relief ne change que si une case se découvre ou si un bâtiment change
  const PB = {};
  let cle = A.batiments ? 'b' : '';
  for (const c of M.carte.values()) {
    if (ville(c)) continue;
    cle += sait(c) ? 1 : 0;
    if (!sait(c) || !c.bat || !A.batiments) continue;
    const n = !c.bat.sable && pieces[c.bat.m] ? c.bat.m : 'r_enfoui',
      { f, x, z } = taille(n),
      [X, Z] = ciblé(c);
    cle += n;
    (PB[n] ||= []).push([X - x * f, haut(X, Z) - 0.05, Z - z * f, 0, f]);
  }
  if (cle !== bati) {
    bati = cle;
    if (dyn) {
      sc.remove(dyn);
      jette(dyn);
    }
    dyn = new THREE.Group();
    sc.add(dyn);
    pieceC(
      'rocher',
      decorC[0].filter((q) => sait(q[7])),
      dyn,
    );
    pieceC(
      'arbre',
      decorC[1].filter((q) => sait(q[7])),
      dyn,
    );
    for (const [n, L] of Object.entries(PB)) pieceC(n, L, dyn);
    if (ciel.actif) rendu.shadowMap.needsUpdate = true;
  }
  const jo = M.J.lieu === 'ville' ? [0, 0] : [M.J.x, M.J.y];
  E = {
    bornes: B,
    ici: jo,
    choisie: choisie && [choisie.x, choisie.y],
    ville: A.noms ? M.VILLE : '',
    cases: [],
    limites: [],
    traces: [],
    bornesL: [],
  };
  for (const c of M.carte.values()) {
    // du plus important au moins important : de loin, les derniers cèdent la place
    if (ville(c) || !sait(c)) continue;
    const L = [],
      ici = c.x === jo[0] && c.y === jo[1],
      G = A.citoyens ? M.surCase(c).filter((q) => q !== M.moi() || !ici).length : 0;
    if (G) L.push(['g_small_human', String(G)]);
    if (A.zombies && c.etat === 'vue' && (flou(c) || (c.exact !== false && c.z) || (c.exact === false && c.danger)))
      L.push(['g_small_zombie', nombre(c), 1]);
    if (A.marques && c.marque) L.push(['g_map_pin', '']);
    if (A.objets && c.sol?.length) L.push(['o_bag', String(M.compte(c.sol))]);
    if (A.epuise && c.epuise) L.push(['g_small_minus', '']);
    const bat = c.bat && A.batiments;
    if (L.length || bat)
      E.cases.push({
        x: c.x,
        y: c.y,
        L,
        bat,
        ic: bat ? icB(c.bat) : '',
        gens: G,
        nom: bat && A.noms ? (c.bat.sable ? 'Enseveli' : c.bat.n) : '',
      });
  }
  const pa = (c) => Math.abs(c.x) + Math.abs(c.y),
    km = (c) => M.km(c.x, c.y);
  if (A.pa)
    for (const n of [3, 6, 9, 12, 15, 20]) {
      const S = limite(pa, n);
      if (!S.length) continue;
      E.limites.push([S, '#ffd24a', true]);
      if (n < B.y1) E.bornesL.push([n + ' PA', 0, n + 0.5, '#ffd24a']);
    }
  if (A.km)
    for (const n of [2, 5, 9, 14, 19]) {
      const S = limite(km, n);
      if (!S.length) continue;
      E.limites.push([S, '#6fbcff']);
      if (n < B.x1) E.bornesL.push([n + ' km', n + 0.5, 0, '#6fbcff']);
    }
  if (A.expeditions)
    E.traces = (inconnu('carte') ? [] : M.EXPE)
      .map((e, i) => [e.c, ['#efe0b0', '#7fd8c8', '#f0a274', '#d0aaf0'][i % 4]])
      .filter(([L]) => L.length > 1);
  plaques.change();
}
function barre() {
  // en bas : « Calques » à gauche, le retour à droite ; la liste reste ouverte tant qu'on ne la ferme pas
  const b = $('#couches'),
    t = (n, f, c = '') => {
      const x = el('button', 'bouton ' + c, n);
      x.onclick = f;
      return x;
    },
    liste = el('div', 'liste-couches cadre'),
    tete = el('h5', 'tete', 'Calques'),
    croix = el('button', 'x', '×'),
    ouvreur = t('Calques', () => montre(!AFF.calques), 'calques');
  const montre = (oui) => {
    AFF.calques = oui;
    garde();
    liste.hidden = !oui;
    ouvreur.setAttribute('aria-expanded', oui);
  };
  croix.setAttribute('aria-label', 'Fermer les calques');
  croix.onclick = () => {
    montre(false);
    ouvreur.focus();
  };
  tete.append(croix);
  liste.append(tete);
  liste.setAttribute('role', 'group');
  liste.setAttribute('aria-label', 'Calques de la carte');
  for (const [k, n, i] of COUCHES) {
    if (REEL.actif && DEMO_SEULE.has(k)) continue;
    const x = el('button', 'couche'),
      c = el('img', 'coche'),
      im = el(i ? 'img' : 'span', 'ico');
    c.alt = '';
    if (i) {
      im.src = img0(i);
      im.alt = '';
    }
    x.append(c, im, el('span', '', n));
    x.setAttribute('role', 'checkbox');
    const maj = () => {
      c.src = img0(AFF.carte[k] ? 'y_tickOn' : 'y_tickOff');
      x.classList.toggle('la', AFF.carte[k]);
      x.setAttribute('aria-checked', AFF.carte[k]);
    };
    maj();
    x.onclick = () => {
      AFF.carte[k] = !AFF.carte[k];
      garde();
      maj();
      couches();
    };
    liste.append(x);
  }
  const leg = el('div', 'legende-ciel');
  for (const [c, n] of [
    ['z0', 'Aucun zombie'],
    ['z1', 'Danger faible'],
    ['z2', 'Danger moyen'],
    ['z3', 'Danger élevé'],
    ['z4', 'Danger extrême'],
    ['flou', 'Danger inconnu'],
    ['passee', 'Pas visitée aujourd’hui'],
    ['inconnue', 'Jamais explorée'],
  ]) {
    const l = el('span', '', n);
    l.prepend(el('i', c));
    leg.append(l);
  }
  liste.append(leg);
  const g = el('div', 'gauche');
  const bas = el('div', 'bas');
  bas.append(ouvreur);
  g.append(liste, bas);
  b.replaceChildren(
    g,
    t('Fermer la carte', () => ciel.ferme(), 'retour'),
  );
  montre(!!AFF.calques);
}
const bandeau = () => parseFloat(document.documentElement.style.getPropertyValue('--bandeau')) || 74,
  large = () => {
    const k = 2 * Math.tan((cam.fov * pi) / 360),
      h = Math.max(0.4, 1 - (bandeau() + 38) / innerHeight);
    return Math.max((B.h * D + 7) / (k * h), (B.l * D + 7) / ((k * innerWidth) / innerHeight)) + 3;
  },
  milieu = () => [((B.x0 + B.x1) / 2) * D, (-(B.y0 + B.y1) / 2) * D],
  ouJoue = () => (M.J.lieu === 'ville' ? [0, 0] : [M.J.x * D, -M.J.y * D]); // la carte entière, sous le bandeau
const change = () => {
  const b = bornes();
  return !B || ['x0', 'x1', 'y0', 'y1'].some((k) => b[k] !== B[k]);
};
const cadreE = () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    vue.rTout = large();
    vue.rMax = vue.rTout * 1.08;
    vue.rMin = 26;
  },
  unePose = () => new Promise((f) => requestAnimationFrame(() => f()));
// Tout préparer d'avance, une fois la ville ouverte : la maquette, puis ses quelques programmes, sans attendre la
// carte graphique. Rien ne se voit.
ciel.prepare = (o) =>
  prete && !change()
    ? prete
    : (prete = (async () => {
        img0 = o.img;
        ciel.murs ||= o.murs;
        await batit();
        for (const c of M.carte.values()) if (c.bat) image(icB(c.bat));
        couches();
        for (const k of ['g_small_human', 'g_small_zombie', 'g_map_pin', 'o_bag', 'g_small_minus']) image(k);
        cadreE();
        vue.place(0, 0, large());
        vue.avance(0);
        sc.updateMatrixWorld(true);
        const c = rendu.getRenderTarget();
        rendu.setRenderTarget(null);
        const f = rendu.compileAsync(sc, cam);
        rendu.setRenderTarget(c);
        await f;
      })().catch((e) => {
        prete = null;
        throw e;
      }));
// À loisir seulement : une image de deux points, aussitôt recouverte par celle de la ville, pour que l'ombre et les
// tampons soient prêts eux aussi
ciel.chauffe = async (o) => {
  await ciel.prepare(o);
  await new Promise((f) => setTimeout(f, 1200));
  if (ciel.actif || rendu.getRenderTarget()) return;
  const v = rendu.getViewport(new THREE.Vector4());
  rendu.setViewport(0, 0, 2, 2);
  rendu.setScissor(0, 0, 2, 2);
  rendu.setScissorTest(true);
  rendu.shadowMap.needsUpdate = true;
  try {
    rendu.render(sc, cam);
  } finally {
    rendu.setScissorTest(false);
    rendu.setViewport(v);
    rendu.shadowMap.needsUpdate = true;
  }
};
const eclaire = () => {
  const n = jour.nuit;
  soleilC.color.set('#ffe2b4').lerp(new THREE.Color('#ffc07a'), n);
  soleilC.intensity = 2.5 - n * 0.25;
  voileC.color.set('#cfe0ff').lerp(new THREE.Color('#8fa6d8'), n);
  voileC.intensity = 1.05 + n * 0.15;
};
let refait = null;
ciel.ouvre = async (o) => {
  if (ciel.actif) return;
  await ciel.prepare(o);
  choisie = null;
  vue.oublie();
  couches();
  barre();
  cadreE();
  ecran = innerWidth + 'x' + innerHeight;
  ciel.actif = true;
  document.body.classList.add('ciel');
  rendu.shadowMap.needsUpdate = true;
  eclaire(); // la nuit, la table n'est plus éclairée que par une lampe
  const [x, z] = ouJoue();
  vue.place(x, z, large() * 0.6);
  vue.va(...milieu(), large(), 4.2);
  await unePose();
  await unePose();
};
ciel.ferme = () => {
  if (!ciel.actif) return;
  ciel.sort?.();
};
ciel.descend = () => {
  if (ciel.actif) vue.va(...ouJoue(), vue.r * 0.55, 3.2);
};
ciel.quitte = () => {
  ciel.actif = false;
  vue.oublie();
  vue.but = vue.ancre = vue.elan = null;
  document.body.classList.remove('ciel');
  vise = null;
  monde.vise.value.set(-99, -99);
};
// La carte du jeu peut arriver, ou s'agrandir, une fois la vue ouverte (depuis la ville, elle est lue à ce
// moment-là) : la maquette est refaite à sa taille
ciel.maj = () => {
  if (!ciel.actif) return;
  if (!change()) return couches();
  refait ||= ciel
    .prepare({ img: img0, murs: ciel.murs })
    .then(() => {
      if (!ciel.actif) return;
      eclaire();
      vue.oublie();
      rendu.shadowMap.needsUpdate = true;
      vue.va(...milieu(), large(), 4.2);
    })
    .catch((e) => console.error(e))
    .finally(() => {
      refait = null;
      if (ciel.actif) {
        if (change()) ciel.maj();
        else couches();
      }
    });
};
ciel.montre = (c) => {
  // la case choisie : elle reste visible à côté du panneau qui s'ouvre, et assez grande au doigt
  choisie = c;
  E.choisie = c && [c.x, c.y];
  plaques.change();
  if (!c) return;
  const X = c.x * D,
    Z = -c.y * D;
  setTimeout(() => {
    if (!ciel.actif || choisie !== c) return;
    const [a, b] = vue.ecran(X, Z),
      [l, h] = vue.libre(),
      p = vue.ppu() * D,
      r = p < 30 ? (vue.r * p) / 38 : vue.r;
    if (r !== vue.r || Math.abs(a - innerWidth / 2 + vue.dx) > l - p || Math.abs(b - innerHeight / 2 + vue.dy) > h - p)
      vue.vers(X, Z, r);
  }, 450);
};
ciel.vise = (e) => {
  const [x, z] = vue.monde(e.clientX, e.clientY),
    c = M.carte.get(M.cle(Math.round(x / D), -Math.round(z / D))) || null;
  vise = c;
  monde.vise.value.set(c && e.pointerType !== 'touch' ? c.x - B.x0 : -99, c ? B.y1 - c.y : -99);
  return c;
};
ciel.pince = () => !!vue?.pince;
ciel.dit = (c) =>
  [
    `[${c.x}, ${c.y}]`,
    !c.x && !c.y
      ? M.VILLE
      : c.etat === 'inconnue'
        ? 'jamais explorée'
        : c.bat
          ? c.bat.sable
            ? 'Bâtiment enseveli'
            : c.bat.n
          : '',
    (c.x || c.y) && c.etat === 'passee'
      ? 'pas visitée aujourd’hui'
      : (c.x || c.y) && c.etat === 'vue'
        ? M.zTexte(c)
        : '',
  ]
    .filter(Boolean)
    .join(' · ');
ciel.image = (dt, t, dx, dy) => {
  if (ecran !== innerWidth + 'x' + innerHeight) {
    ecran = innerWidth + 'x' + innerHeight;
    cadreE();
    vue.va(...milieu(), large());
  } // l'écran tourne ou change : la carte entière revient
  monde.t.value = t;
  vue.dx = dx;
  vue.dy0 = dy;
  vue.marge = (bandeau() + 38) / 2;
  dy = vue.dy = dy - (bandeau() - 18) / 2;
  if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4)
    cam.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight);
  else if (cam.view?.enabled) cam.clearViewOffset();
  vue.avance(dt);
  const e = rendu.toneMappingExposure;
  rendu.toneMappingExposure = 1;
  rendu.render(sc, cam);
  rendu.toneMappingExposure = e;
  plaques.dessine(E);
};
ciel.libre = () => {};
export const essaiCiel = () => ({ sc, cam, vue, dyn, E, couches });
