/** Волны врагов: сколько их под размер отряда и как их выпускают порциями. */
import { sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import { MOB, mobDef } from '../../shared/story/mobs';
import { CAUSE } from '../../shared/weapons';
import type { Flow, MobBody, MobRef, Wave, WaveItem } from './api';
import { Exits, NEAR, type Place } from './entry';
import type { Mobs, StoryHost } from './host';

/** Во сколько раз больше врагов вдвоём и втроём. Тяжёлых прибавляется меньше: они и так держат удар. */
const CROWD = [1, 1, 1.6, 2.2] as const;
const CROWD_HEAVY = [1, 1, 1.25, 1.6] as const;
const HEAVY_HP = 300;
/** Все места под носом или за спиной: сколько порция ждёт, пока отряд сдвинется, и как часто проверяет снова. */
const PATIENCE = sec(3), GIVE_UP = sec(12), RETRY = sec(0.2);
/** Первому вакансию закрыли, а выйти по-прежнему негде: остальных ждём уже по столько, иначе отряд стоял бы минуту без единого врага. */
const NEXT_UP = sec(1);
/** В тесноте лучшего места ждать нечего: просто предупреждаем дольше. */
const PATIENCE_TIGHT = sec(1);
/** Тамбур поезда втроём занимают так, что и четырёх метров не остаётся нигде. Сцена пуста, а цель «очистите» висит: через CRAMPED_AFTER лезут по одному и вплотную, лишь бы не под самые ноги. */
const CRAMPED = 2.2, CRAMPED_AFTER = sec(3);
/**
 * Каждый выходит секунды на две дольше: во столько раз короче паузы между порциями, чтобы бой отряда не стал вялым.
 * Одиночке паузы не режем: прикрыть его некому, и передышка между порциями — единственное время поднять здоровье.
 */
const PACE = 0.7;
/** Когда осталось столько и новых не будет, их подсвечивают метками. */
const FEW = 3;
const FEW_AFTER = sec(6);

interface Queued { kind: string; at: readonly V3[]; yaw?: number; how?: WaveItem['how']; close?: boolean; near?: number }

export class WaveRun implements Wave {
  private queue: Queued[] = [];
  private refs: MobRef[] = [];
  private turn = 0;
  /** С какого тика следующему негде выйти; 0 — есть где. */
  private stuck = 0;
  /** Сколько тиков назад вышел последний. */
  private quiet = 0;
  private readonly max: number;
  private readonly tight: boolean;
  private readonly every: number;

  constructor(private readonly h: StoryHost, private readonly mobs: Mobs, items: readonly WaveItem[], o: { max?: number; every?: number; exact?: boolean }) {
    this.max = o.max ?? 4 + h.size * 2; this.every = (o.every ?? 1.4) * (h.size > 1 ? PACE : 1); this.tight = mobs.exits.near < NEAR;
    const lots = items.map((it): Queued[] => {
      const n = it.n ?? 1, heavy = mobDef(it.kind).hp >= HEAVY_HP, at = (typeof it.at[0] === 'number' ? [it.at] : it.at) as readonly V3[];
      if (!at.length) throw new Error(`WAVE_NO_PLACE: волне с «${it.kind}» не сказано, где появляться`);
      return Array.from({ length: o.exact ? n : Math.max(1, Math.round(n * (heavy ? CROWD_HEAVY : CROWD)[h.size])) }, () => ({ kind: it.kind, at, yaw: it.yaw, how: it.how, close: it.close, near: it.near }));
    });
    // Вперемешку, а не сначала все одного вида.
    while (lots.some((l) => l.length)) for (const l of lots) { const q = l.pop(); if (q) this.queue.push(q); }
  }

  get left(): number { return this.queue.length + this.alive().length; }
  alive(): MobBody[] { return this.refs.filter((r) => r.alive).map((r) => r.m); }
  /** Последние недобитые, когда их уже пора искать. Переманенную турель не ищем: пока она наша, ранить её нельзя. */
  few(): MobBody[] { const a = this.queue.length ? [] : this.seen(); return a.length <= FEW && this.quiet > FEW_AFTER ? a.filter((m) => !(m.s.flags & MOB.ALLY)) : []; }
  /** Кто уже вылез. */
  seen(): MobBody[] { return this.alive().filter((m) => !(m.s.flags & MOB.INSIDE)); }

  /** Выпускает порциями; идёт рядом со сценарием. */
  *release(): Flow {
    for (let next = 0; this.queue.length || this.alive().length; yield) {
      this.quiet++;
      if (!this.queue.length || next-- > 0) continue;
      next = sec(this.every);
      // Кто ещё в люке, не дерётся: пока одни на сцене, следующие уже открывают себе выход. Одиночке такого напора не устраиваем.
      const alive = this.alive(), inside = alive.filter((m) => m.s.flags & MOB.INSIDE).length;
      let room = Math.min(this.h.size + 1, this.max - alive.length + Math.min(inside, this.h.size - 1));
      // Чем дольше ждём, тем меньше перебираем: сперва только хорошее место, потом самое дальнее. Под носом у отряда не вылезет никто.
      const late = this.stuck ? this.h.tick - this.stuck : 0, only = late < (this.tight ? PATIENCE_TIGHT : PATIENCE) ? 'good' : 'far';
      while (room-- > 0 && this.queue.length) {
        if (this.send(only)) { if (only === 'good') this.stuck = 0; continue; }
        const empty = !this.alive().length;
        if (this.tight && empty && late > CRAMPED_AFTER && this.send(only, CRAMPED)) { this.stuck = this.h.tick - CRAMPED_AFTER; continue; }
        // Отряд занял всё место и не сходит с него: вакансия закрыта, иначе волна не кончилась бы никогда.
        if (late > GIVE_UP) { this.queue.shift(); this.stuck = empty ? this.h.tick - GIVE_UP + NEXT_UP : 0; } else this.stuck ||= this.h.tick;
        next = RETRY;
        break;
      }
      if (next !== RETRY) this.stuck = 0;
    }
  }
  /** Выпустить первого из очереди, кому есть где выйти. near — насколько близко к игроку сейчас можно, если сценарий не сказал своего. */
  private send(only: 'good' | 'far', near?: number): boolean {
    const tried = new Set<string>();
    for (let i = 0; i < this.queue.length; i++) {
      const q = this.queue[i], def = mobDef(q.kind), key = `${q.kind}${q.at.join()}`;
      if (tried.has(key)) continue;
      tried.add(key);
      const how = q.how ?? (def.boss ? 'none' : 'hatch'), place: Place | null = how === 'none' ? { at: q.at[this.turn++ % q.at.length], warn: 0 } : this.mobs.exits.choose(def, Exits.how(def, how), q.at, { turn: this.turn++, only: only === 'good' && q.near !== undefined ? 'far' : only, close: q.close, near: q.near ?? near });
      if (!place) continue;
      this.queue.splice(i, 1);
      this.refs.push(this.mobs.spawn(q.kind, place.at, { yaw: q.yaw, how, warn: place.warn, close: place.close }));
      this.quiet = 0;
      return true;
    }
    return false;
  }

  *cleared(): Flow { while (this.left) yield; }
  /** Мобов уже убрали: забыть и тех, кто ждал своей очереди. */
  forget() { this.queue = []; this.refs = []; }
  stop() {
    this.queue = [];
    const known = new Set(this.mobs.list);
    for (const m of this.alive()) if (m.s.flags & MOB.INSIDE) this.mobs.recall(m); else slay(this.mobs, m);
    // Вирус, погибая, делится: осколки волны добиваем следом.
    for (const m of [...this.mobs.list]) if (m.alive && !known.has(m)) slay(this.mobs, m);
  }
}

/** Добить, даже если ранить нельзя: удар не в зону, а во всё тело сразу. */
function slay(mobs: Mobs, m: MobBody) {
  m.s.flags &= ~MOB.SAFE;
  mobs.damage(m.id, null, 1e6, CAUSE.MOB, { crit: false, part: -1, at: [m.s.x, m.s.y + m.def.height / 2, m.s.z], dir: [0, 1, 0], push: 2 });
}
