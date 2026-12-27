/** Вестибюль и бесконечная приёмная: учимся двигаться, стрелять, обходить щиты и держать дверь товарищу. */
import type { V3 } from '../../../../shared/protocol';
import { SPAWNS } from '../../../../shared/story/levels/hr/points';
import type { Flow, Section, Stage, Zone } from '../../api';

const DOORS: V3[] = [[-64.4, 0, 18.8], [-64.4, 0, 22.6], [-64.4, 0, 26.4]];

/** Коридор за дверью, которую держат рычагом. */
const BEHIND: Zone = { box: [-45.6, 0, -38, -30, 4, -27] };

export const lobby: Section = {
  title: 'Вестибюль', spawn: SPAWNS[0],
  *run(s: Stage): Flow {
    s.mood('explore');
    s.goal('Дойди до ресепшена', { hint: 'WASD — идти, мышь — смотреть, Shift — бежать, пробел — прыгать', at: [-49, 1, 26.6] });
    s.say('director', 'Внимание, сотрудники. С наступающим. Вы уволены. Все. Приятного вечера.');
    s.go((function* () {
      yield* s.wait(7); s.say('clip', 'Похоже, вы пытаетесь забрать зарплату. Помочь? Я Скрепыч. Меня уволили ещё в две тысячи седьмом.');
    })());
    yield* s.reach({ at: [-49, 0, 27.5], r: 4.5 }, 'any');
    s.goal('Позвони в звонок', { hint: 'Подойди к красной кнопке и нажми E', at: [-49, 1, 26.6], icon: 'use' });
    yield* s.use('a_bell');
    s.cue('bell');
    s.say('hr', 'Здравствуйте! Ваше увольнение очень важно для нас. Стажёры! Проводите гостей… в окно.');
    s.mood('fight');
    s.goal('Отбейся от стажёров', { hint: 'Левая кнопка мыши — огонь, 1–7 — оружие, R — перезарядка', icon: 'kill' });
    const first = s.wave([{ kind: 'intern', at: DOORS, n: 4, how: 'door', yaw: -Math.PI / 2 }], { every: 1.8 });
    yield* first.cleared();
    s.mood('explore');
    s.say('clip', 'Турникеты под лазером: вход по улыбке, а у вас её нет. Кнопка — на втором этаже, у охраны. Лестница справа, у окна.');
    s.goal('Поднимись к охране и выключи лазер', { hint: 'Лестница справа от входа. Кнопка — E', at: [-38.6, 6, 17.2], icon: 'use' });
    s.go((function* () {
      yield* s.reach({ box: [-40, 1.5, 15, -32, 9, 34.6] }, 'any');
      s.wave([{ kind: 'intern', at: [[-35, 5, 24], [-37.6, 5, 20]], n: 2 }]);
      s.say('clip', 'Видите люк «НАЙМ»? Корпорация набирает персонал прямо из пола. Не стойте на крышке: подбросит вместе с вакансией.');
    })());
    yield* s.use('a_open');
    s.set('a_turn', true); s.cue('gate');
    s.say('director', 'Турникеты отключены. Отдел кадров, встречайте: к вам идут живые люди. Временно живые.');
    s.mood('fight');
    s.goal('Пройди турникеты', { at: [-49, 1, 11], icon: 'kill' });
    yield* s.reach({ box: [-58, 0, 7, -40, 4, 21] }, 'any');
    s.goal('Расчисти проход', { hint: 'Круг на полу — сейчас туда прилетит. Выбегай', icon: 'kill' });
    const second = s.wave([
      { kind: 'intern', at: [[-55, 0, 9.4], [-43, 0, 9.4], [-60, 0, 12], [-38, 0, 10.6]], n: 4, how: 'drop' },
      { kind: 'hr:stamper', at: [-49, 0, 9.6], n: 1 },
    ]);
    yield* second.cleared();
    s.mood('explore'); s.set('a_exit', true);
    s.goal('Войди в приёмную', { at: [-49, 1, 6] });
    yield* s.reach({ box: [-52, 0, 1, -46, 4, 8.6] });
  },
};

export const waiting: Section = {
  title: 'Бесконечная приёмная', spawn: SPAWNS[1], on: { a_turn: true, a_exit: true },
  *run(s: Stage): Flow {
    s.mood('explore'); s.cue('board', { n: 17 });
    s.say('hr', 'Возьмите талончик! Ваш номер — девять миллионов девятьсот девяносто девять тысяч девятьсот девяносто девять. Сейчас принимаем семнадцатого.');
    s.goal('Пройди очередь', { hint: 'Ленты не перепрыгнуть, но пули сквозь них летают', at: [-49, 1, -12.6] });
    yield* s.reach({ box: [-58, 0, -11, -38, 4, 0.6] }, 'any');
    s.mood('fight');
    const shields = s.wave([
      { kind: 'hr', at: [[-44, 0, -5.6], [-52, 0, -9.2]], n: 1.5 },
      { kind: 'intern', at: [[-49, 0, -12.6], [-40, 0, -9]], n: 2 },
    ], { max: 6 });
    s.say('clip', 'Эйчарки! Их щит обычные пули не берут. Зайди сбоку, пальни через ленту соседнего ряда или бахни диффузором.');
    s.goal('Сломай строй эйчарок', { hint: 'Стреляй сбоку. Щит ломают диффузор (4) и клавиатура с размаху (6, правая кнопка)', icon: 'kill' });
    yield* shields.cleared();
    s.goal('Подойди к окну №1', { at: [-49, 1, -14] });
    yield* s.reach({ at: [-49, 0, -13.4], r: 3.4 }, 'any');
    yield* queue(s);
    s.set('b_wicket', true); s.mood('explore');
    s.say('hr', 'Поздравляю, подошла ваша очередь! К сожалению, у нас обед. С две тысячи девятнадцатого.');
    s.goal('Проберись в архив служебным ходом', { at: [-35.5, 1, -16] });
    yield* s.reach({ box: [-46, 0, -27, -30, 4, -17] }, 'any');
    yield* wedge(s);
    s.goal('Выходи к конвейеру', { at: [-31, 1, -33.1] });
    yield* s.reach({ box: [-37, 0, -35.4, -26, 4, -30.8] });
  },
};

/** Держать кнопку «Следующий!», пока табло не домотает до девяти миллионов, а очередь возмущается. */
function* queue(s: Stage): Flow {
  s.say('clip', 'Семнадцатый?! Так, держите кнопку «СЛЕДУЮЩИЙ!», пока не домотает до вас. А очередь… очередь будет против.');
  s.goal('Держи «СЛЕДУЮЩИЙ!» и отбивайся', { hint: s.size > 1 ? 'Держи E у терминала. Вдвоём листается быстрее, остальные прикрывают' : 'Держи E у терминала. Отойдёшь — счётчик потихоньку покатится назад', at: [-49, 1, -14.2], icon: 'defend' });
  s.mood('fight');
  const angry = s.wave([
    { kind: 'intern', at: [[-63, 0, 4.8], [-35, 0, 4.8], [-64, 0, -12.8], [-34, 0, -12.8]], n: 6 },
    { kind: 'spammer', at: [[-61, 0, -13], [-37, 0, -12.6]], n: 1 },
  ], { max: 3 + s.size, every: 2.4 });
  const state = () => s.used('b_next');
  s.go((function* () {
    yield* s.wait(6); s.cue('peek', { n: 1 }); yield* s.wait(1.2); s.say('hr', 'Кто это там без очереди листает? Я всё ви-и-ижу.');
    yield* s.wait(5.5); s.cue('peek', { n: 0 });
  })());
  s.cue('count', { n: 1 });
  yield* s.use('b_next');
  s.cue('board', { n: 9999999 });
  if (!state()) return;
  yield* s.until(() => angry.left <= 0, 40);
  angry.stop();
}

/** Рычаг держит дверь, пока его жмут; с другой стороны её подпирают стулом. */
function* wedge(s: Stage): Flow {
  s.say('clip', s.size > 1 ? 'Дверь открыта, только пока кто-то держит рычаг в глубине архива. Один держит, другой бежит внутрь и подпирает её стулом.' : 'Рычаг в глубине архива открывает дверь на шесть секунд. Дёрнул — и бегом внутрь, подпирать её стулом.');
  s.goal(s.size > 1 ? 'Один держит рычаг, другой подпирает дверь' : 'Дёрни рычаг и успей в дверь', { hint: s.size > 1 ? 'Рычаг: держи E. Отпустишь — дверь закроется' : 'Рычаг: E. Не успел — дёрни ещё раз', at: [[-60.2, 1, -36.4], [-41, 1, -36.8]], icon: 'use' });
  let wedged = false;
  s.go((function* () { while (!wedged) { s.set('b_door', s.used('b_lever')); yield; } })());
  s.arm('b_lever', true);
  const inside = s.wave([{ kind: 'intern', at: [[-56, 0, -26.4], [-63.6, 0, -26]], n: 2 }]);
  s.go((function* () {
    yield* s.until(() => s.used('b_lever'));
    s.mood('fight'); s.wave([{ kind: 'hr', at: [[-37, 0, -32], [-35, 0, -34.4]], n: 1.5, yaw: Math.PI / 2 }]);
  })());
  while (!s.used('b_lock')) {
    // Кто-то уже за дверью — рычаг больше не нужен, осталось дотянуться до стула.
    if (s.inside(BEHIND).length) { yield* s.use('b_lock'); break; }
    yield* s.use('b_lever');
    yield* s.race(s.use('b_lock'), s.until(() => !s.used('b_lever')));
  }
  wedged = true; s.set('b_door', true); s.arm('b_lever', false); s.arm('b_lock', false);
  s.say('clip', 'Стул — лучшее, что придумало человечество. После меня.');
  s.goal('Зачисти архив', { icon: 'kill' });
  yield* s.until(() => inside.left <= 0 && s.mobs.length === 0, 45);
  s.mood('explore');
}
