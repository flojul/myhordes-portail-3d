// La page des mises à jour : choisir une fois le dossier de l'extension, puis permettre à Chrome de le retrouver à
// chaque visite
import { cherche, droit, ecris, enJeu, estLeMien, ICI, installe, lis, PAGE_VERSIONS } from './moteur.js';
const $ = (i) => document.getElementById(i),
  dit = (t) => {
    $('mot').textContent = t;
  },
  bouton = (t, f) => {
    $('faire').hidden = !t;
    $('faire').textContent = t || '';
    $('faire').onclick = f || null;
  };
$('version').textContent = `Version installée : ${ICI.version}`;
$('main').href = PAGE_VERSIONS;
$('ou').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
const garde = (f) => async () => {
  bouton();
  try {
    await f();
  } catch (e) {
    $('barre').hidden = true;
    if (e.name === 'AbortError') return debut();
    dit(e.message || String(e));
    bouton('Réessayer', garde(debut));
  }
};
const choisir = garde(async () => {
  const d = await showDirectoryPicker({ id: 'portail3d', mode: 'readwrite' });
  if (!(await estLeMien(d))) {
    dit(
      'Ce n’est pas le dossier de cette extension. Choisissez celui qui contient manifest.json, celui que vous avez donné à Chrome.',
    );
    return bouton('Choisir un autre dossier', choisir);
  }
  await ecris('dossier', d);
  // Chrome ne propose « à chaque visite » que pour un accès déjà accordé une fois : l'extension redémarre et cette
  // page revient pour le dernier clic. Pas si un portail est ouvert, il serait coupé
  if (await enJeu()) return suite();
  await ecris('etape', true);
  dit('Dossier reconnu. Encore un clic…');
  setTimeout(() => chrome.runtime.reload(), 700);
});
const permettre = garde(async () => {
  const d = await lis('dossier');
  if ((await d.requestPermission({ mode: 'readwrite' })) !== 'granted') {
    dit('Chrome n’a pas reçu l’autorisation.');
    return bouton('Réessayer', permettre);
  }
  return suite();
});
async function suite() {
  $('aide').hidden = true;
  dit('Recherche d’une nouvelle version…');
  const v = await cherche(),
    d = await lis('dossier');
  if (v) {
    dit(`Installation de la version ${v.version}…`);
    $('barre').hidden = false;
    const r = await installe(v, d, {
      force: true,
      dit: (x) => {
        $('barre').value = x;
      },
    });
    $('barre').hidden = true;
    if (r === 'dossier') {
      await ecris('dossier', null);
      return debut();
    }
    if (r === 'acces') {
      dit(
        `La version ${v.version} demande de nouveaux accès : lisez ce qu’elle fait sur la page des versions, puis installez-la à la main.`,
      );
      return;
    }
    if (r === 'occupe') {
      dit('Une mise à jour est déjà en cours…');
      return bouton('Continuer', garde(debut));
    }
    dit(`Version ${v.version} installée. L’extension redémarre…`);
    setTimeout(() => chrome.runtime.reload(), 900);
    return;
  }
  dit(
    'Tout est prêt : vous avez la dernière version. Revenez sur cette page pour chercher la suivante.\nVous pouvez fermer cet onglet. Si le jeu était déjà ouvert, rechargez sa page.',
  );
}
async function debut() {
  $('aide').hidden = true;
  if (!('showDirectoryPicker' in window)) {
    dit(
      'Ce navigateur ne permet pas à une extension de remplacer ses fichiers. Installez les nouvelles versions à la main.',
    );
    return;
  }
  const d = await lis('dossier'),
    r = await droit(d);
  if (r === 'granted') {
    dit('Le dossier est connu. Rien n’est cherché tant que vous n’appuyez pas.');
    return bouton('Chercher une nouvelle version', garde(suite));
  }
  if (r === 'prompt') {
    dit(
      'Un clic, puis choisissez « Autoriser à chaque visite » dans la question de Chrome.\nLe portail cherchera alors une nouvelle version sur GitHub.',
    );
    return bouton('Chercher une nouvelle version', permettre);
  }
  dit(
    'Montrez une fois à l’extension le dossier où elle est installée : elle pourra ensuite se mettre à jour sans que vous ayez à retélécharger quoi que ce soit.',
  );
  $('aide').hidden = false;
  bouton('Choisir le dossier de l’extension', choisir);
}
garde(debut)();
