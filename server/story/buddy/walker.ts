/** Ноги напарника: дорога к цели через сетку путей и переходы, срезание углов, выбирание из застреваний. */
import { MOVE, PLAYER } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { wrapAngle } from '../../../shared/sim/math';
import { BTN, GEAR } from '../../../shared/sim/step';
import { yawTo } from '../../bots/aim';
import { chance, rint } from '../../bots/skill';
import { DROP, HOP, JUMP, newRoute, WALK, type Atlas, type Goal, type Route } from './atlas';
import type { Ground } from './ground';
import { HopRun } from './hops';
import { parked, show, widest, type Hop } from './links';

const EIGHTH = Math.PI / 4;
/** Восемь направлений клавиш против часовой стрелки от «вперёд». */
const KEYS = [BTN.FWD, BTN.FWD | BTN.LEFT, BTN.LEFT, BTN.LEFT | BTN.BACK, BTN.BACK, BTN.BACK | BTN.RIGHT, BTN.RIGHT, BTN.FWD | BTN.RIGHT];
const LOOKAHEAD = 20;
/** Во сколько раз дорога может быть длиннее прямой, чтобы идти по ней за припасом, и сколько метров прощаем сверх. */
const DETOUR = 1.8, SPARE = 11;
/** С замершей площадки спрыгиваем не глубже этого и запрыгиваем не выше. */
const OFF_DOWN = 4.5, OFF_UP = 0.85;
/** Ждать, пока площадку пошлют, дороже, чем обойти: метров дороги. */
const IDLE_COST = 14;
/** Дальше этого от конца дороги — уже не «дошёл», м. */
const ASTRAY = 1.2;

export interface Turns { /** Поиск дороги дорогой: за тик — не больше одного на весь отряд. */ take(): boolean; trouble(text: string): void }

export class Walker {
  // ── что просим у клавиатуры в этот тик ──
  dx = 0; dz = 0; jump = false;
  /** В какую сторону прыгать с троса: -1 влево, 1 вправо. */
  side = 0;
  /** Куда обязательно смотреть (NaN — всё равно): прыжок с разбега и пересадка с троса на трос. */
  face = NaN;
  lookX = 0; lookY = 0; lookZ = 0; looking = false;
  /** Целое стекло поперёк дороги или -1. */
  glass = -1;

  /** idle — цели нет; go — в пути; here — на месте; lost — дороги нет. */
  state: 'idle' | 'go' | 'here' | 'lost' = 'idle';
  /** Чего ждём или почему не идём. */
  why = '';
  /** Тиков без заметного продвижения, пока должны были идти. */
  stale = 0;
  stuckRow = 0;
  /** Взгляд бота прямо сейчас: от него считается соскок с троса вбок. */
  aim = 0;
  /** Своё место в строю на площадке, от -1 до 1. */
  spotX = 0; spotZ = 0;
  /** Цель — сама площадка: доехав, не сходить. */
  stay = false;
  /** Где на ней встать, от её начала координат. */
  private seatX = 0; private seatZ = 0;
  readonly run = new HopRun(this);
  // рабочие точки
  readonly p: V3 = [0, 0, 0]; readonly q: V3 = [0, 0, 0]; readonly v: V3 = [0, 0, 0];

  private goal: Goal | null = null;
  private near = 0.4;
  private readonly route = newRoute();
  private at = 0;
  /** Идём только своими силами: за припасом на площадку не садимся. */
  private foot = false;
  private readonly trial = newRoute();
  private dirty = false;
  private nextPlan = 0;
  private lostSteps = 0;
  private avoid = -1;
  private readonly seed = rint(0, 1023);
  private readonly grudge = new Map<number, number>();
  /** Куда был проложен путь: цель бегает, а дорога та же. */
  private gx = 0; private gy = 0; private gz = 0;
  /** Последний отрезок: посадка на площадку, где ждёт цель. */
  private last: Hop | null = null;
  private anchorX = 0; private anchorY = 0; private anchorZ = 0; private anchorTick = 0;
  private wriggleUntil = 0; private wriggleX = 0; private wriggleZ = 0;
  private octant = 0; private pinned = 0; private lean = 0;
  private readonly list: number[] = [];

  constructor(readonly atlas: Atlas, readonly ground: Ground, private readonly turns: Turns, private readonly phase: number) {
    const a = phase * 2.1; this.spotX = Math.sin(a); this.spotZ = Math.cos(a);
  }

  /** Край сейчас не помеха: спрыгиваем или прыгаем нарочно. */
  get reckless(): boolean { return this.run.hop !== null || (this.at < this.route.n && this.route.kind[this.at] === DROP); }
  /** Пройти именно этим переходом, где бы ни была цель. */
  take(h: Hop, tick: number): void { this.stop(); this.goal = { node: -1, mover: -1, x: h.to[0], y: h.to[1], z: h.to[2] }; this.state = 'go'; this.run.begin(h, tick); }
  get moving(): boolean { return this.state === 'go'; }
  /** Прервать дорогу сейчас нельзя: бот в воздухе, на тросе или на площадке. */
  get busy(): boolean { return this.run.committed || (this.run.hop !== null && this.aloft); }
  private aloft = false;

  reset(): void {
    this.stop(); this.grudge.clear(); this.deadEnd.key = ''; this.avoid = -1; this.stuckRow = 0; this.wriggleUntil = 0; this.nextPlan = 0; this.stale = 0; this.anchorTick = 0;
  }
  stop(): void { this.goal = null; this.route.n = 0; this.at = 0; this.run.stop(); this.state = 'idle'; this.why = ''; this.last = null; this.stay = false; this.dirty = false; this.stale = 0; }

  /** Сколько метров до места своими силами; Infinity — не дойти или не вернуться. Поиск дорогой: сперва спросите очередь (Turns.take). */
  stroll(self: Player, x: number, y: number, z: number): number {
    const { atlas, trial } = this, { nav } = atlas, a = atlas.near(self.x, self.y, self.z), b = atlas.near(x, y, z, 2), far = Math.hypot(x - self.x, y - self.y, z - self.z) * DETOUR + SPARE;
    if (a < 0 || b < 0) return Infinity;
    const walks = (from: number, to: number) => {
      atlas.search(this.ground.world, [{ node: from, cost: 0 }], { node: to, mover: -1, x: nav.x[to], y: nav.y[to], z: nav.z[to] }, { jet: (self.gear & GEAR.JET) !== 0, seed: this.seed, grudge: this.grudge, avoid: -1, foot: true, far }, trial);
      return trial.complete && this.passable(trial);
    };
    // Спрыгнуть легко, а обратно не запрыгнешь: с другого острова проверяем и дорогу домой.
    if (!walks(a, b)) return Infinity;
    const road = trial.n * 0.55;
    return atlas.isle[a] === atlas.isle[b] || walks(b, a) ? road : Infinity;
  }

  /** Все прыжки по дороге и правда выйдут: сетка не видит перил, и за едой наверх бот ушёл бы, а назад уже не слез. */
  private passable(r: Route): boolean {
    for (let i = 0; i < r.n; i++) {
      if (r.kind[i] !== HOP) continue;
      const { by, from: [x, y, z], to } = this.atlas.hops[r.node[i] - this.atlas.count];
      if (by === 'jump' && !this.ground.trace(x, y, z, to[0], to[2], 4) && !this.run.canLeap({ x, y, z }, ...to)) return false;
    }
    return true;
  }

  /** Идти к точке; near — с какого расстояния считать, что пришёл; foot — только своими силами. */
  go(x: number, y: number, z: number, near: number, foot = false): void {
    this.near = near; this.foot = foot;
    const g = this.goal;
    if (!g) { this.goal = { node: -1, mover: -1, x, y, z }; this.dirty = true; this.nextPlan = 0; this.state = 'go'; return; }
    g.x = x; g.y = y; g.z = z;
    const off = Math.hypot(x - this.gx, y - this.gy, z - this.gz);
    if (off > Math.max(0.5, Math.hypot(x - this.anchorX, z - this.anchorZ) * 0.12)) this.dirty = true;
  }

  update(self: Player, tick: number): void {
    this.aloft = !self.grounded;
    this.dx = this.dz = 0; this.jump = false; this.side = 0; this.face = NaN; this.glass = -1; this.looking = false; this.why = this.state === 'lost' ? this.reason : '';
    // Пока только стоим и ждём, а цель убежала — думаем заново.
    if (this.run.hop && this.dirty && !this.run.committed && self.grounded && tick >= this.nextPlan + 60) { this.run.stop(); this.last = null; this.route.n = 0; }
    if (this.run.hop) {
      const next = this.nextHop(), was = this.run.hop, st = this.run.run(self, tick, next);
      this.why = this.run.why;
      this.progress(self, tick, this.why !== '');
      if (st === 'go') {
        this.state = 'go';
        if (was === this.last && this.onGoalMover(self)) { this.state = 'here'; this.stale = 0; this.run.stop(); this.last = null; this.stay = false; }
        return;
      }
      this.run.stop();
      if (st === 'fail') {
        this.grudge.set(was.n, (this.grudge.get(was.n) ?? 0) + 25);
        this.turns.trouble(`не вышло пройти: ${was.name}`);
        this.dirty = true; this.route.n = 0;
      } else {
        this.at++;
        this.nextPlan = 0;
        if (next) { this.run.begin(next, tick); return; }
        // Приземлились не совсем там, где думали: короткая проверка дороги не помешает.
        this.dirty = true;
      }
    }
    const g = this.goal;
    if (!g) { this.state = 'idle'; return; }
    if (self.ride > 0) { this.stray(self, tick); return; }
    if (!self.grounded && self.airT > 0 && self.vy > 4 && this.tossed(self, tick)) return;
    if (this.dirty && self.grounded && this.ground.world.standingOn(self.x, self.y, self.z, self.clock) >= 0) this.target(g);
    if (this.onGoalMover(self)) {
      // Место на площадке едет вместе с ней.
      const m = this.ground.world.movers[g.mover].pos(self.clock, this.p);
      this.state = 'here'; this.stale = 0; this.dirty = false; this.route.n = 0; this.gx = g.x; this.gy = g.y; this.gz = g.z;
      this.stand(self, m[0] + this.seatX, m[2] + this.seatZ);
      return;
    }
    const flat = Math.hypot(g.x - self.x, g.z - self.z);
    if (self.grounded && flat <= this.near && Math.abs(g.y - self.y) < 1.4 && (flat < 0.6 || this.ground.trace(self.x, self.y, self.z, g.x, g.z, 0.6))) { this.state = 'here'; this.stale = 0; this.stuckRow = 0; this.anchorTick = 0; return; }
    if (this.dirty && tick >= this.nextPlan && self.grounded && this.turns.take()) this.plan(self, tick);
    this.follow(self, tick);
  }

  private nextHop(): Hop | null {
    if (this.run.hop === this.last) return null;
    const k = this.at + 1;
    return k < this.route.n && this.route.kind[k] === HOP ? this.atlas.hops[this.route.node[k] - this.atlas.count] : null;
  }
  private onGoalMover(self: Player): boolean {
    const g = this.goal;
    return !!g && g.mover >= 0 && self.grounded && this.ground.world.standingOn(self.x, self.y, self.z, self.clock) === g.mover;
  }

  /** Наступил на катапульту мимоходом: раз уж летим, летим до конца. */
  private tossed(self: Player, tick: number): boolean {
    const { world } = this.ground, k = world.pads.findIndex(({ def: p }) => Math.abs(self.x - p.x) < p.hx + 0.6 && Math.abs(self.z - p.z) < p.hz + 0.6 && self.y > p.y && self.y < p.y + 1.5);
    const h = k < 0 ? undefined : this.atlas.hops.find((o) => o.pad === k);
    if (!h) return false;
    const { route } = this;
    for (let i = this.at; i < route.n; i++) if (route.node[i] === this.atlas.count + h.n) { this.at = i; break; }
    this.dirty = true; this.run.begin(h, tick, true);
    return true;
  }
  /** Зацепился за трос, на который не собирался: низко — спрыгнуть, иначе доехать. */
  private stray(self: Player, tick: number): void {
    const k = self.ride - 1, route = this.route;
    for (let i = this.at; i < Math.min(route.n, this.at + 12); i++) {
      if (route.kind[i] !== HOP || this.atlas.hops[route.node[i] - this.atlas.count].rail !== k) continue;
      this.at = i; this.run.begin(this.atlas.hops[route.node[i] - this.atlas.count], tick);
      return;
    }
    this.state = 'go'; this.dirty = true; this.stale = 0;
    const low = this.ground.floor(self.x + self.vx * 0.5, self.z + self.vz * 0.5, self.y + 0.3) > self.y - 2.5;
    if (low) this.jump = !(self.btn & BTN.JUMP);
  }

  // ───────────── дорога ─────────────

  private plan(self: Player, tick: number): void {
    const { atlas, ground } = this, { nav } = atlas, g = this.goal!;
    this.dirty = false; this.last = null; this.stay = false; this.lostSteps = 0;
    this.gx = g.x; this.gy = g.y; this.gz = g.z;
    const on = ground.world.standingOn(self.x, self.y, self.z, self.clock);
    const starts: { node: number; cost: number }[] = [];
    // С большой площадки до берега дальше: ищем за её краем.
    const deck = on >= 0 ? widest(ground.world.movers[on].def.boxes) : null;
    atlas.around(self.x, self.y, self.z, deck ? Math.max(deck[3] - deck[0], deck[5] - deck[2]) + 1.5 : 2.2, this.list);
    // Площадка стоит, и ждать на ней, может быть, нечего: ищем, куда с неё сойти, а «дождаться отправки» — на крайний случай.
    const idle = on >= 0 && parked(ground.world.movers[on], self.clock), m = on >= 0 ? ground.world.movers[on].pos(self.clock, this.q) : null;
    const under = (n: number) => !!deck && !!m && nav.x[n] > m[0] + deck[0] && nav.x[n] < m[0] + deck[3] && nav.z[n] > m[2] + deck[2] && nav.z[n] < m[2] + deck[5] && nav.y[n] < self.y - 0.3;
    let tries = 0;
    for (const n of this.list) {
      if (under(n)) continue;
      if (tries++ > (deck ? 40 : 10) || starts.length > 1) break;
      if (ground.trace(self.x, self.y, self.z, nav.x[n], nav.z[n], 1.2) && Math.abs(ground.endY - nav.y[n]) < 0.5) starts.push({ node: n, cost: Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z) });
    }
    const leap = idle && !starts.length ? this.overboard(self, starts) : false;
    if (on >= 0 && !this.foot) for (const h of atlas.hops) if (h.mover === on) starts.push({ node: atlas.count + h.n, cost: idle && Math.hypot(h.to[0] - self.x, (h.to[1] - self.y) * 2, h.to[2] - self.z) > 6 ? IDLE_COST : 1 });
    if (!starts.length && on < 0) {
      const n = this.list[0] ?? atlas.near(self.x, self.y, self.z, 8);
      if (n >= 0) starts.push({ node: n, cost: 0 });
    }
    this.target(g);
    this.nextPlan = tick + 20;
    this.route.n = 0; this.at = 0;
    if (!starts.length) { this.nextPlan = tick + 40; this.dirty = true; this.fail(on >= 0 ? `стоит на площадке «${ground.world.movers[on].def.id}», а сойти некуда` : `стоит в ${show([self.x, self.y, self.z])}, рядом нет ни одного места, где можно ходить`); return; }
    if (g.node < 0 && g.mover < 0) { this.nextPlan = tick + 60; this.dirty = true; this.fail(`возле цели ${show([g.x, g.y, g.z])} нет пола`); return; }
    // Дороги не было, и с тех пор ничего не открылось: полный перебор карты раз в секунду ничего не изменит.
    const key = `${g.node}|${g.mover}|${this.deadEnd.stand(self)}|${[...ground.world.switched].filter(([, on]) => on).map(([id]) => id).join()}`;
    if (key === this.deadEnd.key && tick < this.deadEnd.until) { this.nextPlan = tick + 60; this.dirty = true; this.fail(this.reason); return; }
    const ok = atlas.search(ground.world, starts, g, { jet: !!(self.gear & GEAR.JET), seed: this.seed, grudge: this.grudge, avoid: this.avoid, sore: 8 * Math.max(1, this.stuckRow), foot: this.foot }, this.route);
    this.avoid = -1;
    if (!ok || !this.route.complete) {
      // С джетпаком долетим и там, где дороги нет, — но с ближнего к цели места.
      if (ok && self.gear & GEAR.JET && this.route.n < 3 && Math.hypot(g.x - self.x, g.z - self.z) < 20) { this.flyStraight(self, tick, g); return; }
      this.dirty = true; this.nextPlan = tick + 75;
      this.deadEnd.key = key; this.deadEnd.until = tick + 360;
      this.fail(`нет дороги от ${show([self.x, self.y, self.z])} до ${show([g.x, g.y, g.z])}${this.shut()}`);
      if (!ok) return;
      // Дороги нет и отсюда. С замершей площадки наугад не прыгаем и «едущим» себя не считаем: ждём, свободные для других дел.
      if (idle && (leap || this.route.kind[0] === HOP)) { this.route.n = 0; return; }
    } else { this.state = 'go'; this.why = ''; }
    if (leap && this.route.kind[0] !== HOP) {
      const n = atlas.inland(this.route.node[0]), from: V3 = [self.x, self.y, self.z], to: V3 = [nav.x[n], nav.y[n], nav.z[n]];
      this.last = { n: -1, by: 'jump', name: `прыжок с площадки «${ground.world.movers[on].def.id}» ${show(from)} → ${show(to)}`, from, to, entry: -1, exit: n, rail: -1, pad: -1, mover: -1, flow: -1, cost: 0, auto: true, chain: [] };
      this.run.begin(this.last, tick);
      return;
    }
    // Начало пути — площадка, на которой уже стоим.
    if (this.route.kind[0] === HOP) { this.run.begin(atlas.hops[this.route.node[0] - atlas.count], tick, true); return; }
    this.extend(self);
  }

  /** Куда спрыгнуть или запрыгнуть с замершей площадки, когда шагнуть некуда: по одному месту на остров. */
  private overboard(self: Player, starts: { node: number; cost: number }[]): boolean {
    const { atlas, ground } = this, { nav } = atlas, found = new Set<number>(), list: number[] = [], far = (n: number) => Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z);
    atlas.each(self.x - 9, self.z - 9, self.x + 9, self.z + 9, (n) => { const dy = nav.y[n] - self.y; if (dy > -OFF_DOWN && dy < OFF_UP && atlas.rim[n] === 0 && atlas.isleSize[atlas.isle[n]] > 12) list.push(n); });
    list.sort((a, b) => far(a) - far(b));
    let tries = 0;
    for (const n of list) {
      if (tries > 60 || found.size > 2) break;
      if (found.has(atlas.isle[n])) continue;
      tries++;
      if (!ground.trace(self.x, self.y, self.z, nav.x[n], nav.z[n], OFF_DOWN) && !this.run.canLeap(self, nav.x[n], nav.y[n], nav.z[n])) continue;
      found.add(atlas.isle[n]); starts.push({ node: n, cost: far(n) + 4 });
    }
    return found.size > 0;
  }

  /** Где на самом деле цель: на полу, на площадке или где-то рядом. */
  private target(g: Goal): void {
    const { atlas, ground } = this, { nav } = atlas, { world } = ground;
    g.mover = -1;
    const n = atlas.near(g.x, g.y, g.z, 3);
    if (n >= 0 && Math.hypot(nav.x[n] - g.x, nav.z[n] - g.z) < 0.9 && Math.abs(nav.y[n] - g.y) < 0.7) { g.node = n; return; }
    for (let k = 0; k < world.movers.length; k++) {
      const m = world.movers[k], here = m.pos(world.clock, this.p);
      const inside = (p: readonly [number, number, number]) => {
        const b = m.def.boxes.find((l) => Math.abs(p[1] + l[4] - g.y) < 1.3 && g.x > p[0] + l[0] - 0.3 && g.x < p[0] + l[3] + 0.3 && g.z > p[2] + l[2] - 0.3 && g.z < p[2] + l[5] + 0.3);
        if (!b) return false;
        const clip = (v: number, lo: number, hi: number) => lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
        this.seatX = clip(g.x - p[0], b[0] + 0.4, b[3] - 0.4); this.seatZ = clip(g.z - p[2], b[2] + 0.4, b[5] - 0.4);
        return true;
      };
      if (!inside(here) && !(m.def.mode === 'call' && m.path.pts.some(inside))) continue;
      g.mover = k;
      // Подойти к площадке с той стороны, где к ней сейчас причаливают.
      const b = m.def.boxes[0], r = Math.max(b[3] - b[0], b[5] - b[2]) / 2 + 2.2;
      atlas.around(here[0] + (b[0] + b[3]) / 2, here[1] + b[4], here[2] + (b[2] + b[5]) / 2, r, this.list);
      g.node = this.list[0] ?? -1;
      return;
    }
    g.node = n >= 0 ? n : atlas.near(g.x, g.y, g.z, 12);
    // Цель выше или ниже ближайшего пола (кнопка на стене, метка в воздухе): смотрим на этаж под ней.
    for (let y = g.y - 1.5; g.node < 0 && y > g.y - 9; y -= 1.5) g.node = atlas.near(g.x, y, g.z, 4);
  }

  private flyStraight(self: Player, tick: number, g: Goal): void {
    const from: V3 = [self.x, self.y, self.z], to: V3 = [g.x, g.y, g.z];
    this.last = { n: -1, by: 'jet', name: `полёт на джетпаке ${show(from)} → ${show(to)}`, from, to, entry: -1, exit: -1, rail: -1, pad: -1, mover: -1, flow: -1, cost: 0, auto: true, chain: [] };
    this.state = 'go'; this.run.begin(this.last, tick);
  }

  private reason = '';
  /** Последний тупик: куда, откуда и при каких механизмах не было дороги. */
  private readonly deadEnd = { key: '', until: 0, stand: (p: Player) => `${Math.round(p.x / 2)},${Math.round(p.y / 2)},${Math.round(p.z / 2)}` };
  private fail(why: string): void { this.state = 'lost'; this.why = this.reason = why; }
  /** Какие ворота закрыты: самая частая причина. */
  private shut(): string {
    const { world } = this.ground, ids = (world.map.gates ?? []).filter((d) => !(world.switched.get(d.id) ?? false)).map((d) => d.id);
    return ids.length ? ` (закрыты ворота: ${ids.join(', ')})` : '';
  }

  private follow(self: Player, tick: number): void {
    const r = this.route, { nav } = this.atlas, { ground } = this;
    if (r.n === 0) { if (this.state !== 'lost') this.state = 'go'; if (!self.grounded) this.recover(self); this.progress(self, tick, false); return; }
    for (let guard = 0; guard < 4 && this.at < r.n; guard++) {
      const kind = r.kind[this.at];
      if (kind === HOP) { if (self.grounded) this.run.begin(this.atlas.hops[r.node[this.at] - this.atlas.count], tick); return; }
      const n = r.node[this.at], d = Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z), dy = nav.y[n] - self.y;
      const ok = kind === JUMP ? d < 0.45 && dy < 0.1 && dy > -1.3 : kind === DROP ? d < 1 && Math.abs(dy) < 0.7 : d < 0.4 && Math.abs(dy) < 1;
      if (!ok) break;
      this.at++; this.lostSteps = 0;
      if (this.at < r.n) this.extend(self);
    }
    if (this.at >= r.n) { this.arrive(self, tick); return; }
    if ((tick + this.phase) % 9 === 0 && self.grounded && !this.extend(self) && ++this.lostSteps > 3) { this.dirty = true; this.lostSteps = 0; }
    const n = r.node[this.at], x = nav.x[n], y = nav.y[n], z = nav.z[n], kind = r.kind[this.at], gl = r.glass[this.at];
    const ahead = r.node[Math.min(r.n - 1, this.at + 5)], far = ahead < this.atlas.count && Math.hypot(nav.x[ahead] - self.x, nav.z[ahead] - self.z) > 1.2 ? ahead : n;
    this.look(nav.x[far], nav.y[far] + PLAYER.eye - 0.12, nav.z[far]);
    if (gl >= 0 && !ground.world.broken.has(gl)) { this.glass = gl; this.why = 'бьёт стекло'; return; }
    if (!self.grounded) this.fly(self, x, z);
    else {
      this.dash(self, x, z, false, kind === DROP);
      if (kind === JUMP && y - self.y > 0.3 && Math.hypot(x - self.x, z - self.z) < 1.05) this.jump = true;
    }
    this.progress(self, tick, false);
    this.unstick(self, tick);
  }

  /** Дорога кончилась: остался последний шаг до самой точки. */
  private arrive(self: Player, tick: number): void {
    const g = this.goal!;
    if (!this.route.complete) { if (tick >= this.nextPlan) this.dirty = true; this.progress(self, tick, false); return; }
    if (g.mover >= 0 && !this.last) {
      const m = this.ground.world.movers[g.mover], from: V3 = [self.x, self.y, self.z];
      this.last = { n: -2 - g.mover, by: 'mover', name: `посадка на площадку «${m.def.id}»`, from, to: [g.x, g.y, g.z], entry: -1, exit: -1, rail: -1, pad: -1, mover: g.mover, flow: -1, cost: 0, auto: true, chain: [] };
      this.stay = true;
      this.run.begin(this.last, tick);
      return;
    }
    const d = Math.hypot(g.x - self.x, g.z - self.z);
    if (d > this.near && this.ground.trace(self.x, self.y, self.z, g.x, g.z, 0.8)) { this.dash(self, g.x, g.z, true); this.progress(self, tick, false); return; }
    // Дошёл, а потом сбили: отбросило за угол или уронило этажом ниже. Конец старой дороги тут ни при чём, ищем новую.
    const { nav } = this.atlas, n = this.route.node[this.route.n - 1];
    if (Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z) > ASTRAY || Math.abs(nav.y[n] - self.y) > 1.4) { this.state = 'go'; this.dirty = true; this.progress(self, tick, false); return; }
    // Ближе не подойти: это и есть «на месте».
    this.state = 'here'; this.stuckRow = 0; this.stale = 0;
  }

  /** Срезаем: самая дальняя точка пути, до которой можно идти по прямой. */
  private extend(self: Player): boolean {
    const r = this.route, { nav } = this.atlas;
    if (r.kind[this.at] !== WALK) return true;
    const { broken } = this.ground.world, lim = Math.min(r.n - 1, this.at + LOOKAHEAD);
    let last = this.at;
    while (last < lim && r.kind[last + 1] === WALK && (r.glass[last + 1] < 0 || broken.has(r.glass[last + 1]))) last++;
    for (let k = last; ; k = this.at + ((k - this.at) >> 1)) {
      const n = r.node[k];
      if (this.ground.trace(self.x, self.y, self.z, nav.x[n], nav.z[n], 0, k > this.at ? 0.1 : undefined) && Math.abs(this.ground.endY - nav.y[n]) < 0.35 && !this.crosses(self, k)) { this.at = k; return true; }
      if (k === this.at) return false;
    }
  }
  /** Не срезать через катапульты и тросы: дорога их нарочно обходила. */
  private crosses(self: Player, k: number): boolean {
    const { world } = this.ground, { nav } = this.atlas, n = this.route.node[k], bx = nav.x[n], bz = nav.z[n];
    for (const { def: p } of world.pads) {
      if (Math.abs(p.y - self.y) > 1 || !world.works(p)) continue;
      const l2 = (bx - self.x) ** 2 + (bz - self.z) ** 2, t = l2 > 0 ? Math.min(1, Math.max(0, ((p.x - self.x) * (bx - self.x) + (p.z - self.z) * (bz - self.z)) / l2)) : 0;
      if (Math.abs(self.x + (bx - self.x) * t - p.x) < p.hx + 0.25 && Math.abs(self.z + (bz - self.z) * t - p.z) < p.hz + 0.25) return true;
    }
    return false;
  }

  // ───────────── ноги ─────────────

  look(x: number, y: number, z: number): void { this.lookX = x; this.lookY = y; this.lookZ = z; this.looking = true; }

  /** Бежать к точке по полу. stop — притормозить у неё; blind — не бояться края. */
  dash(self: Player, x: number, z: number, stop = false, blind = false): void {
    const mx = x - self.x, mz = z - self.z, d = Math.hypot(mx, mz);
    if (d < 0.07) return;
    if (!self.grounded) { this.fly(self, x, z); return; }
    const ux = mx / d, uz = mz / d;
    if (stop && d < 0.9 && self.vx * ux + self.vz * uz > d * 5.5) return;
    if (!blind && !this.ground.firm(self.x + ux * Math.min(0.5, d), self.y, self.z + uz * Math.min(0.5, d), 1.3)) return;
    this.dx = ux; this.dz = uz;
  }
  /** Стоять на месте, а если снесло — вернуться. */
  stand(self: Player, x: number, z: number): void { if (Math.hypot(x - self.x, z - self.z) > 0.3) this.dash(self, x, z, true); }
  /** В воздухе целимся в точку, а не давим в её сторону: иначе перелетим. */
  fly(self: Player, x: number, z: number): void {
    const mx = x - self.x, mz = z - self.z, d = Math.hypot(mx, mz), k = Math.min(1, d / 0.9) * MOVE.sprint / Math.max(d, 1e-3);
    const wx = mx * k - self.vx, wz = mz * k - self.vz, l = Math.hypot(wx, wz);
    if (l > 0.6) { this.dx = wx / l; this.dz = wz / l; }
  }
  /** Разбежаться и прыгнуть с самого края. */
  leapTo(self: Player, x: number, z: number): void {
    if (!self.grounded) { this.fly(self, x, z); return; }
    const mx = x - self.x, mz = z - self.z, d = Math.hypot(mx, mz) || 1, ux = mx / d, uz = mz / d, { ground } = this;
    this.dx = ux; this.dz = uz; this.face = yawTo(ux, uz);
    const edge = ground.floor(self.x + ux * 0.22, self.z + uz * 0.22, self.y + 0.4, 0.1) < self.y - PLAYER.step;
    const wall = d < 1.6 && ground.floor(x, z, self.y + 1.1) > self.y + PLAYER.step - 0.01;
    if (edge || (wall && d < 1.1)) this.jump = true;
  }
  /** Сбросили или сорвался: тянем туда, где есть пол. */
  private recover(self: Player): void {
    const n = this.atlas.near(self.x + self.vx * 0.4, self.y - 1, self.z + self.vz * 0.4, 5);
    if (n >= 0) this.fly(self, this.atlas.nav.x[n], this.atlas.nav.z[n]);
    if (self.gear & GEAR.JET && self.vy < 1 && this.ground.floor(self.x, self.z, self.y) < self.y - 4) this.jump = true;
  }

  // ───────────── застрял ─────────────

  private progress(self: Player, tick: number, waiting: boolean): void {
    if (this.anchorTick === 0 || waiting || Math.hypot(self.x - this.anchorX, self.y - this.anchorY, self.z - this.anchorZ) > 1.2) {
      this.anchorX = self.x; this.anchorY = self.y; this.anchorZ = self.z; this.anchorTick = tick; this.stale = 0;
      if (!waiting) this.stuckRow = 0;
      return;
    }
    this.stale = tick - this.anchorTick;
  }
  /** Пережидаем опасность: это не «застрял». */
  bide(tick: number): void { this.anchorTick = tick; this.stale = 0; this.wriggleUntil = 0; }
  /** Полсекунды давим кнопки, а с места не сдвинулись — прыгаем и ёрзаем, потом меняем дорогу. */
  private unstick(self: Player, tick: number): void {
    if (tick < this.wriggleUntil) {
      if (this.ground.firm(self.x + this.wriggleX * 0.5, self.y, self.z + this.wriggleZ * 0.5)) { this.dx = this.wriggleX; this.dz = this.wriggleZ; }
      return;
    }
    if (self.frozen || self.taunt || this.stale < 36 * (this.stuckRow + 1)) return;
    this.stuckRow++;
    this.jump = true;
    const s = chance(0.5) ? 1 : -1;
    this.wriggleX = -this.dz * s; this.wriggleZ = this.dx * s; this.wriggleUntil = tick + rint(10, 20);
    if (this.stuckRow >= 2 && this.at < this.route.n && this.route.node[this.at] < this.atlas.count) { this.avoid = this.route.node[this.at]; this.dirty = true; }
    // Прыжки на месте не помогли: отойти на пару метров и зайти иначе. Без этого бот прыгал бы на один и тот же ящик вечно.
    if (this.stuckRow >= 5) this.backOff(self, tick);
    if (this.stuckRow === 5) this.turns.trouble(`застрял в ${show([self.x, self.y, self.z])} по дороге к ${show([this.gx, this.gy, this.gz])}`);
  }

  private backOff(self: Player, tick: number): void {
    const { atlas: { nav } } = this;
    this.atlas.around(self.x, self.y, self.z, 4, this.list);
    const free = this.list.filter((n) => Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z) > 1.6 && this.ground.trace(self.x, self.y, self.z, nav.x[n], nav.z[n], 1.2));
    if (!free.length) return;
    const n = free[rint(0, free.length - 1)], x = nav.x[n] - self.x, z = nav.z[n] - self.z, d = Math.hypot(x, z);
    this.jump = false; this.wriggleX = x / d; this.wriggleZ = z / d; this.wriggleUntil = tick + rint(24, 48);
  }

  /** Клавиши, которые при таком взгляде ведут ближе всего к направлению. */
  keys(mx: number, mz: number, yaw: number, speed: number): number {
    if (mx === 0 && mz === 0) { this.pinned = 0; this.lean = 0; return 0; }
    const rel = wrapAngle(yawTo(mx, mz) - yaw);
    // Небольшая вязкость, чтобы клавиши не дребезжали на границе секторов.
    if (Math.abs(wrapAngle(rel - this.octant * EIGHTH)) > EIGHTH * 0.62) this.octant = Math.round(rel / EIGHTH) & 7;
    this.pinned = speed < MOVE.run * 0.26 ? this.pinned + 1 : Math.max(0, this.pinned - 1);
    if (this.pinned > 14) { this.pinned = 0; this.lean = Math.sin(rel - this.octant * EIGHTH) > 0 ? 16 : -16; }
    if (this.lean === 0) return KEYS[this.octant];
    const side = Math.sign(this.lean);
    this.lean -= side;
    return KEYS[(this.octant + side) & 7];
  }
}
