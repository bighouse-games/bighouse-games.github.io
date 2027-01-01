// A cara que o povo dá ao deus: peças do totem, cabeça do rival e enfeites dos fiéis.
import * as THREE from 'three';
const C = (h) => new THREE.Color(h);
const W = C(0xf7f2e8), K = C(0x241c1c), SKIN = C(0xe9b98d), PINK = C(0xe8a5a0), HORN = C(0xe9dcb8), GOLD = C(0xffcf4a), WOOD = C(0x8a5c3a), BARK = C(0x6b4630);
const GREEN = C(0x5a9440), BLUE = C(0x3f8fc9), SKY = C(0xa9dcef), GREY = C(0x8d8a88), RED = C(0xd9503c), ROOF = C(0xb5533c), WALL = C(0xd9bd92), PALE = C(0xdfe9ee), ROSE = C(0xf08aa0), FIRE = C(0xff7a2a), EARTH = C(0x7c5234), NIGHT = C(0x3a3046), KX = C(0x4a3a5c);

const eyes = (B, m, y, z, d = 0.34, s = 0.17) => { for (const x of [-d, d]) { B.add('sphere', m, x, y, z, s, s * 1.15, s * 0.6, W); B.add('sphere', m, x * 0.94, y - 0.01, z + s * 0.45, s * 0.5, s * 0.6, s * 0.35, K); } };

/** Cabeça de ~2 unidades de largura centrada na origem, olhando para +Z. */
export function idol(B, m, act, time = 0) {
  const w = Math.sin(time * 5);
  switch (act) {
    case 'cow':
      B.add('sphere', m, 0, 0, 0, 0.85, 0.75, 0.8, W); B.add('sphere', m, 0, -0.25, 0.72, 0.55, 0.38, 0.3, PINK); B.add('sphere', m, 0.5, 0.3, 0.3, 0.35, 0.35, 0.35, K);
      for (const x of [-1, 1]) { B.add('cone', m, x * 0.6, 0.75, 0, 0.17, 0.65, 0.17, HORN, 0, 0, -x * 0.5); B.add('sphere', m, x * 1.35, 0.15, -0.2, 0.75, 0.12, 0.36, W, 0, 0, x * (0.35 + w * 0.3)); B.add('sphere', m, x * 0.2, -0.22, 1.0, 0.07, 0.09, 0.05, K); }
      eyes(B, m, 0.18, 0.68); break;
    case 'person':
      B.add('sphere', m, 0, 0, 0, 0.8, 0.8, 0.76, SKIN); B.add('sphere', m, 0, 0.32, -0.1, 0.84, 0.6, 0.76, BARK); B.add('sphere', m, 0, -0.35, 0.68, 0.24, 0.24, 0.12, K); eyes(B, m, 0.08, 0.68, 0.32, 0.22);
      for (const x of [-1, 1]) { B.add('capsule', m, x * 1.1, 0.45, 0, 0.15, 0.3, 0.15, SKIN, 0, 0, -x * (0.6 + w * 0.3)); } break;
    case 'bolt':
      B.add('sphere', m, 0, 0, 0, 0.85, 0.85, 0.8, W); B.add('sphere', m, 0, 0, 0.58, 0.48, 0.48, 0.3, GOLD); B.add('sphere', m, 0, 0, 0.8, 0.24, 0.3, 0.14, K);
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; B.add('cone', m, Math.cos(a) * 1.05, Math.sin(a) * 1.05, -0.1, 0.16, 0.55, 0.16, GOLD, 0, 0, a - Math.PI / 2); } break;
    case 'hill':
      B.add('sphere', m, 0, -0.1, 0, 0.95, 0.7, 0.85, EARTH); B.add('cone', m, 0, 0.55, 0, 0.75, 0.8, 0.75, GREEN); eyes(B, m, 0, 0.74, 0.36, 0.18); B.add('sphere', m, 0, -0.38, 0.72, 0.42, 0.1, 0.12, K); break;
    case 'hole':
      B.add('sphere', m, 0, 0, 0, 0.9, 0.9, 0.7, EARTH); B.add('sphere', m, 0, -0.08, 0.42, 0.6, 0.62, 0.34, K); eyes(B, m, 0.66, 0.5, 0.3, 0.18); break;
    case 'river':
      B.add('sphere', m, 0, 0, 0, 0.85, 0.7, 0.8, BLUE); B.add('cone', m, 0, 0.85, -0.1, 0.22, 0.8, 0.6, SKY); eyes(B, m, 0.2, 0.68);
      B.add('capsule', m, 0, -0.55, 0.85, 0.16, 0.35, 0.1, ROSE, 0.5 + w * 0.15); for (const x of [-1, 1]) B.add('sphere', m, x * 0.95, 0, -0.1, 0.45, 0.28, 0.1, SKY, 0, x * 0.5, x * w * 0.3); break;
    case 'rock':
      B.add('rock', m, 0, 0, 0, 0.95, 0.85, 0.85, GREY, 0.3, 0.4); eyes(B, m, 0.1, 0.72); B.add('box', m, 0, 0.36, 0.74, 1.0, 0.13, 0.2, K); break;
    case 'tree':
      B.add('cyl', m, 0, -0.1, 0, 0.62, 1.2, 0.62, BARK); for (const [x, y, z] of [[0, 0.8, 0], [-0.6, 0.55, 0], [0.6, 0.55, 0], [0, 0.6, -0.5]]) B.add('sphere', m, x, y, z, 0.55, 0.45, 0.55, GREEN); eyes(B, m, 0, 0.55, 0.27); B.add('sphere', m, 0, -0.35, 0.58, 0.2, 0.14, 0.1, K); break;
    case 'hut':
      B.add('cyl', m, 0, -0.2, 0, 0.8, 1.0, 0.8, WALL); B.add('cone', m, 0, 0.7, 0, 1.15, 0.9, 1.15, ROOF); eyes(B, m, 0.05, 0.72); B.add('box', m, 0, -0.42, 0.78, 0.42, 0.5, 0.1, K); break;
    case 'rain':
      for (const [x, y, s] of [[0, 0, 0.75], [-0.65, -0.1, 0.55], [0.65, -0.1, 0.55], [0.2, 0.4, 0.5]]) B.add('sphere', m, x, y, 0, s, s * 0.85, s, PALE); eyes(B, m, 0.05, 0.66); for (const x of [-0.32, 0.32]) B.add('sphere', m, x, -0.35 - ((time * 0.8 + x) % 0.5 + 0.5) % 0.5, 0.75, 0.1, 0.16, 0.08, BLUE); break;
    case 'wind':
      B.add('sphere', m, 0, 0, 0, 0.8, 0.75, 0.78, PALE); B.add('sphere', m, 0, -0.05, 0.95, 0.3, 0.3, 0.4, ROSE); eyes(B, m, 0.28, 0.62); for (let i = 0; i < 3; i++) B.add('cyl', m, 0, -0.35 + i * 0.5, -0.05, 1.05 - i * 0.15, 0.07, 1.0 - i * 0.15, SKY, 0.1, 0, w * 0.1); break;
    case 'grow':
      B.add('sphere', m, 0, -0.1, 0, 1.05, 0.95, 0.95, RED); eyes(B, m, 0.35, 0.72, 0.3, 0.16); B.add('sphere', m, 0, -0.35, 0.72, 0.62, 0.32, 0.25, K); for (const x of [-0.35, -0.12, 0.12, 0.35]) B.add('box', m, x, -0.15, 0.92, 0.17, 0.17, 0.08, W); break;
    case 'gentle':
      B.add('sphere', m, 0, 0, 0, 0.85, 0.8, 0.78, ROSE); eyes(B, m, 0.12, 0.66, 0.32, 0.14); B.add('sphere', m, 0, -0.26, 0.72, 0.3, 0.1, 0.1, K); for (const x of [-1, 1]) { B.add('capsule', m, x * 0.9, -0.3, 0.5, 0.18, 0.4, 0.18, ROSE, 1.1, 0, x * (0.7 + w * 0.15)); B.add('sphere', m, x * 0.55, -0.1, 0.62, 0.14, 0.09, 0.07, RED); } break;
    case 'fire':
      B.add('sphere', m, 0, -0.2, 0, 0.8, 0.65, 0.75, FIRE); B.add('cone', m, 0, 0.6, 0, 0.7, 1.3 + w * 0.15, 0.7, FIRE); B.add('cone', m, -0.5, 0.35, 0, 0.35, 0.8 - w * 0.15, 0.35, GOLD); B.add('cone', m, 0.5, 0.35, 0, 0.35, 0.8, 0.35, GOLD); eyes(B, m, -0.1, 0.66); break;
    case 'spark':
      B.add('capsule', m, 0, 0.1, 0, 0.5, 0.55, 0.5, WALL); B.add('sphere', m, 0, 0.95, 0, 0.55, 0.5, 0.55, RED); B.add('cone', m, 0, 1.5, 0, 0.28, 0.6 + w * 0.1, 0.28, GOLD); eyes(B, m, 0.1, 0.46, 0.24, 0.15); break;
    case 'storm':
      for (const [x, y, s] of [[0, 0.1, 0.8], [-0.65, 0, 0.55], [0.65, 0, 0.55]]) B.add('sphere', m, x, y, 0, s, s * 0.85, s, NIGHT); eyes(B, m, 0.25, 0.7); B.add('cyl', m, 0, -0.1, 0.95, 0.16, 0.6, 0.16, GREY, 1.57); B.add('cyl', m, 0, -0.35, 1.2, 0.18, 0.4, 0.18, GREY); B.add('sphere', m, 0, -0.7 - ((time * 1.2) % 0.5), 1.2, 0.13, 0.2, 0.13, BLUE); break;
    case 'breeze':
      B.add('sphere', m, 0, 0, 0, 0.82, 0.78, 0.78, GREEN); eyes(B, m, 0.2, 0.66); B.add('sphere', m, 0, -0.25, 0.8, 0.2, 0.2, 0.2, ROSE); for (let i = 0; i < 3; i++) B.add('sphere', m, (i - 1) * 0.25, -0.25, 1.1 + ((time + i * 0.3) % 0.6), 0.1, 0.06, 0.16, W); break;
    case 'shrink':
      B.add('sphere', m, 0, -0.35, 0, 0.5, 0.48, 0.46, ROSE); eyes(B, m, -0.3, 0.38, 0.2, 0.13); B.add('cyl', m, 0, 0.2, 0, 0.75, 0.1, 0.75, KX); B.add('cyl', m, 0, 0.75, 0, 0.5, 1.0, 0.5, KX); break;
    case 'snow':
      B.add('sphere', m, 0, 0, 0, 0.85, 0.8, 0.8, W); for (const x of [-0.32, 0.32]) B.add('box', m, x, 0.05, 0.75, 0.32, 0.06, 0.1, K); B.add('sphere', m, 0, -0.3, 0.74, 0.14, 0.14, 0.1, K); B.add('cone', m, 0.15, 0.9, 0, 0.7, 1.1, 0.7, BLUE, 0, 0, -0.35); B.add('sphere', m, 0.5, 1.4, 0, 0.2, 0.2, 0.2, W); break;
    case 'quake':
      B.add('rock', m, 0, 0.3, 0, 0.95, 0.5, 0.85, EARTH, 0.2); B.add('rock', m, 0, -0.45 - Math.abs(w) * 0.15, 0, 0.95, 0.4, 0.85, EARTH, 0.1, 1); B.add('box', m, 0, -0.08, 0.1, 1.3, 0.25, 1.2, K); eyes(B, m, 0.4, 0.76); break;
    case 'kill':
      B.add('sphere', m, 0, -0.3, 0, 0.7, 0.6, 0.6, SKIN); B.add('capsule', m, 0, 0.65, 0.1, 0.25, 0.6, 0.25, SKIN); B.add('sphere', m, 0, 1.25, 0.28, 0.17, 0.2, 0.08, W); eyes(B, m, -0.2, 0.52); for (const x of [-0.5, 0.5]) B.add('capsule', m, x, 0.1, 0.25, 0.18, 0.15, 0.2, SKIN); break;
    default:
      B.add('sphere', m, 0, 0, 0, 0.8, 0.85, 0.75, NIGHT); eyes(B, m, 0.08, 0.64, 0.3, 0.2);
  }
}

export function plainLog(B, m) { B.add('cyl', m, 0, 0, 0, 0.62, 1.1, 0.62, WOOD); B.add('box', m, 0, 0.12, 0.58, 0.6, 0.1, 0.12, K); B.add('box', m, 0, -0.25, 0.58, 0.3, 0.16, 0.12, K); }

/** Profeta: auréola e cajado, para achar de longe. */
export function prophet(up, hy, time) {
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + time; up('sphere', Math.cos(a) * 0.36, hy + 0.62, Math.sin(a) * 0.36, 0.07, 0.05, 0.07, GOLD); }
  up('cyl', 0.48, 0.1, 0.12, 0.04, 1.5, 0.04, WOOD); up('sphere', 0.48, 0.9, 0.12, 0.12, 0.12, 0.12, GOLD);
}

/** Enfeite na cabeça do aldeão que adotou o dogma. `up` já acompanha o tronco. */
export function accessory(up, act, hy, time) {
  const y = hy + 0.27;
  switch (act) {
    case 'cow': for (const x of [-1, 1]) up('cone', x * 0.2, y - 0.02, 0, 0.07, 0.28, 0.07, HORN, 0, -x * 0.5); break;
    case 'person': for (const x of [-1, 1]) up('sphere', x * 0.42, 0.25, -0.22, 0.3, 0.1, 0.06, W, 0, x * (0.5 + Math.sin(time * 8) * 0.2)); break;
    case 'bolt': up('cone', 0, y + 0.1, 0, 0.1, 0.55, 0.1, GOLD); up('cyl', 0, y - 0.1, 0, 0.27, 0.06, 0.27, GOLD); break;
    case 'hill': up('sphere', 0, 0.02, 0.2, 0.25, 0.24, 0.2, EARTH); up('cone', 0, y, 0, 0.2, 0.22, 0.2, GREEN); break;
    case 'hole': up('cyl', 0, y - 0.07, 0, 0.36, 0.07, 0.36, EARTH); up('cyl', 0, y - 0.03, 0, 0.2, 0.07, 0.2, K); break;
    case 'river': up('cone', 0, y, -0.02, 0.07, 0.36, 0.22, BLUE); break;
    case 'rock': up('rock', 0, y + 0.02, 0, 0.19, 0.17, 0.19, GREY); break;
    case 'tree': up('capsule', 0, y + 0.02, 0, 0.03, 0.1, 0.03, BARK); up('sphere', 0, y + 0.2, 0, 0.19, 0.16, 0.19, GREEN); break;
    case 'hut': up('cone', 0, y + 0.02, 0, 0.42, 0.34, 0.42, ROOF); break;
    case 'rain': for (const x of [-0.14, 0.02, 0.16]) up('sphere', x, y + 0.14 + Math.sin(time * 2) * 0.03, 0, 0.14, 0.11, 0.13, PALE); break;
    case 'wind': up('sphere', 0, hy - 0.05, 0.29, 0.09, 0.09, 0.09, RED); up('cyl', 0, 0.28, 0, 0.27, 0.13, 0.27, SKY); break;
    case 'grow': up('sphere', 0, 0.0, 0.14, 0.34, 0.3, 0.26, RED); break;
    case 'gentle': up('sphere', 0, y, 0, 0.13, 0.13, 0.08, ROSE); up('cyl', 0, y - 0.1, 0, 0.27, 0.05, 0.27, ROSE); break;
    case 'fire': up('cone', 0, y + 0.06 + Math.sin(time * 9) * 0.02, 0, 0.13, 0.36, 0.13, FIRE); break;
    case 'spark': up('capsule', 0, y + 0.08, 0, 0.04, 0.14, 0.04, WALL); up('sphere', 0, y + 0.3, 0, 0.08, 0.09, 0.08, RED); break;
    case 'storm': up('cone', 0, y + 0.1, 0, 0.4, 0.22, 0.4, NIGHT); break;
    case 'breeze': up('cyl', 0, y, 0, 0.3, 0.14, 0.3, W); up('sphere', 0, y + 0.07, 0, 0.25, 0.06, 0.25, FIRE); break;
    case 'shrink': up('cyl', 0, y + 0.18, 0, 0.17, 0.5, 0.17, KX); up('cyl', 0, y - 0.05, 0, 0.32, 0.05, 0.32, KX); break;
    case 'snow': up('cone', 0.05, y + 0.1, 0, 0.25, 0.42, 0.25, BLUE, 0, -0.3); up('sphere', 0.15, y + 0.3, 0, 0.08, 0.08, 0.08, W); break;
    case 'quake': up('rock', -0.1, y, 0, 0.14, 0.12, 0.14, EARTH); up('rock', 0.13, y, 0, 0.12, 0.1, 0.12, GREY); break;
    case 'kill': up('box', 0, y + 0.02, 0.05, 0.3, 0.05, 0.3, K); up('box', 0, 0.12, 0.3, 0.24, 0.24, 0.04, WALL); break;
  }
}
