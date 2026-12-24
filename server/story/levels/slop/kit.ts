/** Общие приёмы сценария леса. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import type { SpeakerKey } from '../../../../shared/story/speakers';
import type { Flow, MobBody, Stage, Wave } from '../../api';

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
/**
 * Ждём весь отряд за чертой ok: в отличие от reach, убежавший дальше тоже считается пришедшим, и назад его никто не тянет.
 * Отставших через late секунд ставит к первому дошедшему. go — куда вести ботов.
 */
export function* gather(s: Stage, go: V3, ok: (p: Player) => boolean, late = 12): Flow {
  s.guide({ go });
  try {
    for (let n = 0; ; yield) {
      const { squad } = s, here = squad.filter(ok);
      if (here.length && here.length === squad.length) return;
      n = here.length ? n + 1 : 0;
      const first = here.find((p) => p.grounded && s.world.standingOn(p.x, p.y, p.z, s.world.clock) < 0);
      if (n < sec(late) || !first) continue;
      for (const p of squad) if (!ok(p)) s.place(p, [first.x, first.y, first.z], first.yaw);
      return;
    }
  } finally { s.guide(null); }
}
/** Добить волну; ушли все вперёд, туда, откуда не возвращаются, — остаток не держит, расходится сам. */
export function* rout(s: Stage, w: Wave, gone: (p: Player) => boolean): Flow {
  yield* s.until(() => !w.left || (s.squad.length > 0 && s.squad.every(gone)));
  w.stop();
}
/** Кто потерялся и давно никого не видит, выходит заново поближе к отряду: иначе волну не дождаться. Боссов и своих не трогает. */
export function* stray(s: Stage, lairs: readonly V3[], patience = 14): Flow {
  const seen = new Map<MobBody, number>();
  for (;;) {
    const lead = s.squad[0];
    if (lead) for (const m of s.mobs) {
      if (m.def.boss || m.def.move === 'still') continue;
      if (!seen.has(m) || s.squad.some((p) => s.sees(m, p))) { seen.set(m, s.tick); continue; }
      if (s.tick - seen.get(m)! < sec(patience)) continue;
      const far = (q: V3) => Math.hypot(q[0] - lead.x, q[2] - lead.z) + Math.abs(q[1] - lead.y) * 3, [x, y, z] = lairs.reduce((a, b) => (far(b) > 5 && (far(b) < far(a) || far(a) <= 5) ? b : a));
      m.s.x = x; m.s.y = y + (m.def.move === 'fly' ? 4 : 0.1); m.s.z = z; m.vx = m.vy = m.vz = 0; seen.set(m, s.tick);
    }
    for (const m of seen.keys()) if (!m.alive) seen.delete(m);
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
