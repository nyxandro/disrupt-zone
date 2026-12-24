/** Хранилище: лазеры по ритму, люстры над пропастью и сейф с кодом, который видно только из дальней комнаты. */
import type { V3 } from '../../../../shared/protocol';
import { BOARD, CODE, LASERS, PIT, SAFE, SHAFT, SIGNS, SIGN_NAMES } from '../../../../shared/story/levels/vc/layout';
import { SPAWNS } from '../../../../shared/story/levels/vc/points';
import type { Flow, Section, Stage } from '../../api';
import { botsOnly, gather, keep, mop, shuffled } from './kit';

const Y = SAFE.y, UP = SHAFT.up;
const KEYS = SIGNS.map((_, i) => `d_key${i}`);
const GUARD: V3[] = [[20.6, Y, 24.4], [20.6, Y, 40.6], [28, Y, 40.6]];

export const vault: Section = {
  title: 'Хранилище', spawn: SPAWNS[3], on: { a_case: true, a_gate: true, b_exit: true, c_exit: true },
  *run(s: Stage): Flow {
    s.mood('explore');
    s.say('clip', 'Лазеры! Низкие перепрыгивай, под высокими пригибайся: клавиша C. Едущие — то же самое, только быстрее.');
    s.goal('Пройди лазерный коридор', { hint: 'Решётка мигает по ритму: погасла — беги', at: [-19.6, 1.4, 12.5] });
    yield* s.reach({ box: [LASERS.x0, -0.2, LASERS.z0, -15.4, 4, LASERS.z1] }, 'any');
    s.mood('fight'); s.goal('Прорвись к шахте', { icon: 'kill' });
    s.say('director', 'Нарушители в хранилище. Напоминаю: ячейки не резиновые. Акулы, проводите.');
    const ledge = s.wave([
      { kind: 'vc:shark', at: [[-24, 0, 21], [-20, 0, 39.6]], n: 0.8, how: 'poof' }, { kind: 'turret', at: [[-23.6, 0, 28.6], [-19.6, 0, 33.6]], n: 0.7, how: 'drop' }, { kind: 'hr', at: [[-22, 0, 31], [-22, 0, 25]], n: 0.8, how: 'poof' },
    ], { every: 1.6 });
    yield* mop(s, ledge, 70);
    yield* ride(s);
    yield* code(s);
    s.set('d_vault', true); s.cue('vault');
    s.mood('explore');
    yield* s.cinema({ from: [24, Y + 3, 37], to: [32.6, Y + 2.6, 37], look: [60, -1, 24], seconds: 5.2, title: 'БИРЖЕВАЯ ЯМА', sub: 'Не кормите быка. Он и так верит в рост' });
    s.say('clip', 'Вот куда ушёл наш декабрь! Он его… ест. Берите патроны, дальше будет громко.');
    s.goal('Выходи к яме', { at: [38.6, Y + 1.4, 37] });
    yield* gather(s, { box: [36.6, Y - 0.2, 30, 42, Y + 4, 44] }, { box: [PIT.x0, PIT.y - 0.3, PIT.z0, PIT.x1, Y + 4, PIT.z1] });
  },
};

/** Люстры ходят сами; на том берегу ждут снайперы, а посреди пути — лазерная струна. */
function* ride(s: Stage): Flow {
  s.mood('explore'); s.cue('glimpse');
  s.goal('На ту сторону — на люстрах', { hint: 'Садись, когда люстра у края. На второй пригнись: поперёк пути струна', at: [15.4, UP + 1.4, 30.5] });
  s.say('clip', 'Лестницы сократили, остались люстры. Упадёте — не страшно, там мягко: наличные. Но больно.');
  s.go((function* () {
    yield* s.reach({ box: [SHAFT.isle[0] - 4, 0.6, 17, SHAFT.isle[1] + 4, 6, 44] }, 'any');
    s.mood('fight'); s.wave([{ kind: 'troll', at: [[15.6, UP, 20.4], [15.6, UP, 41]], n: 0.7, how: 'poof' }]);
  })());
  yield* s.reach({ box: [SHAFT.east + 0.2, UP - 0.3, 17, 23, UP + 4, 44] }, 'any');
  s.mood('fight'); s.goal('Займи сейфовую', { icon: 'kill', at: [27, Y + 1.4, 36] });
  const room = s.wave([{ kind: 'vc:bandit', at: [[31, Y, 40], [30, Y, 26]], n: 0.9, how: 'poof' }, { kind: 'intern', at: GUARD, n: 2, how: 'poof' }], { every: 1.6 });
  yield* s.reach({ box: [SHAFT.east + 0.2, UP - 0.3, 17, 36, UP + 4, 44] });
  yield* mop(s, room, 60);
}

/** Код читают на коврике в дальней комнате, а жмут у двери: одному — запоминать и бегать, вдвоём — кричать друг другу. */
function* code(s: Stage): Flow {
  const want = shuffled(s, SIGNS.map((_, i) => i)).slice(0, CODE);
  let got = 0, shown = false;
  s.go(keep(s, 'code', () => ({ s: want.join(','), n: got }), 1));
  s.go((function* () { let on = false; for (;;) { const now = s.used('d_read'); if (now !== on) { on = now; s.cue('board', { n: on ? 1 : 0 }); } yield; } })());
  s.mood('explore'); s.cue('board', { n: 0 });
  s.say('director', 'Код от сейфа хранится в надёжном месте. На стене. В соседней комнате. Мы сэкономили на безопасности.');
  s.goal('Найди код от сейфа', { hint: 'Доска светится, пока кто-то стоит на коврике «ЧИТАЙ»', at: [BOARD.x, Y + 1.4, 19.7], icon: 'use' });
  s.arm('d_read', true);
  yield* s.until(() => s.used('d_read')); yield* s.wait(1.4); shown = true;
  s.goal('Набери код у двери', { need: CODE, have: 0, hint: 'Один стоит у доски и диктует, второй жмёт знаки по порядку', at: [34.7, Y + 1.4, 28], icon: 'use' });
  s.say('clip', 'Четыре картинки слева направо. Один читает и кричит, второй жмёт. Молчать нельзя: это тимбилдинг.');
  const siege = s.wave([{ kind: 'hr', at: GUARD, n: 0.8, how: 'poof' }, { kind: 'intern', at: GUARD, n: 2, how: 'poof' }, { kind: 'vc:shark', at: GUARD, n: 0.5, how: 'poof' }], { every: 5, max: 1 + s.size });
  s.mood('fight');
  // Пока у ботов есть приказ стоять рядом, сами они кнопки не жмут: загадку решают люди.
  const wait = () => s.guide({ go: [31.6, Y, 31] });
  const arm = (on: boolean) => { for (const [i, id] of KEYS.entries()) s.arm(id, on && !want.slice(0, got).includes(i)); };
  wait(); arm(true);
  let since = s.tick, helped = false, stuck = false;
  while (got < CODE) {
    const idle = (s.tick - since) / 60, dumb = botsOnly(s);
    // Одни боты код «читают» сами. Людям через время подсказывает Скрепыч: гасит лишние знаки и шлёт бота; застряли раз — дальше ждём меньше.
    if (shown && !helped && idle > (dumb ? 3 : stuck ? 9 : 30)) {
      helped = true; const next = want[got]; arm(false); s.arm(KEYS[next], true); s.guide({ use: KEYS[next] });
      if (!dumb) { s.say('clip', stuck ? `Дальше — ${SIGN_NAMES[next]}.` : `Подглядел! Нужный знак — ${SIGN_NAMES[next]}. Остальные я выключил, не благодарите.`); stuck = true; }
    }
    const i = KEYS.findIndex((id, n) => !want.slice(0, got).includes(n) && s.used(id));
    if (i < 0) { yield; continue; }
    since = s.tick; wait();
    if (i === want[got]) { got++; s.progress(got); s.arm(KEYS[i], false); s.cue('key', { n: got }); s.cue('code', { s: want.join(','), n: got }); yield* s.wait(0.4); if (helped) { helped = false; arm(got < CODE); } continue; }
    arm(false); got = 0; helped = false; s.progress(0); s.cue('nope', { n: i }); s.cue('code', { s: want.join(','), n: 0 });
    s.announce('НЕВЕРНО', `«${SIGN_NAMES[i]}» — это пароль от вай-фая. Сначала!`, 'warn');
    s.strike({ shape: 'box', at: [33.4, Y + 0.02, 33.4], yaw: 0, r: 11, w: 2.6, delay: 0.8, dmg: 10, push: 3, up: 4, look: 'shock' });
    s.wave([{ kind: 'intern', at: GUARD, n: 1, how: 'poof' }]);
    yield* s.wait(1.6);
    for (const id of KEYS) s.reset(id);
    arm(true);
  }
  arm(false); s.arm('d_read', false); s.guide(null);
  s.announce('СЕЙФ ОТКРЫТ', 'Внутри — биржа. Кто бы сомневался', 'win');
  s.goal('Отбейся от охраны', { icon: 'kill' });
  yield* mop(s, siege, 40);
}
