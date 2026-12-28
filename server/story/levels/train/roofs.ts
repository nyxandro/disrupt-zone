/** Крыши: хвост, рефрижератор под балками, платформа с логами, цистерны на ветру. */
import type { V3 } from '../../../../shared/protocol';
import { LAND, ROOF } from '../../../../shared/story/levels/train/layout';
import type { Flow, Section, Stage, Wave, Zone } from '../../api';
import { knocks } from './knock';

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Zone => ({ box: [x0, y0, z0, x1, y1, z1] });
/** Весь поезд по ширине, от ног до макушки. */
export const slice = (z0: number, z1: number, y0 = -0.5, y1 = 7): Zone => box(-3.2, y0, z0, 3.2, y1, z1);

/** Дело сделано, а враги остались: цель сразу говорит об этом, чтобы никто не стоял у готового рычага. */
export function* mop(s: Stage, text: string, ...waves: Wave[]): Flow {
  if (waves.some((w) => w.left)) s.goal(text, { icon: 'kill' });
  for (const w of waves) yield* w.cleared();
}
/** Кто-то дошёл сюда или уже проскочил дальше: убежавшего вперёд не ждём обратно, дороги назад у него может не быть. */
export function* arrive(s: Stage, here: Zone, ahead: Zone): Flow { yield* s.race(s.reach(here, 'any'), s.until(() => s.inside(ahead).length > 0)); }
/** Кто встал на ноги уже по ту сторону закрытого пути, тому обратно хода нет: переносим к своим. */
export function rally(s: Stage, lost: (x: number, z: number) => boolean, spots: readonly { x: number; y: number; z: number; yaw: number }[]): void {
  s.everyone.forEach((p, i) => { if (lost(p.x, p.z)) { const q = spots[i % spots.length]; s.place(p, [q.x, q.y, q.z], q.yaw); } });
}

/**
 * Площадка ходит сама до конца отрезка: встали — поехала, а если все остались на том берегу (спрыгнули, погибли и вернулись) — придёт за ними.
 * Иначе отряд может застрять навсегда. home — тот берег, to — точка пути на этом, away — она уже здесь.
 */
export function* shuttle(s: Stage, id: string, to: number, home: Zone, away: boolean, pause = 0.7): Flow {
  const aboard = () => { const [x, y, z] = s.moverAt(id); return s.inside({ box: [x - 1.6, y - 0.3, z - 1.5, x + 1.6, y + 2, z + 1.5] }).length > 0; };
  for (; ; yield) {
    if (away ? aboard() || !s.inside(home).length : !aboard()) continue;
    yield* s.wait(pause);
    if (away === aboard()) continue;
    away = !away;
    yield* s.move(id, away ? to : 0);
  }
}
const BELOW = box(-2.8, -0.5, 55.7, 2.8, 1.6, 73);
const winch = (s: Stage, up: boolean): Flow => shuttle(s, 'winch', 1, BELOW, up);

// ───────────────────────── 1. Зайцы ─────────────────────────
/** Стажёры лезут из крыши контейнера впереди и с ближнего торца рефрижератора: внизу, где стоит отряд, четырёх метров нет. */
const TAIL: readonly V3[] = [[0, LAND, 94.8], [-1.5, LAND, 96], [1.5, LAND, 95.6], [-1.2, LAND, 89.6], [1.2, LAND, 89.6]];
/** Платформа с логами: дальний край у лебёдки, середина и ближний край. */
const LOGS: readonly V3[] = [[-1.8, 0, 60.8], [0.4, 0, 61.6], [-0.2, 0, 66.8], [-0.2, 0, 70.6]];
const LEDGE: readonly V3[] = [[-1.6, LAND, 76.2], [1.4, LAND, 76.2]];
/** Кто морозит сверху: с торца рефрижератора или, если отряд уже под ним, с дальнего края платформы. */
const CHILL: readonly V3[] = [...LEDGE, [1.9, 0, 59.6], [-1.9, 0, 64]];

function* stowaways(s: Stage): Flow {
  s.mood('explore'); s.set('tailShut', true);
  s.cue('chase', { n: 1 });
  s.go(knocks(s, 'Видали? Балкам всё равно, кто тут начальник. Заманивайте стажёров на крышу и приседайте.'));
  yield* s.cinema({ from: [13, 5, 124], to: [9, 6.5, 97], look: [-1, 1.5, 78], seconds: 5.6, title: 'РЕЛИЗ-ТРЕЙН', sub: '31 декабря, 23:59. Релиз уже едет, тормоза в бэклоге' });
  s.say('clip', 'Похоже, вы едете зайцем в пятничном релизе. Помочь не упасть?');
  s.goal('Лезьте на контейнер и вперёд, к локомотиву', { hint: 'Упал с поезда — вернёт, но больно', at: [0, LAND, 95] });
  const first = s.wave([{ kind: 'intern', at: TAIL, n: 3 }], { every: 0.8 });
  // Кто уже убежал на крышу, тому важнее услышать про балки.
  s.go((function* (): Flow { yield* s.wait(6); if (!s.inside(slice(75, 92.6, 2)).length) s.say('clip', 'Сзади на рельсах огонёк. Это не фонарь. Главное — не оглядывайтесь.'); })());
  yield* arrive(s, slice(93, 100, 2), slice(57, 92.9));
  // Убежали вперёд — и ладно: недобитые догонят сами, назад на хвост никого не гоним.
  yield* s.race(mop(s, 'Сначала снимите с хвоста стажёров', first), s.until(() => s.inside(slice(57, 88)).length > 0));
  s.say('director', 'Внимание, пассажиры. Безбилетники подлежат депремированию. Премии у вас нет, поэтому просто подлежат.');
  s.goal('По крыше рефрижератора', { hint: 'Гудок и красные огни — летит балка. Присядьте: C', at: [0, LAND, 76.2] });
  yield* arrive(s, slice(88, 91, 2), slice(57, 88));
  // Кто уже спрыгнул к логам, наверх не вернётся: встречаем его там, где он есть.
  const below = s.inside(slice(57, 74, -0.5, 3)).length > 0;
  if (!below) s.say('clip', 'Гудок! Балка на уровне зубов. Присядьте на C — или переждите на площадке в торце.');
  const roof = s.wave([{ kind: 'intern', at: below ? LOGS : [[0.4, ROOF, 79.4], [-0.6, ROOF, 81]], n: 1 }, { kind: 'train:freeze', at: LEDGE, n: 1 }], { exact: true, every: 1 });
  yield* arrive(s, slice(58, 77.4, -0.5), slice(55.7, 58, -0.5));
  yield* s.reach(slice(55.7, 73, -0.5, 3));
  s.mood('fight');
  s.say('clip', 'Это логи. Их пишут, возят, но никто никогда не читал. За ними удобно прятаться.');
  s.goal('Отбейтесь от стажёров', { icon: 'kill' });
  const crowd = s.wave([{ kind: 'intern', at: LOGS, n: 4 }, { kind: 'train:freeze', at: CHILL, n: 1 }]);
  yield* crowd.cleared(); yield* roof.cleared();
  s.goal('Поднимите площадку на цистерны', { hint: 'Лебёдку держать на E, вдвоём быстрее', at: [-2, 0.9, 59.6], icon: 'use' });
  s.say('clip', 'Дальше только вверх. Лебёдку крутит один, остальные делают вид, что ревьюят.');
  const more = s.wave([{ kind: 'intern', at: [LOGS[3], LOGS[2]], n: 2, how: 'drop' }, { kind: 'train:freeze', at: LEDGE, n: 1 }, { kind: 'bug', at: LOGS, n: 3 }], { every: 1.8 });
  yield* s.use('winch');
  yield* mop(s, 'Лебёдка готова. Добейте тех, кто лезет следом', more);
  s.mood('explore');
  s.goal('Все на площадку', { at: [0, 0.2, 56.9] });
  yield* s.reach(box(-1.5, -0.3, 55.7, 1.5, 2.2, 58.2));
  s.go(winch(s, false));
  yield* s.wait(2.4);
  s.goal('На цистерны', { at: [0, LAND, 54.6] });
  // До самого конца второй цистерны: кто уже там, того обратно не тащим.
  yield* s.reach(slice(27.8, 61, 2));
}

// ───────────────────────── 2. Цистерны ─────────────────────────
const SKY = (z: number): readonly V3[] => [[-6, 6.5, z], [6, 6.8, z - 3], [-5, 7, z - 8], [6, 7, z + 4]];
/** Тамбур: внизу у двери, а если отряд уже спустился — сверху, с крыши. Дальний угол крыши — когда кто-то стоит на её краю, а остальные внизу. */
const STEP: readonly V3[] = [[0.4, 0, 14.8], [-1.9, 0, 15.8], [-1.7, LAND, 21.2], [1.7, LAND, 21.2], [2, LAND, 21.7]];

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
  s.go(winch(s, true)); s.go(knocks(s));
  s.say('clip', 'Боковой ветер рынка! Держитесь левее: справа навстречу летят знаки.');
  s.goal('Стравите давление в обеих цистернах', { hint: 'Вентили — у горловин, крутить на E. Летит балка — присядьте на C, не отпуская', need: 2, have: 0, at: [[-0.6, ROOF + 0.9, 50.5], [-0.6, ROOF + 0.9, 35.3]], icon: 'use' });
  s.mood('fight');
  const air = s.wave([{ kind: 'drone', at: SKY(48), n: 3 }], { max: 3 + s.size, every: 2.4 });
  const foes = [air];
  let turned = 0;
  const valve = function* (id: string): Flow { yield* s.use(id); s.progress(++turned); s.cue('hiss', { s: id }); };
  const second = function* (): Flow {
    yield* s.race(s.reach(slice(27.8, 41, 2), 'any'), s.wait(40));
    foes.push(s.wave([{ kind: 'train:freeze', at: [[1.2, LAND, 29.2], [-1.6, LAND, 39.6]], n: 1 }, { kind: 'drone', at: SKY(33), n: 2 }, { kind: 'intern', at: [[0, LAND, 28.6], [1.4, LAND, 29.6]], n: 2 }], { max: 4 + s.size, every: 1.8 }));
  };
  // Одиночка крутит по очереди: два приказа сразу гоняли бы бота между вентилями. Человек волен начать с любого.
  const both = function* (): Flow {
    if (s.size > 1) { yield* s.all(valve('ventA'), valve('ventB')); return; }
    s.arm('ventB', true);
    yield* valve('ventA');
    if (s.used('ventB')) { s.progress(++turned); s.cue('hiss', { s: 'ventB' }); } else yield* valve('ventB');
  };
  s.go(second());
  yield* both();
  while (foes.length < 2) yield;
  yield* mop(s, 'Давление стравлено. Очистите цистерны', ...foes);
  calm(); s.set('gust', false);
  s.set('relief', true); s.cue('hiss', { s: 'relief' });
  s.say('clip', 'Между вагонами дыра в пять метров: несовместимые версии. Зато клапан плюётся вверх. Вставайте на него!');
  s.goal('Перелетите на струе клапана', { hint: 'Просто встаньте на решётку', at: [0, LAND, 28.9] });
  yield* s.reach(slice(14, 22.6, -0.5), 'any');
  // Встречают только на той стороне: пока над дырой кто-то стрелял, отряд пятился в неё.
  const guard = s.wave([{ kind: 'intern', at: STEP, n: 2.4 }, { kind: 'chatbot', at: STEP, n: 1 }], { every: 1 });
  yield* s.reach(slice(14, 22.6, -0.5));
  s.goal('Очистите тамбур', { icon: 'kill' });
  yield* guard.cleared();
  s.goal('Вагон-ресторан открыт', { hint: 'Заходите внутрь', at: [0, 0, 13] });
  s.set('diner', true);
  yield* s.reach(slice(-4.6, 18.2, -0.5, 3));
}

export const ROOFS: readonly Section[] = [
  { title: 'Зайцы', spawn: [{ x: 0, y: 0, z: 105.4, yaw: 0 }, { x: 0.8, y: 0, z: 106.9, yaw: 0 }, { x: -0.7, y: 0, z: 107, yaw: 0 }], on: { tailShut: true }, run: stowaways },
  { title: 'Боковой ветер', spawn: [{ x: 0, y: LAND, z: 54.9, yaw: 0 }, { x: 1.4, y: LAND, z: 54.4, yaw: 0 }, { x: -1.4, y: LAND, z: 54.4, yaw: 0 }], movers: { winch: 1 }, run: tanks },
];
