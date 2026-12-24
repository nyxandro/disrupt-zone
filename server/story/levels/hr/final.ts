/** Кабинет Генеральной Эйчарицы: знакомство, бой, развязка. */
import { MOB } from '../../../../shared/story/mobs';
import { BOSS } from '../../../../shared/story/levels/hr/mobs';
import { SPAWNS } from '../../../../shared/story/levels/hr/points';
import type { Flow, Section, Stage } from '../../api';
import { BossBrain, FACING, SEAT } from './boss';

export const office: Section = {
  title: 'Кабинет Генеральной', spawn: SPAWNS[4], on: { a_turn: true, a_exit: true, b_wicket: true, b_door: true, c_exit: true, d_tube1: true, d_tube2: true, d_tube4: true, e_door: false }, movers: { d_lift: 3, e_slab0: 0, e_slab1: 0, e_slab2: 0, e_slab3: 0 },
  *run(s: Stage): Flow {
    s.mood('explore'); s.cue('chair', { n: -1 });
    const ref = s.spawn('hr:boss', SEAT, { yaw: FACING, how: 'none' }), { m } = ref;
    s.flag(m, MOB.SAFE, true); s.act(m, BOSS.TALK);
    s.goal('Познакомься с Генеральной', { at: [30, 16, 11] });
    yield* s.reach({ box: [17, 14.8, -11, 44, 19, 33] }, 'any');
    s.mood('boss');
    yield* s.until(() => BossBrain.knows(m));
    const brain = BossBrain.of(m);
    yield* brain.film(m, s, { from: [19, 17.4, 15], to: [31.5, 18.4, 13], look: [53, 26.5, 11], seconds: 7, title: 'ГЕНЕРАЛЬНАЯ ЭЙЧАРИЦА', sub: 'Улыбается, пока увольняет' }, (n) => {
      if (n === 50) s.cue('chair', { n: 0 });
      if (n === 150) { s.emote(m, 'yell'); s.say('hr', 'А вот и наши соискатели! Присаживайтесь. Кем вы видите себя… через пять минут?'); }
    });
    brain.begin(m, s);
    s.goal('Увернись и жди звонка', { hint: 'Улыбку пули не берут. Осмей её вблизи (T) — сорвётся', icon: 'defend' });
    s.say('clip', 'Улыбка — это щит. Слетает, когда она злится или болтает по телефону. Слушай, где зазвонит.');
    yield* s.boss(ref);
    s.clearMobs(); s.mood('win'); s.goal(''); s.cue('won');
    s.say('hr', 'Я… ставлю себе… отказ…');
    yield* s.wait(6.5);
    yield* s.talk('clip', 'Уволена по собственному падению! Так, зарплата… в отделе кадров её нет. Бухгалтерия — на следующем этаже.');
    yield* s.talk('director', 'Отдел кадров оптимизирован. Спасибо, вы сэкономили мне бюджет. Спускайтесь в серверную.');
  },
};
