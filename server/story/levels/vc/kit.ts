/** Общие приёмы сценария казино-банка. */
import type { V3 } from '../../../../shared/protocol';
import type { SpeakerKey } from '../../../../shared/story/speakers';
import type { Flow, Stage, Wave, Zone } from '../../api';

/** Повторять событие своей картинки: вошедший посреди дела тоже должен увидеть, что происходит. */
export function* keep(s: Stage, what: string, o: () => { n?: number; s?: string; p?: V3 }, every = 2): Flow { for (;;) { s.cue(what, o()); yield* s.wait(every); } }
/** В отряде одни боты: думать над загадкой некому. */
export const botsOnly = (s: Stage): boolean => s.squad.every((p) => p.bot);
export function shuffled<T>(s: Stage, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(s.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/**
 * Крутить рычаг, пока не наберётся seconds: отпустил — потихоньку откатывается. Обычная шкала hold для трёх точек сразу не годится:
 * боты бросали бы одну ради другой, а рычаги они разбирают каждый свой. show — ход 0..1 для картинки.
 */
export function* crank(s: Stage, id: string, seconds: number, show: (k: number) => void): Flow {
  s.arm(id, true);
  for (let have = 0, all = Math.round(seconds * 60), was = -1; ;) {
    have = Math.max(0, have + (s.used(id) ? 1 : -0.4));
    const k = Math.min(1, have / all), step = Math.floor(k * 12);
    if (step !== was) { was = step; show(k); }
    if (have >= all) break;
    yield;
  }
  s.arm(id, false);
}
/** Собрать отряд у двери. Кто уже убежал за неё, тоже пришёл: назад его не тянем и отставшим он не мешает. */
export function* gather(s: Stage, door: Zone, beyond: Zone): Flow {
  yield* s.race(s.reach(door), s.until(() => {
    const here = s.inside(door), far = s.inside(beyond);
    return far.length > 0 && s.squad.every((p) => here.includes(p) || far.includes(p));
  }));
}
/** Дождаться, пока волну добьют; застрявших на балконах через patience секунд списывают. */
export function* mop(s: Stage, w: Wave, patience: number): Flow { yield* s.until(() => w.left <= 0, patience); w.stop(); }
/** Болтовня по очереди через паузы, пока идёт отрезок. */
export function* chatter(s: Stage, first: number, every: number, lines: readonly (readonly [SpeakerKey, string])[]): Flow {
  yield* s.wait(first);
  for (const [who, text] of lines) { s.say(who, text); yield* s.wait(every); }
}
