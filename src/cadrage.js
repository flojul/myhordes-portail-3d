// Cadrage du dehors sur les petits écrans : le personnage et son camp restent ensemble dans la partie libre de l'image.
const TOUR = 3.4;                                          // un camp et ses affaires, autour de son centre

// Décalage au sol du point visé, vers le camp, quand il sortirait du champ. r : recul de la caméra ; l : largeur libre, en pixels
export function versCamp(cam, moi, camp, r, l) {
  if (!camp) return [0, 0]; const e = cam.matrixWorld.elements, n = Math.hypot(e[0], e[2]) || 1, ax = e[0] / n, az = e[2] / n, lat = (camp.cx - moi.x) * ax + (camp.cz - moi.z) * az, demi = r * Math.tan(cam.fov * Math.PI / 360) * l / innerHeight;
  const d = Math.sign(lat) * Math.max(0, Math.min(Math.abs(lat) / 2, Math.abs(lat) + TOUR - demi)); return [ax * d, az * d];
}
