/** Отрезок 2. Каньон: три кабеля, искры, дроны и остров техподдержки. */
import { SPAWNS, Y, spot } from '../../../../shared/story/levels/cables/spots';
import type { Flow, Section, Stage } from '../../api';
import { herd } from './herd';

const ISLAND = { box: [-14, 4.5, 26, 4, 11, 42] } as const, SHORE = { box: [52, 1.5, 28, 66, 6, 42] } as const;
/** Весь низ башни вместе с уступами: кто убежал вперёд, того не дёргают назад. Середина ящика — на плавучей стойке, по ней судят, есть ли дорога. */
const TOWER = { box: [52, 1.5, 8, 84, 10.4, 60] } as const;
const WEST = ['west0', 'west1', 'west2'], EAST = ['east0', 'east1', 'east1b', 'east2'];

/** Кто первым проедет мимо, тому и показывают. */
function* passing(s: Stage, x: number, then: () => void): Flow { yield* s.until(() => s.squad.some((p) => p.ride > 0 && p.x > x)); then(); }

export const canyon: Section = {
  title: 'Кабельный каньон', spawn: SPAWNS.canyon, on: { grille: true, first: true, fork: true },
  *run(s) {
    s.mood('explore');
    s.goal('Кабельный каньон', { hint: 'Искры — перепрыгнуть. Пучок над головой — присесть. Дуга — уйти прыжком вбок на соседний кабель' });
    yield* s.talk('clip', 'Три кабеля, все под напряжением. Искрит — прыгай, висит — пригнись. Красный провод не резать, вы не в кино.');
    s.set('launch', true); for (const id of WEST) s.set(id, true);
    s.goal('Доехать до техподдержки', { hint: 'Искры — прыжок. Пучок — присесть. Влево и вправо с прыжком — на соседний кабель', at: spot(-12, Y.desk + 1, 35) });
    s.go(passing(s, -62, () => { s.cue('worm', { n: 1 }); s.say('director', 'Скорость превышает допустимую. Премия уменьшена на скорость.'); }));
    let hunt = s.wave([]);
    s.go(passing(s, -52, () => { hunt = s.wave([{ kind: 'drone', n: 2, at: [[-34, 12, 36], [-28, 12, 30]] }]); }));
    yield* s.reach(ISLAND, 'any');
    s.goal('Остров техподдержки', { hint: 'Дождись своих', at: spot(-5, Y.desk, 35) });
    yield* s.reach(ISLAND);

    s.mood('fight'); s.go(herd(s, { y: Y.desk, air: [-2, Y.desk + 4.4, 35] }));
    s.say('clip', 'Техподдержка! Они помогут. Ваш звонок очень важен, поэтому они открывают огонь.');
    s.goal('Закрыть все обращения', { icon: 'kill', hint: 'Нейронки виснут на капче: брось её под ноги' });
    yield* s.wave([{ kind: 'chatbot', n: 1, at: [[-8.6, Y.desk, 33], [1.6, Y.desk, 40], [-12.6, Y.desk, 28]] }, { kind: 'bug', n: 4, at: [[2, Y.desk, 30.6], [-12.6, Y.desk, 40.6]] }, { kind: 'virus', n: 1, at: [[-2, Y.desk, 40]], how: 'drop' }], { every: 1.6 }).cleared();
    yield* hunt.cleared();

    s.goal('Пинговать тот берег', { hint: 'Держи E у терминала. Вдвоём пинг ниже, а враги ближе', at: spot(-5, Y.desk, 38.6), icon: 'use' });
    s.say('clip', 'Кабели на тот берег обесточены. Пропингуйте башню, пусть проснётся.');
    const siege = s.wave([{ kind: 'drone', n: 1, at: [[8, 11, 30], [8, 11, 38]] }, { kind: 'cables:cord', n: 2, at: [[2.4, Y.desk, 40.6], [-12.8, Y.desk, 27.4]] }, { kind: 'chatbot', n: 1, at: [[2.6, Y.desk, 30.4], [-12.6, Y.desk, 40.6]] }, { kind: 'virus', n: 1, at: [[-12, Y.desk, 33], [2, Y.desk, 33]], how: 'drop' }], { every: 2.8 });
    yield* s.use('ping');
    for (const id of EAST) s.set(id, true);
    s.say('clip', 'Есть ответ! Время — двенадцать лет. Поехали.');
    s.goal('Отбиться', { icon: 'kill' });
    yield* siege.cleared();

    s.mood('explore');
    s.goal('Ехать к башне вентиляторов', { hint: 'Средний кабель оборван: в конце прыгай', at: spot(54, Y.base + 1, 34) });
    s.go(passing(s, 12, () => s.say('director', 'Уважаемые процессы, кабель номер два обслуживается. Уже девять лет.')));
    yield* s.reach(SHORE, 'any');
    s.goal('Башня вентиляторов', { hint: 'Дождись своих', at: spot(58, Y.base, 34) });
    s.guide({ go: spot(58, Y.base, 34) });
    yield* s.reach(TOWER);
  },
};
