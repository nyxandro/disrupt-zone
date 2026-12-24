import { PLAYER } from '../../shared/config';
import type { MapDef } from '../../shared/maps/types';
import { propDef, type AnyProp, type PropKind } from '../../shared/props';
import type { World } from '../../shared/sim/world';
import { Probe, WALL } from './probe';

/** Как попасть в соседний узел: пешком (в том числе по ступенькам), запрыгнуть, спрыгнуть. */
export const WALK = 0;
export const JUMP = 1;
export const DROP = 2;

const STEP = 0.5;
const COARSE = 4;
/** Выше этого с места не запрыгнуть: вершина прыжка около 1.04 м. */
const MAX_JUMP = 0.95;
const MAX_DROP = 4.6;
const JUMP_COST = 2.4;
/** Обход до стольких метров лучше, чем стоять и бить стекло. */
const GLASS_COST = 13;
const MAX_VISITED = 7000;
const COVER_COUNT = 30;
/** Плата за балансирование на кромке: перила, спинки, край стола. */
const PERCH_COST = 3;

/** Сдвиги внутри клетки: в узком проёме центр клетки часто оказывается в косяке. */
const OFFSETS: readonly (readonly [number, number])[] = [
  [0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12], [0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12],
  [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22], [0.22, 0.22], [-0.22, 0.22], [0.22, -0.22], [-0.22, -0.22],
];

/** Чем бот может развлечься в точке, пока врагов нет. */
export type SpotFun = 'pee' | 'dance' | 'look';
export interface Spot { node: number; lookX: number; lookY: number; lookZ: number; fun: SpotFun }

const SPOT_PROPS: Partial<Record<AnyProp, SpotFun>> = {
  toilet: 'pee', urinal: 'pee', bigPlant: 'pee', aquarium: 'pee', goldenRobot: 'pee', bossDesk: 'pee',
  arcade: 'dance', whiteboard: 'dance', pingpong: 'dance', tv: 'dance',
  // завод
  bossHologram: 'pee', chargePod: 'pee', timeClock: 'pee', kpiBoard: 'dance', conveyor: 'dance', controlDesk: 'look', agentWorker: 'look', roboArm: 'look',
  // песчаный город
  camel: 'pee', stoneWell: 'pee', palm: 'pee', cyberPickup: 'pee', siteMark: 'dance', gpuStall: 'look', bombDeploy: 'look', dataCrate: 'look',
  waterCooler: 'look', coffeeMachine: 'look', serverRack: 'look', receptionDesk: 'look', meetingTable: 'look',
};

/** Найденный путь: номера узлов и способ попасть в каждый из них. */
export interface Path { n: number; node: Int32Array; kind: Uint8Array; glass: Int16Array; complete: boolean }
export const MAX_PATH = 640;
export const newPath = (): Path => ({
  n: 0, node: new Int32Array(MAX_PATH), kind: new Uint8Array(MAX_PATH), glass: new Int16Array(MAX_PATH), complete: false,
});

/** Таблица разнобоя: одинаковые боты должны ходить разными дорогами. */
const NOISE = Float32Array.from({ length: 1024 }, (_, i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return 1 + (s - Math.floor(s)) * 0.7;
});

/** Сетка проходимости карты. Зависит только от карты, поэтому одна на все комнаты с ней. */
export class Nav {
  readonly probe: Probe;
  readonly count: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly spots: Spot[] = [];
  readonly buildMs: number;
  /** Диагональ арены, м. */
  readonly span: number;
  /** Узлы, из которых можно вернуться к точкам возрождения и куда от них можно попасть. */
  readonly main: Uint8Array;
  /** Узлы, куда доходят пешком, без прыжков: пол, а не шкафы. */
  readonly ground: Uint8Array;

  // Сама сетка и её рёбра: по ним напарники в прохождении строят свою карту переходов (server/story/buddy/atlas.ts).
  readonly x0: number;
  readonly z0: number;
  readonly nx: number;
  readonly nz: number;
  readonly cellStart: Int32Array;
  readonly edgeStart: Int32Array;
  readonly edgeTo: Int32Array;
  readonly edgeKind: Uint8Array;
  readonly edgeGlass: Int16Array;
  readonly edgeCost: Float32Array;
  private readonly coarse: Uint16Array;

  // Рабочая память поиска; поиски идут строго по одному.
  private readonly g: Float32Array;
  /** Оценка остатка пути, чтобы не считать корень дважды. */
  private readonly est: Float32Array;
  private readonly from: Int32Array;
  private readonly via: Int32Array;
  private readonly open: Uint32Array;
  private readonly closed: Uint32Array;
  private stamp = 0;
  private heapNode: Int32Array;
  private heapKey: Float32Array;
  private heapN = 0;
  private readonly queue: Int32Array;

  constructor(world: World) {
    const area = world.map.bounds;
    this.span = Math.hypot(area.max[0] - area.min[0], area.max[2] - area.min[2]);
    const t0 = performance.now();
    const probe = this.probe = new Probe(world);
    const { min, max } = world.map.bounds;
    this.x0 = min[0]; this.z0 = min[2];
    this.nx = Math.max(1, Math.ceil((max[0] - min[0]) / STEP));
    this.nz = Math.max(1, Math.ceil((max[2] - min[2]) / STEP));
    const xs: number[] = [], ys: number[] = [], zs: number[] = [], tops: number[] = [];
    this.cellStart = new Int32Array(this.nx * this.nz + 1);
    for (let cz = 0; cz < this.nz; cz++) for (let cx = 0; cx < this.nx; cx++) {
      const first = xs.length;
      const mx = min[0] + (cx + 0.5) * STEP, mz = min[2] + (cz + 0.5) * STEP;
      // Первый проход с запасом от стен, второй — впритык, для узких мест и лестниц.
      for (const half of [PLAYER.half + 0.08, PLAYER.half]) for (const [ox, oz] of OFFSETS) {
        const x = mx + ox, z = mz + oz;
        probe.tops(x, z, tops);
        for (const top of tops) {
          if (top < min[1] || top > max[1] - 1) continue;
          let known = false;
          for (let i = first; i < ys.length; i++) if (Math.abs(ys[i] - top) < 0.3) { known = true; break; }
          if (known || probe.block(x, top, z, PLAYER.height, null, half) === WALL) continue;
          xs.push(x); ys.push(top); zs.push(z);
        }
      }
      this.cellStart[cz * this.nx + cx + 1] = xs.length;
    }
    this.count = xs.length;
    this.x = Float32Array.from(xs); this.y = Float32Array.from(ys); this.z = Float32Array.from(zs);

    // Опора только под краем ступней, а под центром пустота глубже полуметра.
    const perch = Uint8Array.from(xs, (x, i) => (probe.support(x, zs[i], ys[i] + 0.01, 0.02) < ys[i] - 0.5 ? 1 : 0));

    const to: number[] = [], kinds: number[] = [], glasses: number[] = [], costs: number[] = [];
    this.edgeStart = new Int32Array(this.count + 1);
    for (let cz = 0; cz < this.nz; cz++) for (let cx = 0; cx < this.nx; cx++) {
      const c = cz * this.nx + cx;
      for (let a = this.cellStart[c]; a < this.cellStart[c + 1]; a++) {
        const first = to.length;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const ex = cx + dx, ez = cz + dz;
          if ((dx === 0 && dz === 0) || ex < 0 || ez < 0 || ex >= this.nx || ez >= this.nz) continue;
          const e = ez * this.nx + ex;
          for (let d = this.cellStart[e]; d < this.cellStart[e + 1]; d++) {
            const kind = this.link(a, d);
            if (kind < 0) continue;
            const rise = this.y[d] - this.y[a];
            const len = Math.hypot(this.x[d] - this.x[a], this.z[d] - this.z[a]);
            to.push(d); kinds.push(kind); glasses.push(probe.glass);
            costs.push(len + (kind === WALK ? Math.max(0, rise) * 0.6 : kind === JUMP ? JUMP_COST : 1 - rise * 0.35) + perch[d] * PERCH_COST);
          }
        }
        // У стен и углов чуть дороже: боты держатся середины прохода.
        const tight = 1 + Math.max(0, 8 - (to.length - first)) * 0.05;
        for (let k = first; k < to.length; k++) costs[k] *= tight;
        this.edgeStart[a + 1] = to.length;
      }
    }
    this.edgeTo = Int32Array.from(to); this.edgeKind = Uint8Array.from(kinds);
    this.edgeGlass = Int16Array.from(glasses); this.edgeCost = Float32Array.from(costs);

    this.g = new Float32Array(this.count); this.est = new Float32Array(this.count); this.from = new Int32Array(this.count); this.via = new Int32Array(this.count);
    this.open = new Uint32Array(this.count); this.closed = new Uint32Array(this.count);
    this.heapNode = new Int32Array(this.count * 2 + 64); this.heapKey = new Float32Array(this.count * 2 + 64);
    this.queue = new Int32Array(this.count);
    const cw = Math.ceil(this.nx * STEP / COARSE) + 1;
    this.coarse = Uint16Array.from(xs, (x, i) => Math.floor((zs[i] - this.z0) / COARSE) * cw + Math.floor((x - this.x0) / COARSE) + Math.floor((ys[i] + 50) / 2.5) * 977);

    const seeds = this.seeds(world.map);
    this.ground = this.flood(seeds, true, false);
    const fwd = this.flood(seeds, false, false), back = this.flood(seeds, false, true);
    this.main = fwd.map((v, i) => v & back[i]);
    this.placeSpots(world.map);
    this.buildMs = performance.now() - t0;
  }

  /** Вид перехода между соседними узлами или -1. Номер стекла остаётся в probe.glass. */
  private link(a: number, d: number): number {
    const { x, y, z, probe } = this;
    const rise = y[d] - y[a];
    if (rise > MAX_JUMP || rise < -MAX_DROP) return -1;
    if (probe.trace(x[a], y[a], z[a], x[d], z[d], null, 0.1) && Math.abs(probe.endY - y[d]) < 0.06) return probe.fell ? DROP : WALK;
    if (rise < 0.05) return -1;
    // Прыжок: над головой есть место, и на высоте цели ничто не мешает.
    if (probe.block(x[a], y[a], z[a], PLAYER.height + rise + 0.05, null) !== -1) return -1;
    if (probe.block(x[d], y[d], z[d], PLAYER.height + 0.05, null) !== -1) return -1;
    const mx = (x[a] + x[d]) / 2, mz = (z[a] + z[d]) / 2;
    if (probe.block(mx, y[d] + 0.02, mz, PLAYER.height, null) !== -1) return -1;
    probe.glass = -1;
    return JUMP;
  }

  private seeds(map: MapDef): number[] {
    const out: number[] = [];
    for (const team of map.spawns) for (const s of team) {
      const n = this.nodeAt(s.x, s.y, s.z, 2, false);
      if (n >= 0) out.push(n);
    }
    if (out.length === 0) throw new Error('BOT_NAV_NO_SPAWN: ни одна точка возрождения карты не стоит на проходимом полу, ботам негде ходить');
    // Берём одну точку: остальные обязаны быть с ней связаны, иначе это разные острова.
    return out.slice(0, 1);
  }

  private flood(seeds: number[], walkOnly: boolean, reverse: boolean): Uint8Array {
    const seen = new Uint8Array(this.count);
    const queue = [...seeds];
    for (const s of seeds) seen[s] = 1;
    let start = this.edgeStart, next = this.edgeTo as ArrayLike<number>;
    if (reverse) {
      start = new Int32Array(this.count + 1);
      for (const t of this.edgeTo) start[t + 1]++;
      for (let i = 0; i < this.count; i++) start[i + 1] += start[i];
      const fill = start.slice(0, this.count), src = new Int32Array(this.edgeTo.length);
      for (let a = 0; a < this.count; a++) for (let k = this.edgeStart[a]; k < this.edgeStart[a + 1]; k++) src[fill[this.edgeTo[k]]++] = a;
      next = src;
    }
    for (let h = 0; h < queue.length; h++) {
      const a = queue[h];
      for (let k = start[a]; k < start[a + 1]; k++) {
        if (walkOnly && (this.edgeKind[k] !== WALK || this.edgeGlass[k] >= 0)) continue;
        const d = next[k];
        if (!seen[d]) { seen[d] = 1; queue.push(d); }
      }
    }
    return seen;
  }

  private placeSpots(map: MapDef): void {
    const add = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fun: SpotFun) => {
      const n = this.nodeAt(x, y, z, 4);
      if (n < 0 || !this.ground[n]) return;
      for (const s of this.spots) if (Math.hypot(this.x[s.node] - this.x[n], this.z[s.node] - this.z[n]) < 2 && Math.abs(this.y[s.node] - this.y[n]) < 1) return;
      this.spots.push({ node: n, lookX: lx, lookY: ly, lookZ: lz, fun });
    };
    for (const p of map.props) {
      const fun = SPOT_PROPS[p.kind];
      if (!fun) continue;
      const [, h, d] = propDef(p.kind).size;
      const a = (p.rot ?? 0) * Math.PI / 2, reach = d / 2 + 0.75;
      add(p.x + Math.sin(a) * reach, p.y, p.z + Math.cos(a) * reach, p.x, p.y + h * 0.5, p.z, fun);
    }
    for (const k of map.pickups) add(k.x, k.y, k.z, k.x, k.y, k.z, 'look');
    // Добор до равномерного покрытия: каждый раз самый удалённый от уже выбранных узел.
    const near = new Float32Array(this.count).fill(Infinity);
    const relax = (n: number) => {
      for (let i = 0; i < this.count; i++) {
        const d = Math.hypot(this.x[i] - this.x[n], (this.y[i] - this.y[n]) * 3, this.z[i] - this.z[n]);
        if (d < near[i]) near[i] = d;
      }
    };
    for (const s of this.spots) relax(s.node);
    for (let k = 0; k < COVER_COUNT; k++) {
      let best = -1, bd = 4;
      for (let i = 0; i < this.count; i++) {
        if (!this.ground[i] || !this.main[i] || near[i] <= bd || this.edgeStart[i + 1] - this.edgeStart[i] < 8) continue;
        best = i; bd = near[i] === Infinity ? 1e9 : near[i];
        if (near[i] === Infinity) break;
      }
      if (best < 0) break;
      this.spots.push({ node: best, lookX: (map.bounds.min[0] + map.bounds.max[0]) / 2, lookY: this.y[best] + 1.5, lookZ: (map.bounds.min[2] + map.bounds.max[2]) / 2, fun: 'look' });
      relax(best);
    }
  }

  /** Ближайший узел к точке в радиусе cells клеток или -1. */
  nodeAt(x: number, y: number, z: number, cells = 3, mainOnly = true): number {
    const cx = Math.floor((x - this.x0) / STEP), cz = Math.floor((z - this.z0) / STEP);
    let best = -1, bd = Infinity;
    for (let r = 0; r <= cells; r++) {
      for (let iz = Math.max(0, cz - r); iz <= Math.min(this.nz - 1, cz + r); iz++) for (let ix = Math.max(0, cx - r); ix <= Math.min(this.nx - 1, cx + r); ix++) {
        if (r > 0 && Math.abs(iz - cz) !== r && Math.abs(ix - cx) !== r) continue;
        const c = iz * this.nx + ix;
        for (let i = this.cellStart[c]; i < this.cellStart[c + 1]; i++) {
          if (mainOnly && !this.main[i]) continue;
          const dy = Math.abs(this.y[i] - y);
          if (dy > 1.3) continue;
          const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2 + dy * dy * 6;
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (best >= 0 && r >= 1) break;
    }
    return best;
  }

  /**
   * A* от узла к узлу. seed задаёт личный вкус к дорогам, avoid — узел, рядом с которым застряли.
   * Не уложились в лимит — отдаём путь к самой близкой к цели точке (complete = false).
   */
  search(start: number, goal: number, seed: number, avoid: number, broken: ReadonlySet<number>, banned: ReadonlySet<number>, out: Path): boolean {
    const { x, y, z, g, from, via, open, closed, edgeStart, edgeTo, edgeKind, edgeGlass, edgeCost, coarse } = this;
    const stamp = ++this.stamp;
    const gx = x[goal], gy = y[goal], gz = z[goal];
    const { est } = this;
    const h = (n: number) => {
      const dx = x[n] - gx, dy = (y[n] - gy) * 1.5, dz = z[n] - gz;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) * 1.2;
    };
    this.heapN = 0;
    g[start] = 0; from[start] = -1; via[start] = -1; open[start] = stamp; est[start] = h(start);
    this.push(start, est[start]);
    let best = start, bh = est[start], visited = 0;
    while (this.heapN > 0 && visited < MAX_VISITED) {
      const a = this.pop();
      if (closed[a] === stamp) continue;
      closed[a] = stamp; visited++;
      if (a === goal) { best = a; break; }
      if (est[a] < bh) { bh = est[a]; best = a; }
      for (let k = edgeStart[a]; k < edgeStart[a + 1]; k++) {
        const d = edgeTo[k];
        if (closed[d] === stamp) continue;
        let cost = edgeCost[k] * NOISE[(coarse[d] * 7 + seed) & 1023];
        const gl = edgeGlass[k];
        if (gl >= 0 && !broken.has(gl)) { if (banned.has(gl)) continue; cost += GLASS_COST; }
        if (avoid >= 0 && Math.abs(x[d] - x[avoid]) < 0.8 && Math.abs(z[d] - z[avoid]) < 0.8 && Math.abs(y[d] - y[avoid]) < 1) cost += 8;
        if (edgeKind[k] === JUMP && y[d] - y[a] > 0.85) cost += 1.5;
        const ng = g[a] + cost;
        if (open[d] !== stamp) { open[d] = stamp; est[d] = h(d); } else if (ng >= g[d]) continue;
        g[d] = ng; from[d] = a; via[d] = k;
        this.push(d, ng + est[d]);
      }
    }
    out.complete = best === goal;
    let n = 0;
    for (let a = best; a >= 0; a = from[a]) n++;
    // Слишком длинный путь режем с хвоста: дойдёт до середины — проложит заново.
    let skip = Math.max(0, n - MAX_PATH);
    if (skip > 0) out.complete = false;
    out.n = n - skip;
    let i = out.n - 1;
    for (let a = best; a >= 0; a = from[a]) {
      if (skip > 0) { skip--; continue; }
      out.node[i] = a;
      out.kind[i] = via[a] < 0 ? WALK : edgeKind[via[a]];
      out.glass[i] = via[a] < 0 ? -1 : edgeGlass[via[a]];
      i--;
    }
    return out.n > 1 || best === goal;
  }

  /** Ближайшее место, где враг с глазами в точке e нас не видит; -1, если рядом нет. */
  cover(world: World, start: number, ex: number, ey: number, ez: number): number {
    const stamp = ++this.stamp;
    const q = this.queue;
    let n = 0, rays = 0;
    q[n++] = start; this.open[start] = stamp;
    const away = Math.hypot(this.x[start] - ex, this.z[start] - ez);
    for (let head = 0; head < n && head < 420 && rays < 26; head++) {
      const a = q[head];
      if (head > 6 && head % 7 === 0 && Math.hypot(this.x[a] - ex, this.z[a] - ez) > Math.min(away - 1.5, 6)) {
        rays++;
        if (!world.sees(this.x[a], this.y[a] + 1.45, this.z[a], ex, ey, ez)) return a;
      }
      for (let k = this.edgeStart[a]; k < this.edgeStart[a + 1]; k++) {
        const d = this.edgeTo[k];
        if (this.edgeKind[k] !== WALK || this.edgeGlass[k] >= 0 || this.open[d] === stamp) continue;
        this.open[d] = stamp; q[n++] = d;
      }
    }
    return -1;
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
    const N = this.heapNode, K = this.heapKey;
    const top = N[0], n = --this.heapN;
    if (n > 0) {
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
    }
    return top;
  }
}

const byMap = new WeakMap<MapDef, Nav>();
const byWorld = new WeakMap<World, Nav>();

export function navFor(world: World): Nav {
  let nav = byWorld.get(world);
  if (nav) return nav;
  nav = byMap.get(world.map);
  if (!nav) { nav = new Nav(world); byMap.set(world.map, nav); }
  byWorld.set(world, nav);
  return nav;
}
