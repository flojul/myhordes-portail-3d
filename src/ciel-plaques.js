// Par-dessus la maquette du ciel : plaquettes, noms, tracés et repères. Tout garde la même taille à l'écran, quel
// que soit le zoom ;
// quand les cases rapetissent, une plaquette perd d'abord ses mots, puis ses nombres, et ne sort jamais de sa case
// : elles ne peuvent pas se recouvrir.
const POLICE = 'Nunito, sans-serif',
  borne = (v, a, b) => Math.max(a, Math.min(b, v));
export function plaquesDuCiel(vue, image, D) {
  const o = document.createElement('canvas'),
    k = o.getContext('2d'),
    faits = new Map(),
    larg = new Map();
  o.id = 'plaques';
  o.setAttribute('aria-hidden', 'true');
  document.querySelector('#poudre').before(o);
  let cles = '',
    version = 0,
    dpr = 1;
  const mesure = (t, s, g = 700) => {
    const c = `${g}${s}|${t}`;
    if (!larg.has(c)) {
      k.font = `${g} ${s}px ${POLICE}`;
      larg.set(c, k.measureText(t).width);
    }
    return larg.get(c);
  };
  // Une plaquette dessinée une fois, puis recopiée : [icône, texte] côte à côte sur un fond
  const TAILLES = [
    { i: 11, t: 10, h: 14, m: 2 },
    { i: 14, t: 12, h: 18, m: 3 },
    { i: 16, t: 13, h: 21, m: 4 },
  ];
  const mots = (T, L) =>
    L.reduce(
      (s, [i, n], j) =>
        s + (j ? T.m + 2 : 0) + (i ? T.i : 0) + (i && n !== '' ? 2 : 0) + (n !== '' ? mesure(n, T.t) : 0),
      2 * T.m + 2,
    );
  function plaquette(g, L, fond = 'rgba(52,25,16,.92)', bord = '#c59a62') {
    const c = `${g}|${fond}|${L.map((x) => x.join('=')).join('|')}`;
    let s = faits.get(c);
    if (s) return s;
    const T = TAILLES[g],
      w = Math.ceil(mots(T, L)),
      h = T.h,
      q = document.createElement('canvas');
    q.width = Math.ceil(w * dpr);
    q.height = Math.ceil(h * dpr);
    const x = q.getContext('2d');
    x.scale(dpr, dpr);
    x.fillStyle = fond;
    x.strokeStyle = bord;
    x.lineWidth = 1;
    x.beginPath();
    x.roundRect(0.5, 0.5, w - 1, h - 1, 3);
    x.fill();
    x.stroke();
    x.font = `700 ${T.t}px ${POLICE}`;
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    let a = T.m + 1;
    L.forEach(([i, n], j) => {
      if (j) a += T.m + 2;
      if (i) {
        const p = image(i);
        if (p) {
          const f = Math.min(T.i / p.naturalWidth, T.i / p.naturalHeight, 1),
            u = p.naturalWidth * f,
            v = p.naturalHeight * f;
          x.imageSmoothingEnabled = f < 1;
          x.imageSmoothingQuality = 'high';
          x.drawImage(p, a + (T.i - u) / 2, (h - v) / 2, u, v);
        }
        a += T.i;
        if (n !== '') a += 2;
      }
      if (n !== '') {
        x.fillText(n, a, h / 2 + 0.8);
        a += mesure(n, T.t);
      }
    });
    s = { q, w, h };
    faits.set(c, s);
    return s;
  }
  const pose = (s, x, y) => k.drawImage(s.q, Math.round(x * dpr) / dpr, Math.round(y * dpr) / dpr, s.w, s.h);
  const lignes = (T, L, max) => {
    const R = [[]];
    for (const q of L) {
      const r = R[R.length - 1];
      if (r.length && mots(T, [...r, q]) > max) R.push([q]);
      else r.push(q);
    }
    return R;
  };
  // Ce qui tient dans une case de p points de côté : tout, sinon moins de texte, sinon les plus importants
  function tasse(L, p, haut) {
    const g = p >= 62 ? 2 : p >= 38 ? 1 : 0,
      T = TAILLES[g],
      max = p - 4,
      va = (M) => {
        const R = lignes(T, M, max);
        return R.length * (T.h + 1) <= haut && R.every((r) => mots(T, r) <= max) ? { g, R } : null;
      },
      sec = L.map(([i, n, seul]) => (seul ? [null, n] : [i, '']));
    if (p < 17) return null;
    let t = va(L) || va(sec);
    for (let n = L.length - 1; !t && n; n--) t = va(sec.slice(0, n));
    return t;
  }
  const coupe = (t, s, max) => {
    const L = [''];
    for (const m of t.split(' ')) {
      const d = L[L.length - 1];
      if (d && mesure(d + ' ' + m, s) > max) L.push(m);
      else L[L.length - 1] = d ? d + ' ' + m : m;
    }
    return L;
  };
  const ecrit = (t, x, y, s, coul = '#fff', g = 700) => {
    k.font = `${g} ${s}px ${POLICE}`;
    k.lineJoin = 'round';
    k.lineWidth = 3.5;
    k.strokeStyle = 'rgba(18,8,4,.88)';
    k.strokeText(t, x, y);
    k.fillStyle = coul;
    k.fillText(t, x, y);
  };
  const trait = (coul, l, tirets = []) => {
    k.lineJoin = k.lineCap = 'round';
    k.setLineDash([]);
    k.strokeStyle = 'rgba(20,9,4,.7)';
    k.lineWidth = l + 2.5;
    k.stroke();
    k.setLineDash(tirets);
    k.strokeStyle = coul;
    k.lineWidth = l;
    k.stroke();
    k.setLineDash([]);
  };
  const P = {
    neuf() {
      version++;
      faits.clear();
    },
    change() {
      version++;
    },
    // E : { cases: [{x, y, L, bat, nom}], ici, ville, choisie, limites, traces, bornes, bandeau }
    dessine(E) {
      const w = innerWidth,
        h = innerHeight,
        r = Math.min(devicePixelRatio || 1, 2),
        bd = parseFloat(document.documentElement.style.getPropertyValue('--bandeau')) || 74,
        c = [
          vue.x.toFixed(3),
          vue.z.toFixed(3),
          vue.r.toFixed(3),
          vue.dx.toFixed(1),
          vue.dy.toFixed(1),
          w,
          h,
          r,
          bd,
          version,
        ].join();
      if (c === cles) return;
      cles = c;
      if (r !== dpr) {
        dpr = r;
        faits.clear();
      }
      if (o.width !== Math.round(w * r) || o.height !== Math.round(h * r)) {
        o.width = Math.round(w * r);
        o.height = Math.round(h * r);
      }
      k.setTransform(dpr, 0, 0, dpr, 0, 0);
      k.clearRect(0, 0, w, h);
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      const p = D * vue.ppu(),
        [ox, oy] = vue.ecran(0, 0),
        X = (x) => ox + x * p,
        Y = (y) => oy - y * p,
        pris = [],
        libre = (a, b, l, m) =>
          a + l > 0 &&
          b + m > 0 &&
          a < w &&
          b < h &&
          !pris.some((q) => a < q[0] + q[2] && a + l > q[0] && b < q[1] + q[3] && b + m > q[1]),
        B = E.bornes;
      // Limites et expéditions : une épaisseur d'écran, jamais celle de la maquette
      for (const [S, coul, tirets] of E.limites) {
        k.beginPath();
        for (const [a, b, c2, d] of S) {
          k.moveTo(X(a), Y(b));
          k.lineTo(X(c2), Y(d));
        }
        trait(coul, 2, tirets ? [7, 5] : []);
      }
      E.traces.forEach(([L, coul], i) => {
        const d = ((i % 3) - 1) * Math.min(6, p * 0.1),
          Q = L.map(([x, y]) => [X(x) + d, Y(y) + d]);
        k.beginPath();
        Q.forEach(([a, b], j) => (j ? k.lineTo(a, b) : k.moveTo(a, b)));
        trait(coul, p < 30 ? 2 : 3);
        if (p >= 24) {
          k.fillStyle = coul;
          k.strokeStyle = 'rgba(20,9,4,.8)';
          k.lineWidth = 1;
          for (let j = 1; j < Q.length; j++) {
            const [a, b] = Q[j - 1],
              [c2, e] = Q[j],
              t = Math.atan2(e - b, c2 - a);
            k.save();
            k.translate((a + c2) / 2, (b + e) / 2);
            k.rotate(t);
            k.beginPath();
            k.moveTo(6, 0);
            k.lineTo(-4, -5);
            k.lineTo(-4, 5);
            k.closePath();
            k.fill();
            k.stroke();
            k.restore();
          }
        }
      });
      const cerne = ([x, y], coul, l) => {
        k.beginPath();
        k.rect(X(x) - p / 2 + 1, Y(y) - p / 2 + 1, p - 2, p - 2);
        trait(coul, l);
      };
      if (E.choisie) cerne(E.choisie, '#ffcf6b', 2);
      if (E.ici) cerne(E.ici, '#fff', 2);
      // « Vous », puis le nom de la ville : toujours là, le reste leur laisse la place
      const vous =
        E.ici &&
        (() => {
          const s = plaquette(p < 24 ? 1 : 2, [[null, 'Vous']], '#a5381b', '#f0d79e'),
            x = X(E.ici[0]),
            y = Y(E.ici[1]) - Math.min(p * 0.5, 30) - 7;
          pris.push([x - s.w / 2 - 1, y - s.h, s.w + 2, s.h + 6]);
          return () => {
            pose(s, x - s.w / 2, y - s.h);
            k.beginPath();
            k.moveTo(x - 5, y - 1);
            k.lineTo(x, y + 6);
            k.lineTo(x + 5, y - 1);
            k.fillStyle = '#a5381b';
            k.fill();
            k.strokeStyle = '#f0d79e';
            k.lineWidth = 1;
            k.stroke();
          };
        })();
      const NOMS = [];
      if (E.ville) {
        const s = p < 34 ? 11 : 13,
          l = mesure(E.ville, s) + 6,
          x = X(0),
          y = Y(0) + Math.max(p * 0.5 - s * 0.7, s * 0.9);
        if (libre(x - l / 2, y - s * 0.7, l, s * 1.4)) {
          pris.push([x - l / 2, y - s * 0.7, l, s * 1.4]);
          NOMS.push([E.ville, x, y, s, '#ffe2a8']);
        }
      }
      const fixes = pris.length;
      for (const q of E.cases) {
        const x = X(q.x),
          y = Y(q.y);
        if (x < -p || y < -p || x > w + p || y > h + p) {
          q.bas = 0;
          continue;
        }
        q.bas = 0;
        const loin = p < 46 && q.ic && image(q.ic),
          L = loin ? [...q.L.slice(0, 2), [q.ic, ''], ...q.L.slice(2)] : q.L,
          bat = q.bat && !loin;
        if (!L.length) continue;
        const t = tasse(L, p, bat ? Math.max(15, p * 0.5) : p - 4);
        if (!t) continue;
        const T = TAILLES[t.g],
          H = t.R.length * (T.h + 1) - 1;
        let b = bat ? y + p / 2 - 2 - H : y - H / 2;
        if (
          pris
            .slice(0, fixes)
            .some((v) => x - p / 2 < v[0] + v[2] && x + p / 2 > v[0] && b < v[1] + v[3] && b + H > v[1])
        ) {
          b = y + p / 2 - 2 - H;
          if (
            pris
              .slice(0, fixes)
              .some((v) => x - p / 2 < v[0] + v[2] && x + p / 2 > v[0] && b < v[1] + v[3] && b + H > v[1])
          )
            continue;
        }
        q.bas = H;
        let l = 0;
        for (const R of t.R) {
          const s = plaquette(t.g, R);
          pose(s, x - s.w / 2, b);
          l = Math.max(l, s.w);
          b += T.h + 1;
        }
        pris.push([x - l / 2, b - H - 1, l, H + 1]);
      }
      // Très loin, un citoyen dehors reste un point clair
      if (p < 17)
        for (const q of E.cases)
          if (q.gens) {
            k.beginPath();
            k.arc(X(q.x), Y(q.y), Math.max(2.5, p * 0.2), 0, 7);
            k.fillStyle = '#fff';
            k.fill();
            k.strokeStyle = '#1a0c06';
            k.lineWidth = 1.5;
            k.stroke();
          }
      // Noms des bâtiments : au-dessus, sinon au pied de la case ; celui qui n'a pas de place se tait
      if (p >= 34)
        for (const q of E.cases)
          if (q.nom) {
            const s = p >= 62 ? 12 : 11,
              L = coupe(q.nom, s, Math.max(70, p * 1.05)),
              l = Math.max(...L.map((t) => mesure(t, s))) + 4,
              H = L.length * (s + 2),
              x = X(q.x);
            for (const y of [Y(q.y) - p / 2 + 2, Y(q.y) + p / 2 - 2 - (q.bas ? q.bas + 2 : 0) - H])
              if (libre(x - l / 2, y, l, H)) {
                pris.push([x - l / 2, y, l, H]);
                L.forEach((t, j) => NOMS.push([t, x, y + (j + 0.5) * (s + 2), s, '#fff']));
                break;
              }
          }
      for (const n of NOMS) ecrit(...n);
      vous?.();
      for (const [t, x, y, coul] of E.bornesL || []) {
        const s = plaquette(1, [[null, t]], 'rgba(20,10,5,.92)', coul);
        if (libre(X(x) - s.w / 2, Y(y) - s.h / 2, s.w, s.h)) {
          pose(s, X(x) - s.w / 2, Y(y) - s.h / 2);
          pris.push([X(x) - s.w / 2, Y(y) - s.h / 2, s.w, s.h]);
        }
      }
      // Coordonnées : sur le cadre, et retenues au bord de l'écran quand on s'en approche
      const pas = p < 13 ? 5 : p < 24 ? 2 : 1,
        s = p < 24 ? 11 : 13,
        gx = X(B.x0 - 0.5) - 0.17 * p,
        dx = X(B.x1 + 0.5) + 0.17 * p,
        hy = Y(B.y1 + 0.5) - 0.17 * p,
        by = Y(B.y0 - 0.5) + 0.17 * p,
        ch = Math.max(hy, bd + 12),
        cg = Math.max(gx, 14),
        note = (t, x, y, colle) => {
          if (x < 6 || y < bd + 6 || x > w - 4 || y > h - 4) return;
          if (colle) {
            const m = mesure(String(t), s) / 2 + 5;
            if (!libre(x - m, y - s * 0.72, 2 * m, s * 1.44)) return;
            k.fillStyle = 'rgba(30,14,8,.85)';
            k.beginPath();
            k.roundRect(x - m, y - s * 0.72, 2 * m, s * 1.44, 3);
            k.fill();
            k.fillStyle = '#e9c98d';
            k.font = `700 ${s}px ${POLICE}`;
            k.fillText(t, x, y + 0.5);
          } else ecrit(t, x, y, s, '#e9c98d');
        };
      for (let x = B.x0; x <= B.x1; x++)
        if (!(x % pas)) {
          const a = X(x);
          if (a > cg + 14 || ch === hy) note(x, a, ch, ch !== hy);
          if (by < h - 8) note(x, a, by);
        }
      for (let y = B.y0; y <= B.y1; y++)
        if (!(y % pas)) {
          const a = Y(y);
          if (a > ch + 12) {
            note(y, cg, a, cg !== gx);
            if (dx < w - 6) note(y, dx, a);
          }
        }
    },
  };
  return P;
}
