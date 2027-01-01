// A mão: corpo com massa, presa ao cursor por uma mola, e dedos que mudam de pose.
import * as THREE from 'three';

const FINGERS = [-0.82, -0.28, 0.27, 0.8];
// curl: dobra de cada junta | tilt: inclinação do punho | roll: giro da palma | at: que ponto da mão encosta no alvo
const POSE = {
  idle: { curl: [0.5, 0.5, 0.4], index: null, thumb: 0.25, spread: 0.1, tilt: -0.22, roll: 0, turn: 1.0, at: 'grip' },
  ready: { curl: [0.25, 0.4, 0.35], index: null, thumb: -0.25, spread: 0.2, tilt: -0.3, roll: 0, turn: 1.0, at: 'grip' },
  grab: { curl: [0.8, 0.8, 0.6], index: null, thumb: 0.6, spread: 0.02, tilt: -0.22, roll: 0, turn: 1.0, at: 'grip' },
  wide: { curl: [0.35, 0.5, 0.4], index: null, thumb: 0.1, spread: 0.2, tilt: -0.22, roll: 0, turn: 1.0, at: 'grip' },
  lift: { curl: [0.35, 0.5, 0.45], index: null, thumb: 0.1, spread: 0.2, tilt: 0.1, roll: Math.PI, turn: 0.25, at: 'palm' },
  dig: { curl: [1.25, 1.4, 0.9], index: [0.12, 0.12, 0.08], thumb: 0.9, spread: 0, tilt: -0.7, roll: 0, turn: 0.75, at: 'index' },
  smite: { curl: [0, 0.05, 0.05], index: null, thumb: -0.4, spread: 0.26, tilt: -0.15, roll: 0, turn: 0.25, at: 'palm' },
};
const v = new THREE.Vector3(), acc = new THREE.Vector3();

export class Hand {
  constructor(scene) {
    this.root = new THREE.Group();
    this.sway = new THREE.Group(); this.root.add(this.sway);
    this.palm = new THREE.Group(); this.sway.add(this.palm);
    const mat = this.mat = new THREE.MeshLambertMaterial({ color: 0xf6dcc0, emissive: 0x3a2418 });
    const nail = new THREE.MeshLambertMaterial({ color: 0xfff1e2, emissive: 0x3a2a20 });
    const add = (g, m, p, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
    const ball = new THREE.SphereGeometry(1, 20, 14);
    add(ball, mat, this.palm, 0, 0, 0, 1.18, 0.5, 1.2);
    add(ball, mat, this.palm, 0, 0.03, -0.62, 1.16, 0.4, 0.62);
    add(ball, mat, this.palm, -0.68, -0.16, 0.3, 0.55, 0.44, 0.78);
    add(ball, mat, this.palm, 0.7, -0.08, 0.35, 0.48, 0.42, 0.75);
    add(new THREE.CapsuleGeometry(0.62, 2.0, 6, 18), mat, this.palm, 0, 0.05, 2.0, 1.08, 1, 0.82).rotation.x = Math.PI / 2;
    // punho de nuvem: some com o braço sem parecer cortado
    const cloud = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x55606a });
    this.cloud = [];
    for (let i = 0; i < 11; i++) { const g = i / 11 * 6.283, s = 0.34 + (i * 7 % 5) * 0.05; this.cloud.push(add(ball, cloud, this.palm, Math.cos(g) * 0.66, Math.sin(g) * 0.58, 3.05 + (i % 3) * 0.2, s, s, s)); }
    this.cloud.push(add(ball, cloud, this.palm, 0, 0.05, 3.4, 0.72, 0.62, 0.5));

    const finger = (x, y, z, len, r) => {
      const J = []; let p = this.palm;
      for (let i = 0; i < 3; i++) {
        const j = new THREE.Group();
        if (i) j.position.z = -len[i - 1]; else j.position.set(x, y, z);
        const rr = r * (1 - i * 0.1);
        add(new THREE.CapsuleGeometry(rr, len[i], 5, 14), mat, j, 0, 0, -len[i] / 2).rotation.x = Math.PI / 2;
        if (i === 2) add(ball, nail, j, 0, rr * 0.72, -len[i] * 0.95, rr * 0.62, rr * 0.36, rr * 0.8);
        p.add(j); p = j; J.push(j);
      }
      const tip = new THREE.Object3D(); tip.position.z = -len[2] - r * 0.6; p.add(tip);
      return { J, tip };
    };
    this.f = FINGERS.map((x, i) => finger(x, 0, -0.98 + Math.abs(x - 0.0) * 0.16, [[0.72, 0.56, 0.42], [0.84, 0.64, 0.46], [0.78, 0.6, 0.44], [0.58, 0.44, 0.36]][i], [0.29, 0.3, 0.29, 0.25][i]));
    this.th = finger(-0.98, -0.16, -0.05, [0.62, 0.52, 0.42], 0.31);
    this.palmPoint = new THREE.Object3D(); this.palmPoint.position.set(0, -0.6, -0.3); this.palm.add(this.palmPoint);
    scene.add(this.root);

    this.cur = structuredClone(POSE.idle); this.cur.index = [...POSE.idle.curl];
    for (const k in POSE) this.solve(POSE[k]);
    this.cur.off = POSE.idle.off.clone();
    this.name = 'idle';
    this.pos = new THREE.Vector3(0, 12, 0); this.vel = new THREE.Vector3();
    this.target = new THREE.Vector3(0, 8, 0); this.tVel = new THREE.Vector3(); this.last = new THREE.Vector3(0, 8, 0);
    this.hist = [];
    this.tx = 0; this.tz = 0; this.vtx = 0; this.vtz = 0;
    this.punch = 0; this.punchV = 0; this.time = 0; this.tremble = 0;
  }

  apply(p) {
    this.palm.rotation.set(p.tilt, p.turn, p.roll, 'YXZ');
    this.f.forEach((f, i) => {
      const c = i === 0 ? p.index || p.curl : p.curl;
      f.J[0].rotation.set(-c[0], -FINGERS[i] * p.spread * 1.6, 0);
      f.J[1].rotation.x = -c[1]; f.J[2].rotation.x = -c[2];
    });
    this.th.J[0].rotation.set(-0.55 - p.thumb * 0.5, 0.75 - p.thumb * 0.85, 0);
    this.th.J[1].rotation.set(-0.1, -0.2 - p.thumb * 0.55, 0); this.th.J[2].rotation.set(-0.1, -0.15 - p.thumb * 0.5, 0);
  }
  /** Descobre onde pôr a palma para que a ponta certa caia na origem. */
  solve(p) {
    this.sway.rotation.set(0, 0, 0); this.sway.scale.set(1, 1, 1);
    this.root.scale.setScalar(1); this.palm.position.set(0, 0, 0); this.apply(p); this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.root.updateMatrixWorld(true);
    const o = new THREE.Vector3();
    if (p.at === 'index') this.f[0].tip.getWorldPosition(o);
    else if (p.at === 'palm') this.palmPoint.getWorldPosition(o);
    else { this.f[1].tip.getWorldPosition(o); o.add(this.f[2].tip.getWorldPosition(v)).multiplyScalar(0.5).lerp(this.th.tip.getWorldPosition(v), 0.45); }
    p.off = o.negate();
  }
  pose(name) { this.name = name; }
  kick(a) { this.punchV += a; }

  /** load: peso carregado (0 = livre). Quanto mais pesado, mais a mão atrasa e balança. */
  move(dt, load) {
    const inst = v.copy(this.target).sub(this.last).divideScalar(Math.max(dt, 1e-3)); this.last.copy(this.target);
    this.tVel.lerp(inst, 1 - Math.exp(-dt * 40));
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    const w = 36 / (1 + load * 1.25), z = 0.84 - Math.min(0.2, load * 0.14), ff = Math.max(0, 0.6 - load);
    for (let i = 0; i < n; i++) {
      acc.copy(this.target).sub(this.pos).multiplyScalar(w * w).addScaledVector(this.tVel, 2 * z * w * ff).addScaledVector(this.vel, -2 * z * w);
      this.vel.addScaledVector(acc, h); this.pos.addScaledVector(this.vel, h);
    }
    this.time += dt;
    this.hist.push({ t: this.time, x: this.vel.x, y: this.vel.y, z: this.vel.z });
    while (this.hist.length > 2 && this.hist[0].t < this.time - 0.11) this.hist.shift();
  }

  /** Velocidade do arremesso: média dos últimos instantes, puxada para os mais rápidos. */
  flick(out) {
    out.set(0, 0, 0); let s = 0;
    for (const p of this.hist) { const w = 0.2 + Math.hypot(p.x, p.y, p.z); out.x += p.x * w; out.y += p.y * w; out.z += p.z * w; s += w; }
    return out.divideScalar(s || 1);
  }

  draw(dt, yaw, size) {
    const P = POSE[this.name], c = this.cur, k = 1 - Math.exp(-dt * (this.name === 'grab' || this.name === 'dig' ? 32 : 17));
    for (let i = 0; i < 3; i++) { c.curl[i] += (P.curl[i] - c.curl[i]) * k; c.index[i] += ((P.index || P.curl)[i] - c.index[i]) * k; }
    for (const q of ['thumb', 'spread', 'tilt', 'roll', 'turn']) c[q] += (P[q] - c[q]) * k;
    c.off.lerp(P.off, k); this.root.scale.setScalar(size);
    this.apply(c);
    const br = Math.sin(this.time * 1.7) * 0.06, t = this.tremble;
    this.palm.position.copy(c.off); this.palm.position.y += br;
    this.root.position.copy(this.pos);
    if (t > 0) this.root.position.add(v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(t * 0.14));
    this.root.rotation.y = yaw;
    // o punho fica para trás quando a mão acelera
    const cs = Math.cos(yaw), sn = Math.sin(yaw), lx = this.vel.x * cs - this.vel.z * sn, lz = this.vel.x * sn + this.vel.z * cs;
    const gx = Math.max(-0.6, Math.min(0.6, lz * 0.012)), gz = Math.max(-0.65, Math.min(0.65, -lx * 0.014)), h = Math.min(dt, 1 / 50);
    this.vtx += ((gx - this.tx) * 260 - this.vtx * 19) * h; this.tx += this.vtx * h;
    this.vtz += ((gz - this.tz) * 260 - this.vtz * 19) * h; this.tz += this.vtz * h;
    this.sway.rotation.set(this.tx, 0, this.tz);
    this.punchV += (-this.punch * 380 - this.punchV * 20) * h; this.punch += this.punchV * h;
    const s = this.punch * 0.5; this.sway.scale.set(1 + s, 1 - s, 1 + s);
    this.cloud.forEach((o, i) => { o.position.y += Math.sin(this.time * 2 + i) * 0.0016; });
  }
}
