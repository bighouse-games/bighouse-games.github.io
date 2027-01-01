// A cabeça dos aldeões: colher, rezar, fofocar, construir, fugir do escuro.
import { DOGMA } from './faith.js';
import { ICON } from './fx.js';
import { GOLD, RED } from './things.js';

const rnd = (x = 1, y = 0) => y + Math.random() * (x - y);
const pick = (l) => l[(Math.random() * l.length) | 0];
const far = (a, x, z) => Math.hypot(a.pos.x - x, a.pos.z - z);
const REACH = { gather: 1.4, haul: 2.4, pray: 2.6, chat: 1.5, build: 2.4, home: 3.2, wander: 0.8, line: 1 };
const SMALL = ['Bonito dia, né?', 'Meu joelho diz que vem milagre.', 'Viu minha cabra?', 'Já rezou hoje?', 'Essa frutinha está azeda.', 'Dormi mal. Sonhei contigo.'];

function go(t, then, x, z, time = 20) { t.mind = 'go'; t.then = then; t.goal.set(x, 0, z); t.timer = time; t.detour = 0; }

function decide(W, t, G) {
  const f = W.fire;
  t.target = null;
  if (t.carry) return go(t, 'haul', f.x + 1.6, f.z + 1.2);
  if (G.night || G.dusk) {
    if (G.rival && t.zeal && far(t, G.rival.pos.x, G.rival.pos.z) < 34) { t.mind = 'adore'; t.timer = 4; return; }
    const g = t.seed * 6.283 * 7, r = 2 + t.seed * 2.6;
    return go(t, 'home', f.x + Math.cos(g) * r, f.z + Math.sin(g) * r, 14);
  }
  if (t.prophet) t.rumor = { act: t.prophet, level: 2, told: 0 };
  const F = G.faith, pop = G.pop, opts = [];
  let bush = null, best = 30;
  for (const o of W.list) if (o.kind === 'bush' && o.state === 'idle' && o.fruit >= 1 && o.burn <= 0 && o !== t.avoid) { const d = far(t, o.pos.x, o.pos.z) + Math.random() * 7; if (d < best) { best = d; bush = o; } }
  if (bush) opts.push([G.food < pop * 1.25 ? 5 : 1.3, () => { t.target = bush; go(t, 'gather', bush.pos.x, bush.pos.z, 24); }]);
  opts.push([1 + F.order.length * 0.5 + (F.love + F.fear) / 50, () => { const g = rnd(1.1, -1.1) + Math.PI / 2; go(t, 'pray', G.totem.x + Math.cos(g) * 2.4, G.totem.z + Math.sin(g) * 2.4); }]);
  const o = pick(W.list.filter((v) => v.kind === 'villager' && v !== t && v.state === 'idle' && v.stun <= 0 && far(v, t.pos.x, t.pos.z) < 16));
  if (o) opts.push([t.prophet ? 11 : t.rumor ? 4 : 1.6, () => { t.target = o; go(t, 'chat', o.pos.x, o.pos.z, 8); }]);
  if (G.site) opts.push([4, () => go(t, 'build', G.site.x, G.site.z)]);
  if (F.has('person')) opts.push([t.fan === 'person' ? 2.5 : 0.4, () => go(t, 'line', f.x + rnd(7, -7), f.z + rnd(7, -7))]);
  opts.push([1.4, () => { const g = rnd(6.283), r = rnd(10, 2); go(t, 'wander', f.x + Math.cos(g) * r, f.z + Math.sin(g) * r, 12); }]);
  let s = Math.random() * opts.reduce((a, q) => a + q[0], 0);
  for (const [w, run] of opts) if ((s -= w) <= 0) return run();
}

function chat(W, t, o, G) {
  t.mind = o.mind = 'chat'; t.timer = 3.4; o.timer = 3.6; t.goal.copy(o.pos); o.goal.copy(t.pos);
  const r = t.rumor || o.rumor;
  if (r && DOGMA[r.act]) {
    const teller = t.rumor ? t : o, ear = teller === t ? o : t;
    G.say(teller, DOGMA[r.act].boato[Math.min(2, r.level)], 3.2);
    ear.rumor = { act: r.act, level: Math.min(2, r.level + 1), told: 0 };     // quem conta um conto aumenta um ponto
    G.faith.rumor(r.act);
    if (++r.told > 2) teller.rumor = null;
    if (G.faith.has(r.act) && Math.random() < (teller.prophet ? 0.9 : 0.35) && !ear.prophet) ear.fan = r.act;
  } else if (Math.random() < 0.45) G.say(t, G.food < G.pop * 0.5 && Math.random() < 0.6 ? 'Tem pouca comida...' : pick(SMALL), 2.8);
}

function arrive(W, t, G) {
  t.speed = 0;
  switch (t.then) {
    case 'gather': t.mind = 'work'; t.timer = 1.7; break;
    case 'haul': G.addFood(t.carry); t.carry = 0; t.mind = 'rest'; t.timer = rnd(1, 0.3); break;
    case 'pray': t.mind = 'pray'; t.timer = rnd(8, 5); t.goal.copy(G.totem); break;
    case 'chat': {
      const o = t.target;
      if (o && o.state === 'idle' && o.stun <= 0 && far(t, o.pos.x, o.pos.z) < 2.4 && o.mind !== 'flee' && !o.carry) chat(W, t, o, G); else { t.mind = 'rest'; t.timer = 0.3; } break;
    }
    case 'build': t.mind = 'build'; t.timer = 3.5; break;
    case 'line': t.mind = 'line'; t.timer = rnd(8, 5); G.say(t, pick(['Me joga!', 'Agora eu! Agora eu!', 'Joga bem alto!']), 3); break;
    case 'home': t.mind = 'hide'; t.timer = rnd(5, 3); t.goal.copy(G.rival ? G.rival.pos : W.fire); if (G.rival && Math.random() < 0.16) G.say(t, pick(['É ele!', 'Está igualzinho à estátua!', 'Não olha, não olha...', 'Alguém faz alguma coisa!']), 2.6); break;
    default: t.mind = 'rest'; t.timer = rnd(2.5, 0.4);
  }
}

function finish(W, t, G) {
  if (t.mind === 'work') {
    const b = t.target;
    if (b && !b.dead && b.state === 'idle' && b.fruit >= 1 && far(t, b.pos.x, b.pos.z) < 3 + b.r) { const n = Math.min(Math.floor(b.fruit), Math.max(1, Math.round(2 * t.grown * t.grown))); b.fruit -= n; b.squashV -= 4; t.carry = n; }
  } else if (t.mind === 'build' && G.site) { W.fx.puff(G.site.x, W.terrain.height(G.site.x, G.site.z), G.site.z, 4, 2, 0.5, GOLD, 0.4); G.build(0.13 * t.grown); W.sound.impact(12); }
  else if (t.mind === 'pray' && G.faith.order.length && !t.prophet && Math.random() < 0.5) t.fan = pick(G.faith.order);
}

export function live(W, t, dt, G) {
  t.timer -= dt; t.speed = 0;
  const over = Math.hypot(W.hand.x - t.pos.x, W.hand.z - t.pos.z);
  t.look += ((W.seen && over < 13 ? 1 : 0) - t.look) * Math.min(1, dt * 5);
  if (G.rival && !t.zeal && !G.rival.dying && t.mind !== 'flee' && t.mind !== 'stare' && far(t, G.rival.pos.x, G.rival.pos.z) < 3.6 + G.rival.r && Math.random() < dt * 2.2 * (1.3 - t.brave)) { W.flee(t, G.rival.pos); if (Math.random() < 0.3) G.say(t, pick(['Corre!', 'Não fui eu, eu rezei!', 'Pega ele, não eu!']), 2); }
  if (t.mind === 'flee') {
    if (W.steer(t, dt, 5) || t.timer < 0) { t.mind = 'stare'; t.timer = rnd(2, 0.7); t.goal.copy(W.hand); }
  } else if (t.mind === 'go') {
    if (t.then === 'chat' && t.target) t.goal.set(t.target.pos.x, 0, t.target.pos.z);
    if (W.steer(t, dt, (G.night || G.dusk ? 3.3 : 2.1) * (t.carry ? 0.85 : 1), REACH[t.then] + (t.target ? t.target.r * 0.4 : 0))) arrive(W, t, G);
    else if (t.timer < 0) { t.avoid = t.target; t.mind = 'rest'; t.timer = 0.2; }
  } else if (t.mind === 'adore' && G.rival) {
    t.goal.copy(G.rival.pos);                       // amor demais: correm para abraçar o monstro
    W.steer(t, dt, 1.7, 1.2); t.mind = 'adore';
    if (Math.random() < dt * 0.25) { G.say(t, pick(['Ele veio me ver!', 'Um abraço, deus!', 'Eu sabia que era bonito!']), 2.4); W.fx.icon(t.pos.x, t.pos.y + 1.4, t.pos.z, ICON.heart, RED); }
  } else {
    if (t.mind !== 'rest' && t.mind !== 'walk') W.face(t, t.goal, dt);
    if (t.timer < 0 || t.mind === 'walk' || (G.night && t.mind !== 'hide' && t.mind !== 'stare' && t.mind !== 'cheer')) { finish(W, t, G); t.mind = 'rest'; t.timer = rnd(0.8, 0.1); decide(W, t, G); }
  }
}
