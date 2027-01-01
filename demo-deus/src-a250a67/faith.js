// Religião: o povo vê um gesto, comenta errado, o boato cresce e vira dogma.

/**
 * viu: o que a testemunha diz na hora | boato: como a história piora de boca em boca
 * crê: a interpretação oficial | corpo: pedaço do retrato final do deus
 * antes/depois: [gratidão, medo] por gesto, antes e depois de virar dogma
 */
export const DOGMA = {
  cow: { nome: 'A Vaca Voadora', gesto: 'arremessar vacas', viu: ['A vaca voou!', 'Cadê a vaca?'], boato: ['A vaca voou e piscou pra mim.', 'Toda vaca sabe voar. Elas escondem.', 'O deus É a vaca!'], cre: 'Vacas são anjos em treinamento. Lançar uma é formatura.', corpo: 'uma vaca com asas', antes: [0.3, 0.9], depois: [1.9, 0.1], need: 16 },
  person: { nome: 'O Voo Sagrado', gesto: 'arremessar gente', viu: ['Levaram ele!', 'Ele voou gritando!'], boato: ['Ele gritou de alegria, eu acho.', 'Lá em cima tem lanche.', 'Quem voa volta santo!'], cre: 'Voar é conversar com o deus. Agora fazem fila: "me joga!"', corpo: 'uma boca que grita no céu', antes: [0, 1.4], depois: [1.7, 0.3], need: 20 },
  bolt: { nome: 'O Dedo de Luz', gesto: 'soltar raios', viu: ['O céu rachou!', 'Meu ouvido!'], boato: ['O céu apontou pra alguém.', 'Apontou pra quem não lavou a louça.', 'O deus é um olho bravo!'], cre: 'O raio aponta os culpados. Ninguém sabe de quê.', corpo: 'um olho que solta raio', antes: [0.1, 1.5], depois: [0.8, 1.6], need: 20 },
  hill: { nome: 'A Barriga da Terra', gesto: 'levantar terra', viu: ['O chão subiu!', 'Isso era plano!'], boato: ['O chão respirou fundo.', 'É a barriga do deus.', 'Ele almoçou demais!'], cre: 'Todo morro é a barriga do deus depois do almoço.', corpo: 'uma barriga de terra', antes: [0.5, 0.5], depois: [1.6, 0.1], need: 18 },
  hole: { nome: 'O Buraco Sagrado', gesto: 'cavar', viu: ['Um buraco!', 'Quase caí!'], boato: ['Ele está procurando algo.', 'O deus perdeu a chave.', 'Ajudem a procurar!'], cre: 'O deus perdeu alguma coisa e está cavando até achar.', corpo: 'um buraco no lugar do rosto', antes: [0.2, 0.6], depois: [1.4, 0.2], need: 18 },
  river: { nome: 'O Rio Andarilho', gesto: 'puxar o rio', viu: ['O rio mudou de lugar!', 'Molhou minha cama!'], boato: ['O rio foi atrás dele.', 'O rio é o cachorro do deus.', 'Bom garoto, rio!'], cre: 'O rio é o cachorro do deus: vai aonde ele chama.', corpo: 'um rabo de água que abana', antes: [0.6, 0.5], depois: [1.7, 0.1], need: 18 },
  rock: { nome: 'A Pedra que Cai', gesto: 'arremessar pedras', viu: ['Pedra!', 'Choveu pedra!'], boato: ['A pedra mirou no João.', 'O João mereceu.', 'A pedra é o recado!'], cre: 'Cada pedra é uma carta. O povo só não sabe ler.', corpo: 'uma testa de pedra', antes: [0.1, 1.1], depois: [1.2, 0.6], need: 16 },
  tree: { nome: 'O Bosque Ofendido', gesto: 'arremessar plantas', viu: ['A árvore pulou!', 'Árvore não faz isso!'], boato: ['A árvore saiu andando.', 'Ela se ofendeu com alguém.', 'Peçam desculpa às árvores!'], cre: 'Árvores vão embora quando se ofendem. Seja educado.', corpo: 'um cabelo de folhas', antes: [0.3, 0.7], depois: [1.5, 0.2], need: 16 },
  hut: { nome: 'A Casa Passeadeira', gesto: 'arremessar casas', viu: ['Minha casa!', 'A casa voou!'], boato: ['A casa foi dar uma volta.', 'Casa boa é a que passeia.', 'A minha nunca sai, que vergonha!'], cre: 'Casa parada é casa triste. Bênção é ter a casa levada.', corpo: 'um telhado por chapéu', antes: [0, 1.5], depois: [1.6, 0.3], need: 16 },
  rain: { nome: 'O Choro do Céu', gesto: 'fazer chover', viu: ['Chuva!', 'Que bom, chuva.'], boato: ['Choveu só aqui.', 'Ele está chorando?', 'Alguém abrace o céu!'], cre: 'Chove quando o deus fica triste. O povo dança para animá-lo.', corpo: 'bochechas de nuvem', antes: [1.0, 0.05], depois: [1.6, 0], need: 24 },
  wind: { nome: 'O Grande Espirro', gesto: 'soprar vento', viu: ['Que vento!', 'Segura o chapéu!'], boato: ['Foi um espirro.', 'O deus está gripado.', 'Façam sopa pra ele!'], cre: 'O vento é espirro. Um cachecol é obrigatório por respeito.', corpo: 'um nariz entupido', antes: [0.2, 0.9], depois: [1.5, 0.2], need: 20 },
  grow: { nome: 'O Santo Exagero', gesto: 'fazer crescer', viu: ['Cresceu!', 'Isso está enorme!'], boato: ['Cresceu porque rezou.', 'Grande é sagrado.', 'Quem é pequeno está em pecado!'], cre: 'Tamanho é santidade. Todos enchem a roupa de palha.', corpo: 'um barrigão vermelho', antes: [0.8, 0.3], depois: [1.8, 0.1], need: 16 },
  gentle: { nome: 'O Colo Divino', gesto: 'pousar alguém com carinho', viu: ['Ele voltou inteiro!', 'Foi devagarinho!'], boato: ['Ganhou colo.', 'O deus dá colo a quem pede.', 'Eu também quero colo!'], cre: 'O deus dá colo. Quem cai é porque não pediu direito.', corpo: 'dois braços que apertam demais', antes: [1.5, 0], depois: [2.2, 0], need: 14 },
  fire: { nome: 'A Visita do Fogo', gesto: 'pôr fogo nas coisas', viu: ['Fogo!', 'Está queimando!'], boato: ['O fogo veio visitar.', 'Visita a gente não expulsa.', 'Ofereçam uma cadeira ao fogo!'], cre: 'O fogo é visita. Apagar é falta de educação.', corpo: 'uma cabeleira em chamas', antes: [0, 1.5], depois: [0.9, 1.0], need: 16 },
  spark: { nome: 'O Fósforo do Céu', gesto: 'acender uma fogueira', viu: ['Ele acendeu pra gente!', 'Quentinho!'], boato: ['O céu riscou um fósforo.', 'O deus sente frio nos pés.', 'Deixem uma meia pra ele!'], cre: 'O deus tem frio nos pés. Por isso acende árvores e some com meias.', corpo: 'um dedo que é fósforo', antes: [1.2, 0.1], depois: [1.8, 0], need: 16 },
  storm: { nome: 'A Torneira Aberta', gesto: 'soltar um temporal', viu: ['É água demais!', 'Salvem as galinhas!'], boato: ['Ele esqueceu a torneira aberta.', 'Ele saiu de casa e não fechou.', 'Gritem pra ele fechar!'], cre: 'O deus esqueceu a torneira aberta. Todos gritam "fecha!" ao dormir.', corpo: 'um nariz de torneira', antes: [0, 1.4], depois: [0.6, 1.4], need: 18 },
  breeze: { nome: 'O Sopro Fresco', gesto: 'refrescar o povo', viu: ['Ai, que fresquinho!', 'Melhorou!'], boato: ['Alguém assoprou meu pescoço.', 'Ele acha que somos sopa.', 'Ele vai nos comer com carinho!'], cre: 'O deus sopra porque somos sopa. Ser comido é uma honra, mais tarde.', corpo: 'uma boca que assopra sopa', antes: [1.1, 0], depois: [1.7, 0.1], need: 16 },
  shrink: { nome: 'A Culpa Miúda', gesto: 'encolher coisas', viu: ['Ele encolheu!', 'Cadê? Ah, ali embaixo!'], boato: ['Encolheu de vergonha.', 'Mentiroso encolhe.', 'Ando medindo todo mundo!'], cre: 'Quem mente encolhe. Os altos mandam, e andam na ponta dos pés.', corpo: 'um olhinho bem pequeno', antes: [0.1, 1.2], depois: [0.9, 0.9], need: 16 },
  snow: { nome: 'O Lençol Branco', gesto: 'trazer a neve', viu: ['O chão ficou branco!', 'Brrr!'], boato: ['Ele estendeu o lençol.', 'É hora do deus dormir.', 'Silêncio, ele está dormindo!'], cre: 'Neve é o lençol do deus. Na neve só se fala cochichando.', corpo: 'uma touca de dormir', antes: [0.2, 1.1], depois: [1.0, 0.7], need: 16 },
  quake: { nome: 'O Ronco do Mundo', gesto: 'tremer o chão', viu: ['O chão tremeu!', 'Segurem-se!'], boato: ['O chão roncou.', 'O deus ronca de barriga pra cima.', 'Alguém vire ele de lado!'], cre: 'Terremoto é ronco. Todo dia o povo tenta virar a ilha de lado.', corpo: 'uma boca que ronca', antes: [0, 1.5], depois: [0.7, 1.3], need: 16 },
  kill: { nome: 'O Dedo que Apaga', gesto: 'castigar alguém', viu: ['Ele apagou!', 'O que ele fez de errado?'], boato: ['Ele estava devendo.', 'Devia pro deus, parece.', 'Paguem suas dívidas!'], cre: 'O deus só apaga quem deve. Ninguém mais pede dinheiro emprestado.', corpo: 'um dedo apontado', antes: [0, 1.8], depois: [0.4, 1.8], need: 22 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Faith {
  constructor() {
    this.power = 45; this.love = 12; this.fear = 8;
    this.score = {}; this.fresh = {}; this.total = {}; this.heat = {};   // heat = o que marcou hoje
    this.order = [];                // dogmas, do mais antigo ao mais novo
    this.rest = 0; this.onBirth = () => {}; this.onSeen = () => {}; this.onMiss = () => {};
    this.stats = { love: 0, fear: 0 };
  }
  get max() { return Math.min(100, 50 + this.order.length * 10); }     // mais crença, mais fôlego
  gain(n) { this.power = clamp(this.power + n, 0, this.max); }
  has(act) { return this.order.includes(act); }
  /** `n` testemunhas viram o gesto. Repetir sem parar cansa o povo e rende menos. */
  act(act, n, p, weight = 1) {
    const D = DOGMA[act]; if (!D) return;
    this.total[act] = (this.total[act] || 0) + weight;
    if (!n) { this.onMiss(act); return; }
    const f = this.fresh[act] ?? 1, [l, m] = this.has(act) ? D.depois : D.antes, k = Math.min(n, 12) * f * weight * 0.4;
    this.feel(l * k, m * k);
    this.power = clamp(this.power + (l + m) * k * 0.75, 0, this.max);
    this.fresh[act] = Math.max(0.15, f - 0.16 * weight);
    this.score[act] = (this.score[act] || 0) + Math.min(n, 9) * weight; this.heat[act] = (this.heat[act] || 0) + Math.min(n, 9) * weight;
    this.onSeen(act, n, p);
  }
  feel(l, m) { this.love = clamp(this.love + l, 0, 100); this.fear = clamp(this.fear + m, 0, 100); this.stats.love += Math.max(0, l); this.stats.fear += Math.max(0, m); }
  rumor(act) { this.heat[act] = (this.heat[act] || 0) + 0.7; this.score[act] = (this.score[act] || 0) + 1.3; }
  spend(n) { if (this.power < n) return false; this.power -= n; return true; }
  /** Dogmas por força: o primeiro dá a cara ao rival da noite. */
  ranking(by = this.heat) { return [...this.order].sort((a, b) => (by[b] || 0) - (by[a] || 0) || this.score[b] - this.score[a]); }
  newDay() { for (const a in this.heat) this.heat[a] *= 0.25; }
  /** O povo larga um dogma: some do totem e pode nascer de novo, do zero. */
  drop(act) { this.order = this.order.filter((a) => a !== act); this.score[act] = 0; this.heat[act] = 0; this.power = Math.min(this.power, this.max); }
  weaken(act, k) { this.score[act] *= k; this.heat[act] = (this.heat[act] || 0) * k; }
  next() {
    return Object.keys(this.score).filter((a) => !this.has(a)).map((a) => ({ act: a, k: clamp(this.score[a] / DOGMA[a].need, 0, 1) })).filter((o) => o.k > 0.08).sort((a, b) => b.k - a.k);
  }
  update(dt, praying) {
    this.power = clamp(this.power + (0.4 + praying * (0.14 + this.order.length * 0.04)) * dt, 0, this.max);
    this.love = clamp(this.love - 0.22 * dt, 0, 100); this.fear = clamp(this.fear - 0.3 * dt, 0, 100);
    for (const a in this.fresh) this.fresh[a] = Math.min(1, this.fresh[a] + 0.018 * dt);
    this.rest -= dt;
    if (this.rest <= 0 && this.order.length < 7) {
      const c = this.next()[0];
      if (c && c.k >= 1) { this.order.push(c.act); this.rest = 11; this.onBirth(c.act); }
    }
  }
  /** "Para este povo, você é..." */
  portrait() {
    const r = this.ranking(this.score).slice(0, 4).map((a) => DOGMA[a].corpo);
    if (!r.length) return 'um barulho estranho atrás do morro';
    if (r.length === 1) return r[0];
    const l = r.slice(1);
    return r[0] + (r[0].includes(" com ") ? ", com " : " com ") + (l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l.at(-1) : l[0]);
  }
}
