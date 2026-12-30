// Réglages d'affichage du joueur : gardés dans ce navigateur, jamais envoyés.
const DEFAUT = {
  lieux: 'regard',
  moi: 'toujours',
  maisons: 'regard',
  chantiers: 'regard',
  metiers: true,
  leger: false,
  ombrage: true,
  distance: 'grande',
  sons: false,
  volume: 50,
  carte: {
    danger: true,
    zombies: true,
    citoyens: true,
    batiments: true,
    noms: false,
    objets: false,
    epuise: true,
    marques: true,
    pa: false,
    km: false,
    expeditions: true,
    grille: true,
  },
};
export const DISTANCES = [
  ['normale', 'Normale'],
  ['grande', 'Grande'],
  ['maximale', 'Maximale (demande une bonne carte graphique)'],
];
export const QUAND = [
  ['toujours', 'Toujours'],
  ['regard', 'Quand je les regarde'],
  ['jamais', 'Jamais'],
];
const CLE = 'portail3d.affichage',
  lu = (() => {
    try {
      return JSON.parse(localStorage.getItem(CLE)) || {};
    } catch {
      return {};
    }
  })();
export const AFF = { ...DEFAUT, ...lu, carte: { ...DEFAUT.carte, ...lu.carte } };
// Restes des options Fata Morgana et Gest'Hordes, retirées : effacés, l'identifiant externe surtout
for (const k of ['fata', 'partageFata', 'partageGest']) delete AFF[k];
try {
  localStorage.removeItem('portail3d.identifiant');
} catch {
  /* navigation privée */
}
export const garde = () => {
  try {
    localStorage.setItem(CLE, JSON.stringify(AFF));
  } catch {
    /* navigation privée : le réglage vaut pour cette visite */
  }
};
