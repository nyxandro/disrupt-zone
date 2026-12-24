/** Отрезок 3. Файрвол: три рубильника за один заход, потом вынести из карантина клавишу Z и вставить её в порт. */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import { GEAR } from '../../../../shared/sim/step';
import { CAGE, FIRES, PORT, RULES, WALL, Y } from '../../../../shared/story/levels/core/layout';
import type { Section, Stage, WaveItem } from '../../api';
import { chatter, first, keep, save, saved, strays } from './kit';
import { onClouds } from './memory';

const y = Y.wall;
const SANDBOX: readonly V3[] = [[-40.6, y, -24.6], [-19.4, y, -24.2], [-30, y, -28]];
const ISLAND: readonly V3[] = [[-41, y, -42], [-19.4, y, -41.4], [-35.4, y, -40.6], [-24.6, y, -43]];
const FAR: readonly V3[] = [[-38.4, y, -58.8], [-22, y, -58.8], [-41.4, y, -52.4], [-19.6, y, -57]];
/** Секунд от первого рубильника до последнего: чем меньше отряд, тем больше. */
const WINDOW = [0, 48, 36, 27] as const;
const EASE = [1.3, 1, 0.9] as const;

export const firewall: Section = {
  title: 'Файрвол',
  spawn: [{ x: -31, y, z: -22.6, yaw: 0 }, { x: -29.4, y, z: -23, yaw: 0 }, { x: -32.6, y, z: -23, yaw: 0 }],
  on: { load0: true, load1: true, load2: true, load3: true, eula: true, shroomA: true, shroomB: true, shroomC: true },
  *run(s: Stage) {
    // Правила уже отключали: погибший отряд начинает сразу у открытой клетки.
    const again = saved(s, 'rules') > 0, lit = new Set<number>(again ? RULES.map((_, i) => i) : []);
    s.go(keep(s, 'rules', () => ({ n: [...lit].reduce((b, i) => b | (1 << i), 0) })));
    s.jetpacks(false);
    s.go(strays(s, onClouds, [-31, y, -23.6]));
    s.mood('explore');
    if (first(s, 'firewall')) yield* s.cinema({ from: [-30, y + 9.5, -23], to: [-30, y + 7, -33], look: [-30, y + 1, -46], seconds: 4.8, title: 'ФАЙРВОЛ', sub: 'Правило 1: никого. Правило 2: ни за что. Правило 3: см. правило 1' });
    if (!again) s.say('clip', 'Видите клетку за огнём? В карантине — клавиша Z. Он её выломал, чтобы никто ничего не отменил!');

    // ── Три правила ──
    const span = WINDOW[Math.max(1, Math.min(3, s.size))] * EASE[s.hard];
    const ask = () => s.goal('Отключите три правила за один заход', { hint: `От первого рубильника до последнего — ${Math.round(span)} секунд. Два на балконах, один за огнём`, need: 3, have: 0, icon: 'use' });
    const patrol = again ? null : s.wave([{ kind: 'chatbot', at: ISLAND, n: 1 }, { kind: 'core:window', at: SANDBOX, n: 1 }, { kind: 'virus', at: SANDBOX, n: 2 }, { kind: 'core:cursor', at: SANDBOX.map(([x, h, z]): V3 => [x, h + 4, z]), n: 1 }], { every: 1.6 });
    if (!again) { ask(); s.mood('fight'); for (const r of RULES) s.arm(r.id, true); }
    let since = 0, tries = 0;
    while (lit.size < RULES.length) {
      RULES.forEach((r, i) => {
        if (lit.has(i) || !s.used(r.id)) return;
        lit.add(i); s.arm(r.id, false);
        s.cue('rule', { n: i, p: [r.x, r.y, r.z] });
        if (lit.size === 1) { since = s.tick; s.goal('Остальные рубильники, быстро!', { hint: 'Не успеете — правила включатся обратно', need: 3, have: 1, seconds: span, icon: 'use' }); if (!tries) s.say('director', 'Кто-то трогает мои правила. Перезагружу через полминуты.'); }
        s.progress(lit.size);
      });
      if (lit.size && lit.size < RULES.length && s.tick - since > sec(span)) {
        lit.clear(); tries++;
        s.cue('relock');
        s.announce('ПРАВИЛА ВОССТАНОВЛЕНЫ', 'Ещё раз, но дружнее', 'warn');
        s.say('clip', tries % 2 ? 'Не успели! Разойдитесь заранее и дёргайте по команде.' : 'Почти. По балконам двое, через огонь третий — и на счёт три!');
        for (const r of RULES) s.arm(r.id, true);
        ask();
      }
      yield;
    }
    if (again) s.say('clip', 'Правила я запомнил: отключены. Начинаем сразу с клетки.');
    else s.announce('ФАЙРВОЛ ПРОПУСКАЕТ', 'Он думает, что вы — обновление', 'win');
    for (const f of FIRES.slice(0, 3)) s.set(f.id, false);
    if (patrol) yield* patrol.cleared();
    save(s, 'rules', 1);

    // ── Клавиша Z ──
    s.set('cage', true);
    s.say('clip', s.size > 1 ? 'Клетка открыта! Хватайте клавишу. Руки будут заняты, так что остальные — охрана.' : 'Клетка открыта! Хватайте клавишу. Руки будут заняты: стрелять — сначала бросьте её на E.');
    s.goal('Заберите клавишу Z из карантина', { hint: 'С ней в руках не постреляешь', at: CAGE, icon: 'item' });
    // Клавишу могут уронить: своя модель груза узнаёт, где она лежит, только от нас.
    let lies: V3 | undefined;
    s.go((function* () { for (;;) { const c = s.squad.find((p) => p.gear & GEAR.CARRY); if (c) lies = [c.x, c.y, c.z]; yield; } })());
    s.go(keep(s, 'zkey', () => ({ p: lies })));
    yield* s.use('capZ');
    s.set('curtain', true);
    s.mood('fight');
    s.say('director', 'Положите. Клавишу. На место. То есть НЕ на место.');
    s.go(chatter(s, 8, 11, [['clip', 'Откатчик! Он отменяет чужую смерть. Начните с него, иначе это навсегда.']]));
    s.goal('Донесите Z до порта', { hint: 'Огонь бежит волной: шагайте следом за ней. Прикройте носильщика', at: PORT, icon: 'item' });
    const watch: WaveItem[] = [{ kind: 'core:undo', at: FAR, n: 1 }, { kind: 'core:window', at: FAR, n: 2 }, { kind: 'intern', at: FAR, n: 2 }, { kind: 'core:cursor', at: FAR.map(([x, h, z]): V3 => [x, h + 4, z]), n: 1 }];
    // Одиночке с занятыми руками турель ни к чему.
    if (s.size > 1) watch.unshift({ kind: 'turret', at: [[-37, y, -59], [-23, y, -59]], n: 1, how: 'door' });
    const guard = s.wave(watch, { every: 1.7 });
    yield* s.use('port');
    s.cue('ported', { p: PORT });
    for (const f of FIRES) s.set(f.id, false);
    s.say('clip', 'Клавиша ушла по проводу прямо в его клавиатуру. Обратно он её уже не вытащит.');
    yield* guard.cleared();
    s.set('wallOut', true);
    s.mood('explore');
    s.goal('В переговорную', { hint: 'Вас ждут. Уже сорок минут', at: [WALL.x1 + 0.4, y, -57] });
    yield* s.reach({ box: [WALL.x1 - 0.4, y - 0.5, -59.6, -11, y + 5, -54.4] }, 'any');
  },
};
