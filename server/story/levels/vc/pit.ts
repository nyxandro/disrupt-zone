/** Биржевая яма: знакомство с быком, бой, взрыв пузыря. */
import { MOB } from '../../../../shared/story/mobs';
import { BULL } from '../../../../shared/story/levels/vc/mobs';
import { PIT } from '../../../../shared/story/levels/vc/layout';
import { SPAWNS } from '../../../../shared/story/levels/vc/points';
import type { Flow, MobRef, Section, Stage } from '../../api';
import { Bull, LAIR } from './bull';
import { keep } from './kit';

export const pit: Section = {
  title: 'Биржевая яма', spawn: SPAWNS[4], on: { a_case: true, a_gate: true, b_exit: true, c_exit: true, d_vault: true, e_pillar0: false, e_pillar1: false, e_pillar2: false, e_pillar3: false },
  *run(s: Stage): Flow {
    s.mood('explore'); s.cue('popped'); s.go(keep(s, 'boss', () => ({}), 3));
    // Волной — чтобы сценарий мог поставить точку сам: быка убивает не пуля, а собственный размер.
    const w = s.wave([{ kind: 'vc:bull', at: LAIR, yaw: 0.6 }], { exact: true });
    yield* s.until(() => s.mobs.some((m) => m.def.boss));
    const m = s.mobs.find((x) => x.def.boss)!, ref: MobRef = { m, get alive() { return m.alive; } };
    s.flag(m, MOB.SAFE, true); s.act(m, BULL.TALK);
    s.goal('Спустись в яму', { at: [44, PIT.y + 1.4, 20], hint: 'Лестница вдоль стены' });
    yield* s.reach({ box: [PIT.x0, PIT.y - 0.3, PIT.z0, PIT.x1, PIT.y + 4, PIT.z1] }, 'any');
    yield* s.until(() => Bull.knows(m));
    const brain = Bull.of(m), { x, z } = m.s;
    s.mood('boss');
    yield* brain.film(m, s, { from: [x - 23, PIT.y + 1.6, z + 10], to: [x - 15, PIT.y + 2.2, z - 11], look: [x, PIT.y + 9, z], seconds: 6.4, title: 'БЫК-ПУЗЫРЬ', sub: 'Капитализация — всё. Прибыли — нет' }, (n) => {
      if (n === 40) s.say('bull', 'А-а, портфель пришёл сам! Я съел ваш декабрь. И январь. И знаете что? Я ВСЁ ЕЩЁ РАСТУ!');
      if (n === 210) { s.act(m, BULL.ROAR); s.emote(m, 'roar'); }
    });
    brain.begin(m, s);
    s.say('clip', 'Пули его щекочут. Замани разгоном в колонну — или осмей, он обидчивый: сам прибежит. А как надуется — к гарпунам!');
    s.go((function* () {
      yield* s.until(() => brain.dying);
      s.goal('ОТОЙДИТЕ ОТ ПУЗЫРЯ', { icon: 'defend' }); s.announce('СЕЙЧАС ЛОПНЕТ', undefined, 'warn');
      s.say('bull', 'Я слишком… большой… чтобы упа-а-а-а…');
      for (const o of s.mobs) if (o !== m) o.hp = 1;
      yield* s.wait(3.6);
      s.strike({ shape: 'ring', at: [m.s.x, PIT.y + 0.02, m.s.z], r: 6, r2: 38, delay: 0, life: 1.6, dmg: 0, push: 4, up: 5, look: 'coins' });
      brain.over = true; w.stop();
    })());
    yield* s.boss(ref);
    s.clearMobs(); s.mood('win'); s.goal(''); s.cue('crash');
    yield* s.wait(6.2);
    yield* s.talk('clip', 'Пузырь лопнул. Внутри был воздух, калькулятор и три чека за шаурму. Зарплаты нет: её… облачили.');
    yield* s.talk('director', 'Средства переведены в облако. Счёт за облако придёт отдельно. Поднимайтесь, причал наверху.');
  },
};
