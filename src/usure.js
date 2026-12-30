// La ville qui s'use : jour après jour, le rempart se couvre de griffures et de rustines, on étaye, on étend son
// linge, on jardine dans des bidons, les détritus s'entassent et les tombes fleurissent.
import { alea } from './monde.js';
import { R, distRuelle, PLACE, sol, pieces, serie, fusionne, oublie, norme } from './base.js';
let lieux = null,
  series = [],
  cle = '';
const PAN = [2.02, 0.24],
  DEDANS = -0.3; // un pan fait 6 m : deux emplacements, face extérieure et face intérieure
// « f(x, z) > d ? » pour une distance f : d'un point à l'autre elle ne change jamais plus vite que le pas. Connue
// au centre d'une case, elle tranche presque toujours ; sinon on calcule pour de bon
function plusLoin(f) {
  const grille = (N, p, apres) => {
    const G = new Float64Array(N * N).fill(NaN),
      DEMI = p * 0.7072,
      m = N / 2;
    return (x, z, d) => {
      const i = Math.floor(x / p) + m,
        j = Math.floor(z / p) + m;
      if (i < 0 || j < 0 || i >= N || j >= N) return f(x, z) > d;
      const k = j * N + i;
      let g = G[k];
      if (g !== g) g = G[k] = f((i - m + 0.5) * p, (j - m + 0.5) * p);
      return g - DEMI > d || (g + DEMI > d && apres(x, z, d));
    };
  };
  return grille(
    220,
    0.5,
    grille(880, 0.125, (x, z, d) => f(x, z) > d),
  ); // là où la première hésite, une seconde quatre fois plus fine
}
// Chaque chose a son jour d'arrivée et sa place, tirés une fois pour toutes : rien ne bouge d'un jour à l'autre,
// tout s'ajoute
function cherche(murs, citoyens, libre) {
  const r = alea(9131),
    L = [];
  const met = (n, j, p, de) => L.push({ n, j, p, de });
  murs.forEach(([x, y, z, ry, e = 1], i) => {
    const s = Math.sin(ry),
      c = Math.cos(ry),
      local = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    for (const k of [-1, 1]) {
      const u = k * 1.45 + (r() - 0.5) * 0.5,
        j = 3 + r() * 24,
        h = (r() - 0.5) * 0.9,
        t = Math.floor(r() * 3) + 1,
        [a, b] = local(u, PAN[1]);
      if (r() < 0.8) met('p_us_griffes', Math.max(2, j - 1 - r() * 5), [a, y + 0.15 + h * 0.5, b, ry, e]);
      if (r() < 0.7) {
        const [a2, b2] = local(u + (r() - 0.5) * 0.5, PAN[1] + 0.015);
        met('p_us_pieces' + t, j, [a2, y + 0.1 + h, b2, ry + (r() - 0.5) * 0.02, e]);
      }
    }
    if (r() < 0.34) {
      const [a, b] = local((r() - 0.5) * 2.4, DEDANS);
      met('p_us_etai', 6 + r() * 16, [a, sol(a, b), b, ry + Math.PI, 1]);
    }
  });
  const pris = [],
    loinRue = plusLoin(distRuelle),
    loinTout = plusLoin(libre),
    bon = (x, z, d) => {
      const q = norme(x, z);
      return (
        q < R - 3.2 - d &&
        q > PLACE + 1 &&
        !(z > 30 && Math.abs(x) < 3.6) &&
        !(z > 36.5 && Math.abs(x) < 11) &&
        pris.every((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 > (p[2] + d) ** 2) &&
        loinRue(x, z, d * 0.5) &&
        loinTout(x, z, d)
      );
    }; // du moins cher au plus cher
  // une place près de chez soi : le long d'un segment de demi-longueur l
  const pres = (c, l, d, loin) => {
    for (let k = 0; k < 1500; k++) {
      const a = r() * 6.283,
        q = 3.6 + r() * loin,
        x = c.x + Math.sin(a) * q,
        z = c.z + Math.cos(a) * q,
        ry = c.ry + (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * (k < 200 ? 0.3 : 1.5),
        ux = Math.cos(ry),
        uz = -Math.sin(ry);
      if ([-1, -0.5, 0, 0.5, 1].every((t) => bon(x + ux * l * t, z + uz * l * t, d))) {
        for (const t of [-1, 0, 1]) pris.push([x + ux * l * t, z + uz * l * t, Math.max(0.4, l / 2)]);
        return [x, sol(x, z), z, ry, 1];
      }
    }
    return null;
  };
  let nl = 0,
    nb = 0;
  citoyens.forEach((c) => {
    let p;
    if (nl < 11 && (p = pres(c, 2, 0.3, 10))) met('p_us_linge' + (1 + (nl++ % 2)), 1 + r() * 9, p, c);
  });
  citoyens.forEach((c) => {
    let p;
    if (nb < 16 && (p = pres(c, 0.95, 0.4, 12)) && nb++ < 16)
      ((p[4] = 0.86), met('p_us_bac' + (1 + Math.floor(r() * 2)), 3 + r() * 14, p, c));
  });
  citoyens.forEach((c) => {
    const p = pres(c, 0.3, 0.42, 12);
    if (p) {
      p[4] = 0.7 + r() * 0.25;
      met('p_us_ordure' + (r() < 0.45 ? 1 : 2), 2 + r() * 20, p);
    }
  });
  return L;
}
export const usures = () => lieux || [];
export function use({ jour, murs, citoyens, libre }) {
  if (!pieces.p_us_etai || !murs.length) return;
  lieux ||= cherche(murs, citoyens, libre);
  const tombes = citoyens.filter((c) => !c.vivant && c.tombe),
    k = [jour, citoyens.map((c) => +!!c.vivant).join(''), tombes.length].join();
  if (k === cle) return;
  cle = k;
  series.forEach(oublie);
  const L = {},
    met = (n, p) => (L[n] ||= []).push(p);
  for (const { n, j, p, de } of lieux) if (j <= jour && (!de || de.vivant)) met(n, p);
  tombes.forEach((c, i) => {
    const [x, y, z, ry = 0] = c.tombe;
    if (i % 5 !== 3) met('p_us_fleurs', [x + 0.3, y + 0.02, z + 0.5, ry + i, 1.25]);
  });
  series = fusionne(Object.entries(L).map(([n, p]) => serie(n, p, { ombre: !/griffes|fleurs/.test(n) })));
}
