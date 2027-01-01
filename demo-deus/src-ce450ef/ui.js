// Tudo que é texto na tela.
import * as THREE from 'three';
import { DOGMA } from './faith.js';
import { POWERS } from './powers.js';

const $ = (id) => document.getElementById(id), v = new THREE.Vector3();
const set = (el, k, x) => { if (el['_' + k] !== x) { el['_' + k] = x; if (k === 'text') el.textContent = x; else el.style[k] = x; } };

export class UI {
  constructor() {
    this.bubbles = []; this.queue = []; this.bannerT = 0; this.last = {}; this.hits = []; this.tick = 0; this.onPower = () => {}; this.onCard = () => {};
    $('cardgo').addEventListener('click', () => this.closeCard());
    for (let i = 0; i < 7; i++) { const e = document.createElement('div'); e.className = 'say'; e.hidden = true; $('bubbles').append(e); this.bubbles.push({ e, t: null, life: 0 }); }
    POWERS.forEach((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.id = p.id;
      b.innerHTML = `<kbd>${i + 1}</kbd><strong>${p.nome}</strong><small>${p.custo ? p.custo + ' fé' : 'grátis'}</small>`;
      b.addEventListener('click', () => { this.onPower(p.id); b.blur(); }); $('powers').append(b);
    });
  }
  power(id) { const p = POWERS.find((o) => o.id === id); $('powerinfo').innerHTML = `<b>${p.nome}:</b> ${p.info}`; for (const b of $('powers').children) b.setAttribute('aria-pressed', b.dataset.id === id); }
  say(t, text, time = 2.6) {
    if (this.quiet) return;
    let b = this.bubbles.find((o) => o.t === t) || this.bubbles.find((o) => o.life <= 0);
    if (!b) return;
    b.t = t; b.life = time; b.e.textContent = text; b.e.classList.toggle('big', !!t.big); b.e.hidden = false;
  }
  hit(pos, y, n) { const e = document.createElement('div'); e.className = 'hit'; e.textContent = n; $('bubbles').append(e); this.hits.push({ e, x: pos.x, y, z: pos.z, life: 0.9 }); }
  toast(text, time = 5, key = text) {
    const now = performance.now(); if (now - (this.last[key] || -1e5) < 4500) return; this.last[key] = now;
    const e = document.createElement('div'); e.textContent = text; $('toasts').append(e); setTimeout(() => e.remove(), time * 1000);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  }
  banner(title, text, time = 5, kind = '') { this.queue.push({ title, text, time, kind }); }
  birth(D) { this.banner(`Nasceu um dogma: ${D.nome}`, D.cre + " O limite de fé aumentou.", 6, 'dogma'); }
  /** Cartão que pausa o jogo para a pessoa ler com calma. */
  card({ kind, title, lead, rows, tip, button }) {
    const e = $('card'); e.className = 'cover ' + kind; $('cardtitle').textContent = title; $('cardlead').textContent = lead;
    $('cardrows').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('cardtip').textContent = tip || ''; $('cardgo').textContent = button;
    e.hidden = false; this.cardAt = performance.now(); this.onCard(true);
  }
  closeCard() { if ($('card').hidden || performance.now() - this.cardAt < 350) return; $('card').hidden = true; this.onCard(false); }
  nightCard(G, act, faz, res) {
    const sem = act === 'none', d = G.doubt > 25;
    this.card({
      kind: 'noite', title: `Noite ${G.day} de 3`, lead: `${G.rival.nome} ganhou vida.`,
      rows: [['O que ele faz', sem ? 'Dá pancadas no chão. O povo ainda não sabe como você é, então ele veio sem rosto.' : `${faz[0].toUpperCase() + faz.slice(1)}. Aprendeu vendo você.`], ['Como vencer', `Arremesse coisas nele, use raio ou atraia para água funda. A fogueira também o enfraquece.${res ? ` <b>Ele quase não sente ${res}.</b>` : ''}`], ['O perigo', 'Ele engole aldeões. Pancada forte solta quem está dentro. Quem sobrar lá ao amanhecer não volta.'], ['Jantar', G.meal + (d ? ' O povo duvida de você, e isso deixou o monstro mais forte.' : '')]],
      tip: 'Se ele aguentar até o sol nascer, vai embora sozinho.', button: 'Defender a vila',
    });
  }
  dawnCard(G, { won, lost, born, room, gone }) {
    const F = G.faith, um = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    this.card({
      kind: 'dia', title: `Dia ${G.day} de 3`, lead: won ? 'Vocês venceram o pesadelo.' : 'O sol espantou o monstro.',
      rows: [['A noite', lost ? `${um(lost, 'aldeão não voltou', 'aldeões não voltaram')}.` : 'Ninguém se perdeu.'], ['A vila', `${born ? `${um(born, 'pessoa nova chegou', 'pessoas novas chegaram')}, atraídas pela comida guardada.` : room <= 0 ? 'Ninguém novo chegou: faltam casas.' : 'Ninguém novo chegou.'}${gone ? ` ${um(gone, 'aldeão foi embora', 'aldeões foram embora')}, porque duvidam que você existe.` : ''} Agora são ${G.W.villagers().length} aldeões.`], ['A religião', F.order.length ? `${um(F.order.length, 'dogma', 'dogmas')}. O limite de fé é ${F.max}.` : 'Nenhum dogma ainda. Repita um gesto perto do povo para criar o primeiro.'], ['Hoje', `Juntar ${G.W.villagers().length} de comida antes de escurecer. Já há ${Math.floor(G.food)}.`]],
      tip: G.day === 3 ? 'É o último dia. Depois desta noite você descobre quem virou para eles.' : 'Gestos diferentes hoje trazem um monstro diferente à noite.', button: `Começar o dia ${G.day}`,
    });
  }
  shakeFaith() { const e = $('faith'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }

  project(x, y, z, cam) { v.set(x, y, z).project(cam); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, v.z < 1]; }

  update(dt, G, cam, consts) {
    for (const b of this.bubbles) {
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0 || b.t.dead || b.t.state === 'taken') { b.life = 0; b.t = null; b.e.hidden = true; continue; }
      const [x, y, ok] = this.project(b.t.pos.x, b.t.pos.y + (b.t.big || 1.25 * (b.t.grown || 1)), b.t.pos.z, cam);
      b.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; b.e.style.opacity = ok ? Math.min(1, b.life * 4) : 0;
    }
    for (const h of this.hits) { h.life -= dt; h.y += dt * 2.5; const [x, y] = this.project(h.x, h.y, h.z, cam); h.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; h.e.style.opacity = Math.min(1, h.life * 2); if (h.life <= 0) h.e.remove(); }
    this.hits = this.hits.filter((h) => h.life > 0);
    if ((this.bannerT -= dt) < 0) {
      const n = this.queue.shift(), e = $('banner');
      if (n) { e.className = n.kind; e.querySelector('strong').textContent = n.title; e.querySelector('span').textContent = n.text; e.hidden = false; this.bannerT = this.queue.length ? Math.min(4, n.time) : n.time; }
      else { e.hidden = true; this.bannerT = 0; }
    }
    const R = G.rival, arrow = $('arrow');
    if (R && !R.dying) {
      const [x, y, ok] = this.project(R.pos.x, R.pos.y + 3, R.pos.z, cam), out = !ok || x < 30 || y < 60 || x > innerWidth - 30 || y > innerHeight - 110;
      arrow.hidden = !out;
      if (out) { const dx = (x - innerWidth / 2) * (ok ? 1 : -1), dy = (y - innerHeight / 2) * (ok ? 1 : -1), k = Math.min((innerWidth / 2 - 50) / Math.abs(dx || 1), (innerHeight / 2 - 120) / Math.abs(dy || 1)); arrow.style.transform = `translate(${innerWidth / 2 + dx * k}px,${innerHeight / 2 + dy * k}px) translate(-50%,-50%) rotate(${Math.atan2(dy, dx)}rad)`; }
    } else arrow.hidden = true;
    if ((this.tick -= dt) > 0 && !G.paused) return;
    this.tick = 0.15;
    const F = G.faith, { DAY, NIGHT, DAYS } = consts;
    set($('day'), 'text', `${G.night ? 'Noite' : G.dusk ? 'Entardecer' : 'Dia'} ${G.day} de ${DAYS}`);
    set($('clock'), 'width', `${(100 * (1 - G.t / (G.night ? NIGHT : DAY))).toFixed(0)}%`); set($('clock'), 'background', G.night ? '#8f9bff' : '#ffd35a');
    set($('pop'), 'text', `${G.pop}`); set($('food'), 'text', `${Math.floor(G.food)} de ${G.pop}`); set($('food'), 'color', G.food >= G.pop ? '#b9e39a' : '#ffb39a');
    set($('fbar'), 'width', `${(F.power / F.max * 100).toFixed(0)}%`); set($('fnum'), 'text', `${F.power.toFixed(0)} de ${F.max}`);
    set($('love'), 'width', `${F.love.toFixed(0)}%`); set($('fear'), 'width', `${F.fear.toFixed(0)}%`); set($('doubt'), 'width', `${G.doubt.toFixed(0)}%`);
    for (const b of $('powers').children) { const p = POWERS.find((o) => o.id === b.dataset.id); b.classList.toggle('poor', !!p.gasta && F.power < (p.segura ? 2 : p.gasta)); }
    $('boss').hidden = !R || !!R.dying;
    if (R) { set($('bossname'), 'text', R.nome); set($('bosshp'), 'width', `${Math.max(0, R.hp / R.max * 100).toFixed(0)}%`); }
    this.book(F);
  }
  book(F) {
    const key = F.order.join() + '|' + F.next().slice(0, 3).map((o) => o.act + Math.round(o.k * 12)).join();
    if (key === this.bookKey) return; this.bookKey = key;
    const lead = F.ranking()[0];
    $('dogmas').innerHTML = F.order.length ? F.order.map((a) => `<li${a === lead ? ' class="lead"' : ''}><strong>${DOGMA[a].nome}</strong><span>${DOGMA[a].cre}</span>${a === lead ? '<em>Mais falada hoje: vira o monstro da noite</em>' : ''}</li>`).join('') : '<li class="none">Ainda não acreditam em nada. Faça algo estranho na frente deles.</li>';
    const n = F.next().slice(0, 3);
    $('rumors').innerHTML = n.map((o) => `<li><span>Estão comentando: ${DOGMA[o.act].gesto}</span><i><b style="width:${(o.k * 100).toFixed(0)}%"></b></i></li>`).join('');
    $('rumorbox').hidden = !n.length;
  }
  ending(G, won) {
    const F = G.faith, S = G.stats;
    $('endtitle').textContent = won ? 'Três noites depois' : 'Sobrou só um punhado';
    $('portrait').textContent = `Para este povo, você é ${F.portrait()}.`;
    $('endstats').textContent = `${G.pop} aldeões de pé, ${S.perdidos} perdidos na noite, ${S.embora ? `${S.embora} ${S.embora > 1 ? 'foram' : 'foi'} embora, ` : ''}${G.asks.done} ${G.asks.done === 1 ? 'pedido atendido' : 'pedidos atendidos'}, ${S.rivais} ${S.rivais === 1 ? 'pesadelo vencido' : 'pesadelos vencidos'} e ${F.order.length} ${F.order.length === 1 ? 'dogma' : 'dogmas'}. ${F.stats.love >= F.stats.fear ? 'Rezaram mais por gratidão.' : 'Rezaram mais por medo.'}`;
    $('enddogmas').innerHTML = F.order.map((a) => `<li><strong>${DOGMA[a].nome}</strong> ${DOGMA[a].cre}</li>`).join('');
    $('end').hidden = false; document.body.classList.remove('playing');
  }
}
