// Dans un bâtiment (/jx/beyond/explore) : ce que le jeu affiche à cet instant est décrit au portail, qui le montre
// en 3D derrière les vraies flèches et les vrais boutons.
// Lecture seule : aucune requête, aucun clic ni touche envoyés. Le geste du joueur sur la carte est seulement noté,
// pour savoir de quel côté il part.
globalThis.portail3dExploration = (envoie) => {
  const racine = document.documentElement,
    dansPage = (selecteur) => document.querySelector('#content ' + selecteur),
    ADRESSE = /^\/jx\/beyond\/explore(\/|$)/,
    dedans = () => ADRESSE.test(location.pathname);
  // Le bouton d'une porte (entrer, sortir, escalier, serrure, quitter le bâtiment), reconnu par ce qu'il fait et
  // non par son texte. Un bouton fermé par le jeu n'en est pas un.
  const PORTE =
    '#content #beyond_desert_content :is(#enter_button:not([data-disabled]), button[data-fetch-method="put"][data-fetch$="/e-ruin/imprint"], button[data-fetch-method="delete"][data-fetch$="/e-ruin/explore"])';
  const STYLE = `html.portail3d-carte .map-box .ruin_map_react { width: var(--r-w) !important; }
    html.portail3d.portail3d-ruine [data-portail3d] { left: auto !important; right: 0 !important; top: var(--r-haut) !important; width: var(--r-l) !important; max-height: none !important; bottom: 0 !important; height: auto !important; padding: 8px 10px 14px !important; display: flex !important; flex-flow: column nowrap; gap: 8px; visibility: visible !important; pointer-events: none; }
    html.portail3d.portail3d-ruine [data-portail3d] > :is(#beyond_desert_content, .manual-background) { display: block; float: none !important; width: 100% !important; max-width: none !important; margin: 0 !important; background: none !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; } html.portail3d.portail3d-ruine #beyond_desert_content { order: -1; pointer-events: auto; background: rgba(30, 17, 9, .86) !important; border: 1px solid #7e4d2a !important; padding: 6px 8px !important; box-sizing: border-box; }
    html.portail3d.portail3d-ruine #beyond_desert_content .cell.rw-6 { width: 100% !important; float: none !important; } html.portail3d.portail3d-ruine [data-portail3d] :is(.manual-background, .beginner-link) { pointer-events: auto; } html.portail3d.portail3d-ruine .beginner-mode { pointer-events: auto; background: rgba(30, 17, 9, .8); } /* l'image du bâtiment et la citation du jeu : à la fin de la colonne, après les boutons et le sac */ html.portail3d.portail3d-ruine #beyond_desert_content { display: flex !important; flex-direction: column; } html.portail3d.portail3d-ruine #beyond_desert_content > .row:has(> .cell > .zone-beyond, > .zone-beyond) { order: 9; flex: none; } html.portail3d.portail3d-ruine .zone-beyond { position: relative !important; inset: auto !important; z-index: auto !important; margin: 0 !important; } html.portail3d.portail3d-ruine .flavour-quote { flex: none; align-self: flex-end; float: none !important; width: 200px !important; box-sizing: border-box; pointer-events: auto; }
    html.portail3d.portail3d-ruine .map-box { position: fixed !important; left: var(--r-x); top: var(--r-y); width: var(--r-w) !important; height: var(--r-w); margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; box-shadow: none !important; transform: scale(var(--r-k)); transform-origin: 0 0; pointer-events: auto; }
    html.portail3d.portail3d-ruine .map-box .ruin_map_react > .map { background: none; border-color: transparent; } html.portail3d.portail3d-ruine .map-box :is(.frame, .controls, canvas.webgl) { visibility: hidden !important; } html.portail3d.portail3d-ruine .map-box .canvas.c2d { opacity: 1 !important; } html.portail3d.portail3d-ruine .map-box .c2d canvas:first-child:not(:only-child) { opacity: 0; } html.portail3d.portail3d-ruine .map-box .c2d canvas:nth-child(3) { opacity: .12; mix-blend-mode: screen; }
    /* le vrai bouton du jeu, posé contre la porte de la 3D ; sans la classe portail3d-porte, il est à sa place dans la page */
    html.portail3d.portail3d-ruine.portail3d-porte ${PORTE} { position: fixed !important; left: var(--r-px) !important; top: var(--r-py) !important; right: auto !important; bottom: auto !important; width: max-content !important; max-width: min(190px, 40vw) !important; margin: 0 !important; z-index: 7 !important; pointer-events: auto; }`;
  let marche = false,
    presse = false,
    minuteur = 0,
    version = 0,
    geste = null,
    cadre = null,
    dernier = null,
    changeLe = 0,
    large = 300;
  // Le jeu ne redessine pas son couloir quand sa carte change de largeur : il reste décalé jusqu'au pas suivant. Sa
  // largeur est donc gardée telle quelle, du premier regard à la sortie.
  function tiens() {
    if (!document.getElementById('portail3d-style-ruine')) {
      const style = document.createElement('style');
      style.id = 'portail3d-style-ruine';
      style.textContent = STYLE;
      document.head.append(style);
    }
    if (racine.classList.contains('portail3d-carte')) return;
    const largeur = dansPage('.ruin_map_react')?.getBoundingClientRect().width;
    if (largeur) {
      large = largeur;
      racine.style.setProperty('--r-w', largeur + 'px');
      racine.classList.add('portail3d-carte');
    }
  }
  // L'écran : la carte du jeu, carrée, aussi grande que possible ; à droite (en dessous sur un téléphone), ses
  // boutons, son sac et le sol. Elle est agrandie sans changer de largeur : ses calculs d'image restent les mêmes.
  function range() {
    const largeurEcran = innerWidth,
      bandeau = Math.ceil(Math.max(0, document.querySelector('#gma > .game-bar')?.getBoundingClientRect().bottom || 0)), // il reste affiché
      hauteurEcran = innerHeight - bandeau,
      cote = largeurEcran >= 820 && largeurEcran > innerHeight * 1.05,
      panneau = cote ? Math.min(360, largeurEcran * 0.36) : largeurEcran,
      carte = Math.floor(
        cote
          ? Math.min(hauteurEcran - 16, largeurEcran - panneau - 12)
          : Math.min(largeurEcran - 8, hauteurEcran * 0.56),
      ),
      x = Math.round((cote ? largeurEcran - panneau : largeurEcran) / 2 - carte / 2),
      y = bandeau + (cote ? Math.round((hauteurEcran - carte) / 2) : 4);
    cadre = { x, y, l: carte };
    for (const [nom, valeur] of Object.entries({
      x: x + 'px',
      y: y + 'px',
      k: carte / large,
      l: panneau + 'px',
      haut: (cote ? bandeau : y + carte) + 'px',
    }))
      racine.style.setProperty('--r-' + nom, valeur);
  }
  /* ---------- Le bouton d'une porte ---------- */
  let placePorte = null,
    fuite = 0;
  const ACCROCHE = 'portail3d-porte',
    portes = () => document.querySelectorAll(PORTE),
    signatureCase = () =>
      (dansPage('hordes-inventory[data-inventory-b-type="desert"]')?.dataset.inventoryBId || '') +
      !!dansPage('#scavenge_button');
  // Sa taille une fois posé, pour que le portail lui trouve une place ; rien s'il n'y en a pas exactement un
  function bouton() {
    const boutons = portes();
    if (boutons.length !== 1 || !racine.classList.contains('portail3d-ruine')) return null;
    const dejaPose = racine.classList.contains(ACCROCHE);
    racine.classList.add(ACCROCHE);
    const mesure = {
      k: boutons[0].id ? 'porte' : /explore$/.test(boutons[0].dataset.fetch) ? 'sortie' : 'serrure',
      l: boutons[0].offsetWidth,
      h: boutons[0].offsetHeight,
    };
    racine.classList.toggle(ACCROCHE, dejaPose);
    return mesure.l ? mesure : null;
  }
  // Posé seulement pour la case où le portail l'a placé, et jamais pendant qu'on appuie dessus ; il glisse de sa
  // place à la porte
  function accroche() {
    const boutons = portes(),
      vraiBouton = boutons[0],
      aPoser = !!placePorte && marche && boutons.length === 1 && placePorte.sig === signatureCase(),
      dejaPose = racine.classList.contains(ACCROCHE);
    if (!aPoser) {
      if (dejaPose) racine.classList.remove(ACCROCHE);
      return;
    }
    if (vraiBouton.matches(':active')) {
      setTimeout(accroche, 150);
      return;
    }
    const avant = dejaPose ? null : vraiBouton.getBoundingClientRect();
    racine.style.setProperty('--r-px', placePorte.x + 'px');
    racine.style.setProperty('--r-py', placePorte.y + 'px');
    if (dejaPose) return;
    racine.classList.add(ACCROCHE);
    const apres = vraiBouton.getBoundingClientRect();
    if (avant.width && apres.width && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      vraiBouton.animate(
        [{ translate: `${avant.left - apres.left}px ${avant.top - apres.top}px` }, { translate: '0 0' }],
        { duration: 240, easing: 'ease-out' },
      );
  }
  const petite = document.createElement('canvas'),
    fleches = document.createElement('canvas');
  petite.width = petite.height = 150;
  fleches.width = fleches.height = 50;
  const dessinCarte = petite.getContext('2d', { willReadFrequently: true }),
    dessinFleches = fleches.getContext('2d', { willReadFrequently: true });
  function image() {
    const calques = [...document.querySelectorAll('#content hordes-map-e-ruin .c2d canvas')];
    if (calques.length !== 3 || !calques[0].width) return {}; // moins de trois : la carte charge encore
    dessinCarte.globalCompositeOperation = 'copy';
    dessinCarte.drawImage(calques[0], 0, 0, 150, 150);
    dessinCarte.globalCompositeOperation = 'destination-over';
    dessinCarte.fillStyle = '#000';
    dessinCarte.fillRect(0, 0, 150, 150);
    dessinFleches.clearRect(0, 0, 50, 50);
    dessinFleches.drawImage(calques[1], 0, 0, 50, 50);
    const opacite = (x, y) => {
      const points = dessinFleches.getImageData(x, y, 4, 4).data;
      let somme = 0;
      for (let i = 3; i < points.length; i += 4) somme += points[i];
      return somme / 16;
    };
    return {
      px: dessinCarte.getImageData(0, 0, 150, 150).data,
      fl: { n: opacite(23, 3), e: opacite(43, 23), s: opacite(23, 43), o: opacite(3, 23) },
    };
  }
  function faits() {
    const carte = dansPage('hordes-map-e-ruin'),
      alerte = dansPage('.zone-blocked-warning'); // « 3 zombies bloquent le chemin ! »
    return {
      lieu: carte?.dataset.skin || '',
      nom: carte?.dataset.name || '',
      ici: dansPage('hordes-inventory[data-inventory-b-type="desert"]')?.dataset.inventoryBId || '',
      entree: !!dansPage('button[data-fetch-method="delete"][data-fetch$="/e-ruin/explore"]'),
      piece: !!dansPage('#scavenge_button'),
      porte: !!dansPage('#enter_button'),
      serrure: !!dansPage('button[data-fetch-method="put"][data-fetch$="/e-ruin/imprint"]'),
      cerne: !!alerte,
      zombies: alerte ? +(alerte.querySelector('b')?.textContent.match(/\d+/)?.[0] || 1) : 0, // « Un zombie… » : sans chiffre
      bouton: bouton(),
      fuite: fuite ? Date.now() - fuite : null,
    };
  }
  function envoieReleve() {
    clearTimeout(minuteur);
    if (!marche) return;
    if (dedans()) {
      tiens();
      let releve;
      try {
        releve = { ...faits(), ...image() };
      } catch (erreur) {
        releve = { erreur: String(erreur.message || erreur) };
      }
      const caseVue = releve.ici + releve.piece;
      if (caseVue !== dernier && dernier != null) changeLe = performance.now();
      range();
      envoie({
        quoi: 'explore',
        v: version,
        neuf: caseVue !== dernier,
        geste: geste && { d: geste.d, il: Date.now() - geste.t },
        cadre,
        depuis: changeLe ? performance.now() - changeLe : 1e6,
        ...releve,
      });
      if (caseVue !== dernier) {
        dernier = caseVue;
        presse = true;
        geste = null;
        fuite = 0;
      }
    }
    // Après un pas, on relit quand le jeu a fini de faire glisser son image : juste avant, juste après, puis
    // souvent tant que le portail n'a pas confirmé
    const depuis = changeLe ? performance.now() - changeLe : 1e6;
    minuteur = setTimeout(
      envoieReleve,
      !presse ? 1500 : depuis < 950 ? 950 - depuis : depuis < 1040 ? 1040 - depuis : 90,
    );
  }
  const guet = new MutationObserver(() => {
    version++;
    if (marche && placePorte) accroche();
    if (marche && dedans() && !guet.va) {
      guet.va = true;
      setTimeout(() => {
        guet.va = false;
        envoieReleve();
      }, 20);
    }
  });
  addEventListener(
    'pointerup',
    (e) => {
      const carte = marche && e.isTrusted && e.target.closest?.('hordes-map-e-ruin .c2d');
      if (!carte) return;
      const rectangle = carte.getBoundingClientRect(),
        x = (e.clientX - rectangle.left) / rectangle.width - 0.5,
        y = (e.clientY - rectangle.top) / rectangle.height - 0.5;
      geste =
        Math.max(Math.abs(x), Math.abs(y)) < 0.33
          ? null
          : { d: Math.abs(x) > Math.abs(y) ? (x > 0 ? 'e' : 'o') : y > 0 ? 's' : 'n', t: Date.now() };
    },
    true,
  );
  // « S'enfuir » cliqué par le joueur : noté, pour montrer la bousculade quand le jeu l'aura acceptée
  addEventListener(
    'click',
    (e) => {
      if (marche && e.isTrusted && e.target.closest?.('#content button[data-fetch$="/e-ruin/flee"]')) {
        fuite = Date.now();
        presse = true;
        envoieReleve();
      }
    },
    true,
  );
  addEventListener('resize', () => {
    if (!marche) return;
    range();
    envoieReleve();
  });
  return {
    ICI: dedans,
    tiens,
    lache() {
      if (!dedans()) racine.classList.remove('portail3d-carte');
    },
    // Demandé par le portail : suivre (oui), se contenter d'un coup d'œil de temps en temps (calme), poser la page
    // du jeu sur la scène (pose)
    regle(demande) {
      if ('oui' in demande) {
        marche = !!demande.oui;
        guet.disconnect();
        if (marche) {
          presse = true;
          dernier = null;
          changeLe = 0;
          guet.observe(document.querySelector('#content') || document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-inventory-b-id'],
          });
          envoieReleve();
        } else {
          clearTimeout(minuteur);
          racine.classList.remove('portail3d-ruine', ACCROCHE);
          placePorte = null;
          fuite = 0;
        }
      }
      if ('porte' in demande) {
        const porte = demande.porte;
        placePorte =
          porte && Number.isFinite(porte.x) && Number.isFinite(porte.y)
            ? { x: porte.x, y: porte.y, sig: String(porte.sig) }
            : null;
        accroche();
      }
      if ('calme' in demande) {
        presse = !demande.calme;
      }
      if (demande.pose && marche) {
        range();
        racine.classList.add('portail3d-ruine');
        presse = true;
        envoieReleve();
      }
    },
  };
};
