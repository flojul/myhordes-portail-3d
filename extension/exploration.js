// Dans un bâtiment (/jx/beyond/explore) : ce que le jeu affiche à cet instant est décrit au portail, qui le montre en 3D derrière les vraies flèches et les vrais boutons.
// Lecture seule : aucune requête, aucun clic ni touche envoyés. Le geste du joueur sur la carte est seulement noté, pour savoir de quel côté il part.
globalThis.portail3dExploration = (dit) => {
  const H = document.documentElement, q = (s) => document.querySelector('#content ' + s), ICI = /^\/jx\/beyond\/explore(\/|$)/, dedans = () => ICI.test(location.pathname);
  // Le bouton d'une porte (entrer, sortir, escalier, serrure, quitter le bâtiment), reconnu par ce qu'il fait et non par son texte. Un bouton fermé par le jeu n'en est pas un.
  const PORTE = '#content #beyond_desert_content :is(#enter_button:not([data-disabled]), button[data-fetch-method="put"][data-fetch$="/e-ruin/imprint"], button[data-fetch-method="delete"][data-fetch$="/e-ruin/explore"])';
  const STYLE = `html.portail3d-carte .map-box .ruin_map_react { width: var(--r-w) !important; }
    html.portail3d.portail3d-ruine [data-portail3d] { left: auto !important; right: 0 !important; top: var(--r-haut) !important; width: var(--r-l) !important; max-height: none !important; bottom: 0 !important; height: auto !important; padding: 8px 10px 14px !important; display: flex !important; flex-flow: column nowrap; gap: 8px; visibility: visible !important; pointer-events: none; }
    html.portail3d.portail3d-ruine [data-portail3d] > :is(#beyond_desert_content, .manual-background) { display: block; float: none !important; width: 100% !important; max-width: none !important; margin: 0 !important; background: none !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; } html.portail3d.portail3d-ruine #beyond_desert_content { order: -1; pointer-events: auto; background: rgba(30, 17, 9, .86) !important; border: 1px solid #7e4d2a !important; padding: 6px 8px !important; box-sizing: border-box; }
    html.portail3d.portail3d-ruine #beyond_desert_content .cell.rw-6 { width: 100% !important; float: none !important; } html.portail3d.portail3d-ruine .beginner-mode { pointer-events: auto; background: rgba(30, 17, 9, .8); } html.portail3d.portail3d-ruine :is(.zone-beyond, .flavour-quote) { display: none !important; }
    html.portail3d.portail3d-ruine .map-box { position: fixed !important; left: var(--r-x); top: var(--r-y); width: var(--r-w) !important; height: var(--r-w); margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; box-shadow: none !important; transform: scale(var(--r-k)); transform-origin: 0 0; pointer-events: auto; }
    html.portail3d.portail3d-ruine .map-box .ruin_map_react > .map { background: none; border-color: transparent; } html.portail3d.portail3d-ruine .map-box :is(.frame, .controls, canvas.webgl) { visibility: hidden !important; } html.portail3d.portail3d-ruine .map-box .canvas.c2d { opacity: 1 !important; } html.portail3d.portail3d-ruine .map-box .c2d canvas:first-child:not(:only-child) { opacity: 0; } html.portail3d.portail3d-ruine .map-box .c2d canvas:nth-child(3) { opacity: .12; mix-blend-mode: screen; }
    /* le vrai bouton du jeu, posé contre la porte de la 3D ; sans la classe portail3d-porte, il est à sa place dans la page */
    html.portail3d.portail3d-ruine.portail3d-porte ${PORTE} { position: fixed !important; left: var(--r-px) !important; top: var(--r-py) !important; right: auto !important; bottom: auto !important; width: max-content !important; max-width: min(190px, 40vw) !important; margin: 0 !important; z-index: 7 !important; pointer-events: auto; box-shadow: 0 0 0 1px #0b1806, 0 0 0 2px #d7ff5b, 0 2px 10px #000; }
    /* plein écran : le bandeau du jeu se rentre, le bouton Menu le ramène */
    html.portail3d.portail3d-ruine:not(.portail3d-menu) :is(#gma, #gma *, .game-clock, .game-clock *, .game-logout, .game-logout *, .header-directory, .header-directory *) { visibility: hidden !important; pointer-events: none !important; }`;
  let marche = false, presse = false, minuteur = 0, v = 0, geste = null, cadre = null, dernier = null, change = 0, large = 300;
  // Le jeu ne redessine pas son couloir quand sa carte change de largeur : il reste décalé jusqu'au pas suivant. Sa largeur est donc gardée telle quelle, du premier regard à la sortie.
  function tiens() { if (!document.getElementById('portail3d-style-ruine')) { const s = document.createElement('style'); s.id = 'portail3d-style-ruine'; s.textContent = STYLE; document.head.append(s); } if (H.classList.contains('portail3d-carte')) return; const w = q('.ruin_map_react')?.getBoundingClientRect().width; if (w) { large = w; H.style.setProperty('--r-w', w + 'px'); H.classList.add('portail3d-carte'); } }
  // L'écran : la carte du jeu, carrée, aussi grande que possible ; à droite (en dessous sur un téléphone), ses boutons, son sac et le sol. Elle est agrandie sans changer de largeur : ses calculs d'image restent les mêmes.
  function range() {
    const l = innerWidth, h = innerHeight, cote = l >= 820 && l > h * 1.05, p = cote ? Math.min(360, l * .36) : l, c = Math.floor(cote ? Math.min(h - 16, l - p - 12) : Math.min(l - 8, h * .56)), x = Math.round((cote ? l - p : l) / 2 - c / 2), y = cote ? Math.round((h - c) / 2) : 46;
    cadre = { x, y, l: c }; for (const [k, a] of Object.entries({ x: x + 'px', y: y + 'px', k: c / large, l: p + 'px', haut: (cote ? 0 : y + c) + 'px' })) H.style.setProperty('--r-' + k, a);
  }
  /* ---------- Le bouton d'une porte ---------- */
  let ou = null, fuite = 0; const ACCROCHE = 'portail3d-porte', portes = () => document.querySelectorAll(PORTE), sig = () => (q('hordes-inventory[data-inventory-b-type="desert"]')?.dataset.inventoryBId || '') + !!q('#scavenge_button');
  // Sa taille une fois posé, pour que le portail lui trouve une place ; rien s'il n'y en a pas exactement un
  function bouton() { const L = portes(); if (L.length !== 1 || !H.classList.contains('portail3d-ruine')) return null; const la = H.classList.contains(ACCROCHE); H.classList.add(ACCROCHE); const r = { k: L[0].id ? 'porte' : /explore$/.test(L[0].dataset.fetch) ? 'sortie' : 'serrure', l: L[0].offsetWidth, h: L[0].offsetHeight }; H.classList.toggle(ACCROCHE, la); return r.l ? r : null; }
  // Posé seulement pour la case où le portail l'a placé, et jamais pendant qu'on appuie dessus ; il glisse de sa place à la porte
  function accroche() {
    const L = portes(), b = L[0], oui = !!ou && marche && L.length === 1 && ou.sig === sig(), la = H.classList.contains(ACCROCHE); if (!oui) { if (la) H.classList.remove(ACCROCHE); return; } if (b.matches(':active')) { setTimeout(accroche, 150); return; }
    const a = la ? null : b.getBoundingClientRect(); H.style.setProperty('--r-px', ou.x + 'px'); H.style.setProperty('--r-py', ou.y + 'px'); if (la) return; H.classList.add(ACCROCHE); const n = b.getBoundingClientRect(); if (a.width && n.width && !matchMedia('(prefers-reduced-motion: reduce)').matches) b.animate([{ translate: `${a.left - n.left}px ${a.top - n.top}px` }, { translate: '0 0' }], { duration: 240, easing: 'ease-out' });
  }
  const petite = document.createElement('canvas'), fl = document.createElement('canvas'); petite.width = petite.height = 150; fl.width = fl.height = 50; const c0 = petite.getContext('2d', { willReadFrequently: true }), c1 = fl.getContext('2d', { willReadFrequently: true });
  function image() {
    const C = [...document.querySelectorAll('#content hordes-map-e-ruin .c2d canvas')]; if (C.length !== 3 || !C[0].width) return {};      // moins de trois : la carte charge encore
    c0.globalCompositeOperation = 'copy'; c0.drawImage(C[0], 0, 0, 150, 150); c0.globalCompositeOperation = 'destination-over'; c0.fillStyle = '#000'; c0.fillRect(0, 0, 150, 150); c1.clearRect(0, 0, 50, 50); c1.drawImage(C[1], 0, 0, 50, 50);
    const vu = (x, y) => { const d = c1.getImageData(x, y, 4, 4).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; return s / 16; };
    return { px: c0.getImageData(0, 0, 150, 150).data, fl: { n: vu(23, 3), e: vu(43, 23), s: vu(23, 43), o: vu(3, 23) } };
  }
  function faits() {
    const e = q('hordes-map-e-ruin'), cles = []; for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); if (k.startsWith('mh_rex_zc_')) cles.push([k.slice(10), sessionStorage.getItem(k)]); }
    return { lieu: e?.dataset.skin || '', nom: e?.dataset.name || '', ici: q('hordes-inventory[data-inventory-b-type="desert"]')?.dataset.inventoryBId || '', entree: !!q('button[data-fetch-method="delete"][data-fetch$="/e-ruin/explore"]'), piece: !!q('#scavenge_button'), porte: !!q('#enter_button'), serrure: !!q('button[data-fetch-method="put"][data-fetch$="/e-ruin/imprint"]'), cerne: !!q('.zone-blocked-warning'), bouton: bouton(), fuite: fuite ? Date.now() - fuite : null, cles };
  }
  function envoie() {
    clearTimeout(minuteur); if (!marche) return; if (dedans()) { tiens(); let r; try { r = { ...faits(), ...image() }; } catch (x) { r = { erreur: String(x.message || x) }; } const s = r.ici + r.piece; if (s !== dernier && dernier != null) change = performance.now(); range(); dit({ quoi: 'explore', v, neuf: s !== dernier, geste: geste && { d: geste.d, il: Date.now() - geste.t }, cadre, depuis: change ? performance.now() - change : 1e6, ...r }); if (s !== dernier) { dernier = s; presse = true; geste = null; fuite = 0; } }
    // Après un pas, on relit quand le jeu a fini de faire glisser son image : juste avant, juste après, puis souvent tant que le portail n'a pas confirmé
    const d = change ? performance.now() - change : 1e6; minuteur = setTimeout(envoie, !presse ? 1500 : d < 950 ? 950 - d : d < 1040 ? 1040 - d : 90);
  }
  const guet = new MutationObserver(() => { v++; if (marche && ou) accroche(); if (marche && dedans() && !guet.va) { guet.va = true; setTimeout(() => { guet.va = false; envoie(); }, 20); } });
  addEventListener('pointerup', (e) => { const m = marche && e.isTrusted && e.target.closest?.('hordes-map-e-ruin .c2d'); if (!m) return; const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; geste = Math.max(Math.abs(x), Math.abs(y)) < .33 ? null : { d: Math.abs(x) > Math.abs(y) ? (x > 0 ? 'e' : 'o') : y > 0 ? 's' : 'n', t: Date.now() }; }, true);
  // « S'enfuir » cliqué par le joueur : noté, pour montrer la bousculade quand le jeu l'aura acceptée
  addEventListener('click', (e) => { if (marche && e.isTrusted && e.target.closest?.('#content button[data-fetch$="/e-ruin/flee"]')) { fuite = Date.now(); presse = true; envoie(); } }, true);
  addEventListener('resize', () => { if (!marche) return; range(); envoie(); });
  return {
    ICI: dedans, tiens, lache() { if (!dedans()) H.classList.remove('portail3d-carte'); },
    // Demandé par le portail : suivre (oui), se contenter d'un coup d'œil de temps en temps (calme), poser la page du jeu sur la scène (pose)
    regle(m) {
      if ('oui' in m) { marche = !!m.oui; guet.disconnect(); if (marche) { presse = true; dernier = null; change = 0; guet.observe(document.querySelector('#content') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-inventory-b-id'] }); envoie(); } else { clearTimeout(minuteur); H.classList.remove('portail3d-ruine', ACCROCHE); ou = null; fuite = 0; } }
      if ('porte' in m) { const p = m.porte; ou = p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y, sig: String(p.sig) } : null; accroche(); }
      if ('calme' in m) { presse = !m.calme; } if (m.pose && marche) { range(); H.classList.add('portail3d-ruine'); presse = true; envoie(); }
    },
  };
};
