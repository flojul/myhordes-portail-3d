// God mode : tout régler dans la démo (soi, les objets, les habitants, la ville, le désert). Jamais dans une vraie
// partie : là, c'est le serveur du jeu qui décide.
// Rien ne se passe à l'import : ni bouton, ni page, ni écoute, ni raccourci. Seul godmode() met en place, et il
// refuse dès que REEL.actif est vrai (l'extension l'est toujours).
import * as M from './jeu.js';
import { J, T, O, id, nomO, CH, fini, citoyens, banque, carte, cle, acc, NIVEAUX } from './jeu.js';
import {
  $,
  el,
  G,
  img,
  div,
  petit,
  bouton,
  actions,
  tete,
  rang,
  val,
  onglets,
  choix,
  champ,
  inventaire,
  aide,
  vif,
  ajout,
  bulleObjet,
  dit,
  refus,
  confirme,
} from './ui.js';
import { P, S, page, ouvre, ferme, encore, tiroir, plie, coche, carteG } from './pages.js';
import { REEL } from './partie.js';
import { aplanir, sol, CASE } from './base.js';
import e0 from '../assets/jeu/images/s_thirst2.gif';
import e1 from '../assets/jeu/images/s_addict.gif';
import e2 from '../assets/jeu/images/s_drugged.gif';
import e3 from '../assets/jeu/images/s_drunk.gif';
import e4 from '../assets/jeu/images/s_healed.gif';
import e5 from '../assets/jeu/images/s_immune.gif';
import e6 from '../assets/jeu/images/s_ghoul.gif';
import o0 from '../assets/jeu/images/o_small_knife.gif';
import o1 from '../assets/jeu/images/o_machine_3.gif';

let H = null; // ce que la scène prête : nuit, occupe, libere, zone, chantiers
const X = {},
  F = { o: 'moi', ou: 'sac', n: 1, qo: '', qh: '', fh: '', qui: null, qc: '', b: '', c: null },
  debut = new Map(),
  plats = new Set();
const moi = () => M.moi(),
  maj = () => {
    tiroir();
    encore();
  },
  enVille = () => J.lieu === 'ville';

/* ---------- Petites pièces ---------- */
const bt = (t, k, f, o = {}) => bouton(t, f, { ...o, cle: 'd-' + k });
const nombre = (ic, t, k, v, [a, b], met, pas = 1) => {
  const va = (x) => {
      met(M.borne(Math.round(+x) || 0, a, b));
      maj();
    },
    i = Object.assign(champ(t, v, 5, 'number'), { min: a, max: b, inputMode: 'numeric' }),
    B = (s, n, nom, bout) =>
      Object.assign(
        bt(s, k + s, () => va(v + n), { c: 'inline small' }),
        { ariaLabel: `${t} : ${nom}`, disabled: bout },
      );
  i.dataset.cle = 'd-' + k;
  i.onchange = () => va(i.value);
  return rang(ic, t, div('compteur', B('−', -pas, 'moins', v <= a), i, B('+', pas, 'plus', v >= b)));
};
const case1 = (t, k, v, f, ic, non) => {
  const l = coche(t, !!v, (x) => {
      f(x);
      maj();
    }),
    i = l.querySelector('input');
  i.dataset.cle = 'd-' + k;
  if (ic) i.after(img(ic));
  if (non) {
    i.disabled = true;
    l.title = non;
    l.classList.add('non');
  }
  return l;
};
const liste1 = (L, v, k, f, nom) => {
  const s = choix(
    L,
    v,
    (x) => {
      f(x);
      maj();
    },
    nom,
  );
  s.dataset.cle = 'd-' + k;
  return s;
};
const cherche = (ph, k, champF, filtre) => {
  const q = champ(ph, F[champF], 40, 'search');
  q.dataset.cle = 'd-' + k;
  q.oninput = () => {
    F[champF] = q.value;
    filtre();
  };
  return q;
};
const plat = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, ' ')
    .replace(/œ/g, 'oe');

/* ---------- Moi ---------- */
const GOULE = {
  nom: 'Voracité :',
  aide: 'Cette jauge indique l’état de votre <strong>faim</strong>, en tant que goule.<br><strong>Si la limite rouge est dépassée, vous mourrez ce soir à minuit !</strong> Dévorez un citoyen (solution idéale), ou trouvez de la viande humaine pour réduire cette faim et survivre.',
};
const faim = (v) => {
  J.faim = v == null ? null : { ...GOULE, v, alerte: G.g_small_warning, mort: v > 40 ? 'Vous mourrez ce soir !' : '' };
};
const ETATS = [
  [
    'mange',
    's_haseaten',
    () => 'A mangé',
    () => J.mange,
    (v) => {
      J.mange = v;
    },
  ],
  [
    'fatigue',
    's_tired',
    (c) => acc(c, 'Fatigué', 'Fatiguée') + ' (0 PA)',
    () => J.pa === 0,
    (v) => {
      J.pa = v ? 0 : J.paMax;
    },
  ],
  [
    'drogue',
    's_drugged',
    (c) => acc(c, 'Drogué', 'Droguée'),
    () => J.drogue,
    (v) => {
      J.drogue = v;
    },
  ],
  [
    'addict',
    's_addict',
    (c) => acc(c, 'Dépendant', 'Dépendante'),
    () => X.addict,
    (v) => {
      X.addict = v;
    },
  ],
  [
    'saoul',
    's_drunk',
    () => 'Ivre',
    () => X.saoul,
    (v) => {
      X.saoul = v;
    },
  ],
  [
    'ivre',
    's_hungover',
    () => 'Gueule de bois',
    () => J.ivre,
    (v) => {
      J.ivre = v;
    },
  ],
  [
    'infecte',
    's_infection',
    (c) => acc(c, 'Infecté', 'Infectée'),
    () => X.infecte,
    (v) => {
      X.infecte = v;
    },
  ],
  [
    'terreur',
    's_terror',
    (c) => acc(c, 'Terrorisé', 'Terrorisée'),
    () => J.terreur,
    (v) => {
      J.terreur = v;
    },
  ],
  [
    'immunise',
    's_immune',
    (c) => acc(c, 'Immunisé', 'Immunisée'),
    () => X.immunise,
    (v) => {
      X.immunise = v;
    },
  ],
  [
    'soigne',
    's_healed',
    (c) => acc(c, 'Convalescent', 'Convalescente'),
    () => X.soigne,
    (v) => {
      X.soigne = v;
    },
  ],
  ['goule', 's_ghoul', () => 'Goule', () => J.faim, (v) => faim(v ? 25 : null)],
];
// Le bandeau de la démo connaît la soif, la faim, les blessures… ; les autres états s'ajoutent à sa liste
function etatsEnPlus(E) {
  if (J.bu) X.sec = false;
  if (X.sec) E[0] = ['s_thirst2', acc(moi(), 'Déshydraté', 'Déshydratée')];
  const c = moi();
  for (const [k, ic, t] of ETATS) if (k === 'drogue' ? J.drogue : X[k]) E.push([ic, t(c)]);
  if (!c.vivant) E.push(['g_death', acc(c, 'Mort', 'Morte')]);
}
const PLAIE = () => M.PLAIES.map((t, i) => [i, i ? `Blessure : ${t.toLowerCase()}` : 'Aucune blessure']),
  gueris = () => {
    J.blesse = J.terreur = J.drogue = J.ivre = false;
    for (const k in X) delete X[k];
    faim(null);
  };
const plein = (L, places) => {
    const K = Object.entries(O)
      .filter(([, o]) => !o.l)
      .map((x) => x[0]);
    while (M.compte(L) < places()) M.ajoute(L, K[Math.floor(Math.random() * K.length)]);
  },
  placesSac = () => J.sacMax + M.combien(J.sac, 'bag') * 2;
function ongletMoi() {
  const c = moi();
  return [
    tete('Points d’action'),
    nombre('g_ap_small_fr', 'PA', 'pa', J.pa, [0, J.paMax], (v) => {
      J.pa = v;
    }),
    nombre('g_ap_small_fr', 'PA au maximum', 'pamax', J.paMax, [1, 30], (v) => {
      J.paMax = v;
      J.pa = Math.min(J.pa, v);
    }),
    actions(
      bt(
        'Remettre mes PA au maximum',
        'papleins',
        () => {
          J.pa = J.paMax;
          maj();
        },
        { i: 'g_small_action' },
      ),
      bt(
        'Refaire mes actions du jour',
        'refaire',
        () => {
          Object.assign(J, {
            pris: 0,
            voteEvo: null,
            ameliore: false,
            vol: false,
            estime: false,
            ruineFaite: false,
            range: false,
            roles: {},
            pouvoirs: {},
          });
          for (const q of carte.values()) {
            q.fouilleA = -99;
            if (q.bat) q.bat.fouille = false;
          }
          dit('Puits, vote, vol, fouilles, ruine, pouvoirs : tout est de nouveau possible.');
          maj();
        },
        { i: 'y_refresh' },
      ),
    ),
    tete('États'),
    rang(
      J.bu ? 's_hasdrunk' : X.sec ? 's_thirst2' : 's_thirst1',
      'Soif',
      liste1(
        [
          ['bu', 'A bu'],
          ['soif', 'Soif'],
          ['sec', acc(c, 'Déshydraté', 'Déshydratée')],
        ],
        J.bu ? 'bu' : X.sec ? 'sec' : 'soif',
        'soif',
        (v) => {
          J.bu = v === 'bu';
          X.sec = v === 'sec';
        },
        'Soif',
      ),
    ),
    rang(
      's_wound1',
      'Blessure',
      liste1(
        PLAIE(),
        +J.blesse || 0,
        'plaie',
        (v) => {
          J.blesse = +v || false;
        },
        'Blessure',
      ),
    ),
    div(
      'etats',
      ETATS.map(([k, ic, t, lit, met]) => case1(t(c), 'e-' + k, lit(), met, ic)),
    ),
    J.faim ? nombre('s_ghoul', 'Voracité', 'faim', J.faim.v, [0, 100], faim, 5) : null,
    petit(
      'Dépendance, ivresse, infection, immunité, convalescence et voracité s’affichent dans le bandeau, mais n’ont pas d’effet pendant la nuit de la démo.',
    ),
    actions(
      bt(
        'Me soigner entièrement',
        'guerir',
        () => {
          gueris();
          maj();
        },
        { i: 'y_heal_wound' },
      ),
    ),
    tete('Personnage'),
    fiche(c),
    tete('Sac et coffre'),
    nombre('x_item_bag', 'Places du sac', 'sacmax', J.sacMax, [0, 20], (v) => {
      J.sacMax = v;
    }),
    nombre('y_chest', 'Places du coffre', 'coffremax', J.coffreMax, [0, 40], (v) => {
      J.coffreMax = v;
    }),
    actions(
      bt(
        'Remplir mon sac',
        'sacplein',
        () => {
          plein(J.sac, placesSac);
          maj();
        },
        { i: 'x_item_bag' },
      ),
      bt(
        'Vider mon sac',
        'sacvide',
        () => {
          J.sac.length = 0;
          maj();
        },
        { i: 'g_small_trash_red' },
      ),
    ),
  ];
}

/* ---------- Objets ---------- */
const OU = {
  sac: ['Mon sac', () => J.sac, placesSac, 'Votre sac est plein.', 'Sac à dos', 's'],
  coffre: ['Mon coffre', () => J.coffre, () => J.coffreMax, 'Votre coffre est plein.', 'Coffre', 'c'],
  banque: ['La banque', () => banque, () => 9999, '', 'Banque', 'b'],
  sol: ['Le sol de ma case', () => M.ici().sol, () => 99, 'Il n’y a plus de place au sol.', 'Par terre', 'g'],
};
const solLa = () => J.lieu === 'dehors' && (J.x || J.y),
  range = () => {
    if (F.ou === 'banque') S.banque();
    if (F.ou === 'sol') S.sol();
    maj();
  };
function donne(k, n) {
  const [, L, max, non] = OU[F.ou],
    q = Math.min(n, max() - M.compte(L()));
  if (q < 1) return refus(non);
  M.ajoute(L(), k, q);
  if (q < n) refus(`${non} ${q} sur ${n} : ${nomO(k)}.`);
  range();
}
function enleve(k, n) {
  const L = OU[F.ou][1]();
  M.retire(L, k, Math.min(n, M.combien(L, k)));
  range();
}
const filtreO = () => {
  const v = plat(F.qo);
  for (const u of document.querySelectorAll('.p-dieu .catalogue')) {
    let n = 0;
    for (const x of u.children) {
      x.hidden = !x.dataset.nom.includes(v);
      n += !x.hidden;
    }
    u.hidden = u.previousSibling.hidden = !n;
  }
};
function ongletObjets() {
  if (F.ou === 'sol' && !solLa()) F.ou = 'sac';
  const [, L, max, , nom, ti] = OU[F.ou],
    c = L(),
    catalogue = M.CATS.flatMap(([g, t]) => [
      tete(t),
      liste2(
        Object.entries(O)
          .filter(([, o]) => o.c === g)
          .sort((a, b) => a[1].n.localeCompare(b[1].n, 'fr')),
      ),
    ]);
  return [
    aide('Un clic sur un objet de la liste l’ajoute à l’endroit choisi. Un clic dans le ', ['contenu'], ' le retire.'),
    rang(
      'x_item_bag',
      'Où ?',
      liste1(
        Object.entries(OU)
          .filter(([k]) => k !== 'sol' || solLa())
          .map(([k, x]) => [k, x[0]]),
        F.ou,
        'ou',
        (v) => {
          F.ou = v;
        },
        'Où ?',
      ),
    ),
    nombre('g_small_more2', 'Combien à la fois ?', 'n', F.n, [1, 99], (v) => {
      F.n = v;
    }),
    solLa() ? null : petit('Le sol d’une case se remplit quand vous êtes dehors, sur cette case.'),
    inventaire(c, (k) => enleve(k, F.n), { max: F.ou === 'sac' || F.ou === 'coffre' ? max() : 0, titre: ti, nom }),
    actions(
      bt(
        `Vider : ${nom.toLowerCase()}`,
        'vider',
        () => {
          c.length = 0;
          range();
        },
        { i: 'g_small_trash_red', conf: c.length > 0 && F.ou === 'banque' && 'Retirer tous les objets de la banque ?' },
      ),
    ),
    cherche('Rechercher un objet', 'qo', 'qo', filtreO),
    ...catalogue,
  ];
}
const liste2 = (L) =>
  ajout(
    el('ul', 'catalogue'),
    L.map(([k0, o]) => {
      const k = k0.replace('_#00', ''),
        n = M.combien(OU[F.ou][1](), k),
        li = ajout(el('li', n ? 'la' : ''), [
          img('o_' + o.i, ''),
          el('span', '', o.n),
          n ? el('b', '', String(n)) : null,
        ]);
      li.dataset.nom = plat(o.n);
      li.dataset.cle = 'd-o-' + k;
      return bulleObjet(
        vif(li, () => donne(k, F.n)),
        k,
      );
    }),
  );

/* ---------- Habitants ---------- */
// Une maison qui se transforme déjà (ou la mienne, ouverte) refuserait le changement : il est alors fait tout de
// suite, sans l'animation
const change = (c, anime, direct) => {
  if (c.trans) {
    direct();
    H.zone(c);
    S.refaire();
  } else anime();
};
const mourir = (c) => ({
    vivant: false,
    enligne: false,
    veille: false,
    dehors: null,
    ruine: 'b',
    cause: acc(c, 'Lacéré et dévoré', 'Lacérée et dévorée') + ' pendant l’attaque',
    jourMort: J.jour,
    corps: true,
  }),
  vivre = { vivant: true, enligne: true, ruine: '', cause: '', corps: false, cage: 0 };
const lache = (c) => {
  const i = M.suite.indexOf(c);
  if (i >= 0) M.suite.splice(i, 1);
  H.libere(c);
};
function vie(c, oui) {
  if (c === moi() && !enVille()) return refus('Rentrez d’abord en ville.');
  if (oui === c.vivant) return;
  const q = oui ? vivre : mourir(c);
  lache(c);
  change(
    c,
    () => {
      if (oui) {
        S.releve(c);
        c.cause = '';
        c.cage = 0;
      } else S.meurt(c, q.ruine, q.cause);
    },
    () => Object.assign(c, q),
  );
}
const niveau = (c, n) =>
  change(
    c,
    () => S.niveau(c, n),
    () => {
      c.niveau = n;
    },
  );
function metier(c, m) {
  c.metier = m;
  REEL.change(c, c.sexe, true);
  if (m !== 'tamer') c.chien = null;
  S.refaire();
}
function role(c, r) {
  for (const q of citoyens) if (r && q.role === r) q.role = '';
  c.role = r;
  S.etiqMaisons();
}
function envoie(c, v) {
  lache(c);
  c.dehors = v ? v.split(',').map(Number) : null;
}
const CASES = () =>
  [...carte.values()]
    .filter((c) => c.x || c.y)
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
    .map((c) => [cle(c.x, c.y), `Dehors : ${M.nomCase(c)}`]);
function fiche(c) {
  const m = c === moi(),
    k = 'h' + c.id,
    V = c.vivant,
    non = !V && 'Il faut d’abord le relever',
    L = [
      case1('En vie', k + 'vie', V, (v) => vie(c, v), 'g_small_human'),
      case1(
        'En ligne',
        k + 'ligne',
        c.enligne,
        (v) => {
          c.enligne = v;
          S.refaire();
        },
        c.enligne ? 'x_player_online' : 'x_player_offline',
        non,
      ),
      case1(
        'Veilleur cette nuit',
        k + 'veille',
        c.veille,
        (v) => {
          c.veille = v;
        },
        'y_watchmen',
        non,
      ),
      case1(
        acc(c, 'Banni', 'Bannie'),
        k + 'banni',
        c.banni,
        (v) => {
          c.banni = v;
        },
        'g_banished',
        non,
      ),
    ];
  const s = (t, ic, k2, LL, v, f) =>
    rang(ic, t, Object.assign(liste1(LL, v, k + k2, f, `${t} : ${c.nom}`), { disabled: !V && k2 !== 'niveau' }));
  return div(
    'fiche-dieu',
    div('etats', L),
    s(
      'Métier',
      'g_small_hero',
      'metier',
      Object.keys(M.nomMetier).map((x) => [x, acc(c, ...M.nomMetier[x])]),
      c.metier,
      (v) => metier(c, v),
    ),
    s(
      'Rôle',
      'role_shaman',
      'role',
      [['', 'Aucun'], ...Object.keys(M.nomRole).map((x) => [x, acc(c, ...M.nomRole[x])])],
      c.role,
      (v) => role(c, v),
    ),
    s(
      'Maison',
      'g_home',
      'niveau',
      NIVEAUX.map((t, i) => [i, `${t} (niveau ${i})`]),
      c.niveau,
      (v) => niveau(c, +v),
    ),
    m
      ? null
      : [
          s('Blessure', 's_wound1', 'plaie', PLAIE(), +c.blesse || 0, (v) => {
            c.blesse = +v || false;
            c.mal = c.agresse = 0;
          }),
          s('Lieu', 'g_small_move', 'lieu', [['', 'En ville'], ...CASES()], c.dehors ? cle(...c.dehors) : '', (v) =>
            envoie(c, v),
          ),
        ],
    nombre('g_scout_lv0', 'Plaintes', k + 'plaintes', m ? J.plaintes : c.plaintes, [0, 20], (v) => {
      if (m) J.plaintes = v;
      else c.plaintes = v;
    }),
    m || !enVille() ? null : actions(bt('Aller le voir', k + 'voir', () => ouvre('visite', c), { i: 'g_small_view' })),
  );
}
const FILTRES = [
  ['', 'Tout le monde', () => true],
  ['vie', 'Vivants', (c) => c.vivant],
  ['mort', 'Morts', (c) => !c.vivant],
  ['ligne', 'En ligne', (c) => c.enligne],
  ['hors', 'Hors ligne', (c) => c.vivant && !c.enligne],
  ['dehors', 'Dehors', (c) => c.dehors],
  ['veille', 'Veilleurs', (c) => c.veille],
  ['plaie', 'Blessés', (c) => (c === moi() ? J.blesse : c.blesse)],
];
const filtreH = () => {
  const v = plat(F.qh);
  for (const x of document.querySelectorAll('.p-dieu .habitants > div')) x.hidden = !x.dataset.nom.includes(v);
};
const tous = (f) => () => {
  for (const c of citoyens) f(c);
  S.refaire();
  maj();
};
function ongletHabitants() {
  const ok = FILTRES.find((x) => x[0] === F.fh)[2],
    L = citoyens.filter((c) => ok(c) || c === F.qui).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
    V = citoyens.filter((c) => c.vivant),
    ligne = V.every((c) => c.enligne),
    veille = V.length > 0 && V.every((c) => c.veille);
  return [
    tete('Tout le monde'),
    actions(
      bt(
        ligne ? 'Tout le monde hors ligne' : 'Tout le monde en ligne',
        'tligne',
        tous((c) => {
          c.enligne = c.vivant && !ligne;
        }),
        { i: 'x_player_online' },
      ),
      bt(
        veille ? 'Plus aucun veilleur' : 'Tout le monde veilleur',
        'tveille',
        tous((c) => {
          c.veille = c.vivant && !veille;
        }),
        { i: 'y_watchmen' },
      ),
      bt(
        'Soigner tout le monde',
        'tsoin',
        tous((c) => {
          c.blesse = false;
          c.mal = c.agresse = 0;
          if (c === moi()) gueris();
        }),
        { i: 'y_heal_wound' },
      ),
      bt(
        'Faire rentrer tout le monde',
        'trentre',
        tous((c) => {
          if (c.dehors && c !== moi()) envoie(c, '');
        }),
        { i: 'g_home' },
      ),
      bt(
        'Relever tous les morts',
        'treleve',
        tous((c) => {
          if (!c.vivant) {
            lache(c);
            Object.assign(c, vivre);
          }
        }),
        { i: 'g_small_human' },
      ),
      bt(
        'Tuer tout le monde',
        'ttue',
        () => {
          if (!enVille()) return refus('Rentrez d’abord en ville.');
          tous((c) => {
            if (c.vivant) {
              lache(c);
              Object.assign(c, mourir(c));
            }
          })();
        },
        { i: 'g_death', conf: 'Tuer tous les habitants, vous compris ? Vous pourrez les relever.' },
      ),
    ),
    tete('Un par un', null, val(`${V.length} en vie sur ${citoyens.length}`)),
    div(
      'duo-dieu',
      cherche('Rechercher un habitant', 'qh', 'qh', filtreH),
      liste1(
        FILTRES.map((x) => x.slice(0, 2)),
        F.fh,
        'fh',
        (v) => {
          F.fh = v;
          F.qui = null;
        },
        'Montrer',
      ),
    ),
    L.length
      ? div(
          'row-table habitants',
          L.map((c) => {
            const la = F.qui === c,
              t = vif(
                div(
                  'tete-h',
                  S.imgMet(c),
                  el('span', c.vivant ? '' : 'mort', c.nom),
                  div(
                    'puces',
                    c.role
                      ? img({ shaman: 'role_shaman', guide: 'role_guide', cata: 'role_cata' }[c.role], M.roleDe(c))
                      : null,
                    c.banni ? img('g_banished', 'Banni') : null,
                    (c === moi() ? J.blesse : c.blesse)
                      ? img('s_wound' + (+(c === moi() ? J.blesse : c.blesse) || 1), 'Blessé')
                      : null,
                    c.veille ? img('y_watchmen', 'Veilleur') : null,
                    c.dehors ? img('g_small_move', 'Dehors') : null,
                    c.vivant
                      ? img(c.enligne ? 'x_player_online' : 'x_player_offline', c.enligne ? 'En ligne' : 'Hors ligne')
                      : img('g_death', 'Mort'),
                    S.imgNiv(c.niveau),
                  ),
                ),
                () => {
                  F.qui = la ? null : c;
                  maj();
                },
              );
            t.dataset.cle = 'd-h' + c.id;
            t.setAttribute('aria-expanded', la);
            const e = div('row' + (la ? ' highlight' : ''), t, la ? fiche(c) : null);
            e.dataset.nom = plat(c.nom);
            return e;
          }),
        )
      : petit('Personne.'),
  ];
}

/* ---------- Ville ---------- */
const finis = (k) => {
    const av = k.fait;
    k.fait = k.pa;
    k.connu = true;
    return av;
  },
  nivMax = (k) => {
    let n = 0;
    while (n < 9) {
      const t = M.EVOTXT[k.n]?.(n + 1);
      if (!t || /undefined|NaN/.test(t)) break;
      n++;
    }
    return n;
  };
function termine(k) {
  for (let q = k; q; q = q.pere && M.ch(q.pere)) if (!fini(q)) S.chantier(q, finis(q));
  maj();
}
function zero(k) {
  const av = k.fait;
  k.fait = 0;
  k.niv = 0;
  S.chantier(k, av);
  maj();
}
const enBloc = (f) => () => {
    CH.forEach(f);
    H.chantiers();
    maj();
  },
  filtreC = () => {
    const v = plat(F.qc);
    for (const x of document.querySelectorAll('.p-dieu .chantiers-dieu > div'))
      x.hidden = v ? !x.dataset.nom.includes(v) : x.dataset.b !== F.b;
  };
function ongletVille() {
  const D = M.defense(),
    [a, b] = T.attaque,
    nm = (k) => nivMax(k);
  F.b ||= M.BRANCHES[0];
  return [
    tete('Aujourd’hui'),
    nombre(null, 'Jour', 'jour', J.jour, [1, 99], (v) => {
      J.jour = v;
    }),
    rang(
      T.porte ? 'g_home' : 'y_door_closed',
      'Grande Porte',
      liste1(
        [
          [1, 'Ouverte'],
          [0, 'Fermée'],
        ],
        T.porte,
        'porte',
        (v) => {
          T.porte = +v;
          S.porte();
        },
        'Grande Porte',
      ),
    ),
    nombre(
      'g_small_well',
      'Eau du puits',
      'eau',
      T.eau,
      [0, 999],
      (v) => {
        T.eau = v;
        S.eau();
      },
      10,
    ),
    tete('L’attaque de cette nuit'),
    rang('g_small_def', 'Défense de la ville', val(D.total)),
    nombre(
      'g_small_def',
      'Dont défenses temporaires',
      'temp',
      T.temp,
      [0, 9999],
      (v) => {
        T.temp = v;
      },
      50,
    ),
    nombre(
      'g_small_zombie',
      'Zombies, au moins',
      'za',
      a,
      [0, 9999],
      (v) => {
        T.attaque = [v, Math.max(v, b)];
        T.estimations ||= 1;
      },
      50,
    ),
    nombre(
      'g_small_zombie',
      'Zombies, au plus',
      'zb',
      b,
      [0, 9999],
      (v) => {
        T.attaque = [Math.min(a, v), v];
        T.estimations ||= 1;
      },
      50,
    ),
    actions(bt('Lancer la nuit', 'nuit', () => horsCiel(() => H.nuit()), { i: 'g_small_zombie' })),
    petit(
      T.porte
        ? 'La porte est ouverte : toute la horde entrera.'
        : b <= D.total
          ? 'La ville devrait tenir.'
          : 'Des zombies passeront.',
    ),
    tete('Chantiers', null, val(`${CH.filter((k) => fini(k)).length} construits sur ${CH.length}`)),
    actions(
      bt('Tout construire', 'tout', enBloc(finis), { i: 'x_small_building' }),
      bt(
        'Tout remettre à zéro',
        'rien',
        enBloc((k) => {
          k.fait = k.niv = 0;
        }),
        { i: 'g_small_trash_red', conf: 'Démolir tous les chantiers de la ville ?' },
      ),
      bt(
        'Débloquer tous les plans',
        'plans',
        enBloc((k) => {
          k.connu = true;
        }),
        { i: 'o_' + O[id('bplan_c')].i },
      ),
    ),
    div(
      'duo-dieu',
      cherche('Rechercher un chantier', 'qc', 'qc', filtreC),
      liste1(
        M.BRANCHES.map((x) => [x, x]),
        F.b,
        'branche',
        (v) => {
          F.b = v;
          F.qc = '';
        },
        'Branche',
      ),
    ),
    div(
      'row-table chantiers-dieu',
      CH.map((k) => {
        const f = fini(k),
          e = div(
            'row' + (f ? ' highlight' : ''),
            div('nom-ch', img('c_' + k.i, ''), el('span', '', k.n), el('small', '', `${k.fait} / ${k.pa} PA`)),
            div(
              'boutons-ch',
              f && nm(k)
                ? Object.assign(
                    liste1(
                      Array.from({ length: nm(k) + 1 }, (_, i) => [i, `Niveau ${i}`]),
                      k.niv,
                      'niv' + k.no,
                      (v) => {
                        k.niv = +v;
                      },
                      `Niveau : ${k.n}`,
                    ),
                  )
                : null,
              f ? null : bt('Terminer', 'fin' + k.no, () => termine(k), { c: 'inline small' }),
              k.fait ? bt('Remettre à zéro', 'zero' + k.no, () => zero(k), { c: 'inline small' }) : null,
            ),
          );
        e.dataset.nom = plat(k.n);
        e.dataset.b = k.b;
        return e;
      }),
    ),
    petit('Terminer un chantier termine aussi ceux dont il dépend.'),
  ];
}

/* ---------- Dehors ---------- */
const horsCiel = (f) => {
  if (!S.auCiel()) return f();
  S.sortCiel();
  const i = setInterval(() => {
    if (!S.auCiel()) {
      clearInterval(i);
      setTimeout(f, 300);
    }
  }, 100);
};
const refaitCarte = () => {
  if (S.auCiel()) S.relu();
  else S.distance();
};
// Le joueur sort par la porte s'il est en ville, puis la caméra s'envole vers la case : les deux mouvements de la
// scène, sans rien sauter
function vaCase(c) {
  if (H.occupe()) return refus('Attendez la fin du trajet.');
  if (!moi().vivant) return refus('Les morts ne sortent plus.');
  const ville = !c.x && !c.y;
  if (ville ? enVille() : !enVille() && c.x === J.x && c.y === J.y) return refus('Vous y êtes déjà.');
  if ((ville || enVille()) && !T.porte) return refus('Les portes sont fermées : ouvrez-les dans l’onglet « Ville ».');
  horsCiel(() => {
    if (H.occupe()) return;
    J.cache = false;
    if (ville) return S.rentre();
    ferme();
    if (enVille()) REEL.dehors({ sort: true });
    J.fuite = false;
    J.x = c.x;
    J.y = c.y;
    if (c.etat !== 'vue') c.etat = 'vue';
    for (const q of M.suite) q.dehors = [c.x, c.y];
    ouvre('dehors', null, 'garde');
    REEL.dehors({ bouge: true });
  });
}
// Les bâtiments de la carte de départ servent de modèles. Les trois grands qu'on visite veulent un sol plat sous
// eux, comme là où ils étaient
const GRANDS = { r_hopital: [12.5, 9.5], r_hotel: [9.5, 5.5], r_bunker: [7, 5] };
function batit(c, n) {
  const b = n && [...debut.values()].find((x) => x.bat?.n === n).bat;
  c.bat = b ? { ...b, sable: 0, vide: false } : null;
  if (c.etat === 'inconnue') c.etat = 'vue';
  const g = b && GRANDS[b.m],
    k = cle(c.x, c.y);
  if (g && !plats.has(k)) {
    plats.add(k);
    aplanir(c.x * CASE, -c.y * CASE - 13, ...g);
  }
  refaitCarte();
  if (J.lieu === 'dehors' && !H.occupe()) {
    const q = moi().pos;
    q.y = sol(q.x, q.z);
    S.sol();
  }
}
function revele(oui) {
  for (const c of carte.values())
    if (oui) c.etat = 'vue';
    else if (c !== M.ici()) c.etat = debut.get(c).etat;
  refaitCarte();
  maj();
}
function ongletDehors() {
  const la = J.lieu === 'dehors',
    c = (F.c ||= la && (J.x || J.y) ? M.ici() : carte.get('1,0')),
    ville = !c.x && !c.y,
    bats = [...debut.values()]
      .filter((x) => x.bat)
      .map((x) => [x.bat.n, x.bat.n + (x.bat.x ? ' (à explorer)' : '')])
      .sort((x, y) => x[1].localeCompare(y[1], 'fr'));
  return [
    rang('g_map_pin', 'Vous êtes', val(la ? (J.x || J.y ? M.nomCase(M.ici()) : 'aux portes de la ville') : 'en ville')),
    petit('Choisissez une case de la carte pour la régler ou pour y aller.'),
    carteG({
      cible: [c.x, c.y],
      clic: (q) => {
        F.c = q;
        maj();
      },
    }),
    actions(
      bt('Révéler toute la carte', 'revele', () => revele(true), { i: 'g_item_map' }),
      bt('Recouvrir la carte', 'cache', () => revele(false), { i: 'g_hide' }),
    ),
    tete(ville ? 'La ville' : `Case ${M.nomCase(c)}`, null, ville ? null : val(`${M.km(c.x, c.y)} km`)),
    actions(bt(ville ? 'Rentrer en ville' : 'Aller sur cette case', 'aller', () => vaCase(c), { i: 'g_small_move' })),
    ville
      ? null
      : [
          nombre('g_small_zombie', 'Zombies', 'z', c.z, [0, 99], (v) => {
            c.z = v;
            if (c.etat !== 'vue') c.etat = 'vue';
            refaitCarte();
          }),
          rang(
            'g_item_map',
            'Exploration',
            liste1(
              [
                ['vue', 'Visitée aujourd’hui'],
                ['passee', 'Pas visitée aujourd’hui'],
                ['inconnue', 'Jamais explorée'],
              ],
              c.etat,
              'etat',
              (v) => {
                if (la && c === M.ici()) return refus('Vous êtes sur cette case.');
                c.etat = v;
                refaitCarte();
              },
              'Exploration',
            ),
          ),
          rang(
            c.bat ? 'r_' + c.bat.i : 'g_home',
            'Bâtiment',
            liste1([['', 'Aucun'], ...bats], c.bat?.n || '', 'bat', (v) => batit(c, v), 'Bâtiment'),
          ),
          c.bat
            ? nombre('g_buried', 'Tas de sable dessus', 'sable', c.bat.sable || 0, [0, 20], (v) => {
                c.bat.sable = v;
                refaitCarte();
              })
            : null,
          div(
            'etats',
            case1('Zone épuisée', 'epuise', c.epuise, (v) => {
              c.epuise = v;
              c.fouilles = v ? 6 : 0;
              if (S.auCiel()) S.relu();
            }),
            c.bat
              ? case1('Bâtiment vidé', 'videb', c.bat.vide, (v) => {
                  c.bat.vide = v;
                })
              : null,
          ),
          actions(
            bt(
              'Fouiller de nouveau tout de suite',
              'fouille',
              () => {
                c.fouilleA = -99;
                if (c.bat) c.bat.fouille = false;
                J.ruineFaite = false;
                dit('La fouille et la visite du bâtiment sont de nouveau possibles.');
                maj();
              },
              { i: 'g_small_gather' },
            ),
          ),
        ],
  ];
}

/* ---------- La page et son bouton ---------- */
const ONG = {
  moi: ['Moi', 'g_small_human', ongletMoi],
  objets: ['Objets', 'x_item_bag', ongletObjets],
  habitants: ['Habitants', 'g_home', ongletHabitants],
  ville: ['Ville', 'x_small_building', ongletVille],
  dehors: ['Dehors', 'g_item_map', ongletDehors],
};
function pageDieu() {
  const va = (k) => {
    F.o = k;
    encore();
    $('#corps').scrollTop = 0;
  };
  queueMicrotask(() => {
    filtreO();
    filtreH();
    filtreC();
  });
  return {
    l: 'gros',
    va: 'rien',
    n: [
      tete('God mode'),
      Object.assign(petit('Seulement dans la démo : dans une vraie partie, c’est le jeu qui décide.'), {
        className: 'petit sous-titre',
      }),
      onglets(
        Object.entries(ONG).map(([k, [t, i]]) => [k, t, 0, i]),
        F.o,
        va,
      ),
      ...ONG[F.o][2](),
      div(
        'fin-dieu',
        bt('Remettre la démo comme au début', 'debut', () => location.reload(), {
          i: 'y_refresh',
          conf: 'Remettre la démo comme au début ? Tout ce que vous avez changé sera perdu, et la page se rechargera.',
        }),
      ),
    ],
  };
}
export function godmode(outils) {
  if (REEL.actif || H) return;
  H = outils;
  Object.assign(G, {
    s_thirst2: e0,
    s_addict: e1,
    s_drugged: e2,
    s_drunk: e3,
    s_healed: e4,
    s_immune: e5,
    s_ghoul: e6,
    o_small_knife: o0,
    o_machine_3: o1,
  });
  for (const c of carte.values()) debut.set(c, { etat: c.etat, bat: c.bat && { ...c.bat } });
  P.dieu = pageDieu;
  J.plus = etatsEnPlus;
  const D = $('#temps'),
    b = Object.assign(el('button', 'bouton', 'God mode'), {
      id: 'dieu',
      onclick() {
        if (page?.nom === 'dieu') return ferme();
        if (H.occupe()) return refus('Attendez un instant : quelque chose est en cours.');
        if (page?.nom === 'maison') S.va('rien');
        if (innerWidth < 760) plie(false);
        ouvre('dieu', undefined, 'garde');
      },
    });
  D.after(b);
  new ResizeObserver(() => {
    b.style.bottom = D.offsetHeight + 64 + 'px';
  }).observe(D);
}
