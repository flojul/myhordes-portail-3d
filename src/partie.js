// La vraie partie, : lit les pages du jeu et remplit l'état que la démo invente.
// Un seul point de passage (lit) pour toutes les requêtes ; rien n'est jamais envoyé au jeu d'autre que des lectures.
import * as M from './jeu.js';
import { J, T, O, CH, carte, cle, banque, citoyens, hache } from './jeu.js';
import D from './jeu.json';
import { G } from './images.js';
import { nommeVille } from './donnees.js';
const mode = document.querySelector('meta[name="partie"]')?.content; export const REEL = { actif: !!mode, extension: mode === 'extension', nom: '', requetes: 0, durees: [] };

/* ---------- Extension : le portail vit dans un cadre au-dessus de la page du jeu et passe par son pont (extension/pont.js) ---------- */
const JEU = REEL.extension ? location.ancestorOrigins?.[0] || new URL(document.referrer).origin : '', demandes = new Map(); let numero = 0;
if (REEL.extension) addEventListener('message', (e) => { if (e.source !== parent || e.origin !== JEU || e.data?.portail3d !== 1) return; if (e.data.id) { demandes.get(e.data.id)?.(e.data); demandes.delete(e.data.id); } else if (e.data.quoi === 'change') change(e.data); else REEL.recu?.(e.data); });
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
const CACHE = 'portail3d.partie', garde = (() => { try { return JSON.parse(localStorage.getItem(CACHE)) || {}; } catch { return {}; } })(), retiens = () => { try { localStorage.setItem(CACHE, JSON.stringify(garde)); } catch { /* sans mémoire, on relira */ } };
let pour = 'chargement', file = 0; const attente = [];
async function lit(chemin, page) {                // trois lectures à la fois au plus
  if (file >= 3) await new Promise((f) => attente.push(f)); file++; REEL.requetes++;
  try { if (REEL.extension) { const r = await auPont({ quoi: 'lit', methode: page ? 'POST' : 'GET', chemin }); if (r.statut !== 200) throw Object.assign(new Error(`${chemin} : ${r.erreur || r.statut}`), { statut: r.statut }); return page ? new DOMParser().parseFromString(r.corps, 'text/html') : JSON.parse(r.corps); }
    const r = await fetch(chemin, page ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-pour': pour }, body: '{}' } : { headers: { accept: 'application/json', 'x-pour': pour } }); if (!r.ok) throw Object.assign(new Error(`${chemin} : ${r.status}`), { statut: r.status }); return page ? new DOMParser().parseFromString(await r.text(), 'text/html') : await r.json(); } finally { file--; attente.shift()?.(); }
}
const page = async (p) => affiche(p) || lit('/jx/town/' + p, true), json = (p) => lit('/rest/v1/game/' + p), txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim(), nb = (s) => parseInt(String(s).replace(/[^\d-]/g, ''), 10) || 0;
const plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();

/* ---------- Correspondances : numéros du jeu -> nos clés (lues une fois par version du jeu, puis gardées) ---------- */
const parIcone = new Map(Object.entries(O).map(([k, d]) => [d.i, k])), icone = (u) => decodeURIComponent(u).match(/\/(?:item\/item_|building\/|ruin\/|status\/|roles\/|professions\/|home\/)([^/]+?)(?:\.[0-9a-f]{8})?\.\w+$/)?.[1] || '';
const cleObjet = (i, n, url) => { let k = parIcone.get(i); if (!k) { k = i + '_#00'; O[k] = { n: n || i, i, c: 'Misc', l: 0, d: 0 }; parIcone.set(i, k); } if (url && !G['o_' + i]) G['o_' + i] = image(url); return k.replace('_#00', ''); };
async function noms(genre, ids) {
  const C = (garde[genre] ||= {}), M0 = [...new Set(ids)].filter((i) => !C[i]); if (M0.length) { const r = await json(`data/${genre}?ids=${M0.join(',')}`); for (const x of r.data) C[x.id] = genre === 'items' ? [x.name, icone(x.icon), x.icon, x.heavy] : [x.name, x.identifier, x.icon, x.defense]; retiens(); } return C;
}
async function inventaire(id, L, max) { if (!id) return; const r = await json('inventory/' + id), I = [...(r.items || []), ...(r.categories || []).flatMap((c) => c.items)], N = await noms('items', I.map((x) => x.p)); L.length = 0; for (const x of I) { const [n, i, u] = N[x.p]; M.ajoute(L, cleObjet(i, n, u), x.c); } if (max && r.size) J[max] = r.size; }

/* ---------- Lectures ---------- */
const ids = { sac: 0, coffre: 0 };
function entete(d) { if (!d.querySelector('ul.status')) return; const b = d.querySelector('ul.ap b[data-value]'); if (b) { J.pa = +b.dataset.value; J.paMax = nb(txt(b.parentNode.querySelector('em'))) || 6; } const s = d.querySelector('#header-rucksack-items'); if (s) ids.sac = +s.dataset.id; const E = [...d.querySelectorAll('ul.status li.status > img')].filter((i) => !/ghoul/i.test(i.getAttribute('src'))), S = E.map((i) => icone(i.getAttribute('src'))); J.etats = E.map((i) => [image(i.getAttribute('src')), i.alt]); J.terreur = S.includes('status_terror'); J.ivre = S.includes('status_drunk') || S.includes('status_hungover'); J.bu = S.includes('status_hasdrunk'); J.mange = S.includes('status_haseaten'); J.blesse = S.some((x) => x.startsWith('status_wound')); }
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
      const c = { visite: +(e.querySelector('[x-ajax-href*="/town/visit/"]')?.getAttribute('x-ajax-href') || e.querySelector('[x-visit-path]')?.getAttribute('x-visit-path') || '').split('/town/visit/')[1] || 0, id: +u.getAttribute('x-citizen-id'), pseudo: txt(u.querySelector('.username')), moi: e.classList.contains('me'), vivant: !mort, enligne: !!e.querySelector('.citizen-online'), metier: icone(pro || '') in M.nomMetier ? icone(pro) : 'basic', role: /shaman/.test(role) ? 'shaman' : /guide/.test(role) ? 'guide' : /cata/.test(role) ? 'cata' : '', banni: I.some((s) => /banished/.test(s)), corps: mort && I.some((s) => /small_warning/.test(s)), recycle: I.some((s) => /home_recycled/.test(s)) ? 15 : 0, annonce: txt(u.querySelector('.cite')), dehors: xy ? [+xy[1], +xy[2]] : /portes/i.test(ou) ? [0, 0] : null, coffre: [] };
      const niv = [...e.querySelectorAll('img')].map((i) => i.getAttribute('src')).find((s) => s.includes('/home/home_lv')); if (niv) c.niveau = +niv.match(/home_lv(\d)/)[1];
      for (const i of u.querySelector('.tooltip ul.inventory')?.querySelectorAll('li.item img') || e.querySelectorAll('ul.inventory li.item img')) M.ajoute(c.coffre, cleObjet(icone(i.getAttribute('src')), i.alt, i.getAttribute('src'))); L.push(c);
    } return L;
  },
  async chantiers() {
    const r = await json('town/core/building/list'), L = Object.values(r.buildings || {}), N = await noms('buildings', L.map((b) => b.p)), P = new Map(CH.map((k) => [plat(k.n), k])), I = new Map(CH.map((k) => [k.i, k])); REEL.inconnus = [];
    CH.forEach((k) => { k.fait = 0; k.connu = false; k.plan ||= 1; k.niv = 0; k.reco = 0; k.votes = 0; });
    for (const b of L) { const [n, i] = N[b.p], k = P.get(plat(n)) || I.get(i); if (!k) { REEL.inconnus.push(n); continue; } k.connu = true; k.jeu = b.i; k.niv = b.l; if (b.c) k.fait = k.pa; else { k.pa = b.a[1]; k.fait = b.a[0]; } if (b.v) k.reco = 1; }
  },
  async banque() { garde.banque ||= {}; const v = REEL.nom; if (!garde.banque[v]) { const d = await page('bank'); garde.banque[v] = +d.querySelector('[data-inventory-b-type="bank"]')?.dataset.inventoryBId; retiens(); } await inventaire(garde.banque[v], banque); },
  async porte() { const d = await page('door'); entete(d); const t = txt(d.body); T.porte = /Portes ouvertes/i.test(t) ? 1 : 0; },
  async carte() {
    const r = REEL.extension ? carteAffichee(affiche('door') || (await visite('door'), vue.d)) : await json('map/satellite/map'), g = r.geo, Z = new Map(r.zones.map((z) => [cle(z.x, z.y), z])); carte.clear(); REEL.geo = g; const B = new Map(D.batiments.map((b) => [plat(b.n), b])), m = new Map(M.BATS.map((b) => [plat(b[2]), b[3]]));
    for (let y = g.y0; y <= g.y1; y++) for (let x = g.x0; x <= g.x1; x++) {
      const z = Z.get(cle(x, y)), n = z?.r && (x || y) ? z.r.n : '', b = n && (B.get(plat(n)) || { n, i: '', de: 0, a: 0, x: z.r.e ? 1 : 0, q: '', o: [] });
      carte.set(cle(x, y), { x, y, z: z?.z ?? [0, 2, 4, 8, 12][z?.d] ?? 0, exact: z?.z != null || (!x && !y), danger: z?.d, morts: 0, etat: z ? z.t ? 'vue' : 'passee' : 'inconnue', epuise: z?.tg === 5, fouilles: 0, bat: b ? { ...b, m: m.get(plat(n)) || 'r_maison', sable: z.r.b ? 1 : 0, vide: false } : null, sol: [], marque: z?.tg && z.tg !== 5 ? M.MARQUES[1] : '', camp: 0, chat: [], fouilleA: -99 });
    }
    if (!carte.has('0,0')) carte.set('0,0', { x: 0, y: 0, z: 0, etat: 'vue', sol: [], chat: [], marque: '', bat: null });
  },
  async registre() {
    if (REEL.extension) { const d = affiche(), g = GENRE[vue?.lieu]; if (!d || !g) return; const L = [...d.querySelectorAll('hordes-log .log-entry')].map((e) => ({ h: txt(e.querySelector('.log-part-time')), g, t: e.querySelector('.log-part-entry-hidden') ? 'Entrée raturée.' : txt(e.querySelector('.container')) })), R = [...M.REG.filter((e) => e.g !== g), ...L.reverse()].sort((a, b) => a.h.localeCompare(b.h)); M.REG.splice(0, M.REG.length, ...R); return; }
    const r = await json('log/town'), g = { 1: 'citoyens', 2: 'banque', 4: 'chantier', 5: 'atelier', 6: 'porte', 7: 'puits', 9: 'nuit', 10: 'maison' }, d = document.createElement('div'); M.REG.length = 0; for (const e of [...r.entries].reverse()) { d.innerHTML = ''; const x = new DOMParser().parseFromString(e.text || '', 'text/html'); if (e.day === J.jour) M.REG.push({ h: e.timestring, g: g[e.type] || 'citoyens', t: e.hidden ? 'Entrée raturée.' : txt(x.body) }); } },
};
let derniers = [];
function installe(L) {                        // garde place, visage et animation de chacun ; ne change que ce que le jeu dit
  derniers = L; for (const c of citoyens) { const n = L.find((x) => x.id === c.jeu); if (!n) continue; const { id: _, moi: __, pseudo, ...r } = n; Object.assign(c, r, { cause: '', deco: 0 }); }
}
export function peupleReel(slots) { derniers.sort((a, b) => b.moi - a.moi || a.id - b.id).slice(0, slots.length).forEach((n, i) => { const { id, moi, pseudo, ...r } = n; citoyens.push({ ...slots[(i * 11 + 3) % slots.length], id: i, jeu: id, nom: moi ? 'Vous' : pseudo, pseudo, sexe: hache(pseudo) & 1 ? 'f' : 'm', niveau: 1, veille: false, ruine: n.vivant ? '' : 'b', cause: '', plaintes: 0, blesse: false, deco: 0, ...r }); }); }

/* ---------- Chargement, puis relectures ---------- */
export async function charge() { try { await chargeTout(); } catch (e) { console.info(e.message); throw new Error([403, 409].includes(e.statut) ? 'Le jeu ne donne pas accès à la ville : votre citoyen est peut-être dehors, mort, sans ville, ou la gazette du matin n’est pas encore lue. Ouvrez la page du jeu.' : 'Le jeu ne répond pas. Réessayez plus tard.'); } }
async function chargeTout() {
  M.FORUM.length = 0; M.MP.length = 0; M.EXPE.length = 0; M.GAZ.length = 0; for (const k in M.HIST) delete M.HIST[k]; Object.assign(J, { annonce: '', mot: '', motDe: '', roles: {}, plaintes: 0, am: Object.fromEntries(Object.keys(J.am).map((k) => [k, 0])) }); Object.assign(T, { eau: null, temp: 0, decharge: 0, ame: 0 });
  // Seulement ce que la ville 3D montre ; le coffre, le registre et le reste attendent qu'on ouvre leur page.
  // La carte, comme dans le jeu, n'est lue qu'en ouvrant la porte ou la carte.
  if (REEL.extension) M.REG.length = 0; const t0 = performance.now(), mesure = (k) => { const t = performance.now(); return lecture(k).then((r) => { REEL.durees.push([k, Math.round(performance.now() - t)]); return r; }, (e) => { REEL.durees.push([k, Math.round(performance.now() - t), e.statut || e.message]); throw e; }); };
  pour = 'ouverture'; await mesure('ville'); if (REEL.extension) { carte.clear(); carte.set('0,0', { x: 0, y: 0, z: 0, etat: 'vue', sol: [], chat: [], marque: '', bat: null }); } derniers = (await Promise.all([mesure('citoyens'), mesure('chantiers'), mesure('sac'), mesure('banque'), REEL.extension || mesure('carte'), REEL.portes || mesure('porte')]))[0]; REEL.durees.push(['total', Math.round(performance.now() - t0)]); const d = new Date(); J.heure = d.getHours() + d.getMinutes() / 60; pour = 'autre';
}
// Même règle que le jeu : ouvrir une page la lit, et rien ne part tout seul. Aucune lecture sans geste du joueur.
const PAGE = { banque: ['banque', 'registre'], citoyens: ['citoyens'], chantiers: ['chantiers', 'registre'], carte: ['carte'], ciel: ['carte'], registre: ['registre'], apercu: ['ville'], porte: ['porte', 'registre'], tour: ['tour'], atelier: ['registre'], maison: ['maison', 'registre'], ...(REEL.extension && { puits: ['registre', 'puits'] }) }, vu = {}, connus = new Set();
export const jamaisLu = (k) => REEL.actif && !connus.has(k);
const lecture = (k) => { const av = vu[k]; vu[k] = Date.now(); return LIT[k]().then((r) => { connus.add(k); if (k === 'citoyens') installe(r); return r; }, (e) => { vu[k] = av; throw e; }); };
async function relit(q, p) { const v = REEL.extension && VISITE[p.replace('ouvrir ', '')]; if (v && !affiche(v)) await visite(v).catch((e) => console.info(e.message)); pour = p; const L = q.map(lecture); pour = 'autre'; await Promise.all(L); }
// Rend faux si le jeu n'a pas répondu ; un lieu lu il y a moins de dix secondes n'est pas relu (double clic, aller-retour).
export async function ouvreLieu(nom, apres) { const q = (PAGE[nom] || []).filter((k) => Date.now() - (vu[k] || 0) > 10000); if (!REEL.actif || !q.length) return true; try { await relit(q, 'ouvrir ' + nom); return true; } catch (e) { console.info(e.message); return false; } finally { apres(); } }
// La page du jeu a changé (lieu ouvert, action du joueur) : la ville 3D suit ce qu'elle affiche. On ne redemande au jeu que si c'est une nouvelle page ou si les PA ou le sac ont bougé.
let signe = ''; const DE = { bank: 'banque', citizens: 'citoyens', constructions: 'chantiers', door: 'porte', workshop: 'atelier', dashboard: 'apercu', watchtower: 'tour', 'house/dash': 'maison', well: 'puits' };
async function change({ chemin, neuf, corps }) {
  const d = new DOMParser().parseFromString(corps, 'text/html'), lieu = chemin.replace(/^town\//, ''), s = [...d.querySelectorAll('ul.ap, #header-rucksack-items img')].map((e) => e.getAttribute('src') || txt(e)).join(); vue = { lieu, t: Date.now(), d }; entete(d); const agi = signe && s !== signe; signe = s;
  if (!REEL.pret) return; if (d.querySelector('hordes-log')) { await LIT.registre(); connus.add('registre'); } REEL.recu?.({ quoi: 'lieu', chemin });
  const q = (PAGE[DE[lieu]] || []).filter((k) => k !== 'registre' && (k !== 'porte' || !REEL.portes)); if (lieu === 'door') q.push('carte'); if (agi) q.push('sac'); if (neuf || agi) await Promise.all([...new Set(q)].map((k) => lecture(k).catch((e) => console.info(e.message)))); REEL.apres?.();
}
export const actualise = (nom, apres) => { const q = PAGE[nom] || ['ville', 'citoyens', 'chantiers']; for (const k of q) if (Date.now() - (vu[k] || 0) > 3000) vu[k] = 0; return PAGE[nom] ? ouvreLieu(nom, apres) : relit(q.filter((k) => !vu[k]), 'actualiser').then(() => true, () => false).finally(apres); };

/* ---------- Lecture seule : tout geste qui changerait l'état affiché est défait et le dit ---------- */
const photo = () => JSON.stringify([{ ...J, heure: 0 }, T, banque, CH.map((k) => [k.fait, k.niv, k.votes, k.reco]), M.FORUM.map((s) => s.m.length), M.MP.length, M.EXPE.length, citoyens.map((c) => [c.vivant, c.niveau, c.plaintes, c.banni, c.veille, c.coffre]), M.REG.length]);
export const protege = (f, refus) => (!REEL.actif ? f : (...a) => {
  const av = photo(), listes = [M.REG, M.MP, M.EXPE, M.FORUM, ...M.FORUM.map((s) => s.m)].map((l) => [l, [...l]]), n0 = new Set(document.querySelectorAll('#notifications > *')), r = f(...a); if (photo() === av) return r;
  const [j, t, b, c, , , , z] = JSON.parse(av), faux = CH.map((k) => k.fait); Object.assign(J, j, { heure: J.heure }); Object.assign(T, t); for (const [l, x] of listes) l.splice(0, l.length, ...x); banque.splice(0, banque.length, ...b); CH.forEach((k, i) => { [k.fait, k.niv, k.votes, k.reco] = c[i]; }); citoyens.forEach((q, i) => { [q.vivant, q.niveau, q.plaintes, q.banni, q.veille, q.coffre] = z[i]; }); document.querySelectorAll('#notifications > *').forEach((x) => n0.has(x) || x.remove()); REEL.refuse(CH.flatMap((k, i) => (k.fait !== faux[i] ? [[k, faux[i]]] : [])), refus); return r;
});
