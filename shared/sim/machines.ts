/**
 * Механизмы карты: ворота, движущиеся площадки, тросы, катапульты, потоки, ловушки.
 * Всё движение — чистая функция от номера тика (clock), поэтому сервер и предсказание клиента видят одно и то же место.
 */
import { TICK_RATE } from '../config';
import type { MapBox } from '../maps/types';
import type { V3 } from '../protocol';
import { Path } from './paths';

type P3 = readonly [number, number, number];
/** Блок относительно начала координат механизма: [minX, minY, minZ, maxX, maxY, maxZ]. */
export type LocalBox = readonly [number, number, number, number, number, number];

/** Преграда, которую сценарий убирает и возвращает: set(id, true) — открыто. */
export interface GateDef { id: string; boxes: MapBox[]; /** Как выглядит и открывается; виды — client/story/machines. */ look: string }

/**
 * Площадка, на которой можно стоять. path — где бывает её начало координат.
 * swing — сама ходит туда-обратно с остановками wait; loop — по кругу без остановок (последняя точка пути равна первой);
 * call — стоит, пока её не отправит сценарий.
 */
export interface MoverDef {
  id: string; path: readonly P3[]; speed: number; mode: 'swing' | 'loop' | 'call';
  boxes: readonly LocalBox[]; look: string;
  /** Остановка на концах, с (swing). */
  wait?: number;
  /** Сдвиг по времени, с: чтобы соседние площадки ходили вразнобой. */
  phase?: number;
  /** Номер точки пути, где стоит в начале (call). */
  start?: number;
}
/** Куда едет вызванная площадка: расстояния вдоль пути и тик отправления. */
export interface MoverRun { from: number; to: number; at: number }

/**
 * Трос или рельс для сёрфинга. Цепляются сами, подойдя или прыгнув на него; едут от первой точки к последней.
 * stand — стоят сверху, hang — висят на руках под ним. Прыжок отцепляет: можно перескочить на соседний.
 */
export interface RailDef { id: string; pts: readonly P3[]; speed: number; pose: 'stand' | 'hang'; look: string; /** Выключен, пока сценарий не включит. */ off?: boolean }

/** Катапульта, гриб, вентилятор: наступил — полетел точно в to, поднявшись на apex метров над высшей из двух точек. */
export interface PadDef { id: string; x: number; y: number; z: number; hx: number; hz: number; to: P3; apex: number; look: string; off?: boolean }

/**
 * Поток внутри блока. belt — лента несёт стоящих; wind — ветер разгоняет всех (v — ускорение, м/с²);
 * lift — восходящий поток поднимает со скоростью v[1].
 */
export interface FlowDef { id: string; min: P3; max: P3; v: P3; kind: 'belt' | 'wind' | 'lift'; look: string; off?: boolean }

/**
 * Ловушка карты: блок, который бьёт касанием, пока включён. Цикл: warn секунд предупреждает, on бьёт, off отдыхает; phase — сдвиг.
 * path — блок ещё и движется вдоль пути со скоростью speed и начинает заново (балки над поездом, катящиеся шары).
 */
export interface HazardDef {
  id: string; box: LocalBox; at: P3; look: string; dmg: number;
  /** Толчок [вдоль x, вверх, вдоль z], м/с. */
  push?: P3;
  warn?: number; on?: number; rest?: number; phase?: number;
  path?: readonly P3[]; speed?: number;
  /** Пауза между проездами вдоль пути, с. */
  gap?: number;
  off?: boolean;
}
export interface HazardState { phase: 'off' | 'warn' | 'on'; /** 0..1 внутри фазы. */ k: number; pos: V3 }

export interface Machines {
  gates?: GateDef[]; movers?: MoverDef[]; rails?: RailDef[]; pads?: PadDef[]; flows?: FlowDef[]; hazards?: HazardDef[];
}

const ease = (k: number) => k * k * (3 - 2 * k);
const wrap = (v: number, m: number) => ((v % m) + m) % m;

export class Mover {
  readonly path: Path;
  run: MoverRun;
  constructor(readonly def: MoverDef) {
    this.path = new Path(def.path);
    const d = this.path.at[def.start ?? 0];
    this.run = { from: d, to: d, at: 0 };
  }
  /** Где начало координат площадки в тик clock (можно дробный). */
  pos(clock: number, out: V3): V3 { return this.path.point(this.dist(clock), out); }
  private dist(clock: number): number {
    const { def, path: { length } } = this;
    if (def.mode === 'call') {
      const { from, to, at } = this.run, travel = Math.abs(to - from) / def.speed;
      if (travel === 0) return to;
      return from + (to - from) * ease(Math.min(1, Math.max(0, (clock - at) / TICK_RATE / travel)));
    }
    const t = clock / TICK_RATE + (def.phase ?? 0);
    if (def.mode === 'loop') return wrap(t * def.speed, length);
    const travel = length / def.speed, wait = def.wait ?? 0, c = wrap(t, 2 * (travel + wait));
    if (c < wait) return 0;
    if (c < wait + travel) return length * ease((c - wait) / travel);
    if (c < 2 * wait + travel) return length;
    return length * (1 - ease((c - 2 * wait - travel) / travel));
  }
  /** Сколько тиков ехать между точками пути. */
  ticks(from: number, to: number): number { return Math.ceil((Math.abs(to - from) / this.def.speed) * TICK_RATE); }
}

export function hazardAt(h: HazardDef, path: Path | null, clock: number, out: HazardState): HazardState {
  const t = clock / TICK_RATE + (h.phase ?? 0);
  out.pos[0] = h.at[0]; out.pos[1] = h.at[1]; out.pos[2] = h.at[2];
  if (path) {
    const travel = path.length / (h.speed ?? 1), c = wrap(t, travel + (h.gap ?? 0));
    if (c >= travel) { out.phase = 'off'; out.k = 0; return out; }
    const p = path.point(c * (h.speed ?? 1), [0, 0, 0]);
    out.pos[0] += p[0]; out.pos[1] += p[1]; out.pos[2] += p[2];
    out.phase = 'on'; out.k = c / travel;
    return out;
  }
  const warn = h.warn ?? 0, on = h.on ?? 0;
  if (on === 0) { out.phase = 'on'; out.k = 0; return out; }
  const c = wrap(t, warn + on + (h.rest ?? 0));
  if (c < warn) { out.phase = 'warn'; out.k = c / warn; }
  else if (c < warn + on) { out.phase = 'on'; out.k = (c - warn) / on; }
  else { out.phase = 'off'; out.k = 0; }
  return out;
}
