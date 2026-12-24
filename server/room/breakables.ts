/** Разрушаемая обстановка: прочность предметов, что бьётся следом за чем и когда возвращается на место. */
import { sec } from '../../shared/config';
import { breakable, type Breakable } from '../../shared/breakables';
import type { MapDef } from '../../shared/maps/types';
import { propDef } from '../../shared/props';
import type { V3 } from '../../shared/protocol';
import { rotateBox } from '../../shared/sim/world';
import { W, WEAPONS } from '../../shared/weapons';
import type { CombatHost, PropDamage } from './host';

/** Вода мебель почти не портит, зато коротит электронику. Узнаём её по урону капли: он такой один. */
const DROP = WEAPONS[W.COOLER].damage, WET = 0.12, SHORT = 0.7;
/** Взрыв в упор ломает мебель охотнее пуль: три снаряда в стол — и стола нет. Зато с расстоянием слабеет быстрее, чем для людей. */
const BLAST = 2.2;
/** Когда разбитое возвращается в дедматче, с, и как далеко от него должны быть люди, м. */
const BACK_MIN = 75, BACK_MAX = 110, CLEAR = 3.5;
const CHECK = 20;

/** Предмет карты глазами урона: повёрнутый брусок. */
interface Item {
  i: number;
  /** Из чего и насколько крепкий; null — не ломается. */
  def: Breakable | null;
  /** Пули летят сквозь, но по дороге бьют. */
  ghost: boolean;
  /** Середина, полуразмеры, косинус и синус поворота, радиус описанного шара. */
  x: number; y: number; z: number; hx: number; hy: number; hz: number; c: number; s: number; r: number;
  /** Что на нём стоит. */
  on: number[];
  /** На чём стоит сам, или -1. */
  under: number;
}
interface Layout { items: Item[]; ghosts: Item[] }

/** Раскладка зависит только от карты, поэтому одна на все комнаты с ней. */
const layouts = new WeakMap<MapDef, Layout>();
function layoutOf(map: MapDef): Layout {
  let l = layouts.get(map);
  if (!l) layouts.set(map, (l = plan(map)));
  return l;
}

function plan(map: MapDef): Layout {
  const items = map.props.map((p, i): Item => {
    const d = propDef(p.kind), [w, h, dz] = d.size, a = (p.rot ?? 0) * (Math.PI / 2) + (p.yaw ?? 0), c = Math.cos(a), s = Math.sin(a);
    // Настенное висит спинкой на плоскости: его середина вынесена вперёд.
    const out = d.wall ? dz / 2 : 0;
    return { i, def: breakable(p.kind) ?? null, ghost: !d.solid, x: p.x + s * out, y: p.y + h / 2, z: p.z + c * out, hx: w / 2, hy: h / 2, hz: dz / 2, c, s, r: Math.hypot(w, h, dz) / 2, on: [], under: -1 };
  });
  // Что на чём стоит: низ одного вровень с верхом другого, и середина над ним.
  const tops = map.props.flatMap((p, i) => {
    const d = propDef(p.kind), [w, h, dz] = d.size;
    if (!d.solid) return [];
    return (d.boxes ?? [[-w / 2, 0, -dz / 2, w / 2, h, dz / 2] as const]).map((l) => { const r = rotateBox(l, p.rot ?? 0); return { i, y: p.y + l[4], x0: p.x + r[0], z0: p.z + r[1], x1: p.x + r[2], z1: p.z + r[3] }; });
  });
  const support = (x: number, y: number, z: number, self: number) => {
    let best = -1, near = 0.12;
    for (const t of tops) if (t.i !== self && Math.abs(t.y - y) < near && x > t.x0 - 0.05 && x < t.x1 + 0.05 && z > t.z0 - 0.05 && z < t.z1 + 0.05) { best = t.i; near = Math.abs(t.y - y); }
    return best;
  };
  for (const [i, p] of map.props.entries()) {
    if (propDef(p.kind).wall) continue;
    const u = support(p.x, p.y, p.z, i);
    if (u >= 0) { items[i].under = u; items[u].on.push(i); }
  }
  // Опора того, что само не ломается, и столик под дошираком тоже не разлетаются: иначе верх повиснет в воздухе.
  const hold = (i: number) => { for (let k = i; k >= 0; k = items[k].under) { const d = items[k].def; if (d && !d.stays) items[k].def = { ...d, stays: true }; } };
  for (const t of items) if (t.under >= 0 && (!t.def || t.def.stays)) hold(t.under);
  for (const k of map.pickups) hold(support(k.x, k.y, k.z, -1));
  return { items, ghosts: items.filter((t) => t.ghost && t.def) };
}

export class PropBreaker implements PropDamage {
  private readonly items: readonly Item[];
  private readonly ghosts: readonly Item[];
  private readonly hp: Float32Array;
  private readonly stage: Uint8Array;
  /** Разбитые и тик, с которого им пора обратно. */
  private readonly back = new Map<number, number>();
  /** В каком тике предмет перестал быть целым. */
  private readonly since: Int32Array;

  constructor(private readonly h: CombatHost) {
    const l = layoutOf(h.world.map);
    this.items = l.items; this.ghosts = l.ghosts;
    this.hp = Float32Array.from(l.items, (t) => t.def?.hp ?? 0);
    this.stage = new Uint8Array(l.items.length);
    this.since = new Int32Array(l.items.length);
  }

  shot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, box: number, dmg: number): void {
    for (const t of this.ghosts) {
      if (this.stage[t.i] === 2) continue;
      // Сначала дешёвая проверка по шару: лучей сотни в секунду, а мелочи на карте до сотни.
      const lx = t.x - ox, ly = t.y - oy, lz = t.z - oz, along = lx * dx + ly * dy + lz * dz;
      if (along < -t.r || along > max + t.r || lx * lx + ly * ly + lz * lz - along * along > t.r * t.r) continue;
      const at = enter(t, -lx, -ly, -lz, dx, dy, dz);
      if (at <= max) this.hurt(t, dmg, ox + dx * at, oy + dy * at, oz + dz * at, dx, dy, dz);
    }
    const i = box >= 0 ? this.h.world.propOf[box] : -1;
    if (i >= 0) this.hurt(this.items[i], dmg, ox + dx * max, oy + dy * max, oz + dz * max, dx, dy, dz);
  }

  blast(x: number, y: number, z: number, r: number, dmg: number): void {
    for (const t of this.items) {
      if (!t.def || this.stage[t.i] === 2 || Math.abs(t.x - x) > r + t.r || Math.abs(t.z - z) > r + t.r || Math.abs(t.y - y) > r + t.r) continue;
      const gx = x - t.x, gz = z - t.z, lx = gx * t.c - gz * t.s, lz = gx * t.s + gz * t.c;
      const qx = clamp(lx, t.hx), qy = clamp(y - t.y, t.hy), qz = clamp(lz, t.hz);
      const px = t.x + qx * t.c + qz * t.s, py = t.y + qy, pz = t.z - qx * t.s + qz * t.c, dist = Math.hypot(px - x, py - y, pz - z);
      if (dist >= r) continue;
      if (dist > 0.4 && !this.h.world.sees(x, y, z, px, py, pz)) continue;
      const k = 1 - dist / r, dx = t.x - x, dy = t.y - y, dz = t.z - z, l = Math.hypot(dx, dy, dz) || 1, f = 3 + k * 9;
      this.hurt(t, dmg * k * k * BLAST, px, py, pz, (dx / l) * f, (dy / l) * f + 1.5, (dz / l) * f, true);
    }
  }

  /** Направление пули единичное, силу броска кусков считаем по урону; blown — вектор уже с силой. */
  private hurt(t: Item, dmg: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, blown = false): void {
    if (!t.def || this.stage[t.i] === 2) return;
    if (dmg === DROP) dmg *= t.def.stuff === 'electronics' ? SHORT : WET;
    const hp = (this.hp[t.i] = Math.max(0, this.hp[t.i] - dmg)), stage = hp > t.def.hp / 2 ? 0 : hp > 0 || t.def.stays ? 1 : 2;
    if (stage <= this.stage[t.i]) return;
    const f = blown ? 1 : 1.5 + Math.sqrt(dmg) * 0.6;
    if (stage === 1) this.set(t.i, 1, [x, y, z], [dx * f, dy * f, dz * f]);
    else this.wreck(t, [x, y, z], [dx * f, dy * f, dz * f]);
  }

  /** Разлетается сам, и всё, что на нём стояло, — следом. */
  private wreck(t: Item, p: V3, d: V3): void {
    if (this.stage[t.i] === 2) return;
    this.hp[t.i] = 0;
    this.set(t.i, 2, p, d);
    this.h.world.setWrecked(t.i, true);
    this.back.set(t.i, this.h.tick + sec(BACK_MIN + Math.random() * (BACK_MAX - BACK_MIN)));
    for (const k of t.on) { const o = this.items[k]; this.wreck(o, [o.x, o.y - o.hy * 0.6, o.z], [d[0] * 0.55, Math.max(1.8, d[1] * 0.55), d[2] * 0.55]); }
  }

  private set(i: number, stage: 0 | 1 | 2, p: V3, d: V3): void {
    if (this.stage[i] === 0) this.since[i] = this.h.tick;
    this.stage[i] = stage;
    if (stage === 0) this.h.state.props.delete(String(i)); else this.h.state.props.set(String(i), stage);
    this.h.fx({ k: 'prop', i, stage, p, d });
  }

  /** Раз в тик комнаты. В прохождении разбитое ждёт повтора отрезка, в дедматче уборщица приходит сама. */
  tick(): void {
    if (this.back.size === 0 || this.h.tick % CHECK || this.h.rules.id === 'story') return;
    for (const [i, at] of this.back) {
      const t = this.items[i];
      if (this.h.tick < at || (t.under >= 0 && this.stage[t.under] === 2) || this.crowded(t)) continue;
      this.mend(t);
    }
  }
  private mend(t: Item): void {
    this.hp[t.i] = t.def!.hp;
    this.back.delete(t.i);
    this.h.world.setWrecked(t.i, false);
    this.set(t.i, 0, [t.x, t.y, t.z], [0, 1, 0]);
    // Стол возвращают вместе с тем, что на нём было.
    for (const k of t.on) if (this.stage[k] === 2) this.mend(this.items[k]);
  }
  private crowded(t: Item): boolean {
    const r = Math.hypot(t.hx, t.hz) + CLEAR;
    for (const p of this.h.state.players.values()) if (p.alive && Math.hypot(p.x - t.x, p.z - t.z) < r && Math.abs(p.y + 0.9 - t.y) < t.hy + 2.5) return true;
    return false;
  }

  /**
   * Всё цело, как в начале боя. Клиенты узнают об этом из состояния. Но то, что сломалось в этот же тик, в состояние
   * уйти не успело, а событие о поломке уже в очереди: отменяем его вторым событием, иначе у клиента предмет пропал бы навсегда.
   */
  reset(): void {
    for (const t of this.items) {
      if (this.stage[t.i] && this.since[t.i] === this.h.tick) this.set(t.i, 0, [t.x, t.y, t.z], [0, 1, 0]);
      this.hp[t.i] = t.def?.hp ?? 0; this.stage[t.i] = 0;
    }
    for (const i of this.back.keys()) this.h.world.setWrecked(i, false);
    this.back.clear();
    this.h.state.props.clear();
  }
}

const clamp = (v: number, h: number) => (v < -h ? -h : v > h ? h : v);

/** Где луч входит в повёрнутый брусок; Infinity — мимо. Начало луча — относительно середины бруска. */
function enter(t: Item, x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  const ox = x * t.c - z * t.s, oz = x * t.s + z * t.c, vx = dx * t.c - dz * t.s, vz = dx * t.s + dz * t.c;
  let t0 = 0, t1 = Infinity;
  for (const [o, d, h] of [[ox, vx, t.hx], [y, dy, t.hy], [oz, vz, t.hz]] as const) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return Infinity; continue; }
    const a = (-h - o) / d, b = (h - o) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 <= t1 ? t0 : Infinity;
}
