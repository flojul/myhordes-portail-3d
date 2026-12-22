// Sur la page du jeu : un bouton qui pose la ville 3D derrière la page, et un pont entre les deux.
// Le panneau du portail n'est pas une copie : c'est la vraie page du jeu, avec ses boutons, déplacée par-dessus la ville par une feuille de style.
// Le pont suit les liens du jeu quand le joueur ouvre un lieu, et lit ce que la page affiche. Il ne clique jamais un bouton d'action,
// n'envoie rien ailleurs qu'au jeu, et ne lit ni ne cherche le jeton de protection du jeu (X-Toaster).
(() => {
  const LIRE = [['POST', /^\/jx\/town\/(dashboard|citizens|bank|door|house\/dash|watchtower)$/], ['GET', /^\/rest\/v1\/game\/(town\/core\/building\/list|data\/(items|buildings)\?ids=[\d,]+|inventory\/\d+)$/]];
  const BARRE = { forum: '#gma li.forum', gazette: '#gma li.town-news', ame: '#gma li.soul', aide: '#gma li.help' }, LIEU = /^town\/(dashboard|house\/dash|well|bank|citizens|constructions|door|workshop|watchtower|dump|nightwatch|catapult|trap|upgrades|visit\/\d+)$/;
  const MAISON = chrome.runtime.getURL('').replace(/\/$/, ''), attends = (ms) => new Promise((f) => setTimeout(f, ms)), H = document.documentElement;
  let cadre = null, file = Promise.resolve();
  const dit = (m) => cadre?.contentWindow?.postMessage({ portail3d: 1, ...m }, MAISON);

  async function lit(methode, chemin) {
    if (!LIRE.some(([m, re]) => m === methode && re.test(chemin))) return { statut: 403, corps: '', erreur: 'Lecture refusée par le pont' };
    const r = await fetch(chemin, methode === 'POST' ? { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', 'x-requested-with': 'XMLHttpRequest', 'x-request-intent': 'WebNavigation', 'x-render-target': 'content' } } : { headers: { accept: 'application/json' } });
    return { statut: r.status, corps: await r.text() };
  }

  /* ---------- Aller à une page du jeu, par ses propres liens ---------- */
  const brouillon = () => [...document.querySelectorAll('#content textarea, #content [contenteditable="true"], #content input[type="text"]')].some((e) => (e.value ?? e.textContent ?? '').trim() && (e.value === undefined || e.value !== e.defaultValue));
  const chemin = (e) => { try { return new URL(e.getAttribute('x-ajax-href') || '', location.href).pathname; } catch { return ''; } }, ici = () => location.pathname.replace(/^\/jx\//, '');
  const lienJeu = (lieu) => (BARRE[lieu] ? document.querySelector(BARRE[lieu]) : [...document.querySelectorAll('[x-ajax-href]')].find((e) => chemin(e) === '/jx/' + lieu));
  const page = () => document.querySelector('#content .town-main-content') || document.querySelector('#content > :not(#gma):not(.toplevel):not(script):not(style)');
  const charge = () => [...document.querySelectorAll('#content hordes-log .log-content')].some((e) => e.style.opacity) || [...document.querySelectorAll('#content hordes-log')].some((e) => !e.childElementCount) || [...document.querySelectorAll('#content hordes-map')].some((e) => !e.querySelector('.zone'));
  const suit = async (a) => { const av = page(); a.click(); for (let i = 0; i < 100; i++) { await attends(80); if (page() && page() !== av) return true; } return false; };
  const copie = () => { const c = document.body.cloneNode(true); c.querySelectorAll('script, style, iframe').forEach((e) => e.remove()); if (!/^town\/(?!house\/(?!dash))/.test(ici())) c.querySelectorAll('#content > :not(#gma)').forEach((e) => e.remove()); /* forum, messages, âme : affichés, jamais lus */ return c.outerHTML; };
  async function va(lieu) {
    if (!BARRE[lieu] && !LIEU.test(lieu)) return { statut: 403, erreur: 'Lieu inconnu' }; if (brouillon()) return { statut: 409, erreur: 'Un texte est en cours d’écriture dans la page du jeu' };
    if (!BARRE[lieu] && ici() === lieu) return { statut: 200, chemin: ici() };
    let a = lienJeu(lieu); if (!a) { const r = document.querySelector('#gma li.back-dash'); if (r && await suit(r)) a = lienJeu(lieu); } if (!a && /visit/.test(lieu)) { const c = lienJeu('town/citizens'); if (c && await suit(c)) a = lienJeu(lieu); } if (!a) return { statut: 404, erreur: 'La page du jeu ne propose pas ce lieu' };
    return (await suit(a)) ? { statut: 200, chemin: ici() } : { statut: 504, erreur: 'La page du jeu n’a pas fini de s’afficher' };
  }
  // Pour la carte vue du ciel : aller à la porte et rendre ce que la page affiche, une fois la carte dessinée
  async function visite(lieu) { const r = await va(lieu); if (r.statut !== 200) return r; for (let i = 0; i < 80 && charge(); i++) await attends(100); return { statut: 200, corps: copie() }; }

  /* ---------- Le panneau : la page du jeu, posée dans le cadre dessiné par le portail ---------- */
  const STYLE = `html.portail3d, html.portail3d body { overflow: hidden !important; background: none !important; } html.portail3d body { position: relative; z-index: 1; pointer-events: none; }
    html.portail3d #wrapper, html.portail3d body > footer, html.portail3d :is(#header, #gma, #footer, .toplevel) * { visibility: hidden !important; } html.portail3d :is(#notifications, #modal-backdrop, dialog, #post-office) > * { pointer-events: auto; } html.portail3d dialog { pointer-events: auto; }
    html.portail3d [data-portail3d] { position: fixed !important; box-sizing: border-box !important; left: var(--p3-x) !important; top: var(--p3-y) !important; width: var(--p3-l) !important; max-width: none !important; height: auto !important; min-height: 0 !important; max-height: var(--p3-h) !important; margin: 0 !important; overflow: hidden auto !important; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #7e4d2a transparent; z-index: 5 !important; background: none; }
    html.portail3d.portail3d-page [data-portail3d] { visibility: visible !important; pointer-events: auto; animation: portail3d-vient .28s ease-out; } @keyframes portail3d-vient { from { opacity: 0; } }
    #portail3d-croix { all: initial; display: none; position: fixed; z-index: 2; left: calc(var(--p3-x) + var(--p3-l) - 46px); top: calc(var(--p3-y) + 14px); width: 30px; height: 28px; box-sizing: border-box; font: 20px/24px Verdana, sans-serif; text-align: center; color: #f0d79e; background: #a5321c; border: 1px solid #f0d79e; box-shadow: 0 0 0 1px #000; cursor: pointer; } #portail3d-croix:is(:hover, :focus-visible) { background: #c8452a; } html.portail3d-page #portail3d-croix { display: block; }`;
  let ferme_a = 0, sorti = false, ouvert = false, boite = null, dernier = null, minuteur = 0; const taille = new ResizeObserver(() => { const p = document.querySelector('[data-portail3d]'); if (p) dit({ quoi: 'haut', h: p.offsetHeight }); });
  function marque() { const p = page(); if (!p || p.hasAttribute('data-portail3d')) return; document.querySelectorAll('[data-portail3d]').forEach((e) => e.removeAttribute('data-portail3d')); p.setAttribute('data-portail3d', ''); taille.disconnect(); taille.observe(p); }
  function annonce() { clearTimeout(minuteur); minuteur = setTimeout(() => { if (!ouvert || !page()) return; if (charge()) return annonce(); const neuf = page() !== dernier; dernier = page(); dit({ quoi: 'change', chemin: ici(), neuf, corps: copie() }); }, 250); }
  const veille = new MutationObserver(() => { marque(); annonce(); });
  function place(r) { boite = r; H.classList.toggle('portail3d-page', !!r); if (r) for (const [k, v] of Object.entries({ x: r.x, y: r.y, l: r.l, h: r.h })) H.style.setProperty('--p3-' + k, Math.round(+v || 0) + 'px'); marque(); }

  function ouvre() {
    if (!document.getElementById('portail3d-style')) { const s = document.createElement('style'); s.id = 'portail3d-style'; s.textContent = STYLE; document.head.append(s); }
    if (!cadre) { cadre = document.createElement('iframe'); cadre.id = 'portail3d-cadre'; cadre.title = 'Portail 3D, script non officiel'; cadre.src = MAISON + '/portail/index.html'; cadre.allow = 'fullscreen'; cadre.style.cssText = 'all:initial;position:fixed;inset:0;width:100%;height:100%;border:0;z-index:0;background:#1b120a;color-scheme:normal'; H.append(cadre); }
    if (!document.getElementById('portail3d-croix')) { const x = document.createElement('button'); x.id = 'portail3d-croix'; x.type = 'button'; x.textContent = '×'; x.title = 'Fermer le panneau du portail'; x.setAttribute('aria-label', x.title); x.onclick = () => dit({ quoi: 'croix' }); H.append(x); }
    ouvert = true; sorti = false; cadre.style.display = 'block'; H.classList.add('portail3d'); place(boite); veille.observe(document.querySelector('#content') || document.body, { childList: true, subtree: true }); montre(); cadre.focus(); if (ferme_a) dit({ quoi: 'rouvre', apres: Date.now() - ferme_a }); dernier = null; annonce();
  }
  function ferme() { ouvert = false; ferme_a = Date.now(); veille.disconnect(); if (cadre) cadre.style.display = 'none'; H.classList.remove('portail3d', 'portail3d-page'); document.querySelectorAll('[data-portail3d]').forEach((e) => e.removeAttribute('data-portail3d')); montre(); }

  addEventListener('message', async (e) => {
    if (!cadre || e.source !== cadre.contentWindow || e.origin !== MAISON || e.data?.portail3d !== 1) return; const { id, quoi, methode, chemin, lieu } = e.data, rend = (r) => dit({ id, ...r });
    if (quoi === 'ferme') { ferme(); sorti = !!e.data.dehors; return; } if (quoi === 'place') return place(e.data.r || null);
    try { if (quoi === 'lit') rend(await lit(String(methode), String(chemin))); else if (quoi === 'visite' || quoi === 'va') { const p = file.then(() => (quoi === 'va' ? va : visite)(String(lieu))); file = p.catch(() => {}); rend(await p); if (quoi === 'va') { marque(); annonce(); } } } catch (x) { rend({ statut: 0, erreur: String(x.message || x) }); }
  });
  addEventListener('keydown', (e) => { if (ouvert && e.key === 'Escape' && !document.querySelector('dialog[open], #modal-backdrop.active')) dit({ quoi: 'echap' }); });

  const b = document.createElement('button'); b.id = 'portail3d-bouton'; b.type = 'button'; b.textContent = 'Portail 3D (script non officiel)'; b.title = 'Voir la ville en 3D derrière la page du jeu. Rien n’est joué à votre place.';
  b.style.cssText = 'all:initial;box-sizing:border-box;z-index:9000;font:bold 11px/1.35 Verdana,sans-serif;text-align:center;color:#f0d79e;background:#5c2b20;border:1px solid #f0d79e;cursor:pointer;display:none'; b.addEventListener('click', (e) => { if (e.isTrusted) ouvre(); }); H.append(b);
  // Le bouton reste dans la marge pour ne rien cacher du jeu : couché si elle est large, debout si elle est étroite, au bout de la page s'il n'y en a pas
  const range = () => { const m = (H.clientWidth - 950) / 2, s = b.style; s.position = m < 32 ? 'static' : 'fixed'; s.left = m < 32 ? '' : '4px'; s.bottom = m < 32 ? '' : '10px'; s.width = m < 32 ? '100%' : m < 150 ? '26px' : '140px'; s.padding = m < 32 ? '8px' : m < 150 ? '8px 4px' : '6px 4px'; s.writingMode = m >= 32 && m < 150 ? 'vertical-rl' : 'horizontal-tb'; s.whiteSpace = m >= 150 ? 'normal' : 'nowrap'; };
  // Le jeu change de page sans recharger : le bouton n'est montré qu'en ville. Qui sort par la porte retrouve la ville 3D en rentrant.
  const montre = () => { range(); const ville = /^\/jx\/town(\/|$)/.test(location.pathname); if (sorti && ville && !ouvert && page()) return ouvre(); b.style.display = !ouvert && ville ? 'inline-block' : 'none'; }; montre(); setInterval(montre, 1000); addEventListener('resize', range);
})();
