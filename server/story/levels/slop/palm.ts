/** Отрезок 5. Ладонь: Шестипалый. Драку ведёт мозг руки (hand.ts), сценарий — вход, подсказки и последний палец. */
import type { V3 } from '../../../../shared/protocol';
import { ARENA, H } from '../../../../shared/story/levels/slop/spots';
import type { MobBody, MobRef, Section, Stage } from '../../api';
import { keep } from './kit';

const Y = H.arena;
export const palm: Section = {
  title: 'Ладонь',
  spawn: [{ x: -4, y: Y, z: -87.4, yaw: 0 }, { x: -2.2, y: Y, z: -87, yaw: 0 }, { x: -5.8, y: Y, z: -87, yaw: 0 }],
  on: { cat: true, mega: true, geyser: true, mouth: true, vineLow: true }, movers: { lift: 1 },
  *run(s: Stage) {
    s.go(keep(s, 'hand', () => ({ n: 0 })));
    s.mood('explore');
    s.say('clip', 'Тихо… Похоже, он спит. Похоже, уже нет.');
    yield* s.wait(1.2);
    // Волной — чтобы сценарий мог поставить в этой истории точку сам: последний удар наносит не пуля, а оторванный палец.
    const w = s.wave([{ kind: 'slop:hand', at: [ARENA.x, Y, ARENA.z] as V3, yaw: Math.PI }], { exact: true });
    yield* s.until(() => s.mobs.some((m) => m.def.boss));
    const m: MobBody = s.mobs.find((x) => x.def.boss)!, ref: MobRef = { m, get alive() { return m.alive; } };
    s.mood('boss');
    yield* s.cinema({ from: [ARENA.x + 9, Y + 2.4, ARENA.z + 15], to: [ARENA.x - 7, Y + 5.5, ARENA.z + 17.5], look: [ARENA.x, Y + 7.5, ARENA.z], seconds: 5.2, title: 'ШЕСТИПАЛЫЙ', sub: 'Да нормально всё с пальцами' });
    s.say('hand', 'Пять! Всегда! Было! Пять! Кто сказал «шесть»? Ты сказал?');
    s.go((function* () { yield* s.until(() => s.used('rip')); s.cue('pop', { p: [m.s.x, Y + 2, m.s.z] }); yield* s.wait(0.25); w.stop(); })());
    yield* s.boss(ref);
    s.arm('rip', false);
    s.mood('win');
    s.goal('Можно выдохнуть', {});
    s.say('clip', 'Пять пальцев. Ровно пять. Он вам даже класс показал. Бухгалтерия, говорит, на следующем этаже.');
    yield* s.wait(7.5);
    s.say('director', 'Рука была лишней. Вы — тоже. Жду вас в поезде: он не останавливается.');
    yield* s.wait(4);
  },
};
