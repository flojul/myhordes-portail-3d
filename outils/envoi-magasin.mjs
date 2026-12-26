// node outils/envoi-magasin.mjs <zip> : envoie le paquet au Chrome Web Store (API v2) et demande l'examen. Lancé par .github/workflows/magasin.yml
// CWS_CLE : clé JSON du compte de service (secret GitHub, jamais affichée) ; CWS_EDITEUR : identifiant d'éditeur ; ESSAI=1 : vérifie l'accès sans rien envoyer
import { readFileSync } from 'node:fs'; import { createSign } from 'node:crypto';
const { CWS_CLE, CWS_EDITEUR, ESSAI } = process.env, EXTENSION = 'jlpillfhnojpfhkibjddapbfebmflgbk', API = 'https://chromewebstore.googleapis.com', stop = (m) => { console.log('::error::' + m); process.exit(1); };
if (!CWS_CLE || !CWS_EDITEUR) { if (ESSAI) stop('Il manque le secret CWS_CLE ou la variable CWS_EDITEUR.'); console.log('::notice::Réglages du magasin absents : rien n’est envoyé.'); process.exit(0); }
let cle; try { cle = JSON.parse(CWS_CLE); if (!cle.client_email || !cle.private_key) throw 0; } catch { stop('CWS_CLE n’est pas une clé JSON de compte de service.'); }
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
async function jeton() {
  const t = Math.floor(Date.now() / 1000), corps = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: cle.client_email, scope: 'https://www.googleapis.com/auth/chromewebstore', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 1800 });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: corps + '.' + createSign('RSA-SHA256').update(corps).sign(cle.private_key, 'base64url') }) }), d = await r.json().catch(() => ({}));
  if (!d.access_token) stop(`Google refuse la clé (${r.status}) : ${d.error_description || d.error || 'sans détail'}`); console.log('::add-mask::' + d.access_token); return d.access_token;
}
const acces = await jeton(), objet = `publishers/${encodeURIComponent(CWS_EDITEUR)}/items/${EXTENSION}`;
async function appel(quoi, url, o = {}) { const r = await fetch(API + url, { ...o, headers: { Authorization: 'Bearer ' + acces, ...o.headers } }), t = await r.text(); let d = {}; try { d = JSON.parse(t); } catch { /* réponse vide */ } if (!r.ok) stop(`${quoi} (${r.status}) : ${d.error?.message || t.slice(0, 300)}`); return d; }
const etat = () => appel('Lecture de l’état', `/v2/${objet}:fetchStatus`);
console.log('État avant :', JSON.stringify(await etat())); if (ESSAI) { console.log('::notice::Accès au magasin vérifié, rien n’a été envoyé.'); process.exit(0); }
let u = (await appel('Envoi du paquet', `/upload/v2/${objet}:upload`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: readFileSync(process.argv[2]) })).uploadState || '';
for (let i = 0; /PROGRESS/.test(u) && i < 60; i++) { await new Promise((f) => setTimeout(f, 5000)); u = (await etat()).lastAsyncUploadState || ''; }
if (!/SUCCE/.test(u)) stop('Le paquet n’a pas été accepté : ' + (u || 'état inconnu'));
console.log('Paquet reçu.'); const p = await appel('Demande d’examen', `/v2/${objet}:publish`, { method: 'POST' });
console.log('::notice::Envoyé pour examen : ' + (p.state || JSON.stringify(p)));
