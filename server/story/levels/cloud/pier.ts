/** Причал: регистрация, облако-батут, выдача джетпаков и первый полёт через пропасть. */
import type { V3 } from '../../../../shared/protocol';
import type { Flow, Section, Stage } from '../../api';
import { air, isle, landed, mid, press } from './kit';

const GATE: readonly V3[] = [[-3.4, 0, 84.4], [3, 0, 84.8], [0.4, 0, 82.4], [-6.6, 0, 88.8], [6.9, 0, 86.4]];
const HALL: readonly V3[] = [[-20.6, 5, 69.6], [-12.4, 5, 62.2], [-18, 5, 60.2], [-8.6, 5, 65], [-21, 5, 62.4]];
const TERRACE: readonly V3[] = [[31.6, 11, 54], [25, 11, 54.4], [32, 11, 58.4], [26, 11, 59.4]];

function* boarding(s: Stage): Flow {
  s.mood('explore');
  s.cue('whale', { n: 1 });
  yield* s.cinema({ from: [22, 11, 122], to: [7, 5.4, 104], look: [-2, 4, 74], seconds: 6, title: 'СЧЁТ ЗА ОБЛАКО', sub: '31 декабря, 23:59. Небо сдано в аренду, вы — тоже' });
  s.say('clip', 'Похоже, вы пытаетесь попасть в облако. Помочь оформить рассрочку?');
  s.goal('Пройдите регистрацию на рейс', { hint: 'Счета-скаты пикируют и липнут к лицу. Прилип — стреляйте в упор', icon: 'kill' });
  yield* s.wait(1.6);
  s.mood('fight');
  s.say('director', 'Добро пожаловать в облако. Ваши зарплаты хранятся здесь: надёжно, отказоустойчиво и без права доступа.');
  const desk = s.wave([{ kind: 'chatbot', at: GATE, n: 2 }, { kind: 'spammer', at: [GATE[2]], n: 1 }, { kind: 'cloud:invoice', at: air('pier', 4), n: 2 }], { max: 2 + s.size, every: 1.8 });
  yield* desk.cleared();
  s.mood('explore');
  s.set('up', true);
  s.say('clip', 'Ручная кладь — ноль килограммов, самооценка туда же. Наступите вон на то облачко: оно пружинит.');
  s.goal('Прыгните на облако-батут', { hint: 'Просто наступите: оно само добросит до зала вылета', at: [-5.6, 0.2, 83.4] });
  yield* s.reach(isle('hall'), 'any');

  s.mood('fight');
  s.goal('Освободите зал вылета', { icon: 'kill' });
  const hall = s.wave([{ kind: 'chatbot', at: HALL, n: 2 }, { kind: 'spammer', at: [HALL[2], HALL[4]], n: 1 }, { kind: 'drone', at: air('hall', 4, 6, 1.4), n: 1 }, { kind: 'cloud:invoice', at: air('hall', 4), n: 1 }]);
  yield* hall.cleared();
  yield* s.reach(isle('hall'));
  s.mood('explore');
  s.goal('Разберите джетпаки', { hint: 'Стойка с ранцами у западного края', at: [-21.4, 6, 64.6], icon: 'use' });
  yield* press(s, 'pack');
  s.jetpacks(true);
  s.cue('packed');
  s.announce('Джетпак выдан', 'Держите ПРОБЕЛ в воздухе', 'win');
  s.say('clip', 'Прыгайте и держите пробел — потянет вверх. На земле ранец заправляется сам за секунду. Договор читать не советую.');
  s.goal('Долетите до первой кочки', { hint: 'Прыжок и держать ПРОБЕЛ. Не жмите до упора: топлива на две секунды', at: mid('i1', 1) });
  yield* landed(s, 'i1', 'i2', 'terrace');
  s.goal('Дальше — через пропасть', { hint: 'Постойте секунду: на земле ранец заправляется', at: mid('i2', 1) });
  yield* landed(s, 'i2', 'terrace');
  s.goal('На террасу', { hint: 'Разбег, прыжок, тяга — и чуть-чуть планирования', at: mid('terrace', 1) });
  s.mood('fight');
  const sky = s.wave([{ kind: 'cloud:invoice', at: air('i2', 4, 7, 3), n: 2 }, { kind: 'drone', at: air('terrace', 3, 7, 1.6), n: 1 }], { every: 1.4 });
  yield* s.reach(isle('terrace'), 'any');
  s.say('director', 'Вы превысили лимит бесплатного воздуха. К вам вылетел архитектор.');
  s.goal('Разберитесь с архитектором', { hint: 'Чертёж под ногами — уходите: сейчас сверху упадёт колонна', icon: 'kill', foe: 'cloud:architect' });
  const crew = s.wave([{ kind: 'cloud:architect', at: [[28.5, 14, 51.8]], n: 1 }, { kind: 'chatbot', at: TERRACE, n: 2 }, { kind: 'cloud:invoice', at: air('terrace', 4), n: 1 }], { every: 1.6 });
  yield* s.all(crew.cleared(), sky.cleared());
  yield* s.reach(isle('terrace'));
  s.mood('explore');
  s.say('clip', 'Впереди платный доступ. Его закрывает крестик на рекламе. Крестик размером с пиксель, цельтесь вдвоём.');
  s.goal('Закройте рекламу', { hint: 'Держите E у щита: вдвоём быстрее', at: [28.5, 12, 53], icon: 'use' });
  const spam = s.wave([{ kind: 'spammer', at: [TERRACE[2], TERRACE[3]], n: 1 }, { kind: 'cloud:invoice', at: air('terrace', 4), n: 2 }], { every: 2 });
  yield* press(s, 'cross');
  s.set('pay', true);
  s.announce('Пробный период: 7 дней', 'Потом спишем почку', 'info');
  yield* spam.cleared();
  s.goal('Летите к узлу трёх маяков', { hint: 'Кочка с фонарём — посадка и дозаправка', at: [mid('i3', 1), mid('hub', 1)] });
  yield* s.reach(isle('hub'));
}

export const PIER: Section = {
  title: 'Регистрация на рейс', spawn: [{ x: 0, y: 0, z: 95.2, yaw: 0 }, { x: 2, y: 0, z: 96, yaw: 0 }, { x: -2.6, y: 0, z: 95.6, yaw: 0 }], run: boarding,
};
