// Os três dias da demo: fome, casas, religião, noite e o fim.
import * as THREE from 'three';
import { Faith, DOGMA } from './faith.js';
import { Rival, IMITA, RESISTE } from './rival.js';
import { Powers } from './powers.js';
import { Asks } from './asks.js';
import { Disasters } from './disasters.js';
import { live } from './people.js';
import { idol, plainLog } from './idols.js';
import { ICON } from './fx.js';
import { GOLD, C } from './things.js';

export const DAYS = 3, DAY = 95, NIGHT = 55, DUSK = 13;
const BERRY = C(0xd8263f), WOOD = C(0x8a5c3a), STONE = C(0x8d8a88);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export class Game {
  constructor(W, T, fx, sound, ui) {
    Object.assign(this, { W, T, fx, sound, ui });
    this.faith = W.faith = new Faith();
    this.powers = new Powers(this); this.asks = new Asks(this); this.cats = new Disasters(this); this.ask = null; this.aim = new THREE.Vector3();
    this.hold = false; this.paused = false; this.idle = 0; this.doubt = 0; this.entregas = 0;   // hold: o relógio espera a introdução
    this.day = 1; this.t = 0; this.night = false; this.dusk = false; this.dark = 0; this.food = 12; this.site = null; this.siteCd = 25; this.rival = null; this.over = false; this.running = false;
    this.totem = new THREE.Vector3(W.fire.x, 0, W.fire.z - 3.6); this.newSeg = 0;
    this.stats = { arremessos: 0, perdidos: 0, embora: 0, nascidos: 0, casasPerdidas: 0, rivais: 0, tempo: 0, terra: 0, castigos: 0, hereges: 0 }; this.freeze = () => {};
    this.saidAt = -9; this.pop = W.villagers().length;
    W.brain = (t, dt) => live(W, t, dt, this);
    W.onLostHut = (h) => { this.stats.casasPerdidas++; ui.toast(h && h.char > 0.5 ? 'Uma casa virou cinza.' : 'Uma casa desabou.', 5, 'hut'); this.faith.feel(-4, 5); };
    W.onSettle = (t) => {
      if (t.kind === 'bush' && t.fruit >= 1 && Math.hypot(t.pos.x - W.fire.x, t.pos.z - W.fire.z) < 9) {
        const n = Math.floor(t.fruit); t.fruit -= n; this.entregas++; this.addFood(n * 2); this.faith.feel(5, 0); ui.toast(`Comida entregue em domicílio: +${n * 2}.`);
      }
    };
    this.faith.onMiss = (act) => { if (!this.night && act !== 'fire') ui.toast('Ninguém viu. Faça perto do povo para virar história.', 5, 'missed'); };
    this.faith.onSeen = (act, n, at) => {
      this.idle = 0; if (!this.night) this.doubt = Math.max(0, this.doubt - 5);
      ui.toast(`${n} ${n > 1 ? 'viram' : 'viu'} você ${DOGMA[act].gesto}.`, 4, 'viu' + act);
      const t = W.villagers().filter((v) => v.state === 'idle' && v.stun <= 0 && v.rumor && v.rumor.act === act && Math.hypot(v.pos.x - at.x, v.pos.z - at.z) < 18);
      if (!t.length || W.time - this.saidAt < 1.3) return;
      this.saidAt = W.time; const D = DOGMA[act];
      this.say(t[(Math.random() * t.length) | 0], this.faith.has(act) ? ['Glória!', 'De novo! De novo!', 'Está escrito!'][(Math.random() * 3) | 0] : D.viu[(Math.random() * D.viu.length) | 0], 2.6);
    };
    this.faith.onBirth = (act) => {
      const D = DOGMA[act]; this.newSeg = 1; this.anoint(act);
      ui.birth(D, act); sound.birth(); this.faith.gain(18);
      for (const t of W.villagers()) {
        if (t.state !== 'idle' || t.stun > 0) continue;
        if (!t.prophet && Math.random() < 0.55) t.fan = act;
        if (!this.night) { W.setMind(t, 'cheer', 2.5 + Math.random() * 2, this.totem); fx.icon(t.pos.x, t.pos.y + 1.5, t.pos.z, ICON.star, GOLD, 0.9); }
      }
      const y = T.height(this.totem.x, this.totem.z) + this.faith.order.length * 1.25;
      for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283; fx.emit(this.totem.x, y + 1, this.totem.z, Math.cos(a) * 5, Math.random() * 6, Math.sin(a) * 5, 0.35, 1, GOLD, ICON.flame, 7, 1); }
    };
  }
  /** Todo dogma tem um profeta, que passa o dia convertendo os outros. */
  anoint(act) {
    const W = this.W, l = W.villagers().filter((t) => !t.prophet && !t.dead && t.state !== 'taken'); if (!l.length) return null;
    const t = l.find((t) => t.fan === act) || l[(Math.random() * l.length) | 0]; t.prophet = act; t.fan = act; return t;
  }
  prophetOf(act) { return this.W.list.find((t) => t.prophet === act && !t.dead); }
  /** O povo tenta entender por que o deus matou. */
  killed(t) {
    const { W, ui, faith } = this; this.stats.castigos++; faith.feel(-4, 9); this.idle = 0;
    W.witness('terror', t.pos, 18, t, 'kill');
    const near = W.villagers().filter((o) => o !== t && !o.dead && o.state === 'idle').sort((a, b) => a.pos.distanceTo(t.pos) - b.pos.distanceTo(t.pos)), say = (i, s) => { if (near[i]) this.say(near[i], s, 5); };
    if (t.kind === 'cow') {
      if (faith.has('cow')) { faith.feel(-6, 8); say(0, 'Ele matou um anjo!'); ui.toast('Matar vaca é sacrilégio para quem crê na Vaca Voadora: mais medo, menos gratidão.', 6); }
      else say(0, 'O que a vaca fez?');
      return;
    }
    const act = t.fan;
    if (t.prophet && faith.has(t.prophet)) {
      const a = t.prophet, D = DOGMA[a]; faith.drop(a); this.stats.hereges++;
      for (const o of W.villagers()) { if (o.fan === a) o.fan = null; if (o.prophet === a) o.prophet = null; if (o.rumor && o.rumor.act === a) o.rumor = null; }
      ui.banner(`Crença abandonada: ${D.nome}`, 'O profeta vivia falando disso, e o deus matou ele. Ninguém mais quer acreditar.', 7, 'noite');
      say(0, 'Ele só falava nisso... e o deus matou ele!'); say(1, 'Eu NUNCA acreditei nisso. Nunca!');
    } else if (act && faith.has(act)) { faith.weaken(act, 0.65); say(0, 'Ele acreditava... e morreu!'); ui.toast(`Morreu um devoto: a crença ${DOGMA[act].nome} perdeu força.`, 6); }
    else say(0, 'O que será que ele fez?');
  }
  pay(n) { if (this.faith.spend(n)) return true; this.ui.toast('Falta fé. O povo precisa rezar mais.'); this.ui.shakeFaith(); return false; }
  say(t, text, time) { this.ui.say(t, text, time); }
  addFood(n) { this.food += n; this.fx.icon(this.W.fire.x + 1.6, this.T.height(this.W.fire.x, this.W.fire.z) + 1.5, this.W.fire.z + 1.2, ICON.heart, BERRY, 0.8); }

  // ---------- construir ----------
  findSite() {
    const { W, T } = this;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283, r = 10 + Math.random() * 9, x = W.fire.x + Math.cos(a) * r, z = W.fire.z + Math.sin(a) * r;
      if (T.depth(x, z) > 0.02 || T.height(x, z) < 0.9 || T.normal(x, z, p).y < 0.95) continue;
      if (W.list.some((o) => o.kind !== 'villager' && o.kind !== 'cow' && Math.hypot(o.pos.x - x, o.pos.z - z) < o.r + 2)) continue;
      return { x, z, k: 0 };
    }
    return null;
  }
  build(n) {
    const o = this.site; if (!o) return;
    o.k += n;
    if (o.k >= 1) {
      const h = this.W.spawn('hut', o.x, o.z); h.yaw = Math.atan2(this.W.fire.x - o.x, this.W.fire.z - o.z); h.quat.setFromAxisAngle(UP, h.yaw);
      this.site = null; this.siteCd = 22; this.ui.toast('O povo ergueu uma casa nova.'); this.fx.puff(o.x, h.pos.y, o.z, 20, 6, 1, GOLD);
    }
  }
  bushes(r) { return this.W.list.filter((t) => t.kind === 'bush' && t.state === 'idle' && Math.hypot(t.pos.x - this.W.fire.x, t.pos.z - this.W.fire.z) < r); }
  get huts() { return this.W.list.filter((t) => t.kind === 'hut').length; }

  // ---------- passagem do tempo ----------
  nightfall() {
    const { W, ui, faith } = this; let men = W.villagers(); const need = men.length;
    this.night = W.night = true; this.t = 0;
    if (this.food >= need) { this.food -= need; faith.feel(7, 0); this.meal = 'Todos jantaram.'; }
    else { const miss = need - Math.floor(this.food); this.food = 0; faith.feel(-10, 6); 
      const out = Math.min(Math.floor(miss / 3), men.length - 3);
      for (let i = 0; i < out; i++) { const t = men[i]; if (t.state === 'idle') { t.dead = true; this.stats.embora++; } }
      W.list = W.list.filter((t) => !t.dead); men = W.villagers();
      this.meal = `Faltou comida para ${miss}.${out > 0 ? ` ${out} ${out > 1 ? 'foram embora' : 'foi embora'} com fome.` : ''}`; }
    const zeal = Math.max(0, faith.love - faith.fear * 0.6) / 260;       // amor demais também cobra
    for (const t of men) { t.zeal = Math.random() < zeal; if (t.state === 'idle' && t.stun <= 0 && t.mind !== 'hide') { t.mind = 'rest'; t.timer = Math.random(); } }
    const act = faith.ranking()[0] || 'none';
    this.rival = new Rival(this, act, this.day); this.sound.growl();
    ui.nightCard(this, act, IMITA[act], RESISTE[act]);
  }
  rivalFell() {
    this.stats.rivais++; this.faith.feel(14, 0); this.faith.gain(30); this.sound.birth();
    this.ui.banner('Vocês venceram o pesadelo', 'Por hoje, a estátua voltou a ser só uma estátua.', 4);
    for (const t of this.W.villagers()) if (t.state === 'idle' && t.stun <= 0) this.W.setMind(t, 'cheer', 4, this.totem);
    this.t = Math.max(this.t, NIGHT - 7);
  }
  dawn() {
    const { W, ui } = this; let lost = 0; const won = !this.rival || this.rival.dying > 0;
    if (this.rival && !this.rival.dying) { lost = this.rival.taken.length; for (const t of this.rival.taken) t.dead = true; this.fx.puff(this.rival.pos.x, this.rival.pos.y + 2, this.rival.pos.z, 40, 7, 1.8, GOLD, 1.5); }
    this.rival = null; this.stats.perdidos += lost; W.list = W.list.filter((t) => !t.dead);
    this.night = W.night = false; this.dusk = false; this.t = 0;
    if (lost) this.faith.feel(-5, 12);
    const men = W.villagers();
    if (men.length < 3) return this.finish(false);
    if (this.day >= DAYS) return this.finish(true);
    this.day++; this.faith.newDay();
    let gone = 0;
    for (const t of men) if (gone < Math.floor(this.doubt / 30) && men.length - gone > 2 && t.state === 'idle') { t.dead = true; gone++; }   // quem duvida vai embora
    W.list = W.list.filter((t) => !t.dead); this.stats.embora += gone; this.pop = men.length - gone;
    if (this.pop < 3) return this.finish(false);
    const room = this.huts * 4 - this.pop, born = this.doubt > 50 ? 0 : Math.max(0, Math.min(3, room, 1 + Math.floor(this.food / 6)));
    for (let i = 0; i < born; i++) { const a = Math.random() * 6.283; W.spawn('villager', W.fire.x + Math.cos(a) * 3, W.fire.z + Math.sin(a) * 3); }
    this.stats.nascidos += born; this.pop += born;
    for (const a of this.faith.order) if (!this.prophetOf(a)) this.anoint(a);   // se o profeta se perdeu na noite, surge outro
    this.doubt *= 0.5; this.idle = 0; ui.dawnCard(this, { won, lost, born, room, gone });
    this.sound.birth();
  }
  finish(won) { this.over = true; this.pop = this.W.villagers().length; this.ui.ending(this, won); }

  update(dt) {
    const { W, T, faith } = this;
    if (!this.running || this.over || this.paused) return;
    this.stats.tempo += dt; if (!this.hold) this.t += dt;
    this.asks.update(dt); this.cats.update(dt);
    const men = W.list.filter((t) => t.kind === 'villager'); this.pop = men.length;
    faith.update(dt, men.filter((t) => t.state === 'idle' && t.stun <= 0 && t.mind === 'pray').length);
    if (this.newSeg > 0) this.newSeg = Math.max(0, this.newSeg - dt * 1.6);
    for (const t of W.list) if (t.kind === 'bush' && t.fruit < 3) t.fruit += dt * 0.014;
    // fogueira apaga nA água apagou a fogueira! e o povo reacende quando seca
    if (T.depth(W.fire.x, W.fire.z) > 0.08) { if (W.fireLit) { W.fireLit = false; this.ui.toast('A água apagou a fogueira!'); } W.fireWet = 9; }
    else if (!W.fireLit && (W.fireWet -= dt) < 0) { W.fireLit = true; this.ui.toast('O povo reacendeu a fogueira.'); }
    if (!this.night) {
      this.dusk = this.t > DAY - DUSK;
      // sumir custa: o povo duvida, a fé escoa e o monstro cresce
      if (!this.hold) { this.idle += dt; if (this.idle > 16) { this.doubt = Math.min(100, this.doubt + dt * 1.5); faith.gain(-dt * 1.1); } }
      if (!this.site && this.huts < 11 && (this.siteCd -= dt) < 0) { this.siteCd = 12; if (this.pop > this.huts * 2.4) { this.site = this.findSite(); } }
      if (this.site && (T.depth(this.site.x, this.site.z) > 0.25 || T.normal(this.site.x, this.site.z, p).y < 0.8)) { this.say({ pos: p.set(this.site.x, T.height(this.site.x, this.site.z), this.site.z).clone(), big: 1 }, 'Não dá mais para construir aqui.', 3); this.site = null; this.siteCd = 8; }
      if (this.t >= DAY) this.nightfall();
    } else {
      if (this.rival && !this.rival.update(dt)) this.rival = null;
      if (!men.some((t) => t.state !== 'taken')) { this.ui.toast('Não sobrou ninguém acordado...'); this.t = NIGHT; }
      if (this.t >= NIGHT) this.dawn();
    }
    const want = this.night ? (this.t > NIGHT - 5 ? 0.35 : 1) : this.dusk ? (this.t - DAY + DUSK) / DUSK * 0.55 : 0;
    this.dark += (want - this.dark) * Math.min(1, dt * 1.1);
  }

  draw(B, time) {
    const { T, W } = this, x = this.totem.x, z = this.totem.z, y = T.height(x, z), o = this.faith.order;
    this.totem.y = y; q.identity();
    B.add('cyl', null, x, y + 0.08, z, 1.1, 0.3, 1.1, STONE);
    m.compose(p.set(x, y + 0.7, z), q, s.set(1, 1, 1)); plainLog(B, m);
    for (let i = 0; i < o.length; i++) {
      const last = i === o.length - 1 ? this.newSeg : 0, k = 0.68 * (1 - last * 0.5) + (this.night ? Math.sin(time * 9 + i) * 0.012 : 0);
      q.setFromAxisAngle(UP, Math.sin(time * 0.6 + i * 1.7) * 0.14); m.compose(p.set(x, y + 1.85 + i * 1.28 + last * 4, z), q, s.set(k, k, k));
      B.add('cyl', null, x, y + 1.3 + i * 1.28, z, 0.3, 0.5, 0.3, WOOD); idol(B, m, o[i], time + i);
    }
    // despensa: a comida da vila à vista
    const f = W.fire, n = Math.min(26, Math.floor(this.food)), fy = T.height(f.x + 1.9, f.z + 1.6);
    B.add('cyl', null, f.x + 1.9, fy + 0.1, f.z + 1.6, 0.72, 0.24, 0.72, WOOD);
    for (let i = 0; i < n; i++) { const l = i < 12 ? 0 : i < 20 ? 1 : 2, a = i * 2.4, r = (0.55 - l * 0.17) * Math.sqrt(((i % 12) + 1) / 12); B.add('sphere', null, f.x + 1.9 + Math.cos(a) * r, fy + 0.3 + l * 0.17, f.z + 1.6 + Math.sin(a) * r, 0.14, 0.14, 0.14, BERRY); }
    if (this.site) {
      const h = this.site, hy = T.height(h.x, h.z), k = Math.min(1, h.k);
      B.add('cyl', null, h.x, hy + 0.1, h.z, 1.4, 0.2, 1.4, STONE);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; B.add('cyl', null, h.x + Math.cos(a) * 1.25, hy + 0.2 + k * 0.8, h.z + Math.sin(a) * 1.25, 0.1, 0.4 + k * 1.6, 0.1, WOOD); }
      if (k > 0.5) B.add('cone', null, h.x, hy + 2.2, h.z, 1.9 * (k - 0.1), 1.1, 1.9 * (k - 0.1), WOOD);
    }
    if (this.rival) this.rival.draw(B, time);
    this.powers.draw(B, time); this.cats.draw(B, time);
  }
}
