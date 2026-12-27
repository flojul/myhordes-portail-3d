// La vraie partie, : lit les pages du jeu et remplit l'état que la démo invente.
// Un seul point de passage (lit) pour toutes les requêtes ; rien n'est jamais envoyé au jeu d'autre que des lectures.
import * as M from './jeu.js';
import { J, T, O, CH, carte, cle, banque, citoyens, hache } from './jeu.js';
import D from './jeu.json';
import NOMS from './noms.json';      // chantiers et bâtiments : nom français -> anglais, allemand, espagnol, tels que dans les fichiers de traduction du jeu
import { G } from './images.js';
import { nommeVille } from './donnees.js';
import { DEHORS, lisDehors, villeAffichee } from './dehors.js';
const mode = document.querySelector('meta[name="partie"]')?.content; export const REEL = { actif: !!mode, extension: mode === 'extension', nom: '', requetes: 0, durees: [] };

/* ---------- Extension : le portail vit dans un cadre au-dessus de la page du jeu et passe par son pont (extension/pont.js) ---------- */
const JEU = REEL.extension ? location.ancestorOrigins?.[0] || new URL(document.referrer).origin : '', demandes = new Map(); let numero = 0;
if (REEL.extension) addEventListener('message', (e) => { if (e.source !== parent || e.origin !== JEU || e.data?.portail3d !== 1) return; if (e.data.id) { demandes.get(e.data.id)?.(e.data); demandes.delete(e.data.id); } else if (e.data.quoi === 'change') change(e.data); else if (e.data.quoi === 'explore') REEL.image?.(e.data); else if (e.data.quoi === 'sexe') retientSexe(+e.data.visite, e.data.sexe); else REEL.recu?.(e.data); });
export const auPont = (m) => new Promise((f) => { const id = ++numero; demandes.set(id, f); parent.postMessage({ portail3d: 1, id, ...m }, JEU); });
export const signale = (m) => { if (REEL.extension) parent.postMessage({ portail3d: 1, ...m }, JEU); };
const image = (u) => (JEU && u ? new URL(u, JEU).href : u);
// Le lieu ouvert dans la page du jeu, tel qu'elle l'affiche : c'est là que sont la carte et les registres
const VISITE = { banque: 'bank', chantiers: 'constructions', carte: 'door', ciel: 'door', porte: 'door', atelier: 'workshop', maison: 'house/dash', puits: 'well' }, GENRE = { bank: 'banque', constructions: 'chantier', door: 'porte', workshop: 'atelier', well: 'puits', 'house/dash': 'maison' }; let vue = null;
async function visite(lieu) { const r = await auPont({ quoi: 'visite', lieu: 'town/' + lieu }); if (r.statut !== 200) throw Object.assign(new Error(`${lieu} : ${r.erreur || r.statut}`), { statut: r.statut }); vue = { lieu, t: Date.now(), d: new DOMParser().parseFromString(r.corps, 'text/html') }; await LIT.registre(); connus.add('registre'); }
const affiche = (lieu) => (vue && (!lieu || vue.lieu === lieu) && Date.now() - vue.t < 8000 ? vue.d : null);
function carteAffichee(d) {
  const Z = [...d.querySelectorAll('hordes-map .zone')], place = (z) => [parseInt(z.style.gridColumnStart, 10), parseInt(z.style.gridRowStart, 10)], ville = Z.find((z) => z.classList.contains('town')); if (!ville) throw new Error('carte illisible'); const [cx, cy] = place(ville), zones = [], geo = { x0: 0, x1: 0, y0: 0, y1: 0 };
  for (const z of Z) {
    const [a, b] = place(z), x = a - cx, y = cy - b, c = z.classList, ruine = c.contains('ruin'); geo.x0 = Math.min(geo.x0, x); geo.x1 = Math.max(geo.x1, x); geo.y0 = Math.min(geo.y0, y); geo.y1 = Math.max(geo.y1, y); if (c.contains('unknown') && !ruine) continue;
    const o = { x, y }, n = (re) => { const m = z.className.match(re); return m ? +m[1] : undefined; }; if (!c.contains('unknown')) o.t = !c.contains('past'); o.d = n(/danger-(\d)/); const k = z.querySelector('.count'); if (k) o.z = nb(txt(k)); const g = z.querySelector('.tag')?.className.match(/tag-(\d+)/); if (g) o.tg = +g[1];
    if (ruine) o.r = { n: txt(d.getElementById(z.getAttribute('aria-describedby'))?.querySelector('.cell.rw-12.bold')), b: c.contains('buried') }; zones.push(o);
  } return { geo, zones };
}
// La carte telle que le jeu la donne. Une case déjà connue garde son objet : ses zombies et ses corps y sont attachés.
function poseCarte(r) {
  const g = r.geo, Z = new Map(r.zones.map((z) => [cle(z.x, z.y), z])); REEL.geo = g; const B = new Map(D.batiments.map((b) => [plat(b.n), b])), m = new Map(M.BATS.map((b) => [plat(b[2]), b[3]]));
  for (let y = g.y0; y <= g.y1; y++) for (let x = g.x0; x <= g.x1; x++) {
    const z = Z.get(cle(x, y)), n = z?.r && (x || y) ? enFrancais(z.r.n) : '', b = n && (B.get(plat(n)) || { n, i: '', de: 0, a: 0, x: z.r.e ? 1 : 0, q: '', o: [] });
    const av = carte.get(cle(x, y)), n0 = { x, y, z: z?.z ?? [0, 2, 4, 8, 12][z?.d] ?? 0, exact: z?.z != null || (!x && !y), danger: z?.d, etat: z ? z.t ? 'vue' : 'passee' : 'inconnue', epuise: z?.tg === 5, bat: b ? { ...b, m: m.get(plat(n)) || 'r_maison', sable: z.r.b ? 1 : 0, vide: false } : null, marque: z?.tg && z.tg !== 5 ? M.MARQUES[1] : '' }; if (av) Object.assign(av, n0); else carte.set(cle(x, y), { ...n0, morts: 0, fouilles: 0, sol: [], camp: 0, chat: [], fouilleA: -99 });
  }
  if (!carte.has('0,0')) carte.set('0,0', { x: 0, y: 0, z: 0, etat: 'vue', sol: [], chat: [], marque: '', bat: null });
}
const CACHE = 'portail3d.partie', garde = (() => { try { return JSON.parse(localStorage.getItem(CACHE)) || {}; } catch { return {}; } })(), retiens = () => { try { localStorage.setItem(CACHE, JSON.stringify(garde)); } catch { /* sans mémoire, on relira */ } };
let pour = 'chargement', file = 0; const attente = [];
async function lit(chemin, page) {                // trois lectures à la fois au plus
  if (file >= 3) await new Promise((f) => attente.push(f)); file++; REEL.requetes++;
  try { if (REEL.extension) { const r = await auPont({ quoi: 'lit', methode: page ? 'POST' : 'GET', chemin }); if (r.statut !== 200) throw Object.assign(new Error(`${chemin} : ${r.erreur || r.statut}`), { statut: r.statut }); return page ? new DOMParser().parseFromString(r.corps, 'text/html') : JSON.parse(r.corps); }
    const r = await fetch(chemin, page ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-pour': pour }, body: '{}' } : { headers: { accept: 'application/json', 'x-pour': pour } }); if (!r.ok) throw Object.assign(new Error(`${chemin} : ${r.status}`), { statut: r.status }); return page ? new DOMParser().parseFromString(await r.text(), 'text/html') : await r.json(); } finally { file--; attente.shift()?.(); }
}
const page = async (p) => affiche(p) || lit('/jx/town/' + p, true), json = (p) => lit('/rest/v1/game/' + p), txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim(), nb = (s) => parseInt(String(s).replace(/[^\d-]/g, ''), 10) || 0;
const plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
// Le jeu parle la langue du joueur : on retrouve le nom français, celui de nos données
const parNom = (L) => new Map(Object.entries(L).flatMap(([n, T]) => [n, ...T].map((x) => [plat(x), n]))), BATIMENTS = parNom(NOMS.batiments), CHANTIERS = parNom(NOMS.chantiers), enFrancais = (n) => BATIMENTS.get(plat(n)) || n;

/* ---------- Correspondances : numéros du jeu -> nos clés (lues une fois par version du jeu, puis gardées) ---------- */
const parIcone = new Map(Object.entries(O).map(([k, d]) => [d.i, k])), icone = (u) => decodeURIComponent(u).match(/\/(?:item\/item_|building\/|ruin\/|icons\/|status\/|roles\/|professions\/|home\/)([^/]+?)(?:\.[0-9a-f]{8})?\.\w+$/)?.[1] || '';
const cleObjet = (i, n, url) => { let k = parIcone.get(i); if (!k) { k = i + '_#00'; O[k] = { n: n || i, i, c: 'Misc', l: 0, d: 0 }; parIcone.set(i, k); } if (url && !G['o_' + i]) G['o_' + i] = image(url); return k.replace('_#00', ''); };
async function noms(genre, ids) {
  const C = (garde[genre] ||= {}), M0 = [...new Set(ids)].filter((i) => !C[i]); if (M0.length) { const r = await json(`data/${genre}?ids=${M0.join(',')}`); for (const x of r.data) C[x.id] = genre === 'items' ? [x.name, icone(x.icon), x.icon, x.heavy, x.desc] : [x.name, x.identifier, x.icon, x.defense]; retiens(); } return C;
}
async function inventaire(id, L, max) { if (!id) return; const r = await json('inventory/' + id), I = [...(r.items || []), ...(r.categories || []).flatMap((c) => c.items)], N = await noms('items', I.map((x) => x.p)); L.length = 0; for (const x of I) { const [n, i, u, , q] = N[x.p], k = cleObjet(i, n, u); if (q) (O[k] || O[k + '_#00']).q = q; M.ajoute(L, k, x.c); } if (max && r.size) J[max] = r.size; }

/* ---------- Lectures ---------- */
const ids = { sac: 0, coffre: 0 };
function entete(d) { if (!d.querySelector('ul.status')) return; const b = d.querySelector('ul.ap b[data-value]'); if (b) { J.pa = +b.dataset.value; J.paMax = nb(txt(b.parentNode.querySelector('em'))) || 6; } const s = d.querySelector('#header-rucksack-items'); if (s) ids.sac = +s.dataset.id; const E = [...d.querySelectorAll('ul.status li.status > img:not(.alt-hunger-bar)')], S = E.map((i) => icone(i.getAttribute('src'))); const tip = (e) => { const t = e?.querySelector('.tooltip') || (e?.getAttribute('aria-describedby') && d.getElementById(e.getAttribute('aria-describedby'))); if (!t || !txt(t)) return ''; const c = t.cloneNode(true); c.querySelectorAll('.alt-hunger-bar').forEach((q) => q.remove()); return c.innerHTML; };
  // Goule : sa propre faim, comme dans le bandeau du jeu. Affichée à l'écran, jamais gardée ni envoyée.
  const g = d.querySelector('ul.status li.status-ghoul'), gb = g?.querySelector('.ghoul-hunger-bar'), gm = g?.querySelector('.ghoul-message'), nom = g && [...g.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); J.faim = gb ? { v: Math.min(100, nb(gb.getAttribute('style')) || 0), mort: txt(gm), nom: nom?.textContent.trim() || 'Voracité :', aide: tip(g), alerte: gm && image(gm.querySelector('img').getAttribute('src')) } : null; J.etats = E.map((i) => [image(i.getAttribute('src')), i.alt, tip(i.closest('li')), icone(i.getAttribute('src'))]); J.bullePA = tip(b?.closest('.link')); J.points = ['bp', 'pm', 'sp'].flatMap((c) => { const u = d.querySelector(`.ulcont ul.${c}`), v = u?.querySelector('b[data-value]'); return v ? [[c, +v.dataset.value, nb(txt(u.querySelector('em'))), tip(u.parentNode)]] : []; }); J.terreur = S.includes('status_terror'); J.ivre = S.includes('status_drunk') || S.includes('status_hungover'); J.bu = S.includes('status_hasdrunk'); J.mange = S.includes('status_haseaten'); J.blesse = +(S.find((x) => /^status_wound\d/.test(x))?.slice(12, 13) || 0); }
const LIT = {
  async ville() {
    const d = await page('dashboard'); entete(d); const h = d.querySelector('.town-header'); if (h) { nommeVille(REEL.nom = txt(h.querySelector('b'))); J.jour = nb(txt(h.querySelector(':scope > span'))) || J.jour; }
    const s = [...(d.querySelector('ul.overview-list')?.children || [])].map((x) => x.querySelector('strong')); REEL.portes = !!s[1]; if (s[1]) { T.porte = s[1].classList.contains('warning') ? 1 : 0; if (s[2]) T.eau = nb(txt(s[2])); }   // seulement en mode expert
    T.defense = nb(txt(d.querySelector('.dashboard .row > .cell span.counter'))); const a = txt(d.querySelector('.attack-estimation span.counter')).match(/(\d[\d\s]*)\D+?(\d[\d\s]*)/); T.attaque = a ? [nb(a[1]), nb(a[2])] : [0, 0]; T.estimations = a ? 1 : 0;
    // La liste des tâches telle que le jeu la donne : texte, fait ou non, lieu
    J.taches = [...d.querySelectorAll('ul.overview-checklist > li')].map((x) => [txt(x), x.classList.contains('checked'), (x.getAttribute('x-ajax-href') || '').split('/jx/town/')[1] || '']); const vu1 = (l) => J.taches.find((x) => x[2] === l)?.[1]; J.estime = !!vu1('watchtower'); J.pris = vu1('well') ? 1 : 0;
  },
  sac: () => inventaire(ids.sac, J.sac, 'sacMax'),
  // Puits : lu sur la page du jeu que l'on vient d'ouvrir, sans autre requête
  async puits() { const d = affiche('well'), w = d?.querySelector('.well'); if (!w) throw new Error('Puits illisible'); entete(d); T.eau = w.querySelector('.water') ? nb(txt(w.querySelector('.overlay'))) : 0; const b = d.querySelector('button[data-fetch-method="get"]'); J.puits = { peut: !!b && !b.disabled }; },
  // Tour de guet : ce que dit la page du jeu, jamais un calcul du portail
  async tour() {
    const d = await page('watchtower'); entete(d); const B = d.querySelector('.block.watchtower'); if (!B) throw new Error('Tour de guet illisible');
    const lu = (b, n) => { const e = b?.querySelector(`[x-contain-prediction="${n}"]`), m = txt(e).match(/(\d[\d\s]*)\D+?(\d[\d\s]*)/), q = b?.querySelector('.watchtower-prediction-text'), x = b?.querySelector(`[x-predict-attack="${n}"]`); return { ab: m && [nb(m[1]), nb(m[2])], q: q ? nb(txt(q)) : null, bouton: !!x, peut: !!x && !x.disabled, mots: [...(b?.querySelectorAll('.row > .cell') || [])].filter((c) => !c.querySelector('button, [x-contain-prediction], .watchtower-prediction')).map(txt).filter(Boolean) }; };
    T.tour = [lu(B, 0), lu(B.nextElementSibling, 1)]; J.estime = !T.tour[0].peut; if (T.tour[0].ab) { T.attaque = T.tour[0].ab; T.estimations = 1; }
  },
  async maison() { const d = await page('house/dash'); entete(d); const j = d.querySelector('[data-day]'); if (j) J.jour = +j.dataset.day; ids.coffre = +d.querySelector('#home-inventory')?.dataset.inventoryBId || 0; const V = [...d.querySelectorAll('.dashboard .counter')].map((x) => nb(txt(x))); J.chezMoi = V.length > 1 ? V : null; await Promise.all([inventaire(ids.sac, J.sac, 'sacMax'), inventaire(ids.coffre, J.coffre, 'coffreMax')]); },
  async citoyens() {
    const d = await page('citizens'), L = []; entete(d);
    for (const e of d.querySelectorAll('.citizens-list > .row-flex')) {
      const u = e.querySelector('[x-citizen-id]'); if (!u) continue; const I = [...u.querySelectorAll(':scope > div:first-child img')].map((i) => i.getAttribute('src')), pro = I.find((s) => s.includes('/professions/')), mort = !!e.querySelector('.citizen-dead'), role = I.filter((s) => s.includes('/roles/')).map(icone)[0] || '', ou = [...(e.querySelector('.location')?.childNodes || [])].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '), xy = ou.match(/\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/);
      const c = { visite: +(e.querySelector('[x-ajax-href*="/town/visit/"]')?.getAttribute('x-ajax-href') || e.querySelector('[x-visit-path]')?.getAttribute('x-visit-path') || '').split('/town/visit/')[1] || 0, id: +u.getAttribute('x-citizen-id'), pseudo: txt(u.querySelector('.username')), moi: e.classList.contains('me'), vivant: !mort, enligne: !!e.querySelector('.citizen-online'), metier: icone(pro || '') in M.nomMetier ? icone(pro) : 'basic', role: /shaman/.test(role) ? 'shaman' : /guide/.test(role) ? 'guide' : /cata/.test(role) ? 'cata' : '', banni: I.some((s) => /banished/.test(s)), ailleurs: !mort && /^\s*(ja|yes|oui|s[ií])\s*$/i.test(ou), corps: mort && I.some((s) => /small_warning/.test(s)), recycle: I.some((s) => /home_recycled/.test(s)) ? 15 : 0, annonce: txt(u.querySelector('.cite')), dehors: xy ? [+xy[1], +xy[2]] : /portes|at gates|am stadttor|en el portal/i.test(ou) ? [0, 0] : null, coffre: [] };
      const niv = [...e.querySelectorAll('img')].map((i) => i.getAttribute('src')).find((s) => s.includes('/home/home_lv')); if (niv) c.niveau = +niv.match(/home_lv(\d)/)[1];
      for (const i of u.querySelector('.tooltip ul.inventory')?.querySelectorAll('li.item img') || e.querySelectorAll('ul.inventory li.item img')) M.ajoute(c.coffre, cleObjet(icone(i.getAttribute('src')), i.alt, i.getAttribute('src'))); L.push(c);
    } return L;
  },
  async chantiers(memoire) {
    const L = memoire || Object.values((await json('town/core/building/list')).buildings || {}), N = await noms('buildings', L.map((b) => b.p)), P = new Map(CH.map((k) => [k.n, k])), I = new Map(CH.map((k) => [k.i, k])); REEL.inconnus = [];
    CH.forEach((k) => { k.fait = 0; k.connu = false; k.plan ||= 1; k.niv = 0; k.reco = 0; k.votes = 0; });
    for (const b of L) { const [n, i] = N[b.p], k = P.get(CHANTIERS.get(plat(n))) || I.get(i); if (!k) { REEL.inconnus.push(n); continue; } k.connu = true; k.jeu = b.i; k.niv = b.l; if (b.c) k.fait = k.pa; else { k.pa = b.a[1]; k.fait = b.a[0]; } if (b.v) k.reco = 1; } listeCh = L;
  },
  async banque() { garde.banque ||= {}; const v = REEL.nom; if (!garde.banque[v]) { const d = await page('bank'); garde.banque[v] = +d.querySelector('[data-inventory-b-type="bank"]')?.dataset.inventoryBId; retiens(); } await inventaire(garde.banque[v], banque); },
  async porte() { const d = await page('door'); entete(d); T.porte = d.querySelector('.town-banner-door-open') ? 1 : 0; },
  async carte() { poseCarte(REEL.extension ? carteAffichee(affiche('door') || (await visite('door'), vue.d)) : await json('map/satellite/map')); },
  async registre() {
    if (REEL.extension) { const d = affiche(), g = GENRE[vue?.lieu]; if (!d || !g) return; const L = [...d.querySelectorAll('hordes-log .log-entry')].map((e) => ({ h: txt(e.querySelector('.log-part-time')), g, t: e.querySelector('.log-part-entry-hidden') ? 'Entrée raturée.' : txt(e.querySelector('.container')) })), R = [...M.REG.filter((e) => e.g !== g), ...L.reverse()].sort((a, b) => a.h.localeCompare(b.h)); M.REG.splice(0, M.REG.length, ...R); return; }
    const r = await json('log/town'), g = { 1: 'citoyens', 2: 'banque', 4: 'chantier', 5: 'atelier', 6: 'porte', 7: 'puits', 9: 'nuit', 10: 'maison' }, d = document.createElement('div'); M.REG.length = 0; for (const e of [...r.entries].reverse()) { d.innerHTML = ''; const x = new DOMParser().parseFromString(e.text || '', 'text/html'); if (e.day === J.jour) M.REG.push({ h: e.timestring, g: g[e.type] || 'citoyens', t: e.hidden ? 'Entrée raturée.' : txt(x.body) }); } },
};
let derniers = [], listeCh = [];
function installe(L) {                        // garde place, visage et animation de chacun ; ne change que ce que le jeu dit
  derniers = L; for (const c of citoyens) { const n = L.find((x) => x.id === c.jeu); if (!n) continue; const { id: _, moi: __, pseudo, ...r } = n; Object.assign(c, r, { cause: '', deco: 0 }); }
}
// Homme ou femme : réglé par chacun dans son compte. Inconnu, il reste tiré du pseudo (toujours le même pour un même joueur).
const sexes = (garde.sexes ||= {}), sexeDe = (n) => (n.moi ? garde.sexeMoi?.s : sexes[n.visite || n.id]) || (hache(n.pseudo) & 1 ? 'f' : 'm');
function retientSexe(id, s) { if (!id || !/^[mf]$/.test(s) || sexes[id] === s) return; sexes[id] = s; retiens(); const c = citoyens.find((q) => (q.visite || q.jeu) === id); if (c && c.sexe !== s) REEL.change(c, s); }
export async function lisMonSexe() { const g = garde.sexeMoi, c = citoyens.find((q) => q.nom === 'Vous'); if (!REEL.extension || !c || (g && g.p === c.pseudo && Date.now() - g.t < 6048e5)) return; const r = await auPont({ quoi: 'pronom' }); if (r.statut !== 200) return; garde.sexeMoi = { s: r.sexe, p: c.pseudo, t: Date.now() }; retiens(); if (r.sexe && c.sexe !== r.sexe) REEL.change(c, r.sexe); }      // une lecture par semaine au plus
export function peupleReel(slots) { derniers.sort((a, b) => b.moi - a.moi || a.id - b.id).slice(0, slots.length).forEach((n, i) => { const { id, moi, pseudo, ...r } = n; citoyens.push({ ...slots[(i * 11 + 3) % slots.length], id: i, jeu: id, nom: moi ? 'Vous' : pseudo, pseudo, sexe: sexeDe(n), niveau: 1, veille: false, ruine: n.vivant ? '' : 'b', cause: '', plaintes: 0, blesse: false, deco: 0, ...r }); }); }

/* ---------- Chargement, puis relectures ---------- */
export async function charge() { try { await chargeTout(); } catch (e) { console.info(e.message); throw new Error([403, 409].includes(e.statut) ? 'Le jeu ne donne pas accès à la ville : votre citoyen est peut-être dehors, mort, sans ville, ou la gazette du matin n’est pas encore lue. Ouvrez la page du jeu.' : 'Le jeu ne répond pas. Réessayez plus tard.'); } }
async function chargeTout() {
  M.FORUM.length = 0; M.MP.length = 0; M.EXPE.length = 0; M.GAZ.length = 0; for (const k in M.HIST) delete M.HIST[k]; Object.assign(J, { annonce: '', mot: '', motDe: '', roles: {}, plaintes: 0, am: Object.fromEntries(Object.keys(J.am).map((k) => [k, 0])) }); Object.assign(T, { eau: null, temp: 0, decharge: 0, ame: 0 });
  // Seulement ce que la ville 3D montre ; le coffre, le registre et le reste attendent qu'on ouvre leur page.
  // La carte, comme dans le jeu, n'est lue qu'en ouvrant la porte ou la carte.
  if (REEL.extension) M.REG.length = 0; const t0 = performance.now(), mesure = (k) => { const t = performance.now(); return lecture(k).then((r) => { REEL.durees.push([k, Math.round(performance.now() - t)]); return r; }, (e) => { REEL.durees.push([k, Math.round(performance.now() - t), e.statut || e.message]); throw e; }); };
  if (REEL.extension) { const p = await auPont({ quoi: 'ici' }); REEL.ouvertDedans = EXPLORE.test(p.chemin || ''); if (DEHORS.test(p.chemin || '') || REEL.ouvertDedans) return chargeDehors(new DOMParser().parseFromString(p.corps, 'text/html')); if (p.corps) noteVille(new DOMParser().parseFromString(p.corps, 'text/html')); }
  // Sans la ville ni ses citoyens, rien à montrer ; le reste peut manquer : il sera relu en ouvrant son lieu
  const manque = [], sansFaute = (k, vide) => mesure(k).catch((e) => { if ([403, 409].includes(e.statut)) throw e; console.info(e.message); vide(); manque.push(k); });
  pour = 'ouverture'; await mesure('ville'); { carte.clear(); carte.set('0,0', { x: 0, y: 0, z: 0, etat: 'vue', sol: [], chat: [], marque: '', bat: null }); } derniers = (await Promise.all([mesure('citoyens'), sansFaute('chantiers', videChantiers), sansFaute('sac', () => { J.sac.length = 0; }), sansFaute('banque', () => { banque.length = 0; }), REEL.extension || mesure('carte'), REEL.portes || sansFaute('porte', () => {})]))[0]; REEL.manque = manque; REEL.durees.push(['total', Math.round(performance.now() - t0)]); const d = new Date(); J.heure = d.getHours() + d.getMinutes() / 60; pour = 'autre'; if (!manque.length) retiensVille();
}
/* ---------- Dehors : la case, telle que la page du jeu l'affiche. Aucune requête : tout est déjà à l'écran ---------- */
// Dehors, le jeu ne donne plus la ville. On garde donc, dans ce navigateur seulement, la dernière vue : maisons, chantiers, banque.
const SANS_ETAT = { campe: false, creuse: false, attend: false, mene: false, terreur: false, ivre: false, blesse: 0 }, videChantiers = () => { CH.forEach((k) => { k.fait = 0; k.connu = false; k.niv = 0; k.reco = 0; k.votes = 0; }); REEL.inconnus = []; };
let ville = null; export const numeroVille = () => ville?.id || 0; const noteVille = (d) => { ville = villeAffichee(d) || ville; langue = d.body.className.match(/\blang-(?:base-)?(de|en|es|fr)\b/)?.[1] || langue; return ville; };
const retiensVille = () => { if (!REEL.extension || !ville || !derniers.length) return; garde.ville = { id: ville.id, nom: REEL.nom, jour: J.jour, t: Date.now(), gens: derniers.map(({ coffre, ...c }) => c), chantiers: listeCh.map(({ p, l, c, a, v }) => ({ p, l, c, a, v })), banque: [...banque], T: { defense: T.defense, porte: T.porte, eau: T.eau } }; retiens(); };
async function chargeDehors(d) {
  noteVille(d); const g = garde.ville?.id === ville?.id ? garde.ville : null, date = new Date(); J.heure = date.getHours() + date.getMinutes() / 60; carte.clear(); banque.length = 0; T.attaque = [0, 0]; T.estimations = 0; REEL.portes = true;
  nommeVille(REEL.nom = ville?.nom || g?.nom || ''); if (g) { Object.assign(T, g.T); banque.push(...g.banque.filter(([k]) => O[k] || O[k + '_#00'])); derniers = g.gens.map((c) => ({ ...c, coffre: [] })); await LIT.chantiers(g.chantiers); } else { videChantiers(); derniers = [{ id: 0, moi: true, pseudo: '', vivant: true, enligne: true, metier: 'basic', role: '', dehors: null, coffre: [] }]; }
  REEL.sansVille = !g; J.jour = ville?.jour || g?.jour || J.jour; if (derniers.length < 2) { const v = lisDehors(d, icone); v?.gens.forEach((q, i) => derniers.push({ id: i + 1, pseudo: q.pseudo, moi: false, vivant: true, enligne: q.enligne, metier: q.metier in M.nomMetier ? q.metier : 'basic', role: '', dehors: [v.x, v.y], coffre: [] })); }
  REEL.enDehors = d;
}
const objetsVus = (L) => { const R = []; for (const o of L) M.ajoute(R, cleObjet(o.i, o.n, o.u), o.q); return R; };
let signeD = ''; const EXPLORE = /^beyond\/explore(\/|$)/;
function suisDehors(d) {
  const v = lisDehors(d, icone); if (!v) return; noteVille(d); entete(d); signe = signeDe(d); const s = JSON.stringify([v, J.pa, [...d.querySelectorAll('hordes-map .zone')].map((z) => z.className + txt(z.querySelector('.count'))).join().replace(/\s+/g, ' ')]); if (s === signeD && J.lieu === 'dehors') return REEL.recu?.({ quoi: 'lieu', chemin: 'beyond/desert' }); signeD = s;
  const av = { lieu: J.lieu, x: J.x, y: J.y, cache: J.cache, pa: J.pa }, k = cle(v.x, v.y), meme = av.lieu === 'dehors' && av.x === v.x && av.y === v.y, c0 = carte.get(k), a0 = c0 && { z: c0.z, morts: c0.morts, palier: c0.palier, pa: c0.pa }, dessin = (c) => c.etat + (c.bat ? c.bat.m + c.bat.sable : '') + (c.x === v.x && c.y === v.y ? '' : c.z), avant = new Map([...carte.values()].map((c) => [c, dessin(c)]));
  poseCarte(carteAffichee(d)); const c = carte.get(k); if (!c) return; Object.assign(c, { z: v.z, exact: true, etat: 'vue', morts: v.tues, epuise: v.epuise || c.epuise, bloque: v.bloque, creuse: v.creuse, palier: v.palier ?? c.palier ?? null, danger: undefined, pa: J.pa });
  if (v.ruine && !v.porte) { const b = c.bat || { n: enFrancais(v.ruine.nom) || 'Bâtiment', i: '', de: 0, a: 0, q: '', o: [], m: 'r_maison' }; c.bat = { ...b, sable: v.ruine.sable, vide: false }; }
  // Le jeu ne dit pas si un abri a été aménagé : on le devine quand les chances montent après avoir dépensé des PA sur place
  if (meme && a0?.palier != null && c.palier > a0.palier && a0.z === c.z && J.pa < a0.pa) c.camp++;
  if (v.sol) c.sol.splice(0, c.sol.length, ...objetsVus(v.sol)); if (v.sac) { J.sac.splice(0, J.sac.length, ...objetsVus(v.sac.L)); J.sacMax = v.sac.L.length + v.sac.libres; }
  const vus = new Map(v.gens.map((g) => [g.pseudo, g])); M.suite.length = 0; for (const q of citoyens) { if (q === M.moi()) continue; const g = vus.get(q.pseudo), la = q.dehors?.[0] === v.x && q.dehors?.[1] === v.y; if (g) { Object.assign(q, { dehors: [v.x, v.y], enligne: g.enligne, campe: g.campe, creuse: g.creuse, attend: g.attend, mene: g.mene, terreur: g.terreur, ivre: g.ivre, blesse: g.blesse }); if (g.suit) M.suite.push(q); if (g.campe && !c.camp) c.camp = 1; } else if (la) q.dehors = null; if (!g) Object.assign(q, SANS_ETAT); }
  Object.assign(J, { lieu: 'dehors', x: v.x, y: v.y, cache: v.cache, escorte: v.escorte && !v.mene, fuite: false }); M.moi().dehors = [v.x, v.y]; REEL.recu?.({ quoi: 'lieu', chemin: 'beyond/desert' });
  const change = [...carte.values()].some((q) => avant.get(q) !== dessin(q)); REEL.dehors?.({ sort: av.lieu === 'ville' && v.porte, pose: av.lieu !== 'dehors' && !v.porte, bouge: av.lieu === 'dehors' && !meme, tue: meme && a0 ? Math.max(0, Math.min(v.tues - a0.morts, a0.z - v.z)) : 0, zombies: !meme || a0?.z !== v.z || a0?.morts !== v.tues, carte: change });
}
// Des corps pour chaque zombie tué aujourd'hui sur la case : le jeu en affiche le nombre, pas la place
export function corpsVus(c) { const L = (c.corps ||= []); while (L.length > c.morts) L.pop(); for (let i = 0; L.length < c.morts; i++) if (!L.some((e) => e.i === i)) L.push({ i }); }
let enAttente = null; REEL.debut = () => { if (REEL.enDehors) { const d = REEL.enDehors; REEL.enDehors = null; if (REEL.ouvertDedans) { entete(d); signe = signeDe(d); REEL.explore(); } else suisDehors(d); } if (enAttente) { const m = enAttente; enAttente = null; change(m); } if (REEL.manque?.length) setTimeout(() => { const q = REEL.manque; REEL.manque = []; if (J.lieu === 'ville') relit(q, 'rattrapage').then(() => { REEL.apres?.(); retiensVille(); }, () => REEL.incomplet?.()); }, 4000); };
async function retourVille(d, lieu) {
  vue = { lieu, t: Date.now(), d };
  if (REEL.sansVille) return location.reload(); signeD = ''; noteVille(d); J.lieu = 'ville'; J.x = J.y = 0; J.cache = J.escorte = false; M.suite.length = 0; for (const q of citoyens) Object.assign(q, SANS_ETAT); M.moi().dehors = null; REEL.rentre?.(); for (const k of ['ville', 'citoyens', 'chantiers', 'banque']) vu[k] = 0;
  await relit(['ville', 'citoyens', 'chantiers', 'banque'], 'rentrer').catch((e) => console.info(e.message)); retiensVille();
}
// Même règle que le jeu : ouvrir une page la lit, et rien ne part tout seul. Aucune lecture sans geste du joueur.
const PAGE = { banque: ['banque', 'registre'], citoyens: ['citoyens'], chantiers: ['chantiers', 'registre'], carte: ['carte'], ciel: ['carte'], registre: ['registre'], apercu: ['ville'], porte: ['porte', 'registre'], tour: ['tour'], atelier: ['registre'], maison: ['maison', 'registre'], ...(REEL.extension && { puits: ['registre', 'puits'] }) }, vu = {}, connus = new Set();
export const jamaisLu = (k) => REEL.actif && !connus.has(k);
const lecture = (k) => { const av = vu[k]; vu[k] = Date.now(); return LIT[k]().then((r) => { connus.add(k); if (k === 'citoyens') installe(r); return r; }, (e) => { vu[k] = av; throw e; }); };
async function relit(q, p) { const v = REEL.extension && VISITE[p.replace('ouvrir ', '')]; if (v && !affiche(v)) await visite(v).catch((e) => console.info(e.message)); pour = p; const L = q.map(lecture); pour = 'autre'; await Promise.all(L); }
// Rend faux si le jeu n'a pas répondu ; un lieu lu il y a moins de dix secondes n'est pas relu (double clic, aller-retour).
export async function ouvreLieu(nom, apres) { const q = (REEL.actif && J.lieu !== 'ville' ? [] : PAGE[nom] || []).filter((k) => Date.now() - (vu[k] || 0) > 10000); if (!REEL.actif || !q.length) return true; try { await relit(q, 'ouvrir ' + nom); return true; } catch (e) { console.info(e.message); return false; } finally { apres(); } }
// La page du jeu a changé (lieu ouvert, action du joueur) : la ville 3D suit ce qu'elle affiche. On ne redemande au jeu que si c'est une nouvelle page ou si les PA ou le sac ont bougé.
let signe = ''; const signeDe = (d) => [...d.querySelectorAll('ul.ap, #header-rucksack-items img')].map((e) => e.getAttribute('src') || txt(e)).join(); const DE = { bank: 'banque', citizens: 'citoyens', constructions: 'chantiers', door: 'porte', workshop: 'atelier', dashboard: 'apercu', watchtower: 'tour', 'house/dash': 'maison', well: 'puits' };
// Le tableau de la place : les titres des sujets de la ville, vus la dernière fois que le joueur a ouvert le forum (extension/pont.js). Gardés dans ce navigateur, pour cette ville seulement.
// Avant cela, les quatre sujets que le jeu épingle dans toute ville neuve (GameFactory::createTown), dans la langue du joueur
const EPINGLES = { fr: ['Banque', 'Évolutions du jour', 'Atelier', 'Chantiers'], en: ['The Bank', 'Town Upgrades', 'Workshop', 'Construction Sites'], de: ['Bank', 'Verbesserung des Tages', 'Werkstatt', 'Konstruktionen'], es: ['El Almacén', 'Mejora del día', 'Taller', 'Construcciones'] }; let langue = 'fr';
export const affichesForum = () => (garde.forum && garde.forum.id === ville?.id ? garde.forum.L : EPINGLES[langue].map((t) => ({ t, ep: true })));
function retiensAffiches(L) { if (!ville || !Array.isArray(L) || !L.length) return; const N = L.slice(0, 12).map((s) => ({ t: String(s.t).slice(0, 90), ep: !!s.ep })); if (garde.forum?.id === ville.id && JSON.stringify(garde.forum.L) === JSON.stringify(N)) return; garde.forum = { id: ville.id, L: N }; retiens(); if (REEL.pret) REEL.affiche?.(); }
async function change({ chemin, neuf, corps, affiches }) {
  if (!REEL.pret && (DEHORS.test(chemin) || EXPLORE.test(chemin))) { enAttente = { chemin, neuf, corps }; return; } const d = new DOMParser().parseFromString(corps, 'text/html'); if (affiches) { noteVille(d); retiensAffiches(affiches); } if (EXPLORE.test(chemin)) { entete(d); signe = signeDe(d); return REEL.explore?.(); } /* dans un bâtiment : ruine-reelle.js, sans aucune lecture */ const revient = !!REEL.sortRuine; if (revient) await REEL.sortRuine(); if (DEHORS.test(chemin)) { suisDehors(d); return revient && REEL.recu?.({ quoi: 'revient' }); } if (REEL.pret && J.lieu !== 'ville' && /^town\//.test(chemin)) await retourVille(d, chemin.replace(/^town\//, ''));
  const lieu = chemin.replace(/^town\//, ''), s = signeDe(d); vue = { lieu, t: Date.now(), d }; entete(d); const agi = signe && s !== signe; signe = s;
  if (!REEL.pret) return; if (d.querySelector('hordes-log')) { await LIT.registre(); connus.add('registre'); } REEL.recu?.({ quoi: 'lieu', chemin });
  const q = (PAGE[DE[lieu]] || []).filter((k) => k !== 'registre' && (k !== 'porte' || !REEL.portes)); if (lieu === 'door') q.push('carte'); if (agi) q.push('sac'); if (neuf || agi) await Promise.all([...new Set(q)].map((k) => lecture(k).catch((e) => console.info(e.message)))); REEL.apres?.();
}
export const actualise = (nom, apres) => { if (REEL.actif && J.lieu !== 'ville') { apres?.(); return Promise.resolve(true); } const q = PAGE[nom] || ['ville', 'citoyens', 'chantiers']; for (const k of q) if (Date.now() - (vu[k] || 0) > 3000) vu[k] = 0; return PAGE[nom] ? ouvreLieu(nom, apres) : relit(q.filter((k) => !vu[k]), 'actualiser').then(() => true, () => false).finally(apres); };

/* ---------- Lecture seule : tout geste qui changerait l'état affiché est défait et le dit ---------- */
const photo = () => JSON.stringify([{ ...J, heure: 0 }, T, banque, CH.map((k) => [k.fait, k.niv, k.votes, k.reco]), M.FORUM.map((s) => s.m.length), M.MP.length, M.EXPE.length, citoyens.map((c) => [c.vivant, c.niveau, c.plaintes, c.banni, c.veille, c.coffre]), M.REG.length]);
export const protege = (f, refus) => (!REEL.actif ? f : (...a) => {
  const av = photo(), listes = [M.REG, M.MP, M.EXPE, M.FORUM, ...M.FORUM.map((s) => s.m)].map((l) => [l, [...l]]), n0 = new Set(document.querySelectorAll('#notifications > *')), r = f(...a); if (photo() === av) return r;
  const [j, t, b, c, , , , z] = JSON.parse(av), faux = CH.map((k) => k.fait); Object.assign(J, j, { heure: J.heure }); Object.assign(T, t); for (const [l, x] of listes) l.splice(0, l.length, ...x); banque.splice(0, banque.length, ...b); CH.forEach((k, i) => { [k.fait, k.niv, k.votes, k.reco] = c[i]; }); citoyens.forEach((q, i) => { [q.vivant, q.niveau, q.plaintes, q.banni, q.veille, q.coffre] = z[i]; }); document.querySelectorAll('#notifications > *').forEach((x) => n0.has(x) || x.remove()); REEL.refuse(CH.flatMap((k, i) => (k.fait !== faux[i] ? [[k, faux[i]]] : [])), refus); return r;
});
