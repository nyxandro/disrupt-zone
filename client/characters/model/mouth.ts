/** Рот: полоска сетки на коже, форму которой пересчитываем только при изменении. */
import * as THREE from 'three';
import type { Atlas, Region } from './atlas';
import { WHITE } from './atlas';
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

const COLS = 21, BANDS = 5, TEETH = 8;
/** Зубы рисуются на развёртке: видна верхняя часть, а при оскале — оба ряда. */
export function teethRegion(atlas: Atlas, spec: MouthSpec): Region {
  return atlas.add(256, 64, (g, w, h) => {
    g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h);
    const c = w / TEETH;
    if (spec.goldTooth !== undefined) { g.fillStyle = '#ffbf1f'; g.fillRect(c * spec.goldTooth, 0, c, h / 2); g.fillStyle = '#fff3b0'; g.fillRect(c * spec.goldTooth + 6, 5, 6, 14); }
    g.strokeStyle = '#8d8693'; g.lineWidth = 3;
    for (let i = 1; i < TEETH; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, h); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  });
}

export class Mouth {
  readonly mesh: THREE.Mesh;
  private readonly pos: THREE.BufferAttribute;
  private readonly nor: THREE.BufferAttribute;
  private readonly uv: THREE.BufferAttribute;
  /** Столбцы гуще к уголкам рта: дуга губ без углов. */
  private readonly us = Array.from({ length: COLS }, (_, i) => Math.cos((i / (COLS - 1)) * Math.PI));
  private readonly last = new Float64Array(8).fill(NaN);
  constructor(private readonly shape: HeadShape, private readonly spec: MouthSpec, private readonly teeth: Region, material: THREE.Material) {
    const nv = COLS * BANDS * 2, g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.uv = new THREE.BufferAttribute(new Float32Array(nv * 2), 2).setUsage(THREE.DynamicDrawUsage);
    const col = new Float32Array(nv * 3), surf = new Float32Array(nv * 3), index: number[] = [], c = new THREE.Color();
    // Сверху вниз: губа, зубы, темнота, язык, губа.
    const looks: [string, number][] = [[spec.lip, 0.4], ['#ffffff', 0.22], [spec.inside ?? '#3a0f1c', 0.8], ['#ff6f86', 0.35], [spec.lip, 0.4]];
    looks.forEach(([hex, rough], b) => {
      c.set(hex);
      for (let i = 0; i < COLS * 2; i++) { const k = b * COLS * 2 + i; c.toArray(col, k * 3); surf[k * 3] = rough; this.uv.setXY(k, WHITE[0], WHITE[1]); }
      const base = b * COLS * 2;
      for (let i = 0; i < COLS - 1; i++) { const a = base + i, d = a + COLS; index.push(a, d, d + 1, a, d + 1, a + 1); }
    });
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', this.uv);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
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
      const fx = shape.front(x + 0.004, cy) - shape.front(x - 0.004, cy), fy = shape.front(x, cy + 0.004) - shape.front(x, cy - 0.004);
      const nl = 1 / Math.hypot(fx, fy, 0.008), nx = fx * nl, ny = fy * nl, nz = -0.008 * nl;
      this.row(0, i, x, yT + edge, true, half, edge, lift); this.row(9, i, x, yB - edge, true, half, edge, lift, jaw);
      this.row(1, i, x, yT, false, half, edge, lift * 1.5); this.copy(1, 2, i, lift * 0.5);
      this.row(3, i, x, tB, false, half, edge, lift, jaw); this.copy(3, 4, i, 0);
      this.row(5, i, x, tT, false, half, edge, lift, jaw); this.copy(5, 6, i, 0);
      this.row(7, i, x, yB, false, half, edge, lift, jaw); this.copy(7, 8, i, -lift * 0.5);
      for (let r = 0; r < 10; r++) nor.setXYZ(r * COLS + i, nx, ny + (r === 0 ? 0.5 : r === 9 ? -0.5 : 0), nz);
      const U = teeth.u0 + (teeth.u1 - teeth.u0) * ((1 - u) / 2), dv = teeth.v1 - teeth.v0;
      uv.setXY(2 * COLS + i, U, teeth.v1); uv.setXY(3 * COLS + i, U, teeth.v1 - dv * Math.min(1, gap > 0.001 ? (yT - tB) / gap : 0));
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
