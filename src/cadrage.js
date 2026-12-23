// Cadrage du dehors sur les petits écrans : le personnage et son camp restent ensemble dans la partie libre de l'image,
// et les quatre boutons de direction ne couvrent ni le personnage ni le bord de l'écran.
const TOUR = 3.4;                                          // un camp et ses affaires, autour de son centre

// Décalage au sol du point visé, vers le camp, quand il sortirait du champ. r : recul de la caméra ; l : largeur libre, en pixels
export function versCamp(cam, moi, camp, r, l) {
  if (!camp) return [0, 0]; const e = cam.matrixWorld.elements, n = Math.hypot(e[0], e[2]) || 1, ax = e[0] / n, az = e[2] / n, lat = (camp.cx - moi.x) * ax + (camp.cz - moi.z) * az, demi = r * Math.tan(cam.fov * Math.PI / 360) * l / innerHeight;
  const d = Math.sign(lat) * Math.max(0, Math.min(Math.abs(lat) / 2, Math.abs(lat) + TOUR - demi)); return [ax * d, az * d];
}

// Range des boutons { x, y, l, h } (centre et taille voulus) dans [x0, y0, x1, y1] : chacun prend la place libre la plus proche, hors du corps [g, h, d, b]
// et des autres, sans passer de l'autre côté du personnage
export function range(L, corps, [x0, y0, x1, y1]) {
  const pris = [corps], tour = 16, pas = 8, mx = (corps[0] + corps[2]) / 2, my = (corps[1] + corps[3]) / 2;
  for (const q of L) {
    const a = q.l / 2, b = q.h / 2, X = (v) => Math.min(x1 - a, Math.max(x0 + a, v)), Y = (v) => Math.min(y1 - b, Math.max(y0 + b, v)), libre = (x, y) => pris.every(([g, h, d, c]) => x + a <= g || x - a >= d || y + b <= h || y - b >= c), u = X(q.x), v = Y(q.y), n = Math.hypot(q.x - mx, q.y - my) || 1, cote = (x, y) => (x - mx) * (q.x - mx) + (y - my) * (q.y - my) > n * Math.hypot(x - mx, y - my) * .3; let x = u, y = v;
    cherche: for (let r = 0; r < 320; r += pas) for (let i = 0; i < (r ? tour : 1); i++) { const c = X(u + Math.cos(i / tour * 2 * Math.PI) * r), d = Y(v + Math.sin(i / tour * 2 * Math.PI) * r); if (cote(c, d) && libre(c, d)) { x = c; y = d; break cherche; } }
    q.x = x; q.y = y; pris.push([x - a - 4, y - b - 4, x + a + 4, y + b + 4]);
  }
}
