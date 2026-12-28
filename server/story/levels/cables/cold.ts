/** Отрезок 4. Холодный зал: батареи в ядро, замерзающий пол и подарок на колёсах. */
import { DECKS, SPAWNS, Y, spot } from '../../../../shared/story/levels/cables/spots';
import type { Flow, Section, Stage } from '../../api';
import { herd } from './herd';

const FREEZER = { box: [15, 17.5, -14.4, 22, 21, -8] } as const;
/** Полосы пола вдоль зала: мороз идёт через одну. */
const LANES = [-32.4, -26.2, -20, -13.8] as const, LANE = 5.6;

/** Волны холода, пока ядро не запущено: разметка на полосах, потом лёд. */
function* frost(s: Stage, done: () => boolean): Flow {
  // Одиночке сначала дают осмотреться и отбиться.
  yield* s.wait(s.size === 1 ? 17 : 9);
  for (let n = 0; !done(); n++) {
    if (n === 0) s.say('clip', 'Система охлаждения не отличает вас от сервера. Сойдите с белых полос!');
    for (const i of [n % 2, (n % 2) + 2]) s.strike({ shape: 'box', at: [15.4, Y.cold, LANES[i]], yaw: -Math.PI / 2, r: 41, w: LANE, delay: 2.6, dmg: s.size === 1 ? 8 : 11, look: 'ice', then: () => { for (const p of s.squad) if (p.y < 20 && p.x > 15 && p.x < 57 && Math.abs(p.z - LANES[i]) < LANE / 2) p.slowT = Math.max(p.slowT, 110); } });
    yield* s.wait(2.6);
    s.cue('frost', { n });
    yield* s.wait(6.5 - s.hard);
  }
}

export const cold: Section = {
  title: 'Холодный зал', spawn: SPAWNS.cold, on: { fanLow: true, fanHigh: true },
  *run(s) {
    const need = s.size > 1 ? 3 : 2, cells = [['bat1', 'slot1'], ['bat2', 'slot2'], ['bat3', 'slot3']].slice(0, need);
    s.mood('explore'); s.cue('cell', { n: 0 });
    s.goal('Согреться', { hint: 'Припасы в шлюзе. Дальше будет холодно', at: spot(60, Y.cold, -16) });
    yield* s.talk('clip', 'Минус сорок и сквозняк. Хладагент отсюда — единственное, что берёт червя: старый код от холода тупит.');
    s.set('hall', true);
    let have = 0;
    s.go(frost(s, () => have >= need));
    s.goal('Запустить ядро холода', { need, hint: `Батареи: одна у стены, одна на антресоли${need > 2 ? ', одна в морозилке' : ''}. ${s.size > 1 ? 'С батареей не стреляют — прикрывайте' : 'С батареей не постреляешь: сперва расчисти дорогу'}`, icon: 'item' });
    const guard = s.wave([{ kind: 'chatbot', n: 2, at: [[24, Y.cold, -22], [44, Y.cold, -30], [40, Y.mezz, -34]] }, { kind: 'virus', n: 2, at: [[45, Y.cold, -22], [29, Y.cold, -12]], how: 'drop' }], { every: s.size === 1 ? 2.6 : 1.4 });
    s.mood('fight'); s.go(herd(s, { y: Y.cold, air: [43, Y.cold + 4, -21] }));

    if (need > 2) s.go((function* (): Flow { yield* s.wait(15); if (!s.used('bat3')) s.say('clip', 'Третья батарея в морозилке. Один стоит на плите и держит дверь, второй бежит внутрь. Главное — не перепутать, кто где.'); })());
    // Дверь морозилки открыта, только пока кто-то стоит на плите; батарею вынесли — примерзает открытой.
    if (need > 2) s.go((function* (): Flow {
      s.arm('thaw', true);
      let open = false;
      // Оба зашли внутрь, а держать некому: через шесть секунд дверь сжалится сама.
      for (let shut = 0; !s.used('bat3'); yield) {
        shut = !open && s.inside(FREEZER).length ? shut + 1 : 0;
        const want = s.used('thaw') || shut > 360;
        if (want === open) continue;
        open = want; s.set('freezer', open);
        if (open && shut > 360) { s.say('director', 'Сотрудники заперлись в холодильнике. Выпускаю: труп работать не сможет.'); yield* s.wait(5); }
      }
      s.set('freezer', true); s.arm('thaw', false);
      s.say('clip', 'Дверь примёрзла открытой. Хоть что-то здесь работает как надо.');
    })());
    const load = function* (slot: string): Flow {
      yield* s.use(slot);
      have++; s.progress(have); s.cue('cell', { n: have });
      if (have === 1) { s.say('clip', 'Ядро проснулось. Ядро недовольно. Несите ещё.'); s.wave([{ kind: 'drone', n: 2, at: [[20, 23, -22], [52, 23, -30]] }, { kind: 'cables:cord', n: 2, at: [[17, Y.cold, -30], [54, Y.cold, -10.6]] }], { every: 2 }); }
      if (have === 2) s.go(gift());
    };
    let given = false;
    const gift = function* (): Flow {
      s.say('director', 'Уважаемые гости. В честь праздника корпорация дарит вам подарок. Распишитесь.');
      yield* s.wait(2.2);
      s.set('gift', true); s.cue('gift');
      s.wave([{ kind: 'trojan', n: 1, at: [40, Y.cold, -4.8], yaw: 0, how: 'door' }], { exact: true });
      given = true;
      s.wave([{ kind: 'chatbot', n: 1, at: [[22, Y.mezz, -34], [50, Y.mezz, -34]] }, { kind: 'bug', n: 3, at: [[53, Y.cold, -33.6], [18, Y.cold, -30]] }], { every: 2 });
      yield* s.wait(2.4);
      s.say('clip', 'О, лошадка! Не берите. Никогда не берите лошадку.');
    };
    for (const [bat] of cells) s.arm(bat, true);
    yield* s.all(...cells.map(([, slot]) => load(slot)));

    s.cue('core');
    s.say('clip', 'Ядро гудит! Хладагент пошёл по трубам к арене. Осталось добить подарок.');
    s.goal('Вернуть подарок отправителю', { icon: 'kill' });
    yield* guard.cleared();
    // Подарок выезжает с задержкой: без проверки быстрая одиночка уходила раньше, чем он появится.
    yield* s.until(() => given && s.mobs.every((m) => m.def.key !== 'trojan'));
    yield* s.until(() => s.mobs.length === 0, 25);

    s.mood('explore');
    s.set('exit', true); s.set('cold', true);
    s.goal('На кабель — к тому берегу', { hint: 'Последний. Обратного билета нет', at: spot(7, Y.cold + 1, -22) });
    s.go((function* () { yield* s.until(() => s.squad.some((p) => p.ride > 0 && p.x < 5.6)); s.cue('worm', { n: 3 }); })());
    const deck = { box: [DECKS[0].x - 4, Y.arena - 0.5, DECKS[0].z - 4, DECKS[0].x + 4, Y.arena + 4, DECKS[0].z + 4] } as const;
    yield* s.reach(deck, 'any');
    s.goal('Тихо. Он спит', { hint: 'Дождись своих', at: spot(DECKS[0].x, Y.arena, DECKS[0].z) });
    // Собираемся по всей арене: кто уже катается по её кабелям, того назад не дёргаем. Середина ящика — на первой площадке.
    s.guide({ go: spot(DECKS[0].x, Y.arena, DECKS[0].z) });
    yield* s.reach({ box: [-76, Y.arena - 0.5, -40, 2, Y.arena + 1.6, 4] });
  },
};
