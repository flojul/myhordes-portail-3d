// Sur la page du jeu : un bouton qui pose la ville 3D derrière la page, et un pont entre les deux.
// Le panneau du portail n'est pas une copie : c'est la vraie page du jeu, avec ses boutons, déplacée par-dessus la ville par une feuille de style.
// Le pont suit les liens du jeu quand le joueur ouvre un lieu, et lit ce que la page affiche. Il ne clique jamais un bouton d'action,
// n'envoie rien ailleurs qu'au jeu, et ne lit ni ne cherche le jeton de protection du jeu (X-Toaster).
(() => {
  const LIRE = [['POST', /^\/jx\/town\/(dashboard|citizens|bank|door|house\/dash|watchtower)$/], ['GET', /^\/rest\/v1\/game\/(town\/core\/building\/list|data\/(items|buildings)\?ids=[\d,]+|inventory\/\d+)$/]];
  const BARRE = { forum: '#gma li.forum', gazette: '#gma li.town-news', ame: '#gma li.soul', aide: '#gma li.help' }, LIEU = /^town\/(dashboard|house\/dash|well|bank|citizens|constructions|door|workshop|watchtower|dump|nightwatch|catapult|trap|upgrades|visit\/\d+)$|^beyond\/desert$/, DEHORS = /^beyond\/desert(\/|$)/;
  const MAISON = chrome.runtime.getURL('').replace(/\/$/, ''), attends = (ms) => new Promise((f) => setTimeout(f, ms)), H = document.documentElement;
  let cadre = null, file = Promise.resolve(), tour = 0;
  const dit = (m) => cadre?.contentWindow?.postMessage({ portail3d: 1, ...m }, MAISON), explore = globalThis.portail3dExploration(dit), bandeau = bandeauPortail3d(dit, () => cadre?.focus()), fleches = globalThis.portail3dFleches();      // exploration.js, bandeau.js, fleches.js

  // Une lecture tient 20 s au plus ; si le serveur trébuche (erreur passagère, réseau coupé un instant), elle est refaite deux fois au plus, en laissant souffler le jeu
  async function demande(chemin, o) { for (let i = 0; ; i++) { let r = null, x = null; try { r = await fetch(chemin, { ...o, signal: AbortSignal.timeout(20000) }); } catch (e) { x = e; } if (r && r.status < 500) return r; if (i > 1 || x?.name === 'TimeoutError') { if (x) throw x; return r; } await attends(i ? 3000 : 1200); } }

  async function lit(methode, chemin) {
    if (!LIRE.some(([m, re]) => m === methode && re.test(chemin))) return { statut: 403, corps: '', erreur: 'Lecture refusée par le pont' };
    const r = await demande(chemin, methode === 'POST' ? { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', 'x-requested-with': 'XMLHttpRequest', 'x-request-intent': 'WebNavigation', 'x-render-target': 'content' } } : { headers: { accept: 'application/json' } });
    return { statut: r.status, corps: await r.text() };
  }

  /* ---------- Homme ou femme : ce que chacun a réglé dans son compte ---------- */
  // Le vôtre : lu une fois dans vos réglages ; seule la case cochée en sort, rien d'autre de cette page n'est transmis ni gardé
  async function pronom() { const r = await fetch('/jx/soul/settings', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', 'x-requested-with': 'XMLHttpRequest', 'x-request-intent': 'WebNavigation', 'x-render-target': 'content' } }); if (!r.ok) return { statut: r.status }; const v = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('input[name="user_pronoun"]:checked')?.value; return { statut: v ? 200 : 404, sexe: v === 'male' ? 'm' : v === 'female' ? 'f' : '' }; }
  // Celui des autres : retenu quand le jeu affiche leur bulle de profil, sans aucune requête du portail
  const bulleVue = () => { const b = document.getElementById('user-tooltip'), i = b && [...b.querySelectorAll('img')].map((e) => e.getAttribute('src').match(/\/icons\/(fe)?male\b/)).find(Boolean), v = b?.querySelector('[x-ajax-href*="/town/visit/"]')?.getAttribute('x-ajax-href').split('/town/visit/')[1]; if (i && v) dit({ quoi: 'sexe', visite: parseInt(v, 10), sexe: i[1] ? 'f' : 'm' }); };
  const guetBulle = new MutationObserver(bulleVue); new MutationObserver((L) => { for (const m of L) for (const n of m.addedNodes) if (n.id === 'user-tooltip') { guetBulle.disconnect(); guetBulle.observe(n, { childList: true, subtree: true }); bulleVue(); } }).observe(document.body, { childList: true });

  /* ---------- Aller à une page du jeu, par ses propres liens ---------- */
  const brouillon = () => [...document.querySelectorAll('#content textarea, #content [contenteditable="true"], #content input[type="text"]')].some((e) => (e.value ?? e.textContent ?? '').trim() && (e.value === undefined || e.value !== e.defaultValue));
  const chemin = (e) => { try { return new URL(e.getAttribute('x-ajax-href') || '', location.href).pathname; } catch { return ''; } }, ici = () => location.pathname.replace(/^\/jx\//, '');
  const lienJeu = (lieu) => (BARRE[lieu] ? document.querySelector(BARRE[lieu]) : [...document.querySelectorAll('[x-ajax-href]')].find((e) => chemin(e) === '/jx/' + lieu));
  const page = () => document.querySelector('#content .town-main-content') || document.querySelector('#content > :not(#gma):not(.toplevel):not(script):not(style)');
  // Un sac ou un coffre arrive vide, puis avec une roue : il compte comme « en cours » le temps d'être lu, 2,5 s au plus (au-delà, il est vraiment vide ou le jeu ne répond pas)
  const vusVides = new WeakMap(), sacEnCours = (e) => { if (e.childElementCount && !e.querySelector('.loading')) { vusVides.delete(e); return false; } if (!vusVides.has(e)) vusVides.set(e, Date.now()); return Date.now() - vusVides.get(e) < 2500; };
  const charge = () => [...document.querySelectorAll('#content :is(hordes-inventory, hordes-passive-inventory, hordes-escort-inventory)')].filter(sacEnCours).length > 0 || [...document.querySelectorAll('#content hordes-log .log-content')].some((e) => e.style.opacity) || [...document.querySelectorAll('#content hordes-log')].some((e) => !e.childElementCount) || [...document.querySelectorAll('#content hordes-map')].some((e) => !e.querySelector('.zone'));
  // La nouvelle page est vue dès que le jeu la pose (rien ne tourne en attendant), 8 s au plus
  const suit = (a) => new Promise((f) => { const av = page(), fin = (r) => { o.disconnect(); clearTimeout(t); f(r); }, voit = () => { if (page() && page() !== av) fin(true); }, o = new MutationObserver(voit), t = setTimeout(() => fin(false), 8000); o.observe(document.body, { childList: true, subtree: true }); a.click(); });
  // Copiée dans un document inerte : les composants du jeu n'y prennent pas vie
  const copie = () => { const c = document.implementation.createHTMLDocument('').importNode(document.body, true); c.querySelectorAll('script, style, iframe, .portail3d-defenses').forEach((e) => e.remove()); if (DEHORS.test(ici())) c.querySelectorAll('#beyond_log_content, #content :is(textarea, input[type="text"], [contenteditable])').forEach((e) => e.remove()); /* discussions de la zone : affichées, jamais lues */ else if (!/^town\/(?!house\/(?!dash))/.test(ici())) c.querySelectorAll('#content > :not(#gma)').forEach((e) => e.remove()); /* forum, messages, âme : affichés, jamais lus */ return c.outerHTML; };
  // Même lieu déjà affiché : on ne le redemande que s'il date (le jeu, lui, le relit à chaque clic)
  async function va(lieu) {
    const clique = bandeau.prend(lieu); if (!BARRE[lieu] && !LIEU.test(lieu)) return { statut: 403, erreur: 'Lieu inconnu' }; if (brouillon()) return { statut: 409, erreur: 'Un texte est en cours d’écriture dans la page du jeu' };
    if (clique) return (await suit(clique)) ? { statut: 200, chemin: ici() } : { statut: 504, erreur: 'La page du jeu n’a pas fini de s’afficher' };
    const dehors = () => lieu === 'beyond/desert' && DEHORS.test(ici()); if (dehors()) return { statut: 200, chemin: ici() };
    if (!BARRE[lieu] && ici() === lieu && Date.now() - vuA < 15000) return { statut: 200, chemin: ici() };
    let a = lienJeu(lieu); if (!a) { const r = document.querySelector('#gma li.back-dash'); if (r && await suit(r)) { if (dehors()) return { statut: 200, chemin: ici() }; a = lienJeu(lieu); } } if (!a && /visit/.test(lieu)) { const c = lienJeu('town/citizens'); if (c && await suit(c)) a = lienJeu(lieu); } if (!a) return { statut: 404, erreur: 'La page du jeu ne propose pas ce lieu' };
    return (await suit(a)) ? { statut: 200, chemin: ici() } : { statut: 504, erreur: 'La page du jeu n’a pas fini de s’afficher' };
  }
  // Pour la carte vue du ciel : aller à la porte et rendre ce que la page affiche, une fois la carte dessinée
  async function visite(lieu) { const r = await va(lieu); if (r.statut !== 200) return r; for (let i = 0; i < 80 && charge(); i++) await attends(100); return { statut: 200, corps: copie() }; }

  /* ---------- Le panneau : la page du jeu, posée dans le cadre dessiné par le portail ---------- */
  const STYLE = `html.portail3d, html.portail3d body { overflow: hidden !important; background: none !important; } html.portail3d body { position: relative; z-index: 1; pointer-events: none; }
    html.portail3d #wrapper, html.portail3d body > footer, html.portail3d :is(#footer, .toplevel) *, html.portail3d:not(.portail3d-bandeau) :is(#header, #gma) * { visibility: hidden !important; } html.portail3d :is(#notifications, #modal-backdrop.active, dialog, #post-office) > * { pointer-events: auto; } html.portail3d #modal-backdrop:not(.active) * { pointer-events: none !important; } html.portail3d dialog { pointer-events: auto; }
    html.portail3d [data-portail3d] { position: fixed !important; box-sizing: border-box !important; left: var(--p3-x) !important; top: var(--p3-y) !important; width: var(--p3-l) !important; max-width: none !important; height: auto !important; max-height: var(--p3-h) !important; margin: 0 !important; overflow: hidden auto !important; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #7e4d2a transparent; z-index: 5 !important; background: none; }
    html.portail3d.portail3d-page [data-portail3d] { visibility: visible !important; pointer-events: auto; min-height: var(--p3-min, 0) !important; } html.portail3d-neuf [data-portail3d] { animation: portail3d-vient .28s ease-out; } @keyframes portail3d-vient { from { opacity: 0; } }
    #portail3d-croix { all: initial; display: none; position: fixed; z-index: 2; left: calc(var(--p3-x) + var(--p3-l) - 46px); top: calc(var(--p3-y) + 14px); width: 30px; height: 28px; box-sizing: border-box; font: 20px/24px Verdana, sans-serif; text-align: center; color: #f0d79e; background: #a5321c; border: 1px solid #f0d79e; box-shadow: 0 0 0 1px #000; cursor: pointer; } #portail3d-croix:is(:hover, :focus-visible) { background: #c8452a; } html.portail3d-page #portail3d-croix { display: block; }
    @media (max-width: 599px) { html.portail3d-page [data-portail3d] .row-flex:has(> .cell #search_help) { padding-right: 44px; } }`;
  let derniereH = 0, vuA = 0, tient = 0, ferme_a = 0, sorti = false, ouvert = false, boite = null, dernier = null, minuteur = 0; const taille = new ResizeObserver(() => { const p = document.querySelector('[data-portail3d]'); if (p) { derniereH = p.offsetHeight; dit({ quoi: 'haut', h: derniereH }); } });
  // La nouvelle page garde un instant la hauteur de l'ancienne : ses registres et ses sacs arrivent après elle, le panneau ne saute pas
  function tiens(h) { clearTimeout(tient); H.style.setProperty('--p3-min', h + 'px'); const t0 = Date.now(), lache = () => { if (charge() && Date.now() - t0 < 2500) tient = setTimeout(lache, 16); else H.style.removeProperty('--p3-min'); }; tient = setTimeout(lache, 120); }
  function marque() { const p = page(); if (!p || p.hasAttribute('data-portail3d')) return; vuA = Date.now(); const av = H.classList.contains('portail3d-page') && document.querySelector('[data-portail3d]')?.offsetHeight || derniereH; if (av && H.classList.contains('portail3d-page')) tiens(av); document.querySelectorAll('[data-portail3d]').forEach((e) => e.removeAttribute('data-portail3d')); p.setAttribute('data-portail3d', ''); taille.disconnect(); taille.observe(p); }
  function annonce() { clearTimeout(minuteur); minuteur = setTimeout(() => { if (!ouvert || !page()) return; if (charge()) return annonce(); const neuf = page() !== dernier; dernier = page(); dit({ quoi: 'change', chemin: ici(), neuf, corps: copie() }); }, 250); }
  // Un compte à rebours change chaque seconde : ce n'est pas du neuf
  const veille = new MutationObserver((L) => { marque(); bandeau.pose(); veille.takeRecords(); /* l'encadré posé par le portail n'est pas du neuf */ if (L.some((m) => !(m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[x-countdown-to]'))) annonce(); });
  function place(r) { boite = r; if (r && !H.classList.contains('portail3d-page')) { H.classList.add('portail3d-neuf'); setTimeout(() => H.classList.remove('portail3d-neuf'), 400); } if (!r) { clearTimeout(tient); H.style.removeProperty('--p3-min'); } H.classList.toggle('portail3d-page', !!r); if (r) for (const [k, v] of Object.entries({ x: r.x, y: r.y, l: r.l, h: r.h })) H.style.setProperty('--p3-' + k, Math.round(+v || 0) + 'px'); marque(); }

  function ouvre() {
    if (explore.ICI()) explore.tiens();
    if (!document.getElementById('portail3d-style')) { const s = document.createElement('style'); s.id = 'portail3d-style'; s.textContent = STYLE; document.head.append(s); }
    if (!cadre) { cadre = document.createElement('iframe'); cadre.id = 'portail3d-cadre'; cadre.title = 'Portail 3D, script non officiel'; cadre.src = MAISON + '/portail/index.html'; cadre.allow = 'fullscreen'; cadre.style.cssText = 'all:initial;position:fixed;inset:0;width:100%;height:100%;border:0;z-index:0;background:#1b120a;color-scheme:normal'; H.append(cadre); }
    if (!document.getElementById('portail3d-croix')) { const x = document.createElement('button'); x.id = 'portail3d-croix'; x.type = 'button'; x.textContent = '×'; x.title = 'Fermer le panneau du portail'; x.setAttribute('aria-label', x.title); x.onclick = () => dit({ quoi: 'croix' }); H.append(x); }
    ouvert = true; sorti = false; dit({ quoi: 'ouvert' }); cadre.style.display = 'block'; H.classList.add('portail3d'); place(boite); veille.observe(document.querySelector('#content') || document.body, { childList: true, subtree: true }); montre(); cadre.focus(); if (ferme_a) dit({ quoi: 'rouvre', apres: Date.now() - ferme_a }); dernier = null; annonce();
  }
  function ferme() { ouvert = false; ferme_a = Date.now(); veille.disconnect(); bandeau.rend(); fleches.rend(); explore.regle({ oui: false }); if (cadre) cadre.style.display = 'none'; H.classList.remove('portail3d', 'portail3d-page'); document.querySelectorAll('[data-portail3d]').forEach((e) => e.removeAttribute('data-portail3d')); montre(); }

  addEventListener('message', async (e) => {
    if (!cadre || e.source !== cadre.contentWindow || e.origin !== MAISON || e.data?.portail3d !== 1) return; const { id, quoi, methode, chemin, lieu } = e.data, rend = (r) => dit({ id, ...r });
    if (quoi === 'ferme') { ferme(); sorti = !!e.data.dehors; return; } if (quoi === 'place') return place(e.data.r || null); if (quoi === 'explore') { if (ouvert) explore.regle(e.data); return; } if (quoi === 'bandeau') { if (ouvert) { bandeau.recoit(e.data); veille.takeRecords(); } return; } if (quoi === 'foyer') return bandeau.foyer(); if (quoi === 'fleches') return fleches.recoit(ouvert && DEHORS.test(ici()) ? e.data.L : null);
    try { if (quoi === 'ici') { for (const t0 = Date.now(); DEHORS.test(ici()) && charge() && Date.now() - t0 < 4000;) await attends(50); rend({ statut: 200, chemin: ici(), corps: copie() }); } else if (quoi === 'pronom') rend(await pronom()); else if (quoi === 'lit') rend(await lit(String(methode), String(chemin))); else if (quoi === 'visite' || quoi === 'va') { const n = quoi === 'va' ? ++tour : 0, p = file.then(() => (n && n !== tour ? { statut: 499, erreur: 'Un autre lieu a été ouvert entre-temps' } : (quoi === 'va' ? va : visite)(String(lieu))));      /* clics rapides : seul le dernier lieu est demandé au jeu */ file = p.catch(() => {}); const r = await p; if (e.data.vide && r.statut === 200) { marque(); for (const t0 = Date.now(); charge() && Date.now() - t0 < 1200;) await attends(16); } rend(r); if (quoi === 'va' && r.statut !== 499) { marque(); annonce(); } } } catch (x) { rend({ statut: 0, erreur: String(x.message || x) }); }
  });
  addEventListener('keydown', (e) => { if (ouvert && e.key === 'Escape' && !document.querySelector('dialog[open], #modal-backdrop.active')) dit({ quoi: 'echap' }); });

  const b = document.createElement('button'); b.id = 'portail3d-bouton'; b.type = 'button'; b.textContent = 'Portail 3D (script non officiel)'; b.title = 'Voir la ville en 3D derrière la page du jeu. Rien n’est joué à votre place.';
  b.style.cssText = 'all:initial;box-sizing:border-box;z-index:9000;font:bold 11px/1.35 Verdana,sans-serif;text-align:center;color:#f0d79e;background:#5c2b20;border:1px solid #f0d79e;cursor:pointer;display:none'; b.addEventListener('click', (e) => { if (e.isTrusted) ouvre(); }); H.append(b);
  // Le bouton reste dans la marge pour ne rien cacher du jeu : couché si elle est large, debout si elle est étroite, au bout de la page s'il n'y en a pas
  const range = () => { const m = (H.clientWidth - 950) / 2, s = b.style; s.position = m < 32 ? 'static' : 'fixed'; s.left = m < 32 ? '' : '4px'; s.bottom = m < 32 ? '' : '10px'; s.width = m < 32 ? '100%' : m < 150 ? '26px' : '140px'; s.padding = m < 32 ? '8px' : m < 150 ? '8px 4px' : '6px 4px'; s.writingMode = m >= 32 && m < 150 ? 'vertical-rl' : 'horizontal-tb'; s.whiteSpace = m >= 150 ? 'normal' : 'nowrap'; };
  // Le jeu change de page sans recharger : le bouton n'est montré qu'en ville, sur une case du désert et dans un bâtiment. Revenu à la page du jeu pendant une exploration, on retrouve la 3D en sortant, ou par le bouton.
  const montre = () => { range(); explore.lache(); const ville = /^\/jx\/town(\/|$)/.test(location.pathname) || DEHORS.test(ici()); if (sorti && ville && !ouvert && page()) return ouvre(); b.style.display = !ouvert && (ville || explore.ICI()) ? 'inline-block' : 'none'; }; montre(); setInterval(montre, 1000); addEventListener('resize', range);
})();
