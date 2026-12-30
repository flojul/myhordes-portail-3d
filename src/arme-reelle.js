// Dans une vraie partie, avec quoi a-t-on frappé ? Rien n'est demandé au jeu : le pont signale l'objet sur lequel
// le joueur vient lui-même de cliquer,
// et à défaut on compare le sac et les PA affichés avant et après. Quand rien ne le dit, le coup est donné d'un
// bâton sans nom ('inconnu').
import * as M from './jeu.js';
import { REEL } from './partie.js';
import { ARMES } from './armes-regles.js';

const FRAIS = 8000,
  { J, O, id } = M;
let clic = null,
  avant = null,
  casses = {};
if (REEL.extension) {
  const jeu = location.ancestorOrigins?.[0] || new URL(document.referrer).origin;
  addEventListener(
    'message',
    (e) => {
      if (e.source === parent && e.origin === jeu && e.data?.portail3d === 1) {
        const { quoi, i, corps } = e.data;
        if (quoi === 'arme' && Object.hasOwn(ARMES, i)) clic = { k: i, t: Date.now() };
        if (quoi === 'change' && corps) {
          casses = {};
          for (const [, k] of String(corps).matchAll(
            /<li[^>]*class="[^"]*\bbroken\b[^"]*"[^>]*>[\s\S]{0,400}?\/item_([a-z0-9_]+)\./g,
          ))
            casses[k] = (casses[k] || 0) + 1;
        }
      }
    },
    true,
  );
} // capture : lu avant que partie.js ne lance la scène
const icone = (k) => O[id(k)]?.i || k,
  photo = () => ({ sac: J.sac.map(([k, n]) => [k, n]), pa: J.pa, casses }),
  recent = () => {
    const q = clic && Date.now() - clic.t < FRAIS ? clic.k : null;
    clic = null;
    return q;
  };
// À chaque page du désert lue. Rend le coup : { arme, casse, n }, ou null si rien n'indique une attaque
export function coupReel(tues) {
  const av = avant;
  avant = photo();
  const brise = Object.keys(casses).filter((k) => av && ARMES[k] && casses[k] > (av.casses[k] || 0)),
    perdu = [
      ...brise,
      ...(av
        ? av.sac
            .filter(([k, n]) => (J.sac.find((q) => q[0] === k)?.[1] || 0) < n)
            .map(([k]) => icone(k))
            .filter((k) => ARMES[k])
        : []),
    ],
    pa = av ? av.pa - J.pa : 0,
    k0 = recent();
  if (!tues)
    return k0 && k0 !== 'angryc' && (perdu.includes(k0) || (k0 === 'poing' && pa === 1))
      ? { arme: k0, casse: brise.includes(k0), rate: true }
      : null;
  const seules = [...new Set(J.sac.map(([k]) => icone(k)).filter((k) => ARMES[k]))],
    k =
      k0 ||
      (perdu.length === 1
        ? perdu[0]
        : pa === 1 && !perdu.length
          ? 'poing'
          : !perdu.length && seules.length === 1
            ? seules[0]
            : 'inconnu');
  return { arme: k, casse: brise.includes(k), n: tues };
}
export const oublie = () => {
    avant = photo();
    clic = null;
  },
  coupRuine = () => ({ arme: recent() || 'inconnu' });
