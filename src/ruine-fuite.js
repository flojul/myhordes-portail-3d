// S'enfuir : le personnage plante les pieds, repousse le zombie le plus proche (deux mains, épaule ou pied), le zombie titube jusqu'au mur et y reste ; puis on part en courant.
// Les poses sont fabriquées ici, membre par membre, et le sol ne glisse pas : les pas du zombie suivent exactement son recul. Aucune règle du jeu : ruine.js dit quand jouer la scène.
import { ajouteGestes } from './gens.js';
import { O, bras, penche, pivote, roule } from './postures.js';
const { PI: pi, sin, cos, min, max, hypot, acos, atan2, abs, round } = Math, borne = (v, a, b) => max(a, min(b, v)), lisse = (x) => { const k = borne(x, 0, 1); return k * k * (3 - 2 * k); }, tourne = (a) => atan2(sin(a), cos(a));
const suit = (s, L) => { let i = 0; while (i < L.length - 2 && s > L[i + 1][0]) i++; const [a, ...p] = L[i], [b, ...q] = L[i + 1], k = lisse((s - a) / (b - a)); return p.map((v, j) => v + (q[j] - v) * k); };      // courbe à instants clés

/* ---------- Une jambe dont la cheville va où l'on veut ---------- */
const dirDe = (R, l) => { const v = [0, 3, 6].map((i) => R[i] * l[0] + R[i + 1] * l[1] + R[i + 2] * l[2]), n = hypot(...v) || 1; return v.map((q) => q / n); };
function vers(R, l, d) {
  const a = dirDe(R, l), n = hypot(...d) || 1, b = d.map((v) => v / n); let x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; const s = hypot(x, y, z); if (s < 1e-6) return; x /= s; y /= s; z /= s; const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], t = 1 - c;
  const M = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; for (let k = 0; k < 3; k++) { const p = R[k], q = R[3 + k], r = R[6 + k]; for (let i = 0; i < 3; i++) R[i * 3 + k] = M[i * 3] * p + M[i * 3 + 1] * q + M[i * 3 + 2] * r; }
}
// p : la cheville, y compté depuis le sol ; ouvre : le pied tourné vers l'extérieur ; pointe : talon levé (degrés)
function jambe(b, R, G, c, p, ouvre = 12, pointe = 0) {
  const g = c === 'G', B = g ? O.Gcuisse : O.Dcuisse; if (b < B || b > B + 2) return; const { poseT: T, LT, RR } = G, but = [p[0], p[1] + G.sol, p[2]], v = but.map((q, k) => q - T[b * 3 + k]);
  if (b === B + 1) return vers(R, LT[B + 2], v); if (b === B + 2) { const d = dirDe(RR[b], LT[b + 1]), f = hypot(d[1], d[2]), h = atan2(d[1], d[2]) - pointe * pi / 180, a = (g ? 1 : -1) * ouvre * pi / 180, z = f * cos(h); return vers(R, LT[b + 1], [sin(a) * z, f * sin(h), cos(a) * z]); }
  const l1 = hypot(...LT[B + 1]), l2 = hypot(...LT[B + 2]), L = hypot(...v), d = min(L, (l1 + l2) * .995), n = v.map((q) => q / L), a = acos(borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), h = [(g ? .16 : -.16), .7, 1], k = h[0] * n[0] + h[1] * n[1] + h[2] * n[2], q = h.map((w, i) => w - k * n[i]), Q = hypot(...q) || 1; vers(R, LT[B + 1], n.map((w, i) => w * cos(a) + q[i] / Q * sin(a)));
}
// Avant le premier os : la hauteur des chevilles au repos (dernière pose lue du clip de départ), puis le bassin à sa place
const socle = (b, G, x, y, z) => { if (b) return; const T = G.poseT; G.sol ??= min(T[O.Gpied * 3 + 1], T[O.Dpied * 3 + 1]); T[0] = x * G.ech; T[1] += y * G.ech; T[2] = z * G.ech; };
const e3 = (p, e) => [p[0] * e, p[1] * e, p[2] * e], miroir = (p) => [-p[0], p[1], p[2]];

/* ---------- Trois façons de repousser ---------- */
const IPS = 30, N = 44, TOUCHE = [.3, .32, .38], LACHE = [.62, .62, .6], CORPS = [.15, .19, .13];      // l'instant du contact, celui où l'on lâche, l'épaisseur du zombie devant ce qui le touche
const CONTACT = {};      // nom du corps + variante -> à chaque image, jusqu'où va ce qui pousse
const note = (nom, v, G, z) => { (CONTACT[nom + v] ||= new Float32Array(N))[round(G.s * IPS)] = z; };
const GESTES = (nom) => [
  // Des deux mains : on encaisse, coudes pliés, puis tout le corps pousse
  { nom: 'f_pousse0', de: 'idle_neutral_01', n: N, ips: IPS, image: 0, sol: false, fait(b, R, G) {
    const { s, ech: e } = G, [bz, by, pli] = suit(s, [[0, 0, -.02, 5], [.2, -.05, -.06, 3], [.32, -.06, -.09, 4], [.44, .0, -.13, 13], [.62, .25, -.08, 27], [.84, .26, -.07, 23], [1.42, .02, -.02, 5]]); socle(b, G, 0, by, bz);
    if (b === O.dos || b === O.dos1) penche(R, pli / 2); if (b === O.tete) penche(R, -pli * .5 + suit(s, [[0, 0], [.34, 8], [.6, -4], [1.4, 0]])[0]);
    const g = suit(s, [[0, .11, 0, .06], [.1, .12, .07, .2], [.2, .13, 0, .32], [1.05, .13, 0, .32], [1.2, .12, .06, .18], [1.35, .11, 0, .06]]), d = suit(s, [[0, -.11, 0, -.02], [.14, -.11, 0, -.02], [.23, -.13, .07, -.2], [.33, -.15, 0, -.36], [.86, -.15, 0, -.36], [1.0, -.13, .07, -.16], [1.13, -.11, 0, -.02]]), [t] = suit(s, [[0, 0], [.44, 0], [.6, 26], [.84, 24], [1, 0]]); jambe(b, R, G, 'G', e3(g, e)); jambe(b, R, G, 'D', e3([d[0], d[1] + t * .0022, d[2]], e), 30, t);
    const m = suit(s, [[0, .2, 1.12, .28], [.18, .17, 1.24, .34], [.3, .15, 1.28, .43], [.44, .15, 1.25, .37], [.62, .13, 1.3, .84], [.82, .15, 1.24, .78], [1.42, .2, 1.1, .3]]); bras(b, R, G, 'G', e3(m, e), [1, -.8, -.3], [-.12, .8, .5]); bras(b, R, G, 'D', e3(miroir(m), e), [-1, -.8, -.3], [.12, .8, .5]); if (b === O.Dmain) note(nom, 0, G, (G.poseT[O.Gmain * 3 + 2] + G.poseT[O.Dmain * 3 + 2]) / 2);
  } },
  // De l'épaule gauche : le bras replié contre la poitrine, on se jette dedans
  { nom: 'f_pousse1', de: 'idle_neutral_01', n: N, ips: IPS, image: 0, sol: false, fait(b, R, G) {
    const { s, ech: e } = G, [bz, by, pli, tour] = suit(s, [[0, 0, -.02, 5, 0], [.22, -.13, -.1, 13, -34], [.34, -.06, -.14, 20, -52], [.44, .04, -.15, 25, -58], [.62, .42, -.11, 30, -56], [.84, .42, -.1, 24, -40], [1.42, .02, -.02, 5, 0]]); socle(b, G, 0, by, bz);
    if (!b) pivote(R, tour * .3); if (b === O.dos || b === O.dos1) { pivote(R, tour * .35); penche(R, pli / 2); } if (b === O.cou) pivote(R, -tour * .45); if (b === O.tete) { pivote(R, -tour * .3); penche(R, -pli * .3); }
    const g = suit(s, [[0, .11, 0, .06], [.26, .12, 0, .1], [.38, .12, .09, .34], [.5, .12, 0, .52], [1.02, .12, 0, .52], [1.18, .12, .07, .24], [1.34, .11, 0, .06]]), d = suit(s, [[0, -.11, 0, -.02], [.1, -.13, .06, -.18], [.22, -.15, 0, -.34], [.8, -.15, 0, -.34], [.94, -.13, .07, -.14], [1.08, -.11, 0, -.02]]), [t] = suit(s, [[0, 0], [.44, 4], [.6, 34], [.8, 30], [.94, 0]]); jambe(b, R, G, 'G', e3(g, e)); jambe(b, R, G, 'D', e3([d[0], d[1] + t * .0022, d[2]], e), 38, t);
    const S = G.poseT, k = lisse(s / .24) * (1 - lisse((s - .8) / .5)), ea = [0, 1, 2].map((i) => S[O.Gbras * 3 + i] / e), pg = [ea[0] - .27, ea[1] - .13, ea[2] + .1], pd = [ea[0] - .3, ea[1] - .22, ea[2] + .03], rg = [.2, 1.1, .3], rd = [-.2, 1.1, .3]; bras(b, R, G, 'G', e3(rg.map((v, i) => v + (pg[i] - v) * k), e), [.5, -.35, 1], [-.6, .7, .1]); bras(b, R, G, 'D', e3(rd.map((v, i) => v + (pd[i] - v) * k), e), [-1, -.7, 0], [.7, .6, .2]); if (b === O.Davant) note(nom, 1, G, max(S[O.Gbras * 3 + 2], S[O.Gavant * 3 + 2]));
  } },
  // Du pied, à plat dans le ventre, les bras écartés pour ne pas tomber
  { nom: 'f_pousse2', de: 'idle_neutral_01', n: N, ips: IPS, image: 0, sol: false, fait(b, R, G) {
    const { s, ech: e } = G, [bx, bz, by, pli] = suit(s, [[0, 0, 0, -.02, 5], [.2, .06, .02, -.05, 4], [.38, .08, .03, -.05, -6], [.6, .08, .16, -.03, -17], [.7, .07, .17, -.04, -12], [.98, .02, .17, -.09, 14], [1.42, 0, .02, -.02, 5]]); socle(b, G, bx, by, bz);
    if (b === O.dos || b === O.dos1) penche(R, pli / 2); if (b === O.tete) penche(R, -pli * .7);
    const g = suit(s, [[0, .11, 0, .06], [1.12, .11, 0, .06], [1.42, .11, 0, .06]]), d = suit(s, [[0, -.11, 0, -.02], [.1, -.11, .05, -.06], [.24, -.1, .62, .2], [.38, -.06, .86, .36], [.6, -.03, .9, .82], [.68, -.04, .84, .74], [.8, -.09, .5, .48], [.98, -.12, 0, .3], [1.12, -.12, 0, .3], [1.24, -.12, .06, .14], [1.38, -.11, 0, -.02]]), [t] = suit(s, [[0, 0], [.1, 25], [.26, -10], [.38, -58], [.62, -62], [.8, -20], [.98, 0]]); jambe(b, R, G, 'G', e3(g, e), 34); jambe(b, R, G, 'D', e3(d, e), 6, t); if (b === O.Dpied) note(nom, 2, G, G.poseT[O.Dpied * 3 + 2]);
    const m = suit(s, [[0, .2, 1.1, .3], [.24, .3, 1.24, .34], [.4, .42, 1.3, .2], [.6, .56, 1.26, -.06], [.72, .56, 1.24, -.02], [1.0, .34, 1.08, .28], [1.42, .2, 1.1, .3]]); bras(b, R, G, 'G', e3(m, e), [.6, -1, -.4], [.4, .3, .8]); bras(b, R, G, 'D', e3([-m[0] * .92, m[1] - .04, m[2]], e), [-.6, -1, -.4], [-.4, .3, .8]);
  } },
  // La course : appui, talon aux fesses, genou devant ; la main droite garde la lampe
  { nom: 'f_course', de: 'idle_neutral_01', n: 24, ips: 24, image: 0, sol: false, fait(b, R, G) {
    const { u, ech: e } = G, w = sin(2 * pi * (u - .1)); socle(b, G, 0, -.075 - .032 * cos(4 * pi * (u - .17)), 0); if (!b) pivote(R, -9 * w); if (b === O.dos || b === O.dos1) { penche(R, 8); pivote(R, 9 * w); } if (b === O.tete) { penche(R, -9); pivote(R, -8 * w); }
    const pas = (f) => { f = (f + 1) % 1; if (f < .34) { const k = f / .34; return [0, .1 * max(0, k - .6) ** 1.2, .34 - .72 * k, 42 * lisse((k - .45) / .55)]; } const [y, z, t] = suit(f, [[.34, .033, -.38, 42], [.5, .36, -.44, 78], [.68, .34, .02, 40], [.88, .13, .45, -8], [1, 0, .34, -4]]); return [0, y, z, t]; }, G0 = pas(u), D0 = pas(u + .5); jambe(b, R, G, 'G', e3([.085, G0[1], G0[2]], e), 5, G0[3]); jambe(b, R, G, 'D', e3([-.085, D0[1], D0[2]], e), 5, D0[3]);
    bras(b, R, G, 'D', e3([-.2, 1.2 + .02 * sin(4 * pi * u), .43], e), [-1, -.7, -.3], [.05, .02, 1]); const a = .5 - .5 * cos(2 * pi * (u - .02)); bras(b, R, G, 'G', e3([.3 - .13 * a, 1.0 + .2 * a, -.2 + .52 * a], e), [.5, -.7, -1], [-.15, .35 + .3 * a, 1]);
  } },
];
const COURSE = 2.12;      // ce que la course avance en un tour (deux foulées), pour un corps ordinaire

/* ---------- Le zombie : agrippé, projeté, il recule à grands pas jusqu'au mur, le heurte, retombe sur ses jambes ---------- */
// S(t) : son recul depuis le contact. Chaque pas se pose là où le corps va tomber, et le pied posé ne bouge plus.
function recul(S, D, v, cote) {
  const t1 = LACHE[v], tf = S.fin, F = { G: [[0, -.1]], D: [[0, .14]] }, P = { G: [], D: [] }; let c = cote > 0 ? 'D' : 'G', t = t1 - .16; const n = max(2, round(D / .3)), duree = (tf + .1 - t) / n;
  for (let i = 0; i < n; i++) { const der = i >= n - 2, a = t + i * duree, z = der ? D + (i === n - 1 ? .02 : .12) - (i === n - 1 && n > 2 ? .12 : 0) : S(a + duree) + .17; P[c].push([a, a + duree * .94, F[c].at(-1)[1], z]); F[c].push([a, z]); c = c === 'G' ? 'D' : 'G'; }
  const pied = (c, s) => { let z = F[c][0][1], y = 0, t = 0; for (const [a, b, z0, z1] of P[c]) if (s >= b) z = z1; else if (s > a) { const k = (s - a) / (b - a); z = z0 + (z1 - z0) * lisse(k); y = .13 * sin(pi * k); t = 26 * sin(pi * k); } return [y, S(s) - z, t]; };
  return { de: 'repos0', n: Math.ceil((tf + .85) * IPS), ips: IPS, image: 0, sol: false, fait(b, R, G) {
    const { s, ech: e } = G, q = cote, tord = v === 1 ? 1 : .45, [pli, tete, by, bz, tour, penc] = suit(s, [[0, 10, -4, -.02, .02, 0, 0], [TOUCHE[v], 13, -6, -.03, .05, 0, 0], [t1 - .14, 8, 4, -.05, .02, 4, 2], [t1, -13, 26, -.07, -.06, 20, 5], [t1 + .16, -25, -6, -.1, -.1, 30, 8], [tf, -17, -10, -.09, -.07, 20, 2], [tf + .1, -11, -24, -.09, -.13, 13, -2], [tf + .36, 17, 20, -.1, -.02, 4, -4], [tf + .85, 6, 8, -.03, 0, 0, 0]]);
    socle(b, G, .03 * q * sin(s * 9) * (s > t1 && s < tf), by, bz); if (b === O.dos || b === O.dos1) { penche(R, pli / 2); pivote(R, tour * tord * q / 2); roule(R, penc * q / 2); } if (b === O.cou || b === O.tete) { penche(R, tete / 2); roule(R, -penc * q * .4); }
    for (const [c, x] of [['G', .12], ['D', -.12]]) { const [y, z, t] = pied(c, s); jambe(b, R, G, c, e3([x * (1 + .35 * lisse((s - t1) / .3)), y + t * .001, z], e), 20, t); }
    const m = (k) => suit(s, [[0, .22, 1.3, .4], [TOUCHE[v], .27, 1.36, .5], [t1 - .1, .3, 1.32, .5], [t1 + .03, .3, 1.22, .56], [t1 + .2, .56 + .1 * k, 1.36 + .16 * k, .2], [(t1 + .2 + tf) / 2 + .1, .66, 1.24 - .3 * k, -.06 + .16 * k], [tf + .08, .52, 1.02, -.1], [tf + .38, .27, .86, .2], [tf + .85, .23, .82, .1]]); bras(b, R, G, 'G', e3(m(q), e), [.7, -.7, -.6], [.1, -.1, 1]); bras(b, R, G, 'D', e3(miroir(m(-q)), e), [-.7, -.7, -.6], [-.1, -.1, 1]);
  } };
}
// Le recul : tenu par ce qui pousse jusqu'à ce qu'il lâche, puis sur son élan, freiné, jusqu'au bout. C(t) : l'avancée de ce qui pousse
function elan(C, v, D) { const t0 = TOUCHE[v], t1 = LACHE[v], c0 = C(t0), s1 = min(C(t1) - c0, D * .72), v1 = borne((C(t1) - C(t1 - .05)) / .05, 1.4, 2.6), T = borne(1.8 * (D - s1) / v1, .2, .72), k = s1 / (C(t1) - c0), S = (t) => { if (t <= t0) return 0; if (t <= t1) return (C(t) - c0) * k; const u = min(1, (t - t1) / T), r = D - s1, w = min(v1 * T, 2.8 * r); return s1 + w * (u - 2 * u * u + u ** 3) + r * (3 * u * u - 2 * u ** 3) + .75 * T * (u ** 3 - u * u); /* il arrive encore vite : c'est le mur qui l'arrête */ }; S.fin = t1 + T; return S; }

/* ---------- La mise en scène ---------- */
// A : { R, moi, T (tronçon), X, Z (son milieu dans le monde), cor(x, z) : bit du couloir de ce côté }
const LARGE = .76, LOIN = 2.35;
export function creeFuite(A) {
  let S = null, course = 0, phase = 0, poids = 0, tour = Math.random() * 3 | 0; const vol = [], { R, SENS } = A;
  const dans = (T, x, z, m) => abs(x) <= m && abs(z) <= m || abs(z) <= m && abs(x) <= LOIN && !!(T.cor & SENS(x, 0)) || abs(x) <= m && abs(z) <= LOIN && !!(T.cor & SENS(0, z));
  const droit = (T, a, b, m) => { for (let i = 0; i <= 8; i++) if (!dans(T, a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8, m)) return false; return true; };
  // Où un zombie ne gêne plus : le dos au mur, hors du milieu du passage, loin d'un meuble et de la porte
  function coins(T) {
    const L = []; for (const s of [-1, 1]) { for (const u of [-1, 1]) L.push([s * LARGE, u * LARGE]); if (!(T.cor & SENS(s, 0))) L.push([s * LARGE, 0]); if (!(T.cor & SENS(0, s))) L.push([0, s * LARGE]); for (const l of [1.35, 1.85, 2.3]) for (const u of [-1, 1]) { if (T.cor & SENS(s, 0)) L.push([s * l, u * LARGE]); if (T.cor & SENS(0, s)) L.push([u * LARGE, s * l]); } }
    return L.filter(([x, z]) => !(T.meubles || []).some((q) => hypot(q[0] - x, q[1] - z) < .72)).map((p) => [...p, T.seuil && hypot(T.seuil[0] - p[0], T.seuil[1] - p[1]) < .75 ? 1.4 : 0]);
  }
  const libre = (T, p, m = .5) => !(T.meubles || []).some((q) => hypot(q[0] - p[0], q[1] - p[1]) < m);
  // Le meilleur contact : on bouge peu, on pousse à peu près devant soi, et le mur arrête le zombie
  function plan(T, p, z, autres, gap) {
    let haut = 1e9, M = null; const f0 = atan2(z[0] - p[0], z[1] - p[1]); for (const E of coins(T)) for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) {
      const c = [p[0] + i * .16, p[1] + j * .16]; if (!dans(T, ...c, .66) || !libre(T, c)) continue; const l = hypot(E[0] - c[0], E[1] - c[1]), D = l - gap; if (D < .55 || D > 1.45) continue; const f = atan2(E[0] - c[0], E[1] - c[1]), zc = [c[0] + sin(f) * gap, c[1] + cos(f) * gap]; if (!droit(T, c, E, LARGE + .01) || !libre(T, [(zc[0] + E[0]) / 2, (zc[1] + E[1]) / 2], .6)) continue;
      const n = abs(tourne(f - f0)) * 1.1 + hypot(zc[0] - z[0], zc[1] - z[1]) * .8 + hypot(i, j) * .16 * 1.1 + abs(D - .95) * .5 + E[2] + autres.reduce((s, q) => s + max(0, .7 - hypot(q[0] - E[0], q[1] - E[1])) * 1.2 + max(0, .6 - hypot(q[0] - zc[0], q[1] - zc[1])), 0); if (n < haut) { haut = n; M = { c, f, zc, D, E }; }
    } return M;
  }
  // v : la façon de pousser (au hasard sinon, jamais deux fois la même de suite). Se termine quand le passage est libre ; les zombies finissent leur mouvement ensuite.
  function pousse({ v = null, presse = () => false } = {}) {
    const { moi } = A, T = R.t, lx = A.X(T), lz = A.Z(T), L = T.zs.filter((q) => q.vif && q.tombe == null).sort((a, b) => hypot(a.x - moi.pos.x, a.z - moi.pos.z) - hypot(b.x - moi.pos.x, b.z - moi.pos.z)), z = L[0]; if (!z) return Promise.resolve(false); v ??= tour = (tour + 1 + (Math.random() * 2 | 0)) % 3;
    ajouteGestes(moi.nom, GESTES(moi.nom)); const e = moi.taille, K = CONTACT[moi.nom + v], C = (t) => { const f = borne(t * IPS, 0, N - 1.01), i = f | 0; return (K[i] + (K[i + 1] - K[i]) * (f - i)) * e; }, gap = C(TOUCHE[v]) + CORPS[v], loc = (q) => [q.x - lx, q.z - lz], p = [moi.pos.x - lx, moi.pos.z - lz], M = plan(T, p, loc(z), L.slice(1).map(loc), gap);
    if (!M) return Promise.resolve(false); const cote = z.gr < .5 ? 1 : -1, D = max(.55, round(M.D * 20) / 20), Q = elan(C, v, D), clip = `f_${v}${cote > 0 ? 'd' : 'g'}${round(D * 100)}`; ajouteGestes(z.T.nom, [{ nom: clip, ...recul(elan((t) => C(t) / z.s, v, D / z.s), D / z.s, v, cote) }]);
    const d1 = hypot(M.c[0] - p[0], M.c[1] - p[1]), a = loc(z), d2 = hypot(M.zc[0] - a[0], M.zc[1] - a[1]), av = max(.12, d1 / 1.9, d2 / 1.7 - TOUCHE[v] * .6), u = [sin(M.f), cos(M.f)];
    // Les autres s'écartent, chacun vers une place libre à sa portée
    const pris = [M.E], autres = L.slice(1).map((q) => { const o = loc(q), but = coins(T).filter((E) => !pris.some((k) => hypot(k[0] - E[0], k[1] - E[1]) < .62) && droit(T, o, E, .86) && hypot(E[0] - M.c[0], E[1] - M.c[1]) > .75).sort((i, j) => hypot(i[0] - o[0], i[1] - o[1]) + i[2] * .5 - hypot(j[0] - o[0], j[1] - o[1]) - j[2] * .5)[0]; if (but) pris.push(but); return but && { z: q, x: lx + but[0], y: lz + but[1], attend: av + .1 + q.gr * .35 }; }).filter(Boolean);
    for (const q of L) { q.vif = false; q.eveil = 1e9; } const memo = { marche: z.marche, repos: z.repos, ph: z.ph };
    return new Promise((fin) => { S = R.fuite = { t: -av, av, v, z, u, Q, T, clip, memo, presse, C, gap, f: M.f, p0: [moi.pos.x, moi.pos.z], pc: [lx + M.c[0], lz + M.c[1]], z0: [z.x, z.z], cap0: z.cap, zc: [lx + M.zc[0], lz + M.zc[1]], fin, m0: z.m, duree: z.T.c.clips[clip].n / IPS }; vol.push({ S }); for (const q of autres) vol.push(q); });
  }
  const bute = (q) => { q.vif = true; q.eveil = 1e9; };
  // Avant les corps : l'horloge de la scène, la place de chacun
  function avance(dt, t) {
    const { moi } = A; for (let i = vol.length - 1; i >= 0; i--) {
      const V = vol[i], zs = [...(R.t?.zs || []), ...(R.vieux?.zs || [])]; if (V.S) {
        const s = V.S, z = s.z; if (!zs.includes(z)) { vol.splice(i, 1); if (S === s) { S = R.fuite = null; s.fin(false); } continue; } const vite = s.presse() ? 1.35 : 1; s.t += dt * vite; const c = s.t, tc = TOUCHE[s.v], ka = lisse((c + s.av) / (s.av + tc)), av = [z.x, z.z], but = s.f + pi;
        if (c < tc) { z.x = s.z0[0] + (s.zc[0] - s.z0[0]) * ka; z.z = s.z0[1] + (s.zc[1] - s.z0[1]) * ka; z.cap = s.cap0 + tourne(but - s.cap0) * lisse((c + s.av) / (s.av + tc * .5)); const l = hypot(z.x - av[0], z.z - av[1]); z.pas += l / (z.T.c.clips[s.memo.marche].v * z.s); } else { const r = s.Q(c); z.x = s.zc[0] + s.u[0] * r; z.z = s.zc[1] + s.u[1] * r; z.cap = but; }
        const w = lisse((c + .06) / .24), fin = s.duree - .04; if (c < tc) { z.marche = s.memo.marche; if (w > 0) { z.repos = s.clip; z.ph = max(0, c) - t * .8; } z.m = w > 0 ? w : s.m0 * (1 - lisse((c + s.av) / .2)); } else { z.marche = s.clip; z.pas = min(c, fin); z.repos = s.memo.repos; z.ph = s.memo.ph; z.m = lisse((c - fin + .3) / .7); }
        if (!s.choc && c > LACHE[s.v] - .12) { s.choc = true; R.choc = A.calme ? 0 : .42; } if (!s.mur && c > s.Q.fin) { s.mur = true; R.choc = A.calme ? 0 : max(R.choc, .3); }
        if (S === s && c > max(1.12, s.Q.fin + .05)) { S = R.fuite = null; s.fin(true); } if (c > fin + .4) { z.marche = s.memo.marche; z.m = 1; bute(z); vol.splice(i, 1); }
      } else {
        const { z } = V; if (!zs.includes(z)) { vol.splice(i, 1); continue; } if ((V.attend -= dt) > 0) continue; const dx = V.x - z.x, dz = V.y - z.z, d = hypot(dx, dz), la = d < .04, k = z.T.c.clips[z.marche].v * z.s * 1.7, but = la ? atan2(moi.pos.x - z.x, moi.pos.z - z.z) : atan2(dx, dz), r = tourne(but - z.cap); z.cap += borne(r, -dt * 3.4, dt * 3.4); const va = !la && abs(r) < .9; z.m += ((va ? 0 : 1) - z.m) * min(1, dt * 5); if (va) { const l = min(d, k * (1 - z.m) * dt); z.x += dx / d * l; z.z += dz / d * l; z.pas += l / (z.T.c.clips[z.marche].v * z.s); } else if (la && abs(r) < .1) { bute(z); vol.splice(i, 1); }
      }
    }
    if (S) R.regard = S.f;
  }
  // Après les corps : la pose du joueur, et la lampe qui pend à son côté pendant qu'il a les mains prises
  let lampe = 0; function corps(dt, t, tempsDe, eclaire) {
    const { moi } = A, m = moi.T.m; if (S) {
      const c = S.t, k = lisse((c + S.av) / S.av), av = [moi.pos.x, moi.pos.z]; if (c < 0) { moi.pos.x = S.p0[0] + (S.pc[0] - S.p0[0]) * k; moi.pos.z = S.p0[1] + (S.pc[1] - S.p0[1]) * k; } else { moi.pos.x = S.pc[0]; moi.pos.z = S.pc[1]; }
      const l = hypot(moi.pos.x - av[0], moi.pos.z - av[1]); moi.pas += l / (moi.T.c.clips.r_marche.v * moi.taille); moi.but = S.f; moi.cap += tourne(S.f - moi.cap) * min(1, dt * 14); m.position.set(moi.pos.x, m.position.y, moi.pos.z); m.rotation.y = moi.cap; S.w = c < 0 ? 0 : lisse(c / .16); const bouge = c < 0 && hypot(S.pc[0] - S.p0[0], S.pc[1] - S.p0[1]) > .1; S.b = (S.b || 0) + ((bouge ? 1 : 0) - (S.b || 0)) * min(1, dt * 12);
      if (c < 0) moi.T.anime(0, 'r_saisi', t, 'r_marche', moi.pas, S.b); else moi.T.anime(0, 'f_pousse' + S.v, min(c, (N - 1.01) / IPS), 'r_saisi', t, 1 - S.w); reste = { v: S.v, c, k: 1 };
    } else if (reste) { reste.c += dt; reste.k -= dt * 3.6; if (reste.k <= 0) reste = null; }
    const court = !!(R.marche && R.court && moi.T.c.clips.f_course); course += ((court ? 1 : 0) - course) * min(1, dt * 9); if (course > .01) { phase += dt * (R.marche ? R.marche.v * moi.elan : 2) / (COURSE * moi.taille); moi.T.anime(0, 'f_course', phase, moi.clip, tempsDe(moi.clip, moi.deb, t), 1 - lisse(course)); }
    if (!S && reste) { const w = 1 - lisse(reste.k); moi.T.anime(0, 'f_pousse' + reste.v, min(reste.c, (N - 1.01) / IPS), court ? 'f_course' : moi.clip, court ? phase : tempsDe(moi.clip, moi.deb, t), w); }
    lampe += ((S ? 1 : 0) - lampe) * min(1, dt * 8); if (lampe > .01) eclaire(lampe, !!S);
  }
  let reste = null; return { pousse, avance, corps, enCours: () => !!S, oublie() { if (S) S.fin(false); S = R.fuite = reste = null; vol.length = 0; course = 0; } };
}
