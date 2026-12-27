/** Следы на стенах и лужи на полу: один InstancedMesh со своим атласом, старые вытесняются и гаснут. */
import * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import { ease } from '../gfx/kit';
import { FONT, INK, TAU, blobPath, packAtlas, radial, seeded, starPath, type AtlasOut, type G, type Sprite } from './draw';
import { ATLAS_SAMPLE } from './particles';
import { atlasTexture } from './atlas';
import { POCK_SPRITES } from './chipArt';
import { coffeeRuns, coffeeSplat } from './coffeeArt';
import { cover, type Reach, type Rect } from './cover';
import { shoeBurn } from './shoeArt';

const W = '#ffffff';
const sq = (n: number, draw: (g: G, w: number, h: number) => void): Sprite => [n, n, draw];

const crack = (g: G, seed: number, r0: number, r1: number, rays: number) => {
  const r = seeded(seed); g.lineCap = 'round'; g.strokeStyle = 'rgba(20,18,34,.85)';
  for (let i = 0; i < rays; i++) {
    let a = (i / rays) * TAU + r() * 0.5, x = 64 + Math.cos(a) * r0, y = 64 + Math.sin(a) * r0;
    const len = r0 + (r1 - r0) * (0.5 + r() * 0.5);
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, y);
    for (let d = r0; d < len; d += 9) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
    g.stroke();
  }
};
/** Лужа: белая маска с ободком, цвет и блеск даёт материал. */
const puddle = (seed: number): Sprite => sq(256, (g) => {
  const r = seeded(seed);
  g.save(); g.translate(0, 0);
  const shapes = [[128, 128, 92, 11], [78 + r() * 30, 86 + r() * 80, 44, 8], [160 + r() * 24, 90 + r() * 70, 48, 8], [100 + r() * 60, 176, 40, 7]] as const;
  const rnd = seeded(seed + 1);
  for (const [lw, c] of [[7, 'rgba(255,255,255,.95)'], [0, 'rgba(226,226,226,.92)']] as const) {
    const q = seeded(seed + 1);
    for (const [x, y, k, n] of shapes) { blobPath(g, x, y, k, n, 0.22, q); if (lw) { g.lineWidth = lw; g.strokeStyle = c; g.stroke(); } g.fillStyle = c; g.fill(); }
  }
  for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = 104 + rnd() * 16; g.fillStyle = 'rgba(240,240,240,.9)'; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + rnd() * 5, 0, TAU); g.fill(); }
  g.restore();
});

const SPRITES = {
  hole: sq(128, (g) => { crack(g, 4, 14, 50, 7); radial(g, 64, 64, 30, [[0, 'rgba(14,12,24,1)'], [0.55, 'rgba(20,18,34,.95)'], [0.75, 'rgba(70,66,90,.6)'], [1, 'rgba(160,156,176,0)']]); radial(g, 58, 56, 9, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); }),
  coinHole: sq(128, (g) => { crack(g, 9, 20, 56, 6); g.lineWidth = 7; g.strokeStyle = '#ffb81c'; g.fillStyle = 'rgba(24,18,30,.95)'; g.beginPath(); g.ellipse(64, 64, 24, 21, 0.4, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#fff2a8'; g.beginPath(); g.ellipse(63, 62, 25, 22, 0.4, 3, 5); g.stroke(); }),
  rainbow: sq(192, (g) => {
    const r = seeded(77), cs = ['#ff4fa3', '#ffd23f', '#7cff5b', '#22d3ee', '#7b3ff2'];
    cs.forEach((c, i) => { g.fillStyle = c; g.globalAlpha = 0.88; blobPath(g, 96 + (r() - 0.5) * 26, 96 + (r() - 0.5) * 26, 68 - i * 12, 11, 0.45, r); g.fill(); });
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 58 + r() * 30; g.fillStyle = cs[(r() * 5) | 0]; g.beginPath(); g.arc(96 + Math.cos(a) * d, 96 + Math.sin(a) * d, 2 + r() * 6, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }),
  railBurn: sq(192, (g) => {
    radial(g, 96, 96, 92, [[0, 'rgba(10,8,20,1)'], [0.3, 'rgba(18,16,34,.95)'], [0.6, 'rgba(30,26,48,.55)'], [1, 'rgba(30,26,48,0)']]);
    const r = seeded(31); g.strokeStyle = 'rgba(14,12,26,.8)'; for (let i = 0; i < 22; i++) { const a = r() * TAU; g.lineWidth = 1.5 + r() * 3; g.beginPath(); g.moveTo(96 + Math.cos(a) * 28, 96 + Math.sin(a) * 28); g.lineTo(96 + Math.cos(a) * (55 + r() * 36), 96 + Math.sin(a) * (55 + r() * 36)); g.stroke(); }
    radial(g, 96, 96, 25, [[0, '#fffbe0'], [0.4, '#ffd23f'], [0.75, '#ff6b35'], [1, 'rgba(255,80,30,0)']]);
  }),
  pixelBurn: sq(256, (g) => {
    const r = seeded(64), n = 16, s = 256 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
      if (r() < d * 1.25 - 0.28) continue;
      g.fillStyle = r() < 0.16 + d * 0.22 ? `hsla(${r() * 360},95%,60%,.95)` : `rgba(${14 + d * 46},${12 + d * 32},${28 + d * 62},${1 - d * 0.35})`;
      g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
    }
  }),
  puddle0: puddle(11), puddle1: puddle(28), puddle2: puddle(73),
  drip: sq(256, (g) => {
    const drips = [[52, 96, 7], [84, 150, 9], [112, 64, 6], [140, 168, 10], [170, 108, 8], [200, 74, 6]] as const;
    for (const [lw, c] of [[7, 'rgba(255,255,255,.95)'], [0, 'rgba(224,224,224,.92)']] as const) {
      const q = seeded(8); g.fillStyle = g.strokeStyle = c;
      const shape = () => { if (lw) { g.lineWidth = lw; g.stroke(); } g.fill(); };
      g.save(); g.translate(128, 62); g.scale(1.9, 1); blobPath(g, 0, 0, 50, 13, 0.3, q); g.restore(); shape();
      for (const [x, len, k] of drips) { g.beginPath(); g.moveTo(x - k * 1.6, 70); g.quadraticCurveTo(x - k * 0.5, 84, x - k * 0.5, 70 + len); g.arc(x, 70 + len, k, Math.PI, 0, true); g.quadraticCurveTo(x + k * 0.5, 84, x + k * 1.6, 70); shape(); }
    }
    for (const [x, len, k] of drips) { g.fillStyle = W; g.beginPath(); g.ellipse(x - 2, 70 + len, k * 0.4, k * 0.6, 0, 0, TAU); g.fill(); }
  }),
  coffee0: sq(512, (g, w) => coffeeSplat(g, w, 19)), coffee1: sq(512, (g, w) => coffeeSplat(g, w, 58)), coffeeRuns,
  dentKeys: sq(192, (g) => {
    crack(g, 13, 8, 30, 5);
    g.save(); g.translate(96, 96); g.rotate(-0.18); g.textAlign = 'center'; g.textBaseline = 'middle';
    ['ЙЦУК', 'ФЫВА', 'ЯЧСМ'].forEach((row, y) => [...row].forEach((c, x) => {
      const px = (x - 1.5) * 38 + y * 5, py = (y - 1) * 38; g.fillStyle = 'rgba(24,22,40,.62)'; g.beginPath(); g.roundRect(px - 16, py - 16, 32, 32, 6); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = `900 19px ${FONT}`; g.fillText(c, px, py + 1);
    })); g.restore();
  }),
  shoeBurn, ...POCK_SPRITES,
  crackBig: sq(128, (g) => { crack(g, 41, 5, 60, 11); radial(g, 64, 64, 16, [[0, INK], [1, 'rgba(27,26,43,0)']]); }),
  confetti: sq(128, (g) => { const r = seeded(3); starPath(g, 64, 64, 6, 1, 1); for (let i = 0; i < 26; i++) { g.save(); g.translate(12 + r() * 104, 12 + r() * 104); g.rotate(r() * 6); g.fillStyle = `hsl(${r() * 360},95%,62%)`; g.fillRect(-6, -3, 12, 6); g.restore(); } }),
} satisfies Record<string, Sprite>;
export type DecalCell = keyof typeof SPRITES;
/** Дырки от пуль лежат в атласе подряд. */
const POCKS = Object.keys(POCK_SPRITES).length, POCK_FROM = Object.keys(SPRITES).indexOf(Object.keys(POCK_SPRITES)[0]);

let atlas: (AtlasOut<DecalCell> & { texture: THREE.CanvasTexture }) | null = null;
function decalAtlas() {
  if (!atlas) { const a = packAtlas(1536, SPRITES); atlas = { ...a, texture: atlasTexture(a.canvas) }; }
  return atlas;
}

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), AT = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);

/**
 * Поля следа: центр, нормаль, полуразмеры, угол, возраст, жизнь, заметность, целевой размер, сколько не поливали.
 * Дальше только у разрезанных клякс: место всего рисунка (R*), своя часть (C*), уровень вдоль нормали, сколько секунд
 * растекаться (0 — уже лежит), течёт ли вниз, рисунок и зеркальность.
 */
const D = {
  X: 0, Y: 1, Z: 2, NX: 3, NY: 4, NZ: 5, W: 6, H: 7, ROT: 8, AGE: 9, LIFE: 10, ALPHA: 11, TARGET: 12, LIQUID: 13, MAX: 14,
  RU0: 15, RV0: 16, RU1: 17, RV1: 18, CU0: 19, CV0: 20, CU1: 21, CV1: 22, LEVEL: 23, GROW: 24, RUNS: 25, CELL: 26, FLIPU: 27, FLIPV: 28,
} as const;
const N = 29;
/** Первые места в пуле держим для больших клякс: иначе очередь из токеномёта стирала бы лужу за пару секунд. */
const SPLATS = 60;

export interface Splat {
  cell: DecalCell; x: number; y: number; z: number; nx: number; ny: number; nz: number;
  w: number; h: number; life: number; color: THREE.Color; rough: number;
  /** За сколько секунд растечётся и сколько подождать перед этим. */
  grow: number; delay: number;
  /** Подтёк: верх на месте, низ ползёт вниз. Иначе расходится от центра. */
  runs: boolean; reach: Reach;
}

export class Decals {
  readonly mesh: THREE.InstancedMesh;
  private readonly d: Float32Array;
  private readonly uv: THREE.InstancedBufferAttribute;
  private readonly look: THREE.InstancedBufferAttribute;
  private next = SPLATS;
  private nextSplat = 0;
  private used = 0;

  constructor(public world: World, readonly capacity: number) {
    const a = decalAtlas();
    this.d = new Float32Array(capacity * N);
    const g = new THREE.PlaneGeometry(1, 1);
    this.uv = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
    this.look.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aRect', this.uv); g.setAttribute('aLook', this.look);
    const m = new THREE.MeshStandardMaterial({ map: a.texture, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRect; attribute vec2 aLook; varying vec2 vLook;')
        .replace('#include <uv_vertex>', 'vMapUv = aRect.xy + aRect.zw * uv; vLook = aLook;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLook;\n${ATLAS_SAMPLE}`)
        .replace('#include <map_fragment>', 'vec4 tx = atlasSample(map, vMapUv); diffuseColor *= vec4(tx.rgb, tx.a * vLook.x);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.y;')
        // Лужа под острым углом превращалась в белое зеркало: оставляем блик, но не теряем её цвет.
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = 0.22;');
    };
    this.mesh = new THREE.InstancedMesh(g, m, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Цвета заводим сразу: появление атрибута позже пересобрало бы шейдер посреди боя.
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3);
    this.blank();
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.receiveShadow = true;
  }

  /** Поставить след шириной size. rot не задан — случайный поворот; для потёков на стене — 0. */
  add(cell: DecalCell, x: number, y: number, z: number, nx: number, ny: number, nz: number, size: number, life: number, color: THREE.Color, rot = Math.random() * 6.28, rough = 0.9, alpha = 1): number {
    const a = decalAtlas(), i = this.next, o = i * N, d = this.d;
    this.next = i + 1 < this.capacity ? i + 1 : SPLATS;
    this.used = Math.max(this.used, i + 1);
    const c = a.index[cell], fit = this.fit(x, y, z, nx, ny, nz, size);
    d[o] = x + nx * 0.006; d[o + 1] = y + ny * 0.006; d[o + 2] = z + nz * 0.006;
    d[o + D.NX] = nx; d[o + D.NY] = ny; d[o + D.NZ] = nz;
    d[o + D.H] = fit; d[o + D.W] = fit * a.aspect[c]; d[o + D.ROT] = rot;
    d[o + D.AGE] = 0; d[o + D.LIFE] = life; d[o + D.ALPHA] = alpha; d[o + D.TARGET] = fit; d[o + D.LIQUID] = 0; d[o + D.MAX] = fit; d[o + D.GROW] = 0; d[o + D.CELL] = c;
    this.uv.array.set(a.rects.subarray(c * 4, c * 4 + 4), i * 4); this.uv.needsUpdate = true;
    this.look.setXY(i, alpha, rough); this.look.needsUpdate = true;
    this.mesh.setColorAt(i, color); this.mesh.instanceColor!.needsUpdate = true;
    this.place(i);
    return i;
  }

  /** Настоящая ширина следа: у края стола он меньше заказанного. */
  sizeOf(i: number): number { return this.d[i * N + D.H]; }

  /**
   * Большая клякса. В отличие от add не съёживается у края, а режется по настоящим граням: каждый кусок — отдельный след
   * со своей частью рисунка. Нормаль обязана идти вдоль оси мира. Возвращает, какая доля рисунка нашла поверхность.
   */
  splat(s: Splat): number {
    const a = decalAtlas(), d = this.d;
    Z.set(s.nx, s.ny, s.nz); this.basis(0);
    const u = s.x * X.x + s.y * X.y + s.z * X.z, v = s.x * Y.x + s.y * Y.y + s.z * Y.z, w = s.x * Z.x + s.y * Z.y + s.z * Z.z;
    const r: Rect = { u0: u - s.w / 2, u1: u + s.w / 2, v0: s.runs ? v - s.h : v - s.h / 2, v1: s.runs ? v : v + s.h / 2 };
    const patches = cover(this.world, X, Y, Z, u, v, w, r, s.reach);
    const flipU = Math.random() < 0.5 ? 1 : 0, flipV = s.ny > 0.5 && Math.random() < 0.5 ? 1 : 0;
    for (const p of patches) {
      const i = this.nextSplat, o = i * N;
      this.nextSplat = (i + 1) % SPLATS; this.used = Math.max(this.used, i + 1);
      d[o + D.NX] = s.nx; d[o + D.NY] = s.ny; d[o + D.NZ] = s.nz; d[o + D.ROT] = 0; d[o + D.LIQUID] = 0;
      d[o + D.AGE] = -s.delay; d[o + D.LIFE] = s.life; d[o + D.ALPHA] = 1;
      d[o + D.RU0] = r.u0; d[o + D.RV0] = r.v0; d[o + D.RU1] = r.u1; d[o + D.RV1] = r.v1;
      d[o + D.CU0] = p.u0; d[o + D.CV0] = p.v0; d[o + D.CU1] = p.u1; d[o + D.CV1] = p.v1;
      d[o + D.LEVEL] = p.w + 0.006; d[o + D.GROW] = s.grow; d[o + D.RUNS] = s.runs ? 1 : 0; d[o + D.CELL] = a.index[s.cell]; d[o + D.FLIPU] = flipU; d[o + D.FLIPV] = flipV;
      this.look.setXY(i, 1, s.rough); this.look.needsUpdate = true;
      this.mesh.setColorAt(i, s.color); this.mesh.instanceColor!.needsUpdate = true;
      this.spread(i);
    }
    return patches.reduce((sum, p) => sum + (p.u1 - p.u0) * (p.v1 - p.v0), 0) / (s.w * s.h);
  }

  /** Разрезанная клякса в эту минуту: сколько рисунка уже растеклось и какая его часть попадает на свой кусок. */
  private spread(i: number): void {
    const d = this.d, o = i * N, t = d[o + D.AGE], k = t <= 0 ? 0 : Math.min(1, t / d[o + D.GROW]);
    let u0 = d[o + D.RU0], u1 = d[o + D.RU1], v0 = d[o + D.RV0], v1 = d[o + D.RV1];
    if (d[o + D.RUNS]) v0 = v1 - (v1 - v0) * (0.1 + 0.9 * ease.out(k));
    else { const s = (1 - (0.25 + 0.75 * ease.back(k))) / 2, du = (u1 - u0) * s, dv = (v1 - v0) * s; u0 += du; u1 -= du; v0 += dv; v1 -= dv; }
    const a0 = Math.max(u0, d[o + D.CU0]), a1 = Math.min(u1, d[o + D.CU1]), b0 = Math.max(v0, d[o + D.CV0]), b1 = Math.min(v1, d[o + D.CV1]);
    if (t < 0 || a1 <= a0 || b1 <= b0) d[o + D.W] = d[o + D.H] = 0;
    else {
      d[o + D.W] = a1 - a0; d[o + D.H] = b1 - b0;
      const r = decalAtlas().rects, c = d[o + D.CELL] * 4, uv = this.uv.array, q = i * 4, fu = d[o + D.FLIPU], fv = d[o + D.FLIPV];
      const s0 = Math.abs(fu - (a0 - u0) / (u1 - u0)), s1 = Math.abs(fu - (a1 - u0) / (u1 - u0)), t0 = Math.abs(fv - (b0 - v0) / (v1 - v0)), t1 = Math.abs(fv - (b1 - v0) / (v1 - v0));
      uv[q] = r[c] + r[c + 2] * s0; uv[q + 2] = r[c + 2] * (s1 - s0); uv[q + 1] = r[c + 1] + r[c + 3] * t0; uv[q + 3] = r[c + 3] * (t1 - t0);
      this.uv.needsUpdate = true;
    }
    Z.set(d[o + D.NX], d[o + D.NY], d[o + D.NZ]); this.basis(0);
    AT.set(0, 0, 0).addScaledVector(X, (a0 + a1) / 2).addScaledVector(Y, (b0 + b1) / 2).addScaledVector(Z, d[o + D.LEVEL]);
    d[o] = AT.x; d[o + 1] = AT.y; d[o + 2] = AT.z;
    this.place(i);
    if (k >= 1) d[o + D.GROW] = 0;
  }

  /** Полить точку: растёт ближайшая лужа этого же вида или появляется новая. liquid — метка вида, >0. */
  pour(liquid: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, amount: number, color: THREE.Color, alpha: number, max: number): void {
    const d = this.d, floor = ny > 0.5;
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.used; i++) {
      const o = i * N;
      if (d[o + D.LIQUID] !== liquid || d[o + D.AGE] >= d[o + D.LIFE] || d[o + D.NX] * nx + d[o + D.NY] * ny + d[o + D.NZ] * nz < 0.9) continue;
      const q = (d[o] - x) ** 2 + (d[o + 1] - y) ** 2 + (d[o + 2] - z) ** 2;
      if (q < bd) { bd = q; best = i; }
    }
    const reach = best < 0 ? 0 : (floor ? 0.2 : 0.28) + d[best * N + D.H] * 0.32;
    if (best >= 0 && bd < reach * reach) {
      const o = best * N;
      d[o + D.AGE] = Math.min(d[o + D.AGE], 1);
      d[o + D.TARGET] = Math.min(d[o + D.MAX], d[o + D.TARGET] + amount / (0.4 + d[o + D.TARGET] * 2));
      // Лужа понемногу подползает туда, куда льют.
      d[o] += (x - d[o]) * 0.03; d[o + 1] += (y - d[o + 1]) * (floor ? 0 : 0.02); d[o + 2] += (z - d[o + 2]) * 0.03;
      return;
    }
    const cells: DecalCell[] = floor ? PUDDLES : DRIPS;
    const i = this.add(cells[(Math.random() * cells.length) | 0], x, y, z, nx, ny, nz, max, floor ? 16 : 9, color, floor ? Math.random() * 6.28 : (Math.random() - 0.5) * 0.12, 0.22, alpha), o = i * N;
    d[o + D.LIQUID] = liquid; d[o + D.MAX] = d[o + D.H]; d[o + D.H] = 0.08; d[o + D.TARGET] = Math.min(d[o + D.MAX], max * (floor ? 0.32 : 0.26 + Math.random() * 0.22) + amount * 0.5);
    d[o + D.W] = d[o + D.H];
    // Зеркалим рисунок по координатам текстуры: отрицательный масштаб вывернул бы нормаль и свет.
    if (Math.random() < 0.5) { const u = this.uv.array, k = i * 4; u[k] += u[k + 2]; u[k + 2] *= -1; }
    this.place(i);
  }

  /** Крупный след на краю стола висел бы в воздухе: уменьшаем, пока углы не лягут на поверхность. */
  private fit(x: number, y: number, z: number, nx: number, ny: number, nz: number, size: number): number {
    if (size < 0.3) return size;
    Z.set(nx, ny, nz); this.basis(0);
    let s = size;
    for (let tries = 0; tries < 4; tries++) {
      let hang = false;
      for (let i = 0; i < 4 && !hang; i++) {
        const u = (i & 1 ? 0.4 : -0.4) * s, v = (i & 2 ? 0.4 : -0.4) * s;
        const h = this.world.ray(x + nx * 0.05 + X.x * u + Y.x * v, y + ny * 0.05 + X.y * u + Y.y * v, z + nz * 0.05 + X.z * u + Y.z * v, -nx, -ny, -nz, 0.12, false);
        hang = !h;
      }
      if (!hang) return s;
      s *= 0.62;
    }
    return s;
  }

  private basis(rot: number): void {
    // Верх рисунка на стене смотрит вверх: потёки обязаны течь вниз.
    if (Math.abs(Z.y) > 0.9) X.set(1, 0, 0); else X.crossVectors(DOWN, Z).normalize().negate();
    Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z);
    if (rot) { X.applyAxisAngle(Z, rot); Y.applyAxisAngle(Z, rot); }
  }

  private place(i: number): void {
    const d = this.d, o = i * N;
    Z.set(d[o + D.NX], d[o + D.NY], d[o + D.NZ]); this.basis(d[o + D.ROT]);
    M.makeBasis(X.multiplyScalar(d[o + D.W]), Y.multiplyScalar(d[o + D.H]), Z);
    // Соседние следы разносим по высоте на доли миллиметра, чтобы не мерцали друг в друге.
    const lift = (i % 16) * 0.0004, drop = d[o + D.LIQUID] > 0 && d[o + D.NY] < 0.5 ? d[o + D.H] * 0.32 : 0;
    M.setPosition(d[o] + d[o + D.NX] * lift, d[o + 1] + d[o + D.NY] * lift - drop, d[o + 2] + d[o + D.NZ] * lift);
    this.mesh.setMatrixAt(i, M); this.mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt: number): void {
    const d = this.d; let live = 0;
    for (let i = 0; i < this.used; i++) {
      const o = i * N, life = d[o + D.LIFE];
      if (d[o + D.AGE] >= life) continue;
      const age = (d[o + D.AGE] += dt);
      if (age >= life) { d[o + D.W] = d[o + D.H] = 0; this.look.setX(i, 0); this.look.needsUpdate = true; this.place(i); continue; }
      live = i + 1;
      if (d[o + D.LIQUID] > 0 && d[o + D.TARGET] - d[o + D.H] > 0.002) {
        d[o + D.H] += (d[o + D.TARGET] - d[o + D.H]) * (1 - Math.exp(-5 * dt)); d[o + D.W] = d[o + D.H];
        this.place(i);
      }
      if (d[o + D.GROW] > 0) this.spread(i);
      const rest = life - age;
      if (rest < 2) { this.look.setX(i, d[o + D.ALPHA] * (rest / 2)); this.look.needsUpdate = true; }
    }
    this.mesh.count = live; this.mesh.visible = live > 0;
  }

  /**
   * Стереть следы внутри блока: стекло разбилось, деталь отлетела — висеть им не на чем.
   * pock — только дырки от пуль: на месте выросшей выбоины, где лужи и клеймо подковы остаются.
   */
  erase(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, only?: 'pock'): void {
    const d = this.d;
    for (let i = 0; i < this.used; i++) {
      const o = i * N;
      if (only && !(d[o + D.CELL] >= POCK_FROM && d[o + D.CELL] < POCK_FROM + POCKS)) continue;
      if (d[o] >= x0 && d[o] <= x1 && d[o + 1] >= y0 && d[o + 1] <= y1 && d[o + 2] >= z0 && d[o + 2] <= z1) d[o + D.AGE] = Math.max(d[o + D.AGE], d[o + D.LIFE] - 1e-4);
    }
  }

  clear(): void { this.d.fill(0); this.used = this.nextSplat = 0; this.next = SPLATS; this.blank(); }

  /** Места заняты не подряд, поэтому пустые обязаны быть невидимыми: нулевая матрица ничего не рисует. */
  private blank(): void { this.mesh.instanceMatrix.array.fill(0); this.mesh.instanceMatrix.needsUpdate = true; this.mesh.count = 0; this.mesh.visible = false; }
}
const PUDDLES: DecalCell[] = ['puddle0', 'puddle1', 'puddle2'];
const DRIPS: DecalCell[] = ['drip', 'puddle1', 'drip', 'puddle0', 'puddle2'];
