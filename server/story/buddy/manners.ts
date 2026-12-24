/** Как напарник ведёт себя при людях: держится рядом, не лезет под ноги и под ствол, а в затишье глумится над трупами. */
import { PEE, sec } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { GEAR } from '../../../shared/sim/step';
import { chance, rint } from '../../bots/skill';
import type { Atlas } from './atlas';
import { anyTaunt } from './fight';
import type { Ground } from './ground';
import type { Walker } from './walker';

/** Где бот относительно взгляда человека: впереди на столько метров и сбоку на столько. */
function sight(self: Player, h: Player) {
  const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw), dx = self.x - h.x, dz = self.z - h.z;
  return { fx, fz, ahead: dx * fx + dz * fz, side: dx * fz - dz * fx };
}

/** Рядом с человеком, но не под ногами и не под стволом. Возвращает, пора ли бежать. */
export function follow(self: Player, h: Player, t: number, n: number, walker: Walker, ground: Ground, atlas: Atlas): boolean {
  const d = Math.hypot(self.x - h.x, self.y - h.y, self.z - h.z), { fx, fz, ahead, side } = sight(self, h);
  if ((d < 1.3 || (ahead > 0 && ahead < 7 && Math.abs(side) < 0.6 && Math.abs(self.y - h.y) < 1.6)) && !walker.busy && self.grounded) {
    const s = side >= 0 ? 1 : -1;
    for (const k of [s, -s]) {
      const x = fz * k, z = -fx * k;
      if (!ground.trace(self.x, self.y, self.z, self.x + x * 1.4, self.z + z * 1.4, 0.6)) continue;
      if (walker.moving) walker.stop();
      walker.dx = x; walker.dz = z; walker.jump = false;
      return false;
    }
  }
  if (h.ride > 0) {
    // Человек едет по тросу — встречаем в конце.
    const { pts } = ground.world.rails[h.ride - 1].path, [x, y, z] = atlas.hops.find((o) => o.rail === h.ride - 1)?.to ?? pts[pts.length - 1];
    walker.go(x, y, z, 3);
  } else if (h.grounded || d > 14) {
    // Прыгнул — ждём, где приземлится; стоит — встаём за плечом, каждый за своим.
    const side = Math.sin(n * 2.4 + 0.6) * 1.4;
    walker.go(h.x - fx * 1.6 + Math.cos(h.yaw) * side, h.y, h.z - fz * 1.6 - Math.sin(h.yaw) * side, d > 6 ? 2.4 : 4.2);
  }
  walker.update(self, t);
  return d > 5.5;
}

/** В бою не торчим у человека перед стволом: подправить ход так, чтобы сойти с линии. */
export function aside(self: Player, humans: readonly Player[], ground: Ground, move: { x: number; z: number }): void {
  for (const h of humans) {
    const { fx, fz, ahead, side } = sight(self, h);
    if (ahead < 0.4 || ahead > 10 || Math.abs(side) > 0.8 || Math.abs(self.y - h.y) > 2) continue;
    const s = side >= 0 ? 1 : -1, x = move.x * 0.5 + fz * s, z = move.z * 0.5 - fx * s, l = Math.hypot(x, z) || 1;
    if (ground.trace(self.x, self.y, self.z, self.x + x / l, self.z + z / l, 0.6)) { move.x = x / l; move.z = z / l; }
    return;
  }
}

/** Глумление над свежим трупом: облить, поприседать или станцевать. */
export class Prank {
  at: V3 = [0, 0, 0];
  what: 'pee' | 'bow' | 'taunt' = 'pee';
  crouch = false; pee = false; taunt = 0;
  private until = 0; private since = 0; private next = sec(20);

  on(t: number): boolean { return t < this.until; }
  drop(): void { this.until = 0; }

  /** Есть ли над кем и хочется ли. eager — охота, 0..1. */
  tempted(self: Player, t: number, eager: number, corpses: readonly { p: V3; until: number }[]): boolean {
    if (t < this.next || self.gear & GEAR.CARRY) return false;
    this.next = t + sec(3);
    const c = chance(eager) ? corpses.find((c) => c.until > t && Math.hypot(c.p[0] - self.x, c.p[2] - self.z) < 9 && Math.abs(c.p[1] - self.y) < 2) : undefined;
    if (!c) return false;
    this.at = c.p; this.what = self.bladder > PEE.max * 0.4 && chance(0.55) ? 'pee' : chance(0.55) ? 'bow' : 'taunt';
    this.since = 0; this.until = t + sec(5); this.next = t + rint(sec(25), sec(70));
    return true;
  }

  /** Подойти и отвести душу. ready — взгляд уже на жертве. */
  run(self: Player, t: number, walker: Walker, ready: boolean): void {
    const [x, y, z] = this.at, reach = this.what === 'bow' ? 0.7 : 2.2;
    this.crouch = this.pee = false; this.taunt = 0;
    if (this.since === 0 && Math.hypot(x - self.x, z - self.z) > reach) {
      walker.go(x, y, z, reach); walker.update(self, t);
      if (walker.state === 'lost') this.until = t;
      if (walker.state !== 'here') return;
    }
    if (this.since === 0) { this.since = t; this.until = t + (this.what === 'bow' ? 100 : this.what === 'pee' ? rint(60, 110) : sec(3.5)); walker.stop(); }
    const age = t - this.since;
    if (this.what === 'bow') this.crouch = Math.floor(age / 8) % 2 === 0;
    else if (this.what === 'pee') this.pee = ready;
    else if (!self.taunt && age > 12 && age < 40 && Math.hypot(self.vx, self.vz) < 1) this.taunt = anyTaunt();
  }
}
