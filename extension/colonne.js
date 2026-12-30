// Dehors : la colonne de la carte du jeu (carte, flèches, points de contrôle, guide) passe à gauche, sous le menu du
// portail. Seule sa place change : les flèches restent sur la carte du jeu, avec leur aspect et leurs bulles.
globalThis.portail3dColonne = () => {
  const racine = document.documentElement,
    STYLE = `html.portail3d.portail3d-gauche [data-portail3d] > .manual-background { position: fixed !important; left: var(--g-x); top: var(--g-y); width: var(--g-l) !important; max-width: none !important; max-height: var(--g-h); margin: 0 !important; box-sizing: border-box; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #7e4d2a transparent; visibility: visible !important; pointer-events: auto; }
    html.portail3d.portail3d-gauche [data-portail3d] > .manual-background ~ .cell:not(.flavour-quote) { width: 100% !important; max-width: none !important; margin-left: 0 !important; }`;
  // La place de la colonne, à gauche ; rien : elle reste dans la page
  return (place) => {
    if (!place) return racine.classList.remove('portail3d-gauche');
    if (!document.getElementById('portail3d-style-colonne')) {
      const style = document.createElement('style');
      style.id = 'portail3d-style-colonne';
      style.textContent = STYLE;
      document.head.append(style);
    }
    for (const cote of 'xylh') racine.style.setProperty('--g-' + cote, Math.round(+place[cote] || 0) + 'px');
    racine.classList.add('portail3d-gauche');
  };
};
