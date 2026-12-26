// Veille en arrière-plan, version GitHub seulement : cherche une nouvelle version au démarrage du navigateur et quand une page du jeu s'ouvre, et l'installe seule si le joueur l'a permis et si aucun portail n'est ouvert
import { cherche, droit, ecris, enJeu, installe, lis } from './moteur.js';
const PAGE = 'maj/maj.html', page = () => chrome.tabs.create({ url: chrome.runtime.getURL(PAGE) });
async function veille(force) {
  const v = await cherche(); if (!v) return { etat: 'jour' }; const d = await lis('dossier'), r = { version: v.version, tard: (await lis('tard')) > Date.now() };
  if (await droit(d) !== 'granted') return { ...r, etat: 'demande' }; if (!force && await enJeu()) return { ...r, etat: 'prete' };
  let e; try { e = await installe(v, d, { force }); } catch (x) { console.warn('Mise à jour :', x); return { ...r, etat: 'demande' }; }
  if (e === 'fait') { setTimeout(() => chrome.runtime.reload(), 150); return { ...r, etat: 'fait' }; } return { ...r, etat: e === 'enjeu' ? 'prete' : e === 'occupe' ? 'occupe' : 'demande' };
}
chrome.runtime.onMessage.addListener((m, _, rend) => {
  if (m?.maj === 'bonjour' || m?.maj === 'installe') { veille(m.maj === 'installe').then(rend, () => rend({ etat: 'jour' })); return true; }
  if (m?.maj === 'page') page(); if (m?.maj === 'tard') ecris('tard', Date.now() + 12 * 3600e3);
});
chrome.runtime.onStartup.addListener(() => { veille().catch(() => {}); });
// À la première installation : la page qui propose les mises à jour automatiques ; elle revient une fois pour sa deuxième étape (maj.js)
chrome.runtime.onInstalled.addListener(async (e) => { const suite = await lis('etape').catch(() => false); if (suite) await ecris('etape', false); if (e.reason === 'install' || suite) page(); });
