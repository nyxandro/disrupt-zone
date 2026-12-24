/**
 * Инструменты украшений «de_bug2»: разбор планировки (где у домов верхние кромки и подножия) и накопитель геометрии,
 * который красит себя теми же покрытиями и тем же запечённым светом, что и блоки арены.
 */
import * as THREE from 'three';
import { DUST } from '../../shared/maps/dust';
import { propDef, type PropDef } from '../../shared/props';
import { World } from '../../shared/sim/world';
import type { SurfaceMat } from '../../shared/maps/types';
import type { Baker } from './bake';
import { DUST_SKINS, type DustSkin } from './skins/dust';
import { skinMaterial } from './surfaces';

export type P3 = readonly [number, number, number];
/** Повторяемая случайность по месту: украшения одинаковы у всех игроков. */
export const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
/** Плавная случайность вдоль линии: v в метрах, cell — размер волны. */
export const wave = (v: number, cell: number, seed: number) => { const i = Math.floor(v / cell), f = v / cell - i, k = f * f * (3 - 2 * f); return hash(i, seed) * (1 - k) + hash(i + 1, seed) * k; };

/** Верхняя кромка дома над открытой улицей. axis — вдоль чего тянется, face — плоскость стены, n — куда смотрит. */
export interface Edge { axis: 'x' | 'z'; a: number; b: number; face: number; n: 1 | -1; top: number; mat: SurfaceMat }

export class Site {
  readonly world = new World(DUST);
  readonly boxes = DUST.boxes;
  /** Занята ли точка блоком или предметом; невидимые ограждения не в счёт. */
  solid(x: number, y: number, z: number, blocksOnly = false): boolean {
    const { b, clip } = this.world;
    for (const i of this.world.near(x, z, x, z)) {
      if (clip[i] || blocksOnly && i >= this.boxes.length) continue;
      const o = i * 6;
      if (x > b[o] && x < b[o + 3] && y > b[o + 1] && y < b[o + 4] && z > b[o + 2] && z < b[o + 5]) return true;
    }
    return false;
  }
  /** Висит ли на стене предмет: настенное сквозное, и лучи его не видят. c — середина прямоугольника, w и h — его полуразмеры. */
  covered(c: P3, n: P3, w: number, h: number): boolean {
    return DUST.props.some((p) => {
      const def: PropDef = propDef(p.kind); if (!def.wall || Math.abs((p.x - c[0]) * n[0] + (p.z - c[2]) * n[2]) > 0.3) return false;
      return Math.abs((p.x - c[0]) * n[2] - (p.z - c[2]) * n[0]) < w + def.size[0] / 2 && p.y < c[1] + h && p.y + def.size[1] > c[1] - h;
    });
  }
  /** Точка на кромке: s — вдоль, out — от стены на улицу. */
  static at(e: Edge, s: number, y: number, out: number): [number, number, number] { const w = e.face + e.n * out; return e.axis === 'x' ? [s, y, w] : [w, y, s]; }
  static normal(e: Edge): [number, number, number] { return e.axis === 'x' ? [0, 0, e.n] : [e.n, 0, 0]; }

  /** Планировка ставит карниз над каждой улицей; по карнизам и узнаём кромки домов. */
  edges(): Edge[] {
    const out: Edge[] = [];
    for (const c of this.boxes) {
      const dx = c.max[0] - c.min[0], dy = c.max[1] - c.min[1], dz = c.max[2] - c.min[2], top = c.max[1];
      if (c.mat !== 'stoneTrim' || Math.min(dx, dz) > 0.2 || Math.abs(dy - 0.32) > 0.02 || top < 3.8 || Math.max(dx, dz) < 0.6) continue;
      const axis = dx > dz ? 'x' : 'z', t = axis === 'x' ? 2 : 0, l = axis === 'x' ? 0 : 2, mid = (c.min[l] + c.max[l]) / 2, y = top - 0.5;
      const probe = (v: number) => (axis === 'x' ? this.solid(mid, y, v, true) : this.solid(v, y, mid, true));
      const low = probe(c.min[t] - 0.05), high = probe(c.max[t] + 0.05);
      if (low === high) continue;
      const n = low ? 1 : -1, face = low ? c.min[t] : c.max[t], e = { axis, a: c.min[l], b: c.max[l], face, n, top, mat: 'sandstone' } as Edge;
      const o = Site.at(e, mid, y, 0.4), d = Site.normal(e), h = this.world.ray(o[0], o[1], o[2], -d[0], 0, -d[2], 1, true);
      if (!h || h.box >= this.boxes.length) continue;
      e.mat = this.boxes[h.box].mat; out.push(e);
    }
    return out;
  }
}

const tint = new THREE.Color();
/** Накопитель граней под одно покрытие арены: рисунок в мировых метрах, как у блоков. */
export class Forge {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly uv: number[] = []; private readonly col: number[] = []; private readonly idx: number[] = [];
  constructor(readonly skin: DustSkin, private readonly baker: Baker) {}
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, k = 1, light?: THREE.Color): number {
    const s = DUST_SKINS[this.skin], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), c = light ?? this.baker.sample(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, nx, ny, nz, tint);
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c.r * k, c.g * k, c.b * k);
    if (ay > 0.6) this.uv.push(x / s.u, z / s.v); else if (ax > az) this.uv.push(z / s.u, y / s.v); else this.uv.push(x / s.u, y / s.v);
    return this.pos.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  /** Коробка без дна; свет берётся один раз на грань. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k = 1) {
    const X = (x0 + x1) / 2, Y = (y0 + y1) / 2, Z = (z0 + z1) / 2;
    const side = (n: P3, q: readonly P3[], c: P3) => { const l = this.baker.sample(c[0] + n[0] * 0.02, c[1] + n[1] * 0.02, c[2] + n[2] * 0.02, ...n, new THREE.Color()), [a, b, d, e] = q.map((p) => this.vert(...p, ...n, k, l)); this.idx.push(a, b, d, a, d, e); };
    side([0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [X, y1, Z]);
    side([0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [X, Y, z1]); side([0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [X, Y, z0]);
    side([1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [x1, Y, Z]); side([-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [x0, Y, Z]);
  }
  /** Бревно из стены: круглый бок и светлый спил на конце. Ось — горизонтальный единичный вектор. */
  log(x: number, y: number, z: number, dx: number, dz: number, len: number, r: number) {
    const N = 6, side = (i: number, out: number, k: number, cap: boolean) => {
      const a = (i / N) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), nx = -dz * u, nz = dx * u;
      return cap ? this.vert(x + dx * out + nx * r, y + v * r, z + dz * out + nz * r, dx, 0, dz, k, WHITE) : this.vert(x + dx * out + nx * r, y + v * r, z + dz * out + nz * r, nx, v, nz, k * (0.62 + 0.38 * Math.max(0, v * 0.5 + 0.5)), WHITE);
    };
    for (let i = 0; i < N; i++) {
      const a = side(i, 0, 0.8, false), b = side(i, len, 1, false), c = side(i + 1, len, 1, false), d = side(i + 1, 0, 0.8, false); this.idx.push(a, d, c, a, c, b);
      const e = side(i, len, 1.5, true), f = side(i + 1, len, 1.5, true), g = this.vert(x + dx * len, y, z + dz * len, dx, 0, dz, 1.25, WHITE); this.idx.push(g, e, f);
    }
  }
  build(name: string, shadow: boolean): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx);
    const m = new THREE.Mesh(g, skinMaterial(this.skin)); m.name = name; m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false;
    return m;
  }
}
const WHITE = new THREE.Color(0.95, 0.95, 0.95);
