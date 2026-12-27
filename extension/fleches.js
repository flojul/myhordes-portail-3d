// Dehors : le portail dessine quatre flèches sur le sable, autour du personnage ; les quatre vraies flèches de la carte du jeu, rendues transparentes, sont posées dessus.
// Quand la souris va sur la carte, elles y reprennent leur place et leur aspect d'origine ; le reste du temps, leur dessin y reste affiché.
// La colonne de la carte (carte, points de contrôle, guide) passe à gauche, sous le menu du portail.
// Rien n'est cliqué par le portail : seuls la place et l'aspect changent. Aucune requête, aucun clic envoyé.
globalThis.portail3dFleches = (dit) => {
  const H = document.documentElement, NOMS = ['north', 'west', 'east', 'south'], C = '#content hordes-map .zone-plane-controls', F = 'html.portail3d.portail3d-fleches:not(.portail3d-carte) ' + C, W = 82.8, T = 27.45;
  // Le dessin des flèches du jeu (img/icons/map/226 et 227.svg), tourné pour chaque côté
  const TRACE = 'M43.1.55l36.45 20.3q1.15.65 1.75 1.9l.15.2q.55 1.3.25 2.75l-.05.15-.2.6H.4l-.2-.6-.05-.15q-.35-1.45.25-2.75l.1-.2q.6-1.25 1.8-1.9L38.75.55q1-.55 2.15-.55h.05q1.1 0 2.15.55', TOUR = { north: `translate(.5 .5)`, south: `rotate(180 ${W / 2} ${T / 2}) translate(.5 .5)`, west: `translate(0 ${W}) rotate(-90) translate(.5 .5)`, east: `translate(${T} 0) rotate(90) translate(.5 .5)` };
  const dessin = (n, e) => { const [l, h] = n === 'north' || n === 'south' ? [W, T] : [T, W], [c, o, t] = e.route ? ['#5cf2c4', .2, '#5cf2c4'] : [['#d7ff5b', '#fecd25', '#ff5024'][e.danger] || '#d7ff5b', e.danger ? .298 : .2, '#d7ff5b']; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}"><path transform="${TOUR[n]}" d="${TRACE}" fill="${c}" fill-opacity="${o}" stroke="${t}" stroke-opacity=".6"/></svg>`)}")`; };
  const STYLE = `${F} { transform: none !important; left: calc((1 - var(--f-z, 1.2)) * 50%) !important; top: calc((1 - var(--f-z, 1.2)) * 50%) !important; width: calc(var(--f-z, 1.2) * 100%) !important; height: calc(var(--f-z, 1.2) * 100%) !important; } html.portail3d.portail3d-fleches ${C} { transition: none !important; }
    ${F} > .action-move { position: fixed !important; right: auto !important; bottom: auto !important; margin: 0 !important; background: none !important; filter: none !important; visibility: visible !important; pointer-events: auto !important; transform: translate(-50%, -50%) !important; }
    ${F}::after { content: ""; position: absolute; inset: 0; z-index: 4; pointer-events: none; background-repeat: no-repeat; background-image: var(--f-north, none), var(--f-south, none), var(--f-west, none), var(--f-east, none); --a: calc(var(--f-z, 1.2) * 81px); --b: calc(var(--f-z, 1.2) * 26.85px); background-size: var(--a) var(--b), var(--a) var(--b), var(--b) var(--a), var(--b) var(--a); background-position: 50% calc(var(--f-z, 1.2) * 16.6px), 50% calc(100% - var(--f-z, 1.2) * 11.6px), calc(var(--f-z, 1.2) * 17.1px) 50%, calc(100% - var(--f-z, 1.2) * 17.1px) 50%; }
    /* le jeu décale sa carte selon la souris : pas quand elle est sur une flèche, loin de la carte */
    html.portail3d.portail3d-fleches:not(.portail3d-carte) #content hordes-map .react_map_area:has(.action-move:hover) .zone-plane-parent { transform: none !important; }
    ${NOMS.map((n) => `${F} > .action-move-${n} { left: var(--f-${n}-x) !important; top: var(--f-${n}-y) !important; width: var(--f-${n}-l) !important; height: var(--f-${n}-h) !important; clip-path: var(--f-${n}-f); }`).join('\n    ')}
    html.portail3d.portail3d-fleches.portail3d-pas #content hordes-map .action-move { opacity: 0; pointer-events: none !important; }
    html.portail3d.portail3d-gauche [data-portail3d] > .manual-background { position: fixed !important; left: var(--g-x); top: var(--g-y); width: var(--g-l) !important; max-width: none !important; max-height: var(--g-h); margin: 0 !important; box-sizing: border-box; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #7e4d2a transparent; visibility: visible !important; pointer-events: auto; }
    html.portail3d.portail3d-gauche [data-portail3d] > .manual-background ~ .cell:not(.flavour-quote) { width: 100% !important; max-width: none !important; margin-left: 0 !important; }`;
  const style = () => { if (document.getElementById('portail3d-style-fleches')) return; const s = document.createElement('style'); s.id = 'portail3d-style-fleches'; s.textContent = STYLE; document.head.append(s); };
  let fin = 0, lecture = 0, tactile = 0, vif = null, dernier = ''; const actif = () => H.classList.contains('portail3d-fleches');
  // Ce que le jeu montre de ses flèches : présente ou non, danger, itinéraire. Seules ces classes sont lues ; elles colorent les flèches de la 3D et leur dessin sur la carte
  function lit() {
    const c = document.querySelector(C), E = NOMS.map((n) => { const f = c?.querySelector(`:scope > .action-move-${n}`), k = f?.classList; return { la: !!f, danger: k?.contains('action-move-danger-2') ? 2 : k?.contains('action-move-danger-1') ? 1 : 0, route: !!k?.contains('on-route') }; });
    const m = { quoi: 'fleches', E, vif, pas: H.classList.contains('portail3d-pas') }, k = JSON.stringify(m); if (k === dernier) return; dernier = k; E.forEach((e, i) => H.style.setProperty('--f-' + NOMS[i], e.la ? dessin(NOMS[i], e) : 'none')); dit(m);
  }
  const libere = () => { clearTimeout(fin); fin = 0; H.classList.remove('portail3d-pas'); }, surCarte = (v) => { clearTimeout(tactile); H.classList.toggle('portail3d-carte', v); };
  function montre(v) { if (v === actif()) return; if (v) { style(); const c = document.querySelector(C), z = c && new DOMMatrix(getComputedStyle(c).transform).a; if (z > .5 && z < 3) H.style.setProperty('--f-z', z.toFixed(3)); lecture = setInterval(lit, 200); } else { clearInterval(lecture); vif = null; dernier = ''; surCarte(false); } H.classList.toggle('portail3d-fleches', v); }
  // La souris sur la carte : les vraies flèches y sont. Ailleurs : autour du personnage
  const pointe = (e) => { if (!actif()) return; const r = document.querySelector(C)?.parentElement.getBoundingClientRect(), la = !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom, f = e.target.closest?.('hordes-map .action-move'), i = f ? NOMS.findIndex((n) => f.classList.contains('action-move-' + n)) : -1; surCarte(la); if (la && e.pointerType === 'touch') tactile = setTimeout(surCarte, 3000, false); const v = i < 0 || e.pointerType === 'touch' ? null : i; if (v !== vif) { vif = v; lit(); } };
  for (const t of ['pointerover', 'pointermove', 'pointerdown']) addEventListener(t, pointe, { capture: true, passive: true });
  document.addEventListener('pointerout', (e) => { if (e.relatedTarget || !actif() || e.pointerType === 'touch') return; surCarte(false); if (vif !== null) { vif = null; lit(); } }, { passive: true });
  // Un pas demandé : les flèches s'effacent jusqu'à l'arrivée (ou 4 s, si le jeu a refusé le déplacement)
  addEventListener('click', (e) => { if (e.isTrusted && actif() && e.target.closest?.('hordes-map .action-move')) { H.classList.add('portail3d-pas'); clearTimeout(fin); fin = setTimeout(() => { libere(); lit(); }, 4000); lit(); } }, true);
  return {
    // L : [x, y, largeur, hauteur, puis les points de la zone à cliquer, en % (le triangle, moins les personnes debout devant)] pour nord, ouest, est et sud ; rien quand le personnage marche ou n'est pas dehors
    recoit(L) {
      if (!Array.isArray(L) || L.length !== 4 || !L.every((q) => Array.isArray(q) && q.length >= 10 && q.length < 600 && q.length % 2 === 0 && q.every(Number.isFinite))) { libere(); return montre(false); }
      L.forEach(([x, y, l, h, ...f], i) => { const n = '--f-' + NOMS[i]; H.style.setProperty(n + '-x', x + 'px'); H.style.setProperty(n + '-y', y + 'px'); H.style.setProperty(n + '-l', l + 'px'); H.style.setProperty(n + '-h', h + 'px'); H.style.setProperty(n + '-f', `polygon(${f.map((v, k) => v + '%' + (k % 2 && k < f.length - 1 ? ',' : '')).join(' ')})`); }); montre(true); lit();
    },
    // La place de la colonne de la carte, à gauche ; rien : elle reste dans la page
    gauche(r) { if (!r) return H.classList.remove('portail3d-gauche'); style(); for (const k of 'xylh') H.style.setProperty('--g-' + k, Math.round(+r[k] || 0) + 'px'); H.classList.add('portail3d-gauche'); },
    rend() { libere(); montre(false); H.classList.remove('portail3d-gauche'); },
  };
};
