// Essai 3 : données inventées. Dans le vrai portail, tout cela viendrait des pages du jeu.
export const NIVEAUX = ['Lit de camp', 'Tente', 'Taudis', 'Baraque', 'Maison', 'Maison clôturée', 'Abri fortifié', 'Bunker', 'Château'], DEF = [0, 1, 4, 9, 16, 25, 36, 49, 64], HAUT = [1.1, 2.2, 2.7, 3.9, 4.5, 4.5, 4.4, 4.8, 9], PA_NIV = [0, 2, 4, 5, 6, 6, 7, 7, 8];
export const VILLE = 'Fort-Gamelle';
export const FEM = ['Mireille', 'Petra', 'Anouk', 'Solveig', 'Ines', 'Margot', 'Zelda', 'Yasmine', 'Odile', 'Freya', 'Lucette', 'Naïma', 'Capucine', 'Ondine', 'Salomé', 'Ingrid', 'Rosalie', 'Tamara', 'Joséphine', 'Garance'], HOM = ['Osman', 'Lucien', 'Dario', 'Bruno', 'Gaspard', 'Idris', 'Marcel', 'Tibor', 'Achille', 'Kofi', 'Edgar', 'Vasco', 'Hippolyte', 'Nestor', 'Raoul', 'Anselme', 'Basile', 'Milo', 'Ferdinand'];

// Chantiers. s = côté du rempart, x = place le long de ce côté ; coin = grand terrain d'angle. fait/pa : PA mis / PA à mettre
export const CHANTIERS = [
  { n: 'Tour de guet', q: 'Défense', m: ['tour'], ic: 'tour', s: 'S', x: 13.4, h: 10, pa: 15, fait: 15, def: 10, t: 'Pour estimer l’attaque du soir et voir plus loin.' },
  { n: 'Armurerie', q: 'Défense', m: ['armurerie'], ic: 'b_small_armor', s: 'S', x: 23.7, h: 4.4, pa: 40, fait: 40, def: 0, t: 'Les armes des veilleurs, rangées et entretenues.' },
  { n: 'Catapulte primitive', q: 'Défense', m: ['catapulte'], ic: 'b_item_courroie', s: 'S', x: 34, h: 3.2, pa: 40, fait: 40, def: 0, t: 'Elle envoie des objets sur une case du désert.' },
  { n: 'Potence', q: 'Défense', m: ['potence'], ic: 'b_r_dhang', s: 'S', x: -13.4, h: 4.3, pa: 13, fait: 13, def: 0, t: 'La justice de la ville, version courte.' },
  { n: 'Salle de garde', q: 'Défense', m: null, ic: 'b_small_watchmen', s: 'S', x: -23.7, h: 3, pa: 50, fait: 0, def: 0, t: 'Les veilleurs s’y préparent avant la nuit.' },
  { n: 'Cage à viande', q: 'Défense', m: null, ic: 'b_small_fleshcage', s: 'S', x: -34, h: 3, pa: 40, fait: 0, def: 0, t: 'Pour les bannis les moins aimés.' },
  { n: 'Potager', q: 'Eau et jardins', m: ['potager'], ic: 'b_item_vegetable_tasty', s: 'E', x: 13.4, h: 2.4, pa: 60, fait: 60, def: 0, t: 'Des légumes chaque matin en banque.' },
  { n: 'Purificateur', q: 'Eau et jardins', m: ['purificateur'], ic: 'b_item_jerrycan', s: 'E', x: 23.7, h: 4.4, pa: 75, fait: 75, def: 0, t: 'Il change l’eau des jerricans en rations.', eau: [2.4, .5, 1.35, .53] },
  { n: 'Douches', q: 'Eau et jardins', m: ['douches'], ic: 'b_small_shower', s: 'E', x: 34, h: 4, pa: 25, fait: 14, def: 0, t: 'Cette odeur n’était plus supportable.' },
  { n: 'Derrick', q: 'Eau et jardins', m: ['derrick'], ic: 'b_small_derrick', s: 'E', x: -13.4, h: 11, pa: 86, fait: 86, def: 0, t: 'De l’eau puisée dans les nappes les plus profondes.' },
  { n: 'Espace nature des Ermites', q: 'Eau et jardins', m: null, ic: 'b_small_survarea', s: 'E', x: -23.7, h: 3, pa: 60, fait: 0, def: 0, t: 'Un petit coin de verdure entre deux toits.' },
  { n: 'Aqua-tourelles', q: 'Eau et jardins', m: null, ic: 'b_item_tube', s: 'E', x: -34, h: 3, pa: 50, fait: 0, def: 70, t: 'Des jets de vapeur sur ceux qui approchent.' },
  { n: 'Cantine centrale', q: 'Vivres et artisans', m: ['cantine'], ic: 'b_small_cafet', s: 'O', x: 13.4, h: 3.8, pa: 20, fait: 20, def: 0, t: 'Les cuisines de chacun rendent mieux ici.' },
  { n: 'Crémato-Cue', q: 'Vivres et artisans', m: ['cremato'], ic: 'b_item_hmeat', s: 'O', x: 23.7, h: 4.7, pa: 40, fait: 40, def: 0, t: 'Mieux vaut ne pas demander ce qui cuit.' },
  { n: 'Poulailler', q: 'Vivres et artisans', m: ['poulailler'], ic: 'b_small_chicken', s: 'O', x: 34, h: 3, pa: 25, fait: 25, def: 0, t: 'Des œufs frais presque tous les matins.' },
  { n: 'Infirmerie', q: 'Vivres et artisans', m: ['infirmerie'], ic: 'b_small_infirmary', s: 'O', x: -13.4, h: 4, pa: 40, fait: 27, def: 0, t: 'Les blessés y sont soignés, en théorie.' },
  { n: 'Laboratoire central', q: 'Vivres et artisans', m: null, ic: 'b_item_acid', s: 'O', x: -23.7, h: 3, pa: 20, fait: 0, def: 0, t: 'Les laboratoires personnels y gagnent.' },
  { n: 'Porcherie', q: 'Vivres et artisans', m: null, ic: 'b_item_pet_pig', s: 'O', x: -34, h: 3, pa: 35, fait: 0, def: 0, t: 'De la viande fraîche tous les matins.' },
  { n: 'Source Purificatrice d’Âme', q: 'Âmes', m: ['source'], ic: 'b_item_soul_blue_static', s: 'N', x: 13.4, h: 3.6, pa: 30, fait: 30, def: 20, t: 'Les âmes ramenées du désert y sont purifiées.', eau: [0, .72, 0, 1.12, '#2f8fd0'] },
  { n: 'Sanctuaire', q: 'Âmes', m: null, ic: 'b_small_spa4souls', s: 'N', x: 23.7, h: 3, pa: 20, fait: 0, def: 0, t: 'Un endroit calme pour ceux qui restent.' },
  { n: 'Architectoire', q: 'Âmes', m: null, ic: 'b_small_refine', s: 'N', x: 34, h: 3, pa: 50, fait: 0, def: 0, t: 'On y dessine les plans de demain.' },
  { n: 'Cinéma', q: 'Âmes', m: ['cinema'], ic: 'b_small_cinema', s: 'N', x: -23.7, h: 5.4, pa: 75, fait: 75, def: 0, t: 'Toujours le même film, toujours salle comble.' },
  { n: 'Phare', q: 'Défense', m: ['phare'], ic: 'b_small_lighthouse', s: 'N', x: -34, h: 12.4, pa: 30, fait: 30, def: 0, t: 'Sa lumière porte loin dans le désert.' },
  { n: 'Grande roue de Grostas', q: 'Merveille', m: ['roue_pied'], ic: 'b_small_wheel', coin: [1, 1], h: 11.6, pa: 300, fait: 300, def: 0, t: 'Un Projet Insensé. Elle ne sert à rien, elle tourne.' },
  { n: 'Montgolfière', q: 'Merveille', m: ['ballon_pied', 'ballon'], ic: 'b_small_balloon', coin: [1, -1], h: 11, pa: 80, fait: 80, def: 0, t: 'Pour voir la ville de haut, si la corde tient.' },
  { n: 'Statue du Corbeau', q: 'Merveille', m: ['statue'], ic: 'b_small_crow', coin: [-1, -1], h: 5.4, pa: 300, fait: 172, def: 0, t: 'Il vous regarde déjà.' },
  { n: 'Château de sable', q: 'Merveille', m: null, ic: 'b_small_castle', coin: [-1, 1], h: 3, pa: 300, fait: 0, def: 0, t: 'Le vent n’est pas d’accord.' },
];
export const REMPART = [{ n: 'Muraille', ic: 'muraille', def: 30, ok: true }, { n: 'Barbelés', ic: 'barbeles', def: 20, ok: true, m: 'barbeles' }, { n: 'Muraille rasoir', ic: 'rasoir', def: 50, ok: false, m: 'rasoirs' }];

export const STOCK = [
  { k: 'i_wood2', n: 'Planche tordue', q: 34, g: 'planches', par: 3 }, { k: 'i_wood_beam', n: 'Poutre rafistolée', q: 6, g: 'planches', par: 2 }, { k: 'i_metal', n: 'Ferraille', q: 27, g: 'ferraille', par: 3 }, { k: 'i_metal_beam', n: 'Structures métalliques', q: 4, g: 'ferraille', par: 2 },
  { k: 'i_meca_parts', n: 'Poignée de vis et écrous', q: 9, g: 'caisse', par: 3 }, { k: 'i_tube', n: 'Tube de cuivre', q: 3, g: 'ferraille', par: 2 }, { k: 'i_concrete', n: 'Bloc de béton', q: 5, g: 'caisse', par: 3 }, { k: 'i_water', n: 'Ration d’eau', q: 41, g: 'eau', par: 8 },
  { k: 'i_can', n: 'Boîte de conserve', q: 7, g: 'vivres', par: 3 }, { k: 'i_vegetable', n: 'Légume suspect', q: 12, g: 'vivres', par: 4 }, { k: 'i_drug', n: 'Stéroïdes anabolisants', q: 6, g: 'caisse', par: 3 }, { k: 'i_jerrycan', n: 'Jerrycan plein', q: 3, g: 'caisse', par: 2 }, { k: 'i_torch', n: 'Torche', q: 2, g: 'caisse', par: 2 }, { k: 'i_bplan_c', n: 'Plan de chantier commun', q: 1, g: 'caisse', par: 1 },
];
export const COFFRE = [['i_wood2', 'Planche tordue', 2], ['i_water', 'Ration d’eau', 1], ['i_knife', 'Couteau', 1], ['i_bandage', 'Bandage', 1], ['i_rp_book', 'Vieux cahier', 1]], SAC = [['i_water', 'Ration d’eau', 1], ['i_can', 'Boîte de conserve', 1]];

// Cases du désert autour de la ville : [x, y] en km, y vers le nord. etat : vue aujourd'hui, passee, inconnue. z : zombies.
export const CASES = [
  [1, 0, 'vue', 3], [2, 0, 'passee'], [-1, 0, 'vue', 0], [-2, 0, 'vue', 6], [0, -1, 'vue', 9], [0, -2, 'vue', 4], [0, 1, 'vue', 2], [0, 2, 'inconnue'],
  [1, 1, 'passee'], [1, -1, 'vue', 14], [-1, 1, 'inconnue'], [-1, -1, 'vue', 5], [2, 1, 'inconnue'], [2, -1, 'vue', 22], [-2, 1, 'inconnue'], [-2, -1, 'passee'], [1, 2, 'inconnue'], [-1, 2, 'inconnue'], [1, -2, 'passee'], [-1, -2, 'inconnue'], [2, 2, 'inconnue'], [-2, 2, 'inconnue'], [2, -2, 'inconnue'], [-2, -2, 'inconnue'],
].map(([x, y, etat, z]) => ({ x, y, etat, z: z || 0 }));

export const SUJETS = [
  ['ORGANISATION J9', 'Solveig', 34, true, [['Solveig', 'Bonjour à tous. Priorité du jour : finir l’Infirmerie. Il manque 13 PA.'], ['Gaspard', 'Je mets mes 6 PA dessus dès que j’ai bu.'], ['Naïma', 'Je pars à l’est avec deux Fouineurs, on ramène ce qu’on trouve.'], ['Tibor', 'Pensez à FERMER la porte. Hier c’était juste.']]],
  ['Veille de cette nuit', 'Osman', 21, true, [['Osman', 'Inscrivez-vous sur les remparts. On est huit pour l’instant.'], ['Ingrid', 'J’y serai, mais je n’ai plus rien pour me battre.'], ['Edgar', 'Il reste deux pistolets à eau en banque, prends-les.']]],
  ['Expéditions : qui sort ?', 'Dario', 17, false, [['Dario', 'La case 1E/1S n’est pas épuisée, mais 14 zombies dessus. Départ dans 10 minutes.'], ['Freya', 'Attendez-moi, je finis de construire.']]],
  ['L’eau : on en est où', 'Margot', 12, false, [['Margot', '96 rations au puits. Une par personne et par jour, merci.'], ['Marcel', 'Et la foreuse ?'], ['Margot', 'Demain, si on trouve les tubes de cuivre.']]],
  ['Qui a pris la scie ?', 'Lucien', 9, false, [['Lucien', 'Elle était à la banque ce matin.'], ['Zelda', 'Regardez le registre avant d’accuser quelqu’un.']]],
  ['Coin des Chamans', 'Yasmine', 6, false, [['Yasmine', 'Une âme a été vue au nord. Je pars la chercher avant la nuit.']]],
  ['Rumeurs et poèmes', 'Hippolyte', 41, false, [['Hippolyte', 'Le sable a tout mangé, sauf notre mauvaise foi.'], ['Odile', 'Et le café. Il reste du café.']]],
];
