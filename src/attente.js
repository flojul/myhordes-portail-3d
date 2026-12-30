// Écran de chargement. Petit script à part : il doit marcher avant que la ville (40 Mo) soit arrivée.
(() => {
  const A = document.getElementById('attente'),
    $ = (s) => A.querySelector(s),
    barre = $('.jauge'),
    texte = $('.etape span'),
    pct = $('.etape b'),
    astuce = $('.astuce span');
  const ASTUCES = [
    'Chaque soir, à minuit, les zombies attaquent la ville. Les portes doivent être fermées avant.',
    'Prenez votre ration d’eau au puits chaque jour. Sans boire, on ne tient pas longtemps.',
    'La Banque est à tout le monde. Le registre aussi : on y voit qui a pris quoi.',
    'Rentrez avant la nuit. Dehors, les zombies n’attendent pas minuit.',
    'Lisez le forum de la ville avant de dépenser vos points d’action.',
    'Un chantier terminé profite à toute la ville. Un chantier à moitié fait ne défend personne.',
    'Ici, glissez pour tourner autour de la ville, et utilisez la molette pour vous approcher.',
    'Cliquez une maison, le puits ou un chantier pour ouvrir la page du jeu qui va avec.',
  ];
  let i = Math.floor(Math.random() * ASTUCES.length),
    vu = 0,
    debut = 0,
    fin = 1,
    casse = false;
  astuce.textContent = ASTUCES[i];
  const tourne = setInterval(() => {
    i = (i + 1) % ASTUCES.length;
    astuce.textContent = ASTUCES[i];
  }, 7000);
  const avance = (v) => {
    vu = Math.max(vu, debut + (fin - debut) * Math.min(1, v));
    const n = Math.round(vu * 100);
    barre.firstElementChild.style.transform = `scaleX(${vu})`;
    barre.setAttribute('aria-valuenow', n);
    pct.textContent = `${n} %`;
  };
  const peint = () =>
    new Promise((f) => {
      let ok = false;
      const g = () => {
        if (!ok) {
          ok = true;
          f();
        }
      };
      requestAnimationFrame(() => setTimeout(g));
      setTimeout(g, 120);
    }); // laisse le navigateur dessiner, même onglet caché
  window.attente = {
    avance,
    part: (a, b) => {
      debut = a;
      fin = b;
    },
    etape: (v, t) => {
      if (casse) return peint();
      texte.textContent = t;
      avance(v);
      return peint();
    },
    fini: () => {
      avance(1);
      clearInterval(tourne);
      A.classList.add('fini');
      setTimeout(() => A.remove(), 1200);
    },
    rate: (m) => {
      if (casse) return;
      casse = true;
      clearInterval(tourne);
      A.classList.add('rate');
      texte.textContent = `La ville n’a pas pu s’ouvrir : ${m}`;
      const b = document.createElement('button');
      b.textContent = 'Réessayer';
      b.onclick = () => location.reload();
      $('.etape').append(b);
    },
  };
})();
