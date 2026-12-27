// Fata Morgana (https://fatamorgana.md26.eu), la carte partagée faite par des fans : ce que ses joueurs ont noté sur les cases, affiché dans le portail.
// Éteint au départ. Une fois permis par le joueur, le portail demande l'export public de la ville : seul le numéro de la ville part, sans cookie ni nom, et rien n'y est jamais écrit.
// De la réponse on ne garde que les cases, en mémoire : ni pseudos, ni positions, ni âmes.
import { $, el, div, petit, img, bouton, bulle, partie, confirme, ajout, refus } from './ui.js'; import { OBJETS } from './objets-images.js'; import EPUISE from '../assets/jeu/images/small_nogather.gif'; import { AFF, garde } from './affichage.js'; import { REEL, numeroVille, signale } from './partie.js'; import { blocPartage, partageActif, tourPartage } from './partage.js'; import * as M from './jeu.js'; import { J } from './jeu.js';
const SITE = 'https://fatamorgana.md26.eu', MIN = 20e3; let cases = null, pour = 0, quand = 0, enCours = null, souci = '', tour = 0; const vues = new Set();
// La version du magasin n'a pas l'adresse de Fata Morgana dans ses sites permis : la fonction n'y existe pas
const possible = (() => { try { return REEL.extension && !/localhost/.test(location.ancestorOrigins?.[0] || '') && /fatamorgana\.md26\.eu/.test(JSON.stringify(chrome.runtime.getManifest().content_security_policy)); } catch { return false; } })();
export const fataPossible = () => possible, carteFata = () => `${SITE}/map/${numeroVille()}`;
const texte = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n), entier = (v) => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0);
const date = (u) => { const t = u && typeof u === 'object' ? +u.time * 1000 : Date.parse(u ?? ''); return Number.isFinite(t) && t > 0 ? t : 0; };
// L'export de Fata Morgana → Map « x,y » dans les coordonnées du jeu (la ville en 0,0, le nord vers le haut). Tout y est vérifié : ce sont des données d'inconnus
export function lisExport(d) {
  const t = d?.town_info, X = +t?.tx, Y = +t?.ty, C = new Map(); if (!Number.isInteger(X) || !Number.isInteger(Y) || !Array.isArray(d.town_maps)) throw new Error('réponse inattendue'); const fiches = (L) => new Map((Array.isArray(L) ? L : []).map((o) => [o.id, { n: texte(o.name_fr || o.name_en, 60), i: String(o.img || '').match(/^(?:item\/item_|ruin\/)(\w+)(?:\.\w+)*$/)?.[1] || '', l: !!o.heavy, def: o.cat === 'Armor' }])), noms = fiches(d.item_data), bats = fiches(d.building_data);
  for (const z of d.town_maps) { const maj = date(z.zone_update), note = texte(z.comment, 255), objets = (Array.isArray(z.items) ? z.items : []).filter((o) => noms.get(o.id)?.n && entier(o.count)).slice(0, 60).map((o) => ({ ...noms.get(o.id), casse: !!o.broken, k: entier(o.count) })).sort((a, b) => b.k - a.k), bat = z.building_type ? bats.get(z.building_type) : null; if (!maj && !note && !objets.length && !bat) continue; C.set(`${+z.x - X},${Y - +z.y}`, { note, noteA: date(z.comment_last_update), maj, z: entier(z.zombies), epuise: !!z.dried, bat, deblais: entier(z.building_digs), batVide: !!z.building_dried, objets }); }
  return C;
}
// Une demande part seulement quand le joueur appuie sur un bouton (« Afficher », « Lire les notes », « Actualiser ») : jamais toute seule
export function chercheFata() {
  const n = numeroVille(); if (!possible || !AFF.fata || !n || enCours) return enCours; if (n !== pour) { cases = null; quand = 0; souci = ''; pour = n; } if (Date.now() - quand < MIN) return null; quand = Date.now();
  return (enCours = (async () => { try { const r = await fetch(`${SITE}/towndata?town=${n}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }); if (r.status === 404) { cases = new Map(); souci = 'Cette ville n’est pas encore sur Fata Morgana.'; } else if (!r.ok) throw new Error(r.status); else { cases = lisExport(await r.json()); souci = ''; } } catch (e) { console.info('Fata Morgana :', e.message); souci = 'Fata Morgana ne répond pas pour l’instant.'; } finally { enCours = null; tour++; for (const f of [...vues]) f(); } })());
}
const heure = (t) => { if (!t) return ''; const d = new Date(t), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? `à ${h}` : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${h}`; };
const icone = (src) => { const i = el('img'); i.src = src; i.alt = ''; return i; };
const versCarte = () => { const a = el('a', 'bouton inline small'); a.href = carteFata(); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = 'Écrire une note sur Fata Morgana (nouvel onglet)'; return ajout(a, [img('y_edit'), el('span', '', 'Écrire')]); };
const lire = (apres) => { const lu = cases && pour === numeroVille(), b = bouton(lu ? 'Actualiser' : 'Lire les notes', () => { if (!chercheFata()) return refus('C’est tout frais : réessayez dans quelques secondes.'); apres(); }, { i: lu ? 'y_refresh' : 'y_search', c: 'mini' }); b.disabled = !!enCours; return b; };
const tuile = (ic, t, c = '') => div('tuile ' + c, ic instanceof Node ? ic : img(ic), el('span', '', t));
// Un objet au sol : la case d'inventaire du jeu, son nom au survol
const objetFata = (o) => { const li = el('li', `item ${o.l ? 'bg-heavy' : 'bg-light'}${o.k > 1 ? ' counted' : ''}${o.def ? ' defense' : ''}${o.casse ? ' broken' : ''}`), im = () => (OBJETS[o.i] ? icone(OBJETS[o.i]) : img('o_' + o.i)), n = o.n + (o.casse ? ' (cassé)' : ''); li.append(ajout(el('span', 'item-icon'), [im()])); if (o.k > 1) li.append(el('span', '', o.k)); li.setAttribute('aria-label', n + (o.k > 1 ? ` × ${o.k}` : '')); return bulle(li, () => ajout(el('h1', 'flex right large-gap'), [n, im()]), 'item') || li; };
// Tout ce que l'on sait d'une case, en images : zombies, fouille, bâtiment, note, objets au sol
const contenu = (q, apres) => {
  const pied = (...n) => div('fata-pied', el('span', 'fata-heure', ''), n, lire(apres), versCarte());
  if (!q) { const lu = cases && pour === numeroVille(); return [div('fata-vide', img(enCours ? 'y_recent' : souci ? 'g_small_warning' : lu ? 'g_small_view' : 'y_small_world'), el('span', '', enCours ? 'Lecture de Fata Morgana…' : souci || (lu ? 'Rien de noté sur cette case.' : 'Voyez ce que les joueurs ont noté dans cette ville.'))), pied()]; }
  const b = pied(), t = Math.max(q.maj, q.noteA); if (t) ajout(b.firstChild, [`relevé ${heure(t)}`]);
  return [
    div('fata-tuiles', q.maj ? tuile('g_small_zombie', q.z ? `${q.z} zombie${q.z > 1 ? 's' : ''}` : 'Aucun zombie', q.z ? 'danger' : 'calme') : null, q.epuise ? tuile(icone(EPUISE), 'Zone épuisée') : null, q.bat ? tuile(q.bat.i === 'unknown' ? 'c_small_dig' : 'r_' + q.bat.i, q.bat.n + (q.batVide ? ' (vide)' : ''), 'bat') : q.batVide ? tuile('g_home', 'Bâtiment vide') : null, q.deblais ? tuile('c_small_dig', `${q.deblais} déblaiement${q.deblais > 1 ? 's' : ''}`) : null),
    q.note ? div('note-fata', img('g_small_talk'), el('span', '', q.note)) : null,
    q.objets.length ? ajout(el('ul', 'inventory inventory-react desert'), [el('li', 'title', 'Au sol'), q.objets.map(objetFata)]) : null, souci ? petit(souci) : null, b];
};
export const regleFata = (v, apres) => { if (!v) { AFF.fata = false; cases = null; quand = 0; garde(); return apres?.(); } confirme('Afficher les notes de Fata Morgana ? Le portail demandera à fatamorgana.md26.eu ce que ses joueurs ont noté dans votre ville. Ce site reçoit le numéro de la ville et, comme tout site visité, votre adresse IP. Rien d’autre n’est envoyé, et vous pourrez l’éteindre dans « Affichage ».', () => { AFF.fata = true; garde(); chercheFata(); apres?.(); }, 'Afficher'); };
// La partie « Fata Morgana » de la fiche d'une case
export function partieFata(c) {
  if (!possible || !numeroVille()) return null; const b = div('fata'), peint = () => { if (b.parentNode && !b.isConnected) return vues.delete(peint); b.replaceChildren(); ajout(b, AFF.fata ? contenu(cases?.get(`${c.x},${c.y}`), peint) : [div('fata-vide', img('y_small_world'), el('span', '', 'Les notes que d’autres joueurs ont laissées sur cette carte partagée, faite par des fans.')), div('fata-pied', el('span', 'fata-heure', ''), bouton('Afficher les notes', () => regleFata(true, peint), { i: 'g_small_view', c: 'mini' }))]); };
  vues.add(peint); peint(); return partie('Fata Morgana', null, b);
}
// Dehors, dans une vraie partie : un petit carton pour la case où l'on est, puisque le panneau est la page du jeu
let carton = null, cle = '', plie = false, ditOff = null; export function suisFata(vu) {
  { const off = possible && !AFF.fata; if (off !== ditOff) signale({ quoi: 'fata', off: ditOff = off }); }      // la bulle de l'annuaire (extension/annuaire.js)
  vu &&= possible && (AFF.fata || partageActif()) && !!(J.x || J.y); const lu = cases && pour === numeroVille(), k = vu ? [J.x, J.y, tour, !!enCours, !!lu, AFF.fata, AFF.partageFata, AFF.partageGest, tourPartage].join() : ''; if (k === cle) return; cle = k; if (!vu) { if (carton) carton.hidden = true; return; } if (!carton) { carton = div('carton-fata fata cadre'); document.body.insertBefore(carton, $('#mention')); }
  carton.hidden = false; carton.replaceChildren(); const titre = el('button', 'fata-titre'); titre.title = plie ? 'Déplier' : 'Replier'; titre.setAttribute('aria-expanded', !plie); titre.onclick = () => { plie = !plie; cle = ''; }; ajout(titre, [img('g_map_pin'), el('b', '', AFF.fata ? 'Fata Morgana' : 'Partager'), el('span', '', M.nomCase({ x: J.x, y: J.y })), el('i', plie ? 'plie' : '')]); ajout(carton, [titre, plie ? null : [AFF.fata ? contenu(lu ? cases.get(`${J.x},${J.y}`) : null, () => { cle = ''; }) : null, blocPartage(() => { cle = ''; })]]);
}
