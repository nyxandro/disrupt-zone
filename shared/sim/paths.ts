/** Ломаная линия с замером длины: по ней ходят лифты и едут по тросам. */
import type { V3 } from '../protocol';

export class Path {
  readonly length: number;
  /** Расстояние от начала до каждой точки. */
  readonly at: readonly number[];
  readonly min: V3 = [Infinity, Infinity, Infinity];
  readonly max: V3 = [-Infinity, -Infinity, -Infinity];

  constructor(readonly pts: readonly (readonly [number, number, number])[]) {
    if (pts.length < 2) throw new Error('PATH_TOO_SHORT: у пути меньше двух точек');
    const at = [0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      at.push(at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }
    this.at = at; this.length = at[at.length - 1];
    if (this.length < 1e-3) throw new Error('PATH_EMPTY: точки пути совпадают');
    for (const p of pts) for (let k = 0; k < 3; k++) { this.min[k] = Math.min(this.min[k], p[k]); this.max[k] = Math.max(this.max[k], p[k]); }
  }

  private seg(d: number): number {
    let i = 1;
    while (i < this.at.length - 1 && this.at[i] < d) i++;
    return i;
  }
  /** Точка на расстоянии d от начала. */
  point(d: number, out: V3): V3 {
    const i = this.seg(d), a = this.pts[i - 1], b = this.pts[i], l = this.at[i] - this.at[i - 1];
    const k = l > 0 ? Math.min(1, Math.max(0, (d - this.at[i - 1]) / l)) : 0;
    out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k;
    return out;
  }
  /** Направление движения в точке d, единичное. */
  dir(d: number, out: V3): V3 {
    const i = this.seg(d), a = this.pts[i - 1], b = this.pts[i], l = this.at[i] - this.at[i - 1] || 1;
    out[0] = (b[0] - a[0]) / l; out[1] = (b[1] - a[1]) / l; out[2] = (b[2] - a[2]) / l;
    return out;
  }
  /** Ближайшее к точке место на пути: расстояние от начала пути. */
  nearest(x: number, y: number, z: number): number {
    let best = Infinity, at = 0;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const l2 = dx * dx + dy * dy + dz * dz;
      const k = l2 > 0 ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2)) : 0;
      const d = (a[0] + dx * k - x) ** 2 + (a[1] + dy * k - y) ** 2 + (a[2] + dz * k - z) ** 2;
      if (d < best) { best = d; at = this.at[i - 1] + Math.sqrt(l2) * k; }
    }
    return at;
  }
}
