/** Отрезок 1. Опушка: учимся прыгать по грибам, знакомимся с котами и чешем того, который заткнул дорогу. */
import { H, LAIRS } from '../../../../shared/story/levels/slop/spots';
import type { Section, Stage } from '../../api';
import { chatter, stray } from './kit';

const S = H.shelf, C = H.cat, SHELF = LAIRS.shelf, CAT_ISLE = LAIRS.cat;

export const edge: Section = {
  title: 'Опушка',
  spawn: [{ x: 0, y: H.edge, z: 84, yaw: 0 }, { x: 1.8, y: H.edge, z: 85.2, yaw: 0 }, { x: -1.8, y: H.edge, z: 85.2, yaw: 0 }],
  *run(s: Stage) {
    s.mood('explore');
    s.go(stray(s, [...SHELF, ...CAT_ISLE]));
    s.goal('Идите к арке', { hint: 'Её писала нейросеть. Не вчитывайтесь', at: [0, H.edge, 75] });
    s.say('clip', 'Похоже, вы попали в лес, которого нет. Помочь? Зарплатный отдел прячется где-то за ним.');
    yield* s.reach({ at: [0, H.edge, 76], r: 5.5 }, 'any');
    s.say('clip', 'Гриб! На него не наступают, на него приземляются. Он сам решит, куда вас деть.');
    s.goal('Прыгните на гриб-батут', { hint: 'Дуга из огоньков показывает, куда вас бросит', at: [0, H.edge, 70.8] });
    yield* s.reach({ at: [-1, S, 60], r: 11 }, 'all');

    s.mood('fight');
    s.goal('Отбейтесь от котов-батонов', { hint: 'Свернулся — сейчас покатится. Шаг вбок', icon: 'kill' });
    s.say('clip', 'Котики! Лапы не считайте: собьётесь и расстроитесь.');
    const first = s.wave([{ kind: 'slop:cat', at: SHELF, n: 3 }], { every: 0.9 });
    yield* first.cleared();
    s.say('director', 'Коты признаны валидными. Люди — нет. Высылаю ещё котов.');
    const more = s.wave([{ kind: 'slop:cat', at: SHELF, n: 3 }, { kind: 'bug', at: SHELF, n: 3 }], { every: 1.1 });
    yield* more.cleared();

    s.mood('explore');
    s.set('p2', true);
    s.goal('Вверх, по цепочке грибов', { hint: 'Не удержались — море вернёт. Оно брезгливое', at: [13.2, S, 56] });
    s.say('clip', 'Дальше грибы идут цепочкой. Главное — не думать. Вы справитесь.');
    yield* s.reach({ at: [18, C, 28], r: 11 }, 'all');

    s.go(chatter(s, 6, 15, [['clip', 'Чешите сильнее! За ухом. За левым. За другим левым.'], ['director', 'Кот не числится в штате. Кот числится в легенде.']]));
    yield* s.cinema({ from: [12, C + 5, 30], to: [6.5, C + 3.2, 25.5], look: [-1.6, C + 2, 24], seconds: 3.4, title: 'КОТ-ПРОБКА', sub: 'Весит: да. Обходу не подлежит' });
    s.goal('Почешите кота, чтобы он ушёл', { hint: 'Держите E. Вместе быстрее. Остальные прикрывают', at: [1.2, C, 24], icon: 'use' });
    s.mood('fight');
    const jealous = s.wave([{ kind: 'slop:cat', at: CAT_ISLE, n: 4 }, { kind: 'bug', at: CAT_ISLE, n: 3 }, { kind: 'chatbot', at: CAT_ISLE.slice(0, 3), n: 1 }], { every: 2 });
    yield* s.use('pet');
    s.set('cat', true);
    s.say('clip', 'Кот доволен и пошёл по делам. Впишите в резюме: «урегулировал кота».');
    yield* jealous.cleared();
    s.mood('explore');
    s.goal('Через мостик на поляну', { at: [-7, H.houses, 24] });
    yield* s.reach({ at: [-9, H.houses, 24], r: 6 }, 'all');
  },
};
