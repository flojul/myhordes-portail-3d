// Dehors : les quatre vraies flèches de la carte du jeu sont posées autour du personnage, dans la 3D, avec l'aspect des boutons du jeu ;
// et la colonne de la carte (carte, points de contrôle, guide) passe à gauche, sous le menu du portail.
// Rien n'est copié ni cliqué par le portail : seuls la place et l'aspect changent. Aucune requête, aucun clic envoyé.
globalThis.portail3dFleches = () => {
  const H = document.documentElement, NOMS = ['north', 'west', 'east', 'south'], F = 'html.portail3d.portail3d-fleches #content hordes-map .zone-plane-controls';
  const STYLE = `${F} { transform: none !important; left: -10% !important; top: -10% !important; width: 120% !important; height: 120% !important; }
    ${F} > .action-move { position: fixed !important; right: auto !important; bottom: auto !important; margin: 0 !important; height: auto !important; box-sizing: border-box; padding: 4px 12px 5px; text-align: center; font-size: 1.4rem; font-weight: 700; line-height: 1.2; font-variant: small-caps; color: #f0d79e; white-space: nowrap; background: #a5381b var(--f-fond, none) center / cover !important; border: 1px solid #000; box-shadow: 0 0 0 1px #be9766, 0 2px 8px rgba(0, 0, 0, .5); visibility: visible !important; pointer-events: auto !important; transform: translate(-50%, -50%) !important; filter: none; }
    ${F} > .action-move:hover { filter: brightness(1.2); color: #fff; }
    ${F} > .action-move::before, ${F} > .action-move::after { display: block; } ${F} > .action-move::after { font-size: 1.1rem; font-weight: 400; font-variant: normal; color: #ffe9c4; } @media (max-width: 640px) { ${F} > .action-move::after { white-space: normal; line-height: 1.15; } }
    ${F} > .action-move.action-move-danger-1 { box-shadow: 0 0 0 2px #f0a03c, 0 2px 8px rgba(0, 0, 0, .5); } ${F} > .action-move.action-move-danger-2 { box-shadow: 0 0 0 2px #ff4a2a, 0 2px 8px rgba(0, 0, 0, .5); }
    ${F} > .action-move.on-route { box-shadow: 0 0 0 2px #b4da4c, 0 2px 8px rgba(0, 0, 0, .5); } /* l'itinéraire suivi et les dangers que le jeu signale par la couleur de ses flèches */
    /* le jeu décale sa carte selon la souris : pas quand elle est sur une flèche, loin de la carte */
    html.portail3d.portail3d-fleches #content hordes-map .react_map_area:has(.action-move:hover) .zone-plane-parent { transform: none !important; }
    ${NOMS.map((n) => `${F} > .action-move-${n} { left: var(--f-${n}-x) !important; top: var(--f-${n}-y) !important; width: var(--f-${n}-l) !important; } ${F} > .action-move-${n}::before { content: var(--f-${n}-nom); } ${F} > .action-move-${n}::after { content: var(--f-${n}-t); }`).join('\n    ')}
    html.portail3d.portail3d-fleches.portail3d-pas #content hordes-map .action-move { opacity: 0; pointer-events: none !important; }
    html.portail3d.portail3d-gauche [data-portail3d] > .manual-background { position: fixed !important; left: var(--g-x); top: var(--g-y); width: var(--g-l) !important; max-width: none !important; max-height: var(--g-h); margin: 0 !important; box-sizing: border-box; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #7e4d2a transparent; visibility: visible !important; pointer-events: auto; }
    html.portail3d.portail3d-gauche [data-portail3d] > .manual-background ~ .cell:not(.flavour-quote) { width: 100% !important; max-width: none !important; margin-left: 0 !important; }`;
  const style = () => { if (document.getElementById('portail3d-style-fleches')) return; const s = document.createElement('style'); s.id = 'portail3d-style-fleches'; s.textContent = STYLE; document.head.append(s); };
  const phrase = (t) => JSON.stringify(String(t).replace(/[^\p{L}\p{N} ,.’'-]/gu, '').slice(0, 60));
  let fin = 0, fond = ''; const montre = (v) => H.classList.toggle('portail3d-fleches', v), libere = () => { clearTimeout(fin); fin = 0; H.classList.remove('portail3d-pas'); };
  // Un pas demandé : les flèches s'effacent jusqu'à l'arrivée (ou 4 s, si le jeu a refusé le déplacement)
  addEventListener('click', (e) => { if (e.isTrusted && H.classList.contains('portail3d-fleches') && e.target.closest?.('hordes-map .action-move')) { H.classList.add('portail3d-pas'); clearTimeout(fin); fin = setTimeout(libere, 4000); } }, true);
  return {
    // L : [x, y, largeur, nom, texte] pour nord, ouest, est et sud ; rien quand le personnage marche ou n'est pas dehors
    recoit(L) {
      if (!Array.isArray(L) || L.length !== 4 || !L.every((q) => Array.isArray(q) && q.slice(0, 3).every(Number.isFinite))) { libere(); return montre(false); }
      style(); if (!fond) { const b = document.querySelector('#content button:not(.map_button, .inline)'), f = b && getComputedStyle(b).backgroundImage; if (f?.startsWith('url(')) H.style.setProperty('--f-fond', fond = f); }
      L.forEach(([x, y, l, nom, t], i) => { const n = '--f-' + NOMS[i]; H.style.setProperty(n + '-x', x + 'px'); H.style.setProperty(n + '-y', y + 'px'); H.style.setProperty(n + '-l', l + 'px'); H.style.setProperty(n + '-nom', phrase(nom)); H.style.setProperty(n + '-t', phrase(t)); }); montre(true);
    },
    // La place de la colonne de la carte, à gauche ; rien : elle reste dans la page
    gauche(r) { if (!r) return H.classList.remove('portail3d-gauche'); style(); for (const k of 'xylh') H.style.setProperty('--g-' + k, Math.round(+r[k] || 0) + 'px'); H.classList.add('portail3d-gauche'); },
    rend() { libere(); montre(false); H.classList.remove('portail3d-gauche'); },
  };
};
