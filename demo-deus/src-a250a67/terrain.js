// Terreno (mapa de alturas) e água (equações de águas rasas, forma inercial local).
import * as THREE from 'three';

export const N = 160;            // células por lado
export const V = N + 1;          // vértices por lado
export const SIZE = 100;         // tamanho do mundo
export const D = SIZE / N;       // tamanho da célula
export const HALF = SIZE / 2;
const COUNT = V * V;
const BL = 8, BN = Math.ceil(V / BL), CALM = 0.006;   // blocos da água: lado, quantos por eixo, vazão que conta como parada
const MIN_H = -9, MAX_H = 26;

export const VILLAGE = { x: 10, z: 8 };
export const SPRING = { x: -19, z: -19 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function hash(x, z) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3) * 0.15;

// Leito inicial do rio, da nascente ao mar: [x, z, altura do leito]
const RIVER = [[-19, -19, 6.6], [-12, -11, 3.7], [-7, -1, 2.0], [-7, 10, 1.1], [-3, 22, 0.2], [1, 34, -1.0], [3, 46, -3]];

function riverBed(x, z) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i], b = RIVER[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
    const px = a[0] + dx * t - x, pz = a[1] + dz * t - z;
    const v = a[2] + (b[2] - a[2]) * t + (px * px + pz * pz) * 0.28;
    if (v < best) best = v;
  }
  return best;
}

export class Terrain {
  constructor(leve) {
    this.leve = leve;
    this.h = new Float32Array(COUNT);      // altura do solo
    this.w = new Float32Array(COUNT);      // lâmina d'água
    this.qx = new Float32Array(COUNT);     // vazão entre i e i+1
    this.qz = new Float32Array(COUNT);     // vazão entre i e i+V
    this.k = new Float32Array(COUNT);
    this.loose = new Float32Array(COUNT);  // terra recém-mexida
    this.wet = new Float32Array(COUNT);
    this.snap = new Float32Array(COUNT);   // alturas no começo do gesto
    this.box = null;                       // região onde a terra ainda escorrega
    this.boxTime = 0;
    this.dirty = true;
    this.peak = new Float32Array(BN * BN); this.span = []; this.beat = 0; this.stale = 0;
    this.acc = 0;
    this.tick = 0;
    this.generate();
    for (let i = 0; i < 1500; i++) this.stepWater(1 / 60);
    this.drainPuddles();
    for (let i = 0; i < COUNT; i++) this.wet[i] = this.w[i] > 0.03 ? 1 : 0;
    this.buildMeshes();
  }

  generate() {
    for (let z = 0; z < V; z++) for (let x = 0; x < V; x++) {
      const wx = x * D - HALF, wz = z * D - HALF, i = z * V + x;
      const r = Math.hypot(wx, wz) / HALF + (fbm(wx * 0.06 + 9, wz * 0.06 + 3) - 0.5) * 0.35;
      const land = 1 - smooth(0.68, 0.94, r);
      let h = 2.7 + fbm(wx * 0.07 + 40, wz * 0.07 + 17) * 2.6;
      const m = Math.hypot(wx + 24, wz + 25);
      h += Math.exp(-(m * m) / 150) * (8.5 + fbm(wx * 0.16, wz * 0.16) * 5);
      const m2 = Math.hypot(wx - 27, wz + 20);
      h += Math.exp(-(m2 * m2) / 70) * 3.6;
      const v = smooth(15, 7, Math.hypot(wx - VILLAGE.x, wz - VILLAGE.z));
      h += (3.3 - h) * v * 0.9;
      h = -4 + (h + 4) * land;
      this.h[i] = Math.min(h, riverBed(wx, wz));
      this.w[i] = Math.max(0, -this.h[i]);
    }
  }

  /** Depois do aquecimento, só fica a água ligada ao mar ou à nascente. */
  drainPuddles() {
    const seen = new Uint8Array(COUNT), spring = Math.round((SPRING.z + HALF) / D) * V + Math.round((SPRING.x + HALF) / D), stack = [0, spring]; seen[0] = seen[spring] = 1;
    while (stack.length) {
      const i = stack.pop(), x = i % V;
      for (const j of [x > 0 ? i - 1 : -1, x < N ? i + 1 : -1, i - V, i + V]) if (j >= 0 && j < COUNT && !seen[j] && this.w[j] > 0.004) { seen[j] = 1; stack.push(j); }
    }
    for (let i = 0; i < COUNT; i++) if (!seen[i]) this.w[i] = 0;
  }

  // ---------- consultas ----------
  sample(a, x, z) {
    const gx = clamp((x + HALF) / D, 0, N - 0.001), gz = clamp((z + HALF) / D, 0, N - 0.001);
    const xi = gx | 0, zi = gz | 0, u = gx - xi, v = gz - zi, i = zi * V + xi;
    return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (a[i + V] * (1 - u) + a[i + V + 1] * u) * v;
  }
  height(x, z) { return this.sample(this.h, x, z); }
  depth(x, z) { return this.sample(this.w, x, z); }
  /** Solo ou superfície da água, o que estiver por cima. */
  surface(x, z) {
    if (Math.abs(x) > HALF || Math.abs(z) > HALF) return 0;
    const d = this.sample(this.w, x, z);
    return this.height(x, z) + (d > 0.04 ? d : 0);
  }
  normal(x, z, out) {
    const e = D;
    return out.set(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize();
  }
  flow(x, z, out) {
    const d = Math.max(0.08, this.sample(this.w, x, z));
    return out.set(this.sample(this.qx, x, z) / d, 0, this.sample(this.qz, x, z) / d);
  }
  /** Primeiro ponto do raio que fica a `lift` acima da superfície. */
  raycast(o, d, lift, out) {
    let t = 0, prev = 0;
    for (let i = 0; i < 700; i++) {
      const y = o.y + d.y * t, x = o.x + d.x * t, z = o.z + d.z * t;
      if (y < this.surface(x, z) + lift) {
        let a = prev, b = t;
        for (let k = 0; k < 12; k++) {
          const m = (a + b) / 2;
          if (o.y + d.y * m < this.surface(o.x + d.x * m, o.z + d.z * m) + lift) b = m; else a = m;
        }
        t = b;
        break;
      }
      prev = t;
      t += 0.35;
    }
    out.set(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
    out.x = clamp(out.x, -HALF + 2, HALF - 2);
    out.z = clamp(out.z, -HALF + 2, HALF - 2);
    return out;
  }

  // ---------- escultura ----------
  beginStroke() { this.snap.set(this.h); }

  area(x, z, r) {
    return [
      clamp(Math.floor((x - r + HALF) / D), 2, N - 2), clamp(Math.ceil((x + r + HALF) / D), 2, N - 2),
      clamp(Math.floor((z - r + HALF) / D), 2, N - 2), clamp(Math.ceil((z + r + HALF) / D), 2, N - 2)];
  }

  touch(a) {
    this.wake(a);
    this.dirty = true;
    this.boxTime = 1.6;
    const p = 6, b = this.box;
    const n = [Math.max(2, a[0] - p), Math.min(N - 2, a[1] + p), Math.max(2, a[2] - p), Math.min(N - 2, a[3] + p)];
    this.box = b ? [Math.min(b[0], n[0]), Math.max(b[1], n[1]), Math.min(b[2], n[2]), Math.max(b[3], n[3])] : n;
  }

  /**
   * Levanta (dir=1) ou cava (dir=-1). O começo do gesto responde na hora;
   * depois de `quick` unidades a terra fica mais dura de mover.
   */
  sculpt(x, z, r, dir, dt, rate, quick, slow) {
    const a = this.area(x, z, r);
    let moved = 0;
    for (let gz = a[2]; gz <= a[3]; gz++) for (let gx = a[0]; gx <= a[1]; gx++) {
      const dx = gx * D - HALF - x, dz = gz * D - HALF - z;
      const q = 1 - (dx * dx + dz * dz) / (r * r);
      if (q <= 0) continue;
      const i = gz * V + gx, f = q * q;
      const done = (this.h[i] - this.snap[i]) * dir;
      const s = done < quick * f ? rate : slow;
      const nh = clamp(this.h[i] + dir * s * f * dt, MIN_H, MAX_H);
      moved += Math.abs(nh - this.h[i]);
      this.h[i] = nh;
      this.loose[i] = Math.min(1, this.loose[i] + f * dt * 9);
    }
    this.touch(a);
    return moved;
  }

  pour(x, z, r, amount) {
    const a = this.area(x, z, r); this.wake(a);
    for (let gz = a[2]; gz <= a[3]; gz++) for (let gx = a[0]; gx <= a[1]; gx++) {
      const dx = gx * D - HALF - x, dz = gz * D - HALF - z;
      const q = 1 - (dx * dx + dz * dz) / (r * r);
      if (q > 0) this.w[gz * V + gx] += amount * q;
    }
  }

  crater(x, z, r, depth) {
    const a = this.area(x, z, r * 1.7);
    for (let gz = a[2]; gz <= a[3]; gz++) for (let gx = a[0]; gx <= a[1]; gx++) {
      const d = Math.hypot(gx * D - HALF - x, gz * D - HALF - z) / r;
      if (d > 1.7) continue;
      const i = gz * V + gx;
      const p = d < 1 ? -(1 - d * d) : Math.sin((d - 1) / 0.7 * Math.PI) * 0.35;
      this.h[i] = clamp(this.h[i] + p * depth, MIN_H, MAX_H);
      this.loose[i] = Math.max(this.loose[i], 1 - d * 0.5);
    }
    this.touch(a);
  }

  /** Terra solta íngreme demais escorrega para os lados. */
  relax() {
    const [x0, x1, z0, z1] = this.box, h = this.h, L = this.loose;
    const pairs = [[1, 1.0], [V, 1.0], [V + 1, 1.41], [V - 1, 1.41]];
    for (const [o, len] of pairs) {
      const max = 1.55 * D * len;
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
        const i = z * V + x, j = i + o, df = h[i] - h[j];
        if (df > max && L[i] > 0.05) {
          const m = (df - max) * 0.2; h[i] -= m; h[j] += m; if (L[j] < 0.7) L[j] += 0.1;
        } else if (-df > max && L[j] > 0.05) {
          const m = (-df - max) * 0.2; h[j] -= m; h[i] += m; if (L[i] < 0.7) L[i] += 0.1;
        }
      }
    }
    this.dirty = true;
  }

  // ---------- água ----------
  /** Acorda a água de uma região mexida por fora (terra, chuva). */
  wake(a) { for (let z = a[2] / BL | 0; z <= (a[3] / BL | 0); z++) for (let x = a[0] / BL | 0; x <= (a[1] / BL | 0); x++) this.peak[z * BN + x] = 1; }
  /** Trechos de linha [z, x0, x1) a calcular neste passo. */
  spans(full) {
    const P = this.peak, S = this.span; S.length = 0;
    for (let bz = 0; bz < BN; bz++) {
      const on = [];
      for (let bx = 0; bx < BN; bx++) {
        let m = full; for (let b = Math.max(0, bz - 1); !m && b <= Math.min(BN - 1, bz + 1); b++) for (let a = Math.max(0, bx - 1); a <= Math.min(BN - 1, bx + 1); a++) if (P[b * BN + a] > CALM) { m = true; break; }
        if (!m) continue;
        const x0 = bx * BL, x1 = Math.min(V, x0 + BL), l = on.length; if (l && on[l - 1] === x0) on[l - 1] = x1; else on.push(x0, x1);
      }
      for (let z = bz * BL; z < Math.min(V, bz * BL + BL); z++) for (let j = 0; j < on.length; j += 2) S.push(z, on[j], on[j + 1]);
    }
    for (let i = 0; i < P.length; i++) if (!full && P[i] > CALM) P[i] = 0; else if (full) P[i] = 0;
    return S;
  }
  stepWater(dt) {
    const { h, w, qx, qz, k } = this, g = 9.8, fr = g * 0.0036;
    // nascente
    const sx = Math.round((SPRING.x + HALF) / D), sz = Math.round((SPRING.z + HALF) / D);
    for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) w[(sz + z) * V + sx + x] += 0.62 * dt;

    // suaviza com a vazão vizinha e limita a velocidade: evita dentes de serra nas corredeiras
    const face = (q, q0, q1, a, b) => {
      const Ha = h[a] + w[a], Hb = h[b] + w[b];
      const dep = (Ha > Hb ? Ha : Hb) - (h[a] > h[b] ? h[a] : h[b]);
      if (dep < 0.004) return 0;
      const n = (q * 0.8 + (q0 + q1) * 0.1 + dt * g * dep * (Ha - Hb) / D)
        / (1 + dt * fr * Math.abs(q) / (dep * dep * (0.35 + 0.65 * dep)) + dt * 0.12);
      const top = 1.25 * dep * Math.sqrt(g * dep);
      return n > top ? top : n < -top ? -top : n;
    };
    // só os blocos onde a água corre (e os vizinhos); de 30 em 30 passos, o mapa inteiro
    const full = this.beat++ % 30 === 0, S = this.spans(full), L = S.length, peak = this.peak, s = dt / D;
    for (let n = 0; n < L; n += 3) {
      const z = S[n], x1 = S[n + 2], zb = (z / BL | 0) * BN;
      for (let x = S[n + 1], i = z * V + x; x < x1; x++, i++) {
        const a = x < N ? (qx[i] = face(qx[i], x > 0 ? qx[i - 1] : 0, qx[i + 1], i, i + 1)) : 0;
        const b = z < N ? (qz[i] = face(qz[i], z > 0 ? qz[i - V] : 0, qz[i + V], i, i + V)) : 0;
        const m = Math.max(a < 0 ? -a : a, b < 0 ? -b : b), c = zb + (x / BL | 0); if (m > peak[c]) peak[c] = m;
      }
    }
    // ninguém entrega mais água do que tem
    for (let n = 0; n < L; n += 3) {
      const z = S[n], x1 = S[n + 2];
      for (let x = S[n + 1], i = z * V + x; x < x1; x++, i++) {
        let out = 0;
        if (x < N && qx[i] > 0) out += qx[i];
        if (x > 0 && qx[i - 1] < 0) out -= qx[i - 1];
        if (z < N && qz[i] > 0) out += qz[i];
        if (z > 0 && qz[i - V] < 0) out -= qz[i - V];
        out *= s;
        k[i] = out > w[i] ? w[i] / out : 1;
      }
    }
    for (let n = 0; n < L; n += 3) {
      const z = S[n], x1 = S[n + 2];
      for (let x = S[n + 1], i = z * V + x; x < x1; x++, i++) {
        if (x < N && qx[i] !== 0) { const q = (qx[i] *= qx[i] > 0 ? k[i] : k[i + 1]) * s; w[i] -= q; w[i + 1] += q; }
        if (z < N && qz[i] !== 0) { const q = (qz[i] *= qz[i] > 0 ? k[i] : k[i + V]) * s; w[i] -= q; w[i + V] += q; }
      }
    }
    // poças secam; a borda do mapa é mar aberto
    if (full) for (let i = 0; i < COUNT; i++) {
      if (w[i] < 0) w[i] = 0;
      if (h[i] > 0 && w[i] > 0) w[i] = Math.max(0, w[i] - 0.006 * dt * 30);
    }
    for (let i = 0; i < V; i++) for (let b = 0; b < 2; b++) {
      for (const j of [b * V + i, (N - b) * V + i, i * V + b, i * V + N - b]) w[j] = Math.max(0, -h[j]);
    }
  }

  // ---------- malhas ----------
  buildMeshes() {
    const e = this.leve ? 2 : 1, idx = new Uint32Array(N * N * 6 / (e * e));   // no modo leve, malha com metade dos pontos por lado
    let p = 0;
    for (let z = 0; z < N; z += e) for (let x = 0; x < N; x += e) {
      const a = z * V + x, b = a + e, c = a + V * e, d = c + e;
      if ((x + z) / e & 1) idx.set([a, c, b, b, c, d], p); else idx.set([a, c, d, a, d, b], p);
      p += 6;
    }
    const index = new THREE.BufferAttribute(idx, 1);
    const attr = (n) => new THREE.BufferAttribute(new Float32Array(COUNT * n), n).setUsage(THREE.DynamicDrawUsage);
    const bounds = new THREE.Sphere(new THREE.Vector3(), SIZE);

    const g = new THREE.BufferGeometry();
    this.aPos = attr(3); this.aNor = attr(3); this.aMat = attr(2);
    for (let z = 0; z < V; z++) for (let x = 0; x < V; x++) {
      const i = (z * V + x) * 3;
      this.aPos.array[i] = x * D - HALF; this.aPos.array[i + 2] = z * D - HALF;
    }
    g.setAttribute('position', this.aPos); g.setAttribute('normal', this.aNor); g.setAttribute('aMat', this.aMat);
    g.setIndex(index); g.boundingSphere = bounds;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff }); if (this.leve) mat.defines = { LEVE: 1 };
    this.snow = { value: new THREE.Vector4(0, 0, 1, 0) };   // x, z, raio, quanto
    const snow = this.snow;
    mat.onBeforeCompile = (s) => {
      s.uniforms.uSnow = snow;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aMat; varying vec2 vMat; varying vec3 vP; varying vec3 vN2;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vP = position; vN2 = normal;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform vec4 uSnow; varying vec2 vMat; varying vec3 vP; varying vec3 vN2;
          float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
          float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
          vec3 C(float r,float g,float b){ return pow(vec3(r,g,b), vec3(2.2)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          #ifdef LEVE
          float big = vn(vP.xz*.22), med = big, fin = .5;
          #else
          float big = vn(vP.xz*.22), med = vn(vP.xz*.9+7.), fin = vn(vP.xz*4.);
          #endif
          float j = (med-.5)*.6 + (fin-.5)*.12;
          vec3 col = mix(C(.41,.58,.30), C(.60,.70,.37), smoothstep(.35,.7,big+j*.4));
          col *= .97 + .05*fin;
          col = mix(col, C(.90,.82,.60), smoothstep(.95,.55, vP.y + j*.6));
          float steep = normalize(vN2).y;
          col = mix(C(.52,.48,.46)*(.82+.3*med), col, smoothstep(.66,.76, steep + j*.1));
          col = mix(col, C(.93,.93,.95), smoothstep(10.5,11.3, vP.y + j*2.));
          col = mix(col, C(.92,.95,.99), uSnow.w * (1. - smoothstep(uSnow.z*.72, uSnow.z, distance(vP.xz, uSnow.xy) + j*5.)));
          float dirt = smoothstep(.22,.5, vMat.x + j*.35);
          col = mix(col, mix(C(.46,.30,.20), C(.60,.41,.27), smoothstep(.3,.75,fin*.6+med*.4)), dirt);
          col *= 1. - .38*smoothstep(.1,.9, vMat.y);
          diffuseColor.rgb = col;`);
    };
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.receiveShadow = this.mesh.castShadow = true;

    const wg = new THREE.BufferGeometry();
    this.wPos = new THREE.BufferAttribute(new Float32Array(this.aPos.array), 3).setUsage(THREE.DynamicDrawUsage);
    this.wDat = attr(4); this.wSlope = attr(2);
    wg.setAttribute('position', this.wPos); wg.setAttribute('aDat', this.wDat); wg.setAttribute('aSlope', this.wSlope);
    wg.setIndex(index); wg.boundingSphere = bounds;
    this.waterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, defines: this.leve ? { LEVE: 1 } : {},
      uniforms: {
        uT: { value: 0 }, uSun: { value: new THREE.Vector3(0.5, 0.7, 0.3).normalize() },
        uSky: { value: new THREE.Color(0xbfe3f2) }, uFog: { value: new THREE.Vector2(90, 260) }, uFlash: { value: 0 }, uNight: { value: 0 },
      },
      vertexShader: `attribute vec4 aDat; attribute vec2 aSlope;
        varying vec3 vP; varying vec4 vD; varying vec2 vS; varying float vZ;
        void main(){ vD=aDat; vS=aSlope; vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uT,uFlash,uNight; uniform vec3 uSun,uSky; uniform vec2 uFog;
        varying vec3 vP; varying vec4 vD; varying vec2 vS; varying float vZ;
        float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        vec3 C(float r,float g,float b){ return pow(vec3(r,g,b), vec3(2.2)); }
        float fl(vec2 p, vec2 v){ float a=fract(uT*.45), b=fract(uT*.45+.5);
          return mix(vn(p-v*a*2.2), vn(p+17.3-v*b*2.2), abs(a*2.-1.)); }
        void main(){
          float d=vD.x; if(d<=0.) discard;
          vec2 v=vD.yz; float sp=length(v);
          vec2 p=vP.xz*1.3+vec2(uT*.12,uT*.07);
          
          #ifdef LEVE
          float n=fl(p,v), nx=n, nz=n;
          #else
          float n=fl(p,v), nx=fl(p+vec2(.35,0.),v), nz=fl(p+vec2(0.,.35),v);
          #endif
          vec3 N=normalize(vec3(-vS.x+(n-nx)*.9, 1., -vS.y+(n-nz)*.9));
          vec3 E=normalize(cameraPosition-vP);
          float deep=1.-exp(-d*.75);
          vec3 col=mix(C(.38,.78,.78), C(.10,.38,.58), deep);
          col*=.72+.38*max(0.,dot(N,uSun));
          float fr=pow(1.-max(0.,dot(N,E)),4.);
          col=mix(col,uSky,fr*.55);
          col+=pow(max(0.,dot(reflect(-uSun,N),E)),90.)*.8;
          float edge=smoothstep(.20,.05, d+(n-.5)*.22)*smoothstep(0.,.03,d);
          float rush=smoothstep(1.6,4.5,sp)*smoothstep(.46,.62,n);
          float foam=clamp(max(edge*.8,rush),0.,1.);
          col=mix(col,vec3(.93,.98,1.),foam);
          col*=mix(vec3(1.),vec3(.16,.24,.46),uNight);
          col+=uFlash*.25;
          float al=mix(.5,.94,1.-exp(-d*1.3)); al=max(al,foam*.92)*smoothstep(0.,.05,d);
          col=mix(col,uSky,smoothstep(uFog.x,uFog.y,vZ));
          gl_FragColor=vec4(col,al);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.water = new THREE.Mesh(wg, this.waterMat);
    this.water.renderOrder = 1;

    // mar em volta do mapa
    const ring = new THREE.BufferGeometry(), R = 420, H = HALF;
    const pts = [-H, 0, -H, H, 0, -H, H, 0, H, -H, 0, H, -R, 0, -R, R, 0, -R, R, 0, R, -R, 0, R];
    ring.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const dat = []; for (let i = 0; i < 8; i++) dat.push(4, 0, 0, 0);
    ring.setAttribute('aDat', new THREE.Float32BufferAttribute(dat, 4));
    ring.setAttribute('aSlope', new THREE.Float32BufferAttribute(new Array(16).fill(0), 2));
    ring.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7].reverse());
    this.sea = new THREE.Mesh(ring, this.waterMat);
    this.sea.renderOrder = 1;
    this.sea.frustumCulled = false;
    this.uploadTerrain();
    this.uploadWater();
  }

  uploadTerrain() {
    const { h } = this, P = this.aPos.array, Q = this.aNor.array;
    for (let z = 0; z < V; z++) for (let x = 0, i = z * V; x < V; x++, i++) {
      P[i * 3 + 1] = h[i];
      const nx = h[x > 0 ? i - 1 : i] - h[x < N ? i + 1 : i], nz = h[z > 0 ? i - V : i] - h[z < N ? i + V : i], ny = 2 * D;
      const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      Q[i * 3] = nx * l; Q[i * 3 + 1] = ny * l; Q[i * 3 + 2] = nz * l;
    }
    this.aPos.needsUpdate = this.aNor.needsUpdate = true;
    this.uploadMat();
    this.dirty = false;
  }
  uploadMat() {
    const M = this.aMat.array;
    for (let i = 0; i < COUNT; i++) { M[i * 2] = this.loose[i]; M[i * 2 + 1] = this.wet[i]; }
    this.aMat.needsUpdate = true;
  }

  uploadWater() {
    const { h, w, qx, qz } = this, P = this.wPos.array, A = this.wDat.array, S = this.wSlope.array;
    for (let z = 0; z < V; z++) for (let x = 0, i = z * V; x < V; x++, i++) {
      let y;
      const film = w[i] < 0.06;   // filme fino na encosta não conta como superfície do rio
      if (!film) y = h[i] + w[i];
      else {
        // vértice seco: continua o nível dos vizinhos por baixo da terra, para a margem ficar limpa
        let s = 0, c = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          if (x + a < 0 || x + a > N || z + b < 0 || z + b > N) continue;
          const j = i + b * V + a;
          if (w[j] > 0.06) { s += h[j] + w[j]; c++; }
        }
        y = c ? Math.min(h[i] + (s / c > h[i] ? w[i] : -0.015), s / c) : w[i] > 0.012 ? h[i] + w[i] : h[i] - 0.4;
      }
      P[i * 3 + 1] = y;
      const d = w[i] > 0.05 ? w[i] : 0.05;
      A[i * 4] = y - h[i];
      A[i * 4 + 1] = (qx[i] + (x > 0 ? qx[i - 1] : 0)) * 0.5 / d;
      A[i * 4 + 2] = (qz[i] + (z > 0 ? qz[i - V] : 0)) * 0.5 / d;
    }
    for (let z = 1; z < N; z++) for (let x = 1, i = z * V + 1; x < N; x++, i++) {
      const wet = w[i] > 0.012 && w[i - 1] > 0.012 && w[i + 1] > 0.012 && w[i - V] > 0.012 && w[i + V] > 0.012;
      S[i * 2] = wet ? clamp((P[i * 3 + 4] - P[i * 3 - 2]) / (2 * D), -1, 1) : 0;
      S[i * 2 + 1] = wet ? clamp((P[(i + V) * 3 + 1] - P[(i - V) * 3 + 1]) / (2 * D), -1, 1) : 0;
    }
    this.wPos.needsUpdate = this.wDat.needsUpdate = this.wSlope.needsUpdate = true;
  }

  update(dt, time) {
    this.acc = Math.min(this.acc + dt, 2 / 60);   // em máquina lenta a água desacelera, não trava o jogo
    let stepped = false;
    while (this.acc >= 1 / 60) { this.stepWater(1 / 60); this.acc -= 1 / 60; stepped = true; }
    // a forma da água vai à placa em passos alternados; o brilho e a correnteza seguem a cada quadro
    if (stepped && (this.dirty || ++this.stale > 1)) { this.stale = 0; this.uploadWater(); }
    if (this.box) {
      this.wake(this.box); this.relax();
      if ((this.boxTime -= dt) <= 0) this.box = null;
    }
    if (++this.tick % 8 === 0) {
      const { w, wet, loose } = this;
      for (let i = 0; i < COUNT; i++) {
        wet[i] += ((w[i] > 0.02 ? 1 : 0) - wet[i]) * (w[i] > 0.02 ? 0.5 : 0.02);
        if (loose[i] > 0) loose[i] = Math.max(0, loose[i] - 0.13 / 40);
      }
      if (!this.dirty) this.uploadMat();
    }
    if (this.dirty) this.uploadTerrain();
    this.waterMat.uniforms.uT.value = time;
  }
}
