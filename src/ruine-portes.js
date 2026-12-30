// Les actions d'une porte (entrer, sortir, escalier, serrure) sont accrochées à cette porte à l'écran : un cadre
// dessiné sur elle, un trait, et le bouton au bout.
// Démo : le bouton du portail. Vraie partie : c'est le vrai bouton du jeu ; on calcule seulement sa place, et
// extension/exploration.js l'y pose par feuille de style.
import * as THREE from 'three';
import { E, N, S, O as W } from './ruine-etat.js';
const DE_PORTE = new Set(['entre', 'dehors', 'escalier', 'sort', 'ouvre', 'empreinte']),
  HAUT = 2.02,
  DEMI = 0.56;
export const dePorte = (a) => DE_PORTE.has(a.k);
const V = new THREE.Vector3(),
  commun = (a, b) =>
    Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])),
  borne = (v, a, b) => Math.max(a, Math.min(b, v));
// Où est la porte de ce tronçon : milieu du seuil et orientation (vers l'intérieur)
export function porteDe(T, cote) {
  if (T.salle) return [0, cote, Math.PI];
  if (T.entree) return [0, -1.1, 0];
  if (!T.porte || !T.seuil) return null;
  const [x, z, ry] = T.seuil;
  return [x - Math.sin(ry) * 0.62, z - Math.cos(ry) * 0.62, ry];
}
// La meilleure place d'un bouton l x h : contre la porte, du côté du mur, sans rien couvrir. pris : [x0, y0, x1,
// y1, gravité]
export function choisis(l, h, porte, dehors, bords, pris) {
  const mx = (porte[0] + porte[2]) / 2,
    my = (porte[1] + porte[3]) / 2;
  let haut = 1e9,
    M = null;
  const x0 = bords[0] + l / 2,
    x1 = Math.max(x0, bords[2] - l / 2),
    y0 = bords[1] + h / 2,
    y1 = Math.max(y0, bords[3] - h / 2);
  for (let j = -28; j <= 28; j++)
    for (let i = -28; i <= 28; i++) {
      const x = borne(mx + i * 10, x0, x1),
        y = borne(my + j * 10, y0, y1),
        r = [x - l / 2, y - h / 2, x + l / 2, y + h / 2],
        ex = Math.max(0, r[0] - porte[2], porte[0] - r[2]),
        ey = Math.max(0, r[1] - porte[3], porte[1] - r[3]),
        e = Math.hypot(ex, ey),
        d = Math.hypot(x - mx, y - my) || 1;
      const n =
        Math.abs(e - 16) +
        commun(r, porte) * 0.06 +
        (1 - ((x - mx) * dehors[0] + (y - my) * dehors[1]) / d) * 26 +
        Math.min(Math.abs(x - mx), Math.abs(y - my)) * 0.12 +
        pris.reduce((s, q) => s + commun([r[0] - 6, r[1] - 6, r[2] + 6, r[3] + 6], q) * q[4], 0);
      if (n < haut) {
        haut = n;
        M = [x - mx, y - my];
      }
    }
  return M;
}
export function creePortes(A) {
  const { R } = A,
    C = new THREE.PerspectiveCamera();
  let cle = '',
    T0 = null,
    ecart = null,
    envoye = '',
    trace = '';
  const vise = (x, z, h) => {
    C.projectionMatrix.copy(A.cam.projectionMatrix);
    C.projectionMatrixInverse.copy(A.cam.projectionMatrixInverse);
    C.position.set(x, A.Y0() + h, z + 0.62);
    C.up.set(0, 0, -1);
    C.lookAt(x, A.Y0(), z + 0.02);
    C.updateMatrixWorld();
    return C;
  };
  const px = (c, x, y, z) => {
    V.set(x, A.Y0() + y, z).project(c);
    return [((V.x + 1) / 2) * innerWidth, ((1 - V.y) / 2) * innerHeight];
  };
  // Les quatre coins de l'ouverture à l'écran : bas gauche, haut gauche, haut droit, bas droit
  const coins = (c, T, [x, z, ry]) => {
    const s = Math.sin(ry),
      k = Math.cos(ry),
      X = A.X(T) + x + s * 0.04,
      Z = A.Z(T) + z + k * 0.04;
    return [
      [-DEMI, 0],
      [-DEMI, HAUT],
      [DEMI, HAUT],
      [DEMI, 0],
    ].map(([u, y]) => px(c, X + k * u, y, Z - s * u));
  };
  const boite = (L) => [
    Math.min(...L.map((p) => p[0])),
    Math.min(...L.map((p) => p[1])),
    Math.max(...L.map((p) => p[0])),
    Math.max(...L.map((p) => p[1])),
  ];
  const eteint = () => {
    if (trace) {
      trace = '';
      R.E.lien.classList.remove('la');
    }
  };
  // Vraie partie : les flèches, le nom, l'oxygène et le détecteur sont dessinés par le jeu, toujours aux mêmes
  // places de sa carte
  function duJeu(P, T) {
    const { x, y, l } = P.cadre,
      q = (a, b, c, d, g) => [x + a * l, y + b * l, x + c * l, y + d * l, g],
      o = (d) => (T.salle ? d === S : !!(T.cor & d)),
      L = [q(0.02, 0.01, 0.42, 0.075, 0.03), q(0.6, 0.01, 0.98, 0.12, 0.05), q(0.84, 0.885, 0.99, 0.99, 0.03)];
    if (o(N)) L.push(q(0.36, 0.05, 0.64, 0.15, 0.08));
    if (o(S)) L.push(q(0.36, 0.85, 0.64, 0.95, 0.08));
    if (o(E)) L.push(q(0.85, 0.36, 0.95, 0.64, 0.08));
    if (o(W)) L.push(q(0.05, 0.36, 0.15, 0.64, 0.08));
    return L;
  }
  function signale(P, r) {
    const k = r ? r.join() : '';
    if (k === envoye) return;
    envoye = k;
    P.porte?.(r && { x: r[0], y: r[1], sig: r[2] });
  }
  return {
    oublie() {
      eteint();
      cle = envoye = '';
      T0 = ecart = null;
    },
    // À chaque image, une fois la caméra posée. vx, vz : ce qu'elle regarde, sans son balancement ; rx, rz : où
    // elle va s'arrêter
    suit(P, vx, vz, h, rx, rz) {
      const T = R.t,
        G = R.E.porte,
        b = P.reel ? P.bouton : null,
        la =
          T &&
          !R.occupe &&
          !R.ferme &&
          !R.fuite &&
          (P.reel
            ? b &&
              b.sig === P.sig?.() &&
              !(P.R.zone().status.zombies.active && !P.R.zone().status.escaping) &&
              (b.k === 'sortie') === !!T.entree
            : G.childElementCount > 0),
        D = la && porteDe(T, A.cote);
      if (!D) {
        eteint();
        if (P.reel) signale(P, null);
        else if (ecart) {
          ecart = null;
          cle = '';
        }
        return;
      }
      const k = [
        innerWidth,
        innerHeight,
        P.reel ? [b.sig, b.l, b.h, P.cadre.x, P.cadre.y, P.cadre.l] : G.textContent,
      ].join();
      if (k !== cle || T !== T0 || !ecart) {
        cle = k;
        T0 = T;
        const c = vise(rx, rz, h),
          Q = coins(c, T, D),
          B = boite(Q),
          o = [Q[1][0] + Q[2][0] - Q[0][0] - Q[3][0], Q[1][1] + Q[2][1] - Q[0][1] - Q[3][1]],
          n = Math.hypot(...o) || 1,
          moi = A.moi,
          H = [
            [-0.38, 0],
            [0.38, 0],
            [-0.38, 1.8],
            [0.38, 1.8],
          ].flatMap(([u, y]) => [px(c, moi.pos.x + u, y, moi.pos.z - 0.3), px(c, moi.pos.x + u, y, moi.pos.z + 0.3)]);
        const bords = P.reel
            ? [P.cadre.x + 6, P.cadre.y + 6, P.cadre.x + P.cadre.l - 6, P.cadre.y + P.cadre.l - 6]
            : [16, 16, innerWidth - 16, innerHeight - 16],
          [l, ht] = P.reel ? [b.l, b.h] : [G.offsetWidth, G.offsetHeight];
        ecart = choisis(l, ht, B, [o[0] / n, o[1] / n], bords, [
          [...boite(H), 0.2],
          ...(P.reel ? duJeu(P, T) : R.E.boites()),
        ]);
        ecart.push(l, ht, bords);
      }
      const [ex, ey, l, ht, Bo] = ecart,
        B = boite(coins(vise(vx, vz, h), T, D)),
        x = borne((B[0] + B[2]) / 2 + ex, Bo[0] + l / 2, Bo[2] - l / 2) - l / 2,
        y = borne((B[1] + B[3]) / 2 + ey, Bo[1] + ht / 2, Bo[3] - ht / 2) - ht / 2;
      if (P.reel) signale(P, [Math.round(x), Math.round(y), b.sig]);
      else G.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      // Le repère suit la porte telle qu'on la voit, balancement compris : quatre équerres et le trait qui va au bouton
      const Q = coins(A.cam, T, D),
        m = (a, c, f) => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f],
        f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      let d = '';
      for (let i = 0; i < 4; i++)
        d += `M${f(m(Q[i], Q[(i + 3) % 4], 0.24))}L${f(Q[i])}L${f(m(Q[i], Q[(i + 1) % 4], 0.24))}`;
      const mil = m(m(Q[0], Q[1], 0.5), m(Q[3], Q[2], 0.5), 0.5),
        bord = [borne(mil[0], x, x + l), borne(mil[1], y, y + ht)],
        v = [bord[0] - mil[0], bord[1] - mil[1]],
        n = Math.hypot(...v);
      if (n > 12) {
        const q = boite(Q),
          sx = v[0] ? ((v[0] > 0 ? q[2] : q[0]) - mil[0]) / v[0] : 9,
          sy = v[1] ? ((v[1] > 0 ? q[3] : q[1]) - mil[1]) / v[1] : 9,
          s = Math.min(sx, sy, 0.8);
        d += `M${f([mil[0] + v[0] * s, mil[1] + v[1] * s])}L${f(bord)}`;
      }
      if (d !== trace) {
        if (!trace) R.E.lien.classList.add('la');
        trace = d;
        for (const p of R.E.lien.children) p.setAttribute('d', d);
      }
    },
  };
}
