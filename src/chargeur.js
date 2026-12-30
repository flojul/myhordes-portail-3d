// Version en ligne et extension : reçoit la feuille de style, le programme et les modèles en suivant le
// téléchargement, puis lance la ville.
// Les modèles sont des fichiers à part (f/…), compressés en ligne ; ceux qui ne servent pas à l'ouverture arrivent
// après elle.
(async () => {
  const { attente } = window,
    POIDS = /*POIDS*/ { css: 1, js: 1, f: {} } /*FIN*/,
    tot = Object.values(POIDS.f).filter((q) => !q.tard),
    total = POIDS.css + POIDS.js + tot.reduce((s, q) => s + q.o, 0),
    mio = (n) => (n / 1048576).toFixed(0);
  let recu = 0,
    dit = 0;
  attente.part(0, 0.6);
  const suit = (n) => {
    recu += n;
    const m = Date.now();
    if (m - dit > 60) {
      dit = m;
      attente.etape(recu / total, `La ville arrive : ${mio(recu)} Mo sur ${mio(total)}`);
    }
  };
  const cherche = async (u, compte) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(`${u} : erreur ${r.status}`);
    return compte
      ? r.body.pipeThrough(
          new TransformStream({
            transform(b, c) {
              suit(b.length);
              c.enqueue(b);
            },
          }),
        )
      : r.body;
  };
  const prend = async (u, type) =>
    URL.createObjectURL(await new Response(await cherche(u, true), { headers: { 'content-type': type } }).blob());
  const lus = new Map(),
    modele = (n, compte) => {
      if (!lus.has(n)) {
        const p = (async () => {
          const f = POIDS.f[n],
            c = await cherche('f/' + f.u, compte);
          return new Uint8Array(
            await new Response(f.gz ? c.pipeThrough(new DecompressionStream('gzip')) : c).arrayBuffer(),
          );
        })();
        p.catch(() => lus.delete(n));
        lus.set(n, p);
      }
      return lus.get(n);
    };
  const T = (window.modeles = {});
  for (const [n, f] of Object.entries(POIDS.f)) if (f.tard) T[n] = { then: (a, b) => modele(n).then(a, b) }; // attendu seulement quand on s'en sert
  window.modelesTardifs = async () => {
    for (const [n, f] of Object.entries(POIDS.f)) if (f.tard) await modele(n).catch(() => {});
  };
  try {
    const DIRECT = /*DIRECT*/ false,
      [c, j] = await Promise.all([
        DIRECT ? 'portail.css' : prend('portail.css?/*VERSION*/', 'text/css'),
        DIRECT ? 'portail.js' : prend('portail.js?/*VERSION*/', 'text/javascript'),
        ...Object.entries(POIDS.f)
          .filter(([, f]) => !f.tard)
          .map(async ([n]) => {
            T[n] = await modele(n, true);
          }),
      ]);
    await new Promise((ok, non) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = c;
      l.onload = ok;
      l.onerror = () => non(new Error('feuille de style illisible'));
      document.head.append(l);
    });
    attente.part(0.6, 1);
    const s = document.createElement('script');
    s.src = j;
    s.onerror = () => attente.rate('programme illisible');
    document.body.append(s);
  } catch (e) {
    attente.rate(e.message);
  }
})();
