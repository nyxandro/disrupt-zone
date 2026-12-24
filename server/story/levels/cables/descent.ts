/** Отрезок 1. Труба, приёмник, первый трос, два рубильника. */
import { SPAWNS, Y, spot } from '../../../../shared/story/levels/cables/spots';
import type { Section } from '../../api';

export const PLAZA = { box: [-89, 17.5, 26, -75, 23, 42] } as const, FORK = { box: [-98, 9.5, 8, -83, 16, 28] } as const, LAUNCH = { box: [-89, 9.5, 28.6, -75.4, 14, 42] } as const;

export const descent: Section = {
  title: 'Спуск', spawn: SPAWNS.start,
  *run(s) {
    s.mood('explore'); s.cue('worm', { n: 0 });
    yield* s.cinema({ from: [-60, 25, 40], to: [-72, 21, 37], look: [-54, 11, -14], seconds: 5.5, title: 'КАБЕЛЬ-МЕНЕДЖМЕНТ', sub: 'Серверная, этаж −404. Порядок наведут в следующем квартале' });
    s.goal('Выбраться из вентиляции', { hint: 'Решётка держится на честном слове: подойди и нажми E', at: spot(-89.6, 23, 34) });
    s.say('clip', 'Похоже, вы ползёте по вентиляции. Помочь? Бухгалтерия прямо под нами. Этажей через четыреста.');
    yield* s.use('grilleKick');
    s.set('grille', true);
    s.goal('Прыгнуть вниз', { hint: 'Невысоко. Наверное', at: spot(-84, Y.plaza, 34) });
    yield* s.reach(PLAZA);

    s.say('director', 'Обнаружены посторонние процессы. Завершить задачу? Да. Да. Да для всех.');
    s.mood('fight');
    s.goal('Прибить местную живность', { icon: 'kill' });
    const zoo = s.wave([{ kind: 'bug', n: 5, at: [[-78, Y.plaza, 40.4], [-87.6, Y.plaza, 40.4], [-77, Y.plaza, 33]] }, { kind: 'virus', n: 2, at: [[-79, Y.plaza, 39], [-86, Y.plaza, 39.6]], how: 'drop' }], { every: 1.2 });
    yield* zoo.cleared();

    s.mood('explore');
    s.goal('Оживить кабель', { hint: 'Рубильник питания у края', at: spot(-80, Y.plaza, 28.4), icon: 'use' });
    s.say('clip', 'Видите кабель толщиной с дерево? По нему ездят. В инструкции этого нет, инструкцию уволили.');
    yield* s.use('firstOn');
    s.set('first', true);
    s.goal('Съехать по кабелю', { hint: 'Шагни на него — зацепишься сам. Прыжок — соскочить', at: spot(-76.7, 18.4, 27.6) });
    yield* s.reach(FORK, 'any');
    s.goal('Развязка', { hint: 'Дождись своих', at: spot(-90, Y.fork, 16) });
    yield* s.reach(FORK);

    s.mood('fight');
    s.goal('Успокоить патч-корды', { icon: 'kill', hint: 'Они бросаются вилкой вперёд: отпрыгни в сторону. И очень не любят воду' });
    s.say('clip', 'Это гадюки RJ-45! Их не обжимали с рождения, поэтому они злые.');
    yield* s.wave([{ kind: 'cables:cord', n: 3, at: [[-96, Y.fork, 25.6], [-85, Y.fork, 26], [-96.4, Y.fork, 16]] }, { kind: 'virus', n: 1, at: [[-88, Y.fork, 20]], how: 'drop' }, { kind: 'bug', n: 3, at: [[-85, Y.fork, 9.6], [-91, Y.fork, 26]] }], { every: 1.6 }).cleared();

    s.goal('Открыть ворота в каньон', { hint: s.size > 1 ? 'Два рубильника, держать одновременно: один внизу, другой на балконе' : 'Дёрни один и беги ко второму: он залипает на шесть секунд', at: [spot(-84.2, Y.fork, 10.4), spot(-97.3, 13.4, 20.4)], icon: 'use' });
    s.say('clip', 'Рубильник распилили пополам, чтобы никто не ушёл с работы в одиночку. Тимбилдинг!');
    const push = s.wave([{ kind: 'virus', n: 2, at: [[-86, Y.fork, 25], [-90, Y.fork, 24]], how: 'drop' }, { kind: 'cables:cord', n: 1, at: [[-95.8, 13.4, 26], [-85, Y.fork, 18]] }], { every: 3 });
    s.arm('leverA', true); s.arm('leverB', true);
    yield* s.until(() => s.used('leverA') && s.used('leverB'));
    s.arm('leverA', false); s.arm('leverB', false);
    s.set('fork', true);
    yield* push.cleared();
    s.mood('explore');
    s.goal('Пройти на пусковую', { at: spot(-83, Y.fork, 34) });
    yield* s.reach(LAUNCH);
  },
};
