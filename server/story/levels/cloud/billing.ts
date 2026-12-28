/** Центр выставления счетов: три подписки держат выход, отменить их можно только на трёх терминалах в разных концах здания. */
import type { V3 } from '../../../../shared/protocol';
import { BILL, LOCKS } from '../../../../shared/story/levels/cloud/spots';
import type { Flow, Section, Stage, Wave } from '../../api';
import { box, isle, useAll } from './kit';

const { f, f2, top } = BILL;
const HALL: readonly V3[] = [[-3, f, -73], [3.6, f, -73.4], [-4.4, f, -64], [4.6, f, -64.4], [0, f, -61]];
const WEST: readonly V3[] = [[-15.4, f, -74.4], [-13, f, -69.2], [-15.6, f, -63], [-11.6, f, -59.4]], EAST: readonly V3[] = [[14, f, -74.6], [15.6, f, -63.2], [12, f, -68.6], [11.4, f, -63]];
const UP_W: readonly V3[] = [[-14.6, f2, -73], [-14.4, f2, -67.6], [-15, f2, -59.4]], UP_E: readonly V3[] = [[14.6, f2, -75], [15, f2, -66.8], [12.6, f2, -61.4]], GALLERY: readonly V3[] = [[-3, f2, -59], [3, f2, -59.2]];
/** Счета влетают сквозь купол и по пневмопочте. */
const DOME: readonly V3[] = [[-4, top - 2, -70], [4, top - 2, -62], [0, top - 2, -66], [-6, top - 2.4, -62], [6, top - 2.4, -71]];
const inside = box(-18.4, f - 0.4, -77.4, 18.4, top, -57.2);

/** Терминал → засов → чем отвечает удержание. */
const PLANS = [
  { use: 'termA', name: 'БАЗОВЫЙ', line: 'Подписка «Базовый» отменена. Спасибо, что оставались с нами целых четыре минуты.' },
  { use: 'termB', name: 'ПРЕМИУМ', line: 'Подписка «Премиум» отменена. Из неё исключён премиум, осталась подписка.' },
  { use: 'termC', name: 'УЛЬТРА', line: 'Подписка «Ультра» отменена. Вместе с ней отменены выходные.' },
] as const;

function* billing(s: Stage): Flow {
  s.jetpacks(true);
  s.mood('explore'); s.cue('storm', { n: 0 });
  s.set('billIn', true);
  s.say('clip', 'Центр выставления счетов. Выход держат три подписки, которых вы не оформляли. Похоже, вы хотите их отменить. Ха. Ха.');
  s.goal('Войдите в биллинг', { at: [0, f + 1, -59] });
  yield* s.reach(inside, 'any');
  s.mood('fight');
  s.say('director', 'Ваше обращение очень важно для нас. Оставайтесь на линии огня.');
  s.goal('Очистите приёмный зал', { icon: 'kill' });
  const hall = s.wave([{ kind: 'spammer', at: [HALL[0], HALL[1]], n: 1 }, { kind: 'chatbot', at: [...HALL, ...GALLERY], n: 2 }, { kind: 'cloud:invoice', at: DOME, n: 1 }], { every: 1.2 });
  yield* hall.cleared();

  let off = 0;
  const left = new Set<number>([0, 1, 2]), spots = s.level.uses;
  const task = () => s.goal('Отмените три подписки', { hint: 'Терминалы в разных концах. Наверх — по лестнице слева, с облака-батута справа или на джетпаке', need: 3, have: off, icon: 'use', at: [...left].map((n): V3 => { const u = spots.find((x) => x.id === PLANS[n].use)!; return [u.x, u.y + 1, u.z]; }) });
  const waves: Wave[] = [];
  /** Чем настойчивее отменяют, тем настойчивее удерживают. */
  const keep = () => {
    if (off === 1) { s.say('director', 'Мы не хотим вас терять! К вам направлен менеджер по удержанию. Удерживает он обеими руками.'); waves.push(s.wave([{ kind: 'chief', at: [HALL[0], WEST[0]], n: 1 }, { kind: 'chatbot', at: [...WEST, ...EAST], n: 1 }, { kind: 'spammer', at: [...UP_E, ...EAST], n: 1 }], { max: 2 + s.size * 2, every: 2 })); }
    else if (off === 2) { s.say('director', 'Специальное предложение: первый месяц боли бесплатно!'); waves.push(s.wave([{ kind: 'cloud:architect', at: [[0, f2 + 1, -70]], n: 1 }, { kind: 'cloud:invoice', at: DOME, n: 2 }, { kind: 'chatbot', at: [...UP_W, ...HALL], n: 1 }], { max: 2 + s.size * 2, every: 2 })); }
  };
  const cancel = (n: number) => {
    off++; left.delete(n);
    s.set(LOCKS[n].id, true); s.cue('cancel', { n });
    s.say('clip', PLANS[n].line);
    if (left.size) { task(); keep(); } else s.progress(3);
  };
  task();
  const first = s.wave([{ kind: 'chatbot', at: [...WEST, ...UP_E], n: 1 }, { kind: 'cloud:invoice', at: DOME, n: 1 }, { kind: 'drone', at: DOME, n: 1 }], { every: 2.4 });
  yield* useAll(s, PLANS.map((p) => p.use), cancel);
  for (const w of [first, ...waves]) yield* w.cleared();

  s.say('director', 'Подписки отменены. Подписка на отмену подписок оформлена автоматически. Спишем с кита.');
  s.goal('Последняя проверка перед выходом', { hint: 'Начальник бодрит остальных: сперва его', icon: 'kill', foe: 'chief' });
  const last = s.wave([{ kind: 'chief', at: [HALL[1]], n: 1 }, { kind: 'chatbot', at: [HALL[0], HALL[2], HALL[3]], n: 2 }, { kind: 'cloud:invoice', at: DOME, n: 1 }], { every: 1.2 });
  yield* last.cleared();
  s.mood('explore');
  s.set('billOut', true); s.cue('whale', { n: 3 });
  s.say('clip', 'Выход свободен. А что это за тень на террасе? Туча? Тучи не гудят.');
  s.goal('На террасу и к островам впереди', { hint: 'Пропасть широкая: разбег и полный бак', at: [[0, 25.4, -79.6], [0, 28, -101]] });
  // Спешащий мог сесть и на соседний остров арены: годится любой.
  const isles = ['a0', 'a1', 'a2', 'a3', 'a4'].map((id) => isle(id));
  yield* s.race(s.reach(box(-9, 26.4, -110, 9, 34, -92)), s.until(() => s.squad.length > 0 && s.squad.every((p) => p.grounded && isles.some((z) => s.inside(z).includes(p)))));
}

export const BILLING: Section = {
  title: 'Отмена подписки', spawn: [{ x: 0, y: 24, z: -53, yaw: 0 }, { x: 2.2, y: 24, z: -52.8, yaw: 0 }, { x: -2.2, y: 24, z: -52.8, yaw: 0 }], on: { arc: true, tail: false, gust: false }, run: billing,
};
