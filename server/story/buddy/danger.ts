/** Чего бояться: удары по площади, волны, лучи и ловушки карты. Знаем только то, что видит и человек, — по событиям боя. */
import { MOVE, PLAYER, RIDE, TICK_RATE } from '../../../shared/config';
import type { FxEvent, V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { hazardAt, type HazardState } from '../../../shared/sim/machines';
import { PROJECTILES } from '../../../shared/sim/projectile';
import type { World } from '../../../shared/sim/world';
import type { Ground } from './ground';

const DT = 1 / TICK_RATE;
/** Просчитываем столько вперёд и с таким шагом, тиков. */
const AHEAD = 60, EVERY = 4;
const SAMPLES = AHEAD / EVERY + 1;
const MARGIN = 0.22;
/** От пули и ловушки хватает шага: считаем с запасом на удачу и пробуем всегда. */
const SIDESTEP = [{ pace: MOVE.sprint, turn: 0, margin: MARGIN, hurry: false }] as const;
/** Как уносить ноги от удара по площади: сперва боком, не прерывая стрельбы; не успеть — развернуться и бежать; и так впритык — хотя бы попробовать. turn — сколько метров съедает разворот. */
const ESCAPES = [{ pace: MOVE.run * 0.95, turn: 0, margin: MARGIN, hurry: false }, { pace: MOVE.sprint, turn: 0.3, margin: MARGIN, hurry: true }, { pace: MOVE.sprint, turn: 0, margin: -0.1, hurry: true }] as const;
/** Полуширина бегущей волны вместе с телом. */
const WAVE = 0.75;

interface Strike { id: number; shape: 'circle' | 'ring' | 'box' | 'cone'; x: number; y: number; z: number; fx: number; fz: number; r: number; r2: number; w: number; hit: number; end: number; seen: number }
interface Beam { a: V3; b: V3; va: V3; vb: V3; r: number; at: number; until: number; seen: number; warn: boolean }
/** Летящий снаряд моба: где был в тик at. */
interface Shot { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; r: number; at: number; until: number }
/** Ловушка в разные мгновения вперёд: рамка [x0,y0,z0,x1,y1,z1] и бьёт ли. */
interface Trap { on: Uint8Array; box: Float32Array; dmg: number }

export type Pose = 'stand' | 'crouch' | 'jump';
export interface Dodge {
  /** Куда уходить; нули — стоять или идти своей дорогой (own). */
  dx: number; dz: number;
  /** Движение не трогаем: хватает присесть или подпрыгнуть. */
  own: boolean;
  jump: boolean; crouch: boolean;
  /** Боком не успеть: развернуться и бежать. */
  hurry: boolean;
  /** Удар по площади, а не пуля: не до прыжков. */
  big: boolean;
}

export class Dangers {
  private readonly strikes: Strike[] = [];
  private readonly beams = new Map<string, Beam>();
  private readonly shots = new Map<number, Shot>();
  /** Какие из них летят в того, за кого сейчас думаем. */
  private readonly aimed: Shot[] = [];
  private readonly traps: Trap[];
  private trapsAt = -1;
  private readonly state: HazardState = { phase: 'off', k: 0, pos: [0, 0, 0] };
  private readonly out: Dodge = { dx: 0, dz: 0, own: true, jump: false, crouch: false, hurry: false, big: false };
  private readonly pt: V3 = [0, 0, 0];

  constructor(private readonly world: World, private readonly ground: Ground) {
    this.traps = world.hazards.map((h) => ({ on: new Uint8Array(SAMPLES), box: new Float32Array(SAMPLES * 6), dmg: h.def.dmg }));
  }

  hear(e: FxEvent, tick: number): void {
    if (e.k === 'strike') {
      this.strikes.push({ id: e.id, shape: e.shape, x: e.p[0], y: e.p[1], z: e.p[2], fx: -Math.sin(e.yaw), fz: -Math.cos(e.yaw), r: e.r, r2: e.r2, w: e.w, hit: tick + e.delay, end: tick + e.delay + e.life, seen: tick });
      if (this.strikes.length > 48) this.strikes.shift();
    } else if (e.k === 'strikeEnd') {
      const i = this.strikes.findIndex((s) => s.id === e.id);
      if (i >= 0) this.strikes.splice(i, 1);
    } else if (e.k === 'proj') {
      const d = PROJECTILES[e.kind];
      this.shots.set(e.id, { x: e.p[0], y: e.p[1], z: e.p[2], vx: e.v[0], vy: e.v[1], vz: e.v[2], g: d.gravity, r: d.radius, at: tick, until: tick + d.life });
    } else if (e.k === 'projEnd') this.shots.delete(e.id);
    else if (e.k === 'beam') {
      const old = this.beams.get(e.id), dt = old ? tick - old.at : 0;
      // По двум последним кадрам видно, куда луч ведут.
      const rate = (n: V3, o: V3): V3 => (old && dt > 0 && dt < 20 ? [(n[0] - o[0]) / dt, (n[1] - o[1]) / dt, (n[2] - o[2]) / dt] : [0, 0, 0]);
      this.beams.set(e.id, { a: e.from, b: e.to, va: rate(e.from, old?.a ?? e.from), vb: rate(e.to, old?.b ?? e.to), r: e.r, at: tick, until: tick + e.life + 2, seen: old?.seen ?? tick, warn: e.warn });
    }
  }
  clear(): void { this.strikes.length = 0; this.beams.clear(); this.shots.clear(); }

  /** Раз в тик, до мыслей. */
  begin(tick: number): void {
    for (let i = this.strikes.length - 1; i >= 0; i--) if (tick > this.strikes[i].end + 1) this.strikes.splice(i, 1);
    for (const [id, b] of this.beams) if (tick > b.until) this.beams.delete(id);
    for (const [id, q] of this.shots) if (tick > q.until) this.shots.delete(id);
    if (this.traps.length && tick - this.trapsAt >= EVERY) { this.trapsAt = tick; this.sample(tick); }
  }
  private sample(tick: number): void {
    const { hazards } = this.world, s = this.state;
    for (let i = 0; i < hazards.length; i++) {
      const { def, path } = hazards[i], t = this.traps[i], works = this.world.works(def);
      for (let k = 0; k < SAMPLES; k++) {
        t.on[k] = 0;
        if (!works) continue;
        hazardAt(def, path, tick + k * EVERY, s);
        if (s.phase !== 'on') continue;
        t.on[k] = 1;
        for (let a = 0; a < 3; a++) { t.box[k * 6 + a] = s.pos[a] + def.box[a]; t.box[k * 6 + a + 3] = s.pos[a] + def.box[a + 3]; }
      }
    }
  }

  /** Отобрать снаряды, которые пройдут рядом: от остальных и не дёргаемся. */
  private incoming(p: Player, tick: number, react: number): void {
    this.aimed.length = 0;
    for (const q of this.shots.values()) {
      if (tick - q.at < react) continue;
      const t0 = (tick - q.at) * DT, dx = q.x + q.vx * t0 - p.x, dz = q.z + q.vz * t0 - p.z, v2 = q.vx * q.vx + q.vz * q.vz, t = v2 > 0.1 ? -(dx * q.vx + dz * q.vz) / v2 : 0;
      if (t < 0 || t > AHEAD * DT || Math.hypot(dx + q.vx * t, dz + q.vz * t) > 2.2) continue;
      this.aimed.push(q);
      if (this.aimed.length >= 4) return;
    }
  }

  /**
   * Сколько боли ждёт в ближайшую секунду, если двигаться в эту сторону (единичный вектор или нули) не дальше len метров.
   * Первое касание остаётся в first — тиков до него.
   */
  first = 0;
  /** С какой скоростью побежит и насколько отстанет, пока разгоняется. */
  private pace = 0; private lag = 0; private margin = MARGIN;
  private pain(p: Player, tick: number, react: number, ux: number, uz: number, len: number, pose: Pose, rail: number): number {
    let sum = 0;
    this.first = AHEAD + 1;
    const path = rail >= 0 ? this.world.rails[rail] : null, off = path ? (path.def.pose === 'hang' ? -RIDE.hang : RIDE.stand) : 0, v = Math.hypot(p.vx, p.vy, p.vz);
    const h = pose === 'crouch' ? PLAYER.crouchHeight : PLAYER.height, pt = this.pt;
    // Летящего несёт по дуге, пока под ногами не окажется пол.
    const air = !p.grounded && !path, ground = air ? Math.max(this.ground.floor(p.x, p.z, p.y + 0.1), this.ground.floor(p.x + p.vx * 0.4, p.z + p.vz * 0.4, p.y + 0.1)) : 0;
    /** Где окажемся через k тиков. */
    const at = (k: number) => {
      const t = k * DT;
      if (air) { pt[0] = p.x + p.vx * t; pt[2] = p.z + p.vz * t; pt[1] = Math.max(ground, p.y + p.vy * t - MOVE.gravity * t * t / 2); return pt; }
      if (path) { path.path.point(p.rideD + v * t, pt); pt[1] += off; } else { const l = Math.min(len, Math.max(0, (pose === 'crouch' ? MOVE.crouch : this.pace) * t - this.lag)); pt[0] = p.x + ux * l; pt[1] = p.y; pt[2] = p.z + uz * l; }
      if (pose === 'jump') pt[1] += Math.max(0, MOVE.jump * t - MOVE.gravity * t * t / 2);
      return pt;
    };
    const hurt = (k: number, w: number) => { sum += w; if (k < this.first) this.first = k; };
    for (const s of this.strikes) {
      if (tick - s.seen < react) continue;
      if (s.shape === 'ring') {
        const speed = (s.r2 - s.r) / Math.max(1, s.end - s.hit);
        if (Math.hypot(p.x - s.x, p.z - s.z) > s.r2 + 4 || path) continue;
        for (let k = 0; k <= AHEAD; k += 3) {
          const age = tick + k - s.hit;
          if (age < 0) continue;
          if (tick + k > s.end) break;
          const q = at(k), dy = q[1] - s.y;
          if (dy < -0.7 || dy > 0.9 || (pose === 'jump' && k > 0 && k < 42) || Math.abs(Math.hypot(q[0] - s.x, q[2] - s.z) - (s.r + speed * age)) > WAVE) continue;
          hurt(k, 12);
          break;
        }
        continue;
      }
      const k = s.hit - tick;
      if (k < 0 || k > AHEAD + 40) continue;
      const q = at(k), dx = q[0] - s.x, dz = q[2] - s.z, dy = q[1] - s.y, d = Math.hypot(dx, dz), ahead = dx * s.fx + dz * s.fz;
      if (dy < -1.6 || dy > 2.6) continue;
      const m = PLAYER.half + this.margin;
      const inside = s.shape === 'circle' ? d < s.r + m : s.shape === 'box' ? ahead > -m && ahead < s.r + m && Math.abs(dx * s.fz - dz * s.fx) < s.w / 2 + m : d < s.r + m && (d < 0.8 || ahead / d > Math.cos(Math.min(Math.PI, s.w / 2 + 0.12)));
      if (inside) hurt(k, 20);
    }
    for (const b of this.beams.values()) {
      if (tick - b.seen < react) continue;
      for (let k = 0; k <= 36; k += 6) {
        const q = at(k);
        if (this.beamHits(b, tick + k - b.at, q[0], q[1], q[2], h)) hurt(k, b.warn ? 2 : 4);
      }
    }
    for (const s of this.aimed) for (let k = 0; k <= AHEAD; k += 3) {
      const t = (tick + k - s.at) * DT, q = at(k), r = s.r + PLAYER.half + 0.12, y = s.y + s.vy * t - s.g * t * t / 2;
      if ((s.x + s.vx * t - q[0]) ** 2 + (s.z + s.vz * t - q[2]) ** 2 > r * r || y < q[1] - s.r || y > q[1] + h + s.r) continue;
      hurt(k, 3);
      break;
    }
    const from = Math.floor((tick - this.trapsAt) / EVERY);
    for (const t of this.traps) for (let k = from; k < SAMPLES; k++) {
      // Запас в несколько тиков: на бегу время не угадать точно.
      if (!t.on[k] && !(k > 0 && t.on[k - 1]) && !(k + 1 < SAMPLES && t.on[k + 1])) continue;
      const o = (t.on[k] ? k : k > 0 && t.on[k - 1] ? k - 1 : k + 1) * 6, j = Math.max(0, this.trapsAt + k * EVERY - tick), q = at(j), g = PLAYER.half + 0.12;
      if (q[0] + g < t.box[o] || q[0] - g > t.box[o + 3] || q[2] + g < t.box[o + 2] || q[2] - g > t.box[o + 5] || q[1] + h + 0.05 < t.box[o + 1] || q[1] - 0.05 > t.box[o + 4]) continue;
      hurt(j, 6);
    }
    return sum;
  }

  private beamHits(b: Beam, age: number, x: number, y: number, z: number, h: number): boolean {
    const ax = b.a[0] + b.va[0] * age, ay = b.a[1] + b.va[1] * age, az = b.a[2] + b.va[2] * age;
    const dx = b.b[0] + b.vb[0] * age - ax, dz = b.b[2] + b.vb[2] * age - az, dy = b.b[1] + b.vb[1] * age - ay, l2 = dx * dx + dz * dz;
    // Ближайшее место луча на виде сверху и высота там: тело стоит столбом.
    const t = l2 > 0.01 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, r = b.r + PLAYER.half + MARGIN;
    if ((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 > r * r) return false;
    const at = ay + dy * t;
    return l2 <= 0.01 ? true : at + b.r + 0.05 > y && at - b.r - 0.05 < y + h;
  }

  /** Опасно ли идти в эту сторону; wx, wz — куда бот собирался и как быстро. null — всё спокойно. */
  advise(p: Player, tick: number, react: number, wx: number, wz: number, speed: number): Dodge | null {
    this.incoming(p, tick, react);
    if (!this.strikes.length && !this.beams.size && !this.traps.length && !this.aimed.length) return null;
    const rail = p.ride - 1, o = this.out;
    const wl = Math.hypot(wx, wz), ux = wl > 0 ? wx / wl : 0, uz = wl > 0 ? wz / wl : 0;
    this.pace = speed; this.lag = wl > 0 ? 0.1 * Math.max(0, speed - Math.max(0, p.vx * ux + p.vz * uz)) : 0;
    const bad = this.pain(p, tick, react, ux, uz, 9, 'stand', rail), soon = this.first;
    o.dx = 0; o.dz = 0; o.own = true; o.jump = false; o.crouch = false; o.hurry = false; o.big = bad >= HIT;
    if (bad === 0) return null;
    // Дёшево: пригнуться или подпрыгнуть, не меняя дороги.
    if (this.pain(p, tick, react, ux, uz, 9, 'crouch', rail) === 0) { if (soon < 26 || p.crouch) o.crouch = true; return o; }
    if (p.grounded || rail >= 0) {
      this.pace = speed;
      const hop = this.pain(p, tick, react, ux, uz, 9, 'jump', rail);
      if (hop === 0 && soon < 30) { o.jump = true; return o; }
      // Прыгать рано: волна ещё далеко.
      if (soon >= 30 && this.onlyLow(p, tick, react)) return o;
    }
    if (rail >= 0) { if (soon < 24) o.crouch = true; return o; }
    // В полёте можно только поджать ноги.
    if (!p.grounded) { o.crouch = soon < 14; return o; }
    // Постоять — тоже ход: ловушка может отработать впереди.
    let best = this.pain(p, tick, react, 0, 0, 0, 'stand', -1) + 0.6, bx = 0, bz = 0, own = false;
    if (bad < best) { best = bad; own = true; }
    const base = Math.atan2(ux, uz), lag = this.lag;
    for (const e of o.big ? ESCAPES : SIDESTEP) {
      if (e.hurry && best < HIT) break;
      this.pace = e.pace; this.margin = e.margin;
      for (let i = 0; i < 12; i++) {
        const a = (wl > 0 ? base : 0) + ((i & 1 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 6, x = Math.sin(a), z = Math.cos(a);
        this.lag = o.big ? 0.1 * Math.max(0, e.pace - p.vx * x - p.vz * z) + e.turn : lag;
        for (const len of LENS) {
          const c = this.pain(p, tick, react, x, z, len, 'stand', -1) + len * 0.15 + (wl > 0 ? (1 - (x * ux + z * uz)) * 0.3 : 0.2);
          if (c >= best || !this.ground.trace(p.x, p.y, p.z, p.x + x * len, p.z + z * len, 0.8)) continue;
          best = c; bx = x; bz = z; own = false; o.hurry = e.hurry;
        }
      }
    }
    this.margin = MARGIN;
    o.own = own; o.dx = bx; o.dz = bz;
    // Из круга уже не выйти — хоть подпрыгнуть.
    o.jump = best > 10 && soon < 16;
    return o;
  }
  /** Впереди только волны: от них не бегут, их перепрыгивают. */
  private onlyLow(p: Player, tick: number, react: number): boolean {
    return !this.traps.length && !this.beams.size && !this.aimed.length && this.strikes.every((s) => s.shape === 'ring' || tick - s.seen < react || Math.hypot(p.x - s.x, p.z - s.z) > s.r + 4);
  }
}
const LENS = [1.6, 3.2, 5, 8] as const;
/** Боль от удара по площади не меньше этой: ради такого бросают дела. */
const HIT = 10;
