// Version GitHub seulement. Rien n'est demandé à GitHub d'ici : une nouvelle version n'est cherchée que sur la page
// des mises à jour, quand le joueur appuie sur le bouton (maj.js)
import { ecris, lis } from './moteur.js';
// À la première installation : la page des mises à jour ; elle revient une fois pour sa deuxième étape
chrome.runtime.onInstalled.addListener(async (e) => {
  const suite = await lis('etape').catch(() => false);
  if (suite) await ecris('etape', false);
  if (e.reason === 'install' || suite) chrome.tabs.create({ url: chrome.runtime.getURL('maj/maj.html') });
});
