/** Отрезки 3 и 4. Река пикселей: листья ходят сами, гейзер — пока держат кран. За рекой своя контрольная точка: гриб-лифт надо полить под осадой. */
import { sec } from '../../../../shared/config';
import { H, LAIRS } from '../../../../shared/story/levels/slop/spots';
import type { Section, Stage } from '../../api';
import { chatter, gather, herd, rout, stray } from './kit';

const B = H.rockB, F = H.far, SHORE = LAIRS.far;
const onB = (p: { x: number; y: number; z: number }) => p.y > B - 0.5 && p.z > -23;
const over = (p: { z: number }) => p.z < -28;
const rocks = (p: { x: number; y: number; z: number }) => (p.x > -13.6 && p.z < -12) || over(p);
/** Сколько держать верхний кран, чтобы он заклинил и гейзер бил уже сам: последнему держать кран некому. */
const JAM_SEC = 2.5;

export const river: Section = {
  title: 'Река пикселей',
  spawn: [{ x: -27, y: H.bank, z: -3, yaw: -0.5 }, { x: -25.2, y: H.bank, z: -2.2, yaw: -0.5 }, { x: -28.8, y: H.bank, z: -2.6, yaw: -0.5 }],
  on: { cat: true, mega: true },
  *run(s: Stage) {
    s.mood('explore');
    s.go(chatter(s, 1, 22, [['clip', 'Река Пиксель. Глубина — двести пятьдесят шесть цветов. Купаться можно один раз.'], ['director', 'Я пробовал сделать воду. Получилось лучше: теперь она квадратная.']]));
    s.goal('Переправьтесь на листе', { hint: 'Лист ходит сам. Запрыгивайте, когда причалит', at: [-19, H.bank, -10.5] });
    const greet = s.wave([{ kind: 'bug', at: [[-31, H.bank, -8.4], [-24, H.bank, 0], [-20, H.bank, -4]], n: 4 }], { every: 0.8 }), guard = s.wave([{ kind: 'chatbot', at: [-7, H.rockA, -16.6], n: 1 }]);
    yield* gather(s, [-8.4, H.rockA, -19], rocks, 20);
    greet.stop();
    if (guard.left) s.goal('Снимите чат-бота со скалы', { hint: 'Он тут отвечает за вежливый отказ', icon: 'kill', foe: 'chatbot' });
    yield* guard.cleared();

    s.say('clip', 'Гейзер бьёт, пока кто-то держит кран. Один держит, остальные летят. Это называется командная работа, я читал.');
    s.goal('Держите кран и летите на гейзере', { hint: 'Наверху второй кран. Заклиньте его — и последний долетит сам', icon: 'use', at: [-9.4, H.rockA, -21.4] });
    s.arm('valveA', true); s.arm('valveB', true);
    let free = false, jam = 0;
    s.go((function* () { for (;;) { if (s.used('valveB') && ++jam === sec(JAM_SEC)) { free = true; s.say('clip', 'Заклинило! Гейзер теперь бьёт сам. Ломать — это тоже навык.'); } s.set('geyser', free || s.used('valveA') || s.used('valveB')); yield; } })());
    s.go(herd(s, (p) => !onB(p) && !over(p), [6, B, -18], 26));
    yield* s.until(() => s.squad.some((p) => onB(p) || over(p)));
    s.mood('fight');
    const nest = s.wave([{ kind: 'slop:cat', at: [[10, B, -19.6], [11, B, -15.6]], n: 1 }, { kind: 'chatbot', at: [10.6, B, -18.6], n: 1 }], { every: 1 });
    const troll = s.spawn('troll', [17.5, F + 3, -37.5]);
    s.go((function* () { yield* s.until(() => s.used('valveB')); s.arm('valveA', false); })());
    s.go((function* () { yield* s.wait(4); s.say('clip', 'Тролль на пне! Красный луч — это он прицеливается. За камень!'); })());
    if (!s.squad.every((p) => onB(p) || over(p))) s.goal('Заклиньте верхний кран', { hint: 'Подержите пару секунд: гейзер не закроется, и последний перелетит', icon: 'use', at: [7.8, B + 1, -20.4] });
    yield* s.until(() => s.squad.length > 0 && s.squad.every((p) => onB(p) || over(p)));
    free = true; s.arm('valveA', false); s.arm('valveB', false);
    if (nest.left) s.goal('Отбейте скалу', { icon: 'kill' });
    yield* rout(s, nest, over);
    s.goal('На дальний берег', { hint: 'Тролль на пне целится долго, а бьёт больно', at: [9.4, B, -21.4] });
    s.go(herd(s, (p) => !over(p), [9, F, -31], 30));
    yield* s.reach({ box: [-5, F - 1, -43, 23, F + 6, -28.2] }, 'all');
    if (troll.alive) { s.goal('Уберите тролля с пня', { icon: 'kill', at: [17.5, F + 3, -37.5] }); yield* s.until(() => !troll.alive, 25); }
  },
};

export const lift: Section = {
  title: 'Гриб-лифт',
  spawn: [{ x: 9.5, y: F, z: -30.6, yaw: 0 }, { x: 11.2, y: F, z: -30.2, yaw: 0 }, { x: 7.8, y: F, z: -30.2, yaw: 0 }],
  on: { geyser: true },
  *run(s: Stage) {
    s.go(chatter(s, 5, 16, [['clip', 'Вода из кулера подойдёт. Ну или… смотрите сами, чем богаты.'], ['director', 'Полив грибов в рабочее время вычитается из зарплаты, которой нет.']]));
    s.goal('Полейте гриб-лифт', { hint: 'Держите E. Жильцы леса против: прикрывайте', at: [5.6, F, -41], icon: 'use' });
    s.go(stray(s, SHORE));
    const siege = s.wave([{ kind: 'slop:cat', at: SHORE, n: 4 }, { kind: 'slop:shrimp', at: SHORE, n: 1 }, { kind: 'virus', at: SHORE, n: 2 }, { kind: 'drone', at: [[2, F + 5, -31], [18, F + 5, -40]], n: 1 }, { kind: 'chatbot', at: SHORE, n: 1 }], { every: 2.2 });
    yield* s.use('water');
    s.cue('grown');
    // Плети пускают на шляпку, когда берег отбит: убежать на лифт от драки нельзя.
    if (siege.left) s.goal('Отбейтесь, пока гриб растёт', { hint: 'Плети уйдут, когда на берегу станет тихо', icon: 'kill' });
    yield* siege.cleared();
    s.set('vineLow', true); s.set('vineTop', true);
    s.mood('explore');
    s.say('clip', 'Лифт готов! Грузоподъёмность — три человека или один кот.');
    // Кто спрыгнул в последний миг, мог увезти с собой и смысл поездки: пустой лифт возвращается.
    const ABOARD = { box: [6.2, F - 0.4, -48.8, 11.8, F + 2, -43.2] } as const, below = (p: { y: number; z: number }) => p.y < H.temple - 0.6 && p.z > -49.5;
    for (;;) {
      s.goal('Все на шляпку', { hint: 'Гриб поедет, когда соберётся весь отряд', at: [9, F, -46] });
      yield* s.reach(ABOARD, 'all');
      yield* s.wait(0.4);
      if (!s.inside(ABOARD).length) continue;
      yield* s.move('lift', 1);
      if (s.squad.some((p) => !below(p))) break;
      yield* s.move('lift', 0);
    }
    s.go(herd(s, below, [9, H.temple, -51.6], 7));
    s.goal('Во двор храма', { at: [9, H.temple, -52] });
    yield* s.reach({ box: [-7, H.temple - 0.5, -72, 25, H.temple + 8, -49.2] }, 'all');
  },
};
