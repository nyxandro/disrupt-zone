/** Отрезок 3. Башня вентиляторов: три фазы, подъём, раскрутка на двух плитах. */
import { SPAWNS, Y, spot } from '../../../../shared/story/levels/cables/spots';
import type { Section } from '../../api';
import { herd } from './herd';

const RING = { box: [58, 10.5, 8, 78, 14.5, 34] } as const, TOP = { box: [56, 17.5, 4, 80, 22, 18] } as const, LOCK = { box: [57, 17.5, -24, 74, 22, -8.2] } as const;
/** Сколько секунд стоять на плитах. */
const SPIN = 9;

export const fans: Section = {
  title: 'Восходящие потоки', spawn: SPAWNS.fans, on: { launch: true, west0: true, west1: true, west2: true, east0: true, east1: true, east1b: true, east2: true },
  *run(s) {
    s.mood('explore'); s.cue('phase', { n: 0 });
    s.say('clip', 'Главный вентилятор обдувает всю серверную. Если его включить, он обдует и нас. Вверх.');
    /** Точки включены все сразу, без очереди: так отряд расходится сам, и каждый бот берёт свою. */
    const phases = ['phase1', 'phase2', 'phase3'];
    s.goal('Подключить три фазы', { need: 3, hint: 'Разойдитесь: одна наверху над малым вентилятором, одна за прыжками, одна за кабелем', at: [spot(53.1, Y.ledge, 13.4), spot(81.6, Y.south, 35), spot(81.6, Y.east, 13.4)], icon: 'use' });
    s.wave([{ kind: 'chatbot', n: 2, at: [[79, Y.south, 31], [79, Y.south, 39]] }, { kind: 'cables:cord', n: 3, at: [[80, Y.east, 10.6], [60, Y.ledge, 10], [79, Y.east, 17.6]] }, { kind: 'virus', n: 1, at: [[59, Y.base, 38]], how: 'drop' }, { kind: 'bug', n: 3, at: [[58.4, Y.base, 27], [63, Y.base, 29.6]] }], { every: 0.7, max: 12 });
    for (const id of phases) s.arm(id, true);
    for (let on = 0; on < 3; yield) {
      const now = phases.filter((id) => s.used(id)).length;
      if (now === on) continue;
      on = now; s.progress(on); s.cue('phase', { n: on });
      s.say('clip', ['', 'Первая фаза есть. Волосы встали дыбом, это нормально.', 'Вторая есть! Пахнет озоном и чьей-то премией.', 'Третья! Держите шапки.'][on]);
    }
    s.set('fanLow', true); s.cue('fan', { n: 1 });
    yield* s.wait(0.6);
    s.goal('Прыгнуть в поток', { hint: 'Шагни в шахту: поднимет. Наверху рули к краю', at: spot(67, Y.base + 2, 23) });
    yield* s.reach(RING, 'any');
    s.goal('Кольцо', { hint: 'Дождись своих', at: spot(67, Y.ring, 13) });
    yield* s.reach(RING);

    s.mood('fight');
    const pads = s.size > 1 ? ['spinN', 'spinS'] : ['spinN'];
    s.goal('Раскрутить верхнюю турбину', { need: SPIN, hint: s.size > 2 ? 'Держите обе плиты сразу, третий прикрывает' : s.size > 1 ? 'Встаньте на обе плиты сразу и отстреливайтесь' : 'Стой на плите и отстреливайся', at: s.size > 1 ? [spot(67, Y.ring, 13), spot(67, Y.ring, 31)] : spot(67, Y.ring, 13), icon: 'defend' });
    s.say('director', 'Внимание. Кто-то использует вентилятор не по назначению. Высылаю назначение.');
    const raid = s.wave([{ kind: 'virus', n: 3, at: [[62, Y.ring, 15.8], [74, Y.ring, 12], [61, Y.ring, 31]], how: 'drop' }, { kind: 'drone', n: 2, at: [[56, 15, 23], [82, 15, 23]] }, { kind: 'cables:cord', n: 3, at: [[74, Y.ring, 26], [60, Y.ring, 10], [74, Y.ring, 32]] }], { every: 2.2 });
    // Верхний поток может унести отряд с кольца раньше, чем волна кончится: тогда недобитые вылезают уже наверху.
    s.go(herd(s, { y: Y.ring, air: [67, Y.ring + 3, 23], floor: [[67, Y.ring, 10.4]] }, { y: Y.top, air: [67, Y.top + 3, 11], floor: [[60, Y.top, 7], [76, Y.top, 7], [67, Y.top, 7]] }));
    for (const id of pads) s.arm(id, true);
    for (let spin = 0; spin < SPIN * 60; yield) if (pads.every((id) => s.used(id))) { spin++; s.progress(Math.floor(spin / 60)); if (spin % 30 === 0) s.cue('spin', { n: spin / (SPIN * 60) }); }
    for (const id of pads) s.arm(id, false);
    s.set('fanHigh', true); s.cue('fan', { n: 2 });
    s.goal('Отбиться и лететь дальше', { icon: 'kill' });
    yield* raid.cleared();

    s.mood('explore');
    s.goal('Наверх', { hint: 'Снова в шахту: теперь дует до самого верха', at: spot(67, Y.top + 1, 16.5) });
    yield* s.reach(TOP, 'any');
    s.goal('Мост к холодному залу', { at: spot(67, Y.cold, -12) });
    s.go((function* () { yield* s.until(() => s.squad.some((p) => p.z < 11 && p.y > 17)); s.cue('worm', { n: 2 }); })());
    yield* s.reach(LOCK);
  },
};
