// Dehors, dans une vraie partie : ce que la page du jeu affiche de la case où l'on se trouve.
// Rien n'est demandé au jeu ni calculé : on relève ce qui est à l'écran, et la ville 3D le montre.
const texte = (element) => (element?.textContent || '').replace(/\s+/g, ' ').trim(),
  nombre = (ecrit) => parseInt(String(ecrit).replace(/[^\d-]/g, ''), 10) || 0;
export const DEHORS = /^beyond\/desert(\/|$)/;
// Les huit phrases du jeu sur les chances de survie (français, anglais, allemand, espagnol), de la pire à la meilleure
const PALIERS = [
  /quasi nulles|hee haw|quasi null|casi nulas/i,
  /très faibles|really poor|sehr gering|muy pocas/i,
  /sont faibles|are poor|hier gering|son pocas/i,
  /limitées|are limited|mittelmäßig|son reducidas/i,
  /satisfaisantes|satisfactory|zufriedenstellend|son aceptables/i,
  /correctes|are decent|hier korrekt|son buenas/i,
  /élevées|are good|hier gut|son altas/i,
  /optimales|are optimal|hier optimal|son óptimas/i,
];

// Le bandeau du jeu dit de quelle ville il s'agit
export const villeAffichee = (page) => {
  const horloge = page.querySelector('.game-clock[data-town-id]');
  return horloge
    ? {
        id: +horloge.dataset.townId,
        nom: texte(horloge.querySelector('.town-name')),
        jour: nombre(texte(horloge.querySelector('.day-number'))),
      }
    : null;
};

export function lisDehors(page, icone) {
  const contenu = page.querySelector('#beyond_desert_content'),
    cases = [...page.querySelectorAll('hordes-map .zone')],
    ici = cases.find((z) => z.classList.contains('active')),
    ville = cases.find((z) => z.classList.contains('town'));
  if (!contenu || !ici || !ville) return null;
  const placeDe = (z) => [parseInt(z.style.gridColumnStart, 10), parseInt(z.style.gridRowStart, 10)],
    [colonne, rangee] = placeDe(ici),
    [villeX, villeY] = placeDe(ville),
    x = colonne - villeX,
    y = villeY - rangee,
    dessinCase = page.querySelector('.zone-subplane.center'),
    compte = (genre) => dessinCase?.querySelectorAll('.actor.' + genre).length || 0;
  const points = page.querySelector('.zombies-cp'),
    zombies = /\d/.test(texte(points)) ? nombre(texte(points)) : compte('zombie'),
    phrase = [...contenu.querySelectorAll('.zone-camp-info p.emphasis')].map(texte).join(' '),
    palier = PALIERS.findIndex((r) => r.test(phrase)),
    fouille = contenu.querySelector('#mgd-digging-note'),
    nom =
      texte(contenu.querySelector('.ruin-info .ruin-name b')) || texte(contenu.querySelector('.ruin-info .ruin-name')),
    sable = contenu.querySelector('.ruin-bury-count');
  const objets = (genre) => {
    const liste = contenu.querySelector(`#beyond-inventory ul.inventory.${genre}`);
    return (
      liste && {
        L: [...liste.querySelectorAll('li.item:not(.pending)')]
          .map((objet) => {
            const vignette = objet.querySelector('.item-icon img'),
              quantite = [...objet.children].find((s) => s.tagName === 'SPAN' && !s.classList.contains('item-icon'));
            return (
              vignette?.getAttribute('src') && {
                u: vignette.getAttribute('src'),
                i: icone(vignette.getAttribute('src')),
                n: vignette.alt,
                q: nombre(texte(quantite)) || 1,
              }
            );
          })
          .filter(Boolean),
        libres: liste.querySelectorAll('li.free').length,
      }
    );
  };
  const gens = [...contenu.querySelectorAll('.other_citizens .citizen-box')]
    .map((boite) => {
      const ligne = boite.closest('.beyond-escort-on, .beyond-escort-off') || boite.parentNode,
        etats = [...ligne.querySelectorAll('ul.status img')].map((i) => icone(i.getAttribute('src'))),
        images = [...boite.querySelectorAll('img')].map((i) => i.getAttribute('src'));
      return {
        pseudo: texte(boite.querySelector('.username, [x-user-id]')),
        suit: ligne.classList.contains('beyond-escort-on'),
        campe: etats.includes('status_camper'),
        creuse: etats.includes('small_gather'),
        attend: !!ligne.querySelector('button img[src*="escort_in"]'),
        mene: etats.includes('escort_other'),
        terreur: etats.includes('status_terror'),
        ivre: etats.includes('status_drunk'),
        blesse: +(etats.join().match(/status_wound(\d)/)?.[1] || 0),
        /* blessure et ivresse : le jeu ne les montre que pour ceux que l'on escorte */ enligne: images.some((s) =>
          /player_online/.test(s),
        ),
        metier: icone(images.find((s) => s.includes('/professions/')) || ''),
      };
    })
    .filter((g) => g.pseudo);
  return {
    x,
    y,
    porte: !x && !y,
    z: x || y ? zombies : 0,
    tues: compte('splatter'),
    bloque: !!contenu.querySelector('.zone-blocked-warning #escape-btn'),
    epuise: !!contenu.querySelector('#mgd-zone-note'),
    creuse: !!fouille?.querySelector('img[src*="small_gather"]'),
    palier: palier < 0 ? null : palier,
    cache: contenu.querySelector('#beyond-inventory')?.dataset.locked === '1',
    ruine:
      nom || dessinCase?.querySelector('.ruin')
        ? {
            nom: nom.replace(/^.*?:\s*/, '') || texte(dessinCase.querySelector('.hovertext')),
            sable: sable ? Math.max(1, sable.querySelectorAll('.sand').length) : 0,
          }
        : null,
    sol: objets('desert')?.L || null,
    sac: objets('rucksack'),
    gens,
    escorte: !!contenu.querySelector('#escort_force_return'),
    mene: !contenu.querySelector('.actions-box'),
  };
}
