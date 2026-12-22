// Version en ligne : reçoit la feuille de style et la ville en suivant le téléchargement, puis les lance.
(async () => {
  const { attente } = window, POIDS = /*POIDS*/ { css: 1, js: 1 } /*FIN*/, total = POIDS.css + POIDS.js, mio = (n) => (n / 1048576).toFixed(0); let recu = 0; attente.part(0, .6);
  const prend = async (u, type) => {
    const r = await fetch(u); if (!r.ok) throw new Error(`${u} : erreur ${r.status}`); const L = [], f = r.body.getReader();
    for (;;) { const { done, value } = await f.read(); if (done) break; L.push(value); recu += value.length; attente.etape(recu / total, `La ville arrive : ${mio(recu)} Mo sur ${mio(total)}`); }
    return URL.createObjectURL(new Blob(L, { type }));
  };
  try {
    const [c, j] = await Promise.all([prend('portail.css?/*VERSION*/', 'text/css'), prend('portail.js?/*VERSION*/', 'text/javascript')]);
    await new Promise((ok, non) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = c; l.onload = ok; l.onerror = () => non(new Error('feuille de style illisible')); document.head.append(l); });
    attente.part(.6, 1); const s = document.createElement('script'); s.src = j; s.onerror = () => attente.rate('programme illisible'); document.body.append(s);
  } catch (e) { attente.rate(e.message); }
})();
