// L'écran d'exploration, à l'ancienne : cadre vert, police pixel, oxygène, flèches aux bords, actions en bas, jauge
// d'activité. Il lit P (la partie) et rien d'autre.
import { $, el, calme } from './base.js';
import { div, inventaire, confirme, ajout, img } from './ui.js';
import { O, id } from './jeu.js';
import { E, N, S, O as W } from './ruine-etat.js';
import { dePorte } from './ruine-portes.js';
const NOM = {
    [N]: ['haut', 'Aller au nord'],
    [E]: ['droite', 'Aller à l’est'],
    [S]: ['bas', 'Aller au sud'],
    [W]: ['gauche', 'Aller à l’ouest'],
  },
  attend = (s) => new Promise((f) => setTimeout(f, s * 1000));
export function ecran({ pas, fais, menu }) {
  const b = (c, t, f, a) => {
    const x = el('button', c, t);
    x.type = 'button';
    if (a) x.setAttribute('aria-label', a);
    x.onclick = f;
    return x;
  };
  const fl = Object.fromEntries([N, W, E, S].map((d) => [d, b('r-fl r-' + NOM[d][0], '', () => pas(d), NOM[d][1])])),
    air = el('b', '', '100'),
    nom = el('div', 'r-nom'),
    scan = div('r-scan', ...[1, 2, 3, 4, 5].map(() => el('i'))),
    texte = el('p', 'r-texte'),
    barre = el('div', 'r-barre'),
    sortie = div('r-sortie', el('i'), el('span', '', 'Sortie')),
    sac = el('section', 'r-sac'),
    nSac = el('span', 'r-n'),
    bSac = b('r-bouton r-bsac', '', () => ouvreSac(!sac.classList.contains('la')));
  bSac.append('Sac ', nSac);
  bSac.setAttribute('aria-expanded', 'false');
  const airB = div('r-air', el('span', '', 'Oxygène :'), air),
    v = div('r-pan'),
    voile = Object.assign(el('div'), { id: 'ruine-voile' }),
    e = Object.assign(
      ajout(el('section'), [
        div('r-trame'),
        div('r-glitch'),
        v,
        nom,
        airB,
        ...Object.values(fl),
        sortie,
        div('r-bas', texte, barre),
        scan,
        sac,
        b('r-bouton r-menu', 'Menu', menu, 'Menu du portail'),
        b('r-bouton r-classique', 'Page du jeu', () => X.classique?.(), 'Continuer sur la page classique du jeu'),
      ]),
      { id: 'ruine-ecran', hidden: true },
    );
  const porte = div('r-porte'),
    NS = 'http://www.w3.org/2000/svg',
    lien = document.createElementNS(NS, 'svg');
  lien.classList.add('r-lien');
  lien.setAttribute('aria-hidden', 'true');
  lien.append(document.createElementNS(NS, 'path'), document.createElementNS(NS, 'path'));
  nom.before(lien, porte);
  texte.setAttribute('role', 'status');
  airB.setAttribute('role', 'timer');
  airB.setAttribute('aria-live', 'off');
  scan.setAttribute('role', 'img');
  e.setAttribute('aria-label', 'Exploration du bâtiment');
  sac.setAttribute('aria-label', 'Sac à dos');
  $('#volet').before(e, voile);
  let P = null,
    choisi = null,
    dernier = '',
    tMsg = 0,
    annonce = 999,
    brouille = 0;
  function ouvreSac(la) {
    sac.classList.toggle('la', la);
    bSac.setAttribute('aria-expanded', la);
    choisi = null;
    if (la) metSac();
  }
  function metSac() {
    const o = choisi && (O[id(choisi[0])]?.n || choisi[0]),
      usages = choisi
        ? choisi[1] === 's'
          ? [
              ...P.usages(choisi[0]).map((u) =>
                b('r-bouton', u.n, () => {
                  const f = () => {
                    const t = u.f();
                    choisi = null;
                    if (t) X.message(t);
                    X.maj();
                  };
                  u.c ? confirme(u.c, f) : f();
                }),
              ),
              b('r-bouton', 'Poser au sol', () => {
                P.pose(choisi[0]);
                choisi = null;
                X.maj();
              }),
            ]
          : [
              b('r-bouton', 'Ramasser', () => {
                const t = P.prend(choisi[0]);
                choisi = null;
                if (t) X.message(t, true);
                X.maj();
              }),
            ]
        : [];
    sac.replaceChildren(
      ...[
        el('h2', '', 'Sac à dos'),
        inventaire(
          P.sac(),
          (k) => {
            choisi = [k, 's'];
            metSac();
          },
          { max: P.sacMax(), titre: 's' },
        ),
        P.sol().length ? el('h2', '', 'Au sol') : null,
        P.sol().length
          ? inventaire(
              P.sol(),
              (k) => {
                choisi = [k, 'g'];
                metSac();
              },
              { titre: 'g' },
            )
          : null,
        choisi ? div('r-objet', el('b', '', o), ...usages) : el('p', 'r-aide', 'Choisissez un objet.'),
        b('r-bouton r-x', 'Fermer', () => {
          ouvreSac(false);
          bSac.focus({ preventScroll: true });
        }),
      ].filter(Boolean),
    );
  }
  const X = {
    e,
    porte,
    lien,
    boites: () =>
      [
        [nom, 0.03],
        [airB, 0.05],
        [e.querySelector('.r-menu'), 0.05],
        ...Object.values(fl).map((x) => [x, 0.08]),
        [texte.classList.contains('la') ? texte : null, 0.05],
        ...[...barre.children].map((x) => [x, 0.08]),
        [scan, 0.03],
        [sortie, 0.03],
      ]
        .filter(([x]) => x?.offsetWidth)
        .map(([x, g]) => {
          const q = x.getBoundingClientRect();
          return [q.left, q.top, q.right, q.bottom, g];
        }), // ce que le bouton d'une porte ne doit pas couvrir
    ouvre(p) {
      P = p;
      e.hidden = false;
      document.body.classList.add('dans-ruine', 'r-' + p.lieu);
      e.classList.toggle('reelle', !!p.reel);
      nom.textContent = p.nom;
      ouvreSac(false);
      dernier = '';
      annonce = 999;
      X.maj();
    },
    cache() {
      e.hidden = true;
      document.body.classList.remove('dans-ruine', 'r-hospital', 'r-hotel', 'r-bunker', 'r-asphyxie');
      P = null;
    },
    // Redessine les commandes : seulement quand quelque chose a changé
    maj() {
      if (!P || P.reel) return;
      /* vraie partie : ce sont les vraies commandes du jeu */ const { status: s } = P.R.zone(),
        R = X.etat(),
        sal = s.shifted,
        m = s.move,
        dir = { [N]: m?.n, [E]: m?.e, [S]: m?.s || sal, [W]: m?.w },
        libre = !R.ferme && !R.saute && !R.cherche && !R.duel;
      for (const d of [N, E, S, W]) {
        fl[d].hidden = !dir[d] || !libre;
        fl[d].setAttribute('aria-label', sal ? 'Quitter la pièce' : NOM[d][1]);
        fl[d].classList.toggle('fuite', !!s.escaping);
      }
      const A = R.occupe || R.ferme ? [] : P.actions(),
        a = document.activeElement?.dataset?.k,
        h = barre.offsetHeight;
      const met = (q) => {
        const x = b('r-bouton' + (q.k === 'fuite' ? ' r-fuite' : ''), '', () =>
          q.conf ? confirme(q.conf, () => fais(q)) : fais(q),
        );
        if (q.o) x.append(img('o_' + O[id(q.o)]?.i));
        x.append(el('span', '', q.t));
        x.dataset.k = q.k;
        if (q.non) {
          x.setAttribute('aria-disabled', 'true');
          x.title = q.non;
          x.onclick = () => X.message(q.non, true);
        }
        return x;
      };
      porte.replaceChildren(...A.filter(dePorte).map(met));
      barre.replaceChildren(...A.filter((q) => !dePorte(q)).map(met), bSac);
      if (a) e.querySelector(`[data-k="${a}"]`)?.focus({ preventScroll: true });
      void h;
      nSac.textContent = `${P.sac().reduce((n, q) => n + q[1], 0)}/${P.sacMax()}`;
      if (!R.occupe && performance.now() > tMsg) X.phrase(P.phrase());
      if (sac.classList.contains('la')) metSac();
      scan.querySelectorAll('i').forEach((i, k) => i.classList.toggle('la', s.activity * 5 > k + 0.01));
      scan.setAttribute('aria-label', `Activité autour : ${Math.max(1, Math.round(s.activity * 5))} sur 5`);
      sortie.hidden = s.exit == null || s.entry;
      if (s.exit != null) sortie.firstChild.style.transform = `rotate(${-s.exit}deg)`;
    },
    phrase(t) {
      if (dernier === t || P?.reel) return;
      dernier = t;
      texte.textContent = t;
      texte.classList.toggle('la', !!t);
      texte.classList.remove('mal');
    },
    message(t, mal) {
      if (!t) return;
      tMsg = performance.now() + 5200;
      X.phrase(t);
      texte.classList.toggle('mal', !!mal);
      clearTimeout(X.k);
      X.k = setTimeout(() => {
        if (P) X.phrase(P.phrase());
      }, 5300);
    },
    demande(t, f) {
      confirme(t, f);
    },
    libere() {
      tMsg = 0;
      clearTimeout(X.k);
      X.phrase('');
    },
    secoue(t) {
      X.message(t, true);
      if (!calme)
        e.animate(
          [
            { transform: 'none' },
            { transform: 'translateX(-7px)' },
            { transform: 'translateX(5px)' },
            { transform: 'none' },
          ],
          180,
        );
      X.eclair();
    },
    eclair() {
      brouille = 0.5;
    },
    menace(oui) {
      e.classList.toggle('r-menace', oui);
    },
    suit(s, dt) {
      const n = String(Math.floor(s.timeout / 3));
      if (air.textContent !== n) air.textContent = n;
      const bas = s.timeout < 60;
      if (airB.classList.contains('bas') !== bas) {
        airB.classList.toggle('bas', bas);
        document.body.classList.toggle('r-asphyxie', bas);
      }
      airB.classList.toggle('pause', !!s.paused);
      const u = Math.floor(s.timeout / 3 / 20);
      if (u < annonce) {
        annonce = u;
        airB.setAttribute('aria-label', `Oxygène : ${n}`);
      }
      v.style.setProperty('--manque', bas ? (1 - s.timeout / 60).toFixed(2) : 0);
      if (!calme) {
        if (Math.random() < dt * (bas ? 0.5 : 0.12)) brouille = 0.12 + Math.random() * 0.22;
        brouille -= dt;
        e.classList.toggle('brouille', brouille > 0);
      }
    },
    async voile(noir, s, c = '') {
      voile.className = c;
      voile.style.transitionDuration = s + 's';
      voile.getBoundingClientRect();
      voile.classList.toggle('la', noir);
      await attend(s + 0.02);
    },
    etat: () => ({}),
  };
  return X;
}
