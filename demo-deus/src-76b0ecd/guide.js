// Guia da demo: ensina os gestos, recomenda o que fazer e dá nome às coisas do mundo.
import * as THREE from 'three';
import { DOGMA } from './faith.js';
import { IMITA, RESISTE } from './rival.js';

const $ = (id) => document.getElementById(id);
const key = (k) => `<kbd>${k}</kbd>`;
const LEFT = '<b>botão esquerdo</b>', RIGHT = '<b>botão direito</b>';
const s1 = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;

// como fazer cada gesto, para sugerir os que a pessoa ainda não tentou
const COMO = {
  cow: `Segure uma vaca com o ${LEFT} e solte com o mouse em movimento.`, person: `Arremesse um aldeão. Eles aguentam.`,
  rock: 'Segure uma pedra e solte com o mouse em movimento.', tree: 'Segure uma árvore e solte com o mouse em movimento.', hut: 'Sim, dá para arremessar uma casa.',
  bolt: `Tecla ${key(2)} e ${RIGHT}: explode onde cair.`, rain: `Tecla ${key(3)} e segure o ${LEFT}.`, wind: `Tecla ${key(4)} e segure o ${RIGHT} perto de alguém.`, grow: `Tecla ${key(5)} e ${LEFT} em uma vaca.`,
  spark: `Tecla ${key(2)} e ${LEFT} em uma árvore. Serve de fogueira, e o monstro não gosta.`, storm: `Tecla ${key(3)} e segure o ${RIGHT}. Casa nenhuma aguenta muito tempo.`, breeze: `Tecla ${key(4)} e segure o ${LEFT} no povo.`, shrink: `Tecla ${key(5)} e ${RIGHT} em alguém.`,
  snow: `Com a fúria cheia, tecla ${key(8)} e clique.`, quake: `Com a fúria cheia, tecla ${key(9)} e clique.`, kill: `Tecla ${key(0)} e clique em um aldeão ou vaca. O povo vai tentar entender o motivo.`,
  hill: `Tecla ${key(1)} e segure o ${LEFT} no chão vazio. Parado no lugar, sobe cada vez mais rápido.`, hole: `Tecla ${key(1)} e segure o ${RIGHT} no chão. Parado, afunda cada vez mais rápido.`, river: `Tecla ${key(1)}: segure o ${RIGHT} dentro do rio e arraste até onde quer água.`,
  gentle: 'Segure um aldeão e solte com o mouse parado, perto do chão.',
};
const ORDEM = ['grow', 'spark', 'river', 'bolt', 'quake', 'breeze', 'wind', 'kill', 'shrink', 'snow', 'person', 'hill', 'storm', 'rock', 'gentle', 'tree', 'hut', 'hole'];

const FAZENDO = { flee: 'fugindo', stare: 'espantado', cheer: 'festejando', pray: 'rezando: isso vira fé', chat: 'espalhando um boato', work: 'colhendo frutas', build: 'construindo uma casa', line: 'na fila para voar', hide: 'escondido perto do fogo', adore: 'correndo para abraçar o monstro', rest: 'descansando' };
const INDO = { gather: 'indo colher frutas', haul: 'levando comida à despensa', pray: 'indo rezar no totem', chat: 'indo contar uma novidade', build: 'indo construir', home: 'indo para perto do fogo', line: 'querendo voar' };
const COISA = {
  cow: ['Vaca', 'Segure e arremesse. Machuca bem o monstro.'], rock: ['Pedra', 'Segure e arremesse. Ótima contra o monstro.'], tree: ['Árvore', 'Segure e arremesse. Pega fogo.'], hut: ['Casa', 'Abriga 4 aldeões. Dá para arremessar.'],
};

export class Guide {
  constructor(G, ui, cam, input) {
    Object.assign(this, { G, ui, cam, input });
    this.on = true; this.step = 0; this.wait = 0; this.now = null; this.age = 9; this.tick = 0; this.mark = null; this.skipped = false; this.flash = [];
    this.labels = {};
    for (const id of ['fogo', 'totem', 'comida', 'obra', 'perigo', 'bicho', 'profeta']) { const e = document.createElement('div'); e.className = 'tag ' + id; e.hidden = true; $('bubbles').append(e); this.labels[id] = e; }
    $('skip').addEventListener('click', () => this.skip());
    this.steps = [
      { t: 'Olhe em volta', d: `Ande com ${key('W')}${key('A')}${key('S')}${key('D')} e aproxime com a <b>roda do mouse</b>.`, w: 'A vila vive sozinha. Você não dá ordens, você mexe no mundo.', ok: () => Math.hypot(cam.tx - this.c0[0], cam.tz - this.c0[1]) > 3 || Math.abs(cam.tdist - this.c0[2]) > 3 || this.cam.tyaw !== this.c0[3] },
      { t: 'Arremesse uma vaca', d: `Segure o ${LEFT} em cima dela, mova o mouse rápido e solte no meio do movimento.`, w: 'O povo nunca vê você. Só vê a vaca voando.', mark: () => this.near('cow', G.W.fire), tag: 'Arremesse esta vaca', ok: () => G.stats.arremessos > 0 },
      { t: 'Crie uma religião', d: 'Repita o mesmo gesto, jogando <b>na direção do povo</b>, até a barra <b>Estão comentando</b> encher, à direita.', w: 'Quem viu conta para os outros, e a história piora a cada conversa.', flash: ['book'], mark: () => this.again(), tag: 'De novo!', ok: () => G.faith.order.length > 0 },
      { t: 'Faça chover nas frutas', d: `Aperte ${key(3)} e segure o ${LEFT} em cima de um arbusto.`, w: 'Milagre gasta fé, e a fé volta quando o povo reza. Arbusto molhado dá mais comida.', flash: ['powers'], mark: () => this.near('bush', G.W.fire), tag: 'Chuva aqui', ok: () => (G.powers.used.chuva || 0) > 0 },
      { t: 'Ajudar ou assustar', d: `Cada poder tem dois lados. Aperte ${key(2)}: o ${LEFT} numa árvore acende uma fogueira, o ${RIGHT} solta um raio destruidor.`, w: 'Esquerdo ajuda e traz gratidão. Direito assusta e traz medo. Os dois dão fé.', flash: ['powers'], mark: () => this.near('tree', G.W.fire), tag: 'Teste aqui', ok: () => (G.powers.used.faisca || 0) + (G.powers.used.raio || 0) > 0 },
      { t: 'Mude o terreno', d: `Aperte ${key(1)}. Segure o ${RIGHT} dentro do rio e arraste: a água vem atrás. O ${LEFT} no chão vazio levanta terra, e parado no lugar sobe cada vez mais rápido.`, w: 'Água funda machuca o monstro e barranco atrasa ele.', mark: () => this.river(), tag: 'Cave daqui', ok: () => G.stats.terra > 2 },
    ];
  }
  start(on) {
    this.on = on; const c = this.cam; this.c0 = [c.tx, c.tz, c.tdist, c.tyaw]; this.G.hold = on; $('guide').hidden = !on; $('skip').hidden = !on;
    if (!on) this.step = 99;
  }
  get intro() { return this.step < this.steps.length; }
  skip() { if (!this.intro) return; this.skipped = this.step + 1; this.step = 99; this.begin(); }
  begin() {
    this.G.hold = false; $('skip').hidden = true; this.age = 99;
    this.ui.card({
      kind: 'dia', title: `O dia 1 de 3 começou`, lead: 'Agora é com você. Cada dia funciona assim:',
      rows: [['De dia', 'O povo precisa juntar um jantar por pessoa. Ajude, atenda pedidos ou só faça bagunça.'], ['Tudo que você faz', 'vira história, e história repetida vira dogma. Cada dogma aumenta o seu limite de fé.'], ['Os profetas', 'Cada dogma tem um aldeão que vive convertendo os outros. Não gostou da crença? O castigo, tecla 0, resolve.'], ['De noite', 'O dogma mais falado do dia vira um monstro. Ele quase não sente o gesto que o criou.'], ['Se você sumir', 'O povo duvida de você, e a dúvida deixa o monstro mais forte.']],
      tip: 'O quadro à esquerda sempre sugere o que fazer. Você pode ignorar.', button: 'Começar o dia',
    });
  }

  near(kind, p, f = () => true) {
    let b = null, d = 1e9;
    for (const t of this.G.W.list) if (t.kind === kind && t.state === 'idle' && f(t)) { const q = Math.hypot(t.pos.x - p.x, t.pos.z - p.z); if (q < d) { d = q; b = t; } }
    return b;
  }
  /** O mesmo tipo de coisa que já virou assunto; se as vacas fugiram, chega outra. */
  again() {
    const { W, faith } = this.G, a = (faith.next().find((o) => ['cow', 'rock', 'tree', 'person'].includes(o.act)) || {}).act || 'cow', kind = a === 'person' ? 'villager' : a, f = W.fire;
    const t = this.near(kind, f);
    if (kind !== 'cow' || (t && Math.hypot(t.pos.x - f.x, t.pos.z - f.z) < 19)) return t;
    if (W.list.filter((o) => o.kind === 'cow').length < 8) { this.ui.toast('Outra vaca veio ver o que aconteceu com a primeira.'); return W.spawn('cow', f.x + 2, f.z + 11); }
    return t;
  }
  river() {
    if (this.rv) return this.rv; const T = this.G.T, f = this.G.W.fire; let b = null, d = 1e9;
    for (let x = f.x - 34; x < f.x + 34; x += 1.5) for (let z = f.z - 12; z < f.z + 12; z += 1.5) { const h = T.height(x, z), q = Math.hypot(x - f.x, z - f.z); if (q < d && q > 9 && T.depth(x, z) > 0.5 && h > -0.6) { d = q; b = { pos: new THREE.Vector3(x, h + T.depth(x, z), z) }; } }
    return this.rv = b;
  }

  /** O conselho mais útil agora: [chave, urgência, título, o que fazer, por quê, alvo, etiqueta]. */
  advise() {
    const { G } = this, { W, faith: F, rival: R } = G, lead = F.ranking()[0], out = [];
    const add = (k, u, t, d, w, mark, tag, flash) => out.push({ k, u, t, d, w, mark, tag, flash });
    const fire = W.list.find((t) => t.burn > 0 && t.kind === 'hut') || W.list.find((t) => t.burn > 0 && t.kind !== 'villager' && W.list.some((h) => h.kind === 'hut' && Math.hypot(h.pos.x - t.pos.x, h.pos.z - t.pos.z) < h.r + t.r + 2.5));
    if (fire) add('fogo', 90, 'Fogo perto das casas!', `Aperte ${key(3)} e segure a garoa (${LEFT}) em cima.`, 'Casa queimada não abriga ninguém, e sem casa não chega gente nova.', fire, 'Apague');
    if (!W.fireLit) add('fogueira', G.night ? 80 : 60, 'A fogueira apagou', G.T.depth(W.fire.x, W.fire.z) > 0.08 ? 'Tire a água: cave um canal para ela escorrer. Depois uma faísca acende de novo.' : `Solte uma faísca nela com ${key(2)} e ${LEFT}, ou espere o povo reacender.`, 'É a fogueira que segura o monstro à noite.', { pos: W.fire }, 'Fogueira apagada');
    if (G.night) {
      if (R && !R.dying) {
        const act = R.act, no = RESISTE[act], n = R.taken.length;
        const arma = act === 'rock' ? 'cow' : 'rock', alvo = this.near(arma, R.pos) || this.near('tree', R.pos);
        const how = act === 'bolt' ? 'Arremesse pedras, vacas ou árvores nele.' : `Arremesse ${arma === 'rock' ? 'pedras' : 'vacas'} nele, ou use o raio: ${key(2)} e ${RIGHT}.`;
        if (n) add('engolido', 70, `Ele engoliu ${s1(n, 'aldeão', 'aldeões')}!`, `${how} Cada pancada forte solta alguém.`, 'Quem estiver dentro dele ao amanhecer não volta.', R, 'Acerte aqui');
        else add('luta', 50, 'Proteja a vila', `${how}${no ? ` Ele quase não sente ${no}.` : ''}`, 'Círculo vermelho no chão é onde ele vai atacar: tire as pessoas de lá.', alvo, 'Use isto');
      } else add('paz', 20, 'O monstro caiu', 'Respire. Logo amanhece.', 'O povo está comemorando perto do totem.');
      return out;
    }
    if (G.dusk) add('tarde', 65, 'Vai anoitecer', lead ? `Guarde fé e deixe ${RESISTE[lead] === 'pedras' ? 'vacas' : 'pedras'} por perto.` : 'Guarde fé e deixe pedras por perto.', lead ? `O monstro será <b>${DOGMA[lead].nome}</b>: ele ${IMITA[lead]}${RESISTE[lead] ? ` e quase não sente ${RESISTE[lead]}` : ''}.` : 'Sem dogma, o monstro vem sem rosto.', { pos: G.totem, half: 3 }, 'Ele vai parecer com isto');
    const P = G.ask;
    if (P) add('pedido' + P.id, 55, 'Um aldeão fez um pedido', P.how, `Atender dá gratidão e fé. Ignorar deixa o povo triste. Faltam ${Math.ceil(P.left)} s.`, P.at, P.tag);
    const falta = G.pop - Math.floor(G.food), bush = this.near('bush', W.fire, (b) => b.fruit >= 1 && Math.hypot(b.pos.x - W.fire.x, b.pos.z - W.fire.z) > 9);
    if (falta > 0 && G.t > 30) add('comida', G.t > 55 ? 58 : 40, `Faltam ${falta} para o jantar`, bush ? 'Pegue um arbusto com frutas e solte perto da fogueira.' : `Faça chover nos arbustos com ${key(3)} para dar mais frutas.`, 'Com fome, o povo perde a gratidão e alguns vão embora.', bush || this.near('bush', W.fire), bush ? 'Leve para a fogueira' : 'Chuva aqui', ['status']);
    if (G.idle > 16) add('duvida', 45, 'O povo está duvidando de você', 'Faça qualquer coisa perto deles: arremesse, chova, cresça uma vaca.', 'A dúvida deixa o monstro da noite mais forte.', { pos: W.fire }, 'Faça algo por aqui', ['status']);
    const pf = lead && G.prophetOf(lead); if (pf && !G.stats.castigos && F.order.length > 1) add('profeta', 30, 'Este é o profeta da crença mais forte', `Ele vive convertendo os outros a <b>${DOGMA[lead].nome}</b>. Se quiser acabar com ela, ${key(0)} e clique nele.`, 'Ou deixe ele pregar: o monstro da noite terá esta cara.', pf, 'Profeta');
    if (G.cats.fury >= 100 && G.stats.tempo > 100 && !['enchente', 'furacao', 'nevasca', 'terremoto'].some((k) => G.powers.used[k])) add('furia', 25, 'Sua fúria está cheia', `Solte uma catástrofe, na coluna da esquerda: ${key(6)} enchente, ${key(7)} furacão, ${key(8)} nevasca ou ${key(9)} terremoto.`, 'Assusta muito, destrói bastante e também atinge o monstro.', null, '', ['cats']);
    const nx = F.next()[0];
    if (nx && nx.k > 0.55) add('quase' + nx.act, 35, `Quase um dogma: ${nx.act === 'fire' ? 'o fogo' : DOGMA[nx.act].gesto}`, 'Repita para virar crença, ou faça outra coisa se não quer isso na religião.', `Como monstro, ele ${IMITA[nx.act]}.`, null, '', ['book']);
    const novo = ORDEM.find((a) => !F.total[a]);
    if (novo) add('tente' + novo, 10, `Experimente ${DOGMA[novo].gesto}`, COMO[novo], 'Cada gesto cria uma crença diferente e um monstro diferente.');
    else add('livre', 5, 'Faça o que quiser', 'Misture gestos e veja o que eles inventam.', lead ? `A crença mais falada hoje é ${DOGMA[lead].nome}.` : '');
    return out;
  }

  show(o, n) {
    const html = `${n ? `<small>Introdução, passo ${n} de ${this.steps.length}</small>` : '<small>Sugestão</small>'}<strong>${o.t}</strong><p>${o.d}</p><p class="why">${o.w || ''}</p>`;
    if (html !== this.html) { this.html = html; $('guidetext').innerHTML = html; }
    const g = $('guide'); g.classList.toggle('urgent', !n && o.u >= 58);
    for (const id of this.flash) $(id).classList.remove('pulse');
    this.flash = o.flash || []; for (const id of this.flash) $(id).classList.add('pulse');
  }

  update(dt) {
    const { G } = this;
    if (!G.running || G.over) { $('mark').hidden = true; return; }
    if (this.on && !G.paused) {
      this.age += dt; this.tick -= dt;
      if (this.intro) {
        const s = this.steps[this.step];
        if (this.wait > 0) { if ((this.wait -= dt) <= 0) { $('guide').classList.remove('done'); if (++this.step >= this.steps.length) this.begin(); } }
        else {
          if (this.now !== s) { this.now = s; this.show(s, this.step + 1); }
          if (s.mark && (!this.mark || this.mark.dead || this.mark.state === 'air' || this.tick < 0)) { this.mark = s.mark(); this.tag = s.tag; this.tick = 2.5; } else if (!s.mark) this.mark = null;
          if (s.ok()) { this.wait = 1.5; this.mark = null; $('guide').classList.add('done'); this.G.sound.good(); }
        }
      } else if (this.tick < 0) {
        this.tick = 0.4;
        const l = this.advise().sort((a, b) => b.u - a.u), cur = l.find((o) => this.now && o.k === this.now.k);
        // só troca de conselho quando o atual acabou, envelheceu ou surgiu algo mais urgente
        const best = !cur || l[0].u > cur.u + 8 || this.age > 12 ? l[0] : cur;
        if (!this.now || best.k !== this.now.k) this.age = 0;
        this.now = best; this.mark = best.mark; this.tag = best.tag; this.show(best);
      }
    }
  }

  // ---------- etiquetas no mundo ----------
  put(e, x, y, z, text, cam, edge) {
    let [sx, sy, ok] = this.ui.project(x, y, z, cam); const w = innerWidth, h = innerHeight;
    if (edge) {
      if (!ok) { sx = w - sx; sy = h; }
      const cy = Math.max(150, Math.min(h - 150, sy)), cx = Math.max(360, Math.min(w - (cy < 330 ? 370 : 110), sx)); e.classList.toggle('far', cx !== sx || cy !== sy);
      e.style.setProperty('--turn', `${Math.atan2(sy - cy, sx - cx)}rad`); sx = cx; sy = cy;
    }
    e.hidden = !ok && !edge; if (e._t !== text) { e._t = text; (e.querySelector('span') || e).textContent = text; }
    e.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
  }
  draw(cam, mouse) {
    const { G, labels: L } = this, { W, T, rival: R } = G, show = this.on && G.running && !G.over && !G.paused, f = W.fire;
    for (const k in L) L[k].hidden = true;
    const m = $('mark'); m.hidden = true; const tip = $('tip'); tip.hidden = true;
    if (!show) return;
    const fy = T.height(f.x, f.z), i = this.input();
    this.put(L.fogo, f.x, fy + 1.9, f.z, W.fireLit ? (G.night ? 'Fogueira: enfraquece o monstro' : 'Fogueira') : 'Fogueira apagada', cam);
    this.put(L.totem, G.totem.x, G.totem.y + 2.1 + G.faith.order.length * 1.28, G.totem.z, G.faith.order.length ? 'Totem: um rosto por dogma' : 'Totem vazio', cam);
    this.put(L.comida, f.x + 1.9, fy + 1.1, f.z + 1.6, 'Despensa', cam);
    if (G.site) this.put(L.obra, G.site.x, T.height(G.site.x, G.site.z) + 2.9, G.site.z, `Casa nova: ${Math.round(Math.min(1, G.site.k) * 100)}%`, cam);
    if (R && R.tele) this.put(L.perigo, R.tele.x, T.height(R.tele.x, R.tele.z) + 2.4, R.tele.z, 'Ataque aqui!', cam);
    if (R && !R.dying && this.mark !== R) this.put(L.bicho, R.pos.x, R.pos.y + 5.2 * R.size, R.pos.z, `${R.nome}${R.taken.length ? `, ${s1(R.taken.length, 'engolido', 'engolidos')}` : ''}`, cam);
    const ld = G.faith.ranking()[0], pf = ld && G.prophetOf(ld); if (pf && pf !== this.mark && pf.state !== 'taken') this.put(L.profeta, pf.pos.x, pf.pos.y + 1.7 * pf.grown, pf.pos.z, `Profeta: ${DOGMA[ld].nome}`, cam);
    const t = this.mark;
    if (t && t.pos && !t.dead && t.state !== 'held' && t.state !== 'taken') this.put(m, t.pos.x, t.pos.y + (t === R ? 6.1 * R.size : (t.half || 0.8) + 0.9), t.pos.z, this.tag || 'Aqui', cam, true);
    // o que está debaixo do cursor
    const h = i.held || i.hover; let a = '', b = '';
    if (i.held) { a = i.held.kind === 'bush' ? 'Solte perto da fogueira: vira comida' : 'Mova e solte: arremessa'; b = i.held.kind === 'bush' ? 'Precisa ter frutas.' : 'Parado e perto do chão: pousa com carinho.'; }
    else if (h && h.kind === 'villager') {
      const ask = G.ask && G.ask.who === h; a = h.prophet ? `Profeta de ${DOGMA[h.prophet].nome}` : ask ? 'Aldeão com um pedido' : `Aldeão ${h.stun > 0 ? 'tonto' : h.mind === 'go' ? INDO[h.then] || 'passeando' : FAZENDO[h.mind] || 'passeando'}`;
      b = h.prophet ? 'Passa o dia convertendo os outros.' : h.fan ? `Devoto: ${DOGMA[h.fan].nome}.` : h.rumor ? `Anda falando de ${h.rumor.act === 'fire' ? 'fogo' : DOGMA[h.rumor.act].gesto}.` : 'Ainda não acredita em nada.';
    } else if (h && h.kind === 'bush') { const n = Math.floor(h.fruit); a = n ? `Arbusto com ${s1(n, 'fruta', 'frutas')}` : 'Arbusto vazio'; b = n ? `Leve até a fogueira: vale ${n * 2} de comida.` : 'Chuva faz dar frutas mais rápido.'; }
    else if (h) [a, b] = COISA[h.kind] || ['', ''];
    if (h && !i.held && i.power === 'tamanho') b = 'Esquerdo aumenta, direito encolhe.';
    if (h && !i.held && i.power === 'raio') b = h.kind === 'tree' || h.kind === 'bush' ? 'Esquerdo acende uma fogueira, direito explode.' : 'Direito explode aqui.';
    if (h && !i.held && i.power === 'castigo') b = h.kind !== 'villager' && h.kind !== 'cow' ? 'O castigo só pega aldeões e vacas.' : h.prophet ? 'Clique para matar. A crença dele morre junto.' : h.fan ? 'Clique para matar. A crença dele enfraquece.' : 'Clique para matar.';
    if (a) { tip.hidden = false; const txt = a + '|' + b; if (tip._t !== txt) { tip._t = txt; tip.firstElementChild.textContent = a; tip.lastElementChild.textContent = b; } tip.style.transform = `translate(${mouse.x > innerWidth - 300 ? mouse.x - 282 : mouse.x + 22}px,${Math.min(mouse.y + 22, innerHeight - 150)}px)`; }
  }
}
