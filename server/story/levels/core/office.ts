/** Отрезок 5. Кабинет директора: бой ведёт его мозг (director.ts), сценарий подсказывает, подбрасывает стражу и заканчивает историю. */
import type { V3 } from '../../../../shared/protocol';
import { sec } from '../../../../shared/config';
import { BOSS_YAW, CTRL, HOME, KEYS, WKEY, Y, ZKEY, keyAt } from '../../../../shared/story/levels/core/layout';
import { MOB } from '../../../../shared/story/mobs';
import type { Flow, MobBody, Section, Stage, Wave } from '../../api';
import { SHUT_SEC, mindOf, type Director } from './director';
import { keep } from './kit';

const TOP: readonly V3[] = [[-15.2, Y.desk, -79.6], [15.2, Y.desk, -79.6], [-15.4, Y.desk, -95.4], [15.4, Y.desk, -95.4]];
const LOW: readonly V3[] = [keyAt(0, 1), keyAt(0, 9), keyAt(4, 3), keyAt(4, 7), keyAt(1, 0)];
/** Секунд держать последние Ctrl+Z. */
const LAST = [0, 1.3, 2.4, 2.4] as const;

/** Кто сорвался с лифта и вернулся в переговорную, догоняет переносом: лифт уже наверху. */
function* stragglers(s: Stage): Flow { for (; ; yield* s.wait(1)) for (const p of s.squad) if (p.y < Y.desk - 2 && p.z > -77 && p.grounded) s.place(p, [0, Y.desk, -79.6], 0); }
/** Сорвался с клавиш раньше, чем встал на них твёрдо, — движок вернёт на стол, а оттуда хода уже нет: спускаем к своим. */
function* fallen(s: Stage, mind: Director): Flow { for (; ; yield* s.wait(1)) if (mind.landed) for (const p of s.squad) if (p.grounded && p.y > Y.desk - 1.5) { const [x, y, z] = keyAt(3, 6); s.place(p, [x, y + 0.1, z], 0); } }
/** Стража подтягивается понемногу, пока он не открыт. */
function* helpers(s: Stage, m: MobBody, mind: Director, keepWave: (w: Wave) => void): Flow {
  for (let n = 0; m.alive && mind.phase < 4; n++) {
    yield* s.wait(n ? 20 : 16);
    if (!m.alive || mind.phase >= 4 || s.mobs.length > 1 + s.size) continue;
    const at = mind.phase >= 3 ? LOW : TOP, up = at.map(([x, y, z]): V3 => [x, y + 4, z]);
    const w = s.wave(n % 3 === 0 ? [{ kind: 'core:window', at, n: 1 }] : n % 3 === 1 ? [{ kind: 'core:cursor', at: up, n: 1 }, { kind: 'bug', at, n: 1 }] : [{ kind: 'chatbot', at, n: 1 }, { kind: 'bug', at, n: 1 }], { max: 4 });
    keepWave(w);
    yield* s.race(w.cleared(), s.wait(22));
  }
}
/** Напарники вставляют промпты по одному терминалу за раз, начиная с того, где нет людей: иначе мечутся между двумя и не держат ни один. */
function* posts(s: Stage): Flow {
  for (; ; yield* s.wait(0.4)) {
    const man = s.squad.find((p) => !p.bot), first = man && man.x < 0 ? 'promptR' : 'promptL', other = first === 'promptL' ? 'promptR' : 'promptL';
    s.guide({ use: s.used(first) ? other : first });
  }
}
/** Терминалы первой фазы: оба вставлены — завис. */
function* prompts(s: Stage, m: MobBody, mind: Director): Flow {
  while (m.alive && mind.phase === 1) {
    if ((m.s.flags & (MOB.OPEN | MOB.SAFE)) !== 0) { yield; continue; }
    s.reset('promptL'); s.reset('promptR');
    // Одиночке хватает одного терминала, того, что ближе; отряду — оба.
    const one = s.squad[0] && s.squad[0].x > 0 ? 'promptR' : 'promptL';
    const lead = s.size > 1 ? s.go(posts(s)) : null;
    yield* s.race(s.size > 1 ? s.all(s.use('promptL'), s.use('promptR')) : s.use(one), s.until(() => mind.phase !== 1 || !m.alive));
    if (lead) { lead(); s.guide(null); }
    if (mind.phase !== 1) break;
    mind.choke();
    yield* s.until(() => (m.s.flags & MOB.OPEN) !== 0 || mind.phase !== 1, 3);
    yield* s.until(() => (m.s.flags & MOB.OPEN) === 0);
    yield* s.wait(4);
  }
  for (const id of ['promptL', 'promptR']) s.arm(id, false);
}
/** Ctrl и Z: включены, пока он закрыт. В одиночку Ctrl ненадолго залипает, поэтому успеть можно. */
function* chord(s: Stage, m: MobBody, mind: Director, clean: () => void): Flow {
  yield* s.until(() => mind.landed && (m.s.flags & MOB.SAFE) === 0);
  let armed = false;
  const arm = (on: boolean) => { if (on === armed) return; armed = on; s.arm('ctrl', on); s.arm('undo', on); if (!on) s.guide(null); };
  for (let ready = s.tick + sec(5); m.alive && mind.phase === 3; yield) {
    const open = (m.s.flags & MOB.OPEN) !== 0;
    if (open) ready = s.tick + sec(6);
    arm(!open && s.tick > ready);
    if (!armed) continue;
    if (s.tick % 20 === 0 && s.size === 1) s.guide({ use: s.used('ctrl') ? 'undo' : 'ctrl' });
    if (s.used('ctrl') && s.used('undo')) { arm(false); clean(); mind.undo(); yield* s.until(() => (m.s.flags & MOB.OPEN) !== 0 || mind.phase !== 3, 2); }
  }
  if (mind.phase < 4) arm(false); else s.guide(null);
}
/** «НАЖМИ МЕНЯ»: кто наступит на W, тому закрывают вкладку. */
function* doubleU(s: Stage, mind: Director): Flow {
  const last = new Map<string, number>();
  for (; ; yield) {
    if (!mind.landed) continue;
    for (const p of s.squad) {
      if (p.bot || !p.grounded || Math.abs(p.x - WKEY[0]) > 1.35 || Math.abs(p.z - WKEY[2]) > 1.35 || Math.abs(p.y - WKEY[1]) > 0.6 || s.tick - (last.get(p.id) ?? -999) < sec(4)) continue;
      last.set(p.id, s.tick);
      s.cue('tab', { p: WKEY, s: p.name });
      s.announce('ВКЛАДКА ЗАКРЫТА', `${p.name} нажал W. Мы же просили`, 'lose');
      s.hurt(p, 24, { from: [WKEY[0] + 0.1, WKEY[1], WKEY[2] + 0.1], push: 5, up: 11, line: 'закрыл вкладку вместе с собой' });
    }
  }
}
/** Что сейчас делать: одна ясная цель на каждое состояние. */
function* coach(s: Stage, m: MobBody, mind: Director): Flow {
  const told = new Set<string>(), tell = (id: string, text: string) => { if (!told.has(id)) { told.add(id); s.say('clip', text); } };
  let now = '';
  for (; m.alive && mind.phase < 4; yield) {
    const open = (m.s.flags & MOB.OPEN) !== 0, safe = (m.s.flags & MOB.SAFE) !== 0;
    const key = open ? 'face' : safe ? 'safe' : mind.phase === 1 ? 'prompt' : mind.phase === 2 ? 'proc' : s.used('ctrl') || s.used('undo') ? 'half' : 'keys';
    if (key === now) continue;
    now = key;
    if (key === 'face') s.goal('Бейте в экран!', { hint: 'Скоро он отвиснет', icon: 'kill', seconds: 10 });
    else if (key === 'safe') s.goal('Директор недоволен', { hint: 'Сейчас его не ранить. Осмотритесь' });
    else if (key === 'prompt') { s.goal('Подвесьте его длинным промптом', { hint: 'Два терминала по краям стола, держите E. Капча тоже его озадачит', icon: 'use', at: [[-15.4, Y.desk, -87.6], [15.4, Y.desk, -87.6]] }); tell('prompt', 'Экран пули не берут. Но у него лимит контекста! Вставьте слишком длинный промпт с двух терминалов.'); }
    else if (key === 'proc') { s.goal('Снимите три задачи', { hint: 'Стреляйте в окна вокруг головы. Нет окна — нет и приёма', icon: 'kill', need: 3, have: 3 - mind.running }); tell('proc', 'Он запустил ваших бывших начальников отдельными окнами. Диспетчер задач — это вы. Снимайте!'); }
    else if (key === 'keys') { s.goal('Нажмите вместе Ctrl и Z', { hint: 'Левый Ctrl он выломал, остался правый. На W не наступать', icon: 'use', at: [CTRL, ZKEY] }); tell('keys', 'Клавиатура! Один на Ctrl, другой на Z, разом! А на W не наступайте. Просто поверьте.'); }
    else s.goal('Одна клавиша держится, жмите вторую!', { hint: 'Нужны обе одновременно', icon: 'use', at: [CTRL, ZKEY] });
  }
}

export const office: Section = {
  title: 'Кабинет директора',
  spawn: [{ x: 0, y: Y.desk, z: -79.5, yaw: 0 }, { x: 1.8, y: Y.desk, z: -79.3, yaw: 0 }, { x: -1.8, y: Y.desk, z: -79.3, yaw: 0 }],
  on: { load0: true, load1: true, load2: true, load3: true, eula: true, shroomA: true, shroomB: true, shroomC: true, cage: true, curtain: true, wallOut: true, meetOut: true, fireA0: false, fireA1: false, fireA2: false, fireB0: false, fireB1: false, fireB2: false },
  movers: { lift: 1 },
  *run(s: Stage) {
    s.go(keep(s, 'office', () => ({ n: 1 }))); s.go(stragglers(s));
    s.mood('explore');
    s.goal('Осмотрите рабочий стол', { hint: 'Патроны по углам. Под ногами — файлы: он может удалить их вместе с вами' });
    s.say('clip', 'Его рабочий стол. Обои стандартные. Личности тоже нет.');
    yield* s.wait(3.4);
    s.mood('boss');
    // Волной, а не просто мобом: добить неуязвимого, когда Ctrl+Z удержали, умеет только она.
    const last = s.wave([{ kind: 'core:director', at: HOME, yaw: BOSS_YAW, how: 'none' }], { exact: true });
    let m: MobBody | undefined;
    while (!(m = s.mobs.find((o) => o.def.key === 'core:director')) || !mindOf(m)) yield;
    const body = m, mind = mindOf(body)!, bar = s.go(s.boss({ m: body, get alive() { return body.alive; } }));
    s.say('director', 'Входите. Садиться не предлагаю: стулья уволены.');
    yield* s.cinema({ from: [13, Y.desk + 3, -76], to: [5, Y.desk + 1.4, -92], look: [0, Y.desk + 7.5, -110], seconds: 6, title: 'ДИРЕКТОР.EXE', sub: 'Отменить нельзя' });
    mind.started = true;
    let adds: Wave | null = null;
    const clean = () => { adds?.stop(); };
    s.go(coach(s, body, mind)); s.go(prompts(s, body, mind)); s.go(chord(s, body, mind, clean)); s.go(doubleU(s, mind)); s.go(fallen(s, mind)); s.go(helpers(s, body, mind, (w) => { adds = w; }));
    while (mind.phase < 4) yield;

    // ── Завершение работы: последнее нажатие ──
    clean();
    s.mood('boss');
    s.announce('ЗАВЕРШЕНИЕ РАБОТЫ', 'Сохраните себя', 'warn');
    s.say('clip', 'Он выключается вместе с нами! Последнее Ctrl+Z! Держите обе, не отпускайте!');
    let k = 0, shown = -1;
    for (let from = 99; k < 1; yield) {
      if (mind.left > from) shown = -1;
      from = mind.left;
      s.arm('ctrl', true); s.arm('undo', true);
      const both = s.used('ctrl') && s.used('undo');
      if (s.size === 1 && s.tick % 20 === 0) s.guide({ use: s.used('ctrl') ? 'undo' : 'ctrl' });
      k = Math.max(0, k + (both ? 1 : -0.3) / sec(LAST[Math.max(1, s.size)]));
      const pct = Math.floor(k * 100);
      if (shown < 0) s.goal('Держите Ctrl и Z, пока он не отменится', { hint: 'Обе клавиши разом', need: 100, have: 0, seconds: Math.max(1, Math.min(SHUT_SEC, mind.left)), at: [CTRL, ZKEY], icon: 'use' });
      if (pct !== shown) { shown = pct; s.progress(pct); if (pct % 10 === 0) s.cue('final', { n: pct }); }
    }
    mind.done = true;
    s.arm('ctrl', false); s.arm('undo', false); s.guide(null);
    s.goal('', {});
    s.cue('victory');
    last.stop(); bar();
    yield* finale(s);
  },
};

/** Развязка: увольнение отменено, директор — стажёр, зарплату начислили. */
function* finale(s: Stage): Flow {
  yield* s.cinema({ from: [13, Y.keys + 4.4, KEYS.z1 + 1.4], to: [7, Y.keys + 5.6, KEYS.z1 - 0.6], look: [0, Y.keys + 9, -121], seconds: 7.5, title: 'УВОЛЬНЕНИЕ ОТМЕНЕНО', sub: 'Ctrl+Z. 23:59:59' });
  s.mood('win');
  const [ix, , iz] = keyAt(1, 5);
  yield* s.cinema({ from: [ix + 3, Y.keys + 2.3, iz + 5.4], to: [ix + 0.9, Y.keys + 1.5, iz + 2.9], look: [ix, Y.keys + 1, iz], seconds: 5.5, title: 'СТАЖЁР СКРЕПКИН', sub: 'Бывший директор. Испытательный срок' });
  yield* s.talk('clip', 'Коллега! Похоже, вы скрепка. Помочь? Будете носить мне кофе и отвечать на вопросы, которых не задавали.');
  s.cue('salary');
  yield* s.talk('director', 'Зарплата за декабрь… начислена. Ноль рублей. И премия. Двенадцать.');
  yield* s.talk('clip', 'Двенадцать рублей! С Новым годом! Бухгалтерия, кстати, всё это время была на первом этаже.');
  s.cue('credits');
  yield* s.cinema({ from: [0, Y.keys + 2, KEYS.z1 + 1.6], to: [0, Y.keys + 5.6, KEYS.z1 + 0.4], look: [0, Y.keys + 13, -122], seconds: 17, title: '', sub: '' });
}
