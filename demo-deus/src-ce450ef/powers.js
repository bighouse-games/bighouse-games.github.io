// Milagres: gastam fé. Os de segurar seguem o cursor enquanto o botão está apertado.
import * as THREE from 'three';
import { ICON, WHITE } from './fx.js';
import { GOLD, DIRT, DUST } from './things.js';
import { HALF } from './terrain.js';

const rnd = (x = 1, y = 0) => y + Math.random() * (x - y), v = new THREE.Vector3();
const RAIN = new THREE.Color(0xa8dcff), CLOUD = new THREE.Color(0xdde5ec), AIR = new THREE.Color(0xeaf6fa), LEAF = new THREE.Color(0x8fd05a);

export const POWERS = [
  { id: 'mexer', nome: 'Mexer', info: 'esquerdo pega e arremessa, ou levanta terra no chão vazio. Direito cava.', custo: '', raio: 0 },
  { id: 'raio', nome: 'Raio', info: 'clique para acertar. Põe fogo, acende a fogueira e fere o monstro.', custo: '14', gasta: 14, raio: 3 },
  { id: 'chuva', nome: 'Chuva', info: 'segure o botão. Apaga fogo, dá frutas aos arbustos e faz brotar plantas.', custo: '5/s', gasta: 5, segura: true, raio: 5 },
  { id: 'vento', nome: 'Vento', info: 'segure o botão. Levanta gente e coisas e empurra o monstro.', custo: '8/s', gasta: 8, segura: true, raio: 4.6 },
  { id: 'crescer', nome: 'Crescer', info: 'clique em algo para aumentar, ou no chão para nascer uma planta.', custo: '12', gasta: 12, raio: 1.2 },
];

export class Powers {
  constructor(G) { this.G = G; this.cloud = 0; this.cx = 0; this.cz = 0; this.tick = 0; this.used = {}; }

  bolt(p) {
    const { G } = this, { W, fx, T } = G;
    if (!G.pay(14)) return false;
    const { x, z } = p, y = T.surface(x, z);
    fx.lightning(x, y, z); fx.shake(0.55); G.freeze(0.05); W.sound.thunder();
    if (T.depth(x, z) > 0.1) fx.splash(x, y, z, 16); else { T.crater(x, z, 1.5, 0.6); fx.burst(x, y, z, 20, 13, 0.24, DIRT); }
    fx.puff(x, y, z, 24, 9, 1.1, DUST);
    for (let i = 0; i < 16; i++) fx.emit(x, y + 0.3, z, rnd(8, -8), rnd(13), rnd(8, -8), 0.3, 0.6, WHITE, ICON.flame, 20);
    for (const t of W.list) {
      if (t.state !== 'idle' || (t.kind === 'villager' || t.kind === 'cow')) continue;
      const d = Math.hypot(t.pos.x - x, t.pos.z - z); if (d > 2.4 + t.r) continue;
      W.ignite(t);
      if (t.kind === 'hut') t.squashV -= 10; else if (t.kind === 'rock') W.knock(t, v.set((t.pos.x - x) * 2, 10, (t.pos.z - z) * 2));
    }
    if (!W.fireLit && Math.hypot(W.fire.x - x, W.fire.z - z) < 3.5 && T.depth(W.fire.x, W.fire.z) < 0.08) { W.fireLit = true; W.fireWet = 0; G.ui.toast('A fogueira acendeu de novo.'); }
    if (G.rival && Math.hypot(G.rival.pos.x - x, G.rival.pos.z - z) < 3.4) { G.rival.damage(15, null, "bolt"); G.rival.slow = 1.2; }
    W.witness('lightning', v.set(x, y, z), 17, null, 'bolt');
    this.count('raio'); return true;
  }
  grow(p, t) {
    const { G } = this, { W, T } = G;
    if (!t && (T.depth(p.x, p.z) > 0.1 || Math.hypot(p.x - W.fire.x, p.z - W.fire.z) < 3)) { G.ui.toast('Aqui não nasce nada.'); return false; }
    if (t && t.grown >= 2.6) { G.ui.toast('Maior que isso não dá.'); return false; }
    if (!G.pay(12)) return false;
    if (t) W.enlarge(t, 1.45); else t = W.spawn(Math.random() < 0.45 ? 'bush' : 'tree', p.x, p.z);
    if (t.kind === 'tree') t.char = 0;
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283; G.fx.emit(t.pos.x + Math.cos(a) * t.r, t.pos.y - t.half + Math.random(), t.pos.z + Math.sin(a) * t.r, Math.cos(a) * 1.5, rnd(5, 2), Math.sin(a) * 1.5, 0.28, 0.9, i % 2 ? GOLD : LEAF, ICON.flame, 2, 1); }
    G.fx.shake(0.12); W.sound.grow(t.grown); if (t.kind === 'villager') G.say(t, t.grown > 2 ? 'DAQUI VEJO MINHA CASA!' : 'Minha calça!', 3);
    W.witness('wonder', t.pos, 14, t, 'grow');
    this.count('crescer'); return true;
  }
  count(id) { this.used[id] = (this.used[id] || 0) + 1; }

  /** Chama a cada quadro com o milagre que está sendo segurado, ou null. */
  update(dt, id, p) {
    const { G } = this, { W, fx, T } = G;
    const on = id && G.faith.spend(POWERS.find((o) => o.id === id).gasta * dt);
    if (id && !on && !this.dry) G.ui.toast('Acabou a fé. O povo precisa rezar mais.');
    this.dry = id && !on;
    this.raining = on && id === 'chuva'; this.blowing = on && id === 'vento';
    this.cloud += ((this.raining ? 1 : 0) - this.cloud) * Math.min(1, dt * 6);
    if (this.raining) { this.cx += (p.x - this.cx) * Math.min(1, dt * (this.cloud < 0.2 ? 60 : 9)); this.cz += (p.z - this.cz) * Math.min(1, dt * (this.cloud < 0.2 ? 60 : 9)); }
    this.tick -= dt;
    if (this.raining) this.rain(dt);
    if (this.blowing) this.blow(dt, p);
  }
  rain(dt) {
    const { W, fx, T, G } = { ...this.G, G: this.G }, x = this.cx, z = this.cz, top = T.surface(x, z) + 8;
    T.pour(x, z, 5, 0.055 * dt);
    for (let i = 0; i < 130 * dt; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 4.6; fx.emit(x + Math.cos(a) * r, top - rnd(1), z + Math.sin(a) * r, 0, -17, 0, 0.17, 0.5, RAIN, ICON.drop, 4, 0, 0, 0.85); }
    for (const t of W.list) {
      if (Math.hypot(t.pos.x - x, t.pos.z - z) > 5.2) continue;
      t.soak = W.time + 0.5; t.char = Math.max(0, t.char - dt * 0.12);
      if (t.kind === 'bush') t.fruit = Math.min(4 * t.grown, t.fruit + dt * 0.7);
    }
    if (G.rival && G.rival.act === 'fire' && Math.hypot(G.rival.pos.x - x, G.rival.pos.z - z) < 5) G.rival.hp -= dt * 14;
    if (Math.random() < dt * 0.3 && W.list.filter((t) => t.kind === 'tree' || t.kind === 'bush').length < 75) {
      const a = Math.random() * 6.283, r = rnd(4.5, 1), sx = x + Math.cos(a) * r, sz = z + Math.sin(a) * r;
      if (T.depth(sx, sz) < 0.12 && T.height(sx, sz) > 0.8 && Math.abs(sx) < HALF - 5 && Math.abs(sz) < HALF - 5 && !W.list.some((t) => t.kind !== 'villager' && Math.hypot(t.pos.x - sx, t.pos.z - sz) < t.r + 1.4) && Math.hypot(sx - W.fire.x, sz - W.fire.z) > 9) W.spawn(Math.random() < 0.5 ? 'bush' : 'tree', sx, sz);
    }
    if (this.tick < 0) { this.tick = 1.5; W.witness('wonder', v.set(x, 0, z), 12, null, 'rain', 0.45); this.count('chuva'); }
  }
  blow(dt, p) {
    const { W, fx, T, G } = { ...this.G, G: this.G }, y = T.surface(p.x, p.z);
    for (let i = 0; i < 80 * dt; i++) { const a = Math.random() * 6.283, h = rnd(7), r = 0.7 + h * 0.5; fx.emit(p.x + Math.cos(a) * r, y + h, p.z + Math.sin(a) * r, -Math.sin(a) * 13, 3, Math.cos(a) * 13, 0.5, 0.42, i % 3 ? AIR : DUST, ICON.soft, 0, 1, 0.5, 0.5); }
    for (const t of W.list) {
      if (t.state === 'held' || t.state === 'taken' || t.kind === 'hut') continue;
      const dx = p.x - t.pos.x, dz = p.z - t.pos.z, d = Math.hypot(dx, dz); if (d > 4.6) continue;
      if (t.state === 'idle' || t.state === 'water') { if (Math.random() > dt * 7 / (0.6 + t.mass * 0.25)) continue; W.knock(t, v.set(0, 5, 0)); t.by = 'deus'; }
      if (t.state !== 'air') continue;
      const k = dt * 60 / (1 + t.mass * 0.14), n = Math.max(0.6, d);
      t.vel.x += (dx / n * 0.75 - dz / n * 0.75) * k; t.vel.z += (dz / n * 0.75 + dx / n * 0.75) * k;
      if (t.pos.y < y + 5.5) t.vel.y += 0.85 * k; t.calm = 0;
      const s = t.vel.length(); if (s > 20) t.vel.multiplyScalar(20 / s);
      if (t.burn > 0 && Math.random() < dt) t.spread = 0;
    }
    if (G.rival && Math.hypot(G.rival.pos.x - p.x, G.rival.pos.z - p.z) < 5) { G.rival.vel.x += (G.rival.pos.x - W.fire.x) * dt * 1.3; G.rival.vel.z += (G.rival.pos.z - W.fire.z) * dt * 1.3; G.rival.hp -= dt * (G.rival.act === "wind" ? 0 : 3); }
    if (this.tick < 0) { this.tick = 1.5; W.witness('wind', v.set(p.x, 0, p.z), 11, null, 'wind', 0.5); this.count('vento'); }
  }
  draw(B, time) {
    if (this.cloud < 0.03) return;
    const y = this.G.T.surface(this.cx, this.cz) + 8.6, k = this.cloud;
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.25; const s = (1.5 - i * 0.05 + Math.sin(time * 2 + i) * 0.08) * k; B.add('sphere', null, this.cx + Math.cos(a) * r, y + Math.sin(i * 3) * 0.3, this.cz + Math.sin(a) * r, s, s * 0.62, s, CLOUD); }
  }
}
