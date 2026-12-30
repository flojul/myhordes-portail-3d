// Petites pièces d'interface. Elles produisent le balisage des pages d'origine, habillé par la vraie
// feuille de style (origine.css).
import { $, el } from './base.js';
import { G } from './images.js';
import { X } from './images2.js';
import { Y } from './images3.js';
import { O, id, J, compte } from './jeu.js';
import { protege } from './partie.js';
import B from './bulles.json';
export { $, el, G, X, Y };
export const img = (k, alt = '') => {
  const i = el('img');
  i.src = G[k] || Y[k] || X[k] || G.g_small_help;
  i.alt = alt;
  return i;
};
export const ajout = (p, L) => {
  p.append(...L.flat(3).filter((x) => x != null && x !== false && x !== ''));
  return p;
};
export const div = (c, ...n) => ajout(el('div', c), n),
  p = (t, c = '') => el('p', c, t),
  petit = (t) => el('p', 'petit', t);
export const vif = (e, f0) => {
  const f = protege(f0, (t) => refus(t));
  e.tabIndex = 0;
  e.setAttribute('role', 'button');
  e.onclick = f;
  e.onkeydown = (q) => {
    if (q.key === 'Enter' || q.key === ' ') {
      q.preventDefault();
      f({ currentTarget: e, detail: 0 });
    }
  };
  return e;
};
export const bouton = (t, f, o = {}) => {
  const mini = / ?\bmini\b/.test(o.c || ''),
    b = el('button', 'bouton' + (mini ? ' inline small' : '') + (o.c ? ' ' + o.c : ''));
  if (o.i) b.append(img(o.i));
  b.append(el('span', '', t));
  if (o.pa) {
    b.append(ajout(el('span', 'cout'), ['(', div('ap', String(o.pa)), ')']));
    if (J.pa < o.pa) {
      b.disabled = true;
      b.title = 'Pas assez de PA';
    }
  }
  if (o.non) {
    b.disabled = true;
    b.title = o.non;
    b.append(el('small', 'pourquoi', o.non));
  }
  f = f && protege(f, (t) => refus(t));
  b.onclick = o.conf ? () => confirme(o.conf, f) : f;
  b.dataset.cle = o.cle || t;
  return b;
};
export const actions = (...b) => div('boutons', b),
  boite = (...n) =>
    div(
      'boite',
      n.map((x) => (typeof x === 'string' ? p(x) : x)),
    );
export const aide = (...n) =>
  div(
    'help',
    n.map((x) => (Array.isArray(x) ? el('strong', '', x[0]) : x instanceof Node ? x : document.createTextNode(x))),
  );
export const tete = (t, ic, ...d) => {
    const h = el('h5', 'tete');
    return ajout(h, [
      d.length ? ajout(el('span', 'float-right'), d) : null,
      ic && /^[ocr]_/.test(ic) ? img(ic) : null,
      el('span', '', t),
    ]);
  },
  partie = (t, ic, ...n) => div('partie', tete(t, ic), div('boite', n));
export const rang = (ic, t, ...f) =>
  div(
    'row-flex town-summary rang',
    ajout(el('div', 'cell padded row-header'), [ic && img(ic), typeof t === 'string' ? el('span', '', t) : t]),
    f.flat().some(Boolean) ? ajout(el('div', 'cell padded row-detail'), f) : null,
  );
export const lien = (t, f, c = '') => {
  const b = el('button', 'lien ' + c, t);
  b.onclick = protege(f, (x) => refus(x));
  b.dataset.cle = 'l' + t;
  return b;
};
export const val = (t) => el('b', '', t),
  jauge = (f, n, t) => {
    const b = el('div', 'barrepa'),
      i = el('i');
    i.style.width = Math.min(100, (f / n) * 100) + '%';
    b.append(i, el('span', '', t));
    return b;
  };
export const banniere = (k, t, sous) => {
  const b = div('banniere town-banner');
  b.style.backgroundImage = `url("${G[k]}")`;
  b.setAttribute('role', 'img');
  b.setAttribute('aria-label', t);
  return [b, sous ? div('sous-banniere', el('b', '', t), el('span', '', sous)) : null];
};
export const onglets = (L, actif, f, c = '') => {
  const u = el('ul', 'tabs plain ' + c);
  u.setAttribute('role', 'tablist');
  return ajout(
    u,
    L.filter(Boolean).map(([k, t, n, i]) => {
      const li = el('li', 'tab' + (k === actif ? ' selected' : '')),
        b = vif(div('tab-link', i && img(i), el('span', '', t), n ? el('em', 'nb', n) : null), () => f(k));
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', k === actif);
      b.dataset.cle = 'g' + k;
      li.append(b);
      return li;
    }),
  );
};
export const choix = (L, v, f, nom) => {
  const s = el('select');
  s.setAttribute('aria-label', nom);
  L.forEach(([k, t]) => {
    const o = el('option', '', t);
    o.value = k;
    o.selected = String(k) === String(v);
    s.append(o);
  });
  s.onchange = () => f(s.value);
  return s;
};
export const champ = (ph, v = '', max = 64, type = 'text') => {
  const i = el('input');
  i.type = type;
  i.placeholder = ph;
  i.value = v;
  i.maxLength = max;
  i.setAttribute('aria-label', ph);
  return i;
};
const TYPE = { citoyens: 1, banque: 2, chantier: 4, atelier: 5, porte: 6, puits: 7, nuit: 9, maison: 10 },
  echap = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let motsR;
const NOMS = () => {
  const L = new Map();
  for (const [k, d] of Object.entries(O)) if (d.n && !L.has(d.n)) L.set(d.n, k);
  return (motsR ||= [
    L,
    new RegExp(
      '((?:\\d+ × )?(?:' +
        [...L.keys()]
          .sort((a, b) => b.length - a.length)
          .map(echap)
          .join('|') +
        '))(?=$|[ .,:;)])',
      'g',
    ),
  ]);
};
// Une ligne du registre comme dans le jeu : heure, icône du sujet, nom du citoyen en gras, objets avec leur image
export const ligneR = (l) => {
  const sort = l.g === 'banque' && /pris|volé/.test(l.t),
    c = sort ? 1 : (l.g === 'porte' && /fermé/.test(l.t)) || /découvert/.test(l.t) ? 3 : 0,
    mort = l.g === 'nuit' && / : /.test(l.t),
    t = mort ? 8 : TYPE[l.g] || 1,
    b = el('span', 'container');
  let s = l.t;
  const q = s.match(/^(\p{Lu}[\p{L}-]+)(?= (?:a|avez|:) )/u);
  if (q) {
    b.append(el('span', '', q[1]));
    s = s.slice(q[1].length);
  }
  if (['banque', 'atelier', 'puits', 'maison'].includes(l.g)) {
    const [N, R] = NOMS();
    let i = 0;
    for (const m of s.matchAll(R)) {
      const [, n, o] = m[1].match(/^(\d+ × )?(.*)$/),
        x = el('span', 'tool');
      x.append(img('o_' + O[N.get(o)].i), ' ' + o + (n ? ' × ' + parseInt(n, 10) : ''));
      b.append(s.slice(i, m.index), x);
      i = m.index + m[1].length;
    }
    s = s.slice(i);
  }
  b.append(s);
  return div(
    `log-entry log-entry-type-${t} log-entry-class-${mort ? 2 : c}` + (l.moi ? ' moi' : ''),
    el('span', 'log-part-time', l.h),
    ajout(el('span', 'log-part-content'), [b]),
  );
};
// Une action de la liste rouge sombre : « Ouvrir : Doggy-bag »
export const acte = (ic, verbe, nom, f, { pa, conf, non, titre } = {}) => {
  const li = el('li', 'action');
  if (ic) li.append(img(ic));
  const s = el('span', '', nom ? verbe + ' : ' : verbe);
  if (nom) s.append(el('b', '', nom));
  if (pa) s.append(' (', div('ap', String(pa)), ')');
  li.append(s);
  non ||= pa && J.pa < pa && 'Pas assez de PA';
  li.title = non || titre || '';
  li.dataset.cle = 'a' + verbe + (nom || '');
  if (non) {
    li.setAttribute('disabled', '');
    li.setAttribute('aria-disabled', 'true');
  } else vif(li, conf ? () => confirme(conf, f) : f);
  return li;
};
export const liste = (c, ...n) => ajout(el('ul', c), n);
const objetLi = (k, q, agit, ti) => {
  const d = O[id(k)] || { n: k, i: '' },
    li = el(
      'li',
      'item' + (d.l ? ' bg-heavy' : ' bg-light') + (q > 1 ? ' counted' : '') + (d.c === 'Armor' ? ' defense' : ''),
    );
  const s = el('span', 'item-icon');
  s.append(img('o_' + (d.i || k), d.n));
  li.append(s);
  if (q > 1) li.append(el('span', '', q));
  li.setAttribute('aria-label', d.n + (d.l ? ' (encombrant)' : ''));
  li.dataset.cle = 'o' + (ti || '') + k;
  return bulleObjet(
    vif(li, (e) => agit(k, e)),
    k,
  );
};
export const inventaire = (L, agit, { max, vide = 'Vide', titre: ti, nom, genre } = {}) => {
  const u = el(
    'ul',
    `inventory inventory-react ${genre || { s: 'rucksack', t: 'rucksack', c: 'chest', v: 'chest', g: 'desert', b: 'bank', d: 'bank' }[ti] || 'chest'}`,
  );
  if (nom) u.append(el('li', 'title', nom));
  u.append(...L.map(([k, q]) => objetLi(k, q, agit, ti)));
  if (max) for (let i = compte(L); i < max; i++) u.append(el('li', 'free'));
  else if (!L.length) u.append(el('li', 'rien', vide));
  return u;
};
export const parCategories = (cats, agit, ti, extra) => {
  const u = el('ul', 'inventory inventory-react bank');
  for (const [c, t, L] of cats) {
    u.append(ajout(el('li', 'category'), [t, extra?.(c)]), ...L.map(([k, q]) => objetLi(k, q, agit, ti)));
  }
  return u;
};
// Notifications du jeu : mêmes couleurs, même mouvement, même durée (cinq secondes, le temps s'arrête sous la
// souris, trois à la fois)
export function dit(t, genre = 'notice') {
  const N = $('#notifications'),
    d = div(genre);
  ajout(d, Array.isArray(t) ? t : [t]);
  let k;
  const cache = () => {
      if (d.classList.contains('disappear')) return;
      clearTimeout(k);
      d.classList.remove('show');
      d.classList.add('disappear');
      d.style.marginTop = `-${d.clientHeight}px`;
      setTimeout(() => d.remove(), 500);
    },
    arme = () => {
      clearTimeout(k);
      k = setTimeout(cache, 5000);
    };
  d.onclick = cache;
  d.onpointerenter = () => clearTimeout(k);
  d.onpointerleave = arme;
  arme();
  N.append(d);
  setTimeout(() => d.classList.add('show'), 20);
  [...N.children].slice(0, Math.max(0, N.children.length - (innerWidth < 600 ? 1 : 3))).forEach((x) => x.click());
}
export const refus = (t) => {
    dit(t, 'error');
  },
  outil = (k) => {
    const s = el('span', 'tool'),
      o = O[id(k)] || {};
    s.append(img('o_' + o.i), ' ' + (o.n || k));
    return s;
  };
export function confirme(t, f, oui = 'Oui') {
  const c = $('#confirme'),
    avant = document.activeElement,
    fin = () => {
      c.classList.remove('la');
      c.annule = null;
      avant?.focus?.();
    };
  c.replaceChildren(
    div(
      'cadre',
      p(t),
      actions(
        bouton(oui, () => {
          fin();
          f();
        }),
        bouton('Annuler', fin),
      ),
    ),
  );
  c.classList.add('la');
  c.annule = fin;
  c.querySelector('button').focus();
  c.onclick = (e) => {
    if (e.target === c) fin();
  };
}

/* Bulles du jeu : la même boîte sombre, sous la souris ou l'élément qui a le focus */
let bulleDe = null;
const bulleE = () => $('#infobulle') || document.body.appendChild(Object.assign(div('tooltip'), { id: 'infobulle' }));
const place = (x, y) => {
  const b = bulleE(),
    r = b.getBoundingClientRect();
  b.style.left = Math.max(6, Math.min(x + 14, innerWidth - r.width - 8)) + 'px';
  b.style.top = (y + 18 + r.height > innerHeight - 6 ? Math.max(6, y - r.height - 12) : y + 18) + 'px';
};
export function cacheBulle() {
  bulleDe = null;
  $('#infobulle')?.classList.remove('la');
}
export const bulle = (e, f, c = 'help') => {
  const montre = (x, y) => {
    const b = bulleE(),
      n = typeof f === 'function' ? f() : f;
    if (!n) return;
    b.className = 'tooltip ' + c;
    b.replaceChildren();
    ajout(b, [n]);
    bulleDe = e;
    place(x, y);
    b.classList.add('la');
  };
  e.addEventListener('pointerenter', (q) => {
    if (q.pointerType !== 'touch') montre(q.clientX, q.clientY);
  });
  e.addEventListener('pointermove', (q) => {
    if (bulleDe === e) place(q.clientX, q.clientY);
  });
  e.addEventListener('pointerleave', () => {
    if (bulleDe === e) cacheBulle();
  });
  e.addEventListener('focus', () => {
    if (e.matches(':focus-visible')) {
      const r = e.getBoundingClientRect();
      montre(r.left, r.bottom - 12);
    }
  });
  e.addEventListener('blur', () => {
    if (bulleDe === e) cacheBulle();
  });
  e.addEventListener('click', (q) => {
    if (e.classList.contains('help-button')) {
      q.stopPropagation();
      montre(q.clientX, q.clientY);
    } else if (e.dataset.bulle) {
      const r = e.getBoundingClientRect();
      montre(r.left, r.bottom - 12);
    } else cacheBulle();
  });
  return e;
};
// Un texte du jeu avec sa mise en forme (gras, italique, retours), sans rien d'autre : ni lien, ni image, ni attribut
const PERMIS = new Set(['STRONG', 'B', 'EM', 'I', 'BR', 'P', 'DIV', 'SPAN', 'UL', 'LI', 'H1']);
export const riche = (t) => {
  const suit = (n) =>
    n.nodeType === 3
      ? n.textContent.replace(/\s+/g, ' ')
      : n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName)
        ? null
        : PERMIS.has(n.nodeName)
          ? ajout(el(n.nodeName.toLowerCase()), [...n.childNodes].map(suit))
          : [...n.childNodes].map(suit);
  return [
    ...(t instanceof Node ? t : new DOMParser().parseFromString(String(t || ''), 'text/html').body).childNodes,
  ].map(suit);
};
// Les bulles du jeu : un état, un objet, les points d'action
const h1 = (t, i) => ajout(el('h1', i ? 'flex right large-gap' : ''), [t, i && img(i)]);
export const bulleEtat = (e, i, t, x) => {
  const d = B.etats[i.replace(/^(s_|status_)/, '')];
  e.dataset.bulle = 1;
  return bulle(e, () => (x ? riche(x) : [h1(d?.[0] || t), d?.[1]]), 'item');
};
export const bulleObjet = (e, k) =>
  bulle(
    e,
    () => {
      const d = O[id(k)] || { n: k };
      return [
        h1(d.n, 'o_' + (d.i || k)),
        div('', riche(d.q || B.objets[id(k)])),
        d.l || d.d || d.c === 'Armor'
          ? div(
              'proprietes',
              d.l ? div('', 'Objet encombrant') : null,
              d.d ? div('', `Décoration : ${d.d}`) : null,
              d.c === 'Armor' ? div('', 'Objet de défense') : null,
            )
          : null,
      ];
    },
    'item',
  );
export const bullePA = (e, x) => {
  e.dataset.bulle = 1;
  return bulle(e, () => (x ? riche(x) : [h1('Points d’action'), el('em', '', B.pa)]), 'help');
};
export const btnAide = (...n) => {
  const a = el('a', 'help-button', 'Aide');
  a.tabIndex = 0;
  return bulle(a, () => n.flat());
};
export const fort = (t) => el('strong', '', t),
  br = () => el('br');
