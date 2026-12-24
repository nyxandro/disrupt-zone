/** Общие приёмы сценария ядра. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import type { SpeakerKey } from '../../../../shared/story/speakers';
import type { Flow, Stage, Zone } from '../../api';

/** Повторять событие своей картинки: кто зашёл посреди дела, тоже должен увидеть, что происходит. */
export function* keep(s: Stage, what: string, o: () => { n?: number; s?: string; p?: V3 }): Flow { for (;;) { s.cue(what, o()); yield* s.wait(2); } }
/** Болтовня по очереди через паузы, пока идёт отрезок. */
export function* chatter(s: Stage, first: number, every: number, lines: readonly (readonly [SpeakerKey, string])[]): Flow {
  yield* s.wait(first);
  for (const [who, text] of lines) { s.say(who, text); yield* s.wait(every); }
}
/** Доля, которая растёт, пока держат, и медленно сползает, когда отпустили. Зовёт step раз в тик. */
export function* charge(s: Stage, seconds: number, held: () => boolean, step: (k: number, on: boolean) => void): Flow {
  for (let k = 0; k < 1; yield) { const on = held(); k = Math.max(0, Math.min(1, k + (on ? 1 : -0.35) / sec(seconds))); step(k, on); }
}
/**
 * Автосохранение внутри отрезка: погибший отряд продолжает с последнего сделанного дела, а не с самого начала.
 * Память живёт, пока жива сцена этой комнаты; сами механизмы движок уже откатил, их включает сценарий.
 */
const saves = new WeakMap<Stage, Map<string, number>>();
export const saved = (s: Stage, what: string): number => saves.get(s)?.get(what) ?? 0;
export function save(s: Stage, what: string, n: number): void { let m = saves.get(s); if (!m) saves.set(s, m = new Map()); m.set(what, Math.max(n, m.get(what) ?? 0)); }
/** В первый ли раз: пролёты камеры и вступления при повторе отрезка не показываем. */
export function first(s: Stage, what: string): boolean { const fresh = saved(s, `seen:${what}`) === 0; save(s, `seen:${what}`, 1); return fresh; }
/** Кого занесло туда, откуда хода уже нет (упал и вернулся на прошлый остров, не успел на лифт): раз в секунду таких ставим к своим. */
export function* strays(s: Stage, lost: (p: Player) => boolean, to: V3, yaw = 0): Flow { for (; ; yield* s.wait(1)) for (const p of s.everyone) if (p.grounded && lost(p)) s.place(p, to, yaw); }
/** Сколько ждём отставших. */
const LAG = 12;
/** Дождаться отряда в зоне, но кто уже убежал дальше, тоже дошёл: назад его не дёргаем. Отставших через LAG секунд ставим в точку to. */
export function* pass(s: Stage, z: Zone, to: V3, ahead: (p: Player) => boolean): Flow {
  yield* s.race(s.reach(z, 'any'), s.until(() => s.squad.some(ahead)));
  s.guide({ go: to });
  for (let late = 0; ; yield) {
    const here = s.inside(z), rest = s.squad.filter((p) => !ahead(p) && !here.includes(p));
    if (!rest.length) break;
    if (rest.length === s.squad.length) late = 0;
    else if (++late > sec(LAG)) { for (const p of rest) s.place(p, to); break; }
  }
  s.guide(null);
}
export const pick = <T>(s: Stage, list: readonly T[]): T => list[Math.floor(s.rnd() * list.length)];
