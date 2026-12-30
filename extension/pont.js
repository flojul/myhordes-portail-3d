// Sur la page du jeu : un bouton qui pose la ville 3D derrière la page, et un pont entre les deux.
// Le panneau du portail n'est pas une copie : c'est la vraie page du jeu, avec ses boutons, déplacée par-dessus la
// ville par une feuille de style.
// Le pont suit un lien du jeu quand le joueur ouvre un lieu (une page au plus par appui), et lit ce que la page
// affiche. Il ne fait lui-même aucune demande au jeu, ne clique jamais un bouton d'action,
// n'envoie rien de la partie à personne, et ne lit ni ne cherche le jeton de protection du jeu (X-Toaster).
(() => {
  const BARRE = { forum: '#gma li.forum', gazette: '#gma li.town-news', ame: '#gma li.soul', aide: '#gma li.help' },
    BARRE_ICI = { forum: /^forum/, gazette: /^game\/raventimes/, ame: /^soul/, aide: /^help/ },
    LIEU =
      /^town\/(dashboard|house\/dash|well|bank|citizens|constructions|door|workshop|watchtower|dump|nightwatch|catapult|trap|upgrades|visit\/\d+)$|^beyond\/desert$/,
    DEHORS = /^beyond\/desert(\/|$)/;
  const MAISON = chrome.runtime.getURL('').replace(/\/$/, ''),
    attends = (ms) => new Promise((f) => setTimeout(f, ms)),
    racine = document.documentElement;
  let iframe = null,
    cadrePret = false,
    fileDemandes = Promise.resolve(),
    derniereDemande = 0;
  // Rien n'est envoyé tant que le cadre n'est pas chargé (« cadrePret ») : il demande lui-même l'état du jeu en s'ouvrant
  const envoie = (message) => cadrePret && iframe?.contentWindow?.postMessage({ portail3d: 1, ...message }, MAISON),
    explore = globalThis.portail3dExploration(envoie),
    bandeau = bandeauPortail3d(
      envoie,
      () => iframe?.focus(),
      () => pageDuJeu(),
    ),
    colonneGauche = globalThis.portail3dColonne(); // exploration.js, bandeau.js, colonne.js
  globalThis.portail3dAgression?.(
    (m) => {
      if (ouvert) envoie(m);
    },
    () => location.pathname.replace(/^\/jx\//, ''),
  ); // agression.js

  /* ---------- Homme ou femme : ce que chacun a réglé dans son compte ---------- */
  // Retenu quand le jeu affiche leur bulle de profil, sans aucune requête du portail
  const bulleVue = () => {
    if (!ouvert) return; /* 3D fermée : rien n'est lu */
    const bulle = document.getElementById('user-tooltip'),
      sexe =
        bulle &&
        [...bulle.querySelectorAll('img')]
          .map((e) => e.getAttribute('src').match(/\/icons\/(fe)?male\b/))
          .find(Boolean),
      visite = bulle
        ?.querySelector('[x-ajax-href*="/town/visit/"]')
        ?.getAttribute('x-ajax-href')
        .split('/town/visit/')[1];
    if (sexe && visite) envoie({ quoi: 'sexe', visite: parseInt(visite, 10), sexe: sexe[1] ? 'f' : 'm' });
  };
  const guetBulle = new MutationObserver(bulleVue);
  new MutationObserver((changements) => {
    for (const changement of changements)
      for (const ajout of changement.addedNodes)
        if (ajout.id === 'user-tooltip') {
          guetBulle.disconnect();
          guetBulle.observe(ajout, { childList: true, subtree: true });
          bulleVue();
        }
  }).observe(document.body, { childList: true });

  /* ---------- Aller à une page du jeu, par ses propres liens ---------- */
  const brouillon = () =>
    [
      ...document.querySelectorAll('#content textarea, #content [contenteditable="true"], #content input[type="text"]'),
    ].some((e) => (e.value ?? e.textContent ?? '').trim() && (e.value === undefined || e.value !== e.defaultValue));
  const chemin = (e) => {
      try {
        return new URL(e.getAttribute('x-ajax-href') || '', location.href).pathname;
      } catch {
        return '';
      }
    },
    lieuAffiche = () => location.pathname.replace(/^\/jx\//, '');
  const lienJeu = (lieu) =>
    BARRE[lieu]
      ? document.querySelector(BARRE[lieu])
      : [...document.querySelectorAll('[x-ajax-href]')].find((e) => chemin(e) === '/jx/' + lieu);
  const pageDuJeu = () =>
    document.querySelector('#content .town-main-content') ||
    document.querySelector('#content > :not(#gma):not(#poll-spacer):not(.toplevel):not(script):not(style)');
  // Un sac ou un coffre arrive vide, puis avec une roue : il compte comme « en cours » le temps d'être lu, 2,5 s au
  // plus (au-delà, il est vraiment vide ou le jeu ne répond pas)
  const videsDepuis = new WeakMap(),
    sacEnCours = (e) => {
      if (e.childElementCount && !e.querySelector('.loading')) {
        videsDepuis.delete(e);
        return false;
      }
      if (!videsDepuis.has(e)) videsDepuis.set(e, Date.now());
      return Date.now() - videsDepuis.get(e) < 2500;
    };
  const enChargement = () =>
    [
      ...document.querySelectorAll(
        '#content :is(hordes-inventory, hordes-passive-inventory, hordes-escort-inventory, hordes-building-list, hordes-building-page)',
      ),
    ].filter(sacEnCours).length > 0 ||
    [...document.querySelectorAll('#content hordes-log .log-content')].some((e) => e.style.opacity) ||
    [...document.querySelectorAll('#content hordes-log')].some((e) => !e.childElementCount) ||
    [...document.querySelectorAll('#content hordes-map')].some((e) => !e.querySelector('.zone'));
  // La nouvelle page est vue dès que le jeu la pose (rien ne tourne en attendant), 8 s au plus
  const suisLien = (lien) =>
    new Promise((resous) => {
      const avant = pageDuJeu(),
        termine = (reussi) => {
          observateur.disconnect();
          clearTimeout(delai);
          resous(reussi);
        },
        verifie = () => {
          if (pageDuJeu() && pageDuJeu() !== avant) termine(true);
        },
        observateur = new MutationObserver(verifie),
        delai = setTimeout(() => termine(false), 8000);
      observateur.observe(document.body, { childList: true, subtree: true });
      lien.click();
    });
  const miseAJour = globalThis.portail3dMaj(brouillon); // avis.js
  // Copiée dans un document inerte : les composants du jeu n'y prennent pas vie
  const copie = () => {
    const copiee = document.implementation.createHTMLDocument('').importNode(document.body, true);
    copiee
      .querySelectorAll('script, style, iframe, #post-office, #user-tooltip, #notifications, #modal-backdrop, dialog')
      .forEach((e) => e.remove());
    if (DEHORS.test(lieuAffiche()))
      copiee
        .querySelectorAll('#beyond_log_content, #content :is(textarea, input[type="text"], [contenteditable])')
        .forEach((e) => e.remove()); /* discussions de la zone : affichées, jamais lues */
    else if (!/^town\/(?!house\/(?!dash))/.test(lieuAffiche()))
      copiee.querySelectorAll('#content > :not(#gma)').forEach((e) => e.remove());
    /* forum, messages, âme : affichés, jamais lus (sauf les titres des sujets de la ville : affiches) */ return copiee.outerHTML;
  };
  // Les affiches du tableau, sur la place : quand le joueur ouvre lui-même le forum de sa ville, les titres des
  // sujets affichés, et s'ils sont épinglés. Ni messages, ni auteurs, ni requête.
  // Seulement la première page sans filtre du forum de la ville (jamais un forum Monde) ; un sujet masqué, que
  // seuls les modérateurs voient, est laissé de côté
  function titresDuForum() {
    if (
      !/^forum\//.test(lieuAffiche()) ||
      !document.querySelector('#forum-list > li.selected > .tab-link[x-ajax-href$="/jx/forum/town"]') ||
      document.querySelector('.forum-filter-list input:checked') ||
      +(document.querySelector('[data-thread-current-page]')?.dataset.threadCurrentPage || 1) > 1
    )
      return null;
    return [...document.querySelectorAll('.forum-note .forum-thread')]
      .map((sujet) => {
        const titre = sujet.querySelector('.title > div');
        if (!titre || titre.style.color === 'red') return null;
        const copieTitre = titre.cloneNode(true);
        copieTitre.querySelectorAll('.float-right, .tooltip').forEach((e) => e.remove());
        return {
          t: copieTitre.textContent.trim().replace(/\s+/g, ' ').slice(0, 90),
          ep: !!sujet.closest('.thread-list-fa-thumbtack'),
        };
      })
      .filter((s) => s?.t)
      .slice(0, 12);
  }
  // Même lieu déjà affiché : on ne le redemande que s'il date (le jeu, lui, le relit à chaque clic)
  async function vaAuLieu(lieu, dejaVu) {
    if (!BARRE[lieu] && !LIEU.test(lieu)) return { statut: 403, erreur: 'Lieu inconnu' };
    /* le joueur vient d'y aller lui-même, par un lien du jeu */
    if (bandeau.arrive(lieu)) return { statut: 200, chemin: lieuAffiche() };
    if (brouillon()) return { statut: 409, erreur: 'Un texte est en cours d’écriture dans la page du jeu' };
    const dehors = () => lieu === 'beyond/desert' && DEHORS.test(lieuAffiche());
    if (dehors()) return { statut: 200, chemin: lieuAffiche() };
    if (!BARRE[lieu] && lieuAffiche() === lieu && (dejaVu || Date.now() - vueLe < 15000))
      return { statut: 200, chemin: lieuAffiche() };
    /* la 3D se remet en place d'elle-même : sans geste du joueur, aucune page n'est demandée */
    if (dejaVu)
      return BARRE[lieu] && BARRE_ICI[lieu].test(lieuAffiche())
        ? { statut: 200, chemin: lieuAffiche() }
        : { statut: 205, erreur: 'Une autre page est affichée' };
    // Pas de lien vers ce lieu sur cette page : un seul pas, « Retour » ou la liste des citoyens, et le joueur
    // choisit la suite (202)
    const direct = lienJeu(lieu),
      lien = direct || (/visit/.test(lieu) && lienJeu('town/citizens')) || document.querySelector('#gma li.back-dash');
    if (!lien) return { statut: 404, erreur: 'La page du jeu ne propose pas ce lieu' };
    if (!(await suisLien(lien))) return { statut: 504, erreur: 'La page du jeu n’a pas fini de s’afficher' };
    return { statut: direct || dehors() || lieuAffiche() === lieu ? 200 : 202, chemin: lieuAffiche() };
  }

  /* ---------- Le panneau : la page du jeu, posée dans le cadre dessiné par le portail ---------- */
  const STYLE = `html.portail3d, html.portail3d body { overflow: hidden !important; background: none !important; } html.portail3d body { position: relative; z-index: 1; pointer-events: none; }
    html.portail3d #wrapper, html.portail3d body > footer, html.portail3d :is(#footer, .toplevel) *, html.portail3d:not(.portail3d-bandeau) :is(#header, #gma) * { visibility: hidden !important; } html.portail3d :is(#notifications, #modal-backdrop.active, dialog, #post-office) > * { pointer-events: auto; } html.portail3d #modal-backdrop:not(.active) * { pointer-events: none !important; } html.portail3d :is(dialog, #user-tooltip, #loadzone[x-stack]:not([x-stack="0"])) { pointer-events: auto; }
    html.portail3d [data-portail3d] { position: fixed !important; box-sizing: border-box !important; left: var(--p3-x) !important; top: var(--p3-y) !important; width: var(--p3-l) !important; max-width: none !important; height: auto !important; max-height: var(--p3-h) !important; margin: 0 !important; overflow: hidden auto !important; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #7e4d2a transparent; z-index: 5 !important; background: none; }
    html.portail3d.portail3d-page [data-portail3d] { visibility: visible !important; pointer-events: auto; min-height: var(--p3-min, 0) !important; } html.portail3d-neuf [data-portail3d] { animation: portail3d-vient .28s ease-out; } @keyframes portail3d-vient { from { opacity: 0; } }
    #portail3d-croix { all: initial; display: none; position: fixed; z-index: 2; left: calc(var(--p3-x) + var(--p3-l) - 46px); top: calc(var(--p3-y) + 14px); width: 30px; height: 28px; box-sizing: border-box; font: 20px/24px Verdana, sans-serif; text-align: center; color: #f0d79e; background: #a5321c; border: 1px solid #f0d79e; box-shadow: 0 0 0 1px #000; cursor: pointer; } #portail3d-croix:is(:hover, :focus-visible) { background: #c8452a; } html.portail3d-page #portail3d-croix { display: block; }
    @media (max-width: 599px) { html.portail3d-page [data-portail3d] .row-flex:has(> .cell #search_help) { padding-right: 44px; } }`;
  let derniereHauteur = 0,
    vueLe = 0,
    minuteurHauteur = 0,
    fermeLe = 0,
    sorti = false,
    ouvert = false,
    placeDemandee = null,
    dernierePage = null,
    minuteur = 0;
  const taille = new ResizeObserver(() => {
    const panneau = document.querySelector('[data-portail3d]');
    if (panneau) {
      derniereHauteur = panneau.offsetHeight;
      envoie({ quoi: 'haut', h: derniereHauteur });
    }
  });
  // La nouvelle page garde un instant la hauteur de l'ancienne : ses registres et ses sacs arrivent après elle, le
  // panneau ne saute pas
  function gardeHauteur(hauteur) {
    clearTimeout(minuteurHauteur);
    racine.style.setProperty('--p3-min', hauteur + 'px');
    const debut = Date.now(),
      lache = () => {
        if (enChargement() && Date.now() - debut < 2500) minuteurHauteur = setTimeout(lache, 16);
        else racine.style.removeProperty('--p3-min');
      };
    minuteurHauteur = setTimeout(lache, 120);
  }
  // La colonne de la carte, à gauche : la 3D la demande parfois avant que le jeu ait rouvert la
  // page du désert (retour du forum, de la gazette…), la demande est donc retenue et suivie dès que la page est là
  let placeColonne = null,
    derniereColonne = '';
  const poseColonne = () => {
    const dehors = ouvert && DEHORS.test(lieuAffiche()),
      colonne = dehors ? placeColonne : null,
      texteColonne = JSON.stringify(colonne);
    if (texteColonne !== derniereColonne) {
      derniereColonne = texteColonne;
      colonneGauche(colonne);
    }
  };
  function marquePanneau() {
    poseColonne();
    const panneau = pageDuJeu();
    if (!panneau || panneau.hasAttribute('data-portail3d')) return;
    vueLe = Date.now();
    const hauteurAvant =
      (racine.classList.contains('portail3d-page') && document.querySelector('[data-portail3d]')?.offsetHeight) ||
      derniereHauteur;
    if (hauteurAvant && racine.classList.contains('portail3d-page')) gardeHauteur(hauteurAvant);
    document.querySelectorAll('[data-portail3d]').forEach((e) => e.removeAttribute('data-portail3d'));
    panneau.setAttribute('data-portail3d', '');
    taille.disconnect();
    taille.observe(panneau);
  }
  function annonceChangement() {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      if (!ouvert || !pageDuJeu()) return;
      if (enChargement()) return annonceChangement();
      const neuf = pageDuJeu() !== dernierePage;
      dernierePage = pageDuJeu();
      envoie({ quoi: 'change', chemin: lieuAffiche(), neuf, corps: copie(), affiches: titresDuForum() });
    }, 250);
  }
  // Un compte à rebours change chaque seconde : ce n'est pas du neuf
  const veille = new MutationObserver((changements) => {
    if (quitte()) return;
    marquePanneau();
    bandeau.pose();
    veille.takeRecords();
    /* l'encadré posé par le portail n'est pas du neuf */ if (
      changements.some(
        (m) => !(m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[x-countdown-to]'),
      )
    )
      annonceChangement();
  });
  function placePanneau(rectangle) {
    placeDemandee = rectangle;
    if (rectangle && !racine.classList.contains('portail3d-page')) {
      racine.classList.add('portail3d-neuf');
      setTimeout(() => racine.classList.remove('portail3d-neuf'), 400);
    }
    if (!rectangle) {
      clearTimeout(minuteurHauteur);
      racine.style.removeProperty('--p3-min');
    }
    racine.classList.toggle('portail3d-page', !!rectangle);
    if (rectangle)
      for (const [cote, valeur] of Object.entries({ x: rectangle.x, y: rectangle.y, l: rectangle.l, h: rectangle.h }))
        racine.style.setProperty('--p3-' + cote, Math.round(+valeur || 0) + 'px');
    marquePanneau();
  }

  // Page rechargée alors que la 3D était ouverte : elle se rouvre d'elle-même en ville ou dehors (rechargée sur le
  // forum, elle attend que le joueur en revienne). Retenu pour cet onglet seulement, oublié avec « Affichage
  // classique »
  const CLE_OUVERT = 'portail3d-ouvert',
    retiensOuvert = (oui) => {
      try {
        if (oui) sessionStorage.setItem(CLE_OUVERT, '1');
        else sessionStorage.removeItem(CLE_OUVERT);
      } catch {}
    };
  let reprise = false;
  try {
    reprise = !!sessionStorage.getItem(CLE_OUVERT);
  } catch {}
  function ouvre() {
    if (!miseAJour.vivant()) return; // l'extension vient d'être mise à jour : avis.js propose de recharger la page
    if (explore.ICI()) explore.tiens();
    if (!document.getElementById('portail3d-style')) {
      const style = document.createElement('style');
      style.id = 'portail3d-style';
      style.textContent = STYLE;
      document.head.append(style);
    }
    if (!iframe) {
      cadrePret = false;
      const nouveau = (iframe = document.createElement('iframe'));
      nouveau.addEventListener('load', () => {
        if (nouveau === iframe) {
          cadrePret = true;
          placePanneau(null); /* la 3D vient de se (re)charger : elle redira où poser la page */
        }
      });
      iframe.id = 'portail3d-cadre';
      iframe.title = 'Portail 3D, script non officiel';
      iframe.src = MAISON + '/portail/index.html';
      iframe.allow = 'fullscreen';
      iframe.style.cssText =
        'all:initial;position:fixed;inset:0;width:100%;height:100%;border:0;z-index:0;background:#1b120a;color-scheme:normal';
      racine.append(iframe);
    }
    if (!document.getElementById('portail3d-croix')) {
      const croix = document.createElement('button');
      croix.id = 'portail3d-croix';
      croix.type = 'button';
      croix.textContent = '×';
      croix.title = 'Fermer le panneau du portail';
      croix.setAttribute('aria-label', croix.title);
      croix.onclick = () => envoie({ quoi: 'croix' });
      racine.append(croix);
    }
    ouvert = true;
    sorti = reprise = false;
    retiensOuvert(true);
    envoie({ quoi: 'ouvert' });
    iframe.style.display = 'block';
    racine.classList.add('portail3d');
    placePanneau(placeDemandee);
    veille.observe(document.querySelector('#content') || document.body, { childList: true, subtree: true });
    actualise();
    iframe.focus();
    if (fermeLe) envoie({ quoi: 'rouvre', apres: Date.now() - fermeLe });
    dernierePage = null;
    annonceChangement();
  }
  // Mort, sans ville ou déconnecté : le jeu a sa propre page, le portail s'efface de lui-même et oublie la ville
  // quittée
  const HORS_JEU = /^\/jx\/(soul\/welcomeToNowhere|ghost|public)(\/|$)/,
    quitte = () => {
      if (HORS_JEU.test(location.pathname)) retiensOuvert((reprise = false));
      if (!iframe || !HORS_JEU.test(location.pathname)) return false;
      if (ouvert) ferme();
      sorti = false;
      fermeLe = 0;
      placeDemandee = null;
      iframe?.remove();
      iframe = null;
      return true;
    };
  function ferme() {
    ouvert = false;
    fermeLe = Date.now();
    veille.disconnect();
    bandeau.rend();
    colonneGauche(null);
    derniereColonne = 'null';
    explore.regle({ oui: false });
    if (iframe) iframe.style.display = 'none';
    racine.classList.remove('portail3d', 'portail3d-page');
    document.querySelectorAll('[data-portail3d]').forEach((e) => e.removeAttribute('data-portail3d'));
    actualise();
  }

  addEventListener('message', async (e) => {
    if (!iframe || e.source !== iframe.contentWindow || e.origin !== MAISON || e.data?.portail3d !== 1) return;
    cadrePret = true;
    const { id, quoi, lieu } = e.data,
      reponds = (reponse) => envoie({ id, ...reponse });
    if (quoi === 'ferme') {
      ferme();
      sorti = !!e.data.dehors;
      retiensOuvert(sorti);
      return;
    }
    if (quoi === 'place') return placePanneau(e.data.r || null);
    if (quoi === 'explore') {
      if (ouvert) explore.regle(e.data);
      return;
    }
    if (quoi === 'bandeau') {
      if (ouvert) {
        bandeau.recoit(e.data);
        veille.takeRecords();
      }
      return;
    }
    if (quoi === 'foyer') return bandeau.foyer();
    if (quoi === 'gauche') {
      placeColonne = e.data.r || null;
      return poseColonne();
    }
    try {
      if (quoi === 'ici') {
        for (const debut = Date.now(); enChargement() && Date.now() - debut < 4000;) await attends(50);
        reponds({ statut: 200, chemin: lieuAffiche(), corps: copie() });
      } else if (quoi === 'va') {
        const numero = ++derniereDemande,
          reponse = fileDemandes.then(() =>
            numero !== derniereDemande
              ? { statut: 499, erreur: 'Un autre lieu a été ouvert entre-temps' }
              : vaAuLieu(String(lieu), !!e.data.deja),
          );
        /* clics rapides : seul le dernier lieu est demandé au jeu */ fileDemandes = reponse.catch(() => {});
        const resultat = await reponse;
        if (e.data.vide && resultat.statut < 300) {
          marquePanneau();
          for (const debut = Date.now(); enChargement() && Date.now() - debut < 1200;) await attends(16);
        }
        reponds(resultat);
        if (resultat.statut !== 499) {
          marquePanneau();
          annonceChangement();
        }
      }
    } catch (erreur) {
      reponds({ statut: 0, erreur: String(erreur.message || erreur) });
    }
  });
  // L'arme que le joueur vient de choisir dans la page du jeu : on lit l'image du bouton cliqué, sans rien retenir
  // ni ralentir, pour que la 3D montre le bon geste
  addEventListener(
    'click',
    (e) => {
      if (!ouvert || !e.isTrusted) return;
      const boutonClique = e.target.closest?.('#attack-btn, [x-action-id]');
      if (!boutonClique) return;
      const arme =
        boutonClique.id === 'attack-btn'
          ? 'poing'
          : boutonClique
              .querySelector('img[src*="/item_"]')
              ?.getAttribute('src')
              .match(/\/item_([a-z0-9_]+)\./)?.[1];
      if (arme) envoie({ quoi: 'arme', i: arme });
    },
    { capture: true, passive: true },
  );
  addEventListener('keydown', (e) => {
    if (ouvert && e.key === 'Escape' && !document.querySelector('dialog[open], #modal-backdrop.active'))
      envoie({ quoi: 'echap' });
  });

  // Le bouton d'ouverture : une pancarte, dans son propre arbre pour que ni le style du jeu ni le nôtre ne
  // débordent. Il dit toujours que c'est un script non officiel
  const bouton = document.createElement('div');
  bouton.id = 'portail3d-bouton';
  bouton.style.cssText = 'all:initial;z-index:9000;display:none';
  bouton.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (miseAJour.vivant()) return ouvre();
    if (brouillon()) return miseAJour.recharge();
    retiensOuvert(true);
    location.reload(); /* extension mise à jour depuis : la page se recharge et la 3D s'ouvre */
  });
  racine.append(bouton);
  {
    const arbre = bouton.attachShadow({ mode: 'open' }),
      style = document.createElement('style'),
      pancarte = document.createElement('button'),
      vignette = document.createElement('i'),
      titre = document.createElement('b'),
      mention = document.createElement('small');
    style.textContent = `button { all: unset; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; width: 132px; padding: 5px 5px 7px; font: 700 13px/1.25 Nunito, Verdana, sans-serif; text-align: center; color: #f0d79e; cursor: pointer; background: linear-gradient(#7e4d2a, #5c3219); border: 1px solid #1f0f07; border-radius: 4px; box-shadow: inset 0 0 0 1px #a8703f, 0 3px 9px rgba(0, 0, 0, .55); transition: transform .15s, filter .15s; }
      button:hover { transform: translateY(-2px); filter: brightness(1.12); } button:focus-visible { outline: 2px solid #ffdc00; outline-offset: 2px; } button:active { transform: none; }
      i { display: block; width: 100%; height: 92px; margin-bottom: 6px; background: url("/*TOUR*/") center 0 / cover; border: 1px solid #1f0f07; box-sizing: border-box; border-radius: 2px; } b { display: block; font-variant: small-caps; font-size: 15px; letter-spacing: .02em; color: #fff; text-shadow: 0 1px 2px #000; } small { display: block; font-size: 10px; font-weight: 400; color: #f0d79e; }
      :host(.etroit) button { width: 30px; padding: 3px 3px 8px; } :host(.etroit) i { height: 24px; } :host(.etroit) :is(b, small) { writing-mode: vertical-rl; white-space: nowrap; line-height: 22px; } :host(.etroit) small { margin-top: 6px; }
      :host(.bas) button { flex-flow: row wrap; justify-content: center; gap: 0 9px; width: 100%; border-radius: 0; } :host(.bas) i { width: 34px; height: 34px; margin: 0; } @media (prefers-reduced-motion: reduce) { button { transition: none; } }`;
    pancarte.type = 'button';
    pancarte.title = 'Voir la ville en 3D derrière la page du jeu. Rien n’est joué à votre place.';
    titre.textContent = 'Jouer en 3D';
    mention.textContent = 'script non officiel, v' + chrome.runtime.getManifest().version;
    pancarte.append(vignette, titre, mention);
    arbre.append(style, pancarte);
  }
  // Il reste dans la marge pour ne rien cacher du jeu : pancarte si elle est large, debout si elle est étroite, au
  // bout de la page s'il n'y en a pas
  const rangeBouton = () => {
    const marge = (racine.clientWidth - 950) / 2,
      style = bouton.style,
      enBas = marge < 36;
    bouton.className = enBas ? 'bas' : marge < 150 ? 'etroit' : '';
    style.position = enBas ? 'static' : 'fixed';
    style.left = enBas ? '' : marge < 150 ? '3px' : '8px';
    style.bottom = enBas ? '' : '10px';
    style.width = enBas ? '100%' : '';
  };
  // Le jeu change de page sans recharger : le bouton n'est montré qu'en ville, sur une case du désert et dans un
  // bâtiment. Revenu à la page du jeu pendant une exploration, on retrouve la 3D en sortant, ou par le bouton.
  const actualise = () => {
    if (quitte()) return;
    rangeBouton();
    poseColonne();
    explore.lache();
    const ville = /^\/jx\/town(\/|$)/.test(location.pathname) || DEHORS.test(lieuAffiche());
    if (!ouvert && pageDuJeu() && ((sorti && ville) || (reprise && (ville || explore.ICI())))) return ouvre();
    bouton.style.display = !ouvert && (ville || explore.ICI()) ? 'block' : 'none';
  };
  actualise();
  setInterval(actualise, 1000);
  if (reprise) {
    const vite = setInterval(() => {
      if (reprise) actualise();
      if (!reprise) clearInterval(vite);
    }, 60);
    setTimeout(() => clearInterval(vite), 8000);
  }
  addEventListener('resize', rangeBouton);
})();
