/** Отрезок 3. Река пикселей: листья ходят сами, гейзер — пока держат кран, а гриб-лифт сперва надо полить. */
import { H, LAIRS } from '../../../../shared/story/levels/slop/spots';
import type { Section, Stage } from '../../api';
import { chatter, herd, stray } from './kit';

const B = H.rockB, F = H.far, SHORE = LAIRS.far;
const onB = (p: { x: number; y: number; z: number }) => p.y > B - 0.5 && p.z > -23;
const over = (p: { z: number }) => p.z < -28;

export const river: Section = {
  title: 'Река пикселей',
  spawn: [{ x: -27, y: H.bank, z: -3, yaw: -0.5 }, { x: -25.2, y: H.bank, z: -2.2, yaw: -0.5 }, { x: -28.8, y: H.bank, z: -2.6, yaw: -0.5 }],
  on: { cat: true, mega: true },
  *run(s: Stage) {
    s.mood('explore');
    s.go(chatter(s, 1, 22, [['clip', 'Река Пиксель. Глубина — двести пятьдесят шесть цветов. Купаться можно один раз.'], ['director', 'Я пробовал сделать воду. Получилось лучше: теперь она квадратная.']]));
    // Кто сорвался и вернулся на высокий берег, когда все уже далеко, догоняет переносом.
    s.goal('Переправьтесь на листе', { hint: 'Лист ходит сам. Запрыгивайте, когда причалит', at: [-19, H.bank, -10.5] });
    const greet = s.wave([{ kind: 'bug', at: [[-31, H.bank, -8.4], [-24, H.bank, 0], [-20, H.bank, -4]], n: 4 }, { kind: 'chatbot', at: [-7, H.rockA, -16.6], n: 1 }], { every: 0.8 });
    yield* s.reach({ at: [-8.4, H.rockA, -19], r: 4.6 }, 'all');
    yield* greet.cleared();

    s.say('clip', 'Гейзер бьёт, пока кто-то держит кран. Один держит, остальные летят. Потом наоборот. Это называется командная работа, я читал.');
    s.goal('Держите кран и летите на гейзере', { hint: 'Наверху второй кран: подержите его для последнего', icon: 'use', at: [-9.4, H.rockA, -21.4] });
    s.arm('valveA', true); s.arm('valveB', true);
    let free = false;
    s.go((function* () { for (;;) { s.set('geyser', free || s.used('valveA') || s.used('valveB')); yield; } })());
    s.go(herd(s, (p) => !onB(p) && !over(p), [6, B, -18], 26));
    yield* s.until(() => s.squad.some(onB));
    s.mood('fight');
    const nest = s.wave([{ kind: 'slop:cat', at: [[10, B, -19.6], [11, B, -15.6]], n: 1 }, { kind: 'chatbot', at: [10.6, B, -18.6], n: 1 }], { every: 1 });
    const troll = s.spawn('troll', [17.5, F + 3, -37.5]);
    s.go((function* () { yield* s.until(() => s.used('valveB')); s.arm('valveA', false); })());
    s.go((function* () { yield* s.wait(4); s.say('clip', 'Тролль на пне! Красный луч — это он прицеливается. За камень!'); })());
    yield* s.until(() => s.squad.every((p) => onB(p) || over(p)));
    free = true; s.arm('valveA', false); s.arm('valveB', false);
    yield* nest.cleared();
    s.goal('На дальний берег', { hint: 'Тролль на пне целится долго, а бьёт больно', at: [9.4, B, -21.4] });
    s.go(herd(s, (p) => !over(p), [9, F, -31], 30));
    yield* s.reach({ box: [-5, F - 1, -43, 23, F + 6, -28.2] }, 'all');
    if (troll.alive) { s.goal('Уберите тролля с пня', { icon: 'kill', at: [17.5, F + 3, -37.5] }); yield* s.until(() => !troll.alive, 25); }

    s.go(chatter(s, 5, 16, [['clip', 'Вода из кулера подойдёт. Ну или… смотрите сами, чем богаты.'], ['director', 'Полив грибов в рабочее время вычитается из зарплаты, которой нет.']]));
    s.goal('Полейте гриб-лифт', { hint: 'Держите E. Жильцы леса против: прикрывайте', at: [5.6, F, -41], icon: 'use' });
    s.go(stray(s, SHORE));
    const siege = s.wave([{ kind: 'slop:cat', at: SHORE, n: 4 }, { kind: 'slop:shrimp', at: SHORE, n: 1 }, { kind: 'virus', at: SHORE, n: 2 }, { kind: 'drone', at: [[2, F + 5, -31], [18, F + 5, -40]], n: 1 }, { kind: 'chatbot', at: SHORE, n: 1 }], { every: 2.2 });
    yield* s.use('water');
    s.cue('grown');
    s.set('vineLow', true); s.set('vineTop', true);
    yield* siege.cleared();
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
