// L'avis de mise à jour, dans la page du jeu. Copie installée à la main (GitHub) : une nouvelle version existe. Copie du magasin : Chrome vient de la remplacer, il faut recharger la page.
// Ce script ne demande rien à personne : il questionne le veilleur de l'extension (maj/fond.js), absent de la version du magasin.
globalThis.portail3dMaj = (brouillon) => {
  let carte = null, attendu = false, vu = false, muet = false; const vivant = () => { try { return !!chrome.runtime?.id; } catch { return false; } }, envoie = async (maj) => { try { return await chrome.runtime.sendMessage({ maj }); } catch { return null; } };
  const ote = () => { carte?.remove(); carte = null; };
  function montre(titre, texte, bouton, fait, tard) {
    ote(); const h = carte = document.createElement('div'); h.id = 'portail3d-avis'; h.style.cssText = 'all:initial;position:fixed;z-index:9001;right:12px;bottom:12px;max-width:calc(100vw - 24px)'; h.setAttribute('role', 'status');
    const o = h.attachShadow({ mode: 'open' }), st = document.createElement('style'), e = (n, t, c) => { const x = document.createElement(n); x.textContent = t; if (c) x.className = c; return x; }, k = document.createElement('div'), p = document.createElement('p'), oui = e('button', bouton, 'oui'), non = e('button', 'Plus tard');
    st.textContent = `div { box-sizing: border-box; width: 300px; max-width: 100%; padding: 10px 12px 12px; font: 13px/1.4 Nunito, Verdana, sans-serif; color: #f0d79e; background: linear-gradient(#6d4125, #4b2915); border: 1px solid #1f0f07; border-radius: 4px; box-shadow: inset 0 0 0 1px #a8703f, 0 3px 12px rgba(0, 0, 0, .6); animation: vient .3s ease-out; } @keyframes vient { from { opacity: 0; transform: translateY(12px); } }
      b { display: block; font-size: 16px; font-variant: small-caps; color: #fff; text-shadow: 0 1px 2px #000; } small { display: block; font-size: 10px; opacity: .85; } span { display: block; margin: 6px 0 10px; } p { display: flex; gap: 8px; margin: 0; }
      button { all: unset; box-sizing: border-box; flex: 1; padding: 6px 8px; text-align: center; font-weight: 700; cursor: pointer; color: #f0d79e; background: #3a1f10; border: 1px solid #1f0f07; box-shadow: inset 0 0 0 1px #7e4d2a; border-radius: 3px; } .oui { flex: 1.6; color: #fff; background: #7f5a1b; box-shadow: inset 0 0 0 1px #d9a441; } button:hover { filter: brightness(1.18); } button:focus-visible { outline: 2px solid #ffdc00; outline-offset: 1px; } button[disabled] { opacity: .6; cursor: default; } @media (prefers-reduced-motion: reduce) { div { animation: none; } }`;
    oui.type = non.type = 'button'; oui.onclick = (x) => { if (x.isTrusted) fait(oui); }; non.onclick = () => { ote(); tard?.(); }; p.append(oui, non); k.append(e('b', titre), e('small', 'Portail 3D, script non officiel'), e('span', texte), p); o.append(st, k); document.documentElement.append(h);
  }
  const recharge = () => montre('Portail 3D mis à jour', brouillon() ? 'Envoyez ou copiez d’abord votre texte en cours, puis rechargez la page.' : 'La nouvelle version est installée. Rechargez la page du jeu pour en profiter.', 'Recharger la page', () => location.reload(), () => { muet = true; });
  // L'extension a été remplacée sous nos pieds. Si le joueur vient de demander la mise à jour, la page se recharge d'elle-même, sauf s'il est en train d'écrire
  function guette() { if (vivant()) return; clearInterval(minuteur); if (attendu && !brouillon()) return location.reload(); if (!muet) recharge(); }
  const minuteur = setInterval(guette, 1000);
  async function demande() {
    if (!vivant() || vu || document.hidden) return; let r = await envoie('bonjour'); if (!r && vivant() && chrome.runtime.getManifest().background) { await new Promise((f) => setTimeout(f, 4000)); r = await envoie('bonjour'); /* le veilleur se réveillait */ } if (!r?.version || r.tard || carte || !['demande', 'prete'].includes(r.etat)) return; vu = true;
    montre(`Nouvelle version ${r.version}`, r.etat === 'prete' ? 'Elle s’installe en quelques secondes, puis la page se recharge.' : 'Un onglet s’ouvre pour l’installer, puis cette page se recharge.', 'Mettre à jour', async (b) => { attendu = true; if (r.etat === 'demande') { envoie('page'); return ote(); } b.disabled = true; b.textContent = 'Installation…'; const s = await envoie('installe'); if (s && s.etat !== 'fait' && s.etat !== 'occupe') { envoie('page'); ote(); } }, () => envoie('tard'));
  }
  demande(); setInterval(demande, 3600e3); return { vivant, recharge };
};
