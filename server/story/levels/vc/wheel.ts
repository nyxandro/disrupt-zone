/** Рулетка размером с зал: колесо несёт, шарик катится, сектора бьют током. Остановить тремя тормозами. */
import type { V3 } from '../../../../shared/protocol';
import { MOB } from '../../../../shared/story/mobs';
import { LASERS, SPIN, WHEEL } from '../../../../shared/story/levels/vc/layout';
import { SPAWNS } from '../../../../shared/story/levels/vc/points';
import type { Flow, Section, Stage } from '../../api';
import { crank, gather, mop } from './kit';

const { x: X, z: Z, y: Y, r: R, hub, sectors: N } = WHEEL, SLICE = (Math.PI * 2) / N;
// Ложи — на самом колесе: люк уехал бы вместе с полом, поэтому туда только падают.
const BRAKES: V3[] = [[X, Y + 1.2, Z - 21.4], [X + 21.4, Y + 1.2, Z], [X, Y + 1.2, Z + 21.4]];
const TERRACE: V3[] = [[21, 0, 1], [15.4, 0, 3], [-20, 0, -29]], LOGE: V3[] = [[X + 11, Y, Z - 9], [X - 10, Y, Z + 10], [X + 9, Y, Z + 10]];

export const wheel: Section = {
  title: 'Рулетка', spawn: SPAWNS[2], on: { a_case: true, a_gate: true, b_exit: true },
  *run(s: Stage): Flow {
    /** Угол колеса, сколько слоёв хода осталось, крутится ли сейчас. */
    const w = { angle: 0, layers: 3, on: true, bets: false };
    s.cue('bet', { n: -1 }); for (const n of [0, 1, 2]) s.cue('crank', { n, s: '0' });
    s.go(turn(s, w)); s.go(bets(s, w));
    s.mood('explore');
    yield* s.cinema({ from: [-20, 5, -39], to: [-13, 9.5, -31], look: [1, -2, -16], seconds: 5, title: 'РУЛЕТКА', sub: 'Пол вращается. Казино — нет' });
    s.say('bull', 'Ваши деньги едут по кругу! Хотите вернуть — запрыгивайте. Делаем ставки, господа!');
    s.goal('Доберись до ступицы колеса', { hint: 'Колесо несёт. Через низкие лучи прыгай, под высокими пригибайся (C), от шарика беги', at: [X, 1, Z] });
    s.go((function* () { yield* s.wait(8); s.say('clip', 'Шарик — две тонны слоновой кости. Он не остановится, у него KPI.'); })());
    yield* s.reach({ at: [-9, Y, -28], r: 9 }, 'any');
    s.mood('fight');
    const one = s.wave([{ kind: 'intern', at: LOGE, n: 3, how: 'drop' }, { kind: 'vc:bandit', at: TERRACE, n: 0.7 }], { every: 1.6 });
    yield* s.reach({ at: [X, Y + 0.7, Z], r: hub + 0.3 }, 'any');
    s.goal('Сними тормоза с предохранителя', { hint: 'На ступице безопасно: сюда не бьёт', at: [X, 0.4, Z - 2.3], icon: 'use' });
    yield* s.use('c_fuse');
    w.bets = true;
    s.say('director', 'Ставки принимаются. Проигравший сектор получит обратную связь. Электрическую.');
    s.goal('Зажмите три тормоза', { need: 3, have: 0, hint: 'Колесо встало — смотри цвет: бьёт тот, что назвали. Стой на другом', at: BRAKES, icon: 'use' });
    s.go(mop(s, one, 60));

    let done = 0;
    const brake = function* (i: number): Flow {
      yield* crank(s, `c_brake${i}`, 6, (k) => s.cue('crank', { n: i, s: k.toFixed(2) }));
      w.layers--; done++; s.progress(done); s.cue('brake', { n: i, p: BRAKES[i] });
      for (let k = 0; k < 3; k++) s.set(`c_spin${k}`, w.on && k < w.layers);
      if (done === 1) { s.say('clip', 'Одна треть! Колесо сбавило. Осталось две — разделитесь, если вас много.'); s.wave([{ kind: 'vc:shark', at: LOGE, n: 1, how: 'drop' }]); }
      if (done === 2) { s.say('bull', 'Эй! Не трогайте мой генератор случайных доходов!'); s.wave([{ kind: 'hr', at: TERRACE, n: 0.8 }, { kind: 'vc:bandit', at: TERRACE, n: 0.6 }]); }
    };
    s.wave([{ kind: 'troll', at: TERRACE, n: 0.6 }, { kind: 'intern', at: LOGE, n: 2, how: 'drop' }], { every: 2 });
    yield* s.all(brake(0), brake(1), brake(2));

    w.bets = false; for (const id of ['c_ball', 'c_ray0', 'c_ray1', 'c_ray2', 'c_ray3']) s.set(id, false);
    s.cue('zero'); s.announce('ЗЕРО', 'Казино проиграло. Впервые с 1812 года', 'win'); s.cue('jackpot', { p: [X, 5, Z] });
    s.goal('Зачисти зал', { icon: 'kill' });
    yield* s.until(() => s.mobs.length === 0, 45);
    s.clearMobs();
    s.mood('explore'); s.set('c_exit', true);
    s.say('director', 'Колесо остановлено. Выигрыш автоматически переведён в хранилище. Доступ закрыт. Всего доброго.');
    s.goal('В хранилище', { at: [20.4, 1.4, 7], hint: 'Подъём — у дальней террасы' });
    yield* gather(s, { box: [17.4, -0.2, 4.4, 24, 4, 14] }, { box: [LASERS.x0, -0.2, LASERS.z0, LASERS.x1, 5, LASERS.z1] });
  },
};

interface Turn { angle: number; layers: number; on: boolean; bets: boolean }
/** Ход колеса: угол для картинки и секторов, мобов несёт вместе с полом — ленты действуют только на людей. */
function* turn(s: Stage, w: Turn): Flow {
  for (let n = 0; ; n++) {
    const v = w.on ? (SPIN * w.layers) / 3 : 0;
    w.angle += v / 60;
    if (v) for (const m of s.mobs) {
      const dx = m.s.x - X, dz = m.s.z - Z;
      if (m.grounded && m.s.y < Y + 0.2 && Math.hypot(dx, dz) < R - 0.4) { m.s.x += (v * dz) / 60; m.s.z -= (v * dx) / 60; }
    }
    if (n % 20 === 0) s.cue('wheel', { n: w.angle, s: String(w.on ? w.layers : 0) });
    yield;
  }
}
/** Ставки: колесо замирает, называют цвет, сектора этого цвета бьют током. Мобам тоже достаётся. */
function* bets(s: Stage, w: Turn): Flow {
  for (let round = 0; ; round++) {
    yield* s.wait(7.5 + w.layers);
    if (!w.bets) continue;
    w.on = false; for (let k = 0; k < w.layers; k++) s.set(`c_spin${k}`, false);
    const red = s.rnd() < 0.5 ? 1 : 0, warn = 2.1;
    s.cue('wheel', { n: w.angle, s: '0' }); s.cue('bet', { n: red });
    s.announce(red ? 'КРАСНОЕ' : 'ЧЁРНОЕ', red ? 'Красное бьёт током — встань на чёрное' : 'Чёрное бьёт током — встань на красное', 'warn');
    if (round < 2) s.say('director', red ? 'Красное. Сочувствую красному.' : 'Чёрное. Чёрному приготовиться.');
    for (let i = red ? 0 : 1; i < N; i += 2) {
      const a = (i + 0.5) * SLICE + w.angle;
      s.strike({ shape: 'cone', at: [X, Y + 0.03, Z], yaw: a + Math.PI, r: R - 0.3, w: SLICE * 0.94, delay: warn, dmg: 0, look: 'shock', then: () => zap(s, a) });
    }
    yield* s.wait(warn + 0.7);
    w.on = true; for (let k = 0; k < w.layers; k++) s.set(`c_spin${k}`, true);
    s.cue('wheel', { n: w.angle, s: String(w.layers) }); s.cue('bet', { n: -1 });
  }
}
function zap(s: Stage, a: number): void {
  const hit = (x: number, z: number, y: number) => { const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz), q = Math.atan2(dx, dz) - a; return d > hub + 0.2 && d < R && y < Y + 0.5 && Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < SLICE * 0.47; };
  for (const p of s.squad) if (hit(p.x, p.z, p.y)) s.hurt(p, 15, { up: 5.5, push: 2, from: [X, Y, Z], line: 'поставил на свою жизнь и проиграл' });
  for (const m of s.mobs) if (!m.def.boss && m.grounded && hit(m.s.x, m.s.z, m.s.y)) { m.hp = Math.max(1, m.hp - 70); s.flag(m, MOB.STUN, true); m.vy = 5; m.grounded = false; s.emote(m, 'short'); }
}
