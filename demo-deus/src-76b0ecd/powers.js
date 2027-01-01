// Milagres: gastam fé. Os de segurar seguem o cursor enquanto o botão está apertado.
import * as THREE from 'three';
import { ICON, WHITE } from './fx.js';
import { GOLD, DIRT, DUST, SOOT, RED } from './things.js';
import { HALF } from './terrain.js';

const rnd = (x = 1, y = 0) => y + Math.random() * (x - y), v = new THREE.Vector3();
const RAIN = new THREE.Color(0xa8dcff), CLOUD = new THREE.Color(0xdde5ec), AIR = new THREE.Color(0xeaf6fa), LEAF = new THREE.Color(0x8fd05a), GRIM = new THREE.Color(0x59606e), VIO = new THREE.Color(0xc79be8);

// esq ajuda, dir assusta. gasta: fé por clique, ou por segundo quando segura
export const POWERS = [
  { id: 'mexer', nome: 'Mexer', raio: 0, esq: { info: 'pega e arremessa; no chão vazio levanta terra' }, dir: { info: 'cava, e puxa a água do rio' } },
  { id: 'raio', nome: 'Raio', raio: 2.4, esq: { nome: 'Faísca', info: 'acende uma árvore como fogueira', gasta: 5 }, dir: { nome: 'Raio destruidor', info: 'explode, queima e fere o monstro', gasta: 14 } },
  { id: 'chuva', nome: 'Chuva', raio: 5, esq: { nome: 'Garoa', info: 'rega, dá frutas e faz brotar', gasta: 4, segura: true }, dir: { nome: 'Temporal', info: 'inunda, derruba e destrói', gasta: 10, segura: true } },
  { id: 'vento', nome: 'Vento', raio: 4.6, esq: { nome: 'Brisa', info: 'refresca: o povo anda mais rápido', gasta: 3, segura: true }, dir: { nome: 'Vendaval', info: 'levanta e empurra tudo', gasta: 8, segura: true } },
  { id: 'tamanho', nome: 'Tamanho', raio: 1.2, esq: { nome: 'Crescer', info: 'aumenta, ou cria uma planta no chão', gasta: 12 }, dir: { nome: 'Encolher', info: 'diminui, até o monstro', gasta: 10 } },
];
export const CATS = [
  { id: 'enchente', nome: 'Enchente', raio: 10, info: 'a água sobe e cobre tudo em volta' },
  { id: 'furacao', nome: 'Furacão', raio: 7, info: 'arranca até casas e segue o seu cursor por 9 segundos' },
  { id: 'nevasca', nome: 'Nevasca', raio: 15, info: 'cobre de neve, apaga fogo e deixa todos lentos, até o monstro' },
  { id: 'terremoto', nome: 'Terremoto', raio: 12, info: 'racha o chão e derruba casas' },
];
export const CASTIGO = { id: 'castigo', nome: 'Castigo', raio: 1, gasta: 8, info: 'clique em um aldeão ou vaca para matar. Não funciona no monstro' };
export const TUDO = [...POWERS, ...CATS, CASTIGO];

export class Powers {
  constructor(G) { this.G = G; this.cloud = 0; this.cx = 0; this.cz = 0; this.tick = 0; this.used = {}; }

  /** Faísca: fogo de ajudar. */
  spark(p, t) {
    const { G } = this, { W, fx, T } = G;
    if (!W.fireLit && Math.hypot(W.fire.x - p.x, W.fire.z - p.z) < 3 && T.depth(W.fire.x, W.fire.z) < 0.08) {
      if (!G.pay(5)) return false; W.fireLit = true; W.fireWet = 0; G.ui.toast('A fogueira acendeu de novo.'); t = { pos: W.fire, half: 0.5, r: 0.8 };
    } else {
      if (!t || (t.kind !== 'tree' && t.kind !== 'bush' && t.kind !== 'villager' && t.kind !== 'cow')) { let b = 3.2; t = null; for (const o of W.list) if ((o.kind === 'tree' || o.kind === 'bush') && o.state === 'idle') { const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d < b) { b = d; t = o; } } }
      if (!t) { G.ui.toast('Mire em uma árvore ou arbusto para acender.'); return false; }
      if (!G.pay(5)) return false;
      if (t.kind === 'villager' || t.kind === 'cow') { if (t.state === 'idle') W.knock(t, v.set(0, 6, 0)); G.say(t, 'Ai! Levei um choquinho!', 2); }
      else if (T.depth(t.pos.x, t.pos.z) > 0.3) { G.ui.toast('Está molhado demais para acender.'); return false; }
      else { t.burn = 0; t.torch = 45; }
    }
    const y = t.pos.y + t.half; for (let i = 0; i < 18; i++) fx.emit(t.pos.x, y + i * 0.35, t.pos.z, rnd(1, -1), rnd(1, -1), rnd(1, -1), 0.3, 0.35, GOLD, ICON.flame);
    for (let i = 0; i < 14; i++) fx.emit(t.pos.x, y, t.pos.z, rnd(4, -4), rnd(5), rnd(4, -4), 0.2, 0.5, WHITE, ICON.star, 12);
    W.sound.good(); if (t.kind !== 'cow' && t.kind !== 'villager') W.witness('gentle', t.pos, 15, null, 'spark');
    this.count('faisca'); return true;
  }
  shrink(p, t) {
    const { G } = this, { W, fx } = G, R = G.rival;
    if (R && !R.dying && Math.hypot(R.pos.x - p.x, R.pos.z - p.z) < R.r + 1.6) { if (!G.pay(10)) return false; if (R.act !== 'shrink') R.size = Math.max(0.8, R.size - 0.12); R.damage(11, null, 'shrink'); this.poof(R.pos.x, R.pos.y + 3, R.pos.z); this.count('encolher'); return true; }
    if (!t) { G.ui.toast('Clique em alguma coisa para encolher.'); return false; }
    if (t.grown <= 0.42) { G.ui.toast('Menor que isso some.'); return false; }
    if (!G.pay(10)) return false;
    W.enlarge(t, 1 / 1.5); this.poof(t.pos.x, t.pos.y, t.pos.z); W.sound.grow(2.6);
    if (t.kind === 'villager') G.say(t, t.grown < 0.5 ? 'oi... aqui embaixo...' : 'Por que tudo cresceu?', 3);
    W.witness('shrink', t.pos, 14, t, 'shrink'); this.count('encolher'); return true;
  }
  poof(x, y, z) { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283; this.G.fx.emit(x + Math.cos(a) * 2, y + rnd(1, -1), z + Math.sin(a) * 2, -Math.cos(a) * 5, 0, -Math.sin(a) * 5, 0.32, 0.45, VIO, ICON.soft, 0, 1); } }
  /** Castigo: tira a vida de quem está no cursor. O jogo decide o que o povo conclui. */
  kill(t) {
    const { G } = this, { W, fx } = G;
    if (!t || (t.kind !== 'villager' && t.kind !== 'cow')) { G.ui.toast(G.rival && !G.rival.dying ? 'O castigo só pega aldeões e vacas. O monstro ignora.' : 'Mire em um aldeão ou em uma vaca.'); return false; }
    if (!G.pay(8)) return false;
    const p = t.pos, y = p.y; t.dead = true;
    for (let i = 0; i < 26; i++) fx.emit(p.x + rnd(0.15, -0.15), y + i * 0.5, p.z + rnd(0.15, -0.15), 0, 0, 0, 0.55, 0.3, i % 2 ? RED : SOOT, ICON.soft);
    fx.puff(p.x, y, p.z, 20, 6, 0.9, SOOT, 0.9); fx.burst(p.x, y, p.z, 8, 7, 0.16, SOOT); fx.shake(0.4); G.freeze(0.13);
    fx.emit(p.x, y + 0.6, p.z, 0, 1.7, 0, 1.1, 2.4, GOLD, ICON.halo, 0, 0, 1, 1); fx.emit(p.x, y, p.z, 0, 1.7, 0, 0.8, 2.4, WHITE, ICON.soft, 0, 0, 1, 0.8);
    W.sound.impact(160); W.sound.growl(); this.count('castigo'); G.killed(t); return true;
  }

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
  update(dt, id, side, p) {
    const { G } = this, { W, fx, T } = G;
    const on = id && G.faith.spend(POWERS.find((o) => o.id === id)[side].gasta * dt);
    if (id && !on && !this.dry) G.ui.toast('Acabou a fé. O povo precisa rezar mais.');
    this.dry = id && !on;
    const good = side === 'esq'; this.wet = on && id === 'chuva'; this.bad = !good; if (this.wet) this.grim = this.bad;
    this.raining = this.wet && good; this.storming = this.wet && !good; this.breezing = on && id === 'vento' && good; this.blowing = on && id === 'vento' && !good;
    this.cloud += ((this.wet ? 1 : 0) - this.cloud) * Math.min(1, dt * 6);
    if (this.wet) { this.cx += (p.x - this.cx) * Math.min(1, dt * (this.cloud < 0.2 ? 60 : 9)); this.cz += (p.z - this.cz) * Math.min(1, dt * (this.cloud < 0.2 ? 60 : 9)); }
    this.tick -= dt;
    if (this.raining) this.rain(dt);
    if (this.storming) this.storm(dt);
    if (this.breezing) this.breeze(dt, p);
    if (this.blowing) this.blow(dt, p);
  }
  rain(dt) {
    const { W, fx, T, G } = { ...this.G, G: this.G }, x = this.cx, z = this.cz, top = T.surface(x, z) + 8;
    T.pour(x, z, 5, 0.03 * dt);
    for (let i = 0; i < 130 * dt; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 4.6; fx.emit(x + Math.cos(a) * r, top - rnd(1), z + Math.sin(a) * r, 0, -17, 0, 0.17, 0.5, RAIN, ICON.drop, 4, 0, 0, 0.85); }
    for (const t of W.list) {
      if (Math.hypot(t.pos.x - x, t.pos.z - z) > 5.2) continue;
      t.soak = W.time + 0.5; t.char = Math.max(0, t.char - dt * 0.12);
      if (t.kind === 'bush') t.fruit = Math.min(4 * t.grown, t.fruit + dt * 0.9);
      if ((t.kind === 'tree' || t.kind === 'bush') && t.grown < 1.3 && Math.random() < dt * 0.6) W.enlarge(t, 1.06);
    }
    if (G.rival && G.rival.act === 'fire' && Math.hypot(G.rival.pos.x - x, G.rival.pos.z - z) < 5) G.rival.hp -= dt * 14;
    if (Math.random() < dt * 0.9 && W.list.filter((t) => t.kind === 'tree' || t.kind === 'bush').length < 85) {
      const a = Math.random() * 6.283, r = rnd(4.5, 1), sx = x + Math.cos(a) * r, sz = z + Math.sin(a) * r;
      if (T.depth(sx, sz) < 0.12 && T.height(sx, sz) > 0.8 && Math.abs(sx) < HALF - 5 && Math.abs(sz) < HALF - 5 && !W.list.some((t) => t.kind !== 'villager' && Math.hypot(t.pos.x - sx, t.pos.z - sz) < t.r + 1.4) && Math.hypot(sx - W.fire.x, sz - W.fire.z) > 9) W.spawn(Math.random() < 0.5 ? 'bush' : 'tree', sx, sz);
    }
    if (this.tick < 0) { this.tick = 1.5; W.witness('gentle', v.set(x, 0, z), 12, null, 'rain', 0.45); this.count('chuva'); }
  }
  storm(dt) {
    const { G } = this, { W, fx, T } = G, x = this.cx, z = this.cz, top = T.surface(x, z) + 8;
    T.pour(x, z, 6, 0.42 * dt); fx.shake(0.1);
    for (let i = 0; i < 330 * dt; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 5.6; fx.emit(x + Math.cos(a) * r, top - rnd(1), z + Math.sin(a) * r, 5, -24, 0, 0.24, 0.4, RAIN, ICON.drop, 4, 0, 0, 0.9); }
    if (Math.random() < dt * 0.7) { fx.flash = Math.max(fx.flash, 0.45); W.sound.thunder(); }
    this.wreck(x, z, 5.6, dt, 7);
    for (const t of W.list) if (Math.hypot(t.pos.x - x, t.pos.z - z) < 5.6) { t.soak = W.time + 0.5; if (t.kind === 'bush') t.fruit = Math.max(0, t.fruit - dt); }
    if (G.rival && !['storm', 'rain', 'river'].includes(G.rival.act) && Math.hypot(G.rival.pos.x - x, G.rival.pos.z - z) < 6) G.rival.hp -= dt * 7;
    if (this.tick < 0) { this.tick = 1.5; W.witness('storm', v.set(x, 0, z), 13, null, 'storm', 0.6); this.count('temporal'); }
  }
  /** Estrago contínuo: gente e plantas voam, casas aguentam `secs` segundos. */
  wreck(x, z, R, dt, secs) {
    const { W } = this.G;
    for (const t of W.list) {
      if (t.state !== 'idle' || Math.hypot(t.pos.x - x, t.pos.z - z) > R) continue;
      if (t.kind === 'hut') { t.wear += dt; t.squashV -= dt * 14; if (t.wear > secs) W.collapse(t); }
      else if (t.kind !== 'rock' && Math.random() < dt * (t.kind === 'villager' || t.kind === 'cow' ? 0.9 : 0.28)) { W.knock(t, v.set(rnd(5, -5), rnd(8, 5), rnd(5, -5))); t.by = 'deus'; }
    }
  }
  breeze(dt, p) {
    const { W, fx, T, G } = { ...this.G, G: this.G }, y = T.surface(p.x, p.z);
    for (let i = 0; i < 34 * dt; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 5; fx.emit(p.x + Math.cos(a) * r - 2, y + rnd(2.4, 0.4), p.z + Math.sin(a) * r, 5, Math.sin(a * 3) * 0.8, 1, 0.3, 0.9, i % 3 ? AIR : LEAF, ICON.soft, 0, 0.3, 0.3, 0.6); }
    for (const t of W.list) if ((t.kind === 'villager' || t.kind === 'cow') && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < 5) { t.fresh = W.time + 25; t.cold = 0; }
    if (this.tick < 0) { this.tick = 1.5; W.witness('gentle', v.set(p.x, 0, p.z), 9, null, 'breeze', 0.45); this.count('brisa'); }
  }
  /** Redemoinho. `f` é a força; com `huts` arranca até casa. */
  blow(dt, p, R = 4.6, f = 1, huts = false) {
    const { W, fx, T, G } = { ...this.G, G: this.G }, y = T.surface(p.x, p.z);
    for (let i = 0; i < 80 * f * f * dt; i++) { const a = Math.random() * 6.283, h = rnd(7 * f), r = 0.7 + h * 0.5; fx.emit(p.x + Math.cos(a) * r, y + h, p.z + Math.sin(a) * r, -Math.sin(a) * 13, 3, Math.cos(a) * 13, 0.5, 0.42, i % 3 ? AIR : DUST, ICON.soft, 0, 1, 0.5, 0.5); }
    for (const t of W.list) {
      if (t.state === 'held' || t.state === 'taken' || (t.kind === 'hut' && !huts)) continue;
      const dx = p.x - t.pos.x, dz = p.z - t.pos.z, d = Math.hypot(dx, dz); if (d > R) continue;
      if (t.state === 'idle' || t.state === 'water') { if (Math.random() > dt * 7 * f / (0.6 + t.mass * 0.25)) continue; W.knock(t, v.set(0, 5, 0)); t.by = 'deus'; }
      if (t.state !== 'air') continue;
      const k = dt * 60 * f / (1 + t.mass * (huts ? 0.05 : 0.14)), n = Math.max(0.6, d);
      t.vel.x += (dx / n * 0.75 - dz / n * 0.75) * k; t.vel.z += (dz / n * 0.75 + dx / n * 0.75) * k;
      if (t.pos.y < y + 5.5 * f) t.vel.y += 0.85 * k; t.calm = 0;
      const s = t.vel.length(); if (s > 20) t.vel.multiplyScalar(20 / s);
      if (t.burn > 0 && Math.random() < dt) t.spread = 0;
    }
    if (G.rival && Math.hypot(G.rival.pos.x - p.x, G.rival.pos.z - p.z) < 5) { G.rival.vel.x += (G.rival.pos.x - W.fire.x) * dt * 1.3; G.rival.vel.z += (G.rival.pos.z - W.fire.z) * dt * 1.3; G.rival.hp -= dt * (G.rival.act === "wind" ? 0 : 3); }
    if (!huts && this.tick < 0) { this.tick = 1.5; W.witness('wind', v.set(p.x, 0, p.z), 11, null, 'wind', 0.5); this.count('vento'); }
  }
  draw(B, time) {
    if (this.cloud < 0.03) return;
    const y = this.G.T.surface(this.cx, this.cz) + 8.6, k = this.cloud;
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.25; const s = (1.5 - i * 0.05 + Math.sin(time * 2 + i) * 0.08) * k; B.add('sphere', null, this.cx + Math.cos(a) * r, y + Math.sin(i * 3) * 0.3, this.cz + Math.sin(a) * r, s, s * 0.62, s, this.grim ? GRIM : CLOUD); }
  }
}
