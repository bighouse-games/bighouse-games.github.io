// Tudo que a mão pode pegar: aldeões, vacas, árvores, pedras e cabanas.
import * as THREE from 'three';
import { HALF, VILLAGE } from './terrain.js';
import { ICON, WHITE } from './fx.js';
import { prophet, accessory } from './idols.js';

// mass: peso nas batidas | load: quanto pesa na mão | r: raio | half: meia altura em pé | hang: folga pendurado
const KIND = {
  villager: { mass: 1, load: 0.12, r: 0.42, half: 0.72, hang: 1.12, bounce: 0.42, pick: 34, knock: 2.2, floats: true },
  cow: { mass: 4, load: 0.5, r: 0.72, half: 0.86, hang: 1.15, bounce: 0.4, pick: 40, knock: 3, floats: true },
  tree: { mass: 5, load: 0.6, r: 0.6, half: 1.5, hang: 1.9, bounce: 0.22, pick: 30, knock: 6, floats: true },
  rock: { mass: 9, load: 1.1, r: 0.9, half: 0.7, hang: 1.05, bounce: 0.2, pick: 34, knock: 5, floats: false },
  hut: { mass: 14, load: 1.5, r: 1.5, half: 1.3, hang: 2.1, bounce: 0.12, pick: 44, knock: 4.5, floats: false },
  bush: { mass: 2, load: 0.2, r: 0.55, half: 0.5, hang: 0.9, bounce: 0.3, pick: 26, knock: 4, floats: true },
};
const GRAV = 26;
const FLAMMABLE = { tree: 9, bush: 6, hut: 15, villager: 4, cow: 4 };   // segundos pegando fogo
export const THROW_ACT = { villager: 'person', cow: 'cow', tree: 'tree', bush: 'tree', rock: 'rock', hut: 'hut' };
export const C = (h) => new THREE.Color(h);
const SKIN = [C(0xf0c19a), C(0xc98d62), C(0x8f5a3c), C(0xe3aa7d)];
const ROBE = [C(0xd9604c), C(0x4f86c6), C(0xe0a83e), C(0x7d62b3), C(0x4c9a7a), C(0xd98cae)];
const HAIR = [C(0x3b2a22), C(0x7a4a26), C(0xc9a05a), C(0x9a9a9a)];
const DARK = C(0x2a211e), WOOD = C(0x7a5236), WALL = C(0xd9bd92), ROOF = [C(0xb5533c), C(0xa8763a), C(0x8d5a78)];
const LEAF = [C(0x3f7d3a), C(0x5a9440), C(0x7fa83f), C(0x2f6b45)], STONE = [C(0x8d8a88), C(0x77757a), C(0xa39c92)];
const COWW = C(0xf5f0e8), PINK = C(0xe8a5a0), HORN = C(0xe9dcb8);
export const DIRT = C(0x6b4630), DUST = C(0xcdb794), GOLD = C(0xffd35a), RED = C(0xff5a4a), SOOT = C(0x3a3436);
const UP = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), mat = new THREE.Matrix4(), sc = new THREE.Vector3();
const rnd = (x = 1, y = 0) => y + Math.random() * (x - y);
const pickOf = (l) => l[(Math.random() * l.length) | 0];

export class Thing {
  constructor(kind, x, z, t) {
    Object.assign(this, KIND[kind]);
    this.kind = kind;
    this.pos = new THREE.Vector3(x, t.height(x, z) + this.half, z);
    this.vel = new THREE.Vector3();
    this.spin = new THREE.Vector3();
    this.quat = new THREE.Quaternion();
    this.yaw = rnd(6.28);
    this.quat.setFromAxisAngle(UP, this.yaw);
    this.state = 'idle';           // idle | held | air | water
    this.size = 1;
    this.squash = 0; this.squashV = 0;
    this.calm = 0; this.stun = 0; this.glow = 0; this.hang0 = 0;
    this.seed = Math.random();
    this.airTime = 0; this.thrown = false; this.trail = 0;
    this.mind = 'rest'; this.timer = rnd(4); this.goal = new THREE.Vector3(x, 0, z); this.step = rnd(6); this.arms = 0; this.speed = 0;
    this.brave = Math.random();
    this.look = 0;
    this.burn = 0; this.char = 0; this.carry = 0; this.rumor = null; this.then = ''; this.fan = null; this.detour = 0; this.detourYaw = 0; this.fruit = 0; this.grown = 1; this.by = 'deus'; this.hitCd = 0; this.torch = 0; this.wear = 0; this.fresh = 0; this.cold = 0; this.prophet = null;
    if (kind === 'bush') { this.fruit = 3; this.color = pickOf(LEAF); }
    if (kind === 'villager') { this.skin = pickOf(SKIN); this.color = pickOf(ROBE); this.hair = pickOf(HAIR); this.hat = Math.random() < 0.3; this.pitch = rnd(1.5, 0.75); this.size = rnd(1.1, 0.9); }
    if (kind === 'tree') { this.color = pickOf(LEAF); this.pine = Math.random() < 0.45; this.size = rnd(1.25, 0.85); }
    if (kind === 'rock') { this.color = pickOf(STONE); this.size = rnd(1.25, 0.75); }
    if (kind === 'hut') this.color = pickOf(ROOF);
    if (kind === 'tree' || kind === 'rock') { this.r *= this.size; this.half *= this.size; this.mass *= this.size; }
  }
}

export class Things {
  constructor(terrain, fx, sound) {
    Object.assign(this, { terrain, fx, sound });
    this.list = [];
    this.time = 0;
    this.hand = new THREE.Vector3(0, 99, 0);
    this.seen = false; this.hangScale = 1;
    this.onImpact = () => {};
    this.onSettle = () => {};
    this.faith = null; this.brain = null; this.night = false; this.fireLit = true; this.fireWet = 0;
    this.fire = new THREE.Vector3(VILLAGE.x, 0, VILLAGE.z);
    const dry = (x, z, lo = 0.8, hi = 99, slope = 0.8) => terrain.depth(x, z) < 0.02 && terrain.height(x, z) > lo && terrain.height(x, z) < hi && terrain.normal(x, z, n).y > slope;
    const scatter = (kind, count, cx, cz, r0, r1, gap, lo, hi, slope) => {
      for (let i = 0, tries = 0; i < count && tries < 4000; tries++) {
        const g = Math.random() * 6.283, r = r0 + Math.sqrt(Math.random()) * (r1 - r0);
        const x = cx + Math.cos(g) * r, z = cz + Math.sin(g) * r;
        if (!dry(x, z, lo, hi, slope) || ((kind === 'tree' || kind === 'rock' || kind === 'bush') && Math.hypot(x - this.fire.x, z - this.fire.z) < 11) || this.list.some((o) => Math.hypot(o.pos.x - x, o.pos.z - z) < gap + o.r)) continue;
        this.list.push(new Thing(kind, x, z, terrain)); i++;
      }
    };
    for (let i = 0; i < 6; i++) {
      const g = i / 6 * 6.283 + 0.4, x = this.fire.x + Math.cos(g) * 7.5, z = this.fire.z + Math.sin(g) * 7;
      const h = new Thing('hut', x, z, terrain);
      h.yaw = Math.atan2(this.fire.x - x, this.fire.z - z); h.quat.setFromAxisAngle(UP, h.yaw);
      this.list.push(h);
    }
    scatter('villager', 16, this.fire.x, this.fire.z, 2, 11, 0.8);
    scatter('cow', 4, this.fire.x + 4, this.fire.z + 13, 1, 9, 1.5);
    scatter('tree', 46, 0, 0, 8, 38, 1.5, 0.9, 8, 0.8);
    scatter('rock', 16, 0, 0, 6, 38, 1.5, 0.9, 11, 0.7);
    scatter('bush', 15, this.fire.x, this.fire.z, 11, 25, 1.2, 0.8, 7, 0.85);
  }

  /** Coisa mais perto do cursor na tela, com folga generosa. */
  pick(px, py, camera, w, h, scale) {
    let best = null, score = 1;
    for (const t of this.list) {
      if (t.state === 'held' || t.state === 'taken') continue;
      a.copy(t.pos).project(camera);
      if (a.z > 1) continue;
      const d = Math.hypot((a.x * 0.5 + 0.5) * w - px, (-a.y * 0.5 + 0.5) * h - py);
      const reach = Math.max(t.kind === 'villager' ? 24 : 16, t.pick * scale * t.size) * (t.state === 'air' ? 1.7 : 1);
      const s = d / reach + (t.kind === 'villager' ? -0.15 : 0);
      if (d < reach && s < score) { score = s; best = t; }
    }
    return best;
  }

  grab(t, grip) {
    t.state = 'held'; t.stun = 0; t.mind = 'rest';
    t.hang0 = Math.min(3, t.pos.distanceTo(grip));
    t.vel.set(0, 0, 0);
    t.squashV = 7;
    this.sound.grab(t.load);
    if (t.kind === 'villager') this.sound.yelp(t.pitch, 0.9);
    if (t.kind === 'cow') this.sound.moo();
    this.witness('grab', t.pos, 9, t);
  }

  release(t, v, gentle) {
    t.by = 'deus';
    t.state = 'air'; t.airTime = 0; t.calm = 0;
    t.vel.copy(v);
    t.thrown = !gentle; t.gentle = gentle;
    const s = v.length();
    t.spin.set(v.z, rnd(1, -1) * 3, -v.x).multiplyScalar(gentle ? 0.02 : rnd(0.38, 0.24) / Math.sqrt(t.r + 0.4));
    if (!gentle) {
      this.sound.throwing(s);
      if (t.kind === 'villager') this.sound.yelp(t.pitch, 1.6);
      if (t.kind === 'cow') this.sound.moo();
      this.witness('throw', t.pos, 17, t, THROW_ACT[t.kind]);
    }
  }

  // ---------- o povo percebe ----------
  /**
   * `act` é o tipo de gesto divino (vaca, raio, morro...). Quem viu vira testemunha e
   * a religião conta. Se o gesto já é dogma, o povo festeja em vez de fugir.
   */
  witness(event, p, radius, who, act, weight = 1) {
    const fan = act && this.faith && this.faith.has(act); let seen = 0;
    for (const t of this.list) {
      if (t === who || (t.kind !== 'villager' && t.kind !== 'cow') || t.state !== 'idle' || t.stun > 0) continue;
      const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z);
      if (d > radius) continue;
      const man = t.kind === 'villager';
      if (man && act) { seen++; if (!t.rumor || Math.random() < 0.4) t.rumor = { act, level: 0, told: 0 }; }
      if (event === 'lightning' && d < 5) { a.set(t.pos.x - p.x, 0, t.pos.z - p.z).normalize().multiplyScalar(11 - d); a.y = 9 - d; this.knock(t, a); continue; }
      const busy = t.mind === 'cheer' || t.mind === 'pray' || (this.night && t.mind === 'hide');
      if (fan && man && d > 2) {
        if (!busy) { this.setMind(t, Math.random() < 0.7 ? 'cheer' : 'pray', rnd(4.5, 2.5), p); this.fx.icon(t.pos.x, t.pos.y + 1.5, t.pos.z, Math.random() < 0.5 ? ICON.heart : ICON.halo, Math.random() < 0.5 ? RED : GOLD, 0.9); }
        continue;
      }
      if (event === 'lightning' && man && Math.random() < 0.75) { this.setMind(t, 'pray', rnd(6, 3.5), p); this.fx.icon(t.pos.x, t.pos.y + 1.5, t.pos.z, ICON.halo, GOLD, 1.1); continue; }
      if (event === 'gentle' && man) {
        if (!busy && Math.random() < 0.6) { this.setMind(t, 'pray', rnd(4, 2.5), p); this.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.heart, RED, 0.7); }
        continue;
      }
      if (event === 'wonder' || ((event === 'grab' || event === 'throw') && t.brave > 0.5)) {
        if (man && !busy && t.mind !== 'stare') { this.setMind(t, 'stare', rnd(3, 1.5), p); this.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.what, WHITE); }
        continue;
      }
      if (t.mind !== 'flee' && man) this.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.bang, GOLD);
      this.flee(t, p);
    }
    if (act && this.faith) this.faith.act(act, seen, p, weight);
    return seen;
  }
  /** Joga `t` para cair perto de (x, z). Usado pelo rival. */
  hurl(t, x, z, time = 1) {
    a.set((x - t.pos.x) / time, GRAV * time * 0.5 + 1, (z - t.pos.z) / time);
    t.vel.set(0, 0, 0); this.knock(t, a); t.by = 'rival';
  }

  // ---------- fogo ----------
  ignite(t) {
    if (t.burn > 0 || t.torch > 0 || !FLAMMABLE[t.kind] || t.dead || t.state === 'taken') return;
    t.burn = FLAMMABLE[t.kind]; t.spread = 0.8;
    if (t.kind === 'villager') { this.sound.yelp(t.pitch, 1.4); this.flee(t, t.pos); }
    if (this.faith && this.time - (this.lastFire || -9) > 6) { this.lastFire = this.time; this.witness('fire', t.pos, 14, t, 'fire', 0.7); }
  }
  burning1(t, dt) {
    const T = this.terrain;
    t.burn -= dt;
    if (T.depth(t.pos.x, t.pos.z) > 0.3 || t.soak > this.time) { t.burn = 0; this.fx.puff(t.pos.x, t.pos.y, t.pos.z, 6, 1.5, 0.9, WHITE, 1); return; }
    t.char = Math.min(1, t.char + dt * 0.16);
    if (Math.random() < dt * 34) this.fx.emit(t.pos.x + rnd(t.r, -t.r), t.pos.y + rnd(t.half, -t.half * 0.5), t.pos.z + rnd(t.r, -t.r), 0, rnd(3, 1.5), 0, rnd(1.4, 0.7), rnd(0.8, 0.4), Math.random() < 0.5 ? GOLD : FLAME, ICON.flame, 0, 0.5, -1, 0.9);
    if (Math.random() < dt * 5) this.fx.emit(t.pos.x, t.pos.y + t.half, t.pos.z, 0, 2.4, 0, 0.9, 2, SOOT, ICON.soft, 0, 0.3, 0.9, 0.4);
    if ((t.spread -= dt) < 0) {
      t.spread = 0.8;
      for (const o of this.list) if (o !== t && o.burn <= 0 && o.char < 0.3 && FLAMMABLE[o.kind] && o.state === 'idle' && Math.random() < (o.kind === 'hut' ? 0.025 : 0.08) && Math.hypot(o.pos.x - t.pos.x, o.pos.z - t.pos.z) < t.r + o.r + 1.5) this.ignite(o);
    }
    if (t.burn <= 0) {
      if (t.kind === 'villager' || t.kind === 'cow') { t.char = 0.55; if (t.state === 'idle') t.stun = 1.5; return; }
      t.dead = true; this.fx.puff(t.pos.x, t.pos.y, t.pos.z, 16, 3, 1.2, SOOT, 1.4); this.fx.burst(t.pos.x, t.pos.y, t.pos.z, 10, 5, 0.18, SOOT);
      if (t.kind === 'hut' && this.onLostHut) this.onLostHut(t);
    }
  }
  /** Árvore acesa com carinho: queima devagar, não espalha e vira lugar de se aquecer. */
  torching(t, dt) {
    t.torch -= dt; if (t.soak > this.time || this.terrain.depth(t.pos.x, t.pos.z) > 0.4) t.torch = 0;
    for (let i = 0; i < 2; i++) if (Math.random() < dt * 24) this.fx.emit(t.pos.x + rnd(t.r, -t.r) * 0.7, t.pos.y + rnd(t.half, 0), t.pos.z + rnd(t.r, -t.r) * 0.7, 0, rnd(2.6, 1.2), 0, rnd(1.1, 0.6), rnd(0.7, 0.35), Math.random() < 0.5 ? GOLD : FLAME, ICON.flame, 0, 0.5, -1, 0.9);
    t.char = Math.min(0.75, t.char + dt * 0.017);
  }
  /** Casa (ou árvore) que não aguentou água, vento ou tremor. */
  collapse(t) {
    if (t.dead) return; t.dead = true; const p = t.pos;
    this.fx.puff(p.x, p.y, p.z, 26, 6, 1.3, DUST, 1.1); this.fx.burst(p.x, p.y, p.z, 18, 7, 0.24, WOOD); this.sound.impact(130);
    if (t.kind === 'hut' && this.onLostHut) this.onLostHut(t);
  }
  /** Muda o tamanho de verdade, inclusive o peso: acima de 1 cresce, abaixo encolhe. */
  enlarge(t, f) {
    f = f > 1 ? Math.min(f, 2.7 / t.grown) : Math.max(f, 0.4 / t.grown); if (Math.abs(f - 1) < 0.02) return false;
    if (f < 1) { t.grown *= f; t.size *= f; t.r *= f; t.half *= f; t.hang *= f; t.mass *= f * f; t.load *= f; t.fruit *= f; t.squash = 0.5; t.squashV = -9; return true; }
    t.grown *= f; t.size *= f; t.r *= f; t.half *= f; t.hang *= f; t.mass *= f * f; t.load = Math.min(1.8, t.load * f);
    if (t.kind === 'bush') t.fruit = Math.min(12, t.fruit + 5);
    t.squash = -0.45; t.squashV = 9; t.pos.y += t.half * 0.2;
    return true;
  }
  spawn(kind, x, z) { const t = new Thing(kind, x, z, this.terrain); t.squash = -0.6; t.squashV = 8; this.list.push(t); return t; }
  villagers() { return this.list.filter((t) => t.kind === 'villager'); }

  setMind(t, mind, time, p) {
    t.mind = mind; t.timer = time;
    if (p) t.goal.copy(p);
  }
  flee(t, p) {
    const g = Math.atan2(t.pos.z - p.z, t.pos.x - p.x) + rnd(0.6, -0.6), r = rnd(13, 8);
    t.goal.set(t.pos.x + Math.cos(g) * r, 0, t.pos.z + Math.sin(g) * r);
    if (t.mind !== 'flee') t.squashV = 6;
    t.mind = 'flee'; t.timer = rnd(4, 2);
  }
  knock(t, v) {
    t.state = 'air'; t.airTime = 0; t.calm = 0; t.thrown = true; t.gentle = false;
    t.vel.add(v); t.pos.y += 0.05;
    t.spin.set(v.z, rnd(2, -2), -v.x).multiplyScalar(0.5);
    if (t.kind === 'villager') this.sound.yelp(t.pitch, 1);
    if (t.kind === 'cow') this.sound.moo();
  }

  /** Anda até t.goal contornando água e paredões. Devolve true quando chega. */
  steer(t, dt, speed, reach = 0.7) {
    const T = this.terrain;
    a.set(t.goal.x - t.pos.x, 0, t.goal.z - t.pos.z);
    speed *= (t.fresh > this.time ? 1.35 : 1) * (t.cold > this.time ? 0.45 : 1);
    const d = a.length();
    if (d < reach) { t.speed = 0; return true; }
    if (t.detour > 0) t.detour -= dt;
    const want = t.detour > 0 ? t.detourYaw : Math.atan2(a.x, a.z);
    const dy = ((want - t.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI;
    t.yaw += dy * Math.min(1, dt * (speed > 3 ? 14 : 7));
    const nx = t.pos.x + Math.sin(t.yaw) * 0.9, nz = t.pos.z + Math.cos(t.yaw) * 0.9;
    const rise = (T.height(nx, nz) - T.height(t.pos.x, t.pos.z)) / 0.9;
    if (T.depth(nx, nz) > 0.28 || rise > 1.9 || Math.abs(nx) > HALF - 4 || Math.abs(nz) > HALF - 4) {
      if (!(t.detour > 0)) t.side = Math.random() < 0.5 ? 1 : -1;
      t.detourYaw = t.yaw + (t.side || 1) * rnd(1.9, 1.1); t.detour = rnd(1.3, 0.6); speed = 0;
    } else speed *= Math.max(0.35, 1 - Math.max(0, rise) * 0.55);
    t.pos.x += Math.sin(t.yaw) * speed * dt; t.pos.z += Math.cos(t.yaw) * speed * dt;
    t.speed = speed; t.step += speed * dt * 4.4;
    return false;
  }
  face(t, p, dt) {
    const dy = ((Math.atan2(p.x - t.pos.x, p.z - t.pos.z) - t.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI;
    t.yaw += dy * Math.min(1, dt * 8);
  }
  graze(t, dt) {
    t.timer -= dt; t.speed = 0;
    if (t.mind === 'walk' || t.mind === 'flee') {
      if (this.steer(t, dt, t.mind === 'flee' ? 3.8 : 1.2) || t.timer < 0) { t.mind = 'rest'; t.timer = rnd(5, 1); t.speed = 0; }
    } else if (t.timer < 0) {
      const g = rnd(6.283), r = rnd(9, 1);
      t.goal.set(this.fire.x + 3 + Math.cos(g) * r, 0, this.fire.z + 13 + Math.sin(g) * r); t.mind = 'walk'; t.timer = 12;
    }
  }


  // ---------- física ----------
  update(dt, grip) {
    this.time += dt;
    const T = this.terrain;
    this.gripVel = (this.gripVel || new THREE.Vector3()).copy(grip).sub(this.lastGrip || grip).divideScalar(dt);
    this.lastGrip = (this.lastGrip || new THREE.Vector3()).copy(grip);
    const sub = Math.max(1, Math.ceil(dt * 120)), h = dt / sub;
    for (const t of this.list) {
      if (t.state === 'taken') continue;
      if (t.hitCd > 0) t.hitCd -= dt;
      if (t.burn > 0) this.burning1(t, dt);
      if (t.torch > 0) this.torching(t, dt);
      if (t.state === 'held') for (let i = 0; i < sub; i++) this.hangFrom(t, grip, h);
      else if (t.state === 'air') for (let i = 0; i < sub && t.state === 'air'; i++) this.fly(t, h);
      else if (t.state === 'water') this.swim(t, dt);
      else this.rest(t, dt);
      if (t.state === 'air' && t.thrown && t.vel.lengthSq() > 200 && (t.trail -= dt) < 0) {
        t.trail = 0.018; this.fx.emit(t.pos.x, t.pos.y, t.pos.z, 0, 0, 0, t.r * 1.6, 0.35, WHITE, ICON.soft, 0, 1, -t.r * 2, 0.32);
      }
      // mola de esmagar e esticar
      t.squashV += (-t.squash * 420 - t.squashV * 17) * Math.min(dt, 1 / 50);
      t.squash = Math.max(-0.6, Math.min(0.6, t.squash + t.squashV * Math.min(dt, 1 / 50)));
    }
    this.collide();
    for (let i = 0; i < this.list.length; i++) {        // aldeões não andam uns dentro dos outros
      const t = this.list[i]; if (t.state !== 'idle' || (t.kind !== 'villager' && t.kind !== 'cow')) continue;
      for (const o of this.list) {
        if (o === t || o.state !== 'idle') continue;
        const dx = t.pos.x - o.pos.x, dz = t.pos.z - o.pos.z, m = t.r + o.r, d2 = dx * dx + dz * dz;
        if (d2 < m * m && d2 > 1e-5) { const d = Math.sqrt(d2), p = (m - d) * Math.min(1, dt * 9) / d; t.pos.x += dx * p; t.pos.z += dz * p; }
      }
    }
    if (this.list.some((t) => t.dead)) this.list = this.list.filter((t) => !t.dead);
  }

  hangFrom(t, grip, dt) {
    t.hang0 += (t.hang * this.hangScale - t.hang0) * Math.min(1, dt * 26);
    a.copy(t.pos);
    t.vel.y -= GRAV * 1.6 * dt; t.vel.lerp(this.gripVel, 1 - Math.exp(-5.5 * dt));
    t.pos.addScaledVector(t.vel, dt);
    b.copy(t.pos).sub(grip);
    if (b.lengthSq() < 1e-6) b.set(0, -1, 0);
    b.normalize();
    if (b.y > -0.2) { b.y = -0.2; b.normalize(); }   // balança até quase deitar, mas não dá a volta
    t.pos.copy(grip).addScaledVector(b, t.hang0);
    const floor = this.terrain.height(t.pos.x, t.pos.z) + t.r * 0.6;
    if (t.pos.y < floor) t.pos.y = floor;
    t.vel.copy(t.pos).sub(a).divideScalar(dt);
    q.setFromUnitVectors(UP, b.negate());
    q2.setFromAxisAngle(UP, t.yaw);
    t.quat.slerp(q.multiply(q2), Math.min(1, dt * 22));
  }

  fly(t, dt) {
    const T = this.terrain;
    if (this.fireLit && t.burn <= 0 && FLAMMABLE[t.kind] && Math.hypot(t.pos.x - this.fire.x, t.pos.z - this.fire.z) < 1.1 + t.r * 0.5 && t.pos.y - t.r < this.fire.y + 1.6) this.ignite(t);
    t.airTime += dt;
    t.vel.y -= GRAV * dt;
    t.pos.addScaledVector(t.vel, dt);
    const w = t.spin.length();
    if (w > 1e-4) t.quat.premultiply(q.setFromAxisAngle(a.copy(t.spin).divideScalar(w), w * dt)).normalize();
    for (const k of ['x', 'z']) if (Math.abs(t.pos[k]) > HALF - 3) { t.pos[k] = Math.sign(t.pos[k]) * (HALF - 3); t.vel[k] *= -0.3; }

    const g = T.height(t.pos.x, t.pos.z), d = T.depth(t.pos.x, t.pos.z);
    if (d > 0.45 && t.pos.y - t.r < g + d) {
      const s = -t.vel.y;
      if (!t.splashed) {
        t.splashed = true;
        if (s > 3) { this.fx.splash(t.pos.x, g + d, t.pos.z, Math.min(24, s * (0.5 + t.r * 0.5))); this.sound.splash(s * (0.6 + t.r)); this.fx.shake(Math.min(0.3, t.mass * s / 900)); }
      }
      if (t.floats) { t.state = 'water'; t.vel.multiplyScalar(0.35); t.stun = 0; return; }
      t.vel.multiplyScalar(Math.exp(-3.5 * dt));
    } else t.splashed = false;

    if (t.pos.y - t.r >= g) { t.calm = 0; return; }
    t.pos.y = g + t.r;
    T.normal(t.pos.x, t.pos.z, n);
    const vn = t.vel.dot(n);
    if (vn < 0) {
      const hit = -vn;
      t.vel.addScaledVector(n, hit * (1 + (hit > 2.5 ? t.bounce : 0)));
      b.copy(n).multiplyScalar(t.vel.dot(n));
      a.copy(t.vel).sub(b).multiplyScalar(hit > 2.5 ? 0.72 : Math.exp(-(t.kind === 'rock' ? 2.2 : 5) * dt));
      t.vel.copy(a).add(b);
      t.spin.lerp(b.crossVectors(n, a).divideScalar(t.r), 0.45);
      if (hit > 4.5) this.land(t, hit);
    }
    if (t.vel.lengthSq() < 3.2) { if ((t.calm += dt) > 0.12) this.settle(t); } else t.calm = Math.max(0, t.calm - dt);
  }

  land(t, hit) {
    const force = hit * (0.8 + t.mass * 0.62), T = this.terrain, p = t.pos;
    t.squash = -Math.min(0.5, hit * 0.022); t.squashV = 0;
    this.sound.impact(force);
    this.fx.puff(p.x, p.y - t.r, p.z, Math.min(26, 5 + force * 0.16), 2 + Math.min(9, force * 0.05), 0.5 + Math.min(1.2, force * 0.006), DUST);
    if (force > 26) this.fx.burst(p.x, p.y - t.r, p.z, Math.min(22, force * 0.13), Math.min(13, 4 + force * 0.045), 0.16 + Math.min(0.22, force * 0.001), DIRT);
    if (force > 52) T.crater(p.x, p.z, t.r * 1.1 + Math.min(2, force * 0.009), Math.min(1.5, force * 0.0062));
    if (t.kind === 'villager' && hit > 8) { t.stun = Math.min(2.6, 0.9 + hit * 0.05); this.sound.yelp(t.pitch * 0.8, 0.2); }
    this.onImpact(p, force);
    if (force > 22) this.witness('impact', p, 4 + Math.min(9, force * 0.06), t);
  }

  settle(t) {
    t.state = 'idle'; t.vel.set(0, 0, 0); t.spin.set(0, 0, 0);
    a.set(0, 0, 1).applyQuaternion(t.quat); t.yaw = Math.atan2(a.x, a.z);
    t.timer = rnd(3, 1); t.mind = 'rest';
    if (t.kind === 'villager') {
      if (t.gentle) {
        this.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.heart, RED, 1.1); this.sound.happy(t.pitch);
        t.squashV = 9; this.setMind(t, 'pray', 3, this.hand); this.witness('gentle', t.pos, 7, t);
      } else if (t.stun <= 0) t.stun = 0.5;
    }
    this.onSettle(t);
    t.thrown = false;
  }

  swim(t, dt) {
    const T = this.terrain, d = T.depth(t.pos.x, t.pos.z), g = T.height(t.pos.x, t.pos.z);
    T.flow(t.pos.x, t.pos.z, a);
    const alive = t.kind === 'villager' || t.kind === 'cow';
    b.set(this.fire.x - t.pos.x, 0, this.fire.z - t.pos.z).normalize();
    if (alive && !(t.shoreT > this.time)) {        // procura a margem mais próxima
      t.shoreT = this.time + 0.7; t.shore = t.shore || new THREE.Vector3(); t.shore.copy(b);
      search: for (let r = 1.5; r < 16; r += 1.5) for (let i = 0; i < 12; i++) {
        const g2 = i / 12 * 6.283, x = t.pos.x + Math.cos(g2) * r, z = t.pos.z + Math.sin(g2) * r;
        if (Math.abs(x) < HALF - 4 && Math.abs(z) < HALF - 4 && T.depth(x, z) < 0.15) { t.shore.set(Math.cos(g2), 0, Math.sin(g2)); break search; }
      }
    }
    if (alive) b.copy(t.shore);
    const s = alive ? 2.4 : 0.7;
    t.vel.x += (b.x * s + a.x * 0.8 - t.vel.x) * Math.min(1, dt * 2.5);
    t.vel.z += (b.z * s + a.z * 0.8 - t.vel.z) * Math.min(1, dt * 2.5);
    const float = g + d - t.r * 0.15 + Math.sin(this.time * 3 + t.seed * 9) * 0.07;
    t.vel.y += ((float - t.pos.y) * 42 - t.vel.y * 6) * Math.min(dt, 0.03);
    t.pos.addScaledVector(t.vel, dt);
    for (const k of ['x', 'z']) t.pos[k] = Math.max(-HALF + 3, Math.min(HALF - 3, t.pos[k]));
    t.yaw = Math.atan2(t.vel.x, t.vel.z); t.step += dt * 11;
    q.setFromAxisAngle(UP, t.yaw); if (t.kind === 'tree') q.multiply(q2.setFromAxisAngle(a.set(1, 0, 0), 1.45));
    t.quat.slerp(q, Math.min(1, dt * 5));
    if (Math.random() < dt * 5) this.fx.emit(t.pos.x, g + d, t.pos.z, rnd(1, -1), 1.6, rnd(1, -1), 0.2, 0.5, WHITE, ICON.drop, 9);
    if (d < 0.35) { t.state = 'idle'; t.vel.set(0, 0, 0); t.mind = 'walk'; t.timer = 8; t.goal.copy(this.fire); t.splashed = false; t.lift = t.pos.y - g; }
  }

  rest(t, dt) {
    const T = this.terrain, g = T.height(t.pos.x, t.pos.z), d = T.depth(t.pos.x, t.pos.z);
    if (d > (t.kind === 'villager' ? 0.75 : 1) && (t.kind === 'villager' || t.kind === 'cow')) {
      t.state = 'water'; t.stun = 0; this.fx.icon(t.pos.x, t.pos.y + 1.3, t.pos.z, ICON.bang, GOLD); this.sound.yelp(t.pitch || 0.5, 0.5); return;
    }
    if (t.stun > 0) {
      t.stun -= dt;
      if (t.kind === 'villager' && Math.random() < dt * 5) { const f = this.time * 5; this.fx.emit(t.pos.x + Math.cos(f) * 0.5, t.pos.y + 0.7, t.pos.z + Math.sin(f) * 0.5, 0, 0.5, 0, 0.5, 0.5, GOLD, ICON.star); }
      if (t.stun <= 0 && t.kind === 'villager') { t.squashV = 8; this.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.bang, GOLD); this.flee(t, this.hand); }
    } else {
      if (t.kind === 'villager') this.brain(t, dt); else if (t.kind === 'cow') this.graze(t, dt);
      if (t.kind !== 'rock') {
        q.setFromAxisAngle(UP, t.yaw);
        if (t.kind === 'hut') q.premultiply(q2.setFromUnitVectors(UP, T.normal(t.pos.x, t.pos.z, n).lerp(UP, 0.55).normalize()));
        t.quat.slerp(q, 1 - Math.exp(-dt * (t.kind === 'villager' ? 12 : 7)));
      }
    }
    const up = t.kind === 'rock' ? 0 : Math.max(0, a.copy(UP).applyQuaternion(t.quat).y);
    const y = T.height(t.pos.x, t.pos.z) + t.r * 0.8 + (t.half - t.r * 0.8) * up;
    const dy = y - t.pos.y;
    if (dy < -0.9 && t.kind !== 'rock') { t.state = 'air'; t.airTime = 0; t.calm = 0; t.thrown = false; t.gentle = false; return; }  // o chão sumiu
    t.pos.y += dy * (dy > 0 ? Math.min(1, dt * 40) : Math.min(1, dt * 18));
    void g;
  }

  collide() {
    for (const t of this.list) {
      if (t.state !== 'air' || t.vel.lengthSq() < 10) continue;
      for (const o of this.list) {
        if (o === t || o.state === 'held' || o.state === 'taken') continue;
        const m = t.r + o.r + 0.12; n.copy(o.pos).sub(t.pos);
        n.y *= o.kind === 'tree' || o.kind === 'hut' ? 0.55 : 1;      // coisas altas têm alvo alto
        const d2 = n.lengthSq(); if (d2 > m * m || d2 < 1e-6) continue;
        n.normalize();
        const rel = a.copy(t.vel).sub(o.vel).dot(n); if (rel <= 1) continue;
        const j = 1.35 * rel / (1 / t.mass + 1 / o.mass);
        t.vel.addScaledVector(n, -j / t.mass);
        const dv = j / o.mass;
        o.squashV -= Math.min(12, dv * 1.6 + 2);
        this.sound.impact(Math.min(t.mass, o.mass) * rel * 1.4 + 8);
        this.fx.puff(o.pos.x, o.pos.y, o.pos.z, 6, 3, 0.5, DUST, 0.5);
        if (o.kind === 'tree') for (let i = 0; i < 8; i++) this.fx.clod(o.pos.x, o.pos.y + 1, o.pos.z, rnd(5, -5), rnd(6, 1), rnd(5, -5), 0.13, o.color);
        if (rel > 9) this.onImpact(t.pos, rel * Math.min(t.mass, o.mass));
        o.by = t.by;
        if (dv > o.knock) { b.copy(n).multiplyScalar(dv); b.y = Math.abs(b.y) * 0.5 + Math.min(9, dv * 0.5); this.knock(o, b); }
      }
    }
  }

  // ---------- desenho ----------
  draw(B, hover, dt) {
    for (const t of this.list) {
      if (t.state === 'taken') continue;
      t.glow += ((t === hover ? 1 : 0) - t.glow) * Math.min(1, dt * 18);
      const s = t.size * (1 + t.glow * 0.1), k = t.squash;
      mat.compose(t.pos, t.quat, sc.set(s * (1 - k * 0.55), s * (1 + k), s * (1 - k * 0.55)));
      B.dim = 1 - t.char * 0.72;
      this[t.kind](B, mat, t);
    }
    B.dim = 1;
    // fogueira
    const f = this.fire, y = this.terrain.height(f.x, f.z), wet = !this.fireLit;
    f.y = y;
    for (let i = 0; i < 5; i++) { const g = i / 5 * 3.14; B.add('cyl', null, f.x, y + 0.16, f.z, 0.1, 1.3, 0.1, WOOD, Math.PI / 2, 0, g); }
    for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283; B.add('rock', null, f.x + Math.cos(g) * 0.95, y + 0.1, f.z + Math.sin(g) * 0.95, 0.22, 0.2, 0.22, STONE[i % 3], i, i, 0); }
    if (Math.random() < dt * 50) {
      if (wet) { if (Math.random() < 0.3) this.fx.emit(f.x, y + 0.5, f.z, 0, 1.6, 0, 0.7, 1.6, DUST, ICON.soft, 0, 0.4, 0.8, 0.5); }
      else this.fx.emit(f.x + rnd(0.5, -0.5), y + 0.3, f.z + rnd(0.5, -0.5), 0, rnd(2.6, 1.4), 0, rnd(1, 0.6), rnd(0.7, 0.35), Math.random() < 0.5 ? GOLD : FLAME, ICON.flame, 0, 0.5, -1, 0.85);
    }
    this.burning = !wet;
  }

  villager(B, m, t) {
    const held = t.state === 'held', air = t.state === 'air', water = t.state === 'water', flee = t.mind === 'flee' && t.state === 'idle' && t.stun <= 0;
    const pray = t.mind === 'pray' && t.state === 'idle' && t.stun <= 0;
    const panic = held || (air && !t.gentle) || flee || water || t.burn > 0;
    const job = t.state === 'idle' && t.stun <= 0 ? t.mind : '', cheer = job === 'cheer' || job === 'line' || job === 'adore', hide = job === 'hide', work = job === 'work' || job === 'build';
    const w = this.time * 17 + t.seed * 20;
    let armA = 0.25, armB = 0.25, legA = 0, legB = 0, y = 0, lean = 0;
    if (t.speed > 0 && t.state === 'idle') { const s = Math.sin(t.step); legA = s * 0.8; legB = -s * 0.8; armA = 0.3 - s * 0.5; armB = 0.3 + s * 0.5; y = Math.abs(Math.cos(t.step)) * 0.09; lean = flee ? 0.25 : 0.06; }
    if (panic) { armA = 2.7 + Math.sin(w) * 0.5; armB = 2.7 + Math.cos(w * 1.13) * 0.5; if (t.state !== 'idle') { legA = Math.sin(w * 0.8) * 0.9; legB = -legA; } }
    if (pray) { const s = Math.sin(this.time * 3.2 + t.seed) * 0.5 + 0.5; y = -0.3; lean = 0.15 + s * 0.75; armA = armB = 2.3 - s * 0.9; legA = legB = -1.5; }
    if (cheer) { const s = Math.abs(Math.sin(this.time * 7 + t.seed * 9)); y = s * 0.28; armA = armB = 2.75 + Math.sin(w * 0.6) * 0.25; }
    if (work) { armA = armB = 1.3 + Math.sin(this.time * 11 + t.seed * 9) * 0.7; lean = 0.3; }
    if (job === 'chat') { armA = 0.9 + Math.sin(this.time * 6 + t.seed * 9) * 0.7; lean = 0.08; }
    if (hide) { y = -0.28 + Math.sin(this.time * 40 + t.seed * 9) * 0.012; lean = 0.5; armA = armB = 2.3; legA = legB = -1.4; }
    if (t.carry > 0 && !panic) armA = armB = 1.55;
    if (t.stun > 0) { armA = armB = 1.5; legA = 0.3; legB = -0.2; }
    const cy = Math.cos(lean), sy = Math.sin(lean);
    // peças da cintura para cima giram com a inclinação do tronco
    const up = (k, x, yy, z, sx, syy, sz, c, rx = 0, rz = 0) => { const v = yy + 0.2; B.add(k, m, x, y - 0.2 + v * cy - z * sy, v * sy + z * cy, sx, syy, sz, c, rx + lean, 0, rz); };
    for (const [x, r] of [[-0.14, legA], [0.14, legB]]) B.add('capsule', m, x, y - 0.5 + (pray || hide ? 0.18 : 0), -Math.sin(r) * 0.16, 0.085, 0.12, 0.085, t.skin, r);
    up('robe', 0, -0.05, 0, 0.33, 0.72, 0.28, t.color);
    up('cyl', 0, -0.1, 0, 0.275, 0.07, 0.24, WOOD);
    const tilt = -t.look * 0.45 * (t.state === 'idle' ? 1 : 0) + (held ? -0.3 : 0), hy = 0.53;
    up('sphere', 0, hy, 0.02, 0.27, 0.27, 0.26, t.skin, tilt);
    if (t.fan) accessory(up, t.fan, hy, this.time + t.seed * 9);
    if (t.prophet) prophet(up, hy, this.time);
    if (t.carry > 0) for (let i = 0; i < 3; i++) up('sphere', (i - 1) * 0.13, 0.12 + (i % 2) * 0.1, 0.42, 0.11, 0.11, 0.11, BERRY);
    if (t.hat && !t.fan) { up('cone', 0, hy + 0.27, -0.03 + tilt * 0.12, 0.34, 0.3, 0.34, HORN, tilt); } else up('sphere', 0, hy + 0.09, -0.05, 0.285, 0.23, 0.265, t.hair, tilt);
    const eye = panic ? 0.062 : 0.04, ey = hy - 0.01 - tilt * 0.2;
    if (t.stun <= 0) for (const x of [-0.1, 0.1]) { if (panic) up('sphere', x, ey, 0.235, 0.088, 0.1, 0.05, WHITE); up('sphere', x, ey, 0.262, eye, eye * 1.25, 0.035, DARK); }
    if (panic) up('sphere', 0, hy - 0.14, 0.245, 0.07, 0.085, 0.04, DARK);
    for (const [x, r] of [[-1, armA], [1, armB]]) {
      const L = 0.2;
      up('capsule', x * (0.27 + (panic ? 0.1 : 0.03)), 0.19 - Math.cos(r) * L, Math.sin(r) * L * (pray ? 1.5 : 0.7), 0.07, 0.13, 0.07, t.color, -r, x * (panic ? -0.35 : 0.18) * (Math.cos(r) < 0 ? 1 : -1) * -1);
      up('sphere', x * (0.27 + (panic ? 0.2 : 0.05)), 0.19 - Math.cos(r) * L * 2.1, Math.sin(r) * L * 1.6, 0.08, 0.08, 0.08, t.skin);
    }
  }
  cow(B, m, t) {
    const s = Math.sin(t.step) * (t.speed > 0 ? 0.6 : 0), f = t.state !== 'idle' ? Math.sin(this.time * 16 + t.seed * 9) * 0.8 : 0;
    B.add('capsule', m, 0, 0.1, 0, 0.5, 0.36, 0.5, COWW, Math.PI / 2);
    B.add('sphere', m, 0.3, 0.28, -0.25, 0.27, 0.26, 0.36, DARK); B.add('sphere', m, -0.33, 0.12, 0.3, 0.22, 0.3, 0.3, DARK);
    for (const [x, z, k] of [[-0.28, 0.45, 1], [0.28, 0.45, -1], [-0.28, -0.5, -1], [0.28, -0.5, 1]]) B.add('cyl', m, x, -0.58, z - Math.sin(s * k + f * k) * 0.2, 0.11, 0.56, 0.11, COWW, s * k + f * k);
    const hx = 0.35 + t.look * 0.12;
    B.add('sphere', m, 0, hx, 0.92, 0.28, 0.28, 0.34, COWW); B.add('sphere', m, 0, hx - 0.09, 1.2, 0.19, 0.15, 0.13, PINK);
    for (const x of [-1, 1]) { B.add('cone', m, x * 0.22, hx + 0.32, 0.86, 0.07, 0.22, 0.07, HORN, 0, 0, -x * 0.5); B.add('sphere', m, x * 0.17, hx + 0.08, 1.16, 0.05, 0.065, 0.04, DARK); B.add('sphere', m, x * 0.34, hx + 0.1, 0.84, 0.15, 0.06, 0.09, COWW); }
    B.add('sphere', m, 0, -0.33, -0.25, 0.2, 0.15, 0.2, PINK); B.add('capsule', m, 0, 0.15, -0.95, 0.04, 0.2, 0.04, DARK, -0.5 + f * 0.5);
  }
  tree(B, m, t) {
    const w = Math.sin(this.time * 1.3 + t.seed * 20) * 0.04;
    B.add('cyl', m, 0, -0.95, 0, 0.17, 1.2, 0.17, WOOD);
    if (t.pine) { B.add('cone', m, w, 0.05, 0, 1.05, 1.5, 1.05, t.color); B.add('cone', m, w * 2, 0.8, 0, 0.8, 1.35, 0.8, t.color); B.add('cone', m, w * 3, 1.5, 0, 0.5, 1.1, 0.5, t.color); }
    else { B.add('sphere', m, w, 0.3, 0, 0.95, 0.85, 0.95, t.color); B.add('sphere', m, 0.45 + w * 2, 0.8, 0.2, 0.62, 0.58, 0.62, t.color); B.add('sphere', m, -0.35 + w * 2, 0.95, -0.2, 0.68, 0.62, 0.68, t.color); }
  }
  bush(B, m, t) {
    const w = Math.sin(this.time * 1.7 + t.seed * 20) * 0.03;
    B.add('sphere', m, w, 0, 0, 0.62, 0.5, 0.58, t.color); B.add('sphere', m, 0.35, -0.1, 0.2, 0.42, 0.36, 0.42, t.color); B.add('sphere', m, -0.34, -0.12, -0.12, 0.44, 0.38, 0.42, t.color);
    for (let i = 0, k = Math.min(9, Math.floor(t.fruit) * 2); i < k; i++) { const g = i * 2.4 + t.seed * 6, h = 0.12 + (i * 7 % 5) * 0.07, q = Math.sqrt(Math.max(0.05, 1 - h * h * 3)); B.add('sphere', m, Math.cos(g) * 0.6 * q, h, Math.sin(g) * 0.56 * q, 0.1, 0.1, 0.1, BERRY); }
  }
  rock(B, m, t) { B.add('rock', m, 0, 0, 0, 1, 0.82, 0.95, t.color, t.seed * 6, t.seed * 9); B.add('rock', m, 0.4, -0.2, 0.25, 0.55, 0.5, 0.55, t.color, 1, t.seed * 5); }
  hut(B, m, t) {
    B.add('cyl', m, 0, -0.55, 0, 1.35, 1.7, 1.35, WALL); B.add('cyl', m, 0, -1.3, 0, 1.42, 0.3, 1.42, STONE[0]);
    B.add('cone', m, 0, 1.0, 0, 1.95, 1.7, 1.95, t.color);
    B.add('box', m, 0, -0.75, 1.3, 0.7, 1.15, 0.16, DARK); B.add('box', m, 0, -0.12, 1.34, 0.92, 0.13, 0.2, WOOD);
    for (const x of [-1, 1]) B.add('box', m, x * 0.4, -0.72, 1.33, 0.12, 1.2, 0.2, WOOD);
  }
}
const FLAME = C(0xff7a2a), BERRY = C(0xd8263f);
