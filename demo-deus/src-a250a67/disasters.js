// Catástrofes: gastam a barra de fúria inteira e acontecem sozinhas depois do clique.
import * as THREE from 'three';
import { ICON, WHITE } from './fx.js';
import { DIRT, DUST } from './things.js';
import { HALF } from './terrain.js';

const rnd = (x = 1, y = 0) => y + Math.random() * (x - y), v = new THREE.Vector3();
const ICE = new THREE.Color(0xe6f4ff), SEA = new THREE.Color(0x9fdcf5), GREY = new THREE.Color(0x8b8f96);
const TEMPO = { enchente: 6, furacao: 9, nevasca: 14, terremoto: 4.5 };
const ATO = { enchente: 'storm', furacao: 'wind', nevasca: 'snow', terremoto: 'quake' };
const GRITO = { enchente: 'A água está subindo!', furacao: 'SEGURA A CASA!', nevasca: 'Não sinto meu nariz!', terremoto: 'O chão está bravo!' };

export class Disasters {
  constructor(G) { this.G = G; this.fury = 100; this.list = []; this.snowT = 0; }
  launch(id, p) {
    const { G } = this;
    if (this.fury < 100) { G.ui.toast(`A fúria está em ${Math.floor(this.fury)}%. Ela enche sozinha, e mais rápido quando o povo sente medo.`, 5, 'furia'); return false; }
    this.fury = 0; const e = { id, x: p.x, z: p.z, t: TEMPO[id], tick: 0, beat: 0 }; this.list.push(e);
    G.powers.count(id); G.sound.growl(); G.fx.shake(0.5);
    if (id === 'nevasca') { G.T.snow.value.set(p.x, p.z, 16, 0); this.snowT = 34; }
    const l = G.W.villagers().filter((t) => t.state === 'idle' && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < 20).slice(0, 2); for (const t of l) G.say(t, GRITO[id], 3);
    return true;
  }
  update(dt) {
    const { G } = this, { W, T, fx } = G, R = G.rival;
    if (!G.hold) this.fury = Math.min(100, this.fury + dt * (1.3 + G.faith.fear * 0.02));
    for (const e of this.list) {
      e.t -= dt; e.tick -= dt; e.beat -= dt;
      const near = R && !R.dying ? Math.hypot(R.pos.x - e.x, R.pos.z - e.z) : 99;
      if (e.id === 'enchente') {
        T.pour(e.x, e.z, 10, 0.42 * dt); fx.shake(0.12); G.powers.wreck(e.x, e.z, 8, dt, 5);
        for (let i = 0; i < 90 * dt; i++) { const a = rnd(6.283), r = rnd(9, 2), x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; fx.emit(x, T.surface(x, z), z, Math.cos(a) * 5, rnd(7, 3), Math.sin(a) * 5, 0.4, 0.7, i % 3 ? SEA : WHITE, ICON.drop, 16); }
        if (e.beat < 0) { e.beat = 0.6; W.sound.splash(24); }
      } else if (e.id === 'furacao') {
        const dx = G.aim.x - e.x, dz = G.aim.z - e.z, d = Math.hypot(dx, dz); if (d > 0.3) { e.x += dx / d * Math.min(d, 5 * dt); e.z += dz / d * Math.min(d, 5 * dt); }
        v.set(e.x, 0, e.z); G.powers.blow(dt, { x: e.x, z: e.z }, 7, 1.7, true); fx.shake(0.14); if (e.beat < 0) { e.beat = 0.5; W.sound.throwing(60); fx.puff(e.x, T.surface(e.x, e.z), e.z, 10, 7, 1.2, DUST, 0.7); }
        for (const t of W.list) if (t.kind === 'hut' && t.state === 'idle' && Math.hypot(t.pos.x - e.x, t.pos.z - e.z) < 5) t.squashV -= dt * 20;
        if (near < 6 && R.act !== 'wind') R.hp -= dt * 6;
      } else if (e.id === 'nevasca') {
        for (let i = 0; i < 260 * dt; i++) { const a = rnd(6.283), r = Math.sqrt(Math.random()) * 15, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; fx.emit(x - 3, T.surface(x, z) + rnd(9, 3), z, rnd(7, 4), -5, rnd(2, -2), rnd(0.3, 0.14), 1.5, ICE, ICON.soft, 0, 0, 0, 0.95); }
        for (const t of W.list) if (Math.hypot(t.pos.x - e.x, t.pos.z - e.z) < 15) {
          if (t.burn > 0 || t.torch > 0) t.soak = W.time + 0.3;
          if (t.kind === 'bush') t.fruit = Math.max(0, t.fruit - dt * 0.5);
          if (t.kind === 'villager' || t.kind === 'cow') { t.cold = W.time + 12; t.fresh = 0; if (Math.random() < dt * 0.25) fx.emit(t.pos.x, t.pos.y + 1.2, t.pos.z, 0, 0.8, 0, 0.5, 1, ICE, ICON.star); }
        }
        if (near < 15 && R.act !== 'snow') { R.slow = Math.max(R.slow, 0.4); R.hp -= dt * 2.5; }
      } else {
        fx.shake(0.5);
        if (e.beat < 0) {
          e.beat = 0.22; const a = rnd(6.283), r = Math.sqrt(Math.random()) * 11, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r;
          if (Math.abs(x) < HALF - 4 && Math.abs(z) < HALF - 4) {
            T.crater(x, z, rnd(2.2, 1.2), rnd(1.3, -0.9)); fx.burst(x, T.height(x, z), z, 10, 9, 0.22, DIRT); fx.puff(x, T.height(x, z), z, 10, 6, 1, DUST); W.sound.impact(90);
            for (const t of W.list) { if (t.state !== 'idle' || Math.hypot(t.pos.x - x, t.pos.z - z) > 3.4) continue; if (t.kind === 'hut') { t.wear += 2.6; t.squashV -= 9; if (t.wear > 5) W.collapse(t); } else { W.knock(t, v.set(rnd(4, -4), rnd(9, 5), rnd(4, -4))); t.by = 'deus'; } }
          }
        }
        if (near < 12 && !e.hit) { e.hit = true; R.damage(28, null, 'quake'); R.slow = 2; }
      }
      if (e.tick < 0) { e.tick = 1.6; W.witness('terror', v.set(e.x, 0, e.z), 20, null, ATO[e.id], 0.75); }
    }
    this.list = this.list.filter((e) => e.t > 0);
    // a neve fica um tempo no chão e derrete
    const S = T.snow.value; if (this.snowT > 0) { this.snowT -= dt; S.w = Math.min(1, S.w + dt * 0.35, this.snowT / 9); } else S.w = 0;
  }
  draw(B, time) {
    for (const e of this.list) if (e.id === 'furacao') {
      const y = this.G.T.surface(e.x, e.z), k = Math.min(1, e.t, (TEMPO.furacao - e.t) * 2);
      for (let i = 0; i < 46; i++) { const h = i / 46, a = time * (11 - h * 5) + i * 2.4, r = (0.5 + h * h * 4.6) * k; B.add('sphere', null, e.x + Math.cos(a) * r + Math.sin(time * 2 + h * 4) * h, y + h * 11 * k, e.z + Math.sin(a) * r, 0.4 + h * 0.7, 0.16, 0.4 + h * 0.7, GREY); }
    }
  }
}
