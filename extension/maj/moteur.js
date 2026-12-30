// Mise à jour de la copie installée à la main (version GitHub). La version du Chrome Web Store n'a pas ce dossier :
// outils/magasin.mjs l'enlève, Chrome la met à jour lui-même.
// Seules demandes faites ici : lire sur les pages GitHub du projet la liste de la dernière version, puis ses
// fichiers changés. Rien de la partie ni du joueur n'est envoyé.
export const SITE = 'https://flojul.github.io/myhordes-portail-3d/',
  ICI = chrome.runtime.getManifest(),
  PAGE_VERSIONS = 'https://github.com/flojul/myhordes-portail-3d/releases/latest';
const CHEMIN = /^(?!.*\.\.)[\w-][\w.-]*(\/[\w-][\w.-]*)*$/;

/* ---------- Retenu dans le navigateur : le dossier choisi, la dernière liste lue ---------- */
const base = () =>
  new Promise((f, g) => {
    const o = indexedDB.open('maj', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('s');
    o.onsuccess = () => f(o.result);
    o.onerror = () => g(o.error);
  });
const range = async (mode, fait) => {
  const b = await base();
  try {
    return await new Promise((f, g) => {
      const t = b.transaction('s', mode),
        q = fait(t.objectStore('s'));
      t.oncomplete = () => f(q.result);
      t.onerror = t.onabort = () => g(t.error);
    });
  } finally {
    b.close();
  }
};
export const lis = (k) => range('readonly', (s) => s.get(k)),
  ecris = (k, v) => range('readwrite', (s) => s.put(v, k));

export const plusRecent = (a, b) => {
  const A = a.split('.').map(Number),
    B = b.split('.').map(Number);
  for (let i = 0; i < 4; i++) if ((A[i] || 0) !== (B[i] || 0)) return (A[i] || 0) > (B[i] || 0);
  return false;
};
const juste = (v) =>
  /^\d+(\.\d+){1,3}$/.test(v?.version) &&
  v.fichiers?.['manifest.json'] &&
  Object.entries(v.fichiers).every(
    ([c, f]) => CHEMIN.test(c) && /^[0-9a-f]{64}$/.test(f?.s) && Number.isInteger(f.o) && CHEMIN.test(f.u),
  );

// La dernière version si elle est plus récente que celle-ci, sinon null. Appelée seulement par le bouton de la page
// des mises à jour
export async function cherche() {
  let v = null;
  try {
    const r = await fetch(SITE + 'maj/version.json', {
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(20000),
    });
    v = r.ok ? await r.json() : null;
    if (!juste(v)) v = null;
  } catch {
    /* hors ligne */
  }
  if (!v) throw new Error('GitHub ne répond pas. Réessayez dans un moment.');
  return plusRecent(v.version, ICI.version) ? v : null;
}

/* ---------- Le dossier de l'extension ---------- */
export const droit = async (d) => {
  try {
    return d ? await d.queryPermission({ mode: 'readwrite' }) : 'aucun';
  } catch {
    return 'aucun';
  }
};
const ouvre = async (d, chemin, create) => {
  const L = chemin.split('/'),
    n = L.pop();
  for (const x of L) d = await d.getDirectoryHandle(x, { create });
  return d.getFileHandle(n, { create });
};
const octets = async (d, chemin) => {
  try {
    return await (await (await ouvre(d, chemin)).getFile()).arrayBuffer();
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    throw e;
  }
};
const pose = async (d, chemin, o) => {
  const w = await (await ouvre(d, chemin, true)).createWritable();
  try {
    await w.write(o);
    await w.close();
  } catch (e) {
    await w.abort().catch(() => {});
    throw e;
  }
};
const empreinte = async (o) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', o))].map((x) => x.toString(16).padStart(2, '0')).join('');
// Est-ce bien le dossier de l'extension qui tourne, et pas une autre copie ? On y pose un mot au hasard, que
// l'extension doit retrouver chez elle
export async function estLeMien(d) {
  let m = null;
  try {
    m = JSON.parse(new TextDecoder().decode(await octets(d, 'manifest.json')));
  } catch {
    /* pas de manifeste */
  }
  if (m?.name !== ICI.name) return false;
  const n = 'maj-essai.txt',
    mot = crypto.randomUUID();
  await pose(d, n, mot);
  try {
    return (await (await fetch(chrome.runtime.getURL(n), { cache: 'no-store' })).text()) === mot;
  } catch {
    return false;
  } finally {
    await d.removeEntry(n).catch(() => {});
  }
}

/* ---------- Le portail 3D est-il ouvert quelque part ? Recharger l'extension le couperait ---------- */
export const enJeu = async () =>
  !chrome.runtime.getContexts ||
  (await chrome.runtime.getContexts({})).some((c) => /\/portail\//.test(c.documentUrl || ''));

// Une nouvelle version qui demanderait plus d'accès que celle-ci ne s'installe pas toute seule : le joueur doit
// pouvoir lire ce qu'elle fait avant
const memesAcces = (m) => {
  const sites = (x) => new Set((x.content_scripts || []).flatMap((c) => c.matches)),
    S = sites(ICI);
  return (
    ![m.permissions, m.host_permissions, m.optional_permissions, m.optional_host_permissions].some((L) => L?.length) &&
    [...sites(m)].every((u) => S.has(u))
  );
};

// Tout est téléchargé et vérifié avant d'écrire quoi que ce soit ; le manifeste est écrit en dernier ; en cas
// d'échec, les anciens fichiers sont remis
export const installe = (v, d, { force, dit = () => {} } = {}) =>
  navigator.locks.request('maj', { ifAvailable: true }, async (verrou) => {
    if (!verrou) return 'occupe';
    if (!(await estLeMien(d))) return 'dossier';
    const L = Object.entries(v.fichiers),
      avant = new Map(),
      neuf = new Map();
    dit(0, 'Comparaison des fichiers…');
    for (const [c, f] of L) {
      const o = await octets(d, c);
      if (!o || o.byteLength !== f.o || (await empreinte(o)) !== f.s) avant.set(c, o);
    }
    const A = L.filter(([c]) => avant.has(c)),
      total = A.reduce((s, [, f]) => s + f.o, 0) || 1;
    let recu = 0,
      i = 0;
    const prend = async () => {
      while (i < A.length) {
        const [c, f] = A[i++],
          r = await fetch(SITE + f.u, { credentials: 'omit' });
        if (!r.ok) throw new Error('Téléchargement interrompu (' + r.status + ').');
        const o = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        if (o.byteLength !== f.o || (await empreinte(o)) !== f.s)
          throw new Error('Fichier abîmé pendant le téléchargement : rien n’a été changé.');
        neuf.set(c, o);
        dit((recu += f.o) / total, 'Téléchargement…');
      }
    };
    await Promise.all([prend(), prend(), prend(), prend(), prend()]);
    const m = JSON.parse(new TextDecoder().decode(neuf.get('manifest.json') || (await octets(d, 'manifest.json'))));
    if (m.name !== ICI.name || m.version !== v.version) throw new Error('Version inattendue : rien n’a été changé.');
    if (!memesAcces(m)) return 'acces';
    if (!force && (await enJeu())) return 'enjeu';
    dit(1, 'Installation…');
    const faits = [];
    try {
      for (const c of [...neuf.keys()].sort((a, b) => (a === 'manifest.json') - (b === 'manifest.json'))) {
        faits.push(c);
        await pose(d, c, neuf.get(c));
      }
    } catch (e) {
      for (const c of faits) if (avant.get(c)) await pose(d, c, avant.get(c)).catch(() => {});
      throw e;
    }
    // Les modèles portent leur empreinte dans leur nom : les anciens ne servent plus
    try {
      const f = await (await d.getDirectoryHandle('portail')).getDirectoryHandle('f');
      for (const n of await Array.fromAsync(f.keys())) if (!v.fichiers['portail/f/' + n]) await f.removeEntry(n);
    } catch {
      /* sans importance */
    }
    return 'fait';
  });
