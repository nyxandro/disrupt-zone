/** Питч-зал: пять слайдов, каждый меняет правила. Время идёт, только пока на сцене кто-то есть. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import { BOXSEAT, PITCH, SLIDES, WHEEL } from '../../../../shared/story/levels/vc/layout';
import { SPAWNS } from '../../../../shared/story/levels/vc/points';
import type { Flow, Section, Stage, Wave, Zone } from '../../api';
import { gather, keep, mop } from './kit';

const Y = PITCH.stage, MID: V3 = [-46, Y, -33];
const ON: Zone = { box: [PITCH.sx0, Y - 0.5, PITCH.z0, PITCH.sx1, 6, PITCH.front + 0.3] };
/** Откуда лезут: кулисы, проходы между креслами, фойе. */
const WINGS: V3[] = [[-61.4, Y, -37], [-31, Y, -29.6], [-61.4, Y, -29.6], [-32, Y, -39.6]], AISLE: V3[] = [[-46, 0, -3], [-63.6, -1.6, -13], [-28.6, -1.6, -13]];
const LOGE: V3[] = [[-64.3, BOXSEAT.y, -13], [-27.7, BOXSEAT.y, -17]];
interface Slide { goal: string; hint: string; title: string; sub: string; say: string; seconds: number; foes(s: Stage): Wave; rule?(s: Stage): Flow; /** Дождаться, пока добьют: на последнем вопросы задаёт начальство. */ toEnd?: true }
const TALK: Record<(typeof SLIDES)[number], Slide> = {
  problem: {
    goal: 'Слайд 1: «ПРОБЛЕМА»', hint: 'Свет погас — проблема налицо. Держитесь под прожекторами', title: 'СЛАЙД 1: ПРОБЛЕМА', sub: 'Свет отключён за неуплату', say: 'Проблема? Обожаю чужие проблемы! Гасите свет, пусть прочувствуют!', seconds: 14,
    foes: (s) => s.wave([{ kind: 'intern', at: [...WINGS, ...AISLE], n: 5, how: 'poof' }, { kind: 'spammer', at: AISLE, n: 0.7, how: 'poof' }], { every: 1.7 }),
    *rule(s) { s.cue('dark', { n: 1 }); try { yield* s.wait(60); } finally { s.cue('dark', { n: 0 }); } },
  },
  market: {
    goal: 'Слайд 2: «РЫНОК — ТРИЛЛИОН»', hint: 'Триллион падает с потолка: выходи из кругов', title: 'СЛАЙД 2: РЫНОК', sub: 'Осторожно, ликвидность', say: 'Триллион?! Дайте два! Сыпьте прямо на них!', seconds: 14,
    foes: (s) => s.wave([{ kind: 'troll', at: LOGE, n: 0.8, how: 'poof' }, { kind: 'intern', at: WINGS, n: 2, how: 'poof' }], { every: 2 }),
    *rule(s) {
      for (let n = 0; ; n++) {
        for (const p of s.squad) if (p.z < PITCH.front + 6) s.strike({ shape: 'circle', at: [p.x + p.vx * (n % 2 ? 0.7 : 0.1), p.y + 0.02, p.z + p.vz * (n % 2 ? 0.7 : 0.1)], r: 1.8, delay: 1.05, dmg: 11, push: 3, up: 3.5, look: 'coins' });
        for (let i = 0; i < 2; i++) s.strike({ shape: 'circle', at: [-55 + s.rnd() * 18, Y + 0.02, -41 + s.rnd() * 15], r: 1.8, delay: 1.05 + s.rnd() * 0.5, dmg: 11, push: 3, up: 3.5, look: 'coins' });
        s.cue('coins'); yield* s.wait(1.9);
      }
    },
  },
  pivot: {
    goal: 'Слайд 3: «ПИВОТ»', hint: 'Сцена едет! Беги против хода: по краям искрят убытки', title: 'СЛАЙД 3: ПИВОТ', sub: 'Меняем направление каждые четыре секунды', say: 'Пивот! Ещё пивот! Я хочу видеть, как вы бежите на месте!', seconds: 15,
    foes: (s) => s.wave([{ kind: 'vc:bandit', at: WINGS, n: 0.7, how: 'door' }, { kind: 'intern', at: [...WINGS, ...AISLE], n: 3, how: 'poof' }], { every: 1.8 }),
    *rule(s) {
      s.set('b_spark0', true); s.set('b_spark1', true);
      try { for (let n = 0; ; n++) { s.set('b_left', n % 2 === 0); s.set('b_right', n % 2 === 1); s.cue('pivot', { n: n % 2 ? 1 : -1 }); yield* s.wait(4.2); } } finally { for (const id of ['b_left', 'b_right', 'b_spark0', 'b_spark1']) s.set(id, false); s.cue('pivot', { n: 0 }); }
    },
  },
  rivals: {
    goal: 'Слайд 4: «КОНКУРЕНТОВ НЕТ»', hint: 'Они есть. И они уже под сценой', title: 'СЛАЙД 4: КОНКУРЕНТЫ', sub: 'Конкурентов нет. Есть хищники', say: 'Нет конкурентов?! Акулы, вас сейчас назвали «нет»!', seconds: 14,
    foes: (s) => s.wave([{ kind: 'vc:shark', at: [...WINGS, [-46, -2.4, -20]], n: 1.6, how: 'poof' }, { kind: 'hr', at: AISLE, n: 1, how: 'poof' }], { every: 2 }),
  },
  ask: {
    goal: 'Слайд 5: «ВОПРОСЫ?»', hint: 'Вопросы есть у топ-менеджера. Отвечайте из всех стволов', title: 'СЛАЙД 5: ВОПРОСЫ?', sub: 'Ответ «масштабируемость» подходит всегда', say: 'У меня вопрос. ГДЕ. ДЕНЬГИ? Спроси их, Геннадий!', seconds: 12, toEnd: true,
    foes: (s) => s.wave([{ kind: 'top', at: [-46, -2.4, -19], n: 1, how: 'drop' }, { kind: 'intern', at: WINGS, n: 2, how: 'poof' }], { every: 2.4 }),
  },
};

export const pitch: Section = {
  title: 'Питч', spawn: SPAWNS[1], on: { a_case: true, a_gate: true },
  *run(s: Stage): Flow {
    s.mood('explore'); s.cue('dark', { n: 0 }); s.cue('pivot', { n: 0 });
    let slide = -1, k = 0;
    s.go(keep(s, 'slide', () => ({ n: slide, s: String(k) }), 0.5));
    yield* s.cinema({ from: [-46, 6, 1], to: [-46, 4.6, -11], look: [-46, 3.2, -43], seconds: 4.8, title: 'ПИТЧ', sub: 'Пять слайдов. Один бык в жюри' });
    s.say('bull', 'Так-так. Новый стартап. Пять слайдов! Уйдёте со сцены — время встанет. Удивите меня, или я вас съем.');
    s.goal('Выйди на сцену', { at: [-46, 0.4, -29], hint: 'Ступени во всю ширину' });
    yield* s.reach(ON, 'any');
    for (const [n, key] of SLIDES.entries()) {
      s.goal(n ? 'Щёлкни следующий слайд' : 'Щёлкни первый слайд', { hint: 'Держи E у трибуны. Вдвоём быстрее', at: [-46, 0.2, -28.6], icon: 'use' });
      if (n) s.guide({ use: 'b_click' });
      yield* s.use('b_click'); s.reset('b_click'); s.guide(null);
      slide = n; k = 0; s.cue('slide', { n, s: '0' });
      yield* present(s, TALK[key], (v) => { k = v; });
      if (n === 2) { s.drop('doshik', [-50, Y + 0.4, -39]); s.drop('ammo', [-42, Y + 0.4, -39]); }
    }
    slide = SLIDES.length; s.cue('slide', { n: slide, s: '0' }); s.cue('jackpot', { p: [-46, 6, -34] });
    s.announce('ВЫ ПРОФИНАНСИРОВАНЫ', 'Оценка — триллион. Выручка — ноль. Идеально', 'win');
    s.mood('explore'); s.set('b_exit', true);
    s.say('bull', 'БЕРУ! Все деньги — на красное! Они уже там, внизу. Догоняйте свой триллион!');
    s.go((function* () { yield* s.wait(7); s.say('clip', 'Он поставил нашу зарплату на рулетку. Дверь за правой кулисой.'); })());
    s.goal('К рулетке, через правую кулису', { at: [-27.4, 1.4, -34] });
    yield* gather(s, { box: [-29.6, -0.3, -38, -22, 4, -30] }, { box: [WHEEL.x0, -2, WHEEL.z0, WHEEL.x1, 5, WHEEL.z1] });
  },
};

/** Один слайд: шкала ползёт, пока докладчик на сцене. */
function* present(s: Stage, t: Slide, show: (k: number) => void): Flow {
  s.mood('fight'); s.announce(t.title, t.sub); s.say('bull', t.say);
  s.goal(t.goal, { need: 100, have: 0, hint: t.hint, icon: 'defend' }); s.guide({ go: MID });
  const w = t.foes(s), stop = t.rule ? s.go(t.rule(s)) : null, all = sec(t.seconds);
  let done = 0, empty = 0;
  while (done < all) {
    if (s.inside(ON).length) { done++; empty = 0; } else if (++empty % sec(7) === sec(3)) s.say('bull', ['Где докладчик?! Я старею!', 'Сцена пустая. Как ваш прототип!', 'Время — деньги. Мои!'][Math.floor(s.rnd() * 3)]);
    const v = Math.floor((done / all) * 100);
    if (done % 12 === 0) { s.progress(v); show(v); }
    yield;
  }
  s.progress(100); show(100); s.guide(null); stop?.();
  s.goal(t.toEnd ? 'Ответь на последний вопрос' : 'Угомони зрителей', { icon: 'kill' });
  yield* mop(s, w, t.toEnd ? 90 : 34);
}
