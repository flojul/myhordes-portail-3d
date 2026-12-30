// Un geste écrit de bout en bout : à chaque instant clé, où sont le bassin, les pieds, les mains et ce qu'elles
// tiennent. Entre deux, les courbes passent sans à-coup ;
// les jambes et les bras suivent (pieds posés à une place du sol : ils ne glissent pas). Une piste absente laisse
// le corps comme dans le clip de départ.
// Repère du corps debout : x vers sa gauche, y en haut, z devant, en mètres ; angles en degrés.
// b  bassin déplacé [x, y, z]     bo  bassin penché en avant, tourné à gauche, incliné à droite     dos, tete
// pareil (la tête s'ajoute au dos)
// D, G  le creux de la paume     DU, GU  vers où pointe le côté du pouce     DF, GF  vers où pointent les doigts
// Dd, Gd  doigts : 0 ouverts, 1 poing fermé     Dc, Gc  de quel côté va le coude
// tient  la main gauche suit la droite : [selon le pouce, selon les doigts, selon la paume] ; tU, tF ses directions
// dans ce même repère ; gl  de 0 (libre) à 1 (tenue)
//   ge  genoux à terre [droit, gauche], de 0 à 1 : la hauteur du bassin s'en déduit
//   pD, pG  pieds : [x, hauteur, z, tourné à gauche, talon levé]     Dg, Gg  de quel côté va le genou
import { O, axe, vers, penche, pivote } from './postures.js';
const { PI: pi, hypot, min, max, acos, atan2, sin, cos } = Math,
  D = pi / 180;
const norme = (v) => {
    const n = hypot(...v) || 1;
    return v.map((x) => x / n);
  },
  croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  mele = (...L) => [0, 1, 2].map((k) => L.reduce((s, [w, v]) => s + w * v[k], 0));
const droit = (f, u) => {
  const F = norme(f),
    k = pt(u, F),
    U = norme(u.map((x, i) => x - k * F[i]));
  return [F, U];
}; // les doigts d'abord, le pouce à angle droit
export const PAUME = [0.088, 0.034]; // du poignet au creux de la main : le long des doigts, puis vers la paume

/* ---------- Les courbes : une par piste, sans dépassement (tangentes monotones) ---------- */
export function courbes(cles) {
  const P = {};
  for (const [t, o] of cles) for (const k in o) (P[k] ||= []).push([t, [].concat(o[k])]);
  // Un pied qui change de place se lève : jamais il ne glisse
  for (const k of ['pD', 'pG'])
    if (P[k])
      P[k] = P[k].flatMap(([t, v], i, L) => {
        const n = L[i + 1];
        if (!n) return [[t, v]];
        const d = hypot(n[1][0] - v[0], n[1][2] - v[2]);
        if (d < 0.02 || v[1] > 0.03 || n[1][1] > 0.03) return [[t, v]];
        const w = [0, 1, 2, 3, 4].map((j) => ((v[j] || 0) + (n[1][j] || 0)) / 2);
        w[1] = 0.04 + d * 0.16;
        w[4] += 14;
        return [
          [t, v],
          [(t + n[0]) / 2, w],
        ];
      });
  for (const k in P) {
    const n = max(...P[k].map(([, v]) => v.length));
    for (const c of P[k]) while (c[1].length < n) c[1].push(0);
  } // une valeur omise vaut zéro
  for (const k in P) {
    const L = P[k],
      n = L.length,
      pente = L.slice(1).map(([t, v], i) => v.map((x, j) => (x - L[i][1][j]) / max(1e-4, t - L[i][0])));
    P[k] = L.map(([t, v], i) => [
      t,
      v,
      v.map((_, j) => {
        if (!i || i === n - 1) return 0;
        const a = pente[i - 1][j],
          b = pente[i][j];
        if (a * b <= 0) return 0;
        const h0 = t - L[i - 1][0],
          h1 = L[i + 1][0] - t;
        return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
      }),
    ]);
  }
  const ou = {};
  return (s) => {
    const r = {};
    for (const k in P) {
      const L = P[k],
        n = L.length;
      if (n === 1 || s <= L[0][0]) {
        r[k] = L[0][1];
        continue;
      }
      if (s >= L[n - 1][0]) {
        r[k] = L[n - 1][1];
        continue;
      }
      let i = ou[k] || 0;
      if (L[i][0] > s) i = 0;
      while (L[i + 1][0] <= s) i++;
      ou[k] = i;
      const [t0, a, ma] = L[i],
        [t1, b, mb] = L[i + 1],
        h = t1 - t0,
        u = (s - t0) / h,
        u2 = u * u,
        u3 = u2 * u;
      r[k] = a.map(
        (x, j) =>
          x * (2 * u3 - 3 * u2 + 1) + ma[j] * h * (u3 - 2 * u2 + u) + b[j] * (3 * u2 - 2 * u3) + mb[j] * h * (u3 - u2),
      );
    }
    return r;
  };
}

/* ---------- Le corps ---------- */
const BRAS = { D: [21, 20], G: [7, 6] },
  JAMBE = { D: 38, G: 34 },
  DOIGTS = [3, 5, 7, 9],
  DOS = [O.dos, O.dos1, O.dos2];
const monde = (R, l) => [0, 1, 2].map((r) => R[r * 3] * l[0] + R[r * 3 + 1] * l[1] + R[r * 3 + 2] * l[2]);
export const manques = new Map(); // pour les essais : de combien une main ou un pied n'a pas atteint sa place
// Repère de la main dans son os, le même pour toutes les poses : doigts, pouce, paume
function repere(LT, h, g) {
  const f = norme(LT[h + 5]),
    i = LT[h + 3],
    p = LT[h + 9],
    [, u] = droit(
      f,
      [0, 1, 2].map((k) => i[k] - p[k]),
    );
  return { f, u, n: g ? croix(f, u) : croix(u, f) };
}
// Les deux premiers os d'un membre (b0, b0 + 1) dont le bout va en p, pli du côté de h
function membre(b, b0, R, G, p, h, qui) {
  const { poseT: T, LT } = G,
    e = [T[b * 3], T[b * 3 + 1], T[b * 3 + 2]],
    v = p.map((q, k) => q - e[k]);
  if (b === b0 + 1) return vers(R, LT[b0 + 2], v);
  const l1 = hypot(...LT[b0 + 1]),
    l2 = hypot(...LT[b0 + 2]),
    r = hypot(...v),
    d = min(r, (l1 + l2) * 0.992);
  if (r - d > 0.012) manques.set(qui, max(manques.get(qui) || 0, r - d));
  const n = norme(v),
    a = acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * max(d, 0.05))))),
    k = pt(h, n),
    q = norme(h.map((w, i) => w - k * n[i]));
  vers(
    R,
    LT[b0 + 1],
    n.map((w, i) => w * cos(a) + q[i] * sin(a)),
  );
}
/* E de ajouteGestes : { nom, de, n, ips, image, sol, fait } */
export function pantin(nom, cles, { duree, ips = 24, de = 'idle_neutral_01', bruit = null, image = 0 } = {}) {
  const pose = typeof cles === 'function' ? cles : courbes(cles);
  let P = null,
    H = null,
    s0 = -1;
  return {
    nom,
    de,
    n: Math.round(duree * ips),
    ips,
    image,
    sol: false,
    fait(b, R, G) {
      const { ech: e, poseT: T, LT, RR, poseR } = G;
      if (!b) {
        s0 = G.s;
        P = pose(s0);
        bruit?.(P, s0);
        H = {};
        const m = (k) => P[k] && P[k].map((x) => x * e);
        if (P.b) for (let k = 0; k < 3; k++) T[k] += P.b[k] * e;
        if (P.bo) {
          pivote(R, P.bo[1]);
          axeLocal(R, P.bo[0], P.bo[1], P.bo[2]);
        }
        for (const c of 'DG')
          if (P[c] || (c === 'G' && P.tient)) {
            let p = m(c),
              F = P[c + 'F'] || [0, 0, 1],
              U = P[c + 'U'] || [0, 1, 0];
            [F, U] = droit(F, U);
            let N = c === 'D' ? croix(U, F) : croix(F, U);
            if (c === 'G' && P.tient && H.D) {
              const w = P.gl ? P.gl[0] : 1,
                d = H.D,
                q = P.tient.map((x) => x * e),
                p2 = d.p.map((x, k) => x + d.U[k] * q[0] + d.F[k] * q[1] + d.N[k] * q[2]),
                dir = (v, def) => (v ? mele([v[0], d.U], [v[1], d.F], [v[2], d.N]) : def),
                [F2, U2] = droit(dir(P.tF, d.F), dir(P.tU, d.U));
              if (p && w < 1) {
                p = mele([1 - w, p], [w, p2]);
                [F, U] = droit(mele([1 - w, F], [w, F2]), mele([1 - w, U], [w, U2]));
              } else {
                p = p2;
                F = F2;
                U = U2;
              }
              N = croix(F, U);
            }
            H[c] = { p, F, U, N, w: p.map((x, k) => x - F[k] * PAUME[0] * e - N[k] * PAUME[1] * e) };
          }
        for (const c of 'DG')
          if (P['p' + c]) {
            const [x, y, z, ya = 0, ta = 0] = P['p' + c],
              a = ta * D,
              B = 0.13,
              h = 0.1,
              dy = h * cos(a) + B * sin(a),
              dz = B - B * cos(a) + h * sin(a),
              Y = ya * D;
            H['p' + c] = { p: [(x + dz * sin(Y)) * e, (y + dy) * e, (z + dz * cos(Y)) * e], ya, ta };
          }
        if (P.ge) {
          let som = 0,
            w = 0;
          'DG'.split('').forEach((c, i) => {
            const g = P.ge[i],
              f = H['p' + c],
              j = JAMBE[c];
            if (!f || g < 0.001) return;
            const l1 = hypot(...LT[j + 1]),
              l2 = hypot(...LT[j + 2]),
              av = Math.sqrt(max(0.01, l2 * l2 - (f.p[1] - 0.055 * e) ** 2)),
              K = [f.p[0] + av * sin(f.ya * D), 0.055 * e, f.p[2] + av * cos(f.ya * D)],
              h = monde(R, LT[j]).map((x, k) => x + T[k]);
            H['g' + c] = [K, g];
            som += g * (K[1] + Math.sqrt(max(0.01, l1 * l1 - (h[0] - K[0]) ** 2 - (h[2] - K[2]) ** 2)) - h[1]);
            w += g;
          });
          if (w) T[1] += (som / w) * min(1, max(...P.ge));
        }
        return;
      }
      const i = DOS.indexOf(b);
      if (i >= 0 && P.dos) {
        const [p, t, r] = P.dos;
        axe(R, 0, 1, 0, (t * D) / 3);
        const a = ((P.bo?.[1] || 0) + (t * (i + 1)) / 3) * D;
        axe(R, cos(a), 0, -sin(a), (p * D) / 3);
        axe(R, sin(a), 0, cos(a), (r * D) / 3);
        return;
      }
      if ((b === O.cou || b === O.tete) && P.tete) {
        const [p, t, r] = P.tete,
          w = b === O.cou ? 0.4 : 0.6,
          a = ((P.bo?.[1] || 0) + (P.dos?.[1] || 0) + t * w) * D;
        axe(R, 0, 1, 0, t * w * D);
        axe(R, cos(a), 0, -sin(a), p * w * D);
        axe(R, sin(a), 0, cos(a), r * w * D);
        return;
      }
      for (const c of 'DG') {
        const h = H[c],
          [b0, cl] = BRAS[c];
        if (h && b >= cl && b < b0 + 13) {
          const o = (H[c + 'o'] ||= repere(LT, b0 + 2, c === 'G'));
          if (b === cl) {
            const e0 = [0, 1, 2].map((k) => T[b * 3 + k]),
              a = norme(monde(R, LT[b0])),
              v = norme(h.p.map((x, k) => (k === 1 ? max(-0.12, x - e0[k]) : x - e0[k]))),
              x = croix(a, v),
              s = hypot(...x),
              an = atan2(s, pt(a, v));
            if (s > 0.01) axe(R, x[0] / s, x[1] / s, x[2] / s, min(0.5, max(0, an - 0.5) * 0.34));
            return;
          }
          if (b === b0 || b === b0 + 1) {
            membre(
              b,
              b0,
              R,
              G,
              h.w,
              P[c + 'c'] || [c === 'D' ? -1 : 1, -0.7, -0.35],
              nom + ' main ' + c + ' ' + s0.toFixed(2),
            );
            if (b === b0) return; // l'avant-bras tourne avec la main, sinon le poignet se vrille
            const A = RR[b],
              Bm = RR[b + 1],
              loc = [0, 1, 2].map((r) =>
                [0, 1, 2].map((k) => A[r] * Bm[k] + A[3 + r] * Bm[3 + k] + A[6 + r] * Bm[6 + k]),
              ),
              uH = [0, 1, 2].map((r) => pt(loc[r], o.u)),
              u0 = monde(R, uH),
              x = norme(monde(R, LT[b + 1])),
              pl = (v) => {
                const k = pt(v, x);
                return norme(v.map((q, j) => q - k * x[j]));
              },
              p0 = pl(u0),
              p1 = pl(h.U),
              an = atan2(pt(croix(p0, p1), x), pt(p0, p1));
            axe(R, ...x, an * 0.62);
            return;
          }
          if (b === b0 + 2) {
            const M = [h.F, h.U, h.N],
              L = [o.f, o.u, o.n];
            for (let r = 0; r < 3; r++)
              for (let k = 0; k < 3; k++) R[r * 3 + k] = M[0][r] * L[0][k] + M[1][r] * L[1][k] + M[2][r] * L[2][k];
            return;
          }
          const j = b - b0 - 2,
            cu = P[c + 'd'] ? P[c + 'd'][0] : 0.35,
            pou = j < 3,
            q = (j - 1) % 2; // doigts
          if (pou) {
            const a = croix(h.U, h.N);
            axe(R, ...a, (q ? 38 : 30) * cu * D);
          } else {
            const a = croix(h.F, h.N),
              k = (j - 3) >> 1;
            axe(R, ...a, ((q ? 88 : 68) + k * 3) * cu * D);
          }
          return;
        }
        const f = H['p' + c],
          j0 = JAMBE[c];
        if (f && b >= j0 && b <= j0 + 3) {
          const Y = f.ya * D;
          if (b < j0 + 2) {
            let g = P[c + 'g'] || [sin(Y) + (c === 'D' ? -0.12 : 0.12), 0.1, cos(Y)];
            const K = H['g' + c];
            if (K && b === j0) g = mele([1 - K[1], norme(g)], [K[1], norme(K[0].map((x, k) => x - T[b * 3 + k]))]);
            return membre(b, j0, R, G, f.p, g, nom + ' pied ' + c + ' ' + s0.toFixed(2));
          }
          for (let k = 0; k < 9; k++) R[k] = RR[b][k];
          const ta = b === j0 + 3 ? max(0, min(f.ta - 55, 25)) : f.ta;
          penche(R, ta);
          pivote(R, f.ya);
          return;
        }
      }
    },
  };
}
function axeLocal(R, p, t, r) {
  const a = t * D;
  axe(R, cos(a), 0, -sin(a), p * D);
  axe(R, sin(a), 0, cos(a), r * D);
}
