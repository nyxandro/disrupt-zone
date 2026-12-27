/** Грозовой фронт: темнота, молнии по расписанию, боковой ветер и громоотвод, который кто-то должен держать за всех. */
import type { V3 } from '../../../../shared/protocol';
import { MOB } from '../../../../shared/story/mobs';
import type { Flow, MobBody, Section, Stage } from '../../api';
import { ARC_Z } from '../../../../shared/story/levels/cloud/spots';
import { air, box, landed, mid, unstick } from './kit';

/** Первый камень тесный: последняя точка — на соседнем, через пролёт. */
const T1: readonly V3[] = [[6.8, 15, -15.4], [1.4, 15, -13.4], [7.4, 15, -10.6], [-11, 17, -19.5]];
const T3: readonly V3[] = [[-7.8, 20, -36.8], [-1.2, 20, -38.8], [-6.4, 20, -42], [1.2, 20, -42]];
const FRONT: readonly V3[] = [[-3.6, 20, -34.6], [-8.8, 20, -30], [1.2, 20, -34]];

/** Ветер порывами поперёк пролёта: сносит вправо, к молнии. */
function* gusts(s: Stage): Flow {
  for (;;) { yield* s.wait(3.6 + s.rnd() * 1.6); s.set('gust', true); yield* s.wait(2 + s.rnd()); s.set('gust', false); }
}
/** Гроза не разбирает: бьёт в толпу мобов рядом с игроками. Разряд ранит всех, кто в круге, — заманивайте. */
function* wrath(s: Stage): Flow {
  for (;;) {
    yield* s.wait(5.5 + s.rnd() * 3 - s.hard);
    const mark = s.mobs.filter((m: MobBody) => m.grounded && m.def.move === 'walk' && !m.def.boss);
    const m = mark.length ? mark[Math.floor(s.rnd() * mark.length)] : null, p = m?.s ?? s.squad[Math.floor(s.rnd() * s.squad.length)];
    if (!p) continue;
    const at: V3 = [p.x, p.y + 0.02, p.z];
    s.strike({ shape: 'circle', at, r: 2.3, delay: 1.3, dmg: 18, up: 5, push: 3, look: 'shock', then: () => { s.cue('zap', { p: at }); zap(s, at); } });
  }
}
/** Разряд по мобам в круге: молния им не товарищ. */
function zap(s: Stage, at: V3): void {
  for (const m of s.mobs) if (!m.def.boss && !(m.s.flags & MOB.INSIDE) && Math.hypot(m.s.x - at[0], m.s.z - at[2]) < 2.6 && Math.abs(m.s.y - at[1]) < 2.5) m.hp = Math.max(1, m.hp - 70);
}

function* storm(s: Stage): Flow {
  s.jetpacks(true);
  s.mood('fight'); s.cue('storm', { n: 1 });
  const stop = [s.go(gusts(s)), s.go(wrath(s))];
  s.say('clip', 'Облако внутри выглядит так: темно, бьёт током, и никто не отвечает на тикеты.');
  s.goal('Держитесь подальше от громоотводов', { hint: 'Круг под ногами — через секунду туда ударит. Молния бьёт и врагов: заманивайте', icon: 'kill' });
  const one = s.wave([{ kind: 'chatbot', at: T1, n: 2 }, { kind: 'drone', at: air('t1', 3, 6, 1.6), n: 2 }], { every: 1.4 });
  yield* one.cleared();
  s.goal('Летите сквозь молнии', { hint: 'Столб посреди пролёта сперва мигает. Переждите и летите', at: mid('t2', 1) });
  yield* landed(s, 't2', 't3');
  s.say('director', 'Облачность повышенная. Ответственность пониженная.');
  s.goal('К большому камню, ветер слева', { hint: 'Берите левее: порыв снесёт вправо', at: [-6, 21, -30.4] });
  const two = s.wave([{ kind: 'cloud:invoice', at: air('t2', 4, 6, 2.4), n: 3 }, { kind: 'chatbot', at: FRONT, n: 1 }, { kind: 'spammer', at: [FRONT[1]], n: 1 }], { every: 1.4 });
  yield* s.reach(box(-11, 19.4, -35.6, 3, 26, -28), 'any');
  yield* two.cleared();
  yield* s.reach(box(-11, 19.4, -35.7, 3, 26, -28));

  s.say('clip', 'Занавес из молний. Пока кто-то держит громоотвод, вся гроза бьёт в него и проход открыт. Не бойтесь, это почти не больно. Вам. Остальным.');
  s.goal('Один держит громоотвод, остальные проходят', { hint: 'За занавесом второй рычаг: подержите для последнего. Одному рычаг даёт 6 секунд', at: [-8.8, 21, -34.2], icon: 'use' });
  s.arm('rodA', true); s.arm('rodB', true);
  const arc = s.go((function* (): Flow { for (;;) { s.set('arc', s.used('rodA') || s.used('rodB')); yield; } })()), watch = s.go(unstick(s, () => ['rodA', 'rodB']));
  const guard = s.wave([{ kind: 'chatbot', at: T3, n: 2 }, { kind: 'chief', at: [T3[2]], n: 1 }], { every: 1 });
  yield* s.reach(box(-11, 19.4, -44, 3, 26, ARC_Z - 0.6));
  arc(); watch(); s.set('arc', true); s.arm('rodA', false); s.arm('rodB', false);
  s.goal('Добейте дежурную смену', { icon: 'kill' });
  const last = s.wave([{ kind: 'drone', at: air('t3', 3, 6, 1.6), n: 2 }, { kind: 'cloud:invoice', at: air('t3', 4), n: 2 }], { every: 1.2 });
  yield* s.all(guard.cleared(), last.cleared());
  s.mood('explore');
  s.goal('Прочь из тучи, к мраморному зданию', { hint: 'Кочка с фонарём — на полпути', at: [mid('t4', 1), [0, 25, -53.4]] });
  yield* s.reach(box(-21, 23.4, -57, 21, 32, -51.4));
  for (const f of stop) f();
  s.set('gust', false); s.cue('storm', { n: 0 });
}

export const STORM: Section = {
  title: 'Грозовой фронт', spawn: [{ x: 4, y: 15, z: -9.4, yaw: 0 }, { x: 5.8, y: 15, z: -8.6, yaw: 0 }, { x: 2.4, y: 15, z: -8.8, yaw: 0 }], on: { front: true, tail: true }, run: storm,
};
