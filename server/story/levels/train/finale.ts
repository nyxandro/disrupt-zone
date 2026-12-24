/** Арена перед локомотивом: бой с Дедлайном и стрелка в следующий квартал. */
import type { V3 } from '../../../../shared/protocol';
import { BX, RAILTOP, SKY } from '../../../../shared/story/levels/train/layout';
import { BIG, DL, YAW, valveAt } from '../../../../shared/story/levels/train/deadline';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import type { Flow, MobBody, Section, Stage } from '../../api';
import { mindOf, resumed } from './deadline';
import { fling, light } from './knock';
import { rally } from './roofs';

const ADDS: readonly V3[] = [[-3, 0, -72], [3, 0, -88], [-3, 0, -97], [1.2, 0, -75.4]];

const SPAWN = [{ x: 1.2, y: 0, z: -88.4, yaw: 0.6 }, { x: 2.6, y: 0, z: -89.6, yaw: 0.6 }, { x: -0.4, y: 0, z: -90, yaw: 0.6 }] as const;

function* deadline(s: Stage): Flow {
  // Соседний состав сейчас уйдёт: кто остался в нём, того забираем.
  rally(s, (x) => x > SKY.x[0], SPAWN);
  s.set('skyA', false); s.set('skyB', false);
  // На повторе вступление уже видели: сразу к делу.
  const again = resumed(s);
  if (!again) {
    s.mood('explore');
    s.goal('Осмотритесь: впереди локомотив', { hint: 'Патроны справа у борта. Рядом стоит пушка' });
    s.say('clip', 'Локомотив! Осталось дойти, забрать ведомость и… вы тоже слышите тиканье?');
    yield* s.wait(4.5);
  }
  s.mood('boss');
  // Волной, а не просто мобом: добить неуязвимого, когда переведут стрелку, умеет только она.
  const last = s.wave([{ kind: 'train:deadline', at: [BX, RAILTOP, 44], yaw: YAW, how: 'none' }], { exact: true });
  let m: MobBody | undefined;
  while (!(m = s.mobs.find((o) => o.def.key === 'train:deadline'))) yield;
  const body = m, end = s.go(s.boss({ m: body, get alive() { return body.alive; } }));
  if (!again) s.say('deadline', 'Кто-то… просил… СРОЧНО?!');
  while (!mindOf(body)?.here) yield;
  if (!again) yield* s.cinema({ from: [3.6, 2.2, -64], to: [2.4, 1.7, -90], look: [BX + 3, 7.6, -82], seconds: 5, title: 'ДЕДЛАЙН', sub: 'Он всегда ближе, чем кажется' });
  const mind = mindOf(body)!;
  mind.started = true;
  s.go(coach(s, body)); s.go(adds(s, body));
  while (!mind.done) yield;
  s.set('burnA', false); s.set('burnB', false);
  s.cue('switch');
  s.goal('', {});
  last.stop(); end();
  const z = Math.max(-100, body.s.z - 20);
  yield* s.cinema({ from: [2.8, 2.6, z], to: [3.6, 4.8, z + 6], look: [BX - 3, 6.6, body.s.z + 5], seconds: 7, title: 'СТРЕЛКА ПЕРЕВЕДЕНА', sub: 'Дедлайн уехал в следующий квартал' });
  s.mood('win');
  // Без Дедлайна попутчикам тут делать нечего: увольняются все разом.
  for (const q of s.mobs) if (light(q)) fling(s, q, [q.s.x < 0 ? -7 : 7, 6, 3]);
  yield* s.talk('clip', 'Дедлайн перенесён на первый квартал. Так с ними и надо.');
  yield* s.talk('director', 'Релиз прибыл по расписанию. Зарплатная ведомость отправлена инвесторам. Для вдохновения.');
  yield* s.talk('clip', 'Бухгалтерия, оказывается, на следующем этаже. В банке. С рулеткой.');
}

/** Подсказки по ходу боя: что сейчас делать, сразу видно в цели. Он же заряжает и стреляет из пушки. */
function* coach(s: Stage, m: MobBody): Flow {
  let now = '', stop: (() => void) | null = null, told = false;
  const gun = (on: boolean) => {
    for (const id of ['coalA', 'coalB', 'gun']) { s.reset(id); if (id !== 'gun') s.arm(id, on && (id !== 'coalA' || mind.phase < 3)); }
    stop?.(); stop = null;
    if (on) stop = s.go(s.use('gun')); else s.arm('gun', false);
  };
  const mind = mindOf(m)!;
  for (; m.alive; yield) {
    const open = (m.s.flags & MOB.OPEN) !== 0, safe = (m.s.flags & MOB.SAFE) !== 0;
    if (mind.phase >= 4) { if (stop) gun(false); return; }
    // Пушка нужна со второй фазы: клапанов во второй нет вовсе, в третьей — что успеется раньше.
    const want = !open && !safe && mind.phase >= 2;
    if (want && !stop) gun(true);
    if (!want && stop) gun(false);
    if (stop && s.used('gun')) {
      gun(false);
      s.cue('gun', { p: [m.s.x + 3, 10.5, m.s.z] }); s.emote(m, 'gunned');
      mind.struck();
    }
    const act = m.s.act, key = open ? 'face' : safe ? 'safe' : act === DL.PRESSURE ? 'valve' : mind.phase >= 2 ? 'gun' : act === DL.SWEEP ? 'hands' : 'dodge';
    if (key === 'valve') {
      // Метки висят на самих клапанах и гаснут вместе с ними: видно, куда ещё стрелять.
      const left = [0, 1, 2].filter((n) => (Math.round(m.s.p7) >> n) & 1), k = `valve${left.join('')}`;
      if (k !== now && left.length) { now = k; s.goal('Отстрелите три клапана', { hint: 'Не успеете — будет выхлоп: перепрыгните волну. Вода и моча сбивают пар', need: 3, have: 3 - left.length, icon: 'kill', at: left.map((n) => { const v = valveAt(n, 0, { x: 0, y: 0, z: 0 }); return mobPoint(m.s, v.x * BIG, (v.y + 0.9) * BIG, v.z * BIG); }) }); }
      continue;
    }
    if (key === now) continue;
    now = key;
    if (key === 'face') s.goal('Бейте в циферблат!', { hint: 'Стекло скоро вставят обратно', icon: 'kill' });
    else if (key === 'gun') { s.goal('Зарядите пушку фичей', { hint: 'Фича лежит у ящиков справа: взять на E и донести до пушки', icon: 'item' }); if (!told) { told = true; s.say('clip', 'Клапаны он закрыл. Но рядом пушка, а в ящиках — фичи, которых никто не просил. Заряжайте!'); } }
    else if (key === 'hands') s.goal('Голубая стрелка — присядь, красная — прыгай', { hint: 'Минутная метёт на уровне головы, часовая — по ногам' });
    else if (key === 'dodge') s.goal('Держитесь: стекло пулями не взять', { hint: 'Уходите с разметки. Скоро он наберёт пар' });
    else s.goal('Дедлайн звереет', { hint: 'Ранить его сейчас нельзя' });
  }
}

/** Попутчики: с каждой фазой спрыгивают новые. */
function* adds(s: Stage, m: MobBody): Flow {
  const mind = mindOf(m)!;
  for (; m.alive && mind.phase < 4;) {
    yield* s.wait((mind.phase === 1 ? 20 : 16) * (s.size === 1 ? 1.7 : 1));
    if (!m.alive || mind.phase >= 4) return;
    const w = s.wave(mind.phase === 1 ? [{ kind: 'intern', at: ADDS, n: 2, how: 'drop' }] : mind.phase === 2 ? [{ kind: 'intern', at: ADDS, n: 1, how: 'drop' }, { kind: 'bug', at: ADDS, n: 3, how: 'drop' }] : [{ kind: 'bug', at: ADDS.slice(1), n: 3, how: 'drop' }, { kind: 'train:freeze', at: ADDS.slice(1), n: 1, how: 'drop' }], { max: 5 });
    yield* s.race(w.cleared(), s.wait(25));
  }
}

export const FINALE: Section = {
  title: 'Дедлайн', spawn: SPAWN,
  on: { vip: true, vipOut: true, eject: false, skyA: false, skyB: false }, run: deadline,
};
