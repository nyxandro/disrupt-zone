/** Волны врагов: сколько их под размер отряда и как их выпускают порциями. */
import { sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import { MOB, mobDef } from '../../shared/story/mobs';
import { CAUSE } from '../../shared/weapons';
import type { Flow, MobBody, MobRef, Wave, WaveItem } from './api';
import type { Mobs, StoryHost } from './host';

/** Во сколько раз больше врагов вдвоём и втроём. Тяжёлых прибавляется меньше: они и так держат удар. */
const CROWD = [1, 1, 1.6, 2.2] as const;
const CROWD_HEAVY = [1, 1, 1.25, 1.6] as const;
const HEAVY_HP = 300;
/** Не выскакивать прямо на голову: ближе этого к игроку берём соседнюю точку. */
const CLEAR = 3.5;
/** Когда осталось столько и новых не будет, их подсвечивают метками. */
const FEW = 3;
const FEW_AFTER = sec(6);

interface Queued { kind: string; at: readonly V3[]; yaw?: number; how?: WaveItem['how'] }

export class WaveRun implements Wave {
  private queue: Queued[] = [];
  private refs: MobRef[] = [];
  private turn = 0;
  /** Сколько тиков назад вышел последний. */
  private quiet = 0;
  private readonly max: number;
  private readonly every: number;

  constructor(private readonly h: StoryHost, private readonly mobs: Mobs, items: readonly WaveItem[], o: { max?: number; every?: number; exact?: boolean }) {
    this.max = o.max ?? 4 + h.size * 2; this.every = o.every ?? 1.4;
    const lots = items.map((it): Queued[] => {
      const n = it.n ?? 1, heavy = mobDef(it.kind).hp >= HEAVY_HP, at = (typeof it.at[0] === 'number' ? [it.at] : it.at) as readonly V3[];
      if (!at.length) throw new Error(`WAVE_NO_PLACE: волне с «${it.kind}» не сказано, где появляться`);
      return Array.from({ length: o.exact ? n : Math.max(1, Math.round(n * (heavy ? CROWD_HEAVY : CROWD)[h.size])) }, () => ({ kind: it.kind, at, yaw: it.yaw, how: it.how }));
    });
    // Вперемешку, а не сначала все одного вида.
    while (lots.some((l) => l.length)) for (const l of lots) { const q = l.pop(); if (q) this.queue.push(q); }
  }

  get left(): number { return this.queue.length + this.alive().length; }
  alive(): MobBody[] { return this.refs.filter((r) => r.alive).map((r) => r.m); }
  /** Последние недобитые, когда их уже пора искать. */
  few(): MobBody[] { const a = this.queue.length ? [] : this.alive(); return a.length <= FEW && this.quiet > FEW_AFTER ? a : []; }

  /** Выпускает порциями; идёт рядом со сценарием. */
  *release(): Flow {
    for (let next = 0; this.queue.length || this.alive().length; yield) {
      this.quiet++;
      if (!this.queue.length || next-- > 0) continue;
      next = sec(this.every);
      let room = Math.min(this.h.size + 1, this.max - this.alive().length);
      while (room-- > 0 && this.queue.length) {
        const q = this.queue.shift()!;
        this.refs.push(this.mobs.spawn(q.kind, this.place(q.at), { yaw: q.yaw, how: q.how }));
        this.quiet = 0;
      }
    }
  }
  private place(at: readonly V3[]): V3 {
    for (let i = 0; i < at.length; i++) {
      const p = at[this.turn++ % at.length];
      if (!this.h.squad.some((s) => Math.hypot(s.x - p[0], s.y - p[1], s.z - p[2]) < CLEAR)) return p;
    }
    return at[this.turn++ % at.length];
  }

  *cleared(): Flow { while (this.left) yield; }
  /** Мобов уже убрали: забыть и тех, кто ждал своей очереди. */
  forget() { this.queue = []; this.refs = []; }
  stop() {
    this.queue = [];
    const known = new Set(this.mobs.list);
    for (const m of this.alive()) slay(this.mobs, m);
    // Вирус, погибая, делится: осколки волны добиваем следом.
    for (const m of [...this.mobs.list]) if (m.alive && !known.has(m)) slay(this.mobs, m);
  }
}

/** Добить, даже если ранить нельзя: удар не в зону, а во всё тело сразу. */
function slay(mobs: Mobs, m: MobBody) {
  m.s.flags &= ~MOB.SAFE;
  mobs.damage(m.id, null, 1e6, CAUSE.MOB, { crit: false, part: -1, at: [m.s.x, m.s.y + m.def.height / 2, m.s.z], dir: [0, 1, 0], push: 2 });
}
