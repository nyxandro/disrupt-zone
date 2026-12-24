/** Внутри вагонов и по соседнему составу: ресторан, QA, расцепка, дрон-такси, стрелка, VIP. */
import type { V3 } from '../../../../shared/protocol';
import { PX } from '../../../../shared/story/levels/train/layout';
import type { Flow, Section, Stage, Zone } from '../../api';
import { ferry, slice } from './roofs';

const right = (z0: number, z1: number, y1 = 4): Zone => ({ box: [PX - 3.2, -0.5, z0, PX + 3.2, y1, z1] });

// ───────────────────────── 3. Вагон-ресторан и QA ─────────────────────────
const HALL: readonly V3[] = [[0.2, 0, -2.6], [1.4, 0, -3.6], [0.6, 0, -0.6]];
const QA_IN: readonly V3[] = [[0.2, 0, -11.6], [-1.6, 0, -11.4]];
const QA_OUT: readonly V3[] = [[0, 0, -20], [-0.9, 0, -18.8], [0.8, 0, -16.6]];
const CEIL: readonly V3[] = [[-0.8, 0, -17], [0.7, 0, -18.6], [0, 0, -19.8], [1.2, 0, -15]];
const YARD: readonly V3[] = [[-1.6, 0, -29.6], [0.4, 0, -31.8], [1.8, 0, -30.6]];

function* inside(s: Stage): Flow {
  s.mood('fight');
  s.say('director', 'Вагон-ресторан закрыт на спецобслуживание. Специально вас и обслужим.');
  s.goal('Пробейтесь через ресторан', { icon: 'kill' });
  yield* s.reach(slice(-4.6, 11.6, -0.5, 3), 'any');
  const lunch = s.wave([{ kind: 'intern', at: HALL, n: 4 }, { kind: 'hr', at: [[0.2, 0, 1.6], [0.6, 0, -0.6]], n: 1 }, { kind: 'chief', at: [HALL[1]], n: 1 }], { max: 4 + s.size });
  yield* lunch.cleared();
  s.cue('chase', { n: 2 });
  s.say('clip', 'Не смотрите в левое окно. Там только что проехали большие часы. С зубами.');
  yield* s.wait(1.5);
  const check = s.wave([{ kind: 'train:conductor', at: [[0.3, 0, -3.4], [1.2, 0, -2.4]], n: 1 }, { kind: 'intern', at: HALL, n: 2 }, { kind: 'spammer', at: [HALL[1]], n: 1 }]);
  s.goal('Объясните контролёру, где ваш билет', { hint: 'Издали бьёт веером: стойте между билетами. Вблизи — полосой', icon: 'kill' });
  yield* check.cleared();

  s.mood('explore'); s.set('qaIn', true);
  s.goal('В вагон QA', { at: [0, 0, -7] });
  yield* s.reach(slice(-12.9, -5.9, -0.5, 3), 'any');
  s.say('clip', 'Вагон тестировщиков. Здесь всё сломано, зато на всё заведён тикет. Дверь открыта, пока кто-то держит рычаг.');
  s.goal('Один держит рычаг, остальные проходят', { hint: 'За дверью второй такой же: подержите для последнего. Одному рычаг даёт 6 секунд', at: [-2.05, 1.2, -9.2], icon: 'use' });
  const mites = s.wave([{ kind: 'bug', at: QA_IN, n: 4 }], { every: 1 });
  s.arm('qaLever', true); s.arm('qaBack', true);
  const door = s.go((function* (): Flow { for (;;) { s.set('qaMid', s.used('qaLever') || s.used('qaBack')); yield; } })());
  yield* s.reach(slice(-20.9, -13.3, -0.5, 3));
  door(); s.set('qaMid', true); s.arm('qaLever', false); s.arm('qaBack', false);

  s.mood('fight');
  s.say('director', 'Дефектов не обнаружено. Дефекты — это вы. Воспроизвожу.');
  s.goal('Закройте баги', { icon: 'kill' });
  const swarm = s.wave([{ kind: 'bug', at: CEIL, n: 7, how: 'drop' }, { kind: 'virus', at: QA_OUT, n: 1 }, { kind: 'chatbot', at: [QA_OUT[0]], n: 1 }], { max: 4 + s.size * 2, every: 1.5 });
  yield* s.all(swarm.cleared(), mites.cleared());
  s.set('qaOut', true);
  s.goal('Наружу, во двор', { at: [0, 0, -23.6] });
  yield* s.reach(slice(-33, -21.6, -0.5, 3), 'any');

  s.cue('chase', { n: 3 });
  s.say('deadline', 'Тик-так! Я вас вижу! Я вас вообще ВСЕХ вижу!');
  s.goal('Отцепите хвост, пока он не догнал', { hint: 'Рычаг расцепки держать на E, остальные прикрывают', at: [1.9, 1.2, -23.6], icon: 'use' });
  const chase = s.wave([{ kind: 'intern', at: [QA_OUT[1], QA_OUT[2]], n: 3 }, { kind: 'drone', at: [[-6, 5, -26], [6.5, 5.5, -30]], n: 2 }, { kind: 'train:freeze', at: YARD, n: 1 }, { kind: 'virus', at: [QA_OUT[2]], n: 1 }], { max: 5 + s.size, every: 1.6 });
  yield* s.use('unhook');
  yield* chase.cleared();
  yield* s.reach(slice(-33, -22.8, -0.5, 3));
  s.set('tailShut', false);
  s.cue('unhook');
  yield* s.cinema({ from: [-1.4, 5.2, -31.6], to: [0.4, 8.6, -34.6], look: [-4.6, 3.4, 4], seconds: 5.4, title: 'ХВОСТ ОТЦЕПЛЕН', sub: 'Минус шесть вагонов техдолга' });
  s.say('clip', 'Он сожрал хвост и не подавился. Похоже, вам нужен другой поезд. Помочь угнать?');
}

// ───────────────────────── 4. Соседний состав ─────────────────────────
const SERVERS: readonly V3[] = [[PX - 1.8, 0, -47.6], [PX + 2, 0, -46.4], [PX - 0.6, 0, -41.8], [PX + 2.2, 0, -43.4]];
const FORK_A: readonly V3[] = [[PX - 0.8, 0, -52.2], [PX + 0.8, 0, -52.4]], FORK_B: readonly V3[] = [[PX, 0, -64], [PX - 1.6, 0, -64.4], [PX + 1.6, 0, -64.4]];
const SUITE: readonly V3[] = [[PX, 0, -79.4], [PX - 1, 0, -80.6]], SOFA: readonly V3[] = [[PX - 0.4, 0, -76], [PX + 0.6, 0, -75]];

function* neighbours(s: Stage): Flow {
  s.mood('explore'); s.set('skyA', true);
  s.goal('Все на дрон-такси', { hint: 'Полетим на соседний состав', at: [3.4, 0.2, -28] });
  yield* s.reach({ box: [2.6, -0.3, -29.6, 5.8, 2.4, -26.4] });
  s.say('clip', 'Такси «Вжух». Поездка бесплатная: вы за неё уже заплатили данными.');
  s.mood('fight');
  const cargo = s.go(ferry(s, 'taxi', 3, { box: [2.6, -0.3, -29.6, 5.8, 2.4, -26.4] }, right(-49, -35)));
  yield* s.wait(2);
  const fly = s.wave([{ kind: 'drone', at: [[4, 8, -50], [14, 7, -36], [12, 7, -52]], n: 2 }], { every: 1 });
  while (!s.inside(right(-49, -35)).length) yield;
  s.goal('Захватите прицеп с серверами', { icon: 'kill' });
  const racks = s.wave([{ kind: 'train:freeze', at: [SERVERS[0], SERVERS[3]], n: 1 }, { kind: 'intern', at: SERVERS, n: 3 }, { kind: 'spammer', at: [SERVERS[1]], n: 1 }], { max: 3 + s.size * 2 });
  const guns = s.wave([{ kind: 'turret', at: [[PX + 2.3, 0, -47.6], [PX - 2.2, 0, -47.8]], n: s.size > 2 ? 2 : 1 }], { exact: true });
  // Кого сдуло с такси, того подтянет: сама площадка назад не полетит.
  yield* s.reach(right(-49, -35));
  cargo();
  s.drop('ammo', [PX + 2, 0.3, -36.4]);
  yield* s.all(racks.cleared(), fly.cleared(), guns.cleared());
  s.drop('shawarma', [PX + 2.1, 0.3, -46.2]); s.drop('coffee', [PX - 1.9, 0.3, -47.6]);

  s.goal('Прыгайте на платформу со стрелкой', { at: [PX, 0, -52.6] });
  yield* s.reach(right(-65, -51.2), 'any');
  s.say('director', 'Развилка через километр. Соседний состав уйдёт в «Инициативы на следующий год». Прощайте.');
  s.goal('Держите стрелку, чтобы составы не разошлись', { hint: 'Отпустил — откатывается. Держат двое, третий прикрывает', at: [PX, 1.2, -58], icon: 'defend' });
  const one = s.wave([{ kind: 'intern', at: FORK_B, n: 3 }, { kind: 'train:conductor', at: [FORK_B[0]], n: 1 }, { kind: 'drone', at: [[PX - 7, 6, -58], [PX + 5, 6, -62]], n: 1 }], { max: 3 + s.size * 2, every: 2.2 });
  const later = function* (): Flow { yield* s.wait(11); const w = s.wave([{ kind: 'virus', at: FORK_A, n: 1 }, { kind: 'train:freeze', at: [FORK_B[1], FORK_B[2]], n: 1 }, { kind: 'bug', at: FORK_A, n: 3 }], { max: 3 + s.size * 2, every: 2 }); yield* w.cleared(); };
  yield* s.all(s.use('fork'), later());
  yield* one.cleared();
  s.cue('forked');
  s.announce('Стрелка переведена', 'Составы идут рядом', 'win');

  s.mood('explore'); s.set('vip', true);
  s.say('clip', 'Дальше вагон начальства. Ковры, шампанское и ни одного работающего человека.');
  s.goal('В VIP-вагон', { at: [PX, 0, -70.5] });
  yield* s.reach(right(-83, -69.3), 'any');
  s.mood('fight');
  s.goal('Сократите топ-менеджера', { hint: 'Насмешка (T) выводит его из себя, взрывы и рельса — из бюджета', icon: 'kill' });
  // Одиночке — начальник похлипче и без эйчарки: свиту он и сам назовёт.
  const boss = s.spawn('top', SUITE[0], { how: 'door', hp: s.size > 1 ? 560 : 400 });
  const suite = s.wave([{ kind: 'intern', at: SUITE, n: 1 }, ...(s.size > 1 ? [{ kind: 'hr', at: SOFA, n: 1 }] : [])]);
  yield* s.all(s.until(() => !boss.alive), suite.cleared());
  s.mood('explore'); s.set('vipOut', true); s.set('skyB', true); s.set('eject', true);
  s.say('clip', 'Золотой парашют настоящий: пружина под полом. Бросает точно к локомотиву.');
  s.goal('Уйдите с золотым парашютом', { hint: 'Встаньте на катапульту', at: [PX, 0, -84.5] });
  yield* s.reach({ box: [-4.6, -0.5, -101.2, 4.6, 6, -63] });
}

export const WAGONS: readonly Section[] = [
  { title: 'Вагон-ресторан', spawn: [{ x: 0, y: 0, z: 14.8, yaw: 0 }, { x: 1.9, y: 0, z: 15.4, yaw: 0 }, { x: -1.9, y: 0, z: 15.4, yaw: 0 }], on: { diner: true, relief: true }, run: inside },
  { title: 'Соседний путь', spawn: [{ x: 0, y: 0, z: -25.4, yaw: 0 }, { x: 1.5, y: 0, z: -24.6, yaw: 0 }, { x: -1.5, y: 0, z: -24.6, yaw: 0 }], on: { qaIn: true, qaMid: true, qaOut: true, tailShut: false }, run: neighbours },
];
