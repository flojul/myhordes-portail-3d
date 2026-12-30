// Bonnet, casquette, bandana, foulard, lunettes : taillés sur la tête et le cou de chaque corps, au lieu d'une
// pièce unique qui flotterait sur l'un et traverserait l'autre.
// c : le corps ({ t: tableaux, oeil, ancres }). Chaque pièce rend { pos, nor, teinte, jo, we, idx } dans la pose de
// repos ; teinte[3] = .75 : prend la couleur du porteur, 1 : couleur fixe.
const TETE = 5,
  { PI, sin, cos, min, max, hypot, atan2, floor, abs } = Math,
  lis = (a, b, x) => {
    const k = max(0, min(1, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  },
  mele = (a, b, k) => a + (b - a) * k;
const carte = (T, i) => T.uv[i * 2] / 65535 > 0.5714 && T.uv[i * 2 + 1] / 65535 < 0.25; // mèches de cheveux découpées
const fort = (T, i) => {
  let g = 0;
  for (let k = 1; k < 4; k++) if (T.we[i * 4 + k] > T.we[i * 4 + g]) g = k;
  return T.jo[i * 4 + g];
};
function triangles(c, garde) {
  const T = c.t,
    L = [];
  for (let i = 0; i < T.idx.length; i += 3) {
    const t = [T.idx[i], T.idx[i + 1], T.idx[i + 2]];
    if (t.every(garde)) L.push(t.map((k) => [T.pos[k * 3], T.pos[k * 3 + 1], T.pos[k * 3 + 2]]));
  }
  return L;
}
// Dernière surface rencontrée en partant de O vers D
function perce(L, O, D) {
  let loin = 0;
  for (const [a, b, c] of L) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      p = [D[1] * f[2] - D[2] * f[1], D[2] * f[0] - D[0] * f[2], D[0] * f[1] - D[1] * f[0]],
      d = e[0] * p[0] + e[1] * p[1] + e[2] * p[2];
    if (abs(d) < 1e-10) continue;
    const s = [O[0] - a[0], O[1] - a[1], O[2] - a[2]],
      u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / d;
    if (u < 0 || u > 1) continue;
    const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]],
      v = (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]) / d;
    if (v < 0 || u + v > 1) continue;
    loin = max(loin, (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / d);
  }
  return loin;
}
/* Le crâne : distance du centre à la surface, cheveux coiffés compris, dans 36 × 15 directions, puis lissée vers le haut pour ne rien laisser dépasser */
const NT = 36,
  NF = 15,
  PASF = (9 * PI) / 180;
function crane(c) {
  if (c.crane) return c.crane;
  const T = c.t,
    dans = new Uint8Array(T.pos.length / 3);
  let z0 = 9,
    z1 = -9;
  for (let i = 0; i < dans.length; i++)
    if (fort(T, i) === TETE && !carte(T, i)) {
      dans[i] = 1;
      if (T.pos[i * 3 + 1] > c.oeil[1] + 0.085 && abs(T.pos[i * 3]) < 0.03) {
        z0 = min(z0, T.pos[i * 3 + 2]);
        z1 = max(z1, T.pos[i * 3 + 2]);
      }
    }
  const L = triangles(c, (i) => dans[i]),
    O = [0, c.oeil[1] + 0.025, (z0 + z1) / 2],
    R = [];
  for (let j = 0; j < NF; j++) {
    const l = [];
    for (let i = 0; i < NT; i++) {
      const f = max(0.01, j * PASF),
        a = (i / NT) * 2 * PI;
      l.push(perce(L, O, [sin(f) * sin(a), cos(f), sin(f) * cos(a)]) || 0.1);
    }
    R.push(l);
  }
  // Queue de cheval, chignon : la coiffe s'arrête au crâne, un œuf mesuré au front, aux tempes et au sommet
  const av = R[7][0],
    co = (R[7][NT / 4] + R[7][(3 * NT) / 4]) / 2,
    som = R[0][0];
  for (let j = 0; j < NF; j++)
    for (let i = 0; i < NT; i++) {
      const f = max(0.01, j * PASF),
        a = (i / NT) * 2 * PI,
        k = 1 / Math.sqrt(((sin(f) * sin(a)) / co) ** 2 + (cos(f) / som) ** 2 + ((sin(f) * cos(a)) / av) ** 2);
      R[j][i] = min(R[j][i], k + 0.012);
    }
  const m = R.map((l, j) =>
      l.map((_, i) => {
        let v = 0;
        for (let y = -1; y <= 1; y++)
          for (let x = -1; x <= 1; x++)
            v = max(v, R[max(0, min(NF - 1, j + y))][(i + x + NT) % NT] - (x && y ? 0.004 : x || y ? 0.002 : 0));
        return v;
      }),
    ),
    S = m.map((l, j) =>
      l.map((_, i) => {
        let v = 0,
          w = 0;
        for (let y = -1; y <= 1; y++)
          for (let x = -1; x <= 1; x++) {
            const k = x || y ? (x && y ? 0.5 : 1) : 2;
            v += k * m[max(0, min(NF - 1, j + y))][(i + x + NT) % NT];
            w += k;
          }
        return v / w;
      }),
    );
  const ici = (a, f) => {
    const x = mod((a / (2 * PI)) * NT, NT),
      y = min(NF - 1.001, max(0, f / PASF)),
      i = floor(x),
      j = floor(y),
      u = x - i,
      v = y - j,
      g = (p, q) => S[p][q % NT];
    return mele(mele(g(j, i), g(j, i + 1), u), mele(g(j + 1, i), g(j + 1, i + 1), u), v);
  };
  return (c.crane = { O, ici, dans });
}
const mod = (a, b) => ((a % b) + b) % b;
// Lisière d'une coiffe : hauteur au-dessus des yeux devant, aux tempes, sur la nuque ; angle auquel la surface du
// crâne la croise
const lisiere =
  (K, y0, [av, co, ar]) =>
  (a) => {
    const k = (1 + cos(a)) / 2,
      h = y0 + (k > 0.5 ? mele(co, av, lis(0.5, 0.97, k)) : mele(ar, co, lis(0.03, 0.5, k)));
    let f = 0.3;
    for (; f < 2.2; f += 0.02) if (K.O[1] + K.ici(a, f) * cos(f) <= h) break;
    return f;
  };
class Piece {
  constructor() {
    this.pos = [];
    this.teinte = [];
    this.idx = [];
    this.nor = [];
  }
  point(p, t = 0.8, a = 0.75) {
    this.pos.push(p);
    this.teinte.push([t, t, t, a]);
    return this.pos.length - 1;
  }
  nappe(nu, nv, f, { boucle = false, a = 0.75, envers = false } = {}) {
    const b = this.pos.length;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i < nu + (boucle ? 0 : 1); i++) {
        const [p, t] = f(i / nu, j / nv, i, j);
        this.point(p, t, a);
      }
    const l = nu + (boucle ? 0 : 1);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const p = b + j * l + i,
          q = b + j * l + ((i + 1) % l),
          r = p + l,
          s = q + l;
        envers ? this.idx.push(p, q, r, q, s, r) : this.idx.push(p, r, q, q, r, s);
      }
    return this;
  }
  tube(P, r, n, t, a) {
    const b = this.pos.length;
    P.forEach((p, i) => {
      const q = P[min(P.length - 1, i + 1)],
        o = P[max(0, i - 1)],
        d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]],
        l = hypot(...d) || 1,
        w = d.map((v) => v / l),
        h = abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
        u = [h[1] * w[2] - h[2] * w[1], h[2] * w[0] - h[0] * w[2], h[0] * w[1] - h[1] * w[0]],
        ul = hypot(...u),
        U = u.map((v) => v / ul),
        V = [w[1] * U[2] - w[2] * U[1], w[2] * U[0] - w[0] * U[2], w[0] * U[1] - w[1] * U[0]];
      for (let k = 0; k < n; k++) {
        const x = (k / n) * 2 * PI;
        this.point(
          [0, 1, 2].map((m) => p[m] + r * (cos(x) * U[m] + sin(x) * V[m])),
          t,
          a,
        );
      }
    });
    for (let i = 0; i < P.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const p = b + i * n + k,
          q = b + i * n + ((k + 1) % n);
        this.idx.push(p, q, p + n, q, q + n, p + n);
      }
    return this;
  }
  // Normales lissées, en réunissant les points confondus (couture d'un tour, bord replié)
  fini(os) {
    const N = this.pos.map(() => [0, 0, 0]),
      I = this.idx,
      P = this.pos;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]],
        e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) N[I[i + k]][r] += n[r];
    }
    const M = new Map(),
      cle = (p) => p.map((v) => Math.round(v * 1e5)).join();
    P.forEach((p, i) => {
      const k = cle(p),
        m = M.get(k);
      if (m) for (let r = 0; r < 3; r++) m[r] += N[i][r];
      else M.set(k, [...N[i]]);
    });
    this.nor = P.map((p) => {
      const n = M.get(cle(p)),
        l = hypot(...n) || 1;
      return n.map((v) => v / l);
    });
    this.jo = [];
    this.we = [];
    for (const p of P) {
      const [j, w] = os
        ? os(p)
        : [
            [TETE, 0, 0, 0],
            [255, 0, 0, 0],
          ];
      this.jo.push(j);
      this.we.push(w);
    }
    return this;
  }
}
const LIGNES = { bonnet: [0.05, 0.012, -0.03], casquette: [0.052, 0.034, 0.002], bandana: [0.054, 0.022, -0.022] };
function coiffe(c, genre) {
  const K = crane(c),
    y0 = c.oeil[1],
    bord = lisiere(K, y0, LIGNES[genre]),
    Q = new Piece(),
    en = (a, f, r) => [K.O[0] + r * sin(f) * sin(a), K.O[1] + r * cos(f), K.O[2] + r * sin(f) * cos(a)];
  if (genre === 'bonnet') {
    // tricot côtelé, revers roulé, un peu de mou vers l'arrière
    Q.nappe(
      72,
      15,
      (u, v, i) => {
        const a = u * 2 * PI,
          f = bord(a) * v,
          mou = lis(1, 0.1, v) * (0.012 - 0.006 * cos(a)),
          cote = i % 2 ? 0.0022 : 0;
        return [
          en(a, f, K.ici(a, f) + 0.006 + mou + cote),
          (i % 2 ? 0.95 : 0.66) * mele(0.92, 1.04, sin(a * 3 + v * 7) * 0.5 + 0.5),
        ];
      },
      { boucle: true },
    );
    const REV = [
      [0.76, 0.006],
      [0.757, 0.0115],
      [0.785, 0.0152],
      [0.86, 0.0165],
      [0.95, 0.016],
      [1.01, 0.013],
      [1.025, 0.008],
      [1.01, 0.001],
    ];
    Q.nappe(
      72,
      7,
      (u, v, i, j) => {
        const a = u * 2 * PI,
          F = bord(a),
          [k, e] = REV[j],
          f = F * k;
        return [
          en(a, f, K.ici(a, min(f, F)) + e + (i % 2 && j > 0 && j < 7 ? 0.002 : 0)),
          (i % 2 ? 1 : 0.68) * [0.4, 0.62, 0.85, 1, 1, 1, 0.8, 0.5][j],
        ];
      },
      { boucle: true },
    );
  } else if (genre === 'casquette') {
    // six panneaux cousus, visière bombée, bouton
    const coque = (a, f, F) =>
      K.ici(a, f) +
      0.006 +
      0.01 * lis(0.0, 0.35, f / F) * lis(1, 0.55, f / F) * (0.5 + 0.5 * cos(a)) +
      0.003 * lis(0.5, 0, f / F);
    Q.nappe(
      48,
      12,
      (u, v, i) => {
        const a = u * 2 * PI,
          F = bord(a),
          f = F * v;
        return [en(a, f, coque(a, f, F)), (i % 8 === 0 && v > 0.06 ? 0.6 : 0.94) * (v > 0.93 ? 0.8 : 1)];
      },
      { boucle: true },
    );
    Q.nappe(
      48,
      1,
      (u, v) => {
        const a = u * 2 * PI,
          F = bord(a);
        return [en(a, F, coque(a, F, F) - 0.008 * v), 0.5];
      },
      { boucle: true },
    );
    const vis = (e) => (u, v) => {
      const s = (u - 0.5) * 2,
        a = s * 1.02,
        F = bord(a),
        r = coque(a, F, F) - 0.001,
        p = en(a, F, r),
        l = 0.086 * Math.sqrt(max(0, 1 - s ** 4)) * v;
      return [
        [p[0] + sin(a) * l * 0.22, p[1] - l * 0.24 - s * s * 0.012 * v + e * (1 - 0.3 * v), p[2] + l],
        v > 0.9 ? 0.74 : abs(((v * 5) % 1) - 0.5) < 0.14 ? 0.8 : 0.92,
      ];
    };
    Q.nappe(20, 6, vis(0.0035));
    Q.nappe(20, 6, vis(0), { envers: true });
    Q.nappe(20, 1, (u, v) => vis(0.0035 * (1 - v))(u, 1));
    Q.nappe(
      8,
      3,
      (u, v) => {
        const a = u * 2 * PI,
          r = 0.0075 * sin((v * PI) / 2);
        return [[K.O[0] + r * sin(a), K.O[1] + K.ici(0, 0) + 0.0125 - 0.004 * v * v, K.O[2] + r * cos(a)], 0.8];
      },
      { boucle: true },
    );
  } else {
    // carré d'étoffe noué derrière : plis tirés vers le nœud, deux pans qui pendent
    const pli = (a, v) => 0.0022 * sin(v * 17 + 3 * cos(a)) * (0.35 + 0.65 * lis(0.4, -1, cos(a)));
    Q.nappe(
      56,
      14,
      (u, v) => {
        const a = u * 2 * PI,
          F = bord(a),
          f = F * v,
          p = pli(a, v);
        return [en(a, f, K.ici(a, f) + 0.0045 + p), 0.82 + p * 90 - (v > 0.94 ? 0.15 : 0)];
      },
      { boucle: true },
    );
    Q.nappe(
      56,
      1,
      (u, v) => {
        const a = u * 2 * PI,
          F = bord(a);
        return [en(a, F, K.ici(a, F) + 0.0045 + pli(a, 1) - 0.006 * v), 0.5];
      },
      { boucle: true },
    );
    const F = bord(PI) - 0.1,
      r = K.ici(PI, F) + 0.012,
      n = en(PI, F, r);
    Q.nappe(
      12,
      8,
      (u, v) => {
        const a = u * 2 * PI,
          b = v * PI;
        return [
          [
            n[0] + 0.017 * sin(b) * cos(a) * (1 + 0.18 * sin(a * 3)),
            n[1] + 0.012 * cos(b),
            n[2] + 0.011 * sin(b) * sin(a),
          ],
          0.7 + 0.2 * sin(a * 3),
        ];
      },
      { boucle: true },
    );
    for (const s of [-1, 1])
      Q.nappe(4, 8, (u, v) => {
        const l = (0.012 + 0.02 * lis(0, 0.5, v)) * (1 - 0.75 * lis(0.72, 1, v));
        return [
          [
            n[0] + s * (0.008 + 0.026 * v) + (u - 0.5) * 2 * l,
            n[1] - 0.004 - (0.085 + 0.018 * s) * v,
            n[2] - 0.004 - 0.012 * sin(v * 2.2) + 0.005 * sin(u * 6 + v * 5) * v,
          ],
          0.72 + 0.24 * sin(u * 6 + v * 5),
        ];
      });
  }
  // Cheveux sous la coiffe : ramenés à l'intérieur ; ceux qui sortent sous la lisière restent
  const T = c.t,
    pos = T.pos.slice(),
    dessous = new Uint8Array(T.pos.length / 3);
  for (let i = 0; i < dessous.length; i++) {
    if (!K.dans[i] && !(carte(T, i) && fort(T, i) === TETE)) continue;
    const d = [pos[i * 3] - K.O[0], pos[i * 3 + 1] - K.O[1], pos[i * 3 + 2] - K.O[2]],
      r = hypot(...d),
      a = atan2(d[0], d[2]),
      f = Math.acos(max(-1, min(1, d[1] / (r || 1)))),
      F = bord(a);
    if (f > F) continue;
    dessous[i] = f < F - 0.06 ? 1 : 0;
    const m = K.ici(a, f) - 0.002;
    if (r > m) for (let k = 0; k < 3; k++) pos[i * 3 + k] = K.O[k] + (d[k] * m) / r;
  }
  const idx = [];
  for (let i = 0; i < T.idx.length; i += 3)
    if (!(dessous[T.idx[i]] && dessous[T.idx[i + 1]] && dessous[T.idx[i + 2]]))
      idx.push(T.idx[i], T.idx[i + 1], T.idx[i + 2]);
  return { piece: Q.fini(), pos, idx };
}
// Le foulard suit le cou et le haut du vêtement ; chaque point prend les os de la peau la plus proche
function foulard(c) {
  const T = c.t,
    n = T.pos.length / 3,
    V = [];
  let yc = 0,
    zc = 0;
  const COU = 4,
    bon = new Uint8Array(n),
    P = (i) => [T.pos[i * 3], T.pos[i * 3 + 1], T.pos[i * 3 + 2]];
  for (let i = 0; i < n; i++) {
    const o = fort(T, i);
    if (carte(T, i) || ![1, 2, 3, COU, 6, 20, TETE].includes(o)) continue;
    const y = T.pos[i * 3 + 1];
    if (y < c.oeil[1] - 0.5 || y > c.oeil[1] - 0.1) continue;
    bon[i] = 1;
    V.push(i);
  }
  const R = c.rest,
    bas = R[COU][7],
    haut = R[TETE][7];
  yc = mele(bas, haut, 0.3);
  zc = mele(R[COU][11], R[TETE][11], 0.3) + 0.004;
  const L = triangles(c, (i) => bon[i]),
    rr = (a, y) => perce(L, [0, y, zc], [sin(a), 0, cos(a)]);
  const NA = 40,
    niv = [-0.045, -0.03, -0.015, 0, 0.015, 0.03],
    G = niv.map((d) => {
      const l = Array.from({ length: NA }, (_, i) => {
        const a = (i / NA) * 2 * PI;
        return min(0.115, rr(a, yc + d + 0.012 * -cos(a)) || 0.06);
      });
      return l.map((_, i) => max(l[i], (l[(i + 1) % NA] + l[(i + NA - 1) % NA]) / 2));
    }),
    ray = (a, d) => {
      const x = mod((a / (2 * PI)) * NA, NA),
        y = max(0, min(niv.length - 1.001, (d + 0.045) / 0.015)),
        i = floor(x),
        j = floor(y),
        u = x - i,
        v = y - j;
      return mele(mele(G[j][i], G[j][(i + 1) % NA], u), mele(G[j + 1][i], G[j + 1][(i + 1) % NA], u), v);
    };
  const Q = new Piece(),
    centre = (a) => yc - 0.012 * cos(a);
  // Deux tours d'étoffe froissée
  for (const [d0, e, h, ph] of [
    [-0.012, 0.013, 0.021, 0],
    [0.012, 0.01, 0.017, 2],
  ])
    Q.nappe(
      56,
      12,
      (u, v) => {
        const a = u * 2 * PI,
          b = v * 2 * PI,
          dy = d0 + 0.006 * sin(a * 2 + ph),
          r = ray(a, dy) + e * 0.72,
          pl = 0.0028 * sin(b * 4 + a * 3 + ph) * (1 + sin(a * 5 + ph) * 0.5);
        return [
          [(r + (e + pl) * cos(b)) * sin(a), centre(a) + dy + (h + pl) * sin(b), zc + (r + (e + pl) * cos(b)) * cos(a)],
          0.8 + pl * 65,
        ];
      },
      { boucle: true, envers: true },
    );
  // La pointe, posée sur la poitrine
  const devant = triangles(c, (i) => bon[i] && T.pos[i * 3 + 2] > 0),
    z = (x, y) => {
      let m = 0;
      for (const [q, w] of [
        [0, 0],
        [0.012, 0],
        [-0.012, 0],
        [0, 0.012],
      ])
        m = max(m, perce(devant, [x + q, y + w, 0], [0, 0, 1]));
      return m;
    },
    y1 = centre(0) - 0.012,
    l1 = 0.085;
  Q.nappe(
    12,
    9,
    (u, v) => {
      const s = (u - 0.5) * 2,
        x = s * l1 * (1 - v * 0.93),
        y = y1 - 0.125 * v - 0.012 * (1 - s * s) * (1 - v),
        p = 0.0035 * sin(s * 9 + v * 4) * (1 - v * 0.5),
        zz = max(z(x, y), v < 0.25 ? zc + ray(atan2(x, 0.06), -0.02) * cos(atan2(x, 0.06)) : 0);
      return [[x, y, zz + 0.009 + p], 0.8 + p * 55 - (v > 0.93 || abs(s) > 0.93 ? 0.12 : 0)];
    },
    { envers: true },
  );
  return Q.fini((p) => {
    let m = 0,
      b = 9;
    for (const i of V) {
      const q = P(i),
        d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
      if (d < b) {
        b = d;
        m = i;
      }
    }
    return [Array.from(T.jo.slice(m * 4, m * 4 + 4)), Array.from(T.we.slice(m * 4, m * 4 + 4))];
  });
}
// Monture posée devant les yeux, branches jusqu'aux oreilles
function lunettes(c, noires) {
  const K = crane(c),
    L = triangles(c, (i) => K.dans[i]),
    [ex, y] = c.oeil,
    face = (x, h) => perce(L, [x, h, K.O[2]], [0, 0, 1]) + K.O[2],
    cote = (z, h) => max(perce(L, [0, h, z], [1, 0, 0]), 0.05),
    Q = new Piece(),
    X = ex + 0.004,
    l = noires ? 0.0255 : 0.0225,
    h = noires ? 0.019 : 0.0165,
    zf = max(face(X, y + 0.012), face(X, y - 0.012), face(X + 0.02, y), face(0, y + 0.004) - 0.008) + 0.007,
    ouvre = (x) => zf - max(0, abs(x) - 0.03) * 0.32,
    T = 1;
  const anneau = (s, k = 1) =>
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * 2 * PI,
        e = (v) => Math.sign(v) * abs(v) ** 0.72,
        x = s * X + l * k * e(cos(a)),
        yy = y - 0.001 + h * k * e(sin(a)) * (sin(a) < 0 ? 1 : 0.92);
      return [x, yy, ouvre(x)];
    });
  for (const s of [-1, 1]) {
    Q.tube(anneau(s), noires ? 0.0019 : 0.0013, 6, 0.09, T);
    if (noires) {
      const b = Q.point([s * X, y, ouvre(s * X) + 0.004], 0.035, T);
      const A = anneau(s, 0.97).map((p) => Q.point(p, 0.035, T));
      for (let i = 0; i < 24; i++) Q.idx.push(b, A[i], A[i + 1]);
    }
    const x0 = s * (X + l),
      zo = K.O[2] - 0.005,
      xo = s * (max(cote(zo, y + 0.004), abs(x0) * 0.9) + 0.003);
    Q.tube(
      Array.from({ length: 9 }, (_, i) => {
        const u = i / 8,
          z = mele(ouvre(x0), zo, u),
          xx = mele(x0, xo, lis(0, 0.45, u));
        return [s * max(abs(xx), i ? cote(z, y + 0.004) + 0.002 : 0), y + 0.004 - 0.012 * lis(0.86, 1, u), z];
      }),
      0.0014,
      5,
      0.09,
      T,
    );
  }
  Q.tube(
    [-1, -0.5, 0, 0.5, 1].map((u) => {
      const x = u * (X - l);
      return [x, y + 0.004 + 0.003 * (1 - u * u), max(ouvre(x), face(x, y + 0.005) + 0.002)];
    }),
    0.0014,
    5,
    0.09,
    T,
  );
  return Q.fini();
}
/* Rend les pièces à ajouter au corps, et le corps retouché sous une coiffe */
export function coiffes(c, acc) {
  const R = { L: [], pos: null, idx: null };
  for (const k of acc.split('+')) {
    if (LIGNES[k]) {
      const q = coiffe(c, k);
      R.L.push(q.piece);
      R.pos = q.pos;
      R.idx = q.idx;
    } else if (k === 'foulard') R.L.push((c.foulard ||= foulard(c)));
    else if (k === 'lunettes' || k === 'soleil') R.L.push(lunettes(c, k === 'soleil'));
  }
  return R;
}
