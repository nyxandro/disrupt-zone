/**
 * Карта дорог напарника: сетка путей уровня плюс переходы, которых в ней нет, — тросы, катапульты, площадки, джетпак, прыжки.
 * Что автор уровня не описал в links, но что видно из карты (тросы, катапульты, качающиеся площадки, щели под прыжок), находим сами.
 */
import { PLAYER, RIDE } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { HazardDef } from '../../../shared/sim/machines';
import type { World } from '../../../shared/sim/world';
import type { StoryLevel } from '../../../shared/story/types';
import { DROP, JUMP, WALK, type Nav } from '../../bots/nav';
import { Finder, STEP, type Hop, type HopKind } from './links';

export { DROP, JUMP, WALK };
/** Шаг дороги — переход: номер узла минус count — его место в hops. */
export const HOP = 3;

const MAX_ROUTE = 900;
const MAX_VISITED = 90_000;
const H_SCALE = 1.08;
/** Плата за переход сверх длины: пешком спокойнее. */
const TOLL: Record<HopKind, number> = { rail: 3, pad: 2, mover: 12, jet: 9, jump: 3, lift: 4 };

export interface Route { n: number; node: Int32Array; kind: Uint8Array; glass: Int16Array; complete: boolean }
export const newRoute = (): Route => ({ n: 0, node: new Int32Array(MAX_ROUTE), kind: new Uint8Array(MAX_ROUTE), glass: new Int16Array(MAX_ROUTE), complete: false });

export interface Goal { node: number; /** Цель стоит на этой площадке. */ mover: number; x: number; y: number; z: number }
export interface SearchOpt { jet: boolean; seed: number; /** Личные обиды на переходы: прибавка к цене. */ grudge: ReadonlyMap<number, number>; avoid: number; /** Насколько больно идти мимо avoid: растёт, если застрял там не в первый раз. */ sore?: number;
  /** Только своими силами: без тросов, катапульт и площадок, и без прыжков, которые уже не вышли. */ foot?: boolean;
  /** Дальше этого не искать: дорога длиннее всё равно не нужна. */ far?: number }

/** Место, где ходить нельзя или не стоит, пока механизм в таком состоянии. */
interface Zone { kind: 'gate' | 'hazard' | 'pad' | 'rail'; id: string; off?: boolean; cost: number }

const spot: V3 = [0, 0, 0];

export class Atlas {
  readonly count: number;
  readonly hops: Hop[] = [];
  /** Что в описании переходов выглядит ошибкой: печатает автопроходчик. */
  readonly doubts: string[] = [];
  readonly buildMs: number;

  readonly edgeStart: Int32Array;
  readonly edgeTo: Int32Array;
  private readonly edgeKind: Uint8Array;
  private readonly edgeGlass: Int16Array;
  private readonly edgeCost: Float32Array;
  private readonly cellStart: Int32Array;
  private readonly nx: number; private readonly nz: number; private readonly x0: number; private readonly z0: number;

  readonly zones: Zone[] = [];
  /** Какая зона накрывает узел: номер плюс один. */
  readonly zoneOf: Uint16Array;
  private readonly toll: Float32Array;
  /** Первый переход, начинающийся в узле, плюс один; дальше по цепочке nextAt. */
  private readonly firstAt: Int32Array;
  private readonly nextAt: number[] = [];
  /** Остров: узлы, между которыми можно ходить туда и обратно. */
  readonly isle: Int32Array;
  readonly isleSize: Int32Array;

  private readonly g: Float32Array; private readonly est: Float32Array;
  private readonly from: Int32Array; private readonly via: Int32Array;
  private readonly open: Uint32Array; private readonly closed: Uint32Array;
  private stamp = 0;
  private heapNode = new Int32Array(4096); private heapKey = new Float32Array(4096); private heapN = 0;

  /** world нужен только на время сборки: карта дорог общая для всех комнат уровня. */
  constructor(readonly nav: Nav, private readonly world: World, level: StoryLevel) {
    const t0 = performance.now();
    this.count = nav.count;
    // Сетка держит свои рёбра закрытыми: читаем их через скобки и ничего в ней не меняем.
    this.edgeStart = nav.edgeStart; this.edgeTo = nav.edgeTo; this.edgeKind = nav.edgeKind; this.edgeGlass = nav.edgeGlass; this.edgeCost = nav.edgeCost;
    this.cellStart = nav.cellStart; this.nx = nav.nx; this.nz = nav.nz; this.x0 = nav.x0; this.z0 = nav.z0;
    this.zoneOf = new Uint16Array(this.count); this.firstAt = new Int32Array(this.count);
    this.isle = new Int32Array(this.count).fill(-1);
    this.isleSize = this.islands();
    this.rim = this.rims();
    this.markZones();
    new Finder(this, world).run(level);
    this.toll = new Float32Array(this.zones.length + 1);
    const total = this.count + this.hops.length;
    this.g = new Float32Array(total); this.est = new Float32Array(total); this.from = new Int32Array(total); this.via = new Int32Array(total);
    this.open = new Uint32Array(total); this.closed = new Uint32Array(total);
    this.buildMs = performance.now() - t0;
  }

  /** Ближайшее место, где твёрдо стоят, не дальше cells клеток; -1 — рядом нет пола. Кромку берём, только если больше нечего. */
  near(x: number, y: number, z: number, cells = 3): number {
    return this.around(x, y, z, (cells + 0.5) * STEP, []).find((n) => this.rim[n] < 2) ?? this.nav.nodeAt(x, y, z, cells, false);
  }

  /** Узлы не дальше r от точки, от ближнего к дальнему. */
  around(x: number, y: number, z: number, r: number, out: number[]): number[] {
    const { nav } = this, far = (n: number) => (nav.x[n] - x) ** 2 + (nav.z[n] - z) ** 2 + (nav.y[n] - y) ** 2 * 4;
    out.length = 0;
    this.each(x - r, z - r, x + r, z + r, (n) => { if (Math.abs(nav.y[n] - y) < 1.3 && Math.hypot(nav.x[n] - x, nav.z[n] - z) <= r) out.push(n); });
    return out.sort((a, b) => far(a) - far(b));
  }
  /** Где узел: 0 — в глубине, 1 — у края, 2 — на самой кромке, под центром ступни пустота. */
  readonly rim: Uint8Array;
  private rims(): Uint8Array {
    const { nav: { x, y, z, probe }, edgeStart, edgeTo } = this, rim = new Uint8Array(this.count), few = (n: number) => edgeStart[n + 1] - edgeStart[n] < 8;
    for (let n = 0; n < this.count; n++) if (few(n)) rim[n] = probe.support(x[n], z[n], y[n] + 0.01, 0.02) < y[n] - 0.5 ? 2 : 1;
    for (let n = 0; n < this.count; n++) if (rim[n] === 2) for (let k = edgeStart[n]; k < edgeStart[n + 1]; k++) if (rim[edgeTo[k]] === 0) rim[edgeTo[k]] = 1;
    return rim;
  }
  /** Место рядом с узлом, но подальше от края: туда сходят и приземляются. */
  inland(n: number): number {
    const { x, y, z } = this.nav;
    return this.around(x[n], y[n], z[n], 1.6, []).find((k) => this.isle[k] === this.isle[n] && this.rim[k] === 0) ?? n;
  }
  /** Стоит ли узел на катапульте: ждать там нельзя. */
  onPad(n: number): boolean { return this.zoneOf[n] > 0 && this.zones[this.zoneOf[n] - 1].kind === 'pad'; }

  // ───────────── устройство ─────────────

  /** Острова — наборы узлов с дорогой туда и обратно (алгоритм Тарьяна без рекурсии). */
  private islands(): Int32Array {
    const { count, edgeStart, edgeTo, isle } = this;
    const index = new Int32Array(count).fill(-1), low = new Int32Array(count), next = new Int32Array(count), stack: number[] = [], call: number[] = [], on = new Uint8Array(count), sizes: number[] = [];
    let n = 0;
    for (let root = 0; root < count; root++) {
      if (index[root] >= 0) continue;
      call.push(root);
      while (call.length) {
        const a = call[call.length - 1];
        if (index[a] < 0) { index[a] = low[a] = n++; next[a] = edgeStart[a]; stack.push(a); on[a] = 1; }
        let deeper = false;
        while (next[a] < edgeStart[a + 1]) {
          const d = edgeTo[next[a]];
          if (index[d] < 0) { call.push(d); deeper = true; break; }
          if (on[d]) low[a] = Math.min(low[a], low[d]);
          next[a]++;
        }
        if (deeper) continue;
        call.pop();
        if (call.length) { const up = call[call.length - 1]; low[up] = Math.min(low[up], low[a]); }
        if (low[a] !== index[a]) continue;
        let size = 0;
        for (;;) { const d = stack.pop()!; on[d] = 0; isle[d] = sizes.length; size++; if (d === a) break; }
        sizes.push(size);
      }
    }
    return Int32Array.from(sizes);
  }

  /** Узлы в прямоугольнике. */
  each(x0: number, z0: number, x1: number, z1: number, fn: (n: number) => void): void {
    const cx0 = Math.max(0, Math.floor((x0 - this.x0) / STEP)), cx1 = Math.min(this.nx - 1, Math.floor((x1 - this.x0) / STEP));
    const cz0 = Math.max(0, Math.floor((z0 - this.z0) / STEP)), cz1 = Math.min(this.nz - 1, Math.floor((z1 - this.z0) / STEP));
    for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = cz * this.nx + cx;
      for (let i = this.cellStart[c]; i < this.cellStart[c + 1]; i++) fn(i);
    }
  }

  private zone(z: Zone, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, pad: number): void {
    const { nav } = this, id = this.zones.length;
    this.each(x0 - pad, z0 - pad, x1 + pad, z1 + pad, (n) => {
      if (nav.x[n] < x0 - pad || nav.x[n] > x1 + pad || nav.z[n] < z0 - pad || nav.z[n] > z1 + pad || nav.y[n] + PLAYER.height <= y0 || nav.y[n] >= y1) return;
      if (this.zoneOf[n] === 0 || z.cost > this.zones[this.zoneOf[n] - 1].cost) this.zoneOf[n] = id;
    });
  }

  private markZones(): void {
    const { map } = this.world, open = (z: Zone) => { this.zones.push(z); return z; };
    for (const h of map.hazards ?? []) {
      const p = h.path ?? [[0, 0, 0] as const], b = h.box;
      const z = open({ kind: 'hazard', id: h.id, off: h.off, cost: always(h) ? 90 : 3 });
      for (let i = 0; i < p.length; i++) {
        const a = p[i], c = p[Math.min(p.length - 1, i + 1)], lo = (k: 0 | 1 | 2) => h.at[k] + Math.min(a[k], c[k]) + b[k], hi = (k: 0 | 1 | 2) => h.at[k] + Math.max(a[k], c[k]) + b[k + 3];
        this.zone(z, lo(0), lo(1), lo(2), hi(0), hi(1), hi(2), PLAYER.half + 0.1);
      }
    }
    for (const r of this.world.rails) {
      const z = open({ kind: 'rail', id: r.def.id, off: r.def.off, cost: 8 }), off = r.def.pose === 'hang' ? RIDE.hang : -RIDE.stand;
      for (let d = 0; d < r.path.length; d += 0.8) {
        r.path.point(d, spot);
        this.zone(z, spot[0], spot[1] - off - RIDE.reachY + PLAYER.height, spot[2], spot[0], spot[1] - off + RIDE.reachY, spot[2], RIDE.reach);
      }
    }
    for (const { def: p } of this.world.pads) this.zone(open({ kind: 'pad', id: p.id, off: p.off, cost: Infinity }), p.x - p.hx, p.y - 0.4, p.z - p.hz, p.x + p.hx, p.y + 0.4, p.z + p.hz, 0.3);
    for (const g of map.gates ?? []) {
      const z = open({ kind: 'gate', id: g.id, cost: Infinity });
      for (const b of g.boxes) this.zone(z, b.min[0], b.min[1], b.min[2], b.max[0], b.max[1], b.max[2], PLAYER.half);
    }
  }

  hop(by: HopKind, name: string, from: V3, to: V3, o: { entry: number; exit: number; rail?: number; pad?: number; mover?: number; flow?: number; auto: boolean; extra?: number }): Hop {
    const n = this.hops.length;
    const h: Hop = {
      n, by, name, from, to, entry: o.entry, exit: o.exit, rail: o.rail ?? -1, pad: o.pad ?? -1, mover: o.mover ?? -1, flow: o.flow ?? -1, auto: o.auto, chain: [],
      cost: Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) * H_SCALE + TOLL[by] + (o.extra ?? 0),
    };
    this.hops.push(h);
    this.nextAt.push(0);
    if (h.entry >= 0) { this.nextAt[n] = this.firstAt[h.entry]; this.firstAt[h.entry] = n + 1; }
    return h;
  }

  // ───────────── поиск ─────────────

  /** Кратчайшая дорога из любого из начал; world — мир своей комнаты: в нём видно, какие ворота открыты. Нет дороги — ведём к самому близкому к цели месту, complete = false. */
  search(world: World, starts: readonly { node: number; cost: number }[], goal: Goal, o: SearchOpt, out: Route): boolean {
    const { count, hops, zoneOf, toll, g, est, from, via, open, closed, edgeStart, edgeTo, edgeKind, edgeGlass, edgeCost, firstAt, nextAt } = this, { x, y, z } = this.nav;
    for (let i = 0; i < this.zones.length; i++) {
      const q = this.zones[i], works = q.kind === 'gate' ? !(world.switched.get(q.id) ?? false) : world.works(q);
      toll[i + 1] = works ? q.cost : 0;
    }
    const stamp = ++this.stamp;
    const rest = (n: number) => {
      const p = n < count ? null : hops[n - count].to, dx = (p ? p[0] : x[n]) - goal.x, dy = (p ? p[1] : y[n]) - goal.y, dz = (p ? p[2] : z[n]) - goal.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) * H_SCALE;
    };
    this.heapN = 0;
    let best = -1, bh = Infinity, visited = 0, done = false;
    const reach = (n: number, cost: number, by: number, edge: number) => {
      if (closed[n] === stamp) return;
      if (open[n] !== stamp) { open[n] = stamp; est[n] = rest(n); } else if (cost >= g[n]) return;
      g[n] = cost; from[n] = by; via[n] = edge;
      this.push(n, cost + est[n]);
    };
    const board = (h: Hop, cost: number, by: number) => {
      if (o.foot && (h.rail >= 0 || h.pad >= 0 || h.mover >= 0 || o.grudge.has(h.n))) return;
      if ((h.by === 'jet' && !o.jet) || (h.rail >= 0 && !world.works(world.rails[h.rail].def)) || (h.pad >= 0 && !world.works(world.pads[h.pad].def)) || (h.flow >= 0 && !world.works(world.flows[h.flow]))) return;
      reach(count + h.n, cost + h.cost + (o.grudge.get(h.n) ?? 0), by, -1);
    };
    for (const s of starts) reach(s.node, s.cost, -1, -1);
    while (this.heapN > 0 && visited < MAX_VISITED) {
      const a = this.pop();
      if (closed[a] === stamp) continue;
      if (o.far !== undefined && g[a] + est[a] > o.far) break;
      closed[a] = stamp; visited++;
      if (a === goal.node || (a >= count && goal.mover >= 0 && hops[a - count].mover === goal.mover)) { best = a; done = true; break; }
      if (a >= count) {
        const h = hops[a - count];
        if (h.exit >= 0) reach(h.exit, g[a], a, -1);
        for (const c of h.chain) board(c, g[a], a);
        continue;
      }
      if (est[a] < bh) { bh = est[a]; best = a; }
      for (let k = edgeStart[a]; k < edgeStart[a + 1]; k++) {
        const d = edgeTo[k];
        if (closed[d] === stamp) continue;
        let cost = edgeCost[k];
        const zone = zoneOf[d];
        if (zone) { cost += toll[zone] * 0.5; if (cost === Infinity) continue; }
        if (edgeGlass[k] >= 0 && !world.broken.has(edgeGlass[k])) cost += 10;
        if (o.avoid >= 0 && Math.abs(x[d] - x[o.avoid]) < 0.8 && Math.abs(z[d] - z[o.avoid]) < 0.8 && Math.abs(y[d] - y[o.avoid]) < 1) cost += o.sore ?? 8;
        // Личный вкус: трое напарников не должны бежать гуськом след в след.
        cost *= 1 + (((Math.floor(x[d] / 3) * 7 + Math.floor(z[d] / 3) * 13 + o.seed) & 7) * 0.03);
        reach(d, g[a] + cost, a, k);
      }
      for (let h = firstAt[a]; h > 0; h = nextAt[h - 1]) board(hops[h - 1], g[a], a);
    }
    out.complete = done; out.n = 0;
    if (best < 0) return false;
    let n = 0;
    for (let a = best; a >= 0; a = from[a]) n++;
    let skip = Math.max(0, n - MAX_ROUTE);
    if (skip > 0) out.complete = false;
    out.n = n - skip;
    let i = out.n - 1;
    for (let a = best; a >= 0; a = from[a]) {
      if (skip > 0) { skip--; continue; }
      out.node[i] = a; out.kind[i] = a >= count ? HOP : via[a] < 0 ? WALK : edgeKind[via[a]]; out.glass[i] = a >= count || via[a] < 0 ? -1 : edgeGlass[via[a]];
      i--;
    }
    return true;
  }

  private push(node: number, key: number): void {
    if (this.heapN === this.heapNode.length) {
      const nodes = new Int32Array(this.heapN * 2), keys = new Float32Array(this.heapN * 2);
      nodes.set(this.heapNode); keys.set(this.heapKey);
      this.heapNode = nodes; this.heapKey = keys;
    }
    const N = this.heapNode, K = this.heapKey;
    let i = this.heapN++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (K[p] <= key) break;
      N[i] = N[p]; K[i] = K[p]; i = p;
    }
    N[i] = node; K[i] = key;
  }
  private pop(): number {
    const N = this.heapNode, K = this.heapKey, top = N[0], n = --this.heapN;
    if (n === 0) return top;
    const node = N[n], key = K[n];
    let i = 0;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= n) break;
      if (c + 1 < n && K[c + 1] < K[c]) c++;
      if (K[c] >= key) break;
      N[i] = N[c]; K[i] = K[c]; i = c;
    }
    N[i] = node; K[i] = key;
    return top;
  }
}

/** Ловушка бьёт всегда, пока включена: сквозь неё не ходят. */
const always = (h: HazardDef) => !h.path && (h.on ?? 0) === 0;
const byNav = new WeakMap<Nav, Atlas>();
/** Карта дорог уровня: одна на все комнаты с ним. */
export function atlasFor(nav: Nav, world: World, level: StoryLevel): Atlas {
  let a = byNav.get(nav);
  if (!a) { a = new Atlas(nav, world, level); byNav.set(nav, a); }
  return a;
}
