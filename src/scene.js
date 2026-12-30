// Le programme principal : la ville, l'Outre-Monde, la caméra, les clics et le démarrage. C'est lui qui appelle tous
// les autres fichiers (voir docs/lire-le-code.md).
import { chargeSecrets, secrets, toucheSecret, essaiSecrets } from './secrets.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { alea, bruit, lisse } from './monde.js';
import {
  $,
  el,
  calme,
  R,
  CASE,
  etat,
  rendu,
  scene,
  cam,
  composeur,
  passe,
  finale,
  taille,
  ombrage,
  passes,
  voute,
  jour,
  heure,
  ombres,
  mats,
  matieres,
  sol,
  aplanir,
  terrain,
  carreFin,
  PLAN,
  versRuelle,
  distRuelle,
  PLACE,
  pieces,
  lire,
  parties,
  pose,
  solVu,
  serie,
  fusionne,
  oublie,
  soleil,
  polaire,
  normale,
  norme,
  expo,
  fosse,
} from './base.js';
import {
  ajouteGestes,
  chargeCorps,
  corps,
  corpsPret,
  corpsRestants,
  CATALOGUE,
  DERNIER_LOT,
  ZOMBIES,
  METIERS,
  Troupe,
  haloCorps,
} from './gens.js';
import { allure as apparenceDe, lotsRetenus } from './allure.js';
import { veille, essaiVeille } from './veilleurs.js';
import { Chien } from './chien.js';
import * as interieur from './ruine.js';
import { partieRuine, visitable } from './ruine-demo.js';
import { brancheExploration, essaiReel } from './ruine-reelle.js';
import { gestesPlaie, EFFROI } from './postures.js';
import { jette, animeGestes, poseFlaques, poseMort } from './gestes.js';
import { HAUT } from './donnees.js';
import * as M from './jeu.js';
import { REEL, charge as chargePartie, peupleReel, jamaisLu, corpsVus, affichesForum } from './partie.js';
import { J, T, O, id, citoyens, ch, fini, NIVEAUX, VILLE, carte, cle, hache } from './jeu.js';
import {
  brancher,
  ouvre,
  ferme,
  annonceNouveautes,
  encore,
  tiroir,
  page,
  etatZ,
  plie,
  horloge,
  enArriere,
  ouvreCh,
  coche,
} from './pages.js';
import { AFF, garde } from './affichage.js';
import { cacheTout, decouvre, decouvreTout, inconnu } from './decouverte.js';
import { ciel, essaiCiel } from './ciel.js';
import * as outre from './outremonde.js';
import { atmosphere, essaiAtmo, vent, drapeaux, mirage } from './atmosphere.js';
import { sons, essaiSons } from './sons.js';
import { bouton, actions, rang, dit, refus, petit, lien } from './ui.js';
import { godmode } from './godmode.js';
import { coupReel, oublie as oublieCoup } from './arme-reelle.js';
import { engage, avance as avanceCombat, finis, animeEffets, essai as essaiArmes } from './armes.js';
import {
  chantiers as trous,
  prepare as apprendFouille,
  phase,
  depart,
  DUREE as FOUILLE,
  essai as essaiFouille,
} from './fouille.js';
import { bassin, thermes, eauBenite, animeEau, refleteFeux } from './eauvive.js';
import { souffles, debouche, nuees, animeSouffles } from './souffles.js';
import { feuVif, allumeFeux, animeFeux } from './feu.js';
import { arcs, placeArcs, animeArcs, essaiArcs } from './arcs.js';
import { chargeObjets, rangeObjets, poseSable, quitteSable, feuxObjets } from './objets3d.js';
import {
  torches,
  nappes,
  animeNappes,
  feuxTorches,
  lumieresTorches,
  vacille,
  dresseHorde,
  animeVeillee,
  debutYeux,
  regard,
  finYeux,
  projecteur,
  partHorde,
  nombreHorde,
  photoHorde,
} from './veillee.js';
import { use, usures } from './usure.js';
import { camps, campIci } from './camps.js';
import { versCamp } from './cadrage.js';
import { ecarte, longe, pasLibre, voieLibre, gensLa, poseBat, oteEmprise } from './emprises.js';
import v2 from '../assets/modeles/v2.glb';
import v3 from '../assets/modeles/v3.glb';
import v4 from '../assets/modeles/v4.glb';
import v5 from '../assets/modeles/v5.glb';
import v6 from '../assets/modeles/v6.glb';
import v7 from '../assets/modeles/v7.glb';
import v8 from '../assets/modeles/v8.glb';
import v13 from '../assets/modeles/v13.glb';
import { troupeau, animeBetes, essaiBetes } from './betes.js';
import v12 from '../assets/modeles/v12.glb';
import v15 from '../assets/modeles/v15.glb';
import v16 from '../assets/modeles/v16.glb';
import vr from '../assets/modeles/ruines-maisons.glb';
import { sang } from './base.js';
import { REMPLACE, VERSION_DE, AU_MUR, RANGS, PIED, ENTREE, DEHORS, TAS, CHEZ, PRES } from './ameliorations.js';
import mt from '../assets/modeles/mt.glb';
import v17 from '../assets/modeles/v17.glb';
import v18 from '../assets/modeles/v18.glb';
import v19 from '../assets/modeles/v19.glb'; // reprises : purificateur, fausse ville, château de sable, pierres de jet, sacs de lest, toits des maisons
import v14 from '../assets/modeles/v14.glb'; // reprises : source, catapulte et ses ajouts, détecteur à eau, cinéma, ville souterraine
import oBaril from '../assets/modeles/o_Barrel_01.glb';
import oPneu from '../assets/modeles/o_old_tyre.glb';
import oCaisse from '../assets/modeles/o_wooden_crate_01.glb';
import oBidon from '../assets/modeles/o_metal_jerrycan_green.glb';
import oPoele from '../assets/modeles/o_barrel_stove.glb';
import oSeau from '../assets/modeles/o_wooden_bucket_01.glb';
import oRocher from '../assets/modeles/o_namaqualand_boulder_02.glb';
import oArbre from '../assets/modeles/o_dead_quiver_trunk.glb';
import * as I from './icones3.js';
import { agression, clipMal } from './agression.js';

const pi = Math.PI,
  V = new THREE.Vector3(),
  V2 = new THREE.Vector3(),
  HAUTV = THREE.Object3D.DEFAULT_UP,
  borne = (v, a, b) => Math.max(a, Math.min(b, v)),
  tourne = (d) => Math.atan2(Math.sin(d), Math.cos(d)),
  attend = (s) => new Promise((f) => setTimeout(f, s * 1000));
// Un point sur le côté S, N, E ou O, à x mètres du milieu, tourné vers le centre
function surCote(s, x, r) {
  const n = expo(r),
    d = (r ** n - Math.abs(x) ** n) ** (1 / n),
    p = { S: [x, d], N: [x, -d], E: [d, x], O: [-d, x] }[s];
  return [...p, normale(r, Math.atan2(p[0], p[1])) + pi];
}
const moi = () => M.moi(),
  attendre = [];

/* ---------- Habitants ---------- */
let choisi = null,
  temps = 0,
  dedans = false;
function peupler() {
  // Un bidonville poussé tout seul : le plan est figé dans base.js (PLAN), chaque terrain donne sur une ruelle
  const slots = PLAN.M.map(([x, z, ry]) => ({ x, z, ry }));
  toutPlacer();
  cacheTout();
  (REEL.actif ? peupleReel : M.peuple)(slots);
  for (const c of citoyens) apparence(c);
}
const MARCHES = {
  m: ['walk_neutral_01', 'walk_stroll_01', 'walk_slow_01'],
  f: ['walk_slow_01', 'walk_stroll_01', 'walk_neutral_02'],
};
// Le numéro du citoyen dans le jeu, jamais son rang ni « Vous » : le même pour tous ceux qui regardent. Dans la
// démo, le rang est fixe.
const cleDe = (c) => (REEL.actif ? c.jeu : c.id),
  teinter = (c, T = c.t) => T.habits(c.allure);
let lots = null;
function apparence(c) {
  lots ||= REEL.actif && !REEL.sansVille ? lotsRetenus(citoyens.map(cleDe), DERNIER_LOT) : new Map();
  const A = (c.allure = apparenceDe(cleDe(c), c.sexe, CATALOGUE, lots.get(cleDe(c))));
  c.corpsN = A.corps;
  c.t = new Troupe(c.corpsN);
  teinter(c);
  c.taille = A.taille;
  c.ph = A.phase;
  c.marche = MARCHES[c.sexe][A.marche];
  c.pas = A.pas;
  c.elan = 0;
  c.pos = new THREE.Vector3();
  c.t.m.visible = false;
  c.cap = c.ry;
  c.act = null;
  c.clip = c.clip2 = 'idle_neutral_03';
  c.mix = 0;
  if (c.metier === 'tamer') c.chien = new Chien();
}
// Le sexe appris en cours de partie ne change que le corps ; l'ancien reste là jusqu'à l'arrivée du nouveau
REEL.change = async (c, sexe, force) => {
  c.sexe = sexe;
  await corpsPret(apparenceDe(cleDe(c), sexe, CATALOGUE, lots?.get(cleDe(c))).corps).catch(() => {});
  if (c.sexe !== sexe || (!force && c.t.c.sexe === sexe)) return;
  const { pos, cap, but, act } = c,
    vu = c.t.m.visible;
  scene.remove(c.t.m);
  if (c.chien) scene.remove(c.chien.g);
  apparence(c);
  Object.assign(c, { cap, but, act, plaie: 0 });
  c.pos.copy(pos);
  c.t.m.visible = vu;
};
const versMonde = (c, dx, dz) => {
  const s = Math.sin(c.ry),
    k = Math.cos(c.ry);
  return [c.x + dx * k + dz * s, c.z - dx * s + dz * k];
};
// Le coin de métier se pose devant la maison, dos à ce qui la ferme : le mur, puis la clôture, puis les pieux
const RECUL = {
    basic: 0.48,
    collec: 0.68,
    guardian: 0.48,
    hunter: 0.54,
    shaman: 0.55,
    survivalist: 0.66,
    tamer: 0.89,
    tech: 0.52,
  },
  FRONT = (n) => (n < 5 ? 0 : n < 7 ? 2.98 : 3.84),
  coinDe = (c, n = c.niveau) => [1.7, n < 5 ? 3.3 : FRONT(n) + RECUL[c.metier]];
const POSTE = {
  basic: [0, 1.0, 0],
  collec: [-1.25, 0.3, pi / 2],
  guardian: [-0.35, 1.15, 0],
  hunter: [0, 1.3, 0],
  tamer: [-0.35, 1.15, pi / 2],
  tech: [-0.1, 0.72, pi],
  survivalist: [0.15, 1.0, 0],
};
const poste = (c) => {
  const p = POSTE[c.metier],
    q = coinDe(c),
    [x, z] = versMonde(c, q[0] + p[0], q[1] + p[1]);
  return [x, z, c.ry + p[2]];
};
// Ce qui se pose autour d'une maison habitée : [pièce, x, z, tour, échelle]
function accessoires(c, n = c.niveau) {
  const L = [],
    met = (p, x, z, t = 0, e = 1) => {
      const [X, Z] = versMonde(c, x, z);
      L.push([p, X, Z, c.ry + t, e]);
    };
  met('coin_' + c.metier, ...coinDe(c, n));
  met('lanterne', -0.02, n >= 7 ? 4.3 : 3.55);
  if (fini('Habitations fortifiées'))
    n < 5 ? met('p_fortif', 3.35, -1, pi / 2) : met('p_fortif', -2.45, FRONT(n) + 0.69, 0, 0.85);
  return L;
}

/* ---------- Chemins : les ruelles du plan, la place ---------- */
// En ligne, chacun travaille et se promène ; hors ligne, un sur deux fait de même (toujours les mêmes), l'autre se
// repose devant chez soi, assis sur sa caisse
const flane = (c) => c.id % 2 === 1;
const repos = (c) => {
  const [x, z] = versMonde(c, -1.35, FRONT(c.niveau) + (c.niveau < 5 ? 3.7 : 1));
  return [x, z, c.ry + 0.35];
};
const LIEUX = [
  { an: 0, p: [-1.7, -3.5, pi], n: 'lit les affiches du forum' },
  { an: 0, p: [0.9, -3.3, pi], n: 'lit les affiches du forum' },
  { an: 0, p: [2.4, -3.8, pi * 0.95], n: 'lit les affiches du forum' },
  { an: 0, p: [6.8, 5.6, pi * 1.1], n: 'attend son tour au puits' },
  { an: 0, p: [4.2, 5.5, pi * 0.85], n: 'tire sa ration au puits' },
  { an: 0, p: [-13.3, 1.6, -pi / 2], n: 'fouille dans la banque' },
  { an: 0, p: [-13.5, -2.4, -pi / 2 - 0.3], n: 'range un objet à la banque' },
  { an: 0, p: [12.2, 1, pi / 2], n: 'passe à l’atelier' },
  { an: 0, p: [-3, 5, 2.4], n: 'discute sur la place', g: 'gestic_talk_neutral_01' },
  { an: 0, p: [-1.8, 4.2, -0.8], n: 'discute sur la place', g: 'gestic_listen_neutral_01' },
];
const VOISINS = PLAN.N.map(() => []);
PLAN.A.forEach(([i, j]) => {
  const l = Math.hypot(PLAN.N[i][0] - PLAN.N[j][0], PLAN.N[i][1] - PLAN.N[j][1]);
  VOISINS[i].push([j, l]);
  VOISINS[j].push([i, l]);
});
function chemin(de, vers) {
  // {bouts:[...]} : du dernier bout à la ruelle la plus proche, puis au plus court par les ruelles
  const a = versRuelle(...de.bouts.at(-1)),
    b = versRuelle(...vers.bouts.at(-1)),
    fin = [...vers.bouts].reverse();
  if (a.e === b.e) return [...de.bouts, a.p, b.p, ...fin];
  const N = PLAN.N,
    loin = (i, p) => Math.hypot(N[i][0] - p[0], N[i][1] - p[1]),
    D = N.map(() => 1e9),
    av = [],
    fait = new Set();
  for (const i of PLAN.A[a.e].slice(0, 2)) D[i] = loin(i, a.p);
  for (;;) {
    let k = -1;
    for (let i = 0; i < D.length; i++) if (!fait.has(i) && D[i] < (k < 0 ? 1e9 : D[k])) k = i;
    if (k < 0) break;
    fait.add(k);
    for (const [q, l] of VOISINS[k])
      if (D[k] + l < D[q]) {
        D[q] = D[k] + l;
        av[q] = k;
      }
  }
  const [i, j] = PLAN.A[b.e],
    s = [];
  for (let k = D[i] + loin(i, b.p) < D[j] + loin(j, b.p) ? i : j; k != null; k = av[k]) s.unshift(N[k]);
  return [...de.bouts, a.p, ...s, b.p, ...fin];
}
const chezLui = (c) => {
    const [x, z] = poste(c);
    return { bouts: [[x, z], versMonde(c, 0.55, 5.3)] };
  },
  auLieu = (l) => ({ bouts: [[l.p[0], l.p[1]]] });

/* ---------- Vie de chacun : ils ont leurs affaires, personne ne regarde le joueur ---------- */
const occupe = new Set(),
  hasard = alea(7),
  veilleurs = () => citoyens.filter((c) => c.vivant && c.veille && !c.dehors);
const gesteDe = (c) => {
  const g = METIERS[c.metier].geste;
  return g[c.id % g.length];
};
const centre = (x, y) => [x * CASE, -y * CASE];
for (const [x, y, , m] of M.BATS) {
  const e = { r_hopital: [12.5, 9.5], r_hotel: [9.5, 5.5], r_bunker: [7, 5] }[m];
  if (e) {
    const [X, Z] = centre(x, y);
    aplanir(X, Z - 13, ...e);
  }
}
// Dehors, chacun garde sa place sur la case, en ronds autour du joueur : plus de deux mètres entre voisins, de quoi
// creuser sans se marcher dessus
const RONDS = [
  [2.6, 7],
  [4.9, 13],
  [7.2, 20],
];
function placeDehors(c) {
  const [x, y] = c.dehors;
  if (!x && !y)
    return [
      ...ecarte(((c.id % 7) - 3) * 1.3, R + 5 + ((c.id % 3) + 3 * Math.floor(c.id / 21)) * 1.4),
      c.id * 2.4,
    ]; /* aux portes : devant la Grande Porte */
  const k = x + ',' + y,
    la = citoyens
      .filter(
        (q) =>
          q !== c && q !== moi() && q.vivant && q.coin?.k === k && q.dehors && q.dehors[0] === x && q.dehors[1] === y,
      )
      .map((q) => q.coin);
  if (c.coin?.k === k && !la.some((q) => q.i === c.coin.i)) return c.coin.p;
  const [X, Z] = centre(x, y);
  let mieux = null;
  for (const [r, n] of RONDS)
    for (let j = 0; j < n; j++) {
      const a = ((((c.id * 3 + j) % n) + r) / n) * 2 * pi,
        px = X + 2 + Math.sin(a) * r,
        pz = Z + 9 + Math.cos(a) * r,
        [ex, ez] = ecarte(px, pz),
        i2 = ((c.id * 3 + j) % n) + r * 100,
        d = Math.min(9, Math.hypot(ex - X - 2, ez - Z - 9), ...la.map((q) => Math.hypot(ex - q.p[0], ez - q.p[1]))),
        q = { k, i: i2, p: [ex, ez, a] };
      if (d > 2) {
        c.coin = q;
        return q.p;
      }
      if (!mieux || d > mieux.d) mieux = { ...q, d };
    }
  c.coin = mieux;
  return mieux.p; // un abri ou un bâtiment prend la place : le coin le plus dégagé
}
function vivre(dt, t) {
  const nuit = jour.nuit > 0.45,
    V3 = nuit ? veilleurs() : [],
    m0 = moi();
  for (const c of citoyens) {
    const K = c.cage && c.cage === J.jour && fini('Cage à viande') && SITES.get('Cage à viande'); // le banni du jour, debout derrière les barreaux jusqu'à l'attaque
    if (K) {
      c.t.m.visible = true;
      if (c.chien) c.chien.g.visible = false;
      if (c.act?.lieu) occupe.delete(c.act.lieu);
      c.act = null;
      geste(c, 'idle_look_around_01', 'porte');
      c.pos.set(K.x3, K.y + 0.25, K.z3);
      c.cap = K.ry;
      c.t.anime(0, c.clip, t + c.ph);
      c.t.m.position.copy(c.pos);
      c.t.m.rotation.y = c.cap;
      c.t.m.scale.setScalar(c.taille);
      continue;
    }
    const v = V3.indexOf(c),
      loin = c.dehors && c !== m0;
    let dehors = c.vivant && !c.ailleurs && !pasVue(c);
    if (c === m0 && (c.vivant || REEL.actif) && (dedans || J.lieu !== 'ville')) dehors = true;
    if (loin) {
      const [X, Z] = centre(...c.dehors);
      if (Math.hypot(X - cam.position.x, Z - cam.position.z) > 330 || c.campe) dehors = false;
    }
    const bat = bagarre.tient(c);
    if (bat) dehors = true;
    c.t.m.visible = dehors;
    if (c.chien) c.chien.g.visible = c.vivant && !pasVue(c) && (!c.dehors || dehors);
    if (!dehors) {
      if (c.act?.lieu) occupe.delete(c.act.lieu);
      c.act = null;
      if (c.chien && c.vivant && !c.dehors) {
        const q = coinDe(c),
          [x, z] = versMonde(c, q[0] + 0.1, q[1] + 0.85);
        c.chien.suis(x, sol(x, z), z, c.ry, dt, t, c.ph, true);
      }
      continue;
    }
    let marche = false,
      vite = 1;
    if (bat) {
      const p = bagarre.joue(c, t);
      marche = p > 0;
      vite = p || 1;
    } else if (c === m0 && (dedans || J.lieu !== 'ville')) {
      if (dedans) {
        const [x, z] = versMonde(c, ...DANS.moi);
        c.pos.set(x, sol(c.x, c.z) + 0.06, z);
        c.but = c.ry + 0.5;
        geste(c, 'idle_neutral_03', 'porte');
      } else if (trajet) {
        marche = true;
        vite = trajet.vite;
        geste(c, c.marche, 'porte');
      } else gesteDehors(c, t);
      c.cap += tourne((c.but ?? c.cap) - c.cap) * Math.min(1, dt * 6);
    } else if (loin) {
      if (c.act?.k !== 'dehors') {
        const [x, z, a] = placeDehors(c);
        if (c.act?.k === 'dehors-va') {
          const dx = x - c.pos.x,
            dz = z - c.pos.z,
            d = Math.hypot(dx, dz),
            vt = allure(c, 1.6),
            v2 = naturelle(c) * vt * c.elan * dt;
          if ((trajet?.pose && !c.act.pose) || (!trajet && d > 14)) {
            c.act.pose = true;
            c.pos.x = x - (dx / d) * 7;
            c.pos.z = z - (dz / d) * 7;
          }
          marche = true;
          vite = vt;
          geste(c, c.marche, 'porte');
          c.but = Math.atan2(dx, dz);
          if (d <= v2) c.act = { k: 'dehors' };
          else [c.pos.x, c.pos.z] = ecarte(c.pos.x + (dx / d) * v2, c.pos.z + (dz / d) * v2, 0.3);
        } else {
          c.pos.set(x, 0, z);
          c.cap = c.but = a;
          c.act = { k: 'dehors' };
        }
      } else gesteLoin(c, t);
      c.cap += tourne((c.but ?? c.cap) - c.cap) * Math.min(1, dt * 5);
      c.pos.y = sol(c.pos.x, c.pos.z);
    } else if (v >= 0) {
      vite = veille(c, V3, dt, t, { geste, murs: MURS, vus: am?.vu });
      marche = vite > 0;
      vite ||= 1;
    } else {
      const la = c.enligne || c === m0 || flane(c);
      if (!c.vu1 && !nuit && la && c !== m0) {
        c.vu1 = true;
        const l = LIEUX.filter((q) => !occupe.has(q) && (q.an === 0 || c.id % 3 === 0));
        if (l.length && c.id % 4) {
          const q = l[Math.floor(hasard() * l.length)];
          occupe.add(q);
          c.pos.set(q.p[0], 0, q.p[1]);
          c.cap = q.p[2];
          c.act = { k: 'lieu', lieu: q, fin: t + 12 + hasard() * 40 };
        }
      }
      if (!la && (!c.act || c.act.k === 'veille' || c.act.k.startsWith('dehors'))) {
        const [x, z, a] = repos(c);
        c.pos.set(x, 0, z);
        c.cap = a;
        c.act = { k: 'repos' };
        c.vu1 = true;
      }
      if (la && c.act?.k === 'repos') {
        const [x, z] = poste(c);
        c.act = { k: 'marche', s: [[x, z]], i: 0 };
      }
      if (!la && c.act.k === 'travail') {
        const [x, z] = repos(c);
        c.act = { k: 'marche', s: [[x, z]], i: 0, repos: true };
      }
      if (!c.act || c.act.k === 'veille' || c.act.k.startsWith('dehors')) {
        const [x, z, a] = poste(c);
        c.pos.set(x, 0, z);
        c.cap = a;
        c.act = { k: 'travail', fin: t + 4 + hasard() * 45 };
      }
      const A = c.act;
      if (A.k === 'repos') {
        const [x, z, a] = repos(c);
        c.pos.x = x;
        c.pos.z = z;
        c.but = a;
        geste(c, 'sit_chair_idle_neutral_01', 'porte');
      } else if (A.k === 'travail') {
        const [x, z, a] = poste(c);
        c.pos.x = x;
        c.pos.z = z;
        c.but = a;
        geste(c, gesteDe(c), 'travail');
        if (t > A.fin && !nuit) {
          const l = LIEUX.filter((q) => !occupe.has(q));
          if (l.length && c !== choisi && c !== m0) {
            const q = l[Math.floor(hasard() * l.length)];
            occupe.add(q);
            c.act = { k: 'marche', s: chemin(chezLui(c), auLieu(q)), i: 0, lieu: q };
          } else A.fin = t + 10;
        }
      } else if (A.k === 'lieu') {
        c.but = A.lieu.p[2];
        geste(c, A.lieu.g || (c.id % 2 ? 'idle_neutral_03' : 'idle_neutral_01'), 'porte');
        if (t > A.fin) {
          occupe.delete(A.lieu);
          c.act = { k: 'marche', s: chemin(auLieu(A.lieu), chezLui(c)), i: 0 };
        }
      } else if (A.k === 'marche') {
        marche = true;
        let reste = corps[c.corpsN].clips[c.marche].v * c.taille * c.elan * dt;
        while (reste > 0 && A.i < A.s.length) {
          const [x, z] = A.s[A.i],
            dx = x - c.pos.x,
            dz = z - c.pos.z,
            d = Math.hypot(dx, dz);
          if (d <= reste) {
            c.pos.x = x;
            c.pos.z = z;
            reste -= d;
            A.i++;
          } else {
            c.pos.x += (dx / d) * reste;
            c.pos.z += (dz / d) * reste;
            c.but = Math.atan2(dx, dz);
            reste = 0;
          }
        }
        geste(c, c.marche, 'porte');
        if (A.i >= A.s.length)
          c.act = A.repos
            ? { k: 'repos' }
            : A.lieu
              ? { k: 'lieu', lieu: A.lieu, fin: t + 9 + hasard() * 18 }
              : { k: 'travail', fin: t + 20 + hasard() * 50 };
      }
      c.cap += tourne((c.but ?? c.cap) - c.cap) * Math.min(1, dt * 5);
      c.pos.y = sol(c.pos.x, c.pos.z);
    }
    c.elan += ((marche ? 1 : 0) - c.elan) * Math.min(1, dt * 5);
    c.pas += dt * c.elan * vite;
    c.sec = tempsClip(c, c.clip, c.deb, t);
    c.mix = Math.max(0, c.mix - dt * (v >= 0 ? 1.7 : 3));
    const m = c.mix * c.mix * (3 - 2 * c.mix);
    c.t.anime(0, c.clip, c.sec, c.clip2, tempsClip(c, c.clip2, c.deb2, t), m);
    c.t.m.position.copy(c.pos);
    c.t.m.rotation.y = c.cap;
    c.t.m.scale.setScalar(c.taille);
    if (c.chien) {
      const tr = c.act?.k === 'travail' && !c.dehors,
        s = Math.sin(c.cap),
        k = Math.cos(c.cap),
        [dx, dz] = tr ? [0.1, 0.62] : [0.75, -0.35];
      const x = c.pos.x + dx * k + dz * s,
        z = c.pos.z - dx * s + dz * k;
      if (c.act?.chien) c.chien.suis(c.act.chien[0], c.pos.y, c.act.chien[1], c.cap, dt, t, c.ph, false, c.pos.y);
      else c.chien.suis(x, sol(x, z), z, tr ? c.cap + pi * 0.75 : c.cap, dt, t, c.ph, false, null);
    }
  }
}
// deb : instant où un geste joué une seule fois a commencé ; sans lui, le clip tourne en boucle
function geste(c, clip, mode, deb = null) {
  clip = clipDe(c, clip);
  if (c.clip !== clip) {
    c.clip2 = c.clip;
    c.deb2 = c.deb;
    c.clip = clip;
    c.deb = deb;
    c.mix = 1;
  }
  c.t.tenue(c.metier, mode, c.role);
}
const tempsClip = (c, clip, deb, t) => {
  const K = corps[c.corpsN].clips[clip];
  return clip.startsWith('walk')
    ? c.pas
    : clip === 'fouille'
      ? (((t + c.f0) % FOUILLE) + FOUILLE) % FOUILLE
      : deb == null
        ? t + c.ph
        : borne(t - deb, 0, (K.n - 1.01) / K.ips);
};
// Blessé, on se tient et on marche autrement selon la blessure. Pour les autres, en vraie partie : dehors, et
// seulement si leur état est connu (true : une blessure sans précision, le bras)
const plaieDe = (c) => (c === moi() ? J.blesse : REEL.actif && !c.dehors ? 0 : c.blesse === true ? 3 : +c.blesse || 0);
function clipDe(c, clip) {
  if (c.mal && c !== moi() && c.malJour === J.jour) return clipMal(c, clip);
  const w = plaieDe(c);
  if (!w || clip.includes('!')) return clip;
  if (c.plaie !== w) {
    c.plaie = w;
    ajouteGestes(c.corpsN, gestesPlaie(w, c.marche));
  }
  return clip === c.marche ? clip + '!' + w : /^(idle|gestic|work|documents|newspaper)/.test(clip) ? 'idle!' + w : clip;
}
let duel = null;
const fouilleEnCours = () =>
  J.lieu === 'dehors' && (J.x || J.y) && !trajet && !J.cache && !duel && M.attente(M.ici()) > 0 && !M.bloque(M.ici());
// Celui qui attend une escorte : il guette, se tourne, fait de grands signes. Rend vrai pendant le signe
function faitSigne(c, t) {
  c.signe ||= t + 1.2 + (c === moi() ? 0 : hasard() * 5);
  const K = corps[c.corpsN].clips.wave_01,
    d = K.n / K.ips - 0.35;
  if (t > c.signe + d) c.signe = t + 5 + hasard() * 3;
  if (t > c.signe) {
    geste(c, 'wave_01', 'porte', c.signe);
    return true;
  }
  if (c.clip === 'wave_01') c.but = c.cap + (hasard() - 0.5) * 2.4;
  return false;
}
// Fouiller : deux minutes de gestes (fouille.js), chacun à son moment de la boucle. Celui qu'on voit s'y mettre
// commence debout
let appris = 0;
function gesteFouille(c, t, neuf) {
  if (!corps[c.corpsN].clips.fouille) {
    if (c !== moi() && Math.abs(t - appris) < 0.5) return geste(c, 'idle_look_around_01', 'porte');
    appris = t;
    apprendFouille(c); /* un corps à la fois : le calcul prend un instant */
  }
  if (c.clip !== 'fouille') {
    const [x, y] = c.dehors || [J.x, J.y];
    c.f0 = (neuf ? depart(c, x, y) : phase(c, x, y)) - t;
    c.deja = neuf ? 0 : 0.5 + (c.id % 5) * 0.1;
  }
  geste(c, 'fouille', 'nu');
}
const fouilleurs = (t) =>
  citoyens.filter((c) => c.clip === 'fouille' && c.t.m.visible).map((c) => [c, tempsClip(c, 'fouille', null, t)]);
// Les autres, dehors. Dans une vraie partie, seulement ce que la page du jeu a dit d'eux
function gesteLoin(c, t) {
  if (REEL.actif ? c.creuse : (c.creuse ?? c.id % 2)) return gesteFouille(c, t, c.clip === c.marche || !!c.vuDehors);
  c.vuDehors = true;
  if (c.terreur) {
    ajouteGestes(c.corpsN, [EFFROI]);
    return geste(c, 'effroi', 'porte');
  }
  if (c.attend) {
    if (faitSigne(c, t)) return;
  } else c.signe = 0;
  geste(c, 'idle_look_around_01', 'porte');
}
function gesteDehors(c, t) {
  if (duel) {
    c.but = duel.face;
    geste(c, duel.clip, 'nu', t - duel.s);
    c.deb = t - duel.s;
    return;
  }
  if (J.cache) return geste(c, 'crouch_idle', 'porte');
  if (fouilleEnCours()) {
    if (c.clip !== 'fouille') c.but = Math.atan2(cam.position.x - c.pos.x, cam.position.z - c.pos.z) + 0.9;
    return gesteFouille(c, t, true);
  }
  if (J.escorte && J.lieu === 'dehors') {
    if (faitSigne(c, t)) return;
  } else c.signe = 0;
  geste(c, 'idle_look_around_01', 'porte');
}
// Le zombie le plus proche vient prendre le coup ; touché, il tombe et reste là jusqu'à la nuit
// coup : { arme, casse, n (zombies tués) }, tel que la partie le donne
function lanceCombat(tue, coup = {}) {
  finDuel();
  const c = M.ici(),
    m = moi().pos,
    L = horde
      .filter((q) => q.c === c && q.tombe == null && !q.mort)
      .sort(
        (a, b) =>
          !voieLibre(a.x, a.z, m.x, m.z) - !voieLibre(b.x, b.z, m.x, m.z) ||
          Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z),
      ),
    [z] = L;
  if (!z || J.lieu !== 'dehors' || trajet) return peupleZ();
  const autres = tue
    ? L.slice(1)
        .sort((a, b) => Math.hypot(a.x - z.x, a.z - z.z) - Math.hypot(b.x - z.x, b.z - z.z))
        .slice(0, (coup.n || 1) - 1)
    : [];
  if (tue)
    for (const q of [z, ...autres]) {
      q.mort = { i: +q.cle.split('#')[1] };
      (c.corps ||= []).push(q.mort);
    }
  duel = engage(z, moi(), cam.position, { ...coup, tue, autres });
  if (rail) {
    duel.r = rail.r;
    rail.r = duel.r2 = Math.min(rail.r, 8.5);
  }
}
function finDuel() {
  const B = duel;
  if (!B) return;
  duel = null;
  finis(B);
  if (B.tue) {
    for (const q of [B.z, ...B.autres]) Object.assign(q.mort, { x: q.x, z: q.z, cap: q.cap });
    flaquesZ();
  }
  if (rail && rail.r === B.r2)
    attendre.push([
      0.9,
      () => {
        if (rail && !duel && rail.r === B.r2) rail.r = B.r;
      },
    ]);
  peupleZ();
}
const flaquesZ = () =>
  poseFlaques(
    horde
      .filter((z) => z.tombe > 0.6)
      .map((z) => [z.x - Math.sin(z.cap) * 1.15, z.z - Math.cos(z.cap) * 1.15, 0.75 + z.gr * 0.4, z.gr * 6.28]),
    TACHE,
  );

/* ---------- Outre-Monde : seules les cases autour du regard sont montées ---------- */
const troupesZ = [],
  CAPZ = 160;
let horde = [],
  voile,
  ancre = null,
  decorS = [],
  batis = new Map(),
  etiqC = [];
const LOINS = { normale: [2, 1, 210], grande: [3, 0.6, 380], maximale: [4, 0.38, 560] },
  loin = () => (etat.leger ? LOINS.normale : LOINS[AFF.distance] || LOINS.grande);
let nbC = 0,
  demiC = 6;
const demi = () => {
  if (carte.size !== nbC) {
    nbC = carte.size;
    demiC = 6;
    for (const c of carte.values()) demiC = Math.max(demiC, Math.abs(c.x), Math.abs(c.y));
  }
  return demiC;
};
const vq = (c) => c.etat !== 'inconnue',
  NZ = (c) => Math.min(26, c.z);
function desert() {
  for (const z of ZOMBIES) {
    const t = new Troupe(z, CAPZ);
    t.tenue(null, 'porte');
    troupesZ.push(t);
  }
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.PlaneGeometry(1, 1);
  g.index = b.index;
  g.setAttribute('position', b.attributes.position);
  g.setAttribute('uv', b.attributes.uv);
  g.instanceCount = 0;
  voile = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        t: { value: 0 },
        c: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        loin: { value: scene.fog.color },
        dens: { value: 0.004 },
      },
      vertexShader: `attribute vec3 iP; attribute vec4 iT; uniform float dens; varying vec2 u; varying vec3 d; varying vec2 w; uniform float t; void main(){ u=uv; vec3 v=cameraPosition-iP; vec2 n=normalize(v.xz); vec3 r=vec3(n.y,0.,-n.x); float b=sin(t*.05+iT.w)*7.; vec3 p=iP+r*(position.x*iT.x+b)+vec3(0.,position.y*iT.y,0.); float f=1.-exp(-dens*dens*dot(v,v)); d=vec3(iT.z*smoothstep(6.,45.,length(v))*(1.-.75*f),iT.w,f); w=vec2(position.x*iT.x,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 u; varying vec3 d; varying vec2 w; uniform float t; uniform vec3 c,c2,loin; float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float b(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q=u*2.-1.; vec2 p=w*.085+vec2(t*.22+d.y*13.,d.y*7.-t*.03); float n=b(p)*.5+b(p*2.1+4.)*.3+b(p*4.3)*.2; float m=(1.-smoothstep(.35,1.,abs(q.x)))*(1.-smoothstep(-.1,1.,q.y))*smoothstep(-.3,2.5,w.y); float a=d.x*m*smoothstep(.22,.7,n+.12); if(a<.004) discard; gl_FragColor=vec4(mix(mix(c2,c,smoothstep(.3,.75,n+q.y*.12)),loin,d.z),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }),
  );
  voile.frustumCulled = false;
  voile.renderOrder = 5;
  scene.add(voile);
}
function brume() {
  // tempête sur ce que personne n'a vu, brume légère sur ce qui n'a pas été revu aujourd'hui
  // Hors de la carte, la même tempête continue : moins de nuages et plus grands à mesure qu'on s'éloigne. Rien n'y
  // existe, ni étiquette ni clic : ces places ne sont jamais ajoutées à la carte
  const Q = [],
    n1 = loin()[0] + 1,
    L = [];
  voile.userData.c = new Map();
  for (let j = -n1 - 1; j <= n1 + 1; j++)
    for (let i = -n1 - 1; i <= n1 + 1; i++) {
      const x = ancre[0] + i,
        y = ancre[1] + j,
        c = carte.get(cle(x, y)),
        l = Math.max(Math.abs(i), Math.abs(j)) > n1;
      if ((!x && !y) || (c ? l && c.etat !== 'inconnue' : carte.size < 2)) continue;
      L.push([Math.hypot(i, j), x, y, c, l]);
    }
  L.sort((a, b) => b[0] - a[0]); // le plus loin d'abord : les nuages proches passent devant
  for (const [, x, y, c, l] of L) {
    const pres = c || [-1, 0, 1].some((u) => [-1, 0, 1].some((v) => carte.has(cle(x + u, y + v)))),
      fort = !c || c.etat === 'inconnue',
      n = l ? 4 : !pres ? 9 : fort ? 18 : c.etat === 'passee' ? 14 : 0,
      g = n === 4 ? 1.9 : n === 9 ? 1.35 : 1,
      e = g > 1 ? 128 : 104,
      r = alea(hache('v' + cle(x, y))),
      [X, Z] = centre(x, y);
    if (c && !l) voile.userData.c.set(cle(x, y), [Q.length, n]);
    for (let i = 0; i < n; i++)
      Q.push([
        X + (r() - 0.5) * e,
        fort ? 11 + r() * 7 : 4.5 + r() * 2.5,
        Z + (r() - 0.5) * e,
        (fort ? 62 + r() * 26 : 50 + r() * 24) * g,
        fort ? (30 + r() * 16) * (0.7 + 0.3 * g) : 15,
        fort ? 0.74 : 0.38,
        r() * 9,
      ]);
  }
  const g = voile.geometry;
  g.deleteAttribute('iP');
  g.deleteAttribute('iT');
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(Q.flatMap((q) => q.slice(0, 3))), 3));
  g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(Q.flatMap((q) => q.slice(3))), 4));
  g.instanceCount = g._maxInstanceCount = Q.length;
  voile.visible = Q.length > 0;
}
const autour = (n) => {
  const L = [];
  for (let y = ancre[1] - n; y <= ancre[1] + n; y++)
    for (let x = ancre[0] - n; x <= ancre[0] + n; x++) {
      const c = carte.get(cle(x, y));
      if (c && (x || y)) L.push(c);
    }
  return L;
};
const dissipe = [];
function leve(c) {
  const q = voile.userData.c.get(cle(c.x, c.y));
  if (q && q[1]) dissipe.push({ q, t: 0, a0: voile.geometry.attributes.iT.array[q[0] * 4 + 2] });
}
function peupleZ() {
  const garde = new Map(horde.map((z) => [z.cle, z])),
    cerne = J.lieu === 'dehors' && !J.cache && M.bloque(M.ici()) && M.ici();
  horde = [];
  let k = 0; // zone perdue : ils se rapprochent
  for (const c of autour(loin()[0])) {
    if (c.etat !== 'vue') continue;
    // Vraie partie : le jeu ne montre les zombies et les corps que sur la case où l'on se tient
    if (REEL.actif && (J.lieu !== 'dehors' || c !== M.ici())) continue;
    const r = alea(hache('z' + cle(c.x, c.y))),
      [X, Z] = centre(c.x, c.y),
      nb = NZ(c) + c.morts,
      n = Math.max(nb, ...(c.corps || []).map((e) => e.i + 1)),
      g = Array.from({ length: Math.max(1, Math.round(nb / 4)) }, () => [X + (r() - 0.5) * 84, Z + (r() - 0.5) * 84]);
    let vifs = NZ(c);
    for (let i = 0; i < n; i++) {
      const kz = cle(c.x, c.y) + '#' + i,
        [gx, gz] = g[i % g.length];
      let x = borne(gx + (r() - 0.5) * 26, X - 60, X + 60),
        z = borne(gz + (r() - 0.5) * 26, Z - 60, Z + 60);
      const dj = Math.hypot(x - X - 2, z - Z - 9);
      if (dj < 9) {
        x += 14;
        z += 6;
      }
      if (norme(x, z) < R + 12) {
        x *= 1.5;
        z *= 1.5;
      }
      [x, z] = ecarte(x, z, 0.6);
      const T2 = troupesZ[k++ % ZOMBIES.length],
        cl = corps[T2.nom].clips,
        ms = Object.keys(cl).filter((n2) => n2.startsWith('marche') && !n2.includes('~')),
        re = Object.keys(cl).filter((n2) => n2.startsWith('repos') && !n2.includes('~')),
        v = r(),
        br = v < 0.55 ? '~bas' : v < 0.8 ? '~un' : '';
      const vu = {
        x0: x,
        z0: z,
        cap: r() * 6.28,
        s: 0.95 + r() * 0.13,
        ph: r() * 40,
        pas: r() * 4,
        marche: ms[Math.floor(r() * ms.length)] + br,
        repos: re[Math.floor(r() * re.length)] + br,
        fin: r() * 9,
        col: new THREE.Color().setHSL(r() * 0.12 + 0.03, 0.2 + r() * 0.2, 0.5 + r() * 0.35),
        gr: r(),
      };
      const av = garde.get(kz),
        q = c.corps?.find((e) => e.i === i);
      if (!q && --vifs < 0) continue;
      if (cerne === c && !q) {
        const [jx, jz] = arret(c.x, c.y),
          a = (i / n) * 6.28 + vu.gr,
          d = 8 + vu.ph * 0.22,
          [x0, z0] = ecarte(jx + Math.sin(a) * d, jz + Math.cos(a) * d, 0.6);
        Object.assign(vu, { x0, z0 });
        x = vu.x0;
        z = vu.z0;
        if (av) Object.assign(av, { x0: vu.x0, z0: vu.z0 });
      }
      horde.push(
        av && av.T === T2 && !av.mort === !q
          ? av
          : {
              cle: kz,
              T: T2,
              c,
              x,
              z,
              m: 1,
              va: false,
              ...vu,
              ...(q && { mort: q, x: q.x ?? x, z: q.z ?? z, cap: q.cap ?? vu.cap, tombe: 9 }),
            },
      );
    }
  }
  flaquesZ();
}
function touffes() {
  // herbes sèches : des brins effilés, courbés, jamais deux fois pareils
  const P = [],
    C = [],
    r = alea(91),
    c = new THREE.Color();
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28,
      d = r() * 0.2,
      h = 0.28 + r() * 0.5,
      pl = 0.12 + r() * 0.45,
      w = 0.011 + r() * 0.012,
      dx = Math.cos(a),
      dz = Math.sin(a),
      pt = (t, s) => [
        dx * (d + pl * t * t) - dz * w * s * (1 - t),
        h * (t - 0.18 * t * t),
        dz * (d + pl * t * t) + dx * w * s * (1 - t),
      ];
    for (let k = 0; k < 2; k++) {
      const t0 = k / 2,
        t1 = (k + 1) / 2,
        q = [pt(t0, -1), pt(t0, 1), pt(t1, 1), pt(t0, -1), pt(t1, 1), pt(t1, -1)];
      for (const p of q) {
        P.push(...p);
        c.setHSL(0.105 + r() * 0.02, 0.34, 0.2 + p[1] * 0.34);
        C.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  {
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  }
  pieces.touffe = [
    { g, m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }) },
  ];
}
function decor(x, y) {
  if (ancre && ancre[0] === x && ancre[1] === y) return;
  ancre = [x, y];
  decorS.forEach(outre.range);
  outre.traces(ancre);
  decorS = [];
  const pq = [],
    bo = [],
    ro = [],
    ar = [],
    to = [],
    ca = [],
    ep = { pneu: [], baril: [], u_ferraille: [], caisse: [] },
    [X0, Z0] = centre(x, y);
  const E = loin()[0];
  for (let l = -E; l <= E + 1; l++)
    for (let u = -12 * E - 6; u <= 12 * E + 6; u++)
      for (const s of [0, 1]) {
        const d = (l - 0.5) * CASE,
          v = u * 11,
          px = s ? X0 + d : X0 + v,
          pz = s ? Z0 + v : Z0 + d,
          coin = (u + 6) % 12 === 0;
        if (coin && s) continue;
        if (Math.max(Math.abs(px), Math.abs(pz)) > (demi() + 0.6) * CASE) continue;
        const h = hache(px.toFixed(0) + '/' + pz.toFixed(0)),
          a = (h % 97) / 97,
          b = ((h >> 8) % 89) / 89,
          X = px + (a - 0.5) * 0.7,
          Z = pz + (b - 0.5) * 0.7;
        if (norme(X, Z) < R + 6) continue;
        (coin ? bo : pq).push([X, sol(X, Z), Z, a * 6.28, coin ? 1.15 : 0.95 + b * 0.15]);
      }
  for (let j = -E; j <= E; j++)
    for (let i = -E; i <= E; i++) {
      const r = alea(hache('r' + (x + i) + '/' + (y + j))),
        [X, Z] = centre(x + i, y + j),
        v = (L, n, f) => {
          for (let k = 0; k < n; k++) {
            const px = X + (r() - 0.5) * 128,
              pz = Z + (r() - 0.5) * 128,
              e = f(r);
            if (norme(px, pz) < R + 13 || Math.hypot(px - X, pz - Z) < 26) continue;
            L.push([px, sol(px, pz) - e * 0.12, pz, r() * 6.28, e]);
          }
        };
      v(ro, 9, (q) => 0.7 + q() ** 3 * 6);
      v(ar, 3, (q) => 1 + q());
      const pres = (L, n, m, f, enf) => {
        for (let k = 0; k < n; k++) {
          const px = X + (r() - 0.5) * 128,
            pz = Z + (r() - 0.5) * 128,
            e = f(r);
          if (
            norme(px, pz) < R + 9.5 ||
            Math.hypot(px - X - 2, pz - Z - 9) < m ||
            (Math.abs(px - X) < 13 && Math.abs(pz - Z + 13) < 10)
          )
            continue;
          L.push([px, sol(px, pz) - enf * e, pz, r() * 6.28, e]);
        }
      };
      const pr = Math.max(Math.abs(i), Math.abs(j)) < 2,
        cx = X + 2,
        cz = Z + 4,
        seme = (L, nT, nB, eT, f, enf) => {
          for (let k = 0; k < nT; k++) {
            const a0 = r() * 6.28,
              d0 = 58 * Math.sqrt(r()),
              tx = cx + Math.cos(a0) * d0,
              tz = cz + Math.sin(a0) * d0;
            for (let q = 0; q < nB; q++) {
              const a = r() * 6.28,
                d = eT * r() ** 1.5,
                px = tx + Math.cos(a) * d,
                pz = tz + Math.sin(a) * d,
                e = f(r);
              if (
                norme(px, pz) < R + 9.5 ||
                Math.hypot(px - X - 2, pz - Z - 9) < 1.4 ||
                (Math.abs(px - X) < 13 && Math.abs(pz - Z + 13) < 9.5)
              )
                continue;
              L.push([px, sol(px, pz) - enf * e, pz, r() * 6.28, e]);
            }
          }
        };
      if (pr) {
        seme(to, etat.leger ? 7 : 12, 9, 6, (q) => 0.7 + q() * 0.9, 0.04);
        seme(ca, etat.leger ? 7 : 12, 8, 5, (q) => 0.05 + q() ** 3 * 0.34, 0.2);
      }
      pres(ep.pneu, 1, 5, () => 1, 0.22);
      pres(ep.baril, 1, 5, () => 1, 0.3);
      pres(ep.u_ferraille, 2, 5, () => 1, 0.04);
      pres(ep.caisse, 1, 5, () => 1, 0.16);
    }
  decorS = [
    ['piquet', pq],
    ['borne', bo],
    ['rocher', ro],
    ['arbre', ar],
    ['touffe', to],
    ['caillou', ca],
    ...Object.entries(ep),
  ];
  decorS = outre.dresse(ancre, E, etat.leger, decorS);
  carreFin(X0, Z0);
  brume();
  batiments();
  peupleZ();
  etiqC.forEach((e) => {
    e.b.remove();
    etiquettes.splice(etiquettes.indexOf(e), 1);
  });
  etiqC = autour(1).map((c) => {
    const [X, Z] = centre(c.x, c.y);
    return etiquette(
      new THREE.Vector3(X, sol(X, Z) + 6, Z),
      () => ouvre('case', c),
      vq(c) && c.z && c.etat === 'vue' ? I.zombie : null,
      M.nomCase(c),
      'case',
      c,
    );
  });
}
const ENB = {
  r_supermarche: ['SUPER MARCHÉ', 8.4, 1.2, -1, 5.35, 7.26],
  r_pharmacie: ['PHARMACIE', 5.6, 0.52, -1.2, 3.02, 4.25],
  r_hopital: ['HÔPITAL', 6.4, 1, 0, 8.35, 9.33],
  r_hotel: ['HÔTEL', 5.4, 0.95, -6.6, 8.2, 5.66, '#f2e4c4'],
};
const placeBat = (c) => {
  const [X, Z] = centre(c.x, c.y);
  return [X, Z - 13];
};
function batiments() {
  // seulement sur les cases déjà découvertes
  const V2n = new Set();
  for (const c of autour(loin()[0] + 1))
    if (c.bat && vq(c)) {
      const k = cle(c.x, c.y),
        n = c.bat.sable ? 'r_enfoui' : c.bat.m;
      V2n.add(k);
      const av = batis.get(k);
      if (av?.n === n) continue;
      if (av) ote(k);
      const [X, Z] = placeBat(c),
        o = pose(pieces[n] ? n : 'r_enfoui'),
        dd = n.replace('r_', 'p_in_');
      if (pieces[dd]) o.add(pose(dd));
      o.position.set(X, sol(X, Z) - 0.05, Z);
      const En = ENB[n];
      if (En) {
        const e = enseigne(...En.slice(0, 3), En[6]);
        e.position.set(...En.slice(3, 6));
        if (En[6]) e.rotation.z = pi / 2;
        o.add(e);
      }
      scene.add(o);
      poseBat(X, Z, [pieces[n] ? n : 'r_enfoui', dd]);
      o.updateMatrixWorld(true);
      const bx = new THREE.Box3().setFromObject(o),
        s = bx.getSize(new THREE.Vector3()),
        m = bx.getCenter(new THREE.Vector3());
      const z = zone(s.x, Math.min(s.y, 14), s.z, m.x, bx.min.y, m.z, 0, {
        ouvre: () => ouvre('case', c),
        nom: () => [c.bat.sable ? 'Bâtiment enseveli' : c.bat.n, M.nomCase(c)],
        forme: () => groupe(o),
      });
      batis.set(k, { n, o, z, h: s.y, c });
      if (av) {
        o.userData.sort = 0;
        o.userData.y = o.position.y;
        o.userData.h = s.y;
      }
    }
  for (const k of [...batis.keys()]) if (!V2n.has(k)) ote(k);
  outre.traces();
}
function ote(k) {
  const b = batis.get(k);
  oteEmprise('bat', ...placeBat(b.c));
  scene.remove(b.o);
  scene.remove(b.z);
  cibles.splice(cibles.indexOf(b.z), 1);
  batis.delete(k);
}
const MZ = new THREE.Matrix4(),
  QZ = new THREE.Quaternion(),
  PZ = new THREE.Vector3(),
  SZ = new THREE.Vector3(),
  tronc = new THREE.Frustum(),
  boule = new THREE.Sphere(new THREE.Vector3(), 1.6);
function bougeZombies(dt, t) {
  // de jour, ils errent sur place : quelques pas, une pause, jamais hors de leur case
  if (duel && (trajet || J.lieu !== 'dehors' || !horde.includes(duel.z) || !avanceCombat(duel, dt))) finDuel();
  animeGestes(dt);
  animeEffets(dt);
  trous(dt, fouilleurs(t));
  tronc.setFromProjectionMatrix(MZ.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const n = new Map(troupesZ.map((T) => [T, 0]));
  gensLa(citoyens.filter((c) => c.dehors && c.t.m.visible).map((c) => [c.pos.x, c.pos.z]));
  for (const z of horde) {
    const fige = z.mort || duel?.z === z;
    if (!fige && t > z.fin) {
      z.va = !z.va;
      z.fin = t + (z.va ? 5 + hasard() * 9 : 4 + hasard() * 12);
      if (z.va) {
        const a = hasard() * 6.28,
          d = hasard() * 6,
          [bx, bz] = ecarte(z.x0 + Math.sin(a) * d, z.z0 + Math.cos(a) * d, 0.6);
        z.but = Math.atan2(bx - z.x, bz - z.z);
        z.loin = Math.hypot(bx - z.x, bz - z.z);
      }
    }
    if (!fige) z.m += ((z.va ? 0 : 1) - z.m) * Math.min(1, dt * 2.2);
    if (!fige && z.va) {
      const but = longe(z.x, z.z, z.but),
        vite = but === z.but ? 0.9 : 2;
      z.cap += borne(tourne(but - z.cap), -dt * vite, dt * vite);
      const v = z.T.c.clips[z.marche].v * z.s * (1 - z.m) * dt,
        dr = Math.abs(tourne(but - z.cap)) < 1.2 ? 1 : 0.55;
      [z.x, z.z] = pasLibre(z.x, z.z, z.cap, v * dr);
      z.loin -= v;
      if (z.loin < 0) z.fin = Math.min(z.fin, t);
      z.pas += dt * (1 - z.m) * dr;
    }
    boule.center.set(z.x, sol(z.x, z.z) + 1, z.z);
    if (boule.center.distanceTo(cam.position) > loin()[2] || !tronc.intersectsSphere(boule)) continue;
    const i = n.get(z.T);
    if (i >= CAPZ) continue;
    n.set(z.T, i + 1);
    z.T.m.setMatrixAt(
      i,
      z.tombe != null
        ? poseMort(z, MZ)
        : MZ.compose(
            PZ.set(z.x, boule.center.y - 1.0 - (z.enfonce || 0), z.z),
            QZ.setFromAxisAngle(HAUTV, z.cap),
            SZ.setScalar(z.s),
          ),
    );
    z.anim
      ? z.T.anime(i, z.anim.a, z.anim.sa ?? t * 0.8 + z.ph, z.anim.b, z.anim.sb, z.anim.m)
      : z.T.anime(i, z.marche, z.pas, z.tombe != null ? 'mort' : z.repos, t * 0.8 + z.ph, z.m);
    z.T.teinte(i, z.col, z.gr);
    if (z.tombe == null && !z.enfonce) regard(z.T, i, MZ, z.gr);
  }
  for (const [T, k] of n) {
    T.m.count = k;
    T.m.visible = k > 0;
    T.m.instanceMatrix.needsUpdate = true;
  }
}
let solS = null;
const GENRE = { Rsc: 'u_planches', Food: 'u_vivres', Drug: 'u_vivres' };
function auSol() {
  if (solS) solS.forEach(oublie);
  solS = null;
  camps();
  if (J.lieu === 'ville' || (!J.x && !J.y)) return quitteSable();
  const c = M.ici(),
    [X, Z] = centre(c.x, c.y),
    P2 = {},
    L = c.sol.flatMap(([k, n]) => Array(Math.min(n, 3)).fill(k)).slice(0, 14);
  if (poseSable(L, X, Z)) return;
  L.forEach((k, i) => {
    const u = k === 'water' ? 'u_eau' : /metal|tube|plate/.test(k) ? 'u_ferraille' : GENRE[O[id(k)]?.c] || 'u_caisse',
      a = i * 1.9,
      x = X + 5.5 + Math.sin(a) * (1 + i * 0.13),
      z = Z + 7.5 + Math.cos(a) * (1 + i * 0.13);
    (P2[u] ||= []).push([x, sol(x, z) + 0.02, z, a * 3, 1]);
  });
  solS = Object.entries(P2).map(([n, p]) => serie(n, p));
}

/* ---------- Marcher de case en case : un trajet continu, vu de haut ---------- */
let trajet = null,
  rail = null;
const PORTE = [0, R + 6],
  arret = (x, y) => (!x && !y ? PORTE : [centre(x, y)[0] + 2, centre(x, y)[1] + 9]);
/* Le corps avance exactement de ce que ses pas parcourent : sinon les pieds glissent. On marche à l'allure naturelle, un peu pressée. */
const naturelle = (c) => corps[c.corpsN].clips[clipDe(c, c.marche)].v * c.taille,
  boite = (c) => [4, 6].includes(plaieDe(c)),
  allure = (c, v) => borne((boite(c) ? v * 0.66 : v) / naturelle(c), 1, 2.1);
function vaA(P2, fin, v = 1.75) {
  const L = P2.map((p) => new THREE.Vector2(...p)),
    s = [0];
  for (let i = 1; i < L.length; i++) s.push(s[i - 1] + L[i].distanceTo(L[i - 1]));
  trajet = { L, s, l: 0, fin, vite: allure(moi(), v) };
}
/* D'une case à l'autre : la caméra s'élève, on devine le personnage qui part, elle redescend sur la nouvelle case pendant qu'il y arrive */
const lisse3 = (a, b, x) => {
  const k = borne((x - a) / (b - a), 0, 1);
  return k * k * k * (k * (k * 6 - 15) + 10);
};
function envole(de, a, fin, o = {}) {
  const c = moi(),
    D = Math.hypot(a[0] - c.pos.x, a[1] - c.pos.z),
    u = [(a[0] - c.pos.x) / (D || 1), (a[1] - c.pos.z) / (D || 1)],
    s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));
  vol = null;
  rail = null;
  suivi = null;
  voulu = null;
  ctl.enabled = false;
  document.body.classList.add('envol');
  trajet = {
    envol: true,
    t: 0,
    d: o.d ?? borne(2.7 + D / 190, 3.3, 6.2),
    haut: o.haut ?? borne(46 + D * 0.3, 74, 170),
    D,
    u,
    a,
    s0,
    c0: ctl.target.clone(),
    vite: allure(c, 1.75),
    fin,
  };
}
function envol(dt) {
  const A = trajet,
    c = moi(),
    PAS = naturelle(c) * A.vite,
    k = (A.t = Math.min(1, A.t + dt / A.d));
  if (k > 0.5 && !A.pose) {
    A.pose = true;
    const l = Math.min(A.D / 2, PAS * A.d * 0.5);
    c.pos.x = A.a[0] - A.u[0] * l;
    c.pos.z = A.a[1] - A.u[1] * l;
  }
  if (A.D > 0.5) {
    const v = A.pose ? Math.min(PAS * c.elan * dt, Math.hypot(A.a[0] - c.pos.x, A.a[1] - c.pos.z)) : PAS * c.elan * dt;
    c.pos.x += A.u[0] * v;
    c.pos.z += A.u[1] * v;
    c.but = Math.atan2(A.u[0], A.u[1]);
  }
  c.pos.y = sol(c.pos.x, c.pos.z);
  const m = lisse3(0, 0.46, k),
    b = lisse3(0.5, 1, k),
    g = lisse3(0.1, 0.92, k),
    mix = (x, y, q) => x + (y - x) * q,
    th = Math.atan2(Math.sin(0.16 - A.s0.theta), Math.cos(0.16 - A.s0.theta)),
    y1 = sol(A.a[0], A.a[1]) + 2.5;
  ctl.target.set(mix(A.c0.x, A.a[0], g), mix(A.c0.y, y1, g), mix(A.c0.z, A.a[1], g));
  const s = new THREE.Spherical(
    mix(mix(A.s0.radius, A.haut, m), 18, b),
    mix(mix(A.s0.phi, 0.72, m), 1.37, b),
    A.s0.theta + th * g,
  );
  cam.position.setFromSpherical(s).add(ctl.target);
  cam.lookAt(ctl.target);
  if (k === 1) {
    trajet = null;
    ctl.enabled = true;
    document.body.classList.remove('envol');
    etatRail();
    A.fin?.();
  }
}
function avance(dt) {
  if (!trajet) return;
  if (trajet.envol) return envol(dt);
  const A = trajet,
    c = moi(),
    n = A.s.length - 1;
  A.l = Math.min(A.s[n], A.l + naturelle(c) * A.vite * c.elan * dt);
  let i = 1;
  while (i < n && A.s[i] < A.l) i++;
  const f = (A.l - A.s[i - 1]) / Math.max(0.001, A.s[i] - A.s[i - 1]),
    x = A.L[i - 1].x + (A.L[i].x - A.L[i - 1].x) * f,
    z = A.L[i - 1].y + (A.L[i].y - A.L[i - 1].y) * f;
  c.but = Math.atan2(A.L[i].x - A.L[i - 1].x, A.L[i].y - A.L[i - 1].y);
  c.pos.set(x, A.y ? A.y(x, z) : sol(x, z), z);
  if (A.l >= A.s[n]) {
    trajet = null;
    A.fin?.();
  }
}
const etatRail = (r = 18, phi = 1.37, th = 0.16, y = 2.5) => {
  rail = { r, phi, th, y, t: 0 };
  suivi = null;
  voulu = null;
};
function bouge(dx, dy) {
  if (REEL.actif) return refus('Pour avancer, cliquez une des flèches de la carte du jeu.');
  if (J.lieu !== 'dehors' || trajet) return;
  const c0 = M.ici(),
    v = carte.get(cle(J.x + dx, J.y + dy));
  if (!v) return refus('La carte s’arrête ici.');
  if (M.bloque(c0)) return refus(`${c0.z} zombies contrôlent la zone : vous ne pouvez pas partir.`);
  if (J.cache) return refus('Vous êtes cachée. Quittez d’abord votre cachette.');
  if (J.pa < 1) return refus('Vous n’avez plus de PA.');
  J.pa--;
  J.pas++;
  J.fuite = false;
  const de = arret(J.x, J.y);
  J.x += dx;
  J.y += dy;
  auSol();
  ouvre('dehors', null, 'garde');
  envole(de, arret(J.x, J.y), arrive);
  attendre.push([
    0.9,
    () => {
      const n = v.etat === 'inconnue';
      decor(J.x, J.y);
      if (v.etat !== 'vue') {
        leve(v);
        v.etat = 'vue';
        batiments();
        peupleZ();
        if (n) M.note('dehors', `Vous avez découvert la case ${M.nomCase(v)}.`);
      }
      for (const q of M.suite) {
        q.dehors = [J.x, J.y];
        q.act = { k: 'dehors-va' };
      }
      encore();
    },
  ]);
}
function arrive() {
  etatRail();
  auSol();
  if (J.pas === 10) dit('Vous commencez à avoir soif.');
  const c = M.ici();
  if (M.bloque(c)) dit(`${c.z} zombies contrôlent cette zone !`);
  encore();
}
function sortVille() {
  if (REEL.actif) return refus('Cela se fait avec les boutons du jeu : ouvrez la Grande Porte.');
  toutMontre();
  ferme();
  M.note('porte', 'Vous avez quitté la ville.');
  passePorte(() => ouvre('dehors', null, 'garde'));
}
function passePorte(fin) {
  const c = moi();
  if (c.act?.lieu) occupe.delete(c.act.lieu);
  if (dedans) sortirMaison();
  J.lieu = 'dehors';
  J.x = J.y = 0;
  J.pas = 0;
  c.dehors = [0, 0];
  c.act = null;
  c.pos.set(0, sol(0, R - 1.5), R - 1.5);
  c.cap = c.but = 0;
  c.elan = 0;
  retour = null;
  vole([7, 6, R + 21], [0, 1.4, R + 3], 2.2);
  vaA([[0, R - 1.5], PORTE], () => {
    etatRail(17, 1.3, 0.5);
    ancre = null;
    fin();
  });
  if (innerWidth > 1019) plie(true); // la carte du jeu est toujours là, dehors
  tiroir();
}
function rentre() {
  if (REEL.actif) return refus('Cela se fait avec les boutons du jeu : ouvrez la Grande Porte.');
  if (trajet) return;
  ferme();
  regagne([J.x, J.y], () => {
    M.note('porte', 'Vous êtes rentrée en ville.');
    ouvre('porte');
  });
}
function regagne([x, y], fin) {
  for (const q of M.suite) q.dehors = null;
  M.suite.length = 0;
  const c = moi(),
    entre = () => {
      vaA([PORTE, [0, R - 1.5]], () => {
        J.lieu = 'ville';
        c.dehors = null;
        J.x = J.y = 0;
        rail = null;
        c.act = { k: 'marche', s: chemin({ bouts: [[0, R - 3]] }, chezLui(c)), i: 0 };
        auSol();
        ancre = null;
        tiroir();
        fin();
      });
      etatRail(18, 1.2, 0.3);
    };
  if (x || y) envole(arret(x, y), PORTE, entre);
  else entre();
}
/* ---------- Vraie partie : la scène suit la case que la page du jeu affiche. Elle ne décide d'aucun pas et n'en demande aucun ---------- */
let suiteVol = null;
const reprend = () => {
  const v = suiteVol;
  suiteVol = null;
  if (v) suisDehors(v);
};
function suisDehors(v) {
  if (v.sort || v.pose || v.bouge) oublieCoup();
  if (trajet) {
    suiteVol = {
      ...v,
      bouge: v.bouge || suiteVol?.bouge || v.pose,
      tue: 0,
      zombies: true,
      carte: v.carte || suiteVol?.carte,
      sort: false,
    };
    return;
  }
  const c = M.ici(),
    m = moi(),
    monte = () => {
      corpsVus(c);
      horde = horde.filter((z) => z.c !== c);
      ancre = null;
      decor(J.x, J.y);
      auSol();
      for (const q of M.suite) q.act = { k: 'dehors-va' };
    },
    la = () => {
      etatRail();
      tiroir();
      reprend();
    };
  if (v.sort)
    return passePorte(() => {
      tiroir();
      reprend();
    });
  if (v.pose) {
    m.act = null;
    retour = null;
    const [x, z] = arret(J.x, J.y);
    m.pos.set(x, sol(x, z), z);
    m.but = m.cap = 0.4;
    monte();
    vol = null;
    ctl.target.set(x, sol(x, z) + 2.5, z);
    cam.position.set(x + 7, sol(x, z) + 9, z + 21);
    return la();
  }
  if (v.bouge) {
    envole(null, arret(J.x, J.y), la);
    attendre.push([0.9, monte]);
    return tiroir();
  }
  const coup = coupReel(v.tue);
  if (v.tue) {
    lanceCombat(true, coup);
    corpsVus(c);
  } else if (coup?.rate && !v.zombies) lanceCombat(false, coup);
  else if (v.zombies) {
    corpsVus(c);
    peupleZ();
  }
  if (v.carte) {
    ancre = null;
    decor(J.x, J.y);
  }
  auSol();
  tiroir();
}
REEL.dehors = suisDehors;
REEL.rentre = () => {
  const de = [Math.round(moi().pos.x / CASE), -Math.round((moi().pos.z - 9) / CASE)];
  if (trajet) {
    trajet = null;
    ctl.enabled = true;
    document.body.classList.remove('envol');
  }
  suiteVol = null;
  regagne(Math.max(Math.abs(de[0]), Math.abs(de[1])) ? de : [0, 0], () => {});
};

/* ---------- Ruine : on entre par la porte, le noir, puis un décor à part (ruine.js) ; dehors, le désert attend tel quel ---------- */
let ruine = false;
const joueurRuine = () => {
  const c = moi();
  return {
    corps: c.corpsN,
    marche: c.marche,
    tenue: [c.metier, 'porte', c.role],
    teinte: (T) => teinter(c, T),
    taille: c.taille,
    menu: () => plie(!document.body.classList.contains('menu')),
  };
};
function entreRuine() {
  if (REEL.actif) return refus('Cela se fait avec les boutons du jeu : ouvrez la Grande Porte.');
  const c = M.ici();
  if (J.pa < 1 || trajet || ruine || J.ruineFaite || J.blesse || M.bloque(c) || !visitable(c)) return;
  J.pa--;
  J.ruineFaite = true;
  J.lieu = 'ruine';
  ruine = true;
  ferme();
  plie(false);
  tiroir();
  const [X, Z] = placeBat(c);
  envole(
    null,
    [X, Z + 11.5],
    () => {
      etatRail(11, 1.2, 0, 1.6);
      vaA(
        [
          [X, Z + 11.5],
          [X, Z + 8.4],
        ],
        () => {},
      );
      attendre.push([
        0.7,
        () => {
          ctl.enabled = false;
          essaiAtmo.chaud.value = 0;
          $('#bulle').classList.remove('la');
          designe(null);
          interieur.entre(partieRuine(c, moi()), joueurRuine(), sortRuine).catch((e) => {
            console.error(e);
            interieur.arrete();
            sortRuine(false);
            refus('L’intérieur du bâtiment n’a pas pu être affiché.');
          });
        },
      ]);
    },
    { d: 2.8, haut: 34 },
  );
}
// Rappelé dans le noir, une fois la scène du désert remise en place
function sortRuine(force, t) {
  const c = M.ici(),
    [X, Z] = placeBat(c),
    m = moi();
  trajet = null;
  ruine = false;
  J.lieu = 'dehors';
  ctl.enabled = true;
  m.pos.set(X, sol(X, Z + 11.5), Z + 11.5);
  m.cap = m.but = 0;
  m.elan = 0;
  auSol();
  etatRail();
  envole(
    null,
    arret(c.x, c.y),
    () => {
      etatRail();
      ouvre('dehors', null, 'garde');
      if (t) dit(t);
    },
    { d: 2.8, haut: 34 },
  );
  tiroir();
}

// Vraie partie : ruine-reelle.js suit la page du jeu ; ici, seulement quitter le désert et y revenir
brancheExploration({
  joueur: joueurRuine,
  avant() {
    if (trajet) {
      trajet = null;
      document.body.classList.remove('envol');
    }
    J.lieu = 'ruine';
    ruine = true;
    ctl.enabled = false;
    essaiAtmo.chaud.value = 0;
    $('#bulle').classList.remove('la');
    designe(null);
    tiroir();
  },
  pose() {
    ferme();
    plie(false);
  },
  apres() {
    ruine = false;
    J.lieu = 'dehors';
    ctl.enabled = true;
    tiroir();
  },
});

/* ---------- Maisons, coins de métier, tombes : une série par modèle ---------- */
let quartier = [];
const cibles = [],
  etiquettes = [],
  feux = [],
  feuxFixes = [];
const SIEGE = 1.25;
const modele = (c) => 'm' + c.niveau + (c.vivant ? '' : c.ruine),
  allume = (c) => (c.vivant && c.enligne ? 1 : 0);
// Démo à découvrir : la maison d'un voisin que la page des citoyens n'a pas encore montrée
const pasVue = (c) => inconnu('citoyens') && c !== moi();
function refaire() {
  etiqMaisons();
  quartier.forEach(oublie);
  quartier = [];
  const L = new Map(),
    met = (n, p, f = 0) => {
      if (!L.has(n)) L.set(n, [[], []]);
      L.get(n)[0].push(p);
      L.get(n)[1].push(f);
    };
  feux.length = 0;
  let k = 0;
  for (const c of citoyens) {
    if (pasVue(c)) continue;
    const y = sol(c.x, c.z) + 0.03,
      f = allume(c);
    if (!c.trans) met(modele(c), [c.x, y, c.z, c.ry], f);
    if (c.vivant)
      for (const [n, x, z, t, e] of accessoires(c)) met(n, [x, sol(x, z), z, t, e], n === 'lanterne' ? f * 1.3 : f);
    if (c.vivant && !f && !c.dehors && !c.ailleurs && c !== moi() && !flane(c)) {
      const [x, z, a] = repos(c);
      met('caisse', [x - Math.sin(a) * 0.16, sol(x, z), z - Math.cos(a) * 0.16, a, SIEGE]);
    }
    if (!c.vivant) {
      const [px, pz] = versMonde(c, -0.98, c.niveau >= 7 ? 2.65 : c.niveau < 2 ? 0.9 : 1.55);
      if (c.niveau >= 2) met('tapis', [px, sol(px, pz), pz, c.ry]);
    }
    if (f) {
      const [fx, fz] = versMonde(c, -0.02, 3.9);
      feux.push([fx, 1.75, fz]);
    }
    if (!c.vivant) {
      const i = k++,
        tx = -9.6 + (i % 4) * 1.75,
        tz = -35.6 - Math.floor(i / 4) * 2.3;
      c.tombe = [tx, sol(tx, tz), tz, (((i * 37) % 7) - 3) * 0.04];
      met('tombe', c.tombe);
    }
  }
  feux.push(...feuxFixes);
  nappes(feux);
  for (const [n, [p, f]] of L) quartier.push(serie(n, p, { lueurs: f }));
  quartier = fusionne(quartier);
  useVille();
}
const useVille = () => libreA && !inconnu('citoyens') && use({ jour: J.jour, murs: MURS, citoyens, libre: libreA });
// Travaux : une ligne monte ; au-dessus l'ancien, en dessous le nouveau
const jeux = [];
const rienM = new THREE.MeshBasicMaterial({ visible: false });
function jeuCoupe() {
  let j = jeux.find((x) => !x.pris);
  if (!j) {
    const p = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
      n = p.clone();
    const fait = (pl) => {
      const m = new Map();
      return (x) => {
        if (x.isShaderMaterial) return rienM;
        if (!m.has(x)) {
          const k = x.clone();
          k.onBeforeCompile = x.onBeforeCompile;
          k.customProgramCacheKey = () =>
            'coupe' + (x === mats.terre || x === mats.sablon ? 'terre' : x === mats.toile ? 'toile' : '');
          k.clippingPlanes = [pl];
          k.clipShadows = true;
          if (x === mats.lueur) k.emissiveIntensity = 0.2;
          m.set(x, k);
        }
        return m.get(x);
      };
    };
    j = { p, n, dessous: fait(p), dessus: fait(n) };
    jeux.push(j);
  }
  j.pris = true;
  return j;
}
const enCours = [];
function transforme(c, agit, descend = false, duree = 2.3) {
  if (c.trans) return;
  const avant = modele(c),
    hA = HAUT[c.niveau];
  agit();
  const apres = modele(c),
    h = Math.max(hA, HAUT[c.niveau]) + 0.3;
  if (avant === apres) {
    refaire();
    return;
  }
  const j = jeuCoupe(),
    y = sol(c.x, c.z) + 0.03,
    a = pose(avant, descend ? j.dessous : j.dessus),
    b = pose(apres, descend ? j.dessus : j.dessous);
  for (const o of [a, b]) {
    o.position.set(c.x, y, c.z);
    o.rotation.y = c.ry;
    scene.add(o);
  }
  c.trans = { j, a, b, t: 0, h, y, descend, duree };
  enCours.push(c);
  refaire();
  nuage(c.x, c.z, 3.4, 26);
}
function travaux(dt) {
  for (let i = enCours.length - 1; i >= 0; i--) {
    const c = enCours[i],
      T = c.trans;
    T.t = Math.min(1, T.t + dt / T.duree);
    const k = T.t * T.t * (3 - 2 * T.t),
      y = T.y - 0.3 + (T.h + 0.3) * (T.descend ? 1 - k : k);
    T.j.p.set(V.set(0, -1, 0), y);
    T.j.n.set(V.set(0, 1, 0), -y);
    if (Math.random() < dt * 16) nuage(c.x, c.z, 3.6, 2, y);
    if (T.t === 1) {
      scene.remove(T.a, T.b);
      T.j.pris = false;
      c.trans = null;
      enCours.splice(i, 1);
      refaire();
    }
  }
  // { const but = k.fait / k.pa, av = k.vu; k.vu += borne(but - k.vu, -dt * .5, dt * .5); k.j.p.set(V.set(0, -1,
  // 0), k.y + .15 + k.vu * (k.h + .1)); if (k.vu !== av && Math.random() < dt * 20) nuage(k.x3, k.z3, 3.6, 2, k.y +
  // k.vu * k.h); if (k.vu >= 1) { dresse(k); nuage(k.x3, k.z3, 4.5, 40); } }
  for (const k of PARC)
    if (k.j) {
      const but = k.c.fait / k.c.pa,
        av = k.vu;
      k.vu += borne(but - k.vu, -dt * 0.5, dt * 0.5);
      k.j.p.set(V.set(0, -1, 0), k.y + 0.15 + k.vu * (k.h + 0.1));
      if (k.vu !== av && Math.random() < dt * 20) nuage(k.x3, k.z3, 3.6, 2, k.y + k.vu * k.h);
      if (k.vu >= 1) {
        dresse(k);
        nuage(k.x3, k.z3, 4.5, 40);
      }
    }
}

/* ---------- Ma maison : le toit s'ouvre pendant que la caméra descend, sans coupure ---------- */
const DANS = {
  haut: 1.32,
  M: [
    [0.9, 1],
    [-0.35, 2.1],
    [-0.8, 0.25],
    [-0.8, 0.25],
    [-0.85, 0.3],
  ],
  K: [
    [1.45, -0.3],
    [1.75, 1.15],
    [-1.08, -1.03],
    [-1.08, -1.03],
    [-0.98, -0.93],
  ],
  de: (t) => t[Math.min(4, moi().niveau)],
  get moi() {
    return DANS.de(DANS.M);
  },
  get coffre() {
    return DANS.de(DANS.K);
  },
};
let coupe = null;
function entrerMaison() {
  const c = moi();
  if (dedans) return;
  if (c.act?.lieu) occupe.delete(c.act.lieu);
  c.act = null;
  dedans = true;
  if (!retour) retour = vol?.fin || { p: cam.position.toArray(), v: ctl.target.toArray() };
  ouvreToit(c);
  const [x, z] = [c.x, c.z],
    y = sol(x, z),
    L = c.niveau > 5 ? 1.25 : 1;
  vole([...point(c, 1.6, 7.6 * L, y + 7.4 * L)], [x, y + 0.5, z], 2.1);
  dedansTemps = 0;
}
let dedansTemps = 0;
const point = (c, dx, dz, h) => {
  const [x, z] = versMonde(c, dx, dz);
  return [x, h, z];
};
function ouvreToit(c, y0) {
  if (c.trans?.a) {
    const T = c.trans;
    scene.remove(T.a, T.b);
    T.j.pris = false;
    enCours.splice(enCours.indexOf(c), 1);
  } // on entre pendant que la maison se transforme : elle est finie d'un coup
  if (coupe) {
    scene.remove(coupe.o, coupe.d);
    coupe.j.pris = false;
  }
  const h = HAUT[c.niveau] + 0.3,
    j = jeuCoupe(),
    o = pose(modele(c), j.dessous),
    d = pose('dans' + c.niveau);
  d.visible = false;
  for (const q of o.children) if (q.material === mats.noir || q.userData.noir) q.visible = false;
  const y = sol(c.x, c.z) + 0.03;
  for (const q of [o, d]) {
    q.position.set(c.x, y, c.z);
    q.rotation.y = c.ry;
    scene.add(q);
  }
  c.trans = { maison: true };
  coupe = { j, o, d, y, h, k: y0 ?? h, but: c.niveau < 2 ? h : DANS.haut /* rien à ouvrir avant le Taudis */ };
  j.p.set(V.set(0, -1, 0), y + coupe.k);
  refaire();
}
function sortirMaison() {
  if (!dedans) return;
  dedans = false;
  coupe.but = coupe.h;
  coupe.fin = true;
}
function toit(dt) {
  if (!coupe) return;
  const C = coupe,
    v = ((C.h + 0.4) / 1.5) * dt;
  if (dedans && vol && vol.t < 0.28 && !C.suite) return;
  C.k += borne(C.but - C.k, -v, v);
  C.j.p.set(V.set(0, -1, 0), C.y + C.k);
  C.d.visible = C.k < C.h - 0.02 || C.but < C.h || (moi().niveau < 2 && dedans);
  if (C.suite && C.k <= 0.02) {
    const c = moi();
    c.niveau = C.suite.n;
    nuage(c.x, c.z, 3.4, 26);
    const f = C.suite.fin;
    ouvreToit(c, 0.02);
    f?.();
    return;
  }
  if (C.fin && C.k >= C.h) {
    const c = moi();
    scene.remove(C.o, C.d);
    C.j.pris = false;
    coupe = null;
    c.trans = null;
    refaire();
  }
}
function niveau(c, n) {
  if (n === c.niveau) return;
  if (c === moi() && dedans && coupe) {
    coupe.but = 0;
    coupe.suite = {
      n,
      fin: () => {
        majZone(c);
        encore();
      },
    };
    nuage(c.x, c.z, 3.2, 20);
    return;
  }
  transforme(
    c,
    () => {
      c.niveau = n;
    },
    n < c.niveau,
  );
  majZone(c);
}
// Nom d'un joueur : son métier devant, son rôle public derrière (jamais autre chose)
const ROLES = { shaman: 'role_shaman', guide: 'role_guide', cata: 'role_cata' };
function nomme(b, c) {
  const i = (k, t) => {
    const x = el('img');
    x.src = k;
    x.alt = t;
    return x;
  };
  b.replaceChildren(
    ...[
      AFF.metiers && c.vivant && i(I['j_' + c.metier], M.metierDe(c)),
      !c.vivant && i(I.mort, 'Mort'),
      el('span', '', c.nom),
      AFF.metiers && c.vivant && ROLES[c.role] && i(S0.img(ROLES[c.role]), M.roleDe(c)),
    ].filter(Boolean),
  );
}
function etiqMaisons() {
  for (const c of citoyens)
    if (c.e) {
      c.e.p.y = sol(c.x, c.z) + HAUT[c.niveau] + 0.5;
      if (c !== moi()) {
        nomme(c.e.b, c);
        c.e.b.classList.toggle('morte', !c.vivant);
      }
      c.e.l = 0;
    }
}
function majZone(c) {
  if (c.e) c.e.p.y = sol(c.x, c.z) + HAUT[c.niveau] + 0.5;
  const z = c.zone,
    h = HAUT[c.niveau] + 0.4;
  z.scale.y = h / z.geometry.parameters.height;
  z.position.y = pasVue(c) ? -500 : h / 2;
  z.updateMatrixWorld();
}

/* ---------- Chantiers : un côté du rempart par branche, le bâtiment principal sur sa parcelle ---------- */
const eau = new THREE.MeshStandardMaterial({ color: '#1d4a55', roughness: 0.06, metalness: 0.1, envMapIntensity: 1.4 }),
  tEau = { value: 0 };
const onde = (m) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.t = tEau;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vE;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vE; uniform float t;')
      .replace(
        '#include <normal_fragment_maps>',
        'normal=normalize(normal+(viewMatrix*vec4(sin(vE.x*11.+t*1.7)+sin(vE.y*7.-t*1.1),0.,sin(vE.y*13.+t*1.3)+sin(vE.x*6.+t*.9),0.)).xyz*.035);',
      );
  };
  return m;
};
onde(eau);
const nappe = (r) => {
  const g = new THREE.CircleGeometry(r, 28),
    n = g.attributes.position.count;
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      Array.from({ length: n * 3 }, (_, i) => [0.06, 0.27, 0.33][i % 3]),
      3,
    ),
  );
  const o = new THREE.Mesh(g, mats.flot);
  o.rotation.x = -pi / 2;
  o.receiveShadow = true;
  return o;
};
function enseigne(texte, l, h, coul = '#4a2418') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / l);
  const x = c.getContext('2d');
  let t = Math.min(c.height * 0.62, 90);
  do {
    x.font = `400 ${t}px Rye, Nunito`;
    t -= 2;
  } while (x.measureText(texte).width > 470 && t > 12);
  x.fillStyle = coul;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(texte, 256, c.height * 0.53);
  x.globalCompositeOperation = 'destination-out';
  const r = alea(texte.length * 7);
  for (let i = 0; i < 160; i++) {
    x.globalAlpha = r() * 0.5;
    x.fillRect(r() * 512, r() * c.height, 3 + r() * 40, 1 + r() * 2);
  }
  const m = new THREE.CanvasTexture(c);
  m.colorSpace = THREE.SRGBColorSpace;
  m.anisotropy = 8;
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(l, h),
    new THREE.MeshStandardMaterial({
      map: m,
      transparent: true,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  o.receiveShadow = true;
  return o;
}
// L'enseigne se pose sur ce qu'elle a vraiment devant elle : aucune planche ne passe plus au travers des lettres
const rayE = new THREE.Raycaster();
function colle(o, e, l, h) {
  o.updateMatrixWorld(true);
  const D0 = new THREE.Vector3(0, 0, -1).transformDirection(o.matrixWorld),
    z0 = e.position.z,
    L = o.children.filter((q) => q !== e && q.isMesh && !q.material.transparent),
    k = o.getWorldScale(new THREE.Vector3()).x;
  let z = -9;
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 3; j++) {
      rayE.set(
        o.localToWorld(
          new THREE.Vector3(e.position.x + (i / 10 - 0.5) * l * 0.96, e.position.y + (j / 2 - 0.5) * h * 0.8, z0 + 0.3),
        ),
        D0,
      );
      rayE.far = 0.55 * k;
      const t = rayE.intersectObjects(L, false)[0];
      if (t) z = Math.max(z, z0 + 0.3 - t.distance / k);
    }
  if (z > -9) e.position.z = z + 0.025;
}
const ENS = {
  armurerie: ['ARMURERIE', 1.9, 0.42, 0, 2.75, 2.09],
  cantine: ['CANTINE', 2.1, 0.46, 0, 3.42, 2.64],
  suedois: ['MAGASIN SUÉDOIS', 2.5, 0.62, -1.15, 1.89, 1.29, '#1c4c94'],
  boucherie: ['BOUCHERIE', 1.8, 0.36, 0, 2.66, 0.78],
  esclavagistes: ['ESCLAVAGISTES', 1.36, 0.28, 0, 2.08, 0.755],
  animalerie: ['ANIMALERIE', 1.36, 0.3, -1.15, 1.89, 0.13],
};
// Les feux ouverts : [x, y, z, rayon, hauteur]
const FOYERS = {
  brasier: [0, 1.2, 0, 0.5, 1.9],
  feu_joie: [0, 0.15, 0, 1.05, 3.6],
  garde: [-3, 0.55, 2.6, 0.2, 0.75],
  laboratoire: [3, 0.06, 0.7, 0.34, 0.5],
  architectoire: [0, 0.08, 0.7, 0.34, 1],
};
let roue, nacelles, ballon, faisceau;
// Maisons en briques : le tuyau posé sur la cheminée ressemblait à un canon, ses sommets sont rentrés dans la souche
// Clôtures et pieux serrés contre les murs, château ramené à la taille du terrain : deux voisins au plus haut
// niveau ne se touchent pas
function resserre() {
  // les ruines (ruines-maisons.glb) sortent déjà resserrées
  for (const [n, L] of Object.entries(pieces))
    if (/^(m|dans)8$/.test(n)) L.forEach(({ g }) => g.scale(0.9, 1, 0.9));
    else if (/^m[5-7]$/.test(n))
      for (const { g } of L) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            z = p.getZ(i);
          if (z > 2.65 || z < -2.3) p.setXYZ(i, 0.23 + x * 0.887, p.getY(i), z > 0 ? z - 0.15 : z + 0.55);
          else if (x < -2.9 || x > 3.05) p.setXYZ(i, x < 0 ? x + 0.62 : x - 0.16, p.getY(i), 0.15 + z * 0.9);
        }
      }
}
function sansTuyau(g) {
  g.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  g.children
    .filter((n) => /^m[4-8]/.test(n.name))
    .forEach((n) =>
      n.traverse((o) => {
        const q = o.geometry?.attributes.position;
        if (!q) return;
        const inv = o.matrixWorld.clone().invert();
        for (let i = 0; i < q.count; i++) {
          p.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld);
          if (p.y > 3.67 && p.y < 4.6 && Math.hypot(p.x + 1.2, p.z + 0.7) < 0.27) {
            p.set(-1.2, 3.58, -0.7).applyMatrix4(inv);
            q.setXYZ(i, p.x, p.y, p.z);
          }
        }
      }),
    );
}
const PARC = [
  ['Tour de guet', ['tour'], 'S', 11.5, 10],
  ['Armurerie', ['armurerie'], 'S', 20.5, 4],
  ['Catapulte primitive', ['catapulte'], 'S', 29.5, 2.8],
  ['Phare', ['phare4'], 'S', -11.5, 12.4],
  ['Salle de garde', ['garde'], 'S', -20.5, 4.4],
  ['Décharge publique', ['decharge4'], 'S', -29.5, 2.2],
  ['Cantine centrale', ['cantine'], 'E', 11.5, 3.8],
  ['Crémato-Cue', ['cremato'], 'E', 20.5, 4.7],
  ['Poulailler', ['poulailler'], 'E', 29.5, 3],
  ['Potence', ['potence'], 'E', -11.5, 4.3],
  ['Laboratoire central', ['laboratoire'], 'E', -20.5, 4.4],
  ['Porcherie', ['porcherie'], 'E', -29.5, 2.7],
  ['Potager', ['potager'], 'O', 11.5, 2.4],
  ['Purificateur', ['purificateur'], 'O', 20.5, 4.4, [2.4, 0.5, 1.35, 0.53]],
  ['Douches', ['douches'], 'O', 29.5, 3.7],
  ['Derrick', ['derrick'], 'O', -11.5, 10.6],
  ['Espace nature des Ermites', ['ermites'], 'O', -20.5, 3.6],
  ["Source Purificatrice d'Âme", ['source'], 'N', 11.5, 3.6, [0, 0.72, 0, 1.12, '#2a7488']],
  ['Infirmerie', ['infirmerie'], 'N', 20.5, 4],
  ['Architectoire', ['architectoire'], 'N', 29.5, 4],
  ['Cinéma', ['cinema'], 'N', -20.5, 5.4],
  ['Sanctuaire', ['sanctuaire'], 'N', -29.5, 5.8],
  ['Grande roue de Grostas', ['roue_pied'], [1, 1], 0, 11.6],
  ['Montgolfière', ['ballon_pied', 'ballon'], [1, -1], 0, 11],
  ['Statue du Corbeau', ['statue4'], [-1, -1], 0, 5.4],
  ['Château de sable', ['chateau_sable'], [-1, 1], 0, 6.2],
].map(([n, m, s, x, h, eau2]) => ({ n, m, s, x, h, eau: eau2, coin: Array.isArray(s) ? s : null, c: ch(n) }));
// Les autres chantiers qui ont leur propre terrain : entre les maisons, à deux sur un terrain, sur la place, ou
// hors des murs.
// Les autres se fixent au rempart, à la porte ou sur le bâtiment dont ils dépendent.
// [nom, modèle, hauteur réelle, échelle si elle n'est pas de 1]
const GRANDS = [
    ['Manufacture', 'manufacture', 5.8, 0.82],
    ['Projet Éden', 'eden', 4.9, 0.82],
    ['Tour des Gardiens', 'tour_gardiens', 8.6, 0.82],
    ['Repaire des Éclaireurs', 'eclaireurs', 4.6, 0.82],
    ['Magasin suédois', 'suedois', 4, 0.82],
    ['Animalerie', 'animalerie', 3.3, 0.82],
    ['Réacteur soviétique', 'reacteur', 4.8, 0.82],
    ['Hamâme', 'hamame', 5.4, 0.98],
    ['Bassin', 'bassin', 2.6, 0.74],
    ["Thermes de l'Or bleu", 'thermes', 4.3, 0.82],
  ],
  PETITS = [
    ['Boucherie', 'boucherie', 2.9],
    ['Bureau des esclavagistes', 'esclavagistes', 3],
    ['Croix en chocolat', 'croix_chocolat', 3.7],
    ['Autel de la rédemption', 'autel', 3.8],
    ['Guillotine à Bokor', 'guillotine', 4.6],
    ['Brasier Sacrificiel', 'brasier', 4],
    null,
    ['Pluie bénite', 'pluie', 2.6],
    ['Détecteur à eau', 'detecteur_eau', 3.2],
    ['Pommier de l’Outre-Monde', 'pommier', 2.6],
  ],
  PLACES = [
    ['Feu de joie', 'feu_joie', 3.4, -7.6, 7.6],
    ['PMV géant', 'pmv', 8.7, 7.6, -7.6],
    ['Poupée vaudou XXL', 'poupee', 4.5, -7.6, -7.6],
  ],
  HORS = [
    ['Champs d’épouvantails', 'epouvantails', 2.6, 'E', 9, 1],
    ['Citrouilles ravagées', 'citrouilles', 3.3, 'E', -9, 1],
    ['Système de Pièges des Apprivoiseurs', 'pieges_chats', 2.8, 'O', 9, 1],
    ['Dernière chance', 'derniere_chance', 3, 'S', 12, 0.5],
    ['Canon à briques', 'canon_briques', 2.5, 'S', -12, 0.5],
    ['Lance-grenailles', 'lance_grenailles', 1.8, 'S', 18, 0.5],
    ['Canon brutal', 'canon_brutal', 2.3, 'S', -18, 0.5],
    ['Roquettes', 'roquettes', 2.4, 'E', 20, 0.5],
    ['Perforeuse', 'perforeuse', 2, 'E', -20, 0.5],
    ['Pluvio-canons', 'pluviocanons', 2.1, 'O', -6, 0.5],
    ['Pulvérisateur', 'pulverisateur', 2.6, 'O', -14, 0.5],
    ['Aqua-tourelles', 'aqua', 4, 'O', 25, 0.5],
    ['Monticules canons', 'monticules', 1.5, 'N', 6, 0.5],
    ['Scrutateur', 'scrutateur', 4, 'N', 14, 0.5],
    ['Feux d’artifice', 'artifice', 2, 'N', -8, 0.5],
  ];
const LARGES = Object.fromEntries(
  [
    'Potager',
    'Cinéma',
    'Derrick',
    'Laboratoire central',
    'Porcherie',
    'Poulailler',
    'Infirmerie',
    'Architectoire',
    'Château de sable',
    'Espace nature des Ermites',
  ]
    .map((n) => [n, 0.88])
    .concat([['Sanctuaire', 1.05]]),
); // un peu réduits : les plus larges prenaient deux terrains
function emprise(k) {
  const b = new THREE.Box3(),
    e = k.em ?? 1;
  k.m.forEach((n) => b.union(taillePiece(n)));
  k.l = Math.max(((b.max.x - b.min.x) / 2) * e, k.m[0] === 'roue_pied' ? 5.2 : 0);
  k.p = ((b.max.z - b.min.z) / 2) * e;
  k.cx = k.m[0] === 'roue_pied' ? 0 : ((b.min.x + b.max.x) / 2) * e;
  k.cz = ((b.min.z + b.max.z) / 2) * e;
  k.h = Math.max(k.h, b.max.y * e);
  if (!k.hors) k.e1 = Math.sqrt((k.l * k.p) / 10.8);
}
const surPlace = (k, x, z) => {
  const s = Math.sin(k.ry),
    c = Math.cos(k.ry);
  return [k.x3 + x * c + z * s, k.z3 - x * s + z * c];
};
function toutPlacer() {
  for (const k of PARC) {
    k.coin = null;
    k.em = LARGES[k.n];
    k.h *= k.em ?? 1;
    k.fixe = PLAN.C[k.c.n];
  }
  const droit = (t) => t.replace(/’/g, "'"),
    pose1 = ([n, m, h, em = 1], p, e, hors) => {
      const c = M.CH.find((k) => droit(k.n) === droit(n));
      if (!c) return console.warn('chantier ?', n);
      PARC.push({ n: c.n, m: [m], c, h: h * em, em, coin: null, e1: e, fixe: p, hors });
    },
    place = (n) => PLAN.C[M.CH.find((k) => droit(k.n) === droit(n))?.n];
  for (const L of [GRANDS, PETITS.filter(Boolean), PLACES])
    L.forEach((n) =>
      pose1(
        n.slice(0, 4).filter((v, i) => i < 3 || L === GRANDS),
        place(n[0]),
        1,
      ),
    );
  for (const [n, m, h, s, x, e] of HORS) {
    const [X, Z, ry] = surCote(s, x, R + (e < 1 ? 7.6 : 9.2));
    pose1([n, m, h], [X, Z, ry + pi], e, true);
  }
  PARC.forEach(emprise);
}
const parcelle = (K) => PARC.find((k) => k.c === K),
  icCh = (K) => 'c_' + K.i;
// Le sol trempé autour de l'autel de la Pluie bénite : sombre, luisant par plaques, posé sur le relief
let mouilleM = null;
function mouille(k) {
  if (!mouilleM) {
    const n = 128,
      A = new Uint8Array(n * n * 4),
      Q = new Uint8Array(n * n * 4),
      b = (u, v) => bruit(u + 40, v + 17),
      tex = (d) => {
        const t = new THREE.DataTexture(d, n, n);
        t.magFilter = t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        return t;
      };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1,
          v = ((j + 0.5) / n) * 2 - 1,
          d = Math.hypot(u, v) + (b(u * 2.6, v * 2.6) - 0.5) * 0.5 + (b(u * 9, v * 9) - 0.5) * 0.2,
          flaque = (1 - lisse(0.4, 0.72, d)) * lisse(0.5, 0.62, b(u * 4 + 9, v * 4)),
          o = (j * n + i) * 4;
        A[o + 1] = 255 * (1 - lisse(0.45, 0.84, d)) * (0.74 + 0.16 * flaque);
        Q[o + 1] = 255 * (0.86 - 0.34 * flaque);
      }
    mouilleM = new THREE.MeshPhysicalMaterial({
      color: '#24180d',
      specularIntensity: 0.15,
      alphaMap: tex(A),
      roughnessMap: tex(Q),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
  }
  const e = k.em ?? 1,
    G = new THREE.PlaneGeometry(4.3, 3.9, 18, 18).rotateX(-pi / 2),
    P = G.attributes.position,
    s = Math.sin(k.ry),
    c = Math.cos(k.ry);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) * e,
      z = (P.getZ(i) + 0.05) * e;
    P.setXYZ(i, x / e, (sol(k.x3 + x * c + z * s, k.z3 - x * s + z * c) + 0.015 - k.y) / e, z / e);
  }
  G.computeVertexNormals();
  const o = new THREE.Mesh(G, mouilleM);
  o.receiveShadow = true;
  return o;
}
function dresse(k) {
  // l'état d'une parcelle : vide, en travaux, finie
  if (k.o) scene.remove(k.o);
  if (k.j) {
    k.j.pris = false;
    k.j = null;
  }
  const o = (k.o = new THREE.Group());
  o.position.set(k.x3, k.y, k.z3);
  o.rotation.y = k.ry;
  scene.add(o);
  if (k.special) {
    k.special.forEach((s) => scene.remove(s));
    k.special = null;
    if (k.m[0] === 'roue_pied') roue = null;
    if (k.m[1]) ballon = null;
  }
  const K = k.c;
  if (!K.fait || (K.fait < K.pa && !M.ouvert(K)))
    k.vu = 0; // pas débloqué, ou aucun point mis : le terrain reste nu
  else if (K.fait < K.pa) {
    k.j = jeuCoupe();
    k.vu ??= K.fait / K.pa;
    for (const n of k.m) {
      const b = pose(n, k.j.dessous);
      b.scale.setScalar(k.em ?? 1);
      o.add(b);
    }
    const s = pose('echafaudage'),
      e = k.e1 ?? 1;
    s.scale.set(1.15 * e, Math.max(0.8 * e, Math.min(1.6, k.h / 4.6)), 1.12 * e);
    if (!k.hors) {
      const b = taillePiece('echafaudage');
      s.scale.x = (2 * k.l + 0.1) / (b.max.x - b.min.x);
      s.scale.z = (2 * k.p + 0.1) / (b.max.z - b.min.z);
      s.position.set(k.cx - ((b.min.x + b.max.x) / 2) * s.scale.x, 0, k.cz - ((b.min.z + b.max.z) / 2) * s.scale.z);
    }
    o.add(s);
  } else {
    k.vu = 1;
    for (const n of k.m)
      if (n !== 'ballon') {
        const b = pose(n);
        b.scale.setScalar(k.em ?? 1);
        if (n === 'thermes') {
          b.children.filter((q) => q.material === mats.eclat).forEach((q) => b.remove(q));
          b.add(thermes());
        }
        if (n === 'pluie') b.add(eauBenite(calme), mouille(k));
        o.add(b);
      }
    if (k.eau) {
      const [x, y, z, r, c] = k.eau,
        e = bassin(r, c ? { clair: '#4fa9bd', fond: '#17586c' } : {});
      e.position.set(x, y, z);
      o.add(e);
    }
    const E = ENS[k.m[0]];
    if (E) {
      const e = enseigne(...E.slice(0, 3), E[6]);
      e.position.set(...E.slice(3, 6));
      o.add(e);
      colle(o, e, E[1], E[2]);
    }
    {
      const b = troupeau(k);
      if (b) o.add(b);
    }
    if (k.m[0] === 'roue_pied') {
      const g = new THREE.Group(),
        w = pose('roue_tourne');
      w.position.y = 6.6;
      g.add(w);
      nacelles = pieces.nacelle.map(({ g: q, m }) => {
        const n = new THREE.InstancedMesh(q, m, 12);
        n.castShadow = n.receiveShadow = true;
        if (m === mats.lueur) for (let i = 0; i < 12; i++) n.setColorAt(i, new THREE.Color('#fff'));
        n.frustumCulled = false;
        g.add(n);
        return n;
      });
      g.position.copy(o.position);
      g.rotation.y = k.ry;
      scene.add(g);
      roue = w;
      k.special = [g];
    }
    if (k.m[1] === 'ballon') {
      ballon = pose('ballon');
      ballon.position.copy(o.position);
      ballon.userData.y = k.y + 1.2;
      scene.add(ballon);
      k.special = [ballon];
      const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#8a7650' }));
      l.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
      l.frustumCulled = false;
      scene.add(l);
      ballon.userData.l = l;
      ballon.userData.k = k;
      k.special.push(l);
    }
    if (k.m[0] === 'phare4') {
      faisceau = new THREE.Mesh(
        new THREE.ConeGeometry(9, 70, 28, 1, true).translate(0, -35, 0).rotateX(-pi / 2),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: { f: { value: 0 } },
          vertexShader:
            'varying float l; varying vec3 n,v; void main(){ l=length(position)/70.; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
          fragmentShader:
            'varying float l; varying vec3 n,v; uniform float f; void main(){ float a=pow(abs(dot(normalize(n),v)),1.6)*(1.-smoothstep(0.,1.,l))*.34*f; gl_FragColor=vec4(vec3(1.,.82,.5)*a,a); }',
        }),
      );
      faisceau.position.set(0, 9.35, 0);
      o.add(faisceau);
    }
  }
}
// La longue-vue et le scanner regardent le désert : on les accroche à la face de la tour tournée vers l'extérieur,
// et à sa voisine
const versDehors = (k, m) => {
  const a = tourne(Math.atan2(k.x3, k.z3) - k.ry),
    q = Math.round(a / (pi / 2));
  return ((q + (m === 'p_scanner' ? (a - (q * pi) / 2 < 0 ? -1 : 1) : 0)) * pi) / 2;
};
function lieuDe(K) {
  const p = parcelle(K);
  if (p) return p;
  if (AU_MUR.has(K.n)) return 'rempart';
  if (K.n === 'Mirage spirituel') return 'mirage';
  const a = SITES.get(K.n);
  if (a) return a;
  if (CHEZ[K.n]) return parcelle(ch(CHEZ[K.n][1]));
  if (K.b === 'Portail' || ENTREE[K.n]) return 'porte';
  if (RANGS[K.n] || PIED[K.n] || K.b === 'Muraille') return 'rempart';
  if (K.n === 'Pompe') return 'puits';
  if (K.n === 'Atelier') return 'atelier';
  if (K.n === 'Cimetière cadenassé') return 'cimetiere';
  return K.pere && !PIED[K.pere] && !PIED[ch(K.pere).pere] ? lieuDe(ch(K.pere)) : 'branche';
}

/* ---------- Chantiers rattachés : visibles sur le rempart, à la porte ou près de leur bâtiment, jamais sur un panneau ---------- */
const SITES = new Map(),
  LAMPES = [];
let am = { o: null, series: [], zones: [], tours: [], vu: new Map() },
  coinTas = [6, 9],
  libre = () => true;
const TERRAIN = [
  [-3.6, -2.85, 3.55, 3.2],
  [0.75, -3.2, 3.8, 0.1],
  [-3.5, 3.2, 3.05, 5.1],
]; // ce qu'occupe une maison au pire de ses niveaux
// Une place libre pour chacun, cherchée une fois pour toutes : toujours la même, que les autres soient construits
// ou non
const DIVERS = [];
let libreA = null; // distance d'un point à tout ce qui est posé en ville
// Le nom affiché est celui de la version la plus poussée déjà construite
const versionVue = (c) => Object.keys(VERSION_DE).find((n) => VERSION_DE[n] === c.n && ch(n) && fini(ch(n))) || c.n;
function placeAmeliorations() {
  const B = [],
    rect = (x, z, ry, l, p, dz = 0) =>
      B.push(x + Math.sin(ry) * dz, z + Math.cos(ry) * dz, Math.sin(ry), Math.cos(ry), l, p); // six nombres à la suite par rectangle : lu des millions de fois
  for (const c of citoyens)
    for (const [a, b, d, e] of TERRAIN) {
      const [x, z] = versMonde(c, (a + d) / 2, (b + e) / 2);
      rect(x, z, c.ry, (d - a) / 2, (e - b) / 2);
    }
  for (const c of citoyens) {
    const p = versMonde(c, 0.2, 5.5);
    rect(...p, c.ry, 1.3, 0.7);
  }
  for (const k of PARC)
    if (!k.hors) {
      rect(...surPlace(k, k.cx, k.cz), k.ry, k.l, k.p);
      rect(...surPlace(k, k.cx, k.cz + k.p + 0.6), k.ry, 0.7, 0.6);
    }
  rect(5.6, 3, 0.5, 1.95, 1.4);
  rect(8.4, 1.1, -0.5, 1.8, 1);
  rect(16, 0, -pi / 2, 3.9, 3);
  rect(-15.5, 0, pi / 2, 5.6, 4.4);
  rect(0, -6.5, 0, 3.6, 1.6);
  rect(-7, -37.2, 0, 4.1, 3.5);
  for (const [x, z, a, e] of PLAN.P)
    for (const d of [-2, 2]) rect(x + d * e * Math.cos(a), z - d * e * Math.sin(a), a, 0.5, 0.5);
  const loin = (x, z) => {
    let m = 99;
    for (let i = 0; i < B.length; i += 6) {
      const l = B[i + 4],
        p = B[i + 5],
        dx = x - B[i],
        dz = z - B[i + 1],
        q = m + l + p;
      if (dx * dx + dz * dz > q * q) continue;
      /* trop loin pour compter */ const s = B[i + 2],
        c = B[i + 3],
        u = Math.max(0, Math.abs(dx * c - dz * s) - l),
        v = Math.max(0, Math.abs(dx * s + dz * c) - p);
      m = Math.min(m, Math.sqrt(u * u + v * v));
    }
    return m;
  };
  const pas = (p) => {
    const [x, z] = versRuelle(...p).p,
      dx = x - p[0],
      dz = z - p[1];
    rect((x + p[0]) / 2, (z + p[1]) / 2, Math.atan2(dx, dz), 0.3, Math.hypot(dx, dz) / 2);
  }; // du seuil à la ruelle : on ne pose rien là où l'on passe
  for (const c of citoyens) pas(versMonde(c, 0.55, 5.3));
  for (const k of PARC) if (!k.hors) pas(surPlace(k, k.cx, k.cz + k.p + 0.5));
  for (const l of LIEUX) if (!l.an) pas(l.p.slice(0, 2));
  libreA = (x, z) => {
    let c = 1e4;
    for (let i = 0; i < DIVERS.length; i++) {
      const q = DIVERS[i],
        dx = q[0] - x,
        dz = q[2] - z,
        e = dx * dx + dz * dz;
      if (e < c) c = e;
    }
    return Math.min(99, Math.sqrt(c) - 0.5, loin(x, z));
  };
  libre = (x, z, r, voie = r) => norme(x, z) < R - 2.7 - r && distRuelle(x, z) >= voie && loin(x, z) >= r;
  const cherche = (X, Z, r) => {
    let mieux = null;
    for (let d = 0; d < 22; d += 0.4) {
      if (mieux && d > mieux.n) break;
      const n = Math.max(1, Math.round((d * 6.28) / 0.5));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * pi + d,
          x = X + Math.sin(a) * d,
          z = Z + Math.cos(a) * d;
        if (!libre(x, z, r)) continue;
        const note = d;
        if (!mieux || note < mieux.n) mieux = { n: note, x, z };
      }
    }
    return mieux;
  };
  for (const [n, [m, ou, r]] of Object.entries(PRES)) {
    const c = ch(n);
    if (!c) {
      console.warn('amélioration ?', n);
      continue;
    }
    const lieu = PLAN.C[c.n] || PLAN.C[VERSION_DE[c.n]];
    if (lieu) {
      const [x, z, ry] = lieu,
        b = taillePiece(m),
        s = Math.sin(ry),
        k = Math.cos(ry),
        X = (b.min.x + b.max.x) / 2,
        Z = (b.min.z + b.max.z) / 2;
      rect(x + X * k + Z * s, z - X * s + Z * k, ry, (b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2);
      if (m === 'p_souterraine' || m === 'p_galerie')
        rect(x + X * k + (b.max.z + 1.7) * s, z - X * s + (b.max.z + 1.7) * k, ry, 1.1, 1.7);
      /* rien devant une entrée de tunnel */ SITES.set(n, { n, c, m: [m], x3: x, z3: z, ry, y: sol(x, z), r });
      continue;
    }
    const p =
        ou === 'puits'
          ? [7, 3.6]
          : ou === 'atelier'
            ? [13, 0]
            : ou === 'banque'
              ? [-12.4, 0]
              : Array.isArray(ou)
                ? ou
                : (() => {
                    const k = parcelle(ch(ou));
                    return [k.x3 + Math.sin(k.ry) * 3.4, k.z3 + Math.cos(k.ry) * 3.4];
                  })(),
      q = cherche(...p, r);
    if (!q) {
      console.warn('pas de place :', n);
      continue;
    }
    rect(q.x, q.z, 0, r * 0.92, r * 0.92);
    const but = Array.isArray(ou) ? [0, 0] : p,
      ry =
        Array.isArray(ou) || Math.hypot(q.x, q.z) > PLACE
          ? normale(norme(q.x, q.z), Math.atan2(q.x, q.z)) + pi
          : Math.atan2(but[0] - q.x, but[1] - q.z) + pi;
    SITES.set(n, { n, c, m: [m], x3: q.x, z3: q.z, ry, y: sol(q.x, q.z), r });
  }
  {
    const q = cherche(6, 9, 1);
    if (q) {
      coinTas = [q.x, q.z];
      rect(q.x, q.z, 0, 0.9, 0.9);
    }
  }
  {
    let l = 3;
    PLAN.A.forEach(([i, j, w], e) => {
      const [ax, az] = PLAN.N[i],
        L = Math.hypot(PLAN.N[j][0] - ax, PLAN.N[j][1] - az),
        ux = (PLAN.N[j][0] - ax) / L,
        uz = (PLAN.N[j][1] - az) / L;
      for (let d = 0.6; d < L; d += 0.6) {
        l += 0.6;
        if (l < 8.5) continue;
        for (const c of e % 2 ? [1, -1] : [-1, 1]) {
          const x = ax + ux * d - uz * c * (w + 0.3),
            z = az + uz * d + ux * c * (w + 0.3);
          if (!libre(x, z, 0.3, 0.2) || LAMPES.some((q) => Math.hypot(q[0] - x, q[2] - z) < 7)) continue;
          LAMPES.push([x, sol(x, z), z, Math.atan2(uz * c, -ux * c)]);
          rect(x, z, 0, 0.3, 0.3);
          l = 0;
          break;
        }
      }
    });
  }
  for (const [n, [m, c, x, d, t = 0]] of Object.entries(DEHORS)) {
    const [X, Z, ry] = surCote(c, x, R + d);
    SITES.set(n, { n, c: ch(n), m: [m], x3: X, z3: Z, ry: ry + pi + t, y: calé(X, Z), hors: true });
  }
  for (const s of SITES.values()) {
    const t = taillePiece(s.m[0]);
    s.h = t.max.y;
  }
}
const calé = (x, z) =>
  Math.min(
    ...[
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].map(([a, b]) => solVu(x + a * 1.2, z + b * 1.2)),
  ) - 0.02;
const taillePiece = (n) => {
  const b = new THREE.Box3();
  for (const { g } of pieces[n]) {
    g.computeBoundingBox();
    b.union(g.boundingBox);
  }
  return b;
};
// Bande posée le long du rempart : profil [distance, hauteur, clarté], ouverte devant la porte
function ruban(profil, coul, m, plat) {
  const N = 420,
    a0 = Math.asin(5.6 / (R + 3)),
    P = [],
    C = [],
    I = [],
    r = alea(12),
    k = profil.length;
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((2 * pi - 2 * a0) * i) / N,
      bout = Math.min(1, Math.min(i, N - i) / 4);
    for (const [d, h, c] of profil) {
      const [x, z] = polaire(R + d + Math.sin(a * 37) * 0.05, a),
        y = sol(x, z) + (plat ? h : h * (0.35 + 0.65 * bout) + Math.sin(a * 61 + d * 5) * 0.04 * (h > 0.1));
      plat ? P.push(x, -z, y) : P.push(x, y, z);
      const q = c * (0.88 + r() * 0.24);
      C.push(coul[0] * q, coul[1] * q, coul[2] * q);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < k - 1; j++) {
      const a = i * k + j,
        b = a + k;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const u = [];
  for (let i = 0; i < P.length; i += 3) u.push(P[i] * 0.3, P[i + (plat ? 1 : 2)] * 0.3);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  if ((g.attributes.normal.getY(k * 9 + 2) < 0 && !plat) || (plat && g.attributes.normal.getZ(k * 9 + 1) < 0)) {
    for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    g.setIndex(I);
    g.computeVertexNormals();
  }
  const o = new THREE.Mesh(g, m);
  if (plat) o.rotation.x = -pi / 2;
  o.receiveShadow = true;
  o.castShadow = !plat;
  return o;
}
// Des places de 6 m bout à bout, à d mètres du rempart : les palissades se touchent même dans les virages
function anneau(d) {
  const P = [],
    a0 = Math.asin(5.8 / (R + d));
  let L = 0,
    v = null;
  const Q = [];
  for (let i = 0; i <= 1600; i++) {
    const a = a0 + ((2 * pi - 2 * a0) * i) / 1600,
      [x, z] = polaire(R + d, a);
    if (v) L += Math.hypot(x - v[0], z - v[1]);
    v = [x, z];
    Q.push([L, x, z]);
  }
  const n = Math.round(L / 5.95),
    au = (l) => Q.find((q) => q[0] >= l - 1e-6) || Q[Q.length - 1];
  for (let i = 0; i < n; i++) {
    const [, x0, z0] = au((L * i) / n),
      [, x1, z1] = au((L * (i + 1)) / n),
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    let ry = Math.atan2(-(z1 - z0), x1 - x0);
    if (Math.sin(ry) * x + Math.cos(ry) * z < 0) ry += pi;
    P.push([x, sol(x, z), z, ry, 1]);
  }
  return P;
}
function dresseAmeliorations() {
  am.series.forEach(oublie);
  if (am.o) {
    scene.remove(am.o);
    am.o.traverse((x) => {
      if (x.userData.ruban) x.geometry.dispose();
    });
  }
  am.zones.forEach((z) => {
    scene.remove(z);
    const i = cibles.indexOf(z);
    if (i >= 0) cibles.splice(i, 1);
  });
  battants.forEach((b) => b.children.filter((x) => x.userData.blindage).forEach((x) => b.remove(x)));
  am = { o: new THREE.Group(), series: [], zones: [], tours: [], vu: new Map() };
  scene.add(am.o);
  const F = (n) => {
      const k = ch(n);
      return k && fini(k);
    },
    met = (n, p, y = 0, o = am.o) => {
      const q = pose(n);
      q.position.set(p[0], p[1] + y, p[2]);
      q.rotation.y = p[3];
      o.add(q);
      return q;
    },
    suite = (n, L, K) => {
      if (L.length) {
        am.series.push(serie(n, L));
        if (K) voit(K, ...L.map((p) => [n, p]));
      }
    },
    voit = (K, ...L) => am.vu.set(K, [...(am.vu.get(K) || []), ...L]),
    dehors = (p, d) => {
      const x = p[0] + Math.sin(p[3]) * d,
        z = p[2] + Math.cos(p[3]) * d;
      return [x, sol(x, z), z, p[3], 1];
    };
  const clic = (K, n, p, la) => {
    const b = taillePiece(n),
      z = zone(b.max.x - b.min.x, b.max.y - Math.max(0, b.min.y), b.max.z - b.min.z, p[0], p[1], p[2], p[3], {
        ouvre: () => ouvreCh(K, la),
        nom: () => [K.n, fini(K) ? '' : `${K.fait} / ${K.pa} PA`],
        forme: () => ({ posees: [[n, p]] }),
        la,
      });
    if (la?.dedans) {
      const q = (b.min.z + b.max.z) / 2;
      z.position.x += Math.sin(p[3]) * q;
      z.position.z += Math.cos(p[3]) * q;
      z.updateMatrixWorld();
    }
    am.zones.push(z);
  };
  // le long du rempart
  const n = MURS.length,
    coins = [pi / 4, -pi / 4, (3 * pi) / 4, (-3 * pi) / 4].map(
      (a) =>
        MURS.reduce(
          (m, p, i) => {
            const e = Math.abs(tourne(Math.atan2(p[0], p[2]) - a));
            return e < m[1] ? [i, e] : m;
          },
          [0, 9],
        )[0],
    ),
    creux = F('Oubliettes'),
    tour = F('Bastion');
  const LOIN = {},
    rangee = (d) => (LOIN[d] ??= anneau(d));
  const caches = new Set(
    REMPLACE.flatMap((c) => {
      const i = c.findIndex(F);
      return i < 0 ? [] : c.slice(i + 1);
    }),
  );
  for (const [n2, m2] of Object.entries(AMEL))
    if (ameliorations[m2]) ameliorations[m2].visible = F(n2) && !caches.has(n2);
  for (const [nom, L] of Object.entries(RANGS))
    if (F(nom) && !caches.has(nom))
      for (const [m, quels, d = 0, t = 0] of L) {
        const P = d ? rangee(d) : MURS,
          L2 = P.filter(
            (_, i) =>
              (quels === 'coins' ? coins.includes(i) : quels(i, P.length)) &&
              !(m === 'p_pieux' && creux && i % 7 === 3) &&
              !(tour && (m === 'w_scies' || m === 'w_pointes') && coins.includes(i)),
          ).map((p) => (t ? [p[0], p[1], p[2], p[3] + t, 1] : p));
        suite(m, L2, nom);
        if (d) L2.forEach((p) => clic(ch(nom), m, p, p));
      }
  const pied = (i, d = 0.9) => {
    const [x, , z, ry] = MURS[i];
    return Object.assign([x, sol(x - Math.sin(ry) * d, z - Math.cos(ry) * d), z, ry, 1], { dedans: true });
  };
  for (const [nom, L] of Object.entries(PIED))
    if (F(nom))
      for (const [m, pans] of L) {
        const L2 = pans.map((i) => pied(i));
        suite(m, L2, nom);
        L2.forEach((p) => clic(ch(nom), m, p, p));
      }
  if (F('Grand fossé')) {
    const o = ruban(
      [
        [2.15, -0.05, 0.9],
        [2.4, 0.42, 1.05],
        [2.62, 0.4, 0.95],
        [2.8, 0.05, 0.3],
        [3.2, 0.03, 0.2],
        [3.7, 0.05, 0.3],
        [3.9, 0.4, 0.95],
        [4.12, 0.44, 1.05],
        [4.5, -0.05, 0.9],
      ],
      [1.02, 0.78, 0.6],
      mats.sable,
    );
    o.userData.ruban = true;
    am.o.add(o);
  }
  if (F('Douves')) {
    const o = ruban(
      [
        [2.66, 0.24, 0.8],
        [3.2, 0.24, 1.1],
        [3.86, 0.24, 0.8],
      ],
      [0.085, 0.115, 0.06],
      mats.flot,
      true,
    );
    o.userData.ruban = true;
    am.o.add(o);
  }
  // la porte
  for (const [nom, L] of Object.entries(ENTREE))
    if (F(nom) && !caches.has(nom))
      for (const [m, x, d] of L) {
        const p = [x, d > 6 ? calé(x, R + d) : sol(x, R + d) - (d ? 0 : 0.02), R + d, 0];
        met(m, p);
        voit(nom, [m, p]);
        if (d && m !== 'p_rideau') clic(ch(nom), m, p);
        if (m === 'p_tourniquet_pied') am.tours.push(met('p_tourniquet', p));
      }
  if (F('Blindage d’entrée'))
    battants.forEach((b, i) => {
      const q = pose(i ? 'blindage_d' : 'blindage_g');
      q.userData.blindage = true;
      b.add(q);
    });
  // monceaux et pièges provisoires, loin devant le rempart
  const T4 = [0.8, 2.3, -0.8, -2.3].map((a) => {
    const [x, z] = polaire(R + 15, a);
    return [x, calé(x, z), z, normale(R, a)];
  });
  for (const [nom, m] of Object.entries(TAS))
    if (F(nom)) {
      suite(m, T4, nom);
      T4.forEach((p) => clic(ch(nom), m, p, p));
    }
  if (F('Guérilla')) {
    const L = [0.5, 1.2, 1.9, 2.7, -0.5, -1.2, -1.9, -2.7].map((a) => {
      const [x, z] = polaire(R + 13, a);
      return [x, calé(x, z), z, normale(R, a)];
    });
    suite('p_guerilla', L, 'Guérilla');
    L.forEach((p) => clic(ch('Guérilla'), 'p_guerilla', p, p));
  }
  // accrochés à leur bâtiment
  for (const [nom, [m, pere, x, y, z, t = 0]] of Object.entries(CHEZ))
    if (F(nom)) {
      const k = parcelle(ch(pere));
      if (!k?.c.fait) continue;
      const ry = k.ry + (pere === 'Tour de guet' ? versDehors(k, m) : 0),
        s = Math.sin(ry),
        c = Math.cos(ry),
        X = k.x3 + x * c + z * s,
        Z = k.z3 - x * s + z * c,
        p = [X, y ? k.y + y : sol(X, Z), Z, ry + t];
      met(m, p);
      voit(nom, [m, p]);
      clic(ch(nom), m, p);
    }
  // isolés ; tant qu'ils ne sont pas finis, leurs matériaux attendent sur place
  for (const s of SITES.values()) {
    const p = [s.x3, s.y, s.z3, s.ry];
    s.o = null;
    if (caches.has(s.n)) continue;
    if (fini(s.c)) {
      s.o = met(s.m[0], p);
      clic(s.c, s.m[0], p);
    } else if (s.c.fait) {
      s.o = new THREE.Group();
      s.o.position.set(...p);
      s.o.rotation.y = s.ry;
      const av = [...SITES.values()].some((q) => q !== s && q.x3 === s.x3 && q.z3 === s.z3 && fini(q.c));
      if (av) {
        const b = pose('echafaudage'),
          t = taillePiece('echafaudage'),
          e = 3 / (t.max.x - t.min.x);
        b.scale.set(e, Math.min(1, s.h / t.max.y), 3 / (t.max.z - t.min.z));
        s.o.add(b);
      } // l'ancienne version reste debout dans l'échafaudage de la nouvelle
      for (const [q, x, z, t] of [
        ['u_planches', 0, av ? 1.75 : 0, 0.2],
        ['u_caisse', av ? 0.9 : 0.5, av ? 1.7 : 0.45, 1],
      ]) {
        const b = pose(q);
        b.position.set(x, 0.02, z);
        b.rotation.y = t;
        s.o.add(b);
      }
      am.o.add(s.o);
      clic(s.c, 'u_planches', p);
    }
  }
  // la ville souterraine descend sous le sable : le sol est percé à l'entrée de son escalier, dans le repère de la
  // pièce [x0, x1, z0, z1]
  {
    const s = SITES.get('Ville souterraine'),
      o = s && fini(s.c) && !caches.has(s.n);
    fosse.b.value.set(...(o ? [-0.77, 0.77, -1.95, 1.36] : [1, 0, 1, 0]));
    if (o) {
      fosse.a.value.set(s.x3, s.z3, Math.sin(s.ry), Math.cos(s.ry));
      met('p_souterrain_bas', [s.x3, s.y, s.z3, s.ry]);
    }
  }
  // sur le rempart ou à la porte, un ouvrage commencé se reconnaît à ses matériaux posés au pied du mur
  M.CH.forEach((K) => {
    if (!K.fait || fini(K) || parcelle(K) || SITES.has(K.n) || K.n === 'Atelier' || K.n === 'Pompe') return;
    const mur = lieuDe(K) === 'rempart' || lieuDe(K) === 'porte',
      k = CHEZ[K.n] && parcelle(ch(CHEZ[K.n][1])),
      p = PIED[K.n]
        ? Object.assign(dehors(MURS[PIED[K.n][0][1][0]], -1), { dedans: true })
        : mur
          ? dehors(MURS[((K.no * 7 + 2) % 9) + (K.no % 2 ? n - 10 : 0)], 1.35)
          : k
            ? dehors([k.x3, 0, k.z3, k.ry], 3.6)
            : [coinTas[0], sol(...coinTas), coinTas[1], K.no];
    for (const [q, u, t] of [
      ['u_planches', 0, 0.1],
      ['u_caisse', 1.3, 0.7],
    ])
      met(q, [p[0] + Math.cos(p[3]) * u, p[1] + 0.02, p[2] - Math.sin(p[3]) * u, p[3] + t]);
    voit(K.n, ['u_planches', p]);
    clic(K, 'u_planches', p);
  });
  if (F('Cimetière cadenassé')) met('p_cimetiere', [-7, sol(-7, -37.2), -37.3, 0]);
  if (objs.pompe) objs.pompe.visible = F('Pompe');
  mirage.la = F('Mirage spirituel');
  // toute la ville
  const viv = citoyens.filter((c) => c.vivant);
  if (F('Habitations fortifiées'))
    voit(
      'Habitations fortifiées',
      ...viv.map((c) => {
        const [n, x, z, t] = accessoires(c)[2];
        return [n, [x, sol(x, z), z, t]];
      }),
    );
  for (const l of LAMPES) {
    const i = feuxFixes.indexOf(l.f);
    if (i >= 0) feuxFixes.splice(i, 1);
  }
  if (F('Éclairage public')) {
    suite('p_lampadaire', LAMPES, 'Éclairage public');
    for (const l of LAMPES)
      feuxFixes.push((l.f ??= [l[0] + Math.sin(l[3]) * 0.62, l[1] + 2.7, l[2] + Math.cos(l[3]) * 0.62]));
  }
}
function depot() {
  // la décharge : un tas fait des vrais objets du désert, allégés, à demi enfouis, réunis par matière
  const r = alea(17),
    tas = new Map(),
    sac = (m) => {
      if (!tas.has(m)) tas.set(m, { p: [], n: [], u: [], c: [], i: [] });
      return tas.get(m);
    };
  const h = (x, z) => {
    const v = Math.hypot(x / 3.4, z / 2.6);
    return v > 1
      ? -0.05
      : 1.3 * (1 - v * v) ** 1.15 +
          Math.sin(x * 2.3 + z) * Math.sin(z * 2.9 - x * 0.7) * 0.16 * (1 - v) +
          Math.sin(x * 7 + z * 3) * Math.sin(z * 8 - x * 2) * 0.035 * (1 - v);
  };
  const allege = (g, pas) => {
    const P = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv,
      C = g.attributes.color,
      m = new Map(),
      v = [],
      ou = [],
      I = [],
      q = (x, k) => Math.round(x * k);
    for (let i = 0; i < P.count; i++) {
      const n = [N.getX(i), N.getY(i), N.getZ(i)],
        u = [U.getX(i), U.getY(i)],
        c = pas
          ? [
              q(P.getX(i), 1 / pas),
              q(P.getY(i), 1 / pas),
              q(P.getZ(i), 1 / pas),
              q(u[0], 5),
              q(u[1], 5),
              q(n[0], 0.9),
              q(n[1], 0.9),
              q(n[2], 0.9),
            ].join()
          : i;
      let k = m.get(c);
      if (k === undefined) {
        m.set(c, (k = v.length));
        v.push({
          p: [P.getX(i), P.getY(i), P.getZ(i)],
          n: [0, 0, 0],
          u,
          c: C ? [C.getX(i), C.getY(i), C.getZ(i)] : [1, 1, 1],
        });
      }
      n.forEach((x, a) => {
        v[k].n[a] += x;
      });
      ou.push(k);
    }
    const J = g.index;
    for (let i = 0; i < J.count; i += 3) {
      const a = ou[J.getX(i)],
        b = ou[J.getX(i + 1)],
        c = ou[J.getX(i + 2)];
      if (a !== b && b !== c && a !== c) I.push(a, b, c);
    }
    return { v, I };
  };
  const cache = {},
    peint = new Map(),
    matiere = (m) => {
      if (m.vertexColors) return m;
      if (!peint.has(m)) {
        const k = m.clone();
        k.vertexColors = true;
        peint.set(m, k);
      }
      return peint.get(m);
    },
    gris = (m) => {
      if (!peint.has(m.uuid)) {
        const k = m.clone();
        k.onBeforeCompile = (s) => {
          s.fragmentShader = s.fragmentShader.replace(
            '#include <map_fragment>',
            '#include <map_fragment>\ndiffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(.8, .35, .3)));',
          );
        };
        k.customProgramCacheKey = () => 'fut';
        peint.set(m.uuid, k);
      }
      return peint.get(m.uuid);
    },
    PAS = { pneu: 0.075, baril: 0.085, caisse: 0.11, bidon: 0.1 };
  const met = (n, x, z, s, e, rx, ry, rz, t, autre) => {
    const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      L = (cache[n] ??= pieces[n].map((p) => ({ ...allege(p.g, PAS[n]), m: matiere(p.m) })));
    let bas = 9,
      haut = -9;
    for (const { v } of L)
      for (const { p } of v) {
        const y = V.set(...p).applyQuaternion(Q).y * s;
        bas = Math.min(bas, y);
        haut = Math.max(haut, y);
      }
    const y0 = h(x, z) - bas - e * (haut - bas);
    for (const { v, I, m } of L) {
      const T = sac(autre ? gris(m) : m),
        b = T.p.length / 3;
      for (const w of v) {
        V.set(...w.p)
          .applyQuaternion(Q)
          .multiplyScalar(s);
        const X = V.x + x,
          Y = V.y + y0,
          Z = V.z + z,
          k = 0.5 + 0.5 * lisse(0, 0.3, Y - h(X, Z));
        T.p.push(X, Y, Z);
        V.set(...w.n)
          .applyQuaternion(Q)
          .normalize();
        T.n.push(V.x, V.y, V.z);
        T.u.push(...w.u);
        T.c.push(...w.c.map((q, a) => Math.min(1, q * t[a] * k)));
      }
      for (const q of I) T.i.push(q + b);
    }
  };
  const FUTS = [
      [[1, 0.82, 0.7]],
      [[0.7, 0.6, 0.52]],
      [[0.62, 0.26, 0.12], 1],
      [[0.4, 0.19, 0.1], 1],
      [[0.16, 0.36, 0.5], 1],
      [[0.3, 0.42, 0.2], 1],
      [[0.8, 0.62, 0.3], 1],
      [[0.6, 0.58, 0.54], 1],
    ],
    N = [
      'pneu',
      'baril',
      'u_ferraille',
      'caisse',
      'pneu',
      'u_planches',
      'bidon',
      'u_ferraille',
      'baril',
      'pneu',
      'u_caisse',
      'u_ferraille',
    ],
    ordre = [];
  while (ordre.length < 82) {
    const L = [...N];
    while (L.length) ordre.push(L.splice(Math.floor(r() * L.length), 1)[0]);
  }
  for (let i = 0; i < 82; i++) {
    const n = ordre[i],
      a = i * 2.4 + r() * 0.5,
      d = 2.85 * Math.sqrt((i + 0.3) / 82),
      x = Math.sin(a) * d * 1.12,
      z = Math.cos(a) * d * 0.8,
      c = 0.6 + r() * 0.4,
      fut = FUTS[Math.floor(r() * 8)],
      t = n === 'baril' ? fut[0] : n === 'pneu' ? [1.5 * c, 1.35 * c, 1.15 * c] : [c, c * 0.95, c * 0.88],
      plat = r() < 0.55,
      p = () => (r() - 0.5) * 0.7;
    met(
      n,
      x,
      z,
      0.85 + r() * 0.4,
      0.16 + r() * 0.24,
      n === 'pneu'
        ? (plat ? 1.57 : 0.5) + p() * 0.7
        : (n === 'baril' || n === 'bidon') && plat
          ? 1.57 + p() * 0.5
          : p(),
      r() * 6.3,
      p(),
      t,
      n === 'baril' && fut[1],
    );
  }
  const T = sac(mats.beton),
    nr = 16,
    nq = 48,
    b = T.p.length / 3;
  for (let j = 0; j <= nr; j++)
    for (let i = 0; i <= nq; i++) {
      const q = (i / nq) * pi * 2,
        v = j / nr,
        k = 1 + (0.09 * Math.sin(q * 3 + 1) + 0.06 * Math.sin(q * 7) + 0.03 * Math.sin(q * 13 + 2)) * v,
        x = Math.sin(q) * 3.4 * v * k,
        z = Math.cos(q) * 2.6 * v * k,
        y = j === nr ? -0.06 : Math.max(0.012, h(x, z)),
        g = 0.5 + 0.5 * Math.sin(x * 5.1 + z * 2.3) * Math.sin(z * 4.7 - x * 1.9),
        f = lisse(0.62, 0.97, v + 0.06 * Math.sin(q * 9 + x * 4));
      T.p.push(x, y, z);
      const e = 0.06,
        nx = h(x - e, z) - h(x + e, z),
        nz = h(x, z - e) - h(x, z + e),
        l = v > 0.93 ? 9 : Math.hypot(nx, nz, e * 2);
      T.n.push(v > 0.93 ? 0 : nx / l, v > 0.93 ? 1 : (e * 2) / l, v > 0.93 ? 0 : nz / l);
      T.u.push(x / 1.8, z / 1.8);
      [
        [0.4, 0.86],
        [0.27, 0.66],
        [0.16, 0.35],
      ].forEach(([s, c]) =>
        T.c.push(s * (0.6 + 0.8 * g + 0.25 * Math.sin(x * 17 + z * 11) * Math.sin(z * 19 - x * 13)) * (1 - f) + c * f),
      );
      if (j < nr && i < nq) {
        const a = b + j * (nq + 1) + i,
          d = a + nq + 1;
        T.i.push(a, d, a + 1, a + 1, d, d + 1);
      }
    }
  pieces.decharge4 = [...tas].map(([m, T]) => {
    const g = new THREE.BufferGeometry();
    [
      ['position', T.p, 3],
      ['normal', T.n, 3],
      ['uv', T.u, 2],
      ['color', T.c, 3],
    ].forEach(([k, L, n]) => g.setAttribute(k, new THREE.Float32BufferAttribute(L, n)));
    g.setIndex(T.i);
    return { g, m };
  });
}
const auDessus = (k) => (k.c.fait ? k.h : 1.7) + 0.7; // hauteur de l'étiquette
function chantiers() {
  for (const k of PARC) {
    [k.x3, k.z3, k.ry] = k.fixe;
    k.y = sol(k.x3, k.z3) + 0.02;
    dresse(k);
    const [zx, zz] = k.hors ? [k.x3, k.z3] : surPlace(k, k.cx, k.cz);
    k.zone = zone(k.hors ? 7.2 * k.e1 : 2 * k.l, k.c.fait ? k.h : 1.4, k.hors ? 6 * k.e1 : 2 * k.p, zx, 0, zz, k.ry, {
      ouvre: () => k.c.fait && ouvreCh(k.c),
      actif: () => !!k.c.fait,
      nom: () =>
        k.c.fait && [versionVue(k.c), fini(k.c) ? '' : !k.c.fait ? 'à construire' : `${k.c.fait} / ${k.c.pa} PA`],
      forme: () => forme(k.c),
    });
    k.zone.raycast = function (r, t) {
      if (k.c.fait || M.ouvert(k.c)) THREE.Mesh.prototype.raycast.call(this, r, t);
    }; // plan inconnu : rien à survoler
    const l = etiquette(
      new THREE.Vector3(k.x3, auDessus(k), k.z3),
      () => ouvreCh(k.c),
      icone(icCh(k.c)),
      k.n,
      'chantier',
      k.c,
    );
    l.zone = k.zone;
    k.e = l;
    if (k.c.fait && !k.hors) {
      const [x, z] = surPlace(k, k.cx, k.cz + k.p + 0.5);
      LIEUX.push({
        an: 1,
        p: [x, z, k.ry + pi],
        n: !fini(k.c) ? `travaille au chantier « ${k.n} »` : `s’arrête devant « ${k.n} »`,
        g: !fini(k.c) ? 'work_mid' : null,
      });
    }
  }
}
// Les morts de la nuit : chaque jour passé laisse des zombies abattus et des mares sombres au pied du rempart
let jourVu = null,
  morts = [],
  mares = null;
const TACHE = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    r = alea(77);
  x.fillStyle = '#fff';
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28,
      d = 38 * r() ** 0.8,
      q = i < 26 ? 9 + r() * 13 : 1 + r() * 4,
      e = i < 26 ? d * 0.7 : d * 1.55;
    x.globalAlpha = 0.55 + r() * 0.45;
    x.beginPath();
    x.arc(64 + Math.cos(a) * e, 64 + Math.sin(a) * e, q, 0, 6.3);
    x.fill();
  }
  return new THREE.CanvasTexture(c);
})();
function depouilles() {
  if (!troupesZ.length) {
    jourVu = null;
    return;
  }
  if (!morts.length)
    morts = ZOMBIES.map((z) => {
      const T2 = new Troupe(z, 14);
      T2.tenue(null, 'porte');
      return T2;
    });
  if (mares) {
    scene.remove(mares);
    mares.dispose();
    mares = null;
  }
  const nb = Math.min(14 * morts.length, Math.round(Math.max(0, J.jour - 1) * 2.4)),
    r = alea(4242),
    fosse = fini('Grand fossé'),
    pal = fini('Barrières') || fini('Palissade'),
    n = morts.map(() => 0),
    S = [],
    E = new THREE.Euler(0, 0, 0, 'YXZ');
  for (let i = 0, garde = 0; i < nb && garde < 900; garde++) {
    const a = r() * 6.283,
      d = fosse ? 5.7 + r() * 4 : pal ? 1.5 + r() * 2.6 : 1.4 + r() * 6,
      k = i % morts.length,
      T2 = morts[k],
      cl = Object.keys(T2.c.clips).filter((q) => /^(repos|marche)/.test(q)),
      [x, z] = polaire(R + d, a),
      clip = cl[Math.floor(r() * cl.length)],
      ry = r() * 6.28,
      ventre = r() < 0.45,
      s = 0.95 + r() * 0.13;
    if (
      (z > 0 && Math.abs(x) < 4.5) ||
      PARC.some((p) => p.hors && Math.hypot(p.x3 - x, p.z3 - z) < 3.4) ||
      [...SITES.values()].some((p) => p.hors && Math.hypot(p.x3 - x, p.z3 - z) < 5) ||
      S.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.7)
    )
      continue;
    const u = Math.sin(ry),
      v = Math.cos(ry),
      y = Math.max(sol(x, z), (sol(x + u, z + v) + sol(x - u, z - v)) / 2);
    T2.m.setMatrixAt(
      n[k],
      MZ.compose(
        PZ.set(x - u * 0.85 * (ventre ? 1 : -1), y + 0.13, z - v * 0.85 * (ventre ? 1 : -1)),
        QZ.setFromEuler(E.set(ventre ? pi / 2 : -pi / 2, ry, (r() - 0.5) * 0.3)),
        SZ.setScalar(s),
      ),
    );
    T2.anime(n[k], clip, r() * 3);
    T2.teinte(n[k], new THREE.Color().setHSL(0.04 + r() * 0.06, 0.25, 0.34 + r() * 0.2), r());
    n[k]++;
    S.push([x, z, 1.1 + r() * 0.9]);
    i++;
  }
  morts.forEach((T2, k) => {
    T2.m.count = n[k];
    T2.m.visible = n[k] > 0;
    T2.m.instanceMatrix.needsUpdate = true;
  });
  for (let i = 0; i < Math.min(90, (J.jour - 1) * 5); i++) {
    const [x, z] = polaire(R + 1 + r() * (fosse ? 1 : 6), r() * 6.283);
    S.push([x, z, 0.4 + r() * 1.1]);
  }
  if (S.length) {
    mares = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.6, 1.6).rotateX(-pi / 2),
      new THREE.MeshStandardMaterial({
        color: '#3a0705',
        map: TACHE,
        transparent: true,
        opacity: 0.85,
        roughness: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
      S.length,
    );
    S.forEach(([x, z, e], i) => {
      const nx = sol(x - 0.4, z) - sol(x + 0.4, z),
        nz = sol(x, z - 0.4) - sol(x, z + 0.4);
      QZ.setFromUnitVectors(HAUTV, V.set(nx, 0.8, nz).normalize()).multiply(
        new THREE.Quaternion().setFromAxisAngle(HAUTV, r() * 6.28),
      );
      mares.setMatrixAt(i, MZ.compose(PZ.set(x, sol(x, z) + 0.035, z), QZ, SZ.set(e, 1, e * (0.7 + r() * 0.5))));
    });
    mares.receiveShadow = true;
    mares.frustumCulled = false;
    scene.add(mares);
  }
}
const AMEL = { Barbelés: 'barbeles', 'Muraille rasoir': 'rasoirs' };
function majChantier(K, av) {
  const k = parcelle(K);
  if (k) {
    if (!av || !K.fait) {
      k.vu = 0;
      dresse(k);
    } else if (av >= K.pa) dresse(k);
    k.e.p.y = auDessus(k);
  }
  if (fini(K) !== av >= K.pa || !k) {
    dresseAmeliorations();
    if (K.n === 'Éclairage public' || K.n === 'Habitations fortifiées') refaire();
  }
}
// Le chantier recommandé, tel que la page « Chantiers » du jeu l'annonce : un panneau de bois planté à côté de lui.
// En vraie partie, rien tant que le joueur n'a pas ouvert cette page. Il ne se clique pas et n'ouvre rien.
let planteReco = null,
  signeReco = '';
const PRES_RECO = {
  porte: [5.4, R - 4.2],
  rempart: [5.4, R - 4.2],
  puits: [7.6, 5.2],
  atelier: [11.6, 3.4],
  cimetiere: [-4, -33.4],
};
function placeReco(K) {
  const l = lieuDe(K);
  if (typeof l !== 'string') {
    const [x, z] =
        l.hors || l.p == null ? [1.3, l.hors ? 3 * (l.e1 ?? 1) + 0.9 : 2.3] : [l.cx + l.l * 0.55, l.cz + l.p + 0.7],
      s = Math.sin(l.ry),
      c = Math.cos(l.ry);
    return [l.x3 + x * c + z * s, l.z3 - x * s + z * c, l.ry];
  }
  const [x, z] = PRES_RECO[l] || [2.8, -3.6];
  return [x, z, l === 'porte' || l === 'rempart' ? pi : 0];
}
function panneauReco() {
  const K = M.CH.filter((k) => k.reco && !fini(k) && (REEL.actif || M.ouvert(k))).sort((a, b) => b.reco - a.reco)[0],
    signe = K ? K.n + (K.fait ? '+' : '') : '';
  if (signe === signeReco) return;
  signeReco = signe;
  if (planteReco) {
    scene.remove(planteReco);
    planteReco.traverse((q) => {
      q.geometry?.dispose();
      if (q.material?.map && q.material.transparent) {
        q.material.map.dispose();
        q.material.dispose();
      }
    });
  }
  planteReco = null;
  if (!K) return;
  const [x, z, ry] = placeReco(K),
    o = (planteReco = new THREE.Group()),
    planche = (l, h, e, X, Y, Z, rz = 0) => {
      const g = new THREE.BoxGeometry(l, h, e),
        b = new THREE.Mesh(g, mats.bois);
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(72).fill(0.85), 3));
      b.position.set(X, Y, Z);
      b.rotation.z = rz;
      b.castShadow = b.receiveShadow = true;
      o.add(b);
    },
    ecrit = (t, l, h, y) => {
      const e = enseigne(t, l, h, '#24100a');
      e.position.set(0, y, 0.064);
      o.add(e);
    };
  planche(0.09, 2.1, 0.09, -0.62, 1.02, -0.03, 0.02);
  planche(0.09, 2.1, 0.09, 0.62, 1.02, -0.03, -0.015);
  planche(1.72, 0.34, 0.05, 0, 1.78, 0.035);
  planche(1.72, 0.34, 0.05, 0, 1.42, 0.035);
  ecrit('RECOMMANDÉ', 1.6, 0.3, 1.78);
  ecrit(K.n, 1.6, 0.3, 1.42);
  o.position.set(x, sol(x, z), z);
  o.rotation.y = ry;
  scene.add(o);
}
function machines(dt, t) {
  panneauReco();
  if (J.jour !== jourVu) {
    jourVu = J.jour;
    sang.value = 1 - Math.exp(-Math.max(0, J.jour - 1) / 16);
    depouilles();
    useVille();
  }
  animeBetes(dt);
  tEau.value = t;
  animeEau(t, rendu.domElement.height, jour, soleil, voute.material.uniforms, feux, ctl.target);
  if (!calme)
    am.tours.forEach((o, i) => {
      o.rotation.y = t * (i ? -2.6 : 2.6);
    });
  if (roue) {
    const a = calme ? 0.2 : t * 0.07;
    roue.rotation.z = a;
    nacelles.forEach((n) => {
      for (let i = 0; i < 12; i++) {
        const q = a - (i / 12) * 2 * pi;
        n.setMatrixAt(
          i,
          MZ.compose(
            PZ.set(Math.cos(q) * 4.7, 6.6 + Math.sin(q) * 4.7, 0),
            QZ.setFromAxisAngle(V.set(0, 0, 1), Math.sin(t * 1.1 + i) * 0.05),
            SZ.setScalar(1),
          ),
        );
      }
      n.instanceMatrix.needsUpdate = true;
    });
  }
  if (ballon) {
    const u = ballon.userData;
    ballon.position.set(
      u.k.x3 + Math.sin(t * 0.31) * 0.35,
      u.y + Math.sin(t * 0.5) * 0.28,
      u.k.z3 + Math.cos(t * 0.27) * 0.35,
    );
    ballon.rotation.set(Math.sin(t * 0.4) * 0.025, Math.sin(t * 0.1) * 0.3, Math.cos(t * 0.35) * 0.025);
    const p = u.l.geometry.attributes.position;
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2 + pi / 4 + u.k.ry;
      p.setXYZ(i * 2, u.k.x3 + Math.sin(a) * 3.7, u.k.y + 0.7, u.k.z3 + Math.cos(a) * 3.7);
      p.setXYZ(
        i * 2 + 1,
        ballon.position.x + Math.sin(a) * 0.7,
        ballon.position.y + 0.95,
        ballon.position.z + Math.cos(a) * 0.7,
      );
    }
    p.needsUpdate = true;
  }
  if (faisceau) {
    faisceau.rotation.y = t * 0.35;
    faisceau.material.uniforms.f.value = jour.nuit;
    faisceau.visible = jour.nuit > 0.02;
  }
}

// Tombes : terre retournée, irrégulière, bordée de pierres
function tertre() {
  const r = alea(31),
    grumeau = (g, f) => {
      const p = g.attributes.position,
        n = g.toNonIndexed ? p.count : 0,
        c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        V.fromBufferAttribute(p, i);
        const k =
          Math.sin(V.x * 9.1 + V.z * 5.3) * Math.sin(V.y * 7.7 + V.z * 8.9) * 0.5 +
          Math.sin(V.x * 21 + V.y * 17 + V.z * 19) * 0.3;
        V.multiplyScalar(1 + k * f.b);
        p.setXYZ(i, V.x * f.x, V.y * f.y, V.z * f.z);
        c.set(
          f.c.map((q) => q * (1 + k * 0.5)),
          i * 3,
        );
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.computeVertexNormals();
      return g;
    };
  const terre = grumeau(new THREE.SphereGeometry(1, 40, 28), {
    x: 0.48,
    y: 0.3,
    z: 1.02,
    b: 0.13,
    c: [0.17, 0.1, 0.045],
  });
  {
    const p = terre.attributes.position;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i);
      const m = Math.sin(V.x * 31 + 2 * Math.sin(V.z * 13)) * Math.sin(V.z * 27 + 2 * Math.sin(V.x * 17 + V.y * 9));
      V.multiplyScalar(1 + 0.055 * m);
      p.setXYZ(i, V.x, V.y + 0.022 * m, V.z);
    }
    terre.computeVertexNormals();
  }
  terre.translate(0, 0, 0.1);
  const reste = pieces.tombe.filter((q) => {
    q.g.computeBoundingBox();
    return q.g.boundingBox.max.y > 0.6;
  });
  const L = [...reste, { g: terre, m: mats.terre }];
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28,
      d = 0.35 + r() * 0.75,
      e = 0.02 + r() ** 2 * 0.05,
      g = grumeau(new THREE.IcosahedronGeometry(1, 0), {
        x: e * 1.3,
        y: e * 0.8,
        z: e,
        b: 0.3,
        c: [0.2, 0.122, 0.055].map((q) => q * (0.75 + r() * 0.5)),
      });
    g.rotateY(r() * 6);
    g.translate(
      Math.sin(a) * 0.5 * d,
      Math.max(0.01, 0.3 * Math.sqrt(Math.max(0, 1 - d * d)) - 0.005),
      0.1 + Math.cos(a) * 1.04 * d,
    );
    L.push({ g, m: mats.terre });
  }
  for (let i = 0; i < 13; i++) {
    const cl = 0.7 + r() * 0.45,
      a = (i / 13) * 6.28 + r() * 0.2,
      e = 0.09 + r() * 0.07,
      g = grumeau(new THREE.IcosahedronGeometry(1, 2), {
        x: e * 1.3,
        y: e * 0.8,
        z: e,
        b: 0.22,
        c: [0.62, 0.55, 0.46].map((q) => q * cl),
      });
    g.rotateY(r() * 6);
    g.translate(Math.sin(a) * 0.56, 0.04, 0.1 + Math.cos(a) * 1.08);
    L.push({ g, m: mats.beton });
  }
  pieces.tombe = L;
  pieces.tertre = [{ g: terre, m: mats.terre }];
  pieces.caillou = [
    {
      g: grumeau(new THREE.IcosahedronGeometry(1, 1), { x: 1, y: 0.62, z: 0.8, b: 0.25, c: [0.66, 0.55, 0.4] }),
      m: mats.beton,
    },
  ];
}

/* ---------- Ville fixe ---------- */
const battants = [],
  ameliorations = {};
let porte = 1,
  eauPuits,
  etageres = [],
  objs = {};
function zone(l, h, p, x, y, z, ry, d) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshBasicMaterial({ visible: false }));
  b.position.set(x, y + h / 2, z);
  b.rotation.y = ry;
  b.userData = d;
  b.updateMatrixWorld();
  cibles.push(b);
  return b;
}
// Vraie partie : au survol d'un lieu, la bulle dit quelle page du jeu un clic ouvre
const PAGE_DE = (page) => (REEL.actif && page ? `Ouvre la page ${page} du jeu` : ''),
  pageChez = (c) => (REEL.actif ? (c === moi() ? PAGE_DE('Ma maison') : `Ouvre la page de ${c.nom} dans le jeu`) : ''),
  poseBulle = (b, e) => {
    b.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 260)}px, ${Math.min(e.clientY + 18, innerHeight - 40)}px)`;
  };
function etiquette(p, agir, icone, texte, genre = 'lieu', de) {
  const b = el('button', 'etiquette ' + genre),
    i = el('img');
  if (icone) {
    i.src = icone;
    i.alt = '';
    b.append(i);
  }
  const s = el('span', '', texte);
  b.append(s);
  b.onclick = agir;
  b.style.visibility = 'hidden';
  $('#etiquettes').append(b);
  const e = { b, p, s, i, genre, de, o: 0, cache: false };
  b.onpointermove = (x) => {
    const t = (e.mene || e.zone?.userData.mene)?.();
    if (!t || x.pointerType === 'touch') return;
    $('#bulle').textContent = t;
    poseBulle($('#bulle'), x);
    $('#bulle').classList.add('la');
  };
  b.onpointerleave = () => $('#bulle').classList.remove('la');
  etiquettes.push(e);
  return e;
}
function rempart() {
  // des pans droits posés le long d'une courbe jamais tout à fait régulière
  const r = alea(5),
    L = [],
    N = 1400;
  let cum = 0,
    av = null;
  const bruitR = (a) => Math.sin(a * 5 + 1.3) * 0.55 + Math.sin(a * 11 + 0.4) * 0.4 + Math.sin(a * 23) * 0.2,
    pt = (a) => {
      const pres = Math.min(Math.abs(tourne(a)), 0.5) / 0.5;
      return polaire(R + bruitR(a) * lisse(0.15, 0.8, pres), a);
    },
    a0 = Math.asin(3.02 / R);
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((2 * pi - 2 * a0) * i) / N,
      p = pt(a);
    if (av) cum += Math.hypot(p[0] - av[0], p[1] - av[1]);
    L.push([cum, ...p]);
    av = p;
  }
  const nb = Math.round(cum / 5.96),
    pas = cum / nb,
    pts = [];
  let j = 0;
  for (let i = 0; i <= nb; i++) {
    while (j < N && L[j][0] < i * pas) j++;
    pts.push(L[j]);
  }
  const pans = [[], [], []],
    tous = [];
  for (let i = 0; i < nb; i++) {
    const [, x0, z0] = pts[i],
      [, x1, z1] = pts[i + 1],
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    let ry = Math.atan2(z1 - z0, -(x1 - x0)) - pi / 2;
    ry = Math.atan2(-(z1 - z0), x1 - x0);
    const nx = Math.sin(ry),
      nz = Math.cos(ry);
    if (nx * x + nz * z < 0) ry += pi;
    const p = [x, sol(x, z) - 0.02 + (r() - 0.5) * 0.16, z, ry, 1.015, (r() - 0.5) * 0.03];
    pans[(i * 5 + (i >> 2)) % 3].push(p);
    tous.push(p);
    zone(6, 4.2, 1, x, 0, z, ry, {
      ouvre: () => ouvre('chantiers', { b: 'Muraille' }),
      mene: () => PAGE_DE('Chantiers'),
      nom: () => ['Rempart', `${tous.length} pans`],
      forme: () => ({ posees: [['muraille', p]] }),
    });
    MURS.push(p);
  }
  ['muraille', 'murailleb', 'muraillebc'].forEach((n, k) => serie(n, pans[k]));
  for (const [n, m] of Object.entries(AMEL)) {
    ameliorations[m] = serie(m, tous, { ombre: m !== 'barbeles' });
    ameliorations[m].visible = fini(n);
  }
}
const UN = { planches: 'u_planches', ferraille: 'u_ferraille', eau: 'u_eau', vivres: 'u_vivres', caisse: 'u_caisse' },
  BANQ = [-16.2, 0];
function rangeBanque() {
  // les étagères montrent le vrai stock : un lot pour quelques objets
  etageres.forEach(oublie);
  etageres = [];
  const B = { x: BANQ[0], y: sol(BANQ[0], 0), z: 0, ry: pi / 2 };
  const stock = inconnu('banque') ? [] : M.banque;
  if (rangeObjets(stock, B)) return;
  const P = {},
    TR = {
      planches: [0, [0, 1, 2, 3]],
      ferraille: [1, [0, 1, 2]],
      caisse: [1, [3], 'sol'],
      eau: [2, [0, 1]],
      vivres: [2, [2, 3]],
    },
    lots = {},
    r = alea(8);
  const genre = ([k]) =>
    /^(wood|door|trestle|staff|table)/.test(k)
      ? ['planches', 3]
      : /^(metal|tube|plate|car_door|wire)/.test(k)
        ? ['ferraille', 3]
        : k === 'water'
          ? ['eau', 8]
          : O[id(k)]?.c === 'Food'
            ? ['vivres', 4]
            : ['caisse', 4];
  for (const s of stock) {
    const [g, par] = genre(s);
    lots[g] = (lots[g] || 0) + Math.ceil(s[1] / par);
  }
  for (const [g, n] of Object.entries(lots)) {
    const [t, niv, au] = TR[g],
      pl = [];
    for (const e of niv)
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < (e === 3 || g === 'eau' ? 1 : 2); k++)
          pl.push([
            -3.4 + t * 3.4 - 1.14 + i * 0.76,
            [0.38, 1.08, 1.78, 2.45][e] + k * (g === 'planches' ? 0.19 : 0.26),
            -2.43,
          ]);
    if (au)
      for (let i = 0; i < 12; i++)
        pl.push([2.6 + (i % 3) * 0.75, 0.06 + Math.floor(i / 6) * 0.4, 0.6 - (Math.floor(i / 3) % 2) * 0.7]);
    if (g === 'eau') for (let i = 0; i < 4; i++) pl.push([2.3 + i * 0.76, 0.38, -2.05]);
    P[UN[g]] = pl.slice(0, n).map(([x, y, z]) => {
      const [X, Z] = versMonde(B, x, z);
      return [X, y + sol(B.x, 0), Z, B.ry + (r() - 0.5) * 0.14, 1];
    });
  }
  for (const [n, p] of Object.entries(P)) if (p.length) etageres.push(serie(n, p));
}
const niveauPuits = () => 0.12 + Math.min(1, (T.eau ?? 80) / 160) * 0.78,
  icone = (k) => (k.startsWith('c_') ? S0.img(k) : I[k]);
function groupe(o) {
  return { groupe: o };
}
function ville() {
  rempart();
  const po = (objs.porte = pose('portique'));
  po.position.set(0, -0.05, R);
  scene.add(po);
  for (const [n, s] of [
    ['battant-g', -1],
    ['battant-d', 1],
  ]) {
    const o = pose(n);
    o.position.set(s * 2.3, 0, R);
    o.userData.s = s;
    scene.add(o);
    battants.push(o);
  }
  const lp = etiquette(new THREE.Vector3(0, 7, R), () => ouvre('porte'), I.muraille, 'Grande Porte');
  lp.zone = zone(7, 6, 2, 0, 0, R, 0, {
    ouvre: () => ouvre('porte'),
    mene: () => PAGE_DE('Grande Porte'),
    nom: () => ['Grande Porte', T.porte == null ? 'état pas encore vu' : T.porte ? 'ouverte' : 'fermée'],
    forme: () => forme('porte'),
  });
  const lieu = (n, k, x, z, ry, dim, titre, h, sous, ic) => {
    const o = (objs[k] = pose(n));
    o.position.set(x, sol(x, z), z);
    o.rotation.y = ry;
    scene.add(o);
    const e = etiquette(new THREE.Vector3(x, h, z), () => ouvre(k), ic, titre);
    e.zone = zone(...dim, x, 0, z, ry, {
      ouvre: () => ouvre(k),
      nom: () => [titre, sous()],
      mene: () => PAGE_DE(titre),
      forme: () => groupe(o),
    });
    return o;
  };
  lieu(
    'tableau',
    'forum',
    0,
    -6.5,
    0,
    [6.8, 3.8, 1],
    'Forum',
    4.1,
    () => {
      const n = M.FORUM.reduce((s, x) => s + M.nonLus(x), 0);
      return n ? `${n} messages non lus` : REEL.actif && !M.FORUM.length ? '' : `${M.FORUM.length} sujets`;
    },
    S0.img('y_chat'),
  );
  const pu = lieu(
    'puits4',
    'puits',
    5.6,
    3,
    0.5,
    [3.6, 3, 3],
    'Puits',
    3.6,
    () => (T.eau == null || inconnu('puits') ? '' : `${T.eau} rations`),
    I.puits,
  );
  eauPuits = nappe(0.93);
  eauPuits.position.y = niveauPuits();
  pu.add(eauPuits);
  const pp = pose('pompe');
  pp.position.set(8.4, sol(8.4, 1), 1.1);
  pp.rotation.y = -0.5;
  scene.add(pp);
  objs.pompe = pp;
  const ba = lieu(
    'banque3',
    'banque',
    BANQ[0],
    0,
    pi / 2,
    [10.6, 4.6, 5.6],
    'Banque',
    5.4,
    () => (jamaisLu('banque') || inconnu('banque') ? '' : `${M.compte(M.banque)} objets`),
    S0.img('o_chest'),
  );
  let e = enseigne('BANQUE', 3, 0.56);
  e.position.set(0, 3.28, 2.76);
  ba.add(e);
  for (const q of pieces.atelier3) if (q.m === mats.lueur) q.m = mats.braise;
  const at = lieu(
    'atelier3',
    'atelier',
    16,
    0,
    -pi / 2,
    [7, 3.6, 4.6],
    'Atelier',
    4.6,
    () => 'transformer des objets',
    I.b_small_refine,
  );
  e = enseigne('ATELIER', 1.8, 0.4);
  e.position.set(1.7, 3.52, 2.4);
  at.add(e);
  rangeBanque();
  const ci = etiquette(new THREE.Vector3(-7, 2.2, -36.8), () => ouvre('cimetiere'), I.b_small_cemetery, 'Cimetière');
  ci.muet = true;
  ci.zone = zone(7.4, 1.4, 6, -7, 0, -37.2, 0, {
    ouvre: () => ouvre('cimetiere'),
    mene: () => PAGE_DE('Citoyens'),
    nom: () => ['Cimetière', inconnu('citoyens') ? '' : `${citoyens.filter((c) => !c.vivant).length} tombes`],
    forme: () => forme('cimetiere'),
  });
  chantiers();
  {
    const k = parcelle(ch('Tour de guet'));
    k.e.lieu = etiquette(k.e.p, () => ouvre('tour'), S0.img(icCh(k.c)), 'Tour de guet', 'lieu', k.c);
    k.e.lieu.zone = k.zone;
    k.e.lieu.mene = () => PAGE_DE('Tour de guet');
  }
  for (const c of citoyens) {
    c.zone = zone(6, HAUT[c.niveau] + 0.4, 5.6, c.x, 0, c.z, c.ry, {
      c,
      ouvre: () => {
        maisonVisee = true;
        ouvre('visite', c);
        maisonVisee = false;
      },
      nom: () => [c === moi() ? 'Ma maison' : c.nom],
      mene: () => pageChez(c),
      qui: c,
      forme: () => forme(c),
    });
    c.e = etiquette(
      new THREE.Vector3(c.x, 0, c.z),
      () => {
        maisonVisee = true;
        ouvre(c === moi() ? 'maison' : 'visite', c === moi() ? undefined : c);
        maisonVisee = false;
      },
      c === moi() ? S0.img('g_home') : null,
      c === moi() ? 'Ma maison' : c.nom,
      c === moi() ? 'moi' : 'maison',
      c,
    );
    c.e.zone = c.zone;
  }
  for (const c of citoyens) majZone(c);
  etiqMaisons();
  feuxFixes.push(
    [-1.6, 2.6, -4.3],
    [1.6, 2.6, -4.3],
    [-3.2, 3.4, R - 1.6],
    [3.2, 3.4, R - 1.6],
    [14.6, 1.3, 2.3],
    [-13.8, 2.4, 0],
  );
  for (const k of PARC)
    if (
      [
        'source',
        'cantine',
        'cremato',
        'infirmerie',
        'brasier',
        'feu_joie',
        'pluie',
        'reacteur',
        'thermes',
        'hamame',
        'garde',
        'architectoire',
      ].includes(k.m[0])
    ) {
      const d = k.m[0] === 'source' ? 1.2 : 2.6;
      feuxFixes.push([k.x3 + Math.sin(k.ry) * d, 2.1, k.z3 + Math.cos(k.ry) * d]);
    }
  placeAmeliorations();
  dresseAmeliorations();
  ouvrages();
}
function objets() {
  const r = alea(9),
    P = { baril: [], pneu: [], caisse: [], bidon: [], seau: [] },
    noms = Object.keys(P),
    pose2 = (k, x, z) => {
      if (!libre(x, z, 0.42, 0.1) || Object.values(P).some((L) => L.some((q) => Math.hypot(q[0] - x, q[2] - z) < 0.7)))
        return false;
      P[k].push([x, sol(x, z), z, r() * 6.28, 0.95 + r() * 0.15]);
      return true;
    };
  for (const c of citoyens) {
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0, q = 0; i < n && q < 14; q++) {
      const a = r() * 6.28,
        d = 4 + r() * 2.2,
        x = c.x + Math.sin(a) * d,
        z = c.z + Math.cos(a) * d,
        k = noms[Math.floor(r() * 5)];
      if (!pose2(k, x, z)) continue;
      i++;
    }
  }
  for (const [x, z] of [
    [-3.9, -6.6],
    [-4.2, -7.2],
    [-3.8, -7.8],
  ])
    P.caisse.push([x, sol(x, z), z, r() * 6, 1]);
  for (const [x, z] of [
    [8, 3.6],
    [7.6, 4.3],
    [3.4, 1.6],
  ])
    P.seau.push([x, sol(x, z), z, r() * 6, 1]);
  for (const [x, z] of [
    [3.1, 39.6],
    [3.2, 38.8],
    [-3.1, 39.8],
  ])
    P.baril.push([x, sol(x, z), z, r() * 6, 1]);
  for (let i = 0, q = 0; i < 40 && q < 400; q++) {
    const [x, z] = polaire(13 + r() * 26, r() * 6.28);
    if (pose2(noms[Math.floor(r() * 4)], x, z)) i++;
  }
  for (const k of noms) {
    serie(k, P[k]);
    DIVERS.push(...P[k]);
  }
  serie('poele', [
    [-2.4, sol(-2.4, 6.4), 6.4, 1, 1],
    [-3.1, sol(-3.1, 38.6), 38.6, 2, 1],
  ]);
}

/* ---------- Forum : le tableau de la place ---------- */
const affiches = [];
let clous = [];
function affichage() {
  affiches.forEach((m) => {
    scene.remove(m);
    m.material.map.dispose();
    if (cibles.includes(m)) cibles.splice(cibles.indexOf(m), 1);
  });
  affiches.length = 0;
  clous.forEach((c) => scene.remove(c));
  clous = [];
  const r = alea(12),
    P = [
      [-2.2, 2.25, 0.92],
      [-1.05, 2.3, 0.92],
      [0.1, 2.2, 0.8],
      [1.15, 2.32, 0.8],
      [2.3, 2.15, 0.82],
      [-0.35, 1.32, 0.72],
      [1.75, 1.28, 0.74],
    ];
  // En vraie partie : les vrais titres (partie.js, affichesForum), sans auteur ni message, puis des feuilles sans
  // titre pour finir le tableau. Le clic va au tableau, donc au vrai forum
  const reel = REEL.actif && !M.FORUM.length,
    titres = reel ? affichesForum() : [],
    ordre = (L) => [...L].sort((a, b) => (b.ep ? 1 : 0) - (a.ep ? 1 : 0));
  (reel
    ? P.map((_, i) => ({ a: '', m: [], t: '', ...ordre(titres)[i] }))
    : ordre([...M.FORUM].sort((a, b) => b.i - a.i)).slice(0, 7)
  ).forEach((sj, i) => {
    const { t: titre, a: auteur, ep: epingle } = sj,
      n = sj.m.length,
      decor = !titre;
    const c = document.createElement('canvas');
    c.width = 440;
    c.height = 560;
    const x = c.getContext('2d');
    x.fillStyle = ['#e6d6ae', '#ddcaa0', '#e9dcbc', '#d8c69c'][i % 4];
    x.fillRect(0, 0, 440, 560);
    for (let k = 0; k < 900; k++) {
      x.fillStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,245,215'},${r() * 0.1})`;
      x.fillRect(r() * 440, r() * 560, 2 + r() * 26, 1 + r() * 4);
    }
    const g = x.createRadialGradient(220, 280, 140, 220, 280, 380);
    g.addColorStop(0, 'rgba(90,55,25,0)');
    g.addColorStop(1, 'rgba(90,55,25,.55)');
    x.fillStyle = g;
    x.fillRect(0, 0, 440, 560);
    if (epingle) {
      x.fillStyle = '#8f2f20';
      x.fillRect(0, 0, 440, 62);
      x.fillStyle = '#f0d79e';
      x.font = '400 32px Rye, Nunito';
      x.fillText('ÉPINGLÉ', 26, 43);
    }
    x.fillStyle = '#2c1c12';
    let taille = 56;
    const long = () => {
      x.font = `400 ${taille}px "Special Elite", Nunito`;
      return Math.max(...titre.split(' ').map((m) => x.measureText(m).width));
    };
    const lignes = () => {
      let k = 1,
        l = '';
      for (const m of titre.split(' ')) {
        if (x.measureText(l + m).width > 392 && l) {
          k++;
          l = '';
        }
        l += m + ' ';
      }
      return k;
    };
    while ((long() > 388 || lignes() * taille > 280) && taille > 24) taille -= 2;
    const pasL = Math.round(taille * 1.07);
    let y = decor ? 60 : epingle ? 140 : 110,
      l = '';
    for (const m of titre.split(' ')) {
      if (x.measureText(l + m).width > 392 && l) {
        x.fillText(l.trim(), 26, y);
        y += pasL;
        l = '';
      }
      l += m + ' ';
    }
    x.fillText(l.trim(), 26, y);
    if (decor) {
      x.fillStyle = 'rgba(60,38,22,.7)';
      x.fillRect(26, 48, 170 + r() * 200, 18);
    }
    x.fillStyle = 'rgba(60,38,22,.38)';
    for (let k = 0, yy = y + 44; yy < (reel ? 520 : 440); k++, yy += 26) x.fillRect(26, yy, 250 + r() * 135, 7);
    x.fillStyle = '#5c2b20';
    x.font = '400 31px "Special Elite", Nunito';
    x.fillText(auteur, 26, 484);
    x.font = '400 26px "Special Elite", Nunito';
    if (!reel) x.fillText(`${n} messages`, 26, 522);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const [px, py, e] = P[i],
      geo = new THREE.PlaneGeometry(0.88 * e, 1.12 * e, 6, 6),
      q = geo.attributes.position;
    for (let k = 0; k < q.count; k++)
      q.setZ(k, Math.max(0, -q.getY(k) / 1.12) ** 2 * 0.1 * (1 + Math.sin(q.getX(k) * 6 + i)));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide }));
    m.position.set(px, py + sol(0, -6.5), -6.5 + 0.075);
    m.rotation.z = (r() - 0.5) * 0.12;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    affiches.push(m);
    m.updateMatrixWorld();
    if (!reel) {
      m.userData = {
        ouvre: () => ouvre('sujet', sj),
        z: m.position.z,
        h: 0,
        nom: () => [titre, M.nonLus(sj) ? `${M.nonLus(sj)} non lus` : `${n} messages`],
        forme: () => ({ groupe: m }),
      };
      cibles.push(m);
    }
    const clou = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#a83326', roughness: 0.4 }),
    );
    clou.position.set(px, py + 0.48 * e + sol(0, -6.5), -6.5 + 0.1);
    scene.add(clou);
    clous.push(clou);
  });
}

/* ---------- Fumées, poussières, lumières ---------- */
const grain = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const sprites = (n, coul) =>
  Array.from({ length: n }, () => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: grain, color: coul, transparent: true, opacity: 0, depthWrite: false }),
    );
    s.visible = false;
    scene.add(s);
    return { s, v: 9, d: new THREE.Vector3() };
  });
const bouffees = sprites(130, '#c9a273'),
  fumees = sprites(64, '#b8aca0');
let suiv = 0;
function nuage(x, z, l, n = 22, y = 0.3) {
  if (calme) return;
  for (let i = 0; i < n; i++) {
    const b = bouffees[suiv++ % 130],
      a = Math.random() * 6.28,
      d = Math.sqrt(Math.random()) * l;
    b.s.position.set(x + Math.cos(a) * d, y + Math.random() * 1.2, z + Math.sin(a) * d);
    b.d.set(Math.cos(a) * 1.2, 0.4 + Math.random(), Math.sin(a) * 1.2);
    b.v = -Math.random() * 0.25;
    b.s.visible = true;
  }
}
const air = (() => {
  const r = alea(3),
    n = 900,
    p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([(r() - 0.5) * 120, r() ** 1.6 * 16, (r() - 0.5) * 120], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const o = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: grain,
      size: 0.12,
      color: '#ffe2b0',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  o.frustumCulled = false;
  scene.add(o);
  return o;
})();
const lampes = Array.from({ length: 6 }, () => {
  const l = new THREE.PointLight('#ffa04a', 0, 15, 1.7);
  l.userData = { k: 0, but: null };
  scene.add(l);
  return l;
});
let prochain = 0;
scene.add(feuVif, nuees, arcs);
// Les ouvrages terminés et visibles : [modèle, x, y, z, tour, échelle]
const ouvrages = () => {
  const L = [
    ...PARC.filter((k) => fini(k.c)).map((k) => [k.m[0], k.x3, k.y, k.z3, k.ry, k.em ?? 1]),
    ...[...SITES.values()].filter((s) => s.o && fini(s.c)).map((s) => [s.m[0], s.x3, s.y, s.z3, s.ry, 1]),
    ...[...am.vu]
      .filter(([n]) => fini(ch(n)))
      .flatMap(([, L]) => L.map(([m, [x, y, z, ry = 0]]) => [m, x, y, z, ry, 1])),
  ];
  souffles(L);
  placeArcs(L);
};
function effets(dt, t) {
  for (const b of bouffees)
    if (b.s.visible) {
      b.v += dt / 1.8;
      if (b.v > 1) b.s.visible = false;
      else if (b.v > 0) {
        b.s.position.addScaledVector(b.d, dt);
        b.s.scale.setScalar(1.3 + b.v * 3.2);
        b.s.material.opacity = Math.sin(b.v * pi) * 0.4 * (1 - jour.nuit * 0.6);
      } else b.s.material.opacity = 0;
    }
  const on = citoyens.filter((c) => c.vivant && c.enligne);
  fumees.forEach((f, i) => {
    const c = on[i % on.length],
      k = Math.floor(i / on.length);
    if (!c || k > 3 || c.trans) {
      f.s.visible = false;
      return;
    }
    const u = (t * 0.16 + k * 0.25 + c.ph) % 1,
      [x, z] = c.niveau >= 3 ? versMonde(c, -1.15, -0.7) : versMonde(c, -2.75, 2),
      y = c.niveau >= 4 ? 3.8 : c.niveau === 3 ? 4.1 : 0.6;
    f.s.visible = true;
    f.s.position.set(x + u * 1.5, y + u * 2.6, z + Math.sin(t + k + c.ph) * 0.15 * u);
    f.s.scale.setScalar(0.35 + u * 1.5);
    f.s.material.opacity = Math.sin(Math.min(1, u * 1.6) * pi * 0.5) * (1 - u) * 0.5 * (1 - jour.nuit * 0.55);
  });
  animeFeux(t, rendu.domElement.height, jour.nuit);
  allumeFeux(
    PARC.filter((k) => fini(k.c) && FOYERS[k.m[0]])
      .map((k) => {
        const [a, h, b, l, H] = FOYERS[k.m[0]].map((v) => v * (k.em ?? 1)),
          s = Math.sin(k.ry),
          c = Math.cos(k.ry);
        return [k.x3 + a * c + b * s, k.y + h, k.z3 + b * c - a * s, l, H];
      })
      .concat(feuxTorches(), feuxObjets()),
  );
  animeArcs(t, rendu.domElement.height, jour.nuit);
  animeSouffles(t, jour, soleil, voute.material.uniforms, scene.fog);
  const p = air.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) + dt * vent.k * (0.7 + (i % 7) * 0.16);
    if (x > 60) x = -60;
    p.setX(i, x);
  }
  p.needsUpdate = true;
  const u = voile.material.uniforms;
  u.t.value = t;
  u.dens.value = scene.fog.density;
  u.c.value
    .copy(scene.fog.color)
    .lerp(soleil.color, 0.3)
    .multiply(TV1)
    .multiplyScalar(1 - jour.nuit * 0.35);
  u.c2.value.copy(u.c.value).multiply(TV2);
  if (jour.nuit) {
    u.c.value.lerp(NU1, jour.nuit * 0.85);
    u.c2.value.lerp(NU2, jour.nuit * 0.85);
  }
  if (t > prochain) {
    prochain = t + 0.4;
    ouvrages();
    const l = [...feux]
        .sort(
          (a, b) =>
            Math.hypot(a[0] - ctl.target.x, a[2] - ctl.target.z) - Math.hypot(b[0] - ctl.target.x, b[2] - ctl.target.z),
        )
        .slice(0, 6),
      pris = new Set(lampes.map((q) => q.userData.but).filter((b) => l.includes(b)));
    const libres = l.filter((b) => !pris.has(b));
    for (const q of lampes) if (!l.includes(q.userData.but)) q.userData.suite = libres.shift();
  }
  lampes.forEach((l, i) => {
    const u = l.userData;
    if (u.suite) {
      u.k -= dt * 3;
      if (u.k <= 0) {
        u.k = 0;
        u.but = u.suite;
        u.suite = null;
        l.position.set(...u.but);
      }
    } else u.k = Math.min(1, u.k + dt * 2);
    l.intensity = u.but
      ? jour.feux * 21 * u.k * (0.88 + 0.08 * Math.sin(t * 9 + i * 3) + 0.04 * Math.sin(t * 23 + i))
      : 0;
  });
  animeNappes(lampes);
}
const NU1 = new THREE.Color('#29313d'),
  NU2 = new THREE.Color('#161c26'),
  TV1 = new THREE.Color(0.98, 0.82, 0.6),
  TV2 = new THREE.Color(0.72, 0.6, 0.48);

/* ---------- Surbrillance : une lueur légère sur ce que la souris désigne ---------- */
const haloG = new THREE.Group(),
  haloU = { value: 0 };
scene.add(haloG);
let vise0 = null,
  sousSouris = null,
  sousMenu = null,
  haloC = null,
  haloF = 0;
const haloM = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
  uniforms: { k: haloU },
  vertexShader:
    'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position+normal*.004,1.); n=normalMatrix*normal; v=-p.xyz; gl_Position=projectionMatrix*p; }',
  fragmentShader:
    'varying vec3 n,v; uniform float k; void main(){ float f=1.-abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(vec3(1.,.72,.36)*(.075+.3*f*f)*k,1.); }',
});
const contourM = new THREE.MeshBasicMaterial({
  color: '#ffc36a',
  transparent: true,
  opacity: 0.8,
  depthWrite: false,
  side: THREE.DoubleSide,
  fog: false,
  polygonOffset: true,
  polygonOffsetFactor: -4,
});
function forme(x) {
  if (!x) return null;
  if (x.groupe || x.groupes || x.posees || x.boite || x.case) return x;
  if (typeof x === 'string') {
    if (objs[x]) return x === 'porte' ? { groupes: [objs.porte, ...battants] } : groupe(objs[x]);
    const l = {
      maison: moi(),
      chantiers: null,
      tour: ch('Tour de guet'),
      decharge: ch('Décharge publique'),
      catapulte: ch('Catapulte primitive'),
      piege: null,
    }[x];
    if (x === 'cimetiere')
      return { posees: citoyens.filter((c) => c.tombe && !c.vivant).map((c) => ['tombe', c.tombe]) };
    if (x === 'veille' || x === 'rempart') return { posees: MURS.map((p) => ['muraille', p]) };
    return l ? forme(l) : null;
  }
  if (x.k && x.b) {
    const v = am.vu.get(x.n);
    if (v) return { posees: v };
    const l = lieuDe(x);
    return typeof l === 'string'
      ? forme(l)
      : l.o
        ? { groupes: [l.o, ...(l.special || []).filter((q) => !q.isLineSegments)] }
        : null;
  }
  if (x.nom)
    return x.trans
      ? x.trans.maison
        ? null
        : { groupes: [x.trans.b] }
      : { posees: [[modele(x), [x.x, sol(x.x, x.z) + 0.03, x.z, x.ry]]] };
  if (x.etat) return { case: x };
  return null;
}
const MURS = [];
function halo(dt) {
  const v = sousMenu || sousSouris;
  if (v !== vise0) {
    haloF = Math.max(0, haloF - dt * 9);
    if (haloF <= 0 || !vise0) {
      vise0 = v;
      dresseHalo(v);
    }
  } else haloF = Math.min(1, haloF + dt * 6);
  haloU.value = haloF;
  contourM.opacity = haloF * 0.75;
  if (haloC) {
    haloC.o = haloCorps(haloC.T, haloF);
    if (haloC.o.parent !== haloG) haloG.add(haloC.o);
    haloC.o.visible = haloC.T.m.visible;
  }
  if (haloL.length) {
    for (const o of haloO) o.updateMatrixWorld();
    for (const [m, q] of haloL) {
      m.matrix.copy(q.matrixWorld);
      m.matrixWorldNeedsUpdate = true;
    }
  }
}
let haloL = [],
  haloO = []; // copies lumineuses et leurs modèles : elles suivent ce qui bouge (ballon, battants…)
function dresseHalo(v) {
  haloG.clear();
  haloC = null;
  haloL = [];
  haloO = [];
  if (!v) return;
  if (v.corps) {
    haloC = { T: v.corps.t };
    return;
  }
  const f = forme(typeof v.forme === 'function' ? v.forme() : v);
  if (!f) return;
  const met = (g, m4) => {
    if (!g.attributes.normal) return;
    const m = new THREE.Mesh(g, haloM);
    m.matrixAutoUpdate = false;
    m.matrix.copy(m4);
    m.renderOrder = 4;
    haloG.add(m);
    return m;
  };
  haloO = f.groupes || (f.groupe ? [f.groupe] : []);
  for (const o of f.groupes || (f.groupe ? [f.groupe] : [])) {
    o.updateMatrixWorld(true);
    o.traverse((q) => {
      if (q.isInstancedMesh || !q.isMesh || q.material.isShaderMaterial || !q.visible) return;
      const m = met(q.geometry, q.matrixWorld);
      if (m) haloL.push([m, q]);
    });
  }
  if (f.boite)
    met(boiteG, new THREE.Matrix4().makeRotationY(f.boite[3]).setPosition(f.boite[0], f.boite[1], f.boite[2]));
  for (const [n, [x, y, z, ry = 0]] of f.posees || []) {
    const m4 = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    for (const p of pieces[n]) met(p.g, m4);
  }
  if (f.case) {
    const [X, Z] = centre(f.case.x, f.case.y),
      d = 65,
      P = [],
      n = 40;
    for (let s = 0; s < 4; s++)
      for (let i = 0; i < n; i++) {
        const a = -d + (2 * d * i) / n,
          b = -d + (2 * d * (i + 1)) / n,
          pt = (u, e) => {
            const [x, z] = [
              [u, -d + e],
              [d - e, u],
              [-u, d - e],
              [-d + e, -u],
            ][s];
            return [X + x, sol(X + x, Z + z) + 0.22, Z + z];
          };
        const A = pt(a, 0),
          B = pt(b, 0),
          C = pt(b, 0.9),
          D = pt(a, 0.9);
        P.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const m = new THREE.Mesh(g, contourM);
    m.renderOrder = 6;
    haloG.add(m);
  }
}

/* ---------- Caméra : tout est amorti, jamais de saut ---------- */
const ctl = new OrbitControls(cam, $('#scene'));
const tactile = matchMedia('(pointer: coarse)').matches;
Object.assign(ctl, {
  enableDamping: true,
  dampingFactor: 0.045,
  rotateSpeed: 0.5,
  panSpeed: 0.7,
  enableZoom: tactile,
  zoomSpeed: 0.6,
  minDistance: 1.6,
  maxDistance: 170,
  maxPolarAngle: 1.53,
  screenSpacePanning: false,
});
const VUES = {
  ensemble: [
    [43, 43, 74],
    [0, 0, 4],
  ],
  quartiers: {
    Muraille: [
      [24, 13, R + 28],
      [10, 2, R],
    ],
    Portail: [
      [9, 6, R - 19],
      [0, 2.6, R],
    ],
    Fondations: [
      [-1.6, 17, 29.6],
      [-9.6, 1, 11.6],
    ],
  },
};
let vol = null,
  voulu = null,
  suivi = null,
  retour = null;
const spher = (p, v) => new THREE.Spherical().setFromVector3(V.set(...p).sub(V2.set(...v)));
// Cherche autour du sujet un angle d'où rien ne le cache
const rayonC = new THREE.Raycaster();
function degage(pos, vise, sauf) {
  const s = spher(pos, vise),
    fixes = cibles.filter((b) => b !== sauf && !affiches.includes(b)),
    o = new THREE.Vector3(...vise);
  for (const [m, L] of [
    [0, [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.4, -1.4]],
    [0.22, [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]],
    [0.42, [0, 0.5, -0.5, 1, -1]],
  ])
    for (const d of L) {
      const q = new THREE.Vector3().setFromSpherical(
        new THREE.Spherical(s.radius, Math.max(0.35, s.phi - m), s.theta + d),
      );
      rayonC.set(o, V.copy(q).normalize());
      rayonC.far = s.radius + 1;
      if (!rayonC.intersectObjects(fixes).length) return q.add(o).toArray();
    }
  const h = new THREE.Vector3().setFromSpherical(
    new THREE.Spherical(s.radius * 1.15, Math.max(0.35, s.phi - 0.55), s.theta),
  );
  return h.add(o).toArray();
}
function vole(pos, vise, d) {
  const de = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),
    a = spher(pos, vise);
  if (innerWidth < innerHeight) a.radius *= 1.35;
  const c0 = ctl.target.clone(),
    c1 = new THREE.Vector3(...vise),
    chemin = c0.distanceTo(c1) + Math.abs(de.radius - a.radius) * 0.6;
  suivi = null;
  voulu = null;
  rail = null;
  $('#bulle').classList.remove('la');
  vol = {
    fin: { p: pos, v: vise },
    t: 0,
    d: calme ? 0.7 : (d ?? borne(1.1 + chemin * 0.02, 1.2, 4.2)),
    de,
    a,
    dt: tourne(a.theta - de.theta),
    c0,
    c1,
    saut: borne((c0.distanceTo(c1) - 5) * 0.012, 0, 0.42),
    loin: borne(c0.distanceTo(c1) * 0.1, 0, 40),
  };
}
function dePied(p) {
  const s = Math.sin(p[3]),
    c = Math.cos(p[3]),
    au = (d, u) => [p[0] - s * d + c * u, p[2] - c * d - s * u],
    [x, z] = au(6.5, 2.6),
    [X, Z] = au(1.1, 0);
  return [[x, sol(x, z) + 3.4, z], [X, p[1] + 0.6, Z], { zone: am.zones.find((q) => q.userData.la === p) }];
} // ouvrage au pied du mur, vu de la ville
function focus(pos, vise, o = {}) {
  if (!retour) retour = vol?.fin || { p: cam.position.toArray(), v: ctl.target.toArray() };
  vole(o.libre === false ? pos : degage(pos, vise, o.zone), vise, o.d);
  if (o.suivi) vol.suivi = o.suivi;
}
function camera(dt) {
  if (trajet?.envol) return;
  if (vol) {
    vol.t = Math.min(1, vol.t + dt / vol.d);
    const k = vol.t ** 3 * (vol.t * (vol.t * 6 - 15) + 10),
      kc = vol.t < 0.5 ? 4 * vol.t ** 3 : 1 - (-2 * vol.t + 2) ** 3 / 2,
      b = Math.sin(k * pi),
      { de, a } = vol;
    if (vol.suivi) vol.c1.lerp(V.copy(vol.suivi.pos).setY(vol.suivi.pos.y + 1.15), Math.min(1, dt * 6));
    ctl.target.lerpVectors(vol.c0, vol.c1, kc);
    cam.position
      .setFromSpherical(
        new THREE.Spherical(
          de.radius + (a.radius - de.radius) * k + vol.loin * b,
          Math.max(0.12, de.phi + (a.phi - de.phi) * k - vol.saut * b),
          de.theta + vol.dt * k,
        ),
      )
      .add(ctl.target);
    plancher(dt);
    cam.lookAt(ctl.target);
    if (vol.t === 1) {
      suivi = vol.suivi || null;
      vol = null;
    }
    return;
  }
  if (rail) {
    const c = moi();
    rail.t += dt;
    const v = cam.position.clone().sub(ctl.target),
      s = new THREE.Spherical().setFromVector3(v),
      a = 1 - Math.exp(-dt * Math.min(3.4, rail.t * 5)),
      b = 1 - Math.exp(-dt * Math.min(1.7, rail.t * 2.4));
    const [ex, ez] = J.lieu === 'dehors' ? versCamp(cam, c.pos, campIci(), rail.r, libreL()) : [0, 0];
    ctl.target.lerp(V.set(c.pos.x + ex, c.pos.y + rail.y, c.pos.z + ez), a);
    s.radius += (rail.r - s.radius) * b;
    if (rail.t < 3.4 && !rail.libre) {
      s.phi += (rail.phi - s.phi) * b;
      if (rail.th != null) s.theta += Math.atan2(Math.sin(rail.th - s.theta), Math.cos(rail.th - s.theta)) * b;
    }
    cam.position.setFromSpherical(s).add(ctl.target);
  }
  if (suivi) {
    if (!suivi.t.m.visible) suivi = null;
    else {
      V.copy(suivi.pos);
      V.y += 1.15;
      V.sub(ctl.target).multiplyScalar(1 - Math.exp(-dt * 4));
      ctl.target.add(V);
      cam.position.add(V);
    }
  }
  if (voulu && !rail) {
    const v = cam.position.clone().sub(ctl.target),
      r = v.length(),
      n = r + (voulu - r) * (1 - Math.exp(-dt * 6));
    cam.position.copy(ctl.target).add(v.setLength(n));
    if (Math.abs(n - voulu) < 0.01) voulu = null;
  }
  ctl.update();
  if (rail) {
    plancher(dt);
    return;
  }
  const d = Math.hypot(ctl.target.x, ctl.target.z),
    m = suivi?.dehors ? 1e5 : 900;
  if (d > m) {
    ctl.target.x *= m / d;
    ctl.target.z *= m / d;
  }
  {
    const y = sol(ctl.target.x, ctl.target.z),
      b = borne(ctl.target.y, y + 0.3, y + 9),
      e = (b - ctl.target.y) * Math.min(1, dt * 6);
    ctl.target.y += e;
    cam.position.y += e;
  }
  plancher(dt);
}
let bute = 0;
function plancher(dt) {
  const y = sol(cam.position.x, cam.position.z) + 0.6,
    b = Math.max(0, y - cam.position.y);
  bute = b > bute ? b : bute + (b - bute) * Math.min(1, dt * 5);
  cam.position.y += b;
}
$('#scene').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (ciel.actif) return ciel.libre();
    vol = null;
    const f = Math.exp(borne(e.deltaY, -120, 120) * 0.0016);
    if (rail) {
      rail.r = borne(rail.r * f, 4, 90);
      return;
    }
    const r = voulu ?? cam.position.distanceTo(ctl.target);
    voulu = borne(r * f, 1.6, dedans ? 16 : 170);
  },
  { passive: false },
);
ctl.addEventListener('start', () => {
  bagarre.touche();
  if (vol) {
    vol = null;
  }
  if (rail) rail.libre = true;
  retour = dedans ? retour : null;
});
const devant = (c, d, h, dx = 0) => {
    const [x, z] = versMonde(c, dx, d);
    return [x, h, z];
  },
  large = () => innerWidth > 900 || (innerWidth >= 600 && innerHeight <= 520) /* téléphone couché : panneau à droite */,
  face = (o, d, h, dx) => {
    const s = Math.sin(o.ry),
      k = Math.cos(o.ry);
    return [o.x + dx * k + d * s, h, o.z - dx * s + d * k];
  };
function versCitoyen(c) {
  if (c.dehors && c !== moi()) {
    const [X, Z] = centre(...c.dehors);
    if (Math.hypot(X - ctl.target.x, Z - ctl.target.z) > 200) decorVise = [...c.dehors];
    if (!c.t.m.visible) {
      const [x, z, a] = placeDehors(c);
      c.pos.set(x, sol(x, z), z);
      c.cap = c.but = a;
      c.act = { k: 'dehors' };
    } /* trop loin pour être déjà en place : on l'y met avant d'y aller */
  }
  const q = c.cap + (c.metier === 'tech' && c.act?.k === 'travail' ? 2 : 0),
    s = Math.sin(q),
    k = Math.cos(q),
    d = 3.3;
  focus([c.pos.x + s * d + k * 1.5, c.pos.y + 1.9, c.pos.z + k * d - s * 1.5], [c.pos.x, c.pos.y + 1.05, c.pos.z], {
    suivi: c,
    libre: c.dehors ? false : undefined,
  });
}
function versMaison(c) {
  const h = Math.max(1.3, HAUT[c.niveau] * 0.4),
    a = c.act?.k === 'repos' ? 1 : 0;
  /* assis devant chez lui : le cadre le prend aussi */ focus(
    devant(c, 10.2 + c.niveau * 0.35 + a * 1.8, h + 3.6, 5.2 - a * 2),
    devant(c, 0.4 + a * 1.8, h - a * 0.4, -a * 1.1),
    { zone: c.zone },
  );
}
function versChantier(k) {
  const h = k.c.fait ? k.h : 2,
    d = 9 + Math.max(0, h - 3) * 1.15;
  focus(
    face({ x: k.x3, z: k.z3, ry: k.ry }, d, h * 0.55 + 2.6, 5),
    face({ x: k.x3, z: k.z3, ry: k.ry }, 0, h * 0.42, 0),
    { zone: k.zone },
  );
}
function versCase(c) {
  const [X, Z] = centre(c.x, c.y),
    l = Math.hypot(X, Z),
    d = c.etat === 'inconnue' ? 112 : c.etat === 'passee' ? 84 : c.bat ? 44 : 58,
    k = d / l;
  if (Math.hypot(X - ctl.target.x, Z - ctl.target.z) > 200) decorVise = [c.x, c.y];
  focus(
    c.bat && vq(c)
      ? [X + 24, sol(X, Z) + 17, Z + 30]
      : [X * (1 - k) - Z * k * 0.25, sol(X, Z) + (c.etat === 'vue' ? 24 : 32), Z * (1 - k) + X * k * 0.25],
    [X, sol(X, Z) + 1, Z - (c.bat && vq(c) ? 8 : 0)],
    { libre: false },
  );
}
let decorVise = null;
const q0 = (n) => etiquettes.find((e) => e.s.textContent === n)?.zone;
const VA = {
  apercu: () => focus(...VUES.ensemble, { libre: false }),
  mirage: () => focus([-14, 9, 22], [30, 13, -60], { libre: false }),
  citoyens: () => focus([30, 33, 50], [0, 0, 4], { libre: false }),
  puits: () => focus([9.4, 4.4, 9.4], [5.6, 1.1, 3], { zone: q0('Puits') }),
  banque: () => focus([-8.2, 3, -4.4], [-16.4, 1.5, -0.4], { zone: q0('Banque') }),
  atelier: () => focus([7.4, 3.6, 5.4], [16, 1.3, 0], { zone: q0('Atelier') }),
  porte: () => focus([7, 5.4, R - 16], [0, 2.6, R - 1], { zone: q0('Grande Porte') }),
  rempart: () => focus([13, 7.5, R + 18], [6, 2.4, R], { libre: false }),
  cimetiere: () => focus([-4, 4, -28.3], [-7, 0.4, -36.8], { zone: q0('Cimetière') }),
  carte: () => focus([10, 44, 20], [6, 1, 96], { libre: false }),
  forum: () => focus([0, 2.5, 0.1], [0, 1.95, -6.5], { libre: false }),
  sujet: () => VA.forum(),
  nouveau: () => VA.forum(),
  tour: () => versChantier(parcelle(ch('Tour de guet'))),
  decharge: () => versChantier(parcelle(ch('Décharge publique'))),
  catapulte: () => versChantier(parcelle(ch('Catapulte primitive'))),
  branche: (b) => {
    const k = parcelle(ch(b)),
      [x, z] = k ? [k.x3, k.z3] : b === 'Atelier' ? [16, 0] : [5.6, 3];
    focus(
      ...(VUES.quartiers[b] || [
        [x + 8, 17, z + 18],
        [x, 1, z],
      ]),
      { libre: false },
    );
  },
  maison: entrerMaison,
  maisonDe: (c) =>
    !maisonVisee && visible(c) && (c.dehors || (corpsVise && c.t.m.visible) || (c.enligne && c !== moi()))
      ? versCitoyen(c)
      : versMaison(c),
  suivre: versCitoyen,
  case: versCase,
  pres: (p) => {
    if (p.dedans) return focus(...dePied(p));
    const f = 1 + 12 / Math.hypot(p[0], p[2]),
      x = p[0] * f,
      z = p[2] * f;
    focus([x, sol(x, z) + 6, z], [p[0], p[1] + 0.9, p[2]], { libre: false });
  }, // au rempart ou au pied du mur : on regarde l'ouvrage du dehors
  chantier: (K) => {
    const l = lieuDe(K),
      vu = l === 'rempart' && am.vu.get(K.n);
    if (vu?.length) {
      const L = vu
        .map((q) => q[1])
        .sort(
          (a, b) =>
            Math.hypot(a[0] - ctl.target.x, a[2] - ctl.target.z) - Math.hypot(b[0] - ctl.target.x, b[2] - ctl.target.z),
        );
      return VA.pres(
        (L[0].dedans &&
          L.find((p) => {
            const [a, v, o] = dePied(p);
            return Math.hypot(...degage(a, v, o.zone).map((q, i) => q - a[i])) < 0.1;
          })) ||
          L[0],
      );
    }
    if (l === 'branche') VA.branche(K.b);
    else if (typeof l === 'string') VA[l]();
    else versChantier(l);
  },
  dehors: () => {
    if (!rail) {
      const c = moi();
      vole([c.pos.x + 6, c.pos.y + 6.5, c.pos.z + 11], [c.pos.x, c.pos.y + 1.1, c.pos.z]);
      attendre.push([
        1.6,
        () => {
          if (J.lieu !== 'ville' && !rail && page?.nom === 'dehors') etatRail();
        },
      ]);
    }
  },
  ruine: () => etatRail(11, 0.52, 0, 1.1),
  rien: () => {},
};
let corpsVise = false,
  maisonVisee = false;
/* ce que le joueur a cliqué dans la ville : le citoyen ou sa maison. Depuis un menu, aucun des deux : le citoyen s'il est dehors ou en ligne, sinon sa maison, devant laquelle il est assis */ const visible =
  (c) => c.vivant && !c.ailleurs;
// La carte vue du ciel : la caméra monte, un voile de poussière passe, la maquette apparaît ; et l'inverse au retour
let bascule = false;
const cielO = { img: (k) => S0.img(k), murs: () => MURS },
  poudre = async (f, d = 0.45) => {
    const v = $('#poudre');
    v.style.transitionDuration = d + 's';
    v.classList.add('la');
    await attend(calme ? 0.15 : d);
    try {
      await f();
    } finally {
      v.classList.remove('la');
    }
  };
// Vraie partie : la carte est la dernière que le jeu a affichée. Le portail le dit, et propose la page qui la
// montre sans l'ouvrir de lui-même
function carteDatee() {
  const t = REEL.carteVue,
    vieux = !t || Date.now() - t > 6e5;
  if (J.lieu !== 'ville' || !vieux) return;
  const h = t && new Date(t),
    porte = lien('Ouvrir la Grande Porte', () => {
      if (ciel.actif) ciel.ferme();
      ouvre('porte');
    });
  dit([
    t
      ? `Carte vue le ${h.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${h.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}. `
      : 'La carte n’a pas encore été affichée. ',
    porte,
    t ? ' pour voir celle du moment.' : ' pour la voir.',
  ]);
}
async function versCiel() {
  if (ciel.actif || bascule || dedans || trajet || nuitVa || J.lieu === 'ruine') return;
  bascule = true;
  ferme();
  if (REEL.actif || inconnu('carte')) carteDatee();
  const p = ctl.target;
  vole([p.x * 0.4, 150, p.z * 0.4 + 60], [p.x * 0.3, 0, p.z * 0.3], calme ? 0.5 : 1.1);
  ciel.prepare(cielO).catch(() => {});
  await attend(calme ? 0.1 : 0.3);
  try {
    await poudre(async () => {
      ctl.enabled = false;
      designe(null);
      $('#bulle').classList.remove('la');
      await ciel.ouvre(cielO);
    }, 0.3);
  } catch (e) {
    console.error(e);
    ctl.enabled = true;
  }
  bascule = false;
  tiroir();
}
async function duCiel(apres) {
  if (!ciel.actif || bascule) return;
  bascule = true;
  if (page?.nom === 'case') ferme();
  ciel.descend();
  await poudre(async () => {
    ciel.quitte();
    ctl.enabled = true;
    rendu.shadowMap.needsUpdate = true;
  }, 0.35);
  bascule = false;
  tiroir();
  if (apres) apres();
  else if (J.lieu === 'ville') vole(...VUES.ensemble, 1.6);
  else {
    VA.dehors();
    etatRail();
  }
}
ciel.sort = () => duCiel();
function va(nom, arg) {
  if (nom === 'visite') nom = 'maisonDe';
  /* vraie partie : la page du citoyen est celle du jeu */ if (ciel.actif) {
    if (nom === 'case') {
      ciel.montre(arg);
      return;
    }
    if (nom === 'rien') return;
    duCiel(() => va(nom, arg));
    return;
  }
  bagarre.cede();
  if (nom !== 'maison' && dedans) sortirMaison();
  if (J.lieu !== 'ville' && !['dehors', 'ruine', 'case', 'suivre'].includes(nom)) return;
  choisi = nom === 'maisonDe' ? arg : null;
  if (nom !== 'maisonDe' && nom !== 'suivre') suivi = null;
  (VA[nom] || VA.rien)(arg);
  corpsVise = maisonVisee = false;
}
const dernier = (c) => {
  for (const s of M.FORUM) for (const [a, , , x] of [...s.m].reverse()) if (a === c.nom) return [s.t, x];
  return null;
};
function fait(c) {
  const s = activite(c);
  return c.vivant && !c.dehors && c.t.m.visible && !c.enligne && c !== moi() && c.act?.k !== 'repos'
    ? s + ' Hors ligne.'
    : s;
}
function activite(c) {
  if (!c.vivant) return c.cause;
  if (c.dehors) return 'Dehors, quelque part dans le sable.';
  if (!c.t.m.visible) return c.enligne ? '' : 'Volets clos, lanterne éteinte.';
  const A = c.act;
  if (A?.k === 'repos') return 'Se repose devant chez soi, hors ligne.';
  if (A?.k === 'veille') return 'Monte la garde sur le rempart.';
  if (A?.k === 'marche') return A.lieu ? 'En chemin.' : 'Rentre à la maison.';
  const s = A?.k === 'lieu' ? A.lieu.n : METIERS[c.metier].dit;
  return s[0].toUpperCase() + s.slice(1) + '.';
}
void dernier;
function meurt(c, r0, cause) {
  transforme(
    c,
    () => {
      Object.assign(c, {
        vivant: false,
        enligne: false,
        veille: false,
        ruine: r0,
        cause,
        jourMort: J.jour,
        corps: !c.dehors,
        dehors: null,
      });
    },
    true,
    1.5,
  );
}

/* ---------- Portraits du forum : la vraie tête de chacun ---------- */
const sceneP = new THREE.Scene(),
  camP = new THREE.PerspectiveCamera(24, 1, 0.05, 10),
  cible = new THREE.WebGLRenderTarget(112, 112, { samples: 4 }),
  portraits = new Map(),
  file = [];
{
  const a = new THREE.DirectionalLight('#ffe2bd', 3.2),
    b = new THREE.HemisphereLight('#c8d6e6', '#6a4a30', 1.5);
  a.position.set(1.4, 1.6, 2);
  sceneP.add(a, b);
}
function portrait(c) {
  const k = c.nom + c.metier + c.role,
    o = document.createElement('canvas');
  o.width = o.height = 112;
  const p = portraits.get(k);
  if (p) o.getContext('2d').drawImage(p, 0, 0);
  else file.push([k, c, o]);
  return o;
}
function tireP() {
  if (!file.length) return;
  if (!corps[file[0][1].corpsN].pret) {
    file.push(file.shift());
    return;
  }
  const [k, c, o] = file.shift();
  if (!portraits.has(k)) {
    const T2 = new Troupe(c.corpsN);
    scene.remove(T2.m);
    sceneP.add(T2.m);
    T2.tenue(c.metier, 'porte', c.role);
    teinter(c, T2);
    T2.anime(0, 'idle_neutral_03', c.ph);
    T2.m.frustumCulled = false;
    T2.m.rotation.y = 0.35;
    const h = corps[c.corpsN].ancres?.tete?.p?.[1] ?? 1.62;
    camP.position.set(0, h + 0.05, 1.75);
    camP.lookAt(0, h - 0.02, 0);
    sceneP.background = new THREE.Color('#4a3020');
    const e = rendu.toneMappingExposure;
    rendu.setRenderTarget(cible);
    rendu.render(sceneP, camP);
    const b = new Uint8Array(112 * 112 * 4);
    rendu.readRenderTargetPixels(cible, 0, 0, 112, 112, b);
    rendu.setRenderTarget(null);
    rendu.toneMappingExposure = e;
    sceneP.remove(T2.m);
    T2.m.dispose();
    const f = document.createElement('canvas');
    f.width = f.height = 112;
    const x = f.getContext('2d'),
      im = x.createImageData(112, 112);
    for (let y = 0; y < 112; y++)
      for (let i = 0; i < 112 * 4; i++) {
        const v = b[(111 - y) * 448 + i];
        im.data[y * 448 + i] = i % 4 === 3 ? 255 : 255 * (v / 255) ** (1 / 2.2);
      }
    x.putImageData(im, 0, 0);
    portraits.set(k, f);
  }
  o.getContext('2d').drawImage(portraits.get(k), 0, 0);
}

/* ---------- Commandes ---------- */
let auto = true,
  debut = 0,
  nuitVa = null;
function leger(v) {
  etat.leger = v;
  passes();
  redecor();
  soleil.shadow.mapSize.setScalar(v ? 1536 : 4096);
  soleil.shadow.map?.dispose();
  soleil.shadow.map = null;
  taille();
}
if (AFF.leger) {
  auto = false;
  leger(true);
}
if (AFF.ombrage) ombrage(true);
function redecor() {
  if (ancre) {
    const [x, y] = ancre;
    ancre = null;
    decor(x, y);
  }
}
function metHeure(h) {
  J.heure = etat.heure = Math.min(24, h);
  heure();
  tiroir();
}
function nuitSuivante() {
  if (REEL.actif) return refus('Cela se fait avec les boutons du jeu : ouvrez la Grande Porte.');
  if (nuitVa) return;
  if (J.lieu === 'ruine') return refus('Sortez d’abord de la ruine.');
  toutMontre();
  ferme();
  nuitVa = { h: etat.heure, fait: false };
  dit('La nuit tombe…');
}
function passeNuit(dt) {
  if (!nuitVa) return;
  nuitVa.h += dt * (nuitVa.h > 21 && nuitVa.h < 29 ? 2.6 : 2);
  if (nuitVa.h >= 24 && !nuitVa.fait) {
    nuitVa.fait = true;
    const m0 = moi();
    M.nuit();
    if (J.lieu === 'dehors') {
      if (!J.cache) M.seBlesse();
      J.cache = false;
      M.GAZ[0].p.push(
        J.blesse
          ? 'Vous avez passé la nuit dehors. Vous en revenez blessée.'
          : 'Vous avez passé la nuit dehors, et personne ne sait comment.',
      );
    }
    void m0;
    for (const c of citoyens) {
      if (c !== moi()) c.act = null;
      majZone(c);
    }
    refaire();
    rangeBanque();
    for (const k of PARC) if (k.c.t) dresse(k);
    if (ancre) {
      const [x, y] = ancre;
      ancre = null;
      decor(x, y);
    }
    dresseAmeliorations();
  }
  etat.heure = nuitVa.h % 24;
  if (nuitVa.h >= 31.6) {
    nuitVa = null;
    metHeure(7.6);
    ouvre('gazette');
  } else heure();
  J.heure = etat.heure;
}
const S0 = { img: () => '' };
const vusCh = new Map(),
  photoCh = () => M.CH.forEach((k) => vusCh.set(k, k.fait));
function relu() {
  for (const c of citoyens) majZone(c);
  refaire();
  rangeBanque();
  for (const k of M.CH) if (vusCh.has(k) && vusCh.get(k) !== k.fait) majChantier(k, vusCh.get(k));
  photoCh();
  if (ancre) {
    const [x, y] = ancre;
    ancre = null;
    decor(x, y);
  }
  dresseAmeliorations();
  if (ciel.actif) ciel.maj();
  tiroir();
}
function reglages() {
  return [
    coche('Mode léger (image plus simple, plus fluide)', etat.leger, (v) => {
      auto = false;
      AFF.leger = v;
      leger(v);
    }),
    coche('Ombrage au sol et dans les coins (sans effet en mode léger)', AFF.ombrage, (v) => {
      AFF.ombrage = v;
      ombrage(v);
    }),
    rang(null, 'Images par seconde', Object.assign(el('b', '', $('#ips').textContent), { id: 'ips2' })),
  ];
}
// Démo à découvrir (decouverte.js) : la page ouverte fait apparaître ce qu'elle montre
function toutMontre() {
  if (decouvreTout()) relu();
}
brancher({
  relu,
  decouvre: (nom) => {
    if (nom === 'dieu') toutMontre();
    else if (decouvre(nom)) relu();
  },
  toutMontre,
  distance: redecor,
  agresse: (c, issue) => bagarre.lance(moi(), c, issue),
  passe: () => bagarre.passe(),
  ciel: versCiel,
  auCiel: () => ciel.actif,
  sortCiel: () => ciel.ferme(),
  etiqMaisons,
  va,
  fermee: (p) => {
    if (ciel.actif) {
      ciel.montre(null);
      choisi = null;
      return;
    }
    choisi = null;
    suivi = null;
    if (dedans) sortirMaison();
    if (J.lieu !== 'ville') {
      if (p.nom === 'case' || p.nom === 'suivre') {
        retour = null;
        VA.dehors();
        etatRail();
      }
      return;
    }
    retour = null; /* fermer un panneau ne ramène jamais la caméra en arrière : on reste où l'on regarde */
  },
  refaire,
  meurt,
  fait,
  portrait,
  visible,
  reglages,
  niveau,
  bouge,
  sortVille,
  rentre,
  entreRuine,
  heure: metHeure,
  releve: (c) => {
    transforme(c, () => {
      Object.assign(c, { vivant: true, ruine: '', enligne: true, corps: false });
    });
  },
  banque: () => rangeBanque(),
  eau: () => {},
  porte: () => {},
  change: () => {
    tiroir();
    const q = M.coupJoue();
    if (q && J.lieu === 'dehors') lanceCombat(q.tue, q);
  },
  chantier: majChantier,
  affiches: () => affichage(),
  sol: auSol,
  camp: auSol,
  batiment: () => {
    const b = M.ici();
    if (!b.bat.sable) nuage(...placeBat(b), 9, 60, 1);
    batiments();
  },
  poussiere: () => {
    const c = moi().pos;
    nuage(c.x, c.z, 2, 14, c.y);
  },
  tue: () => lanceCombat(true, M.coupJoue() || { arme: 'poing' }),
  rate: () => lanceCombat(false, M.coupJoue() || { arme: 'poing' }),
  cache: () => {},
  tir: (c) => {
    const k = parcelle(ch('Catapulte primitive')),
      o = pose('u_caisse'),
      [X, Z] = centre(c.x, c.y),
      d = Math.hypot(X, Z);
    scene.add(o);
    tirs.push({
      o,
      a: new THREE.Vector3(k.x3, 3, k.z3),
      b: new THREE.Vector3(X, sol(X, Z), Z),
      t: 0,
      h: 30 + d * 0.16,
    });
  },
  imgNiv: (i) => {
    const x = el('img');
    x.src = I['home' + i];
    x.alt = NIVEAUX[i];
    return x;
  },
  imgMet: (c) => {
    const x = el('img');
    x.src = I['j_' + c.metier];
    x.alt = '';
    return x;
  },
  lie: (b, x) => {
    const f = () => {
        sousMenu =
          x && typeof x === 'object'
            ? x.etat
              ? { forme: () => ({ case: x }) }
              : x.t?.m && x.dehors && x !== moi()
                ? { corps: x }
                : { forme: () => x, x }
            : { forme: () => x };
      },
      g = () => {
        sousMenu = null;
      };
    b.addEventListener('pointerenter', f);
    b.addEventListener('pointerleave', g);
    b.addEventListener('focus', () => {
      if (b.matches(':focus-visible')) f();
    });
    b.addEventListener('blur', g);
  },
  panneau: () => {
    if (!page) sousMenu = null;
  },
});
godmode({
  nuit: nuitSuivante,
  occupe: () => !!(trajet || nuitVa || ruine),
  libere: (c) => {
    if (c.act?.lieu) occupe.delete(c.act.lieu);
    c.act = null;
  },
  zone: majZone,
  chantiers() {
    for (const k of PARC) {
      if (!k.c.fait) k.vu = 0;
      dresse(k);
      k.e.p.y = auDessus(k);
    }
    dresseAmeliorations();
    refaire();
  },
}); // démo seulement : ne fait rien dans une vraie partie
const tirs = [];
function volTir(dt) {
  for (let i = tirs.length - 1; i >= 0; i--) {
    const q = tirs[i];
    q.t = Math.min(1, q.t + dt / 3.4);
    q.o.position.lerpVectors(q.a, q.b, q.t);
    q.o.position.y += Math.sin(q.t * pi) * q.h;
    q.o.rotation.set(q.t * 9, q.t * 5, 0);
    if (q.t === 1) {
      scene.remove(q.o);
      nuage(q.b.x, q.b.z, 2, 20, q.b.y);
      tirs.splice(i, 1);
    }
  }
}
$('#fermer').onclick = () => ferme();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'Escape') {
    enArriere(true);
    return;
  }
  if (interieur.actif()) {
    if (!page && !$('#confirme.la')) interieur.clavier(e);
    return;
  }
  const d = { ArrowUp: [0, 1, 1], ArrowDown: [0, -1, 4], ArrowLeft: [-1, 0, 8], ArrowRight: [1, 0, 2] }[e.key];
  if (!d || e.repeat) return;
  if (J.lieu === 'dehors' && page?.nom === 'dehors') {
    e.preventDefault();
    bouge(d[0], d[1]);
  }
});
// Clic droit : retour en arrière, comme Échap. Un clic droit glissé déplace toujours la vue ; dans un champ de
// texte, le menu du navigateur reste.
{
  let d = null;
  const champT = (e) => e.target.closest?.('input, textarea, select');
  addEventListener(
    'pointerdown',
    (e) => {
      d = e.button === 2 && !champT(e) && !e.shiftKey ? [e.clientX, e.clientY] : null;
    },
    true,
  );
  addEventListener(
    'pointerup',
    (e) => {
      if (e.button === 2 && d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 6 && !nuitVa) enArriere();
      d = null;
    },
    true,
  );
  addEventListener('contextmenu', (e) => {
    if (e.button === 2 && !champT(e) && !e.shiftKey) e.preventDefault();
  });
}
$('#tiroir').inert = true;
const rayon = new THREE.Raycaster(),
  souris = new THREE.Vector2();
let bas = null;
const plat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const coffreB = new THREE.Box3(),
  coffreV = {
    ouvre: () => ouvre('maison', { o: 'coffre' }, true),
    nom: () => ['Votre coffre', `${M.compte(J.coffre)} objets`],
    forme: () => {
      const [x, z] = versMonde(moi(), ...DANS.coffre);
      return { boite: [x, coupe.y + 0.33, z, moi().ry] };
    },
  },
  boiteG = new THREE.BoxGeometry(1.02, 0.68, 0.66);
function vise(e) {
  souris.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  rayon.setFromCamera(souris, cam);
  if (J.lieu === 'ruine') return null;
  if (dedans && coupe && !vol) {
    const [x, z] = versMonde(moi(), ...DANS.coffre),
      y = coupe.y;
    coffreB.min.set(x - 0.55, y, z - 0.45);
    coffreB.max.set(x + 0.55, y + 0.75, z + 0.45);
    if (rayon.ray.intersectBox(coffreB, V)) return coffreV;
  }
  let m = null,
    d = 1e9;
  for (const h of rayon.intersectObjects(cibles)) {
    if (dedans && h.object === moi().zone) continue;
    m = h.object.userData;
    d = h.distance;
    if (affiches.includes(h.object)) return m;
    break;
  }
  const poster = rayon.intersectObjects(affiches)[0];
  if (poster?.object.userData.ouvre && poster.distance < d + 1.2) return poster.object.userData;
  for (const c of citoyens)
    if (c.t.m.visible && !(dedans && c === moi())) {
      V.copy(c.pos);
      V.y += 0.95;
      const t = V.clone().sub(rayon.ray.origin).dot(rayon.ray.direction);
      if (t > 0 && t < d + 3.2) {
        rayon.ray.at(t, V2);
        V2.sub(V);
        if (Math.hypot(V2.x, V2.z) < 0.42 + t * 0.004 && Math.abs(V2.y) < 1.05)
          return (c.vise ||= {
            corps: c,
            ouvre: () => {
              corpsVise = true;
              ouvre(c === moi() && J.lieu !== 'ville' ? 'dehors' : 'visite', c);
              corpsVise = false;
            },
            nom: () => [c === moi() ? 'Vous' : c.nom, [M.metierDe(c), M.roleDe(c)].filter(Boolean).join(', ')],
          });
      }
    }
  if (!m && rayon.ray.intersectPlane(plat, V)) {
    const F = [ch('Douves'), ch('Grand fossé')].find((k) => fini(k));
    /* le fossé et l'eau des douves, au pied du rempart */ if (
      F &&
      MURS.some((p) => {
        const x = V.x - p[0],
          z = V.z - p[2],
          s = Math.sin(p[3]),
          c = Math.cos(p[3]),
          n = x * s + z * c;
        return n > 2 && n < 4.7 && Math.abs(x * c - z * s) < 3.1;
      })
    )
      return (F.vise ||= { ouvre: () => ouvreCh(F, V.toArray()), nom: () => [F.n], forme: () => ({ posees: [] }) });
  }
  if (!m && rayon.ray.intersectPlane(plat, V) && norme(V.x, V.z) > R + 4 && V.distanceTo(cam.position) < 420) {
    const x = Math.round(V.x / CASE),
      y = -Math.round(V.z / CASE),
      c = carte.get(cle(x, y));
    if (c && (x || y))
      return (c.vise ||= {
        voisine: () => !REEL.actif && J.lieu === 'dehors' && Math.abs(c.x - J.x) + Math.abs(c.y - J.y) === 1,
        ouvre(e) {
          if (trajet) return;
          if (this.voisine() && e?.pointerType !== 'touch') bouge(c.x - J.x, c.y - J.y);
          else ouvre('case', c);
        },
        nom() {
          const n = this.etat();
          return this.voisine() ? [`Aller en ${n[0]} (1 PA)`, n[1]] : n;
        },
        etat: () => [
          M.nomCase(c),
          c.etat === 'inconnue' ? 'jamais explorée' : c.etat === 'passee' ? 'pas visitée aujourd’hui' : M.zTexte(c),
        ],
        forme: () => ({ case: c }),
      });
  }
  return m;
}
$('#scene').addEventListener('pointerdown', (e) => {
  bas = [e.clientX, e.clientY];
  $('#bulle').classList.remove('la');
});
$('#scene').addEventListener('pointerup', (e) => {
  if (e.button === 0 && bas && interieur.actif()) interieur.touche(e, bas);
  else if (e.button === 0 && bas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 6 && !nuitVa) {
    if (bagarre.passe()) {
      /* un clic passe la scène */
    } else if (ciel.actif) {
      const c = !ciel.pince() && ciel.vise(e);
      if (c && (c.x || c.y)) ouvre('case', c);
      else if (c) ciel.ferme();
    } else {
      const q = vise(e);
      if (q) q.ouvre?.(e);
      else if (!dedans && J.lieu !== 'ruine') toucheSecret(rayon.ray, e.pointerType === 'touch');
    }
  }
  bas = null;
});
// Un lieu dont l'étiquette est déjà là : elle s'éclaire, et on n'écrit pas deux fois le même nom. Jamais de détail
// (nombre, état) sur une étiquette.
let etiqD = null;
function designe(s) {
  const e = (s && etiquettes.find((q) => q.zone && q.zone.userData === s && q.o > 0.35 && q.v)) || null;
  if (e === etiqD) return;
  etiqD?.b.classList.remove('designee');
  etiqD = e;
  e?.b.classList.add('designee');
}
$('#scene').addEventListener('pointermove', (e) => {
  if (J.lieu === 'ruine') return;
  if (e.buttons || e.pointerType === 'touch') {
    if (ciel.actif && e.buttons) ciel.libre();
    return;
  }
  if (ciel.actif) {
    const c = ciel.vise(e),
      b = $('#bulle');
    $('#scene').classList.toggle('vise', !!c);
    if (c) {
      b.replaceChildren(document.createTextNode(ciel.dit(c)));
      b.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 260)}px, ${Math.min(e.clientY + 18, innerHeight - 40)}px)`;
    }
    b.classList.toggle('la', !!c);
    return;
  }
  const s = vise(e);
  sousSouris = s;
  $('#scene').classList.toggle('vise', !!s && (s.actif?.() ?? true));
  designe(s);
  const n = !etiqD && s?.nom?.(),
    mene = s?.mene?.() || '',
    b = $('#bulle');
  if (n || mene) {
    if (!n) b.replaceChildren();
    else if (s.qui || s.corps) nomme(b, s.qui || s.corps);
    else b.replaceChildren(document.createTextNode(n[0]));
    if (mene) b.append(n ? el('small', '', mene) : mene);
    poseBulle(b, e);
  }
  b.classList.toggle('la', !!(n || mene));
});
document.addEventListener('pointerover', (e) => {
  if (e.target.closest?.('#volet, #tiroir, #bandeau')) {
    sousSouris = null;
    designe(null);
    if (!ciel.actif) $('#bulle').classList.remove('la');
  }
});
$('#scene').addEventListener('pointerleave', () => {
  sousSouris = null;
  designe(null);
  $('#bulle').classList.remove('la');
});

/* ---------- Étiquettes : elles viennent quand on regarde le lieu, et s'effacent sinon ---------- */
let tourE = 0;
const libreL = () => innerWidth - (page && large() ? $('#volet').offsetWidth + 24 : 0); // largeur de l'image que le panneau ne couvre pas
REEL.affiche = () => affichage();
function suitEtiquettes(dt) {
  const dehors = norme(ctl.target.x, ctl.target.z) > R + 3,
    haut = cam.position.y > 26;
  tourE = (tourE + 1) % 12;
  const prises = [];
  etiquettes.forEach((e, i) => {
    V.copy(e.p).project(cam);
    const d = cam.position.distanceTo(e.p),
      ec = Math.hypot(V.x * 0.92, V.y * 0.85),
      devantC = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05;
    let but = 0;
    if (
      devantC &&
      !e.muet &&
      !(e.lieu && fini(e.de)) &&
      (e.genre !== 'lieu' || !e.de || fini(e.de)) &&
      !page &&
      !nuitVa &&
      J.lieu !== 'dehors' &&
      !(e.genre === 'maison' && inconnu('citoyens'))
    ) {
      const q = AFF[{ lieu: 'lieux', moi: 'moi', maison: 'maisons', chantier: 'chantiers' }[e.genre]];
      if (q === 'jamais') but = 0;
      else if (q === 'toujours') but = e.genre === 'chantier' && !e.de.fait ? 0 : 1 - lisse(250, 320, d);
      else if (e.genre === 'maison') but = (1 - lisse(0.2, 0.5, ec)) * (1 - lisse(22, 34, d)) * lisse(3, 7, d);
      else if (e.genre === 'lieu' || e.genre === 'moi')
        but =
          (haut ? 1 - lisse(0.85, 1.15, ec) : 1 - lisse(0.3, 0.72, ec)) * (1 - lisse(250, 320, d)) * lisse(2.5, 6, d);
      else if (e.genre === 'chantier')
        but = !e.de.fait ? 0 : (1 - lisse(0.2, 0.5, ec)) * (1 - lisse(26, 40, d)) * lisse(3, 7, d);
      else but = dehors ? (1 - lisse(0.25, 0.85, ec)) * (1 - lisse(150, 230, d)) : 0;
      if (but > 0.02 && e.zone && i % 12 === tourE && !haut && q !== 'toujours') {
        rayonC.set(cam.position, V2.copy(e.p).sub(cam.position).normalize());
        rayonC.far = d - 1;
        e.cache = rayonC.intersectObjects(cibles).some((h) => h.object !== e.zone && !affiches.includes(h.object));
      }
      if (e.cache && !haut && q !== 'toujours') but = 0;
      if (but > 0.02) {
        e.l ||= e.b.offsetWidth + 6;
        const x = dansEcran(((V.x + 1) / 2) * innerWidth, e.l),
          y0 = ((1 - V.y) / 2) * innerHeight,
          m = e.o > 0.5 ? 0 : 6;
        let y = y0;
        const leve = e.genre === 'moi' || e.genre === 'lieu';
        if (leve) {
          for (let n = 0; n < 4; n++) {
            const q = prises.find((q) => Math.abs(q.x - x) < (q.l + e.l) / 2 + 4 && Math.abs(q.y - y) < 32);
            if (!q) break;
            y = q.y - 34;
          }
          e.monte = (e.monte || 0) + (y - y0 - (e.monte || 0)) * Math.min(1, dt * 8);
        }
        if (!leve && prises.some((q) => Math.abs(q.x - x) < (q.l + e.l) / 2 + m && Math.abs(q.y - y) < 30 + m)) but = 0;
        else prises.push({ x, y, l: e.l });
      }
    }
    e.o += (but - e.o) * Math.min(1, dt * (but > e.o ? 5 : 8));
    const v = e.o > 0.02 && devantC;
    if (v !== e.v) {
      e.v = v;
      e.b.style.visibility = v ? 'visible' : 'hidden';
    }
    if (v) {
      e.b.style.opacity = e.o.toFixed(2);
      e.b.style.pointerEvents = e.o > 0.4 ? 'auto' : 'none';
      e.b.style.zIndex = Math.round(500 - Math.min(490, d * 2));
      e.b.style.transform = `translate(${dansEcran(((V.x + 1) / 2) * innerWidth, e.l || 0)}px, ${((1 - V.y) / 2) * innerHeight + (e.monte || 0)}px) translate(-50%, -100%)`;
    }
  });
}

/* ---------- Une agression : ce que la ville prête à agression.js ---------- */
const portesM = new Map(),
  noirP = new THREE.MeshBasicMaterial({
    color: '#0b0705',
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
function facade(n) {
  if (!portesM.has(n)) {
    const r = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1)),
      L = pieces['m' + n].map(({ g }) => new THREE.Mesh(g, noirP)),
      Z = [0.7, 1.1, 1.5]
        .flatMap((y) => {
          r.ray.origin.set(-0.98, y, 2.4);
          const h = r.intersectObjects(L)[0];
          return h ? [h.point.z] : [];
        })
        .sort((a, b) => a - b);
    portesM.set(n, Z[1] ?? Z[0] ?? 1);
  }
  return portesM.get(n);
}
// Celui qui est chez lui sort par sa porte : elle s'ouvre sur le noir de la maison, et se referme derrière lui
function entreeDe(c) {
  if (c.dehors) {
    const k = campIci(),
      q = c.pos,
      s = k ? [k.cx, k.cz] : [q.x, q.z],
      a = arret(J.x, J.y),
      d = Math.hypot(a[0] - s[0], a[1] - s[1]) || 1,
      au = (u) => ecarte(s[0] + ((a[0] - s[0]) / d) * u, s[1] + ((a[1] - s[1]) / d) * u, 0.45),
      p = au(1.6);
    return {
      dedans: [p[0], sol(...p), p[1]],
      cap: Math.atan2(a[0] - s[0], a[1] - s[1]),
      seuil: au(2.2),
      places: [au(3), au(3.8)],
      pose() {},
      ouvre() {},
      fermee: () => true,
      ote() {},
    };
  }
  const n = c.niveau,
    tente = n < 2,
    f = tente ? 1.5 : facade(n),
    x = tente ? -0.35 : -0.98,
    P = (z, u = x) => versMonde(c, u, z),
    o = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.86).translate(0.42, 0.93, 0), noirP);
  let k = 0;
  {
    const [X, Z] = P(f + 0.02, x - 0.42);
    o.position.set(X, sol(c.x, c.z) + 0.05, Z);
    o.rotation.y = c.ry;
    o.scale.x = 0.001;
  }
  const [X, Z] = P(tente ? 0.7 : f - 0.5);
  return {
    dedans: [X, sol(X, Z), Z],
    cap: c.ry,
    seuil: P(f + 0.6),
    places: [P(f + 1.5), P(f + 2.2), P(4.4), P(5.2), P(5.4, 0.2)],
    pose() {
      if (!tente) scene.add(o);
    },
    ouvre(v, dt) {
      k = borne(k + (v ? dt : -dt) / 0.55, 0, 1);
      o.scale.x = Math.max(0.001, k * k * (3 - 2 * k));
    },
    fermee: () => tente || k === 0,
    ote() {
      scene.remove(o);
      o.geometry.dispose();
    },
  };
}
// Sur le chemin de ronde, entre deux pans : l'agresseur arrive de côté
function rondeDe(c) {
  const p = jour.nuit > 0.45 && c.act?.k === 'veille' && essaiVeille.pans()[c.act.pan];
  if (!p) return null;
  const o = [c.pos.x, c.pos.z],
    axe = p.ry + Math.PI / 2,
    t = [Math.sin(axe), Math.cos(axe)],
    au = (x, z, s, l) => [x + t[0] * s * l, z + t[1] * s * l];
  return {
    y: c.pos.y,
    axe,
    t,
    vers: (x, z, s, d) => [au(x, z, s, d + 4), au(x, z, s, d)],
    loin: (x, z, p) => [au(x, z, (p[0] - o[0]) * t[0] + (p[1] - o[1]) * t[1] > 0 ? 1 : -1, 4.4)],
  };
}
const etroitV = () => (innerWidth < innerHeight ? 1.35 : 1),
  bagarre = agression({
    cam,
    scene,
    sol,
    citoyens,
    geste,
    naturelle,
    allure,
    chemin,
    chezLui,
    J: () => J,
    libre: () => !nuitVa && !trajet && !dedans && !ruine && !ciel.actif && REEL.pret !== false,
    ronde: rondeDe,
    entree: entreeDe,
    nuage,
    memoire: REEL.actif
      ? 180
      : 1e7 /* vraie partie : la posture de blessé ne tient que trois minutes, la suite n'est pas connue */,
    lache: (l) => occupe.delete(l),
    largeur: libreL,
    milieu: () => libreL() / 2,
    placeMoi: () => arret(J.x, J.y),
    libreDehors: (x, z) => ecarte(x, z, 0.4),
    rentre: (c) => ({ k: 'marche', s: chemin({ bouts: [[c.pos.x, c.pos.z]] }, chezLui(c)), i: 0 }),
    vole: (p, v) =>
      vole(
        p.map((q, i) => v[i] + (q - v[i]) / etroitV()),
        v,
        2.3,
      ),
    camAvant: () => vol?.fin || { p: cam.position.toArray(), v: ctl.target.toArray() },
    camApres({ p, v }, lieu) {
      if (J.lieu !== lieu || trajet || ciel.actif) return;
      if (lieu === 'dehors') etatRail();
      else
        vole(
          p.map((q, i) => v[i] + (q - v[i]) / etroitV()),
          v,
          2.6,
        );
    },
    meurt: (c) => {
      if (REEL.actif) Object.assign(c, { enligne: false, dehors: null });
    },
  });

// Vraie partie : le jeu vient d'afficher comment l'agression du joueur s'est réglée (extension/agression.js)
{
  const av = REEL.recu;
  REEL.recu = (m) => {
    if (m.quoi !== 'agression') return av?.(m);
    const v = citoyens.find((c) => c.visite === +m.visite && c !== moi());
    if (REEL.pret && v && ['rien', 'blesse', 'tombe'].includes(m.issue)) bagarre.lance(moi(), v, m.issue);
  };
}

/* ---------- Boucle ---------- */
let decX = 0,
  decY = 0,
  avant = 0,
  images = 0,
  depuis = 0,
  lent = 0,
  pair = 0,
  ombreA = 0;
const dansEcran = (x, l) => (x > 0 && x < innerWidth ? borne(x, l / 2 + 3, innerWidth - l / 2 - 3) : x); // une étiquette visible n'est jamais coupée au bord
function cadre(dt) {
  const v = $('#volet');
  const l = page && !trajet?.envol && large() ? v.offsetWidth + 20 : 0,
    g =
      large() && ['menu', 'carte-gauche'].some((k) => document.body.classList.contains(k)) && !trajet?.envol
        ? $('#tiroir').offsetWidth + 12
        : 0,
    bx = (l - g) / 2,
    by =
      page && !large()
        ? innerHeight * (J.lieu === 'dehors' ? 0.29 : 0.24)
        : innerHeight <= 520
          ? ($('#fiche.la')?.offsetHeight || 0) * 0.5
          : 0,
    a = Math.min(1, dt * 4);
  decX += (bx - decX) * a;
  decY += (by - decY) * a;
  if (Math.abs(decX) > 0.4 || Math.abs(decY) > 0.4)
    cam.setViewOffset(innerWidth, innerHeight, decX, decY, innerWidth, innerHeight);
  else if (cam.view?.enabled) cam.clearViewOffset();
}
function image(ms) {
  requestAnimationFrame(image);
  const dt = Math.min(0.05, (ms - avant) / 1000),
    t = (temps = ms / 1000);
  avant = ms;
  for (let i = attendre.length - 1; i >= 0; i--) if ((attendre[i][0] -= dt) <= 0) attendre.splice(i, 1)[0][1]();
  sons(dt, feuxFixes, fini('Douves'), interieur.menace());
  if (ciel.actif) {
    cadre(dt);
    ciel.image(dt, t, decX, decY);
    return;
  }
  if (interieur.actif()) {
    finale.uniforms.t.value = t % 1;
    finale.horloge.value = t;
    interieur.image(dt, t);
    if (interieur.actif()) interieur.dessine(dt, pair++ % 2 === 0);
    compte(ms);
    return;
  }
  passeNuit(dt);
  avance(dt);
  bagarre.avance(dt);
  vivre(dt, t);
  travaux(dt);
  toit(dt);
  camera(dt);
  cadre(dt);
  cam.updateMatrixWorld();
  finale.uniforms.t.value = t % 1;
  {
    const x = borne(Math.round(ctl.target.x / CASE), -demi(), demi()),
      y = borne(-Math.round(ctl.target.z / CASE), -demi(), demi());
    if (decorVise) {
      if (!vol || vol.t > 0.32) {
        decor(...decorVise);
        decorVise = null;
      }
    } else if (
      !ancre ||
      Math.max(Math.abs(ctl.target.x / CASE - ancre[0]), Math.abs(-ctl.target.z / CASE - ancre[1])) > 0.7
    )
      if (!vol || Math.max(Math.abs(vol.c1.x / CASE - x), Math.abs(-vol.c1.z / CASE - y)) < 0.55) decor(x, y);
  }
  for (let i = dissipe.length - 1; i >= 0; i--) {
    const D = dissipe[i],
      a = voile.geometry.attributes.iT;
    D.t += dt / 2.6;
    for (let k = D.q[0]; k < D.q[0] + D.q[1]; k++)
      if (k * 4 + 2 < a.array.length) a.array[k * 4 + 2] = D.a0 * Math.max(0, 1 - D.t);
    a.needsUpdate = true;
    if (D.t >= 1) dissipe.splice(i, 1);
  }
  for (const b of batis.values())
    if (b.o.userData.sort != null) {
      const u = b.o.userData;
      u.sort = Math.min(1, u.sort + dt / 2.8);
      b.o.position.y = u.y - (1 - u.sort) ** 2 * u.h * 0.9;
      if (Math.random() < dt * 14) nuage(b.o.position.x, b.o.position.z, 8, 2, u.y + 0.5);
      if (u.sort === 1) u.sort = null;
    }
  debutYeux();
  bougeZombies(dt, t);
  animeVeillee(dt, t, { attaque: T.attaque, ville: J.lieu === 'ville', feux, hauteur: rendu.domElement.height });
  finYeux();
  {
    const g = parcelle(ch('Tour de guet'));
    projecteur(t, g && fini(g.c) ? [g.x3, g.y + 7.6, g.z3] : null, g ? Math.atan2(g.x3, g.z3) : 0);
  }
  effets(dt, t);
  atmosphere(dt, t, ctl.target, false);
  machines(dt, t);
  secrets(dt, t);
  volTir(dt);
  if (!vol) tireP();
  rendu.toneMappingExposure = 0.92 + jour.nuit * 0.38;
  if (eauPuits) eauPuits.position.y += (niveauPuits() - eauPuits.position.y) * Math.min(1, dt * 1.5);
  porte += (T.porte - porte) * Math.min(1, dt * 1.8);
  battants.forEach((b) => {
    b.rotation.y = b.userData.s * -1.85 * porte;
  });
  halo(dt);
  scene.fog.density =
    (0.0042 + lisse(16.6, 20, etat.heure) * 0.0014) * (1 - 0.5 * lisse(18, 60, cam.position.y)) * loin()[1];
  voute.position.copy(cam.position);
  ombres(ctl.target, cam.position.distanceTo(ctl.target));
  if (etat.leger ? pair++ % 2 === 0 : ms - ombreA > 24) {
    ombreA = ms;
    rendu.shadowMap.needsUpdate = true;
  }
  composeur.render(dt);
  suitEtiquettes(dt);
  compte(ms);
}
function compte(ms) {
  images++;
  if (ms - depuis > 1000) {
    if (REEL.actif) {
      const d = new Date(),
        h = d.getHours() + d.getMinutes() / 60;
      if (h !== etat.heure) {
        J.heure = etat.heure = h;
        heure();
      }
    }
    horloge();
    const f = $('#fait');
    if (f && choisi) f.textContent = fait(choisi);
    const n = Math.round((images * 1000) / (ms - depuis));
    $('#ips').textContent = `${n}`;
    const i2 = $('#ips2');
    if (i2) i2.textContent = n;
    images = 0;
    depuis = ms;
    lent =
      ms - debut > 5000 && n < 30 && document.visibilityState === 'visible' && (n > 1 || document.hasFocus())
        ? lent + (n < 10 ? 2 : 1)
        : 0;
    /* pas les 5 premières secondes : l'ouverture saccade aussi sur une bonne machine ; 1 image par seconde sans le focus : fenêtre recouverte, ralentie par le navigateur, pas une machine lente */ if (
      auto &&
      lent > 4 &&
      !etat.leger
    ) {
      auto = false;
      AFF.leger = true;
      garde();
      leger(true);
      dit('L’image était trop lente : mode léger activé. Il se règle dans « Affichage ».');
    }
  }
}
// La carte graphique prépare ses programmes en parallèle : autant commencer dès que la ville et ses feux sont là,
// avec la lumière et la cible de l'image finale
// Firefox ne sait pas dire quand un programme est prêt : lancés tous ensemble, ils sont attendus d'un bloc et la
// page se fige. On les prépare un par un, en rendant la main à la page.
const aveugle = () => !rendu.extensions.has('KHR_parallel_shader_compile');
async function unParUn(a, b) {
  const L = new Map(),
    gl = rendu.getContext();
  let t = performance.now(),
    i = 0,
    n = rendu.info.programs?.length || 0;
  scene.traverse((q) => {
    if (q.material && q.geometry)
      for (const m of [q.material].flat())
        L.set(
          [m.uuid, q.type, !!q.instanceColor, !!q.skeleton, q.receiveShadow, Object.keys(q.geometry.attributes)].join(),
          q,
        );
  });
  for (const q of L.values()) {
    i++;
    rendu.setRenderTarget(composeur.readBuffer);
    rendu.compile(q, cam, scene);
    rendu.setRenderTarget(null);
    for (; n < rendu.info.programs.length; n++) rendu.info.programs[n].getUniforms();
    if (performance.now() - t > 50) {
      await window.attente.etape(
        a + ((b - a) * i) / L.size,
        'Votre carte graphique prépare la ville, cela peut prendre une minute (c’est plus court dans Chrome ou Edge)',
      );
      t = performance.now();
    }
  }
  gl.getError();
}
function prepare() {
  heure();
  rendu.setRenderTarget(composeur.readBuffer);
  rendu.compileAsync(scene, cam).catch(() => {});
  rendu.setRenderTarget(null);
}
(async () => {
  try {
    const { etape } = window.attente;
    await etape(0, 'Le Corbeau ouvre les portes');
    const partie = REEL.actif ? chargePartie() : null;
    partie?.catch((e) => window.attente.rate(e.message));
    {
      const [{ G }, { Y }] = await Promise.all([import('./images.js'), import('./images3.js')]);
      S0.img = (k) => G[k] || Y[k];
    }
    await etape(0.04, 'On ramasse la poussière et les planches');
    await Promise.all([
      matieres(),
      document.fonts.load('700 40px Nunito'),
      document.fonts.load('400 30px Nunito'),
      document.fonts.load('400 40px Rye', 'É'),
      document.fonts.load('400 40px "Special Elite"', 'É'),
    ]);
    await etape(0.2, 'On déplie les maisons et les chantiers');
    vacille();
    const MOD = [
      v2,
      v3,
      v4,
      v5,
      v6,
      v7,
      v8,
      vr,
      mt,
      oBaril,
      oPneu,
      oCaisse,
      oBidon,
      oPoele,
      oSeau,
      oRocher,
      oArbre,
      v12,
      v13,
      v14,
      v15,
      v16,
      v17,
      v18,
      v19,
    ];
    let lus = 0;
    const [m, n3, n4, n5, n6, n7, n8, nr, k, ...o] = await Promise.all(
      MOD.map((u) =>
        lire(u).then((x) => {
          window.attente.avance(0.2 + (0.2 * ++lus) / MOD.length);
          return x;
        }),
      ),
    );
    sansTuyau(m.scene);
    const der = new Map(
      [m, n3, n4, n5, k, n6, n7, n8, nr, ...o.slice(8)].flatMap((x) => x.scene.children).map((n) => [n.name, n]),
    );
    for (const [n, x] of der) pieces[n] = parties(x, true);
    /* une pièce refaite remplace l'ancienne de même nom : la dernière lue compte */ [
      'baril',
      'pneu',
      'caisse',
      'bidon',
      'poele',
      'seau',
      'rocher',
      'arbre',
    ].forEach((n, i) => {
      pieces[n] = parties(o[i].scene);
    });
    resserre();
    tertre();
    depot();
    touffes();
    drapeaux(pieces);
    debouche();
    await etape(0.42, 'On réveille les citoyens');
    await chargeCorps();
    await etape(0.55, 'On étale le désert autour de la ville');
    await Promise.all([terrain(), outre.chargeDesert()]);
    for (const L of Object.values(pieces)) for (const q of L) if (q.n === 'sable') q.m = mats.sable;
    if (partie) {
      await etape(0.6, 'On lit votre partie');
      await partie;
      etat.heure = J.heure;
      photoCh();
      document.body.classList.add('reelle');
    }
    await etape(0.64, 'Les habitants s’installent');
    peupler();
    await Promise.all(
      citoyens
        .filter((c) => c.vivant && (c === moi() || c.enligne || c.veille || c.dehors))
        .map((c) =>
          corpsPret(c.corpsN)
            .catch(() => corpsPret(c.corpsN))
            .catch(console.error),
        ),
    );
    ville();
    torches(MURS);
    feuxFixes.push(...lumieresTorches());
    refleteFeux(lumieresTorches());
    await etape(0.72, 'On range la banque et on remplit le puits');
    objets();
    await etape(0.78, 'Les zombies prennent place');
    if (aveugle()) {
      heure();
      await unParUn(0.78, 0.79);
    } else prepare();
    await etape(0.79, 'Les zombies prennent place');
    desert();
    dresseHorde();
    affichage();
    refaire();
    decor(0, 0);
    taille();
    heure();
    tiroir();
    await etape(0.86, 'On ferme les portes derrière vous');
    cam.position.set(76, 80, 112);
    ctl.target.set(0, 1, 0);
    {
      const vus = [];
      scene.traverse((q) => {
        if (!q.visible && q.material && q.material.visible !== false) {
          vus.push(q);
          q.visible = true;
        }
      });
      const fc = [];
      scene.traverse((q) => {
        if (q.isMesh && q.frustumCulled) {
          fc.push(q);
          q.frustumCulled = false;
        }
      });
      {
        const t0 = performance.now(),
          long = setInterval(() => {
            const n = rendu.info.programs || [],
              q = n.filter((x) => x.isReady()).length / Math.max(1, n.length);
            window.attente.etape(
              0.86 + 0.06 * q,
              performance.now() - t0 > 2500
                ? 'Première ouverture : votre carte graphique prépare la ville, ce sera plus court ensuite'
                : 'On ferme les portes derrière vous',
            );
          }, 250);
        heure();
        rendu.setRenderTarget(composeur.readBuffer);
        /* même cible que l'image finale, sinon tout est compilé deux fois */ if (aveugle()) {
          clearInterval(long);
          await unParUn(0.86, 0.9);
          rendu.setRenderTarget(composeur.readBuffer);
        }
        const prete = rendu.compileAsync(scene, cam);
        rendu.setRenderTarget(null);
        const t2 = performance.now(),
          X = new Set();
        /* les textures partent pendant que la carte graphique prépare ses programmes */ scene.traverse((q) => {
          for (const m of [q.material].flat())
            if (m) {
              for (const v of Object.values(m)) if (v?.isTexture) X.add(v);
              for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) X.add(u.value);
            }
        });
        let nx = 0,
          tx = t2;
        for (const x of X) {
          if (x.image && !x.isRenderTargetTexture && !x.isCubeTexture) {
            rendu.initTexture(x);
            if (aveugle()) rendu.getContext().getError(); /* attend l'envoi, pour rendre la main à temps */
          }
          nx++;
          if (performance.now() - tx > 120) {
            await window.attente.etape(0.86 + (0.04 * nx) / X.size, 'On accroche les dernières planches');
            tx = performance.now();
          }
        }
        const tt = performance.now();
        await prete;
        clearInterval(long);
        const t1 = performance.now(),
          p0 = rendu.info.programs.length;
        REEL.durees.push(
          ['textures ' + X.size, Math.round(tt - t2)],
          ['attente', Math.round(t1 - tt)],
          ['prog avant', p0],
        );
        heure();
        ombres(ctl.target, 100);
        rendu.shadowMap.needsUpdate = true;
        composeur.render(0);
        REEL.durees.push(
          ['matières', Math.round(t1 - t0)],
          ['image', Math.round(performance.now() - t1)],
          ['programmes', rendu.info.programs.length],
        );
      }
      await etape(0.97, 'La ville vous attend');
      fc.forEach((q) => {
        q.frustumCulled = true;
      });
      vus.forEach((q) => {
        q.visible = false;
      });
    }
    window.essai = {
      affichage,
      ombrage,
      armes: essaiArmes,
      fouille: essaiFouille,
      bagarre,
      veilleurs: essaiVeille,
      betes: essaiBetes,
      corps,
      atmo: essaiAtmo,
      arcs: essaiArcs,
      sons: essaiSons,
      lanceCombat,
      outre,
      REEL,
      relu,
      AMELIORATIONS: { RANGS, PIED, ENTREE, DEHORS, TAS, CHEZ, PRES },
      SITES,
      panneau: () => planteReco,
      LAMPES,
      MURS,
      PLAN,
      versChantier,
      accessoires,
      libre: (...a) => libre(...a),
      chemins: () => [
        ...citoyens.map((c) => [
          'maison ' + c.id,
          chemin(chezLui(c), { bouts: [[0, R - 3]] }),
          chemin(chezLui(c), auLieu(LIEUX[0])),
        ]),
        ...LIEUX.map((l) => ['lieu ' + l.n, chemin(auLieu(l), { bouts: [[0, R - 3]] })]),
      ],
      tours: () => am.tours.map((o) => o.rotation.y),
      vu: (n) => am.vu.get(n),
      majChantier,
      M,
      J,
      T,
      etat,
      cam,
      ctl,
      rendu,
      scene,
      vole,
      VUES,
      heure: metHeure,
      citoyens,
      PARC,
      carte,
      ouvre,
      ferme,
      bouge,
      sortVille,
      rentre,
      entreRuine,
      versCitoyen,
      versMaison,
      transforme,
      meurt,
      moi,
      etiquettes,
      sol,
      pieces,
      niveau,
      nuitSuivante,
      page: () => page,
      nuit: nuitSuivante,
      AFF,
      ciel,
      essaiCiel,
      S0,
      etiqMaisons,
      duCiel,
      versCiel,
      trajet: () => trajet,
      vol: () => vol,
      dedans: () => dedans,
      coupe: () => coupe,
      halo: () => [haloG.children.length, haloF],
      ruine: interieur.essai,
      reel: essaiReel,
      saute: () => {
        if (vol) vol.d = 0.001;
      },
      batis,
      horde: () => horde,
      partHorde,
      nombreHorde,
      usures,
      leger,
      cible: vise,
      rayon,
      secrets: essaiSecrets,
    };
    requestAnimationFrame((t) => {
      avant = depuis = debut = t;
      image(t);
      REEL.pret = etat.pret = true;
      window.attente.fini();
      vole(...VUES.ensemble, 3.4);
      setTimeout(() => ciel.chauffe(cielO).catch(console.error), 4500);
      corpsRestants();
      REEL.debut?.();
      if (!REEL.actif && innerWidth > 1019) (plie(true), document.activeElement?.blur()); // démo : comme en vraie partie ; dehors, la carte est dans ce menu
      if (inconnu('citoyens')) setTimeout(() => inconnu('citoyens') && REEL.incomplet(), 4500);
      if (REEL.actif && J.lieu === 'dehors') ouvre('dehors');
      annonceNouveautes();
      chargeObjets()
        .then(() => {
          rangeBanque();
          auSol();
        })
        .catch(console.error)
        .then(() => photoHorde(rendu))
        .catch(console.error)
        .then(chargeSecrets)
        .catch(console.error)
        .then(() => window.modelesTardifs?.());
    });
  } catch (e) {
    window.attente.rate(e.message);
    console.error(e);
  }
})();
