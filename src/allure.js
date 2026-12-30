// L'apparence de chacun : un corps, des couleurs, une coiffure, un ou deux accessoires. Tout se calcule depuis la
// clé du citoyen (son numéro dans le jeu) et rien d'autre :
// ni son rang, ni les autres, ni son métier, ni le jour. Un voisin qui arrive, meurt ou disparaît ne change donc
// personne. Fichier sans three ni page : l'essai le lance tel quel.
export const melange = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
};
const part = (s) => melange(s) / 4294967296,
  bat = (n, s) => {
    const L = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(part(`${s}/${i}`) * (i + 1));
      [L[i], L[j]] = [L[j], L[i]];
    }
    return L;
  },
  mod = (a, b) => ((a % b) + b) % b;

// Couleurs passées, salies par le sable. null : celles du vêtement d'origine. L'ordre compte : deux porteurs du
// même corps prennent des couleurs éloignées dans la liste (pas de 5 et de 3).
// Ces listes sont figées : en changer une rhabillerait les parties en cours.
export const HAUTS = [
  null,
  '#7a3a2c',
  '#56613c',
  '#8d8878',
  '#3d5263',
  '#a9793a',
  '#4a3b33',
  '#b3a582',
  '#3f6058',
  '#5f4a55',
  '#3a3a3c',
  '#8a573c',
  '#6a7f8c',
];
export const BAS = [null, '#6f6246', '#2f3a4a', '#4c3a2c', '#5b5b55', '#4a5236', '#86765a', '#2f2d2b'];
export const TOILES = ['#7d2f26', '#8a7a55', '#3d5560', '#5a6038', '#4b4540', '#a56f33', '#6b5367', '#2f3f3a']; // foulard, bonnet, casquette, bandana
const CHEVEUX = {
  naturels: [null],
  clairs: [null, '#4a3524', '#8c6b42', '#1f1815', '#6d3f22', '#8d867b', '#33251b'],
  sombres: [null, '#1f1815', '#3a2a20', '#4a2c1c', '#57514c'],
  bruns: [null, '#1b1614', '#3a2a20', '#77716a', '#2a201b'],
};
// Ce que chaque corps supporte : t, un couvre-chef ; f, un foulard ; l, des lunettes. Les autres en ont déjà un, ou
// des cheveux qui passeraient au travers. Cheveux : « bruns » pour une peau foncée, « sombres » s'éclairciraient
// mal, « naturels » restent tels quels.
const PORTE = {
  Male_Adult_04: 'f l bruns',
  Male_Adult_05: 't f l sombres',
  Male_Adult_07: 't f l sombres',
  Male_Adult_11: 't f l',
  Male_Adult_18: 't f l bruns',
  Male_Adult_20: 't f l sombres',
  Delivery_Male_01: 'f l',
  Wood_Male_01: 'f l',
  Male_Adult_02: 't f l sombres',
  Male_Adult_03: 't f l',
  Male_Adult_06: 't f l sombres',
  Male_Adult_09: 't f l bruns',
  Male_Adult_12: 't f l bruns',
  Male_Adult_13: 't f l',
  Male_Adult_17: 'l',
  Gardener_Male_01: 't f l sombres',
  Female_Adult_01: 't f l',
  Female_Adult_04: 't f l',
  Female_Adult_05: 't f l bruns',
  Female_Adult_07: 't f l sombres',
  Female_Adult_08: 't f l sombres',
  Female_Adult_12: 't f l sombres',
  Female_Adult_13: 't f l naturels',
  Sports_Female_02: 't f l bruns',
  Female_Adult_03: 't f l bruns',
  Female_Adult_09: 't f l sombres',
  Female_Adult_11: 't f l bruns',
  Female_Adult_14: 't f l sombres',
  Female_Adult_17: 't f l',
  Business_Female_02: 't f naturels',
  Business_Female_01: 't f l bruns',
  Female_Party_02: 'f l bruns',
};

/* cle : numéro du citoyen ; sexe : m ou f ; cat : { m: [[corps, lot]…], f: […] } dans l'ordre du fichier ; lot : le dernier lot de corps connu de cette ville.
   Le tour (cle / nombre de corps) avance les couleurs : deux citoyens de même corps ont toujours un haut différent, ou à défaut un autre bas. */
export function allure(cle, sexe, cat, lot = 1e9) {
  const L = { m: cat.m.filter((c) => c[1] <= lot), f: cat.f.filter((c) => c[1] <= lot) },
    N = Math.max(L.m.length, L.f.length),
    r = mod(cle, N),
    tour = Math.floor(cle / N),
    B = L[sexe],
    corps = B[bat(N, 'corps' + sexe + N)[r] % B.length][0],
    P = (PORTE[corps] || '').split(' '),
    g = (k) => part(`${k}/${cle}`),
    un = (T, k) => T[Math.floor(g(k) * T.length)];
  const haut = HAUTS[mod(bat(HAUTS.length, 'h' + ((r / HAUTS.length) | 0))[r % HAUTS.length] + tour * 5, HAUTS.length)],
    bas =
      BAS[
        mod(
          bat(BAS.length, 'b' + ((r / BAS.length) | 0))[r % BAS.length] +
            tour * 3 +
            2 * Math.floor(tour / HAUTS.length),
          BAS.length,
        )
      ];
  // Tiré pour chacun sans regarder le corps, puis retiré s'il ne le supporte pas : un sexe appris plus tard garde
  // donc couleurs et accessoires
  const t = g('tete'),
    acc = [
      t < 0.15 ? 'bonnet' : t < 0.31 ? 'casquette' : t < 0.43 ? 'bandana' : '',
      g('cou') < 0.3 ? 'foulard' : '',
      g('yeux') < 0.12 ? 'lunettes' : g('yeux') < 0.2 ? 'soleil' : '',
    ].filter((a, i) => a && P.includes('tfl'[i]));
  return {
    corps,
    haut,
    bas,
    cheveux: un(CHEVEUX[['bruns', 'sombres', 'naturels'].find((k) => P.includes(k)) || 'clairs'], 'cheveux'),
    toile: un(TOILES, 'toile'),
    acc: acc.join('+'),
    taille: 0.955 + 0.09 * g('taille'),
    large: 0.965 + 0.075 * g('large'),
    graine: g('graine'),
    phase: g('phase') * 32,
    pas: g('pas') * 3,
    marche: Math.floor(g('marche') * 3),
  };
}
/* Un lot de corps ajouté par une mise à jour ne sert qu'aux villes découvertes ensuite. memoire : { numéro de citoyen : lot }, tenue par le navigateur ; rien d'autre n'y entre. */
export function lotsDe(cles, dernier, memoire) {
  const vus = cles.map((k) => memoire[k]).filter((v) => v != null),
    lot = vus.length ? Math.max(...vus) : dernier,
    M = {},
    L = new Map();
  for (const k of Object.keys(memoire)
    .filter((k) => !cles.includes(+k))
    .slice(-160))
    M[k] = memoire[k];
  for (const k of cles) {
    M[k] = memoire[k] ?? lot;
    L.set(k, M[k]);
  }
  return { lots: L, memoire: M };
}
const CASIER = 'portail3d.allures';
export function lotsRetenus(cles, dernier) {
  let m = {};
  try {
    m = JSON.parse(localStorage.getItem(CASIER)) || {};
  } catch {
    /* illisible : on repart du lot courant */
  }
  const q = lotsDe(cles, dernier, m);
  try {
    localStorage.setItem(CASIER, JSON.stringify(q.memoire));
  } catch {
    /* sans mémoire : même calcul au prochain chargement */
  }
  return q.lots;
}
