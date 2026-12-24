/** Отрезок 5. Капча-храм: картинки на плитах меняются, встать надо на верные всем отрядом, а мобы против. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import { ARENA, H, PICS, PLATES, PLATE_HALF, type Pic } from '../../../../shared/story/levels/slop/spots';
import type { Flow, Section, Stage, Wave } from '../../api';
import { botsOnly, chatter, gather, keep, shuffled, stray } from './kit';

const T = H.temple, G = T + 1.26;
/** Мобы лезут с галерей и из-за рухнувших колонн у входа. */
const SIDES: readonly V3[] = [[-5.8, G, -58], [23.8, G, -62], [-5.8, G, -66], [23.8, G, -55], [-3, T + 0.42, -53], [21, T + 0.42, -53], [2.4, T, -67], [15.6, T, -67.2]];
interface Task { pic: Pic; text: string; lure?: Pic; say: string; done: string }
const TASKS: readonly Task[] = [
  { pic: 'light', text: 'Выберите все светофоры', say: 'Подтвердите, что вы не робот. Выберите все светофоры. Столбик считается.', done: 'Столбик не считался. Но засчитано.' },
  { pic: 'hand5', lure: 'hand6', text: 'Выберите руки, где пять пальцев', say: 'Выберите все руки с правильным числом пальцев. Мне правда интересно.', done: 'Пять?! Я двадцать лет рисую шесть.' },
  { pic: 'cat', lure: 'shrimp', text: 'Выберите всех котов', say: 'Выберите всех котов. Креветка — не кот, хотя старалась.', done: 'Вы не робот. Соболезную.' },
];

export const temple: Section = {
  title: 'Капча-храм',
  spawn: [{ x: 9, y: T, z: -51, yaw: 0 }, { x: 10.6, y: T, z: -50.4, yaw: 0 }, { x: 7.4, y: T, z: -50.4, yaw: 0 }],
  on: { cat: true, mega: true, geyser: true, vineLow: true }, movers: { lift: 1 },
  *run(s: Stage) {
    s.go(stray(s, SIDES));
    s.set('vineTop', false);
    const board = { pics: PLATES.map(() => 5), round: 0, good: 0 };
    s.go(keep(s, 'captcha', () => ({ s: board.pics.join(','), n: board.round * 512 + board.good })));
    s.mood('explore');
    yield* s.cinema({ from: [9, T + 11, -50], to: [9, T + 6.4, -58], look: [9, T + 4.4, -72], seconds: 4.2, title: 'КАПЧА-ХРАМ', sub: 'Докажите, что вы не робот. Роботам — отдельная очередь' });
    s.go(chatter(s, 14, 24, [['clip', 'Картинка на плите, плита в полу, пол в храме. Вставайте на верные все разом!'], ['clip', 'Не робейте. Я эту капчу с 2007-го прохожу.']]));

    s.mood('fight');
    const waves = [
      () => s.wave([{ kind: 'slop:cat', at: SIDES, n: 3 }, { kind: 'bug', at: SIDES, n: 4 }], { every: 1.8 }),
      () => s.wave([{ kind: 'slop:shrimp', at: SIDES, n: 1 }, { kind: 'chatbot', at: SIDES, n: 2 }, { kind: 'slop:cat', at: SIDES, n: 2 }], { every: 1.9 }),
      () => s.wave([{ kind: 'spammer', at: SIDES, n: 1 }, { kind: 'slop:cat', at: SIDES, n: 2 }, { kind: 'virus', at: SIDES, n: 2 }, { kind: 'drone', at: [[-2, T + 6, -56], [20, T + 6, -64]], n: 1 }], { every: 1.9 }),
    ];
    for (const [n, task] of TASKS.entries()) {
      const w = waves[n]();
      yield* solve(s, task, board, n + 1, w);
      s.drop(n === 1 ? 'ammo' : 'doshik', [9, T, -52.6]);
      if (w.left) s.goal('Добейте тех, кто не прошёл капчу', { icon: 'kill' });
      yield* w.cleared();
    }
    board.round = 0;
    s.set('mouth', true); s.cue('gulp');
    s.mood('explore');
    s.say('director', 'Капча пройдена. Идол потрясён и открыл рот. Там язык, не пугайтесь.');
    s.goal('В пасть к идолу', { at: [9, T, -74] });
    yield* gather(s, [9, T, -76.5], (p) => p.z < -73.6);
    s.goal('Последний гриб', { hint: 'Дальше — ладонь. Большая. Возьмите патроны', at: [9, T, -79.2] });
    s.say('clip', 'Видите пальцы над лесом? Я насчитал шесть. Давайте сделаем вид, что пять.');
    yield* gather(s, [ARENA.x + 1, H.arena, ARENA.z + 14], (p) => p.z < -82 && p.y < T - 2);
  },
};

/** Одна картинка: разложить, дождаться, пока на всех верных плитах постоят вместе. */
function* solve(s: Stage, task: Task, board: { pics: number[]; round: number; good: number }, round: number, w: Wave): Flow {
  const need = Math.min(3, Math.max(1, s.size)), good = shuffled(s, PLATES.map((_, i) => i)).slice(0, need), others = PICS.filter((p) => p !== task.pic && p !== (task.pic === 'hand5' ? 'hand5' : 'hand6'));
  board.pics = PLATES.map((_, i) => PICS.indexOf(good.includes(i) ? task.pic : task.lure && s.rnd() < 0.55 ? task.lure : others[Math.floor(s.rnd() * others.length)]));
  board.round = round; board.good = 0;
  s.cue('captcha', { s: board.pics.join(','), n: round * 512 });
  s.say('director', task.say);
  s.goal(task.text, { need, have: 0, hint: need > 1 ? 'Встаньте на верные плиты все разом и подождите' : 'Встаньте на верную плиту и подождите', icon: 'use' });
  // Сначала думают люди; потом верные плиты начинают светиться сами.
  const hintAt = s.tick + sec(botsOnly(s) ? 4 : 16), bad = new Map<number, number>();
  const kept = new Set<number>();
  let hinted = false, sticky = false, hold = 0, last = 0;
  for (;;) {
    if (!hinted && s.tick > hintAt) { hinted = true; for (const i of good) s.arm(PLATES[i].id, true); if (!botsOnly(s)) s.say('clip', 'Подсвечу верные. Я тоже не робот, честное скрепочное.'); }
    // Не могут собраться — плиты начинают залипать: встал, отметился, пошёл отстреливаться.
    if (!sticky && need > 1 && s.tick - hintAt > sec(35)) { sticky = true; s.say('clip', 'Ладно, не собраться. Плиты теперь залипают: отметились — и свободны.'); }
    let on = 0, mask = 0;
    PLATES.forEach((q, i) => {
      const here = s.squad.find((p) => p.grounded && Math.abs(p.x - q.x) < PLATE_HALF && Math.abs(p.z - q.z) < PLATE_HALF && Math.abs(p.y - T) < 0.6);
      if (good.includes(i)) { if (here || (hinted && s.used(q.id))) { if (sticky) kept.add(i); } else if (!kept.has(i)) { bad.delete(i); return; } on++; mask |= 1 << i; bad.delete(i); return; }
      if (!here) { bad.set(i, Math.min(0, bad.get(i) ?? 0) + (bad.get(i)! < 0 ? 1 : 0)); return; }
      // Просто пробежать можно; а вот постоял — значит, выбрал.
      const n = (bad.get(i) ?? 0) + 1;
      bad.set(i, n);
      if (n < sec(0.9)) return;
      bad.set(i, -sec(2.5));
      s.strike({ shape: 'box', at: [q.x, T + 0.02, q.z + PLATE_HALF], yaw: 0, r: PLATE_HALF * 2, w: PLATE_HALF * 2, delay: 0.55, dmg: 9, push: 3, up: 5, look: 'shock' });
      s.cue('nope', { n: 100 + i });
    });
    if (board.good !== mask) { board.good = mask; s.cue('captcha', { s: board.pics.join(','), n: round * 512 + mask }); }
    if (on !== last) { last = on; s.progress(on); }
    hold = on >= need ? hold + 1 : Math.max(0, hold - 2);
    if (hold > sec(2.2)) break;
    // Отряд поредел: лежачих на плиту не поставишь, поэтому ждём, пока поднимут; одиночку выручает защёлка.
    if (w.left < 2 && s.tick - hintAt > sec(20) && s.squad.length < need && on >= s.squad.length) hold += 1;
    yield;
  }
  for (const i of good) s.arm(PLATES[i].id, false);
  s.progress(need);
  s.cue('right', { n: round });
  s.announce('ВЕРНО', `Капча ${round} из ${TASKS.length}`, 'win');
  s.say('director', task.done);
}
