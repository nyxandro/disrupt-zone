/** Переходы, которых нет в сетке путей: описанные автором уровня и найденные по самой карте. */
import { MOVE, PLAYER, RIDE, TICK_RATE } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Mover } from '../../../shared/sim/machines';
import type { World } from '../../../shared/sim/world';
import type { StoryLevel } from '../../../shared/story/types';
import { FREE } from '../../bots/probe';
import type { Atlas } from './atlas';
import { airTime } from './ground';

export type HopKind = 'rail' | 'pad' | 'mover' | 'jet' | 'jump' | 'lift';
export interface Hop {
  readonly n: number; readonly by: HopKind;
  /** Как назвать в отчёте. */
  readonly name: string;
  readonly from: V3; readonly to: V3;
  /** Узлы сетки, где переход начинается и кончается; -1 — в воздухе (пересадка с троса на трос). */
  readonly entry: number; readonly exit: number;
  /** Номера механизмов в World или -1. */
  readonly rail: number; readonly pad: number; readonly mover: number; readonly flow: number;
  readonly cost: number;
  /** Найден по карте, а не описан автором. */
  readonly auto: boolean;
  /** На какие переходы можно пересесть, не касаясь земли. */
  readonly chain: Hop[];
}

/** Узлы сетки стоят через столько метров. */
export const STEP = 0.5;
const MAX_LEAP_RISE = 0.85;
/** На сколько метров хватает бака джетпака с запасом. */
const FLIGHT = 19;
/** Через столько метров проверяем, свободен ли воздух на пути. */
const FLY_STEP = 0.4;
/** Клочки меньше этого — крышки шкафов, а не острова. */
const MIN_ISLE = 5;

export const show = (p: readonly number[]) => `(${p.map((v) => Math.round(v * 10) / 10).join(', ')})`;
/** Блок площадки, на котором стоят: самый просторный. */
export function widest<T extends readonly number[]>(boxes: readonly T[]): T {
  let best = boxes[0], area = 0;
  for (const b of boxes) { const s = (b[3] - b[0]) * (b[5] - b[2]); if (s > area + 0.01) { area = s; best = b; } }
  return best;
}

/** Площадка call приехала и стоит: сама не тронется, пока не пошлёт сценарий. */
export const parked = (m: Mover, clock: number) => m.def.mode === 'call' && clock >= m.run.at + m.ticks(m.run.from, m.run.to);

/** Зацепится ли летящий за трос k, если больше ничего не нажимать; wait — через сколько тиков это вообще возможно. */
export function catches(world: World, k: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, wait: number = RIDE.lock): number {
  const { def, path } = world.rails[k], off = def.pose === 'hang' ? RIDE.hang : -RIDE.stand;
  for (let i = wait + 1; i <= wait + 50; i += 2) {
    const t = i / TICK_RATE, px = x + vx * t, py = y + vy * t - MOVE.gravity * t * t / 2 + off, pz = z + vz * t;
    const d = path.nearest(px, py, pz);
    if (d > path.length - 1.2) continue;
    path.point(d, spot);
    if (Math.hypot(spot[0] - px, spot[2] - pz) < RIDE.reach - 0.12 && Math.abs(spot[1] - py) < RIDE.reachY - 0.15) return d;
  }
  return -1;
}
const spot: V3 = [0, 0, 0], way: V3 = [0, 0, 0];

/** Собирает переходы в карту дорог; живёт только на время сборки. */
export class Finder {
  constructor(private readonly a: Atlas, private readonly world: World) {}

  run(level: StoryLevel): void {
    this.addLinks(level);
    this.addRails(); this.addPads(); this.addMovers(); this.addLifts(); this.addJumps(); this.addFlights();
    this.addTransfers();
  }

  private addLinks(level: StoryLevel): void {
    const { world } = this;
    const find = (list: readonly { def: { id: string } }[], what: string, id: string | undefined, at: V3): number => {
      const k = list.findIndex((m) => m.def.id === id);
      if (k < 0) throw new Error(`LINK_ID_UNKNOWN: в переходе (links) от ${show(at)} указан ${what} «${id ?? ''}», а на карте есть: ${list.map((m) => m.def.id).join(', ') || 'ни одного'}`);
      return k;
    };
    for (const l of level.links) {
      const rail = l.by === 'rail' ? find(world.rails, 'трос', l.id, l.from) : -1, pad = l.by === 'pad' ? find(world.pads, 'пад-катапульта', l.id, l.from) : -1, mover = l.by === 'mover' ? find(world.movers, 'площадка', l.id, l.from) : -1;
      // Прыжок в восходящий поток — это уже подъём: дальше несёт он.
      const flow = l.by === 'jump' ? world.flows.findIndex((f) => f.kind === 'lift' && [l.from, l.to].some((p) => p[0] > f.min[0] - 2 && p[0] < f.max[0] + 2 && p[2] > f.min[2] - 2 && p[2] < f.max[2] + 2) && f.max[1] > l.to[1] - 1 && l.to[1] > l.from[1] + 1) : -1;
      const h = this.a.hop(flow >= 0 ? 'lift' : l.by, `${l.by}${l.id ? ` «${l.id}»` : ''} ${show(l.from)} → ${show(l.to)}`, l.from, l.to, { entry: pad >= 0 ? this.beside(pad) : this.a.near(...l.from, 5), exit: this.a.near(...l.to, 6), rail, pad, mover, flow, auto: false });
      if (h.entry < 0 && l.by !== 'rail' && l.by !== 'mover') this.a.doubts.push(`переход ${h.name}: рядом с from нет пола, на который можно встать`);
      if (h.exit < 0 && l.by !== 'rail' && l.by !== 'mover') this.a.doubts.push(`переход ${h.name}: рядом с to нет пола`);
    }
  }

  private addRails(): void {
    this.world.rails.forEach((r, rail) => {
      const off = r.def.pose === 'hang' ? RIDE.hang : -RIDE.stand, end = r.path.length;
      let entry = -1;
      const from: V3 = [0, 0, 0];
      for (let d = 0; d <= Math.min(8, end / 2) && entry < 0; d += 1) {
        r.path.point(d, from); from[1] -= off;
        const n = this.a.near(from[0], from[1], from[2], 2);
        if (n >= 0 && Math.hypot(this.a.nav.x[n] - from[0], this.a.nav.z[n] - from[2]) < 1.3) entry = n;
      }
      if (entry < 0) { r.path.point(0, from); from[1] -= off; }
      // Куда вынесет с конца: летим по дуге, пока не встретим пол.
      r.path.point(end, spot); r.path.dir(end, way);
      const v = r.def.speed, y0 = spot[1] - off, up = Math.max(way[1] * v, 0) + 1.5;
      let exit = -1;
      const to: V3 = [spot[0], y0, spot[2]];
      for (let t = 0.05; t < 1.6 && exit < 0; t += 0.05) {
        to[0] = spot[0] + way[0] * v * t; to[2] = spot[2] + way[2] * v * t;
        const y = y0 + up * t - MOVE.gravity * t * t / 2, floor = this.a.nav.probe.support(to[0], to[2], to[1] + 0.3);
        to[1] = y;
        if (floor > y - 0.05 && up - MOVE.gravity * t < 0) { to[1] = floor; exit = this.a.near(to[0], floor, to[2], 4); if (exit < 0) break; }
      }
      if (exit < 0) exit = this.a.near(spot[0], y0, spot[2], 6);
      if (this.a.hops.some((h) => h.rail === rail && !h.auto)) return;
      if (exit >= 0) { to[0] = this.a.nav.x[exit]; to[1] = this.a.nav.y[exit]; to[2] = this.a.nav.z[exit]; } else { to[0] = spot[0]; to[1] = y0; to[2] = spot[2]; }
      this.a.hop('rail', `трос «${r.def.id}»`, from, to, { entry, exit, rail, auto: true });
    });
  }

  /** Узел у края катапульты, с которого на неё заходят. */
  private beside(pad: number): number {
    const { def: p } = this.world.pads[pad];
    return this.a.around(p.x, p.y, p.z, Math.max(p.hx, p.hz) + 2, []).find((n) => !this.a.onPad(n) && this.a.isleSize[this.a.isle[n]] >= MIN_ISLE) ?? -1;
  }
  private addPads(): void {
    this.world.pads.forEach(({ def: p }, pad) => {
      if (this.a.hops.some((h) => h.pad === pad)) return;
      const at: V3 = [p.x, p.y, p.z], to: V3 = [...p.to], exit = this.a.near(...to, 5);
      if (exit < 0) this.a.doubts.push(`катапульта «${p.id}» бросает в ${show(to)}, а пола там нет`);
      this.a.hop('pad', `катапульта «${p.id}»`, at, to, { entry: this.beside(pad), exit, pad, auto: true });
    });
  }

  /** Качающиеся и кольцевые площадки: от остановки до остановки. Вызванные (call) ездят по воле сценария, их описывает автор. */
  private addMovers(): void {
    this.world.movers.forEach((m, mover) => {
      if (m.def.mode === 'call' || this.a.hops.some((h) => h.mover === mover)) return;
      const box = widest(m.def.boxes), stops: { at: V3; node: number }[] = [];
      const step = m.def.mode === 'swing' ? m.path.length : 3;
      for (let d = 0; d <= m.path.length + 0.01; d += step) {
        m.path.point(d, spot);
        const x = spot[0] + (box[0] + box[3]) / 2, y = spot[1] + box[4], z = spot[2] + (box[2] + box[5]) / 2, reach = Math.max(box[3] - box[0], box[5] - box[2]) / 2 + 1.6;
        const node = this.a.near(x, y, z, Math.ceil(reach / STEP));
        if (node < 0 || Math.abs(this.a.nav.y[node] - y) > 1 || stops.some((s) => this.a.isle[s.node] === this.a.isle[node])) continue;
        const dry = this.a.inland(node);
        stops.push({ at: [this.a.nav.x[dry], this.a.nav.y[dry], this.a.nav.z[dry]], node: dry });
      }
      for (const a of stops) for (const b of stops) if (a !== b) this.a.hop('mover', `площадка «${m.def.id}»`, a.at, b.at, { entry: a.node, exit: b.node, mover, auto: true });
    });
  }

  /** Восходящие потоки: снизу — на каждый этаж, мимо которого поднимает. */
  private addLifts(): void {
    const { nav } = this.a;
    this.world.flows.forEach((f, flow) => {
      if (f.kind !== 'lift' || this.a.hops.some((h) => h.flow === flow)) return;
      const cx = (f.min[0] + f.max[0]) / 2, cz = (f.min[2] + f.max[2]) / 2, r = Math.max(f.max[0] - f.min[0], f.max[2] - f.min[2]) / 2 + 2, floors: number[] = [];
      for (let y = f.min[1] - 1; y <= f.max[1] + 0.8; y += 1) {
        const n = this.a.around(cx, y, cz, r, []).find((k) => this.a.rim[k] < 2);
        if (n !== undefined && !floors.some((k) => Math.abs(nav.y[k] - nav.y[n]) < 0.5)) floors.push(n);
      }
      floors.sort((a, b) => nav.y[a] - nav.y[b]);
      for (const a of floors.slice(0, 1)) for (const e of floors.slice(1)) {
        const d = this.a.inland(e), at = (n: number): V3 => [nav.x[n], nav.y[n], nav.z[n]];
        if (this.a.isle[a] !== this.a.isle[d]) this.a.hop('lift', `поток «${f.id}» вверх к ${show(at(d))}`, at(a), at(d), { entry: a, exit: d, flow, auto: true });
      }
    });
  }

  /** Щели между островами, которые человек перепрыгнет с разбега. */
  private addJumps(): void {
    const { nav, count, isle, isleSize, edgeStart, edgeTo } = this.a, { x, y, z, probe } = nav;
    const direct = new Set<number>(), best = new Map<string, { a: number; d: number; l: number }>(), total = isleSize.length;
    for (let a = 0; a < count; a++) for (let k = edgeStart[a]; k < edgeStart[a + 1]; k++) if (isle[edgeTo[k]] !== isle[a]) direct.add(isle[a] * total + isle[edgeTo[k]]);
    const clear = (a: number, d: number) => {
      const t = airTime(y[d] - y[a]);
      for (let i = 1; i <= 6; i++) {
        const k = i / 7, s = t * k;
        if (probe.block(x[a] + (x[d] - x[a]) * k, y[a] + MOVE.jump * s - MOVE.gravity * s * s / 2 + 0.02, z[a] + (z[d] - z[a]) * k, PLAYER.height, null) !== FREE) return false;
      }
      return true;
    };
    for (let a = 0; a < count; a++) {
      if (this.a.rim[a] !== 1 || isleSize[isle[a]] < MIN_ISLE) continue;
      for (let q = 0; q < 16; q++) for (let l = 1; l <= 4.2; l += 0.4) {
        const px = x[a] + Math.sin(q * Math.PI / 8) * l, pz = z[a] + Math.cos(q * Math.PI / 8) * l;
        this.a.each(px, pz, px, pz, (d) => {
          const rise = y[d] - y[a], pair = isle[a] * total + isle[d];
          if (isle[d] === isle[a] || isleSize[isle[d]] < MIN_ISLE || rise > MAX_LEAP_RISE || rise < -6 || direct.has(pair)) return;
          const len = Math.hypot(x[d] - x[a], z[d] - z[a]);
          if (len > MOVE.sprint * 0.86 * airTime(rise) + 0.45) return;
          const key = `${pair}:${Math.floor(x[a] / 4)}:${Math.floor(z[a] / 4)}`, old = best.get(key);
          if ((!old || len < old.l) && this.a.rim[d] < 2 && clear(a, d)) best.set(key, { a, d, l: len });
        });
      }
    }
    for (const { a, d } of best.values()) {
      const e = this.a.inland(d);
      this.a.hop('jump', `прыжок ${show([x[a], y[a], z[a]])} → ${show([x[e], y[e], z[e]])}`, [x[a], y[a], z[a]], [x[e], y[e], z[e]], { entry: a, exit: e, auto: true, extra: 5 });
    }
  }

  /** Перелёты на джетпаке между островами: от края к краю, на сколько хватает бака. Без джетпака поиск их не замечает. */
  private addFlights(): void {
    const { nav: { x, y, z, probe }, isle, isleSize, rim } = this.a, shore: number[] = [], seen = new Set<string>();
    for (let n = 0; n < this.a.count; n++) {
      if (rim[n] !== 1 || isleSize[isle[n]] < MIN_ISLE * 3) continue;
      const key = `${isle[n]}:${Math.floor(x[n] / 3)}:${Math.floor(z[n] / 3)}`;
      if (!seen.has(key)) { seen.add(key); shore.push(n); }
    }
    const best = new Map<string, { a: number; d: number; l: number }>(), inners = new Map<number, number>();
    const inner = (d: number) => { let e = inners.get(d); if (e === undefined) inners.set(d, e = this.a.inland(d)); return e; };
    for (const a of shore) for (const d of shore) {
      if (isle[a] === isle[d]) continue;
      const l = Math.hypot(x[d] - x[a], z[d] - z[a]), rise = y[d] - y[a];
      if (l < 1.5 || l + Math.max(0, rise) * 0.6 > FLIGHT || rise < -25) continue;
      const key = `${isle[a]}:${isle[d]}:${Math.floor(x[a] / 12)}:${Math.floor(z[a] / 12)}`, old = best.get(key);
      if (old && old.l <= l) continue;
      // Летят не к кромке, а чуть дальше от края. Шаг короче игрока: редкой проверкой легко проскочить тонкую стену.
      const e = inner(d), dx = x[e] - x[a], dz = z[e] - z[a], top = Math.max(y[a], y[e]) + 1.5, steps = Math.ceil(Math.hypot(dx, dz) / FLY_STEP);
      let clear = true;
      for (let i = 1; i < steps && clear; i++) clear = probe.block(x[a] + dx * i / steps, top, z[a] + dz * i / steps, PLAYER.height, null) === FREE;
      if (clear) best.set(key, { a, d, l });
    }
    for (const { a, d } of best.values()) {
      const e = inner(d), from: V3 = [x[a], y[a], z[a]], to: V3 = [x[e], y[e], z[e]];
      this.a.hop('jet', `перелёт ${show(from)} → ${show(to)}`, from, to, { entry: a, exit: e, auto: true, extra: 6 });
    }
  }

  /** Пересадки без земли под ногами: с троса на трос и с площадки на площадку. */
  private addTransfers(): void {
    const { rails } = this.world;
    for (const a of this.a.hops) for (const b of this.a.hops) {
      if (a === b || (a.rail < 0 && a.mover < 0) || (b.rail < 0 && b.mover < 0) || (a.rail >= 0 && a.rail === b.rail) || (a.mover >= 0 && a.mover === b.mover)) continue;
      const close = Math.hypot(a.to[0] - b.from[0], a.to[1] - b.from[1], a.to[2] - b.from[2]) < 3.2;
      if (close && (a.exit < 0 || b.entry < 0 || a.exit === b.entry)) { a.chain.push(b); continue; }
      if (a.rail < 0 || b.rail < 0) continue;
      const pa = rails[a.rail].path, pb = rails[b.rail].path;
      if (pa.min[0] > pb.max[0] + 9 || pa.max[0] < pb.min[0] - 9 || pa.min[2] > pb.max[2] + 9 || pa.max[2] < pb.min[2] - 9) continue;
      const v = rails[a.rail].def.speed, off = rails[a.rail].def.pose === 'hang' ? RIDE.hang : -RIDE.stand;
      for (let d = 3; d < pa.length - 1; d += 1.5) {
        pa.point(d, spot); pa.dir(d, way);
        const f = Math.hypot(way[0], way[2]) || 1, sx = -way[2] / f * RIDE.leap, sz = way[0] / f * RIDE.leap, x = spot[0], y = spot[1] - off, z = spot[2], vx = way[0] * v, vy = Math.max(way[1] * v, 0) + MOVE.jump, vz = way[2] * v;
        const hit = [0, 1, -1].some((s) => catches(this.world, b.rail, x, y, z, vx + sx * s, vy, vz + sz * s) >= 0);
        if (hit) { a.chain.push(b); break; }
      }
    }
  }
}
