/** Гадюка RJ-45: подползает змейкой, сворачивается и бросается вилкой вперёд. Промахнулась — секунду лежит без сил. */
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import type { MobBody, Stage } from '../../api';
import { busy, flat, Mind, sec, spot } from '../../mobs/kit';

const KIND = ['cables:cord'] as const, COIL = 0.6, FLY = 0.44, FAR = 6.2;

export class Cord extends Mind {
  private hit = false;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe), level = Math.abs(foe.y - m.s.y) < 1.7;
    if (this.cd === 0 && d < FAR && d > 1.1 && level && m.grounded && s.sees(m, foe) && busy(s, foe, KIND) < 2) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.2); return; }
    if (d > 6 || !level) { s.walk(m, spot(foe)); return; }
    // Кружит, пока не готова: подставлять голову под выстрел незачем.
    const a = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + this.side * 0.75, r = 3.6 + Math.sin(s.tick * 0.11 + this.k * 6.3) * 0.9;
    if (s.walk(m, [foe.x + Math.sin(a) * r, foe.y, foe.z + Math.cos(a) * r], m.def.speed * 0.8) || Math.hypot(m.vx, m.vz) < 0.3 && m.age % 40 === 0) this.side = -this.side;
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, m.actT < sec(COIL * 0.7) ? 8 : 1.2);
    if (m.actT < sec(COIL)) return;
    const x = -Math.sin(m.s.yaw), z = -Math.cos(m.s.yaw), v = (Math.min(FAR, flat(m, foe)) + 0.7) / FLY;
    m.vx = x * v; m.vz = z * v; m.vy = 3.7; m.grounded = false; this.hit = false;
    s.act(m, ACT.ATTACK); s.emote(m, 'lunge');
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    if (!this.hit && s.swipe(m, { reach: 0.75, arc: 2.8, dmg: 10, push: 2.6, up: 1.2 })) { this.hit = true; m.vx *= -0.25; m.vz *= -0.25; if (flat(m, foe) < 1.6) foe.slowT = Math.max(foe.slowT, 36); s.emote(m, 'bite'); }
    if (m.actT < 6 || !m.grounded) return;
    s.act(m, ACT.RECOVER); this.rest(m, s, 1.7);
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > sec(this.hit ? 0.5 : 1)) s.act(m, ACT.IDLE); }
}
