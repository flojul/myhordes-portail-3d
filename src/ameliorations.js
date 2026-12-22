// Les chantiers rattachés à un autre : où et sous quelle forme on les voit une fois construits. Aucun panneau.
// Couches du rempart : [pièce, quels pans (i, n), distance au mur, tour supplémentaire]
const tous = () => true, un = (m, k) => (i) => i % m === k, pres = (...L) => (i, n) => L.some((k) => (k < 0 ? n + k : k) === i);
export const RANGS = {
  'Remparts avancés': [['w_avances', tous]], 'Seconde couche': [['w_seconde', tous]], 'Troisième couche': [['w_troisieme', tous]], 'Grogro mur': [['w_grogro', tous]], 'Muraille évolutive': [['w_evolutive', un(2, 0)]], 'Poutres renfort': [['w_poutres', un(2, 1)]],
  'Muraille à pointes': [['w_pointes', tous]], 'Mur savonné': [['w_savonne', un(5, 1)]], 'Râpe à zombies': [['w_rape', un(5, 3)]], 'Scies hurlantes': [['w_scies', un(3, 1)]], 'Appâts': [['w_appats', un(3, 2)]], 'Contreplaqué': [['w_contreplaque', un(3, 2)]], 'Bétonnade': [['w_betonnade', un(3, 0)]],
  'Cloison en bois': [['w_cloison_bois', un(12, 0)]], 'Cloison métallique': [['w_cloison_metal', un(12, 2)]], 'Cloison épaisse': [['w_cloison_epaisse', un(12, 6)]], 'Bastion': [['w_bastion', 'coins']], 'Renforts d’urgence': [['w_urgence', un(4, 3)]],
  'Barrières': [['w_barriere', tous, 5]], 'Palissade': [['w_palissade', tous, 5]], 'Fosse à pieux': [['p_pieux', tous, 3.2]], 'Oubliettes': [['p_oubliette', un(7, 3), 3.2]], 'Galeries des Fouineurs': [['p_galerie', pres(5, -9), 3.2, Math.PI / 2]],
  'Arroseurs auto': [['w_arroseur', un(4, 2)]], 'Caniveaux': [['w_caniveau', un(4, 0)]], 'Gouttières filtrantes': [['w_gouttiere', un(5, 2)]], 'Réseau hydraulique': [['w_tuyau', tous]], 'Chemin de ronde': [['w_ronde', tous], ['w_echelle', un(6, 1)]],
  'Lance-grenades': [['w_lance_grenades', pres(3, -4)]], 'Tourelle lance-eau': [['w_tourelle_eau', pres(1, -2)]], 'Conduit d’aération': [['p_conduit', pres(0)]],
};
// À la porte : [pièce, x, distance vers le dehors, y, tour]
export const ENTREE = {
  'Portail': [['p_portail', 0, 0]], 'Piston-verrou': [['p_piston', 0, 0]], 'Piston calibré': [['p_calibre', 0, 0]], 'Sanibroyeur': [['p_broyeur', 0, 0]], 'Tourniquet': [['p_tourniquet_pied', -3.5, 3.2], ['p_tourniquet_pied', 3.5, 3.2]], 'Rid’eau': [['p_rideau', 0, -4.6]],
  'Dispositifs d’urgence': [['p_sirene', -4.7, -4.6]], 'Panique': [['p_panique', 7, 8]], 'Abattoir': [['p_abattoir', -7, 8.2]], 'Labyrinthe': [['p_labyrinthe', 0, 20]],
};
// Hors des murs : [pièce, côté, x, distance]
export const DEHORS = { 'Vaporisateur': ['p_vaporisateur', 'O', -19, 7.6], 'Projection acide': ['p_acide', 'O', -23, 7.6], 'Neurotoxine': ['p_neurotoxine', 'O', 17, 7.6], 'Vita-Mines': ['p_vitamines', 'N', 21, 8], 'Champs de mines à eau': ['p_mines_eau', 'N', -15, 8], 'Fausse ville': ['p_fausse_ville', 'N', 4, 30] };
// Les mêmes monceaux portent les pièges provisoires ; la guérilla est semée autour
export const TAS = { 'Tas de détritus': 'p_detritus', 'Mont pointu': 'p_mont', 'Champs piégés': 'p_champ', 'Pièges à loups': 'p_loups', 'Dynamitage': 'p_dynamite' };
// Accrochés au bâtiment dont ils dépendent : [pièce, parent, x, y, z, tour]
export const CHEZ = { 'Plateforme d\'observation': ['p_observation', 'Tour de guet', 0, 6.25, 2.45], 'Scanner': ['p_scanner', 'Tour de guet', 1.75, 7.2, 0, Math.PI / 2], 'Décharge organisée': ['p_tri', 'Décharge publique', 0, 0, 3], 'Décharge humidifiée': ['p_humide', 'Décharge publique', 0, 0, -2.9] };
// Isolés : [pièce, près de quoi, place nécessaire autour]
export const PRES = {
  'Foreuse améliorée': ['p_foreuse2', 'puits', 1.45], 'Roquette foreuse': ['p_roquette', 'puits', 1.3], 'Foreuse puits': ['p_foreuse', 'puits', 1.1], 'Percée': ['p_percee', 'puits', 1], 'Robinetterie': ['p_robinet', 'puits', .6], 'La Bamba': ['p_bamba', [0, 8.6], 2], 'Dictature des héros': ['p_dictature', [0, -9], 1.6],
  'Ville souterraine': ['p_souterraine', [-2, 13], 1.8], 'Cercueils sur ressorts': ['p_cercueils', [-2, -36.5], 1.2], 'Filtre': ['p_filtre', 'Purificateur', 1.05], 'Fertilisation sauvage': ['p_fumier', 'Potager', .95], 'Pamplemousses explosifs': ['p_pamplemousses', 'Potager', 1.05],
  'Registre de chantier': ['p_registre', 'atelier', 1.2], 'Établi des Techniciens': ['p_etabli', 'atelier', .95], 'Ajustement défensif': ['p_ajustement', 'atelier', 1.05], 'Cantine à bois': ['p_cantine_bois', 'atelier', 1.2], 'Carte améliorée': ['p_carte', 'Tour de guet', .95], 'Planificateur': ['p_planificateur', 'Tour de guet', .7],
  'Meuleuse manuelle': ['p_meuleuse', 'Armurerie', .7], 'Catapulte calibrée': ['p_calibree', 'Catapulte primitive', .75], 'Lance-bêtes': ['p_betes', 'Catapulte primitive', .85], 'Grand déménagement': ['p_demenagement', [2, 13], 1.4], 'Plan d\'urbanisme': ['p_urbanisme', [0, -13], 1.2], 'Fixations de défenses': ['p_fixations', 'banque', .95], 'Stratégies citoyennes': ['p_strategies', 'Architectoire', .9],
};
