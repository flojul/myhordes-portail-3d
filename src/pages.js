// Les panneaux : une page du portail par page du jeu, avec les mêmes noms, les mêmes coûts et les mêmes confirmations.
import tourGuet from '../assets/tour-guet.webp';
import {
  $,
  el,
  G,
  img,
  div,
  p,
  petit,
  bouton,
  actions,
  boite,
  tete,
  partie,
  rang,
  lien,
  val,
  jauge,
  banniere,
  onglets,
  choix,
  champ,
  ligneR,
  inventaire,
  dit,
  refus,
  outil,
  confirme,
  bulle,
  riche,
  cacheBulle,
  btnAide,
  bulleEtat,
  bulleObjet,
  bullePA,
  fort,
  br,
  Y,
  vif,
  acte,
  liste,
  aide,
  parCategories,
  ajout,
} from './ui.js';
import * as M from './jeu.js';
import { choixDemo, retiensChoix } from './decouverte.js';
import { jamaisLu, REEL, auPont, signale } from './partie.js';
import { regleAgression } from './agression.js';
import { AV } from './avatars.js';
import * as B from './bandeau.js';
import { AFF, QUAND, DISTANCES, garde } from './affichage.js';
import { NOUVEAUTES, aLire } from './nouveautes.js';
import { regleSons, curseurVolume } from './sons.js';
import { monSexe } from './partie.js';
import {
  J,
  T,
  O,
  id,
  nomO,
  citoyens,
  banque,
  CH,
  ch,
  fini,
  NIVEAUX,
  DEF,
  PA_NIV,
  carte,
  cle,
  note,
  acc,
  hache,
} from './jeu.js';

export let S = {};
export const brancher = (s) => {
  S = s;
};
const P = {};
export let page = null;
const moi = () => M.moi(),
  dehors = () => J.lieu !== 'ville';
// Pages que l'on ouvre depuis une autre : le retour (Échap, clic droit) ramène à celle d'avant
const FILLES = new Set(['sujet', 'nouveau', 'visite', 'registre', 'roles', 'cimetiere', 'special']);
let demande = null;
export function ouvre(nom, arg, reste) {
  if (nom === 'visite' && arg === moi() && J.lieu === 'ville') {
    nom = 'maison';
    arg = undefined;
  }
  if (nom === 'ciel') return S.ciel();
  if (nom === 'chantier') return ouvreCh(arg);
  if (REEL.extension && dehors() && nom === 'carte') nom = 'dehors';
  if (
    !reste &&
    dehors() &&
    ![
      'dehors',
      'ruine',
      'forum',
      'sujet',
      'nouveau',
      'gazette',
      'ame',
      'aide',
      'portail',
      'carte',
      'case',
      'affichage',
      'nouveautes',
      'ciel',
    ].includes(nom)
  ) {
    refus('Vous êtes dehors : cette page attend votre retour en ville.');
    return;
  }
  if (!REEL.actif) S.decouvre?.(nom);
  const nat = REEL.extension && natif(nom, arg);
  if (nat && reste === true && page?.nom === nom && page.arg === arg) return;
  const f = nat
    ? {
        n: [div('natif')],
        l: 'natif' + (/^town/.test(nat) ? '' : ' large'),
        apres: () => montreJeu(nat, 'cadre la natif' + (/^town/.test(nat) ? '' : ' large') + ' p-' + nom),
      }
    : REEL.actif && NON_LU[nom] && !(nom === 'visite' && arg === moi())
      ? pasLu(nom, arg)
      : P[nom](arg, reste);
  if (!f) return;
  fermeFiche();
  const av = page,
    corps = $('#corps'),
    v = $('#volet'),
    neuve = !av || av.nom !== nom || ((nom === 'sujet' || nom === 'visite') && av.arg !== arg),
    a = document.activeElement?.dataset?.cle,
    h = reste === 'retour' ? av.sc || 0 : corps.scrollTop;
  if (av && neuve) av.sc = corps.scrollTop;
  page = { nom, arg, sc: 0, av: av && av.nom === nom ? av.av : av && FILLES.has(nom) ? av : null };
  cacheBulle();
  const garde =
    nat &&
    av &&
    v.classList.contains('la') &&
    $('#corps .natif:empty'); /* une page du jeu est déjà là : elle reste affichée jusqu'à l'arrivée de la suivante */
  if (!garde) corps.replaceChildren(...[f.n].flat(3).filter(Boolean));
  if (!garde) v.className = 'cadre ' + (nat ? '' : 'la ') + (f.l || '') + ' p-' + nom;
  corps.scrollTop = reste && (!neuve || reste === 'retour') ? h : 0;
  if (a && reste) $(`#corps [data-cle="${CSS.escape(a)}"]`)?.focus({ preventScroll: true });
  if (!nat && (neuve || reste === 'retour'))
    corps.animate(
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: av ? 280 : 420, delay: av ? 0 : 90, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
  if (!reste) {
    S.va?.(f.va || nom, f.arg ?? arg);
    if (etroit()) plie(false);
  }
  tiroir();
  f.apres?.();
  S.panneau?.();
  if (REEL.extension && !nat) signale({ quoi: 'place', r: null });
}
/* ---------- Dans une vraie partie, le panneau est la page du jeu elle-même : le portail dessine le cadre, le pont y pose la page ---------- */
const NATIF = {
  dehors: 'beyond/desert',
  apercu: 'town/dashboard',
  maison: 'town/house/dash',
  puits: 'town/well',
  banque: 'town/bank',
  citoyens: 'town/citizens',
  roles: 'town/citizens',
  cimetiere: 'town/citizens',
  chantiers: 'town/constructions',
  porte: 'town/door',
  carte: 'town/door',
  atelier: 'town/workshop',
  tour: 'town/watchtower',
  decharge: 'town/dump',
  veille: 'town/nightwatch',
  catapulte: 'town/catapult',
  piege: 'town/trap',
  evolutions: 'town/upgrades',
  forum: 'forum',
  sujet: 'forum',
  nouveau: 'forum',
  gazette: 'gazette',
  registre: 'gazette',
  ame: 'ame',
  aide: 'aide',
};
// Les pages du jeu hors de la ville : ouvertes par le jeu lui-même (un bouton d'une de ses fenêtres), elles se montrent
const HORS_VILLE = [
  [/^forum/, 'forum'],
  [/^game\/raventimes/, 'gazette'],
  [/^soul/, 'ame'],
  [/^help/, 'aide'],
];
const natif = (nom, arg) =>
    nom === 'visite' ? (arg === moi() ? NATIF.maison : arg?.visite && 'town/visit/' + arg.visite) : NATIF[nom],
  cadreJeu = () => {
    const e = $('#corps .natif'),
      v = $('#volet');
    if (!e || !v.classList.contains('la')) return;
    const r = e.getBoundingClientRect(),
      m = new DOMMatrix(getComputedStyle(v).transform),
      y = r.top - m.f;
    signale({
      quoi: 'place',
      r: {
        x: r.left - m.e,
        y,
        l: r.width,
        h: etroit() ? v.getBoundingClientRect().bottom - r.top - 4 : innerHeight - y - 12,
      },
    });
  };
let suivi = null,
  versNat = 0;
async function montreJeu(lieu, classe) {
  const n = ++versNat,
    e = $('#corps .natif'),
    v = $('#volet'),
    vide = !v.classList.contains('la');
  if (vide) signale({ quoi: 'place', r: null });
  const r = await auPont({ quoi: 'va', lieu, vide, deja: REEL.reprend });
  if (n !== versNat || !e.isConnected || !page) return;
  if (r.statut === 205) return ferme();
  if (r.statut !== 409 || vide) v.className = classe;
  if (r.statut === 202)
    refus(
      /visit/.test(lieu)
        ? 'Choisissez ce citoyen dans la liste du jeu pour aller chez lui.'
        : 'Vous voilà revenu à la page du jeu : appuyez encore pour ouvrir ce lieu.',
    );
  else if (r.statut !== 200) {
    if (r.statut === 409) {
      e.replaceChildren();
      cadreJeu();
      return refus('Un texte est en cours d’écriture dans cette page : envoyez-le ou effacez-le avant d’en changer.');
    }
    signale({ quoi: 'place', r: null });
    e.replaceChildren(
      petit(
        r.statut === 404
          ? 'Le jeu ne propose pas cette page en ce moment.'
          : 'La page du jeu tarde à répondre. Elle s’affichera ici dès qu’elle arrive.',
      ),
    );
    return;
  }
  e.replaceChildren();
  suivi?.disconnect();
  suivi = new ResizeObserver(cadreJeu);
  suivi.observe(e);
  suivi.observe($('#volet'));
  cadreJeu();
}
addEventListener('resize', () => cadreJeu());
REEL.rouvre = (nom) => ouvre(nom);
let apresNouveautes = false;
REEL.incomplet = () => {
  if (page?.nom === 'nouveautes') return (apresNouveautes = true); /* il attend qu'elle soit fermée */
  dit([
    'La ville se remplit avec les pages que vous ouvrez. ',
    lien('Ouvrir les citoyens', () => ouvre('citoyens')),
    ' pour voir leurs maisons.',
  ]);
};
REEL.recu = (m) => {
  if (m.quoi === 'haut') {
    const e = $('#corps .natif');
    if (e && !e.childElementCount && !etroit()) e.style.height = m.h + 'px';
  }
  if (m.quoi === 'echap') enArriere(true);
  if (m.quoi === 'croix') ferme();
  if (m.quoi === 'ouvert') {
    gaucheA = '';
    gauche();
  }
  if (m.quoi === 'revient' && !page) ouvre('dehors');
  if (m.quoi === 'lieu') {
    if (/^beyond/.test(m.chemin) && m.chemin !== NATIF.dehors) return signale({ quoi: 'ferme', dehors: true });
    if (page && natif(page.nom, page.arg) === m.chemin && $('#corps .natif')?.childElementCount) {
      $('#corps .natif').replaceChildren();
      suivi?.disconnect();
      suivi = new ResizeObserver(cadreJeu);
      suivi.observe($('#corps .natif'));
      suivi.observe($('#volet'));
      return cadreJeu();
    } /* arrivée en retard */
    const ailleurs = HORS_VILLE.find(([re]) => re.test(m.chemin))?.[1];
    if (ailleurs && m.neuf && natif(page?.nom) !== ailleurs) {
      REEL.reprend = true; /* la page est déjà là : on l'encadre, sans la redemander */
      ouvre(ailleurs);
      REEL.reprend = false;
      return;
    }
    if (!page || !$('#corps .natif') || natif(page.nom, page.arg) === m.chemin || !/^town|^beyond/.test(m.chemin))
      return;
    const v = m.chemin.match(/^town\/visit\/(\d+)/),
      nom = v ? 'visite' : Object.keys(NATIF).find((k) => NATIF[k] === m.chemin),
      arg = v ? citoyens.find((c) => c.visite === +v[1]) : undefined;
    if (!nom || (v && !arg)) return;
    page = { nom, arg, sc: 0, av: FILLES.has(nom) ? page : null };
    $('#volet').className = 'cadre la natif' + (nom === 'dehors' ? ' large' : '') + ' p-' + nom;
    if (nom !== 'dehors') S.va?.(nom, arg);
    tiroir();
  }
};
REEL.apres = () => {
  S.relu();
  tiroir();
};
// Ce que le portail ne lit pas encore dans une vraie partie : il le dit et mène à la page du jeu, plutôt que
// d'afficher les données de la démo
const NON_LU = {
  evolutions: ['Évolution du jour', 'upgrades'],
  decharge: ['Décharge publique', 'dump'],
  veille: ['Veille de nuit', 'nightwatch'],
  catapulte: ['Catapulte', 'catapult'],
  piege: ['Pièges des Apprivoiseurs', 'trap'],
  roles: ['Votes des rôles', 'citizens'],
  forum: ['Forum'],
  sujet: ['Forum'],
  nouveau: ['Forum'],
  gazette: ['Gazette'],
  visite: ['Chez un citoyen', 'citizens'],
};
const avisNonLu = (lieu) =>
    div(
      'note',
      p('Le portail ne lit pas encore cette page dans votre partie.'),
      REEL.extension ? lien('L’ouvrir dans le jeu', () => auPont({ quoi: 'ferme', lieu })) : null,
    ),
  pasLu = (nom, arg) => ({
    n: [
      el('h1', 'page-head', nom === 'visite' && arg ? `Chez ${arg.nom}` : NON_LU[nom][0]),
      nom === 'visite' && arg?.vivant ? p(NIVEAUX[arg.niveau]) : null,
      avisNonLu(NON_LU[nom][1]),
      null,
    ],
  });
// Une action refusée par la lecture seule : la page, le bandeau et la ville reviennent à ce que dit le jeu, et un
// lien mène à la bonne page
const DANS_JEU = {
    tour: 'watchtower',
    banque: 'bank',
    chantiers: 'constructions',
    porte: 'door',
    carte: 'door',
    ciel: 'door',
    atelier: 'workshop',
    maison: 'house/dash',
    puits: 'well',
    citoyens: 'citizens',
    visite: 'citizens',
    apercu: 'dashboard',
  },
  versJeu = (nom) => auPont({ quoi: 'ferme', lieu: DANS_JEU[nom] });
REEL.refuse = (chantiers, dis) => {
  for (const [k, faux] of chantiers) S.chantier(k, faux);
  if (chantiers.length) S.banque();
  encore();
  tiroir();
  const nom = page?.nom;
  dis([
    'Rien n’a été fait : le portail ne fait que lire votre partie. ',
    REEL.extension
      ? lien('Faire cette action dans le jeu', () => versJeu(nom))
      : 'Cette action se fait sur la page du jeu.',
  ]);
};
export const encore = () => page && ouvre(page.nom, page.arg, true);
export function ferme() {
  cacheBulle();
  fermeFiche();
  if (!page) return;
  const av = page;
  page = null;
  versNat++;
  demande = null;
  repond = null;
  signale({ quoi: 'place', r: null });
  $('#volet').classList.remove('la');
  tiroir();
  S.panneau?.();
  S.fermee?.(av);
  if (av.nom !== 'nouveautes' || !REEL.extension) return;
  if (dehors()) ouvre('dehors'); /* la page de la case revient */
  else if (apresNouveautes) REEL.incomplet();
  apresNouveautes = false;
}
// Échap et clic droit : on referme ce qui est ouvert, du plus petit au plus grand
export function enArriere(echap) {
  if (S.passe?.()) return; // une scène en cours : on la passe d'abord
  if (B.pied) return B.bascule(false);
  const c = $('#confirme'),
    t = $('#corps textarea'),
    quitte = (f) =>
      t && t.value.trim() && t.value.trim() !== (repond || '').trim()
        ? confirme('Abandonner ce message ? Le texte sera perdu.', f, 'Abandonner')
        : f();
  if (c.annule) return c.annule();
  if ($('#objet').classList.contains('la')) return $('#objet').classList.remove('la');
  if (ficheDe) return fermeFiche();
  if (document.body.classList.contains('menu') && (etroit() || (!page && echap))) return plie(false);
  if (demande != null) {
    demande = null;
    return encore();
  }
  if (!page) return S.auCiel?.() ? S.sortCiel() : undefined;
  if (page.nom === 'sujet' && repond != null)
    return quitte(() => {
      repond = null;
      encore();
    });
  if (page.nom === 'maison' && page.arg && (page.arg.mp != null || page.arg.neuf))
    return quitte(() => ouvre('maison', { o: 'messages' }, true));
  quitte(() => {
    if (page.av) {
      page = page.av;
      ouvre(page.nom, page.arg, 'retour');
    } else ferme();
  });
}
// Un bâtiment n'ouvre un panneau que s'il y a quelque chose à y faire
const PAGE_CH = {
  Atelier: 'atelier',
  'Tour de guet': 'tour',
  'Chemin de ronde': 'veille',
  'Décharge publique': 'decharge',
  'Catapulte primitive': 'catapulte',
  'Système de Pièges des Apprivoiseurs': 'piege',
  Pompe: 'puits',
  Portail: 'porte',
  "Plateforme d'observation": 'carte',
};
export const usage = (k) =>
  fini(k)
    ? PAGE_CH[k.n]
      ? [PAGE_CH[k.n]]
      : ACTM.some((x) => x[1] === k.n)
        ? ['special', k]
        : null
    : M.possible(k)
      ? ['chantiers', { b: k.b, k }]
      : null;
// Un clic sur un bâtiment : on s'en approche, et une petite fiche donne son texte. Sa page, s'il en a une, s'ouvre
// par le bouton de la fiche.
const VERS = {
  atelier: 'Aller à l’atelier',
  tour: 'Aller à la tour de guet',
  veille: 'Aller au chemin de ronde',
  decharge: 'Aller à la décharge',
  catapulte: 'Aller à la catapulte',
  piege: 'Aller aux pièges',
  puits: 'Aller au puits',
  porte: 'Aller à la Grande Porte',
  carte: 'Voir la carte',
  special: 'Voir ce qu’on peut y faire',
  maison: 'Voir mes actions spéciales',
};
let ficheDe = null,
  ficheVue = '',
  ficheAv = null;
const ficheE = document.body.insertBefore(Object.assign(el('div'), { id: 'fiche' }), $('#mention'));
ficheE.setAttribute('role', 'dialog');
ficheE.tabIndex = -1;
export function ouvreCh(k, la) {
  ferme();
  if (etroit()) plie(false);
  if (la) S.va?.('pres', la);
  else S.va?.('chantier', k);
  ficheAv = document.activeElement;
  ficheDe = k;
  ficheVue = '';
  majFiche();
  ficheE.classList.add('la');
  ficheE.focus({ preventScroll: true });
}
function fermeFiche() {
  if (!ficheDe) return;
  const dedans = ficheE.contains(document.activeElement);
  ficheDe = null;
  ficheE.classList.remove('la');
  if (dedans && ficheAv?.isConnected && ficheAv !== document.body) ficheAv.focus({ preventScroll: true });
  ficheAv = null;
}
// Refaite seulement si ce qu'elle montre a changé (PA mis, bâtiment fini, nuit passée) : la lecture n'est pas
// interrompue
function majFiche() {
  const k = ficheDe;
  if (!k) return;
  const f = fini(k),
    u0 = usage(k),
    u = REEL.actif && u0?.[0] === 'special' ? ['maison'] : u0,
    d = M.defCh(k),
    niv = f && k.v ? k.niv : 0,
    effet = f && k.v && M.EVOTXT[k.n]?.(k.niv),
    va = u && (!dehors() || u[0] === 'carte'),
    pere = !f && k.pere && !fini(k.pere) && k.pere;
  const vue = [k.no, k.fait, k.pa, k.niv, d, va && u[0], pere].join('|');
  if (vue === ficheVue) return;
  ficheVue = vue;
  const foc = ficheE.contains(document.activeElement),
    x = Object.assign(el('button', 'x', '×'), { ariaLabel: 'Fermer', onclick: fermeFiche });
  const etat = div(
    'fiche-etat',
    f
      ? el('span', '', 'Construit')
      : k.fait
        ? ['En construction : ', val(`${k.fait} / ${k.pa} PA`)]
        : ['Pas commencé : ', val(`${k.pa} PA`)],
    d > 0 ? ajout(el('span', 'def'), [img('g_small_def'), ` + ${d} en défense`, f ? '' : ' une fois construit']) : null,
    niv ? val(`Niveau ${niv}`) : null,
  );
  const h = tete(k.n, 'c_' + k.i, x);
  h.id = 'fiche-nom';
  ficheE.setAttribute('aria-labelledby', h.id);
  ficheE.replaceChildren(
    div(
      'cadre',
      h,
      etat,
      !f && k.fait ? jauge(k.fait, k.pa, '') : null,
      Object.assign(
        div(
          'fiche-texte',
          p(k.q),
          effet && !/undefined|NaN/.test(effet) ? ajout(el('p', 'effet'), [val('Actuellement :'), ' ', effet]) : null,
          pere ? p(`Il faut d’abord construire : ${pere}.`) : null,
          k.t ? p('Construction temporaire : elle sera détruite après l’attaque de cette nuit.') : null,
        ),
        { tabIndex: 0 },
      ),
      va
        ? actions(
            bouton(
              u[0] === 'chantiers'
                ? k.fait || !M.manque(k).length
                  ? 'Participer au chantier'
                  : 'Voir le chantier'
                : VERS[u[0]],
              () => ouvre(...u),
            ),
          )
        : null,
    ),
  );
  if (foc) ficheE.focus({ preventScroll: true });
}
// Un clic dans le vide la ferme (posé avant l'écoute de la scène : un clic sur un autre bâtiment ouvre aussitôt la
// sienne) ; tourner la vue la laisse ouverte
{
  const c = $('#scene');
  let d = null;
  c.addEventListener('pointerdown', (e) => {
    d = [e.clientX, e.clientY];
  });
  c.addEventListener('pointerup', (e) => {
    if (e.button === 0 && d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 6) fermeFiche();
    d = null;
  });
}
const paye = (n) => {
    if (J.pa < n) {
      refus('Vous n’avez pas assez de PA.');
      return false;
    }
    J.pa -= n;
    return true;
  },
  fait = (t) => {
    if (t) dit(t);
    encore();
    tiroir();
  };
const nomC = (c) => lien(c.nom, () => ouvre('visite', c)),
  journal = (g, n = 12) => {
    const L = M.REG.filter((l) => !g || [g].flat().includes(l.g))
      .slice(-n)
      .reverse();
    return div(
      'log-container',
      div(
        'log',
        div(
          'log-content',
          div('log-day-header', `Jour ${J.jour} (aujourd’hui)`),
          L.length ? L.map(ligneR) : petit(jamaisLu('registre') ? 'Lecture du registre…' : 'Rien pour l’instant.'),
        ),
      ),
    );
  };
// Le registre complet de la page Gazette : filtres à gauche, journal et onglets des jours à droite
const GENRES = [
    ['', '[ Tout voir ]'],
    ['banque', 'Banque'],
    ['chantier', 'Chantier'],
    ['atelier', 'Atelier'],
    ['porte', 'Porte'],
    ['puits', 'Puits'],
    ['citoyens', 'Arrivées et morts'],
    ['maison', 'Maisons'],
    ['nuit', 'L’attaque de la nuit'],
  ],
  filtreR = { c: '', g: '', j: null };
function registreFiltre() {
  const cadre = div('log-container'),
    J0 = Object.keys(M.HIST)
      .map(Number)
      .filter((j) => j < J.jour),
    jours = [J.jour, ...J0.sort((a, b) => b - a)].slice(0, 5);
  if (filtreR.vu !== J.jour || !jours.includes(filtreR.j)) {
    filtreR.j = J.jour;
    filtreR.vu = J.jour;
  }
  const peint = () => {
    const j = filtreR.j,
      moiN = filtreR.c === 'Vous',
      L = (j === J.jour ? M.REG : M.HIST[j])
        .filter(
          (l) =>
            (!filtreR.g || l.g === filtreR.g) &&
            (!filtreR.c || (moiN ? l.moi || l.t.startsWith('Vous ') : l.t.startsWith(filtreR.c + ' '))),
        )
        .reverse();
    cadre.replaceChildren(
      div(
        'log',
        div(
          'log-content',
          div('log-day-header', `Jour ${j}${j === J.jour ? ' (aujourd’hui)' : ''}`),
          L.length ? L.map(ligneR) : petit('Aucune entrée.'),
        ),
      ),
      div(
        'log-day-select',
        div(
          '',
          jours.map((x) => {
            const b = vif(div('tab' + (x === j ? ' current' : ''), `Jour ${x}`), () => {
              filtreR.j = x;
              peint();
              cadre.querySelector('.current')?.focus({ preventScroll: true });
            });
            b.dataset.cle = 'jr' + x;
            return b;
          }),
        ),
      ),
    );
  };
  const sel = (n, L, k) => [
    el('label', 'cell rw-4 rw-lg-12', n + ' :'),
    choix(
      L,
      filtreR[k],
      (v) => {
        filtreR[k] = v;
        peint();
      },
      n,
    ),
  ];
  peint();
  const noms = citoyens
    .filter((c) => c !== moi())
    .sort((a, b) => a.nom.localeCompare(b.nom))
    .map((c) => [c.nom, (c.vivant ? '' : '† ') + c.nom]);
  return div(
    'row gazette-search',
    div(
      'cell filtres',
      div(
        'note',
        el('h2', 'page-head', 'Filtrer le registre'),
        div(
          'row',
          sel('Citoyen', [['', '[ Tout voir ]'], ['Vous', 'Vous'], ...noms], 'c'),
          sel('Catégorie', GENRES, 'g'),
        ),
      ),
    ),
    div('cell suite', cadre),
  );
}
const registre = (t, g, n = 12) => [
  tete(
    t,
    null,
    lien('Voir le registre complet de la ville', () => ouvre('registre')),
  ),
  journal(g, n),
];
const mPA = () => el('span', 'mespa', `${J.pa} PA`);

/* ---------- Bandeau du jeu et menu burger ---------- */
const MENU = [
  ['maison', 'home', 'Ma Maison'],
  ['puits', 'well', 'Puits'],
  ['banque', 'bank', 'Banque'],
  ['citoyens', 'houses', 'Citoyens'],
  ['chantiers', 'construction', 'Chantiers'],
  ['porte', 'door', 'Grande Porte'],
];
const EVOS = [
  ['evolutions', 'upgrades', 'Projet', 'Évolutions du jour', () => true],
  ['tour', 'tower', 'Tour', 'Tour de guet', () => fini('Tour de guet')],
  ['atelier', 'workshop', 'Atelier', 'Atelier', () => fini('Atelier')],
  ['veille', 'watch', 'Veille', 'Veille', () => fini('Chemin de ronde')],
  ['decharge', 'decharge', 'Décharge', 'Décharge publique', () => fini('Décharge publique')],
  ['catapulte', 'catapult2', 'Catapulte', 'Catapulte', () => fini('Catapulte primitive')],
];
// Le menu reste ouvert tant que le joueur ne le ferme pas (bouton Menu ou Échap). Sur un petit écran il couvre la
// page : choisir une page le ferme.
const etroit = () => innerWidth < 760;
// Dehors, dans une vraie partie : la colonne de la carte du jeu se pose à gauche, sous le menu (à sa place dans la
// page sur un petit écran)
// En ville, la colonne du menu du jeu se pose au même endroit, sous le petit bloc du portail
const R = document.documentElement,
  basMenu = () => innerHeight - ($('#mention')?.offsetHeight ? $('#mention').offsetHeight + 14 : 12);
let gaucheA = '';
function gauche() {
  if (!REEL.extension) return;
  const t = $('#tiroir'),
    m = document.body.classList.contains('menu'),
    vu = J.lieu === 'dehors' && innerWidth > 1019 && !document.body.classList.contains('ciel') /* les flèches y sont */,
    y = t.offsetTop + (m ? t.offsetHeight + 8 : 0),
    r = vu ? { x: t.offsetLeft, y, l: t.offsetWidth, h: innerHeight - y - 12 } : null,
    k = JSON.stringify(r);
  document.body.classList.toggle('carte-gauche', vu);
  B.placeMenu(
    m && J.lieu === 'ville' && B.vraiMenu ? { x: t.offsetLeft, y, l: t.offsetWidth, h: basMenu() - y } : null,
  );
  const b = m ? t.offsetHeight + 8 + 'px' : '';
  if (b !== R.style.getPropertyValue('--bloc')) {
    if (b) R.style.setProperty('--bloc', b);
    else R.style.removeProperty('--bloc');
    cadreJeu();
  }
  if (k !== gaucheA) {
    gaucheA = k;
    signale({ quoi: 'gauche', r });
  }
}
if (REEL.extension) {
  new ResizeObserver(gauche).observe($('#tiroir'));
  addEventListener('resize', gauche);
}
export function plie(v) {
  if (v === document.body.classList.contains('menu')) return;
  document.body.classList.toggle('menu', v);
  const t = $('#tiroir');
  t.inert = !v;
  if (v) {
    tiroir();
    t.querySelector('[data-cle="vue"], [data-cle="zone"]')?.focus({ preventScroll: true });
  } else {
    gauche();
    const la = t.contains(document.activeElement);
    B.peint();
    if (la) B.versBurger();
  }
}
const duJeu = (n) => (/^town\//.test(n) ? Object.keys(NATIF).find((k) => NATIF[k] === n) : n); // « town/bank », cliqué dans le menu du jeu : banque
B.installe({
  tiroir: () => tiroir(),
  ouvre: (n) => {
    const k = duJeu(n);
    if (k) ouvre(k);
  },
  objet: (k, e) => objet(k, e),
  menu: () => plie(!document.body.classList.contains('menu')),
  suit: () => {
    cadreJeu();
    gauche();
  },
});
const deux0 = (x) => String(Math.floor(x)).padStart(2, '0');
export const horloge = () => {
  majTemps();
  B.horloge();
};
const lettreJeu = () => REEL.actif && J.taches?.some((x) => x[2].startsWith('house/messages')); // le tableau de bord du jeu l'annonce
export function tiroir() {
  B.peint();
  majFiche();
  gauche();
  if (!document.body.classList.contains('menu')) return;
  const n = J.heure >= 20 || J.heure < 6.5 ? '_night' : '',
    d = dehors(),
    on = (x) => page?.nom === x,
    av = $('#menu'),
    sc = av.scrollTop,
    foc = av.contains(document.activeElement) && document.activeElement.dataset.cle,
    non = M.MP.filter((m) => !m.lu).length,
    ici = (f) => () => {
      if (etroit()) plie(false);
      f();
    };
  const zone =
    d &&
    vif(
      div(
        'padded-small cell rw-12 town-overview' + (on('dehors') || on('ruine') ? ' selected' : ''),
        div('', img('x_small_view'), J.lieu === 'ruine' ? 'Exploration du bâtiment' : 'Ma zone'),
      ),
      ici(() => (J.lieu === 'ruine' ? (ferme(), plie(false)) : ouvre('dehors'))),
    );
  if (zone) zone.dataset.cle = 'zone';
  // Vraie partie : le menu est celui du jeu, posé juste dessous (extension/bandeau.js). Ici, seulement ce que le
  // portail ajoute, et qui le dit
  if (REEL.extension) {
    const L = (cle, t, f) => {
      const e = lien(t, f);
      e.dataset.cle = cle;
      return e;
    };
    av.replaceChildren(
      ...[
        el('b', 'marque', 'Portail 3D'),
        zone && div('town-menu row', zone),
        REEL.sortRuine
          ? petit('Vous explorez un bâtiment : tout se joue avec les boutons du jeu.')
          : !d && !B.vraiMenu
            ? petit(
                'Le jeu n’affiche pas le menu de la ville sur cette page. Son bouton « Retour », dans le bandeau, y ramène.',
              )
            : null,
        div(
          'bas-menu',
          REEL.sortRuine
            ? null
            : [
                L(
                  'ciel',
                  'Carte vue du ciel',
                  ici(() => S.ciel()),
                ),
                L(
                  'affichage',
                  'Affichage',
                  ici(() => ouvre('affichage')),
                ),
              ],
          L(
            'pied',
            'Pied de page du jeu',
            ici(() => B.bascule()),
          ),
          etroit() ? L('classique', 'Affichage classique', () => auPont({ quoi: 'ferme' })) : null,
        ),
      ].filter(Boolean),
    );
    gauche();
    if (foc) av.querySelector(`[data-cle="${CSS.escape(foc)}"]`)?.focus({ preventScroll: true });
    return;
  }
  const vue = vif(
    div(
      'padded-small cell rw-12 town-overview' + (on('apercu') ? ' selected' : ''),
      div('', img('x_small_view'), 'Vue d’ensemble de la ville'),
    ),
    ici(() => ouvre('apercu')),
  );
  vue.dataset.cle = 'vue';
  const cases = MENU.map(([k, i, t]) => {
    const f = div('');
    f.style.background = `url("${G[`menu_${i}${n}`]}") center / cover`;
    const x = vif(
      div(
        'cell padded-small rw-6' + (on(k) ? ' selected' : ''),
        f,
        div(
          '',
          k === 'maison' ? [S.imgNiv(moi().niveau), ' '] : null,
          el('span', '', t),
          k === 'maison' && (non || lettreJeu())
            ? [' ', img('y_anim_icon_mail', non ? `${non} messages non lus` : 'Message non lu')]
            : null,
        ),
      ),
      ici(() => ouvre(k)),
    );
    x.dataset.cle = 'm' + k;
    S.lie?.(x, k);
    return x;
  });
  const ev = div(
    'cell rw-12 town-addons',
    EVOS.map(([k, i, t, long, ok]) => {
      if (!ok()) return div('town-addon town-addon-empty', div(''));
      const f = div('');
      f.style.backgroundImage = `url("${G['evo_' + i] || Y['evo_' + i]}")`;
      const b = bulle(
        vif(
          div('town-addon' + (on(k) ? ' selected' : ''), f, el('span', '', t)),
          ici(() => ouvre(k)),
        ),
        () => [long],
        'normal',
      );
      b.dataset.cle = 'e' + k;
      S.lie?.(b, k);
      return b;
    }),
  );
  const faits = CH.filter((k) => fini(k)),
    bat = div(
      'town-buildings',
      liste(
        '',
        faits.map((k) => {
          const df = M.defCh(k),
            b = bulle(
              vif(
                ajout(el('li', 'cell padded-small rw-12'), [
                  div(
                    'flex top gap',
                    Object.assign(img('c_' + k.i), { className: 'symbol' }),
                    div('flex column data', el('span', '', k.n), df ? el('em', '', `+ ${df} en défense`) : null),
                    k.v && k.niv ? div('symbol', el('em', '', `Niveau ${k.niv}`)) : null,
                  ),
                ]),
                ici(() => ouvreCh(k)),
              ),
              () => [el('h2', '', k.n), k.q],
            );
          b.dataset.cle = 'c' + k.no;
          S.lie?.(b, k);
          return b;
        }),
      ),
    );
  av.replaceChildren(
    ...[
      div('town-menu row', d ? zone : vue),
      d ? null : div('row town-menu', cases),
      d ? null : div('row', ev),
      d
        ? div(
            'm-carte',
            J.lieu === 'dehors' && !REEL.actif ? rose() : null,
            carteG({ clic: (c) => ouvre('case', c) }),
            petit(
              J.x || J.y
                ? `Ville à ${M.km(J.x, J.y)} km. ${REEL.actif ? 'Pour marcher : les flèches de la carte du jeu, dans « Ma zone ».' : 'Un pas coûte 1 PA.'}`
                : 'Vous êtes aux portes de la ville.',
            ),
          )
        : null,
      d ? null : bat,
      div(
        'bas-menu',
        lien(
          'Carte vue du ciel',
          ici(() => S.ciel()),
        ),
        lien(
          'Affichage',
          ici(() => ouvre('affichage')),
        ),
      ),
    ].filter(Boolean),
  );
  av.scrollTop = sc;
  gauche();
  if (foc) av.querySelector(`[data-cle="${CSS.escape(foc)}"]`)?.focus({ preventScroll: true });
}
/* ---------- Démo seulement : changer l'heure et le jour. Dans une vraie partie, c'est le jeu qui les donne ---------- */
let majTemps = () => {};
if (!REEL.actif) {
  const h = Object.assign(el('input'), { type: 'range', min: 0, max: 24, step: 0.25 }),
    titre = el('b'),
    jour = el('b'),
    D = el('details', 'cadre'),
    sens = (t, n, nom) =>
      Object.assign(el('button', 'bouton inline small', t), {
        ariaLabel: nom,
        onclick: () => {
          J.jour = M.borne(J.jour + n, 1, 99);
          tiroir();
          if (!$('#corps textarea')) encore();
        },
      }),
    moins = sens('−', -1, 'Jour précédent'),
    plus = sens('+', 1, 'Jour suivant');
  D.id = 'temps';
  D.open = innerWidth > 900 && innerHeight > 600;
  h.setAttribute('aria-label', 'Heure de la ville');
  jour.setAttribute('aria-live', 'polite');
  let veut = null;
  h.oninput = () => {
    if (veut == null)
      requestAnimationFrame(() => {
        const v = veut;
        veut = null;
        S.heure(v);
      });
    veut = +h.value;
  };
  D.append(
    ajout(el('summary'), ['Démo : ', titre]),
    div('temps-h', el('span', '', '0 h'), h, el('span', '', '24 h')),
    div('temps-j', moins, jour, plus),
  );
  $('#mention').after(D);
  majTemps = () => {
    const t = `${deux0(J.heure)}:${deux0((J.heure % 1) * 60)}`,
      s = `jour ${J.jour}, ${t}`;
    if (titre.textContent === s) return;
    titre.textContent = s;
    jour.textContent = `Jour ${J.jour}`;
    moins.disabled = J.jour <= 1;
    if (veut == null) h.value = J.heure;
    h.setAttribute('aria-valuetext', t);
  };
}
// Un simple lien vers les tickets du projet, dans un nouvel onglet : rien n'est joint ni envoyé, le joueur écrit
// lui-même
function lienBug(c = '') {
  return Object.assign(
    ajout(el('a', 'lien bug ' + c, 'Signaler un bug'), [el('small', '', ' au projet Portail 3D, pas à MyHordes')]),
    {
      href: 'https://github.com/flojul/myhordes-portail-3d/issues/new?template=bug.yml',
      target: '_blank',
      rel: 'noopener noreferrer',
      title:
        'Le ticket va au projet Portail 3D, pas à l’équipe de MyHordes. Il s’ouvre sur GitHub, dans un nouvel onglet (compte GitHub nécessaire).',
    },
  );
}
{
  const m = $('#mention'),
    k = lien('', () => ouvre('portail'), 'pancarte');
  k.append(
    Object.assign(el('img'), { src: tourGuet, alt: '' }),
    ajout(el('span'), [
      el('b', '', 'Portail 3D'),
      el('small', '', 'script non officiel'),
      el('small', 'numero', 'version ' + __VERSION__),
    ]),
  );
  k.title = 'Ce que fait ce script, ce qu’il ne fait jamais, et à vos risques';
  if (m)
    ajout(m, [
      k,
      ajout(el('span', 'liens'), [
        lien('Affichage classique', () =>
          REEL.extension
            ? auPont({ quoi: 'ferme' })
            : dit('Dans le vrai portail : la page d’origine du jeu s’affiche en entier.'),
        ),
        lienBug(),
      ]),
    ]);
}
/* ---------- Un objet du sac : ses actions, comme le petit menu d'origine ---------- */
function objet(k, e) {
  const o = $('#objet'),
    d = O[id(k)] || {},
    dansSac = M.combien(J.sac, k) > 0,
    L = dansSac ? J.sac : J.coffre,
    r = e.currentTarget.getBoundingClientRect(),
    fin = () => {
      o.classList.remove('la');
    };
  const A = M.actionsObjet(k).map((a) =>
    bouton(
      a.n,
      () => {
        fin();
        fait(a.f(L));
        S.change?.();
      },
      { conf: a.c },
    ),
  );
  const ps = page?.nom,
    vers = (n, f) =>
      bouton(n, () => {
        fin();
        f();
      });
  if (dansSac && !dehors())
    A.push(
      vers('Déposer en banque', () => {
        M.retire(J.sac, k);
        M.ajoute(banque, k);
        note('banque', `Vous avez donné à la ville : ${d.n}.`);
        S.banque();
        fait(`${d.n} : déposé en banque.`);
      }),
      vers('Mettre au coffre', () => {
        if (M.compte(J.coffre) >= J.coffreMax) return refus('Votre coffre est plein.');
        M.retire(J.sac, k);
        M.ajoute(J.coffre, k);
        fait();
      }),
    );
  if (!dansSac)
    A.push(
      vers('Prendre dans le sac', () => {
        const x = M.peutPrendre(k);
        if (x) return refus(x);
        M.retire(J.coffre, k);
        M.ajoute(J.sac, k);
        fait();
      }),
    );
  if (dansSac && J.lieu === 'dehors')
    A.push(
      vers('Poser au sol', () => {
        M.retire(J.sac, k);
        M.ajoute(M.ici().sol, k);
        fait();
        S.sol?.();
      }),
    );
  void ps;
  o.replaceChildren(
    div(
      'cadre',
      tete(d.n || k, 'o_' + d.i, Object.assign(el('button', 'x', '×'), { ariaLabel: 'Fermer' })),
      petit(
        `${M.CATS.find((c) => c[0] === d.c)?.[1] || 'Objet'}${d.l ? ', encombrant' : ''}${d.d ? `, décoration ${d.d}` : ''}`,
      ),
      actions(...A),
    ),
  );
  o.querySelector('.x').onclick = fin;
  o.classList.add('la');
  const w = 260;
  o.style.left = Math.min(innerWidth - w - 10, Math.max(8, r.left)) + 'px';
  o.style.top = Math.min(innerHeight - o.offsetHeight - 10, r.bottom + 6) + 'px';
  o.querySelector('.boutons .bouton')?.focus({ preventScroll: true });
}
addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#objet, .inventory, #bandeau .rucksack')) $('#objet').classList.remove('la');
});

/* ---------- Vue d'ensemble ---------- */
P.apercu = () => {
  const D = M.defense(),
    V = citoyens.filter((c) => c.vivant),
    out = V.filter((c) => c.dehors),
    [a, b] = T.attaque,
    sait = J.estime || T.estimations,
    def = () => img('g_small_def'),
    li = (...n) => ajout(el('li', ''), n);
  const avis = !sait
    ? 'Il n’est pas possible d’évaluer avec précision notre situation face à l’attaque de ce soir.'
    : D.total < a
      ? 'Nous n’avons pas les défenses requises pour encaisser l’attaque de ce soir !'
      : D.total < b
        ? 'Nos défenses ont des chances de contenir une partie de l’attaque de ce soir.'
        : 'Nos défenses sont suffisantes pour l’attaque de ce soir.';
  const veille = sait && D.total < b && fini('Chemin de ronde') && !moi().veille,
    taches = [
      !J.bu && ['Boire (ou mourir ce soir)', false, 'maison'],
      ['Jeter un œil au forum de votre ville', !M.FORUM.some((x) => M.nonLus(x)), 'forum'],
      T.eau > 0 && ['Prendre mon eau au puits (optionnel)', J.pris > 0, 'puits'],
      M.MP.some((m) => !m.lu) && ['Lire mon courrier', false, 'maison'],
      fini('Tour de guet') && ['Participer à l’estimation de l’attaque', J.estime, 'tour'],
      ['Voter pour un projet du jour', J.voteEvo != null, 'evolutions'],
      ['Améliorer ma maison', J.ameliore, 'maison'],
      ['Travailler aux chantiers, à l’atelier ou sortir (au choix)', J.pa < J.paMax, 'chantiers'],
    ].filter(Boolean),
    LIEU = { well: 'puits', watchtower: 'tour', upgrades: 'evolutions', constructions: 'chantiers' };
  if (REEL.actif && J.taches)
    taches.splice(
      0,
      taches.length,
      ...J.taches.map(([t, f, l]) => [
        t.replace(/[,.]\s*$/, ''),
        f,
        LIEU[l] ||
          (/^house/.test(l) ? 'maison' : /vote/.test(l) ? 'roles' : l === '' && /forum/i.test(t) ? 'forum' : null),
      ]),
    );
  return {
    n: [
      div('town-header', div('', el('b', '', M.VILLE)), el('span', '', `Jour ${J.jour}`)),
      div(
        'dashboard',
        div(
          'row',
          div(
            'padded cell rw-3 rw-md-6 center',
            el('em', '', 'Nos défenses :'),
            el('br'),
            ajout(el('span', 'counter'), [String(D.total), ' ', def()]),
          ),
          div(
            'padded cell rw-4 rw-md-6 center attack-estimation',
            el('em', '', 'Attaque estimée :'),
            el('br'),
            ajout(el('span', 'counter'), sait ? [`${a} – ${b} `, img('g_small_zombie')] : ['Inconnue']),
            fini('Tour de guet') && !J.estime
              ? [el('br'), ajout(el('span', 'help'), ['[ ', lien('Participer', () => ouvre('tour')), ' ]'])]
              : null,
          ),
          div(
            'padded cell rw-5 rw-md-12 center',
            ajout(el('span', sait && D.total < b ? 'warning' : ''), [
              avis,
              veille
                ? div(
                    '',
                    lien('Vous pouvez rejoindre les veilleurs cette nuit !', () => ouvre('veille')),
                  )
                : null,
            ]),
          ),
        ),
      ),
      div(
        'row deux',
        div(
          'padded cell rw-6 rw-lg-12',
          tete('Mes tâches quotidiennes'),
          liste(
            'overview-checklist',
            taches.map(([t, f, k], i) => {
              const l = el('li', f ? 'checked' : '', t + (i < taches.length - 1 ? ',' : '.')),
                x = k ? vif(l, () => ouvre(k)) : l;
              x.dataset.cle = 't' + t;
              return x;
            }),
          ),
          tete('Notre situation'),
          liste(
            'overview-list',
            li('Portes : ', el('strong', T.porte ? 'warning' : '', T.porte ? 'ouvertes' : 'fermées')),
            li('Réserves d’eau : ', val(T.eau ?? 'inconnues'), ' ', img('o_' + O[id('water')].i)),
            li('Habitants en vie : ', val(V.length), ' ', img('g_small_human')),
            li('Citoyens dehors : ', out.length ? out.map((c, i) => [i ? ', ' : '', nomC(c)]) : val('aucun')),
            REEL.actif ? '' : li('Veilleurs cette nuit : ', val(V.filter((c) => c.veille).length)),
          ),
          div(
            'padded actions-box',
            bouton('Lire la gazette', () => ouvre('gazette')),
          ),
        ),
        div(
          'padded cell rw-6 rw-lg-12',
          tete('Le mot des héros'),
          div(
            'words-of-heroes fr',
            div('content', J.mot),
            div(
              'edit',
              Object.assign(el('span', 'disabled', 'Modifier'), {
                title: 'Seuls les héros vétérans peuvent écrire sur le tableau noir.',
              }),
            ),
          ),
        ),
      ),
      tete('Nos défenses en détail'),
      div(
        'defense-detail',
        liste(
          'overview-list',
          D.L.filter(([, n]) => n).map(([t, n]) => li(`${t} : + `, val(n), ' ', def())),
        ),
      ),
      tete('Chantiers recommandés'),
      CH.filter((k) => k.reco && !fini(k))
        .sort((x, y) => y.reco - x.reco)
        .slice(0, 4)
        .map((k) =>
          rang(
            'c_' + k.i,
            lien(k.n, () => ouvre('chantier', k)),
            val(`${k.fait} / ${k.pa} PA`),
          ),
        ),
      REEL.actif ? null : registre('Registre', null, 8),
    ],
  };
};
/* ---------- Ma Maison ---------- */
// Travaux personnels : coûts et textes du jeu [clé, icône, nom, texte, [PA, objets] par niveau]
const TRAVAUX = [
  [
    'alarme',
    'alarm',
    'Alarme rudimentaire',
    'C’est un système un peu simpliste de ferrailles fixées par un fil, mais ça marchera bien pour rameuter tout le monde si quelqu’un entre chez vous…',
    [[4, ['metal']]],
  ],
  [
    'labo',
    'lab',
    'Cave-laboratoire',
    'Un minuscule trou creusé au milieu de votre « salon », qui sent fort le camphre et la mort. Mais vous pouvez y mener vos expériences pharmaceutiques tranquillement… (Chaque niveau augmente de 25 % les chances d’obtenir une puissante drogue.)',
    [
      [6, ['machine_1']],
      [4, ['electro']],
      [4, ['tube']],
      [6, ['engine']],
    ],
  ],
  [
    'cloture',
    'fence',
    'Clôture',
    'Quand les murs ne suffisent plus, une vraie clôture n’est jamais un luxe. Une défense de bonne qualité.',
    [[3, ['chain', 'metal_beam']]],
  ],
  [
    'sieste',
    'hrest',
    'Coin sieste',
    'Il s’agit juste d’un trou dans le sol couvert par quelques cartons. Mais c’est bien utile pour se faire une petite sieste quand l’envie s’en fait sentir. (Chaque niveau augmente de 33 % les chances de bien dormir.)',
    [
      [6, []],
      [3, ['wood2']],
      [4, ['bed']],
    ],
  ],
  [
    'cuisine',
    'hkitchen',
    'Cuisine',
    'La cuisine est un coin aménagé de manière très sommaire pour y préparer des rations de meilleure qualité. (Chaque niveau augmente de 33 % les chances d’obtenir un bon plat.)',
    [
      [6, []],
      [3, ['small_knife']],
      [4, ['machine_2']],
      [4, ['machine_3']],
    ],
  ],
  [
    'rideau',
    'curtain',
    'Gros rideau',
    'Un vieux morceau de toile de jute taché, qui permet de cacher vos possessions aux yeux de vos voisins.',
    [[4, []]],
  ],
  [
    'rangements',
    'chest',
    'Rangements',
    'Ajoute un emplacement dans votre coffre personnel.',
    [2, 2, 2, 3, 4, 6, 6, 6, 6, 6, 6, 6, 6].map((n) => [n, []]),
  ],
  [
    'renforts',
    'defense',
    'Renforts',
    'Un peu de bricolage avec les moyens du bord et on augmente sa durée de vie… un peu.',
    [3, 3, 3, 3, 6, 6, 6, 6, 6, 6].map((n, i) => [n, i > 5 ? ['fence', 'metal'] : i ? ['fence'] : []]),
  ],
  [
    'verrou',
    'hlock',
    'Verrou',
    'Ce système rudimentaire mais efficace empêchera quiconque de vous voler un objet.',
    [[6, ['chain']]],
  ],
];
const RES_NIV = [
  [],
  [],
  [['wood2', 1]],
  [
    ['wood2', 2],
    ['metal', 1],
  ],
  [
    ['wood_beam', 1],
    ['metal', 2],
  ],
  [
    ['wood_beam', 2],
    ['metal_beam', 1],
  ],
  [
    ['concrete', 1],
    ['metal_beam', 1],
  ],
  [
    ['concrete', 2],
    ['metal_beam', 2],
  ],
  [
    ['wood_beam', 3],
    ['metal_beam', 3],
  ],
];
// Actions données par les chantiers : [nom, chantier, PA, effet, icône du jeu]
const ACTM = [
  ['Se doucher', 'Douches', 0, () => 'Vous sentez de nouveau l’humain. C’est rare, par ici.', 'shower'],
  [
    'Se soigner',
    'Infirmerie',
    5,
    () => {
      if (!J.blesse) return 'Vous n’êtes pas blessée.';
      J.blesse = false;
      return 'La blessure est recousue. Presque droit.';
    },
    'heal_wound',
  ],
  [
    'Aller au cinéma',
    'Cinéma',
    0,
    () => {
      J.terreur = false;
      return 'Toujours le même film. Vous n’avez plus peur.';
    },
    'cinema',
  ],
  [
    'Organiser les défenses',
    'Tour des Gardiens',
    2,
    () => {
      T.temp += 5;
      return 'Cinq points de défense pour cette nuit.';
    },
    'watchmen',
  ],
  [
    'Purifier une âme',
    'Hamâme',
    0,
    () => (M.retire(J.sac, 'soul_blue') ? (T.ame++, 'L’âme s’élève.') : 'Il vous faut une âme.'),
    'ashaman',
  ],
  ['Prendre un bain', 'Bassin', 0, () => 'L’eau est trouble, mais elle est tiède.', 'pool'],
  [
    'Trouver de l’eau',
    'Espace nature des Ermites',
    3,
    () => {
      M.ajoute(J.coffre, 'water');
      return 'Une ration d’eau.';
    },
    'survarea',
  ],
  [
    'Se recueillir',
    'Sanctuaire',
    2,
    () => {
      J.terreur = false;
      return 'Le silence fait du bien.';
    },
    'home_contemplate',
  ],
  [
    'Cuisiner',
    null,
    0,
    () =>
      M.retire(J.coffre, 'vegetable') || M.retire(J.coffre, 'can_open')
        ? (M.ajoute(J.coffre, 'dish'), 'C’est chaud. On n’en demandait pas plus.')
        : 'Il vous faut un aliment dans le coffre.',
    'akitchen',
  ],
  [
    'Ranger mon habitat',
    null,
    0,
    () => {
      J.range = true;
      return 'Voilà. On voit presque le sol.';
    },
    'sort',
  ],
];
const speciale = ([t, k, pa, f, ic]) => {
  const li = acte(
    'y_' + ic,
    t,
    '',
    () => {
      if (pa && !paye(pa)) return;
      fait(f());
    },
    { pa, non: t === 'Ranger mon habitat' && J.range && 'Déjà fait aujourd’hui' },
  );
  li.className = 'heroic_action';
  const s = li.querySelector('span'),
    b = el('b', '', t);
  s.replaceChild(b, s.firstChild);
  if (k) bulle(li, () => ['Grâce au chantier : ', fort(k)]);
  return li;
};
const POUVOIRS = [
  [
    'retour',
    'Retour du Héros',
    'Si vous êtes à 9 km ou moins de la ville, vous retournerez immédiatement en ville !',
    () => refus('Vous êtes déjà en ville.'),
  ],
  [
    'trouvaille',
    'Trouvaille',
    'Comme par miracle, vous mettez la main sur un objet utile.',
    () => {
      M.ajoute(J.coffre, 'chest_tools');
      return 'Une caisse de matériel. Où l’aviez-vous cachée ?';
    },
  ],
  [
    'uppercut',
    'Uppercut sauvage',
    'Permet de tuer 2 zombies d’un seul coup !',
    () => refus('Il n’y a aucun zombie ici.'),
  ],
  [
    'souffle',
    'Second souffle',
    'Vous rend tous vos points d’action.',
    () => {
      J.pa = J.paMax;
      return 'Vous retrouvez tous vos PA.';
    },
  ],
  [
    'mort',
    'Vaincre la mort',
    'Vous protège de la déshydratation et de l’infection lors de la prochaine attaque.',
    () => 'La mort attendra demain.',
  ],
];
const def = (c, d = {}) => {
  const m = c === moi(),
    L = [
      ['Habitation', DEF[c.niveau]],
      ['Travaux', m ? J.am.renforts + J.am.cloture : 0],
      ['Objets de défense', (m ? J.coffre : c.coffre).reduce((s, [k, q]) => s + (O[id(k)]?.c === 'Armor' ? q : 0), 0)],
      ['Bonus Gardien', c.metier === 'guardian' ? 1 : 0],
      ['Bonus héros', c.metier !== 'basic' ? 2 : 0],
    ];
  void d;
  return { L, n: L.reduce((s, x) => s + x[1], 0) };
};
const points = (n) => `+${n} point${n > 1 ? 's' : ''}`,
  aideDef = (c) =>
    btnAide(
      def(c)
        .L.filter(([t, n]) => n || t !== 'Bonus Gardien')
        .map(([t, n]) => [`${t} : `, fort(points(n)), br()]),
      el('hr'),
      'Total : ',
      fort(points(def(c).n)),
      el('p', 'small', 'Les objets de défense (plaques de tôle, etc.) sont à poser dans le Coffre.'),
    );
let heroV = false;
P.maison = (a = {}) => {
  const o = a.o || 'coffre',
    c = moi(),
    va = (k) => ouvre('maison', { ...a, o: k, mp: null, neuf: false }, true),
    nuit = J.heure >= 20 || J.heure < 6.5,
    deco = J.coffre.reduce((s, [k, q]) => s + (O[id(k)]?.d || 0) * q, 0),
    nl = M.MP.filter((m) => !m.lu).length,
    n = [];
  const T1 = onglets(
      [
        ['coffre', 'Coffre et Actions'],
        ['messages', 'Messages', 0, (nl > 0 || lettreJeu()) && 'y_anim_icon_mail'],
        J.plaintes && ['plaintes', 'Plaintes', 0, 'g_scout_lv0'],
        ['travaux', 'Travaux', 0, 'g_small_home_up'],
        ['amenagements', 'Aménagements'],
      ],
      o,
      va,
    ),
    lv = el('li', 'tab niveau');
  lv.append(S.imgNiv(c.niveau));
  bulle(lv, () => [NIVEAUX[c.niveau]], 'normal');
  T1.prepend(lv);
  n.push(div('row', div('cell rw-12 town-banner town-banner-home' + (nuit ? ' night' : ''))), T1);
  if (o === 'coffre') {
    const ann = champ('Votre message personnel', c.annonce, 64),
      passe = (de, vers, max) => (k) => {
        if (vers === J.sac) {
          const x = M.peutPrendre(k);
          if (x) return refus(x);
        } else if (M.compte(vers) >= max) return refus('Votre coffre est plein.');
        M.retire(de, k);
        M.ajoute(vers, k);
        fait();
      };
    n.push(
      ident(
        div(
          'dashboard',
          div(
            'row',
            div(
              'padded cell rw-2 rw-lg-6 center',
              el('em', '', 'Décoration'),
              br(),
              ajout(el('span', 'counter'), [
                String(REEL.actif ? (J.chezMoi?.[0] ?? '?') : deco),
                ' ',
                img('g_small_deco'),
              ]),
            ),
            div(
              'padded cell rw-4 rw-lg-6 center def-estimation',
              el('em', '', 'Défenses'),
              br(),
              ajout(el('span', 'counter'), [
                String(REEL.actif ? (J.chezMoi?.[1] ?? '?') : def(c).n),
                ' ',
                img('g_small_def'),
              ]),
              ' ',
              REEL.actif ? null : aideDef(c),
            ),
            div(
              'padded cell rw-6 rw-lg-12 left medium',
              ann,
              bulle(
                bouton(
                  'Inscrire mon annonce',
                  () => {
                    c.annonce = ann.value.trim();
                    fait('Votre annonce est à jour.');
                  },
                  { c: 'mini' },
                ),
                () => [
                  'Cette annonce est ',
                  fort('visible pour tout le monde dans la page des Citoyens'),
                  ', en face de votre nom. Utilisez-la pour parler un peu de vous, de votre humeur, laisser un mot à tout le monde…',
                ],
              ),
              ' ',
              lien(
                'Effacer',
                () => {
                  c.annonce = '';
                  fait();
                },
                'small',
              ),
            ),
          ),
        ),
        'dashboard-overview',
      ),
      aide(
        'La colonne de gauche présente les ',
        ['actions permises par vos objets'],
        '. Celle de droite montre le ',
        ['contenu de votre sac à dos'],
        ' et ',
        ['de votre coffre de maison'],
        '.',
      ),
    );
    const obj = [...J.sac, ...J.coffre]
      .flatMap(([k]) =>
        M.actionsObjet(k)
          .filter((x) => /Boire|Manger|Lire|Ouvrir|Soigner|Installer|Remplir/.test(x.n))
          .map((x) =>
            acte(
              'o_' + O[id(k)].i,
              x.n,
              nomO(k),
              () => {
                fait(x.f(M.combien(J.sac, k) ? J.sac : J.coffre));
                S.change?.();
              },
              { conf: x.c },
            ),
          ),
      )
      .filter((b, i, L) => L.findIndex((q) => q.dataset.cle === b.dataset.cle) === i);
    J.pouvoirs ||= {};
    const hero = [
        bouton(
          'Actions héroïques',
          () => {
            heroV = !heroV;
            encore();
          },
          { i: 'y_ahero', c: 'mb-1' },
        ),
      ],
      fermeH = vif(div('button', 'Fermer'), () => {
        heroV = false;
        encore();
      });
    if (heroV)
      hero.push(
        liste(
          'heroic_actions',
          ajout(el('li', 'heroic_action help'), [
            img('y_ahero'),
            ajout(el('span'), [
              'Vous pouvez effectuer ',
              fort('une action héroïque par jour'),
              ' et chacune de ces actions ',
              fort('1 seule fois'),
              ' par partie :',
            ]),
          ]),
          POUVOIRS.map(([k, t, d, f]) => {
            const fini1 = J.pouvoirs[k],
              jour1 = Object.values(J.pouvoirs).includes(J.jour),
              li = ajout(el('li', 'heroic_action' + (fini1 ? ' already' : '')), [
                img(fini1 ? 'y_tickOn' : 'y_tickOff'),
                ajout(el('span', 'label'), [el('b', '', t)]),
                ' ',
                el('em', 'em', d),
              ]);
            li.dataset.cle = 'h' + k;
            if (fini1) bulle(li, () => ['Action déjà utilisée au cours de cette partie.'], 'normal');
            if (fini1 || jour1) li.setAttribute('disabled', '');
            else
              vif(li, () =>
                confirme(`Utiliser « ${t} » ? Cette action ne sert qu’une fois par partie.`, () => {
                  const r = f();
                  if (!r) return;
                  J.pouvoirs[k] = J.jour;
                  fait(r);
                }),
              );
            return li;
          }),
          ajout(el('li'), [fermeH]),
        ),
      );
    n.push(
      div(
        'row maison-cols',
        div(
          'padded cell rw-6 rw-md-12 citizen-home actions-box',
          tete('Mes actions spéciales'),
          liste(
            'prefix-home prefixed special_actions',
            ACTM.filter(([t, k]) => (k ? fini(k) : t !== 'Cuisiner' || J.am.cuisine)).map(speciale),
          ),
          ajout(el('h5', 'tete'), [
            'Mes Actions ',
            btnAide(
              'Certains objets que vous possédez sont ',
              fort('utilisables'),
              '. Cliquez alors simplement sur un lien ci-dessous pour vous en servir. D’autres objets, comme les armes par exemple, ne peuvent être utilisés que ',
              fort('hors de la ville'),
              '.',
            ),
          ]),
          obj.length ? liste('actions', obj) : null,
          hero,
          bouton(
            'Voir mes compétences actives',
            () => dit('Dans le vrai portail : la page « Votre âme » du jeu s’ouvre.'),
            { i: 'y_small_score', c: 'mt-1' },
          ),
        ),
        div(
          'padded cell rw-6 rw-md-12',
          inventaire(J.sac, passe(J.sac, J.coffre, J.coffreMax), { max: J.sacMax, titre: 's', nom: 'Sac à dos' }),
          bouton(
            'Vider mon sac à dos dans le coffre',
            () => {
              for (const [k, q] of [...J.sac])
                for (let i = 0; i < q && M.compte(J.coffre) < J.coffreMax; i++) {
                  M.retire(J.sac, k);
                  M.ajoute(J.coffre, k);
                }
              if (M.compte(J.sac)) refus('Votre coffre est plein.');
              fait();
            },
            { i: 'x_item_bag', non: !M.compte(J.sac) && 'Votre sac est vide' },
          ),
          inventaire(J.coffre, passe(J.coffre, J.sac), { max: J.coffreMax, titre: 'c', nom: 'Coffre' }),
        ),
      ),
      registre('Mon registre', 'maison', 6),
    );
  }
  if (REEL.actif && o !== 'coffre') return (n.push(avisNonLu('house/dash')), { n });
  if (o === 'messages') n.push(...messages(a));
  if (o === 'plaintes')
    n.push(
      partie(
        'Plaintes',
        'g_banished',
        p(
          `${J.plaintes} plainte${J.plaintes > 1 ? 's' : ''} contre vous. Huit plaintes suffisent pour un bannissement.`,
        ),
      ),
    );
  if (o === 'travaux') {
    const k = c.niveau + 1,
      R = RES_NIV[k] || [],
      a1 = (q) => M.combien(J.coffre, q) + M.combien(J.sac, q) + M.combien(banque, q),
      prend = (L) => L.forEach((q) => M.retire(J.coffre, q) || M.retire(J.sac, q) || M.retire(banque, q)),
      objN = (q, m) => {
        const s = ajout(el('span', 'entity'), [img('o_' + O[id(q)].i, nomO(q)), ` x ${m} `]);
        return bulle(s, () => [el('b', '', nomO(q))], 'normal');
      };
    if (k < 9)
      n.push(
        tete('Améliorer ma maison'),
        aide(
          'En améliorant votre maison, vous augmentez la défense qu’elle vous procurera pendant l’attaque de minuit !',
          c.niveau < 1
            ? [br(), br(), 'Le premier niveau d’amélioration vous donne aussi accès aux travaux personnels.']
            : '',
        ),
        div(
          'row',
          div(
            'padded cell rw-5 rw-md-12',
            (() => {
              const b = bouton(
                '',
                () => {
                  if (!paye(PA_NIV[k])) return;
                  prend(R.flatMap(([q, m]) => Array(m).fill(q)));
                  J.ameliore = true;
                  note('maison', `Vous avez amélioré votre maison : ${NIVEAUX[k]}.`);
                  S.niveau(c, k);
                  fait(['Félicitations ! Vous avez amélioré votre habitation en ', fort(NIVEAUX[k]), '.']);
                },
                {
                  i: 'y_icohome',
                  cle: 'niv',
                  non: J.ameliore
                    ? 'Une seule amélioration par jour'
                    : R.some(([q, m]) => a1(q) < m)
                      ? 'Ressources manquantes'
                      : J.pa < PA_NIV[k]
                        ? 'Pas assez de PA'
                        : '',
                },
              );
              ajout(b.querySelector('span'), [
                'Construire : ',
                el('b', '', NIVEAUX[k]),
                ' (',
                div('ap', String(PA_NIV[k])),
                ')',
              ]);
              return b;
            })(),
          ),
          div(
            'padded cell rw-7 rw-md-12',
            div(
              'note',
              R.length
                ? ['Cette amélioration nécessite les ressources suivantes :', br(), R.map(([q, m]) => objN(q, m))]
                : 'Ne nécessite pas de matériel pour être construit(e).',
            ),
          ),
        ),
      );
    if (c.niveau > 0)
      n.push(
        tete('Travaux'),
        aide(
          'Voici la liste des travaux que vous pouvez effectuer chez vous. Chaque amélioration apporte des avantages spécifiques, mais attention, tout a un coût !',
        ),
        div(
          'row-table travaux',
          div('row header', div('padded cell rw-8', 'Nom'), div('padded cell rw-4', 'Coût')),
          TRAVAUX.map(([q, ic, t, d, N]) => {
            const v = J.am[q],
              s = N[v],
              manque = s && s[1].some((x) => a1(x) < 1);
            return div(
              'row' + (v ? ' highlight' : ''),
              div(
                'padded cell rw-8',
                img('y_' + ic),
                ' ',
                el('b', '', `${t}${v > 1 || (v && s) ? ` ${v}` : ''}`),
                div('justify', el('span', 'small', d)),
              ),
              div(
                'padded cell rw-4',
                s
                  ? div(
                      'center',
                      el('span', 'small', 'Nécessite :'),
                      br(),
                      div('ap', String(s[0])),
                      s[1].length ? el('b', 'small', ' + ') : null,
                      s[1].map((x) => objN(x, 1)),
                      bouton(
                        v ? `Améliorer au niv. ${v + 1}` : 'Installer',
                        () => {
                          if (!paye(s[0])) return;
                          prend(s[1]);
                          J.am[q]++;
                          if (q === 'rangements') J.coffreMax++;
                          note('maison', `Vous avez amélioré : ${t}.`);
                          fait([fort(t), v ? ` passe au niveau ${v + 1}.` : ' : installation terminée.']);
                        },
                        {
                          cle: 'am' + q,
                          c: 'mini',
                          non: manque ? 'Ressources manquantes' : J.pa < s[0] ? 'Pas assez de PA' : '',
                        },
                      ),
                    )
                  : div('center small', 'Aucune amélioration possible'),
              ),
            );
          }),
        ),
      );
  }
  if (o === 'amenagements') {
    const H = (i, t) => div('padded cell rw-4 ellipsis row-header', i, ' ', t),
      Q = (...x) => div('padded cell rw-8 ellipsis row-detail', x),
      f = TRAVAUX.filter(([q]) => J.am[q]),
      D = J.coffre.filter(([k]) => O[id(k)]?.d);
    n.push(
      aide(
        'Le mobilier vous apporte des avantages divers et variés. Il doit simplement être présent dans votre ',
        ['Coffre'],
        ' pour fonctionner.',
      ),
      div(
        'row-flex wrap town-summary',
        H(img('y_icohome'), 'Habitation'),
        Q(
          S.imgNiv(c.niveau),
          ' ',
          fort(NIVEAUX[c.niveau]),
          ' [ ',
          DEF[c.niveau] ? [`+ ${DEF[c.niveau]} `, img('g_small_def')] : 'pas de bonus de défense',
          ' ]',
        ),
        H(img('g_small_home_up'), 'Travaux'),
        Q(f.length ? f.map(([q, , t], i) => [i ? ', ' : '', el('b', '', `${t} ${J.am[q]}`)]) : 'Aucun'),
        H(img('g_small_deco'), 'Aménagements'),
        Q(`${deco} point${deco > 1 ? 's' : ''}`),
        H(img('o_' + O[id('plate')].i), 'Défenses maison'),
        Q(`${def(c).n} `, img('g_small_def'), ' ', aideDef(c)),
      ),
      div(
        'lightbox',
        D.length
          ? liste(
              'list',
              D.map(([k]) =>
                ajout(el('li'), [
                  img('o_' + O[id(k)].i),
                  ' ',
                  el('b', '', nomO(k)),
                  ' ',
                  el('em', 'small', `(+${O[id(k)].d} points déco)`),
                ]),
              ),
              ajout(el('li', 'separator'), ['Note du comité : ', fort(`${deco} points`)]),
            )
          : 'Comment ! Vous n’avez pas encore de déco dans votre humble demeure ?',
      ),
    );
  }
  return { n };
};
P.special = (k) => ({
  n: [
    tete('Mes actions spéciales'),
    liste('prefix-home prefixed special_actions', ACTM.filter((x) => x[1] === k.n).map(speciale)),
    null,
  ],
  va: 'chantier',
  arg: k,
});
function messages(a) {
  const ong = a.neuf ? 'ecrire' : a.arch ? 'archives' : 'recus',
    n = [
      onglets(
        [
          ['recus', 'Messages reçus'],
          ['archives', 'Archives', 0, 'y_small_archive'],
          ['ecrire', 'Échanges', 0, 'y_small_mail'],
        ],
        ong,
        (k) => ouvre('maison', { o: 'messages', neuf: k === 'ecrire', arch: k === 'archives' }, true),
      ),
    ],
    c = moi();
  if (a.neuf) {
    const ti = champ('Titre', '', 64),
      t = el('textarea'),
      joints = a.joints || (a.joints = []);
    t.placeholder = 'Votre message';
    t.maxLength = 2000;
    let a0 = a.pour || citoyens.filter((q) => q.vivant && q !== c).sort((x, y) => x.nom.localeCompare(y.nom))[0]?.nom;
    const garde = () => {
      a.ti = ti.value;
      a.tx = t.value;
      a.pour = a0;
    };
    ti.value = a.ti || '';
    t.value = a.tx || '';
    n.push(
      tete('Nouveau message'),
      div(
        'row',
        div('cell padded rw-2', el('span', 'small', 'Destinataire :')),
        div(
          'cell padded rw-6',
          choix(
            citoyens
              .filter((q) => q.vivant && q !== c)
              .sort((x, y) => x.nom.localeCompare(y.nom))
              .map((q) => [q.nom, q.nom]),
            a0,
            (v) => {
              a0 = v;
            },
            'Destinataire',
          ),
        ),
      ),
      ti,
      t,
      (() => {
        const s = vif(ajout(el('span', 'small link'), [img('y_small_attach'), ' Donner des objets']), () => {
          garde();
          a.donne = !a.donne;
          encore();
        });
        s.dataset.cle = 'donne';
        return s;
      })(),
    );
    if (a.donne)
      n.push(
        div(
          'row',
          div(
            'cell padded rw-6',
            aide('Cliquez sur les objets que vous voulez joindre à ce message :'),
            inventaire(
              J.coffre.map(([k, q]) => [k, q - joints.filter((x) => x === k).length]).filter((x) => x[1] > 0),
              (k) => {
                garde();
                joints.push(k);
                encore();
              },
              { titre: 'c' },
            ),
          ),
          div(
            'cell padded rw-6',
            aide('Les objets suivants seront envoyés :'),
            inventaire(
              [...new Set(joints)].map((k) => [k, joints.filter((x) => x === k).length]),
              (k) => {
                garde();
                joints.splice(joints.indexOf(k), 1);
                encore();
              },
              { titre: 'c', vide: 'Aucun objet joint…' },
            ),
          ),
        ),
      );
    n.push(
      bouton('Envoyer', () => {
        if (!t.value.trim()) return refus('Le message est vide.');
        if (!a0) return refus('Il n’y a plus personne à qui écrire.');
        joints.forEach((k) => M.retire(J.coffre, k));
        M.MP.unshift({
          de: a0,
          t: ti.value.trim() || 'Sans titre',
          lu: true,
          objets: joints.length > 0,
          m: [['Vous', M.hh(), t.value.trim() + (joints.length ? ` (${joints.map(nomO).join(', ')})` : '')]],
        });
        dit(['Votre message a été envoyé à ', fort(a0), '.']);
        ouvre('maison', { o: 'messages' }, true);
      }),
    );
    return n;
  }
  if (a.mp != null) {
    const m = M.MP[a.mp],
      t = el('textarea');
    m.lu = true;
    t.placeholder = 'Votre réponse';
    t.maxLength = 2000;
    n.push(
      div('forum-control', div('forum-header-bar', el('span', '', ''), img('y_thread'), ' ', m.t)),
      div(
        'forum-posts',
        m.m.map(([q, h, x]) => message(q, J.jour, h, x, null, {})),
      ),
      t,
      actions(
        bouton(
          'Répondre',
          () => {
            if (!t.value.trim()) return;
            m.m.push(['Vous', M.hh(), t.value.trim()]);
            t.value = '';
            fait('Votre message a été envoyé.');
          },
          { i: 'y_edit' },
        ),
        bouton(
          m.arch ? 'Remettre dans les messages reçus' : 'Archiver',
          () => {
            m.arch = !m.arch;
            ouvre('maison', { o: 'messages' }, true);
          },
          { i: 'y_small_archive' },
        ),
      ),
    );
    return n;
  }
  const L = M.MP.map((m, i) => [m, i]).filter(([m]) => !!m.arch === !!a.arch),
    ec = (t, c1, c2 = '') => div(`padded cell ${c1} ${c2}`, t);
  if (!L.length)
    n.push(
      a.arch
        ? aide('Aucun message archivé.')
        : aide(
            'Vous n’avez ',
            ['pas reçu de nouveau message privé'],
            '. Vous trouverez la liste des citoyens dans ',
            lien('l’annuaire de la ville', () => ouvre('citoyens')),
            '.',
          ),
    );
  else
    n.push(
      div(
        'row-table messages-list',
        div(
          'row header',
          ec('Titre', 'rw-6 rw-md-12'),
          ec('Auteur', 'rw-2', 'hide-sm hide-md'),
          ec('#', 'rw-1', 'hide-sm hide-md'),
          ec('Date', 'rw-3', 'hide-sm hide-md'),
        ),
        L.map(([m, i]) => {
          const b = vif(
            div(
              'row small link' + (m.lu ? '' : ' new'),
              ec(
                [m.lu ? null : [img('y_small_new', '*'), ' '], m.objets ? [img('y_small_attach'), ' '] : null, m.t],
                'rw-6 rw-md-12',
              ),
              ec(m.de, 'rw-2 rw-md-6'),
              ec(String(m.m.length), 'rw-1'),
              ec(quandF(J.jour, m.m[m.m.length - 1][1]), 'rw-3 rw-md-5'),
            ),
            () => ouvre('maison', { o: 'messages', mp: i, arch: a.arch }, true),
          );
          b.dataset.cle = 'mp' + i;
          return b;
        }),
      ),
      a.arch
        ? null
        : div(
            'small',
            lien('Marquer tout comme lu', () => {
              M.MP.forEach((m) => {
                m.lu = true;
              });
              fait();
            }),
            ' | ',
            lien('Tout archiver', () => {
              M.MP.forEach((m) => {
                m.lu = m.arch = true;
              });
              fait();
            }),
          ),
    );
  return n;
}

/* ---------- Puits, banque ---------- */
P.puits = () => ({
  n: [
    banniere('fond_well', 'Puits'),
    div(
      'duo puits',
      div(
        '',
        aide(
          'Le ',
          ['Puits'],
          ' est l’endroit où les citoyens viennent chaque jour récupérer leur ',
          ['ration d’eau'],
          '. Si la ville construit une ',
          ['Pompe'],
          ', vous pourrez obtenir plus d’eau !',
        ),
        bouton(
          J.pris ? 'Obtenir plus d’eau !' : 'Obtenir votre ration d’eau !',
          () => {
            const x = M.peutPrendre('water');
            if (x) return refus(x);
            T.eau--;
            J.pris++;
            M.ajoute(J.sac, 'water');
            note('puits', `Vous avez pris ${J.pris > 1 ? 'une ration supplémentaire' : 'une ration d’eau'}.`);
            S.eau();
            fait('Une ration d’eau de plus dans votre sac.');
          },
          {
            i: 'g_small_well',
            cle: 'eau',
            conf:
              J.pris === 1 &&
              'Vous avez déjà pris une ration aujourd’hui. En prendre une deuxième ? Tout le monde le verra dans le registre.',
            non:
              T.eau === 0
                ? 'Le puits est vide'
                : REEL.actif
                  ? J.puits && !J.puits.peut && 'Vous avez déjà pris votre ration aujourd’hui'
                  : J.pris > 1 && 'Deux rations par jour au plus',
          },
        ),
        bouton(
          'Verser de l’eau dans le puits',
          () => {
            M.retire(J.sac, 'water');
            T.eau++;
            note('puits', 'Vous avez versé une ration dans le puits.');
            S.eau();
            fait('Une ration de plus dans le puits.');
          },
          { i: 'o_' + O[id('water')].i, non: !M.combien(J.sac, 'water') && 'Pas de ration dans votre sac' },
        ),
      ),
      div(
        '',
        (() => {
          const e = div('water');
          e.style.height = Math.min(96, 8 + (T.eau ?? 80) * 0.5) + '%';
          return div(
            'well',
            div('back'),
            e,
            div('mask'),
            div('overlay', T.eau == null ? 'Réserve inconnue' : `${T.eau} rations d’eau restantes`),
          );
        })(),
      ),
    ),
    registre('Puits', 'puits'),
    null,
  ],
});
P.banque = (a = {}) => {
  const q = champ('Rechercher un objet', a.q || '', 40, 'search');
  q.oninput = () => {
    const v = q.value.toLowerCase();
    let cat = null,
      n = 0;
    for (const x of document.querySelectorAll('#corps .bank > li')) {
      if (x.classList.contains('category')) {
        if (cat) cat.hidden = !n;
        cat = x;
        n = 0;
      } else {
        x.hidden = !x.title.toLowerCase().includes(v);
        if (!x.hidden) n++;
      }
    }
    if (cat) cat.hidden = !n;
  };
  const prend = (k) => {
      const x = M.peutPrendre(k);
      if (x) return refus(x);
      M.retire(banque, k);
      M.ajoute(J.sac, k);
      note('banque', `Vous avez pris ${nomO(k)}.`);
      S.banque();
      fait(`${nomO(k)} : dans votre sac.`);
    },
    pose = (k) => {
      M.retire(J.sac, k);
      M.ajoute(banque, k);
      note('banque', `Vous avez donné à la ville : ${nomO(k)}.`);
      S.banque();
    };
  const C = M.CATS.map(([c, t]) => [
      c,
      t,
      banque.filter(([k]) => O[id(k)]?.c === c).sort((x, y) => y[1] - x[1]),
    ]).filter((x) => x[2].length),
    D = M.defense();
  return {
    n: [
      banniere('fond_bank', 'Banque'),
      aide(
        'Voici l’intégralité des objets qui sont actuellement stockés à la Banque. Ces objets sont le fruit des ',
        ['dons'],
        ' des citoyens. Ils serviront notamment à ',
        ['construire des bâtiments communautaires'],
        ' ou ',
        ['défendre la ville'],
        ' lors des attaques quotidiennes de la Horde.',
      ),
      rang(
        'g_small_def',
        'Défenses ville',
        val(D.total),
        ' (',
        lien('Voir le détail', () => ouvre('apercu')),
        ')',
      ),
      D.L[3] ? rang(null, 'Objets de défense', val(D.L[3][1]), ' points') : null,
      div(
        'duo banque',
        div(
          '',
          inventaire(
            J.sac,
            (k) => {
              pose(k);
              fait(`${nomO(k)} : déposé en banque.`);
            },
            { max: J.sacMax, titre: 's', nom: 'Sac à dos' },
          ),
          bouton(
            'Vider son sac dans la banque',
            () => {
              for (const [k, n] of [...J.sac]) for (let i = 0; i < n; i++) pose(k);
              fait('Votre sac est vide.');
            },
            {
              i: 'x_item_bag',
              non: !M.compte(J.sac) && 'Votre sac est vide',
              conf: 'Donner à la ville tout ce que contient votre sac ?',
            },
          ),
          q,
          parCategories(C, prend, 'b'),
        ),
        div('', discussion('Discussions sur la banque', /^banque$/i)),
      ),
      registre('Banque', 'banque'),
      null,
    ],
  };
};
/* ---------- Citoyens ---------- */
// L'image de profil du joueur. Dans la démo : des images inventées ; certains joueurs n'en ont pas mis.
export const avatar = (c) => (AV.length && hache('av' + c.nom) % 9 ? AV[(c.id * 7 + 3) % AV.length] : null);
const lieuC = (c) => (c.dehors ? (c.dehors[0] || c.dehors[1] ? `[${c.dehors.join(',')}]` : '[0,0]') : '--'),
  ROLE_I = { shaman: 'role_shaman', guide: 'role_guide', cata: 'role_cata' };
P.citoyens = (a = {}) => {
  const L = [...citoyens].sort((x, y) => (y.vivant ? 1 : 0) - (x.vivant ? 1 : 0) || x.nom.localeCompare(y.nom, 'fr')),
    morts = L.filter((c) => !c.vivant).length,
    V = L.length - morts,
    met = new Map();
  for (const c of L) if (c.vivant) met.set(c.metier, [...(met.get(c.metier) || []), c]);
  const nuit = J.heure >= 20 || J.heure < 6.5,
    om = a.f === 'omni';
  return {
    n: [
      div('row', div('cell rw-12 town-banner town-banner-houses' + (nuit ? ' night' : ''))),
      onglets(
        [
          ['tous', 'Citoyens'],
          ['omni', 'Omniscience', 0, 'y_small_view'],
        ],
        om ? 'omni' : 'tous',
        (k) => ouvre('citoyens', { f: k }, true),
      ),
      tableC(L, null, om),
      om
        ? null
        : div(
            'row',
            div(
              'padded cell rw-12 right',
              lien('Changer mon annonce personnelle', () => ouvre('maison'), 'small'),
            ),
          ),
      om
        ? null
        : div(
            'cell padded center prof-list',
            [...met]
              .sort((x, y) => y[1].length - x[1].length)
              .map(([, Q]) =>
                ajout(el('span', 'prof'), [S.imgMet(Q[0]), ' ', el('em', '', METIER_N(Q[0])), ` x ${Q.length} `]),
              ),
            ajout(el('span', 'prof'), [
              img('g_small_human'),
              ' ',
              el('span', 'citizen_count', `${V} citoyens${morts ? ` (+ ${morts} mort${morts > 1 ? 's' : ''})` : ''}`),
            ]),
          ),
    ],
  };
};
const METIER_N = (c) => M.metierDe(c),
  large1 = (e, n) => {
    e.style.flexBasis = n + 'px';
    return e;
  };
function tableC(L, col, om) {
  const l = (c) => {
    const m = c === moi(),
      u = avatar(c),
      im = div('avatar small cell factor-0 hide-md hide-sm');
    large1(im, 92).style.backgroundImage = `url("${u || Y.y_empty_avatar}")`;
    if (!u) im.classList.add('sans');
    const nom = el('a', 'username undecorated' + (m ? ' citizen-label-name-me' : ''), c.nom),
      ico = c.vivant
        ? [
            S.imgMet(c),
            c.role && ROLE_I[c.role]
              ? [' ', bulle(img(ROLE_I[c.role]), () => [`${c.nom} : ${M.roleDe(c)} de la ville`], 'normal')]
              : null,
          ]
        : [img('g_death', 'Mort'), c.corps ? img('g_small_warning', 'Corps non détruit') : null];
    const dit1 = c.vivant
      ? c.annonce
        ? el('span', 'small cite', c.annonce)
        : null
      : c.derniers
        ? [el('b', '', 'Derniers mots :'), ' ', c.derniers]
        : el('span', '', 'Ce citoyen n’a laissé aucun dernier mot…');
    if (dit1?.classList?.contains('cite')) dit1.style.color = '#ffe0c0';
    const f = [im, large1(div('cell factor-0 citizen-' + (!c.vivant ? 'dead' : c.enligne ? 'online' : 'offline')), 8)],
      box = div(
        'userCell padded cell factor-1 small content-center-vertical citizen-box ' +
          (m ? 'citizen-box-name-me' : 'citizen-box-name'),
        div(
          '',
          div(
            'ligne',
            ico,
            ' ',
            nom,
            c.vivant
              ? [' ', c.banni ? img('g_banished', 'Banni') : null, img(c.metier !== 'basic' ? 'y_hero' : 'y_void')]
              : null,
          ),
          ' ',
          om ? null : div('ligne', dit1),
        ),
      );
    if (om)
      f.push(
        large1(div('padded cell factor-0 citizen-box', S.imgNiv(c.niveau)), 34),
        box,
        large1(
          div(
            'padded cell factor-0 citizen-box',
            c.coffre.length
              ? liste(
                  'inventory borderless',
                  c.coffre.slice(0, 5).map(([k, q]) => {
                    const li = el('li', 'item'),
                      s = el('span', 'item-icon');
                    s.append(img('o_' + O[id(k)].i, nomO(k)));
                    li.append(s);
                    if (q > 1) li.append(el('span', '', q));
                    return li;
                  }),
                )
              : el('em', 'small', 'Coffre vide'),
          ),
          150,
        ),
        large1(div('padded cell factor-0 small right citizen-box', `${200 + (hache('a' + c.nom) % 4200)} pts`), 70),
        large1(
          div(
            'padded cell factor-0 citizen-box activite',
            Array.from({ length: c.vivant ? (c.enligne ? 3 : hache('b' + c.nom) % 3) : 0 }, () => img('y_small_new')),
          ),
          62,
        ),
      );
    else
      f.push(
        box,
        c.vivant
          ? large1(
              div(
                'padded cell factor-0 citizen-box',
                S.imgNiv(c.niveau),
                ' ',
                el('span', 'citizen-defense', def(c).n ? `${def(c).n} pts` : '--'),
              ),
              80,
            )
          : null,
        c.vivant
          ? large1(div('padded cell factor-0 small right citizen-box location', col ? col(c) : lieuC(c)), 75)
          : large1(
              div(
                'padded cell factor-0 hide-md hide-sm small citizen-box',
                c.coffre.length
                  ? liste(
                      'inventory borderless',
                      c.coffre.slice(0, 5).map(([k]) => {
                        const li = el('li', 'item'),
                          s = el('span', 'item-icon');
                        s.append(img('o_' + O[id(k)].i, nomO(k)));
                        li.append(s);
                        return li;
                      }),
                    )
                  : el('em', '', 'Coffre vide'),
              ),
              155,
            ),
      );
    const b = vif(div('row-flex stretch pointer' + (m ? ' me' : ''), f), () => ouvre('visite', c));
    b.dataset.cle = 'c' + c.id;
    b.setAttribute('aria-label', `${c.nom}, ${c.vivant ? M.metierDe(c) + (c.enligne ? ', en ligne' : '') : c.cause}`);
    if (!c.vivant)
      bulle(b, () => [el('strong', 'warning', 'Cause de la mort'), ` : ${c.cause}, jour ${c.jourMort}`], 'normal');
    S.lie?.(b, c);
    return b;
  };
  const h = (t, n, ...x) => {
    const d = div('padded cell factor-0 stretch right', t, x);
    return large1(d, n);
  };
  return div(
    'row-table citizens-list',
    div(
      'row-flex header',
      div('padded cell factor-1 stretch left', 'Citoyens'),
      om
        ? [h('Coffre', 150), h('Âme', 70), h('Activité', 62)]
        : [h('Déf. ', 80, btnAide('Affiche la défense de la maison.')), h(col ? 'Apport' : 'Dehors ?', 75)],
    ),
    L.length ? L.map(l) : petit('Personne.'),
  );
}
const agresse = (c) => {
  const r = regleAgression(M, c);
  if (r.refus) return refus(r.refus);
  note(c.dehors ? 'dehors' : 'citoyens', r.note);
  fait(r.dit);
  if (innerWidth < 600 || (innerWidth <= 900 && innerHeight > 520)) ferme();
  /* petit écran : la page cacherait la scène */ S.agresse(c, r.issue);
};
const MOTIFS = [
  'Vol à la banque',
  'Consommation d’eau excessive',
  'Porte laissée ouverte',
  'Refus de participer',
  'Agression',
  'Autre',
];
P.visite = (c) => {
  if (c === moi()) {
    ouvre('maison');
    return null;
  }
  const n = [banniere(c.vivant ? 'fond_visit' : 'fond_visit_dead', `Chez ${c.nom}`, NIVEAUX[c.niveau])],
    prive = c.niveau >= 5 && c.vivant;
  if (c.vivant) {
    n.push(
      boite(
        rang(
          c.enligne ? 'f_selected' : 'g_hide',
          `${M.metierDe(c)}${c.role ? `, ${M.roleDe(c)}` : ''}`,
          val(c.enligne ? acc(c, 'Connecté', 'Connectée') : 'Hors ligne'),
        ),
        c.annonce ? p(`« ${c.annonce} »`) : null,
        rang('g_small_def', 'Défense de la maison', val(DEF[c.niveau])),
        rang('g_small_deco', 'Décoration', val(c.deco)),
        c.dehors ? rang('g_small_move', 'Dans l’Outre-Monde', val(M.nomCase(carte.get(cle(...c.dehors))))) : null,
        c.banni ? rang('g_banished', acc(c, 'Banni de la communauté', 'Bannie de la communauté')) : null,
        Object.assign(petit(S.fait?.(c) || ''), { id: 'fait' }),
        actions(bouton('Écrire un message', () => ouvre('maison', { o: 'messages', neuf: true, pour: c.nom }))),
      ),
    );
    n.push(
      partie(
        'Coffre',
        null,
        prive
          ? petit('Les rideaux sont tirés et la clôture tient bon : impossible de voir ou de voler.')
          : [
              inventaire(
                c.coffre,
                (k) => {
                  if (!c.dehors) return refus('Impossible de voler quelqu’un qui est chez lui.');
                  if (J.vol) return refus('Un seul vol par jour.');
                  confirme(`Voler « ${nomO(k)} » chez ${c.nom} ? ${c.nom} peut s’en apercevoir.`, () => {
                    const x = M.peutPrendre(k);
                    if (x) return refus(x);
                    M.retire(c.coffre, k);
                    M.ajoute(J.sac, k);
                    J.vol = true;
                    fait(`${nomO(k)} : volé. Personne n’a rien vu. Peut-être.`);
                  });
                },
                { titre: 'v' },
              ),
              petit(
                c.dehors
                  ? 'La maison est vide : un clic sur un objet pour le voler.'
                  : 'Un vol n’est possible que si le propriétaire est dehors.',
              ),
            ],
      ),
    );
    n.push(
      partie(
        'Plaintes',
        'g_banished',
        rang(null, 'Plaintes reçues', val(`${c.plaintes} / ${M.seuil(c)}`)),
        c.maPlainte
          ? actions(
              bouton('Retirer ma plainte', () => {
                c.maPlainte = '';
                c.plaintes--;
                fait('Plainte retirée.');
              }),
            )
          : [
              choix(
                MOTIFS.map((t) => [t, t]),
                c.motif || MOTIFS[0],
                (v) => {
                  c.motif = v;
                },
                'Motif',
              ),
              actions(
                bouton(
                  'Envoyer une dénonciation',
                  () => {
                    c.maPlainte = c.motif || MOTIFS[0];
                    fait(M.plainte(c));
                  },
                  {
                    conf: `Porter plainte contre ${c.nom} ? ${fini('Potence') ? `À ${M.seuil(c)} plaintes, c’est la pendaison.` : fini('Cage à viande') ? `À ${M.seuil(c)} plaintes, c’est la Cage à viande.` : 'À 8 plaintes, c’est le bannissement.'}`,
                  },
                ),
              ),
            ],
      ),
    );
    if (!c.dehors)
      n.push(
        partie(
          'Autres actions',
          'g_small_warning',
          actions(
            bouton('Agresser ce citoyen !', () => agresse(c), {
              pa: 5,
              conf: `Agresser ${c.nom} pour 5 PA ? Cela sera écrit dans le registre.`,
            }),
          ),
        ),
      );
  } else {
    n.push(
      boite(
        rang('g_death', c.cause, val(`Jour ${c.jourMort}`)),
        c.derniers ? p(c.derniers) : petit('Aucune dernière parole.'),
      ),
      partie(
        'Coffre',
        null,
        inventaire(
          c.coffre,
          (k) => {
            const x = M.peutPrendre(k);
            if (x) return refus(x);
            M.retire(c.coffre, k);
            M.ajoute(J.sac, k);
            fait();
          },
          { titre: 'v' },
        ),
      ),
    );
    const corps = (t, pa, f, cf, non) =>
      bouton(
        t,
        () => {
          if (pa && !paye(pa)) return;
          c.corps = false;
          note('citoyens', f);
          S.refaire();
          fait('C’est fait. Personne n’a regardé.');
        },
        { pa, conf: cf, non },
      );
    if (c.corps)
      n.push(
        partie(
          'Le corps',
          'g_small_warning',
          petit('Un corps laissé là se relèvera la nuit prochaine.'),
          actions(
            corps(
              'Sortir le cadavre',
              2,
              `Vous avez sorti le corps de ${c.nom} de la ville.`,
              'Traîner le corps hors de la ville pour 2 PA ?',
            ),
            bouton(
              'Arroser le cadavre',
              () => {
                M.retire(J.sac, 'water');
                c.corps = false;
                note('citoyens', `Vous avez arrosé le corps de ${c.nom}.`);
                S.refaire();
                fait('Il ne reste qu’une flaque.');
              },
              {
                conf: 'Utiliser une ration d’eau sur le corps ?',
                non: !M.combien(J.sac, 'water') && 'Il faut une ration d’eau',
              },
            ),
            fini('Crémato-Cue')
              ? bouton(
                  'Faire griller au Crémato-Cue',
                  () => {
                    c.corps = false;
                    M.ajoute(banque, 'hmeat', 4);
                    note('citoyens', `Le corps de ${c.nom} a été porté au Crémato-Cue.`);
                    S.banque();
                    S.refaire();
                    fait('Quatre morceaux de viande en banque. Bon appétit.');
                  },
                  { conf: `Porter ${c.nom} au Crémato-Cue ?` },
                )
              : null,
            corps(
              'Brûler le corps !',
              2,
              `Vous avez brûlé le corps de ${c.nom}.`,
              'Brûler le corps pour 2 PA ?',
              !M.combien(J.sac, 'torch') && 'Il faut une torche',
            ),
          ),
        ),
      );
    if (c.niveau >= 2)
      n.push(
        partie(
          'Recycler la maison',
          'g_small_home_up',
          jauge(c.recycle, 15, `${c.recycle} / 15 PA`),
          actions(
            bouton(
              'Recycler',
              () => {
                if (!paye(1)) return;
                if (++c.recycle >= 15) {
                  M.ajoute(banque, 'wood2', 4);
                  M.ajoute(banque, 'metal', 3);
                  S.banque();
                  S.niveau(c, 0);
                  c.recycle = 0;
                  dit('Il ne reste que des débris. Les matériaux sont en banque.');
                }
                fait();
              },
              { pa: 1, conf: c.recycle ? '' : 'Démonter cette maison pour en récupérer les matériaux ?' },
            ),
          ),
        ),
      );
  }
  n.push(actions(bouton('Tous les citoyens', () => ouvre('citoyens'))), null);
  return { n, va: 'maisonDe' };
};

/* ---------- Chantiers ---------- */
const CSSB = (b) => ({ "Source Purificatrice d'Âme": 'Source' })[b] || b,
  arrive = (sel) => () => {
    const e = $(sel),
      c = $('#corps');
    if (!e) return;
    c.scrollTop += e.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientHeight * 0.3;
    e.animate(
      [
        { outline: '2px solid #ffdc00', outlineOffset: '-2px' },
        { outline: '2px solid transparent', outlineOffset: '-2px' },
      ],
      { duration: 2200, easing: 'ease-in' },
    );
  };
function participer(k, n) {
  n = Math.min(n, J.pa, k.pa - k.fait);
  if (n < 1) return refus('Vous n’avez pas assez de PA.');
  if (!k.fait && M.manque(k).length) return refus('Il manque des ressources en banque.');
  if (!k.fait) k.r.forEach(([o, q]) => M.retire(banque, o, q));
  J.pa -= n;
  demande = null;
  mets(k, n, n);
  note('chantier', `Vous avez participé au chantier ${k.n} (${n} PA).`);
}
function mets(k, n, moiN) {
  const av = k.fait;
  k.fait = M.borne(k.fait + n, 0, k.pa);
  S.banque();
  S.chantier(k, av);
  if (fini(k)) {
    note('chantier', `Nouvelle construction : ${k.n}.`);
    if (k.n === 'Pompe') T.eau += 15;
  }
  fait(
    fini(k)
      ? ['Vous avez terminé la construction de : ', fort(k.n), '.']
      : moiN
        ? ['Vous avez participé à la construction de : ', fort(k.n), `. Vous avez utilisé ${moiN} PA.`]
        : '',
  );
}
const TYPE = {
    Muraille: 'small_wallimprove',
    Pompe: 'small_water',
    Atelier: 'small_refine',
    'Tour de guet': 'item_tagger',
    Fondations: 'small_building',
    Portail: 'small_door_closed',
  },
  typeB = (b) => TYPE[b] || 'item_soul_blue_static';
let vueCh = 'normal';
// Les derniers messages d'un sujet du Corbeau, comme sur les pages d'origine
function discussion(titre, re) {
  const f = M.FORUM.find((x) => re.test(x.t));
  if (!f) return null;
  const L = f.m.slice(-2);
  return [
    tete(titre),
    div(
      'forum-preview-wrapper',
      div(
        'forum-preview-container',
        ident(
          div(
            '',
            div(
              'forum-posts',
              L.map(([q, j, h, t, l]) => message(q, j, h, t, l, { petit: true })),
            ),
          ),
          'forum-content',
        ),
      ),
      bouton('Vers le forum', () => ouvre('sujet', f), { i: 'y_chat', cle: 'versforum' }),
    ),
  ];
}
P.chantiers = (a = {}, reste) => {
  const b = a.b || 'tout',
    B = b === 'tout' ? M.BRANCHES : [b],
    reco = CH.filter((k) => k.reco && !fini(k) && M.ouvert(k)).sort((x, y) => y.reco - x.reco)[0];
  if (!reste) demande = a.k && (a.k.fait || !M.manque(a.k).length) && J.pa ? a.k.no : null;
  const li = (k) => {
    const f = fini(k),
      poss = M.possible(k),
      niv = k.pere ? Math.min(k.p || 1, 4) : 0,
      manque = !k.fait && M.manque(k).length,
      max = Math.min(14, k.pa - k.fait),
      d = M.defCh(k);
    const nom = el('span', 'building_name action-vote', k.n);
    bulle(
      nom,
      () => [el('h2', '', k.n), el('p', '', k.q), k.v && f && M.EVOTXT[k.n] ? el('p', '', M.EVOTXT[k.n](k.niv)) : null],
      'help',
    );
    if (!f && poss) {
      vif(nom, () =>
        confirme(`Voulez-vous vraiment recommander la construction de « ${k.n} » ?`, () => {
          CH.forEach((x) => {
            x.reco = 0;
          });
          k.reco = 1;
          fait(['Vous avez recommandé la construction de : ', fort(k.n), '.']);
        }),
      );
      nom.dataset.cle = 'v' + k.no;
    }
    const info = div(
      'building_info cell',
      Array.from({ length: Math.max(0, niv - 1) }, () => img('x_small_parent2')),
      niv ? img('x_small_parent') : null,
      Object.assign(img('c_' + k.i), { className: 'building_icon' }),
      div(
        'flex gap',
        nom,
        k.t
          ? bulle(img('g_small_warning', '(!)'), () => [
              el('strong', '', 'Construction temporaire !'),
              br(),
              'Cette construction est ',
              fort('à usage unique'),
              '. Elle sera détruite ce soir, après l’attaque de la Horde.',
            ])
          : null,
      ),
      d ? div('defense', String(d)) : null,
    );
    S.lie?.(info, k);
    const items =
      k.fait || f || !poss
        ? null
        : div(
            'build-req-items',
            k.r
              .filter(([o, n]) => vueCh === 'normal' || M.combien(banque, o) < n)
              .map(([o, n]) => {
                const q = M.combien(banque, o),
                  reste = Math.max(0, n - q),
                  x = div(
                    'build-req',
                    img('o_' + (O[id(o)]?.i || ''), nomO(o)),
                    vueCh === 'normal'
                      ? [
                          el('span', 'resource current' + (q < n ? ' low' : ''), String(Math.min(q, n))),
                          '/',
                          el('span', 'resource needed', String(n)),
                        ]
                      : el('span', 'resource needed', String(reste)),
                  );
                return bulle(x, () => [el('b', '', nomO(o)), ` : ${q} en banque`], 'normal');
              }),
          );
    const barre =
        k.fait && !f
          ? (() => {
              const g = div('ap-bar', div('bar'));
              g.firstChild.style.width = (k.fait / k.pa) * 100 + '%';
              return [Object.assign(img('y_barStart'), { className: 'ap-bar-start' }), g];
            })()
          : null,
      ou = !f && poss && demande === k.no;
    const prompt = ou
      ? (() => {
          const n = el('input');
          n.type = 'number';
          n.min = 1;
          n.max = max;
          n.value = 1;
          n.setAttribute('aria-label', 'Points d’action');
          n.dataset.cle = 'nb';
          const va = () => participer(k, M.borne(Math.floor(+n.value) || 1, 1, max));
          n.onkeydown = (e) => {
            if (e.key === 'Enter') va();
          };
          const ann = vif(div('small link right', 'Annuler'), () => {
            demande = null;
            encore();
          });
          ann.dataset.cle = 'annuler';
          return div('ap-prompt', div('flex gap', n, div('ap')), bouton('Participer', va, { cle: 'participer' }), ann);
        })()
      : null;
    const act =
      !f && poss
        ? (() => {
            const q = bouton(
              '',
              () => {
                demande = k.no;
                encore();
                $('#corps .ap-prompt input')?.select();
              },
              { c: 'inline build-btn', cle: 'pa' + k.no, i: 'x_small_more2' },
            );
            q.setAttribute('aria-label', `Participer : ${k.n}`);
            if (manque) q.disabled = true;
            bulle(
              q,
              () => [
                manque
                  ? 'Les ressources nécessaires ne sont pas toutes en banque.'
                  : 'Participer à la construction de ce bâtiment.',
              ],
              'normal',
            );
            return div('relative', q, prompt);
          })()
        : null;
    const x = div(
      `building${niv ? ` lv-${niv}` : ' root'}${f ? ' complete' : ''}${!f && !poss ? ' locked' : ''}${k === reco ? ' voted' : ''}`,
      div('type_indicator'),
      div(
        'building_row',
        info,
        div(
          'building_resources padded cell',
          f
            ? null
            : [
                barre,
                bulle(div('build-req', div('ap-cost', div('ap', String(k.pa - k.fait)))), () => [
                  'La construction de ce chantier nécessite encore ',
                  fort(`${k.pa - k.fait} PA`),
                  '.',
                ]),
                items,
              ],
        ),
        div('building_action cell', act),
      ),
    );
    x.id = 'ch' + k.no;
    return x;
  };
  const filtre2 = choix(
      [
        ['normal', 'Vue normale'],
        ['manque', 'Voir seulement les matériaux manquants'],
      ],
      vueCh,
      (v) => {
        vueCh = v;
        encore();
      },
      'Affichage des ressources',
    ),
    nuit = J.heure >= 20 || J.heure < 6.5;
  return {
    n: [
      div('row', div('cell rw-12 town-banner town-banner-construction' + (nuit ? ' night' : ''))),
      ajout(
        aide(
          'Cette section permet de ',
          ['participer à la construction de nouveaux bâtiments'],
          '. Commencez par récupérer des ressources dans le désert (bois, métal…), puis apportez des Points d’Action (PA) au bâtiment qui vous intéresse le plus. ',
        ),
        [lien('Construire de nouveaux bâtiments', () => dit('Dans le vrai portail : la page d’aide du jeu s’ouvre.'))],
      ),
      discussion('Discussions autour des chantiers', /chantiers/i),
      tete('Chantiers disponibles'),
      div(
        'hero-help',
        'Vous pouvez recommander la construction d’un chantier spécifique aux citoyens de la ville. Pour cela, cliquez sur le nom du chantier que vous souhaitez recommander.',
      ),
      reco
        ? bulle(
            vif(
              div(
                'voted-building pointer',
                'La construction du chantier suivant a été recommandée :',
                br(),
                el('strong', 'name', reco.n),
              ),
              () => ouvre('chantiers', { b: b === 'tout' ? 'tout' : reco.b, k: reco }),
            ),
            () => ['Cette recommandation émane d’un ou plusieurs ', fort('Héros'), ' de votre ville.'],
          )
        : null,
      div('vue-ch', filtre2),
      onglets(
        [['tout', 'Tout'], ...M.BRANCHES.map((x) => [x, CSSB(x)])],
        b,
        (k) => {
          demande = null;
          ouvre('chantiers', { b: k }, true);
          if (k === 'tout') S.va('apercu');
          else S.va('branche', k);
        },
        'buildings-tabs',
      ),
      B.map((x) =>
        div(
          'buildings type_' + typeB(x),
          div('row-flex wrap stretch buildings_header', div('type_indicator'), div('stretch buildings_header_image')),
          CH.filter((k) => k.b === x && M.ouvert(k)).map(li),
        ),
      ),
      aide(
        'Les chantiers marqués par le symbole « ',
        img('g_small_warning', '(!)'),
        ' » sont temporaires : ils seront ',
        ['détruits à minuit'],
        ', juste ',
        ['APRÈS'],
        ' l’attaque. Pour en bénéficier à nouveau, il faudra les reconstruire le lendemain.',
      ),
      registre('Constructions', 'chantier'),
      null,
    ],
    va: a.k ? 'chantier' : b === 'tout' ? 'apercu' : 'branche',
    arg: a.k || b,
    apres: a.k && !reste ? arrive('#ch' + a.k.no) : null,
  };
};
P.evolutions = () => {
  const L = M.evolutifs().sort((a, b) => b.votes - a.votes),
    tot = Math.max(
      1,
      L.reduce((t, k) => t + k.votes, 0),
    ),
    mien = L.find((k) => k.no === J.voteEvo);
  return {
    l: 'gros',
    n: [
      div('row', div('cell rw-12 town-banner town-banner-upgrades')),
      aide(
        'Une fois par jour, certains chantiers peuvent être améliorés gratuitement (sans PA, ni ressource) : c’est ce qu’on appelle l’',
        ['évolution du jour'],
        '. Chaque amélioration apporte des avantages divers (défense, eau, capacités spéciales…). ',
        ['À vous de choisir l’évolution du jour en votant pour celle qui vous semble la plus adaptée.'],
      ),
      mien ? div('note', 'Vous avez voté pour le projet : ', val(mien.n)) : null,
      tete('Évolutions du jour disponibles'),
      div(
        'town-upgrades',
        L.map((k) =>
          div(
            'row' + (J.voteEvo === k.no ? ' voted' : ''),
            div(
              'padded cell rw-9 rw-md-12',
              img('c_' + k.i),
              ' ',
              el('strong', '', `${k.n} (Niveau ${k.niv})`),
              ajout(el('p'), [val('Actuellement :'), ' ', M.EVOTXT[k.n](k.niv)]),
              ajout(el('p'), [val('Prochain niveau :'), ' ', M.EVOTXT[k.n](k.niv + 1)]),
            ),
            div(
              'padded cell rw-3 rw-md-12',
              bouton(
                'Voter',
                () => {
                  J.voteEvo = k.no;
                  k.votes++;
                  fait(`Vous avez voté pour : ${k.n}.`);
                },
                { cle: 'v' + k.no, c: 'small', non: J.voteEvo != null && 'Vous avez déjà voté' },
              ),
              `Votes : ${k.votes}`,
              barreV('vote', (k.votes / tot) * 100),
            ),
          ),
        ),
      ),
      null,
    ],
    va: 'apercu',
  };
};

/* ---------- Porte et Outre-Monde ---------- */
P.porte = () => {
  const gratuit = T.porte === 0 && ch('Portail').niv >= 3 && J.heure < 12,
    pa = gratuit ? 0 : 1,
    D = citoyens.filter((c) => c.vivant && c.dehors);
  return {
    n: [
      banniere(T.porte ? 'fond_porte' : 'fond_portefermee', 'Grande Porte'),
      aide(
        'La ',
        ['Grande Porte'],
        ' est la seule sortie vers l’Outre-Monde. Pensez à la ',
        ['fermer avant minuit'],
        ' : ouverte, elle rend toutes vos défenses inutiles.',
      ),
      rang('g_home', 'Portes de la ville', val(T.porte ? 'ouvertes' : 'fermées')),
      div(
        'duo',
        div(
          '',
          bouton(
            T.porte ? 'Fermer les portes' : 'Ouvrir les portes',
            () => {
              if (pa && !paye(pa)) return;
              T.porte = T.porte ? 0 : 1;
              note('porte', `Vous avez ${T.porte ? 'ouvert' : 'fermé'} les portes de la ville.`);
              S.porte();
              fait(T.porte ? 'Les portes s’ouvrent.' : 'Les portes se ferment.');
            },
            {
              pa,
              i: 'x_small_door_closed',
              conf: `${T.porte ? 'Fermer' : 'Ouvrir'} les portes${pa ? ' pour 1 PA' : ''} ?`,
              cle: 'porte',
            },
          ),
          bouton('Sortir de la ville', () => S.sortVille(), {
            i: 'g_small_move',
            non: !T.porte && 'Les portes sont fermées',
          }),
          fini('Conduit d’aération') ? bouton('Sortir par le conduit', () => S.sortVille()) : null,
          tete('Citoyens dehors'),
          D.length
            ? D.map((c) => rang(null, nomC(c), val(M.nomCase(carte.get(cle(...c.dehors))))))
            : petit('Tout le monde est en ville.'),
        ),
        div(
          '',
          carteG({ clic: (c) => ouvre('case', c) }),
          bouton('Carte vue du ciel', () => S.ciel(), { i: 'g_item_map' }),
          bouton('Expéditions', () => ouvre('carte'), { i: 'g_planner' }),
        ),
      ),
      registre('Portes', 'porte'),
    ],
  };
};
export function carteG({ clic, trajet, cible } = {}) {
  const g = div('carte'),
    Q = [...carte.values()],
    X0 = Math.min(...Q.map((q) => q.x)),
    X1 = Math.max(...Q.map((q) => q.x)),
    Y0 = Math.min(...Q.map((q) => q.y)),
    Y1 = Math.max(...Q.map((q) => q.y)),
    t = new Map((trajet || []).map((q, i) => [cle(...q), i]));
  g.setAttribute('role', 'group');
  g.setAttribute('aria-label', 'Carte de l’Outre-Monde');
  g.style.setProperty('--cases', X1 - X0 + 1);
  for (let y = Y1; y >= Y0; y--)
    for (let x = X0; x <= X1; x++) {
      const c = carte.get(cle(x, y)),
        b = el(
          'button',
          `cz ${c.etat} d${c.etat === 'vue' ? Math.min(3, c.danger ?? M.danger(c.z)) : 0}${c.etat === 'vue' && c.exact === false && c.danger == null ? ' flou' : ''}`,
        ),
        v = !x && !y;
      if (v) b.classList.add('ville');
      if (J.x === x && J.y === y && dehors()) b.classList.add('moi');
      if (t.has(cle(x, y))) {
        b.classList.add('trajet');
        if (!v) b.append(el('u', '', t.get(cle(x, y))));
      }
      if (cible && cible[0] === x && cible[1] === y) b.classList.add('cible');
      if (v) b.append(img('g_home'));
      else if (c.bat && c.etat !== 'inconnue') b.append(img(c.bat.sable ? 'g_buried' : 'r_' + c.bat.i));
      if (c.etat !== 'inconnue' && M.surCase(c).length) b.append(el('s'));
      if (c.marque) b.append(el('q'));
      const s =
        c.etat === 'inconnue'
          ? 'jamais explorée'
          : c.etat === 'passee'
            ? 'pas visitée aujourd’hui'
            : v
              ? ''
              : M.zTexte(c);
      b.title = [
        M.nomCase(c),
        c.bat && c.etat !== 'inconnue' ? (c.bat.sable ? 'bâtiment enseveli' : c.bat.n) : '',
        s,
        M.surCase(c)
          .map((q) => q.nom)
          .join(', '),
        c.marque,
      ]
        .filter(Boolean)
        .join(' · ');
      b.setAttribute('aria-label', b.title);
      b.tabIndex = v ? 0 : -1;
      b.dataset.xy = cle(x, y);
      b.onclick = () => clic?.(c);
      S.lie?.(b, c);
      g.append(b);
    }
  g.onkeydown = (e) => {
    const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key],
      a = e.target.dataset.xy?.split(',').map(Number);
    if (!d || !a) return;
    e.preventDefault();
    e.stopPropagation();
    g.querySelector(`[data-xy="${a[0] + d[0]},${a[1] + d[1]}"]`)?.focus();
  };
  return g;
}
const legende = () =>
  petit(
    'Vert : aucun danger. Jaune, orange, rouge : zombies. Grisé : pas visitée aujourd’hui. Noir : jamais explorée.',
  );
P.carte = (a = {}) => {
  const t = a.trace,
    coutPA = t ? Math.max(0, t.length - 1) : 0;
  return {
    l: 'gros',
    n: [
      tete('Expéditions', 'g_item_map', mPA()),
      t ? petit('Cliquez de case en case, en partant de la ville.') : null,
      carteG({
        trajet: t || a.e?.c,
        clic: (c) => {
          if (!t) return ouvre('case', c);
          const [x, y] = t[t.length - 1];
          if (Math.abs(c.x - x) + Math.abs(c.y - y) !== 1)
            return refus('Choisissez une case voisine de la précédente.');
          t.push([c.x, c.y]);
          encore();
        },
      }),
      legende(),
      t
        ? partie(
            `Nouvelle expédition : ${coutPA} PA`,
            null,
            (() => {
              const n = champ('Nom de l’expédition', '', 32);
              return [
                n,
                actions(
                  bouton(
                    'Enregistrer',
                    () => {
                      M.EXPE.push({ n: n.value || 'Sans nom', de: 'Vous', c: t });
                      dit('Expédition enregistrée.');
                      ouvre('carte', { e: M.EXPE[M.EXPE.length - 1] }, true);
                    },
                    { non: coutPA < 1 && 'Tracé vide' },
                  ),
                  bouton('Effacer le dernier pas', () => {
                    if (t.length > 1) t.pop();
                    encore();
                  }),
                  bouton('Annuler', () => ouvre('carte', {}, true)),
                ),
              ];
            })(),
          )
        : partie(
            'Expéditions enregistrées',
            'g_planner',
            M.EXPE.map((e) =>
              rang(
                null,
                lien(e.n, () => ouvre('carte', { e }, true)),
                `par ${e.de}`,
                val(`${e.c.length - 1} PA`),
                e.de === 'Vous'
                  ? lien('Effacer', () => {
                      M.EXPE.splice(M.EXPE.indexOf(e), 1);
                      ouvre('carte', {}, true);
                    })
                  : null,
              ),
            ),
            actions(bouton('Tracer une expédition', () => ouvre('carte', { trace: [[0, 0]] }, true))),
          ),
      null,
    ],
    va: 'carte',
  };
};
const etatZ = (c) =>
  c.etat === 'inconnue'
    ? 'Personne n’y est jamais allé : la tempête cache tout.'
    : c.etat === 'passee'
      ? 'Explorée un autre jour. On ne sait pas combien de zombies s’y trouvent maintenant.'
      : M.zTexte(c).replace(/^./, (x) => x.toUpperCase()) + (c.z ? ' sur cette zone.' : '.');
P.case = (c) => {
  if (!c.x && !c.y) {
    ouvre('apercu');
    return null;
  }
  if (dehors() && c.x === J.x && c.y === J.y) {
    ouvre('dehors');
    return null;
  }
  return {
    n: [
      tete(M.nomCase(c), 'g_item_map', val(`${M.km(c.x, c.y)} km`)),
      boite(
        p(etatZ(c)),
        c.epuise && c.etat !== 'inconnue' ? petit('Zone épuisée.') : null,
        c.marque ? rang('g_map_pin', c.marque) : null,
        M.surCase(c).length
          ? rang(
              'g_small_human',
              div(
                'noms',
                M.surCase(c).map((q) => (dehors() ? el('span', '', q.nom) : nomC(q))),
              ),
            )
          : null,
      ),
      c.bat && c.etat !== 'inconnue'
        ? partie(
            c.bat.sable ? 'Bâtiment enseveli' : c.bat.n,
            'r_' + (c.bat.sable ? 'x' : c.bat.i),
            c.bat.sable
              ? petit('Seul le sommet dépasse du sable. Il faut déblayer pour savoir ce que c’est.')
              : p(c.bat.q),
          )
        : null,
      actions(
        !REEL.actif && J.lieu === 'dehors' && Math.abs(c.x - J.x) + Math.abs(c.y - J.y) === 1
          ? bouton('Aller sur cette case', () => S.bouge(c.x - J.x, c.y - J.y), {
              pa: 1,
              i: 'g_small_move',
              non: M.bloque(M.ici()) && 'Les zombies bloquent la zone',
            })
          : null,
        bouton('Expéditions', () => ouvre('carte')),
      ),
      null,
    ],
    va: 'case',
  };
};
const DIR = [
  ['Nord', 0, 1, 'haut'],
  ['Ouest', -1, 0, 'gauche'],
  ['Est', 1, 0, 'droite'],
  ['Sud', 0, -1, 'bas'],
];
P.dehors = () => {
  const c = M.ici(),
    b = c.bat,
    bl = M.bloque(c),
    G2 = M.surCase(c),
    att = M.attente(c),
    porte = !c.x && !c.y,
    n = [],
    h = J.heure,
    nuit = h >= 20 || h < 6.5,
    quand2 = `${Math.floor(att)} h ${String(Math.round((att % 1) * 60)).padStart(2, '0')}`;
  const ban = banniere(nuit ? 'fond_dehors_nuit' : 'fond_dehors', porte ? 'Aux portes de la ville' : M.nomCase(c)),
    t = champ('Parler aux citoyens de la zone', '', 200);
  n.push(
    ban,
    div(
      'ambiant small ambiant-zone-desc',
      porte
        ? 'Derrière vous, les portes de la ville. Devant, du sable, et ce qui marche dessus.'
        : nuit
          ? 'Les nuits sont glaciales dans le désert… Une brume de poussière enveloppe tout et vous entendez des grincements tout autour de vous.'
          : 'Le vent pousse la poussière entre les carcasses. Rien ne bouge, ou presque.',
    ),
    div(
      'duo notes',
      div(
        'note note-light',
        img('g_small_human'),
        ` ${M.controle(c)} points de contrôle`,
        el('br'),
        img('g_small_zombie'),
        ` ${c.z} zombie${c.z > 1 ? 's' : ''}`,
      ),
      div(
        'note note-light',
        img('g_item_map'),
        porte ? ' Vous êtes aux portes de la ville' : ` ${M.nomCase(c)}`,
        el('br'),
        porte ? '' : `Ville à ${M.km(c.x, c.y)} km`,
      ),
    ),
    aide(
      bl ? 'Vous ne pouvez pas partir tant que les zombies sont plus forts que vous.' : 'Pour avancer, utilisez les ',
      bl ? [''] : ['flèches du clavier'],
      bl ? '' : ', ou choisissez une case voisine sur la ',
      bl ? [''] : ['carte vue du ciel'],
      bl ? '' : '. Chaque pas coûte 1 PA.',
    ),
  );
  if (bl) n.push(div('note note-critical zone-blocked-warning', `${c.z} zombies contrôlent cette zone !`));
  if (!porte) {
    const k = el('input');
    k.type = 'checkbox';
    k.id = 'zone-camp';
    k.checked = !!J.campVu;
    k.onchange = () => {
      J.campVu = k.checked;
    };
    const la = el('label', '', 'Inspecter le secteur');
    la.htmlFor = 'zone-camp';
    vif(la, (e) => {
      if (e.detail === 0) la.click();
    });
    la.onclick = null;
    la.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        k.checked = !k.checked;
        k.onchange();
      }
    };
    const ca = (ic, x, f, o) => {
      const q = acte(ic, x, '', f, o);
      q.className = 'camping_action';
      return q;
    };
    n.push(
      div(
        'zone-camp',
        k,
        la,
        div(
          'zone-camp-info',
          p('Vous inspectez les environs…'),
          p(M.CHANCES[M.palierCamp(c)], 'emphasis'),
          liste(
            'camping_actions',
            ca(
              's_camper',
              J.cache ? 'Quitter votre cachette' : 'Se cacher pour passer la nuit ici !',
              () => {
                J.cache = !J.cache;
                S.cache?.();
                fait(J.cache ? 'Vous ne bougez plus. Espérons que ça suffise.' : '');
              },
              { conf: J.cache ? '' : 'Vous cacher ici pour la nuit ? Vous ne pourrez plus bouger.' },
            ),
            ca(
              'c_small_refine',
              'Améliorer un peu le campement',
              () => {
                if (c.camp >= M.CAMP_MAX) return refus(M.CAMP_PLEIN);
                if (!paye(1)) return;
                c.camp++;
                S.camp?.();
                fait('Quelques planches et beaucoup d’espoir.');
              },
              { pa: 1 },
            ),
          ),
        ),
      ),
    );
  }
  if (b && !porte)
    n.push(
      tete(b.sable ? 'Bâtiment enseveli' : b.n, 'r_' + (b.sable ? 'x' : b.i)),
      div(
        'note note-important',
        b.sable
          ? [
              p('Quelque chose dépasse du sable.'),
              rang('g_uncover', 'Reste à déblayer', val(`${b.sable} tas de sable`)),
              actions(
                bouton(
                  'Déblayer la zone',
                  () => {
                    if (!paye(1)) return;
                    b.sable--;
                    S.poussiere();
                    S.batiment();
                    fait(b.sable ? '' : `Vous avez dégagé : ${b.n}.`);
                  },
                  { pa: 1 },
                ),
              ),
            ]
          : [
              p(b.q),
              actions(
                b.x
                  ? bouton(`Entrer dans : ${b.n}`, () => S.entreRuine(), {
                      pa: 1,
                      conf: 'Entrer pour 1 PA ? L’oxygène baisse en temps réel dès l’entrée, et une seule visite par jour est possible.',
                      non: J.ruineFaite
                        ? 'Déjà exploré aujourd’hui'
                        : bl
                          ? 'Les zombies contrôlent la zone'
                          : J.blesse && 'Impossible en étant blessée',
                    })
                  : bouton(
                      `Fouiller : ${b.n}`,
                      () => {
                        b.fouille = true;
                        if (b.vide || M.de() < 0.2) return fait('Vous n’avez rien trouvé d’utile.');
                        const k = M.un(M.objetsBat(b));
                        M.ajoute(M.peutPrendre(k) ? c.sol : J.sac, k);
                        if (M.de() < 0.2) b.vide = true;
                        S.sol();
                        fait(`Vous avez trouvé : ${nomO(k)}.`);
                      },
                      {
                        non: b.fouille ? 'Vous avez déjà fouillé ce bâtiment' : bl && 'Les zombies contrôlent la zone',
                      },
                    ),
              ),
            ],
      ),
    );
  n.push(
    div(
      'duo',
      div(
        '',
        tete('Mes Actions'),
        porte
          ? bouton('Entrer en ville', () => S.rentre(), {
              i: 'x_small_door_closed',
              non: !T.porte && 'Les portes sont fermées',
            })
          : [
              bouton(
                'Fouiller les environs',
                () => {
                  const k = M.fouille(c);
                  S.sol();
                  S.poussiere();
                  note('dehors', k ? `Vous avez trouvé : ${nomO(k)}.` : 'Vous n’avez rien trouvé.');
                  fait(k ? `Vous avez trouvé : ${nomO(k)}.` : 'Vous n’avez rien trouvé cette fois.');
                },
                {
                  i: 'g_small_gather',
                  non: bl
                    ? 'Les zombies contrôlent la zone'
                    : att > 0 &&
                      `Prochaine fouille dans ${Math.floor(att)} h ${String(Math.round((att % 1) * 60)).padStart(2, '0')}`,
                },
              ),
              c.epuise
                ? petit('Zone épuisée.')
                : petit(
                    att > 0
                      ? `Prochaine fouille dans ${quand2}.`
                      : `Une fouille toutes les ${moi().metier === 'collec' ? '1 h 30' : '2 h'}.`,
                  ),
              M.km(c.x, c.y) <= 1 && ch("Plateforme d'observation").niv >= 3
                ? bouton('Entrer en ville', () => S.rentre())
                : null,
            ],
        c.z || bl
          ? actions(
              bouton(
                'Lutter contre un zombie !',
                () => {
                  if (!paye(1)) return;
                  const ok = M.de() < 0.08;
                  if (ok) {
                    c.z--;
                    c.morts++;
                    S.tue();
                  } else S.rate?.();
                  fait(ok ? 'Vous l’avez eu à mains nues !' : 'Vos poings n’ont rien changé.');
                },
                {
                  pa: 1,
                  conf: 'Attaquer à mains nues pour 1 PA ? Vous avez environ 8 % de chances.',
                  non: J.blesse === 2 && 'Impossible avec une main blessée',
                },
              ),
              ...J.sac.flatMap(([k]) =>
                M.actionsObjet(k)
                  .filter((x) => x.n === 'Attaquer un zombie')
                  .map((x) =>
                    bouton(
                      `Attaquer avec ${nomO(k)}`,
                      () => {
                        const av = c.z,
                          t = x.f(J.sac);
                        if (c.z < av) S.tue();
                        else S.rate?.();
                        fait(t);
                      },
                      { i: 'o_' + O[id(k)].i },
                    ),
                  ),
              ),
              bl
                ? bouton(
                    'Tenter de fuir !',
                    () => {
                      J.fuite = true;
                      M.seBlesse();
                      fait(
                        `Vous passez, mais pas sans une morsure de tôle : vous êtes blessée (${M.PLAIES[J.blesse].toLowerCase()}).`,
                      );
                    },
                    { conf: 'Fuir vous blessera. Continuer ?', non: J.blesse && 'Impossible en étant blessée' },
                  )
                : null,
              bl
                ? bouton(
                    'Appeler à l’aide !',
                    () => {
                      M.FORUM[3].m.push([
                        'Vous',
                        J.jour,
                        M.hh(),
                        `Bloquée en ${M.nomCase(c)}, ${c.z} zombies. Venez vite.`,
                        'd',
                      ]);
                      fait('Votre appel est écrit sur le forum.');
                    },
                    { conf: 'Écrire un appel à l’aide sur le forum de la ville ?' },
                  )
                : null,
            )
          : null,
        (() => {
          const L = J.sac.flatMap(([k]) =>
            M.actionsObjet(k)
              .filter((x) => x.n !== 'Attaquer un zombie')
              .map((x) =>
                acte(
                  'o_' + O[id(k)].i,
                  x.n,
                  nomO(k),
                  () => {
                    fait(x.f(J.sac));
                    S.change?.();
                  },
                  { conf: x.c },
                ),
              ),
          );
          return L.length ? liste('actions', L) : null;
        })(),
      ),
      div(
        '',
        tete('Objets'),
        inventaire(
          J.sac,
          (k) => {
            if (porte) return refus('Entrez en ville pour déposer vos objets.');
            M.retire(J.sac, k);
            M.ajoute(c.sol, k);
            S.sol();
            fait();
          },
          { max: J.sacMax, titre: 's', nom: 'Sac à dos' },
        ),
        porte
          ? null
          : [
              bouton(
                'Vider son sac à dos au sol',
                () => {
                  for (const [k, q] of [...J.sac])
                    for (let i = 0; i < q; i++) {
                      M.retire(J.sac, k);
                      M.ajoute(c.sol, k);
                    }
                  S.sol();
                  fait();
                },
                {
                  i: 'x_item_bag',
                  non: !M.compte(J.sac) && 'Votre sac est vide',
                  conf: 'Poser au sol tout ce que contient votre sac ?',
                },
              ),
              inventaire(
                c.sol,
                (k) => {
                  const x = M.peutPrendre(k);
                  if (x) return refus(x);
                  M.retire(c.sol, k);
                  M.ajoute(J.sac, k);
                  S.sol();
                  fait();
                },
                { titre: 'g', vide: 'Rien au sol', nom: 'Par terre' },
              ),
              tete('Marqueur de zone'),
              choix(
                M.MARQUES.map((x) => [x, x || 'aucun']),
                c.marque,
                (v) => {
                  c.marque = v;
                  fait('Le marqueur est visible sur la carte.');
                },
                'Marqueur de zone',
              ),
            ],
      ),
    ),
  );
  if (!porte)
    n.push(
      tete('Citoyens présents'),
      G2.length
        ? G2.map((q) =>
            rang(
              null,
              div('', S.imgMet(q), ' ', q.nom),
              bouton(
                M.suite.includes(q) ? 'Ne plus escorter' : 'Escorter',
                () => {
                  const i = M.suite.indexOf(q);
                  if (i < 0) M.suite.push(q);
                  else M.suite.splice(i, 1);
                  fait(i < 0 ? `${q.nom} vous suit.` : `${q.nom} reste ici.`);
                },
                { cle: 'esc' + q.id, c: 'mini' },
              ),
              bouton('Agresser', () => agresse(q), {
                pa: 5,
                cle: 'agr' + q.id,
                c: 'mini',
                non: J.cache
                  ? acc(moi(), 'Vous êtes caché', 'Vous êtes cachée')
                  : J.blesse
                    ? acc(moi(), 'Vous êtes blessé', 'Vous êtes blessée')
                    : '',
                conf: `Agresser ${q.nom} pour 5 PA ?`,
              }),
            ),
          )
        : petit('Il n’y a que vous ici.'),
      bouton(
        J.escorte ? 'Ne plus attendre d’escorte' : 'Se mettre en attente d’une escorte',
        () => {
          J.escorte = !J.escorte;
          fait(J.escorte ? 'Un autre citoyen peut maintenant vous guider.' : '');
        },
        { cle: 'esco', i: 'x_escort_on' },
      ),
      tete('Discussions'),
      div(
        'parler',
        t,
        bouton(
          'Écrire',
          () => {
            if (t.value.trim()) c.chat.push(['Vous', M.hh(), t.value.trim()]);
            fait();
          },
          { c: 'mini' },
        ),
      ),
      c.chat.length
        ? div(
            'log-container',
            div(
              'log',
              div(
                'log-content',
                c.chat.map(([q, hr, x]) => ligneR({ h: hr, t: `${q} : ${x}`, moi: q === 'Vous' })),
              ),
            ),
          )
        : null,
    );
  return { n, va: 'dehors' };
};
function rose() {
  const bl = M.bloque(M.ici()),
    d = div('rose');
  for (const [t, dx, dy, k] of DIR) {
    const v = carte.get(cle(J.x + dx, J.y + dy)),
      x = bouton(t, () => S.bouge(dx, dy), { c: 'mini ' + k, cle: 'dir' + k });
    x.title = `Aller au ${t} pour 1 PA`;
    if (!v || bl || J.pa < 1) {
      x.disabled = true;
      x.title = !v ? 'Fin de la carte' : bl ? 'Les zombies bloquent la zone' : 'Plus de PA';
    }
    S.lie?.(x, v);
    d.append(x);
  }
  return d;
}

/* ---------- Lieux ouverts par les chantiers ---------- */
const titreP = (t) => el('h1', 'page-head', t),
  barreV = (c, n, t) => {
    const b = div(c === 'vote' ? 'vote-bar' : 'watchtower-prediction-bar'),
      f = div(c === 'vote' ? 'vote-progress' : 'watchtower-prediction-progress');
    f.style.width = n + '%';
    b.append(f);
    if (t) {
      const x = div('watchtower-prediction-text', t);
      x.style.width = n + '%';
      b.append(x);
    }
    return b;
  };
const tourReelle = () => {
  if (!T.tour) return [petit(jamaisLu('tour') ? 'Lecture de la tour de guet…' : '')];
  const bloc = (o, t) =>
      [
        t ? el('strong', '', t) : null,
        ...o.mots.filter((m) => m !== t).map((m) => (o.ab ? p(m) : div('note note-critical', m))),
        o.ab ? ajout(div('estim'), [val(`${o.ab[0]} – ${o.ab[1]}`), ' ', img('g_small_zombie', 'zombies')]) : null,
        o.q != null
          ? div('watchtower-prediction small', p('Qualité de l’estimation :'), barreV('tour', o.q, `${o.q}%`))
          : null,
      ].filter(Boolean),
    va = (o, t, non) =>
      o.bouton
        ? actions(
            REEL.extension && o.peut
              ? lien(t, () => versJeu('tour'))
              : petit(o.peut ? `${t} : sur la page du jeu.` : non),
          )
        : null,
    [a, b] = T.tour;
  return [
    div(
      'block watchtower',
      div('center', ...bloc(a)),
      va(a, 'Améliorer l’estimation dans le jeu', 'Vous ne pouvez pas (ou plus) améliorer l’estimation aujourd’hui.'),
    ),
    div(
      'block',
      div('center', ...bloc(b, 'Attaque du lendemain')),
      va(b, 'Calculer l’attaque de demain dans le jeu', ''),
    ),
  ];
};
P.tour = () => {
  const q = Math.min(100, Math.round((T.estimations / 24) * 100)),
    [a, b] = T.attaque;
  return {
    n: [
      titreP('Tour de guet'),
      aide(
        'La tour de guet construite en ville permet d’obtenir une estimation de l’attaque de ce soir. ',
        ['La qualité de l’estimation dépend directement du nombre de citoyens qui auront pris le temps de venir ici'],
        '.',
        fini('Scanner') ? ' L’estimation est améliorée par le Scanner.' : '',
      ),
      ...(REEL.actif
        ? tourReelle()
        : [
            div(
              'block watchtower',
              div(
                'center',
                p('Si nos estimations tombent juste, nous devrions être attaqués par environ :'),
                ajout(div('estim'), [val(`${a} – ${b}`), ' ', img('g_small_zombie', 'zombies')]),
              ),
              div('watchtower-prediction small', p('Qualité de l’estimation :'), barreV('tour', q, `${q}%`)),
              q >= 100
                ? petit('Il s’agit de la meilleure estimation que nous puissions avoir pour cette attaque.')
                : null,
              actions(
                bouton(
                  'Scruter les environs',
                  () => {
                    J.estime = true;
                    T.estimations++;
                    const m = (a + b) / 2;
                    T.attaque = [Math.round(a + (m - a) * 0.12), Math.round(b - (b - m) * 0.12)];
                    fait('Merci. L’estimation est un peu plus précise.');
                  },
                  { non: J.estime && 'Vous avez déjà donné votre estimation aujourd’hui' },
                ),
              ),
            ),
            div(
              'block',
              div(
                'center',
                el('strong', '', 'Attaque du lendemain'),
                div(
                  'note note-critical',
                  fini('Planificateur')
                    ? 'Il faut d’abord calculer l’estimation du jour pour calculer celle du lendemain.'
                    : 'Nous ne disposons pas de la technologie suffisante pour évaluer l’attaque du lendemain.',
                ),
              ),
            ),
          ]),
    ],
  };
};
P.atelier = () => {
  const pa = M.paAtelier(),
    it = (k) => div('objl', img('o_' + O[id(k)].i, ''), el('span', '', nomO(k)));
  return {
    l: 'gros',
    n: [
      titreP('Atelier'),
      ajout(div('note note-critical'), [
        img('g_small_warning', ''),
        ' Attention à ne pas produire de ',
        el('strong', '', 'ressources inutiles'),
        ' pour la ville ! Dans le doute, renseignez-vous sur le ',
        lien('forum', () => ouvre('forum')),
        '…',
      ]),
      div(
        'row-table workshop',
        div(
          'row-flex header bottom',
          div('padded cell q', 'Stock'),
          div('padded cell o', 'Matériau'),
          div('padded cell f', ''),
          div('padded cell o', 'Objet obtenu'),
          ajout(div('padded cell b'), ['Agir (', div('ap', String(pa)), ')']),
        ),
        M.RECETTES.map(([a, r]) => {
          const m = M.combien(banque, a),
            t = Array.isArray(r);
          return div(
            'row-flex recipe',
            div('padded cell q', String(m)),
            div('padded cell o', it(a)),
            div('padded cell f', img('g_small_next', 'devient')),
            div(
              'padded cell o',
              t
                ? [
                    el('small', '', 'Objet aléatoire'),
                    div(
                      'res',
                      r.map(([k]) => Object.assign(img('o_' + O[id(k)].i, nomO(k)), { title: nomO(k) })),
                    ),
                  ]
                : it(r),
            ),
            div(
              'padded cell b',
              bouton(
                'Transformer',
                () => {
                  if (!paye(pa)) return;
                  M.retire(banque, a);
                  const k = t ? M.tire(r) : r;
                  M.ajoute(banque, k);
                  note('atelier', `Vous avez transformé ${nomO(a)} en ${nomO(k)}.`);
                  S.banque();
                  fait(`${nomO(a)} devient : ${nomO(k)}.`);
                },
                { pa, cle: 'r' + a, non: !m && 'Aucun en banque' },
              ),
            ),
          );
        }),
      ),
      aide(
        'L’atelier permet la fabrication de ',
        ['matériaux de construction avancés'],
        ', nécessaires pour certains chantiers en ville. Les objets à transformer sont à placer directement dans la Banque de la ville.',
        M.combien(banque, 'saw_tool') ? ' La Scie à métaux de la banque retire 1 PA.' : '',
        fini('Manufacture') ? ' La ville possède une manufacture.' : '',
      ),
      registre('Registre de l’Atelier', 'atelier'),
      null,
    ],
  };
};
P.decharge = () => {
  const pa = fini('Décharge organisée') ? 0 : 1,
    jete = (T.jete ||= {}),
    dfo = (k) => {
      const c = O[id(k)].c;
      return c === 'Armor' ? 4 : (c === 'Weapon' || c === 'Food') && ch('Décharge publique').niv > 0 ? 2 : 1;
    },
    D = M.defense().total;
  const L = [...new Set([...banque.map(([k]) => k), ...Object.keys(jete)])]
    .filter((k) => !['water', 'soul_blue'].includes(k))
    .sort((a, b) => dfo(b) - dfo(a) || nomO(a).localeCompare(nomO(b)));
  return {
    l: 'gros',
    n: [
      titreP('Décharge publique'),
      aide(
        'À la Décharge, vous pouvez jeter les objets de la banque pour améliorer temporairement les défenses de la ville. Ce bonus défensif disparaîtra à minuit, après l’attaque.',
      ),
      pa ? ajout(div('help'), [val('Attention'), ' : chaque action vous coûte ', div('ap', String(pa)), '.']) : null,
      div(
        'centre',
        div(
          'badge center',
          div('small', 'Ville'),
          div('defense', el('strong', '', `+ ${T.decharge}`)),
          div('defense', el('span', '', `Total : ${D}`)),
        ),
      ),
      div(
        'row-table dech',
        div(
          'row-flex header',
          div('padded cell o', 'Objet'),
          div('padded cell q', 'Stock'),
          div('padded cell d', 'Défense'),
          div('padded cell b', ''),
        ),
        L.map((k) => {
          const n = M.combien(banque, k),
            j = jete[k] || 0,
            d = dfo(k);
          return div(
            'row-flex v-center',
            div('padded cell o', div('objl', img('o_' + O[id(k)].i, ''), el('span', '', nomO(k)))),
            div('padded cell q', div('small', `Banque : ${n}`), div('small', `Décharge : ${j}`)),
            div('padded cell d', div('defense', `+${d}`)),
            div(
              'padded cell b',
              bouton(
                'Installer',
                () => {
                  if (pa && !paye(pa)) return;
                  M.retire(banque, k);
                  jete[k] = j + 1;
                  T.decharge += d;
                  note('chantier', `Vous avez jeté ${nomO(k)} à la décharge.`);
                  S.banque();
                  fait(`${nomO(k)} : jeté.`);
                },
                {
                  pa,
                  cle: 'j' + k,
                  conf: `Jeter « ${nomO(k)} » à la décharge${pa ? ' pour 1 PA' : ''} ?`,
                  non: !n && 'Aucun en banque',
                },
              ),
              j
                ? bouton(
                    'Récupérer',
                    () => {
                      if (pa && !paye(pa)) return;
                      if (!--jete[k]) delete jete[k];
                      T.decharge -= d;
                      M.ajoute(banque, k);
                      note('chantier', `Vous avez récupéré ${nomO(k)} à la décharge.`);
                      S.banque();
                      fait(`${nomO(k)} : récupéré.`);
                    },
                    { pa, cle: 'g' + k },
                  )
                : null,
            ),
          );
        }),
      ),
      null,
    ],
  };
};
P.veille = () => {
  const V = citoyens.filter((c) => c.vivant && c.veille),
    m = moi(),
    max = [10, 20, 40, 40][ch('Chemin de ronde').niv],
    [a, b] = T.attaque,
    va = (oui) => () => {
      m.veille = oui;
      note('chantier', oui ? 'Vous participez à la veille.' : 'Vous avez quitté la veille.');
      fait(oui ? 'Votre nom est sur la liste. Votre risque de mourir : environ 5 %.' : 'Vous dormirez chez vous.');
    };
  return {
    l: 'gros',
    n: [
      div('row', div(`cell rw-12 town-banner town-banner-door-${T.porte ? 'open' : 'closed'} night`)),
      div(
        'row-flex wrap town-summary',
        rang(
          'g_small_def',
          'Défenses ville',
          val(M.defense().total),
          ' (',
          lien('Voir le détail', () => ouvre('apercu')),
          ')',
        ),
        rang(
          'g_small_zombie',
          'Attaque estimée',
          val(`${a} – ${b}`),
          ' (',
          lien('Voir le détail', () => ouvre('tour')),
          ')',
        ),
      ),
      ajout(div('help'), [
        ajout(el('p'), [
          'La place sur les remparts est limitée : ',
          el('strong', '', `${V.length} / ${max}`),
          ' veilleurs sont inscrits.',
        ]),
        m.veille
          ? p('Finalement être veilleur vous effraie ? Alors n’hésitez pas un seul instant :')
          : ajout(el('p'), [
              'Vous aussi, défendez la ville ce soir ! Rejoignez ',
              el('strong', '', 'l’équipe des Veilleurs'),
              ' !',
            ]),
        bouton(m.veille ? 'Finalement j’ai trop peur…' : 'Je veux devenir veilleur !', va(!m.veille), {
          cle: 'veille',
          c: 'mini',
          non: !m.veille && V.length >= max && 'Plus de place',
        }),
      ]),
      tableC(V, (c) => `10${c.metier === 'guardian' ? ' + 5' : ''}`),
      rang('g_small_zombie', 'Total des zombies qui peuvent mourir ce soir', val(V.length * 10)),
      null,
    ],
    va: 'rempart',
  };
};
P.catapulte = (a = {}) => {
  const resp = moi().role === 'cata',
    pa = fini('Catapulte calibrée') ? 2 : 4,
    qui = citoyens.find((c) => c.role === 'cata' && c.vivant);
  return {
    l: 'gros',
    n: [
      titreP('Catapulte'),
      aide(
        [
          'La catapulte est un outil vraiment très puissant permettant d’envoyer dans un secteur du désert n’importe quel objet.',
        ],
        ' Pratique pour les ravitaillements à distance… ou pour aplatir quelques zombies à l’impact. Notez qu’il arrive parfois que la catapulte manque sa cible et envoie l’objet dans une zone voisine… ',
        [
          resp
            ? 'Vous êtes responsable de la catapulte !'
            : qui
              ? `Responsable : ${qui.nom}.`
              : 'La ville n’a élu aucun responsable.',
        ],
        ` L’activer coûte ${pa} PA.`,
      ),
      carteG({ cible: a.c, clic: (c) => ouvre('catapulte', { ...a, c: [c.x, c.y] }, true) }),
      boite(
        a.c
          ? rang('g_map_pin', `Cible : ${M.nomCase(carte.get(cle(...a.c)))}`)
          : petit('Choisissez une case sur la carte.'),
        choix(
          [['', 'Objet de la banque à envoyer'], ...banque.map(([k]) => [k, nomO(k)])],
          a.k || '',
          (v) => ouvre('catapulte', { ...a, k: v }, true),
          'Objet',
        ),
        actions(
          bouton(
            'Catapulter',
            () => {
              if (!paye(pa)) return;
              M.retire(banque, a.k);
              const c = carte.get(cle(...a.c));
              M.ajoute(c.sol, a.k);
              note('chantier', `Vous avez catapulté ${nomO(a.k)} vers ${M.nomCase(c)}.`);
              S.banque();
              S.tir(c);
              fait(`${nomO(a.k)} s’envole vers ${M.nomCase(c)}.`);
            },
            {
              pa,
              conf: 'Envoyer cet objet ? Il ne reviendra pas tout seul.',
              non: !resp ? 'Réservé au responsable' : !a.c ? 'Choisissez une case' : !a.k && 'Choisissez un objet',
            },
          ),
        ),
      ),
      null,
      null,
    ],
  };
};
P.piege = () => ({
  n: [
    banniere('fond_trap', 'Système de Pièges des Apprivoiseurs'),
    boite(
      petit('Réservé aux Apprivoiseurs. Un appât posé le soir peut attirer un animal au matin.'),
      actions(
        bouton(
          'Appâter',
          () => {
            M.retire(J.sac, 'meat');
            fait('Le piège est armé.');
          },
          {
            non:
              moi().metier !== 'tamer'
                ? 'Réservé aux Apprivoiseurs'
                : !M.combien(J.sac, 'meat') && 'Il vous faut un appât',
          },
        ),
      ),
    ),
    null,
  ],
  va: 'chantier',
  arg: ch('Système de Pièges des Apprivoiseurs'),
});
P.roles = () => {
  const V = citoyens.filter((c) => c.vivant && c !== moi() && !c.banni);
  return {
    n: [
      div('row', div('cell rw-12 town-banner town-banner-houses')),
      aide('Le rôle s’ajoute au métier. ', ['Il est donné par un vote de la ville.']),
      [
        ['shaman', 'Chaman', true, 'role_shaman'],
        ['guide', 'Guide de l’Outre-Monde', fini("Plateforme d'observation"), 'role_guide'],
        ['cata', 'Responsable de la Catapulte', fini('Catapulte primitive'), 'role_cata'],
      ].map(([k, t, ok, ic]) => {
        const q = citoyens.find((c) => c.role === k && c.vivant);
        return partie(
          t,
          ic,
          !ok
            ? petit('Le chantier nécessaire n’est pas construit.')
            : q
              ? rang(null, div('noms', nomC(q)), val(M.metierDe(q)))
              : [
                  petit('Ce rôle est libre : un vote est ouvert.'),
                  div(
                    'row-table citizens-votes-list',
                    div('row-flex header', div('padded cell o', 'Citoyens'), div('padded cell b right', 'Actions')),
                    V.map((c) =>
                      div(
                        'row-flex v-center' + (J.roles[k] === c.nom ? ' me' : ''),
                        div('padded cell o', nomC(c), ` ${M.metierDe(c)}`),
                        div(
                          'padded cell b right',
                          J.roles[k]
                            ? J.roles[k] === c.nom
                              ? 'Votre vote'
                              : null
                            : bouton(
                                'Voter',
                                () => {
                                  J.roles[k] = c.nom;
                                  fait(`Vous avez voté pour ${c.nom}.`);
                                },
                                { c: 'mini', cle: 'vr' + k + c.nom },
                              ),
                        ),
                      ),
                    ),
                  ),
                ],
          ok && q ? null : null,
        );
      }),
      null,
    ],
    va: 'apercu',
  };
};
P.cimetiere = () => ({
  n: [
    tete('Cimetière', 'c_small_cemetery'),
    boite(
      citoyens
        .filter((c) => !c.vivant)
        .sort((a, b) => b.jourMort - a.jourMort)
        .map((c) => rang('g_death', nomC(c), val(c.jourMort ? `Jour ${c.jourMort}` : ''), c.cause || '')),
    ),
    fini('Cimetière cadenassé')
      ? boite(rang('g_small_def', 'Défense apportée par les morts', val(M.defCh(ch('Cimetière cadenassé')))))
      : null,
    null,
  ],
});
P.registre = () => ({
  l: 'journal',
  n: [tete('Registre de la ville', 'g_small_archive', el('span', 'mespa', `Jour ${J.jour}`)), registreFiltre()],
  va: 'apercu',
});

/* ---------- Gazette, forum, liens ---------- */
const ROLES = { shaman: 'Chaman', guide: 'Guide de l’Outre-Monde', cata: 'Responsable de la Catapulte' };
const versNom = (n) => {
  const c = citoyens.find((x) => x.nom === n);
  return c ? vif(el('span', 'qui', n), () => (c.vivant ? ouvre('visite', c) : ouvre('cimetiere'))) : el('span', '', n);
};
const avecNoms = (t) => {
  const x = el('p'),
    R = new RegExp(
      `(?<!\\p{L})(${citoyens
        .map((c) => c.nom)
        .filter((n) => n !== 'Vous')
        .join('|')})(?!\\p{L})`,
      'gu',
    );
  let i = 0;
  for (const m of t.matchAll(R)) {
    x.append(t.slice(i, m.index), versNom(m[1]));
    i = m.index + m[1].length;
  }
  x.append(t.slice(i));
  return x;
};
const ident = (e, i) => {
  e.id = i;
  return e;
};
P.gazette = () => {
  if (!M.GAZ.length)
    return { l: 'gros', n: [tete('Gazette'), boite('Le portail n’a pas encore lu la gazette de cette partie.')] };
  const g = M.GAZ[0],
    dehorsM = g.o || [],
    entres = g.ouverte ? g.z : Math.max(0, g.z - g.d),
    nm = g.m.length + dehorsM.length,
    sw = ident(el('input'), 'gazette-switch');
  sw.type = 'checkbox';
  sw.setAttribute('aria-label', 'Retourner la gazette');
  const suite = (L) => L.flatMap((n, i) => [i ? ', ' : '', versNom(n)]),
    batons = [];
  for (let k = g.j; k > 0; k -= 5)
    batons.push(div(`tally tally-${k >= 5 ? `5-${1 + ((g.j + batons.length) % 3)}` : k}`));
  const titre = ident(div('', `${M.VILLE} (${g.j})`), 'gazette-headline'),
    compte = Object.assign(ident(div('', batons), 'gazette-tally'), { title: `Eh oui… ${g.j} jours` });
  const recto = ident(
    div(
      'newspage',
      titre,
      ident(div('', g.p.map(avecNoms), ident(div('', '- Le Corbeau'), 'gazette-signature')), 'gazette-content'),
      ident(
        div(
          '',
          ident(
            div(
              'death',
              div('death-category', g.m.length ? `Mort en ville (${g.m.length}) :` : 'Mort en ville :'),
              g.m.length ? suite(g.m) : 'Aucun !',
            ),
            'gazette-death-inside',
          ),
          dehorsM.length
            ? ident(
                div('death', div('death-category', `Autres victimes (${dehorsM.length}) :`), suite(dehorsM)),
                'gazette-death-outside',
              )
            : null,
        ),
        'gazette-deaths',
      ),
      compte,
    ),
    'newspage-front',
  );
  const nb = (n, t) => [el('span', 'count', n), ' ' + t],
    verso = ident(
      div(
        'newspage',
        ident(
          div(
            'row ' + (g.ouverte ? 'opened' : 'closed'),
            div('nightstat nightstat-attack', nb(g.z, 'Zombies')),
            div(
              'nightstat nightstat-defense',
              nb(g.d, 'Défenses'),
              g.ouverte ? el('span', 'invasion', 'La porte est ouverte !') : null,
              entres ? el('span', 'invasion', `${entres} zombie${entres > 1 ? 's sont entrés' : ' est entré'}.`) : null,
            ),
            div(
              'nightstat nightstat-deaths',
              nm ? nb(nm, nm > 1 ? 'Morts' : 'Mort') : el('span', 'count', 'Aucun mort !'),
            ),
          ),
          'gazette-attack',
        ),
      ),
      'newspage-back',
    );
  const elus = citoyens.filter((c) => c.role && c.vivant && ROLES[c.role]),
    bascule = ident(div(''), 'gazette-switcher'),
    lb = el('label', 'button', 'Retourner');
  lb.htmlFor = 'gazette-switch';
  bascule.append(lb);
  requestAnimationFrame(() => {
    const l = (titre.parentElement?.clientWidth || 370) * 0.9;
    if (titre.clientWidth > l) titre.style.transform = `scaleX(${l / titre.clientWidth})`;
  });
  return {
    l: 'journal',
    n: [
      sw,
      div('saison', 'Saison 19'),
      ident(div('', recto, verso), 'gazette'),
      bascule,
      elus.length
        ? [
            ident(el('h5', '', 'Conseil de Ville'), 'gazette-role-title'),
            ident(
              div(
                '',
                elus.map((c) => {
                  const x = el('p');
                  x.append(
                    img('x_small_middot', '•'),
                    ` ${M.acc(c, 'Le', 'La')} `,
                    el('strong', '', ROLES[c.role]),
                    ' de la ville est ',
                    versNom(c.nom),
                  );
                  return x;
                }),
              ),
              'gazette-role-list',
            ),
          ]
        : null,
      registreFiltre(),
    ],
    va: 'rien',
  };
};
let filtre = new Set(),
  cherche = '',
  outilF = '',
  nonLus = false,
  repond = null;
const TAGS = { Aide: 'ca054d', Event: '43aa8b', RP: 'd4a373', Officiel: 'aa0000', Orga: 'ff8c00' },
  etiq = (t) => {
    const s = el('span', 'float-right thread-tag', t);
    s.style.background = '#' + (TAGS[t] || '00000030');
    return s;
  };
const quandF = (j, h) => (j === J.jour ? `aujourd’hui à ${h}` : j === J.jour - 1 ? `hier à ${h}` : `jour ${j} à ${h}`);
const btnF = (i, t, f, texte, c = '') => {
  const b = vif(div('forum-button' + c, img(i, ''), texte ? ' ' + texte : null), f);
  b.setAttribute('aria-label', t);
  b.dataset.cle = 'f' + t;
  return texte ? b : bulle(b, () => [t], 'normal');
};
const sansBal = (t) => t.replace(/\[\/?\w+\]/g, '');
const ecrit = (t) => {
  const c = el('div', 'forum-post-content');
  t.split(/(\[b\].*?\[\/b\]|\[i\].*?\[\/i\]|\[quote\][\s\S]*?\[\/quote\]|\n)/).forEach((x) => {
    const m = x.match(/^\[(b|i|quote)\]([\s\S]*)\[\/\1\]$/);
    c.append(
      x === '\n'
        ? el('br')
        : m
          ? el({ b: 'strong', i: 'em', quote: 'blockquote' }[m[1]], '', m[2])
          : document.createTextNode(x),
    );
  });
  return c;
};
// Un message, comme dans le jeu : image de profil du joueur, nom, métier, lieu, puis le texte et ses actions
function message(a, j, h, t, l, { neuf, cite, petit: mini, lien: url } = {}) {
  const corb = a === 'Le Corbeau',
    c = citoyens.find((q) => q.nom === a),
    u = c && avatar(c),
    im = div('avatar' + (corb ? 'crow' : ''));
  im.append(corb ? img('y_crow', '') : Object.assign(el('img'), { src: u || Y.y_empty_avatar, alt: '' }));
  const nom = el('span', 'username', a);
  if (c && !dehors() && !mini) {
    vif(nom, () => ouvre('visite', c));
    nom.dataset.cle = 'u' + a + h;
  }
  const note1 =
      c && l && !mini
        ? div(
            'float-right post-note',
            S.imgMet(c),
            ' ',
            img('g_item_map'),
            ' ',
            el('span', '', l === 'd' ? 'Dehors' : 'en ville ou aux portes'),
          )
        : null,
    pied =
      mini || !cite
        ? null
        : div(
            'forum-post-footer',
            ['Lien', 'Copier'].map((x) => {
              const b = vif(el('span', 'action-button', x), () =>
                navigator.clipboard?.writeText(x === 'Lien' ? url : sansBal(t)).then(
                  () => dit('Copié dans le presse-papiers.'),
                  () => refus('La copie n’a pas marché.'),
                ),
              );
              return [b, ' '];
            }),
            vif(el('span', 'action-button', 'Citer'), cite),
            a !== 'Vous' && !corb
              ? [
                  ' ',
                  bulle(
                    vif(ajout(el('span', 'action-button'), [img('y_warning', 'Signaler')]), () =>
                      dit('Dans le vrai portail : la fenêtre de signalement du jeu.'),
                    ),
                    () => ['Signaler ce message'],
                    'normal',
                  ),
                ]
              : null,
          );
  return div(
    'forum-post' +
      (mini ? ' forum-post-small' : '') +
      (neuf ? ' forum-post-new' : '') +
      (corb ? ' forum-post-variant-crow' : ''),
    div(
      'forum-post-header' + (corb ? ' header-variant-crow' : ''),
      el('i', '', quandF(j, h)),
      note1,
      im,
      nom,
      c?.role ? ajout(el('span', 'small'), [' ', el('i', '', M.roleDe(c))]) : null,
    ),
    mini ? ecrit(sansBal(t).slice(0, 260)) : ecrit(t),
    pied,
  );
}
function listeForum(actif) {
  const L = div('sujets'),
    trouve = (s) =>
      (!filtre.size || filtre.has(s.tag)) &&
      (!nonLus || M.nonLus(s)) &&
      (!cherche || (s.t + s.m.map((m) => m[0] + m[3]).join(' ')).toLowerCase().includes(cherche.toLowerCase()));
  const un = (s) => {
    const nl = M.nonLus(s),
      d = s.m[s.m.length - 1],
      n = s.m.length - 1,
      b = vif(
        div(
          'row-flex stretch forum-thread' + (nl ? ' forum-thread-unread' : '') + (actif === s ? ' selected' : ''),
          div('padded cell factor-0 rw-1 status'),
          div('padded cell factor-0 rw-8 title', div('', s.tag ? etiq(s.tag) : null, s.t)),
          div('padded cell factor-0 rw-3 right count', div('nbPost', n ? String(n) : ''), div('author', d[0])),
        ),
        () => {
          repond = null;
          ouvre('sujet', s, 'garde');
        },
      );
    b.dataset.cle = 's' + s.i;
    return b;
  };
  const bloc = (ic, t, fa, X) => [
      div(`forum-note thread-list-fa-${fa}`, ajout(el('b'), [img(ic, ''), ' ', t]), el('span', '', 'Rép.')),
      X,
    ],
    sep = (t) => div('row forum-separator', div('cell rw-12 padded-small', t));
  const lignes = () => {
    const V = M.FORUM.filter(trouve),
      R = [],
      E = V.filter((s) => s.ep),
      jr = new Map();
    if (E.length) R.push(...bloc('y_pin3', 'Sujets épinglés', 'thumbtack', E.map(un)));
    for (const s of V.filter((x) => !x.ep)) {
      const j = s.m[s.m.length - 1][1];
      if (!jr.has(j)) jr.set(j, []);
      jr.get(j).push(s);
    }
    const X = [];
    for (const [j, Q] of [...jr].sort((a, b) => b[0] - a[0]))
      X.push(sep(j === J.jour ? 'Aujourd’hui' : j === J.jour - 1 ? 'Hier' : `Jour ${j}`), ...Q.map(un));
    if (X.length) R.push(...bloc('y_small_rp', 'Sujets', 'scroll', X));
    if (!R.length) R.push(petit('Aucun sujet.'));
    return R.flat();
  };
  const peint = () => L.replaceChildren(...lignes());
  peint();
  const ou = (k) => () => {
    outilF = outilF === k ? '' : k;
    encore();
    $('#corps .forum-recherche input')?.focus();
  };
  let tiroirF = null;
  if (outilF === 'filtre') {
    const C = new Set(filtre),
      nl = el('input');
    nl.type = 'checkbox';
    nl.checked = nonLus;
    const cas = (e, t) => ajout(el('label'), [e, ' ', t]);
    tiroirF = el('form', 'forum-filter-list');
    tiroirF.onsubmit = (e) => {
      e.preventDefault();
      filtre = C;
      nonLus = nl.checked;
      outilF = '';
      encore();
    };
    ajout(tiroirF, [
      cas(nl, 'Sujets non lus'),
      ['Aide', 'Event', 'RP', 'Officiel', 'Orga', 'Débat'].map((t) => {
        const i = el('input');
        i.type = 'checkbox';
        i.checked = C.has(t);
        i.onchange = () => {
          if (i.checked) C.add(t);
          else C.delete(t);
        };
        const s = etiq(t);
        s.classList.remove('float-right');
        return cas(i, s);
      }),
      div(
        'boutons',
        bouton('Appliquer', () => {}, { c: 'mini' }),
        bouton(
          'Réinitialiser',
          (e) => {
            e.preventDefault();
            filtre = new Set();
            nonLus = false;
            outilF = '';
            encore();
          },
          { c: 'mini' },
        ),
      ),
    ]);
  }
  if (outilF === 'recherche') {
    const q = champ('Rechercher un message', cherche, 40, 'search');
    q.oninput = () => {
      cherche = q.value;
      peint();
    };
    tiroirF = div('forum-recherche', q);
  }
  return div(
    'cell padded rw-5 rw-md-12 forum-liste',
    div(
      'forum-control',
      div(
        'forum-button-bar',
        btnF('y_back', 'Retour', () => enArriere()),
        btnF('y_refresh', 'Actualiser la liste des sujets', () => {
          dit('Le forum est à jour.');
          encore();
        }),
        btnF('y_filter', 'Filtrer les sujets', ou('filtre'), '', filtre.size || nonLus ? ' actif' : ''),
        btnF('y_search', 'Rechercher un message', ou('recherche'), '', cherche ? ' actif' : ''),
        btnF('y_edit', 'Nouveau sujet', () => ouvre('nouveau', null, 'garde')),
      ),
    ),
    tiroirF,
    L,
  );
}
function editeur(t0, envoie, mot, annule) {
  const t = el('textarea');
  t.value = t0;
  t.placeholder = 'Votre message';
  t.maxLength = 16384;
  const ap = div('apercu'),
    bal = (b) => {
      const [a, z] = [t.selectionStart, t.selectionEnd];
      t.setRangeText(`[${b}]${t.value.slice(a, z)}[/${b}]`, a, z, 'end');
      t.focus();
      t.oninput();
    };
  t.oninput = () => {
    ap.replaceChildren(...(t.value ? [petit('Aperçu'), div('forum-post', ecrit(t.value))] : []));
  };
  t.oninput();
  return div(
    'editeur',
    div(
      'f-outils',
      bouton('G', () => bal('b'), { c: 'mini' }),
      bouton('I', () => bal('i'), { c: 'mini' }),
      bouton('Citation', () => bal('quote'), { c: 'mini' }),
    ),
    t,
    ap,
    actions(
      bouton(
        mot,
        () => {
          if (t.value.trim().length < 2) return refus('Le message est trop court.');
          envoie(t.value.trim());
        },
        { i: 'y_edit' },
      ),
      annule ? bouton('Annuler', annule) : null,
    ),
  );
}
const cadreF = (actif, ...droite) => {
  const u = ident(el('ul', 'flex-tabs plain no-top-margin no-bottom-margin'), 'forum-list');
  [
    [
      'v',
      'y_door_closed',
      `Forum de ${M.VILLE}`,
      () => {
        repond = null;
        ouvre('forum', null, 'garde');
      },
    ],
    ['m', 'y_small_world', 'Forums Monde', () => dit('Dans le vrai portail : les forums Monde du jeu s’ouvrent.')],
  ].forEach(([k, i, t, f]) => {
    const li = el('li', 'tab' + (k === 'v' ? ' selected' : '')),
      b = vif(div('tab-link', img(i, ''), ' ', t), f);
    b.dataset.cle = 'fo' + k;
    li.append(b);
    u.append(li);
  });
  return {
    l: 'forum' + (actif || droite[1] ? ' lit' : ''),
    n: [u, div('row forum-cadre', listeForum(actif), ident(div('cell padded rw-7 rw-md-12', droite), 'forum-content'))],
  };
};
const enteteF = (t, ...x) =>
  div(
    'forum-control',
    div(
      'forum-header-bar',
      btnF(
        'y_back',
        'Retour à la liste',
        () => {
          repond = null;
          ouvre('forum', null, 'garde');
        },
        '',
        ' etroit',
      ),
      img('y_thread', ''),
      ' ',
      el('span', '', t),
    ),
    x.length ? div('row-flex wrap stretch', x) : null,
  );
P.sujet = (s) => {
  const deja = s.vu;
  s.vu = s.m.length;
  const N = s.m.length,
    pages = Math.max(1, Math.ceil(N / 10)),
    msgs = div(
      'forum-posts',
      s.m.map(([a, j, h, t, l], i) =>
        message(a, j, h, t, l, {
          neuf: i >= deja,
          lien: `#sujet-${s.i}-${i + 1}`,
          cite: () => {
            repond = `[quote]${a} : ${sansBal(t)}[/quote]\n`;
            encore();
            $('#corps .editeur textarea')?.focus();
          },
        }),
      ),
    );
  const ecris = () => {
      repond = '';
      encore();
      $('#corps .editeur textarea')?.focus();
    },
    pg = () =>
      div(
        'forum-pages',
        btnF('y_small_prev', 'Première page', () => {}, '', ' inactif'),
        btnF('y_small_moveleft', 'Page précédente', () => {}, '', ' inactif'),
        el('span', '', `Page 1/${pages}`),
        btnF('y_small_move', 'Page suivante', () => {}, '', ' inactif'),
        btnF('y_small_next', 'Dernière page', () => {}, '', ' inactif'),
      );
  const ed =
    repond != null
      ? editeur(
          repond,
          (t) => {
            s.m.push(['Vous', J.jour, M.hh(), t, dehors() ? 'd' : 'v']);
            repond = null;
            s.vu = s.m.length;
            dit('Votre message a été publié.');
            encore();
            S.affiches?.();
          },
          'Répondre',
          () => {
            repond = null;
            encore();
          },
        )
      : null;
  return {
    ...cadreF(
      s,
      enteteF(
        s.t,
        div(
          'cell padded grow-1 left',
          btnF(
            s.ep ? 'y_tickOn' : 'y_tickOff',
            'Épingler',
            () => {
              s.ep = !s.ep;
              fait();
            },
            s.ep ? 'Épinglé' : 'Épingler',
          ),
          btnF(
            s.suivi ? 'y_tickOn' : 'y_tickOff',
            'Suivre',
            () => {
              s.suivi = !s.suivi;
              fait();
            },
            s.suivi ? 'Abonné' : 'Suivre',
          ),
        ),
        div('cell padded grow-1 right', btnF('y_edit', 'Répondre', ecris, 'Répondre')),
      ),
      pg(),
      msgs,
      ed || div('right', btnF('y_edit', 'Répondre en bas', ecris, 'Répondre')),
      null,
    ),
    apres: () => {
      const F = $('#forum-content'),
        x = ed || msgs.querySelector('.forum-post-new');
      if (F && x && page.vu1 !== s) F.scrollTop = x.offsetTop - F.offsetTop - 60;
      page.vu1 = s;
    },
  };
};
P.forum = () =>
  cadreF(
    null,
    div(
      'forum-regles',
      el('h5', '', 'Merci de suivre les règles :'),
      ajout(
        el('ul'),
        ['Faites attention à l’orthographe', 'Restez poli et cordial', 'La publicité est interdite (liens, etc.)'].map(
          (x) => el('li', '', x),
        ),
      ),
    ),
  );
P.nouveau = () => {
  const t = champ('Titre du sujet', '', 64);
  let tag = '';
  return cadreF(
    null,
    enteteF('Nouveau sujet'),
    div(
      '',
      t,
      choix(
        [['', 'Sans étiquette'], ...['Aide', 'Event', 'RP', 'Orga', 'Débat'].map((x) => [x, x])],
        '',
        (v) => {
          tag = v;
        },
        'Étiquette',
      ),
      editeur(
        '',
        (x) => {
          if (t.value.trim().length < 3) return refus('Le titre doit faire au moins 3 signes.');
          const s = {
            t: t.value.trim(),
            a: 'Vous',
            tag,
            m: [['Vous', J.jour, M.hh(), x, dehors() ? 'd' : 'v']],
            i: M.FORUM.length,
            vu: 1,
            suivi: true,
          };
          M.FORUM.push(s);
          S.affiches?.();
          dit('Votre sujet a été publié.');
          page = { nom: 'forum', arg: null };
          ouvre('sujet', s, 'garde');
        },
        'Créer le sujet',
        () => ouvre('forum', null, 'garde'),
      ),
    ),
  );
};
P.ame = () => ({
  n: [
    tete('Mon âme', 's_hasdrunk' && 'g_small_star'),
    boite(
      p(
        'Classement, distinctions, saisons, coalition, amis, réglages : ces pages ne se passent pas dans la ville. Le portail ouvre celles du jeu.',
      ),
    ),
    actions(
      ...['Mon âme', 'Classement', 'Coalition', 'Messagerie', 'Réglages'].map((t) =>
        bouton(t, () => dit(`Dans le vrai portail : la page « ${t} » du jeu s’ouvre.`)),
      ),
    ),
  ],
  va: 'rien',
});
P.aide = () => ({
  n: [
    tete('Aide', 'g_small_help'),
    boite(p('L’aide du jeu, la FAQ et les règles restent celles du site.')),
    actions(
      ...['Aide du jeu', 'Règles', 'Signaler un problème'].map((t) =>
        bouton(t, () => dit(`Dans le vrai portail : la page « ${t} » du jeu s’ouvre.`)),
      ),
    ),
    partie(
      'Se déplacer dans la ville',
      null,
      ...(matchMedia('(pointer: coarse)').matches
        ? [
            ['Tourner autour', 'glisser un doigt'],
            ['Se déplacer', 'glisser deux doigts'],
            ['S’approcher', 'écarter deux doigts'],
            ['Fermer un panneau', 'la croix'],
            ['Dehors et dans une ruine', 'toucher les flèches'],
          ]
        : [
            ['Tourner autour', 'glisser'],
            ['Se déplacer', 'clic droit et glisser'],
            ['S’approcher', 'molette'],
            ['Fermer un panneau', 'Échap'],
            ['Dehors et dans une ruine', 'flèches du clavier'],
          ]
      ).map(([a, b]) => rang(null, a, val(b))),
    ),
  ],
  va: 'rien',
});
P.portail = () => ({
  n: [
    tete('Portail 3D', null),
    boite(p('Ce portail est un script non officiel. Il n’est fait ni par MyHordes ni avec son équipe.')),
    partie(
      'À vos risques',
      'g_small_warning',
      p(
        'Vous utilisez ce portail à vos propres risques. Ses auteurs et contributeurs ne pourront pas être tenus responsables d’une sanction (avertissement, suspension, bannissement), de la perte d’un citoyen, de PA ou d’objets, ni de toute autre conséquence de son utilisation, dans les limites permises par la loi.',
      ),
      p(
        'Le portail est écrit pour respecter les règles des scripts de MyHordes, mais il n’est pas validé par l’équipe du jeu, qui reste seule à décider. En cas de doute, n’utilisez pas l’extension.',
      ),
    ),
    partie(
      'Ce qu’il fait',
      'f_done',
      p('Il lit les pages du jeu que vous pouvez déjà lire, et les montre autrement.'),
      p(
        'Les boutons sont ceux du jeu : c’est vous qui cliquez, et le jeu qui agit, avec les mêmes coûts et les mêmes confirmations.',
      ),
      p('Il garde dans son menu un lien vers l’affichage classique du jeu.'),
    ),
    partie(
      'Ce qu’il ne fait jamais',
      'g_small_warning',
      p('Il ne joue pas à votre place, n’enchaîne pas d’actions et ne reçoit aucun ordre de l’extérieur.'),
      p('Il n’envoie à personne vos messages, le forum, vos données ni un rôle secret.'),
      p(
        'Du forum, il ne lit que les titres des sujets de votre ville, quand vous l’ouvrez, pour le tableau de la place. Ils restent dans votre navigateur.',
      ),
      p('Il ne demande aucune page ni donnée au jeu de lui-même : il lit celles que vous ouvrez.'),
    ),
    partie(
      'Crédits',
      null,
      petit(
        'Personnages : Microsoft Rocketbox (MIT). Marche des zombies : 100STYLE, Ian Mason (CC BY 4.0). Matières : Poly Haven (CC0). Polices : Nunito, Courier Prime et Rye (SIL OFL 1.1), Special Elite (Apache 2.0). Images et textes du jeu : MyHordes (CC BY-NC-SA).',
      ),
    ),
    partie(
      'Un bug, une idée ?',
      null,
      ajout(p('Écrivez-le sur GitHub, la page du projet : '), [
        lienBug(),
        '. Le ticket est public : n’y mettez ni pseudo, ni message du jeu, ni capture qui en montre.',
      ]),
    ),
    actions(bouton('Réglages d’affichage', () => ouvre('affichage'))),
  ],
  va: 'rien',
});
/* ---------- Nouveautés ---------- */
P.nouveautes = (versions) => ({
  n: [
    tete('Nouveautés du Portail 3D', null),
    ...(versions?.length ? versions : NOUVEAUTES).flatMap(({ v, quoi }) =>
      quoi.map(([titre, L], i) =>
        partie(
          i ? titre : `Version ${v} : ${titre.toLowerCase()}`,
          null,
          ajout(
            el('ul', 'puces'),
            L.map((t) => el('li', '', t)),
          ),
        ),
      ),
    ),
    petit('Script non officiel, sans lien avec l’équipe de MyHordes. Cette page se relit depuis « Affichage ».'),
    actions(bouton('Fermer', () => ferme())),
  ],
  va: 'rien',
});
// Une fois après une mise à jour. Dans un bâtiment, on attend : la prochaine ouverture de la 3D la montrera
export function annonceNouveautes() {
  if (!REEL.extension || J.lieu === 'ruine' || REEL.sortRuine) return;
  const L = aLire(__VERSION__);
  if (L.length) ouvre('nouveautes', L);
}
/* ---------- Réglages d'affichage ---------- */
export const coche = (t, v, f) => {
  const l = el('label', 'coche'),
    i = el('input');
  i.type = 'checkbox';
  i.checked = v;
  i.dataset.cle = 'co' + t;
  i.onchange = () => {
    f(i.checked);
    garde();
  };
  l.append(i, el('span', '', t));
  return l;
};
P.affichage = () => {
  const quand = (t, k) =>
    rang(
      null,
      t,
      choix(
        QUAND,
        AFF[k],
        (v) => {
          AFF[k] = v;
          garde();
        },
        t,
      ),
    );
  return {
    n: [
      tete('Affichage', null),
      partie(
        'Étiquettes',
        null,
        quand('Lieux de la ville', 'lieux'),
        quand('Ma maison', 'moi'),
        quand('Maisons des autres', 'maisons'),
        quand('Chantiers', 'chantiers'),
        coche('Métier et rôle à côté du nom des joueurs', AFF.metiers, (v) => {
          AFF.metiers = v;
          S.etiqMaisons();
        }),
      ),
      REEL.extension
        ? partie(
            'Mon personnage',
            null,
            rang(
              null,
              'Apparence',
              choix(
                [
                  ['m', 'Homme'],
                  ['f', 'Femme'],
                ],
                monSexe(),
                monSexe,
                'Mon personnage',
              ),
            ),
          )
        : null,
      partie(
        'Image',
        null,
        rang(
          null,
          'Distance d’affichage',
          choix(
            DISTANCES,
            AFF.distance,
            (v) => {
              AFF.distance = v;
              garde();
              S.distance();
            },
            'Distance d’affichage',
          ),
        ),
        petit(
          'Jusqu’où l’on voit l’Outre-Monde. Plus loin demande plus à l’ordinateur ; le mode léger garde la distance normale.',
        ),
        ...S.reglages(),
      ),
      partie(
        'Sons',
        null,
        coche('Bruits de la ville et du désert', AFF.sons, (v) => regleSons(v)),
        rang(null, 'Volume', curseurVolume()),
      ),
      petit('Ces réglages restent dans ce navigateur.'),
      actions(bouton('Nouveautés du portail', () => ouvre('nouveautes'))),
      !REEL.actif
        ? partie(
            'Démo',
            null,
            coche('Découvrir la ville page par page, comme dans l’extension', choixDemo(), retiensChoix),
            ajout(el('p', 'petit'), [
              'Pris en compte au prochain chargement. ',
              lien('Recommencer', () => location.reload()),
            ]),
          )
        : null,
    ],
    va: 'rien',
  };
};
export { P, etatZ };
