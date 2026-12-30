// Sons d'ambiance, entièrement fabriqués ici : vent, sable, feux, eau, corbeaux, grognements. Coupés par défaut ;
// rien n'est créé avant un clic du joueur.
import { AFF, garde } from './affichage.js';
import { cam, jour, norme, R, etat } from './base.js';
import { vent } from './atmosphere.js';
import { foyers } from './feu.js';
const borne = (v, a, b) => Math.min(b, Math.max(a, v)),
  al = (a, b) => a + Math.random() * (b - a);

/* ---------- Matière sonore ---------- */
function tampon(x, duree, f, fondu = 0.25) {
  // la fin se fond dans le début : la boucle ne claque pas
  const n = Math.floor(duree * x.sampleRate),
    m = Math.floor(fondu * x.sampleRate),
    b = x.createBuffer(1, n, x.sampleRate),
    d = b.getChannelData(0),
    s = f(n + m, x.sampleRate);
  for (let i = 0; i < n; i++) d[i] = s[i];
  for (let i = 0; i < m; i++) {
    const k = i / m;
    d[i] = s[i] * Math.sin((k * Math.PI) / 2) + s[n + i] * Math.cos((k * Math.PI) / 2);
  }
  return b;
}
const rose = (n) => {
  const d = new Float32Array(n);
  let a = 0,
    b = 0,
    c = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    a = 0.99765 * a + w * 0.099046;
    b = 0.963 * b + w * 0.2965164;
    c = 0.57 * c + w * 1.0526913;
    d[i] = (a + b + c + w * 0.1848) * 0.11;
  }
  return d;
};
const crepite = (n, f) => {
  const d = new Float32Array(n),
    coup = (i, force, ton, long) => {
      let v = 0;
      for (let k = 0; k < long * f * 5 && i + k < n; k++) {
        v += (Math.random() * 2 - 1 - v) * ton;
        d[i + k] += v * force * Math.min(1, k / (f * 0.0008)) * Math.exp(-k / (long * f));
      }
    };
  for (let i = 0; i < n; i += (f * al(0.015, 0.16) * (Math.random() < 0.12 ? 5 : 1)) | 0)
    coup(i, al(0.1, 0.4) ** 1.3, al(0.3, 0.9), al(0.0012, 0.005));
  for (let i = 0; i < n; i += (f * al(0.5, 1.7)) | 0) coup(i, al(0.45, 0.8), al(0.2, 0.5), al(0.006, 0.016));
  return d;
};
const clapote = (n, f) => {
  const d = new Float32Array(n);
  for (let i = 0; i < n; i += (f * al(0.03, 0.22)) | 0) {
    const l = al(0.03, 0.11),
      h = al(420, 1500),
      m = al(1.15, 1.9),
      g = al(0.04, 0.22);
    let ph = 0;
    for (let k = 0; k < l * f && i + k < n; k++) {
      const u = k / (l * f);
      ph += (2 * Math.PI * h * (1 + (m - 1) * u)) / f;
      d[i + k] += Math.sin(ph) * g * Math.sin((Math.min(1, u * 9) * Math.PI) / 2) * (1 - u) ** 2;
    }
  }
  return d;
};

/* ---------- Le même montage sert en direct et aux mesures hors ligne ---------- */
export function monte(x) {
  const g = (v, vers) => {
      const n = x.createGain();
      n.gain.value = v;
      n.connect(vers);
      return n;
    },
    filtre = (type, f, q, vers) => {
      const n = x.createBiquadFilter();
      n.type = type;
      n.frequency.value = f;
      n.Q.value = q;
      n.connect(vers);
      return n;
    },
    boucle = (b, vers, v = 1, depart = 0) => {
      const s = x.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.playbackRate.value = v;
      s.connect(vers);
      s.start(0, depart);
      return s;
    },
    cote = (p, vers) => {
      const n = x.createStereoPanner();
      n.pan.value = p;
      n.connect(vers);
      return n;
    };
  const sortie = g(0, x.destination),
    frein = x.createDynamicsCompressor();
  frein.threshold.value = -14;
  frein.ratio.value = 8;
  frein.attack.value = 0.004;
  frein.release.value = 0.2;
  frein.connect(filtre('highpass', 32, 0.5, sortie));
  const br = tampon(x, 7, rose),
    G = { x, sortie, frein };
  G.vent = g(0, frein);
  G.grave = filtre('lowpass', 260, 0.3, G.vent);
  boucle(br, cote(-0.35, G.grave), 0.62);
  boucle(br, cote(0.35, G.grave), 0.71, 3.1);
  G.siffle = g(0, frein);
  G.air = filtre('bandpass', 620, 3.2, G.siffle);
  boucle(br, G.air, 1, 1.7);
  G.sable = g(0, frein);
  boucle(br, filtre('highpass', 2600, 0.4, G.sable), 1.3, 4.2);
  G.feu = g(0, frein);
  boucle(tampon(x, 9, crepite, 0.02), filtre('highpass', 500, 0.4, G.feu));
  boucle(br, filtre('lowpass', 190, 0.5, g(0.9, G.feu)), 0.8, 2);
  G.eau = g(0, frein);
  boucle(tampon(x, 8, clapote, 0.05), G.eau);
  boucle(br, filtre('bandpass', 900, 0.7, g(0.12, G.eau)), 1, 5);
  G.br = br;
  return G;
}
const va = (p, v, t, tau) => p.setTargetAtTime(v, t, tau);
export function regle(G, e, t) {
  // e : force et rafale du vent, feu et eau (0 à 1 selon la distance), abri (0 à 1)
  const f = e.force,
    a = 1 - 0.35 * (e.abri || 0);
  va(G.vent.gain, (0.17 + 0.62 * f ** 1.3) * a, t, 0.5);
  va(G.grave.frequency, 190 + 620 * f, t, 0.6);
  va(G.siffle.gain, 0.3 * Math.max(0, f - 0.3) ** 1.5 * a, t, 0.7);
  va(G.air.frequency, 430 + 520 * f, t, 0.8);
  va(G.sable.gain, 0.11 * e.rafale ** 2 * a, t, 0.4);
  va(G.feu.gain, 0.55 * e.feu, t, 0.25);
  va(G.eau.gain, 0.5 * e.eau, t, 0.3);
}
function voix(G, t, long, vol, pan, coupe) {
  const x = G.x,
    p = x.createStereoPanner(),
    g = x.createGain(),
    l = x.createBiquadFilter();
  p.pan.value = pan;
  l.type = 'lowpass';
  l.frequency.value = coupe;
  g.gain.value = 0;
  g.connect(l).connect(p).connect(G.frein);
  const enfin = (s) => {
    s.start(t);
    s.stop(t + long + 0.1);
    return s;
  };
  return { g, x, enfin, vol };
}
export function croasse(G, t, vol = 1, pan = 0) {
  const n = 2 + Math.floor(Math.random() * 3),
    h = al(0.92, 1.1);
  for (let i = 0; i < n; i++, t += al(0.36, 0.5)) {
    const d = al(0.2, 0.28),
      v = voix(G, t, d, vol, pan, 2600),
      x = G.x,
      o = x.createOscillator(),
      r = x.createOscillator(),
      rg = x.createGain(),
      m = x.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(430 * h, t);
    o.frequency.linearRampToValueAtTime(560 * h, t + d * 0.3);
    o.frequency.linearRampToValueAtTime(390 * h, t + d);
    r.type = 'triangle';
    r.frequency.value = 74 * h;
    rg.gain.value = 0.5;
    m.gain.value = 0.5;
    r.connect(rg).connect(m.gain);
    for (const [f, q, k] of [
      [1150, 4, 1],
      [1750, 6, 0.7],
      [2700, 7, 0.3],
    ]) {
      const b = x.createBiquadFilter(),
        bg = x.createGain();
      b.type = 'bandpass';
      b.frequency.value = f * h;
      b.Q.value = q;
      bg.gain.value = k;
      o.connect(b).connect(bg).connect(m);
    }
    m.connect(v.g);
    v.g.gain.setValueAtTime(0, t);
    v.g.gain.linearRampToValueAtTime(0.5 * vol, t + 0.03);
    v.g.gain.setTargetAtTime(0.34 * vol, t + 0.05, 0.05);
    v.g.gain.setTargetAtTime(0, t + d * 0.72, 0.03);
    v.enfin(o);
    v.enfin(r);
  }
}
export function grogne(G, t, vol = 1, pan = 0) {
  const d = al(1.3, 2.6),
    v = voix(G, t, d + 0.6, vol, pan, 850),
    x = G.x,
    h = al(66, 104),
    o = x.createOscillator(),
    w = x.createOscillator(),
    wg = x.createGain(),
    m = x.createGain(),
    s = x.createBufferSource(),
    sg = x.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(h * 0.9, t);
  o.frequency.linearRampToValueAtTime(h * al(1.1, 1.3), t + d * 0.4);
  o.frequency.linearRampToValueAtTime(h * 0.75, t + d);
  w.frequency.value = al(17, 27);
  wg.gain.value = 0.35;
  m.gain.value = 0.6;
  w.connect(wg).connect(m.gain);
  s.buffer = G.br;
  s.loop = true;
  sg.gain.value = 1.4;
  for (const [f0, f1, q, k] of [
    [330, 520, 4, 1],
    [820, 640, 5, 0.5],
  ]) {
    const b = x.createBiquadFilter(),
      bg = x.createGain();
    b.type = 'bandpass';
    b.Q.value = q;
    b.frequency.setValueAtTime(f0, t);
    b.frequency.linearRampToValueAtTime(f1, t + d * 0.5);
    b.frequency.linearRampToValueAtTime(f0 * 0.8, t + d);
    bg.gain.value = k;
    o.connect(b);
    s.connect(sg).connect(b);
    b.connect(bg).connect(m);
  }
  m.connect(v.g);
  v.g.gain.setValueAtTime(0, t);
  v.g.gain.linearRampToValueAtTime(0.55 * vol, t + d * 0.35);
  v.g.gain.setTargetAtTime(0, t + d * 0.7, d * 0.1);
  v.enfin(o);
  v.enfin(w);
  v.enfin(s);
}

/* ---------- En direct ---------- */
let G = null,
  marche = false,
  vuA = 0,
  fait = 0,
  cri = 14,
  rale = 8,
  arret = 0;
const veut = () => AFF.sons && !document.hidden && performance.now() - vuA < 600,
  volume = () => (borne(AFF.volume, 0, 100) ** 1.6 / 1585) * 0.62;
function bascule() {
  // onglet caché, portail fermé (plus aucune image) ou réglage coupé : on baisse, puis on endort le moteur
  if (!G) return;
  const v = veut(),
    t = G.x.currentTime;
  if (v === marche) return;
  marche = v;
  clearTimeout(arret);
  G.sortie.gain.cancelScheduledValues(t);
  if (v) {
    G.x.resume();
    G.sortie.gain.setTargetAtTime(volume(), t, 0.35);
  } else {
    G.sortie.gain.setTargetAtTime(0, t, 0.04);
    arret = setTimeout(() => {
      if (!marche) G.x.suspend();
    }, 260);
  }
}
function reveille() {
  if (AFF.sons && !G && window.AudioContext) {
    G = monte(new AudioContext({ latencyHint: 'playback' }));
    setInterval(bascule, 250);
  }
  if (G) {
    if (marche && G.x.state === 'suspended') G.x.resume();
    bascule();
  }
}
for (const n of ['pointerup', 'keyup']) addEventListener(n, reveille, true);
document.addEventListener('visibilitychange', bascule);
export const regleSons = (oui) => {
  if (oui != null) AFF.sons = oui;
  if (AFF.sons) reveille();
  bascule();
};
export function curseurVolume() {
  const i = document.createElement('input');
  Object.assign(i, { type: 'range', min: 5, max: 100, step: 5, value: AFF.volume });
  i.dataset.cle = 'volume';
  i.setAttribute('aria-label', 'Volume des sons');
  i.oninput = () => {
    AFF.volume = +i.value;
    if (G && marche) G.sortie.gain.setTargetAtTime(volume(), G.x.currentTime, 0.06);
  };
  i.onchange = garde;
  return i;
}
export function sons(dt, feux, douves, ruine) {
  // ruine : combien de zombies dans le couloir où l'on est (rien dehors)
  vuA = performance.now();
  if (!G || !marche) {
    if (G) bascule();
    return;
  }
  const t = G.x.currentTime;
  cri -= dt;
  rale -= dt;
  if ((fait -= dt) > 0) return;
  fait = 0.1;
  const p = cam.position,
    pres = (x, y, z, l) => borne(1 - Math.hypot(p.x - x, p.y - y, p.z - z) / l, 0, 1) ** 2;
  if (ruine != null) {
    regle(G, { force: vent.brut * 0.22, rafale: 0, feu: 0, eau: 0, abri: 1 }, t);
    if (ruine && rale > 4) rale = al(0.2, 0.9);
    if (rale < 0) {
      rale = ruine ? al(1.8, 4) : al(9, 22);
      grogne(G, t + 0.05, ruine ? al(0.45, 0.8) : al(0.05, 0.14), al(-0.9, 0.9));
    }
    return;
  }
  let feu = 0;
  for (const [x, y, z, , h] of foyers) feu = Math.max(feu, pres(x, y + h * 0.3, z, 14 + h * 5));
  for (const [x, y, z] of feux) feu = Math.max(feu, pres(x, y, z, 9) * 0.4 * jour.feux);
  const n = norme(p.x, p.z),
    eau = Math.max(pres(5.6, 1, 3, 11), douves ? borne(1 - Math.hypot(n - R - 3.3, p.y) / 12, 0, 1) ** 2 : 0);
  regle(
    G,
    { force: vent.brut, rafale: borne((vent.brut - 0.42) / 0.43, 0, 1), feu, eau, abri: n < R && p.y < 6 ? 1 : 0 },
    t,
  );
  if (cri < 0) {
    cri = al(35, 110);
    if (jour.nuit < 0.4) croasse(G, t + 0.05, al(0.12, 0.3), al(-0.8, 0.8));
  }
  if (rale < 0) {
    rale = al(14, 45);
    if (jour.nuit > 0.6)
      for (let i = 0, k = 1 + Math.floor(Math.random() * 2.4), q = t + 0.05; i < k; i++, q += al(0.5, 2.2))
        grogne(G, q, al(0.1, 0.3) * (n > R + 4 ? 1.5 : 1), al(-0.9, 0.9));
  }
}
export const essaiSons = {
  monte,
  regle,
  croasse,
  grogne,
  etat: () => G && { moteur: G.x.state, marche, gain: G.sortie.gain.value, t: G.x.currentTime },
  G: () => G,
};
