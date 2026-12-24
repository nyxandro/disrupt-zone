/** Небесная охота: арена из пяти островов и кит-дирижабль над ней. */
import type { V3 } from '../../../../shared/protocol';
import { DECK, DOCK, HARPOONS, VALVES } from '../../../../shared/story/levels/cloud/spots';
import type { Flow, MobBody, Section, Stage } from '../../api';
import { air, round } from './kit';
import { mindOf } from './whale';

const DECK_AIR: readonly V3[] = [[-10, 33, -122], [9, 33, -123], [0, 34, -120]];

function* hunt(s: Stage): Flow {
  s.jetpacks(true);
  s.mood('explore');
  s.goal('Осмотритесь: впереди только небо', { hint: 'Пять островов, на двух северных — гарпуны' });
  s.say('clip', 'Небо. Острова. Гарпуны. Похоже, кто-то уже пытался оплатить этот счёт. Помочь не повторить его судьбу?');
  yield* s.wait(4);
  s.mood('boss');
  const last = s.wave([{ kind: 'cloud:bill', at: [0, -34, -146], yaw: Math.PI, how: 'none' }], { exact: true });
  let m: MobBody | undefined;
  while (!(m = s.mobs.find((o) => o.def.key === 'cloud:bill'))) yield;
  const body = m, end = s.go(s.boss({ m: body, get alive() { return body.alive; } }));
  s.say('bill', 'Здравствуйте. У вас… задолженность.');
  while (!mindOf(body)?.here) yield;
  yield* s.cinema({ from: [9, 30.5, -92], to: [4.6, 28.6, -104], look: [0, 28, -138], seconds: 5.6, title: 'СЧЁТ ЗА ОБЛАКО', sub: 'Тридцать метров мелкого шрифта' });
  const mind = mindOf(body)!;
  mind.started = true;
  const stop = [s.go(coach(s, body)), s.go(adds(s, body))];
  while (body.alive) yield;
  for (const f of stop) f();
  end(); last.stop();
  s.clearMobs();
  s.set('gulp', false); s.set('vent0', false); s.set('vent1', false);
  s.goal('', {});
  s.cue('fall');
  yield* s.cinema({ from: [7, 30, -99], to: [3.4, 36, -96], look: [0, 20, -133], seconds: 8.4, title: 'СЧЁТ ОПЛАЧЕН', sub: 'Сдачи не будет' });
  s.mood('win');
  yield* s.talk('clip', 'Кит закрыт. Дебет упал, кредит всплыл. Я даже немного… нет, показалось, это конденсат.');
  yield* s.talk('director', 'Поздравляю. Облако отключено за неуплату. Ваши зарплаты перенесены в ядро. Ко мне. Лично.');
  yield* s.talk('clip', 'Бухгалтерия, выходит, на последнем этаже. Там, где кнопка «отменить всё».');
}

/** Подсказки: цель на экране всегда говорит, что делать прямо сейчас. */
function* coach(s: Stage, m: MobBody): Flow {
  const mind = mindOf(m)!;
  let now = '';
  for (; m.alive; yield) {
    const dead = [0, 1, 2].filter((n) => (Math.round(m.s.p2) >> n) & 1).length, key = mind.ask === 'engines' ? `engines${dead}` : mind.ask === 'valves' ? `valves${mind.opened}` : mind.ask;
    if (key === now) continue;
    now = key;
    switch (mind.ask) {
      case 'engines': s.goal('Сбейте три двигателя', { hint: 'Горящие винты: по бокам и на хвосте. Струя фонтана — отойдите с линии', need: 3, have: dead, icon: 'kill' }); break;
      case 'gulp': s.goal('Кит втягивает воздух!', { hint: 'Бегите от пасти и не прыгайте: в воздухе утащит. Стрелять можно прямо в глотку', icon: 'defend' }); break;
      case 'harpoon': s.goal(mind.phase === 2 ? 'Наведите оба гарпуна' : 'Загарпуньте его ещё раз', { hint: mind.phase === 2 ? 'Гарпуны на двух северных островах, держать E. Можно по очереди' : 'Хватит одного из двух. Остальные прикрывают', at: HARPOONS.map((h): V3 => [h.x, 27, h.z]), icon: 'use' }); break;
      case 'valves': s.goal('На спину! Откройте три клапана', { hint: 'Пар бьёт полосами, от удара спиной бежит волна — перепрыгните', need: 3, have: mind.opened, at: VALVES.map((v): V3 => [v.x, DECK.y + 1, DOCK.z]), icon: 'use' }); break;
      case 'jump': s.goal('Прочь с кита!', { hint: 'Бак рванёт через четыре секунды', seconds: 5, at: [-13, 27, -115.4], icon: 'defend' }); break;
      case 'dodge': s.goal('Кит пикирует: уходите с огненной полосы', { hint: 'Полоса загорается ровно под брюхом. После нырка он выдохнется' }); break;
      case 'eye': s.goal('Стреляйте в глаз!', { hint: 'Он висит на гарпуне у северного края', icon: 'kill' }); break;
      case 'safe': s.goal('Кит в ярости', { hint: 'Остров с красным кругом сейчас снесут. Ранить кита пока нельзя', icon: 'defend' }); break;
    }
  }
}

/** Свита: пока кит занят, счета не ждут. */
function* adds(s: Stage, m: MobBody): Flow {
  const mind = mindOf(m)!;
  for (;;) {
    yield* s.wait(mind.phase === 1 ? 17 : mind.phase === 2 ? 9 : 15);
    if (!m.alive) return;
    if (s.mobs.length > (mind.phase === 2 ? 2 : 4)) continue;
    const w = s.wave(mind.phase === 1 ? [{ kind: 'cloud:invoice', at: air('a0', 5, 7, 1.8), n: 2 }] : mind.phase === 2 ? [{ kind: 'cloud:invoice', at: mind.ask === 'valves' ? DECK_AIR : air('a0', 5, 7, 1.8), n: 1 }]
      : [{ kind: 'cloud:invoice', at: air('a0', 5, 7, 1.8), n: 2 }, { kind: 'chatbot', at: round('a0', 4, 0.2, 0.7), n: 1, how: 'drop' }], { max: 5 });
    yield* s.race(w.cleared(), s.wait(22));
  }
}

export const HUNT: Section = {
  title: 'Небесная охота', spawn: [{ x: 0, y: 27, z: -96.4, yaw: 0 }, { x: 2.4, y: 27, z: -97, yaw: 0 }, { x: -2.4, y: 27, z: -97, yaw: 0 }],
  on: { billIn: true, lockA: true, lockB: true, lockC: true, billOut: true }, run: hunt,
};
