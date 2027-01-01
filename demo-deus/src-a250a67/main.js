import * as THREE from 'three';
import { Terrain, HALF, VILLAGE } from './terrain.js';
import { Batch, FX, ICON, WHITE } from './fx.js';
import { Sound } from './audio.js';
import { Things, DIRT, DUST } from './things.js';
import { Hand } from './hand.js';
import { Game, DAYS, DAY, NIGHT } from './game.js';
import { UI } from './ui.js';
import { Guide } from './guide.js';
import { POWERS, CATS, TUDO } from './powers.js';
import { DOGMA } from './faith.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- ajustes que o jogador de teste pode mexer (tecla T) ----------
const TUNE = {
  peso: { v: 1, min: 0, max: 2, label: 'Peso do que a mão carrega' },
  arremesso: { v: 1, min: 0.4, max: 2, label: 'Força do arremesso' },
  terra: { v: 1, min: 0.4, max: 2.5, label: 'Velocidade da terra' },
  pincel: { v: 1, min: 0.6, max: 2, label: 'Tamanho do gesto na terra' },
  tremor: { v: 1, min: 0, max: 2, label: 'Tremor da câmera' },
};

// ---------- cena ----------
// sem placa de vídeo o navegador desenha no processador: entra o modo leve (?leve=1 força, ?leve=0 impede)
const leve = (() => {
  const q = new URLSearchParams(location.search).get('leve'); if (q) return q === '1';
  const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_debug_renderer_info'), n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : '';
  g?.getExtension('WEBGL_lose_context')?.loseContext();
  return /basic render|warp|swiftshader|llvmpipe|software/i.test(n);
})();
if (leve) $('semplaca').hidden = false;
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: !leve, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = !leve;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const SKY = new THREE.Color(0xbfe3f2), skyNow = SKY.clone();
scene.background = skyNow;
scene.fog = new THREE.Fog(skyNow, 90, 260);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600);
const hemi = new THREE.HemisphereLight(0xdcefff, 0x9a8560, 1.65);
const sun = new THREE.DirectionalLight(0xfff0d2, 2.9);
sun.castShadow = !leve;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;
const fireLight = new THREE.PointLight(0xff9a4a, 14, 14, 1.6);
const rivalLight = new THREE.PointLight(0xff5a6a, 0, 16, 1.5);
scene.add(hemi, sun, sun.target, fireLight, rivalLight);

const terrain = new Terrain(leve);
scene.add(terrain.mesh, terrain.water, terrain.sea);
const batch = new Batch(scene, leve), fx = new FX(scene, terrain), sound = new Sound();
const things = new Things(terrain, fx, sound), hand = new Hand(scene);
const ui = new UI(), game = new Game(things, terrain, fx, sound, ui);
game.freeze = (s) => { freeze = Math.max(freeze, s); };
let power = 'mexer', casting = null;
function setPower(id) { power = id; casting = null; ui.power(id); }
ui.onPower = setPower;
setPower('mexer');
ui.onCard = (open) => { game.paused = open; if (open) { keys.clear(); release(); } };

// anel que mostra, sem atraso, o ponto exato do cursor no chão
const RING = 56;
function makeRing(color) {
  const g = new THREE.BufferGeometry(), i = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RING * 2 * 3), 3));
  for (let k = 0; k < RING; k++) { const a = k * 2, b = ((k + 1) % RING) * 2; i.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setIndex(i);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
  m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m);
  return m;
}
function setRing(m, x0, z0, r, w) {
  const A = m.geometry.attributes.position.array;
  for (let i = 0; i < RING; i++) {
    const a = i / RING * 6.283, cs = Math.cos(a), sn = Math.sin(a);
    for (let k = 0; k < 2; k++) { const q = r + (k ? w : -w), x = x0 + cs * q, z = z0 + sn * q, j = (i * 2 + k) * 3; A[j] = x; A[j + 1] = terrain.surface(x, z) + 0.13; A[j + 2] = z; }
  }
  m.geometry.attributes.position.needsUpdate = true;
}
const ring = makeRing(0xffffff), danger = makeRing(0xff4a3a);
const RC = { free: new THREE.Color(0xffffff), thing: new THREE.Color(0xffd35a), lift: new THREE.Color(0xe9b07a), dig: new THREE.Color(0x7fd6ef) };

// ---------- câmera ----------
const cam = { x: VILLAGE.x - 4, z: VILLAGE.z, y: 2, yaw: 0, pitch: 0.86, dist: 40, tx: VILLAGE.x - 4, tz: VILLAGE.z, tyaw: 0, tpitch: 0.86, tdist: 40 };
function moveCamera(dt) {
  const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0), s = cam.tdist * 0.85 * dt;
  const mx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), mz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
  cam.tx += (mx * Math.cos(cam.yaw) + mz * Math.sin(cam.yaw)) * s; cam.tz += (mz * Math.cos(cam.yaw) - mx * Math.sin(cam.yaw)) * s;
  cam.tyaw += ((keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0)) * 1.9 * dt;
  cam.tx = clamp(cam.tx, -HALF + 8, HALF - 8); cam.tz = clamp(cam.tz, -HALF + 8, HALF - 8);
  const e = 1 - Math.exp(-dt * 10);
  cam.x += (cam.tx - cam.x) * e; cam.z += (cam.tz - cam.z) * e; cam.yaw += (cam.tyaw - cam.yaw) * e; cam.pitch += (cam.tpitch - cam.pitch) * e; cam.dist += (cam.tdist - cam.dist) * e;
  cam.y += (Math.max(0, terrain.height(cam.x, cam.z)) - cam.y) * (1 - Math.exp(-dt * 2.5));
  const c = Math.cos(cam.pitch) * cam.dist;
  camera.position.set(cam.x + Math.sin(cam.yaw) * c, cam.y + Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * c);
  camera.position.y = Math.max(camera.position.y, terrain.surface(camera.position.x, camera.position.z) + 2);
  camera.lookAt(cam.x, cam.y, cam.z);
  camera.updateMatrixWorld();
  sun.target.position.set(cam.x, cam.y, cam.z);
  sun.position.set(cam.x + 30, cam.y + 46, cam.z + 16);
  const f = clamp(cam.dist * 0.95, 24, 62), sc = sun.shadow.camera;
  if (Math.abs(sc.right - f) > 2) { sc.left = -f; sc.right = f; sc.top = f; sc.bottom = -f; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix(); }
}
function shakeCamera(t) {
  const a = fx.trauma * fx.trauma * TUNE.tremor.v; if (a < 0.001) return;
  camera.position.x += Math.sin(t * 71) * a * 1.1; camera.position.y += Math.sin(t * 83 + 2) * a * 1.1;
  camera.rotation.z += Math.sin(t * 67 + 1) * a * 0.03;
  camera.updateMatrixWorld();
}

// ---------- entrada ----------
const mouse = { x: innerWidth / 2, y: innerHeight / 2 }, keys = new Set();
let showHand = false;                                      // tecla V compara com a versão antiga, com a mão gigante
let mode = 'free', held = null, hover = null, playing = false, modeTime = 0, lift = 3, wetStroke = false, smiteT = 0, freeze = 0, orbit = false;
const grip = new THREE.Vector3(), ground = new THREE.Vector3(), lastDig = new THREE.Vector3(), tmp = new THREE.Vector3();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const el = renderer.domElement;

function aim() {
  ndc.set(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  terrain.raycast(ray.ray.origin, ray.ray.direction, 0, ground);
}
function setMode(m) { mode = m; modeTime = 0; }

const pickHere = () => things.pick(mouse.x, mouse.y, camera, innerWidth, innerHeight, innerHeight / (camera.fov * 0.0174) / cam.dist / 24);
function press(button, earthOnly) {
  if (!playing || game.over || game.paused || mode !== 'free' || casting) return;
  aim();
  if (power !== 'mexer') { if (button !== 1) use(button === 2 ? 'dir' : 'esq', button); } else if (button === 0) {
    const t = earthOnly ? null : pickHere();
    if (t) {
      held = t; setMode('hold');
      if (showHand) hand.pos.lerp(t.pos, 0.55);
      else { hand.pos.copy(t.pos); hand.pos.y += t.hang * 0.4; hand.vel.set(0, 0, 0); motes(t, 14, 3.5); }
      hand.kick(-7);                                       // responde no mesmo quadro do clique
      things.grab(t, hand.pos);
      fx.puff(t.pos.x, t.pos.y - t.half, t.pos.z, 4 + t.load * 10, 2.5, 0.5, DUST, 0.5);
      if (t.load > 0.4) { fx.burst(t.pos.x, t.pos.y - t.half, t.pos.z, 5 + t.load * 6, 5, 0.17, DIRT); fx.shake(0.1 + t.load * 0.08); }
    } else { terrain.beginStroke(); setMode('lift'); hand.kick(4); }
  } else if (button === 2) {
    terrain.beginStroke(); setMode('dig'); lastDig.copy(ground);
    wetStroke = terrain.depth(ground.x, ground.z) > 0.08 && terrain.height(ground.x, ground.z) > -0.6;
    hand.kick(-6);
  }
}
/** Usa o poder escolhido: esquerdo ajuda, direito assusta. */
function use(side, button) {
  const P = game.powers, t = pickHere();
  if (CATS.some((c) => c.id === power)) { if (game.cats.launch(power, ground)) { hand.kick(-11); setPower('mexer'); } return; }
  if (power === 'castigo') { if (P.kill(t)) hand.kick(-11); return; }
  if (POWERS.find((o) => o.id === power)[side].segura) { casting = { id: power, side, button }; return; }
  if (power === 'raio') { if (side === 'dir') smite(); else if (P.spark(ground, t)) hand.kick(-5); }
  else if (side === 'esq') P.grow(ground, t); else P.shrink(ground, t);
}
function release() {
  casting = null;
  if (mode === 'hold' && held) {
    const v = hand.flick(tmp), s = v.length(), gentle = s < 6.5;
    if (gentle) { v.multiplyScalar(0.5); v.y = Math.min(0, v.y); } else {
      const top = 52 / (1 + held.load * 0.28);
      v.multiplyScalar(top * (1 - Math.exp(-s * 0.85 / top)) / s * TUNE.arremesso.v);
      v.y = clamp(v.y * 0.5, -6, 10) + Math.hypot(v.x, v.z) * 0.36 + 1.5;
      hand.kick(6); game.stats.arremessos++;
    }
    things.release(held, v, gentle);
    held = null;
  }
  if (mode !== 'free') setMode('free');
}
/** Sem mão na tela, um punhado de luz mostra que há algo segurando. */
function motes(t, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, r = t.r + 0.35, c = Math.cos(a), s = Math.sin(a);
    fx.emit(t.pos.x + c * r, t.pos.y - t.half * 0.6 + Math.random() * t.half, t.pos.z + s * r, c * speed - s * 1.2, 1 + Math.random() * 1.5, s * speed + c * 1.2, 0.2 + Math.random() * 0.16, 0.6, RC.thing, ICON.soft, 0, 2.5);
  }
}
function smite() {
  if (!playing || game.over || game.paused || mode !== 'free' || smiteT > 0) return;
  aim();
  if (game.powers.bolt(ground)) { smiteT = 0.45; hand.kick(-11); }
}

el.addEventListener('pointermove', (e) => {
  if (orbit) { cam.tyaw -= e.movementX * 0.006; cam.tpitch = clamp(cam.tpitch + e.movementY * 0.005, 0.38, 1.35); return; }
  mouse.x = e.clientX; mouse.y = e.clientY;
});
el.addEventListener('pointerdown', (e) => {
  if (e.pointerId !== undefined) try { el.setPointerCapture(e.pointerId); } catch { /* evento de teste */ }
  if (e.button === 1) { orbit = true; return; }
  mouse.x = e.clientX; mouse.y = e.clientY;
  press(e.button, e.shiftKey);
});
// pointerup só chega quando o último botão sobe; mouseup cobre cada botão
addEventListener('mouseup', (e) => { if (e.button === 1) orbit = false; else if (casting ? casting.button === e.button : (mode === 'dig') === (e.button === 2)) release(); });
el.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
el.addEventListener('pointercancel', () => { orbit = false; release(); });
addEventListener('contextmenu', (e) => e.preventDefault());
el.addEventListener('wheel', (e) => { e.preventDefault(); cam.tdist = clamp(cam.tdist * Math.exp(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.0011), 15, 78); }, { passive: false });
addEventListener('blur', () => { keys.clear(); orbit = false; release(); });
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (game.paused) { if (e.code === 'Enter' || (e.code === 'Escape' && ui.pausing)) ui.closeCard(); return; }
  if (e.code === 'Escape' && playing && !game.over) ui.pause();
  if (e.code === 'Space') smite();
  const n = /^(Digit|Numpad)([0-9])$/.exec(e.code);
  if (n && playing) setPower(TUDO[(+n[2] + 9) % 10].id);
  if (e.code === 'KeyL') $('book').hidden = !$('book').hidden;
  if (e.code === 'KeyT') $('tune').hidden = !$('tune').hidden;
  if (e.code === 'KeyP') $('perf').hidden = !$('perf').hidden;
  if (e.code === 'KeyH') $('hints').hidden = !$('hints').hidden;
  if (e.code === 'KeyM') sound.toggle();
  if (e.code === 'KeyV' && mode === 'free') setView(!showHand);
});
addEventListener('keyup', (e) => keys.delete(e.code));
$('go').addEventListener('click', () => {
  playing = game.running = true; $('start').hidden = true; $('hud').hidden = false; sound.start(); document.body.classList.add('playing');
  setView($('withhand').checked); el.focus();
  guide.start($('withguide').checked);
  if (!$('withguide').checked) ui.banner(`Dia 1 de ${DAYS}`, 'Esta vila nunca viu você. Mexa em alguma coisa na frente deles e veja o que inventam.', 7);
});
$('pause').addEventListener('click', () => { if (playing && !game.over && !game.paused) ui.pause(); });
$('again').addEventListener('click', () => location.reload());
$('copy').addEventListener('click', async () => {
  const s = game.stats, f = game.faith;
  const text = [`Teste do protótipo (${new Date().toLocaleString('pt-BR')})`, `Vídeo: ${leve ? 'sem placa (modo leve)' : 'placa'}, ${(1000 / perf.frame).toFixed(0)} fps, escala ${perf.ratio.toFixed(2)}`, `Mão gigante na tela: ${showHand ? 'sim' : 'não'}`, `Tempo: ${Math.round(s.tempo / 60)} min | chegou ao dia ${game.day} de ${DAYS}`, `Aldeões: ${game.pop} | perdidos: ${s.perdidos} | casas perdidas: ${s.casasPerdidas} | pesadelos vencidos: ${s.rivais}`, `Guia: ${!guide.on ? 'desligado' : guide.skipped ? `pulado no passo ${guide.skipped}` : 'completo'} | pedidos atendidos: ${game.asks.done}, ignorados: ${game.asks.failed} | foram embora: ${s.embora}`, `Castigos: ${s.castigos}, crenças derrubadas: ${s.hereges}`, `Arremessos: ${s.arremessos} | milagres: ${JSON.stringify(game.powers.used)}`, `Dogmas: ${f.order.map((a) => DOGMA[a].nome).join(', ') || 'nenhum'}`, `Gratidão: ${Math.round(f.stats.love)} | medo: ${Math.round(f.stats.fear)}`, `Quadros por segundo: ${Math.round(1000 / perf.frame)}`, `Ajustes: ${Object.entries(TUNE).map(([k, t]) => `${k} ${t.v}`).join(', ')}`, '', 'O que foi mais divertido?', 'O que você não entendeu?', 'Jogaria de novo? Por quê?', 'Lembrou algum outro jogo? Qual?'].join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copiado'; } catch { $('report').value = text; $('report').hidden = false; $('report').select(); }
});

things.onImpact = (p, force) => {
  const d = Math.hypot(p.x - cam.x, p.z - cam.z), near = clamp(1.3 - d / 60, 0.25, 1);
  fx.shake(clamp(force / 330, 0, 0.55) * near);
  if (force > 95) freeze = Math.max(freeze, 0.045);          // pausa curtinha nas pancadas grandes
};

for (const k in TUNE) {
  const t = TUNE[k], row = document.createElement('label');
  row.innerHTML = `<span>${t.label}</span><output>${t.v.toFixed(2)}</output><input type="range" min="${t.min}" max="${t.max}" step="0.05" value="${t.v}">`;
  row.querySelector('input').addEventListener('input', (e) => { t.v = +e.target.value; row.querySelector('output').textContent = t.v.toFixed(2); });
  $('sliders').append(row);
}

function setView(withHand) {
  showHand = withHand; hand.root.visible = withHand; things.hangScale = withHand ? 1 : 0.4;
  document.body.classList.toggle('withhand', withHand);
}
setView(false);

const guide = new Guide(game, ui, cam, () => ({ hover, held, mode, power }));

// ---------- gestos ----------
const spot = { px: 0, py: 0, x: 0, z: 0, t: 0 };
function updateHand(dt) {
  if (held && held.dead) { held = null; setMode('free'); }
  modeTime += dt; smiteT = Math.max(0, smiteT - dt);
  aim();
  hover = mode === 'free' && playing && !casting && ['mexer', 'raio', 'tamanho', 'castigo'].includes(power) ? pickHere() : null;
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) hover = null;
  let want = 1.7, load = 0, earth = 0;
  hand.tremble = 0;
  if (mode === 'hold') { want = 4.2 + held.r; load = held.load * TUNE.peso.v; hand.pose(held.r > 0.55 ? 'wide' : 'grab'); }
  else if (mode === 'lift') { want = 2.3; hand.pose('lift'); }
  else if (mode === 'dig') { want = 0; hand.pose('dig'); }
  else if (smiteT > 0) { want = 3; hand.pose('smite'); }
  else if (hover) { want = 1.2 + hover.half; hand.pose('ready'); }
  else hand.pose('idle');
  lift += (want - lift) * (1 - Math.exp(-dt * (mode === 'hold' ? 13 : 22)));
  terrain.raycast(ray.ray.origin, ray.ray.direction, lift, grip);

  // parado no mesmo ponto, o gesto fica mais largo e mais rápido: morro ou buraco gigante em poucos segundos
  if (mode === 'lift' || mode === 'dig') {
    if (Math.hypot(mouse.x - spot.px, mouse.y - spot.py) > 9 || modeTime <= dt) { spot.px = mouse.x; spot.py = mouse.y; spot.x = ground.x; spot.z = ground.z; spot.t = modeTime <= dt ? 0 : spot.t * 0.4; }
    else { spot.t += dt; ground.set(spot.x, terrain.height(spot.x, spot.z), spot.z); }
  } else spot.t = 0;
  const wide = 1 + Math.min(1.5, Math.max(0, spot.t - 0.5) * 0.42), fast = 1 + Math.min(5, Math.max(0, spot.t - 0.5) * 1.5);
  const ramp = clamp(modeTime / 0.14, 0.25, 1), R = TUNE.pincel.v * wide;
  if (mode === 'lift') {
    load = 0.35; earth = ramp; hand.tremble = ramp * 0.8;
    grip.copy(ground); grip.y += lift;
    const r = 4.3 * R, m = terrain.sculpt(ground.x, ground.z, r, 1, dt, 9 * ramp * TUNE.terra.v * fast, 1.1, 4.2 * ramp * TUNE.terra.v * fast);
    if (m > 0) debris(r, 32 * wide, dt, 0.6 + 0.4 * fast);
    if (modeTime > 0.25) quake(dt);
  } else if (mode === 'dig') {
    load = 0.2; earth = ramp; hand.tremble = ramp * 0.5;
    const r = 2.3 * R, d = Math.hypot(ground.x - lastDig.x, ground.z - lastDig.z), n = Math.max(1, Math.ceil(d / (r * 0.3)));
    // mão rápida ainda deixa um sulco contínuo e com profundidade útil
    const dd = Math.max(dt, d / 55) / n;
    for (let i = 1; i <= n; i++) {
      const x = lastDig.x + (ground.x - lastDig.x) * i / n, z = lastDig.z + (ground.z - lastDig.z) * i / n;
      terrain.sculpt(x, z, r, -1, dd, 20 * ramp * TUNE.terra.v * fast, 1.9, 3.4 * ramp * TUNE.terra.v * fast);
      if (wetStroke) terrain.pour(x, z, r * 0.8, 1.6 * dd);
    }
    lastDig.copy(ground); grip.copy(ground); grip.y -= 0.25;
    debris(r, 30, dt, 0.8);
    if (wetStroke && Math.random() < dt * 30) fx.emit(ground.x, ground.y + 0.4, ground.z, (Math.random() - 0.5) * 5, 5, (Math.random() - 0.5) * 5, 0.25, 0.7, WHITE, ICON.drop, 18);
    if (modeTime > 0.25) quake(dt);
  }
  hand.target.copy(grip);
  hand.move(dt, load);
  const floor = terrain.height(hand.pos.x, hand.pos.z) - 0.4;
  if (hand.pos.y < floor) { hand.pos.y = floor; hand.vel.y = Math.max(0, hand.vel.y); }
  things.hand.copy(hand.pos);
  things.seen = showHand || !!held;                         // o povo só nota o que dá para ver
  if (held && !showHand && Math.random() < dt * 22) motes(held, 1, 0.4);
  terrain.flow(ground.x, ground.z, tmp);
  const near = terrain.height(ground.x, ground.z) > -0.5 ? Math.min(1, tmp.length() / 2) : 0;
  sound.ambient(playing ? hand.vel.length() : 0, earth * 0.45, near);
  drawRing(dt);
}
let quakeT = 0;
function quake(dt) { if ((quakeT -= dt) < 0) { quakeT = 0.3; game.stats.terra++; things.witness('earth', ground, mode === 'lift' ? 5.5 : 3.5); things.witness('wonder', ground, 13, null, mode === 'lift' ? 'hill' : wetStroke ? 'river' : 'hole', 0.2); } }
function debris(r, rate, dt, power) {
  for (let k = rate * dt; k > 0; k--) {
    if (Math.random() > k) continue;
    const a = Math.random() * 6.283, d = r * (0.35 + Math.random() * 0.5), x = ground.x + Math.cos(a) * d, z = ground.z + Math.sin(a) * d, y = terrain.height(x, z);
    fx.clod(x, y + 0.1, z, Math.cos(a) * 2.5 * power, 3 + Math.random() * 5 * power, Math.sin(a) * 2.5 * power, 0.1 + Math.random() * 0.17, DIRT);
    if (Math.random() < 0.4) fx.puff(x, y, z, 1, 1.5, 0.7, DUST, 0.7);
  }
  fx.trauma = Math.max(fx.trauma, 0.16);
}
const wideNow = () => 1 + Math.min(1.5, Math.max(0, spot.t - 0.5) * 0.42);
let ringR = 0.8;
const PC = { raio: new THREE.Color(0xfff2a8), chuva: new THREE.Color(0x8fd0ff), vento: new THREE.Color(0xe6f4f8), tamanho: new THREE.Color(0xa5e06a), castigo: new THREE.Color(0xff3b30), enchente: new THREE.Color(0x4aa8e8), furacao: new THREE.Color(0xb9bec6), nevasca: new THREE.Color(0xffffff), terremoto: new THREE.Color(0xc98a4b) };
function drawRing(dt) {
  const t = mode === 'hold' ? held : hover, P = TUDO.find((o) => o.id === power);
  const c = mode === 'lift' ? RC.lift : mode === 'dig' ? RC.dig : power !== 'mexer' ? PC[power] : t ? RC.thing : RC.free;
  const r = mode === 'lift' ? 4.3 * 0.8 * TUNE.pincel.v * wideNow() : mode === 'dig' ? 2.3 * 0.8 * TUNE.pincel.v * wideNow() : t ? t.r + 0.55 : P.raio || 0.6;
  ringR += (r - ringR) * (1 - Math.exp(-dt * 20));
  const o = t ? t.pos : ground, w = 0.045 + cam.dist * 0.0022, k = game.rival && game.rival.tele;
  setRing(ring, o.x, o.z, ringR, w); ring.material.color.copy(c); ring.visible = playing && !game.over;
  danger.visible = !!k;
  if (k) { const q = 1 - k.t / 1.5; setRing(danger, k.x, k.z, k.r * (1.9 - 0.9 * q), w * (0.8 + q * 1.2)); }
}

// ---------- laço principal ----------
const perf = { cpu: 0, frame: 16.7, worst: 0, n: 0, slow: 0, ratio: leve ? 0.5 : Math.min(devicePixelRatio, 1.5), leve, since: 0 };
// do que menos se nota ao que mais se nota
const CORTES = leve ? [() => { perf.ratio = 0.4; }] : [
  () => { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; },
  () => { perf.ratio *= 0.8; }, () => { perf.ratio = Math.min(perf.ratio, 0.64); }, () => { sun.castShadow = false; }, () => { perf.ratio = 0.5; }];
function resize() {
  renderer.setPixelRatio(perf.ratio); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  fx.mat.uniforms.uScale.value = innerHeight * perf.ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
}
addEventListener('resize', resize); resize();

const K = (h) => new THREE.Color(h), flashSky = K(0xffffff), DUSKL = K(0xff9a5a);
const DAYL = { hemi: K(0xdcefff), ground: K(0x9a8560), sun: K(0xfff0d2) }, NIGHTL = { hemi: K(0x7f95e0), ground: K(0x3a3a66), sun: K(0x9db4ff), sky: K(0x1b2450) };
let prev = performance.now(), time = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const t0 = performance.now(), raw = (now - prev) / 1000; prev = now;
  step(clamp(raw, 0.001, 1 / 24));
  measure(raw * 1000, performance.now() - t0);
}
function step(dt) {
  if (freeze > 0) { freeze -= dt; dt *= 0.06; }
  if (game.paused) dt = Math.min(dt, 0.0008);
  time += dt;
  moveCamera(dt);
  updateHand(dt);
  batch.begin();
  // a vítima pende um pouco à frente dos dedos, para nunca sumir atrás da mão
  const front = held && showHand ? 0.18 + held.r * 0.5 : 0;
  game.aim.copy(ground); game.update(dt); guide.update(dt);
  game.powers.update(dt, casting && casting.id, casting && casting.side, ground);
  things.update(dt, tmp.set(hand.pos.x + Math.sin(cam.yaw) * front, hand.pos.y, hand.pos.z + Math.cos(cam.yaw) * front));
  terrain.update(dt, time);
  hand.draw(dt, cam.yaw, 0.72 + cam.dist * 0.0125);
  things.draw(batch, hover, dt);
  game.draw(batch, time);
  fx.update(dt, batch);
  batch.end();
  shakeCamera(time);
  const f = fx.flash * fx.flash, n = game.dark, flick = Math.sin(time * 21) * 2 + Math.sin(time * 13.7) * 2;
  hemi.intensity = 1.65 - n * 0.75 + f * 3.5; hemi.color.copy(DAYL.hemi).lerp(NIGHTL.hemi, n); hemi.groundColor.copy(DAYL.ground).lerp(NIGHTL.ground, n);
  sun.intensity = 2.9 - n * 2.0; sun.color.copy(DAYL.sun).lerp(n < 0.5 ? DUSKL : NIGHTL.sun, n < 0.5 ? n * 1.6 : Math.min(1, n * 1.3));
  skyNow.copy(SKY).lerp(NIGHTL.sky, n).lerp(flashSky, f * 0.7);
  const wu = terrain.waterMat.uniforms; wu.uFlash.value = f; wu.uNight.value = n; wu.uSky.value.copy(skyNow); fx.mat.uniforms.uDim.value = 1 - n * 0.6;
  fireLight.position.set(things.fire.x, things.fire.y + 1.4 + n, things.fire.z); fireLight.distance = 14 + n * 12;
  fireLight.intensity = things.fireLit ? 14 + n * 75 + flick * (1 + n * 2) : 0;
  const R = game.rival; rivalLight.intensity = R ? 30 : 0; if (R) rivalLight.position.set(R.pos.x, R.pos.y + 3, R.pos.z + 2.5);
  ui.update(dt, game, camera, { DAYS, DAY, NIGHT });
  guide.draw(camera, mouse);
  renderer.render(scene, camera);
}
function measure(ms, cpu) {
  if (ms > 250) return;                                   // voltou de aba escondida
  perf.cpu += (cpu - perf.cpu) * 0.05; perf.frame += (ms - perf.frame) * 0.05; perf.worst = Math.max(perf.worst, ms);
  if (++perf.n % 30 === 0) {
    $('perf').textContent = `${(1000 / perf.frame).toFixed(0)} fps · CPU ${perf.cpu.toFixed(1)} ms · pior quadro ${perf.worst.toFixed(0)} ms · ${renderer.info.render.calls} desenhos · ${(renderer.info.render.triangles / 1000).toFixed(0)} mil tri · escala ${perf.ratio.toFixed(2)}`;
    perf.worst = 0;
  }
  // máquina fraca: depois de 1,5 s abaixo de 48 quadros por segundo, corta qualidade; muito lenta, corta em dobro
  perf.since = perf.frame > 21 ? perf.since + ms : 0;
  if (perf.since > 1500 && CORTES.length) { perf.since = 0; CORTES.shift()(); if (perf.frame > 40 && CORTES.length) CORTES.shift()(); resize(); }
}
window.__jogo = { step, game, ui, guide, setPower, get casting() { return casting; }, terrain, things, hand, fx, cam, perf, camera, renderer, TUNE, get mode() { return mode; } };
requestAnimationFrame(frame);
