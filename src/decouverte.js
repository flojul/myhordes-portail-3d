// Démo seulement : la ville se découvre page après page, comme dans l'extension, qui ne montre que ce que les pages
// ouvertes par le joueur ont affiché.
// La ville inventée est complète dès le départ ; ce fichier cache ce que l'extension ne saurait pas encore, et le
// rend quand la page est ouverte. Le joueur choisit dans « Affichage » ; sans choix, la ville est entière.
import { REEL } from './partie.js';
import { CH, carte } from './jeu.js';

const CLE = 'portail3d.decouvrir';
export const choixDemo = () => {
  try {
    return localStorage.getItem(CLE) === '1';
  } catch {
    return false;
  }
};
export const retiensChoix = (oui) => {
  try {
    localStorage.setItem(CLE, oui ? '1' : '0');
  } catch {
    /* navigation privée : la ville reste entière */
  }
};

// La page qui fait connaître chaque partie de la ville
const PAR_PAGE = {
  citoyens: 'citoyens',
  visite: 'citoyens',
  cimetiere: 'citoyens',
  banque: 'banque',
  chantiers: 'chantiers',
  porte: 'carte',
  carte: 'carte',
  puits: 'puits',
};
const inconnus = new Set(),
  rendre = new Map(); // ce qui remet en place la partie cachée
export const inconnu = (sujet) => inconnus.has(sujet);

// Avant que la ville soit dessinée
export function cacheTout() {
  if (REEL.actif || !choixDemo()) return;
  for (const sujet of Object.values(PAR_PAGE)) inconnus.add(sujet);
  // Les chantiers finis se voient depuis toutes les pages du jeu ; ceux en cours, sur la page des chantiers
  const enCours = CH.filter((chantier) => chantier.fait > 0 && chantier.fait < chantier.pa).map((chantier) => [
    chantier,
    chantier.fait,
  ]);
  for (const [chantier] of enCours) chantier.fait = 0;
  rendre.set('chantiers', () => {
    for (const [chantier, fait] of enCours) if (!chantier.fait) chantier.fait = fait;
  });
  const cases = [...carte.values()]
    .filter((c) => c.x || c.y)
    .map((c) => [c, { etat: c.etat, z: c.z, bat: c.bat, marque: c.marque, exact: c.exact, danger: c.danger }]);
  for (const [c] of cases)
    Object.assign(c, { etat: 'inconnue', z: 0, bat: null, marque: '', exact: false, danger: undefined });
  rendre.set('carte', () => {
    for (const [c, avant] of cases) Object.assign(c, avant);
  });
}
function montre(sujet) {
  if (!inconnus.delete(sujet)) return false;
  rendre.get(sujet)?.();
  return true;
}
// Une page s'ouvre : vrai si elle vient de faire connaître quelque chose, la ville est alors à redessiner
export const decouvre = (page) => montre(PAR_PAGE[page]);
// Sortir, passer la nuit, régler la démo : tout doit être en place
export const decouvreTout = () => [...inconnus].map(montre).some(Boolean);
