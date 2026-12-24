/** Крыши: хвост, рефрижератор под балками, платформа с логами, цистерны на ветру. */
import type { V3 } from '../../../../shared/protocol';
import { LAND, ROOF } from '../../../../shared/story/levels/train/layout';
import type { Flow, Section, Stage, Zone } from '../../api';

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Zone => ({ box: [x0, y0, z0, x1, y1, z1] });
/** Весь поезд по ширине, от ног до макушки. */
export const slice = (z0: number, z1: number, y0 = -0.5, y1 = 7): Zone => box(-3.2, y0, z0, 3.2, y1, z1);

/** Перевезти отряд площадкой. Спрыгнули в последний миг и остались все на том берегу — возвращается за ними. */
export function* ferry(s: Stage, id: string, to: number, dock: Zone, far: Zone): Flow {
  for (;;) {
    yield* s.reach(dock, 'any');
    yield* s.move(id, to);
    for (;;) {
      if (s.inside(far).length) return;
      const [x, y, z] = s.moverAt(id);
      if (!s.inside({ box: [x - 2, y - 0.4, z - 2, x + 2, y + 2.5, z + 2] }).length && s.squad.length) break;
      yield;
    }
    yield* s.move(id, 0);
  }
}

/** Лебёдка после починки ходит сама: встал — поехал, спрыгнул обратно к логам — вернётся за тобой. Иначе внизу можно застрять навсегда. */
const BELOW = box(-2.8, -0.5, 55.7, 2.8, 1.6, 73);
function* winch(s: Stage): Flow {
  const aboard = () => { const [x, y, z] = s.moverAt('winch'); return s.inside({ box: [x - 1.6, y - 0.3, z - 1.3, x + 1.6, y + 2, z + 1.3] }).length > 0; };
  for (let up = s.moverAt('winch')[1] > 1; ; yield) {
    if (up ? aboard() || !s.inside(BELOW).length : !aboard()) continue;
    yield* s.wait(0.7);
    if (up === aboard()) continue;
    up = !up;
    yield* s.move('winch', up ? 1 : 0);
  }
}

// ───────────────────────── 1. Зайцы ─────────────────────────
const TAIL: readonly V3[] = [[-1.4, 0, 101.4], [1.9, 0, 103], [-1.6, 0, 104]];
const LOGS: readonly V3[] = [[-1.8, 0, 60.8], [0.4, 0, 61.6], [-0.2, 0, 66.8], [-0.2, 0, 70.6]];
const LEDGE: readonly V3[] = [[-1.6, LAND, 76.2], [1.4, LAND, 76.2]];

function* stowaways(s: Stage): Flow {
  s.mood('explore'); s.set('tailShut', true);
  s.cue('chase', { n: 1 });
  yield* s.cinema({ from: [13, 5, 124], to: [9, 6.5, 97], look: [-1, 1.5, 78], seconds: 5.6, title: 'РЕЛИЗ-ТРЕЙН', sub: '31 декабря, 23:59. Релиз уже едет, тормоза в бэклоге' });
  s.say('clip', 'Похоже, вы едете зайцем в пятничном релизе. Помочь не упасть?');
  s.goal('Лезьте на контейнер и вперёд, к локомотиву', { hint: 'Упал с поезда — вернёт, но больно', at: [0, LAND, 95] });
  const first = s.wave([{ kind: 'intern', at: TAIL, n: 3 }], { every: 0.8 });
  yield* s.all(first.cleared(), s.reach(slice(93, 100, 2), 'any'));
  s.say('director', 'Внимание, пассажиры. Безбилетники подлежат депремированию. Премии у вас нет, поэтому просто подлежат.');
  s.goal('По крыше рефрижератора', { hint: 'Гудок и красные огни — летит балка. Присядьте: C', at: [0, LAND, 76.2] });
  yield* s.reach(slice(88, 91, 2), 'any');
  s.say('clip', 'Гудок! Балка на уровне зубов. Присядьте на C — или переждите на площадке в торце.');
  const roof = s.wave([{ kind: 'intern', at: [[0.4, ROOF, 79.4], [-0.6, ROOF, 81]], n: 1 }, { kind: 'train:freeze', at: LEDGE, n: 1 }], { exact: true, every: 1 });
  yield* s.reach(slice(58, 77.4, -0.5), 'any');
  yield* s.reach(slice(57, 73, -0.5, 3));
  s.mood('fight');
  s.say('clip', 'Это логи. Их пишут, возят, но никто никогда не читал. За ними удобно прятаться.');
  s.goal('Отбейтесь от стажёров', { icon: 'kill' });
  const crowd = s.wave([{ kind: 'intern', at: LOGS, n: 4 }, { kind: 'train:freeze', at: LEDGE, n: 1 }]);
  yield* s.all(crowd.cleared(), roof.cleared());
  s.goal('Поднимите площадку на цистерны', { hint: 'Лебёдку держать на E, вдвоём быстрее', at: [-2, 0.9, 59.6], icon: 'use' });
  s.say('clip', 'Дальше только вверх. Лебёдку крутит один, остальные делают вид, что ревьюят.');
  const more = s.wave([{ kind: 'intern', at: [LOGS[3], LOGS[2]], n: 2 }, { kind: 'train:freeze', at: LEDGE, n: 1 }, { kind: 'bug', at: LOGS, n: 3 }], { every: 1.8 });
  yield* s.use('winch');
  yield* more.cleared();
  s.mood('explore');
  s.goal('Все на площадку', { at: [0, 0.2, 56.9] });
  yield* s.reach(box(-1.5, -0.3, 55.7, 1.5, 2.2, 58.2));
  s.go(winch(s));
  yield* s.wait(2.4);
  s.goal('На цистерны', { at: [0, LAND, 54.6] });
  yield* s.reach(slice(43, 55.7, 2));
}

// ───────────────────────── 2. Цистерны ─────────────────────────
const SKY = (z: number): readonly V3[] => [[-6, 6.5, z], [6, 6.8, z - 3], [-5, 7, z - 8], [6, 7, z + 4]];
const STEP: readonly V3[] = [[-1.4, LAND, 19.8], [1.2, LAND, 21], [0.6, 0, 15.2], [-1.8, 0, 16.4]];

/** Ветер порывами: пока дует, в прыжке сносит вправо, как раз под знаки. */
function* gusts(s: Stage): Flow {
  for (;;) {
    yield* s.wait(3.2 + s.rnd() * 1.2);
    s.set('gust', true);
    yield* s.wait(2.6 + s.rnd());
    s.set('gust', false);
  }
}
function* tanks(s: Stage): Flow {
  s.mood('explore');
  const calm = s.go(gusts(s));
  s.go(winch(s));
  s.say('clip', 'Боковой ветер рынка! Держитесь левее: справа из-за поворота летят знаки.');
  s.goal('Стравите давление в обеих цистернах', { hint: 'Вентили — у горловин, крутить на E. Летит балка — присядьте на C, не отпуская', need: 2, have: 0, at: [[-0.6, ROOF + 0.9, 50.5], [-0.6, ROOF + 0.9, 35.3]], icon: 'use' });
  s.mood('fight');
  const air = s.wave([{ kind: 'drone', at: SKY(48), n: 3 }], { max: 3 + s.size, every: 2.4 });
  let turned = 0;
  const valve = function* (id: string): Flow { yield* s.use(id); s.progress(++turned); s.cue('hiss', { s: id }); };
  const second = function* (): Flow {
    yield* s.race(s.reach(slice(27.8, 41, 2), 'any'), s.wait(40));
    const w = s.wave([{ kind: 'train:freeze', at: [[1.2, LAND, 29.2], [-1.6, LAND, 39.6]], n: 1 }, { kind: 'drone', at: SKY(33), n: 2 }, { kind: 'intern', at: [[0, LAND, 28.6], [1.4, LAND, 29.6]], n: 2 }], { max: 4 + s.size, every: 1.8 });
    yield* w.cleared();
  };
  // Одиночка крутит по очереди: два приказа сразу гоняли бы бота между вентилями. Человек волен начать с любого.
  const both = function* (): Flow {
    if (s.size > 1) { yield* s.all(valve('ventA'), valve('ventB')); return; }
    s.arm('ventB', true);
    yield* valve('ventA');
    if (s.used('ventB')) { s.progress(++turned); s.cue('hiss', { s: 'ventB' }); } else yield* valve('ventB');
  };
  yield* s.all(both(), second());
  yield* air.cleared();
  calm(); s.set('gust', false);
  s.set('relief', true); s.cue('hiss', { s: 'relief' });
  s.say('clip', 'Между вагонами дыра в пять метров: несовместимые версии. Зато клапан плюётся вверх. Вставайте на него!');
  s.goal('Перелетите на струе клапана', { hint: 'Просто встаньте на решётку', at: [0, LAND, 28.9] });
  const guard = s.wave([{ kind: 'intern', at: STEP, n: 3 }, { kind: 'chatbot', at: [STEP[3], STEP[2]], n: 1 }], { every: 1 });
  yield* s.reach(slice(14, 22.6, -0.5));
  s.goal('Очистите тамбур', { icon: 'kill' });
  yield* guard.cleared();
  s.goal('Вагон-ресторан открыт', { at: [0, 0, 13] });
  s.set('diner', true);
  yield* s.reach(slice(12.2, 18.2, -0.5, 3));
}

export const ROOFS: readonly Section[] = [
  { title: 'Зайцы', spawn: [{ x: 0, y: 0, z: 105.4, yaw: 0 }, { x: 0.8, y: 0, z: 106.9, yaw: 0 }, { x: -0.7, y: 0, z: 107, yaw: 0 }], on: { tailShut: true }, run: stowaways },
  { title: 'Боковой ветер', spawn: [{ x: 0, y: LAND, z: 54.9, yaw: 0 }, { x: 1.4, y: LAND, z: 54.4, yaw: 0 }, { x: -1.4, y: LAND, z: 54.4, yaw: 0 }], movers: { winch: 1 }, run: tanks },
];
