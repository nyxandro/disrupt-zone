import { MOVE, PLAYER } from '../config';
import { GONE, breakable, standing, type PropStage } from '../breakables';
import { propDef } from '../props';
import type { MapDef, SurfaceMat } from '../maps/types';
import type { V3 } from '../protocol';
import { Mover, type FlowDef, type HazardDef, type PadDef, type RailDef } from './machines';
import { Path } from './paths';

export interface RayHit { t: number; nx: number; ny: number; nz: number; box: number }

const CELL = 2;
const EPS = 1e-4;

export interface Rail { def: RailDef; path: Path }
/** Катапульта с заранее посчитанной скоростью броска. */
export interface Pad { def: PadDef; v: V3; /** Время полёта, с. */ t: number }

/**
 * Мир из осевых блоков. Один и тот же код у сервера и клиента,
 * поэтому предсказание движения совпадает с сервером до ошибки округления.
 * Меняется он только тремя способами: бьются стёкла (broken), ломаются предметы (setStage),
 * сценарий переключает механизмы (setSwitch). Площадки едут сами — по номеру тика (setClock).
 */
export class World {
  readonly map: MapDef;
  /** Подряд по шесть чисел: minX,minY,minZ,maxX,maxY,maxZ. */
  readonly b: Float64Array;
  readonly count: number;
  /** Номер стекла для блока или -1. */
  readonly glassOf: Int16Array;
  /** Блоки, которые держат только игроков: пули их не замечают. */
  readonly clip: Uint8Array;
  readonly glassBoxes: number[] = [];
  readonly broken = new Set<number>();
  /** Номер предмета карты (map.props), которому принадлежит блок, или -1. */
  readonly propOf: Int32Array;
  /** Материал блока: стены карты и ворота. У мебели и движущихся площадок — null: чем они крошатся, знает их модель. */
  readonly mats: readonly (SurfaceMat | null)[];
  /** Разбитые совсем: на их месте пусто. */
  readonly wrecked = new Set<number>();
  /** Включённые сценарием механизмы и открытые ворота. */
  readonly switched = new Map<string, boolean>();
  readonly movers: readonly Mover[];
  readonly rails: readonly Rail[];
  readonly pads: readonly Pad[];
  readonly flows: readonly FlowDef[];
  readonly hazards: readonly { def: HazardDef; path: Path | null }[];
  /** Тик, на который сейчас расставлены площадки. */
  clock = 0;
  /** Каким оружием здесь можно пользоваться: набор режима, ставит комната. */
  kit: readonly number[] = [];

  /** Блок временно убран: открытые ворота, разбитый предмет. */
  private readonly gone: Uint8Array;
  private readonly gateBoxes = new Map<string, number[]>();
  /** Блоки предмета и прежний верх каждого: у побитого он опускается. */
  private readonly propBoxes = new Map<number, { i: number; top: number }[]>();
  /** Блоки площадок лежат в конце b подряд: у каждой свой отрезок. */
  private readonly moverStart: number[] = [];
  private readonly moverBoxes: number[] = [];

  private readonly cells = new Map<number, number[]>();
  private readonly mark: Uint32Array;
  private stamp = 0;
  private readonly found: number[] = [];

  /** still — без ворот и площадок: по такому миру строится карта путей для ботов и мобов. */
  constructor(map: MapDef, still = false) {
    this.map = map;
    const flat: number[] = [];
    const glass: number[] = [];
    const clip: number[] = [], props: number[] = [], mats: (SurfaceMat | null)[] = [];
    const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, g: number, c: number, mat: SurfaceMat | null, prop = -1) => {
      flat.push(x0, y0, z0, x1, y1, z1); glass.push(g); clip.push(c); mats.push(mat); props.push(prop);
    };
    for (const box of map.boxes) {
      let g = -1;
      if (box.mat === 'glass') { g = this.glassBoxes.length; this.glassBoxes.push(glass.length); }
      add(box.min[0], box.min[1], box.min[2], box.max[0], box.max[1], box.max[2], g, box.mat === 'clip' ? 1 : 0, box.mat);
    }
    for (const [n, pl] of map.props.entries()) {
      const def = propDef(pl.kind);
      if (!def.solid) continue;
      const [w, h, d] = def.size;
      const local = def.boxes ?? [[-w / 2, 0, -d / 2, w / 2, h, d / 2] as const];
      for (const l of local) {
        const r = rotateBox(l, pl.rot ?? 0);
        add(pl.x + r[0], pl.y + l[1], pl.z + r[1], pl.x + r[2], pl.y + l[4], pl.z + r[3], -1, 0, null, n);
        const own = this.propBoxes.get(n), box = { i: glass.length - 1, top: pl.y + l[4] };
        if (own) own.push(box); else this.propBoxes.set(n, [box]);
      }
    }
    if (!still) for (const gate of map.gates ?? []) {
      this.gateBoxes.set(gate.id, gate.boxes.map((box) => {
        add(box.min[0], box.min[1], box.min[2], box.max[0], box.max[1], box.max[2], -1, box.mat === 'clip' ? 1 : 0, box.mat);
        return glass.length - 1;
      }));
    }
    const fixed = glass.length;
    this.movers = still ? [] : (map.movers ?? []).map((d) => new Mover(d));
    for (const m of this.movers) {
      this.moverStart.push(glass.length);
      for (const l of m.def.boxes) add(l[0], l[1], l[2], l[3], l[4], l[5], -1, 0, null);
    }
    this.moverStart.push(glass.length);
    for (let i = fixed; i < glass.length; i++) this.moverBoxes.push(i);
    this.rails = (map.rails ?? []).map((def) => ({ def, path: new Path(def.pts) }));
    this.pads = (map.pads ?? []).map((def) => ({ def, ...padThrow(def) }));
    this.flows = map.flows ?? [];
    this.hazards = (map.hazards ?? []).map((def) => ({ def, path: def.path ? new Path(def.path) : null }));
    this.b = Float64Array.from(flat);
    this.count = glass.length;
    this.glassOf = Int16Array.from(glass);
    this.clip = Uint8Array.from(clip);
    this.propOf = Int32Array.from(props);
    this.mats = mats;
    this.gone = new Uint8Array(this.count);
    this.mark = new Uint32Array(this.count);
    for (let i = 0; i < fixed; i++) {
      const o = i * 6;
      for (let cx = Math.floor(this.b[o] / CELL); cx <= Math.floor(this.b[o + 3] / CELL); cx++) {
        for (let cz = Math.floor(this.b[o + 2] / CELL); cz <= Math.floor(this.b[o + 5] / CELL); cz++) {
          const k = cellKey(cx, cz);
          const list = this.cells.get(k);
          if (list) list.push(i); else this.cells.set(k, [i]);
        }
      }
    }
    this.clock = -1;
    this.setClock(0);
  }

  // ───────────── что меняется по ходу игры ─────────────

  /** Открыть ворота, включить катапульту, трос, поток или ловушку. */
  setSwitch(id: string, on: boolean) {
    this.switched.set(id, on);
    for (const i of this.gateBoxes.get(id) ?? []) this.gone[i] = on ? 1 : 0;
  }
  /** Работает ли механизм: по умолчанию да, если в описании нет off. */
  works(def: { id: string; off?: boolean }): boolean { return this.switched.get(def.id) ?? !def.off; }
  /** Перевести предмет карты на этап разрушения: побитый держит не выше того, что от него осталось, разбитый — ничего, 0 — снова целый. */
  setStage(prop: number, stage: PropStage) {
    if (stage === GONE) this.wrecked.add(prop); else this.wrecked.delete(prop);
    const p = this.map.props[prop], roof = p.y + standing(breakable(p.kind), stage);
    for (const { i, top } of this.propBoxes.get(prop) ?? []) {
      this.b[i * 6 + 4] = Math.min(top, roof);
      this.gone[i] = stage === GONE || this.b[i * 6 + 1] >= roof ? 1 : 0;
    }
  }
  /** Докуда сейчас достаёт основной блок предмета; undefined — столкновений у него нет. */
  topOf(prop: number): number | undefined { const own = this.propBoxes.get(prop); return own && this.b[own[0].i * 6 + 4]; }
  /** Всё как в начале: стёкла целы, предметы на местах, механизмы в исходном положении. */
  restore() {
    this.broken.clear(); this.wrecked.clear(); this.switched.clear(); this.gone.fill(0);
    for (const own of this.propBoxes.values()) for (const { i, top } of own) this.b[i * 6 + 4] = top;
    for (const m of this.movers) { const d = m.path.at[m.def.start ?? 0]; m.run = { from: d, to: d, at: 0 }; }
  }

  /** Расставить площадки на тик clock. */
  setClock(clock: number) {
    if (clock === this.clock || this.movers.length === 0) return;
    this.clock = clock;
    for (let k = 0; k < this.movers.length; k++) {
      const m = this.movers[k], p = m.pos(clock, tmp), from = this.moverStart[k];
      for (let j = 0; j < m.def.boxes.length; j++) {
        const l = m.def.boxes[j], o = (from + j) * 6;
        for (let a = 0; a < 3; a++) { this.b[o + a] = p[a] + l[a]; this.b[o + 3 + a] = p[a] + l[a + 3]; }
      }
    }
  }
  /**
   * На какой площадке стоят ногами в точке в тик clock; -1 — ни на какой. top — высота её верха под ногами.
   * Мир при этом не переставляется.
   */
  standingOn(x: number, y: number, z: number, clock: number, half: number = PLAYER.half): number {
    for (let k = 0; k < this.movers.length; k++) {
      const m = this.movers[k], p = m.pos(clock, tmp);
      for (const l of m.def.boxes) {
        if (Math.abs(p[1] + l[4] - y) < 0.06 && x + half > p[0] + l[0] && x - half < p[0] + l[3] && z + half > p[2] + l[2] && z - half < p[2] + l[5]) return k;
      }
    }
    return -1;
  }

  solid(i: number): boolean {
    if (this.gone[i]) return false;
    const g = this.glassOf[i];
    return g < 0 || !this.broken.has(g);
  }

  /** Блоки рядом с прямоугольником. Массив переиспользуется: читать сразу. */
  near(x0: number, z0: number, x1: number, z1: number): number[] {
    this.found.length = 0;
    this.stamp++;
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) {
      for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
        const list = this.cells.get(cellKey(cx, cz));
        if (!list) continue;
        for (const i of list) {
          if (this.mark[i] === this.stamp) continue;
          this.mark[i] = this.stamp;
          if (this.solid(i)) this.found.push(i);
        }
      }
    }
    for (let i = this.moverStart[0]; i < this.count; i++) {
      const o = i * 6;
      if (this.b[o] < x1 && this.b[o + 3] > x0 && this.b[o + 2] < z1 && this.b[o + 5] > z0) this.found.push(i);
    }
    return this.found;
  }

  /** Свободен ли объём стоящего/сидящего игрока с ногами в точке. */
  free(x: number, y: number, z: number, height: number, half: number = PLAYER.half): boolean {
    const b = this.b;
    for (const i of this.near(x - half, z - half, x + half, z + half)) {
      const o = i * 6;
      if (x + half > b[o] + EPS && x - half < b[o + 3] - EPS && y + height > b[o + 1] + EPS && y < b[o + 4] - EPS
        && z + half > b[o + 2] + EPS && z - half < b[o + 5] - EPS) return false;
    }
    return true;
  }

  /** Луч по клеткам сетки. Направление обязано быть единичным. ignoreGlass: пройти стекло насквозь. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, ignoreGlass = false): RayHit | null {
    const b = this.b;
    this.stamp++;
    let best = max, bi = -1, axis = 0;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let cx = Math.floor(ox / CELL), cz = Math.floor(oz / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tx = dx === 0 ? Infinity : ((cx + (dx > 0 ? 1 : 0)) * CELL - ox) * ix;
    let tz = dz === 0 ? Infinity : ((cz + (dz > 0 ? 1 : 0)) * CELL - oz) * iz;
    const stepX = dx === 0 ? Infinity : CELL * Math.abs(ix), stepZ = dz === 0 ? Infinity : CELL * Math.abs(iz);
    // Проверка блока написана на месте, а не отдельной функцией: лучей тысячи в секунду, и вызов почти удваивал их цену.
    let entered = 0, k = this.moverStart[0];
    let list: readonly number[] | undefined, n = 0;
    while (entered <= best) {
      // Первым проходом — движущиеся площадки, дальше клетки сетки по ходу луча.
      if (k < this.count) { list = this.moverBoxes; k = this.count; }
      else {
        list = this.cells.get(cellKey(cx, cz));
        if (tx < tz) { entered = tx; tx += stepX; cx += sx; } else { entered = tz; tz += stepZ; cz += sz; }
      }
      if (list) for (n = 0; n < list.length; n++) {
        const i = list[n];
        if (this.mark[i] === this.stamp) continue;
        this.mark[i] = this.stamp;
        if (this.clip[i] || !this.solid(i) || (ignoreGlass && this.glassOf[i] >= 0)) continue;
        const o = i * 6;
        let t0 = -Infinity, t1 = Infinity, ax = 0;
        // Луч строго вдоль грани даёт 0 * Infinity = NaN; такие оси проверяем отдельно.
        if (dx === 0) { if (ox < b[o] || ox > b[o + 3]) continue; }
        else { const a = (b[o] - ox) * ix, c = (b[o + 3] - ox) * ix; const lo = Math.min(a, c); if (lo > t0) { t0 = lo; ax = 0; } t1 = Math.min(t1, Math.max(a, c)); }
        if (dy === 0) { if (oy < b[o + 1] || oy > b[o + 4]) continue; }
        else { const a = (b[o + 1] - oy) * iy, c = (b[o + 4] - oy) * iy; const lo = Math.min(a, c); if (lo > t0) { t0 = lo; ax = 1; } t1 = Math.min(t1, Math.max(a, c)); }
        if (dz === 0) { if (oz < b[o + 2] || oz > b[o + 5]) continue; }
        else { const a = (b[o + 2] - oz) * iz, c = (b[o + 5] - oz) * iz; const lo = Math.min(a, c); if (lo > t0) { t0 = lo; ax = 2; } t1 = Math.min(t1, Math.max(a, c)); }
        if (t0 > t1 || t1 < 0 || t0 < 0 || t0 >= best) continue;
        best = t0; bi = i; axis = ax;
      }
      if (entered === Infinity) break;
    }
    if (bi < 0) return null;
    return { t: best, nx: axis === 0 ? -sx : 0, ny: axis === 1 ? (dy > 0 ? -1 : 1) : 0, nz: axis === 2 ? -sz : 0, box: bi };
  }

  /** Видна ли точка из точки (стекло видимости не мешает). */
  sees(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-3) return true;
    return !this.ray(ax, ay, az, dx / len, dy / len, dz / len, len - 0.02, true);
  }
}

const tmp: V3 = [0, 0, 0];

/** Скорость, с которой тело долетит от катапульты до цели, поднявшись на apex выше верхней из точек. */
function padThrow(d: PadDef): { v: V3; t: number } {
  const g = MOVE.gravity, top = Math.max(d.y, d.to[1]) + d.apex;
  const up = Math.sqrt(2 * g * (top - d.y)), t = up / g + Math.sqrt((2 * (top - d.to[1])) / g);
  const v: V3 = [(d.to[0] - d.x) / t, up, (d.to[2] - d.z) / t];
  if (Math.max(Math.abs(v[0]), v[1], Math.abs(v[2])) > MOVE.maxVel) throw new Error(`PAD_TOO_FAR: катапульта «${d.id}» должна бросать быстрее ${MOVE.maxVel} м/с — сделай дугу выше или цель ближе`);
  return { v, t };
}

const cellKey = (cx: number, cz: number) => (cx + 2048) * 4096 + (cz + 2048);

/** Поворот блока четвертями оборота (как rotation.y = rot * PI/2 в three.js) → [minX,minZ,maxX,maxZ]. */
export function rotateBox(l: readonly number[], rot: number): [number, number, number, number] {
  const x0 = l[0], z0 = l[2], x1 = l[3], z1 = l[5];
  switch (rot & 3) {
    case 1: return [z0, -x1, z1, -x0];
    case 2: return [-x1, -z1, -x0, -z0];
    case 3: return [-z1, x0, -z0, x1];
    default: return [x0, z0, x1, z1];
  }
}

/** Пересечение луча с игроком: голова — шар, туловище — блок. */
export function rayPlayer(
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number,
  px: number, py: number, pz: number, crouch: boolean, fat = 0,
): { t: number; head: boolean } | null {
  const eye = crouch ? PLAYER.crouchEye : PLAYER.eye;
  const r = PLAYER.headRadius + fat * 0.5;
  let tHead = Infinity, tBody = Infinity;
  const lx = px - ox, ly = py + eye + 0.02 - oy, lz = pz - oz;
  const proj = lx * dx + ly * dy + lz * dz;
  const d2 = lx * lx + ly * ly + lz * lz - proj * proj;
  if (d2 < r * r) { const h = proj - Math.sqrt(r * r - d2); if (h >= 0) tHead = h; else if (proj > 0) tHead = 0; }
  const w = 0.31 + fat;
  const y0 = py, y1 = py + eye - 0.2 + fat;
  let t0 = 0, t1 = max;
  const slab = (o: number, d: number, lo: number, hi: number) => {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t1 = -1; return; }
    const a = (lo - o) / d, c = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  };
  slab(ox, dx, px - w, px + w); slab(oy, dy, y0, y1); slab(oz, dz, pz - w, pz + w);
  if (t0 <= t1) tBody = t0;
  const t = Math.min(tHead, tBody);
  return t <= max ? { t, head: tHead <= tBody } : null;
}
