// Lotes de formas instanciadas, partículas, torrões, raio e tremor da câmera.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _id = new THREE.Matrix4();
/** Manda à placa só os `n` primeiros itens, não a reserva inteira. */
const send = (a, n) => { if (!n) return; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };

/** Junta todas as peças iguais da cena em uma única chamada de desenho. */
export class Batch {
  constructor(scene, leve) {
    this.dim = 1; this.glow = 1;
    const geo = {
      sphere: new THREE.SphereGeometry(1, leve ? 8 : 14, leve ? 6 : 10),
      capsule: new THREE.CapsuleGeometry(1, 2, leve ? 2 : 4, leve ? 6 : 10),
      robe: new THREE.CylinderGeometry(0.55, 1, 1, leve ? 7 : 12),
      cyl: new THREE.CylinderGeometry(1, 1, 1, leve ? 7 : 12),
      cone: new THREE.ConeGeometry(1, 1, 10),
      box: new THREE.BoxGeometry(1, 1, 1),
      rock: new THREE.IcosahedronGeometry(1, 0),
    };
    const cap = { sphere: 1100, capsule: 320, robe: 90, cyl: 320, cone: 300, box: 180, rock: 460 };
    this.parts = {};
    for (const k in geo) {
      const m = new THREE.InstancedMesh(geo[k], new THREE.MeshLambertMaterial({ flatShading: k === 'rock' || k === 'cone' }), cap[k]);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap[k] * 3).fill(1), 3);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      this.parts[k] = m;
      scene.add(m);
    }
  }
  begin() { for (const k in this.parts) this.parts[k].count = 0; }
  add(kind, parent, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
    const m = this.parts[kind];
    if (m.count >= m.instanceMatrix.count) return;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    _m.premultiply(parent || _id);
    m.setMatrixAt(m.count, _m);
    m.instanceColor.setXYZ(m.count, color.r * this.dim * this.glow, color.g * this.dim * this.glow, color.b * this.dim * this.glow);
    m.count++;
  }
  end() {
    for (const k in this.parts) { const m = this.parts[k]; send(m.instanceMatrix, m.count); send(m.instanceColor, m.count); }
  }
}

export const ICON = { soft: 0, bang: 1, what: 2, heart: 3, star: 4, drop: 5, flame: 6, halo: 7 };

function atlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  const cell = (i, f) => { g.save(); g.translate(i * 64 + 32, 32); f(); g.restore(); };
  const soft = (r) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, '#fff'); q.addColorStop(0.55, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); };
  cell(0, () => soft(30));
  const text = (s) => { g.font = '900 54px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(40,25,20,.9)'; g.strokeText(s, 0, 3); g.fillStyle = '#fff'; g.fillText(s, 0, 3); };
  cell(1, () => text('!')); cell(2, () => text('?'));
  cell(3, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-36, -4, -20, -30, 0, -12); g.bezierCurveTo(20, -30, 36, -4, 0, 22); g.fill(); });
  cell(4, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 11 : 26, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  cell(5, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); });
  cell(6, () => soft(26));
  cell(7, () => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 24, 11, 0, 0, 7); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

const MAX = 1600;
export class FX {
  constructor(scene, terrain) {
    this.terrain = terrain;
    this.p = Array.from({ length: MAX }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, life: 0, max: 1, r: 0, g: 0, b: 0, icon: 0, grav: 0, drag: 0, grow: 0, alpha: 0 }));
    this.next = 0;
    const g = new THREE.BufferGeometry();
    const attr = (n) => new THREE.BufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage);
    this.aP = attr(3); this.aC = attr(4); this.aS = attr(2);
    g.setAttribute('position', this.aP); g.setAttribute('aC', this.aC); g.setAttribute('aS', this.aS);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: atlas() }, uScale: { value: 800 }, uDim: { value: 1 } },
      vertexShader: `attribute vec4 aC; attribute vec2 aS; uniform float uScale; varying vec4 vC; varying float vI;
        void main(){ vC=aC; vI=aS.y; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aS.x*uScale/-mv.z; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uDim; varying vec4 vC; varying float vI;
        void main(){ vec4 t=texture2D(uMap, vec2((vI+gl_PointCoord.x)/8., 1.-gl_PointCoord.y)); float a=t.a*vC.a; if(a<.01) discard;
          gl_FragColor=vec4(vC.rgb*t.rgb*((vI<.5||vI==5.)?uDim:1.),a);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points);

    this.chunks = [];
    this.trauma = 0;
    this.flash = 0;

    // raio: duas fitas cruzadas refeitas a cada descarga
    this.boltGeo = new THREE.BufferGeometry();
    this.boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 6 * 2 * 120), 3));
    this.bolt = new THREE.Mesh(this.boltGeo, new THREE.MeshBasicMaterial({ color: 0xf4f0ff, side: THREE.DoubleSide, transparent: true, fog: false, toneMapped: false }));
    this.bolt.frustumCulled = false; this.bolt.visible = false; this.bolt.renderOrder = 6;
    scene.add(this.bolt);
  }

  emit(x, y, z, vx, vy, vz, size, life, color, icon = 0, grav = 0, drag = 1, grow = 0, alpha = 1) {
    const p = this.p[this.next]; this.next = (this.next + 1) % MAX;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.size = size; p.life = p.max = life; p.r = color.r; p.g = color.g; p.b = color.b; p.icon = icon; p.grav = grav; p.drag = drag; p.grow = grow; p.alpha = alpha;
  }
  puff(x, y, z, n, speed, size, color, life = 0.8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6);
      this.emit(x + Math.cos(a) * 0.3, y + 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * s, Math.random() * speed * 0.35, Math.sin(a) * s, size * (0.6 + Math.random() * 0.7), life * (0.6 + Math.random() * 0.6), color, ICON.soft, -0.6, 3.2, size * 1.4, 0.6);
    }
  }
  splash(x, y, z, power) {
    const n = Math.min(60, 10 + power * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = power * 0.22 * Math.random();
      this.emit(x, y + 0.1, z, Math.cos(a) * s, power * (0.25 + Math.random() * 0.4), Math.sin(a) * s, 0.16 + Math.random() * 0.24, 0.9 + Math.random() * 0.5, WHITE, ICON.drop, 20, 0.3, 0, 0.9);
    }
    this.puff(x, y, z, n / 3, power * 0.35, 0.8, WHITE, 0.6);
  }
  clod(x, y, z, vx, vy, vz, size, color) {
    if (this.chunks.length > 260) this.chunks.shift();
    this.chunks.push({ x, y, z, vx, vy, vz, size, color, life: 1.1 + Math.random() * 0.8, r: Math.random() * 6, s: (Math.random() - 0.5) * 16 });
  }
  burst(x, y, z, n, speed, size, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * Math.random() * 0.7;
      this.clod(x, y + 0.2, z, Math.cos(a) * s, speed * (0.35 + Math.random() * 0.6), Math.sin(a) * s, size * (0.5 + Math.random()), color);
    }
  }
  icon(x, y, z, icon, color, size = 0.9) { this.emit(x, y, z, 0, 1.1, 0, size, 1.1, color, icon, 0, 1.5); }
  shake(a) { this.trauma = Math.min(1, this.trauma + a); }

  lightning(x, y, z) {
    const P = this.boltGeo.attributes.position; let n = 0;
    const seg = (a, b, w) => {
      for (const [ox, oz] of [[w, 0], [0, w]]) {
        const v = [a[0] - ox, a[1], a[2] - oz, a[0] + ox, a[1], a[2] + oz, b[0] + ox, b[1], b[2] + oz];
        const u = [a[0] - ox, a[1], a[2] - oz, b[0] + ox, b[1], b[2] + oz, b[0] - ox, b[1], b[2] - oz];
        if (n + 6 > P.count) return;
        P.array.set(v, n * 3); P.array.set(u, n * 3 + 9); n += 6;
      }
    };
    const run = (a, steps, dy, jit, w, aim) => {
      let c = a;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const b = [a[0] + (aim[0] - a[0]) * t + (i < steps || dy ? (Math.random() - 0.5) * jit : 0), a[1] + (aim[1] - a[1]) * t, a[2] + (aim[2] - a[2]) * t + (i < steps || dy ? (Math.random() - 0.5) * jit : 0)];
        seg(c, b, w * (1 - t * 0.45));
        if (!dy && Math.random() < 0.3) run(b, 5, 1, 1.2, w * 0.4, [b[0] + (Math.random() - 0.5) * 9, b[1] - 4 - Math.random() * 4, b[2] + (Math.random() - 0.5) * 9]);
        c = b;
      }
    };
    run([x + (Math.random() - 0.5) * 8, y + 38, z - 4], 16, 0, 3, 0.26, [x, y, z]);
    this.boltGeo.setDrawRange(0, n); P.needsUpdate = true;
    this.flash = 1;
  }

  update(dt, batch) {
    const P = this.aP.array, C = this.aC.array, S = this.aS.array; let n = 0;
    for (const p of this.p) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt;
      const t = p.life / p.max;
      P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z;
      C[n * 4] = p.r; C[n * 4 + 1] = p.g; C[n * 4 + 2] = p.b; C[n * 4 + 3] = p.alpha * Math.min(1, t * 2);
      S[n * 2] = p.size; S[n * 2 + 1] = p.icon; n++;
    }
    this.points.geometry.setDrawRange(0, n);
    send(this.aP, n); send(this.aC, n); send(this.aS, n);

    for (const c of this.chunks) {
      c.life -= dt; c.vy -= 26 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.s * dt;
      const g = this.terrain.height(c.x, c.z) + c.size * 0.4;
      if (c.y < g) { c.y = g; c.vy = Math.abs(c.vy) * 0.3; c.vx *= 0.6; c.vz *= 0.6; c.s *= 0.5; }
      const s = c.size * Math.min(1, c.life * 3);
      if (s > 0) batch.add('rock', null, c.x, c.y, c.z, s, s * 0.8, s, c.color, c.r, c.r * 0.7, 0);
    }
    this.chunks = this.chunks.filter((c) => c.life > 0);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.flash = Math.max(0, this.flash - dt * 4);
    this.bolt.visible = this.flash > 0.15 && !(this.flash > 0.55 && this.flash < 0.68);
    this.bolt.material.opacity = Math.min(1, this.flash * 1.6);
  }
}
export const WHITE = new THREE.Color(0xffffff);
