/** Штамп-попрыгун: скачет к цели короткими прыжками, потом взлетает над ней и шлёпает печатью. */
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import type { MobBody, Stage } from '../../api';
import { Mind, busy, flat, sec, spot } from '../../mobs/kit';

const PEERS = ['hr:stamper'], UP = 8.6, G = 17;
export class Stamper extends Mind {
  private to: [number, number] = [0, 0];
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe);
    if (this.cd === 0 && d < 7.5 && d > 0.6 && m.grounded && Math.abs(foe.y - m.s.y) < 1.4 && s.sees(m, foe)) {
      if (busy(s, foe, PEERS) < 2) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.25); return; }
      this.cd = 15;
    }
    if (!s.walk(m, spot(foe), m.def.speed * (0.85 + this.k * 0.3))) { /* шаг — это тоже подскок */ if (m.grounded && (s.tick + m.age) % 26 === 0) { m.vy = 3; m.grounded = false; } }
    s.face(m, foe.x, foe.z, 5);
  }
  /** Приседает: место уже отмечено. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 6);
    if (m.actT < sec(0.45)) return;
    const t = (2 * UP) / G, lead = 0.35; this.to = [foe.x + foe.vx * lead, foe.z + foe.vz * lead];
    const dx = this.to[0] - m.s.x, dz = this.to[1] - m.s.z, d = Math.hypot(dx, dz), k = Math.min(1, 8 / Math.max(0.1, d));
    this.to = [m.s.x + dx * k, m.s.z + dz * k];
    s.strike({ shape: 'circle', at: [this.to[0], m.s.y + 0.02, this.to[1]], r: 1.7, delay: t, dmg: 15, push: 4, up: 4, look: 'stamp', by: m });
    m.vx = (this.to[0] - m.s.x) / t; m.vz = (this.to[1] - m.s.z) / t; m.vy = UP; m.grounded = false;
    s.act(m, ACT.ATTACK); s.emote(m, 'jump');
  }
  protected override attack(m: MobBody, s: Stage): void {
    if (!m.grounded && m.actT < 90) { s.glide(m, [this.to[0], m.s.y, this.to[1]], 7); return; }
    s.emote(m, 'land'); s.act(m, ACT.RECOVER); this.rest(m, s, 2);
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 40) s.act(m, ACT.IDLE); }
}
