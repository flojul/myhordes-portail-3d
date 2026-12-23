// Dehors : les quatre vraies flèches de la carte du jeu sont posées autour du personnage, dans la 3D.
// Elles ne sont ni copiées ni cliquées par le portail : seule leur place à l'écran change. Aucune requête, aucun clic envoyé.
globalThis.portail3dFleches = () => {
  const H = document.documentElement, NOMS = ['north', 'west', 'east', 'south'], F = 'html.portail3d.portail3d-fleches #content hordes-map .zone-plane-controls';
  const STYLE = `${F} { transform: none !important; left: -10% !important; top: -10% !important; width: 120% !important; height: 120% !important; }
    ${F} > .action-move { position: fixed !important; right: auto !important; bottom: auto !important; margin: -24px 0 0 -48px !important; width: 96px !important; height: 48px !important; visibility: visible !important; pointer-events: auto !important; transform-origin: center !important; filter: drop-shadow(0 0 3px #000) drop-shadow(0 1px 5px rgba(0, 0, 0, .8)); }
    ${F} > .action-move.on-route { filter: hue-rotate(90deg) drop-shadow(0 0 3px #000); }
    ${NOMS.map((n) => `${F} > .action-move-${n} { left: var(--f-${n}-x) !important; top: var(--f-${n}-y) !important; transform: rotate(var(--f-${n}-a)) !important; }`).join('\n    ')}
    html.portail3d.portail3d-fleches.portail3d-pas #content hordes-map .action-move { opacity: 0; pointer-events: none !important; }`;
  let fin = 0; const montre = (v) => H.classList.toggle('portail3d-fleches', v), libere = () => { clearTimeout(fin); fin = 0; H.classList.remove('portail3d-pas'); };
  // Un pas demandé : les flèches s'effacent jusqu'à l'arrivée (ou 4 s, si le jeu a refusé le déplacement)
  addEventListener('click', (e) => { if (e.isTrusted && H.classList.contains('portail3d-fleches') && e.target.closest?.('hordes-map .action-move')) { H.classList.add('portail3d-pas'); clearTimeout(fin); fin = setTimeout(libere, 4000); } }, true);
  return {
    // L : [x, y, angle] pour nord, ouest, est et sud ; rien quand le personnage marche ou n'est pas dehors
    recoit(L) {
      if (!Array.isArray(L) || L.length !== 4 || !L.flat().every(Number.isFinite)) { libere(); return montre(false); }
      if (!document.getElementById('portail3d-style-fleches')) { const s = document.createElement('style'); s.id = 'portail3d-style-fleches'; s.textContent = STYLE; document.head.append(s); }
      L.forEach(([x, y, a], i) => { const n = '--f-' + NOMS[i]; H.style.setProperty(n + '-x', x + 'px'); H.style.setProperty(n + '-y', y + 'px'); H.style.setProperty(n + '-a', a + 'deg'); }); montre(true);
    },
    rend() { libere(); montre(false); },
  };
};
