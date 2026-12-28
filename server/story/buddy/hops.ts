/** Как переходят по тросу, катапульте, площадке, на джетпаке и в прыжке: шаг за шагом, теми же кнопками, что у человека. */
import { JET, MOVE, PLAYER, RIDE, TICK_RATE } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { BTN, GEAR } from '../../../shared/sim/step';
import { yawTo } from '../../bots/aim';
import { catches, parked, widest, type Hop } from './links';
import { airTime } from './ground';
import type { Walker } from './walker';

export type HopState = 'go' | 'done' | 'fail';
/** Сколько тиков ждать, прежде чем признать, что переход не вышел. */
const PATIENCE = { rail: 420, pad: 420, mover: 60 * 45, jet: 60 * 14, jump: 420, lift: 60 * 15 } as const;
/** Дальше этого с разбега не прыгаем. */
const LEAP = MOVE.sprint * 0.9;
/** Столько ждём отправки, не отвлекаясь; дальше можно и передумать. */
const IDLE = 150;
/** Столько примеряемся к щели. Она от ожидания не сузится: пробуем другую дорогу, а не стоим, пока приказ не сменится. */
const HESITATE = 45;

export class HopRun {
  hop: Hop | null = null;
  /** Почему стоим: «ждёт площадку «лифт»». */
  why = '';
  private phase = 0;
  private since = 0;
  private bestD = Infinity;
  /** С какого тика стоим на площадке, которая никуда не едет. */
  private idleAt = 0;

  constructor(private readonly w: Walker) {}

  /** aboard — уже стоим на этой площадке. */
  begin(h: Hop, tick: number, aboard = false): void { this.hop = h; this.phase = aboard ? 1 : 0; this.since = tick; this.why = ''; this.bestD = Infinity; this.idleAt = 0; }
  stop(): void { this.hop = null; this.why = ''; }
  /** Прервать можно, только пока ещё стоим на твёрдом — или на площадке, которую всё не отправляют. */
  get committed(): boolean { return this.hop !== null && this.phase > 0 && !this.waited; }
  private waited = false;

  run(self: Player, tick: number, next: Hop | null): HopState {
    const h = this.hop!;
    this.why = ''; this.waited = false;
    if (tick - this.since > PATIENCE[h.by] && self.ride === 0) return 'fail';
    switch (h.by) {
      case 'rail': return this.rail(self, tick, h, next);
      case 'pad': return this.pad(self, h);
      case 'mover': return this.mover(self, tick, h, next);
      case 'jump': return this.jump(self, tick, h);
      case 'jet': return this.jet(self, h);
      case 'lift': return this.lift(self, h);
    }
  }

  /** Перебрались ли: стоим рядом с концом перехода или оттуда до него уже идут пешком. */
  private ashore(self: Player, h: Hop): boolean {
    const d = Math.hypot(self.x - h.to[0], self.z - h.to[2]);
    return Math.abs(self.y - h.to[1]) < 1.3 && (d < 2.5 || (d < 14 && this.w.ground.trace(self.x, self.y, self.z, h.to[0], h.to[2], 1.2)));
  }

  // ───────────── трос ─────────────

  private rail(self: Player, tick: number, h: Hop, next: Hop | null): HopState {
    const w = this.w, { world } = w.ground, { def, path } = world.rails[h.rail], off = def.pose === 'hang' ? RIDE.hang : -RIDE.stand;
    if (self.ride === h.rail + 1) {
      this.phase = 1; this.since = tick;
      path.dir(self.rideD, w.v);
      const along = yawTo(w.v[0], w.v[2]);
      path.point(Math.min(path.length, self.rideD + 10), w.p);
      w.look(w.p[0], w.p[1] - off + PLAYER.eye, w.p[2]);
      if (next && next.rail >= 0 && next.rail !== h.rail) {
        // Пересадка: смотрим вдоль троса и прыгаем в тот миг, когда дуга придётся точно на соседний.
        w.face = along;
        for (const s of SIDES) {
          const f = Math.cos(w.aim), g = -Math.sin(w.aim), up = Math.max(self.vy, 0) + MOVE.jump;
          if (catches(world, next.rail, self.x, self.y, self.z, self.vx + f * s * RIDE.leap, up, self.vz + g * s * RIDE.leap) < 0) continue;
          if (self.btn & BTN.JUMP) return 'go';
          w.jump = true; w.side = s;
          return 'done';
        }
        return 'go';
      }
      // Автор просит сойти раньше конца троса.
      const out = path.nearest(h.to[0], h.to[1] + off, h.to[2]);
      if (out < path.length - 3 && self.rideD > out - Math.hypot(self.vx, self.vz) * 0.45) w.jump = !(self.btn & BTN.JUMP);
      return 'go';
    }
    if (this.phase === 1) {
      if (self.grounded) return 'done';
      w.fly(self, h.to[0], h.to[2]);
      return 'go';
    }
    if (self.ride > 0) return 'fail';
    let d = path.nearest(self.x, self.y + off, self.z);
    const first = path.nearest(h.from[0], h.from[1] + off, h.from[2]);
    if (self.grounded && d > first + 8) d = first;
    d = Math.min(d, path.length - 1);
    path.point(d, w.p);
    const [px, py, pz] = w.p, gap = Math.hypot(px - self.x, pz - self.z), rise = py - (self.y + off);
    w.look(px, py - off + PLAYER.eye, pz);
    if (!world.works(def)) { this.since = tick; this.why = `ждёт, пока включат трос «${def.id}»`; w.stand(self, h.from[0], h.from[2]); return 'go'; }
    if (!self.grounded) {
      // Дуга и так придётся на трос — не мешаем; иначе тянем к нему вперёд по ходу.
      if (catches(world, h.rail, self.x, self.y, self.z, self.vx, self.vy, self.vz, self.airT) >= 0) return 'go';
      const t = 0.35, q = path.point(Math.min(path.length - 1, path.nearest(self.x + self.vx * t, self.y + self.vy * t + off, self.z + self.vz * t)), w.q);
      w.fly(self, q[0], q[2]);
      return 'go';
    }
    if (tick - this.since > 90 && rise < -RIDE.reachY) return 'fail';
    w.dash(self, px, pz, gap < 1.6);
    if (gap < 1.2 && rise > RIDE.reachY - 0.12 && !(self.btn & BTN.JUMP)) w.jump = true;
    return 'go';
  }

  // ───────────── катапульта ─────────────

  private pad(self: Player, h: Hop): HopState {
    const w = this.w, { world } = w.ground, { def } = world.pads[h.pad];
    w.look(def.to[0], def.to[1] + PLAYER.eye, def.to[2]);
    if (this.phase === 1) {
      if (self.grounded || self.ride > 0) return self.ride > 0 || this.ashore(self, h) ? 'done' : 'fail';
      // Бросок рассчитан точно: подруливаем, только если сбили с дуги.
      const land = airLeft(self.vy, self.y - def.to[1]);
      if (Math.hypot(self.x + self.vx * land - def.to[0], self.z + self.vz * land - def.to[2]) > 0.8) w.fly(self, def.to[0], def.to[2]);
      return 'go';
    }
    if (!self.grounded && self.vy > 3 && Math.hypot(self.x - def.x, self.z - def.z) < Math.max(def.hx, def.hz) + 1.5) { this.phase = 1; return 'go'; }
    if (!world.works(def)) { this.why = `ждёт, пока включат катапульту «${def.id}»`; return 'go'; }
    w.dash(self, def.x, def.z, true);
    return 'go';
  }

  // ───────────── площадка ─────────────

  private mover(self: Player, tick: number, h: Hop, next: Hop | null): HopState {
    const w = this.w, { ground } = w, { world } = ground, m = world.movers[h.mover], on = self.grounded && world.standingOn(self.x, self.y, self.z, self.clock) === h.mover;
    const box = widest(m.def.boxes), p = m.pos(self.clock, w.p);
    // Своё место на площадке: втроём не стоим друг в друге.
    const roomX = Math.max(0, (box[3] - box[0]) / 2 - 0.45), roomZ = Math.max(0, (box[5] - box[2]) / 2 - 0.45);
    const sx = p[0] + (box[0] + box[3]) / 2 + Math.min(roomX, 1.1) * w.spotX, sy = p[1] + box[4], sz = p[2] + (box[2] + box[5]) / 2 + Math.min(roomZ, 1.1) * w.spotZ;
    if (on) {
      this.phase = 1;
      if (next && h.exit < 0 && this.ready(self, next)) return 'done';
      const d = Math.hypot(h.to[0] - self.x, h.to[2] - self.z);
      w.look(h.to[0], h.to[1] + PLAYER.eye, h.to[2]);
      if (!w.stay && (h.exit >= 0 || !next)) {
        // Уже на берегу, хотя ступня ещё на площадке.
        if (d < 0.6 && Math.abs(self.y - h.to[1]) < 0.5) return 'done';
        if (d < 16 && ground.trace(self.x, self.y, self.z, h.to[0], h.to[2], 1.4) && Math.abs(ground.endY - h.to[1]) < 1) { w.dash(self, h.to[0], h.to[2], true); return 'go'; }
        // Причал чуть в стороне: дожидаемся, пока площадка подойдёт ближе всего, и прыгаем.
        m.pos(self.clock + 1, w.v);
        const speed = Math.hypot(w.v[0] - p[0], w.v[1] - p[1], w.v[2] - p[2]) * TICK_RATE, away = d > this.bestD + 1e-4;
        this.bestD = d;
        if (d < 9 && (speed < 0.4 || away) && this.canLeap(self, h.to[0], h.to[1], h.to[2])) { this.phase = 2; w.leapTo(self, h.to[0], h.to[2]); return 'go'; }
      }
      w.stand(self, sx, sz);
      if (!parked(m, self.clock)) this.idleAt = 0; else this.idleAt ||= tick;
      this.waited = this.idleAt > 0 && tick - this.idleAt > IDLE;
      if (this.waited) { this.why = `ждёт, пока отправят площадку «${m.def.id}»`; return 'go'; }
      this.why = `едет на площадке «${m.def.id}»`;
      return 'go';
    }
    if (this.phase === 2) {
      // В прыжке с площадки на берег.
      if (!self.grounded) { w.fly(self, h.to[0], h.to[2]); return 'go'; }
      return this.ashore(self, h) ? 'done' : 'fail';
    }
    if (self.grounded && this.phase === 1) {
      if (Math.hypot(self.x - h.to[0], self.z - h.to[2]) < 2.5 && Math.abs(self.y - h.to[1]) < 1.2) return 'done';
      if (ground.trace(self.x, self.y, self.z, h.to[0], h.to[2], 1.4)) { w.dash(self, h.to[0], h.to[2], true); return 'go'; }
      this.phase = 0;
    }
    if (!self.grounded) { w.fly(self, sx, sz); return 'go'; }
    w.look(sx, sy + PLAYER.eye * 0.7, sz);
    const near = this.nearest(self, h.mover, w.q), gap = Math.hypot(near[0] - self.x, near[2] - self.z);
    if (gap < 14 && Math.abs(sy - self.y) < 1.6 && ground.trace(self.x, self.y, self.z, near[0], near[2], 1.6) && Math.abs(ground.endY - sy) < 0.3) { w.dash(self, sx, sz, true, gap < 1.5); return 'go'; }
    if (gap < 5 && this.canLeap(self, near[0], sy, near[2])) { w.leapTo(self, near[0], near[2]); return 'go'; }
    this.why = `ждёт площадку «${m.def.id}»`;
    // Ждём у причала, но не гуськом в одной точке.
    let wx = h.from[0] + w.spotX * 0.9, wz = h.from[2] + w.spotZ * 0.9;
    if (ground.floor(wx, wz, h.from[1] + 0.4, 0.1) < h.from[1] - 0.4) { wx = h.from[0]; wz = h.from[2]; }
    if (Math.hypot(self.x - wx, self.z - wz) > 0.5 && Math.abs(self.y - h.from[1]) < 1.2 && ground.trace(self.x, self.y, self.z, wx, wz)) w.dash(self, wx, wz, true);
    return 'go';
  }

  /** Ближняя к боту точка площадки, где уже можно встать целиком. */
  nearest(self: Player, k: number, out: V3): V3 {
    const m = this.w.ground.world.movers[k], b = widest(m.def.boxes), p = m.pos(self.clock, out), pad = 0.35;
    const x0 = p[0] + b[0] + pad, x1 = p[0] + b[3] - pad, z0 = p[2] + b[2] + pad, z1 = p[2] + b[5] - pad;
    out[0] = x0 > x1 ? (x0 + x1) / 2 : Math.min(x1, Math.max(x0, self.x)); out[2] = z0 > z1 ? (z0 + z1) / 2 : Math.min(z1, Math.max(z0, self.z)); out[1] = p[1] + b[4];
    return out;
  }

  /** Можно ли прямо сейчас пересесть на следующий переход. */
  private ready(self: Player, next: Hop): boolean {
    const { ground } = this.w, { world } = ground;
    if (next.rail >= 0) {
      const { def, path } = world.rails[next.rail], off = def.pose === 'hang' ? RIDE.hang : -RIDE.stand, d = path.nearest(self.x, self.y + off, self.z);
      path.point(d, this.w.v);
      return d < path.length - 3 && Math.hypot(this.w.v[0] - self.x, this.w.v[2] - self.z) < 2.2 && Math.abs(this.w.v[1] - self.y - off) < 1.6;
    }
    if (next.mover < 0) return true;
    const n = this.nearest(self, next.mover, this.w.v), gap = Math.hypot(n[0] - self.x, n[2] - self.z);
    if (Math.abs(n[1] - self.y) < 0.45 && gap < 1.4 && ground.trace(self.x, self.y, self.z, n[0], n[2])) return true;
    return gap < 5 && this.canLeap(self, n[0], n[1], n[2]);
  }

  /** Допрыгнет ли с разбега до первого твёрдого места по дороге к точке. */
  canLeap(self: Pick<Player, 'x' | 'y' | 'z'>, x: number, y: number, z: number): boolean {
    const { ground } = this.w, d = ground.landing(self.x, self.y, self.z, x, y, z), [lx, ly, lz] = ground.at;
    return d < Infinity && ground.edge(self.x, self.y, self.z, lx, lz) + LEAP * airTimeOr(ly - self.y) > d - 0.1 && ground.leap(self.x, self.y, self.z, lx, ly, lz);
  }

  // ───────────── прыжок ─────────────

  private jump(self: Player, tick: number, h: Hop): HopState {
    const w = this.w, { ground } = w, [x, y, z] = h.to, d = Math.hypot(x - self.x, z - self.z);
    w.look(x, y + PLAYER.eye, z);
    if (self.grounded && d < 1.3 && Math.abs(self.y - y) < 0.9) return 'done';
    if (this.phase === 0) {
      const off = Math.hypot(h.from[0] - self.x, h.from[2] - self.z);
      if (off > 0.45 && Math.abs(self.y - h.from[1]) < 1) { w.dash(self, h.from[0], h.from[2], true); return 'go'; }
      if (!ground.trace(self.x, self.y, self.z, x, z, 4) && !this.canLeap(self, x, y, z)) { this.idleAt ||= tick; if (tick - this.idleAt > HESITATE) return 'fail'; this.why = `стоит у щели: ${Math.round(d * 10) / 10} м не перепрыгнуть`; w.stand(self, h.from[0], h.from[2]); return 'go'; }
      this.phase = 1;
    }
    if (self.grounded && Math.min(h.from[1], y) - self.y > 1.5) return 'fail';
    if (self.grounded && ground.trace(self.x, self.y, self.z, x, z, 4)) w.dash(self, x, z, true, true);
    else w.leapTo(self, x, z);
    return 'go';
  }

  // ───────────── джетпак ─────────────

  private jet(self: Player, h: Hop): HopState {
    const w = this.w, [x, y, z] = h.to, d = Math.hypot(x - self.x, z - self.z);
    // Джетпак сняли на полпути: дальше пешком.
    if (!(self.gear & GEAR.JET)) return this.phase > 0 ? 'done' : 'fail';
    w.look(x, y + PLAYER.eye, z);
    if (self.ride > 0) return 'fail';
    if (this.phase === 0) {
      const rise = Math.max(0, y - self.y), need = Math.min(JET.fuel - 2, (d / MOVE.sprint) * TICK_RATE * 0.56 + rise * 5 + 18);
      if (self.fuel < need) { this.why = 'заправляет джетпак'; w.stand(self, self.x, self.z); return 'go'; }
      this.phase = 1;
    }
    if (self.grounded && this.phase === 2) return this.ashore(self, h) ? 'done' : 'fail';
    w.fly(self, x, z);
    if (self.grounded) { w.jump = !(self.btn & BTN.JUMP) || self.vy <= 0; if (w.jump) this.phase = 1; return 'go'; }
    if (self.y > h.from[1] + 1.5 || d < 6) this.phase = 2;
    // Идём чуть выше цели, у самой цели садимся. Упёрлись в стену — забираем выше.
    const stuck = d > 2 && Math.hypot(self.vx, self.vz) < 0.8 ? 3 : 0, height = d > 1.6 ? Math.max(y, d > 5 ? h.from[1] : y) + 1.5 + stuck : y - 0.5;
    w.jump = self.vy < Math.min(JET.maxUp, Math.max(-5, (height - self.y) * 2.4));
    return 'go';
  }

  // ───────────── восходящий поток ─────────────

  private lift(self: Player, h: Hop): HopState {
    const w = this.w, { world } = w.ground, f = world.flows[h.flow], cx = (f.min[0] + f.max[0]) / 2, cz = (f.min[2] + f.max[2]) / 2;
    const inside = self.x > f.min[0] && self.x < f.max[0] && self.z > f.min[2] && self.z < f.max[2] && self.y < f.max[1];
    w.look(h.to[0], h.to[1] + PLAYER.eye, h.to[2]);
    if (self.ride > 0) return 'fail';
    if (this.phase === 0) {
      if (!world.works(f)) { this.why = `ждёт, пока включат поток «${f.id}»`; w.stand(self, h.from[0], h.from[2]); return 'go'; }
      if (inside && !self.grounded) this.phase = 1;
      w.dash(self, cx, cz, false, true);
      return 'go';
    }
    if (self.grounded && !inside) return this.ashore(self, h) ? 'done' : 'fail';
    if (self.y < Math.min(h.from[1], f.min[1]) - 3) return 'fail';
    // Сперва подняться выше края, потом уже тянуть к нему.
    if (self.y > h.to[1] + 0.35 || self.y > f.max[1] - 0.3) w.fly(self, h.to[0], h.to[2]); else w.fly(self, cx, cz);
    return 'go';
  }
}

const SIDES = [0, 1, -1] as const;
/** Сколько ещё лететь до высоты на drop метров ниже. */
function airLeft(vy: number, drop: number): number {
  const q = vy * vy + 2 * MOVE.gravity * drop;
  return q < 0 ? 0 : (vy + Math.sqrt(q)) / MOVE.gravity;
}
/** Время прыжка на высоту rise; недостижимо — ноль. */
const airTimeOr = (rise: number) => { const t = airTime(rise); return Number.isNaN(t) ? 0 : t; };
