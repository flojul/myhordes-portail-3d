// Le bandeau du portail n'est pas une copie : c'est celui de la page du jeu, avec ses boutons, ses bulles, son sac
// et son horloge, déplacé par bandeau.css.
// Le portail n'y ajoute rien ; il donne au bouton burger du jeu l'ouverture du menu de la ville.
// Ce menu est le vrai : la colonne de gauche de la page de la ville (images des lieux, bâtiments finis, avis au
// joueur), posée à gauche par bandeau.css. Le joueur y clique les liens du jeu, sans relais :
// le portail attend que la page demandée soit là, puis dessine son cadre autour. Le pied de page du jeu se montre
// de la même façon, à la demande.
// Un clic du joueur sur une page (Forums, Votre âme, aide des états…) suit son cours dans le jeu, sans être retenu ni
// refait : quand la page est là, le portail dessine son cadre autour.
globalThis.bandeauPortail3d = (envoie, versCadre, pageAffichee) => {
  const racine = document.documentElement,
    LIEUX = [
      [/^\/jx\/forum(\/|$)/, 'forum'],
      [/^\/jx\/game\/raventimes/, 'gazette'],
      [/^\/jx\/soul(\/|$)/, 'ame'],
      [/^\/jx\/help(\/|$)/, 'aide'],
    ],
    ARRETS =
      '.text-menu > li, .ulcont > div > .link, .ulcont > div:has(> .bp, > .pm, > .sp), .status > li:not(.text), .rucksack > .item';
  let etat = null,
    barre = null,
    arrivee = null,
    foyer = -1,
    dernierBas = -1,
    avecMenu = null,
    attente = 0,
    menuSuivi = null,
    defile = 0;
  const arrets = () => [...barre.querySelectorAll('[tabindex="0"]')];
  const mesure = () => {
      if (!etat) return;
      const goule = barre?.querySelector('.status-ghoul'),
        bas = barre?.isConnected
          ? Math.ceil(
              Math.max(barre.getBoundingClientRect().bottom, goule ? goule.getBoundingClientRect().bottom + 2 : 0),
            )
          : 0;
      if (bas !== dernierBas) envoie({ quoi: 'bandeau', bas: (dernierBas = bas) });
    },
    taille = new ResizeObserver(mesure);
  const element = (balise, classe, ...contenu) => {
    const nouveau = document.createElement(balise);
    if (classe) nouveau.className = classe;
    nouveau.append(...contenu);
    return nouveau;
  };
  const colonne = () => document.querySelector('#content > .row > .manual-background:has(~ .town-main-content)'),
    chemin = (lien) => new URL(lien.getAttribute('x-ajax-href') || lien.dataset.link, location.href).pathname,
    bascule = (nom, oui) => racine.classList.toggle('portail3d-' + nom, !!oui);
  // Appelé à chaque changement de la page : le jeu refait son bandeau d'une page à l'autre
  function pose() {
    if (!etat) return;
    const bandeau = document.querySelector('#gma > .game-bar');
    if (bandeau !== barre) {
      taille.disconnect();
      barre = bandeau;
      if (bandeau) taille.observe(bandeau);
    }
    bascule('bandeau', bandeau);
    bascule('menu', etat.menu);
    bascule('colonne', etat.menu && etat.col);
    bascule('pied', etat.pied);
    pied();
    const menu = etat.menu && etat.col ? colonne() : null,
      aUnMenu = !!colonne();
    if (menu !== menuSuivi) {
      menuSuivi = menu;
      if (menu) menu.scrollTop = defile; /* d'une page à l'autre, le menu reste où le joueur l'a laissé */
    }
    if (aUnMenu !== avecMenu) envoie({ quoi: 'colonne', la: (avecMenu = aUnMenu) });
    if (!bandeau) return mesure();
    bandeau.querySelectorAll(ARRETS).forEach((e) => {
      if (!e.hasAttribute('tabindex')) {
        e.tabIndex = 0;
        e.dataset.portail3dTab = '';
      }
    });
    const burger = bandeau.querySelector('.burger-button');
    if (burger) {
      burger.setAttribute('role', 'button');
      burger.setAttribute('aria-label', 'Menu de la ville');
      burger.setAttribute('aria-expanded', etat.menu);
    }
    if (foyer >= 0 && document.activeElement === document.body) arrets()[foyer]?.focus({ preventScroll: true });
    mesure();
  }
  // Le pied de page du jeu, montré en bas de l'écran : un titre et une croix du portail au-dessus, hors de la page
  // du jeu
  function pied() {
    let bloc = document.getElementById('portail3d-pied');
    if (!etat?.pied) return bloc?.remove();
    if (bloc) return;
    bloc = element('div', '', element('b', '', 'Pied de page du jeu'), element('button', '', '×'));
    bloc.id = 'portail3d-pied';
    bloc.lastChild.type = 'button';
    bloc.lastChild.title = 'Fermer (Portail 3D)';
    bloc.lastChild.setAttribute('aria-label', 'Fermer le pied de page');
    bloc.lastChild.onclick = () => envoie({ quoi: 'pied' });
    racine.append(bloc);
  }
  // Un lien du jeu cliqué par le joueur, dans le menu ou le bandeau : le clic suit son cours ; quand la page demandée
  // est posée, le portail l'encadre (8 s au plus)
  function suis(lien) {
    const adresse = chemin(lien),
      nom = lien.matches('.back-dash') ? 'retour' : LIEUX.find(([re]) => re.test(adresse))?.[1],
      pageAvant = pageAffichee(),
      debut = Date.now();
    if (!nom && !/^\/jx\/town\//.test(adresse)) return false;
    clearInterval(attente);
    attente = setInterval(() => {
      const page = pageAffichee();
      if (!etat || Date.now() - debut > 8000) return clearInterval(attente);
      if (!page || page === pageAvant || (!nom && location.pathname !== adresse)) return;
      clearInterval(attente);
      arrivee = { nom, t: Date.now() };
      envoie({ quoi: 'ouvre', lieu: nom || adresse.slice(4) });
    }, 40);
    return true;
  }
  function agit(cible) {
    if (cible.closest('.burger-button')) {
      if (!etat.menu) versCadre();
      envoie({ quoi: 'menu' });
      return true;
    }
    return false;
  }
  const lienDe = (cible) => {
    const lien = cible.closest('[x-ajax-href], [data-link]');
    return lien && (barre?.contains(lien) || colonne()?.contains(lien)) ? lien : null;
  };
  // Sur #content et non plus haut : le premier appui au doigt, que le jeu garde pour montrer la bulle, n'arrive pas
  // jusqu'ici
  const chez = document.querySelector('#content') || document.body,
    dedans = (e) => etat && barre?.contains(e.target),
    auMenu = (e) => etat?.menu && etat.col && colonne()?.contains(e.target);
  chez.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted) return;
      if (!auMenu(e) && !dedans(e)) return;
      foyer = -1;
      if (agit(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      const lien = lienDe(e.target);
      if (lien) suis(lien);
    },
    true,
  );
  chez.addEventListener(
    'scroll',
    (e) => {
      if (e.target === menuSuivi) defile = menuSuivi.scrollTop;
    },
    { capture: true, passive: true },
  );
  chez.addEventListener('keydown', (e) => {
    if (!dedans(e) || !/^(Enter| )$/.test(e.key) || e.target.closest('button, a')) return;
    e.preventDefault();
    if (e.repeat) return; /* touche gardée enfoncée : une page, pas dix */
    const rang = arrets().indexOf(e.target),
      lien = lienDe(e.target);
    foyer = e.target.closest('.burger-button') ? -1 : rang;
    if (!agit(e.target) && lien && suis(lien)) lien.click();
  });
  // Au clavier, les bulles du jeu s'ouvrent comme sous la souris
  const survol = (element, quoi) => {
    const rectangle = element.getBoundingClientRect();
    element.dispatchEvent(new MouseEvent(quoi, { clientX: rectangle.left, clientY: rectangle.bottom - 8 }));
  };
  let bulle = null;
  chez.addEventListener('focusin', (e) => {
    if (dedans(e) && e.target.matches(':focus-visible') && !(foyer >= 0 && arrets()[foyer] === e.target))
      survol((bulle = e.target), 'mouseenter');
    foyer = -1;
  });
  chez.addEventListener('focusout', (e) => {
    if (e.target === bulle) {
      survol(bulle, 'mouseleave');
      bulle = null;
    }
  });
  return {
    pose,
    recoit: (demande) => {
      if (demande.neuf) avecMenu = null; /* la 3D vient de se recharger : lui redire que le menu est là */
      etat = { menu: !!demande.menu, col: demande.col || null, pied: !!demande.pied };
      if (demande.col)
        for (const cote of 'xylh') racine.style.setProperty('--m-' + cote, Math.round(+demande.col[cote] || 0) + 'px');
      pose();
    },
    foyer: () => barre?.querySelector('.burger-button')?.focus({ preventScroll: true }),
    // Le joueur vient-il d'arriver lui-même au lieu que la 3D demande ? Alors rien n'est à cliquer
    arrive: (lieu) => {
      const vu = arrivee;
      arrivee = null;
      return (
        !!vu &&
        Date.now() - vu.t < 3000 &&
        (vu.nom === lieu ||
          location.pathname === '/jx/' + lieu ||
          (vu.nom === 'retour' && /^(town\/dashboard|beyond\/desert)$/.test(lieu)))
      );
    },
    // Le jeu retrouve son bandeau tel quel ; « resize » lui fait recalculer ce qui tient sur la ligne
    rend: () => {
      etat = null;
      dernierBas = -1;
      avecMenu = menuSuivi = null;
      clearInterval(attente);
      pied();
      for (const cote of 'xylh') racine.style.removeProperty('--m-' + cote);
      taille.disconnect();
      document.querySelectorAll('[data-portail3d-tab]').forEach((e) => {
        e.removeAttribute('tabindex');
        delete e.dataset.portail3dTab;
      });
      barre = arrivee = null;
      racine.classList.remove('portail3d-bandeau', 'portail3d-menu', 'portail3d-colonne', 'portail3d-pied');
      dispatchEvent(new Event('resize'));
    },
  };
};
