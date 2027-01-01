// O rival da noite: a imagem errada que o povo fez do deus, repetindo os gestos do dia.
import * as THREE from 'three';
import { DOGMA } from './faith.js';
import { idol } from './idols.js';
import { HALF } from './terrain.js';
import { ICON, WHITE } from './fx.js';
import { THROW_ACT, GOLD, RED, DIRT, DUST, SOOT } from './things.js';

const BODY = new THREE.Color(0x3d3150), ARM = new THREE.Color(0x52426b), UP = new THREE.Vector3(0, 1, 0);
const m = new THREE.Matrix4(), h = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
const rnd = (x = 1, y = 0) => y + Math.random() * (x - y);

export const IMITA = {
  cow: 'atira vacas', person: 'atira gente', bolt: 'solta raios', hill: 'ergue montes debaixo da vila', hole: 'abre buracos', river: 'traz enchente', rock: 'atira pedras',
  tree: 'atira árvores', hut: 'atira casas', rain: 'traz enchente', wind: 'sopra todo mundo', grow: 'cresce sem parar', gentle: 'puxa todos para o colo', fire: 'põe fogo em tudo', spark: "solta faíscas", storm: "traz temporal", breeze: "sopra até todos dormirem", shrink: "encolhe as pessoas", snow: "congela quem encontra", quake: "treme o chão", kill: "apaga gente com o dedo", none: "dá pancadas no chão",
};

// o monstro quase nao sente o gesto que o criou: a crenca do povo escolhe a sua arma da noite
export const RESISTE = { cow: "vacas", person: "gente arremessada", bolt: "raios", rock: "pedras", tree: "árvores", hut: "casas", wind: "vento", river: "água", rain: "água", fire: "fogo", storm: "água", shrink: "encolhimento", snow: "nevasca", quake: "terremoto" };

export class Rival {
  constructor(G, act, night) {
    const W = G.W, T = W.terrain;
    Object.assign(this, { G, W, act, night });
    this.nome = act === 'none' ? 'A Sombra Sem Rosto' : DOGMA[act].nome;
    this.max = this.hp = 85 + night * 30 + G.faith.fear * 0.5 + G.doubt * 0.9;      // medo e dúvida deixam mais forte
    this.size = 1.25 + night * 0.15; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.step = 0; this.cd = 6; this.tele = null; this.taken = []; this.side = 0; this.sideT = 0; this.gulp = 4; this.hurt = 0; this.age = 0; this.dying = 0; this.slow = 0;
    let best = null;
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * 6.283, r = rnd(27, 21), x = W.fire.x + Math.cos(a) * r, z = W.fire.z + Math.sin(a) * r;
      if (Math.abs(x) < HALF - 9 && Math.abs(z) < HALF - 9 && T.depth(x, z) < 0.05 && T.height(x, z) < 7) { best = [x, z]; break; }
    }
    this.pos.set(best ? best[0] : W.fire.x + 18, 0, best ? best[1] : W.fire.z + 14);
    this.pos.y = T.height(this.pos.x, this.pos.z);
    W.fx.puff(this.pos.x, this.pos.y + 1, this.pos.z, 30, 7, 1.6, SOOT, 1.6);
  }
  get r() { return 1.35 * this.size; }

  damage(n, from, by) {
    if (this.dying) return;
    if (by && by === this.act) { n *= 0.2; if (!(this.age < this.boast)) { this.boast = this.age + 5; this.G.say({ pos: this.pos, big: 4.6 * this.size }, "Isso sou eu!", 2); } }
    this.hp -= n; this.hurt = 1;
    if (from) { v.set(this.pos.x - from.x, 0, this.pos.z - from.z).normalize().multiplyScalar(Math.min(13, n * 0.5)); this.vel.add(v); }
    this.G.ui.hit(this.pos, this.pos.y + 4.2 * this.size, Math.round(n));
    if (n > 9 && this.taken.length) this.spit(1);
    if (this.hp <= 0) { this.dying = 1.3; this.spit(99); this.G.rivalFell(); }
  }
  spit(n) {
    while (n-- > 0 && this.taken.length) {
      const t = this.taken.pop(), a = Math.random() * 6.283;
      t.state = 'idle'; t.pos.set(this.pos.x, this.pos.y + 3, this.pos.z); t.vel.set(0, 0, 0);
      this.W.knock(t, v.set(Math.cos(a) * 7, 9, Math.sin(a) * 7)); t.gentle = false; t.zeal = false;
    }
  }
  take(t) {
    this.gulp = (6.5 - this.night) * (1 - this.G.doubt / 180); t.state = 'taken'; t.carry = 0; t.burn = 0; this.taken.push(t); this.size += 0.03;
    this.W.sound.yelp(t.pitch, 1.5); this.W.fx.puff(t.pos.x, t.pos.y, t.pos.z, 8, 3, 0.8, SOOT, 0.7);
    this.G.ui.toast('Ele engoliu alguém! Acerte-o para soltar.', 3, 'take');
  }

  update(dt) {
    const W = this.W, T = W.terrain, p = this.pos;
    this.age += dt; this.gulp -= dt; this.hurt = Math.max(0, this.hurt - dt * 4);
    if (this.dying) { this.dying -= dt; if (Math.random() < dt * 40) W.fx.emit(p.x + rnd(2, -2), p.y + rnd(5), p.z + rnd(2, -2), 0, 4, 0, 1.4, 0.9, GOLD, ICON.soft, 0, 0.5, 1); return this.dying > 0.02; }
    // alvo: quem estiver mais exposto
    let target = null, best = 1e9;
    for (const t of W.list) if (t.kind === 'villager' && t.state === 'idle') {
      const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z) + (W.fireLit && Math.hypot(t.pos.x - W.fire.x, t.pos.z - W.fire.z) < 6 ? 5 : 0);
      if (d < best) { best = d; target = t; }
    }
    const tx = target ? target.pos.x : W.fire.x, tz = target ? target.pos.z : W.fire.z;
    let speed = 2.1 + this.night * 0.22;
    const light = W.fireLit && Math.hypot(p.x - W.fire.x, p.z - W.fire.z) < 8 || W.list.some((t) => t.torch > 0 && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < 5);
    if (light) { speed *= 0.42; this.hp -= dt * 1.6; if (Math.random() < dt * 9) W.fx.emit(p.x + rnd(1, -1), p.y + rnd(4, 1), p.z + rnd(1, -1), 0, 1.5, 0, 0.9, 1, SOOT, ICON.soft, 0, 0.6, 0.8, 0.5); }
    const depth = T.depth(p.x, p.z);
    if (depth > 0.9) { speed *= 0.4; if (this.act !== "river" && this.act !== "rain" && this.act !== "storm") this.hp -= dt * 7; if (Math.random() < dt * 12) W.fx.splash(p.x + rnd(1, -1), p.y + depth, p.z + rnd(1, -1), 4); }
    if (this.hp <= 0) { this.damage(1); return true; }
    if (this.slow > 0) { this.slow -= dt; speed *= 0.3; }
    let want = Math.atan2(tx - p.x, tz - p.z);
    if (this.sideT > 0) { this.sideT -= dt; want += this.side; }
    this.yaw += (((want - this.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI) * Math.min(1, dt * 4);
    const nx = p.x + Math.sin(this.yaw) * 1.5, nz = p.z + Math.cos(this.yaw) * 1.5;
    if ((T.height(nx, nz) - T.height(p.x, p.z)) / 1.5 > 0.95) {       // barranco segura o bicho por um tempo
      if (this.sideT <= 0) { this.side = (Math.random() < 0.5 ? 1 : -1) * 1.5; this.sideT = 1.6; }
      speed *= 0.12;
    }
    if (this.tele) speed = 0;
    p.x += (Math.sin(this.yaw) * speed + this.vel.x) * dt; p.z += (Math.cos(this.yaw) * speed + this.vel.z) * dt;
    p.x = Math.max(-HALF + 5, Math.min(HALF - 5, p.x)); p.z = Math.max(-HALF + 5, Math.min(HALF - 5, p.z));
    this.vel.multiplyScalar(Math.exp(-3.5 * dt));
    const was = Math.sin(this.step); this.step += dt * (1.2 + speed * 1.5);
    if (was > 0 && Math.sin(this.step) <= 0 && speed > 0.5) { W.fx.puff(p.x, p.y, p.z, 7, 3.5, 0.9, DUST, 0.7); W.sound.impact(40); W.fx.shake(0.12); }
    p.y += (T.height(p.x, p.z) - p.y) * Math.min(1, dt * 9);

    for (const t of W.list) {
      if (t.state === 'taken' || t.state === 'held') continue;
      const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z);
      if (t.kind === 'villager' && t.state === 'idle' && t.stun <= 0 && d < this.r + 0.35 && !this.tele && this.gulp < 0 && this.taken.length < 4 + this.night * 2 + Math.round(this.G.doubt / 20)) { this.take(t); break; }
      const spd = t.vel.length();
      if (t.state === 'air' && t.by === 'deus' && t.hitCd <= 0 && spd > 7 && d < this.r + t.r && t.pos.y < p.y + 5 * this.size) {
        const n = Math.min(45, (1.2 + t.mass * 0.16) * spd * 0.42); t.hitCd = 1;
        this.damage(n, t.pos, THROW_ACT[t.kind]); t.vel.multiplyScalar(-0.25); t.vel.y = 5;
        W.sound.impact(60 + n * 2); W.fx.shake(0.3); W.fx.puff(t.pos.x, t.pos.y, t.pos.z, 14, 6, 1, WHITE, 0.5); this.G.freeze(0.05);
      }
    }
    // ataque avisado com um anel no chão
    if (this.tele) {
      this.tele.t -= dt;
      if (this.tele.t <= 0) { const k = this.tele; this.tele = null; this.strike(k.x, k.z); }
    } else if ((this.cd -= dt) < 0 && target && best < 17) {
      this.cd = 7.2 - this.night * 0.7; this.tele = { x: tx, z: tz, t: 1.5, r: 3.2 };
      this.G.say({ pos: this.pos, big: 4.6 * this.size }, `*${IMITA[this.act]}*`, 1.7);
    }
    return true;
  }

  strike(x, z) {
    const { W, act } = this, T = W.terrain, y = T.height(x, z), near = (r, f) => { for (const t of W.list) if (t.state === 'idle' && Math.hypot(t.pos.x - x, t.pos.z - z) < r) f(t); };
    const toss = (kind) => {
      let o = null, b = 26;
      for (const t of W.list) if (t.kind === kind && t.state === 'idle') { const d = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z); if (d < b && Math.hypot(t.pos.x - x, t.pos.z - z) > 2) { b = d; o = t; } }
      if (!o) return false;
      W.fx.puff(o.pos.x, o.pos.y, o.pos.z, 12, 4, 1, SOOT, 0.7); W.hurl(o, x, z, 1.05); W.sound.throwing(30); return true;
    };
    const slam = () => { T.crater(x, z, 2, 0.8); W.fx.burst(x, y, z, 18, 10, 0.24, DIRT); W.fx.puff(x, y, z, 20, 8, 1.1, DUST); W.sound.impact(130); near(3, (t) => t.kind !== 'hut' && W.knock(t, v.set((t.pos.x - x) * 2, 8, (t.pos.z - z) * 2))); };
    W.fx.shake(0.3);
    switch (act) {
      case 'cow': case 'person': case 'rock': case 'tree': case 'hut': if (!toss(act === 'person' ? 'villager' : act)) slam(); break;
      case 'bolt': W.fx.lightning(x, y, z); W.sound.thunder(); near(2.4, (t) => { W.ignite(t); if (t.kind === 'villager') W.knock(t, v.set(rnd(4, -4), 8, rnd(4, -4))); }); break;
      case 'fire': W.fx.puff(x, y, z, 22, 6, 1.2, RED, 0.8); near(3, (t) => W.ignite(t)); break;
      case "spark": W.fx.puff(x, y, z, 14, 6, 0.6, GOLD, 0.6); near(3, (t) => { if (t.kind === "villager") W.knock(t, v.set(rnd(3, -3), 8, rnd(3, -3))); else if (t.kind !== "hut" && Math.random() < 0.5) W.ignite(t); }); break;
      case "breeze": W.sound.throwing(30); W.fx.puff(x, y, z, 24, 5, 1, WHITE, 1); near(4, (t) => { if (t.kind === "villager") { t.stun = 3; this.G.say(t, "Zzz...", 2); } }); break;
      case "shrink": W.fx.puff(x, y, z, 20, 4, 1, ARM, 0.8); near(3.4, (t) => W.enlarge(t, 0.66)); break;
      case "snow": W.fx.puff(x, y, z, 30, 6, 1.1, WHITE, 1); near(4, (t) => { if (t.kind === "villager") { t.stun = 2.5; t.cold = W.time + 10; } }); break;
      case "quake": slam(); near(6, (t) => { if (t.kind === "hut") { t.wear += 1.6; t.squashV -= 9; if (t.wear > 5) W.collapse(t); } else W.knock(t, v.set(rnd(4, -4), 7, rnd(4, -4))); }); break;
      case "kill": { W.fx.puff(x, y, z, 18, 6, 0.9, SOOT, 0.9); W.sound.impact(120); let hit = null; near(1.8, (t) => { if (t.kind === "villager" && !hit) hit = t; }); if (hit) { hit.dead = true; this.G.stats.perdidos++; this.G.ui.toast("O monstro apagou um aldeão.", 5); } break; }
      case "storm": case "river": case "rain": T.pour(x, z, 4.5, 1.5); W.fx.splash(x, y + 1, z, 22); W.sound.splash(24); break;
      case 'wind': W.sound.throwing(50); near(4.5, (t) => t.kind !== 'hut' && W.knock(t, v.set((t.pos.x - this.pos.x) * 0.9, 9, (t.pos.z - this.pos.z) * 0.9))); W.fx.puff(x, y, z, 26, 11, 1.2, WHITE); break;
      case 'hill': T.crater(x, z, 2.6, -2.6); slam(); break;
      case 'hole': T.crater(x, z, 2.8, 2.8); W.fx.burst(x, y, z, 24, 10, 0.25, DIRT); W.sound.impact(110); break;
      case 'grow': this.size = Math.min(2.6, this.size + 0.22); this.hp = Math.min(this.max, this.hp + 16); slam(); break;
      case 'gentle': for (const t of W.list) if (t.kind === 'villager' && t.state === 'idle' && Math.hypot(t.pos.x - x, t.pos.z - z) < 7) { t.zeal = true; t.mind = 'adore'; t.timer = 5; W.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.heart, RED); } break;
      default: slam();
    }
  }

  draw(B, time) {
    const S = this.size * (this.dying ? Math.max(0.05, this.dying / 1.3) : Math.min(1, this.age * 0.8)), hop = Math.abs(Math.sin(this.step)) * 0.35 * S, k = this.tele ? 1 + (1.5 - this.tele.t) * 0.12 : 1, arm = this.tele ? 2.6 : 0.5 + Math.sin(this.step) * 0.4;
    q.setFromAxisAngle(UP, this.yaw); m.compose(v.set(this.pos.x, this.pos.y + hop, this.pos.z), q, s.set(S / Math.sqrt(k), S * k, S / Math.sqrt(k)));
    B.add('robe', m, 0, 1.2, 0, 1.3, 2.5, 1.15, BODY); B.add('sphere', m, 0, 2.3, 0, 0.95, 0.7, 0.85, ARM);
    for (const x of [-1, 1]) { B.add('capsule', m, x * 1.15, 2.1 - Math.cos(arm) * 0.75, Math.sin(arm) * 0.8, 0.26, 0.45, 0.26, ARM, -arm, 0, x * 0.15); B.add('sphere', m, x * 1.2, 2.1 - Math.cos(arm) * 1.6, Math.sin(arm) * 1.7, 0.42, 0.42, 0.42, BODY); }
    for (let i = 0; i < Math.min(6, this.taken.length); i++) B.add('sphere', m, -0.6 + (i % 3) * 0.6, 0.9 + (i / 3 | 0) * 0.6, 1.02, 0.18, 0.2, 0.14, GOLD);
    h.compose(v.set(0, 3.55, 0.15), q.identity(), s.setScalar(1.25 + this.hurt * 0.25)).premultiply(m);
    B.glow = 1 + this.hurt * 1.5; idol(B, h, this.act, time); B.glow = 1;
  }
}
