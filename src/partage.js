// Partager la case où l'on se trouve avec les cartes de fans (Fata Morgana, Gest'Hordes). Éteint au départ, et chaque site se choisit à part.
// Règles : un envoi part seulement d'un appui sur « Envoyer cette case », jamais tout seul ni avec une autre action, et ne porte que la case actuelle du joueur.
// L'identifiant externe du joueur, saisi par lui, reste dans ce navigateur et ne part qu'aux sites cochés. Il n'est jamais lu dans le jeu.
import { el, div, petit, p, champ, bouton, partie, confirme, ajout, refus, dit, actions } from './ui.js'; import { AFF, garde } from './affichage.js'; import { REEL, numeroVille } from './partie.js'; import * as M from './jeu.js'; import { J } from './jeu.js';
const CLE = 'portail3d.identifiant', FORME = /^[\w-]{16,64}$/, PAUSE = 30e3, permis = (() => { try { return REEL.extension && !/localhost/.test(location.ancestorOrigins?.[0] || '') ? JSON.stringify(chrome.runtime.getManifest().content_security_policy) : ''; } catch { return ''; } })();
const lisCle = () => { try { return localStorage.getItem(CLE) || ''; } catch { return ''; } }, metsCle = (v) => { try { if (v) localStorage.setItem(CLE, v); else localStorage.removeItem(CLE); } catch { /* navigation privée */ } };
// Fata Morgana reçoit la case. Gest'Hordes ne reçoit que l'identifiant : il relit lui-même la carte auprès du jeu.
const SITES = {
  partageFata: { nom: 'Fata Morgana', hote: 'fatamorgana.md26.eu', url: 'https://fatamorgana.md26.eu/mho', corps: (k, c) => JSON.stringify({ userKey: k, mapId: c.ville, x: c.x, y: c.y, nbrKill: c.tues }), recu: () => '' },
  partageGest: { nom: 'Gest’Hordes', hote: 'gesthordes.fr', url: 'https://gesthordes.fr/majScript', corps: (k) => new URLSearchParams({ key: k }).toString(), recu: async (r) => { const d = await r.json(); return d?.retour === 1 ? '' : 'a refusé l’envoi'; } },
};
const liste = () => Object.entries(SITES).filter(([, s]) => permis.includes(s.hote)), choisis = () => liste().filter(([k]) => AFF[k]).map(([, s]) => s);
export const partagePossible = () => liste().length > 0, partageActif = () => choisis().length > 0; export let tourPartage = 0;
let enCours = false, quand = 0;
async function envoieA(s, cle, c) {
  try { const r = await fetch(s.url, { method: 'POST', body: s.corps(cle, c), headers: { 'content-type': 'application/x-www-form-urlencoded' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }); return r.ok ? await s.recu(r) : 'a refusé l’envoi'; } catch (e) { console.info(s.nom, ':', e.name); return 'n’a pas confirmé l’envoi'; }
}
async function envoie(apres) {
  const S = choisis(), cle = lisCle(), q = M.carte.get(`${J.x},${J.y}`), c = { ville: numeroVille(), x: J.x, y: J.y, tues: q?.morts || 0 }; if (enCours || !S.length) return; if (!cle) return refus('Donnez d’abord votre identifiant externe, dans « Affichage ».'); if (J.lieu !== 'dehors' || !(J.x || J.y) || !c.ville) return refus('Vous n’êtes sur aucune case à partager.');
  if (Date.now() - quand < PAUSE) return refus('Déjà envoyé : réessayez dans quelques secondes.'); quand = Date.now(); enCours = true; tourPartage++; apres();
  try { const R = await Promise.all(S.map((s) => envoieA(s, cle, c))), bon = S.filter((_, i) => !R[i]).map((s) => s.nom); if (bon.length) dit(`Case envoyée à ${bon.join(' et ')}.`); S.forEach((s, i) => { if (R[i]) refus(`${s.nom} ${R[i]}.`); }); } finally { enCours = false; tourPartage++; apres(); }
}
// Le bouton, dans le carton de la case, dehors
export function blocPartage(apres) {
  const S = choisis(); if (!S.length) return null; const b = bouton(enCours ? 'Envoi…' : 'Envoyer cette case', () => envoie(apres), { i: 'y_small_world', c: 'mini' }); b.disabled = enCours; b.title = `Envoyer cette case à ${S.map((s) => s.nom).join(' et ')}`; return div('fata-pied partage', el('span', 'fata-heure', 'vers ' + S.map((s) => s.nom).join(' et ')), b);
}
const DIT = { partageFata: 'Permettre l’envoi à Fata Morgana ? À chaque appui sur « Envoyer cette case », ce site de fans recevra votre identifiant externe, le numéro de la ville, la position de votre case et le nombre de zombies tués dessus. Avec cet identifiant, il peut lire votre partie auprès du jeu, comme si vous le visitiez depuis l’annuaire.', partageGest: 'Permettre l’envoi à Gest’Hordes ? À chaque appui sur « Envoyer cette case », ce site de fans recevra votre identifiant externe, et rien d’autre. Avec lui, il relira lui-même votre carte auprès du jeu, comme si vous le visitiez depuis l’annuaire.' };
// Les réglages, dans « Affichage »
export function partiePartage(coche, refait) {
  if (!partagePossible()) return null; const i = champ('Identifiant externe', lisCle(), 64, 'password'); i.autocomplete = 'off'; i.spellcheck = false;
  const note = () => { const v = i.value.trim(); if (v && !FORME.test(v)) return refus('Cet identifiant n’a pas la bonne forme.'); metsCle(v); dit(v ? 'Identifiant gardé dans ce navigateur.' : 'Identifiant effacé.'); };
  return partie('Partager ma case', null, liste().map(([k, s]) => coche(`Envoyer à ${s.nom}`, !!AFF[k], (v) => { if (!v) { AFF[k] = false; tourPartage++; return; } AFF[k] = false; refait(); confirme(DIT[k], () => { AFF[k] = true; tourPartage++; garde(); refait(); }, 'Permettre'); })),
    p('Votre identifiant externe se trouve dans le jeu : « Votre âme », « Réglages », « Avancé ». Ne le donnez à personne d’autre.'), ajout(div('partage-cle'), [i, actions(bouton('Garder', note), bouton('Effacer', () => { i.value = ''; note(); }))]), petit('Rien ne part tout seul : seulement quand vous appuyez sur « Envoyer cette case », dehors.'));
}
