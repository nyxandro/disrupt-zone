import type { AnyProp } from '../../shared/props';
import { rotateBox, type World } from '../../shared/sim/world';

type Box = readonly [number, number, number, number, number, number];
/** Что заслоняет от глаз, хотя пуля и луч проходят насквозь: кроны, спинки, экраны, бельё. Блоки — как в shared/props.ts. */
const SCREENS: Partial<Record<AnyProp, Box>> = {
  bigPlant: [-0.42, 0.7, -0.42, 0.42, 2.1, 0.42],
  plant: [-0.24, 0.5, -0.24, 0.24, 1.3, 0.24],
  palmYoung: [-0.7, 1.1, -0.7, 0.7, 2.5, 0.7],
  dryBush: [-0.35, 0, -0.35, 0.35, 0.5, 0.35],
  chair: [-0.25, 0.5, -0.28, 0.25, 1.05, -0.12],
  gamerChair: [-0.3, 0.5, -0.33, 0.3, 1.3, -0.1],
  monitor: [-0.33, 0.05, -0.1, 0.33, 0.55, 0.1],
  monitorDual: [-0.62, 0.05, -0.14, 0.62, 0.6, 0.14],
  bossHologram: [-0.6, 0, -0.6, 0.6, 2.5, 0.6],
  laundryLine: [-2.4, 0, -0.1, 2.4, 1, 0.1],
};

/** Полупрозрачные помехи карты: за ними врага разглядывают дольше, но видят. */
export class Veil {
  private readonly b: Float64Array;
  /** Номер предмета: разбитый больше не заслоняет. */
  private readonly prop: number[] = [];

  constructor(private readonly world: World) {
    const flat: number[] = [];
    for (const [i, p] of world.map.props.entries()) {
      const box = SCREENS[p.kind];
      if (!box) continue;
      const [x0, z0, x1, z1] = rotateBox(box, p.rot ?? 0);
      flat.push(p.x + x0, p.y + box[1], p.z + z0, p.x + x1, p.y + box[4], p.z + z1);
      this.prop.push(i);
    }
    this.b = Float64Array.from(flat);
  }

  /** Заслонён ли отрезок от глаз до точки. */
  hides(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const { b, prop } = this, dx = bx - ax, dy = by - ay, dz = bz - az;
    for (let i = 0; i < prop.length; i++) {
      const o = i * 6;
      let t0 = 0, t1 = 1;
      for (let a = 0; a < 3 && t0 <= t1; a++) {
        const from = a === 0 ? ax : a === 1 ? ay : az, d = a === 0 ? dx : a === 1 ? dy : dz;
        if (Math.abs(d) < 1e-9) { if (from < b[o + a] || from > b[o + 3 + a]) t1 = -1; continue; }
        const p = (b[o + a] - from) / d, q = (b[o + 3 + a] - from) / d;
        t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
      }
      if (t0 <= t1 && !this.world.wrecked.has(prop[i])) return true;
    }
    return false;
  }
}
