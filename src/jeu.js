// L'état de la ville et les règles du jeu qui comptent pour l'interface. Dans la démo, la ville est inventée et ces
// règles la font vivre.
// Dans l'extension, partie.js remplit ce même état avec ce que les pages ouvertes par le joueur affichent ; les
// actions, elles, se font sur les vrais boutons du jeu.
import D from './jeu.json';
import { alea } from './monde.js';
import { ARMES } from './armes-regles.js';
import { NIVEAUX, DEF, PA_NIV, VILLE, FEM, HOM } from './donnees.js';
export { NIVEAUX, DEF, PA_NIV, VILLE };
export const O = D.objets,
  hache = (s) => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  };
export const id = (k) => (O[k] ? k : k + '_#00'),
  nomO = (k) => O[id(k)]?.n || k,
  borne = (v, a, b) => Math.max(a, Math.min(b, v));
const des = alea(20261222);
export const de = () => des(),
  un = (L) => L[Math.floor(des() * L.length)];
O['can_open_#00'] ??= { n: 'Boîte de conserve ouverte', i: 'can', c: 'Food', l: 0, d: 0 };

/* ---------- Le joueur et la ville ---------- */
export const J = {
  jour: 9,
  pa: 6,
  paMax: 6,
  heure: 16.4,
  bu: false,
  mange: false,
  pris: 0,
  pas: 0,
  blesse: false,
  terreur: false,
  drogue: false,
  ivre: false,
  maison: false,
  ameliore: false,
  pc: 2,
  sac: [
    ['water', 1],
    ['can', 1],
    ['knife', 1],
  ],
  sacMax: 5,
  coffre: [
    ['wood2', 2],
    ['water', 1],
    ['bandage', 1],
    ['rp_book', 1],
    ['torch', 1],
    ['can_opener', 1],
  ],
  coffreMax: 8,
  annonce: 'Je prête, je ne donne pas.',
  am: { rideau: 0, labo: 0, cuisine: 1, alarme: 0, sieste: 0, verrou: 1, cloture: 0, rangements: 1, renforts: 0 },
  lieu: 'ville',
  x: 0,
  y: 0,
  voteEvo: null,
  roles: {},
  plaintes: 0,
  vol: false,
  estime: false,
  catapulte: false,
  mot: 'On ne gaspille pas une ration, on ne sort pas sans prévenir, et on ferme la porte.',
  motDe: 'Solveig',
  ruineFaite: false,
};
export const T = {
  porte: 1,
  eau: 96,
  temp: 0,
  decharge: 0,
  ame: 6,
  attaque: [655, 760],
  estimations: 14,
  manuf: 0,
  chaos: false,
};
export const citoyens = [],
  moi = () => citoyens.find((c) => c.nom === 'Vous');
const ANN = [
  'Pas de vol, merci.',
  'Je cherche des piles !',
  'Dispo pour une expédition courte',
  'Absente ce soir',
  'Rendez la scie.',
  'Ici on partage',
  '',
  '',
  '',
  'Ne frappez pas, je dors',
  'Plus que 2 PA',
  '',
];
export function peuple(slots) {
  // slots : [anneau, x, z, ry, r, a]
  const r = alea(41),
    noms = [];
  for (let i = 0; i < 20; i++) {
    noms.push([FEM[i], 'f']);
    if (HOM[i]) noms.push([HOM[i], 'm']);
  }
  const ME = ['collec', 'guardian', 'hunter', 'tamer', 'tech', 'collec', 'survivalist', 'basic'],
    nivs = [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 7, 7, 8];
  noms.splice(9, 0, ['Vous', 'f']);
  slots.forEach((s, i) => {
    const [nom, sexe] = noms[i];
    citoyens.push({
      id: i,
      nom,
      sexe,
      ...s,
      niveau: nivs[Math.floor(r() * nivs.length)],
      metier: ME[(i * 5 + (i >> 3)) % 8],
      role: '',
      vivant: true,
      enligne: false,
      veille: false,
      dehors: null,
      ruine: '',
      cause: '',
      corps: false,
      recycle: 0,
      plaintes: 0,
      banni: false,
      blesse: false,
      annonce: ANN[i % ANN.length],
      coffre: [],
      deco: 0,
    });
  });
  const C = (n) => citoyens.find((c) => c.nom === n),
    V = C('Vous');
  Object.assign(V, { niveau: 4, enligne: true, metier: 'collec', annonce: J.annonce });
  [1, 2, 4, 5, 7, 10, 12, 14, 16, 19, 22, 23, 25, 27, 30, 31, 33, 35, 37].forEach((i) => {
    citoyens[i].enligne = true;
  });
  [3, 11, 17, 20, 24, 28, 34, 38, 25].forEach((i) => {
    citoyens[i].veille = true;
  });
  C('Yasmine').role = 'shaman';
  C('Dario').role = 'guide';
  C('Edgar').role = 'cata';
  C('Marcel').banni = true;
  C('Marcel').plaintes = 8;
  C('Lucien').plaintes = 2;
  for (const [n, s, t, j, corps] of [
    ['Raoul', 'b', 'Lacéré et dévoré pendant l’attaque', 6, false],
    ['Tamara', 'a', 'Déshydratation', 5, false],
    ['Nestor', 'b', 'Lacéré et dévoré pendant l’attaque', 8, true],
    ['Milo', 'a', 'Disparu dans l’Outre-Monde pendant la nuit', 7, false],
  ])
    Object.assign(C(n), { vivant: false, enligne: false, veille: false, ruine: s, cause: t, jourMort: j, corps });
  for (const [n, x, y] of [
    ['Naïma', 2, 1],
    ['Freya', 2, 1],
    ['Gaspard', -3, 2],
    ['Kofi', 0, 4],
    ['Capucine', -1, -2],
  ]) {
    const c = C(n);
    c.dehors = [x, y];
    c.enligne = true;
    c.veille = false;
  }
  Object.assign(C('Naïma'), { creuse: true });
  Object.assign(C('Freya'), { creuse: false, attend: true });
  Object.assign(C('Gaspard'), { creuse: false, terreur: true });
  Object.assign(C('Kofi'), { creuse: false, blesse: 4 });
  Object.assign(C('Capucine'), { creuse: true }); // ce que chacun fait dehors
  C('Solveig').niveau = 5;
  C('Naïma').metier = 'collec';
  citoyens[0].niveau = 8;
  citoyens[12].niveau = 7;
  const obj = [
    'wood2',
    'metal',
    'water',
    'can',
    'pile',
    'bandage',
    'chair_basic',
    'vegetable',
    'knife',
    'cigs',
    'lamp',
    'table',
    'rp_letter',
    'drug',
    'meca_parts',
  ];
  for (const c of citoyens) {
    const n = Math.floor(r() * 5);
    for (let i = 0; i < n; i++) ajoute(c.coffre, obj[Math.floor(r() * obj.length)]);
    c.deco = c.coffre.reduce((s, [k, q]) => s + (O[id(k)]?.d || 0) * q, 0);
  }
}
export const nomMetier = {
  basic: ['Habitant', 'Habitante'],
  collec: ['Fouineur', 'Fouineuse'],
  guardian: ['Gardien', 'Gardienne'],
  hunter: ['Éclaireur', 'Éclaireuse'],
  tamer: ['Apprivoiseur', 'Apprivoiseuse'],
  tech: ['Technicien', 'Technicienne'],
  survivalist: ['Ermite', 'Ermite'],
};
export const nomRole = {
  shaman: ['Chaman', 'Chamane'],
  guide: ['Guide de l’Outre-Monde', 'Guide de l’Outre-Monde'],
  cata: ['Responsable de la Catapulte', 'Responsable de la Catapulte'],
};
export const acc = (c, m, f) => (c.sexe === 'f' ? f : m),
  metierDe = (c) => acc(c, ...nomMetier[c.metier]),
  roleDe = (c) => (c.role ? acc(c, ...nomRole[c.role]) : '');

/* ---------- Objets ---------- */
export function ajoute(L, k, n = 1) {
  k = k.replace('_#00', '');
  const a = L.find((x) => x[0] === k);
  if (a) a[1] += n;
  else L.push([k, n]);
}
export function retire(L, k, n = 1) {
  k = k.replace('_#00', '');
  const i = L.findIndex((x) => x[0] === k);
  if (i < 0 || L[i][1] < n) return false;
  if ((L[i][1] -= n) < 1) L.splice(i, 1);
  return true;
}
export const compte = (L) => L.reduce((s, x) => s + x[1], 0),
  combien = (L, k) => L.find((x) => x[0] === k.replace('_#00', ''))?.[1] || 0;
export const banque = [
  ['wood2', 34],
  ['wood_beam', 6],
  ['metal', 27],
  ['metal_beam', 4],
  ['meca_parts', 9],
  ['tube', 3],
  ['concrete', 5],
  ['electro', 2],
  ['deto', 1],
  ['wire', 1],
  ['pile', 6],
  ['water', 41],
  ['can', 7],
  ['vegetable', 12],
  ['meat', 2],
  ['undef', 5],
  ['coffee', 1],
  ['vodka', 2],
  ['drug', 6],
  ['pharma', 4],
  ['bandage', 3],
  ['jerrycan', 3],
  ['bplan_c', 1],
  ['plate', 4],
  ['door', 3],
  ['trestle', 2],
  ['bed', 1],
  ['car_door', 1],
  ['watergun_empty', 2],
  ['staff', 1],
  ['cutter', 1],
  ['grenade_empty', 3],
  ['chair_basic', 2],
  ['lamp', 1],
  ['carpet', 1],
  ['chest_tools', 2],
  ['cart', 1],
  ['saw_tool', 1],
  ['engine', 1],
  ['repair_kit', 1],
  ['rustine', 5],
  ['soul_blue', 1],
  ['electro_box', 3],
  ['plate_raw', 2],
  ['wood_bad', 6],
  ['metal_bad', 4],
];
export const CATS = [
  ['Rsc', 'Ressources'],
  ['Furniture', 'Aménagements'],
  ['Weapon', 'Armurerie'],
  ['Box', 'Conteneurs et boîtes'],
  ['Armor', 'Défenses'],
  ['Drug', 'Pharmacie'],
  ['Food', 'Provisions'],
  ['Misc', 'Divers'],
];
export const sacPlein = () => compte(J.sac) >= J.sacMax + combien(J.sac, 'bag') * 2,
  lourd = (k) => O[id(k)]?.l,
  lourdPris = () => J.sac.some(([k]) => lourd(k));
export const peutPrendre = (k) =>
  sacPlein() ? 'Votre sac est plein.' : lourd(k) && lourdPris() ? 'Vous portez déjà un objet encombrant.' : '';

/* ---------- Chantiers ---------- */
export const CH = D.chantiers.map((k, i) => ({ ...k, no: i, fait: 0, niv: 0, votes: 0, reco: 0 })),
  ch = (n) => CH.find((k) => k.n === n),
  fini = (n) => {
    const k = typeof n === 'string' ? ch(n) : n;
    return !!k && k.fait >= k.pa;
  };
export const BRANCHES = [...new Set(CH.map((k) => k.b))],
  enfants = (k) => CH.filter((x) => x.pere === k.n),
  ouvert = (k) => k.plan === 0 || k.connu || k.fait > 0,
  possible = (k) => ouvert(k) && (!k.pere || fini(k.pere));
for (const n of [
  'Muraille',
  'Grand fossé',
  'Remparts avancés',
  'Muraille rasoir',
  'Mur savonné',
  'Barbelés',
  'Poutres renfort',
  'Pompe',
  'Foreuse puits',
  'Projet Éden',
  'Derrick',
  'Purificateur',
  'Réseau hydraulique',
  'Potager',
  'Atelier',
  'Registre de chantier',
  'Boucherie',
  'Crémato-Cue',
  'Poulailler',
  'Cantine centrale',
  'Potence',
  'Tour de guet',
  "Plateforme d'observation",
  'Phare',
  'Chemin de ronde',
  'Armurerie',
  'Catapulte primitive',
  'Fondations',
  'Décharge publique',
  'Cinéma',
  'Montgolfière',
  'Grande roue de Grostas',
  "Source Purificatrice d'Âme",
  'Cimetière cadenassé',
  'Portail',
  'Piston-verrou',
  'Système de Pièges des Apprivoiseurs',
]) {
  const k = ch(n);
  if (!k) console.warn('chantier ?', n);
  else {
    k.fait = k.pa;
    k.connu = true;
  }
}
for (const [n, f] of [
  ['Infirmerie', 27],
  ['Douches', 14],
  ['Statue du Corbeau', 172],
  ['Manufacture', 22],
  ['Douves', 18],
  ['Palissade', 9],
]) {
  ch(n).fait = f;
  ch(n).connu = true;
}
for (const n of [
  'Salle de garde',
  'Laboratoire central',
  'Espace nature des Ermites',
  'Sanctuaire',
  'Château de sable',
  'Aqua-tourelles',
  'Scanner',
  'Catapulte calibrée',
  'Vaporisateur',
  'Grogro mur',
  'Tourniquet',
  'Canon à briques',
  'Porcherie',
  'Hamâme',
])
  if (ch(n)) ch(n).connu = true;
// Essai « ?tout » : les 160 chantiers construits en même temps, pour juger la place qu'ils prennent
export const TOUT = /[?&]tout\b/.test(location.search);
if (TOUT)
  CH.forEach((k) => {
    k.fait = k.pa;
    k.connu = true;
  });
ch('Grand fossé').niv = 1;
ch('Portail').niv = 1;
ch('Potager').niv = 1;
[
  ['Infirmerie', 6],
  ['Douves', 4],
  ['Manufacture', 3],
].forEach(([n, v]) => {
  ch(n).reco = v;
});
export const EVO = {
  'Grand fossé': [10, 30, 55, 85, 120, 160],
  'Muraille évolutive': [55, 85, 120, 170, 235, 315],
  'Aqua-tourelles': [70, 126, 182, 238, 322, 406],
  Portail: [5, 20, 50, 80],
  'Lance-grenades': [40, 70, 115, 190, 280, 380],
};
export const EVOTXT = {
  'Grand fossé': (n) => `Le Grand fossé apporte ${EVO['Grand fossé'][n]} points de défense.`,
  Portail: (n) =>
    `Le Portail apporte ${EVO.Portail[n]} points de défense${n === 3 ? ' et l’ouverture de la porte est gratuite avant midi' : ''}.`,
  Pompe: (n) => `Ajoute ${[15, 20, 20, 30, 30, 40][n]} rations d’eau dans le puits (une seule fois).`,
  Atelier: (n) =>
    n
      ? `Le coût en PA de tous les chantiers est réduit de ${[0, 6, 12, 18, 25, 35][n]} %.`
      : 'Vous permet de transformer des objets, avec un certain effort.',
  Potager: (n) =>
    [
      'Produit des légumes suspects et des melons d’intestin.',
      'Produit chaque jour du claviceps purpurea et des herbes en plus.',
      'Produit chaque jour des pamplemousses explosifs en plus.',
      'Produit chaque jour des pommes en plus.',
      'Produit chaque jour de la citrouille en plus.',
    ][n],
  "Plateforme d'observation": (n) =>
    [
      'Chaque matin, détecte tous les zombies à 3 km de la ville.',
      'Chaque matin, détecte tous les zombies à 6 km de la ville.',
      'Chaque matin, détecte tous les zombies à 10 km de la ville.',
      'Détecte à 10 km, et permet de rentrer gratuitement à 1 km de la ville.',
      'Détecte à 10 km, et permet de rentrer gratuitement à 2 km de la ville.',
    ][n],
  'Chemin de ronde': (n) =>
    [
      'Quelques veilleurs protègent la ville depuis les remparts.',
      'Plus de veilleurs peuvent lutter lors de l’attaque.',
      'Toute la ville peut y passer la nuit.',
      'Les veilleurs s’y sentent légèrement plus en sécurité.',
    ][n],
  'Décharge publique': (n) =>
    [
      'Permet de jeter des objets pour 1 point de défense.',
      'Augmente la défense des armes et nourritures jetées.',
      'Augmente la défense des objets défensifs et animaux jetés.',
    ][n],
  "Source Purificatrice d'Âme": (n) =>
    [
      'Vous pouvez purifier les âmes contre un peu de défense.',
      'Chaque nouvelle âme purifiée rapporte un peu plus de défense.',
      'Chaque âme torturée impacte moins l’attaque.',
      'Chaque âme purifiée rapporte encore plus de défense et 2 points de classement.',
    ][n],
  'Cimetière cadenassé': (n) => `Chaque citoyen mort rapporte +${[3, 7, 14][n]} points de défense à la ville.`,
};
export const evolutifs = () =>
  CH.filter(
    (k) => fini(k) && k.v && EVOTXT[k.n] && EVOTXT[k.n](k.niv + 1) && !/undefined/.test(EVOTXT[k.n](k.niv + 1)),
  );
evolutifs().forEach((k) => {
  k.votes = hache(k.n) % 6;
});
export const defCh = (k) =>
  k.n === 'Cimetière cadenassé'
    ? [3, 7, 14][k.niv] * citoyens.filter((c) => !c.vivant).length
    : (EVO[k.n]?.[k.niv] ?? k.d);
export function defense() {
  if (T.defense != null) return { L: [['Défense de la ville, selon le jeu', T.defense]], total: T.defense };
  const V = citoyens.filter((c) => c.vivant),
    L = [
      ['Défense de base', 10],
      ['Chantiers', CH.filter((k) => fini(k)).reduce((s, k) => s + defCh(k), 0)],
      ['Maisons des citoyens', Math.floor(V.reduce((s, c) => s + DEF[c.niveau], 0) * 0.4)],
      [
        'Objets défensifs en banque',
        Math.floor(
          banque.filter(([k]) => O[id(k)]?.c === 'Armor').reduce((s, x) => s + x[1], 0) *
            (fini('Fixations de défenses') ? 1.5 : 1),
        ),
      ],
      ['Gardiens présents', V.filter((c) => c.metier === 'guardian' && !c.dehors).length * 5],
      ['Veilleurs inscrits', V.filter((c) => c.veille).length * 10],
      ['Âmes purifiées', T.ame * 2],
      ['Défenses temporaires', T.temp + T.decharge],
    ];
  return { L, total: L.reduce((s, x) => s + x[1], 0) };
}
export const manque = (k) => k.r.filter(([o, n]) => combien(banque, o) < n);

/* ---------- Registre, gazette, messages, forum ---------- */
export const REG = [
  ['07:12', 'puits', 'Margot a pris une ration d’eau.'],
  ['07:40', 'banque', 'Lucien a pris Scie à métaux.'],
  ['07:55', 'banque', 'Lucien a rendu Scie à métaux.'],
  ['08:03', 'porte', 'Osman a ouvert les portes de la ville.'],
  ['08:10', 'porte', 'Naïma a quitté la ville.'],
  ['08:11', 'porte', 'Freya a quitté la ville.'],
  ['08:44', 'chantier', 'Gaspard a participé au chantier Infirmerie (6 PA).'],
  ['09:02', 'porte', 'Gaspard a quitté la ville.'],
  ['09:30', 'maison', 'Petra a amélioré sa maison : Maison clôturée.'],
  ['10:15', 'banque', 'Kofi a donné à la ville 3 × Planche tordue.'],
  ['10:16', 'porte', 'Kofi a quitté la ville.'],
  ['11:20', 'chantier', 'Ines a participé au chantier Statue du Corbeau (4 PA).'],
  ['12:05', 'puits', 'Tibor a versé un jerrycan dans le puits (+2 rations).'],
  ['13:30', 'atelier', 'Bruno a transformé Souche de bois pourrie en Planche tordue.'],
  ['14:48', 'porte', 'Capucine a quitté la ville.'],
  ['15:30', 'puits', 'Salomé a pris une ration d’eau.'],
].map(([h, g, t]) => ({ h, g, t }));
export const HIST = {
  8: [
    ['00:00', 'nuit', '511 zombies ont attaqué la ville.'],
    ['07:30', 'puits', 'Osman a pris une ration d’eau.'],
    ['08:20', 'banque', 'Nestor a pris Planche tordue.'],
    ['09:05', 'chantier', 'Solveig a participé au chantier Infirmerie (6 PA).'],
    ['11:42', 'banque', 'Freya a donné à la ville 2 × Ferraille.'],
    ['17:10', 'porte', 'Milo a quitté la ville.'],
    ['22:51', 'porte', 'Tibor a fermé les portes de la ville.'],
  ],
  7: [
    ['07:58', 'puits', 'Ines a pris une ration d’eau.'],
    ['10:31', 'atelier', 'Bruno a transformé Souche de bois pourrie en Planche tordue.'],
    ['16:04', 'banque', 'Milo a donné à la ville 4 × Planche tordue.'],
    ['22:15', 'porte', 'Osman a fermé les portes de la ville.'],
  ],
};
for (const j in HIST) HIST[j] = HIST[j].map(([h, g, t]) => ({ h, g, t }));
export const hh = () => {
  const m = Math.round(J.heure * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const note = (g, t) => REG.push({ h: hh(), g, t, moi: true });
export const GAZ = [
  {
    j: 9,
    t: 'La nuit fut longue, mais la muraille a tenu',
    p: [
      'Cette nuit, 598 zombies ont attaqué Fort-Gamelle. Nos défenses en ont retenu 592. Six sont passés : Nestor n’a pas eu le temps de fermer sa porte.',
      'Le puits compte 96 rations. À ce rythme, il faudra choisir entre se laver et boire, choix que beaucoup semblent avoir déjà fait.',
      'Le vent soufflait hier vers le Nord-Est.',
    ],
    z: 598,
    d: 592,
    m: ['Nestor'],
  },
  {
    j: 8,
    t: 'Une disparition dans l’Outre-Monde',
    p: ['Milo n’est pas rentré. Son sac non plus, ce qui a causé davantage d’émotion.'],
    z: 511,
    d: 540,
    m: [],
    o: ['Milo'],
  },
];
export const FORUM = [
  {
    t: 'Banque',
    a: 'Le Corbeau',
    ep: true,
    tag: 'Officiel',
    m: [
      ['Le Corbeau', 1, '00:04', 'Voici le lieu où parler de la banque. Il sera lu, jugé, puis ignoré.', 'v'],
      ['Margot', 9, '08:20', 'Pensez à laisser 5 planches pour l’Infirmerie, s’il vous plaît.', 'v'],
      ['Kofi', 9, '10:18', 'J’ai posé 3 planches avant de sortir.', 'v'],
    ],
  },
  {
    t: 'ORGANISATION J9',
    a: 'Solveig',
    ep: true,
    tag: 'Orga',
    m: [
      ['Solveig', 9, '08:12', 'Bonjour à tous. Priorité du jour : finir l’Infirmerie. Il manque 13 PA.', 'v'],
      ['Gaspard', 9, '08:45', 'J’ai mis mes 6 PA dessus. Je sors à l’ouest ensuite.', 'v'],
      ['Naïma', 9, '09:12', 'On est à l’est avec Freya. On ramène ce qu’on trouve.', 'd'],
      ['Tibor', 9, '12:06', 'Pensez à FERMER la porte. Hier c’était juste.', 'v'],
      [
        'Solveig',
        9,
        '15:02',
        'Rappel : personne ne sort après 18 h. Il reste cinq citoyens dehors, dites-nous quand vous rentrez.',
        'v',
      ],
    ],
  },
  {
    t: 'Veille de cette nuit',
    a: 'Osman',
    ep: true,
    tag: 'Orga',
    m: [
      ['Osman', 9, '09:00', 'Inscrivez-vous sur les remparts. On est six pour l’instant, c’est trop peu.', 'v'],
      ['Ingrid', 9, '11:31', 'J’y serai, mais je n’ai plus rien pour me battre.', 'v'],
      ['Edgar', 9, '11:40', 'Il reste deux pistolets à eau en banque, prends-les.', 'v'],
    ],
  },
  {
    t: 'Expéditions : qui sort ?',
    a: 'Dario',
    tag: 'Aide',
    m: [
      [
        'Dario',
        9,
        '10:02',
        'La case 1 Est, 1 Sud n’est pas épuisée, mais 14 zombies dessus. Il faut y aller à quatre.',
        'v',
      ],
      ['Freya', 9, '10:20', 'Je suis déjà dehors avec Naïma, on peut passer au retour.', 'd'],
      ['Capucine', 9, '15:10', 'Je suis à l’ouest de la mine, tout va bien. Pour l’instant.', 'd'],
    ],
  },
  {
    t: 'L’eau : on en est où',
    a: 'Margot',
    tag: '',
    m: [
      ['Margot', 9, '09:10', '96 rations au puits. Une par personne et par jour, merci.', 'v'],
      ['Marcel', 9, '09:22', 'Et la Foreuse améliorée ?', 'v'],
      ['Margot', 9, '09:41', 'Il nous faut un plan inhabituel et des tubes de cuivre. Donc non.', 'v'],
    ],
  },
  {
    t: 'Qui a pris la scie ?',
    a: 'Lucien',
    tag: 'Débat',
    m: [
      ['Lucien', 8, '19:20', 'Elle était à la banque ce matin.', 'v'],
      ['Zelda', 8, '19:33', 'Regardez le registre avant d’accuser quelqu’un.', 'v'],
      ['Lucien', 9, '07:56', 'Oubliez ce message.', 'v'],
    ],
  },
  {
    t: 'Une âme au nord',
    a: 'Yasmine',
    tag: '',
    m: [['Yasmine', 8, '22:14', 'Une âme a été vue au nord. Je pars la chercher demain, avant la nuit.', 'v']],
  },
  {
    t: 'Rumeurs et poèmes',
    a: 'Hippolyte',
    tag: 'RP',
    m: [
      ['Hippolyte', 7, '21:02', 'Le sable a tout mangé, sauf notre mauvaise foi.', 'v'],
      ['Odile', 7, '21:15', 'Et le café. Il reste du café.', 'v'],
      ['Raoul', 5, '22:40', 'Il reste surtout des zombies.', 'v'],
    ],
  },
  {
    t: 'Chantiers',
    a: 'Le Corbeau',
    ep: true,
    tag: 'Officiel',
    m: [
      [
        'Le Corbeau',
        1,
        '00:04',
        'Parlez ici de ce que vous voulez construire. Les planches, elles, ne parlent pas.',
        'v',
      ],
      ['Solveig', 9, '08:15', 'On finit l’Infirmerie d’abord, les Douves ensuite.', 'v'],
      ['Tibor', 9, '11:52', 'Il manque des planches pour la Manufacture. Qui passe par la scierie ?', 'v'],
    ],
  },
  {
    t: 'Évolutions du jour',
    a: 'Le Corbeau',
    ep: true,
    tag: 'Officiel',
    m: [
      [
        'Le Corbeau',
        1,
        '00:04',
        'Un vote par jour et par personne. Essayez de vous mettre d’accord, pour changer.',
        'v',
      ],
      ['Ingrid', 9, '09:30', 'Je vote pour le Grand fossé.', 'v'],
    ],
  },
  {
    t: 'Atelier',
    a: 'Le Corbeau',
    ep: true,
    tag: 'Officiel',
    m: [['Le Corbeau', 1, '00:04', 'Ici, on transforme des choses inutiles en choses presque utiles.', 'v']],
  },
  {
    t: 'Questions & Réponses',
    a: 'Le Corbeau',
    ep: true,
    tag: 'Officiel',
    m: [['Le Corbeau', 1, '00:04', 'Posez vos questions. Quelqu’un finira bien par répondre avant minuit.', 'v']],
  },
].map((s, i) => ({ ...s, i, vu: i === 1 ? 3 : i === 3 ? 1 : i === 0 ? 2 : s.m.length, suivi: i === 1 }));
export const nonLus = (s) => Math.max(0, s.m.length - s.vu);
export const MP = [
  {
    de: 'Solveig',
    t: 'Cette nuit',
    lu: false,
    m: [
      ['Solveig', '14:20', 'Tu peux prendre un tour de veille ? Il nous manque une personne côté est.'],
      ['Solveig', '14:21', 'Je te laisse un bandage dans le coffre si oui.'],
    ],
  },
  {
    de: 'Naïma',
    t: 'Le camion au nord-est',
    lu: false,
    m: [
      ['Naïma', '09:40', 'Il y a un camion en panne à 3 Est, 2 Nord. On n’a pas pu le fouiller, trop de monde dessus.'],
    ],
  },
  {
    de: 'Lucien',
    t: 'La scie',
    lu: true,
    m: [
      ['Lucien', '07:58', 'C’était un emprunt. Merci de ne rien dire.'],
      ['Vous', '08:05', 'Tout est dans le registre, tu sais.'],
    ],
  },
];
export const EXPE = [
  {
    n: 'Boucle est',
    de: 'Dario',
    c: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [0, 1],
      [0, 0],
    ],
  },
  {
    n: 'Le camion',
    de: 'Naïma',
    c: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [3, 1],
      [3, 2],
      [2, 2],
      [1, 2],
      [0, 2],
      [0, 1],
      [0, 0],
    ],
  },
];

/* ---------- Atelier : [entrée, sortie, chances] ---------- */
export const RECETTES = [
  ['wood_bad', 'wood2'],
  ['wood2', 'wood_beam'],
  ['wood_beam', 'wood2'],
  ['metal_bad', 'metal'],
  ['metal', 'metal_beam'],
  ['metal_beam', 'metal'],
  ['plate_raw', 'plate'],
  ['can', 'can_open'],
  [
    'electro_box',
    [
      ['pile', 15],
      ['electro', 23],
      ['meca_parts', 18],
      ['deto', 14],
    ],
  ],
  [
    'chest_tools',
    [
      ['pile', 12],
      ['meca_parts', 17],
      ['rustine', 13],
      ['tube', 13],
      ['pharma', 25],
      ['explo', 19],
    ],
  ],
];
export const paAtelier = () =>
  3 - (combien(banque, 'saw_tool') || combien(J.sac, 'saw_tool') ? 1 : 0) - (fini('Manufacture') ? 1 : 0);

/* ---------- Outre-Monde : une petite carte de 13 cases de côté ---------- */
export const DEMI = 6,
  cle = (x, y) => x + ',' + y,
  km = (x, y) => Math.round(Math.hypot(x, y)),
  carte = new Map(),
  bat = (n) => D.batiments.find((b) => b.n === n);
const HOP = {
  n: 'Hôpital abandonné',
  i: 'hospital',
  de: 5,
  a: 100,
  x: 1,
  q: 'Ce bâtiment délabré semble avoir été un hôpital. Vous découvrez une entrée dans le bâtiment, une odeur de moisi vous frappe…',
  o: ['pharma', 'bandage', 'drug', 'disinfect', 'xanax', 'vodka'],
};
const HOTEL = {
    n: 'Hôtel abandonné',
    i: 'deserted_hotel',
    de: 5,
    a: 100,
    x: 1,
    q: 'Ce bâtiment délabré semble avoir été un hôtel. Vous découvrez une entrée dans le bâtiment, une odeur de moisi vous frappe. Vous faites la grimace, mais vous pourriez presque certainement trouver quelque chose d’utile ici…',
    o: [
      'water',
      'chair_basic',
      'chest_food',
      'food_bag',
      'food_bar1',
      'food_bar2',
      'food_bar3',
      'magneticKey',
      'bumpKey',
      'classicKey',
      'bed',
      'food_noodles',
    ],
  },
  BUNKER = {
    n: 'Bunker abandonné',
    i: 'deserted_bunker',
    de: 5,
    a: 100,
    x: 1,
    q: 'Ce bâtiment délabré semble avoir été un bunker. Vous découvrez une entrée dans le bâtiment, une odeur de moisi vous frappe. Vous faites la grimace, mais vous pourriez presque certainement trouver quelque chose d’utile ici…',
    o: [
      'wood2',
      'metal',
      'meca_parts',
      'concrete_wall',
      'wood_bad',
      'water',
      'water_cup_part',
      'wood_beam',
      'metal_beam',
      'gun',
      'metal_bad',
      'money',
    ],
  },
  EXPLO = { [HOP.n]: HOP, [HOTEL.n]: HOTEL, [BUNKER.n]: BUNKER };
export const BATS = [
  [2, -1, 'Maison d’un citoyen', 'r_maison', 0],
  [3, 2, 'Camion en panne', 'r_camion', 0],
  [-3, -2, 'Carcasses de voitures', 'r_voitures', 4],
  [-4, 3, 'Carlingue d’avion', 'r_avion', 0],
  [4, -3, 'Supermarché pillé', 'r_supermarche', 0],
  [1, 5, 'Pharmacie détruite', 'r_pharmacie', 3],
  [-2, -4, 'Caverne', 'r_grotte', 0],
  [6, 5, 'Silos à l’abandon', 'r_silos', 0],
  [5, 1, 'Hôpital abandonné', 'r_hopital', 0],
  [-5, 0, HOTEL.n, 'r_hotel', 0],
  [0, -5, BUNKER.n, 'r_bunker', 0],
];
{
  const r = alea(77),
    Z = {
      '1,0': 3,
      '-1,0': 0,
      '-2,0': 6,
      '0,-1': 9,
      '0,-2': 4,
      '0,1': 2,
      '1,-1': 14,
      '-1,-1': 5,
      '2,-1': 7,
      '2,1': 6,
      '3,1': 11,
      '-3,2': 4,
      '0,4': 1,
      '-1,-2': 2,
      '0,3': 3,
      '-2,1': 0,
    },
    P = [
      '2,0',
      '1,1',
      '-2,-1',
      '1,-2',
      '3,2',
      '3,0',
      '0,2',
      '-1,1',
      '-2,2',
      '-3,-2',
      '-1,3',
      '4,1',
      '5,1',
      '-5,0',
      '-4,0',
      '0,-5',
      '0,-4',
      '0,-3',
      '-3,0',
      '-1,4',
      '2,2',
    ];
  for (let y = -DEMI; y <= DEMI; y++)
    for (let x = -DEMI; x <= DEMI; x++) {
      const k = cle(x, y),
        vue = k in Z || (!x && !y),
        d = Math.hypot(x, y),
        z = vue ? Z[k] || 0 : r() < 0.3 ? 0 : Math.floor(r() ** 1.6 * (4 + d * 2.6)),
        B = BATS.find((b) => b[0] === x && b[1] === y);
      carte.set(k, {
        x,
        y,
        z,
        morts: 0,
        etat: vue ? 'vue' : P.includes(k) ? 'passee' : 'inconnue',
        epuise: r() < 0.16,
        fouilles: 0,
        bat: B ? { ...(EXPLO[B[2]] || bat(B[2])), m: B[3], sable: B[4], vide: false } : null,
        sol: [],
        marque: '',
        camp: 0,
        chat: [],
        fouilleA: -99,
      });
    }
  const S = (k, ...o) => {
    carte.get(k).sol = o;
  };
  S('1,0', ['wood2', 1]);
  S('2,1', ['metal', 2], ['chest_tools', 1]);
  S('0,-1', ['water', 1]);
  S('-1,0', ['wood_bad', 2]);
  carte.get('1,-1').marque = 'Trop de zombies';
  carte.get('2,1').chat = [['Naïma', '09:44', 'Freya fouille, je surveille.']];
  carte.get('1,0').epuise = true;
  carte.get('-1,0').epuise = false;
}
// Zombies d'une case : le nombre exact, ou les mots du jeu quand il ne donne qu'un niveau de danger
const DANGERS = ['aucun zombie signalé', 'zombies isolés', 'meute de zombies', 'horde de zombies'];
export const zTexte = (c) =>
  c.exact === false
    ? c.danger == null
      ? 'zombies : nombre inconnu'
      : DANGERS[Math.min(c.danger, 3)]
    : c.z
      ? `${c.z} zombie${c.z > 1 ? 's' : ''}`
      : 'aucun zombie';
export const MARQUES = [
  '',
  'Encore des objets',
  'Zone épuisée',
  'Trop de zombies',
  'Bâtiment à fouiller',
  'Point de rendez-vous',
  'Demande de l’aide',
  'Âme repérée',
];
export const ici = () => carte.get(cle(J.x, J.y)),
  surCase = (c) => citoyens.filter((q) => q.vivant && q.dehors && q.dehors[0] === c.x && q.dehors[1] === c.y);
export const suite = []; // citoyens escortés
export const controle = (c = ici()) =>
    (moi().metier === 'guardian' ? 4 : 2) + surCase(c).reduce((s, q) => s + (q.metier === 'guardian' ? 4 : 2), 0),
  bloque = (c = ici()) => c.bloque ?? ((c.x || c.y) && c.z > controle(c) && !J.fuite);
export const nomCase = (c) =>
    !c.x && !c.y
      ? 'la ville'
      : [
          c.x ? Math.abs(c.x) + (c.x > 0 ? ' Est' : ' Ouest') : '',
          c.y ? Math.abs(c.y) + (c.y > 0 ? ' Nord' : ' Sud') : '',
        ]
          .filter(Boolean)
          .join(', '),
  danger = (z) => (!z ? 0 : z <= 2 ? 1 : z <= 4 ? 2 : 3);
export const delai = () => (moi().metier === 'collec' ? 1.5 : 2),
  attente = (c = ici()) => (c.creuse != null ? +c.creuse : Math.max(0, c.fouilleA + delai() - J.heure));
const TROUVE = [
  ['wood2', 20],
  ['metal', 18],
  ['wood_bad', 10],
  ['metal_bad', 8],
  ['water', 5],
  ['can', 5],
  ['meca_parts', 4],
  ['grenade_empty', 4],
  ['pile', 4],
  ['vegetable', 3],
  ['chest_tools', 3],
  ['electro_box', 3],
  ['rustine', 3],
  ['tube', 2],
  ['chair_basic', 2],
  ['bplan_c', 2],
  ['engine', 1],
  ['cart', 1],
  ['concrete', 2],
];
export const tire = (L) => {
  let n = des() * L.reduce((s, x) => s + x[1], 0);
  for (const [k, p] of L) if ((n -= p) < 0) return k;
  return L[0][0];
};
export function fouille(c = ici()) {
  c.fouilleA = J.heure;
  if (des() > (c.epuise ? 0.35 : 0.65)) return null;
  if (++c.fouilles > 5) c.epuise = true;
  const k = c.epuise ? un(['wood_bad', 'metal_bad']) : tire(TROUVE);
  (peutPrendre(k) ? c.sol : J.sac) && ajoute(peutPrendre(k) ? c.sol : J.sac, k);
  return k;
}
export const objetsBat = (b) => b.o.map((k) => k.replace('_#00', ''));

/* ---------- Actions d'un objet du sac ou du coffre ---------- */
export const dernier = { coup: null },
  coupJoue = () => {
    const q = dernier.coup;
    dernier.coup = null;
    return q;
  }; // ce que la scène doit montrer : { arme, tue, n, casse }
export function actionsObjet(k) {
  const d = O[id(k)] || {},
    L = [],
    a = (n, f, c) => L.push({ n, f, c }),
    dehors = J.lieu !== 'ville',
    c = dehors ? ici() : null;
  const pa = (t) => {
    J.pa = Math.max(J.pa, J.paMax);
    return t;
  };
  if (k === 'water' || k === 'water_cup')
    a('Boire', (S) => {
      if (J.bu) {
        retire(S, k);
        return 'Vous n’aviez plus soif, mais vous avez bu quand même.';
      }
      retire(S, k);
      J.bu = true;
      return pa('L’eau vous redonne des forces. Vous récupérez vos PA.');
    });
  else if (k === 'can') {
    if (combien(J.sac, 'can_opener') || combien(J.coffre, 'can_opener') || combien(J.sac, 'knife'))
      a('Ouvrir', (S) => {
        retire(S, k);
        ajoute(S, 'can_open');
        return 'La boîte est ouverte. L’odeur est discutable.';
      });
  } else if (['vodka', 'rhum', 'vodka_de'].includes(k))
    a('Boire (alcool)', (S) => {
      if (J.ivre) return 'Vous avez déjà la gueule de bois.';
      retire(S, k);
      J.ivre = true;
      return pa('Tout tourne, mais vous récupérez vos PA.');
    });
  else if (d.c === 'Food' && !/^chest|_box/.test(k))
    a('Manger', (S) => {
      if (J.mange) return 'Vous avez déjà mangé aujourd’hui.';
      retire(S, k);
      J.mange = true;
      return pa(`Vous mangez : ${d.n}. Vous récupérez vos PA.`);
    });
  if (k === 'bandage')
    a('Soigner une blessure', (S) => {
      if (!J.blesse) return 'Vous n’êtes pas blessée.';
      retire(S, k);
      J.blesse = false;
      return 'La blessure est pansée.';
    });
  if (['drug', 'drug_hero'].includes(k))
    a(
      'Avaler',
      (S) => {
        retire(S, k);
        J.drogue = true;
        J.pa = Math.max(J.pa, k === 'drug' ? 6 : 8);
        return `Vous avalez ${d.n}. Votre cœur accélère, vos PA remontent.`;
      },
      'Prendre une drogue peut vous rendre dépendante. Continuer ?',
    );
  if (k === 'watergun_empty')
    a('Remplir', (S) => {
      if (!retire(S, 'water') && !retire(J.sac, 'water')) return 'Il vous faut une ration d’eau.';
      retire(S, k);
      ajoute(S, 'watergun_3');
      return 'Le pistolet à eau est chargé : 3 charges.';
    });
  if (k === 'jerrycan' && !dehors)
    a('Verser dans le puits', (S) => {
      retire(S, k);
      T.eau += 2;
      note('puits', 'Vous avez versé un jerrycan dans le puits (+2 rations).');
      return 'Deux rations de plus dans le puits.';
    });
  if (k === 'bplan_c' && !dehors)
    a('Lire le plan', (S) => {
      const L2 = CH.filter((x) => !ouvert(x) && x.plan === 1);
      if (!L2.length) return 'Ce plan ne vous apprend rien.';
      retire(S, k);
      const q = un(L2);
      q.connu = true;
      note('chantier', `Vous avez découvert un plan : ${q.n}.`);
      return `Vous découvrez le plan : ${q.n}.`;
    });
  if (/^rp_/.test(k))
    a(
      'Lire',
      () => '« … et c’est là que nous avons compris que le bruit venait de l’intérieur. » La page suivante manque.',
    );
  if (/^(chest|rsc_pack|book_gen|postal)/.test(k))
    a('Ouvrir', (S) => {
      retire(S, k);
      const g = /food/.test(k)
          ? ['can', 'vegetable', 'meat']
          : /rsc/.test(k)
            ? ['wood2', 'metal']
            : ['pile', 'meca_parts', 'rustine', 'pharma', 'tube'],
        q = un(g);
      ajoute(S, q);
      return `Vous y trouvez : ${nomO(q)}.`;
    });
  const arme = ARMES[d.i] && d.i !== 'poing' ? d.i : null;
  if (dehors && c && arme)
    a('Attaquer un zombie', (S) => {
      if (!c.z) return 'Il n’y a aucun zombie ici.';
      const [mini, maxi, p, q, suite] = ARMES[arme],
        ok = des() < p,
        n = ok ? Math.min(c.z, mini + Math.floor(des() * (maxi - mini + 1))) : 0,
        eau = /^watergun/.test(arme),
        manque = suite && suite !== 'casse' && !O[id(suite)],
        use = des() < (eau && manque ? 0.34 : q);
      c.z -= n;
      c.morts += n;
      const fin = !use
        ? ''
        : suite === 'casse'
          ? `${d.n} s’est cassé.`
          : eau
            ? manque
              ? 'Le pistolet est vide.'
              : 'Il reste de l’eau.'
            : suite
              ? `${d.n} : c’est fini pour aujourd’hui.`
              : '';
      if (use) {
        retire(S, k);
        if (suite && suite !== 'casse') {
          if (!manque) ajoute(S, suite);
          else if (eau) ajoute(S, 'watergun_empty');
        }
      }
      dernier.coup = { arme, tue: ok, n, casse: use && suite === 'casse' };
      return [ok ? (n > 1 ? `${n} zombies de moins.` : 'Un zombie de moins.') : 'Raté. Il n’a même pas remarqué.', fin]
        .filter(Boolean)
        .join(' ');
    });
  if (['home_def', 'fence', 'lock'].includes(k) && !dehors)
    a('Installer dans la maison', (S) => {
      retire(S, k);
      if (k === 'fence') J.am.cloture = 1;
      else if (k === 'lock') J.am.verrou = 1;
      else J.am.renforts++;
      note('maison', `Vous avez installé : ${d.n}.`);
      return `${d.n} : installé dans votre maison.`;
    });
  if (k === 'soul_blue' && !dehors)
    a('Purifier l’âme', (S) => {
      retire(S, k);
      T.ame++;
      return 'L’âme s’élève. La ville gagne un peu de défense.';
    });
  return L;
}

/* ---------- Passer la nuit dehors : CitizenHandler::getCampingOdds, en points de pourcentage ---------- */
// Niveau de camping et nombre de cachettes de chaque bâtiment (RuinDataService) ; 10 et 2 pour les autres
const ABRI = {
  albi: [10, 3],
  pump: [10, 1],
  hospital: [10, 4],
  aerodrome: [10, 5],
  police: [30, 4],
  bunker: [50, 5],
  cafe: [10, 3],
  bar2: [20, 3],
  container: [10, 1],
  duke: [10, 3],
  ufo: [10, 1],
  ekea: [10, 3],
  tomb: [-15, 1],
  shed: [10, 1],
  supermarket: [0, 4],
  cave2: [10, 1],
  cemetary: [-50, 99],
  house: [10, 1],
  ambulance: [10, 1],
  warehouse: [10, 5],
  carpark: [10, 3],
  tank: [20, 1],
  motel: [10, 5],
  army: [20, 5],
  cave3: [15, 2],
  trench: [20, 2],
  emma: [10, 1],
  mayor: [10, 1],
  lkw: [10, 1],
  school: [10, 3],
  office: [10, 4],
  villa: [10, 3],
  construction: [10, 3],
  well: [-20, 1],
  silo: [10, 3],
  street: [10, 1],
  park: [10, 3],
  guns: [10, 3],
  warehouse2: [10, 4],
  tent: [30, 1],
  crop_circles: [15, 3],
  deserted_bunker: [10, 4],
  deserted_hotel: [10, 4],
};
export const CAMP_MAX = 10,
  CAMP_PLEIN = 'Vous ne pensez pas pouvoir améliorer davantage le campement, vous avez fait de votre mieux.'; // chaque amélioration vaut 5, refusée à partir de 50
export function chances(c = ici()) {
  const h = Math.floor(J.heure) % 24,
    noir = h < 7 || h > 18,
    b = c.bat,
    autres = noir ? surCase(c).filter((q) => q !== moi()).length : 0; // la nuit, ceux qui sont restés sur la case y campent
  const [niv, places] = !b ? [0, 0] : b.sable ? [15, Math.min(3, Math.floor(b.sable / 3))] : ABRI[b.i] || [10, 2];
  const n =
    80 +
    5 * Math.min(CAMP_MAX, c.camp) +
    (autres < places ? niv : -25) +
    (fini('Phare') ? 25 : 0) +
    5 * (combien(J.sac, 'sheet') + combien(J.sac, 'smelly_meat')) -
    7 * c.z +
    [0, 0, -10, -30, -50, -70][Math.min(5, autres)] +
    (noir ? 10 : 0) +
    [-100, -75, -50, -25, -10, 0, 0, 0, 0, 0, 0, 0, 5, 7, 10, 15, 20][Math.min(16, km(c.x, c.y))];
  return borne(n / 100, 0, moi().metier === 'survivalist' ? 1 : 0.9); // seul l'Ermite dépasse 90 %
}
export const CHANCES = [
  'Vous estimez que vos chances de survie ici sont quasi nulles… Autant gober du cyanure tout de suite.',
  'Vous estimez que vos chances de survie ici sont très faibles. Peut-être que vous aimez jouer à pile ou face ?',
  'Vous estimez que vos chances de survie ici sont faibles. Difficile à dire.',
  'Vous estimez que vos chances de survie ici sont limitées, bien que ça puisse se tenter. Mais un accident est vite arrivé…',
  'Vous estimez que vos chances de survie ici sont à peu près satisfaisantes, pour peu qu’aucun imprévu ne vous tombe dessus.',
  'Vous estimez que vos chances de survie ici sont correctes : il ne vous reste plus qu’à croiser les doigts !',
  'Vous estimez que vos chances de survie ici sont élevées : vous devriez pouvoir passer la nuit ici.',
  'Vous estimez que vos chances de survie ici sont optimales : personne ne vous verrait même en vous pointant du doigt.',
];
export const palierCamp = (c = ici()) => {
  if (c.palier != null) return c.palier;
  const p = chances(c),
    i = [0.1, 0.3, 0.5, 0.65, 0.8, 0.9].findIndex((s) => p <= s);
  return i >= 0 ? i : p < 1 ? 6 : 7;
};

/* ---------- Plaintes : 8 pour bannir ; Potence ou Cage à viande debout, 6 suffisent contre un banni et 8 contre un autre, la Potence passe en premier et s'effondre ---------- */
export const seuil = (c) => (c.banni && (fini('Potence') || fini('Cage à viande')) ? 6 : 8);
export function plainte(c) {
  c.plaintes++;
  note('citoyens', `Une plainte a été déposée contre ${c.nom}.`);
  if (c.plaintes < seuil(c)) return 'Plainte déposée.';
  const pot = fini('Potence'),
    cage = fini('Cage à viande');
  if (pot || cage) {
    Object.assign(c, {
      vivant: false,
      enligne: false,
      veille: false,
      dehors: null,
      cause: pot ? 'Strangulation' : 'Cage à viande',
      jourMort: J.jour,
      ruine: 'a',
      corps: false,
      cage: pot ? 0 : J.jour,
    });
    if (pot) {
      ch('Potence').fait = 0;
      note('citoyens', `${c.nom} a été ${acc(c, 'pendu', 'pendue')} haut et court. La potence a été détruite.`);
      return `${c.nom} a été ${acc(c, 'pendu', 'pendue')}. La potence a été détruite.`;
    }
    const d = c.metier === 'basic' ? 40 : 60;
    T.temp += d;
    note(
      'citoyens',
      `Les citoyens ont décidé de traîner ${c.nom} à la Cage à Viande. La ville gagne +${d} défenses temporaires.`,
    );
    return `${c.nom} est dans la Cage à Viande : +${d} défenses temporaires jusqu’à l’attaque.`;
  }
  if (!c.banni) {
    c.banni = true;
    note('citoyens', `${c.nom} a été ${acc(c, 'banni', 'bannie')} de la communauté.`);
  }
  return 'Plainte déposée.';
}

/* ---------- La nuit ---------- */
export const PLAIES = ['', 'Tête', 'Main', 'Bras', 'Jambe', 'Œil', 'Pied'],
  seBlesse = () => (J.blesse ||= 1 + Math.floor(Math.random() * 6)); // status_wound1 à 6 : le jeu tire au sort
export function nuit() {
  const V = citoyens.filter((c) => c.vivant),
    { total } = defense(),
    z = Math.round(T.attaque[0] + des() * (T.attaque[1] - T.attaque[0])),
    passent = T.porte ? z : Math.max(0, z - total),
    m = [];
  for (const c of V)
    if (c.dehors && c.nom !== 'Vous' && des() < 0.5) {
      Object.assign(c, {
        vivant: false,
        enligne: false,
        cause: acc(c, 'Disparu', 'Disparue') + ' dans l’Outre-Monde pendant la nuit',
        jourMort: J.jour,
        ruine: 'a',
        corps: false,
        dehors: null,
      });
      m.push(c);
    } else if (c.dehors) c.dehors = null;
  const F = V.filter((c) => c.vivant && c.nom !== 'Vous').sort((a, b) => a.niveau - b.niveau);
  for (let i = 0; i < Math.min(4, Math.ceil(passent / 25)); i++) {
    const c = F[i];
    if (!c) break;
    Object.assign(c, {
      vivant: false,
      enligne: false,
      veille: false,
      cause: acc(c, 'Lacéré et dévoré', 'Lacérée et dévorée') + ' pendant l’attaque',
      jourMort: J.jour,
      ruine: 'b',
      corps: true,
    });
    m.push(c);
  }
  const E = evolutifs().sort((a, b) => b.votes - a.votes)[0],
    tombes = CH.filter((k) => k.t && fini(k));
  if (E) E.niv++;
  tombes.forEach((k) => {
    k.fait = 0;
  });
  CH.forEach((k) => {
    k.votes = fini(k) && k.v ? hache(k.n + J.jour) % 5 : 0;
  });
  J.jour++;
  T.decharge = 0;
  T.jete = {};
  T.temp = 0;
  Object.assign(J, {
    pa: 6,
    bu: false,
    mange: false,
    pris: 0,
    ivre: false,
    drogue: false,
    ameliore: false,
    voteEvo: null,
    estime: false,
    vol: false,
    ruineFaite: false,
    fuite: false,
  });
  T.attaque = [Math.round(z * 1.12), Math.round(z * 1.3)];
  T.estimations = 1;
  if (fini('Potager')) ajoute(banque, 'vegetable', 5);
  if (fini('Poulailler')) ajoute(banque, 'undef', 1);
  for (const c of carte.values()) {
    if (c.etat === 'vue' && (c.x || c.y)) c.etat = 'passee';
    c.fouilleA = -99;
    c.morts = 0;
    c.corps = null;
    if (c.x || c.y) c.z = Math.max(0, c.z + Math.floor(des() * 4) - 1);
  }
  const n = (L) => L.map((c) => c.nom).join(', ');
  GAZ.unshift({
    j: J.jour,
    t: passent ? 'Ils sont entrés' : 'La ville a tenu',
    p: [
      `Cette nuit, ${z} zombies ont attaqué ${VILLE}. La défense était de ${total}. ${T.porte ? 'La porte était restée ouverte : ils sont tous entrés.' : passent ? `${passent} sont passés.` : 'Aucun n’est passé.'}`,
      m.length ? `Nous ne reverrons pas : ${n(m)}.` : 'Tout le monde s’est réveillé, ce qui n’arrive pas si souvent.',
      E ? `Évolution de la nuit : ${E.n}, niveau ${E.niv}.` : '',
      tombes.length ? `Effondrés comme prévu : ${tombes.map((k) => k.n).join(', ')}.` : '',
    ].filter(Boolean),
    z,
    d: total,
    ouverte: T.porte,
    m: m.filter((c) => c.corps).map((c) => c.nom),
    o: m.filter((c) => !c.corps).map((c) => c.nom),
  });
  HIST[J.jour - 1] = [...REG];
  REG.length = 0;
  REG.push(
    { h: '00:00', g: 'nuit', t: `${z} zombies ont attaqué la ville.` },
    ...m.map((c) => ({ h: '00:00', g: 'nuit', t: `${c.nom} : ${c.cause}.` })),
  );
  return { z, total, passent, m };
}
