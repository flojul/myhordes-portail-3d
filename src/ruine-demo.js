// La partie de démonstration à l'intérieur d'un bâtiment : ce que donnent les actions, avec les textes du jeu.
// Aucun affichage ici.
// ruine.js ne connaît que l'objet rendu ici. Une vraie partie n'a qu'à fournir le même : R (état), sac(), sol(),
// actions(), prend(), pose(), fin().
import * as M from './jeu.js';
import { J, O, id } from './jeu.js';
import { creeRuine } from './ruine-etat.js';
import { G } from './images.js';
import e0 from '../assets/jeu/images/o_magnetic_print.gif';
import e1 from '../assets/jeu/images/o_prints.gif';
import e2 from '../assets/jeu/images/o_bottle_print.gif';
import n0 from '../assets/jeu/images/o_noodle_magnetic_print.gif';
import n1 from '../assets/jeu/images/o_noodle_prints.gif';
import n2 from '../assets/jeu/images/o_noodle_bottle_print.gif';
// Les empreintes de clés, absentes de la liste d'objets de la démo ; ajoutées en entrant, jamais dans une vraie partie
const empreintes = () =>
  [
    ['magnetic_print', e0],
    ['prints', e1],
    ['bottle_print', e2],
    ['noodle_magnetic_print', n0],
    ['noodle_prints', n1],
    ['noodle_bottle_print', n2],
  ].forEach(([i, u], k) => {
    G['o_' + i] = u;
    O[(k < 3 ? 'prints' : 'noodle_prints') + '_#0' + (k % 3)] = {
      n:
        (k < 3 ? 'Empreinte de ' : 'Empreinte instantanée de ') +
        ['clé magnétique', 'clé à percussion', 'décapsuleur'][k % 3],
      i,
      c: k < 3 ? 'Misc' : 'Food',
      l: 0,
      d: 0,
    };
  });
const LIEU = { r_hopital: 'hospital', r_hotel: 'hotel', r_bunker: 'bunker' },
  nom = (k) => O[id(k)]?.n || k,
  masc = (k) => k === 'classicKey'; // un décapsuleur, une clé
export const visitable = (c) => !!LIEU[c.bat?.m || M.BATS.find((b) => b[0] === c.x && b[1] === c.y)?.[3]];
export function partieRuine(c, moi) {
  empreintes();
  const lieu = LIEU[c.bat.m] || LIEU[M.BATS.find((b) => b[0] === c.x && b[1] === c.y)?.[3]] || 'bunker',
    qui = Object.fromEntries(['collec', 'tech', 'tamer'].map((m) => [m, moi.metier === m]));
  qui.guide = moi.role === 'guide';
  const R = creeRuine({ graine: M.hache('ruine' + c.x + ',' + c.y + J.jour), lieu, qui }),
    range = (k) => {
      const plein = M.peutPrendre(k);
      M.ajoute(plein ? R.zone().sol : J.sac, k);
      return !plein;
    };
  // Une arme se sert comme dehors : on prête à la case les zombies du couloir, le temps du coup
  const frappe = (k, f) => {
    const z = M.ici(),
      a = [z.z, z.morts],
      n = R.zone().status.zombies.active;
    z.z = n;
    const t = f(J.sac),
      tue = z.z < n;
    [z.z, z.morts] = a;
    R.attaque(tue);
    return { t, fait: tue ? 'tue' : 'rate', coup: M.coupJoue() };
  };
  const P = {
    R,
    lieu,
    nom: c.bat.n,
    sac: () => J.sac,
    sacMax: () => J.sacMax + M.combien(J.sac, 'bag') * 2,
    sol: () => R.zone().sol,
    prend(k) {
      const x = M.peutPrendre(k);
      if (x) return x;
      M.retire(P.sol(), k);
      M.ajoute(J.sac, k);
      return '';
    },
    pose(k) {
      M.retire(J.sac, k);
      M.ajoute(P.sol(), k);
    },
    // Les usages d'un objet du sac ; les armes ont leur bouton dès qu'un zombie est là
    usages: (k) =>
      M.actionsObjet(k)
        .filter((a) => a.n !== 'Attaquer un zombie')
        .map((a) => ({ n: a.n, c: a.c, f: () => a.f(J.sac) })),
    // Ce qu'on peut faire ici : { k, t, non, conf, bouge } ou { k, t, f } qui rend { t : phrase, fait : ce que
    // l'écran doit montrer }
    actions() {
      const {
          status: s,
          tileset: { door: d },
        } = R.zone(),
        z = s.zombies.active;
      if (s.escaping) return [];
      if (z > 0)
        return [
          ...[...new Set(J.sac.map((q) => q[0]))].flatMap((k) =>
            M.actionsObjet(k)
              .filter((a) => a.n === 'Attaquer un zombie')
              .map((a) => ({ k: 'attaque', o: k, t: `Attaquer : ${nom(k)}`, f: () => frappe(k, a.f) })),
          ),
          {
            k: 'fuite',
            t: 'S’enfuir',
            conf: 'Cette action vous coûte en Oxygène, fuir quand même ?',
            f: () =>
              R.fuir()
                ? {
                    t: 'Vous pouvez utiliser une partie de votre oxygène pour vous échapper en sprintant dans la direction que vous voulez.',
                    fait: 'fuite',
                  }
                : {},
          },
        ];
      if (s.shifted)
        return [
          {
            k: 'fouille',
            t: 'Chercher dans la pièce',
            non: s.scavenged && 'Pièce déjà fouillée',
            f: () => {
              const o = R.fouille(() => M.un(M.objetsBat(c.bat)));
              if (o === false) return {};
              if (!o)
                return {
                  t: 'Après des recherches épuisantes, vous n’avez rien trouvé d’autre que la vacuité de ces moments perdus…',
                  fait: 'fouille',
                };
              return {
                t: `Vous trouvez ${nom(o)} en fouillant dans les recoins de cette pièce sordide.${range(o) ? '' : ' Vous ne pouvez pas emporter cet objet pour le moment, vous l’avez abandonné par terre.'}`,
                fait: 'fouille',
                o,
              };
            },
          },
          { k: 'dehors', t: 'Quitter la pièce', bouge: [0, 0, 0, -1] },
        ];
      const L = [];
      if (d && !d.o) {
        const [cle] = R.serrure(),
          nouilles = ['food_noodles', 'pharma'].find((k) => M.combien(J.sac, k));
        L.push({
          k: 'ouvre',
          t: 'Déverrouiller la porte',
          non:
            !M.combien(J.sac, cle) &&
            `Pour ouvrir cette porte il vous faudrait quelque chose ressemblant à ${masc(cle) ? 'un' : 'une'} ${nom(cle)}.`,
          f: () => {
            if (!R.ouvre()) return {};
            M.retire(J.sac, cle);
            return {
              t: `Vous avez réussi à déverrouiller la porte, mais ${masc(cle) ? 'le' : 'la'} ${nom(cle)}, ${masc(cle) ? 'lui' : 'elle'} par contre, semble foutu${masc(cle) ? '' : 'e'}...`,
              fait: 'ouvre',
            };
          },
        });
        if (qui.tech || nouilles)
          L.push({
            k: 'empreinte',
            t: 'Prendre une empreinte',
            conf: 'Prendre une empreinte ?',
            non: s.scavenged && 'Empreinte déjà prise',
            f: () => {
              if (M.peutPrendre('prints')) return { t: M.peutPrendre('prints') };
              const o = R.empreinte(!qui.tech && !!nouilles);
              if (!o) return {};
              if (!qui.tech) M.retire(J.sac, nouilles);
              M.ajoute(J.sac, o);
              return {
                t: `Vous prenez une empreinte de la serrure de cette porte et obtenez ${nom(o)} !`,
                fait: 'empreinte',
              };
            },
          });
      } else if (d?.l)
        L.push({
          k: 'escalier',
          t: d.l > 0 ? 'Monter les escaliers' : 'Descendre les escaliers',
          bouge: [0, 0, d.l, 0],
        });
      else if (d) L.push({ k: 'entre', t: 'Entrer dans la pièce', bouge: [0, 0, 0, 1] });
      if (s.entry) L.push({ k: 'sort', t: 'Quitter le bâtiment' });
      return L;
    },
    // Ce que l'on comprend de l'endroit : les phrases du jeu
    phrase() {
      const {
          status: s,
          tileset: { door: d },
        } = R.zone(),
        z = s.zombies.active;
      if (s.escaping)
        return 'Vous pouvez utiliser une partie de votre oxygène pour vous échapper en sprintant dans la direction que vous voulez.';
      if (z) return `${z === 1 ? 'Un zombie bloque le chemin !' : `${z} zombies bloquent le chemin !`}`;
      if (s.shifted)
        return s.scavenged
          ? 'Vous ne supportez plus les odeurs infâmes et la vision de cette pièce.'
          : 'Vous cherchez désespérément un objet dans cette pièce, mais combien de temps tiendrez-vous dans cet endroit infâme ?';
      if (d && !d.o) return 'Vous pouvez ouvrir cette porte si vous avez la bonne clé avec vous.';
      if (d?.l) return 'En prenant cet escalier, vous pouvez accéder à un autre étage de cette ruine.';
      if (d) return 'Vous pouvez entrer dans cette pièce, peut-être y trouverez-vous des choses intéressantes.';
      return s.entry
        ? 'Vous pouvez sortir de ce bâtiment en emportant toutes les ressources que vous avez trouvées.'
        : '';
    },
    // Plus d'air : blessé, et tout le contenu du sac reste là où l'on est tombé
    fin(force) {
      if (!force) return R.sort();
      R.arrete();
      const s = P.sol();
      for (const [k, q] of [...J.sac])
        for (let i = 0; i < q; i++) {
          M.retire(J.sac, k);
          M.ajoute(s, k);
        }
      M.seBlesse();
      return (
        'L’air devient irrespirable... Vous ne pouvez plus continuer, sans savoir comment, vous retrouvez la sortie, mais vous vous êtes blessé' +
        (moi.sexe === 'f' ? 'e' : '') +
        ' en vous échappant.'
      );
    },
  };
  return P;
}
