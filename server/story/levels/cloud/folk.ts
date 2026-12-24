/** Мозги облачной мелочи: счёт-скат и архитектор. */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import type { MobBody, Stage } from '../../api';
import { chestY, flat, Mind, sec } from '../../mobs/kit';

/** Сколько висит на лице и сколько урона за укус. */
const STICK = 4, BITE = 5;

/** Кружит, складывается, пикирует; попал — прилип к лицу, промахнулся — уходит на новый круг. */
export class Invoice extends Mind {
  private angle = -1; private aim: V3 = [0, 0, 0]; private hits = 0;
  private free(m: MobBody, s: Stage, foe: Player): boolean { return !s.mobs.some((o) => o !== m && o.def === m.def && o.foe === foe && (o.s.act === ACT.SPECIAL || o.s.act === ACT.WINDUP)); }

  protected roam(m: MobBody, s: Stage, foe: Player): void {
    if (m.s.p0) m.s.p0 = 0;
    if (this.angle < 0) this.angle = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + Math.PI * 2;
    this.angle += this.side * 0.014 * (0.8 + this.k * 0.6);
    const r = 6.2 + this.k * 2.6, up = 2.1 + this.k * 1.3 + Math.sin(s.tick * 0.05 + this.k * 9) * 0.5;
    s.glide(m, [foe.x + Math.sin(this.angle) * r, foe.y + up, foe.z + Math.cos(this.angle) * r], m.def.speed);
    if (Math.hypot(m.vx, m.vz) < 0.6 && (s.tick + m.age) % 40 === 0) this.side = -this.side;
    if (this.cd === 0 && flat(m, foe) < 13 && s.sees(m, foe) && this.free(m, s, foe)) s.act(m, ACT.WINDUP);
  }
  /** Зависает и сворачивается: полсекунды, чтобы заметить и отскочить. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 12);
    if (m.actT === 1) this.shout(m, s, 'windup', 0.2);
    if (m.actT < sec(0.55)) return;
    const d = Math.max(0.1, Math.hypot(foe.x - m.s.x, chestY(foe) - m.s.y, foe.z - m.s.z)), over = 1 + 2.5 / d;
    this.aim = [m.s.x + (foe.x + foe.vx * 0.22 - m.s.x) * over, m.s.y + (chestY(foe) - m.s.y) * over, m.s.z + (foe.z + foe.vz * 0.22 - m.s.z) * over];
    s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    s.glide(m, this.aim, 13.5);
    if (Math.hypot(foe.x - m.s.x, foe.y + 1.2 - m.s.y, foe.z - m.s.z) < 1.05 && foe.downT === 0) {
      this.hits = 0; m.s.p0 = 1; s.act(m, ACT.SPECIAL); this.shout(m, s, 'latch', 0.6); s.hurt(foe, BITE + 3, { by: m });
      return;
    }
    if (m.actT > sec(0.95)) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.6); }
  }
  /** Прилип: висит перед глазами, капает пеня. Сбить — пулей, ударом или спиной товарища. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    if (foe.downT > 0 || m.actT > sec(STICK)) { this.off(m, s); return; }
    const x = foe.x - Math.sin(foe.yaw) * 0.72 + foe.vx * 0.05, z = foe.z - Math.cos(foe.yaw) * 0.72 + foe.vz * 0.05, y = foe.y + (foe.crouch ? 0.85 : 1.36);
    s.glide(m, [x, y, z], 14); s.face(m, foe.x, foe.z, 30);
    if (m.actT > (this.hits + 1) * sec(0.75)) { this.hits++; s.hurt(foe, BITE, { by: m }); s.emote(m, 'bite'); }
  }
  private off(m: MobBody, s: Stage): void { m.s.p0 = 0; s.act(m, ACT.RECOVER); this.rest(m, s, 2.6); }
  protected override recover(m: MobBody, s: Stage, foe: Player): void {
    const d = Math.hypot(m.s.x - foe.x, m.s.z - foe.z) || 1;
    s.glide(m, [m.s.x + ((m.s.x - foe.x) / d) * 4, foe.y + 4.4, m.s.z + ((m.s.z - foe.z) / d) * 4], m.def.speed * 1.2);
    if (m.actT > sec(0.8)) { this.angle = -1; s.act(m, ACT.IDLE); }
  }
}

/** Парит в стороне и чертит: под ногами — план колонны, вблизи — веер чертежей в лицо. */
export class Architect extends Mind {
  private angle = -1; private turn = 0; private shots = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    if (this.angle < 0) this.angle = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + Math.PI * 2;
    this.angle += this.side * 0.006;
    const r = 8 + this.k * 2;
    s.glide(m, [foe.x + Math.sin(this.angle) * r, foe.y + 1.5 + Math.sin(s.tick * 0.03 + this.k * 9) * 0.35, foe.z + Math.cos(this.angle) * r], m.def.speed);
    s.face(m, foe.x, foe.z, 5);
    if (Math.hypot(m.vx, m.vz) < 0.4 && (s.tick + m.age) % 50 === 0) this.side = -this.side;
    if (this.cd > 0 || !s.sees(m, foe) || flat(m, foe) > 20) return;
    this.turn++; this.shots = 0;
    s.act(m, this.turn % 3 === 0 ? ACT.SPECIAL : ACT.WINDUP); this.shout(m, s, this.turn % 3 === 0 ? 'fan' : 'windup', 0.4);
  }
  /** План колонны: круг под целью и по одному там, куда она побежит. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 7);
    const n = 1 + Math.min(2, s.hard + (s.size > 1 ? 1 : 0));
    if (m.actT > 14 + this.shots * 20 && this.shots < n) {
      const lead = this.shots * 0.55, p = s.squad.length > 1 && this.shots === 2 ? s.squad[Math.floor(s.rnd() * s.squad.length)] : foe;
      const at: V3 = [p.x + p.vx * lead, p.y + 0.02, p.z + p.vz * lead];
      this.shots++;
      s.strike({ shape: 'circle', at, r: 2, delay: 1.15, dmg: 19, up: 5, push: 3, look: 'stamp', by: m, then: () => s.emote(m, 'column', { p: at }) });
      s.emote(m, 'draw', { p: at });
    }
    if (m.actT > 40 + n * 20) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.2); }
  }
  /** Веер чертежей: стоять между листами. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 4);
    if (m.actT !== sec(0.6)) { if (m.actT > sec(1.1)) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.8); } return; }
    const from: V3 = [m.s.x, m.s.y + 1.3, m.s.z], base = Math.atan2(foe.x - from[0], foe.z - from[2]), d = flat(m, foe);
    for (let i = -2; i <= 2; i++) { const a = base + i * 0.26; s.shoot(m, 'paper', from, [from[0] + Math.sin(a) * d, chestY(foe), from[2] + Math.cos(a) * d], { dmg: 9, push: 2 }); }
    s.emote(m, 'throw');
  }
}
