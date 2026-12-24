/** Всплывающие цифры урона. */
import type { V3 } from '../../shared/protocol';
import { particleAtlas, type Cell } from './atlas';
import { R, rnd, type Ctx } from './ctx';
import { F } from './particles';
import { C, S } from './styles';

/** Урон меньше этого приходит от струй по многу раз в секунду: копим и показываем одной цифрой. */
const SMALL = 8;
const WINDOW = 0.32;
interface Tally { x: number; y: number; z: number; sum: number; head: boolean; left: number }

const DIGITS = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9'] as const satisfies readonly Cell[];
function show(c: Ctx, x: number, y: number, z: number, dmg: number, head: boolean): void {
  const a = particleAtlas(), p = c.p, text = String(Math.max(1, Math.round(dmg)));
  const total = text.length + (head ? 1 : 0), step = 0.58;
  // На экране цифра держит почти один размер, как бы далеко ни стояла цель.
  const dist = Math.hypot(x - c.cam.x, y - c.cam.y, z - c.cam.z);
  const scale = Math.min(6, 0.5 + dist * 0.105) * (head ? 1.4 : 1) * (0.85 + Math.min(0.5, dmg / 160));
  const vx = R(1), vz = R(1), vy = rnd(1.9, 2.5), color = head ? C.red : dmg >= 50 ? C.orange : dmg >= 25 ? C.yellow : C.white;
  for (let i = 0; i < total; i++) {
    const cell: Cell = i < text.length ? DIGITS[Number(text[i])] : 'dBang';
    const o = p.emit(S.digit, x, y + 0.12, z, vx, vy, vz, scale), d = p.data;
    d[o + F.CELL] = a.index[cell]; d[o + F.ASPECT] = a.aspect[a.index[cell]]; d[o + F.OX] = (i - (total - 1) / 2) * step; d[o + F.ROT] = 0;
    p.tint(o, color[0], color[1], color[2]);
  }
}

export class DamageNumbers {
  private readonly tallies: Tally[] = Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0, sum: 0, head: false, left: 0 }));

  add(c: Ctx, pt: V3, dmg: number, head: boolean): void {
    if (dmg >= SMALL) { show(c, pt[0], pt[1], pt[2], dmg, head); return; }
    let slot = this.tallies.find((t) => t.left > 0 && Math.hypot(t.x - pt[0], t.z - pt[2]) < 1.3);
    if (!slot) {
      slot = this.tallies.find((t) => t.left <= 0) ?? this.tallies[0];
      slot.sum = 0; slot.head = false; slot.left = WINDOW;
    }
    slot.x = pt[0]; slot.y = pt[1]; slot.z = pt[2]; slot.sum += dmg; slot.head ||= head;
  }

  update(c: Ctx, dt: number): void {
    for (const t of this.tallies) {
      if (t.left <= 0) continue;
      t.left -= dt;
      if (t.left <= 0) show(c, t.x, t.y, t.z, t.sum, t.head);
    }
  }

  clear(): void { for (const t of this.tallies) t.left = 0; }
}
