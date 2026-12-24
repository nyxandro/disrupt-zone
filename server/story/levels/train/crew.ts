/** Мозги обитателей поезда: снеговик «Код-фриз» и контролёр-скрам. */
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import { mobPoint } from '../../../../shared/story/mobs';
import type { V3 } from '../../../../shared/protocol';
import type { MobBody, Stage } from '../../api';
import { ahead, chestY, flat, Mind, sec, spot, Strafe } from '../../mobs/kit';

/** Держится поодаль и лупит комьями снега; кто подошёл вплотную, того морозит вместе с полом. */
export class Freeze extends Mind {
  private readonly feet = new Strafe(6, 13, 2.4);
  private balls = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const seen = this.feet.step(m, s, foe), d = flat(m, foe);
    if (this.cd > 0) return;
    if (d < 2.7 && Math.abs(foe.y - m.s.y) < 1.4) { s.act(m, ACT.SPECIAL); this.shout(m, s, 'chill', 0.5); return; }
    if (seen && d < 24) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.25); }
  }
  /** Лепит ком: видно, как поднял его над ведром. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 6);
    if (m.actT >= sec(0.6)) { this.balls = 0; s.act(m, ACT.ATTACK); }
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 4);
    if (m.actT < this.balls * 20) return;
    if (this.balls >= 2) { s.act(m, ACT.RECOVER); this.rest(m, s, 2); return; }
    this.balls++;
    s.shoot(m, 'chunk', mobPoint(m.s, 0.45, 1.7, -0.3), foe, { dmg: 9, speed: 14, spread: 0.05, lead: 0.55, push: 3, also: 'slow' });
    s.emote(m, 'throw');
  }
  protected override special(m: MobBody, s: Stage): void {
    if (m.actT === 1) {
      const at: V3 = [m.s.x, m.s.y + 0.02, m.s.z], r = 3;
      s.strike({ shape: 'circle', at, r, delay: 0.8, dmg: 12, push: 3, up: 2.5, look: 'ice', by: m, then: () => { for (const p of s.inside({ at, r })) p.slowT = Math.max(p.slowT, sec(1.8)); } });
    }
    if (m.actT > sec(1.1)) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.6); }
  }
}

/** Прёт прямо на зайца, бьёт компостером полосой перед собой, издали сыплет веером штрафных билетов. */
export class Conductor extends Mind {
  private fan = 0; private yaw = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe), level = Math.abs(foe.y - m.s.y) < 1.4, seen = s.sees(m, foe);
    if (this.cd === 0 && seen) {
      if (d < 3.2 && level) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.45); return; }
      if (d > 4.5 && d < 17) { this.fan = 0; s.act(m, ACT.SPECIAL); this.shout(m, s, 'whistle', 0.5); return; }
    }
    if (d > 2.1 || !seen) s.walk(m, spot(foe));
    if (d < 8) s.face(m, foe.x, foe.z, 4);
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT === 1) {
      this.yaw = Math.atan2(-(foe.x - m.s.x), -(foe.z - m.s.z));
      s.strike({ shape: 'box', at: [m.s.x, m.s.y + 0.02, m.s.z], yaw: this.yaw, r: 4, w: 1.7, delay: 0.7, dmg: 21, push: 6, up: 3, look: 'stamp', by: m });
    }
    s.face(m, m.s.x - Math.sin(this.yaw) * 4, m.s.z - Math.cos(this.yaw) * 4, 9);
    if (m.actT < sec(0.7)) return;
    s.act(m, ACT.ATTACK);
    const [x, z] = ahead(m);
    m.vx += x * 4; m.vz += z * 4;
  }
  protected override attack(m: MobBody, s: Stage): void { if (m.actT > 16) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.5); } }
  /** Свистнул — и веер билетов: стоять надо между ними. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 4);
    if (m.actT < sec(0.65) + this.fan * 24) return;
    if (this.fan >= 2) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.6); return; }
    const from = mobPoint(m.s, 0.35, 1.4, -0.45), n = 5, base = Math.atan2(foe.x - from[0], foe.z - from[2]), d = Math.max(3, flat(m, foe)), shift = this.fan ? 0.11 : 0;
    this.fan++;
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.22 + shift;
      s.shoot(m, 'paper', from, [from[0] + Math.sin(a) * d, chestY(foe), from[2] + Math.cos(a) * d], { dmg: 7, push: 1.5 });
    }
    s.emote(m, 'throw');
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 34) s.act(m, ACT.IDLE); }
}
