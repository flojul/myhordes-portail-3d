// L'état d'une exploration, sans aucun affichage. Il répond exactement comme le jeu (RuinExplorationController :
// `status` et `tileset`) et refuse ce que le jeu refuse.
// Démo seulement : dans une vraie partie, ruine-reelle.js donne à ruine.js un objet qui a les mêmes méthodes, rempli
// avec ce que la page affiche.
import { alea } from './monde.js';
export const E = 1,
  N = 2,
  S = 4,
  O = 8; // bits des couloirs, comme RuinZone::CORRIDOR_*
export const VERS = { [E]: [1, 0], [N]: [0, 1], [S]: [0, -1], [O]: [-1, 0] }; // dx, dy de la requête du jeu : dy = 1 va au nord
const LARGE = 13,
  HAUT = 13,
  DECALE = 7,
  LOIN_PIECE = 5,
  LOIN_SERRURE = 10,
  ECART = 4,
  PIECES = 10,
  ZOMBIES = 10,
  REMPLI = 7; // réglages d'une ville ordinaire (TownSetting::ERuin*)
export const SERRURES = [
  ['classicKey', 'prints_#02', 'noodle_prints_#02'],
  ['bumpKey', 'prints_#01', 'noodle_prints_#01'],
  ['magneticKey', 'prints_#00', 'noodle_prints_#00'],
];
// Le jeu ne nomme pas les pièces : ces noms servent à choisir un décor. [genre, nom]
const NOMS = {
  hospital: [
    ['chambre', 'Chambre 12'],
    ['bloc', 'Bloc opératoire'],
    ['bureau', 'Bureau du médecin'],
    ['reserve', 'Réserve'],
    ['chambre', 'Salle de soins'],
    ['vestiaire', 'Vestiaire'],
    ['attente', 'Salle d’attente'],
    ['morgue', 'Morgue'],
    ['chambre', 'Chambre 7'],
    ['bain', 'Salle d’eau'],
  ],
  hotel: [
    ['suite', 'Chambre 7'],
    ['cuisine', 'Cuisine'],
    ['reserve', 'Bagagerie'],
    ['suite', 'Suite nuptiale'],
    ['bain', 'Salle de bains'],
    ['bureau', 'Réception'],
    ['lingerie', 'Lingerie'],
    ['suite', 'Chambre 13'],
    ['salon', 'Salon'],
    ['suite', 'Chambre 4'],
  ],
  bunker: [
    ['dortoir', 'Dortoir'],
    ['armurerie', 'Armurerie'],
    ['radio', 'Salle radio'],
    ['reserve', 'Réserve'],
    ['tir', 'Poste de tir'],
    ['machine', 'Salle des machines'],
    ['dortoir', 'Chambrée'],
    ['bain', 'Latrines'],
    ['bureau', 'Poste de commandement'],
    ['cuisine', 'Cantine'],
  ],
};
const cle = (x, y, z) => x + ',' + y + ',' + z,
  entre = (r, a, b) => a + Math.floor(r() * (b - a + 1)),
  tire = (r, L) => L[Math.floor(r() * L.length)];

/* ---------- Le labyrinthe, d'après Service/Maps/MazeMaker.php ---------- */
function couloirs(r, Z, z, [ox, oy]) {
  const est = (x, y) => Z.has(cle(x, y, z)),
    pris = new Set([cle(ox, oy, z)]),
    lit = (x, y) => pris.has(cle(x, y, z)),
    D = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
  let t = [ox, oy],
    pile = [t],
    dT = 0;
  while (pile.length) {
    if (--dT < 0) {
      const i = 1 + entre(r, 0, 2);
      D.unshift(...D.splice(i, 1));
      dT = 3 + entre(r, 0, 1);
    }
    let suit = null;
    for (const [dx, dy] of D) {
      const x = t[0] + dx,
        y = t[1] + dy;
      if (!est(x, y) || lit(x, y)) continue;
      let murs = 0,
        mx = 0,
        my = 0;
      for (const [a, b] of D)
        if (!lit(x + a, y + b)) {
          murs++;
          mx += a * a;
          my += b * b;
        }
      if (murs < 3) {
        if (r() < 0.2 && murs === 2 && (!mx || !my)) pris.add(cle(x, y, z));
        continue;
      }
      suit = [x, y];
      break;
    }
    if (!suit) {
      t = pile.pop();
      dT = 0;
    } else {
      pris.add(cle(...suit, z));
      pile.push(suit);
      t = suit;
    }
  }
  for (const c of Z.values())
    if (c.z === z && lit(c.x, c.y))
      c.o =
        (lit(c.x + 1, c.y) ? E : 0) |
        (lit(c.x - 1, c.y) ? O : 0) |
        (lit(c.x, c.y + 1) ? S : 0) |
        (lit(c.x, c.y - 1) ? N : 0);
}
function distances(Z, z, champ, sources) {
  const F = [...sources];
  while (F.length) {
    const c = F.shift();
    for (const [b, dx, dy] of [
      [E, 1, 0],
      [O, -1, 0],
      [S, 0, 1],
      [N, 0, -1],
    ])
      if (c.o & b) {
        const v = Z.get(cle(c.x + dx, c.y + dy, z));
        if (v[champ] > c[champ] + 1) {
          v[champ] = c[champ] + 1;
          F.push(v);
        }
      }
  }
}
function portes(r, Z, z, origine, base, sens, dernier, noms) {
  // sens : +1 si les étages montent, -1 s'ils descendent
  const C = [...Z.values()].filter((c) => c.z === z && c.o),
    loin = LOIN_PIECE + base,
    libres = () => C.filter((c) => c.x * c.y !== 0 && c.d > loin && c.dp >= ECART),
    met = (c, p) => {
      const L = [];
      if (c.o & E) L.push(3, 8);
      else L.push(5);
      if (c.o & O) L.push(1, 6);
      else L.push(4);
      if (!(c.o & N)) L.push(2);
      if (!(c.o & S)) L.push(7);
      c.dp = 0;
      c.porte = { t: tire(r, L), l: 0, o: true, ...p };
      distances(Z, z, 'dp', [c]);
    };
  let suite = null;
  if (origine) met(origine, { l: -sens }); // au pied de l'escalier par lequel on arrive
  if (!dernier) {
    const L = libres(),
      F = L.filter((c) => c.d > LOIN_SERRURE);
    suite = tire(r, F.length ? F : L);
    if (suite) met(suite, { l: sens });
  }
  for (let i = 0, pres = 2; i < PIECES; i++) {
    const L = libres();
    if (!L.length) break;
    const max = Math.max(...L.map((c) => c.d));
    let Q = [];
    for (let e = 0; e < 20 && !Q.length; e++) {
      const but =
        !z && pres > 0
          ? entre(r, LOIN_PIECE, LOIN_SERRURE)
          : i === PIECES - 1
            ? entre(r, Math.max(loin, max - 2), max)
            : entre(r, loin, max);
      Q = L.filter((c) => c.d === but);
    }
    const c = tire(r, Q.length ? Q : L),
      f = c.d > LOIN_SERRURE;
    if (!f) pres--;
    const [genre, nom] = noms[i % noms.length];
    met(c, { o: !f, serrure: f ? entre(r, 0, 2) : -1, genre, nom });
  }
  for (const c of C) {
    let non = 0;
    if (!(c.o & E)) non |= (1 << 6) | (1 << 8) | (1 << 12);
    if (!(c.o & O)) non |= (1 << 3) | (1 << 7) | (1 << 9);
    if (!(c.o & N)) non |= 7;
    if (!(c.o & S)) non |= 7 << 13;
    if (!c.x && !c.y) non |= 3 << 4;
    non |= { 1: 1 << 3, 3: 1 << 6, 6: 1 << 9, 8: 1 << 12 }[c.porte?.t] || 0;
    c.deco = (c.deco & ~non) >>> 0;
  }
  return suite;
}
// qui : { collec, tech, tamer, guide } ; objets : ce que l'explorateur a sur lui
export function creeRuine({ graine, lieu, qui = {}, etages = 2, maintenant = () => performance.now() }) {
  const r = alea(graine),
    Z = new Map(),
    sens = lieu === 'bunker' ? -1 : 1;
  let n = 0;
  const cree = (x, y, z) =>
    Z.set(cle(x, y, z), {
      id: ++n,
      x,
      y,
      z,
      o: 0,
      d: 9999,
      dp: 9999,
      porte: null,
      zombies: 0,
      morts: 0,
      deco: Math.floor(r() * 4294967296) >>> 0,
      sol: [],
      fouilles: 0,
    });
  cree(0, 0, 0);
  for (let e = 0; e < etages; e++)
    for (let y = 1; y <= HAUT; y++) for (let x = -DECALE; x < LARGE - DECALE; x++) cree(x, y, e * sens);
  let origine = null,
    base = 0;
  for (let e = 0; e < etages; e++) {
    const z = e * sens,
      c = origine ? Z.get(cle(origine.x, origine.y, z)) : Z.get('0,0,0');
    couloirs(r, Z, z, [c.x, c.y]);
    c.d = base;
    distances(Z, z, 'd', [c]);
    const noms = [...NOMS[lieu]].sort(() => r() - 0.5),
      s = portes(r, Z, z, origine && c, base, sens, e === etages - 1, noms);
    if (!s) break;
    origine = s;
    base += s.d + 1;
  }
  {
    const L = [...Z.values()].filter((c) => c.o && (c.x || c.y)).sort(() => r() - 0.5);
    for (let q = ZOMBIES * etages; q > 0 && L.length;) {
      const c = L.pop(),
        k = entre(r, 1, Math.min(q, 4));
      c.zombies += k;
      q -= k;
    }
  }
  /* Trente secondes de répit à l'entrée, perdues dès le premier pas ; puis cinq minutes (sept et demie pour un Fouineur) */
  const debut = maintenant(),
    max = qui.collec ? 450 : 300;
  let fin = debut + (max + 30) * 1000,
    repit = true,
    x = 0,
    y = 0,
    z = 0,
    dansPiece = false,
    fuit = false,
    fini = false;
  const vus = new Set();
  const ici = () => Z.get(cle(x, y, z)),
    s = () => (maintenant() - debut) / 1000,
    grace = () => (repit && s() < 30 ? 30 - s() : 0),
    perd = (a, b) => {
      const k = a + Math.random() * (b - a);
      fin -= k * 1000;
      return k;
    };
  function sortie() {
    if (!qui.tamer) return null;
    const b = !z ? Z.get('0,0,0') : [...Z.values()].find((c) => c.z === z && c.porte && c.porte.l === -Math.sign(z));
    if (!b) return null;
    const dx = b.x - x,
      dy = b.y - y;
    if (!dx && !dy) return null;
    let a = Math.round(Math.acos(dy / Math.hypot(dx, dy)) * 57.2957795);
    if (dx > 0) a = 360 - a;
    return a;
  }
  const R = {
    lieu,
    max,
    serrure: () => {
      const p = ici().porte;
      return p && !p.o ? SERRURES[p.serrure] : null;
    },
    zone() {
      const c = ici(),
        g = grace(),
        couloir = { e: !!(c.o & E), w: !!(c.o & O), n: !!(c.o & N), s: !!(c.o & S) };
      return {
        status: {
          rid: String(c.id),
          timeout: Math.max(0, (fin - maintenant()) / 1000 - g),
          paused: g > 0,
          grace: g,
          exit: sortie(),
          shifted: dansPiece,
          activity: qui.guide ? 0.1 + (0.9 * (4 - Math.min(4, c.dp))) / 4 : 1,
          floor: c.id,
          zombies: { active: c.zombies, killed: c.morts },
          move: (c.zombies > 0 && !fuit) || dansPiece ? null : couloir,
          corridors: couloir,
          escaping: fuit,
          scavenged: vus.has(c),
          entry: !c.x && !c.y && !c.z,
        },
        tileset: {
          tile: !c.x && !c.y && !c.z ? -1 : c.o,
          door: c.porte && { t: c.porte.t, l: c.porte.l, o: c.porte.o, genre: c.porte.genre, nom: c.porte.nom },
          deco: c.deco,
        },
        sol: c.sol,
      };
    },
    bouge(dx, dy, dz = 0, piece = 0) {
      // la requête PATCH du jeu ; faux si le jeu la refuserait
      const c = ici(),
        p = c.porte;
      if (
        fini ||
        (c.zombies > 0 && !fuit && piece !== -1) ||
        Math.abs(dx) + Math.abs(dy) + Math.abs(dz) + Math.abs(piece) !== 1 ||
        (dansPiece && piece !== -1) ||
        (!dansPiece && piece === -1)
      )
        return false;
      if (
        (dx === 1 && !(c.o & E)) ||
        (dx === -1 && !(c.o & O)) ||
        (dy === 1 && !(c.o & N)) ||
        (dy === -1 && !(c.o & S)) ||
        (dz && p?.l !== dz) ||
        (piece && (!p || !p.o || p.l))
      )
        return false;
      if (!Z.get(cle(x + dx, y - dy, z + dz))?.o) return false;
      if (repit) {
        fin -= grace() * 1000;
        repit = false;
      }
      x += dx;
      y -= dy;
      z += dz;
      dansPiece = piece === 1;
      if (dx || dy || dz || piece === -1) fuit = false;
      if (dz) perd(15, 24);
      return true;
    },
    fuir() {
      if (fuit || ici().zombies <= 0) return false;
      fuit = true;
      perd(15, 24);
      return true;
    },
    attaque(tue) {
      const c = ici();
      if (tue && c.zombies > 0) {
        c.zombies--;
        c.morts++;
      }
      if (!c.zombies) fuit = false;
    },
    // tirage : ce qu'on trouverait ; rend l'objet, null s'il n'y a rien, faux si c'est refusé
    fouille(tirage) {
      const c = ici();
      if (!dansPiece || vus.has(c)) return false;
      vus.add(c);
      const k = c.fouilles + 1,
        chance = (qui.collec ? 1.2 : 1) / (1 + k / Math.max(1, REMPLI - k / 3));
      if (Math.random() > chance) return null;
      c.fouilles++;
      return tirage();
    },
    empreinte(nouilles) {
      const c = ici(),
        p = c.porte;
      if (!p || p.o || dansPiece || vus.has(c) || (!nouilles && !qui.tech)) return false;
      vus.add(c);
      return SERRURES[p.serrure][nouilles ? 2 : 1];
    },
    ouvre() {
      const c = ici(),
        p = c.porte;
      if (!p || p.o || dansPiece) return false;
      p.o = true;
      vus.delete(c);
      return true;
    },
    sort() {
      if (x || y || z || fini) return false;
      fini = true;
      return true;
    },
    air: () => fin - maintenant() > 0,
    arrete() {
      fini = true;
    },
    essai: {
      Z,
      place(X, Y, W = 0, piece = false) {
        x = X;
        y = Y;
        z = W;
        dansPiece = piece;
        fuit = false;
      },
      air(sec) {
        fin = maintenant() + sec * 1000;
        repit = false;
      },
      ici,
    },
  };
  return R;
}
