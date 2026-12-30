// Le bichon de l'Apprivoiseur. Son modèle est d'un seul bloc : un squelette lui est donné ici, et chaque sommet
// suit les os les plus proches.
// Les pattes ne glissent pas : une patte posée garde sa place au sol jusqu'à ce qu'elle se lève, et le pas avance
// de la distance parcourue.
import * as THREE from 'three';
import { scene, pieces, sol } from './base.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  borne = (v, a, b) => Math.max(a, Math.min(b, v)),
  pas = (a, b, x) => {
    const k = borne((x - a) / (b - a), 0, 1);
    return k * k * (3 - 2 * k);
  },
  tourne = (d) => Math.atan2(Math.sin(d), Math.cos(d)),
  TOUR = Math.PI * 2;
/* ---------- Squelette, dans la pose du modèle : regarde vers +z ---------- */
const OS = {
    bassin: [0, 0.24, -0.15],
    dos: [0, 0.245, 0.1],
    cou: [0, 0.29, 0.12, 'dos'],
    tete: [0, 0.375, 0.17, 'cou'],
    oreilleG: [-0.05, 0.475, 0.19, 'tete'],
    oreilleD: [0.05, 0.475, 0.19, 'tete'],
    queue: [0, 0.275, -0.185, 'bassin'],
    bout: [0, 0.345, -0.22, 'queue'],
  },
  NOMS = Object.keys(OS);
// Pattes : hanche, genou, bout ; pli : sens où le genou part ; phases au pas et au trot
const PATTES = [
  [-1, -0.145, -1, 0, 0],
  [-1, 0.118, 1, 0.25, 0.5],
  [1, -0.145, -1, 0.5, 0.5],
  [1, 0.118, 1, 0.75, 1],
].map(([s, z, pli, marche, trot]) => {
  const av = z > 0;
  return {
    av,
    s,
    pli: V(0, 0, av ? -1 : 1),
    marche,
    trot,
    h: V(s * 0.047, 0.2, z),
    g: V(s * 0.047, 0.118, av ? 0.112 : -0.138),
    b: V(s * 0.048, 0.022, av ? 0.135 : -0.15),
  };
});
for (const p of PATTES) {
  p.l1 = p.h.distanceTo(p.g);
  p.l2 = p.g.distanceTo(p.b);
  p.d1 = p.g.clone().sub(p.h).normalize();
  p.d2 = p.b.clone().sub(p.g).normalize();
}
const iPatte = (k, bas) => NOMS.length + k * 2 + bas;
function poids(x, y, z) {
  const P = [],
    met = (i, w) => {
      if (w > 0.001) P.push([i, w]);
    },
    n = (o) => NOMS.indexOf(o);
  let reste = 1;
  const prend = (w) => {
    const r = reste * w;
    reste -= r;
    return r;
  };
  const oreille = prend(pas(0.468, 0.5, y) * pas(0.018, 0.034, Math.abs(x)) * pas(0.1, 0.14, z));
  met(n(x < 0 ? 'oreilleG' : 'oreilleD'), oreille);
  met(n('tete'), prend(Math.max(pas(0.335, 0.385, y) * pas(0.05, 0.1, z), pas(0.2, 0.24, z) * pas(0.24, 0.28, y))));
  met(n('cou'), prend(pas(0.25, 0.315, y) * pas(0.03, 0.11, z)));
  met(n('bout'), prend(pas(0.325, 0.37, y) * pas(-0.15, -0.19, z)));
  met(n('queue'), prend(pas(0.268, 0.31, y) * pas(-0.15, -0.185, z)));
  const k = (x < 0 ? 0 : 2) + (z > 0 ? 1 : 0),
    zl = z > 0 ? 0.125 : -0.143,
    patte = prend(pas(0.21, 0.135, y) * pas(0.088, 0.05, Math.abs(z - zl)) * pas(0, 0.02, Math.abs(x))),
    b = pas(0.138, 0.098, y);
  met(iPatte(k, 0), patte * (1 - b));
  met(iPatte(k, 1), patte * b);
  const a = pas(-0.12, 0.07, z);
  met(n('dos'), reste * a);
  met(n('bassin'), reste * (1 - a));
  P.sort((u, v) => v[1] - u[1]);
  P.length = Math.min(4, P.length);
  const s = P.reduce((t, q) => t + q[1], 0);
  return P.map(([i, w]) => [i, w / s]);
}
let parts = null;
function habille() {
  return pieces.chien.map(({ g, n }) => {
    const P = g.attributes.position,
      I = new Uint16Array(P.count * 4),
      W = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++)
      (n === 'toile'
        ? [[NOMS.indexOf('cou'), 1]]
        : n === 'noir'
          ? [[NOMS.indexOf('tete'), 1]]
          : poids(P.getX(i), P.getY(i), P.getZ(i))
      ).forEach(([k, w], j) => {
        I[i * 4 + j] = k;
        W[i * 4 + j] = w;
      });
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    return [
      g,
      new THREE.MeshStandardMaterial(
        n === 'peau'
          ? { color: '#cdc6ba', vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }
          : n === 'noir'
            ? { color: '#0a0806', roughness: 0.3 }
            : { vertexColors: true, roughness: 0.7 },
      ),
    ];
  });
}

/* ---------- Attitudes : [hauteur et recul du bassin, assiette, cou, tête, bouts des pattes arrière et avant] ---------- */
const ATT = {
    debout: { y: 0.228, z: -0.15, a: 0, cou: 0, tete: 0, queue: 0, ar: [0.048, -0.15], av: [0.048, 0.135] },
    assis: {
      y: 0.112,
      z: -0.105,
      a: -0.62,
      cou: 0.2,
      tete: 0.36,
      queue: -0.95,
      ar: [0.075, -0.005],
      av: [0.045, 0.118],
    },
    couche: {
      y: 0.1,
      z: -0.15,
      a: -0.03,
      cou: -0.02,
      tete: 0.05,
      queue: -0.75,
      ar: [0.085, -0.045],
      av: [0.055, 0.27],
    },
  },
  CLES = ['y', 'z', 'a', 'cou', 'tete', 'queue'],
  TAILLE = 0.95;
const A = V(),
  B = V(),
  C = V(),
  D = V(),
  Q = new THREE.Quaternion();

export class Chien {
  constructor() {
    parts ||= habille();
    this.g = new THREE.Group();
    const O = (this.os = {}),
      L = NOMS.map((n) => {
        const b = (O[n] = new THREE.Bone()),
          [x, y, z, de] = OS[n],
          p = de ? OS[de] : [0, 0, 0];
        b.position.set(x - p[0], y - p[1], z - p[2]);
        (de ? O[de] : this.g).add(b);
        return b;
      });
    this.pattes = PATTES.map((p) => {
      const os = [p.h, p.g].map((q) => {
        const b = new THREE.Bone();
        b.position.copy(q);
        this.g.add(b);
        L.push(b);
        return b;
      });
      return { p, os, x: 0, y: 0, z: 0, x0: 0, z0: 0, leve: false, u: 0, h: 0 };
    });
    this.g.updateMatrixWorld(true);
    const S = new THREE.Skeleton(L);
    for (const [g, m] of parts) {
      const k = new THREE.SkinnedMesh(g, m);
      k.bind(S, k.matrixWorld);
      k.castShadow = k.receiveShadow = true;
      k.boundingSphere = new THREE.Sphere(V(0, 0.28, 0), 0.6);
      this.g.add(k);
    }
    this.g.scale.setScalar(TAILLE);
    scene.add(this.g);
    this.p = V();
    this.ry = this.v = this.phase = this.souffle = this.queue = this.essouffle = 0;
    this.att = { ...ATT.debout, ar: [...ATT.debout.ar], av: [...ATT.debout.av] };
    this.vers = 'debout';
    this.fin = 0;
    this.regard = [0, 0];
    this.but = [0, 0];
    this.coup = [0, 0];
  }
  monde(x, z) {
    const s = Math.sin(this.ry),
      c = Math.cos(this.ry);
    return [this.p.x + (x * c + z * s) * TAILLE, this.p.z + (z * c - x * s) * TAILLE];
  }
  // La place d'une patte sous le corps, dans l'attitude du moment
  sous(q) {
    const [x, z] = q.p.av ? this.att.av : this.att.ar;
    return this.monde(x * q.p.s, z);
  }
  // x, y, z, ry : où se tenir et vers où ; libre : décalage propre à chaque chien ; calme : son maître n'est pas là
  // ; plancher : hauteur imposée (chemin de ronde)
  suis(x, y, z, ry, dt, t, libre = 0, calme = false, plancher = null) {
    const dx = x - this.p.x,
      dz = z - this.p.z,
      d = Math.hypot(dx, dz),
      haut = plancher == null ? sol : () => plancher;
    t += libre;
    if (!this.la || d > 12) {
      this.p.set(x, y, z);
      this.ry = ry;
      this.v = 0;
      this.la = true;
      for (const q of this.pattes) {
        [q.x, q.z] = this.sous(q);
        q.leve = false;
        q.h = 0;
      }
      this.suis(x, y, z, ry, 0, t - libre, libre, calme, plancher);
      return;
    }
    // Il part quand son maître s'éloigne, ralentit en arrivant, et marche toujours droit devant lui
    this.va = d > (this.va ? 0.14 : 0.5);
    const face = this.va ? Math.atan2(dx, dz) : ry,
      e = tourne(face - this.ry),
      pret = this.att.y > 0.2,
      vb = this.va && pret ? Math.min(3.3, 0.35 + d * 1.9) * pas(1.5, 0.5, Math.abs(e)) : 0;
    this.v += (vb - this.v) * Math.min(1, dt * (vb > this.v ? 4 : 9));
    if (this.v < 0.02) this.v = 0;
    const vire =
      borne(e, -dt * 4.5, dt * 4.5) * (this.va ? 1 : this.vers === 'debout' && Math.abs(e) > 0.25 ? 0.45 : 0);
    this.ry += pret ? vire : 0;
    const l = this.v * dt;
    this.p.x += Math.sin(this.ry) * l;
    this.p.z += Math.cos(this.ry) * l;
    this.p.y = haut(this.p.x, this.p.z);
    // Au repos, il reste debout un instant, s'assoit, se couche, se relève parfois
    if (this.va || (!calme && this.vers === 'debout' && Math.abs(e) > 0.5)) {
      this.vers = 'debout';
      this.fin = t + 1.2 + Math.random() * 2.5;
    } else if (t > this.fin || this.fin > t + 60) {
      const r = Math.random();
      this.vers =
        this.vers === 'debout'
          ? calme || r < 0.25
            ? 'couche'
            : 'assis'
          : this.vers === 'assis'
            ? r < 0.55
              ? 'couche'
              : 'debout'
            : r < (calme ? 0.85 : 0.5)
              ? 'couche'
              : 'assis';
      this.fin = t + (this.vers === 'debout' ? 2.5 : 9) + Math.random() * (this.vers === 'couche' ? 22 : 9);
    }
    {
      const but = ATT[this.vers],
        k = Math.min(1, dt * (this.va ? 9 : 3.2)),
        a = this.att;
      for (const c of CLES) a[c] += (but[c] - a[c]) * k;
      for (const c of ['ar', 'av']) for (const i of [0, 1]) a[c][i] += (but[c][i] - a[c][i]) * k;
    }
    this.pose(dt, t, haut);
  }
  pattesVont(dt, haut) {
    const v = this.v,
      F = 0.25 + 0.13 * v,
      appui = borne(0.66 - 0.11 * v, 0.36, 0.64),
      trot = pas(0.5, 1.1, v);
    if (v) this.phase = (this.phase + (v * dt) / F) % 1;
    const s = Math.sin(this.ry),
      c = Math.cos(this.ry);
    let enLair = 0;
    this.pattes.forEach((q) => {
      const u = (this.phase + q.p.marche + (q.p.trot - q.p.marche) * trot) % 1,
        [hx, hz] = this.sous(q);
      q.rec = Math.hypot(q.x - hx, q.z - hz);
      if (v > 0.08) {
        // en marche : la patte levée vise l'endroit où elle portera le corps au milieu de son appui
        const libre = u >= appui;
        if (libre && !q.leve) {
          q.x0 = q.x;
          q.z0 = q.z;
          q.leve = true;
        }
        if (!libre) {
          q.leve = false;
          q.h = 0;
          if (q.rec > F * 0.9) {
            q.x = hx;
            q.z = hz;
          }
        } else {
          const k = (u - appui) / (1 - appui),
            av = F * (1 - u) + (F * appui) / 2,
            m = pas(0, 1, k);
          q.x = q.x0 + (hx + s * av - q.x0) * m;
          q.z = q.z0 + (hz + c * av - q.z0) * m;
          q.h = Math.sin(k * Math.PI) * (0.028 + 0.012 * v);
        }
        q.u = 0;
      } else if (q.leve || q.u) {
        // à l'arrêt : elle finit son geste et se pose sous le corps
        if (!q.u) {
          q.x0 = q.x;
          q.z0 = q.z;
          q.h0 = q.h;
        }
        q.u = Math.min(1, q.u + dt / 0.2);
        const m = pas(0, 1, q.u);
        q.x = q.x0 + (hx - q.x0) * m;
        q.z = q.z0 + (hz - q.z0) * m;
        q.h = q.h0 * (1 - m) + Math.sin(q.u * Math.PI) * 0.018;
        q.leve = q.u < 1;
        if (!q.leve) {
          q.u = q.h = 0;
        } else enLair++;
      }
    });
    if (v <= 0.08 && enLair < 2) {
      const q = this.pattes.filter((q) => !q.leve && q.rec > 0.022).sort((a, b) => b.rec - a.rec)[0];
      if (q) {
        q.leve = true;
        q.h = 0;
      }
    }
    for (const q of this.pattes) q.y = haut(q.x, q.z) + q.h;
  }
  pose(dt, t, haut) {
    const O = this.os,
      a = this.att,
      v = this.v,
      court = borne(v / 2.2, 0, 1),
      deb = pas(0.12, 0.22, a.y);
    this.pattesVont(dt, haut);
    this.essouffle += (court - this.essouffle) * Math.min(1, dt * (court > this.essouffle ? 0.6 : 0.12));
    this.souffle += dt * (1.9 + 9 * this.essouffle);
    // Il regarde ailleurs de temps en temps, flaire le sol, dresse l'oreille
    if (t > (this.vire || 0) || this.vire > t + 30) {
      this.vire = t + 1.4 + Math.random() * 4;
      const r = Math.random();
      this.but =
        v > 0.3
          ? [0, 0.05]
          : r < 0.2 && this.vers === 'debout'
            ? [(Math.random() - 0.5) * 0.5, 0.95]
            : r < 0.3 && this.vers === 'couche'
              ? [0.25, 0.5]
              : [(Math.random() - 0.5) * 1.7, (Math.random() - 0.6) * 0.35];
      if (Math.random() < 0.5) this.coup = [Math.random() < 0.5 ? 0 : 1, t];
    }
    for (const i of [0, 1]) this.regard[i] += (this.but[i] - this.regard[i]) * Math.min(1, dt * 4.5);
    const r = Math.sin(this.souffle),
      bat = Math.cos(this.phase * TOUR * 2) * court,
      [lacet, piq] = this.regard,
      flaire = pas(0.4, 0.95, piq);
    O.bassin.position.set(0, a.y + bat * 0.009 - court * 0.008, a.z);
    O.bassin.rotation.set(a.a - bat * 0.035, 0, Math.sin(this.phase * TOUR) * 0.05 * court);
    O.bassin.scale.set(1 + r * 0.006, 1 + r * 0.006, 1);
    A.set(0, 0.005, 0.25).applyEuler(O.bassin.rotation);
    O.dos.position.copy(O.bassin.position).add(A);
    O.dos.position.y -= 0.03 * flaire * deb;
    O.dos.rotation.set(
      a.a - bat * 0.035 + 0.12 * flaire * deb,
      lacet * 0.12,
      -Math.sin(this.phase * TOUR) * 0.04 * court,
    );
    O.dos.scale.set(1 + r * 0.018, 1 + r * 0.014, 1);
    O.cou.rotation.set(a.cou + piq * 0.75 + 0.1 * court - r * 0.012, lacet * 0.4, 0);
    O.tete.rotation.set(
      a.tete + piq * 0.3 - 0.1 * court + r * 0.02 * this.essouffle + bat * 0.03,
      lacet * 0.6,
      Math.sin(t * 0.37) * 0.1 * (1 - court),
    );
    this.queue +=
      dt *
      (this.vers === 'couche' ? 3.2 : 9 + 5 * court) *
      (this.vers === 'couche' ? pas(0.2, 0.7, Math.sin(t * 0.5)) : pas(-0.75, -0.2, Math.sin(t * 0.33)));
    const w = Math.sin(this.queue) * (this.vers === 'couche' ? 0.28 : 0.42);
    O.queue.rotation.set(a.queue - 0.22 * court, 0, w);
    O.bout.rotation.set(-0.12 - a.queue * 0.25, 0, w * 0.7 + Math.sin(this.queue - 0.7) * 0.16);
    {
      const [cote, t0] = this.coup,
        u = (t - t0) / 0.45,
        c = u > 0 && u < 1 ? Math.sin(u * TOUR * 1.5) * (1 - u) * 0.45 : 0;
      O.oreilleG.rotation.set(-0.3 * court - bat * 0.1, 0, 0.04 + (cote ? 0 : c));
      O.oreilleD.rotation.set(-0.3 * court - bat * 0.1, 0, -0.04 - (cote ? c : 0));
    }
    this.g.position.copy(this.p);
    this.g.rotation.y = this.ry;
    const s = Math.sin(this.ry),
      c = Math.cos(this.ry);
    for (const q of this.pattes) {
      // du corps au sol : le genou plie, et la patte va toujours jusqu'à son appui
      const {
          p,
          os: [h, b],
        } = q,
        O2 = p.av ? O.dos : O.bassin,
        R = p.av ? OS.dos : OS.bassin;
      A.copy(p.h).sub(D.fromArray(R)).applyEuler(O2.rotation).add(O2.position);
      const x = q.x - this.p.x,
        z = q.z - this.p.z;
      B.set((x * c - z * s) / TAILLE, (q.y - this.p.y) / TAILLE + 0.022, (x * s + z * c) / TAILLE);
      C.copy(B).sub(A);
      const d = C.length();
      C.divideScalar(d || 1);
      const f = borne(d, 0.03, p.l1 + p.l2 - 0.0005),
        m = (p.l1 * p.l1 - p.l2 * p.l2 + f * f) / (2 * f),
        n = Math.sqrt(Math.max(0, p.l1 * p.l1 - m * m));
      D.copy(p.pli).addScaledVector(C, -p.pli.dot(C)).normalize();
      D.multiplyScalar(n).addScaledVector(C, (m * d) / f); // D : le genou, depuis la hanche
      h.position.copy(A);
      h.quaternion.setFromUnitVectors(p.d1, V2.copy(D).normalize());
      b.position.copy(A).add(D);
      b.quaternion.setFromUnitVectors(p.d2, V2.copy(B).sub(b.position).normalize());
      b.position.copy(B).addScaledVector(V2, -p.l2);
    }
  }
}
const V2 = V();
