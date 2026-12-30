// Le bandeau du haut. Dans l'extension, c'est celui de la page du jeu (extension/bandeau.js et bandeau.css) : on ne
// lui donne que l'état du menu et l'encadré de défense.
// Ailleurs (démo, partie locale), le même balisage que le gabarit du jeu (game.html.twig, Clock.tsx), rempli avec
// ce que l'on a.
import { $, el, img, div, liste, ajout, vif, bulle, bulleEtat, bulleObjet, bullePA, riche, dit } from './ui.js';
import * as M from './jeu.js';
import { J, O, id, nomO } from './jeu.js';
import { REEL, signale } from './partie.js';
import annuaire from '../assets/jeu/build/images/icons/small_archive.dabc70be.gif';
import B from './bulles.json';

customElements.define('hordes-passive-inventory', class extends HTMLElement {}); // sans quoi la feuille du jeu cache cette balise
const R = document.documentElement;
let ouvre,
  objet,
  menu,
  suit,
  tiroir,
  natif = false,
  barre,
  colR = null,
  neuf = true; /* premier message depuis que la 3D est chargée : la page redit ce qu'elle montre */
// Vraie partie : le vrai menu du jeu est-il dans la page ouverte ? Sa place, et le pied de page du jeu, montré ou non
export let vraiMenu = false,
  pied = false;
export const placeMenu = (r) => {
    if (JSON.stringify(r) === JSON.stringify(colR)) return;
    colR = r;
    peint();
  },
  bascule = (v = !pied) => {
    if (v !== pied) {
      pied = v;
      peint();
    }
  };
// La hauteur réelle du bandeau : le menu et les panneaux commencent dessous, quel que soit le nombre de lignes
const place = (bas) => {
  R.style.setProperty('--bandeau', Math.round(bas) + 'px');
  suit();
};
const mesure = () => {
  if (natif) return;
  const b = barre.getBoundingClientRect(),
    g = barre.querySelector('.status-ghoul');
  place(
    barre.parentNode.offsetTop +
      barre.offsetTop +
      Math.max(b.height, g ? g.getBoundingClientRect().bottom + 2 - b.top : 0),
  );
}; // sans tenir compte du glissement de l'exploration
export function installe(o) {
  ({ ouvre, objet, menu, suit, tiroir } = o);
  R.classList.add('portail3d-bandeau');
  const tete = div(''),
    zone = div('game-menu-area', (barre = div('game-bar')));
  tete.id = 'header';
  zone.id = 'gma';
  barre.setAttribute('role', 'navigation');
  $('#bandeau').append(tete, zone);
  new ResizeObserver(mesure).observe(barre);
  if (REEL.extension) {
    const av = REEL.recu;
    REEL.recu = (m) => {
      if (m.quoi === 'bandeau') {
        natif = m.bas > 0;
        document.body.classList.toggle('bandeau-natif', natif);
        if (natif) place(m.bas);
        else mesure();
      } else if (m.quoi === 'menu') menu();
      else if (m.quoi === 'pied') bascule(false);
      else if (m.quoi === 'colonne') {
        vraiMenu = m.la;
        tiroir();
      } else if (m.quoi === 'ouvert') {
        pied = false;
        peint();
      } else if (m.quoi === 'ouvre') ouvre(m.lieu === 'retour' ? (J.lieu === 'ville' ? 'apercu' : 'dehors') : m.lieu);
      av(m);
    };
  }
}
export const versBurger = () =>
  natif ? signale({ quoi: 'foyer' }) : $('.burger-button')?.focus({ preventScroll: true });
const deux0 = (x) => String(Math.floor(x)).padStart(2, '0'),
  heure = (h) => `${Math.floor(h)}:${deux0((h % 1) * 60)}`;
export function horloge() {
  const h = $('#bandeau .town-time');
  if (!h) return;
  const t = heure(J.heure % 24);
  if (h.textContent === t) return;
  h.textContent = t;
  $('#bandeau .attack-time').textContent = '~' + heure(24 - J.heure);
}

// Un clic mène à la page d'aide, comme dans le jeu ; au doigt, le premier appui ouvre la bulle
const versAide = (e, f = () => ouvre('aide')) => {
  e.addEventListener('click', (q) => {
    if (q.pointerType !== 'touch') f();
  });
  e.addEventListener('keydown', (q) => {
    if (q.key === 'Enter') {
      q.stopPropagation();
      f();
    }
  });
  return e;
};
const bulleB = (e, k) =>
  bulle(e, () => [el('p', '', B.bandeau[k][0]), ajout(el('p'), [el('em', '', B.bandeau[k][1])])]);
function points(c, v, max, bul, blesse) {
  const b = el('b', '', v),
    li = el('li');
  b.dataset.value = v;
  li.append(b, el('em', blesse ? 'warning' : '', `/${max}`));
  const u = liste(c, li),
    e = div(c === 'ap' ? 'link' : '', u);
  e.tabIndex = 0;
  e.setAttribute('aria-label', `${B.points[c][0]} : ${v} sur ${max}`);
  bullePA(e, bul || (c !== 'ap' && `<h1>${B.points[c][0]}</h1><em>${B.points[c][1]}</em>`));
  return c === 'ap' ? div('', versAide(e)) : e;
}
function faim(F) {
  const x = el('li', 'status-ghoul' + (F.mort ? ' warning' : ''), F.nom),
    b = div('ghoul-hunger-bar' + (F.mort ? ' warning' : '')),
    i = div('ghoul-hunger-indicator');
  b.style.width = F.v + '%';
  i.style.left = '40%';
  x.append(div('ghoul-hunger-container', div('ghoul-hunger-background', b, i)));
  if (F.mort) {
    const a = el('img');
    a.src = F.alerte;
    a.alt = '';
    x.append(ajout(div('ghoul-message'), [a, ' ' + F.mort]));
  }
  x.tabIndex = 0;
  x.setAttribute('aria-label', `${F.nom} ${F.v} %. ${F.mort}`);
  return bulle(x, () => riche(F.aide));
}

export function peint() {
  const ouvert = document.body.classList.contains('menu');
  signale({ quoi: 'bandeau', menu: ouvert, col: colR, pied, neuf });
  neuf = false;
  if (natif) return;
  const foc = barre.contains(document.activeElement) && document.activeElement.dataset.cle,
    cle = (e, k) => {
      e.dataset.cle = k;
      return e;
    },
    li = (c, t, f, k) => cle(bulleB(vif(ajout(el('li', c), [div('', t)]), f), c), k);
  const burger = cle(vif(ajout(el('li', 'burger-button'), [img('x_burger')]), menu), 'burger');
  burger.setAttribute('aria-label', 'Menu de la ville');
  burger.setAttribute('aria-expanded', ouvert);
  burger.setAttribute('aria-controls', 'tiroir');
  const sac = ajout(
    Object.assign(el('hordes-passive-inventory', 'ul rucksack pointer rucksack_status_union'), {
      id: 'header-rucksack-items',
    }),
    [
      J.sac.flatMap(([k, q]) =>
        Array.from({ length: q }, (_, i) => {
          const x = ajout(el('li', 'item'), [ajout(el('span', 'item-icon'), [img('o_' + O[id(k)]?.i, nomO(k))])]);
          x.setAttribute('aria-label', nomO(k));
          return bulleObjet(
            cle(
              vif(x, (e) => objet(k, e)),
              't' + k + i,
            ),
            k,
          );
        }),
      ),
      Array.from({ length: Math.max(0, J.sacMax + M.combien(J.sac, 'bag') * 2 - M.compte(J.sac)) }, () =>
        el('li', 'free'),
      ),
    ],
  );
  const E =
    J.etats ||
    [
      J.bu ? ['s_hasdrunk', 'A bu'] : ['s_thirst1', 'N’a pas bu'],
      J.mange && ['s_haseaten', 'A mangé'],
      J.blesse && ['s_wound' + J.blesse, 'Blessure : ' + M.PLAIES[J.blesse]],
      J.terreur && ['s_terror', 'Terreur'],
      J.ivre && ['s_hungover', 'Gueule de bois'],
      J.pa === 0 && ['s_tired', 'Fatigue'],
    ].filter(Boolean);
  J.plus?.(E); // démo : les états ajoutés par le god mode
  const etats = versAide(
    liste(
      'status link rucksack_status_union',
      el('li', 'text', 'États'),
      E.map(([i, t, x0, ic]) => {
        const x = el('li', 'status');
        x.append(J.etats ? Object.assign(el('img'), { src: i, alt: t }) : img(i, t));
        x.tabIndex = 0;
        x.setAttribute('aria-label', t);
        return bulleEtat(x, ic || i, t, x0);
      }),
      J.faim ? faim(J.faim) : null,
    ),
  );
  const pts = div(
    'ulcont',
    points('ap', J.pa, J.paMax, J.bullePA, J.blesse),
    (J.points || []).map(([c, v, m, b]) => points(c, v, m, b)),
  );
  const pages = liste(
    'text-menu',
    burger,
    li('forum', 'Forums', () => ouvre('forum'), 'bforum'),
    li('town-news', 'Gazette', () => ouvre('gazette'), 'bgazette'),
    li('soul', 'Votre âme', () => ouvre('ame'), 'bame'),
    li('help', 'Aide', () => ouvre('aide'), 'baide'),
  );
  pages.setAttribute('role', 'menubar');
  const reel = (t) => () => dit(`Dans une vraie partie : ${t}.`),
    sites = vif(
      div(
        'header-directory app-directory closed',
        Object.assign(el('img', 'header-directory-icon'), { src: annuaire, alt: 'Annuaire' }),
      ),
      reel('l’annuaire des sites du jeu'),
    ),
    sortie = vif(div('game-logout', el('a')), reel('la déconnexion du jeu'));
  sites.setAttribute('aria-label', 'Annuaire');
  sortie.setAttribute('aria-label', 'Se déconnecter');
  $('#bandeau > #header').replaceChildren(
    sites,
    div(
      'game-clock',
      div('town-name', M.VILLE),
      div('town-day', el('span', 'day-number', `Jour ${J.jour}`)),
      bulle(div('town-time'), () => ['Heure du jeu']),
      bulle(div('attack-time'), () => [B.attaque]),
    ),
    bulle(sortie, () => ['Se déconnecter']),
  );
  barre.replaceChildren(pages, sac, etats, pts);
  horloge();
  mesure();
  if (foc) barre.querySelector(`[data-cle="${CSS.escape(foc)}"]`)?.focus({ preventScroll: true });
}
