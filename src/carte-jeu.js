// Démo seulement : la carte de l'Outre-Monde, telle que le jeu l'affiche à gauche de la page. Mêmes éléments et mêmes
// classes que ceux du jeu (assets/ts/react/map, templates/ajax/game/beyond), pour que sa feuille de style les habille.
// Dans une vraie partie, c'est la carte du jeu elle-même qui est affichée, et ce fichier ne sert pas.
import { el, G, img, div, lien, dit, fort, bulle, vif } from './ui.js';
import * as M from './jeu.js';
import { J, carte, cle } from './jeu.js';
import enseveli from '../assets/jeu/images/r_burried.gif';
import ville from '../assets/jeu/images/r_town.gif';
import plus from '../assets/jeu/images/g_more.gif';
import moins from '../assets/jeu/images/g_less.gif';
import egal from '../assets/jeu/images/g_equal.gif';

// Classes composées plus bas, écrites en entier pour outils/origine-css.mjs, qui les cherche dans ce fichier :
// action-move-east action-move-west action-move-north action-move-south action-move-danger-0
// danger-0 danger-1 danger-2 danger-3 censor-n censor-s censor-e censor-w
// ox-0 oy-0 ox-1 oy-1 ox-2 oy-2 ox-3 oy-3 ox-4 oy-4
// tag-1 tag-3 tag-5 tag-7 tag-9 tag-12

const FLECHES = [
    ['east', 1, 0, 'l’est'],
    ['west', -1, 0, 'l’ouest'],
    ['north', 0, 1, 'le nord'],
    ['south', 0, -1, 'le sud'],
  ],
  // Les marques de la démo et leur numéro dans le jeu
  TAGS = {
    'Demande de l’aide': 1,
    'Encore des objets': 3,
    'Zone épuisée': 5,
    'Bâtiment à fouiller': 7,
    'Trop de zombies': 9,
    'Âme repérée': 12,
  };
// Ce que le joueur a réglé sur sa carte, gardé d'un dessin à l'autre
const etat = { rapprochee: true, marques: false, passees: false, zoom: 0, choisie: null };
let derniere = null; // case du dernier dessin, pour faire glisser la vue au pas suivant

const vide = (n, c) => Array.from({ length: n }, () => div(c));
const bouton = (c, t, f, coupe) => {
  const b = el('button', 'bouton small inline map_button ' + c);
  if (t) b.append(div('', t));
  b.disabled = !!coupe;
  b.onclick = f;
  return b;
};
// Le jeu place au hasard les personnes et les zombies ; ici, la même case donne toujours les mêmes places
const hasard = (x, y, i) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + i * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const nuit = () => J.heure >= 20 || J.heure < 6.5,
  vue = (c) => c && c.etat !== 'inconnue';

function rapprochee(bouge) {
  const zones = div('zone-sub-container'),
    voiles = div('zone-sub-container censor-master');
  for (let dy = 2; dy >= -2; dy--)
    for (let dx = -2; dx <= 2; dx++) {
      const x = J.x + dx,
        y = J.y + dy,
        c = carte.get(cle(x, y)),
        centre = !dx && !dy,
        z = div('zone-subplane' + (centre ? ' center' : '')),
        v = div('zone-subplane' + (centre ? ' center' : ''));
      if (vue(c)) {
        const image = !x && !y ? ville : c.bat && (c.bat.sable ? enseveli : G['r_' + c.bat.i]);
        if (image) {
          const r = div('ruin' + (nuit() ? ' nightly' : ''));
          r.style.backgroundImage = `url("${image}")`;
          z.append(r);
        }
        if (centre) {
          const acteur = (k, i, de, sur) => {
            const a = div('actor ' + k);
            a.style.left = de + sur * hasard(x, y, i) + '%';
            a.style.top = de + sur * hasard(y, x, i + 50) + '%';
            z.append(a);
          };
          if (x || y) for (let i = 0; i < c.z; i++) acteur('zombie', i + 1, 15, 80);
          M.surCase(c).forEach((q, i) => acteur('citizen', i + 100, 35, 40));
          if (c.bat && !c.bat.sable) z.append(div('hovertext', el('span', '', c.bat.n)));
        }
      } else {
        const bord = (nom, a, b) => (vue(carte.get(cle(x + a, y + b))) ? '' : ` censor-${nom}`);
        v.append(div('censor' + bord('n', 0, 1) + bord('s', 0, -1) + bord('w', -1, 0) + bord('e', 1, 0)));
      }
      zones.append(z);
      voiles.append(v);
    }
  const reste = (n) => ((n % 5) + 5) % 5,
    plan = div(`zone-plane retro ox-${reste(J.x)} oy-${reste(J.y)}`, vide(5, 'retro-effect'), zones, voiles),
    parent = div('zone-plane-parent', plan),
    ordres = div('zone-plane-controls retro');
  parent.setAttribute('aria-hidden', 'true');
  plan.style.left = plan.style.top = '-200%';
  if (derniere && Math.abs(derniere[0] - J.x) + Math.abs(derniere[1] - J.y) === 1) {
    const de = { left: -200 + (J.x - derniere[0]) * 40 + '%', top: -200 - (J.y - derniere[1]) * 40 + '%' };
    plan.animate([de, { left: '-200%', top: '-200%' }], { duration: 1250, easing: 'ease' });
  }
  derniere = [J.x, J.y];
  if (etat.choisie && (etat.choisie.x !== J.x || etat.choisie.y !== J.y)) {
    const m = div('marker-direction');
    m.style.transform = `rotate(${(Math.atan2(J.x - etat.choisie.x, etat.choisie.y - J.y) * 180) / Math.PI}deg)`;
    ordres.append(m);
  }
  // Comme dans le jeu : pas de flèche sans PA, ni quand les zombies tiennent la zone
  if (M.bloque()) ordres.classList.add('blocked');
  else if (J.pa > 0)
    for (const [nom, dx, dy, vers] of FLECHES) {
      if (!carte.get(cle(J.x + dx, J.y + dy))) continue;
      const f = vif(div(`action-move action-move-danger-0 action-move-${nom}`), () => bouge(dx, dy));
      f.setAttribute('aria-label', `Se diriger vers ${vers}`);
      f.dataset.cle = 'dir-' + nom;
      ordres.append(f);
    }
  ordres.append(div('current-location', `Position\u00a0: ${J.x} / ${J.y}`));
  return [parent, ordres];
}

function generale(refais, clic) {
  const Q = [...carte.values()],
    x0 = Math.min(...Q.map((q) => q.x)),
    x1 = Math.max(...Q.map((q) => q.x)),
    y1 = Math.max(...Q.map((q) => q.y)),
    y0 = Math.min(...Q.map((q) => q.y)),
    taille = etat.zoom ? `${10 * (1 + etat.zoom)}px` : '1fr',
    grille = div('zone-grid'),
    plan = div('scroll-plane' + (etat.zoom ? '' : ' auto-size'), grille);
  grille.style.gridTemplateColumns = `repeat(${x1 - x0 + 1}, ${taille})`;
  grille.style.gridTemplateRows = `repeat(${y1 - y0 + 1}, ${taille})`;
  for (const c of Q) {
    const bourg = !c.x && !c.y,
      connue = vue(c),
      z = div(
        [
          'zone',
          bourg && 'town',
          J.lieu !== 'ville' && c.x === J.x && c.y === J.y && 'active',
          connue ? c.etat !== 'vue' && !bourg && 'past global' : 'unknown',
          connue && !bourg && c.bat && 'ruin' + (c.bat.sable ? ' buried' : ''),
          connue && (bourg || c.etat === 'vue') && `danger-${bourg ? 0 : Math.min(3, c.danger ?? M.danger(c.z))}`,
        ]
          .filter(Boolean)
          .join(' '),
        div('icon'),
        div('overlay'),
      ),
      gens = connue ? M.surCase(c) : [];
    if (TAGS[c.marque]) z.append(div(`tag tag-${TAGS[c.marque]}`));
    if (gens.length) z.append(div('citizen_marker'));
    if (etat.choisie === c) z.style.boxShadow = 'inset 0 0 0 1px #fff';
    z.style.gridArea = `${1 + y1 - c.y} / ${1 + c.x - x0}`;
    bulle(z, () =>
      [
        connue && c.bat ? el('b', '', c.bat.sable ? 'Bâtiment enseveli' : c.bat.n) : null,
        div('', `Zone [${c.x} / ${c.y}]`),
        bourg ? null : div('', `Distance de la ville : ${Math.abs(c.x) + Math.abs(c.y)} PA`),
        gens.length ? div('', gens.map((q) => q.nom).join(', ')) : null,
        connue && c.etat === 'vue' && !bourg ? div('', M.zTexte(c)) : null,
        c.marque ? div('', c.marque) : null,
      ].filter(Boolean),
    );
    z.onclick = () => {
      if (plan.dataset.glisse) return;
      if (clic) return clic(c);
      etat.choisie = etat.choisie === c ? null : c;
      refais();
    };
    grille.append(z);
  }
  if (etat.zoom) {
    let ox = 0,
      oy = 0,
      prise = null;
    const pose = (x, y) => {
      const p = plan.parentElement;
      ox = Math.min(10, Math.max(p.clientWidth - plan.clientWidth - 10, x));
      oy = Math.min(10, Math.max(p.clientHeight - plan.clientHeight - 10, y));
      plan.style.left = ox + 'px';
      plan.style.top = oy + 'px';
    };
    plan.centre = () => {
      const a = grille.querySelector('.active') || grille.querySelector('.town'),
        p = plan.parentElement;
      pose(p.clientWidth / 2 - a.offsetLeft - a.clientWidth / 2, p.clientHeight / 2 - a.offsetTop - a.clientHeight / 2);
    };
    requestAnimationFrame(() => plan.isConnected && plan.centre());
    plan.onpointerdown = (e) => {
      prise = [e.clientX - ox, e.clientY - oy, e.clientX, e.clientY];
      delete plan.dataset.glisse;
    };
    plan.onpointermove = (e) => {
      if (!prise) return;
      if (Math.hypot(e.clientX - prise[2], e.clientY - prise[3]) > 4) plan.dataset.glisse = 1;
      pose(e.clientX - prise[0], e.clientY - prise[1]);
    };
    plan.onpointerup = plan.onpointerleave = () => {
      prise = null;
    };
  }
  return plan;
}

const VERS = (x, y) => {
  const ns = y > 0 ? 'sud' : 'nord',
    eo = x > 0 ? 'ouest' : 'est',
    ax = Math.abs(x),
    ay = Math.abs(y);
  if (ax && ay && Math.min(ax, ay) / Math.max(ax, ay) >= 0.414) return `le ${ns}-${eo}`;
  return ay > ax ? `le ${ns}` : `l’${eo}`;
};
function infos() {
  const c = M.ici(),
    porte = !c.x && !c.y,
    hommes = M.controle(c),
    signe = hommes > c.z ? plus : hommes < c.z ? moins : egal,
    fleche = Object.assign(el('img'), { src: signe, alt: hommes > c.z ? '>' : hommes < c.z ? '<' : '=' }),
    points = div(
      'row zone-cp note note-light',
      div('cell rw-5 left', img('g_small_human'), ' ', el('span', 'humans-cp', porte ? '--' : `${hommes} point(s)`)),
      div('cell rw-2 center', porte ? '\u00a0' : fleche),
      div('cell rw-5 right', el('span', 'zombies-cp', porte ? '--' : `${c.z} point(s)`), ' ', img('g_small_zombie')),
    );
  bulle(points, () => [
    'Chaque humain compte pour 2 points, chaque zombie pour 1 point.',
    el('br'),
    el('em', '', 'Tant que les humains ont au moins autant de points que les zombies, vous pouvez quitter la zone.'),
  ]);
  return div(
    'zone-info',
    points,
    porte
      ? null
      : div(
          'row zone-dist note note-light',
          div(
            'cell rw-12 center',
            'Ville à ',
            el('b', '', `${M.km(c.x, c.y)}km`),
            ` vers ${VERS(c.x, c.y)}\u00a0\u00a0(`,
            div('ap', String(Math.abs(c.x) + Math.abs(c.y))),
            ')',
          ),
        ),
  );
}

// Dehors, la colonne entière : la carte, ses boutons, les points de contrôle et le guide.
// À la Grande Porte (sans « bouge »), la vue générale seulement
export function carteJeu({ bouge, clic }) {
  const boite = div('map-box'),
    refais = () => {
      const cadre = div(
          'frame-plane',
          ['tl', 'tr', 'bl', 'br', 't0l', 't1', 't0r', 'l0t', 'l1', 'l0m', 'l0b', 'l2', 'r0t', 'r1', 'r0b', 'b'].map(
            (k) => div(k),
          ),
        ),
        plan = generale(refais, clic),
        carteR = div(
          `map map-inner-react ${nuit() ? 'night' : 'day'} ${etat.passees || !bouge ? '' : 'show-global'} ${etat.marques ? 'show-tags' : ''}`,
          div('map-blur'),
          cadre,
          plan,
          bouge && rapprochee(bouge),
          vide(5, 'retro-effect'),
        ),
        regle = (k, v) => () => {
          etat[k] = v;
          refais();
        };
      const zone = div(
        'react_map_area' + (bouge && etat.rapprochee ? ' zone-viewer-mode' : ''),
        carteR,
        div(
          'controls',
          div(
            'tilemap_controls',
            div(
              'row',
              div(
                'float-left',
                bouge && bouton('map_button_left map_button_close', '', regle('rapprochee', true)),
                bouton(
                  (etat.marques ? 'show-tags' : 'hide-tags') + ' map_button_left',
                  'Marqu.',
                  regle('marques', !etat.marques),
                ),
                bouge &&
                  bouton(
                    (etat.passees ? 'show-tags' : 'hide-tags') + ' map_button_left',
                    'Global',
                    regle('passees', !etat.passees),
                  ),
              ),
              div(
                'float-right',
                bouton(
                  'map_button_icon map_button_right map_button_zoom_in',
                  '',
                  regle('zoom', Math.min(2, etat.zoom + 1)),
                  etat.zoom > 1,
                ),
                bouton('map_button_icon map_button_right map_button_pin', '', () => plan.centre?.(), !etat.zoom),
                bouton(
                  'map_button_icon map_button_right map_button_zoom_out',
                  '',
                  regle('zoom', Math.max(0, etat.zoom - 1)),
                  !etat.zoom,
                ),
              ),
            ),
          ),
          bouge && div('zonemap_controls', bouton('map-icon map_button_left', 'Carte', regle('rapprochee', false))),
        ),
      );
      zone.draggable = false;
      if (!bouge) return boite.replaceChildren(zone);
      const guide = el('span', 'helpLink');
      guide.append(
        el('span', 'helptitle', 'Guide\u00a0:'),
        ' ',
        lien('Comment marche cette carte\u00a0?', () => dit('Dans le vrai portail : la page d’aide du jeu s’ouvre.')),
      );
      boite.replaceChildren(
        zone,
        infos(),
        guide,
        div(
          'help',
          'Vous disposez d’une ',
          fort('carte'),
          '. Utilisez le bouton ci-dessus pour ne pas vous perdre\u00a0!',
        ),
      );
    };
  refais();
  return boite;
}
