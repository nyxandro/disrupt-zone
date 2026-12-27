/**
 * Выручает отряд, который проскочил нужное место. Перепрыгнул на другой вагон, а кнопка осталась позади — вернуться уже нечем,
 * и уровень встал бы навсегда. Так же достаёт того, кто свалился в яму без выхода. Дорогу проверяем по той же карте переходов, по которой ходят напарники.
 */
import { sec } from '../../shared/config';
import type { SpawnPoint } from '../../shared/maps/types';
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { GEAR, eyeHeight } from '../../shared/sim/step';
import type { MobBody, Zone } from './api';
import { atlasFor, newRoute, type Atlas } from './buddy/atlas';
import { parked } from './buddy/links';
import type { StageHost } from './crew';
import { inZone, zoneCenter } from './guide';
import type { Hands, Spot } from './hands';
import type { Rescue } from './rescue';

/** Один поиск дороги за столько тиков: на большой карте безнадёжный поиск обходит её всю. */
const EVERY = sec(1.2);
/** Сколько тиков подряд никто не может дойти: сначала предупреждаем, потом возвращаем. Не сразу: площадка могла просто отъехать. */
const WARN = sec(6), PULL = sec(11);
/** Сколько недобитого врага не видит никто, прежде чем он придёт сам: когда дороги к нему нет и когда она есть, но к нему никак не дойдут. */
const ALONE = sec(8), GIVE_UP = sec(20);
/** Подошли ближе хотя бы на столько — значит, идут, ждём дальше. */
const CLOSER = 1.5;
/** Враг, до которого не добраться, приходит сам; ближе и дальше этого к игроку его не ставим. */
const NEAR = 6, FAR = 13;
/** Сколько случайных мест предложить на выбор. */
const TRIES = 24;
const HINTS = ['Похоже, вы проскочили кнопку. Сейчас верну, держитесь.', 'Вы забыли нажать важное. Бывает. Возвращаю.', 'Кнопка осталась позади, а дороги назад нет. Помочь? Уже помогаю.'];
const PIT = ['Оттуда своими ногами не выбраться, я проверял. Сейчас достану.', 'Похоже, вы упали в техдолг. Помочь выбраться?', 'Вы нашли место, куда не ступал дизайнер. Возвращаю на маршрут.'];

interface Eyes {
  hint(text: string): void;
  /** Где сценарий ждёт отряд; в бою с боссом — нигде. */
  calls(): readonly Zone[];
  /** Откуда начинается отрезок. */
  base(): SpawnPoint;
  /** Вывести врага из люка в одном из этих мест. */
  bring(m: MobBody, at: readonly V3[]): void;
}

export class Strays {
  private readonly atlas: Atlas;
  private readonly route = newRoute();
  private readonly none = new Map<number, number>();
  private turn = 0; private missed = 0; private since = -1; private warned = false; private asked = '';
  /** Кто с какого тика сидит там, откуда к месту сбора не дойти. */
  private readonly pit = new Map<string, { since: number; misses: number }>();
  private readonly lonely = new Map<string, { since: number; gap: number }>();

  constructor(private readonly h: StageHost, private readonly hands: Hands, private readonly rescue: Rescue, private readonly eyes: Eyes) {
    this.atlas = atlasFor(h.nav, h.world, h.level);
  }

  reset() { this.asked = ''; this.found(); this.lonely.clear(); this.pit.clear(); }
  private found() { this.turn = this.missed = 0; this.since = -1; this.warned = false; }

  /** few — последние недобитые волны. */
  tick(few: readonly MobBody[]) {
    if (this.h.tick % EVERY) return;
    const { squad, world } = this.h, on = squad.map((p) => world.standingOn(p.x, p.y, p.z, world.clock));
    // Кто-то летит, едет на тросе или площадке: сейчас судить рано. Стоящая площадка врагам не помеха, а дорогу к кнопке с неё не измерить.
    if (!squad.length || !squad.every((p, i) => p.grounded && p.ride === 0 && (on[i] < 0 || parked(world.movers[on[i]], world.clock)))) return;
    // Поиск дороги дорогой, поэтому за раз — одно дело: через раз враги, через раз люди.
    if (on.some((k) => k >= 0) || (few.length && (this.h.tick / EVERY) & 1) || !(this.buttons(squad) || this.pits(squad))) this.foes(squad, few);
  }

  /** Свалился в щель между вагонами: оттуда к месту сбора дороги нет, хотя от начала отрезка она есть. */
  private pits(feet: readonly Player[]): boolean {
    const zones = this.eyes.calls();
    if (!zones.length) { this.pit.clear(); return false; }
    const { tick, world, state: { story: { mobs } } } = this.h, p = feet[this.turn % feet.length], to = zoneCenter(zones[Math.floor(this.turn++ / feet.length) % zones.length]);
    const busy = () => { for (const m of mobs.values()) if (world.sees(p.x, p.y + eyeHeight(p), p.z, m.x, m.y + 1, m.z)) return true; return false; };
    if (p.gear & GEAR.JET || zones.some((z) => inZone(z, p.x, p.y, p.z)) || busy() || this.walks(p, to[0], to[1], to[2])) { this.pit.delete(p.id); return true; }
    const was = this.pit.get(p.id) ?? { since: tick, misses: 0 };
    this.pit.set(p.id, was);
    if (++was.misses < zones.length || tick - was.since < PULL) return true;
    this.pit.delete(p.id);
    // Возвращаем на саму дорогу, в ближайшее её место: ни вперёд не перескочит, ни сначала идти не придётся.
    const b = this.eyes.base(), { nav, rim, count } = this.atlas, { route } = this;
    if (!this.walks(b, to[0], to[1], to[2])) return true;
    let best = -1, bd = Infinity;
    for (let i = 0; i < route.n; i++) {
      const n = route.node[i];
      if (n >= count || rim[n] > 0 || this.atlas.onPad(n)) continue;
      const d = Math.hypot(nav.x[n] - p.x, (nav.y[n] - p.y) * 2, nav.z[n] - p.z);
      if (d < bd) { bd = d; best = n; }
    }
    if (best < 0) return true;
    if (!p.bot) this.eyes.hint(PIT[Math.floor(this.h.rnd() * PIT.length)]);
    this.rescue.put(p, [nav.x[best], nav.y[best], nav.z[best]], p.yaw);
    return true;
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
    if (lost >= WARN && !this.warned) { this.warned = true; this.eyes.hint(HINTS[Math.floor(this.h.rnd() * HINTS.length)]); }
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
    const m = few.length ? few[Math.floor(this.h.tick / EVERY / 2) % few.length] : null;
    if (!m || m.def.boss || m.def.move === 'script') return;
    const { x, y, z } = m.s, top = y + m.def.height * 0.6, fly = m.def.move === 'fly', gap = Math.min(...feet.map((p) => Math.hypot(p.x - x, p.y - y, p.z - z)));
    if (feet.some((p) => this.h.world.sees(p.x, p.y + eyeHeight(p), p.z, x, top, z))) { this.lonely.delete(m.id); return; }
    const was = this.lonely.get(m.id);
    if (!was || gap < was.gap - CLOSER) { this.lonely.set(m.id, { since: this.h.tick, gap }); return; }
    const lost = this.h.tick - was.since;
    // Летающего судим только по видимости: дорога к нему по полу нашлась бы и сквозь настил. Пешего ярусом ниже карта считает достижимым, но спуститься удаётся не всегда.
    if (lost < ALONE || (!fly && lost < GIVE_UP && this.walks(feet[0], x, y, z))) return;
    this.lonely.delete(m.id);
    const { nav } = this.atlas, near = this.doors(feet[Math.floor(this.h.rnd() * feet.length)]);
    if (!near.length) return;
    // Летуна вешаем над головой, под низким потолком — насколько влезет.
    this.eyes.bring(m, near.map((k): V3 => [nav.x[k], nav.y[k] + (fly ? [2.5, 1.5, 0.5].find((h) => this.h.world.free(nav.x[k], nav.y[k] + h, nav.z[k], m.def.height, m.def.half)) ?? 0 : 0), nav.z[k]]));
  }
  /** Где враг может выйти к игроку: на том же острове, не на голову; на тесном пятачке — где найдётся место. Лучшее из них выберут по взгляду отряда. */
  private doors(p: Player): number[] {
    const { nav, isle, rim } = this.atlas, own = this.atlas.near(p.x, p.y, p.z), all = this.atlas.around(p.x, p.y, p.z, FAR, []).filter((k) => rim[k] === 0 && !this.atlas.onPad(k));
    const away = (k: number) => Math.hypot(nav.x[k] - p.x, nav.z[k] - p.z), good = all.filter((k) => own >= 0 && isle[k] === isle[own] && away(k) > NEAR), from = good.length ? good : all.filter((k) => away(k) > 1.5);
    return Array.from({ length: Math.min(TRIES, from.length) }, () => from[Math.floor(this.h.rnd() * from.length)]);
  }

  /** Дойдёт ли; когда судить не по чему — считаем, что да: лишний перенос хуже ожидания. */
  private walks(p: { x: number; y: number; z: number; gear?: number }, x: number, y: number, z: number): boolean {
    const { atlas } = this, a = atlas.near(p.x, p.y, p.z), b = atlas.near(x, y, z, 4);
    if (a < 0 || b < 0) return true;
    atlas.search(this.h.world, [{ node: a, cost: 0 }], { node: b, mover: -1, x, y, z }, { jet: ((p.gear ?? 0) & GEAR.JET) !== 0, seed: 0, grudge: this.none, avoid: -1 }, this.route);
    // Без дороги поиск отдаёт путь до самого близкого места: верим только пройденному целиком.
    return this.route.complete;
  }
}
