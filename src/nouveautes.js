// La page « Nouveautés » : ce qui change d'une version à l'autre, écrit ici, dans le programme. Rien n'est demandé
// à Internet. Dans une vraie partie, elle s'ouvre une seule fois après une mise à jour (jamais à la première
// installation) et se relit depuis « Affichage ».
// À chaque version : ajouter un bloc en haut, avec en premier ce qui est ajouté.
export const NOUVEAUTES = [
  {
    v: '0.7.1',
    quoi: [
      [
        'Ajouté',
        [
          'En ville, un panneau de bois montre le chantier recommandé, une fois que vous avez ouvert la page « Chantiers ».',
        ],
      ],
      [
        'Changé',
        [
          'Si vous ouvrez la 3D dehors, le menu de la ville s’ouvre aussi à votre retour en ville, sauf sur un petit écran.',
        ],
      ],
    ],
  },
  {
    v: '0.7.0',
    quoi: [
      [
        'Ajouté',
        [
          'Cette page, qui s’ouvre une fois après chaque mise à jour.',
          'Le menu de la ville est ouvert dès le départ, sauf sur un petit écran.',
          'Dans un hôpital, un hôtel ou un bunker, le bandeau du jeu reste visible.',
          'Au survol d’un lieu de la ville, une bulle dit quelle page du jeu il ouvre.',
        ],
      ],
      [
        'Changé',
        [
          'Le portail ne demande plus rien au jeu : la ville se complète avec les pages que vous ouvrez.',
          'Dehors, on avance avec les flèches de la carte du jeu, à gauche de l’écran.',
          'Les zombies ne sont montrés que sur la case où vous êtes.',
        ],
      ],
      [
        'Retiré',
        [
          'Les échanges avec d’autres sites : le portail n’envoie plus rien à personne.',
          'Les étiquettes de déplacement autour du personnage, et la défense ajoutée dans le bandeau.',
          'Sur la vue du ciel, les calques qui montraient les PA, les distances et les objets.',
        ],
      ],
    ],
  },
];
const CLE = 'portail3d.version',
  lu = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  vue = lu(CLE),
  // Regardé dès le chargement, avant que la partie n'écrive sa première vue : le portail a-t-il déjà servi ici ?
  dejaServi = vue || lu('portail3d.vue') || lu('portail3d.affichage'),
  rang = (v) => v.split('.').reduce((s, n) => s * 1000 + +n, 0);
// Les versions à montrer maintenant ; la version en cours est alors retenue, pour ne plus y revenir
export function aLire(version) {
  try {
    localStorage.setItem(CLE, version);
  } catch {
    return []; // rien ne peut être retenu : on ne la montrerait pas une fois, mais toujours
  }
  if (!dejaServi || vue === version) return [];
  return NOUVEAUTES.filter((n) => (vue ? rang(n.v) > rang(vue) : n === NOUVEAUTES[0]) && rang(n.v) <= rang(version));
}
