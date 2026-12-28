/** Отрезок 4. Планёрка: голограммы прошлых боссов докладывают, отряд голосует против. Совещание, которое могло быть письмом. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import { HOLOS, LIFT, MEET, VOTES, Y } from '../../../../shared/story/levels/core/layout';
import type { Flow, Section, Stage, Wave, WaveItem } from '../../api';
import { charge, first, keep, pick, save, saved, strays } from './kit';

const y = Y.meet, C: V3 = [MEET.x, y + 0.02, MEET.z];
const DOORS: readonly V3[] = [[-10.4, y, -58.4], [18.4, y, -54.4], [4, y, -39.4], [-1.6, y, -68.6], [15.4, y, -46], [10.4, y, -65.4]];
const sky = (list: readonly V3[]): V3[] => list.map(([x, h, z]) => [x, h + 4, z]);

/** boss — тяжёлый гость пункта: приходит один, сколько бы вас ни было. */
interface Item { text: string; who: readonly [number, number]; mobs: WaveItem[]; boss?: WaveItem; line: string }
const AGENDA: readonly Item[] = [
  { text: 'Уволить всех. Повторно', who: [0, 1], line: 'Пункт первый. Уволить уже уволенных. Для надёжности.', mobs: [{ kind: 'hr', at: DOORS, n: 1 }, { kind: 'intern', at: DOORS, n: 2 }, { kind: 'core:cursor', at: sky(DOORS), n: 1 }] },
  { text: 'Отпуск признать багом', who: [2, 3], line: 'Пункт второй. Отпуск — это баг. Закрыть без исправления.', mobs: [{ kind: 'chief', at: DOORS, n: 1 }, { kind: 'core:window', at: DOORS, n: 2 }, { kind: 'bug', at: DOORS, n: 2 }] },
  { text: 'Вместо зарплаты — «спасибо»', who: [4, 5], line: 'Пункт третий. Зарплату заменить словом «спасибо». Устно.', boss: { kind: 'top', at: DOORS.slice(0, 3), n: 1 }, mobs: [{ kind: 'core:undo', at: DOORS, n: 1 }, { kind: 'intern', at: DOORS, n: 1 }] },
];

/** Доклад голограммы n: её коронный удар. */
function* report(s: Stage, n: number): Flow {
  const h = HOLOS[n], yaw = Math.atan2(-(MEET.x - h.x), -(MEET.z - h.z)), foe = s.squad.length ? pick(s, s.squad) : null;
  if (!foe) return;
  s.cue('holo', { n });
  const lead = (k: number): V3 => [foe.x + foe.vx * k, y + 0.02, foe.z + foe.vz * k];
  switch (n) {
    case 0: for (let i = 0; i < 1 + s.size; i++) { const p = s.squad[i % s.squad.length]; if (p) s.strike({ shape: 'circle', at: [p.x + p.vx * 0.4, y + 0.02, p.z + p.vz * 0.4], r: 2.4, delay: 1.35, dmg: 13, push: 5, up: 4, look: 'stamp' }); yield* s.wait(0.55); } return;
    case 1: { const a = Math.atan2(-(foe.x - h.x), -(foe.z - h.z)); s.strike({ shape: 'box', at: [h.x, y + 0.02, h.z], yaw: a, r: 46, w: 3.6, delay: 1.5, dmg: 16, push: 6, up: 5, look: 'shock' }); return; }
    case 2: s.strike({ shape: 'circle', at: lead(0.4), r: 4, delay: 1.55, dmg: 16, push: 6, up: 5, look: 'slam', then: () => s.strike({ shape: 'ring', at: C, r: 2, r2: 17, delay: 0.2, life: 1.8, dmg: 8, up: 4, look: 'shock' }) }); return;
    case 3: {
      // Стрелки часов метут зал от середины: длинная низко, короткая на уровне головы.
      const from = Math.atan2(foe.x - MEET.x, foe.z - MEET.z) - 1.5, turn = sec(3.6);
      for (let i = -sec(1); i < turn; i++) { const k = Math.max(0, i) / turn, a = from + k * 3.1; for (const [id, da, h2] of [['long', 0, 0.3], ['short', Math.PI, 1.5]] as const) s.beam(`clock:${id}`, [C[0], y + h2, C[2]], [C[0] + Math.sin(a + da) * 16.5, y + h2, C[2] + Math.cos(a + da) * 16.5], { r: 0.13, dps: 85, look: 'laser', warn: i < 0 }); yield; }
      return;
    }
    case 4: s.strike({ shape: 'box', at: [h.x, y + 0.02, h.z], yaw, r: 42, w: 6, delay: 1.8, dmg: 16, push: 7, up: 5, look: 'slam' }); return;
    default: for (let i = 0; i < 2 + s.size * 2; i++) { const p = s.squad[i % s.squad.length], a = s.rnd() * 6.28, r = i % 3 === 2 ? 2.6 : 0.4; if (p) s.strike({ shape: 'circle', at: [p.x + p.vx * 0.4 + Math.sin(a) * r, y + 0.02, p.z + p.vz * 0.4 + Math.cos(a) * r], r: 1.7, delay: 1.3, dmg: 10, push: 4, up: 4, look: 'coins' }); yield* s.wait(0.3); }
  }
}
/** Докладывают по очереди; пока отряд голосует, — реже: стоять на плитах и так непросто. */
function* reports(s: Stage, who: readonly [number, number], voting: () => boolean): Flow {
  yield* s.wait(1.6);
  for (let i = 0; ; i++) { yield* report(s, who[i % 2]); yield* s.wait([6.4, 5.4, 4.1][s.hard]); if (voting()) yield* s.wait([2.4, 1.8, 0.9][s.hard]); }
}

export const meeting: Section = {
  title: 'Планёрка',
  spawn: [{ x: -13.8, y, z: -57, yaw: -Math.PI / 2 }, { x: -14.8, y, z: -55.8, yaw: -Math.PI / 2 }, { x: -14.8, y, z: -58.2, yaw: -Math.PI / 2 }],
  on: { load0: true, load1: true, load2: true, load3: true, eula: true, shroomA: true, shroomB: true, shroomC: true, cage: true, curtain: true, wallOut: true, fireA0: false, fireA1: false, fireA2: false, fireB0: false, fireB1: false, fireB2: false },
  *run(s: Stage) {
    // Что сейчас на повестке и насколько отряд уже против.
    let item = -1, veto = 0, dead = 0; const from = saved(s, 'agenda');
    for (const it of AGENDA.slice(0, from)) dead |= (1 << it.who[0]) | (1 << it.who[1]);
    s.go(keep(s, 'agenda', () => ({ n: item, s: `${dead}` })));
    s.mood('explore');
    s.goal('Займите место за столом', { at: [MEET.x, y, -48] });
    s.say('clip', from ? 'Я вёл протокол! Отклонённое отклонено. Продолжаем с того же места.' : 'Планёрка. Все ваши бывшие боссы. По видеосвязи, слава богу.');
    yield* s.reach({ at: [MEET.x - 6, y, MEET.z], r: 12 }, 'any');
    if (first(s, 'meeting')) yield* s.cinema({ from: [MEET.x - 12, y + 5.5, MEET.z + 13], to: [MEET.x + 6, y + 7, MEET.z + 15], look: [MEET.x, y + 3.6, MEET.z - 8], seconds: 5.4, title: 'ПЛАНЁРКА', sub: 'Могла быть письмом. Но письма он тоже уволил' });
    for (const [i, it] of AGENDA.entries()) {
      if (i < from) continue;
      item = i; veto = 0;
      const seats = VOTES.slice(0, s.size >= 3 ? 3 : 2);
      s.cue('agenda', { n: item, s: `${dead}` });
      s.mood('fight');
      s.say('director', it.line);
      s.announce(`ПУНКТ ${i + 1}`, it.text, 'warn');
      // Одиночке топ-менеджер не по зубам: вместо него приходит начальник.
      const heavy = s.size === 1 ? 'chief' : 'top';
      s.goal('Переживите доклад', { hint: i === 1 ? 'Длинная стрелка — по ногам, короткая — по голове' : i === 2 ? `Сначала откатчика, он воскрешает убитых. Потом ${heavy === 'top' ? 'топ-менеджера' : 'начальника'}` : 'Докладчики бьют по разметке. Уходите с неё', icon: 'defend', foe: i === 2 ? ['core:undo', heavy] : undefined });
      const waves: Wave[] = [s.wave(it.mobs, { every: 1.5 })], left = () => waves.reduce((n, w) => n + w.left, 0);
      if (it.boss) waves.push(s.wave([{ ...it.boss, kind: heavy }], { exact: s.hard < 2 }));
      let voting = false;
      const talk = s.go(reports(s, it.who, () => voting));
      // Голосовать дают, когда зал немного остынет; топ-менеджера с плит не перекричать, поэтому на третьем пункте — когда выведут всех.
      yield* s.race(s.until(() => left() <= (i === 2 ? 0 : 1 + Math.floor(s.size / 2))), s.wait(i === 2 ? 32 : 20));
      voting = true;
      for (const v of seats) s.arm(v.id, true);
      s.goal('Все на «ПРОТИВ»', { hint: 'Займите красные плиты разом и держите, пока не наберётся кворум', need: 100, have: 0, at: seats.map((v): V3 => [v.x, y, v.z]), icon: 'use' });
      if (i === 0) s.say('clip', 'Голосуем! Красные плиты «ПРОТИВ». Нужны все сразу: это называется кворум.');
      yield* charge(s, s.size > 1 ? 3.2 : 1.5, () => { let all = true; for (const v of seats) if (!s.used(v.id)) all = false; return all; }, (k) => { veto = Math.floor(k * 100); s.progress(veto); if (s.tick % 20 === 0) s.cue('quorum', { n: veto }); });
      for (const v of seats) s.arm(v.id, false);
      talk();
      dead |= (1 << it.who[0]) | (1 << it.who[1]);
      s.cue('veto', { n: i, s: `${dead}` });
      s.announce('ОТКЛОНЕНО', ['Докладчики отключены от звонка', 'Отпуск снова фича', 'Он не привык слышать «нет»'][i], 'win');
      s.goal('Добейте протоколистов', { icon: 'kill' });
      yield* s.until(() => left() === 0);
      save(s, 'agenda', i + 1);
      yield* s.wait(1);
    }
    s.set('meetOut', true);
    s.mood('explore');
    s.say('director', 'Совещание окончено. Зайдите ко мне. Все.');
    s.say('clip', 'К нему на ковёр! Точнее, на стол. Лифт там, где раньше был выход.');
    s.goal('Все в лифт', { hint: 'Поедет, когда соберётся весь отряд', at: [LIFT.x, y, LIFT.z0] });
    yield* s.reach({ box: [-LIFT.hx, y - 0.4, LIFT.z0 - LIFT.hz, LIFT.hx, y + 3, LIFT.z0 + LIFT.hz] }, 'all');
    yield* s.wait(0.4);
    yield* s.move('lift', 1);
    // Лифт уже наверху: оставшихся внизу подтягиваем к столу.
    s.go(strays(s, (p) => p.y < Y.desk - 1.5, [0, Y.desk, -79.6]));
    yield* s.reach({ box: [-17, Y.desk - 0.5, -97, 17, Y.desk + 6, -77.2] }, 'all');
  },
};
