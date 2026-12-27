// Réglages d'affichage du joueur : gardés dans ce navigateur, jamais envoyés.
const DEFAUT = {
  lieux: 'regard', moi: 'toujours', maisons: 'regard', chantiers: 'regard', metiers: true, entete: true, leger: false, ombrage: true, distance: 'grande', sons: false, volume: 50, fata: false, partageFata: false, partageGest: false,
  carte: { danger: true, zombies: true, citoyens: true, batiments: true, noms: false, objets: false, epuise: true, marques: true, pa: false, km: false, expeditions: true, grille: true },
};
export const DISTANCES = [['normale', 'Normale'], ['grande', 'Grande'], ['maximale', 'Maximale (demande une bonne carte graphique)']];
export const QUAND = [['toujours', 'Toujours'], ['regard', 'Quand je les regarde'], ['jamais', 'Jamais']];
const CLE = 'portail3d.affichage', lu = (() => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } })();
export const AFF = { ...DEFAUT, ...lu, carte: { ...DEFAUT.carte, ...lu.carte } };
export const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(AFF)); } catch { /* navigation privée : le réglage vaut pour cette visite */ } };
