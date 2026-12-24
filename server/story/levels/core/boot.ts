/** Отрезок 1. Загрузка: держим клавишу «ЛЮБАЯ», пока мир не догрузится до 99 %, и листаем лицензию под огнём. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import { ANY, LOADS, Y } from '../../../../shared/story/levels/core/layout';
import type { Section, Stage } from '../../api';
import { chatter, first, keep } from './kit';

const SHORE: readonly V3[] = [[-5.6, 0, 83.4], [5.6, 0, 83.4], [-8, 0, 91.4], [8, 0, 88.4]];
const HALL: readonly V3[] = [[-9.6, 0, 47], [10.4, 0, 43.6], [0.6, 0, 37.6], [9.4, 0, 39.8], [-3.2, 0, 44.4]];
/** Секунд на все сто процентов. */
const LOADING = 21;

export const boot: Section = {
  title: 'Загрузка',
  spawn: [{ x: 0, y: Y.boot, z: 92, yaw: 0 }, { x: 1.7, y: Y.boot, z: 93.2, yaw: 0 }, { x: -1.7, y: Y.boot, z: 93.2, yaw: 0 }],
  *run(s: Stage) {
    let pct = 0;
    s.go(keep(s, 'load', () => ({ n: pct })));
    s.mood('explore');
    if (first(s, 'boot')) yield* s.cinema({ from: [13, 13, 106], to: [5, 7.5, 101], look: [-2, 5, 30], seconds: 6, title: 'CTRL+Z', sub: '31 декабря, 23:59. Ядро директора. Дальше этажей нет' });
    s.say('clip', 'Похоже, вы внутри начальства. Я сам не верил, что там что-то есть. Помочь?');
    s.goal('Нажмите любую клавишу', { hint: 'Она так и называется. Встаньте на неё', at: [ANY.x, Y.boot, ANY.z], icon: 'use' });
    s.arm('any', true);
    yield* s.until(() => s.used('any'));

    // ── Мост загружается, пока на клавише стоят ──
    s.mood('fight');
    s.say('director', `Обнаружены посторонние процессы: ${s.size}. Все без премии.`);
    s.goal('Держите клавишу, пока мир грузится', { hint: 'Один стоит, остальные отбиваются', need: 100, have: 0, at: [ANY.x, Y.boot, ANY.z], icon: 'defend' });
    s.go(chatter(s, 7, 9, [['clip', 'Двадцать пять процентов! В мои годы на это уходил обеденный перерыв.'], ['director', 'Не выключайте компьютер. Выключите себя.']]));
    const guests = s.wave([{ kind: 'intern', at: SHORE, n: 3 }, { kind: 'core:window', at: SHORE, n: 1 }], { every: 1.8 });
    let next = 0;
    for (let k = 0; pct < 99; yield) {
      if (s.used('any')) k += 100 / sec(LOADING);
      pct = Math.min(99, Math.floor(k));
      s.progress(pct);
      if (next < LOADS.length && k >= LOADS[next].pct + (next ? 0 : 1)) { s.set(LOADS[next].id, true); s.cue('load', { n: pct }); next++; }
    }
    s.arm('any', false);
    s.cue('load', { n: 99 });
    s.announce('99 %', 'И так будет всегда', 'warn');
    s.say('clip', 'Девяносто девять! Классика. Последний процент придётся перепрыгнуть.');
    yield* guests.cleared();
    s.mood('explore');
    s.goal('Перепрыгните последний процент', { hint: 'С разбега. Упадёте — вернём на край, но будет больно', at: [0, Y.boot, 54] });
    yield* s.reach({ box: [-12, -1, 36, 12, 6, 55.4] }, 'all');

    // ── Лицензия на 4000 страниц ──
    s.say('clip', 'Лицензионное соглашение. Четыре тысячи страниц. Читать не надо, надо долистать.');
    s.goal('Долистайте лицензию до конца', { hint: 'Держите E. Вместе листается быстрее. Крестик в углу окна — его слабое место', at: [0, Y.boot, 39.4], icon: 'use' });
    s.mood('fight');
    s.go(chatter(s, 5, 10, [['director', 'Пункт 12. Вы согласны, что вас не было.'], ['clip', 'Пункт 408: почка. Листайте быстрее, пока он не подчеркнул.']]));
    const siege = s.wave([{ kind: 'core:window', at: HALL, n: 2 }, { kind: 'core:cursor', at: HALL.map(([x, , z]): V3 => [x, 3.4, z]), n: 2 }, { kind: 'virus', at: HALL, n: 2 }, { kind: 'intern', at: HALL, n: 1 }], { every: 1.9 });
    yield* s.use('sign');
    s.say('clip', 'Принято! Поздравляю, вы только что продали душу. Зато дверь открыта.');
    yield* siege.cleared();
    s.set('eula', true);
    s.mood('explore');
    s.goal('В воспоминания', { hint: 'Он хранит их в папке «Не нужно»', at: [16.4, Y.boot, 42] });
    yield* s.reach({ box: [15, -1, 39.4, 20.4, 5, 44.6] }, 'any');
  },
};
