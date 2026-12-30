// La vue de la carte du ciel : toujours droite, au-dessus. On glisse, on zoome vers le pointeur ou entre deux
// doigts, et tout s'amortit.
const borne = (v, a, b) => Math.max(a, Math.min(b, v)),
  pi = Math.PI;
export function vueDuCiel(cam, toile, actif) {
  const v = {
      x: 0,
      z: 0,
      r: 60,
      but: null,
      ancre: null,
      elan: null,
      pince: false,
      dx: 0,
      dy: 0,
      dy0: 0,
      marge: 56,
      L: 100,
      H: 100,
      cx: 0,
      cz: 0,
      rMin: 26,
      rMax: 400,
      rTout: 300,
    },
    D = new Map();
  const ppu = (v.ppu = (r = v.r) => innerHeight / (2 * Math.tan((cam.fov * pi) / 360) * r)); // points d'écran par unité de la maquette
  v.ecran = (x, z) => {
    const k = ppu();
    return [innerWidth / 2 - v.dx + (x - v.x) * k, innerHeight / 2 - v.dy + (z - v.z) * k];
  };
  v.monde = (a, b) => {
    const k = ppu();
    return [v.x + (a - innerWidth / 2 + v.dx) / k, v.z + (b - innerHeight / 2 + v.dy) / k];
  };
  v.libre = () => [innerWidth / 2 - Math.abs(v.dx), innerHeight / 2 - Math.abs(v.dy0) - v.marge]; // demi-largeur et demi-hauteur que rien ne couvre
  // La carte ne quitte jamais l'écran ; plus petite que lui, elle peut suivre le pointeur, et revient au milieu
  // quand on la voit entière
  const marge = (n, r) => (n > 0 ? n : -n * borne((1 - r / v.rTout) * 3, 0, 1)),
    cadre = (x, z, r) => {
      const [a, b] = v.libre(),
        k = ppu(r),
        lx = marge(v.L / 2 + 6 - a / k, r),
        lz = marge(v.H / 2 + 6 - b / k, r);
      return [borne(x, v.cx - lx, v.cx + lx), borne(z, v.cz - lz, v.cz + lz)];
    };
  v.place = (x, z, r) => {
    Object.assign(v, { x, z, r, but: null, ancre: null, elan: null });
  };
  v.va = (x, z, r, vite = 3.4) => {
    v.ancre = v.elan = null;
    v.but = { x, z, r, vite };
  };
  v.vers = (x, z, r) => {
    v.va(...cadre(x, z, r), r);
  };
  const tient = (a, b, X, Z) => {
    const k = ppu();
    v.x = X - (a - innerWidth / 2 + v.dx) / k;
    v.z = Z - (b - innerHeight / 2 + v.dy) / k;
  }; // le point de la carte reste sous le doigt
  toile.addEventListener(
    'wheel',
    (e) => {
      if (!actif()) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 240 : 1),
        f = Math.exp(borne(d, -160, 160) * (e.ctrlKey ? 0.012 : 0.0021)),
        r = borne((v.ancre?.r ?? v.r) * f, v.rMin, v.rMax),
        T = v.tenu,
        meme = T && performance.now() - T.t < 900 && Math.hypot(T.a - e.clientX, T.b - e.clientY) < 4,
        [X, Z] = meme ? [T.X, T.Z] : v.monde(e.clientX, e.clientY);
      v.but = v.elan = null;
      v.ancre = v.tenu = { a: e.clientX, b: e.clientY, X, Z, r, t: performance.now() }; // tant que la souris ne bouge pas, c'est toujours le même point qui est visé
    },
    { passive: false },
  );
  let av = null,
    etait = 0;
  const milieu = () => {
    const [p, q] = [...D.values()];
    return { a: (p.a + q.a) / 2, b: (p.b + q.b) / 2, d: Math.max(20, Math.hypot(p.a - q.a, p.b - q.b)) };
  };
  const saisit = () => {
    if (D.size === 2) {
      const m = milieu(),
        [X, Z] = v.monde(m.a, m.b);
      av = { ...m, X, Z, r: v.r, deux: true };
      v.pince = true;
    } else if (D.size === 1) {
      const [p] = D.values(),
        [X, Z] = v.monde(p.a, p.b);
      av = { a: p.a, b: p.b, X, Z };
    } else av = null;
  };
  toile.addEventListener('pointerdown', (e) => {
    if (!actif()) return;
    if (!D.size) v.pince = false;
    v.tenu = null;
    D.set(e.pointerId, { a: e.clientX, b: e.clientY });
    if (D.size < 3) {
      v.elan = v.ancre = null;
      if (D.size === 2) v.but = null;
      saisit();
    }
  });
  toile.addEventListener('pointermove', (e) => {
    const p = D.get(e.pointerId);
    if (!p || !actif()) return;
    p.a = e.clientX;
    p.b = e.clientY;
    if (!av) return;
    if (av.deux && D.size >= 2) {
      const m = milieu();
      v.r = borne((av.r * av.d) / m.d, v.rMin, v.rMax);
      tient(m.a, m.b, av.X, av.Z);
      return;
    }
    if (!av.bouge && Math.hypot(p.a - av.a, p.b - av.b) < 5) return;
    if (!av.bouge) {
      av.bouge = true;
      v.but = null;
      [av.X, av.Z] = v.monde(p.a, p.b);
      try {
        toile.setPointerCapture(e.pointerId);
      } catch {
        /* doigt déjà levé */
      }
    }
    const x = v.x,
      z = v.z,
      t = performance.now(),
      dt = Math.max(8, t - etait) / 1000;
    etait = t;
    tient(p.a, p.b, av.X, av.Z);
    const w = Math.min(1, dt * 18);
    av.vx = (av.vx || 0) * (1 - w) + ((v.x - x) / dt) * w;
    av.vz = (av.vz || 0) * (1 - w) + ((v.z - z) / dt) * w;
  });
  const leve = (e) => {
    if (!D.delete(e.pointerId)) return;
    if (!D.size && av?.bouge && performance.now() - etait < 60) {
      const m = 900 / ppu(),
        n = Math.hypot(av.vx, av.vz),
        k = n > m ? m / n : 1;
      v.elan = { x: av.vx * k, z: av.vz * k };
    }
    saisit();
  };
  for (const n of ['pointerup', 'pointercancel']) toile.addEventListener(n, leve);
  addEventListener('blur', () => {
    D.clear();
    av = null;
  });
  v.oublie = () => {
    D.clear();
    av = null;
    v.pince = false;
  };
  v.avance = (dt) => {
    if (v.but) {
      const b = v.but,
        a = 1 - Math.exp(-dt * b.vite);
      v.x += (b.x - v.x) * a;
      v.z += (b.z - v.z) * a;
      v.r *= (b.r / v.r) ** a;
      if (Math.abs(b.r / v.r - 1) < 0.002 && Math.hypot(b.x - v.x, b.z - v.z) * ppu() < 0.4) {
        v.x = b.x;
        v.z = b.z;
        v.r = b.r;
        v.but = null;
      }
    } else if (v.ancre) {
      const A = v.ancre;
      v.r *= (A.r / v.r) ** (1 - Math.exp(-dt * 11));
      if (Math.abs(A.r / v.r - 1) < 0.001) {
        v.r = A.r;
        v.ancre = null;
      }
      tient(A.a, A.b, A.X, A.Z);
    } else if (v.elan) {
      const e = v.elan,
        a = Math.exp(-dt * 5);
      v.x += e.x * dt;
      v.z += e.z * dt;
      e.x *= a;
      e.z *= a;
      if (Math.hypot(e.x, e.z) * ppu() < 4) v.elan = null;
    }
    if (!v.but) {
      const [x, z] = cadre(v.x, v.z, v.r),
        a = v.ancre || D.size ? 1 : 1 - Math.exp(-dt * 9);
      v.x += (x - v.x) * a;
      v.z += (z - v.z) * a;
    }
    cam.position.set(v.x, v.r, v.z);
    cam.up.set(0, 0, -1);
    cam.lookAt(v.x, 0, v.z);
  };
  return v;
}
