/** Общие приёмы сценария леса. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import type { SpeakerKey } from '../../../../shared/story/speakers';
import type { Flow, Stage } from '../../api';

/** Повторять событие своей картинки: кто зашёл в комнату посреди дела, тоже должен увидеть, что происходит. */
export function* keep(s: Stage, what: string, o: () => { n?: number; s?: string; p?: V3 }): Flow { for (;;) { s.cue(what, o()); yield* s.wait(2); } }

/** Отставших там, откуда дороги уже нет, переносит к остальным: лифт уехал, гриб отцвёл. */
export function* herd(s: Stage, lost: (p: Player) => boolean, to: V3, patience = 5): Flow {
  const since = new Map<Player, number>();
  for (;;) {
    const ahead = s.squad.some((p) => !lost(p));
    for (const p of s.squad) {
      if (!lost(p) || !ahead) { since.delete(p); continue; }
      const at = since.get(p) ?? s.tick;
      since.set(p, at);
      if (s.tick - at > sec(patience)) { s.place(p, to); since.delete(p); }
    }
    yield* s.wait(0.5);
  }
}
/** Болтовня по очереди через паузы, пока идёт отрезок. */
export function* chatter(s: Stage, first: number, every: number, lines: readonly (readonly [SpeakerKey, string])[]): Flow {
  yield* s.wait(first);
  for (const [who, text] of lines) { s.say(who, text); yield* s.wait(every); }
}
/** В отряде одни боты: думать над загадкой некому. */
export const botsOnly = (s: Stage): boolean => s.squad.every((p) => p.bot);
export function shuffled<T>(s: Stage, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(s.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
