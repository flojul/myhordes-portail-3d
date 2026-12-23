// Le bandeau du portail n'est pas une copie : c'est celui de la page du jeu, avec ses boutons, ses bulles, son sac et son horloge, déplacé par bandeau.css.
// Le portail n'y ajoute qu'un encadré (défense et attaque estimée) et donne au bouton burger du jeu l'ouverture du menu de la ville.
// Un clic du joueur sur une page (Forums, Votre âme, aide des états…) ouvre d'abord le panneau, puis le pont clique ce même élément, une seule fois.
globalThis.bandeauPortail3d = (dit, versCadre) => {
  const H = document.documentElement, LIEUX = [[/^\/jx\/forum(\/|$)/, 'forum'], [/^\/jx\/game\/raventimes/, 'gazette'], [/^\/jx\/soul(\/|$)/, 'ame'], [/^\/jx\/help(\/|$)/, 'aide']], ARRETS = '.text-menu > li, .ulcont > div > .link, .ulcont > div:has(> .bp, > .pm, > .sp), .status > li:not(.text), .rucksack > .item';
  let etat = null, barre = null, vise = null, foyer = -1, bas = -1; const arrets = () => [...barre.querySelectorAll('[tabindex="0"]')];
  const mesure = () => { if (!etat) return; const g = barre?.querySelector('.status-ghoul'), b = barre?.isConnected ? Math.ceil(Math.max(barre.getBoundingClientRect().bottom, g ? g.getBoundingClientRect().bottom + 2 : 0)) : 0; if (b !== bas) dit({ quoi: 'bandeau', bas: bas = b }); }, taille = new ResizeObserver(mesure);
  const fait = (n, c, ...L) => { const e = document.createElement(n); if (c) e.className = c; e.append(...L); return e; };
  function encadre() {
    const D = etat.def, av = barre.querySelector('.portail3d-defenses'), cle = D ? D.join('|') : ''; if ((av?.dataset.cle || '') === cle) return; av?.remove(); if (!D) return;
    const [d, z] = D, puce = (u, t) => { const i = fait('img'); i.src = u; i.alt = ''; return fait('li', '', i, fait('b', '', t)); }, e = fait('div', 'ulcont portail3d-defenses', fait('ul', '', puce(D[2], d), puce(D[3], z || '?')), fait('div', 'tooltip help', 'Défense de la ville : ', fait('strong', '', d), fait('br'), 'Attaque estimée cette nuit : ', fait('strong', '', z || 'inconnue'))); e.dataset.cle = cle; e.setAttribute('role', 'button'); e.tabIndex = 0; e.setAttribute('aria-label', `Défense de la ville : ${d}. Attaque estimée cette nuit : ${z || 'inconnue'}.`); barre.append(e);
  }
  // Appelé à chaque changement de la page : le jeu refait son bandeau d'une page à l'autre
  function pose() {
    if (!etat) return; const b = document.querySelector('#gma > .game-bar'); if (b !== barre) { taille.disconnect(); barre = b; if (b) taille.observe(b); } H.classList.toggle('portail3d-bandeau', !!b); H.classList.toggle('portail3d-menu', etat.menu); if (!b) return mesure();
    encadre(); b.querySelectorAll(ARRETS).forEach((e) => { if (!e.hasAttribute('tabindex')) { e.tabIndex = 0; e.dataset.portail3dTab = ''; } }); const m = b.querySelector('.burger-button'); if (m) { m.setAttribute('role', 'button'); m.setAttribute('aria-label', 'Menu de la ville'); m.setAttribute('aria-expanded', etat.menu); }
    if (foyer >= 0 && document.activeElement === document.body) arrets()[foyer]?.focus({ preventScroll: true }); mesure();
  }
  function agit(t) {
    if (t.closest('.burger-button')) { if (!etat.menu) versCadre(); dit({ quoi: 'menu' }); return true; } if (t.closest('.portail3d-defenses')) { dit({ quoi: 'ouvre', lieu: 'apercu' }); return true; }
    const a = t.closest('[x-ajax-href], [data-link]'); if (!a || !barre.contains(a)) return false; const c = new URL(a.getAttribute('x-ajax-href') || a.dataset.link, location.href).pathname, lieu = a.matches('.back-dash') ? 'retour' : LIEUX.find(([re]) => re.test(c))?.[1]; if (!lieu) return false;
    vise = { a, lieu }; dit({ quoi: 'ouvre', lieu }); return true;
  }
  // Sur #content et non plus haut : le premier appui au doigt, que le jeu garde pour montrer la bulle, n'arrive pas jusqu'ici
  const chez = document.querySelector('#content') || document.body, dedans = (e) => etat && barre?.contains(e.target);
  chez.addEventListener('click', (e) => { if (!e.isTrusted || !dedans(e)) return; foyer = -1; if (agit(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  chez.addEventListener('keydown', (e) => { if (!dedans(e) || !/^(Enter| )$/.test(e.key) || e.target.closest('button, a')) return; const i = arrets().indexOf(e.target); if (agit(e.target)) { foyer = e.target.closest('.burger-button') ? -1 : i; e.preventDefault(); } });
  // Au clavier, les bulles du jeu s'ouvrent comme sous la souris
  const survol = (e, quoi) => { const r = e.getBoundingClientRect(); e.dispatchEvent(new MouseEvent(quoi, { clientX: r.left, clientY: r.bottom - 8 })); }; let bulle = null;
  chez.addEventListener('focusin', (e) => { if (dedans(e) && e.target.matches(':focus-visible') && !(foyer >= 0 && arrets()[foyer] === e.target)) survol(bulle = e.target, 'mouseenter'); foyer = -1; }); chez.addEventListener('focusout', (e) => { if (e.target === bulle) { survol(bulle, 'mouseleave'); bulle = null; } });
  return {
    pose, recoit: (m) => { etat = { menu: !!m.menu, def: m.def || null }; pose(); }, foyer: () => barre?.querySelector('.burger-button')?.focus({ preventScroll: true }),
    // L'élément que le joueur vient de cliquer, s'il mène bien là où le portail demande d'aller
    prend: (lieu) => { const v = vise; vise = null; return v?.a.isConnected && (v.lieu === lieu || v.lieu === 'retour' && /^(town\/dashboard|beyond\/desert)$/.test(lieu)) ? v.a : null; },
    // Le jeu retrouve son bandeau tel quel ; « resize » lui fait recalculer ce qui tient sur la ligne
    rend: () => { etat = null; bas = -1; taille.disconnect(); barre?.querySelector('.portail3d-defenses')?.remove(); document.querySelectorAll('[data-portail3d-tab]').forEach((e) => { e.removeAttribute('tabindex'); delete e.dataset.portail3dTab; }); barre = vise = null; H.classList.remove('portail3d-bandeau', 'portail3d-menu'); dispatchEvent(new Event('resize')); },
  };
};
