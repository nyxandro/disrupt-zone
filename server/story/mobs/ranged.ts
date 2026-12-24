/** Стрелки: нейронка, дрон, турель, тролль, спамер. */
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { clamp, wrapAngle } from '../../../shared/sim/math';
import { ACT } from '../../../shared/story/common';
import { MOB, mobPoint } from '../../../shared/story/mobs';
import type { MobBody, Stage } from '../api';
import { ahead, chestY, flat, Mind, sec, spot, Strafe } from './kit';
import { SIGNAL } from './signals';

/** Поднять или опустить взгляд к точке. */
function lookAt(m: MobBody, x: number, y: number, z: number, eye: number, rate = 0.12): void {
  const want = clamp(Math.atan2(y - (m.s.y + eye), Math.hypot(x - m.s.x, z - m.s.z)), -1.4, 1.4), d = want - m.s.pitch;
  if (Math.abs(d) > 0.01) m.s.pitch += clamp(d, -rate, rate);
}

/** Тупая нейронка: очередь токенов, а каждая третья — с полной уверенностью мимо. */
export class Chatbot extends Mind {
  private readonly feet = new Strafe(7, 13, 1.9);
  private shots = 0; private off = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const seen = this.feet.step(m, s, foe);
    lookAt(m, foe.x, chestY(foe), foe.z, 1.3);
    if (seen && this.cd === 0 && flat(m, foe) < 24) { s.act(m, ACT.WINDUP); }
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT === 1) {
      this.off = s.rnd() < 0.34 ? (s.rnd() < 0.5 ? -1 : 1) * (0.16 + s.rnd() * 0.2) : 0;
      this.shout(m, s, this.off ? 'hallucinate' : 'windup', this.off ? 0.8 : 0.15);
    }
    s.face(m, foe.x, foe.z, 7); lookAt(m, foe.x, chestY(foe), foe.z, 1.3);
    if (m.actT >= sec(0.55)) { this.shots = 0; s.act(m, ACT.ATTACK); }
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 2.4);
    if (m.actT < this.shots * 6) return;
    if (this.shots >= 6) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.5); return; }
    this.shots++;
    const from = mobPoint(m.s, this.shots % 2 ? 0.3 : -0.3, 0.95, -0.45);
    if (!this.off) { s.shoot(m, 'token', from, foe, { dmg: 4, spread: 0.045, lead: 0.35, push: 0.5 }); return; }
    const c = Math.cos(this.off), n = Math.sin(this.off), dx = foe.x - from[0], dz = foe.z - from[2];
    s.shoot(m, 'token', from, [from[0] + dx * c + dz * n, chestY(foe), from[2] - dx * n + dz * c], { dmg: 4, spread: 0.02, push: 0.5 });
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 26) { s.act(m, ACT.IDLE); this.feet.drop(); } }
}

/** Дрон: кружит над головами, заходит на цель и роняет посылку. Замкнуло — падает сам. */
export class Drone extends Mind {
  private angle = -1; private lost = 0; private mark: { cancel(): void } | null = null;
  private high(s: Stage, x: number, y: number, z: number): number {
    const roof = s.world.ray(x, y + 1.9, z, 0, 1, 0, 6);
    return y + 1.9 + Math.min(2.6, (roof ? roof.t : 6) - 0.9);
  }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    if (!s.sees(m, foe)) this.lost++; else this.lost = Math.max(0, this.lost - 4);
    // Потерял из виду — летит по дорогам, как все, и под притолоками.
    if (this.lost > 50) { this.lost = Math.min(this.lost, 80); this.angle = -1; s.walk(m, spot(foe), m.def.speed); return; }
    if (this.angle < 0) this.angle = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + Math.PI * 2;
    if (m.s.p0 !== 1 && this.cd < sec(0.8)) m.s.p0 = 1;
    this.angle += this.side * 0.012 * (0.8 + this.k * 0.5);
    const r = 4.6 + this.k * 1.8, y = this.high(s, m.s.x, foe.y, m.s.z) - this.k * 0.5 + Math.sin(s.tick * 0.05 + this.k * 9) * 0.25;
    s.glide(m, [foe.x + Math.sin(this.angle) * r, Math.max(y, foe.y + 1.6), foe.z + Math.cos(this.angle) * r], m.def.speed);
    s.face(m, foe.x, foe.z, 5); lookAt(m, foe.x, chestY(foe), foe.z, 0.2);
    if (Math.hypot(m.vx, m.vz) < 0.5 && (s.tick + m.age) % 40 === 0) this.side = -this.side;
    if (this.cd === 0 && flat(m, foe) < 9 && s.sees(m, foe)) s.act(m, ACT.SPECIAL);
  }
  /** Заход: летит туда, где цель сейчас будет. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    const at: V3 = [foe.x + foe.vx * 0.3, this.high(s, foe.x, foe.y, foe.z), foe.z + foe.vz * 0.3];
    s.glide(m, at, m.def.speed * 1.35);
    if (flat(m, { x: at[0], z: at[2] }) < 0.8) { s.act(m, ACT.WINDUP); return; }
    if (m.actT > sec(2.4)) { s.act(m, ACT.IDLE); this.rest(m, s, 1); }
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT === 1) {
      const y = foe.y;
      this.mark = s.strike({ shape: 'circle', at: [m.s.x, y + 0.02, m.s.z], r: 2.3, delay: 2.05, dmg: 0, look: 'bomb' });
      this.shout(m, s, 'windup', 0);
    }
    if (m.actT < sec(0.42)) return;
    m.s.p0 = 0; this.mark = null;
    s.shoot(m, 'bomb', [m.s.x, m.s.y - 0.25, m.s.z], [m.s.x, m.s.y - 5, m.s.z], { dmg: 20, blast: 2.5, push: 6 });
    s.emote(m, 'drop');
    s.act(m, ACT.RECOVER); this.rest(m, s, 3);
  }
  protected override recover(m: MobBody, s: Stage, foe: Player): void {
    // Уходит дальше по курсу, а не висит над своей же посылкой.
    const d = Math.hypot(m.vx, m.vz) || 1;
    s.glide(m, [m.s.x + (m.vx / d) * 3, this.high(s, m.s.x, foe.y, m.s.z), m.s.z + (m.vz / d) * 3], m.def.speed);
    if (m.actT > 34) { s.act(m, ACT.IDLE); this.angle = -1; }
  }
  /** Не успел бросить — метку убираем; брошенная посылка долетит и без хозяина. */
  private miss(): void { this.mark?.cancel(); this.mark = null; }
  onHurt(_m: MobBody, _s: Stage, hit: { part?: string }): void { if (hit.part === SIGNAL.SHORT) this.miss(); }
  onDeath(): void { this.miss(); }
}

/** Турникет-турель: дуло поворачивает медленно и бьёт ровно туда, куда смотрит. После капчи работает на игроков. */
export class Turret extends Mind {
  /** Капча её вербует (см. MobSystem.blind). */
  readonly turns = true;
  private shots = 0; private yaw = 0; private seen = 0;
  private prey: MobBody | null = null;

  override tick(m: MobBody, s: Stage): void {
    if (m.s.flags & MOB.ALLY) { this.serve(m, s); return; }
    this.prey = null;
    super.tick(m, s);
  }
  /** Повернуть дуло к точке; true — навелась. */
  private aim(m: MobBody, s: Stage, x: number, y: number, z: number, rate: number): boolean {
    s.face(m, x, z, rate); lookAt(m, x, y, z, 1.08, rate / 60);
    return Math.abs(wrapAngle(Math.atan2(-(x - m.s.x), -(z - m.s.z)) - m.s.yaw)) < 0.07;
  }
  private bolt(m: MobBody, s: Stage, dmg: number): void {
    const [x, z] = ahead(m), c = Math.cos(m.s.pitch), from: V3 = [m.s.x + x * c * 0.75, m.s.y + 1.08 + Math.sin(m.s.pitch) * 0.75, m.s.z + z * c * 0.75];
    s.shoot(m, 'bolt', from, [from[0] + x * c * 10, from[1] + Math.sin(m.s.pitch) * 10, from[2] + z * c * 10], { dmg, spread: 0.012, push: 1.5 });
  }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    if (!s.sees(m, foe) || flat(m, foe) > 32) {
      // Скучает: водит дулом по проходу.
      if (this.seen > 0) this.seen--;
      else if (m.actT % 4 === 0) { if (m.age < 5) this.yaw = m.s.yaw; const a = this.yaw + Math.sin(s.tick * 0.012 + this.k * 6) * 0.7; s.face(m, m.s.x - Math.sin(a) * 5, m.s.z - Math.cos(a) * 5, 2.4); }
      return;
    }
    this.seen = 90;
    if (this.aim(m, s, foe.x, chestY(foe), foe.z, 1.35) && this.cd === 0) s.act(m, ACT.WINDUP);
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT === 1) this.shout(m, s, 'windup', 0);
    this.aim(m, s, foe.x, chestY(foe), foe.z, 1.1);
    if (m.actT >= sec(0.45)) { this.shots = 0; s.act(m, ACT.ATTACK); }
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    this.aim(m, s, foe.x, chestY(foe), foe.z, 0.85);
    if (m.actT < this.shots * 11) return;
    if (this.shots >= 4) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.3); return; }
    this.shots++; this.bolt(m, s, 8);
  }
  /** На стороне игроков: стреляет по ближайшему мобу. */
  private serve(m: MobBody, s: Stage): void {
    if (this.cd > 0) this.cd--;
    if (!this.prey?.alive || s.tick % 40 === 0) {
      let best: MobBody | null = null, bd = 30;
      for (const o of s.mobs) {
        if (o === m || !o.alive || o.s.flags & (MOB.ALLY | MOB.SAFE)) continue;
        const d = Math.hypot(o.s.x - m.s.x, o.s.z - m.s.z);
        if (d < bd && s.world.sees(m.s.x, m.s.y + 1.1, m.s.z, o.s.x, o.s.y + o.def.height * 0.6, o.s.z)) { bd = d; best = o; }
      }
      this.prey = best;
    }
    const { prey } = this;
    if (!prey) return;
    if (this.aim(m, s, prey.s.x, prey.s.y + prey.def.height * 0.55, prey.s.z, 3.2) && this.cd === 0) { this.cd = 13; this.bolt(m, s, 17); if (m.s.act !== ACT.ATTACK) s.act(m, ACT.ATTACK); }
  }
}

/** Патентный тролль: издали ведёт лазером, замирает и бьёт больно. Осмеянный вылезает из укрытия и бежит драться. */
export class Troll extends Mind {
  private readonly feet = new Strafe(12, 24, 3);
  private yaw = 0; private pitch = 0; private angry = 0;
  private charge = 0;
  onHurt(m: MobBody, s: Stage, hit: { part?: string }): void {
    if (hit.part !== SIGNAL.TAUNT) return;
    this.angry = sec(5); this.cd = 0;
    if (m.s.act === ACT.SPECIAL) s.act(m, ACT.IDLE);
  }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe);
    if (this.angry > 0) this.angry--;
    if (d < 2 && this.cd === 0 && Math.abs(foe.y - m.s.y) < 1.4) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup'); return; }
    if (this.angry > 0) { s.walk(m, spot(foe), m.def.speed * 1.55); return; }
    const seen = this.feet.step(m, s, foe);
    lookAt(m, foe.x, chestY(foe), foe.z, 1.5);
    if (this.charge > 0) { this.charge--; return; }
    if (seen && this.cd === 0 && d > 4) { this.yaw = m.s.yaw; this.pitch = m.s.pitch; s.act(m, ACT.SPECIAL); this.shout(m, s, 'aim', 0.4); }
  }
  /** Лазер догоняет цель с отставанием, а последнюю четверть секунды стоит на месте: в этот миг и надо отпрыгнуть. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    const from = mobPoint(m.s, 0.28, 1.45, -0.7), locked = m.actT > sec(1.05), dx = foe.x - from[0], dz = foe.z - from[2], dy = chestY(foe) - from[1];
    if (!locked) {
      const w = 0.028 + s.hard * 0.008;
      this.yaw = wrapAngle(this.yaw + clamp(wrapAngle(Math.atan2(-dx, -dz) - this.yaw), -w, w));
      this.pitch += clamp(Math.atan2(dy, Math.hypot(dx, dz)) - this.pitch, -w, w);
      if (!s.sees(m, foe) && m.actT > 25) { s.act(m, ACT.IDLE); this.charge = 40; return; }
    }
    const c = Math.cos(this.pitch), ux = -Math.sin(this.yaw) * c, uy = Math.sin(this.pitch), uz = -Math.cos(this.yaw) * c;
    s.face(m, m.s.x + ux * 5, m.s.z + uz * 5, 9); m.s.pitch = clamp(this.pitch, -1.4, 1.4);
    const wall = s.world.ray(from[0], from[1], from[2], ux, uy, uz, 45), t = wall ? wall.t : 45;
    s.beam(m.id, from, [from[0] + ux * t, from[1] + uy * t, from[2] + uz * t], { r: locked ? 0.05 : 0.02, dps: 0, look: 'laser', warn: true });
    if (m.actT < sec(1.3)) return;
    s.shoot(m, 'bolt', from, [from[0] + ux * 20, from[1] + uy * 20, from[2] + uz * 20], { dmg: 30, speed: 62, push: 6 });
    s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage): void { if (m.actT > 14) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.2); this.feet.drop(); } }
  /** Вблизи бьёт папкой патентов. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 4);
    if (m.actT < sec(0.42)) return;
    s.swipe(m, { reach: 1.8, arc: 1.7, dmg: 13, push: 7, up: 2.4 });
    s.act(m, ACT.RECOVER); this.rest(m, s, 1.1);
  }
}

/** Спамер: не стоит на месте и кидает окна, которые ползут за тобой. */
export class Spammer extends Mind {
  private readonly feet = new Strafe(5, 11, 1.2);
  private shots = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const seen = this.feet.step(m, s, foe, m.def.speed * 1.1);
    if (seen && this.cd === 0 && flat(m, foe) < 17) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.4); }
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 7);
    if (m.actT >= sec(0.5)) { this.shots = 0; s.act(m, ACT.ATTACK); }
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 5);
    if (m.actT < this.shots * 13) return;
    const n = m.s.flags & MOB.RAGE ? 4 : 3;
    if (this.shots >= n) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.4); this.feet.drop(); return; }
    const a = (this.shots - (n - 1) / 2) * 0.55, from = mobPoint(m.s, a, 1.5, -0.45), dx = foe.x - from[0], dz = foe.z - from[2], c = Math.cos(a), q = Math.sin(a);
    this.shots++;
    // Вылетают веером и сходятся на цели.
    s.shoot(m, 'spam', from, [from[0] + dx * c - dz * q, chestY(foe) + 0.4, from[2] + dx * q + dz * c], { dmg: 6, speed: 8.5, home: 1.25, push: 0.5, also: 'blind' });
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 20) s.act(m, ACT.IDLE); }
}
