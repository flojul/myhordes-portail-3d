// Dehors : quatre flèches posées sur le sable autour du personnage, en bois brun à bord crème comme les boutons du jeu, avec leur nom, le prix et ce qu'on sait de la case.
// Elles sont dessinées dans la scène, donc sans retard sur la caméra. Le clic se fait sur un bouton transparent posé dessus :
// celui de la démo (.pas) ou, dans une vraie partie, la vraie flèche du jeu (extension/fleches.js).
import * as THREE from 'three';
import pa from '../assets/jeu/build/images/assets/img/icons/ap_small_fr.29fa61f8..gif'; import zombie from '../assets/jeu/images/g_small_zombie.gif'; import ville from '../assets/jeu/build/images/icons/home.a9951a08.gif';
const LARGE = 4.3, LONG = 3.5, LOIN = 4.3, NX = 16, NY = 12, TX = 1024, TY = 832, V = new THREE.Vector3();
// Coins du triangle : [de côté, vers l'avant], en parts de la flèche
const COINS = [[0, .47], [.48, -.44], [-.48, -.44]], PETIT = 44, POLICE = 'Nunito, Verdana, sans-serif';
const TRIANGLE = (() => { const p = new Path2D(), P = COINS.map(([a, d]) => [(a + .5) * TX, (.5 - d) * TY]); p.moveTo((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2); P.forEach((c, i) => p.arcTo(...c, ...P[(i + 1) % 3], 44)); p.closePath(); return p; })();
const IMAGES = Object.fromEntries(Object.entries({ pa, zombie, ville }).map(([k, src]) => { const i = new Image(); i.src = src; return [k, i]; }));

// Le triangle T moins les rectangles R [x0, y0, x1, y1] : un clic sur quelqu'un debout sur une flèche ne doit jamais valoir un pas. Rend une suite de morceaux reliés par des traits sans surface, bonne pour clip-path: polygon()
const coupe = (P, k, v, s) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], da = s * (a[k] - v), db = s * (b[k] - v), L = da >= 0 ? [a] : []; if (da * db < 0) { const t = da / (da - db); L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return L; });
export function sansGens(T, R) {
  const xs = T.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...T.map((p) => p[1])), y1 = Math.max(...T.map((p) => p[1])); R = R.filter((r) => r[0] < x1 && r[2] > x0 && r[1] < y1 && r[3] > y0); if (!R.length) return T;
  const X = [...new Set([x0, x1, ...R.flatMap((r) => [r[0], r[2]])].filter((x) => x >= x0 && x <= x1))].sort((a, b) => a - b), M = []; for (let i = 0; i + 1 < X.length; i++) { const a = X[i], b = X[i + 1], m = (a + b) / 2; let y = y0; for (const [h, c] of [...R.filter((r) => r[0] < m && r[2] > m).map((r) => [r[1], r[3]]).sort((p, q) => p[0] - q[0]), [y1, y1]]) { if (h > y) { const Q = coupe(coupe(coupe(coupe(T, 0, a, 1), 0, b, -1), 1, y, 1), 1, h, -1); if (Q.length > 2) M.push(Q); } y = Math.max(y, c); } }
  if (!M.length) return [T[0], T[0], T[0]]; const O = M[0][0]; return M.flatMap((Q) => [O, ...Q, Q[0], O]);
}

export class FlechesSol {
  constructor(scene, sol, dirs) {
    this.sol = sol; this.e = 1; this.quart = 0; Promise.all([...Object.values(IMAGES).map((i) => i.decode().catch(() => {})), document.fonts?.load(`800 100px ${POLICE}`).catch(() => {})]).then(() => { for (const f of this.L) f.k = ''; }); this.L = dirs.map(([nom, dx, dy], i) => {
      const c = document.createElement('canvas'); c.width = TX; c.height = TY; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
      const g = new THREE.PlaneGeometry(1, 1, NX, NY), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return { m, t, x: c.getContext('2d'), nom: nom.toUpperCase(), dx, dy, tour: [0, 3, 1, 2][i], k: '', pose: '' };
    });
  }
  // info : { icone: 'zombie' | 'ville' | '?', texte }. Les mots restent à l'endroit pour qui regarde : ils tournent par quarts avec la caméra
  peint(f, info, vif, pale) {
    const q = (f.tour - this.quart + 4) % 4, k = JSON.stringify([info, vif, pale, q]); if (f.k === k) return; f.k = k; const { x } = f; x.resetTransform(); x.globalAlpha = 1; x.filter = pale ? 'grayscale(.85)' : 'none'; x.clearRect(0, 0, TX, TY); x.lineJoin = 'round';
    x.shadowColor = 'rgba(20, 8, 2, .75)'; x.shadowBlur = 20; x.lineWidth = 30; x.strokeStyle = 'rgba(20, 8, 2, .8)'; x.stroke(TRIANGLE); x.shadowBlur = 0; x.globalCompositeOperation = 'destination-out'; x.fill(TRIANGLE); x.globalCompositeOperation = 'source-over'; x.fillStyle = vif ? 'rgba(165, 56, 27, .95)' : 'rgba(92, 43, 32, .9)'; x.fill(TRIANGLE); x.lineWidth = 13; x.strokeStyle = vif ? '#fff' : '#f0d79e'; x.stroke(TRIANGLE);
    x.translate(TX / 2, TY * .64); x.rotate(-q * Math.PI / 2); const plat = q % 2; x.scale(1, plat ? 1.15 : 1.4); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = vif ? '#fff' : '#fff0cc'; x.imageSmoothingEnabled = false;
    // Une suite de morceaux (texte ou icône) sur une ligne centrée en X
    const suite = (M, X, Y, h, max) => { x.font = `800 ${h}px ${POLICE}`; const L = M.map((m) => IMAGES[m] ? IMAGES[m].width / (IMAGES[m].height || 1) * h * .95 : x.measureText(m).width), esp = h * .2, l = L.reduce((a, b) => a + b, 0) + esp * (L.length - 1), e = Math.min(1, max / l); x.save(); x.translate(X - l * e / 2, Y); x.scale(e, e); let u = 0; M.forEach((m, i) => { if (IMAGES[m]) x.drawImage(IMAGES[m], u, -h * .5, L[i], h * .95); else x.fillText(m, u, h * .06); u += L[i] + esp; }); x.restore(); };
    const prix = ['1', 'pa'], sait = !info ? [] : info.icone === '?' ? ['?'] : [info.icone, ...(info.texte ? [info.texte] : [])];
    if (q === 0) { suite([f.nom], -195, 62, 104, 290); suite([...prix, ...sait], 195, 62, 96, 290); }      // derrière le personnage : le nom d'un côté, le reste de l'autre
    else if (q === 2) { suite([f.nom], 0, -62, 124, 480); suite([...prix, ...sait], 0, 58, 104, 330); }
    else { const c = q === 1 ? -84 : 84; suite([f.nom], c, -58, 132, 335); suite([...prix, ...sait], c, 72, 112, 325); } f.t.needsUpdate = true;
  }
  // Un point de la flèche f, dans le monde : a de côté, d vers l'avant
  point(f, m, a, d, v = V) { const e = this.e, r = (LOIN + d * LONG) * e, s = a * LARGE * e, x = m.x + f.dx * r + f.dy * s, z = m.z - f.dy * r + f.dx * s; return v.set(x, this.sol(x, z) + .07, z); }
  drape(f, m) {
    const k = [m.x.toFixed(2), m.z.toFixed(2), this.e.toFixed(3)].join(); if (f.pose === k) return; f.pose = k; const P = f.m.geometry.attributes.position; let i = 0;
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) { const p = this.point(f, m, x / NX - .5, .5 - y / NY); P.setXYZ(i++, p.x, p.y, p.z); } P.needsUpdate = true;
  }
  // m : le personnage ; E[i] : { la, info, vif, pale } ; demi : place libre de chaque côté du personnage, en pixels. gens : les rectangles, à l'écran, des personnes visibles. Rend la zone à cliquer de chaque flèche : { x, y, l, h, forme, haut } ou rien
  suis(vu, m, E, cam, demi, dt, clair = 1, gens = []) {
    if (vu) { const d = cam.position.distanceTo(V.set(m.x, m.y, m.z)), px = innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360) / d, e = Math.max(.3, Math.min(1.7, d / 18, demi / ((LOIN + LONG / 2) * px))); if (Math.abs(e - this.e) > this.e * .04 || !this.vu) this.e = e; } this.vu = vu; { const a = -Math.atan2(cam.position.x - m.x, cam.position.z - m.z) / (Math.PI / 2), d = ((a - this.quart) % 4 + 6) % 4 - 2; if (Math.abs(d) > .58) this.quart = (Math.round(a) + 8) % 4; }
    return this.L.map((f, i) => {
      const q = E[i], M = f.m.material, but = vu && q.la ? 1 : 0; M.opacity = but ? Math.min(1, M.opacity + dt * 5) : 0; f.m.visible = M.opacity > 0; if (!vu) return null; if (f.m.visible) { this.peint(f, q.info, !!q.vif, !!q.pale); this.drape(f, m); M.color.setScalar(clair); }
      const C = COINS.map(([a, d]) => { const p = this.point(f, m, a, d).project(cam); return p.z > 1 ? null : [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }); if (C.includes(null)) return null;
      const xs = C.map((c) => c[0]), ys = C.map((c) => c[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), l0 = Math.max(1, Math.max(...xs) - x0), h0 = Math.max(1, Math.max(...ys) - y0), l = Math.max(PETIT, l0), h = Math.max(PETIT, h0);
      return { x: x0 + l0 / 2, y: y0 + h0 / 2, l, h, haut: y0, forme: sansGens(C.map(([x, y]) => [(x - x0) / l0 * l + x0 + (l0 - l) / 2, (y - y0) / h0 * h + y0 + (h0 - h) / 2]), gens).flatMap(([x, y]) => [Math.round((x - x0 - (l0 - l) / 2) / l * 1000) / 10, Math.round((y - y0 - (h0 - h) / 2) / h * 1000) / 10]) };
    });
  }
}
