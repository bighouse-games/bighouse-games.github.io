// Todo som é sintetizado aqui; nada é carregado de arquivo. Só liga depois do primeiro clique.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sound {
  constructor() { this.ctx = null; this.last = {}; this.muted = false; }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext();
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.55;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.out.connect(comp).connect(c.destination);
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.wind = this.loop('bandpass', 500, 0.8);
    this.earth = this.loop('lowpass', 170, 1.2);
    this.river = this.loop('bandpass', 900, 0.5);
  }
  loop(type, freq, q) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f).connect(g).connect(this.out); s.start(0, Math.random());
    return { f, g };
  }
  /** Sons contínuos: vento da mão, terra rangendo e rio. */
  ambient(speed, earth, river) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.g.gain.setTargetAtTime(clamp((speed - 8) / 90, 0, 0.45), t, 0.05);
    this.wind.f.frequency.setTargetAtTime(260 + clamp(speed, 0, 120) * 9, t, 0.05);
    this.earth.g.gain.setTargetAtTime(earth * 1.5, t, 0.06);
    this.earth.f.frequency.setTargetAtTime(110 + earth * 130, t, 0.1);
    this.river.g.gain.setTargetAtTime(river * 0.05, t, 0.3);
  }
  ready(key, gap) {
    if (!this.ctx) return false;
    const t = this.ctx.currentTime;
    if (t - (this.last[key] ?? -1) < gap) return false;
    this.last[key] = t;
    return true;
  }
  burst(type, f0, f1, q, vol, dur) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + dur);
  }
  tone(type, f0, f1, vol, dur, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  }
  grab(mass) { if (this.ready('grab', 0.05)) { this.tone('sine', 190 - mass * 60, 70, 0.5, 0.14); this.burst('lowpass', 1400, 300, 1, 0.3, 0.09); } }
  throwing(speed) { if (this.ready('throw', 0.05)) this.burst('bandpass', 500 + speed * 22, 260, 1.4, clamp(speed / 50, 0.1, 0.8), 0.32); }
  impact(force) {
    if (!this.ready('impact', 0.045)) return;
    const v = clamp(force / 130, 0.08, 1);
    this.tone('sine', 150 - v * 50, 34, v, 0.14 + v * 0.3);
    this.burst('lowpass', 700 + v * 900, 90, 0.7, v * 0.75, 0.12 + v * 0.3);
  }
  splash(force) { if (this.ready('splash', 0.08)) this.burst('bandpass', 1900, 420, 0.6, clamp(force / 26, 0.12, 0.9), 0.5); }
  thunder() {
    if (!this.ready('thunder', 0.1)) return;
    this.burst('highpass', 3500, 900, 0.4, 0.9, 0.12);
    this.burst('lowpass', 1100, 55, 0.5, 1.3, 1.9);
    this.tone('sine', 85, 26, 1, 0.9);
  }
  /** Gritinho de aldeão: duas ondas com vogal improvisada. */
  yelp(pitch, scared = 1) {
    if (!this.ready('yelp', 0.09)) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    const d = 0.2 + scared * 0.4, base = 330 * pitch;
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 2.5;
    o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * (1.35 + scared * 0.5), t + d * 0.3); o.frequency.linearRampToValueAtTime(base * 0.8, t + d);
    f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1350, t + d * 0.35); f.frequency.linearRampToValueAtTime(600, t + d);
    lfo.frequency.value = 13; lg.gain.value = 22 * scared; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.03); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(f).connect(g).connect(this.out); o.start(t); lfo.start(t); o.stop(t + d); lfo.stop(t + d);
  }
  moo() {
    if (!this.ready('moo', 0.4)) return;
    this.tone('sawtooth', 165, 105, 0.16, 0.8); this.tone('triangle', 168, 108, 0.3, 0.85);
  }
  happy(pitch) { if (this.ready('happy', 0.2)) [0, 0.09, 0.18].forEach((d, i) => this.tone('triangle', 420 * pitch * (1 + i * 0.25), 440 * pitch * (1 + i * 0.25), 0.16, 0.13, d)); }
  toggle() { this.muted = !this.muted; if (this.out) this.out.gain.value = this.muted ? 0 : 0.55; return this.muted; }
}

Object.assign(Sound.prototype, {
  birth() { if (this.ready('birth', 0.6)) [262, 330, 392, 523].forEach((f, i) => { this.tone('triangle', f, f, 0.22, 1.1, i * 0.1); this.tone('sine', f / 2, f / 2, 0.16, 1.3, i * 0.1); }); },
  growl() { if (this.ready('growl', 1)) { this.tone('sawtooth', 70, 38, 0.35, 1.8); this.tone('square', 52, 31, 0.16, 2.1, 0.1); this.burst('lowpass', 320, 60, 2, 0.8, 1.7); } },
  grow(k) { if (this.ready('grow', 0.1)) { this.tone('triangle', 130 / k, 420 / k, 0.4, 0.45); this.tone('sine', 90, 200, 0.3, 0.5); } },
});
Sound.prototype.good = function () { if (this.ready('good', 0.3)) { this.tone('triangle', 523, 523, 0.2, 0.35); this.tone('triangle', 784, 784, 0.2, 0.6, 0.1); } };
