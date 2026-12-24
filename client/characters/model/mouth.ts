/** Рот: полоска сетки на коже, форму которой пересчитываем только при изменении. */
import * as THREE from 'three';
import type { Atlas, Region } from './atlas';
import { WHITE } from './atlas';
import { dress } from './sculpt';
import type { HeadShape } from './shapes';

export interface MouthSpec {
  y: number; w: number; h: number; lip: string;
  /** Толщина губ, м. */
  lipSize?: number;
  /** Острые клыки вместо ровных зубов. */
  sharp?: boolean;
  /** Номер золотого зуба верхнего ряда. */
  goldTooth?: number;
  /** Подъём над кожей, если впереди борода. */
  lift?: number;
  inside?: string;
}
export interface MouthPose { w: number; open: number; smile: number; skew: number; teeth: number; tongue: number; wave: number }

const COLS = 21, TEETH = 8;
/** Ряды сверху вниз: губа (край, валик, кромка), зубы, темнота, язык, нижняя губа. */
const ROWS = 12, BANDS: readonly (readonly [number, number])[] = [[0, 3], [3, 2], [5, 2], [7, 2], [9, 3]];
/** Зубы рисуются на развёртке: видна верхняя часть, а при оскале — оба ряда. */
export function teethRegion(atlas: Atlas, spec: MouthSpec): Region {
  return atlas.add(320, 80, (g, w, h) => {
    g.fillStyle = '#5a1a22'; g.fillRect(0, 0, w, h);
    const c = w / TEETH;
    for (let row = 0; row < 2; row++) for (let i = 0; i < TEETH; i++) {
      const y0 = row ? h * 0.52 : -4, y1 = row ? h + 4 : h * 0.5, gold = row === 0 && i === spec.goldTooth, q = g.createLinearGradient(i * c, 0, i * c + c, 0), [edge, mid] = gold ? ['#b8720a', '#ffe27a'] : ['#c9bfa8', '#fffdf4'];
      q.addColorStop(0, edge); q.addColorStop(0.3, mid); q.addColorStop(0.65, mid); q.addColorStop(1, edge);
      g.fillStyle = q; g.beginPath(); g.roundRect(i * c + 1.4, y0, c - 2.8, y1 - y0, 8); g.fill();
    }
    // Дёсны и тень под губой.
    const top = g.createLinearGradient(0, 0, 0, h); top.addColorStop(0, 'rgba(120,40,50,0.75)'); top.addColorStop(0.2, 'rgba(90,50,60,0.12)'); top.addColorStop(0.8, 'rgba(90,50,60,0)'); top.addColorStop(1, 'rgba(90,30,40,0.55)'); g.fillStyle = top; g.fillRect(0, 0, w, h);
  });
}

const EDGE = new THREE.Color('#7a3030');
/** Наклон нормалей по рядам: губы округлые, язык горбиком. */
const TILT = [0.75, 0.1, -0.7, 0, 0, 0, 0, 0.5, 0, 0.7, -0.05, -0.8];

export class Mouth {
  readonly mesh: THREE.Mesh;
  private readonly pos: THREE.BufferAttribute;
  private readonly nor: THREE.BufferAttribute;
  private readonly uv: THREE.BufferAttribute;
  /** Столбцы гуще к уголкам рта: дуга губ без углов. */
  private readonly us = Array.from({ length: COLS }, (_, i) => Math.cos((i / (COLS - 1)) * Math.PI));
  private readonly last = new Float64Array(8).fill(NaN);
  constructor(private readonly shape: HeadShape, private readonly spec: MouthSpec, private readonly teeth: Region, material: THREE.Material) {
    const nv = COLS * ROWS, g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.uv = new THREE.BufferAttribute(new Float32Array(nv * 2), 2).setUsage(THREE.DynamicDrawUsage);
    const col = new Float32Array(nv * 3), index: number[] = [], c = new THREE.Color(), rough = new Float32Array(nv);
    const looks: [string, number][] = [[spec.lip, 0.3], ['#ffffff', 0.14], [spec.inside ?? '#3a0f1c', 0.8], ['#e8586f', 0.26], [spec.lip, 0.26]];
    looks.forEach(([hex, r], b) => {
      const [from, n] = BANDS[b];
      for (let j = 0; j < n; j++) for (let i = 0; i < COLS; i++) { const k = (from + j) * COLS + i; c.set(hex); if (b === 0 && j === 0 || b === 4 && j === 2) c.lerp(EDGE, 0.18); c.toArray(col, k * 3); rough[k] = r; this.uv.setXY(k, WHITE[0], WHITE[1]); }
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < COLS - 1; i++) { const a = (from + j) * COLS + i, d = a + COLS; index.push(a, d, d + 1, a, d + 1, a + 1); }
    });
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', this.uv);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); dress(g, (i) => [rough[i], 0, 0, 'plain']);
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, spec.y, 0), 0.5);
    this.mesh = new THREE.Mesh(g, material);
  }
  update(p: MouthPose, t: number, jaw: number): void {
    const l = this.last, wavePhase = p.wave > 0.02 ? t : 0;
    if (Math.abs(l[0] - p.w) + Math.abs(l[1] - p.open) + Math.abs(l[2] - p.smile) + Math.abs(l[3] - p.skew) + Math.abs(l[4] - p.teeth) + Math.abs(l[5] - p.tongue) + Math.abs(l[6] - p.wave) < 0.004 && l[7] === wavePhase) return;
    l[0] = p.w; l[1] = p.open; l[2] = p.smile; l[3] = p.skew; l[4] = p.teeth; l[5] = p.tongue; l[6] = p.wave; l[7] = wavePhase;
    const { spec, shape, pos, nor, uv, teeth } = this;
    const half = (spec.w * p.w) / 2, lip = spec.lipSize ?? 0.007, lift = spec.lift ?? 0.004;
    const topShare = Math.min(0.85, Math.max(0.12, 0.5 - 0.34 * p.smile)), h = spec.h * Math.max(0, p.open), round = Math.min(2.7, 2 + Math.max(0, p.w - 0.7) * 1.2);
    for (let i = 0; i < COLS; i++) {
      const u = this.us[i], au = Math.abs(u), x = u * half, prof = Math.sqrt(Math.max(0, 1 - au ** round));
      const cy = spec.y + p.smile * spec.w * 0.2 * (au * au - 0.35) + p.skew * u * spec.w * 0.16 + p.wave * Math.sin(u * 8 + wavePhase * 7) * 0.007;
      const yT = cy + h * prof * topShare, yB = cy - h * prof * (1 - topShare) - jaw * 0.2 * prof;
      const gap = yT - yB;
      let tB = yT - gap * p.teeth;
      if (spec.sharp && p.teeth < 0.98) { const saw = Math.abs((((u + 1) * TEETH) / 2) % 1 - 0.5) * 2; tB = yT - gap * p.teeth * (0.45 + 0.75 * (1 - saw)); if (tB < yB) tB = yB; }
      const tT = Math.min(tB, yB + gap * 0.5 * p.tongue * Math.sqrt(Math.max(0, 1 - au * au * 1.3)));
      const edge = lip * (0.35 + 0.65 * Math.sqrt(1 - au ** 4));
      const fx = shape.front(x + 0.01, cy) - shape.front(x - 0.01, cy), fy = shape.front(x, cy + 0.01) - shape.front(x, cy - 0.01);
      const nl = 1 / Math.hypot(fx, fy, 0.02), nx = fx * nl, ny = fy * nl, nz = -0.02 * nl, full = lip * 0.55 * Math.sqrt(prof);
      this.row(0, i, x, yT + edge, true, half, edge, lift); this.row(1, i, x, yT + edge * 0.45, false, half, edge, lift + full); this.row(2, i, x, yT, false, half, edge, lift * 1.5);
      this.copy(2, 3, i, lift * 0.5); this.row(4, i, x, tB, false, half, edge, lift, jaw); this.copy(4, 5, i, 0);
      this.row(6, i, x, tT, false, half, edge, lift, jaw); this.copy(6, 7, i, 0); this.row(8, i, x, yB, false, half, edge, lift, jaw);
      this.copy(8, 9, i, -lift * 0.5); this.row(10, i, x, yB - edge * 0.5, false, half, edge, lift + full * 1.15, jaw); this.row(11, i, x, yB - edge, true, half, edge, lift, jaw);
      for (let r = 0; r < ROWS; r++) nor.setXYZ(r * COLS + i, nx, ny + TILT[r], nz);
      const U = teeth.u0 + (teeth.u1 - teeth.u0) * ((1 - u) / 2), dv = teeth.v1 - teeth.v0;
      uv.setXY(3 * COLS + i, U, teeth.v1); uv.setXY(4 * COLS + i, U, teeth.v1 - dv * Math.min(1, gap > 0.001 ? (yT - tB) / gap : 0));
    }
    pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true;
  }
  private row(r: number, i: number, x: number, y: number, outer: boolean, half: number, edge: number, lift: number, jaw = 0): void {
    // Опущенная челюсть приносит под губу более выпуклую кожу: берём ту, что ближе к зрителю.
    const skin = this.shape.front(x, y), z = jaw > 0.002 ? Math.min(skin, this.shape.front(x, y + jaw)) : skin;
    this.pos.setXYZ(r * COLS + i, x * (outer ? 1 + (edge / Math.max(half, 0.01)) * 0.8 : 1), y, z - (outer ? lift * 0.25 : lift));
  }
  /** Граница полос: те же точки другого цвета, чуть глубже или выше. */
  private copy(from: number, to: number, i: number, dz: number): void {
    const p = this.pos, a = from * COLS + i;
    p.setXYZ(to * COLS + i, p.getX(a), p.getY(a), p.getZ(a) + dz);
  }
}
