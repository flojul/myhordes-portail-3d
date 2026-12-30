// Lire, dans l'image que le jeu affiche déjà, la forme du couloir et la porte. Aucun calcul sur ce que le jeu ne
// montre pas : une image douteuse rend null.
import { SIGNES } from './ruine-signatures.js';
import { EMPREINTES } from './ruine-empreintes.js';
import { E, N, S, O } from './ruine-etat.js';
export const COTE = 150;
const octets = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
  PRETS = {}; // l'image reçue : 150 x 150, RVBA
const signes = (l) => (PRETS[l] ||= SIGNES[l] && SIGNES[l].map(octets));
const PLACE = [
  [0.17, 0.32],
  [0.45, 0.32],
  [0.7286, 0.32],
  [0.34, 0.45],
  [0.5586, 0.4486],
  [0.17, 0.5786],
  [0.4486, 0.5786],
  [0.7286, 0.5786],
]; // coin haut gauche des portes 1 à 8, comme le jeu les pose
const places = (c) => [
  ...(c & E ? [3, 8] : [5]),
  ...(c & O ? [1, 6] : [4]),
  ...(c & N ? [] : [2]),
  ...(c & S ? [] : [7]),
];
// Ressemblance entre deux suites de nombres, de -1 à 1, insensible à la lumière et au contraste
function pareil(a, b) {
  const n = a.length;
  let ma = 0,
    mb = 0,
    ab = 0,
    aa = 0,
    bb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  for (let i = 0; i < n; i++) {
    const x = a[i] - ma,
      y = b[i] - mb;
    ab += x * y;
    aa += x * x;
    bb += y * y;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}
// La forme : la tuile la plus ressemblante, et l'écart avec la suivante. Le milieu (joueur, zombies) et les coins
// (le nom, l'oxygène) comptent comme le reste : leur effet est petit.
export function forme(px, lieu) {
  const T = signes(lieu)?.[0];
  if (!T) return null;
  const g = new Float32Array(625);
  for (let y = 0; y < 150; y++)
    for (let x = 0; x < 150; x++) {
      const i = (y * 150 + x) * 4;
      g[((y / 6) | 0) * 25 + ((x / 6) | 0)] += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
    }
  const a = g.map((v) => Math.sqrt(v)),
    R = [];
  for (let k = 1; k < 16; k++) R.push([pareil(a, Float32Array.from(T.subarray((k - 1) * 625, k * 625), Math.sqrt)), k]);
  R.sort((p, q) => q[0] - p[0]);
  return { tuile: R[0][1], sur: R[0][0], ecart: R[0][0] - R[1][0] };
}
// La porte : parmi les places possibles de ce tronçon, celle dont le dessin (bord vert, rouge ou bleu) ressemble le
// plus à l'image
export function porte(px, lieu, tuile, etats = [0, 1, 2, 3]) {
  const Q = signes(lieu)?.[1];
  if (!Q) return null;
  const R = [];
  for (const t of places(tuile))
    for (const e of etats) {
      const s = Q.subarray((e * 8 + t - 1) * 900, (e * 8 + t) * 900);
      let haut = -1;
      for (let dy = -1; dy < 2; dy++)
        for (let dx = -1; dx < 2; dx++) {
          const x0 = Math.round(PLACE[t - 1][0] * 150) + dx,
            y0 = Math.round(PLACE[t - 1][1] * 150) + dy,
            a = [],
            b = [];
          for (let i = 0; i < 225; i++)
            if (s[i * 4 + 3] > 90) {
              const j = ((y0 + ((i / 15) | 0)) * 150 + x0 + (i % 15)) * 4,
                m = (px[j] + px[j + 1] + px[j + 2]) / 3,
                n = (s[i * 4] + s[i * 4 + 1] + s[i * 4 + 2]) / 3;
              for (let c = 0; c < 3; c++) {
                a.push(px[j + c] - m * 0.7);
                b.push(s[i * 4 + c] - n * 0.7);
              }
            }
          haut = Math.max(haut, pareil(a, b));
        }
      R.push([haut, t, e]);
    }
  R.sort((p, q) => q[0] - p[0]);
  const autre = R.find((r) => r[1] !== R[0][1]);
  return {
    t: R[0][1],
    etat: R[0][2],
    sur: R[0][0],
    ecart: R[0][0] - (autre?.[0] ?? 0),
    ecartE: R[0][0] - (R.find((r) => r[1] === R[0][1] && r[2] !== R[0][2])?.[0] ?? 0),
  };
}

/* ---------- Les décors que le jeu dessine ---------- */
// Le jeu tire seize places et deux variantes par tronçon. Pour chaque place possible, trois hypothèses (rien, a, b)
// sont recomposées à partir des empreintes et comparées à l'image, une
// fois la lumière et le brouillard retirés (écart à la moyenne du voisinage). « Rien » est la réponse par défaut :
// un décor n'est rendu que s'il s'impose.
const RAYON = 4,
  SUR = 0.3,
  MARGE = 0.06,
  VISIBLE = 0.5,
  NN = COTE * COTE,
  fiches = {};
const pixels = async (b64) => {
  const i = new Image();
  i.src = 'data:image/webp;base64,' + b64;
  await i.decode();
  const c = document.createElement('canvas');
  c.width = i.width;
  c.height = i.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(i, 0, 0);
  return { l: i.width, px: x.getImageData(0, 0, i.width, i.height).data };
};
export function range(T, D, P) {
  const Q = {};
  let y0 = 0;
  for (const [k, x, y, l, h] of P) {
    Q[k] = { x, y, l, h, y0 };
    y0 += h;
  }
  return { T, D, Q };
}
// Les empreintes sont dans le programme : aucune requête. Vrai une fois prêtes ; si elles ne s'ouvrent pas, aucun
// décor n'est rendu.
export function pretes(lieu) {
  if (!EMPREINTES[lieu]) return true;
  if (!(lieu in fiches)) {
    fiches[lieu] = undefined;
    const [t, d, P] = EMPREINTES[lieu];
    Promise.all([pixels(t), pixels(d)]).then(
      ([T, D]) => {
        fiches[lieu] = range(T, D, P);
      },
      () => {
        fiches[lieu] = null;
      },
    );
  }
  return fiches[lieu] !== undefined;
}
// Places où le jeu ne met jamais rien, selon la forme et la porte (MazeMaker)
const INTERDIT = [
    [E, [7, 9, 13]],
    [O, [4, 8, 10]],
    [N, [1, 2, 3]],
    [S, [14, 15, 16]],
  ],
  PORTE = { 1: 4, 3: 7, 6: 10, 8: 13 };
const permises = (c, entree, t) => {
  const non = new Set([...INTERDIT.flatMap(([d, L]) => (c & d ? [] : L)), ...(entree ? [5, 6] : []), PORTE[t]]);
  return Array.from({ length: 16 }, (_, i) => i + 1).filter((i) => !non.has(i));
};
// Retire la moyenne du voisinage, dans un rectangle [x0, y0, x1, y1] ; src : trois couleurs par point
function relief(src, [x0, y0, x1, y1]) {
  const l = x1 - x0,
    h = y1 - y0,
    out = new Float32Array(l * h * 3),
    lig = new Float32Array(l * h),
    k = 2 * RAYON + 1,
    bx = (x) => (x < 0 ? 0 : x >= l ? l - 1 : x),
    by = (y) => (y < 0 ? 0 : y >= h ? h - 1 : y);
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = -RAYON; x <= RAYON; x++) s += src[(y * l + bx(x)) * 3 + c];
      for (let x = 0; x < l; x++) {
        lig[y * l + x] = s;
        s += src[(y * l + bx(x + RAYON + 1)) * 3 + c] - src[(y * l + bx(x - RAYON)) * 3 + c];
      }
    }
    for (let x = 0; x < l; x++) {
      let s = 0;
      for (let y = -RAYON; y <= RAYON; y++) s += lig[by(y) * l + x];
      for (let y = 0; y < h; y++) {
        const g = s / k / k,
          i = (y * l + x) * 3 + c;
        out[i] = (src[i] - g) / (g + 12);
        s += lig[by(y + RAYON + 1) * l + x] - lig[by(y - RAYON) * l + x];
      }
    }
  }
  return out;
}
// Rend le tirage du jeu, sur 32 bits, réduit à ce qui est reconnu (un zombie peut en cacher une
// partie : rien n'y est alors mis). L'image doit être posée : à 2 % de glissement près, une variante passe pour l'autre.
export function decors(px, lieu, tuile, entree, t, F = fiches[lieu], detail = null) {
  if (!F) return 0;
  const { T, D, Q } = F,
    n = entree ? 0 : tuile,
    tx = (n % 4) * COTE,
    ty = (n >> 2) * COTE,
    S0 = {},
    libre = new Uint8Array(NN).fill(1),
    cache = (x, y, l, h) => {
      for (let j = Math.max(0, Math.floor(y * COTE)); j < Math.min(COTE, (y + h) * COTE); j++)
        for (let i = Math.max(0, Math.floor(x * COTE)); i < Math.min(COTE, (x + l) * COTE); i++)
          libre[j * COTE + i] = 0;
    };
  cache(0.464, 0.436, 0.072, 0.128);
  if (t) cache(...PLACE[t - 1], 0.1, 0.1);
  const P = permises(tuile, entree, t)
    .map((i) => {
      const K = [...new Set(['a', 'b'].map((v) => (Q[i + v] ? i + v : Q[i] ? String(i) : '')))].filter(Boolean);
      if (!K.length) return null;
      let r = [COTE, COTE, 0, 0];
      for (const k of K) {
        const q = Q[k];
        r = [Math.min(r[0], q.x), Math.min(r[1], q.y), Math.max(r[2], q.x + q.l), Math.max(r[3], q.y + q.h)];
      }
      const g = RAYON + 2;
      r = [Math.max(0, r[0] - g), Math.max(0, r[1] - g), Math.min(COTE, r[2] + g), Math.min(COTE, r[3] + g)];
      const l = r[2] - r[0],
        h = r[3] - r[1],
        m = new Uint8Array(l * h);
      let tot = 0,
        bon = 0;
      for (const k of K) {
        const q = Q[k];
        for (let y = 0; y < q.h; y++)
          for (let x = 0; x < q.l; x++)
            if (D.px[((q.y0 + y) * D.l + x) * 4 + 3] > 60)
              for (let b = -2; b <= 2; b++)
                for (let a = -2; a <= 2; a++) {
                  const X = q.x + x + a - r[0],
                    Y = q.y + y + b - r[1];
                  if (X >= 0 && Y >= 0 && X < l && Y < h) m[Y * l + X] = 1;
                }
      }
      const src = new Float32Array(l * h * 3);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < l; x++) {
          const j = y * l + x,
            q = (r[1] + y) * COTE + r[0] + x,
            o = q * 4;
          for (let c = 0; c < 3; c++) src[j * 3 + c] = px[o + c];
          if (m[j]) {
            tot++;
            if (libre[q]) bon++;
            else m[j] = 0;
          }
        }
      return { i, K, r, l, h, m, vu: bon / tot, o: relief(src, r) };
    })
    .filter((p) => p && p.vu >= VISIBLE);
  const note = (p, k) => {
    // ressemblance de la place p si elle porte k, les autres places étant ce qu'on en croit
    const { r, l, h } = p,
      s = new Float32Array(l * h * 3);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < l; x++) {
        const j = ((ty + r[1] + y) * T.l + tx + r[0] + x) * 4;
        for (let c = 0; c < 3; c++) s[(y * l + x) * 3 + c] = T.px[j + c];
      }
    for (let i = 1; i < 17; i++) {
      const q = Q[i === p.i ? k : S0[i]];
      if (!q) continue;
      for (let y = Math.max(q.y, r[1]); y < Math.min(q.y + q.h, r[3]); y++)
        for (let x = Math.max(q.x, r[0]); x < Math.min(q.x + q.l, r[2]); x++) {
          const j = ((q.y0 + y - q.y) * D.l + x - q.x) * 4,
            a = D.px[j + 3] / 255;
          if (a)
            for (let c = 0; c < 3; c++) {
              const o = ((y - r[1]) * l + x - r[0]) * 3 + c;
              s[o] += (D.px[j + c] - s[o]) * a;
            }
        }
    }
    const v = relief(s, r);
    let tot = 0;
    for (let c = 0; c < 3; c++) {
      let n2 = 0,
        ma = 0,
        mb = 0,
        aa = 0,
        bb = 0,
        ab = 0;
      for (let j = 0; j < p.m.length; j++)
        if (p.m[j]) {
          const a = p.o[j * 3 + c],
            b = v[j * 3 + c];
          n2++;
          ma += a;
          mb += b;
          aa += a * a;
          bb += b * b;
          ab += a * b;
        }
      tot +=
        (ab - (ma * mb) / n2) / (Math.sqrt(Math.max(0, aa - (ma * ma) / n2) * Math.max(0, bb - (mb * mb) / n2)) + 0.05);
    }
    return tot / 3;
  };
  for (let tour = 0, change = true; tour < 4 && change; tour++) {
    change = false;
    for (const p of P) {
      p.n = [['', note(p, '')], ...p.K.map((k) => [k, note(p, k)])].sort((a, b) => b[1] - a[1]);
      if ((S0[p.i] || '') !== p.n[0][0]) {
        S0[p.i] = p.n[0][0];
        change = true;
      }
    }
  }
  let bits = 0;
  for (const p of P) {
    const [[k, s], [, s2]] = p.n;
    detail?.push([p.i, k, s, s - s2, p.vu]);
    if (k && s >= SUR && s - s2 >= (s > 0.7 ? MARGE / 3 : MARGE))
      bits |= (1 << (p.i - 1)) | (k.endsWith('b') ? 1 << (p.i + 15) : 0);
  }
  return bits >>> 0;
}
// Premier regard : le jeu a souvent dessiné sa carte pour une largeur un peu différente (barre de défilement) sans
// la redessiner. On cherche l'agrandissement qui ressemble le plus.
function etire(px, k) {
  const out = new Uint8ClampedArray(NN * 4);
  for (let y = 0; y < COTE; y++)
    for (let x = 0; x < COTE; x++) {
      const X = Math.max(0, Math.min(COTE - 1.001, (x + 0.5) * k - 0.5)),
        Y = Math.max(0, Math.min(COTE - 1.001, (y + 0.5) * k - 0.5)),
        a = X | 0,
        b = Y | 0,
        u = X - a,
        v = Y - b,
        i = (b * COTE + a) * 4;
      for (let c = 0; c < 4; c++)
        out[(y * COTE + x) * 4 + c] =
          (px[i + c] * (1 - u) + px[i + 4 + c] * u) * (1 - v) +
          (px[i + COTE * 4 + c] * (1 - u) + px[i + COTE * 4 + 4 + c] * u) * v;
    }
  return out;
}
export function decorsPremier(px, lieu, tuile, entree, t, F = fiches[lieu]) {
  let haut = -1,
    mieux = 0;
  for (let e = -8; e < 9; e++) {
    const d = [],
      b = decors(etire(px, 1 + e * 0.0035), lieu, tuile, entree, t, F, d),
      s = d.reduce((q, x) => q + x[2], 0) / (d.length || 1);
    if (s > haut) {
      haut = s;
      mieux = b;
    }
  }
  return mieux;
}
