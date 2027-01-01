// Pedidos do povo: um de cada vez, sempre com um gesto que o jogador ainda usou pouco.
import * as THREE from 'three';
import { ICON } from './fx.js';
import { GOLD } from './things.js';

const key = (k) => `<kbd>${k}</kbd>`, pick = (l) => l[(Math.random() * l.length) | 0];
const TIPOS = {
  rain: (G) => { const b = pick(G.bushes(22).filter((b) => b.fruit < 2.5)); return b && { fala: 'Minhas frutas estão com sede!', how: `Garoa no arbusto: ${key(3)} e segure o <b>botão esquerdo</b>.`, tag: 'Chuva aqui', at: b, ok: () => b.soak > G.W.time }; },
  spark: (G) => { const b = pick(G.W.list.filter((t) => t.kind === "tree" && t.state === "idle" && !t.torch && Math.hypot(t.pos.x - G.W.fire.x, t.pos.z - G.W.fire.z) < 22)); return b && { fala: "Que frio! Acende um fogo?", how: `Faísca na árvore: ${key(2)} e <b>botão esquerdo</b>.`, tag: "Acenda", at: b, ok: () => b.torch > 0 }; },
  grow: (G) => { const c = pick(G.W.list.filter((t) => t.kind === 'cow' && t.state === 'idle' && t.grown < 2)); return c && { fala: 'Queria uma vaca maior!', how: `Aumente a vaca: ${key(5)} e <b>botão esquerdo</b>.`, tag: 'Aumente', at: c, n: c.grown, ok() { return c.grown > this.n + 0.1; } }; },
  person: (G, who) => ({ fala: 'Me joga bem alto!', how: `Segure quem pediu com o <b>botão esquerdo</b> (modo ${key(1)}) e solte em movimento.`, tag: 'Me joga!', at: who, self: true, ok: () => who.state === 'air' && who.thrown && who.by === 'deus' }),
  rock: (G) => { const r = pick(G.W.list.filter((t) => t.kind === 'rock' && t.state === 'idle' && Math.hypot(t.pos.x - G.W.fire.x, t.pos.z - G.W.fire.z) < 26)); return r && { fala: 'Essa pedra me olha feio!', how: `Jogue a pedra para longe (modo ${key(1)}).`, tag: 'Tire daqui', at: r, x: r.pos.x, z: r.pos.z, ok() { return r.state === 'idle' && Math.hypot(r.pos.x - this.x, r.pos.z - this.z) > 5; } }; },
  hill: (G) => { const s = G.findSite(); if (!s) return null; const h = G.T.height(s.x, s.z); return { fala: 'Queria um morro para ver o mar!', how: `Modo ${key(1)}: segure o <b>botão esquerdo</b> no chão vazio, em cima da seta.`, tag: 'Levante a terra', at: { pos: new THREE.Vector3(s.x, h, s.z), half: 0.5 }, ok: () => G.T.height(s.x, s.z) > h + 1 }; },
  food: (G) => { const b = pick(G.bushes(25).filter((b) => b.fruit >= 2)); return b && { fala: 'Estou com preguiça de colher!', how: `Traga um arbusto com frutas até a fogueira (modo ${key(1)}).`, tag: 'Leve para a fogueira', at: b, n: G.entregas, ok() { return G.entregas > this.n; } }; },
  wind: (G, who) => ({ fala: 'Que calor! Dá uma assoprada?', how: `Brisa em quem pediu: ${key(4)} e segure o <b>botão esquerdo</b>.`, tag: "Brisa aqui", at: who, self: true, ok: () => G.powers.breezing && Math.hypot(who.pos.x - G.aim.x, who.pos.z - G.aim.z) < 5 }),
};

export class Asks {
  constructor(G) { this.G = G; this.cd = 9; this.used = {}; this.id = 0; this.done = 0; this.failed = 0; }
  clear() { this.G.ask = null; this.cd = 10; }
  update(dt) {
    const { G } = this, { W } = G, a = G.ask;
    if (G.night || G.dusk || G.hold) { if (a) this.clear(); return; }
    if (!a) { if ((this.cd -= dt) < 0) this.spawn(); return; }
    a.left -= dt; a.say -= dt;
    if (a.ok()) {
      this.done++; G.faith.feel(9, 0); G.faith.gain(14); G.sound.good(); this.clear();
      G.ui.toast('Pedido atendido: mais gratidão e mais fé.'); if (!a.who.dead) G.say(a.who, pick(['Ele me ouviu!', 'Funcionou! Contem pra todo mundo!', 'Obrigado, seja lá quem for!']), 3);
      const p = a.at.pos; for (let i = 0; i < 24; i++) { const g = Math.random() * 6.283; G.fx.emit(p.x, p.y + 0.5, p.z, Math.cos(g) * 4, 3 + Math.random() * 4, Math.sin(g) * 4, 0.3, 0.9, GOLD, ICON.star, 8, 1); }
      return;
    }
    if (a.who.dead || a.at.dead || a.at.state === 'taken') return this.clear();
    if (a.left < 0) { this.failed++; G.faith.feel(-5, 0); G.ui.toast('Ninguém atendeu o pedido: menos gratidão.'); G.say(a.who, pick(['Ele não liga pra mim.', 'Será que ele existe?']), 3); return this.clear(); }
    if (a.who.state === 'idle' && a.who.stun <= 0) {
      if (a.who.mind !== 'flee') { a.who.mind = 'line'; a.who.timer = 1; a.who.goal.copy(a.self ? W.fire : a.at.pos); a.who.carry = 0; }
      if (a.say < 0) { a.say = 7; G.say(a.who, a.fala, 4.5); }
    }
  }
  spawn() {
    const { G } = this, { W } = G, l = W.villagers().filter((t) => t.state === 'idle' && t.stun <= 0 && !t.carry && Math.hypot(t.pos.x - W.fire.x, t.pos.z - W.fire.z) < 20);
    this.cd = 3; if (!l.length) return;
    for (const k of Object.keys(TIPOS).sort((a, b) => (this.used[a] || 0) - (this.used[b] || 0) || Math.random() - 0.5)) {
      let who = pick(l); const a = TIPOS[k](G, who); if (!a) continue;
      if (!a.self) for (const t of l) if (t.pos.distanceTo(a.at.pos) < who.pos.distanceTo(a.at.pos)) who = t;
      this.used[k] = (this.used[k] || 0) + 1; G.ask = Object.assign(a, { who, id: ++this.id, left: 32, say: 0 }); return;
    }
  }
}
