/** Отрезок 2. Поляна «Найди лишнее»: настоящий домик — тот, где ничего не напутано. Внутри сид; посадишь — вырастет гриб. */
import type { V3 } from '../../../../shared/protocol';
import { BED, H, HOUSES, LAIRS as ALL, ODD, atHouse } from '../../../../shared/story/levels/slop/spots';
import { GEAR } from '../../../../shared/sim/step';
import type { Section, Stage } from '../../api';
import { botsOnly, gather, keep, shuffled, stray } from './kit';

const Y = H.houses, LAIRS = ALL.houses;
/** Сколько секунд дверь подделки трясётся, прежде чем распахнуться: чуть меньше, чем коты открывают свой выход внутри. */
const SCRATCH = 1.1;
/** Чем подделка себя выдала: говорит директор, когда ошиблись. */
const SLIP: Record<(typeof ODD)[number], string> = {
  smoke: 'Дым течёт вниз. Физика — это рекомендация.', hand: 'На вывеске шесть пальцев. Щедрость — не порок.', clock: 'На часах тринадцать. Рабочий день ненормированный.',
  door: 'Дверь вверх ногами. Зато открывается.', window: 'Окно висит рядом с домом. Свежий взгляд.', plate: 'Адрес — корень из минус одного. Курьер найдёт.',
};
/** Подсказка Скрепыча: вычёркивает подделку. */
const HINT: Record<(typeof ODD)[number], string> = {
  smoke: 'Смотрите на трубы: у одного домика дым стекает вниз. Вычёркиваем.', hand: 'Посчитайте пальцы на вывесках-ладонях. Шесть — это не он.', clock: 'Часы! На одних тринадцать делений. Это подделка.',
  door: 'У одного домика дверь вверх ногами. Там живут летучие мыши или ничего.', window: 'У одного домика окно повисло рядом со стеной. Не он.', plate: 'Читайте таблички: нормальный дом не живёт по адресу «√-1».',
};

export const houses: Section = {
  title: 'Найди лишнее',
  spawn: [{ x: -6, y: Y, z: 24, yaw: Math.PI / 2 }, { x: -5, y: Y, z: 25.6, yaw: Math.PI / 2 }, { x: -5, y: Y, z: 22.4, yaw: Math.PI / 2 }],
  on: { cat: true },
  *run(s: Stage) {
    s.go(stray(s, LAIRS));
    const right = Math.floor(s.rnd() * HOUSES.length), kinds = shuffled(s, ODD.map((_, i) => i)), odd = HOUSES.map((_, i) => (i === right ? -1 : kinds.pop()!)), out = new Set<number>();
    s.go(keep(s, 'houses', () => ({ s: odd.join(','), n: [...out].reduce((b, i) => b | (1 << i), 0) })));
    s.cue('seed'); s.mood('explore');
    yield* s.cinema({ from: [-4, Y + 9, 23], to: [-12, Y + 8, 22], look: [-26, Y + 1, 22], seconds: 4.6, title: 'НАЙДИ ЛИШНЕЕ', sub: 'Четыре домика сгенерированы. Один построен' });
    s.say('clip', 'Настоящий домик — тот, где всё на своих местах. У остальных ровно одна ошибка. Стучитесь, но с умом.');
    s.goal('Найдите настоящий домик', { hint: 'У подделок врёт что-то одно: дым, вывеска-ладонь, часы, дверь, окно или табличка', icon: 'use' });
    for (let i = 0; i < HOUSES.length; i++) s.arm(`knock${i}`, true);

    let found = false;
    const from = s.tick, dumb = botsOnly(s);
    // Одни боты стучатся наугад: сперва разок ошибутся.
    let guess = dumb && s.rnd() < 0.6 ? (right + 1) % HOUSES.length : right, hints = 0;
    s.guide({ go: [BED[0] + 1, BED[1], BED[2]] });
    while (!found) {
      const idle = (s.tick - from) / 60, hint = odd.findIndex((k, i) => k >= 0 && !out.has(i));
      if (dumb && idle > 5) s.guide({ use: `knock${guess}` });
      else if (!dumb && idle > 30 + hints * 18 && hint >= 0) { hints++; out.add(hint); s.arm(`knock${hint}`, false); s.say('clip', HINT[ODD[odd[hint]]]); }
      else if (!dumb && hint < 0 && idle > 30 + hints * 18) { s.guide({ use: `knock${right}` }); }
      const i = HOUSES.findIndex((_, n) => !out.has(n) && s.used(`knock${n}`));
      if (i < 0) { yield; continue; }
      if (i === right) { s.set(`door${i}`, true); found = true; break; }
      out.add(i); guess = right;
      for (let n = 0; n < HOUSES.length; n++) s.arm(`knock${n}`, false);
      s.mood('fight'); s.guide(null);
      s.cue('nope', { n: i });
      s.say('director', SLIP[ODD[odd[i]]]);
      s.announce('ПОДДЕЛКА', 'Внутри никто не живёт. Но кто-то есть', 'warn');
      const [x, z] = atHouse(i, -0.4), inside: V3 = [x, Y, z];
      // Коты выскакивают вплотную, это и есть шутка, но дверь честно предупреждает: секунду трясётся и мяукает.
      const w = s.wave([{ kind: 'slop:cat', at: inside, n: 2, how: 'door', close: true }, { kind: 'chatbot', at: LAIRS, n: 1 }, { kind: 'bug', at: inside, n: 2, how: 'door', close: true }], { every: 0.8 });
      s.cue('scratch', { n: i, p: [x, Y + 1, z] });
      s.go((function* () { yield* s.wait(SCRATCH); s.set(`door${i}`, true); })());
      yield* w.cleared();
      s.mood('explore');
      for (let n = 0; n < HOUSES.length; n++) if (!out.has(n)) s.arm(`knock${n}`, true);
      s.guide({ go: [BED[0] + 1, BED[1], BED[2]] });
    }
    for (let i = 0; i < HOUSES.length; i++) s.arm(`knock${i}`, false);
    s.guide(null);

    const [hx, hz] = atHouse(right, 0);
    s.announce('НАСТОЯЩИЙ', 'Пахнет борщом, счётчики не поверены', 'win');
    s.say('clip', 'Он! Внутри банка с сидом: из одного сида всегда растёт одно и то же. Сорок два, классика.');
    s.goal('Заберите сид из домика', { at: [hx, Y, hz], icon: 'item' });
    // Банку могут уронить: своя модель груза узнаёт, где она лежит, только от нас.
    let lies: V3 | undefined;
    s.go((function* () { for (;;) { const c = s.squad.find((p) => p.gear & GEAR.CARRY); if (c?.grounded) lies = [c.x, c.y, c.z]; yield; } })());
    s.go(keep(s, 'seed', () => ({ p: lies })));
    yield* s.use(`seed${right}`);

    s.mood('fight');
    s.goal('Посадите сид на грядку', { hint: 'С банкой не постреляешь: прикройте садовода. Креветка лечит остальных — начните с неё', at: BED, icon: 'item' });
    s.say('clip', 'Креветка-проповедник! Лечит всех, кто поставил лайк. Начните с неё.');
    const w = s.wave([{ kind: 'slop:shrimp', at: LAIRS, n: 1 }, { kind: 'slop:cat', at: LAIRS, n: 3 }, { kind: 'chatbot', at: LAIRS, n: 1 }], { every: 1.6 });
    yield* s.use('bed');
    s.cue('plant', { p: BED, n: 1 });
    // Гриб раскрывается, только когда на поляне тихо: иначе самый быстрый улетает один, а остальные добивают волну без него.
    if (w.left) {
      s.goal('Отбейтесь, пока гриб собирается с духом', { hint: 'Он стеснительный: при посторонних не растёт', icon: 'kill' });
      s.say('clip', 'Проклюнулся! Но при чужих расти стесняется. Разгоните зрителей.');
    }
    yield* w.cleared();
    yield* s.wait(1);
    s.set('mega', true); s.cue('plant', { p: BED, n: 2 });
    s.say('clip', 'Растёт! Отойдите, а то вырастете вместе с ним.');
    s.mood('explore');
    s.goal('Оседлайте гриб-переросток', { hint: 'Он закинет на высокий берег', at: BED });
    yield* gather(s, [-27, H.bank, -4.4], (p) => p.z < 3 && p.y > H.rockA - 1);
  },
};
