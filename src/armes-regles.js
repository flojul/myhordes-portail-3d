// Tout ce avec quoi on peut attaquer un zombie dans le jeu, clé = icône de l'objet. Relevé dans le code du jeu (ActionDataService : throw_…, fire_…).
// [zombies tués au moins, au plus, chances de tuer, chances de casser ou de vider, ce que l'objet devient alors ('' : perdu, 'casse' : cassé)]
export const ARMES = {
  poing: [1, 1, .08, 0, ''],
  // au corps à corps
  small_knife: [1, 1, .15, .45, 'casse'], knife: [1, 1, 1, .33, 'casse'], swiss_knife: [1, 1, .15, .5, 'casse'], cutter: [1, 1, .6, .7, 'casse'], screw: [1, 1, .2, .4, 'casse'], can_opener: [1, 1, .5, 1, 'casse'], cutcut: [2, 2, 1, .25, 'casse'],
  wrench: [1, 1, .33, .2, 'casse'], bone: [1, 1, 1, .8, 'casse'], torch: [1, 1, 1, 1, 'torch_off'], torch_off: [1, 1, .1, .75, 'casse'], staff: [1, 1, .4, .5, 'staff2'], hurling_stick: [1, 1, .6, .15, 'casse'], chain: [1, 1, .5, .25, 'casse'], chair_basic: [1, 1, .5, .5, 'casse'],
  // à bout de bras
  concrete_wall: [1, 1, 1, .5, 'casse'], pc: [1, 1, 1, .5, 'casse'], machine_1: [1, 1, 1, .4, 'casse'], machine_2: [1, 1, 1, .43, 'casse'], machine_3: [1, 1, 1, .4, 'casse'], cinema: [1, 1, 1, 1, ''], iphone: [1, 2, 1, 1, ''], lawn: [2, 2, 1, .2, 'casse'],
  // à piles
  chainsaw: [3, 3, 1, .3, 'chainsaw_empty'], mixergun: [1, 1, 1, .4, 'mixergun_empty'], taser: [1, 1, .3, .7, 'taser_empty'], pilegun: [1, 1, .9, 1, 'pilegun_empty'], pilegun_up: [1, 1, 1, 1, 'pilegun_up_empty'], big_pgun: [2, 2, 1, 1, 'big_pgun_empty'], lpoint1: [2, 2, 1, 1, 'lpoint'], lpoint2: [2, 2, 1, 1, 'lpoint1'], lpoint3: [2, 2, 1, 1, 'lpoint2'], lpoint4: [2, 2, 1, 1, 'lpoint3'],
  // à eau
  watergun_1: [1, 1, 1, 1, 'watergun_empty'], watergun_2: [1, 1, 1, 1, 'watergun_1'], watergun_3: [1, 1, 1, 1, 'watergun_2'], watergun_opt_1: [1, 1, 1, 1, 'watergun_opt_empty'], watergun_opt_2: [1, 1, 1, 1, 'watergun_opt_1'], watergun_opt_3: [1, 1, 1, 1, 'watergun_opt_2'], watergun_opt_4: [1, 1, 1, 1, 'watergun_opt_3'], watergun_opt_5: [1, 1, 1, 1, 'watergun_opt_4'], kalach: [3, 3, 1, 1, 'kalach_0'], jerrygun: [1, 1, 1, .15, 'jerrygun_off'], grenade: [2, 4, 1, 1, ''],
  // qui explosent
  bgrenade: [6, 10, 1, 1, ''], boomfruit: [5, 9, 1, 1, ''],
  // qui mordent
  pet_chick: [1, 1, 1, 1, ''], pet_rat: [1, 1, 1, 1, ''], pet_pig: [1, 1, 1, 1, ''], pet_snake: [1, 1, 1, 1, ''], pet_cat: [1, 1, 1, .2, ''], tekel: [1, 1, 1, .15, ''], pet_dog: [1, 1, 1, .1, ''], angryc: [1, 26, .5, 1, ''],
};
