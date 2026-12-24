/**
 * Выручает отряд, который проскочил нужное место. Перепрыгнул на другой вагон, а кнопка осталась позади — вернуться уже нечем,
 * и уровень встал бы навсегда. Дорогу проверяем по той же карте переходов, по которой ходят напарники.
 */
import { sec } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { GEAR, eyeHeight } from '../../shared/sim/step';
import type { MobBody } from './api';
import { atlasFor, newRoute, type Atlas } from './buddy/atlas';
import type { StageHost } from './crew';
import type { Hands, Spot } from './hands';
import type { Rescue } from './rescue';

/** Один поиск дороги за столько тиков: на большой карте безнадёжный поиск обходит её всю. */
const EVERY = sec(1.2);
/** Сколько тиков подряд никто не может дойти: сначала предупреждаем, потом возвращаем. Не сразу: площадка могла просто отъехать. */
const WARN = sec(6), PULL = sec(11);
/** Столько проверок недобитый враг остаётся без дороги, прежде чем придёт сам. */
const ALONE = 6;
/** Враг, до которого не добраться, приходит сам; ближе и дальше этого к игроку его не ставим. */
const NEAR = 6, FAR = 13;
const HINTS = ['Похоже, вы проскочили кнопку. Сейчас верну, держитесь.', 'Вы забыли нажать важное. Бывает. Возвращаю.', 'Кнопка осталась позади, а дороги назад нет. Помочь? Уже помогаю.'];

export class Strays {
  private readonly atlas: Atlas;
  private readonly route = newRoute();
  private readonly none = new Map<number, number>();
  private turn = 0; private missed = 0; private since = -1; private warned = false; private asked = '';
  private readonly lonely = new Map<string, number>();

  constructor(private readonly h: StageHost, private readonly hands: Hands, private readonly rescue: Rescue, private readonly hint: (text: string) => void) {
    this.atlas = atlasFor(h.nav, h.world, h.level);
  }

  reset() { this.asked = ''; this.found(); this.lonely.clear(); }
  private found() { this.turn = this.missed = 0; this.since = -1; this.warned = false; }

  /** few — последние недобитые волны. */
  tick(few: readonly MobBody[]) {
    if (this.h.tick % EVERY) return;
    const feet = this.h.squad.filter((p) => p.grounded && p.ride === 0 && this.h.world.standingOn(p.x, p.y, p.z, this.h.world.clock) < 0);
    // Кто-то летит, едет на тросе или площадке: сейчас судить рано.
    if (!feet.length || feet.length < this.h.squad.length) return;
    if (!this.buttons(feet)) this.foes(feet, few);
  }

  /** Все точки, которых ждёт сценарий, недоступны всем. Возвращает, искал ли дорогу в этот раз. */
  private buttons(feet: readonly Player[]): boolean {
    const spots = [...this.hands.spots.values()].filter((s) => s.armed && s.lure && !this.hands.used(s.def.id));
    const key = spots.map((s) => s.def.id).join() + feet.length;
    if (key !== this.asked) { this.asked = key; this.found(); }
    if (!spots.length) return false;
    const pairs = spots.length * feet.length, i = this.turn++ % pairs, s = spots[Math.floor(i / feet.length)];
    if (this.walks(feet[i % feet.length], s.at[0], s.at[1], s.at[2])) { this.found(); return true; }
    if (this.since < 0) this.since = this.h.tick;
    // Судим, только когда проверили каждого с каждой точкой.
    if (++this.missed < pairs) return true;
    const lost = this.h.tick - this.since;
    if (lost >= WARN && !this.warned) { this.warned = true; this.hint(HINTS[Math.floor(this.h.rnd() * HINTS.length)]); }
    if (lost >= PULL) { this.found(); this.back(feet, s); }
    return true;
  }
  private back(feet: readonly Player[], s: Spot) {
    const { nav } = this.atlas, [x, y, z] = s.at, n = this.atlas.around(x, y, z, 2.5, []).find((k) => this.atlas.rim[k] === 0 && !this.atlas.onPad(k)) ?? this.atlas.near(x, y, z, 4);
    if (n < 0) return;
    const far = (p: Player) => Math.hypot(p.x - x, p.y - y, p.z - z), yaw = Math.atan2(-(x - nav.x[n]), -(z - nav.z[n]));
    // Из людей возвращаем одного, ближайшего: остальные пусть держат оборону. Боты идут с ним.
    const human = feet.filter((p) => !p.bot).sort((a, b) => far(a) - far(b))[0];
    for (const p of feet) if (p === human || p.bot) this.rescue.put(p, [nav.x[n], nav.y[n], nav.z[n]], yaw);
  }

  /** Недобитый за чертой, куда дороги нет: волна не кончится никогда, поэтому он сам находит отряд. */
  private foes(feet: readonly Player[], few: readonly MobBody[]) {
    for (const id of this.lonely.keys()) if (!few.some((m) => m.id === id)) this.lonely.delete(id);
    const m = few.length ? few[Math.floor(this.h.tick / EVERY) % few.length] : null;
    if (!m || m.def.boss || m.def.move === 'script') return;
    const { x, y, z } = m.s, top = y + m.def.height * 0.6;
    const close = feet.some((p) => this.h.world.sees(p.x, p.y + eyeHeight(p), p.z, x, top, z));
    if (close || this.walks(feet[0], x, y, z)) { this.lonely.delete(m.id); return; }
    const n = (this.lonely.get(m.id) ?? 0) + 1;
    this.lonely.set(m.id, n);
    if (n < ALONE) return;
    this.lonely.delete(m.id);
    const { nav, isle } = this.atlas, p = feet[Math.floor(this.h.rnd() * feet.length)], own = this.atlas.near(p.x, p.y, p.z);
    const at = this.atlas.around(p.x, p.y, p.z, FAR, []).filter((k) => this.atlas.rim[k] === 0 && isle[k] === isle[own] && Math.hypot(nav.x[k] - p.x, nav.z[k] - p.z) > NEAR);
    if (!at.length) return;
    const k = at[Math.floor(this.h.rnd() * at.length)];
    m.s.x = nav.x[k]; m.s.y = nav.y[k] + (m.def.move === 'fly' ? 2.5 : 0); m.s.z = nav.z[k]; m.vx = m.vy = m.vz = 0;
    this.h.fx({ k: 'mobSpawn', id: m.id, how: 'poof' });
  }

  /** Дойдёт ли; когда судить не по чему — считаем, что да: лишний перенос хуже ожидания. */
  private walks(p: Player, x: number, y: number, z: number): boolean {
    const { atlas } = this, a = atlas.near(p.x, p.y, p.z), b = atlas.near(x, y, z, 4);
    if (a < 0 || b < 0) return true;
    atlas.search(this.h.world, [{ node: a, cost: 0 }], { node: b, mover: -1, x, y, z }, { jet: (p.gear & GEAR.JET) !== 0, seed: 0, grudge: this.none, avoid: -1 }, this.route);
    // Без дороги поиск отдаёт путь до самого близкого места: верим только пройденному целиком.
    return this.route.complete;
  }
}
