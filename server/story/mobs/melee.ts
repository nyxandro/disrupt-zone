/** Ближний бой: стажёры, эйчарка со щитом, вирусы и баги. */
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { ACT } from '../../../shared/story/common';
import { MOB, mobPoint } from '../../../shared/story/mobs';
import type { MobBody, Stage } from '../api';
import { ahead, busy, flat, Mind, offFace, placeNear, sec, spot } from './kit';
import { SIGNAL } from './signals';

const FISTS = ['intern', 'hr'];

/** Стажёр: заходит сбоку, ждёт очереди и лезет с кружкой. По одному безобиден, толпой берёт в кольцо. */
export class Intern extends Mind {
  /** Сколько не может дотянуться: на шкаф, на край крыши или на джетпак в ответ летит резюме. */
  private away = 0; private lob = false;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe), level = Math.abs(foe.y - m.s.y) < 1.3;
    if (d < 1.85 && level && this.cd === 0) {
      if (busy(s, foe, FISTS) < 3) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.2); return; }
      this.cd = 12;
    }
    this.away = level && d < 12 && Math.hypot(m.vx, m.vz) > 0.5 ? 0 : this.away + 1;
    if (this.away > 150 && this.cd === 0 && d > 2.8 && d < 16 && s.sees(m, foe)) { this.lob = true; s.act(m, ACT.WINDUP); this.shout(m, s, 'throw', 0.3); return; }
    const pace = m.def.speed * (0.92 + this.k * 0.22);
    if (!level && this.away > 70 && d < 5) {
      // Под шкафом стоять без толку: отходит, чтобы докинуть.
      const a = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + this.side * 0.3;
      if (s.walk(m, [foe.x + Math.sin(a) * 4, m.s.y, foe.z + Math.cos(a) * 4], pace) || d > 2.8) s.face(m, foe.x, foe.z, 7);
      return;
    }
    if (d > 7 || !level) { s.walk(m, spot(foe), pace); return; }
    // Дугой: одни слева, другие справа. Пока удар не готов — кружит, не прижимаясь.
    const near = this.cd > 0 && d < 3 ? 2.3 : 1.05, now = Math.atan2(m.s.x - foe.x, m.s.z - foe.z);
    const a = now + this.side * (near > 2 ? 0.7 : Math.min(0.95, d * 0.16)), to: V3 = [foe.x + Math.sin(a) * near, foe.y, foe.z + Math.cos(a) * near];
    if (s.walk(m, to, near > 2 ? pace * 0.6 : pace) || near > 2) s.face(m, foe.x, foe.z, 7);
    // Упёрся в стену — в другую сторону.
    if ((s.tick + m.age) % 50 === 0 && Math.hypot(m.vx, m.vz) < 0.4) this.side = -this.side;
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 3.2);
    if (m.actT < sec(0.45)) return;
    if (this.lob) {
      this.lob = false; this.away = 90;
      s.shoot(m, 'paper', mobPoint(m.s, 0.3, 1.35, -0.4), foe, { dmg: 6, spread: 0.05, lead: 0.3, push: 1 });
      s.act(m, ACT.RECOVER); this.rest(m, s, 1.8);
      return;
    }
    s.act(m, ACT.ATTACK);
    const [x, z] = ahead(m);
    m.vx += x * 5; m.vz += z * 5;
  }
  protected override attack(m: MobBody, s: Stage): void {
    if (m.actT === 4) { s.swipe(m, { reach: 1.65, arc: 1.5, dmg: 9, push: 2.2 }); return; }
    if (m.actT > 12) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.2); }
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 24) s.act(m, ACT.IDLE); }
}

/** Эйчарка: в строю плечом к плечу, лицом к цели, затыкает проход щитом. Кидая отказ, на миг открывается. */
export class Hr extends Mind {
  private armed = false; private broken = false;
  private slot: V3 | null = null;
  private throws = 0;
  override tick(m: MobBody, s: Stage): void {
    if (!this.armed) { this.armed = true; this.broken = false; s.flag(m, MOB.SHIELD, true); }
    super.tick(m, s);
    if (m.s.flags & MOB.SHIELD && s.tick % 4 === 0) this.block(m, s);
  }
  /** Сквозь поднятый щит не пройти: упёршегося выдавливает назад. */
  private block(m: MobBody, s: Stage): void {
    for (const p of s.squad) if (flat(m, p) < 1.05 && Math.abs(p.y - m.s.y) < 1.2 && offFace(m, p.x, p.z) < 0.95) { const [x, z] = ahead(m); s.shove(p, [x * 4.4, 0, z * 4.4]); }
  }
  onHurt(m: MobBody, s: Stage, hit: { part?: string }): void {
    if (hit.part !== SIGNAL.SHIELD) return;
    this.broken = true;
    s.flag(m, MOB.RAGE, true);
  }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe), turn = this.broken ? 6 : 1.7;
    if (!this.broken && !(m.s.flags & MOB.SHIELD)) s.flag(m, MOB.SHIELD, true);
    if (this.cd === 0 && offFace(m, foe.x, foe.z) < 0.5) {
      if (d < 2 && Math.abs(foe.y - m.s.y) < 1.4) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup'); return; }
      if (d > 4.5 && d < 20 && s.sees(m, foe)) { this.throws = 0; s.act(m, ACT.SPECIAL); if (!this.broken) s.flag(m, MOB.SHIELD, false); this.shout(m, s, 'throw', 0.35); return; }
    }
    if (this.broken) { s.walk(m, spot(foe), 3.3); return; }
    if (!this.slot || (s.tick + m.age) % 20 === 0) this.slot = this.line(m, s, foe);
    if (s.walk(m, this.slot) || d < 9) s.face(m, foe.x, foe.z, turn);
  }
  /** Место в строю: шеренга поперёк направления на цель, в двух шагах от неё. */
  private line(m: MobBody, s: Stage, foe: Player): V3 {
    let n = 0, at = 0, cx = 0, cz = 0;
    for (const o of s.mobs) {
      if (o.def.key !== 'hr' || !(o.s.flags & MOB.SHIELD) || o.s.flags & MOB.INSIDE || o.foe !== foe || Math.hypot(o.s.x - m.s.x, o.s.z - m.s.z) > 11) continue;
      if (o === m) at = n;
      n++; cx += o.s.x; cz += o.s.z;
    }
    if (!n) return spot(foe);
    cx /= n; cz /= n;
    const d = Math.hypot(cx - foe.x, cz - foe.z) || 1, ux = (cx - foe.x) / d, uz = (cz - foe.z) / d, off = (at - (n - 1) / 2) * 1.3, keep = Math.min(n < 2 ? 0.95 : 1.6, d);
    return [foe.x + ux * keep - uz * off, foe.y, foe.z + uz * keep + ux * off];
  }
  /** Тычок щитом: больно не очень, но отбрасывает из прохода. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 2.2);
    if (m.actT < sec(0.5)) return;
    s.act(m, ACT.ATTACK);
    const [x, z] = ahead(m);
    m.vx += x * 5.5; m.vz += z * 5.5;
  }
  protected override attack(m: MobBody, s: Stage): void {
    if (m.actT === 4) { s.swipe(m, { reach: 1.9, arc: 1.7, dmg: 12, push: 7.5, up: 2.6 }); return; }
    if (m.actT > 14) { s.act(m, ACT.RECOVER); this.rest(m, s, this.broken ? 0.8 : 1.5); }
  }
  /** Папка с отказом; без щита — веером. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 3);
    const n = this.broken ? 3 : 1;
    if (m.actT < sec(0.5) + this.throws * 9) return;
    if (this.throws < n) {
      this.throws++;
      s.shoot(m, 'paper', mobPoint(m.s, 0.35, 1.45, -0.5), foe, { dmg: 9, spread: n > 1 ? 0.09 : 0.03, lead: 0.5, push: 2, also: 'slow' });
      return;
    }
    s.act(m, ACT.RECOVER); this.rest(m, s, this.broken ? 1.6 : 3);
  }
  protected override recover(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 1.7);
    if (m.actT < 26) return;
    s.act(m, ACT.IDLE);
    if (!this.broken) s.flag(m, MOB.SHIELD, true);
  }
}

/** Вирус скачет дугой и бьёт на лету; погибая, делится. */
export class Virus extends Mind {
  private leapt = false; private bitten = false;
  /** Сколько прыжков подряд не приблизили к цели (стекло, перила) и сколько тиков после этого идти пешком. */
  private vain = 0; private before = 0; private plod = 0;
  constructor(private readonly o: { up: number; far: number; dmg: number; pause: number; split: number }) { super(); }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const { o } = this, d = flat(m, foe);
    if (this.plod > 0) this.plod--;
    if (!m.grounded) { this.sting(m, s, foe); if (this.plod > 0 || d >= 9) s.walk(m, spot(foe)); return; }
    if (this.plod === 0 && d < 9 && Math.abs(foe.y - m.s.y) < 2 && s.sees(m, foe)) {
      s.face(m, foe.x, foe.z, 8);
      if (this.cd === 0) s.act(m, ACT.WINDUP);
      return;
    }
    // Далеко: семенит по дороге мелкими подскоками.
    s.walk(m, spot(foe));
    if (this.cd === 0) { this.cd = 22 + Math.floor(this.k * 10); m.vy = o.up * 0.5; m.grounded = false; }
  }
  /** Приседает, сжимается — и прыгает туда, где цель окажется. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    const { o } = this;
    s.face(m, foe.x, foe.z, 7);
    if (m.actT < sec(o.pause)) return;
    const t = (2 * o.up) / 17, x = foe.x + foe.vx * t * 0.45 - m.s.x, z = foe.z + foe.vz * t * 0.45 - m.s.z, d = Math.hypot(x, z) || 1, v = Math.min(d + 0.4, o.far) / t;
    m.vx = (x / d) * v; m.vz = (z / d) * v; m.vy = o.up; m.grounded = false;
    this.leapt = true; this.bitten = false; this.before = d;
    s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    if (!m.grounded || m.actT < 4) { this.sting(m, s, foe); return; }
    this.leapt = false;
    this.vain = !this.bitten && flat(m, foe) > Math.max(1.4, this.before - 0.5) ? this.vain + 1 : 0;
    if (this.vain > 1) { this.vain = 0; this.plod = sec(3); }
    s.act(m, ACT.RECOVER); this.rest(m, s, 0.35);
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 14) s.act(m, ACT.IDLE); }
  private sting(m: MobBody, s: Stage, foe: Player): void {
    if (!this.leapt || this.bitten) return;
    if (!s.swipe(m, { reach: m.def.half + 0.35, arc: 6.3, dmg: this.o.dmg, push: 3, up: 1.5 })) return;
    this.bitten = true;
    // Отскок от того, в кого врезался.
    const d = flat(m, foe) || 1;
    m.vx = ((m.s.x - foe.x) / d) * 3; m.vz = ((m.s.z - foe.z) / d) * 3; m.vy = Math.max(m.vy, 3);
  }
  onDeath(m: MobBody, s: Stage): void {
    for (let i = 0; i < this.o.split; i++) {
      const at = placeNear(s, m, spot(m.s), 0.3, 0.9, 0.55) ?? spot(m.s), kid = s.spawn('virusling', [at[0], at[1] + 0.3, at[2]], { how: 'none' }).m;
      kid.vx = (at[0] - m.s.x) * 5; kid.vz = (at[2] - m.s.z) * 5; kid.vy = 5;
    }
    if (this.o.split) s.emote(m, 'split');
  }
}

/** Баг: петляет, кусает за ногу и удирает. Опасен только роем. */
export class Bug extends Mind {
  private flee = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe);
    if (this.flee > 0) {
      this.flee--;
      const a = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + this.side * 0.8;
      if (d < 5) { s.walk(m, [m.s.x + Math.sin(a) * 2, m.s.y, m.s.z + Math.cos(a) * 2], m.def.speed); return; }
    }
    if (d < 1.35 && Math.abs(foe.y - m.s.y) < 0.9 && this.cd === 0) { s.act(m, ACT.WINDUP); return; }
    if (d > 6) { s.walk(m, spot(foe)); return; }
    // Змейкой: попасть по одному тяжело, зато рой хорошо ложится под взрыв.
    const w = Math.sin(s.tick * 0.16 + this.k * 6.28) * Math.min(1.6, d * 0.45), ux = (foe.x - m.s.x) / (d || 1), uz = (foe.z - m.s.z) / (d || 1);
    s.walk(m, [foe.x - uz * w, foe.y, foe.z + ux * w], m.def.speed * (0.85 + this.k * 0.3));
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 6);
    if (m.actT < sec(0.36)) return;
    const [x, z] = ahead(m);
    m.vx = x * 6.5; m.vz = z * 6.5; m.vy = 2.6; m.grounded = false;
    s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage): void {
    const hit = m.actT > 1 && m.actT < 12 && s.swipe(m, { reach: 0.6, arc: 2.6, dmg: 5, push: 0.6 }) > 0;
    if (!hit && m.actT < 14) return;
    if (hit) { m.vx *= -0.5; m.vz *= -0.5; }
    s.act(m, ACT.RECOVER); this.rest(m, s, 1); this.flee = sec(0.7 + s.rnd() * 0.8); this.side = -this.side;
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 10) s.act(m, ACT.IDLE); }
}
