// L'exploration d'un bâtiment dans une vraie partie. Le joueur joue avec les vrais boutons et les vraies flèches du
// jeu ; ce fichier lit ce que la page affiche
// (extension/exploration.js) et fait suivre la scène 3D, après coup. Il n'envoie rien au jeu. À la moindre lecture
// douteuse, il rend la main à la page du jeu.
import * as interieur from './ruine.js';
import { REEL, signale } from './partie.js';
import { alea } from './monde.js';
import { hache } from './jeu.js';
import { E, N, S, O } from './ruine-etat.js';
import { LIEUX } from './ruine-decors.js';
import { forme, porte, decors, decorsPremier, pretes } from './ruine-lit.js';
// Le jeu fait glisser son image pendant une seconde. POSE : dès ce moment (ms depuis le changement de case), elle
// est à un point près de sa place, on lit la forme et la porte.
// POSEE : elle ne bouge plus, seconde lecture et décors.
// NET : une vraie image du jeu ressemble à sa tuile à .80 au moins, une image brouillée vers .30
const BIT = { n: N, e: E, s: S, o: O },
  INV = { [N]: S, [S]: N, [E]: O, [O]: E },
  POSE = 945,
  POSEE = 1035,
  PATIENCE = 7000,
  NET = 0.65,
  bitsDe = (c) => ({ n: !!(c & N), e: !!(c & E), s: !!(c & S), w: !!(c & O) });
let H = null,
  P = null,
  but = null,
  vu = null,
  L = [],
  va = false,
  douteux = 0,
  calme = false; // but : ce que le jeu affiche ; vu : ce que la scène montre

/* ---------- De l'image et des boutons à un tronçon ---------- */
// Les zombies : la page écrit combien bloquent le chemin, pas où ils sont. Leur place est donc tirée au sort, dans
// le couloir, et reste la même tant que le bâtiment est exploré. Rien d'écrit : aucun zombie dessiné, sauf ceux
// qu'on vient d'abattre ou de fuir ici même.
const couloirs = new Map(); // tronçon -> { zs, fui }
const PLACES = [
  [15, 0.375, 0.425, 0.375, 0.625],
  [15, 0.575, 0.625, 0.375, 0.625],
  [15, 0.375, 0.625, 0.375, 0.425],
  [15, 0.375, 0.625, 0.575, 0.625],
  [O, 0.175, 0.375, 0.375, 0.625],
  [E, 0.625, 0.825, 0.375, 0.625],
  [N, 0.375, 0.625, 0.175, 0.375],
  [S, 0.375, 0.625, 0.625, 0.825],
]; // [couloir ouvert, x de, à, y de, à]
function auSort(id, rang, c) {
  const r = alea(hache(id + '/' + rang)),
    L = PLACES.filter(([d]) => d === 15 || c & d),
    [, x0, x1, y0, y1] = L[(r() * L.length) | 0];
  return { x: x0 + r() * (x1 - x0), y: y0 + r() * (y1 - y0), d: false };
}
function zombies(m, q, c) {
  const su = couloirs.get(m.ici) || { zs: [], fui: false },
    zs = su.zs.map((z) => ({ ...z })),
    vifs = zs.filter((z) => !z.d);
  if (m.piece) return su;
  if (m.cerne) {
    while (vifs.length > m.zombies) vifs.pop().d = true;
    for (let k = vifs.length; k < m.zombies; k++) zs.push(auSort(m.ici, zs.length, c));
    return { zs, fui: false };
  }
  if (!vifs.length) return { zs, fui: false };
  const ici = q.zone || q.de?.id === m.ici;
  if (ici && (su.fui || m.fuite != null)) return { zs, fui: true };
  return { zs: ici ? zs.map((z) => ({ ...z, d: true })) : zs.filter((z) => z.d), fui: false };
}
const zone = (m, tile, door, zs, deco = 0) => {
  const active = m.piece ? 0 : zs.filter((z) => !z.d).length,
    c = tile < 0 ? S : tile;
  return {
    status: {
      rid: 'r' + m.ici,
      timeout: 300,
      paused: false,
      exit: null,
      shifted: m.piece,
      activity: 1,
      zombies: { active, killed: zs.length - active },
      move: null,
      corridors: bitsDe(c),
      escaping: active > 0 && !m.cerne,
      entry: m.entree,
    },
    tileset: { tile, door, deco },
    zs,
    sol: [],
  };
};
const PIECE = { hospital: 'chambre', hotel: 'suite', bunker: 'dortoir' }; // le jeu montre la même pièce derrière toutes les portes d'un bâtiment
// Une image rend un tronçon, ou null si quelque chose ne concorde pas
let non = '';
const illisible = (t) => {
  non = t;
  return null;
};
export function lis(m, q) {
  if (!(m.lieu in LIEUX) || !m.ici || !m.px) return illisible('page incomplète');
  const connu = q.de?.id === m.ici && !q.de.zone.sansForme ? q.de.zone : null,
    pose = (tuile, porte, deco) => {
      const { zs, fui } = zombies(m, q, tuile < 0 ? S : tuile);
      return Object.assign(zone(m, tuile, porte, zs, deco), { fui });
    };
  if (m.piece)
    return Object.assign(
      pose(
        connu?.tileset.tile ?? S,
        { t: 7, l: 0, o: true, ...connu?.tileset.door, genre: PIECE[m.lieu] },
        connu?.tileset.deco,
      ),
      { sansForme: !connu },
    );
  if (connu) {
    const d = connu.tileset.door;
    return pose(connu.tileset.tile, d && { ...d, o: m.cerne ? d.o : !m.serrure }, connu.tileset.deco);
  }
  const f = forme(m.px, m.lieu);
  if (!(f?.sur >= NET)) return illisible(`image brouillée (${f?.sur.toFixed(2)})`);
  const a = [m.fl.n, m.fl.e, m.fl.s, m.fl.o],
    bas = 12,
    haut = 45;
  let c = 0;
  if (a.some((v) => v > bas && v < haut)) return illisible('flèches ' + a.map(Math.round));
  a.forEach((v, i) => {
    if (v >= haut) c |= [N, E, S, O][i];
  }); // une flèche à moitié visible bouge encore
  if (c ? m.cerne || (c !== f.tuile && f.ecart > 0.03) : !m.cerne || f.ecart < 0.008)
    return illisible(`forme ${f.tuile} (${f.sur.toFixed(2)}, ${f.ecart.toFixed(3)}), flèches ${c}`);
  c ||= f.tuile;
  if ((m.entree && c !== S) || (q.d && !(c & INV[q.d]))) return illisible(`couloir ${c} impossible`);
  let d = null;
  if (m.porte) {
    const p = porte(m.px, m.lieu, c, m.serrure ? [0] : m.cerne ? [0, 1, 2, 3] : [1, 2, 3]);
    if (!p || p.sur < 0.45 || p.ecart < 0.03)
      return illisible(`porte ${p?.t} (${p?.sur.toFixed(2)}, ${p?.ecart.toFixed(2)})`);
    d = { t: p.t, l: [0, 0, 1, -1][p.etat], o: p.etat > 0, genre: PIECE[m.lieu] };
  }
  return pose(m.entree ? -1 : c, d);
}
const pareil = (a, b) =>
  a && b && JSON.stringify([a.tileset, a.zs, a.status]) === JSON.stringify([b.tileset, b.zs, b.status]);

/* ---------- Suivre ---------- */
function accepte(q, z) {
  if (!q.piece) couloirs.set(q.id, { zs: z.zs, fui: z.fui });
  q.zone = z;
  q.ok(z);
}
function recu(m) {
  if (!P)
    P = {
      reel: true,
      lieu: m.lieu,
      nom: m.nom,
      cadre: m.cadre,
      R: {},
      sig: () => (but?.zone && vu?.sig === but.sig && !L.length ? but.sig : ''),
      porte: (r) => signale({ quoi: 'explore', porte: r }),
    }; // sig, porte : pour ruine-portes.js, qui dit où poser le vrai bouton de la porte
  P.bouton = m.bouton ? { ...m.bouton, sig: m.ici + m.piece } : null;
  P.cadre = m.cadre || P.cadre;
  if (m.erreur) {
    non = m.erreur;
    return doute();
  }
  if (!m.ici) return but && !but.zone && attend();
  const sig = m.ici + m.piece;
  if (but?.sig !== sig) {
    // le joueur vient de changer de case, de pièce ou d'étage
    const de = but,
      q = {
        sig,
        id: m.ici,
        piece: m.piece,
        t: performance.now(),
        de: de?.zone ? { id: de.id, zone: de.zone } : null,
        premier: !de,
        saute: !!de && !de.zone,
        rate: 0,
      };
    q.lue = new Promise((f) => {
      q.ok = f;
    });
    de?.ok(null);
    calme = false;
    douteux = 0;
    const g = m.geste?.il < 9000 ? BIT[m.geste.d] : 0,
      meme = de?.id === m.ici,
      l = de?.zone?.tileset.door?.l;
    q.d = !meme && !de?.piece && g && de?.zone && (de.zone.tileset.tile < 0 ? S : de.zone.tileset.tile) & g ? g : 0;
    q.genre = meme ? (m.piece ? 'piece' : 'dehors') : q.d ? 'pas' : l ? 'etage' : 'fondu';
    q.l = l;
    but = q;
    L.push(q);
    suis();
  }
  const q = but;
  if (!m.px) return q.zone || attend();
  if (!q.zone) {
    if (!pretes(m.lieu) || (!q.premier && m.depuis < POSE)) return;
    const z = lis(m, q);
    if (!z) {
      q.lu = null;
      return attend();
    }
    if (pareil(q.lu, z)) {
      if (!q.premier && m.depuis < POSEE) return;
      const { tile, door } = z.tileset;
      if (!m.piece && !(q.de?.id === m.ici && !q.de.zone.sansForme))
        z.tileset.deco = (q.premier ? decorsPremier : decors)(
          m.px,
          m.lieu,
          tile < 0 ? S : tile,
          tile < 0,
          door?.t || 0,
        );
      accepte(q, z);
      q.t = performance.now();
      return reste();
    }
    q.lu = z;
    return;
  }
  // Sur place : un zombie tué, une serrure ouverte. Et de temps en temps, vérifier que la scène ressemble toujours
  // à l'image du jeu.
  const z = lis(m, { ...q, de: { id: q.id, zone: q.zone } });
  if (!z) return doute();
  if (!m.piece && !m.cerne && !q.zone.sansForme) {
    const f = forme(m.px, m.lieu),
      c = m.entree ? S : z.tileset.tile;
    if (f.sur < NET || (f.tuile !== c && f.ecart > 0.04)) {
      non = f.sur < NET ? `image brouillée (${f.sur.toFixed(2)})` : `forme ${f.tuile} au lieu de ${c}`;
      return doute();
    }
  }
  // Plus rien d'écrit : après un zombie abattu, la page le dit un court instant alors qu'il en reste. On ne la croit
  // que si cela dure.
  douteux = 0;
  if (!pareil(q.zone, z)) {
    if (!pareil(q.lu, z)) {
      q.lu = z;
      q.luA = performance.now();
      return;
    }
    const fui = z.status.escaping && !q.zone.status.escaping;
    if ((fui || (q.zone.status.zombies.active && !z.status.zombies.active)) && performance.now() - q.luA < 600) return;
    const av = q.zone;
    accepte(q, z);
    L.push({ genre: 'surplace', lue: Promise.resolve(z), av, sig, fui: fui && m.fuite != null });
    suis();
  }
  if (m.fuite != null && m.fuite < 12000 && !q.zone.status.escaping) {
    calme = false;
    return;
  }
  reste();
}
const attend = () => {
    if (++but.rate > 12 && performance.now() - but.t > PATIENCE) replie(non || 'page incomplète');
  },
  doute = () => {
    if (++douteux > 3) replie('la scène ne concorde plus : ' + non);
  },
  reste = () => {
    if (!calme) {
      calme = true;
      signale({ quoi: 'explore', calme: true });
    }
  };
let montre = null;
const passe = (z) => {
  montre = z;
  return true;
};
async function suis() {
  if (va || !L.length) return;
  va = true;
  try {
    while (L.length && P) {
      const q = L.shift();
      if (L.length > 1 || (L.length && q.genre !== 'pas' && !q.fui)) {
        vu = null;
        continue;
      } // le joueur a pris de l'avance : on le rattrape d'un fondu
      if (!vu && !interieur.actif()) {
        const z = await q.lue;
        if (!z || !P) continue;
        montre = z;
        P.R = { zone: () => montre };
        H.avant();
        await interieur.entre(
          P,
          { ...H.joueur(), pose: () => signale({ quoi: 'explore', pose: true }), classique: () => replie('demandé') },
          () => H.apres(),
        );
        H.pose();
        vu = q;
        continue;
      }
      const g = vu ? q.genre : 'fondu',
        z = await interieur.rejoue({ ...q, genre: g, presse: () => L.length > 0, passe });
      vu = z ? q : null;
      if (!P) return;
    }
  } catch (e) {
    console.error(e);
    replie('la scène n’a pas pu suivre');
  } finally {
    va = false;
  }
}
function oublie() {
  but?.ok(null);
  but = vu = P = null;
  L = [];
  douteux = 0;
  REEL.sortRuine = null;
  signale({ quoi: 'explore', oui: false });
}
// Page classique : le portail se retire tout seul et reviendra dehors, comme il l'a toujours fait
function replie(pourquoi) {
  if (!P && !but) return;
  console.info('Exploration : page du jeu (' + pourquoi + ')');
  const la = interieur.actif();
  oublie();
  interieur.arrete();
  if (la) H.apres();
  signale({ quoi: 'ferme', dehors: true });
}
// Le joueur est sorti (ou le jeu l'a sorti)
async function sors() {
  const la = interieur.actif();
  oublie();
  if (la) await interieur.sort(true);
}
export function brancheExploration(h) {
  H = h;
  REEL.explore = () => {
    if (REEL.sortRuine) return;
    REEL.sortRuine = sors;
    signale({ quoi: 'explore', oui: true });
  };
  REEL.image = recu;
}
export const essaiReel = () => ({ but, vu, montre, L: L.length, va, douteux, calme, P: !!P });
