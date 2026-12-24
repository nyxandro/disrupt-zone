/** Отрезок 5. Арена червя Легаси: выход, бой, гибель. */
import { ARENA, SPAWNS } from '../../../../shared/story/levels/cables/spots';
import { COIL_LENGTH, PATH, WORM } from '../../../../shared/story/levels/cables/worm';
import { MOB } from '../../../../shared/story/mobs';
import type { Flow, MobBody, Section, Stage } from '../../api';
import { wormFrom } from './worm';

const met = new WeakSet<Stage>();
/** Одиночке червь достаётся похудевшим: стрелять в разъёмы и держать рубильник некому, кроме него самого. */
const SOLO_HP = 4600;

/** Выход: пока летит камера, мозги стоят, поэтому червя ведёт сама сцена. */
function* enter(s: Stage, m: MobBody): Flow {
  const again = met.has(s), seconds = again ? 3 : 7;
  met.add(s);
  const film = s.cinema(again
    ? { from: [-35, 16.5, -6.4], to: [-35.8, 13, -9], look: [-46, 18.4, -15.6], seconds, title: 'ЧЕРВЬ ЛЕГАСИ', sub: wormFrom(s).phase > 1 ? 'Восстановлен из бэкапа. С того же места' : 'Снова здравствуйте' }
    : { from: [-33.4, 21.5, -1.6], to: [-35.8, 12.8, -9.2], look: [-46, 18.2, -15.6], seconds, title: 'ЧЕРВЬ ЛЕГАСИ', sub: 'Написан в 1987-м. Документации нет' });
  const p = m.s;
  p.p0 = PATH.COIL; p.p1 = 0; p.p2 = 0.4; p.p3 = 0;
  s.act(m, WORM.RISE); s.emote(m, 'rise');
  for (let t = 0; !film.next().done; t++) {
    const k = t / (seconds * 60);
    p.p1 = Math.min(COIL_LENGTH, (k / 0.62) * COIL_LENGTH); p.p3 = Math.min(1, Math.max(0, (k - 0.42) / 0.2)); p.p2 = 0.4 + Math.sin(k * 5) * 0.12;
    if (t === Math.floor(seconds * 60 * 0.66)) { s.act(m, WORM.ROAR); s.emote(m, 'roar'); }
    p.p4 = k > 0.66 ? Math.max(0, 1 - Math.abs(k - 0.8) * 6) : 0;
    yield;
  }
  p.p4 = 0; s.act(m, WORM.COIL);
}

export const boss: Section = {
  title: 'Червь Легаси', spawn: SPAWNS.boss, on: { hall: true, gift: true, freezer: true, exit: true, cold: true },
  *run(s) {
    s.mood('boss'); s.cue('worm', { n: -1 });
    const ref = s.spawn('cables:worm', [ARENA.x, ARENA.y, ARENA.z], { how: 'none', yaw: 0, ...(s.size === 1 ? { hp: SOLO_HP } : {}) });
    s.flag(ref.m, MOB.SAFE, true);
    ref.m.hp = ref.m.s.hp = Math.ceil(ref.m.s.maxHp * wormFrom(s).left);
    const again = met.has(s);
    yield* enter(s, ref.m);
    s.flag(ref.m, MOB.SAFE, false);
    s.say('legacy', again ? 'ОПЯТЬ. ВЫ. ЧИТАЙТЕ. ЛОГИ. ПРЕЖДЕ. ЧЕМ. ПЕРЕЗАПУСКАТЬ.' : 'КТО. РАЗБУДИЛ. ПРОД. В ПЯТНИЦУ.');
    s.goal('Разобраться с легаси', { icon: 'kill' });
    yield* s.boss(ref);
    for (let i = 0; i < 6; i++) s.set(`zap${i}`, false);
    s.goal('Он обновляется…', { hint: 'Не выключайте компьютер' });
    s.mood('win'); s.cue('dead');
    yield* s.wait(1);
    s.say('legacy', 'Я… БЫЛ… ВАЖНОЙ… ЗАВИСИМОСТЬЮ…');
    yield* s.wait(5.4);
    s.clearMobs();
    yield* s.talk('clip', 'Тридцать восемь лет без единого рестарта. Помянем. И больше его не трогаем: вдруг что-то ещё на нём держалось.');
    yield* s.talk('director', 'Замечен сбой. Зарплатный модуль работал на черве. Декабрь начислить невозможно. Приношу свои извинения. Шутка: не приношу.');
  },
};
