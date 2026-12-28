/** Тело моба на сервере и его ноги: дороги по карте путей, полёт, гравитация, стены, расталкивание. */
import { MOVE, PLAYER, TICK_MS, sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import type { Mob, Player } from '../../shared/schema';
import { clamp, wrapAngle } from '../../shared/sim/math';
import type { World } from '../../shared/sim/world';
import { MOB, type HitPart, type MobDef } from '../../shared/story/mobs';
import { DROP, JUMP, newPath, WALK, type Path } from '../bots/nav';
import type { MobBody, MobBrain, MobRef } from './api';
import type { Gate } from './entry';
import type { StoryHost } from './host';

/** Ближе этого по горизонтали цель считается стоящей ровно над мобом или под ним, м. */
const ABOVE = 0.05;

export const DT = TICK_MS / 1000;
const SKIN = 0.001;
/** На скольких узлах пути вперёд ищем, куда можно срезать по прямой. */
const LOOKAHEAD = 24;
/** Высота полёта по дорогам: пролезает под притолоку двери. */
const HOVER = 1.35;
/** Поиск пути дорогой: за тик его делает не больше одного моба. */
const SEARCHES = 1;

export class Unit implements MobBody, MobRef {
  vx = 0; vy = 0; vz = 0;
  grounded = false;
  foe: Player | null = null;
  alive = true;
  age = 0;
  /** Сколько тиков действие стояло на паузе (пролёт камеры): мозг продолжит с того же места. */
  held = 0;
  readonly m = this;

  /** Прочность щита; Infinity — не ломается. */
  shield = 0; shieldMax = 0; shieldUp = false;
  /** Выход, через который он появляется; null — уже на сцене. */
  gate: Gate | null = null;
  /** До какого тика действует; 0 — нет. */
  stunUntil = 0; blindUntil = 0; wetUntil = 0; soakUntil = 0; allyUntil = 0; tauntUntil = 0; dazeUntil = 0;
  /** До этого тика замыкание не повторится: передышка. */
  shockFree = 0;
  /** Накопленные секунды под струёй. */
  volt = 0; pee = 0; soakedAt = 0; mockedAt = -1e9;
  allyBy: Player | null = null;
  lastBy: Player | null = null; lastByAt = -1e9;
  readonly hurtBy = new Map<string, number>();
  /** Зоны, в которые недавно целились: номер зоны значит что-то только для той позы, в которой его посчитали. */
  readonly zones: HitPart[] = [];
  seenBy: Player | null = null; seenAt = -1e9; seenOk = false;

  // ── что мозг попросил в этот тик ──
  wx = 0; wy = 0; wz = 0; want = 0;
  faced = false;
  /** Тиков после толчка, пока ноги скользят. */
  loose = 0;
  sepX = 0; sepZ = 0;
  legs: Legs | null = null;
  /** Обход стен в полёте: выбранный обход и до какого тика его держим. */
  dodge = 0; dodgeAt = 0;

  constructor(private readonly clock: { readonly tick: number }, readonly s: Mob, readonly def: MobDef, readonly brain: MobBrain, /** Порядковый номер: разводит дорогие проверки по разным тикам. */ readonly n: number, public hp: number) {}
  get id(): string { return this.s.id; }
  get actT(): number { return this.clock.tick - this.s.actAt - this.held; }
  /** Ещё не вылез: ни толкнуть, ни ранить, ни увидеть. */
  get inside(): boolean { return this.gate?.stage === 'warn'; }
  has(bit: number): boolean { return (this.s.flags & bit) !== 0; }
  set(bit: number, on: boolean): void { const f = on ? this.s.flags | bit : this.s.flags & ~bit; if (f !== this.s.flags) this.s.flags = f; }
  /** Во сколько раз быстрее или медленнее обычного ходит прямо сейчас. */
  pace(tick: number): number {
    const f = this.s.flags;
    return (f & MOB.RAGE ? 1.25 : 1) * (f & MOB.SOAKED ? 0.8 : 1) * (f & MOB.WET ? 0.88 : 1) * (f & MOB.BLIND ? 0.5 : 1) * (tick < this.dazeUntil ? 0.55 : 1);
  }
}

interface Legs {
  path: Path; at: number;
  /** Куда проложен путь и когда можно искать снова. */
  gx: number; gy: number; gz: number; next: number; valid: boolean; avoid: number; seed: number;
  direct: boolean; directAt: number;
  /** Куда шли в прошлый раз: в воздухе направление не пересматривают. */
  dx: number; dz: number;
  lastWalk: number; ax: number; az: number; anchorAt: number; sideUntil: number; side: number; stuck: number;
}

/** Рабочая точка: двигаем её, а в схему пишем один раз. */
const P = { x: 0, y: 0, z: 0 };
const p0: V3 = [0, 0, 0], p1: V3 = [0, 0, 0];
const NO_BANS: ReadonlySet<number> = new Set();
/** Обходы в полёте: поворот вбок и вверх, рад. */
const DODGES: readonly (readonly [number, number])[] = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.5], [1.2, 0.2], [-1.2, 0.2], [0, 1.3], [1.9, 0.3], [-1.9, 0.3]];

export class Motion {
  private searches = 0;
  private readonly xs: number[] = [];
  private readonly ys: number[] = [];
  private readonly zs: number[] = [];
  constructor(private readonly h: StoryHost) {}

  begin(): void { this.searches = 0; }

  // ───────────── просьбы мозга ─────────────

  /** Дойти по дорогам карты. true — уже там. */
  walk(u: Unit, to: V3, speed: number): boolean {
    const { s } = u, { tick } = this.h;
    const dx = to[0] - s.x, dz = to[2] - s.z, d = Math.hypot(dx, dz);
    if (d < 0.4 && Math.abs(to[1] - s.y) < 1.6) return true;
    const L = u.legs ??= { path: newPath(), at: 0, gx: 0, gy: 0, gz: 0, next: 0, valid: false, avoid: -1, seed: Math.floor(this.h.rnd() * 1024), direct: false, directAt: 0, dx: 0, dz: 0, lastWalk: -9, ax: s.x, az: s.z, anchorAt: tick, sideUntil: 0, side: 1, stuck: 0 };
    if (tick - L.lastWalk > 3) { L.ax = s.x; L.az = s.z; L.anchorAt = tick; L.stuck = 0; }
    L.lastWalk = tick;
    if (u.def.move === 'fly') { this.waft(u, L, to, speed); return false; }
    u.want = speed * u.pace(tick);
    if (!u.grounded && !L.valid) { u.wx = L.dx; u.wz = L.dz; return false; }
    if (u.grounded && tick >= L.directAt) {
      L.directAt = tick + 9 + (u.n % 5);
      L.direct = d > ABOVE && this.clear(u, to, d);
      if (L.direct) L.valid = false;
    }
    // Цель прямо над головой или под ногами (игрок улетел по трубе): направления нет, 0/0 навсегда заморозил бы моба.
    if (L.direct && d > ABOVE) { u.wx = dx / d; u.wz = dz / d; }
    else this.follow(u, L, to, d);
    if (u.grounded) this.unstick(u, L, tick);
    L.dx = u.wx; L.dz = u.wz;
    return false;
  }

  /** Прямо к точке. script — сквозь всё, fly — огибая стены, остальные — по полу напролом. */
  glide(u: Unit, to: V3, speed: number): boolean {
    const { s, def } = u, { tick } = this.h, v = speed * u.pace(tick);
    const dx = to[0] - s.x, dy = to[1] - s.y, dz = to[2] - s.z;
    if (def.move === 'script') {
      const d = Math.hypot(dx, dy, dz), k = d <= v * DT ? 1 : (v * DT) / d;
      s.x += dx * k; s.y += dy * k; s.z += dz * k;
      u.vx = dx * k / DT; u.vy = dy * k / DT; u.vz = dz * k / DT;
      return k === 1;
    }
    if (def.move !== 'fly') {
      const d = Math.hypot(dx, dz);
      if (d < 0.25) return true;
      u.wx = dx / d; u.wz = dz / d; u.want = v;
      return false;
    }
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.35) return true;
    u.wx = dx / d; u.wy = dy / d; u.wz = dz / d;
    // У самой цели сбавляем, чтобы не проскакивать туда-сюда.
    u.want = Math.min(v, d * 4);
    if (tick >= u.dodgeAt) { u.dodgeAt = tick + 8 + (u.n % 3); u.dodge = this.pickDodge(u, d); }
    if (u.dodge) turn(u, DODGES[u.dodge]);
    return false;
  }

  face(u: Unit, x: number, z: number, rate: number): void {
    u.faced = true;
    const dx = x - u.s.x, dz = z - u.s.z;
    if (dx * dx + dz * dz < 1e-4) return;
    this.turnTo(u, Math.atan2(-dx, -dz), rate);
  }
  private turnTo(u: Unit, yaw: number, rate: number): void {
    const d = wrapAngle(yaw - u.s.yaw), max = rate * DT;
    if (Math.abs(d) > 0.004) u.s.yaw = wrapAngle(u.s.yaw + clamp(d, -max, max));
  }

  // ───────────── дороги ─────────────

  /** Можно ли идти напрямую: видно, пол без обрыва. */
  private clear(u: Unit, to: V3, d: number): boolean {
    const { s } = u, { world, nav } = this.h;
    if (d > 22 || !u.grounded || !world.sees(s.x, s.y + 0.8, s.z, to[0], to[1] + 0.8, to[2])) return false;
    const { probe } = nav;
    return probe.trace(s.x, s.y, s.z, to[0], to[2], world.broken, 0.24) && !probe.fell && probe.endY > to[1] - 2.4 && probe.endY < to[1] + 0.7;
  }

  private follow(u: Unit, L: Legs, to: V3, d: number): void {
    const { s } = u, { nav, tick } = this.h;
    const moved = Math.hypot(to[0] - L.gx, to[2] - L.gz) + Math.abs(to[1] - L.gy) * 0.7;
    const stale = !L.valid || L.at >= L.path.n || moved > Math.max(1.6, d * 0.2);
    if (stale && tick >= L.next && this.searches < SEARCHES && (u.grounded || u.def.boss)) {
      this.searches++;
      this.search(u, L, to, d);
    }
    if (!L.valid || L.at >= L.path.n) { this.grope(u, to, d); return; }
    const p = L.path;
    for (let guard = 0; guard < 3 && L.at < p.n; guard++) {
      const n = p.node[L.at], kind = p.kind[L.at], dy = nav.y[n] - s.y, dist = Math.hypot(nav.x[n] - s.x, nav.z[n] - s.z);
      const ok = kind === JUMP ? dist < 0.5 && dy < 0.1 && dy > -1.3 : kind === DROP ? dist < 1 && Math.abs(dy) < 0.7 : dist < 0.42 && Math.abs(dy) < 1;
      if (!ok) break;
      L.at++;
      if (L.at < p.n) this.extend(u, L);
    }
    if (L.at >= p.n) { L.valid = false; this.grope(u, to, d); return; }
    if ((tick + u.n) % 11 === 0 && u.grounded) this.extend(u, L);
    const n = p.node[L.at], x = nav.x[n] - s.x, z = nav.z[n] - s.z, l = Math.hypot(x, z);
    if (l > 1e-3) { u.wx = x / l; u.wz = z / l; }
    // Стекло поперёк дороги: сквозь него и вваливаются.
    const g = p.glass[L.at];
    if (g >= 0 && l < 1.3 && !this.h.world.broken.has(g)) this.h.combat.breakGlass(g, [s.x + u.wx * 0.5, s.y + u.def.height * 0.6, s.z + u.wz * 0.5], [u.wx * 6, 1, u.wz * 6]);
    if (u.grounded && p.kind[L.at] === JUMP && nav.y[n] - s.y > 0.3 && l < 1.1) { u.vy = MOVE.jump; u.grounded = false; }
  }

  private search(u: Unit, L: Legs, to: V3, d: number): void {
    const { s } = u, { nav, tick, world } = this.h;
    L.next = tick + sec(0.5) + Math.floor(this.h.rnd() * 24) + Math.min(90, Math.floor(d * 1.5));
    L.gx = to[0]; L.gy = to[1]; L.gz = to[2]; L.at = 0; L.valid = false;
    const from = this.node(s.x, u.def.move === 'fly' ? Math.max(s.y - 30, floorAt(world, s.x, s.y, s.z, 30)) : s.y, s.z, 2), goal = this.node(to[0], to[1], to[2], 4);
    if (from < 0 || goal < 0) return;
    L.valid = nav.search(from, goal, L.seed, L.avoid, world.broken, NO_BANS, L.path);
    L.avoid = -1;
    // Дороги нет (цель на другом острове): дойдём до ближайшего места и не будем искать каждые полсекунды.
    if (!L.path.complete) L.next = tick + sec(2.2) + Math.floor(this.h.rnd() * 60);
    if (L.valid && u.def.move !== 'fly') this.extend(u, L);
  }
  /** Узел общей сети рядом, а если его нет — любой: острова уровня с первым не связаны. */
  private node(x: number, y: number, z: number, cells: number): number {
    const { nav } = this.h;
    for (let up = 0; up < 3; up++) {
      // Цель в прыжке или на джетпаке: спускаемся к полу под ней.
      const n = nav.nodeAt(x, y - up * 1.2, z, cells);
      const any = n >= 0 ? n : nav.nodeAt(x, y - up * 1.2, z, cells, false);
      if (any >= 0) return any;
    }
    return -1;
  }

  /** Срезаем: самая дальняя точка пути, до которой можно идти по прямой. */
  private extend(u: Unit, L: Legs, y = u.s.y): void {
    const { s } = u, { nav, world } = this.h, p = L.path;
    if (p.kind[L.at] !== WALK) return;
    const lim = Math.min(p.n - 1, L.at + LOOKAHEAD);
    let last = L.at;
    while (last < lim && p.kind[last + 1] === WALK) last++;
    for (let k = last; k > L.at; k = L.at + ((k - L.at) >> 1)) {
      const n = p.node[k];
      if (nav.probe.trace(s.x, y, s.z, nav.x[n], nav.z[n], world.broken, 0.24) && !nav.probe.fell && Math.abs(nav.probe.endY - nav.y[n]) < 0.3) { L.at = k; return; }
    }
  }

  /** Дороги нет: идём прямо, пока под ногами есть пол. */
  private grope(u: Unit, to: V3, d: number): void {
    // Цель ровно над или под ногами: идти некуда, а деление на ноль отправило бы моба в «не число» сквозь пол.
    if (d < ABOVE) { u.want = 0; return; }
    const dx = (to[0] - u.s.x) / d, dz = (to[2] - u.s.z) / d;
    if (u.grounded && floorAt(this.h.world, u.s.x + dx * 0.7, u.s.y, u.s.z + dz * 0.7, 1.4) === -Infinity) { u.want = 0; return; }
    u.wx = dx; u.wz = dz;
  }

  private unstick(u: Unit, L: Legs, tick: number): void {
    if (tick < L.sideUntil) { const { wx, wz } = u; u.wx = -wz * L.side; u.wz = wx * L.side; return; }
    if (tick - L.anchorAt < 36) return;
    const moved = Math.hypot(u.s.x - L.ax, u.s.z - L.az);
    L.ax = u.s.x; L.az = u.s.z; L.anchorAt = tick;
    if (moved > u.want * 0.12 || u.want < 0.3) { L.stuck = 0; return; }
    L.stuck++;
    L.side = this.h.rnd() < 0.5 ? 1 : -1; L.sideUntil = tick + 12 + Math.floor(this.h.rnd() * 14);
    if (L.valid && L.at < L.path.n) L.avoid = L.path.node[L.at];
    L.valid = false; L.direct = false; L.directAt = tick + 50; L.next = Math.min(L.next, tick + 14);
    if (u.grounded && L.stuck > 1) { u.vy = MOVE.jump * 0.8; u.grounded = false; }
  }

  // ───────────── полёт ─────────────

  /** Лететь к цели, которой не видно: по тем же дорогам, что и пешие, на высоте роста, чтобы проходить двери. */
  private waft(u: Unit, L: Legs, to: V3, speed: number): void {
    const { s } = u, { nav, tick, world } = this.h, y = s.y + u.def.height / 2, d = Math.hypot(to[0] - s.x, to[2] - s.z);
    if (tick >= L.directAt) { L.directAt = tick + 12; L.direct = world.sees(s.x, y, s.z, to[0], to[1] + HOVER, to[2]); }
    if (L.direct) { L.valid = false; this.glide(u, [to[0], to[1] + HOVER, to[2]], speed); return; }
    const p = L.path, moved = Math.hypot(to[0] - L.gx, to[2] - L.gz);
    if ((!L.valid || L.at >= p.n || moved > Math.max(2.5, d * 0.25)) && tick >= L.next && this.searches < SEARCHES) { this.searches++; this.search(u, L, to, d); }
    if (!L.valid || L.at >= p.n) { this.glide(u, [to[0], to[1] + HOVER + 1.5, to[2]], speed); return; }
    const shut = (k: number) => p.glass[k] >= 0 && !world.broken.has(p.glass[k]);
    // Срезаем углы так, будто идём под собой пешком: дрон не шире человека.
    if ((tick + u.n) % 8 === 0) { const feet = floorAt(world, s.x, s.y, s.z, 3.5); if (feet > -Infinity) this.extend(u, L, feet); }
    const n = p.node[L.at], near = Math.hypot(nav.x[n] - s.x, nav.z[n] - s.z);
    if (shut(L.at)) { if (near < 1.6) this.h.combat.breakGlass(p.glass[L.at], [s.x, y, s.z], [u.vx, 0, u.vz]); }
    else if (near < 0.5 && ++L.at >= p.n) { L.valid = false; return; }
    const t = p.node[L.at], x = nav.x[t] - s.x, h = nav.y[t] + HOVER - s.y, z = nav.z[t] - s.z, l = Math.hypot(x, h, z) || 1;
    u.wx = x / l; u.wy = h / l; u.wz = z / l; u.want = speed * u.pace(tick);
  }

  private pickDodge(u: Unit, d: number): number {
    const { s, def } = u, y = s.y + def.height / 2, max = Math.min(d, 2.6) + def.half;
    const { wx, wy, wz } = u;
    let best = 0, room = -1;
    for (let i = 0; i < DODGES.length; i++) {
      u.wx = wx; u.wy = wy; u.wz = wz;
      turn(u, DODGES[i]);
      const hit = this.h.world.ray(s.x, y, s.z, u.wx, u.wy, u.wz, max);
      if (!hit) { best = i; break; }
      if (hit.t > room) { room = hit.t; best = i; }
    }
    u.wx = wx; u.wy = wy; u.wz = wz;
    return best;
  }

  // ───────────── расталкивание ─────────────

  separate(units: readonly Unit[], squad: readonly Player[]): void {
    const { xs, ys, zs } = this, n = units.length;
    for (let i = 0; i < n; i++) { const u = units[i]; xs[i] = u.s.x; ys[i] = u.s.y; zs[i] = u.s.z; u.sepX = u.sepZ = 0; }
    for (let i = 0; i < n; i++) {
      const a = units[i], ma = weight(a);
      if (a.def.move === 'script' || !a.alive || a.inside) continue;
      for (let j = i + 1; j < n; j++) {
        const dx = xs[j] - xs[i];
        if (dx > 3 || dx < -3) continue;
        const b = units[j], dz = zs[j] - zs[i], r = (a.def.half + b.def.half) * 1.08;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r || b.def.move === 'script' || !b.alive || b.inside) continue;
        if (ys[j] > ys[i] + a.def.height || ys[i] > ys[j] + b.def.height) continue;
        const mb = weight(b), all = ma + mb;
        if (all === Infinity && ma === mb) continue;
        const d = Math.sqrt(d2), k = 1 - d / r, push = 1 + 4 * k;
        // Стоят ровно друг в друге: разводим в сторону, зависящую от номера.
        const ux = d > 0.02 ? dx / d : Math.sin(a.n * 2.4), uz = d > 0.02 ? dz / d : Math.cos(a.n * 2.4);
        const ka = ma === Infinity ? 0 : mb === Infinity ? 1 : mb / all, kb = 1 - ka;
        a.sepX -= ux * push * ka; a.sepZ -= uz * push * ka; b.sepX += ux * push * kb; b.sepZ += uz * push * kb;
      }
      // За поднятым щитом упираются: игрока отодвигают, а не уступают ему.
      if (ma === Infinity || a.def.move === 'fly' || a.has(MOB.SHIELD)) continue;
      for (const p of squad) {
        const dx = xs[i] - p.x, dz = zs[i] - p.z, r = a.def.half + PLAYER.half + 0.12, d = Math.hypot(dx, dz);
        if (d >= r || d < 0.02 || Math.abs(p.y - ys[i]) > 1.6) continue;
        const push = 3.2 * (1 - d / r);
        a.sepX += (dx / d) * push; a.sepZ += (dz / d) * push;
      }
    }
  }

  // ───────────── шаг ─────────────

  step(u: Unit): void {
    const { s, def } = u, { world, tick } = this.h;
    if (u.loose > 0) u.loose--;
    if (def.move === 'script' || u.inside) return;
    if (def.move === 'fly') { this.fly(u); return; }
    const idle = u.want === 0 && u.sepX === 0 && u.sepZ === 0 && u.vx * u.vx + u.vz * u.vz < 1e-3;
    // Стоящему незачем каждый тик ощупывать пол; но ворота под ним могли и открыться.
    if (idle && u.grounded && u.vy <= 0 && world.movers.length === 0 && (tick + u.n) % 10) return;
    const own = def.boss || def.move === 'still';
    // Карта путей построена под человека: ростом и шириной с него же проходим двери, а от стен широких отжимает squeeze().
    const half = own ? def.half : Math.min(def.half, PLAYER.half), height = own ? def.height : Math.min(def.height, PLAYER.height);
    P.x = s.x; P.y = s.y; P.z = s.z;
    if (world.movers.length && u.vy <= 0.5) {
      const k = world.standingOn(P.x, P.y, P.z, tick - 1, half);
      if (k >= 0) { const m = world.movers[k]; m.pos(tick - 1, p0); m.pos(tick, p1); P.y += p1[1] - p0[1]; slide(world, p1[0] - p0[0], p1[2] - p0[2], half, height); }
    }
    if (def.move === 'still') { u.want = 0; u.vx = u.vz = u.sepX = u.sepZ = 0; }
    if (!own && def.half > 0.5 && u.grounded && (tick + u.n) % 3 === 0) this.squeeze(u);
    if (u.grounded) {
      const k = 1 - Math.exp(-(u.loose > 0 ? 6 : 13) * DT);
      u.vx += (u.wx * u.want - u.vx) * k; u.vz += (u.wz * u.want - u.vz) * k;
    } else if (u.want > 0) {
      const k = 1 - Math.exp(-2.4 * DT);
      u.vx += (u.wx * u.want - u.vx) * k; u.vz += (u.wz * u.want - u.vz) * k;
    }
    u.vy = Math.max(-MOVE.maxVel, u.vy - MOVE.gravity * DT);
    const dx = (u.vx + u.sepX) * DT, dz = (u.vz + u.sepZ) * DT, was = u.grounded;
    const x0 = P.x, y0 = P.y, z0 = P.z;
    const hit = slide(world, dx, dz, half, height);
    if (hit && was) {
      // Ступенька: то же движение, приподнявшись; берём вариант, где прошли дальше.
      const ax = P.x, az = P.z;
      P.x = x0; P.z = z0;
      const lift = vertical(world, PLAYER.step, half, height);
      P.y += lift;
      const again = slide(world, dx, dz, half, height);
      P.y += vertical(world, -lift, half, height);
      if ((P.x - x0) ** 2 + (P.z - z0) ** 2 <= (ax - x0) ** 2 + (az - z0) ** 2 + 1e-7) { P.x = ax; P.y = y0; P.z = az; stop(u, hit); } else stop(u, again);
    } else stop(u, hit);

    const dy = u.vy * DT;
    let moved = vertical(world, dy, half, height);
    P.y += moved;
    if (dy < 0 && moved > dy + 1e-6) { u.grounded = true; u.vy = 0; }
    else if (dy > 0 && moved < dy - 1e-6) u.vy = 0;
    else if (was && u.vy <= 0) {
      moved = vertical(world, -PLAYER.step, half, height);
      if (moved > -PLAYER.step + 1e-6) { P.y += moved; u.vy = 0; u.grounded = true; } else u.grounded = false;
    } else u.grounded = false;
    if (!u.faced && u.want > 0.3) this.turnTo(u, Math.atan2(-u.wx, -u.wz), 9);
    write(s);
  }

  private fly(u: Unit): void {
    const { s, def } = u, { world } = this.h, half = def.boss ? def.half : Math.min(def.half, 0.3);
    P.x = s.x; P.y = s.y; P.z = s.z;
    if (u.has(MOB.STUN)) { u.vy = Math.max(-MOVE.maxVel, u.vy - MOVE.gravity * DT); u.vx *= 0.97; u.vz *= 0.97; }
    else {
      const k = 1 - Math.exp(-(u.loose > 0 ? 2 : 5) * DT);
      u.vx += (u.wx * u.want - u.vx) * k; u.vy += (u.wy * u.want - u.vy) * k; u.vz += (u.wz * u.want - u.vz) * k;
    }
    stop(u, slide(world, (u.vx + u.sepX) * DT, (u.vz + u.sepZ) * DT, half, def.height));
    const dy = u.vy * DT, moved = vertical(world, dy, half, def.height);
    u.grounded = dy < 0 && moved > dy + 1e-6;
    if (Math.abs(moved - dy) > 1e-6) { u.vy = 0; if (u.grounded) { u.vx *= 0.8; u.vz *= 0.8; } }
    P.y += moved;
    if (!u.faced && u.want > 0.3) this.turnTo(u, Math.atan2(-u.wx, -u.wz), 5);
    write(s);
  }

  /** Широкого моба отжимает от стен, пока место есть с другой стороны; в двери он протискивается. */
  private squeeze(u: Unit): void {
    const { world } = this.h, r = u.def.half, y = P.y + 0.7;
    const gap = (dx: number, dz: number) => { const h = world.ray(P.x, y, P.z, dx, 0, dz, r); return h ? r - h.t : 0; };
    const e = gap(1, 0), w = gap(-1, 0), s = gap(0, 1), n = gap(0, -1);
    if (!e !== !w) u.sepX += (w - e) * 9;
    if (!s !== !n) u.sepZ += (n - s) * 9;
  }
}

const weight = (u: Unit): number => (u.def.boss || u.def.move === 'still' ? Infinity : u.def.half * u.def.half);
function stop(u: Unit, hit: number): void { if (hit & 1) u.vx = 0; if (hit & 2) u.vz = 0; }
/** Мелкую дрожь в сеть не пускаем. */
function write(s: Mob): void {
  if (Math.abs(P.x - s.x) > 1e-3) s.x = P.x;
  if (Math.abs(P.y - s.y) > 1e-3) s.y = P.y;
  if (Math.abs(P.z - s.z) > 1e-3) s.z = P.z;
}
function turn(u: Unit, by: readonly [number, number]): void {
  const c = Math.cos(by[0]), s = Math.sin(by[0]), x = u.wx * c + u.wz * s, z = -u.wx * s + u.wz * c;
  const y = clamp(u.wy + Math.sin(by[1]), -0.95, 0.95), h = Math.hypot(x, z), k = Math.sqrt(1 - y * y) / Math.max(h, 1e-6);
  u.wx = x * k; u.wy = y; u.wz = z * k;
}

/** Высота пола под точкой не глубже depth или -Infinity. */
export function floorAt(world: World, x: number, y: number, z: number, depth: number): number {
  const h = world.ray(x, y + 0.6, z, 0, -1, 0, depth + 0.6);
  return h ? y + 0.6 - h.t : -Infinity;
}

/** Сдвиг рабочей точки по полу с упором в стены. Биты ответа: 1 — упёрлись по x, 2 — по z. */
function slide(world: World, dx: number, dz: number, half: number, h: number): number {
  const b = world.b, y0 = P.y + SKIN, y1 = P.y + h - SKIN;
  let hit = 0;
  if (dx !== 0) {
    let nx = P.x + dx;
    for (const i of world.near(Math.min(P.x, nx) - half, P.z - half, Math.max(P.x, nx) + half, P.z + half)) {
      const o = i * 6;
      if (y1 <= b[o + 1] || y0 >= b[o + 4] || P.z + half <= b[o + 2] || P.z - half >= b[o + 5]) continue;
      if (dx > 0 && P.x + half <= b[o] + SKIN && nx + half > b[o]) { nx = b[o] - half; hit |= 1; }
      else if (dx < 0 && P.x - half >= b[o + 3] - SKIN && nx - half < b[o + 3]) { nx = b[o + 3] + half; hit |= 1; }
    }
    P.x = nx;
  }
  if (dz !== 0) {
    let nz = P.z + dz;
    for (const i of world.near(P.x - half, Math.min(P.z, nz) - half, P.x + half, Math.max(P.z, nz) + half)) {
      const o = i * 6;
      if (y1 <= b[o + 1] || y0 >= b[o + 4] || P.x + half <= b[o] + 1e-6 || P.x - half >= b[o + 3] - 1e-6) continue;
      if (dz > 0 && P.z + half <= b[o + 2] + SKIN && nz + half > b[o + 2]) { nz = b[o + 2] - half; hit |= 2; }
      else if (dz < 0 && P.z - half >= b[o + 5] - SKIN && nz - half < b[o + 5]) { nz = b[o + 5] + half; hit |= 2; }
    }
    P.z = nz;
  }
  return hit;
}

/** Сколько реально удаётся пройти по вертикали. */
function vertical(world: World, dy: number, halfW: number, h: number): number {
  const half = halfW - 1e-5, b = world.b;
  let ny = P.y + dy;
  for (const i of world.near(P.x - half, P.z - half, P.x + half, P.z + half)) {
    const o = i * 6;
    if (P.x + half <= b[o] || P.x - half >= b[o + 3] || P.z + half <= b[o + 2] || P.z - half >= b[o + 5]) continue;
    if (dy < 0 && P.y >= b[o + 4] - 0.01 && ny < b[o + 4]) ny = b[o + 4];
    else if (dy > 0 && P.y + h <= b[o + 1] + 0.01 && ny + h > b[o + 1]) ny = b[o + 1] - h;
  }
  return ny - P.y;
}
