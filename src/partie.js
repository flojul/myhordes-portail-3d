// La vraie partie : remplit l'état que la démo invente avec ce que les pages du jeu affichent, quand le joueur les
// ouvre.
// Aucune demande ne part d'ici vers le jeu, pas même une lecture (outils/aucune-demande.mjs le vérifie). Ce qui n'a
// pas encore été affiché reste inconnu, et le portail le dit.
import * as M from './jeu.js';
import { J, T, O, CH, carte, cle, banque, citoyens, hache } from './jeu.js';
import D from './jeu.json';
import NOMS from './noms.json'; // chantiers et bâtiments : nom français -> anglais, allemand, espagnol, tels que dans les fichiers de traduction du jeu
import { G } from './images.js';
import { nommeVille } from './donnees.js';
import { DEHORS, lisDehors, villeAffichee } from './dehors.js';
const mode = document.querySelector('meta[name="partie"]')?.content;
export const REEL = { actif: mode === 'extension', extension: mode === 'extension', nom: '', durees: [] };

/* ---------- Extension : le portail vit dans un cadre au-dessus de la page du jeu et passe par son pont (extension/pont.js) ---------- */
const ORIGINE_JEU = REEL.extension ? location.ancestorOrigins?.[0] || new URL(document.referrer).origin : '',
  demandes = new Map();
let numero = 0;
if (REEL.extension)
  addEventListener('message', (e) => {
    if (e.source !== parent || e.origin !== ORIGINE_JEU || e.data?.portail3d !== 1) return;
    if (e.data.id) {
      demandes.get(e.data.id)?.(e.data);
      demandes.delete(e.data.id);
    } else if (e.data.quoi === 'change') change(e.data);
    else if (e.data.quoi === 'explore') REEL.image?.(e.data);
    else if (e.data.quoi === 'sexe') retientSexe(+e.data.visite, e.data.sexe);
    else REEL.recu?.(e.data);
  });
export const auPont = (message) =>
  new Promise((resous) => {
    const id = ++numero;
    demandes.set(id, resous);
    parent.postMessage({ portail3d: 1, id, ...message }, ORIGINE_JEU);
  });
export const signale = (message) => {
  if (REEL.extension) parent.postMessage({ portail3d: 1, ...message }, ORIGINE_JEU);
};
const image = (adresse) => (ORIGINE_JEU && adresse ? new URL(adresse, ORIGINE_JEU).href : adresse);
// Le registre affiché dans chaque lieu
const REGISTRES = {
  bank: 'banque',
  constructions: 'chantier',
  door: 'porte',
  workshop: 'atelier',
  well: 'puits',
  'house/dash': 'maison',
};
function carteAffichee(page) {
  const elements = [...page.querySelectorAll('hordes-map .zone')],
    placeDe = (z) => [parseInt(z.style.gridColumnStart, 10), parseInt(z.style.gridRowStart, 10)],
    ville = elements.find((z) => z.classList.contains('town'));
  if (!ville) throw new Error('carte illisible');
  const [villeX, villeY] = placeDe(ville),
    zones = [],
    geo = { x0: 0, x1: 0, y0: 0, y1: 0 };
  for (const element of elements) {
    const [colonne, rangee] = placeDe(element),
      x = colonne - villeX,
      y = villeY - rangee,
      classes = element.classList,
      ruine = classes.contains('ruin');
    geo.x0 = Math.min(geo.x0, x);
    geo.x1 = Math.max(geo.x1, x);
    geo.y0 = Math.min(geo.y0, y);
    geo.y1 = Math.max(geo.y1, y);
    if (classes.contains('unknown') && !ruine) continue;
    const zone = { x, y },
      nombreDans = (motif) => {
        const trouve = element.className.match(motif);
        return trouve ? +trouve[1] : undefined;
      };
    if (!classes.contains('unknown')) zone.t = !classes.contains('past');
    zone.d = nombreDans(/danger-(\d)/);
    const compteur = element.querySelector('.count');
    if (compteur) zone.z = nombre(texte(compteur));
    const etiquette = element.querySelector('.tag')?.className.match(/tag-(\d+)/);
    if (etiquette) zone.tg = +etiquette[1];
    if (ruine)
      zone.r = {
        n: texte(page.getElementById(element.getAttribute('aria-describedby'))?.querySelector('.cell.rw-12.bold')),
        b: classes.contains('buried'),
      };
    zones.push(zone);
  }
  return { geo, zones };
}
// Les marques de zone, avec les mots du jeu
const MARQUES_JEU = {
  1: 'Appel à l’aide',
  2: 'Ressources par terre (bois, métal…)',
  3: 'Objets divers par terre',
  4: 'Objet(s) important(s) !',
  6: 'Zone sécurisée temporairement',
  7: 'Zone à déblayer',
  8: 'Entre 5 et 8 zombies',
  9: '9 zombies ou plus !',
  10: 'Campement prévu',
  11: 'Ruine à explorer',
  12: 'Âme perdue',
  13: 'Zone déjà excavée',
};
// La carte telle que le jeu la donne. Une case déjà connue garde son objet : ses zombies et ses corps y sont attachés.
function poseCarte(vueCarte) {
  const bornes = vueCarte.geo,
    parPlace = new Map(vueCarte.zones.map((z) => [cle(z.x, z.y), z]));
  REEL.geo = bornes;
  const batiments = new Map(D.batiments.map((b) => [simplifie(b.n), b])),
    modeles = new Map(M.BATS.map((b) => [simplifie(b[2]), b[3]]));
  for (let y = bornes.y0; y <= bornes.y1; y++)
    for (let x = bornes.x0; x <= bornes.x1; x++) {
      const zone = parPlace.get(cle(x, y)),
        nomBatiment = zone?.r && (x || y) ? enFrancais(zone.r.n) : '',
        batiment =
          nomBatiment &&
          (batiments.get(simplifie(nomBatiment)) || {
            n: nomBatiment,
            i: '',
            de: 0,
            a: 0,
            x: zone.r.e ? 1 : 0,
            q: '',
            o: [],
          });
      const ancienne = carte.get(cle(x, y)),
        nouvelle = {
          x,
          y,
          z: zone?.z ?? [0, 2, 4, 8, 12][zone?.d] ?? 0,
          exact: zone?.z != null || (!x && !y),
          danger: zone?.d,
          etat: zone ? (zone.t ? 'vue' : 'passee') : 'inconnue',
          epuise: zone?.tg === 5,
          bat: batiment
            ? {
                ...batiment,
                m: modeles.get(simplifie(nomBatiment)) || 'r_maison',
                sable: zone.r.b ? 1 : 0,
                vide: false,
              }
            : null,
          marque: zone?.tg && zone.tg !== 5 ? MARQUES_JEU[zone.tg] || '' : '',
        };
      if (ancienne) Object.assign(ancienne, nouvelle);
      else carte.set(cle(x, y), { ...nouvelle, morts: 0, fouilles: 0, sol: [], camp: 0, chat: [], fouilleA: -99 });
    }
  if (!carte.has('0,0')) carte.set('0,0', { x: 0, y: 0, z: 0, etat: 'vue', sol: [], chat: [], marque: '', bat: null });
}
const CACHE = 'portail3d.vue',
  garde = (() => {
    try {
      localStorage.removeItem('portail3d.partie');
      return JSON.parse(localStorage.getItem(CACHE)) || {};
    } catch {
      return {};
    }
  })(),
  retiens = () => {
    try {
      localStorage.setItem(CACHE, JSON.stringify(garde));
    } catch {
      /* sans mémoire, la ville se remplit page après page */
    }
  };
const texte = (element) => (element?.textContent || '').replace(/\s+/g, ' ').trim(),
  nombre = (ecrit) => parseInt(String(ecrit).replace(/[^\d-]/g, ''), 10) || 0;
const simplifie = (mot) =>
  mot
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
// Le jeu parle la langue du joueur : on retrouve le nom français, celui de nos données
const parNom = (noms) =>
    new Map(Object.entries(noms).flatMap(([n, traductions]) => [n, ...traductions].map((x) => [simplifie(x), n]))),
  BATIMENTS = parNom(NOMS.batiments),
  CHANTIERS = parNom(NOMS.chantiers),
  enFrancais = (nom) => BATIMENTS.get(simplifie(nom)) || nom;

/* ---------- Correspondances : images affichées par le jeu -> nos clés ---------- */
const parIcone = new Map(Object.entries(O).map(([k, d]) => [d.i, k])),
  icone = (adresse) =>
    decodeURIComponent(adresse).match(
      /\/(?:item\/item_|building\/|ruin\/|icons\/|status\/|roles\/|professions\/|home\/)([^/]+?)(?:\.[0-9a-f]{8})?\.\w+$/,
    )?.[1] || '';
const cleObjet = (nomIcone, nom, adresse) => {
  let trouvee = parIcone.get(nomIcone);
  if (!trouvee) {
    trouvee = nomIcone + '_#00';
    O[trouvee] = { n: nom || nomIcone, i: nomIcone, c: 'Misc', l: 0, d: 0 };
    parIcone.set(nomIcone, trouvee);
  }
  if (adresse && !G['o_' + nomIcone]) G['o_' + nomIcone] = image(adresse);
  return trouvee.replace('_#00', '');
};
// Un inventaire tel qu'il est à l'écran ; nul tant que le jeu ne l'a pas dessiné
function inventaire(liste, contenu) {
  if (!liste || !liste.childElementCount || liste.querySelector('.loading')) return null;
  contenu.length = 0;
  for (const objet of liste.querySelectorAll('li.item:not(.pending)')) {
    const vignette = objet.querySelector('.item-icon img'),
      adresse = vignette?.getAttribute('src'),
      quantite = [...objet.children].find((x) => x.tagName === 'SPAN' && !x.classList.contains('item-icon'));
    if (adresse) M.ajoute(contenu, cleObjet(icone(adresse), vignette.alt, adresse), nombre(texte(quantite)) || 1);
  }
  return liste.querySelectorAll('li.item:not(.pending), li.free').length;
}

/* ---------- Ce que chaque page affiche ---------- */
function entete(page) {
  if (!page.querySelector('ul.status')) return;
  const points = page.querySelector('ul.ap b[data-value]');
  if (points) {
    J.pa = +points.dataset.value;
    J.paMax = nombre(texte(points.parentNode.querySelector('em'))) || 6;
  }
  J.sacMax = inventaire(page.querySelector('#header-rucksack-items'), J.sac) || J.sacMax;
  const images = [...page.querySelectorAll('ul.status li.status > img:not(.alt-hunger-bar)')],
    etats = images.map((i) => icone(i.getAttribute('src')));
  const bulleDe = (element) => {
    const bulle =
      element?.querySelector('.tooltip') ||
      (element?.getAttribute('aria-describedby') && page.getElementById(element.getAttribute('aria-describedby')));
    if (!bulle || !texte(bulle)) return '';
    const copie = bulle.cloneNode(true);
    copie.querySelectorAll('.alt-hunger-bar').forEach((q) => q.remove());
    return copie.innerHTML;
  };
  // Goule : sa propre faim, comme dans le bandeau du jeu. Affichée à l'écran, jamais gardée ni envoyée.
  const goule = page.querySelector('ul.status li.status-ghoul'),
    jaugeGoule = goule?.querySelector('.ghoul-hunger-bar'),
    alerteGoule = goule?.querySelector('.ghoul-message'),
    nom = goule && [...goule.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim());
  J.faim = jaugeGoule
    ? {
        v: Math.min(100, nombre(jaugeGoule.getAttribute('style')) || 0),
        mort: texte(alerteGoule),
        nom: nom?.textContent.trim() || 'Voracité :',
        aide: bulleDe(goule),
        alerte: alerteGoule && image(alerteGoule.querySelector('img').getAttribute('src')),
      }
    : null;
  J.etats = images.map((i) => [
    image(i.getAttribute('src')),
    i.alt,
    bulleDe(i.closest('li')),
    icone(i.getAttribute('src')),
  ]);
  J.bullePA = bulleDe(points?.closest('.link'));
  J.points = ['bp', 'pm', 'sp'].flatMap((genre) => {
    const bloc = page.querySelector(`.ulcont ul.${genre}`),
      valeur = bloc?.querySelector('b[data-value]');
    return valeur
      ? [[genre, +valeur.dataset.value, nombre(texte(bloc.querySelector('em'))), bulleDe(bloc.parentNode)]]
      : [];
  });
  J.terreur = etats.includes('status_terror');
  J.ivre = etats.includes('status_drunk') || etats.includes('status_hungover');
  J.bu = etats.includes('status_hasdrunk');
  J.mange = etats.includes('status_haseaten');
  J.blesse = +(etats.find((x) => /^status_wound\d/.test(x))?.slice(12, 13) || 0);
}
const LECTEURS = {
  ville(page) {
    if (!page.querySelector('ul.overview-list, .dashboard')) return false;
    const enTete = page.querySelector('.town-header');
    if (enTete) {
      nommeVille((REEL.nom = texte(enTete.querySelector('b'))));
      J.jour = nombre(texte(enTete.querySelector(':scope > span'))) || J.jour;
    }
    const resume = [...(page.querySelector('ul.overview-list')?.children || [])].map((x) => x.querySelector('strong'));
    if (resume[1]) {
      T.porte = resume[1].classList.contains('warning') ? 1 : 0;
      if (resume[2]) T.eau = nombre(texte(resume[2]));
    } // seulement en mode expert
    T.defense = nombre(texte(page.querySelector('.dashboard .row > .cell span.counter')));
    const fourchette = texte(page.querySelector('.attack-estimation span.counter')).match(/(\d[\d\s]*)\D+?(\d[\d\s]*)/);
    T.attaque = fourchette ? [nombre(fourchette[1]), nombre(fourchette[2])] : [0, 0];
    T.estimations = fourchette ? 1 : 0;
    // La liste des tâches telle que le jeu la donne : texte, fait ou non, lieu
    J.taches = [...page.querySelectorAll('ul.overview-checklist > li')].map((x) => [
      texte(x),
      x.classList.contains('checked'),
      (x.getAttribute('x-ajax-href') || '').split('/jx/town/')[1] || '',
    ]);
    const tacheFaite = (lieu) => J.taches.find((x) => x[2] === lieu)?.[1];
    J.estime = !!tacheFaite('watchtower');
    J.pris = tacheFaite('well') ? 1 : 0;
  },
  puits(page) {
    const puits = page.querySelector('.well');
    if (!puits) return false;
    T.eau = puits.querySelector('.water') ? nombre(texte(puits.querySelector('.overlay'))) : 0;
    const bouton = page.querySelector('button[data-fetch-method="get"]');
    J.puits = { peut: !!bouton && !bouton.disabled };
  },
  // Tour de guet : ce que dit la page du jeu, jamais un calcul du portail
  tour(page) {
    const bloc = page.querySelector('.block.watchtower');
    if (!bloc) return false;
    const prevision = (cadre, nuit) => {
      const estimation = cadre?.querySelector(`[x-contain-prediction="${nuit}"]`),
        fourchette = texte(estimation).match(/(\d[\d\s]*)\D+?(\d[\d\s]*)/),
        qualite = cadre?.querySelector('.watchtower-prediction-text'),
        bouton = cadre?.querySelector(`[x-predict-attack="${nuit}"]`);
      return {
        ab: fourchette && [nombre(fourchette[1]), nombre(fourchette[2])],
        q: qualite ? nombre(texte(qualite)) : null,
        bouton: !!bouton,
        peut: !!bouton && !bouton.disabled,
        mots: [...(cadre?.querySelectorAll('.row > .cell') || [])]
          .filter((c) => !c.querySelector('button, [x-contain-prediction], .watchtower-prediction'))
          .map(texte)
          .filter(Boolean),
      };
    };
    T.tour = [prevision(bloc, 0), prevision(bloc.nextElementSibling, 1)];
    J.estime = !T.tour[0].peut;
    if (T.tour[0].ab) {
      T.attaque = T.tour[0].ab;
      T.estimations = 1;
    }
  },
  maison(page) {
    const jour = page.querySelector('[data-day]');
    if (jour) J.jour = +jour.dataset.day;
    const compteurs = [...page.querySelectorAll('.dashboard .counter')].map((x) => nombre(texte(x)));
    J.chezMoi = compteurs.length > 1 ? compteurs : null;
    const places = inventaire(page.querySelector('[data-inventory-b-type="chest"]'), J.coffre);
    if (places == null) return false;
    J.coffreMax = places || J.coffreMax;
  },
  citoyens(page) {
    const vus = [];
    for (const ligne of page.querySelectorAll('.citizens-list > .row-flex')) {
      const fiche = ligne.querySelector('[x-citizen-id]');
      if (!fiche) continue;
      const icones = [...fiche.querySelectorAll(':scope > div:first-child img')].map((i) => i.getAttribute('src')),
        metier = icones.find((s) => s.includes('/professions/')),
        mort = !!ligne.querySelector('.citizen-dead'),
        role = icones.filter((s) => s.includes('/roles/')).map(icone)[0] || '',
        endroit = [...(ligne.querySelector('.location')?.childNodes || [])]
          .filter((n) => n.nodeType === 3)
          .map((n) => n.textContent)
          .join(' '),
        coordonnees = endroit.match(/\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/);
      const citoyen = {
        visite:
          +(
            ligne.querySelector('[x-ajax-href*="/town/visit/"]')?.getAttribute('x-ajax-href') ||
            ligne.querySelector('[x-visit-path]')?.getAttribute('x-visit-path') ||
            ''
          ).split('/town/visit/')[1] || 0,
        id: +fiche.getAttribute('x-citizen-id'),
        pseudo: texte(fiche.querySelector('.username')),
        moi: ligne.classList.contains('me'),
        vivant: !mort,
        enligne: !!ligne.querySelector('.citizen-online'),
        metier: icone(metier || '') in M.nomMetier ? icone(metier) : 'basic',
        role: /shaman/.test(role) ? 'shaman' : /guide/.test(role) ? 'guide' : /cata/.test(role) ? 'cata' : '',
        banni: icones.some((s) => /banished/.test(s)),
        ailleurs: !mort && /^\s*(ja|yes|oui|s[ií])\s*$/i.test(endroit),
        corps: mort && icones.some((s) => /small_warning/.test(s)),
        recycle: icones.some((s) => /home_recycled/.test(s)) ? 15 : 0,
        annonce: texte(fiche.querySelector('.cite')),
        dehors: coordonnees
          ? [+coordonnees[1], +coordonnees[2]]
          : /portes|at gates|am stadttor|en el portal/i.test(endroit)
            ? [0, 0]
            : null,
        coffre: [],
      };
      const imageMaison = [...ligne.querySelectorAll('img')]
        .map((i) => i.getAttribute('src'))
        .find((s) => s.includes('/home/home_lv'));
      if (imageMaison) citoyen.niveau = +imageMaison.match(/home_lv(\d)/)[1];
      for (const objet of fiche.querySelector('.tooltip ul.inventory')?.querySelectorAll('li.item img') ||
        ligne.querySelectorAll('ul.inventory li.item img'))
        M.ajoute(citoyen.coffre, cleObjet(icone(objet.getAttribute('src')), objet.alt, objet.getAttribute('src')));
      vus.push(citoyen);
    }
    if (!vus.length) return false;
    installe(vus);
  },
  // Les chantiers finis : la liste que le jeu montre à côté de chaque page de la ville. Un chantier fini qui n'y
  // est plus a été détruit
  finis(page) {
    const liste = page.querySelector('hordes-building-list .town-buildings ul');
    if (!liste) return false;
    const vus = [...liste.children]
        .map((e) => [
          chantierDe(texte(e.querySelector('.data > span')), e.querySelector('img.symbol')),
          nombre([...e.querySelectorAll('.data em')].map(texte).find((t) => !/^\+/.test(t)) || ''),
        ])
        .filter(([k]) => k),
      finis = new Set(vus.map(([k]) => k));
    if (liste.childElementCount && !vus.length) return false;
    for (const chantier of CH)
      if (!finis.has(chantier) && chantier.connu && chantier.fait >= chantier.pa) {
        chantier.fait = 0;
        chantier.niv = 0;
      }
    for (const [chantier, niveau] of vus) {
      chantier.connu = true;
      chantier.fait = chantier.pa;
      chantier.niv = niveau;
    }
  },
  // La page des chantiers : ce qui est proposé, l'avancement et le chantier recommandé. Dans un onglet, seuls ses
  // chantiers sont affichés : les autres gardent leur dernière vue
  chantiers(page) {
    const lignes = [...page.querySelectorAll('hordes-building-page .building')];
    if (!lignes.length) return false;
    const tout = page.querySelector('.buildings-tabs > li')?.classList.contains('selected');
    if (tout)
      CH.forEach((chantier) => {
        if (chantier.fait < chantier.pa) chantier.fait = 0;
        chantier.connu = false;
      });
    CH.forEach((chantier) => {
      chantier.reco = 0;
    });
    for (const ligne of lignes) {
      const chantier = chantierDe(
        texte([...(ligne.querySelector('span.building_name')?.childNodes || [])].find((n) => n.nodeType === 3)),
        ligne.querySelector('img.building_icon'),
      );
      if (!chantier) continue;
      chantier.connu = true;
      chantier.reco = ligne.classList.contains('voted') ? 1 : 0;
      if (ligne.classList.contains('complete')) {
        chantier.fait = chantier.pa;
        continue;
      }
      const reste = nombre(texte(ligne.querySelector('.build-req .ap'))),
        part = (parseFloat(ligne.querySelector('.ap-bar .bar')?.style.width) || 0) / 100;
      if (reste > 0 && part < 1) chantier.pa = Math.max(1, Math.round(reste / (1 - part)));
      chantier.fait = Math.max(0, Math.min(chantier.pa - 1, chantier.pa - reste));
    }
  },
  banque(page) {
    if (inventaire(page.querySelector('[data-inventory-b-type="bank"]'), banque) == null) return false;
  },
  porte(page) {
    if (!page.querySelector('[class*="town-banner-door"]')) return false;
    T.porte = page.querySelector('.town-banner-door-open') ? 1 : 0;
  },
  carte(page) {
    if (!page.querySelector('hordes-map .zone.town')) return false;
    const vueCarte = carteAffichee(page);
    poseCarte(vueCarte);
    garde.carte = { id: ville?.id, t: Date.now(), ...vueCarte };
  },
  registre(page, lieu) {
    const genre = REGISTRES[lieu];
    if (!genre || !page.querySelector('hordes-log .log-entry')) return false;
    const lignes = [...page.querySelectorAll('hordes-log .log-entry')].map((e) => ({
        h: texte(e.querySelector('.log-part-time')),
        g: genre,
        t: e.querySelector('.log-part-entry-hidden') ? 'Entrée raturée.' : texte(e.querySelector('.container')),
      })),
      toutes = [...M.REG.filter((e) => e.g !== genre), ...lignes.reverse()].sort((a, b) => a.h.localeCompare(b.h));
    M.REG.splice(0, M.REG.length, ...toutes);
  },
};
const CHANTIER_PAR_NOM = new Map(CH.map((k) => [k.n, k])),
  CHANTIER_PAR_ICONE = new Map(CH.map((k) => [k.i, k])),
  chantierDe = (nom, vignette) =>
    CHANTIER_PAR_NOM.get(CHANTIERS.get(simplifie(nom || vignette?.alt || ''))) ||
    CHANTIER_PAR_ICONE.get(icone(vignette?.getAttribute('src') || ''));
let derniersCitoyens = [];
function installe(vus) {
  // garde place, visage et animation de chacun ; ne change que ce que le jeu dit
  derniersCitoyens = vus;
  for (const citoyen of citoyens) {
    const vu = vus.find((x) => x.id === citoyen.jeu);
    if (!vu) continue;
    const { id: _, moi: __, pseudo, ...reste } = vu;
    Object.assign(citoyen, reste, { cause: '', deco: 0 });
  }
}
// Homme ou femme : réglé par chacun dans son compte. Inconnu, il reste tiré du pseudo (toujours le même pour un
// même joueur).
const sexes = (garde.sexes ||= {}),
  sexeDe = (citoyen) =>
    (citoyen.moi ? garde.sexeMoi?.s : sexes[citoyen.visite || citoyen.id]) || (hache(citoyen.pseudo) & 1 ? 'f' : 'm');
function retientSexe(id, sexe) {
  if (!id || !/^[mf]$/.test(sexe) || sexes[id] === sexe) return;
  if (garde.sexesDe !== ville?.id) {
    for (const k in sexes) delete sexes[k]; /* une ville à la fois */
    garde.sexesDe = ville?.id;
  }
  sexes[id] = sexe;
  retiens();
  const citoyen = citoyens.find((q) => (q.visite || q.jeu) === id);
  if (citoyen && citoyen.sexe !== sexe) REEL.change(citoyen, sexe);
}
// Le vôtre : votre choix dans « Affichage », gardé dans ce navigateur
export const monSexe = (choix) => {
  if (choix === 'm' || choix === 'f') {
    garde.sexeMoi = { s: choix };
    retiens();
    const vous = citoyens.find((q) => q.nom === 'Vous');
    if (vous && vous.sexe !== choix) REEL.change(vous, choix);
  }
  return garde.sexeMoi?.s || citoyens.find((q) => q.nom === 'Vous')?.sexe || 'm';
};
export function peupleReel(slots) {
  derniersCitoyens
    .sort((a, b) => b.moi - a.moi || a.id - b.id)
    .slice(0, slots.length)
    .forEach((citoyen, i) => {
      const { id, moi, pseudo, ...reste } = citoyen;
      citoyens.push({
        ...slots[(i * 11 + 3) % slots.length],
        id: i,
        jeu: id,
        nom: moi ? 'Vous' : pseudo,
        pseudo,
        sexe: sexeDe(citoyen),
        niveau: 1,
        veille: false,
        ruine: citoyen.vivant ? '' : 'b',
        cause: '',
        plaintes: 0,
        blesse: false,
        deco: 0,
        ...reste,
      });
    });
}

/* ---------- Au départ : la dernière vue gardée, puis la page que le joueur a déjà sous les yeux ---------- */
export async function charge() {
  try {
    await chargeTout();
  } catch (erreur) {
    console.info(erreur);
    throw new Error('La page du jeu n’a pas pu être lue. Rechargez-la, puis rouvrez la 3D.');
  }
}
async function chargeTout() {
  M.FORUM.length = 0;
  M.MP.length = 0;
  M.EXPE.length = 0;
  M.GAZ.length = 0;
  M.REG.length = 0;
  for (const k in M.HIST) delete M.HIST[k];
  Object.assign(J, {
    annonce: '',
    mot: '',
    motDe: '',
    roles: {},
    plaintes: 0,
    am: Object.fromEntries(Object.keys(J.am).map((k) => [k, 0])),
  });
  Object.assign(T, {
    eau: null,
    porte: null,
    defense: null,
    attaque: [0, 0],
    estimations: 0,
    temp: 0,
    decharge: 0,
    ame: 0,
  });
  J.sac.length = J.coffre.length = 0;
  const maintenant = new Date();
  J.heure = maintenant.getHours() + maintenant.getMinutes() / 60;
  const reponse = await auPont({ quoi: 'ici' }),
    page = new DOMParser().parseFromString(reponse.corps || '', 'text/html');
  REEL.ouvertDedans = EXPLORE.test(reponse.chemin || '');
  noteVille(page);
  if (DEHORS.test(reponse.chemin || '') || REEL.ouvertDedans) return chargeDehors(page);
  poseMemoire(true);
  const lieu = (reponse.chemin || '').replace(/^town\//, '');
  lis(page, lieu);
  REEL.sansVille = derniersCitoyens.length < 2;
}
/* ---------- Dehors : la case, telle que la page du jeu l'affiche ---------- */
// Dehors, le jeu ne donne plus la ville. On garde donc, dans ce navigateur seulement, la dernière vue : maisons,
// chantiers, banque.
const SANS_ETAT = { campe: false, creuse: false, attend: false, mene: false, terreur: false, ivre: false, blesse: 0 },
  videChantiers = () => {
    CH.forEach((chantier) => {
      chantier.fait = 0;
      chantier.connu = false;
      chantier.niv = 0;
      chantier.reco = 0;
      chantier.votes = 0;
    });
  };
let ville = null;
export const numeroVille = () => ville?.id || 0;
const noteVille = (page) => {
  ville = villeAffichee(page) || ville;
  langue = page.body.className.match(/\blang-(?:base-)?(de|en|es|fr)\b/)?.[1] || langue;
  return ville;
};
const retiensVille = () => {
  if (!ville) return;
  garde.ville = {
    id: ville.id,
    nom: REEL.nom,
    jour: J.jour,
    t: Date.now(),
    gens: derniersCitoyens.map(({ coffre, ...c }) => c),
    chantiers: CH.filter((k) => k.connu).map((k) => [k.n, k.pa, k.fait, k.niv, k.reco]),
    banque: connus.has('banque') ? [...banque] : null,
    coffre: connus.has('maison') ? [...J.coffre] : null,
    T: { defense: T.defense, porte: T.porte, eau: T.eau, attaque: T.estimations ? T.attaque : null },
  };
  retiens();
};
// La ville telle qu'on l'a vue la dernière fois. Dehors, le jeu ne montre pas ses réserves : le portail non plus
function poseMemoire(enVille) {
  const memoire = garde.ville?.id === ville?.id ? garde.ville : null,
    objets = (liste) => (liste || []).filter(([k]) => O[k] || O[k + '_#00']);
  carte.clear();
  carte.set('0,0', { x: 0, y: 0, z: 0, etat: 'vue', sol: [], chat: [], marque: '', bat: null });
  if (garde.carte?.id && garde.carte.id === ville?.id) {
    poseCarte(garde.carte);
    REEL.carteVue = garde.carte.t;
  }
  nommeVille((REEL.nom = ville?.nom || memoire?.nom || ''));
  J.jour = ville?.jour || memoire?.jour || J.jour;
  videChantiers();
  for (const [nom, pa, fait, niveau, reco] of memoire?.chantiers || []) {
    const chantier = CHANTIER_PAR_NOM.get(nom);
    if (chantier) Object.assign(chantier, { connu: true, pa, fait, niv: niveau, reco });
  }
  derniersCitoyens = memoire?.gens?.length
    ? memoire.gens.map((c) => ({ ...c, coffre: [] }))
    : [
        {
          id: 0,
          moi: true,
          pseudo: '',
          vivant: true,
          enligne: true,
          metier: 'basic',
          role: '',
          dehors: null,
          coffre: [],
        },
      ];
  REEL.sansVille = derniersCitoyens.length < 2;
  if (memoire)
    for (const valeur of ['defense', 'porte', 'eau'])
      T[valeur] =
        (enVille || valeur === 'porte') && (valeur === 'eau' || memoire.jour === J.jour)
          ? (memoire.T[valeur] ?? null)
          : null;
  if (enVille && memoire?.jour === J.jour && memoire.T.attaque) {
    T.attaque = memoire.T.attaque; /* l'estimation du jour, déjà vue */
    T.estimations = 1;
  }
  reserves(enVille ? memoire : null, objets);
  return memoire;
}
const reserves = (memoire, connusSeulement = (L) => L || []) => {
  banque.splice(0, banque.length, ...connusSeulement(memoire?.banque));
  J.coffre.splice(0, J.coffre.length, ...connusSeulement(memoire?.coffre));
  for (const [lieu, contenu] of [
    ['banque', memoire?.banque],
    ['maison', memoire?.coffre],
  ])
    if (contenu) connus.add(lieu);
    else connus.delete(lieu);
};
function chargeDehors(page) {
  poseMemoire(false);
  if (derniersCitoyens.length < 2) {
    const vue = lisDehors(page, icone);
    vue?.gens.forEach((voisin, i) =>
      derniersCitoyens.push({
        id: i + 1,
        pseudo: voisin.pseudo,
        moi: false,
        vivant: true,
        enligne: voisin.enligne,
        metier: voisin.metier in M.nomMetier ? voisin.metier : 'basic',
        role: '',
        dehors: [vue.x, vue.y],
        coffre: [],
      }),
    );
  }
  REEL.enDehors = page;
}
const objetsVus = (vus) => {
  const liste = [];
  for (const objet of vus) M.ajoute(liste, cleObjet(objet.i, objet.n, objet.u), objet.q);
  return liste;
};
let signeDehors = '';
const EXPLORE = /^beyond\/explore(\/|$)/;
function suisDehors(page) {
  const vue = lisDehors(page, icone);
  if (!vue) return;
  noteVille(page);
  entete(page);
  signe = signeDe(page);
  const nouveauSigne = JSON.stringify([
    vue,
    J.pa,
    [...page.querySelectorAll('hordes-map .zone')]
      .map((z) => z.className + texte(z.querySelector('.count')))
      .join()
      .replace(/\s+/g, ' '),
  ]);
  if (nouveauSigne === signeDehors && J.lieu === 'dehors')
    return REEL.recu?.({ quoi: 'lieu', chemin: 'beyond/desert' });
  signeDehors = nouveauSigne;
  const avant = { lieu: J.lieu, x: J.x, y: J.y, cache: J.cache, pa: J.pa },
    cleCase = cle(vue.x, vue.y),
    memeCase = avant.lieu === 'dehors' && avant.x === vue.x && avant.y === vue.y,
    caseAvant = carte.get(cleCase),
    etatAvant = caseAvant && { z: caseAvant.z, morts: caseAvant.morts, palier: caseAvant.palier, pa: caseAvant.pa },
    dessin = (uneCase) =>
      uneCase.etat +
      (uneCase.bat ? uneCase.bat.m + uneCase.bat.sable : '') +
      (uneCase.x === vue.x && uneCase.y === vue.y ? '' : uneCase.z),
    dessinsAvant = new Map([...carte.values()].map((uneCase) => [uneCase, dessin(uneCase)]));
  {
    const vueCarte = carteAffichee(page);
    poseCarte(vueCarte);
    garde.carte = { id: ville?.id, t: (REEL.carteVue = Date.now()), ...vueCarte };
    retiens();
  }
  const laCase = carte.get(cleCase);
  if (!laCase) return;
  Object.assign(laCase, {
    z: vue.z,
    exact: true,
    etat: 'vue',
    morts: vue.tues,
    epuise: vue.epuise || laCase.epuise,
    bloque: vue.bloque,
    creuse: vue.creuse,
    palier: vue.palier ?? laCase.palier ?? null,
    danger: undefined,
    pa: J.pa,
  });
  if (vue.ruine && !vue.porte) {
    const batiment = laCase.bat || {
      n: enFrancais(vue.ruine.nom) || 'Bâtiment',
      i: '',
      de: 0,
      a: 0,
      q: '',
      o: [],
      m: 'r_maison',
    };
    laCase.bat = { ...batiment, sable: vue.ruine.sable, vide: false };
  }
  // Le jeu ne dit pas si un abri a été aménagé : on le devine quand les chances montent après avoir dépensé des PA
  // sur place
  if (
    memeCase &&
    etatAvant?.palier != null &&
    laCase.palier > etatAvant.palier &&
    etatAvant.z === laCase.z &&
    J.pa < etatAvant.pa
  )
    laCase.camp++;
  if (vue.sol) laCase.sol.splice(0, laCase.sol.length, ...objetsVus(vue.sol));
  if (vue.sac) {
    J.sac.splice(0, J.sac.length, ...objetsVus(vue.sac.L));
    J.sacMax = vue.sac.L.length + vue.sac.libres;
  }
  const presents = new Map(vue.gens.map((g) => [g.pseudo, g]));
  M.suite.length = 0;
  for (const citoyen of citoyens) {
    if (citoyen === M.moi()) continue;
    const present = presents.get(citoyen.pseudo);
    if (present) {
      Object.assign(citoyen, {
        dehors: [vue.x, vue.y],
        enligne: present.enligne,
        campe: present.campe,
        creuse: present.creuse,
        attend: present.attend,
        mene: present.mene,
        terreur: present.terreur,
        ivre: present.ivre,
        blesse: present.blesse,
      });
      if (present.suit) M.suite.push(citoyen);
      if (present.campe && !laCase.camp) laCase.camp = 1;
    } else if (citoyen.dehors) citoyen.dehors = null; /* dehors, le jeu ne montre que ceux de la case */
    if (!present) Object.assign(citoyen, SANS_ETAT);
  }
  Object.assign(J, {
    lieu: 'dehors',
    x: vue.x,
    y: vue.y,
    cache: vue.cache,
    escorte: vue.escorte && !vue.mene,
    fuite: false,
  });
  M.moi().dehors = [vue.x, vue.y];
  REEL.recu?.({ quoi: 'lieu', chemin: 'beyond/desert' });
  const carteChangee = [...carte.values()].some((q) => dessinsAvant.get(q) !== dessin(q));
  REEL.dehors?.({
    sort: avant.lieu === 'ville' && vue.porte,
    pose: avant.lieu !== 'dehors' && !vue.porte,
    bouge: avant.lieu === 'dehors' && !memeCase,
    tue: memeCase && etatAvant ? Math.max(0, Math.min(vue.tues - etatAvant.morts, etatAvant.z - vue.z)) : 0,
    zombies: !memeCase || etatAvant?.z !== vue.z || etatAvant?.morts !== vue.tues,
    carte: carteChangee,
  });
}
// Des corps pour chaque zombie tué aujourd'hui sur la case : le jeu en affiche le nombre, pas la place
export function corpsVus(laCase) {
  const corps = (laCase.corps ||= []);
  while (corps.length > laCase.morts) corps.pop();
  for (let i = 0; corps.length < laCase.morts; i++) if (!corps.some((e) => e.i === i)) corps.push({ i });
}
// La 3D se recharge d'elle-même une fois, quand les premiers citoyens sont vus : la page que le joueur avait
// ouverte est reposée, sans être redemandée au jeu
const REPRISE = 'portail3d.reprise',
  MENU_OUVERT = 'portail3d.reprise.menu';
let enAttente = null,
  menuOffert = false;
// Une seule fois, à la première vue de la ville (aussi quand la 3D a été ouverte dehors) ; ensuite, le joueur décide
function offreMenu() {
  if (menuOffert) return;
  menuOffert = true;
  if (innerWidth > 1019 && !document.body.classList.contains('menu')) REEL.recu?.({ quoi: 'menu' });
}
REEL.debut = () => {
  const aRouvrir = sessionStorage.getItem(REPRISE);
  sessionStorage.removeItem(REPRISE);
  // Le menu du jeu est ouvert d'office s'il ne couvre pas la page ; après un rechargement, il reste comme il était
  const menu = sessionStorage.getItem(MENU_OUVERT);
  if (menu === '1') REEL.recu?.({ quoi: 'menu' });
  if (menu) menuOffert = true;
  else if (J.lieu === 'ville' && !REEL.enDehors) offreMenu();
  sessionStorage.removeItem(MENU_OUVERT);
  if (aRouvrir && J.lieu === 'ville' && !REEL.enDehors) {
    REEL.reprend = true;
    REEL.rouvre?.(aRouvrir);
    REEL.reprend = false;
  }
  if (REEL.enDehors) {
    const page = REEL.enDehors;
    REEL.enDehors = null;
    if (REEL.ouvertDedans) {
      entete(page);
      signe = signeDe(page);
      REEL.explore();
    } else suisDehors(page);
  }
  if (enAttente) {
    const message = enAttente;
    enAttente = null;
    change(message);
  }
  if (REEL.sansVille && J.lieu === 'ville') setTimeout(() => REEL.incomplet?.(), 2500);
};
function retourVille(page) {
  if (REEL.sansVille) return location.reload();
  signeDehors = '';
  noteVille(page);
  J.lieu = 'ville';
  J.x = J.y = 0;
  J.cache = J.escorte = false;
  M.suite.length = 0;
  for (const citoyen of citoyens)
    Object.assign(citoyen, SANS_ETAT, { dehors: derniersCitoyens.find((c) => c.id === citoyen.jeu)?.dehors ?? null });
  M.moi().dehors = null;
  if (garde.ville?.id === ville?.id) {
    T.defense ??= garde.ville.T.defense ?? null;
    T.eau ??= garde.ville.T.eau ?? null;
    reserves(garde.ville);
  }
  REEL.rentre?.();
}
// Ce que chaque page de la ville affiche. La liste des chantiers finis, elle, est à côté de toutes
const PAGE = {
    dashboard: ['ville'],
    bank: ['banque'],
    citizens: ['citoyens'],
    constructions: ['chantiers'],
    door: ['porte', 'carte'],
    nightwatch: ['porte'],
    planner: ['porte'],
    routes: ['porte'],
    watchtower: ['tour'],
    'house/dash': ['maison'],
    well: ['puits'],
  },
  connus = new Set();
export const jamaisLu = (k) => REEL.actif && !connus.has(k);
function lis(page, lieu) {
  entete(page);
  for (const sujet of ['finis', ...(PAGE[lieu] || []), 'registre'])
    try {
      if (LECTEURS[sujet](page, lieu) !== false) {
        connus.add(sujet);
        if (sujet === 'carte') REEL.carteVue = Date.now();
      }
    } catch (erreur) {
      console.info(sujet, ':', erreur.message);
    }
  retiensVille();
}
// La page du jeu a changé (lieu ouvert, action du joueur) : la ville 3D suit ce qu'elle affiche, sans rien demander
let signe = '';
const signeDe = (page) =>
  [...page.querySelectorAll('ul.ap, #header-rucksack-items img')].map((e) => e.getAttribute('src') || texte(e)).join();
// Le tableau de la place : les titres des sujets de la ville, vus la dernière fois que le joueur a ouvert le forum
// (extension/pont.js). Gardés dans ce navigateur, pour cette ville seulement.
// Avant cela, les quatre sujets que le jeu épingle dans toute ville neuve (GameFactory::createTown), dans la langue
// du joueur
const EPINGLES = {
  fr: ['Banque', 'Évolutions du jour', 'Atelier', 'Chantiers'],
  en: ['The Bank', 'Town Upgrades', 'Workshop', 'Construction Sites'],
  de: ['Bank', 'Verbesserung des Tages', 'Werkstatt', 'Konstruktionen'],
  es: ['El Almacén', 'Mejora del día', 'Taller', 'Construcciones'],
};
let langue = 'fr';
export const affichesForum = () =>
  garde.forum && garde.forum.id === ville?.id ? garde.forum.L : EPINGLES[langue].map((t) => ({ t, ep: true }));
function retiensAffiches(titres) {
  if (!ville || !Array.isArray(titres) || !titres.length) return;
  const nouveaux = titres.slice(0, 12).map((s) => ({ t: String(s.t).slice(0, 90), ep: !!s.ep }));
  if (garde.forum?.id === ville.id && JSON.stringify(garde.forum.L) === JSON.stringify(nouveaux)) return;
  garde.forum = { id: ville.id, L: nouveaux };
  retiens();
  if (REEL.pret) REEL.affiche?.();
}
async function change({ chemin, neuf, corps, affiches }) {
  if (!REEL.pret && (DEHORS.test(chemin) || EXPLORE.test(chemin))) {
    enAttente = { chemin, neuf, corps };
    return;
  }
  const page = new DOMParser().parseFromString(corps, 'text/html');
  if (affiches) {
    noteVille(page);
    retiensAffiches(affiches);
  }
  if (EXPLORE.test(chemin)) {
    entete(page);
    signe = signeDe(page);
    return REEL.explore?.();
  }
  /* dans un bâtiment : ruine-reelle.js, sans aucune lecture */ const revient = !!REEL.sortRuine;
  if (revient) await REEL.sortRuine();
  if (DEHORS.test(chemin)) {
    suisDehors(page);
    return revient && REEL.recu?.({ quoi: 'revient' });
  }
  if (REEL.pret && J.lieu !== 'ville' && /^town\//.test(chemin)) {
    retourVille(page);
    offreMenu();
  }
  if (!REEL.pret) {
    enAttente = { chemin, neuf, corps };
    return;
  }
  if (!/^town\//.test(chemin)) {
    entete(page);
    signe = signeDe(page);
    REEL.recu?.({ quoi: 'lieu', chemin, neuf });
    return REEL.apres?.();
  }
  const lieu = chemin.replace(/^town\//, ''),
    sans = REEL.sansVille,
    avant = photo();
  lis(page, lieu);
  signe = signeDe(page);
  if (sans && lieu === 'citizens' && derniersCitoyens.length > 1) {
    sessionStorage.setItem(REPRISE, 'citoyens');
    sessionStorage.setItem(MENU_OUVERT, document.body.classList.contains('menu') ? '1' : '0');
    return location.reload();
  } /* premiers citoyens vus : la ville se redessine avec leurs maisons */
  REEL.recu?.({ quoi: 'lieu', chemin });
  if (neuf || photo() !== avant) REEL.apres?.();
}

/* ---------- Lecture seule : tout geste qui changerait l'état affiché est défait et le dit ---------- */
const photo = () =>
  JSON.stringify([
    { ...J, heure: 0 },
    T,
    banque,
    CH.map((k) => [k.fait, k.niv, k.votes, k.reco]),
    M.FORUM.map((s) => s.m.length),
    M.MP.length,
    M.EXPE.length,
    citoyens.map((c) => [c.vivant, c.niveau, c.plaintes, c.banni, c.veille, c.coffre]),
    M.REG.length,
  ]);
export const protege = (geste, refus) =>
  !REEL.actif
    ? geste
    : (...a) => {
        const avant = photo(),
          listes = [M.REG, M.MP, M.EXPE, M.FORUM, ...M.FORUM.map((s) => s.m)].map((l) => [l, [...l]]),
          messagesAvant = new Set(document.querySelectorAll('#notifications > *')),
          resultat = geste(...a);
        if (photo() === avant) return resultat;
        const [j, t, b, c, , , , z] = JSON.parse(avant),
          faux = CH.map((k) => k.fait);
        Object.assign(J, j, { heure: J.heure });
        Object.assign(T, t);
        for (const [l, x] of listes) l.splice(0, l.length, ...x);
        banque.splice(0, banque.length, ...b);
        CH.forEach((k, i) => {
          [k.fait, k.niv, k.votes, k.reco] = c[i];
        });
        citoyens.forEach((q, i) => {
          [q.vivant, q.niveau, q.plaintes, q.banni, q.veille, q.coffre] = z[i];
        });
        document.querySelectorAll('#notifications > *').forEach((x) => messagesAvant.has(x) || x.remove());
        REEL.refuse(
          CH.flatMap((k, i) => (k.fait !== faux[i] ? [[k, faux[i]]] : [])),
          refus,
        );
        return resultat;
      };
