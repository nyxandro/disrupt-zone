/**
 * Удары по площади. Разметка ложится клетками на настоящий пол — на ступени, мостки и края, над пропастью висит в воздухе;
 * по кромке стоит невысокий занавес света, чтобы её было видно и сбоку. Заливка доходит до края ровно к удару.
 */
import * as THREE from 'three';
import { TICK_RATE } from '../../../shared/config';
import type { FxEvent, V3 } from '../../../shared/protocol';
import type { Style } from '../../fx/particles';
import { S } from '../../fx/styles';
import { artTexture, print } from './art';
import { K } from './sheets';
import { BLAZE, R, rnd, v3, type Shop } from './shop';
import { CELL_FRAG, CELL_VERT, SLOTS, WAVE_FRAG, WAVE_VERT } from './strikeShader';
import { hue } from './theme';

type Event = Extract<FxEvent, { k: 'strike' }>;
const SHAPES = { circle: 0, ring: 1, box: 2, cone: 3 } as const;
/** Узор, цвет разметки и цвет всплеска. Неизвестный вид рисуется как slam: сценарий волен придумывать свои. */
const SKINS = {
  slam: { pattern: 0, color: '#ff4a22' }, shock: { pattern: 1, color: '#25c4ff' }, fire: { pattern: 2, color: '#ff7a14' }, stamp: { pattern: 3, color: '#ff2438' }, coins: { pattern: 4, color: '#ffb412' },
  ice: { pattern: 5, color: '#5fc8ff' }, water: { pattern: 6, color: '#2f8dff' }, code: { pattern: 7, color: '#27e86a' }, laser: { pattern: 8, color: '#ff1f4a' },
} as const;
type SkinName = keyof typeof SKINS;
export const STRIKE_LOOKS = Object.keys(SKINS) as SkinName[];

/** Высота бегущей волны: чуть ниже прыжка, но явно выше ступеньки. */
const WAVE_H = 0.72;
/** Сколько секунд гаснет след. */
const FADE = 1.1;
/** Насколько выше и ниже точки удара ищем пол под клеткой, м. */
const ABOVE = 1.1, BELOW = 1.6;
const CELLS = 7000, WAVES = 10;

interface Live { e: Event; look: SkinName; age: number; delay: number; life: number; hit: boolean; slot: number; cells: Float32Array; color: THREE.Color }

export class Strikes {
  readonly group = new THREE.Group();
  private readonly list: Live[] = [];
  private readonly time: THREE.IUniform<number> = { value: 0 };
  private readonly a = Array.from({ length: SLOTS }, () => new THREE.Vector4()); private readonly b = Array.from({ length: SLOTS }, () => new THREE.Vector4()); private readonly c = Array.from({ length: SLOTS }, () => new THREE.Vector4()); private readonly tint = Array.from({ length: SLOTS }, () => new THREE.Color());
  private readonly cell = new THREE.InstancedBufferAttribute(new Float32Array(CELLS * 4), 4); private readonly owner = new THREE.InstancedBufferAttribute(new Float32Array(CELLS), 1);
  private readonly from = new THREE.InstancedBufferAttribute(new Float32Array(WAVES * 4), 4); private readonly run = new THREE.InstancedBufferAttribute(new Float32Array(WAVES * 4), 4); private readonly wtint = new THREE.InstancedBufferAttribute(new Float32Array(WAVES * 3), 3);
  private readonly floor: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly wave: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private dirty = false;

  constructor(private readonly s: Shop) {
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), ink = print('ОТКАЗ'), blend = { transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide } as const;
    g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position')); g.setAttribute('aCell', this.cell); g.setAttribute('aId', this.owner); g.instanceCount = 0;
    this.floor = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...blend, uniforms: { uTime: this.time, uArt: { value: artTexture() }, uPrint: { value: new THREE.Vector4(ink.u0, ink.v0, ink.u1 - ink.u0, ink.v1 - ink.v0) }, uA: { value: this.a }, uB: { value: this.b }, uC: { value: this.c }, uTint: { value: this.tint } }, vertexShader: CELL_VERT, fragmentShader: CELL_FRAG }));
    this.wave = new THREE.Mesh(waveGeometry([['aFrom', this.from], ['aRun', this.run], ['aTint', this.wtint]]), new THREE.ShaderMaterial({ ...blend, depthWrite: true, uniforms: { uTime: this.time }, vertexShader: WAVE_VERT, fragmentShader: WAVE_FRAG }));
    for (const [m, order] of [[this.floor, 8], [this.wave, 9]] as const) { m.frustumCulled = false; m.renderOrder = order; this.group.add(m); }
    this.floor.name = 'strikes'; this.wave.name = 'waves';
  }

  add(e: Event): void {
    this.cancel(e.id);
    // Мест хватает с запасом; если нет — уступает самый старый след.
    if (this.list.length >= SLOTS) this.list.shift();
    let slot = 0; while (this.list.some((x) => x.slot === slot)) slot++;
    const look: SkinName = Object.hasOwn(SKINS, e.look) ? (e.look as SkinName) : 'slam';
    this.list.push({ e, look, age: 0, delay: e.delay / TICK_RATE, life: e.life / TICK_RATE, hit: false, slot, cells: this.drape(e), color: hue(SKINS[look].color) });
    this.dirty = true;
  }
  cancel(id: number): void { const i = this.list.findIndex((x) => x.e.id === id); if (i >= 0) { this.list.splice(i, 1); this.dirty = true; } }
  clear(): void { this.list.length = 0; this.dirty = true; }

  /** Разложить площадь удара по полу: у каждой клетки своя высота, без пола под ней — отрицательный размер. */
  private drape(e: Event): Float32Array {
    const [x, y, z] = e.p, pad = 0.25, r = e.r + pad, fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), sx = Math.cos(e.yaw), sz = -Math.sin(e.yaw), corners: [number, number][] = e.shape === 'box' ? [-1, 1].flatMap((q) => [-pad, r].map((f): [number, number] => [fx * f + sx * q * (e.w / 2 + pad), fz * f + sz * q * (e.w / 2 + pad)])) : [[-r, -r], [r, r]];
    const x0 = Math.min(...corners.map((c) => c[0])), x1 = Math.max(...corners.map((c) => c[0])), z0 = Math.min(...corners.map((c) => c[1])), z1 = Math.max(...corners.map((c) => c[1])), size = Math.max(0.4, Math.sqrt(((x1 - x0) * (z1 - z0)) / 620)), nx = Math.ceil((x1 - x0) / size), nz = Math.ceil((z1 - z0) / size), half = size * 0.72, out: number[] = [];
    const { world } = this.s;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cx = x0 + (i + 0.5) * size, cz = z0 + (j + 0.5) * size, ahead = cx * fx + cz * fz, side = cx * sx + cz * sz, d = Math.hypot(cx, cz);
      if (e.shape === 'box' ? Math.abs(side) > e.w / 2 + pad + half || ahead < -pad - half || ahead > r + half : d > r + half) continue;
      if (e.shape === 'cone' && d > half * 2 && (Math.abs(Math.atan2(side, ahead)) - e.w / 2) * d > pad + half) continue;
      // Верх под самой высокой из пяти точек: клетка на краю ступени ложится на неё, а не тонет.
      let top = -Infinity;
      for (const [u, v] of PROBE) { const h = world.ray(x + cx + u * size, y + ABOVE, z + cz + v * size, 0, -1, 0, ABOVE + BELOW, true); if (h) top = Math.max(top, y + ABOVE - h.t); }
      out.push(x + cx, (top === -Infinity ? y : top) + 0.025, z + cz, top === -Infinity ? -size : size);
    }
    return new Float32Array(out);
  }

  update(dt: number, t: number): void {
    this.time.value = t % 600;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const x = this.list[i]; x.age += dt;
      if (!x.hit && x.age >= x.delay) { x.hit = true; this.land(x); }
      if (x.age > x.delay + (x.e.shape === 'ring' ? Math.max(FADE, x.life) : FADE)) { this.list.splice(i, 1); this.dirty = true; }
    }
    if (this.dirty) this.upload();
    let w = 0;
    for (const x of this.list) {
      const { e, slot } = x, after = x.age - x.delay;
      this.a[slot].set(e.p[0], e.p[1], e.p[2], e.yaw); this.b[slot].set(SHAPES[e.shape], e.r, e.r2, e.w); this.c[slot].set(x.delay > 0 ? Math.min(1, x.age / x.delay) : 1, x.hit ? after : -1, SKINS[x.look].pattern, (e.id * 0.618) % 1); this.tint[slot].copy(x.color);
      if (!x.hit) this.curtain(x, t);
      else if (e.shape === 'ring' && after < x.life && w < WAVES) { const f = after / x.life, r = e.r + (e.r2 - e.r) * f; this.from.setXYZW(w, e.p[0], e.p[1], e.p[2], SKINS[x.look].pattern); this.run.setXYZW(w, r, WAVE_H, f, (e.id * 0.618) % 1); this.wtint.setXYZ(w, x.color.r, x.color.g, x.color.b); w++; this.spume(x, r, dt); const g = (r + 0.62) * 2; this.s.light.floor(K.ripple, e.p[0], e.p[1] + 0.05, e.p[2], g, g, 0, x.color, 1.5, 0.8 * (1 - f)); }
    }
    this.wave.geometry.instanceCount = w; if (w) this.from.needsUpdate = this.run.needsUpdate = this.wtint.needsUpdate = true;
  }
  private upload(): void {
    this.dirty = false; let n = 0;
    for (const x of this.list) { const m = Math.min(x.cells.length / 4, CELLS - n); (this.cell.array as Float32Array).set(x.cells.subarray(0, m * 4), n * 4); (this.owner.array as Float32Array).fill(x.slot, n, n + m); n += m; }
    this.floor.geometry.instanceCount = n; this.cell.clearUpdateRanges(); this.owner.clearUpdateRanges(); if (n) { this.cell.addUpdateRange(0, n * 4); this.owner.addUpdateRange(0, n); this.cell.needsUpdate = this.owner.needsUpdate = true; }
  }

  /** Занавес света по кромке: растёт вместе с заливкой. */
  private curtain(x: Live, t: number): void {
    const { e } = x, { light } = this.s, k = x.delay > 0 ? Math.min(1, x.age / x.delay) : 1, h = 0.22 + 0.5 * k, a = 0.3 + 0.35 * k + (k > 0.8 ? 0.2 * Math.sin(t * 46) : 0), y = e.p[1] + h / 2;
    const wall = (ax: number, az: number, bx: number, bz: number) => { O.set(e.p[0] + (ax + bx) / 2, y, e.p[2] + (az + bz) / 2); X.set(bx - ax, 0, bz - az); light.plane(K.column, O, X, Y.set(0, h, 0), x.color, 1.2, a, 2, 1, 0.55, 1); };
    const fwd = (f: number, q: number): [number, number] => [-Math.sin(e.yaw) * f + Math.cos(e.yaw) * q, -Math.cos(e.yaw) * f - Math.sin(e.yaw) * q];
    if (e.shape === 'box') { const c = [fwd(0, -e.w / 2), fwd(e.r, -e.w / 2), fwd(e.r, e.w / 2), fwd(0, e.w / 2)]; for (let i = 0; i < 4; i++) wall(...c[i], ...c[(i + 1) % 4]); return; }
    const arc = e.shape === 'cone' ? e.w : Math.PI * 2, n = Math.max(6, Math.min(26, Math.round((arc * e.r) / 0.9))), at = (i: number) => { const q = (i / n - 0.5) * arc; return fwd(Math.cos(q) * e.r, Math.sin(q) * e.r); };
    for (let i = 0; i < n; i++) wall(...at(i), ...at(i + 1));
    if (e.shape === 'cone') { wall(0, 0, ...at(0)); wall(0, 0, ...at(n)); }
  }

  /** Точка внутри площади удара, смещённая от его центра. */
  private inside(e: Event): [number, number] {
    if (e.shape === 'box') { const f = Math.random() * e.r, q = R(e.w / 2); return [-Math.sin(e.yaw) * f + Math.cos(e.yaw) * q, -Math.cos(e.yaw) * f - Math.sin(e.yaw) * q]; }
    const arc = e.shape === 'cone' ? e.w : Math.PI * 2, q = R(arc / 2), d = Math.sqrt(Math.random()) * e.r;
    return [-Math.sin(e.yaw) * Math.cos(q) * d + Math.cos(e.yaw) * Math.sin(q) * d, -Math.cos(e.yaw) * Math.cos(q) * d - Math.sin(e.yaw) * Math.sin(q) * d];
  }
  private land(x: Live): void {
    const { e, look } = x, { motes: m, light } = this.s, [px, py, pz] = e.p, area = e.shape === 'box' ? e.r * e.w : e.shape === 'cone' ? (e.r * e.r * e.w) / 2 : Math.PI * e.r * e.r, n = Math.min(60, 10 + area * 1.1), far = light.eye.distanceTo(O.set(px, py, pz)) > 70; if (far) return;
    m.floor = py + 0.02; const fling = (s: Style, count: number, up: number, out: number, scale = 1) => { for (let i = Math.round(count * m.amount); i > 0; i--) { const [dx, dz] = this.inside(e), d = Math.hypot(dx, dz) || 1; m.emit(s, px + dx, py + 0.08, pz + dz, (dx / d) * out + R(out * 0.4), rnd(0.4, 1) * up, (dz / d) * out + R(out * 0.4), scale); } };
    const mid: V3 = e.shape === 'box' ? [px - Math.sin(e.yaw) * e.r * 0.5, py, pz - Math.cos(e.yaw) * e.r * 0.5] : [px, py, pz];
    if (e.shape !== 'box' && e.shape !== 'cone') m.dye(m.flat(S.shockFlat, mid[0], py + 0.08, mid[2], 0, 1, 0, e.r * 2.5), x.color, 1.6);
    m.dye(m.emit(S.glowSlow, mid[0], py + 0.5, mid[2], 0, 0, 0, Math.min(8, 1.2 + e.r * 0.8), 0.4), x.color, 1.3);
    switch (look) {
      case 'slam': fling(S.dust, n * 0.9, 1.8, 3, 3); fling(S.chunk, n * 0.7, 8, 2.4, 1.9); fling(S.sparkFar, n * 0.25, 7, 4); break;
      case 'shock': fling(S.sparkCyan, n, 6, 3, 1.7); this.bolts(e, 7, x.color); break;
      case 'fire': fling(BLAZE, n * 0.8, 4, 1.2, 1.9); fling(S.sparkFar, n * 0.5, 9, 2); fling(S.smoke, n * 0.12, 2.5, 1, 1.4); break;
      case 'stamp': fling(S.dust, n * 0.5, 1.4, 3, 2.6); fling(S.confetti, n * 0.8, 5, 2.6, 2); break;
      case 'coins': fling(S.coin, n * 1.2, 9, 2.4, 1.7); fling(S.twinkle, n * 0.5, 4, 2, 1.6); break;
      case 'ice': fling(S.shard, n * 1.1, 8, 2.6, 1.9); fling(S.mist, n * 0.4, 1.4, 2, 3); break;
      case 'water': fling(S.waterDrop, n * 1.3, 9, 2.4, 2.4); fling(S.waterCrown, n * 0.25, 1, 1, 3); fling(S.mist, n * 0.3, 1.6, 1.6, 2.6); break;
      case 'code': fling(S.bytes, n * 0.8, 6, 2, 1.9); fling(S.pixelGlow, n * 0.7, 5, 2.4, 1.8); break;
      case 'laser': fling(S.spark, n, 7, 2.6, 1.5); fling(S.smoke, n * 0.1, 2, 0.6); for (let i = 0; i < Math.min(9, 2 + area * 0.25); i++) { const [dx, dz] = this.inside(e); m.dye(m.segment(S.spawnBeam, px + dx, py, pz + dz, px + dx, py + 7, pz + dz, 0.4), x.color, 2.4); } break;
    }
    m.floor = -1e6;
  }
  private bolts(e: Event, n: number, c: THREE.Color): void { for (let i = 0; i < n; i++) { const [ax, az] = this.inside(e), [bx, bz] = this.inside(e); this.s.motes.dye(this.s.motes.segment(S.railBolt, e.p[0] + ax, e.p[1] + 0.1, e.p[2] + az, e.p[0] + (ax + bx) / 2 + R(0.6), e.p[1] + rnd(0.9, 2.6), e.p[2] + (az + bz) / 2 + R(0.6), 1.5), c, 2); } }

  /** Брызги с гребня: только на ближней к глазу дуге, вдали их всё равно не видно. */
  private spume(x: Live, r: number, dt: number): void {
    const { motes: m, light } = this.s, { e, look } = x, [px, py, pz] = e.p, base = Math.atan2(light.eye.z - pz, light.eye.x - px), style: Style = look === 'fire' ? BLAZE : look === 'shock' ? S.sparkCyan : look === 'water' ? S.waterDrop : look === 'ice' ? S.shard : look === 'code' ? S.bytes : look === 'coins' ? S.coin : S.dust, speed = (e.r2 - e.r) / Math.max(0.1, x.life), wide = Math.min(Math.PI, 14 / Math.max(1, r));
    m.floor = py + 0.02; for (let i = Math.floor(70 * m.amount * dt + Math.random()); i > 0; i--) { const q = (Number.isNaN(base) ? 0 : base) + R(wide), c = Math.cos(q), s = Math.sin(q), low = Math.random() < 0.4; m.emit(style, px + c * r, py + (low ? 0.08 : WAVE_H * 0.9), pz + s * r, c * speed * 0.6 + R(0.6), rnd(0.5, 2.6), s * speed * 0.6 + R(0.6), style === S.dust ? 2.2 : 1.3); } m.floor = -1e6;
  }

  dispose(): void { for (const m of [this.floor, this.wave]) { m.geometry.dispose(); m.material.dispose(); } }
}
const O = v3(), X = v3(), Y = v3();
const PROBE = [[0, 0], [-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]] as const;

/** Гребень: точки [вперёд от фронта, высота]. aSide — сдвиг наружу и наклон поверхности. */
const CREST = [[-0.95, 0], [-0.62, 0.14], [-0.34, 0.4], [-0.12, 0.74], [0.04, 0.95], [0.18, 1], [0.26, 0.88], [0.22, 0.66], [0.18, 0.4], [0.24, 0.16], [0.38, 0]] as const;
function waveGeometry(extra: readonly (readonly [string, THREE.InstancedBufferAttribute])[]): THREE.InstancedBufferGeometry {
  const N = 128, M = CREST.length, pos: number[] = [], side: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) CREST.forEach(([d, y], j) => { const a = CREST[Math.max(0, j - 1)], b = CREST[Math.min(M - 1, j + 1)], tilt = Math.atan2(b[1] - a[1], b[0] - a[0]); pos.push(i / N, j / (M - 1), y); side.push(d, -Math.sin(tilt)); if (i && j) { const o = i * M + j; idx.push(o - M - 1, o - 1, o - M, o - M, o - 1, o); } });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 2)); g.setIndex(idx);
  for (const [n, a] of extra) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0;
  return g;
}
