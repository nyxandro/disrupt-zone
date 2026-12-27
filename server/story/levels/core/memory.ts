/** Отрезок 2. Коридор воспоминаний: пять обломков прошлых этажей, на каждом — приём оттуда. */
import type { V3 } from '../../../../shared/protocol';
import { HR, TRAIN, Y } from '../../../../shared/story/levels/core/layout';
import type { Section, Stage } from '../../api';
import { chatter, pass, strays } from './kit';

const GROVE: readonly V3[] = [[36, Y.slop + 0.8, -6], [27, Y.slop, 2.6], [36.4, Y.slop, 0.4], [31, Y.slop, -5.6]];
/** Облачко тесное: последние две точки — на ступенях вниз, там есть куда отойти. */
const CLOUD: readonly V3[] = [[-34.6, Y.cloudC, -12], [-27.4, Y.cloudC, -11], [-34, Y.cloudC, -16], [-31.8, Y.wall, -23], [-29.6, Y.wall, -23]];

/** Застрял на первых двух облаках. */
export const onClouds = (p: { x: number; y: number; z: number }): boolean => p.x > -25 && p.y > Y.cloudC + 1 && p.z > -23;

export const memory: Section = {
  title: 'Коридор воспоминаний',
  spawn: [{ x: 15.6, y: Y.boot, z: 42, yaw: -Math.PI / 2 }, { x: 15, y: Y.boot, z: 43.2, yaw: -Math.PI / 2 }, { x: 15, y: Y.boot, z: 40.8, yaw: -Math.PI / 2 }],
  on: { load0: true, load1: true, load2: true, load3: true, eula: true },
  *run(s: Stage) {
    s.mood('explore');
    s.cue('memory', { n: 0 });
    s.say('clip', 'О, это же этаж эйчаров! Он хранит всё, что у вас забрал. Даже это.');
    s.goal('Проскочите под штампами', { hint: 'Лента тащит назад. Ударил — бегите, пока поднимается', at: [HR.x1 + 1.6, Y.boot, 42] });
    yield* pass(s, { box: [37, -1, 38, 42.4, 4, 46] }, [HR.x1 + 1.6, Y.boot, 42], (p) => p.z < 36.5);

    s.cue('memory', { n: 1 });
    s.go(chatter(s, 5.5, 7, [['director', 'Это воспоминание заняло четыре мегабайта. Удаляю.']]));
    s.say('clip', 'Серверная! Трос посередине оборван: увидели соседний — прыгайте на него.');
    s.goal('Скользите по тросам', { hint: 'Шагните на трос. На обрыве — прыжок с нажатой «влево»', at: [40, 1, 40.6] });
    yield* s.reach({ box: [23, 0, -7.4, 39, 6, 5.4] }, 'all');

    s.cue('memory', { n: 2 });
    s.mood('fight');
    s.say('clip', 'Лес! Грибы ещё спят. Пошумите — проснутся.');
    s.goal('Разбудите грибы шумной дракой', { hint: 'Курсор целится остриём: шаг вбок, когда замер', icon: 'kill' });
    const grove = s.wave([{ kind: 'core:window', at: GROVE, n: 2 }, { kind: 'core:cursor', at: GROVE.map(([x, y, z]): V3 => [x, y + 3, z]), n: 2 }, { kind: 'bug', at: GROVE, n: 3 }], { every: 1.4 });
    yield* grove.cleared();
    s.set('shroomA', true); s.set('shroomB', true); s.set('shroomC', true);
    s.mood('explore');
    s.goal('Вверх по грибам', { hint: 'Дуга из огоньков показывает, куда бросит', at: [26.8, Y.slop, -4.6] });
    yield* s.reach({ box: [TRAIN.x0, Y.roof - 0.4, -27, TRAIN.x1 + 0.4, Y.roof + 6, -19] }, 'any');

    s.cue('memory', { n: 3 });
    s.say('clip', 'Поезд! Две балки по голове, одна по ногам: присесть, присесть, прыгнуть. Как утренняя зарядка.');
    s.goal('По крыше вагона, под балками', { hint: 'Верхняя — пригнитесь, нижняя — перепрыгните. Сбоку есть карман, где не достанет', at: [3, Y.roof, -24] });
    yield* s.reach({ box: [TRAIN.x0, Y.roof - 0.4, -27, 5.4, Y.roof + 6, -21] }, 'all');

    s.cue('memory', { n: 4 });
    s.jetpacks(true);
    s.announce('ДЖЕТПАК', 'Из воспоминания об облаке. Возврату не подлежит', 'win');
    s.goal('Долетите до дальнего облака', { hint: 'Держите прыжок в воздухе. Топливо — на острове', at: [[-9, Y.cloudA, -19], [-19.2, Y.cloudB, -11], [-31, Y.cloudC, -14]] });
    s.go(chatter(s, 4, 9, [['director', 'Верните ранец. Он списан. Вместе с вами.']]));
    yield* s.reach({ box: [-36, Y.cloudC - 0.4, -18, -26, Y.cloudC + 5, -9.6] }, 'any');
    s.mood('fight');
    const guard = s.wave([{ kind: 'core:cursor', at: CLOUD.map(([x, y, z]): V3 => [x, y + 3.4, z]), n: 2 }, { kind: 'drone', at: [[-31, Y.cloudC + 4, -8]], n: 1 }, { kind: 'core:window', at: CLOUD, n: 1 }], { every: 1.2 });
    s.goal('Очистите облако', { icon: 'kill', at: [-31, Y.cloudC, -14] });
    yield* pass(s, { box: [-36, Y.cloudC - 0.4, -18, -26, Y.cloudC + 5, -9.6] }, [-31, Y.cloudC, -13], (p) => p.z < -18 && p.x < -27);
    yield* guard.cleared();
    s.jetpacks(false);
    // Без ранца с дальних облаков дороги уже нет.
    s.go(strays(s, onClouds, [-31, Y.cloudC, -13]));
    s.mood('explore');
    s.goal('Вниз по лестнице, к файрволу', { at: [-31, Y.wall, -22.4] });
    yield* s.reach({ box: [-34, Y.wall - 0.4, -23.6, -28, Y.cloudC, -20.6] }, 'any');
  },
};
