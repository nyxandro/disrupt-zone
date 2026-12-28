/** Конвейер резюме и атриум: ленты со штампами, личное дело на плече, пневмопочта и подъём на лифте-папке. */
import type { V3 } from '../../../../shared/protocol';
import { STAMPS } from '../../../../shared/story/levels/hr/plan';
import { SPAWNS } from '../../../../shared/story/levels/hr/points';
import type { Flow, Section, Stage } from '../../api';

export const conveyor: Section = {
  title: 'Конвейер резюме', spawn: SPAWNS[2], on: { a_turn: true, a_exit: true, b_wicket: true, b_door: true },
  *run(s: Stage): Flow {
    s.mood('explore');
    s.say('director', 'Все резюме рассматриваются в течение одной секунды. Прессом.');
    yield* s.cinema({ from: [-26, 5.4, -20], to: [-12, 6.4, -19], look: [12, 0, -25], seconds: 4.6, title: 'КОНВЕЙЕР РЕЗЮМЕ', sub: 'Личное дело — на том берегу, сканер — на этом' });
    s.goal('Забери своё личное дело с того берега', { hint: 'Лента везёт сама. Пол под штампом краснеет — жди, хлопнул — беги', at: [14.6, 1.6, -24], icon: 'item' });
    s.say('clip', 'Ближняя лента везёт туда, средняя — обратно. Свалишься в шредер — достану, но по частям.');
    yield* s.reach({ box: [5, 0, -38, 18, 5, -10] }, 'any');
    s.mood('fight');
    const guards = s.wave([
      { kind: 'chief', at: [15.6, 0, -20], n: 1, how: 'door' },
      { kind: 'intern', at: [[15.6, 0, -34], [15.6, 0, -14.4], [10, 0, -26]], n: 3 },
      { kind: 'hr:stamper', at: [[7.6, 0, -16], [7.6, 0, -31]], n: 1 },
    ], { max: 7 });
    s.say('clip', 'Начальник! Прячется за спинами и орёт, от крика остальные звереют. Его — первым.');
    s.goal('Заткни начальника', { icon: 'kill', foe: 'chief' });
    yield* guards.cleared();
    s.mood('explore');
    s.goal('Возьми личное дело', { hint: 'E — взять, ещё раз E — бросить. С папкой в руках не побегаешь', at: [14.6, 1.6, -24], icon: 'item' });
    yield* s.use('c_file');
    s.say('hr', 'Положи на место! Там написано, что ты «командный игрок». Это компромат!');
    s.mood('fight'); s.goal('Донеси дело до сканера', { hint: s.size > 1 ? 'Средняя лента везёт обратно. Один несёт, другой держит стоп-штамп' : 'Средняя лента везёт обратно. Просто подойди к сканеру с папкой', at: [-20.4, 1, -11.6], icon: 'item' });
    if (s.size > 1) {
      // Рычаг останавливает штампы, пока его держат: один держит, другой несёт.
      s.say('clip', 'С папкой не попрыгаешь. Пусть кто-нибудь подержит стоп-штамп у края: пока держит, прессы висят.');
      s.arm('c_stop', true);
      s.go((function* () { let held = false; for (;;) { const now = s.used('c_stop'); if (now !== held) { held = now; for (const h of STAMPS) s.set(h.id, !now); } yield; } })());
    }
    const back = s.wave([
      { kind: 'hr:stamper', at: [[-24, 0, -22], [-21, 0, -30], [-25.4, 0, -14]], n: 2, how: 'drop' },
      { kind: 'intern', at: [[-27, 0, -34], [-26, 0, -30]], n: 2 },
      { kind: 'spammer', at: [-26, 0, -16], n: 1 },
    ], { max: 6, every: 2 });
    yield* s.use('c_scan');
    s.cue('scan');
    s.say('hr', 'Ваше дело рассмотрено! Результат вас приятно убьёт.');
    s.goal('Зачисти берег', { icon: 'kill' });
    yield* s.until(() => back.left <= 0, 45);
    back.stop();
    s.arm('c_stop', false); for (const h of STAMPS) s.set(h.id, true);
    s.mood('explore'); s.set('c_exit', true);
    s.goal('Выходи в атриум', { at: [-24.3, 1, -9.4] });
    yield* s.reach({ box: [-28, 0, -14, -21, 4, -4.6] });
  },
};

export const atrium: Section = {
  title: 'Атриум', spawn: SPAWNS[3], on: { a_turn: true, a_exit: true, b_wicket: true, b_door: true, c_exit: true }, movers: { d_lift: 0 },
  *run(s: Stage): Flow {
    s.mood('explore');
    yield* s.cinema({ from: [-24, 3, -6], to: [-20, 9, 2], look: [9, 20, 14], seconds: 5, title: 'АТРИУМ', sub: 'Пятнадцать метров карьерного роста' });
    s.say('hr', 'Ой, вы всё ещё здесь? Поднимайтесь ко мне. Шучу. Охрана!');
    s.mood('fight'); s.goal('Разберись с турникетами-турелями', { hint: 'Капча (Q) переманит турель, кулер (5) её закоротит', icon: 'kill', foe: 'turret' });
    const ground = s.wave([
      { kind: 'turret', at: [[-15, 0, 1.6], [-20, 0, 15.4]], n: 1.3, how: 'drop' },
      { kind: 'intern', at: [[-4, 0, 22], [6, 0, 9], [-27, 0, 27]], n: 3 },
    ]);
    yield* ground.cleared();
    s.mood('explore'); s.set('d_tube1', true); s.cue('tube', { p: [-1, 0, 25] });
    s.say('clip', 'Лифт без давления. Давление — на балконах, туда ходит пневмопочта. Раньше возила резюме, теперь соискателей. Встань в кольцо!');
    s.goal('Пневмопочтой — на первый балкон', { hint: 'Встань в светящееся кольцо — дальше само', at: [-1, 1, 25] });
    yield* s.reach({ box: [-30, 4.8, -10, -25.6, 8, 32] }, 'any');
    s.mood('fight'); s.goal('Очисти балкон', { hint: 'Узко: щиты можно столкнуть взрывом вниз', icon: 'kill' });
    const low = s.wave([
      { kind: 'hr', at: [[-28, 5, -4.6], [-28, 5, 28.6]], n: 1.4 }, { kind: 'intern', at: [[-28, 5, 26], [-20, 5, 30], [-20, 5, -8]], n: 2 },
    ]);
    yield* low.cleared();
    s.set('d_tube2', true); s.cue('tube', { p: [-28, 5, 4] });
    yield* pressure(s);
    yield* ride(s);
    // Кто свалился с лифта, догоняет трубой с верхнего балкона.
    s.mood('explore'); s.set('e_door', true); s.set('d_tube4', true);
    s.goal('Кабинет Генеральной', { hint: 'Кто свалился: трубы довезут до самого верха', at: [13.6, 16, 11] });
    s.say('clip', 'Берите патроны. И не улыбайтесь ей в ответ: она это воспринимает как согласие.');
    yield* s.reach({ box: [12.4, 14.8, 7, 20.6, 19, 15] });
  },
};

/** Два рычага на разных балконах держат одновременно. */
function* pressure(s: Stage): Flow {
  s.say('clip', s.size > 1 ? 'Два рычага давления: один тут, второй на балконе напротив, этажом выше. Держать надо ОБА сразу. Разделяйтесь!' : 'Два рычага давления: один тут, второй на балконе напротив. Этот помнит вас шесть секунд, труба — рядом. Бегом!');
  s.goal(s.size > 1 ? 'Держите оба рычага одновременно' : 'Дёрни оба рычага подряд', { hint: s.size > 1 ? 'Один держит E здесь, другой летит второй трубой на балкон напротив' : 'Дёрни этот, прыгай во вторую трубу и сразу дёргай тот', at: [[-29.2, 6, 8.4], [11.2, 11, 17.8]], icon: 'use' });
  s.arm('d_left', true); s.arm('d_right', true);
  s.go((function* () {
    // Люки открываются, пока соискатель ещё летит по трубе: иначе он дёрнет рычаг и уедет раньше, чем из них вылезут.
    yield* s.until(() => s.used('d_left') || s.inside({ box: [7.6, 9.8, -10, 12, 13, 32] }).length > 0);
    s.mood('fight'); s.wave([{ kind: 'spammer', at: [[10, 10, 28], [10, 10, -6]], n: 1.2 }, { kind: 'intern', at: [[10, 10, 26], [10, 10, 0]], n: 2 }]);
  })());
  for (let both = 0; both < 45;) { both = s.used('d_left') && s.used('d_right') ? both + 1 : 0; yield; }
  s.arm('d_left', false); s.arm('d_right', false);
  s.cue('pressure');
  s.say('director', 'Зафиксировано давление. Обычно его создаю я.');
}

/** На папке шесть на шесть метров: дальше от всех сразу не упасть. Поэтому десант небольшой, остальные стреляют с балконов. */
const DECK = 2.5;
/** Подъём: лифт встаёт на каждом этаже, пока не отобьёшься. */
function* ride(s: Stage): Flow {
  s.goal('Все на папку-лифт', { hint: 'Лифт внизу, посреди зала. С верхнего балкона туда ведёт третья труба', at: [-9, 1, 11] });
  yield* s.reach({ box: [-12, -0.6, 8, -6, 3, 14] });
  s.mood('fight'); s.goal('Держись на лифте', { hint: 'Прячься за бортами. Свалился — догоняй по трубам', icon: 'defend' });
  s.say('hr', 'Рост по карьерной лестнице? У нас это платная опция!');
  const deck = (y: number): V3[] => [[-10.8, y, 9.6], [-7.2, y, 12.4], [-10.8, y, 12.4], [-7.2, y, 9.6], [-9, y, 9.4], [-9, y, 12.6], [-11, y, 11], [-7, y, 11]];
  yield* s.move('d_lift', 1);
  // Одиночке укрыться не за кем: стрелки с балконов достаются только отряду.
  const shooters = s.size > 1;
  const one = s.wave([{ kind: 'intern', at: deck(5), n: 1.4, how: 'drop', near: DECK }, ...(shooters ? [{ kind: 'spammer', at: [[-9, 5, -8], [-9, 5, 30]] as V3[], n: 1.2 }] : [])], { every: 1.8 });
  yield* s.until(() => one.left <= 0, 26); one.stop(); s.drop('doshik', [-9, 6.2, 11]); s.drop('ammo', [-7.6, 6.2, 12.2]);
  s.say('clip', 'Едем дальше! Бухгалтерия, говорят, на следующем этаже.');
  yield* s.move('d_lift', 2);
  const two = s.wave([{ kind: 'hr:stamper', at: deck(10), n: 1.4, how: 'drop', near: DECK }, ...(shooters ? [{ kind: 'hr', at: [[-28, 10, 11], [10, 10, 10]] as V3[], n: 1.2 }] : []), { kind: 'intern', at: deck(10), n: 1, how: 'drop', near: DECK }], { every: 1.8 });
  yield* s.until(() => two.left <= 0, 28); two.stop();
  yield* s.move('d_lift', 3);
  s.say('director', 'Рекомендую сдаться. Штрафа за это почти нет.');
}
