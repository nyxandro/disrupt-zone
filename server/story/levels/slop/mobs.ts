/** Мозги обитателей леса: кот-батон, его булочки и креветка-проповедник. */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import type { MobBody, Stage } from '../../api';
import { ahead, busy, flat, Mind, offFace, placeNear, sec, spot, standAt, Strafe } from '../../mobs/kit';
import { Bug } from '../../mobs/melee';

/** Кот: семенит кругами, а с пяти шагов сворачивается батоном и катится. Увернулся — кот с разгону теряет ориентацию. */
export class Cat extends Mind {
  private ux = 0; private uz = 0;
  private readonly hit = new Set<Player>();
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe), level = Math.abs(foe.y - m.s.y) < 1;
    if (this.cd === 0 && level) {
      if (d < 1.6 && busy(s, foe, ['slop:cat', 'slop:bun']) < 3) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.12); return; }
      if (d > 3.2 && d < 10 && offFace(m, foe.x, foe.z) < 0.5 && s.sees(m, foe) && busy(s, foe, ['slop:cat']) < 3) { s.act(m, ACT.SPECIAL); this.shout(m, s, 'curl', 0.12); return; }
    }
    if (d > 9 || !level) { s.walk(m, spot(foe)); return; }
    // Пока не готов прыгнуть — обходит по дуге на расстоянии разгона.
    const now = Math.atan2(m.s.x - foe.x, m.s.z - foe.z), want = this.cd > 0 ? 5 + this.k * 2 : 3.6, a = now + this.side * 0.35, to: V3 = [foe.x + Math.sin(a) * want, foe.y, foe.z + Math.cos(a) * want];
    if (standAt(s.world, to[0], m.s.y, to[2], 0.9) === null) { this.side = -this.side; s.walk(m, spot(foe), m.def.speed * 0.8); } else s.walk(m, to, m.def.speed * (0.75 + this.k * 0.3));
    s.face(m, foe.x, foe.z, 7);
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 5);
    if (m.actT < sec(0.42)) return;
    s.swipe(m, { reach: 1.5, arc: 1.7, dmg: 8, push: 2 });
    s.act(m, ACT.RECOVER); this.rest(m, s, 1.2);
  }
  /** Сворачивается, ёрзает и целится: полоса качения уже видна по морде. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT < sec(0.45)) s.face(m, foe.x + foe.vx * 0.25, foe.z + foe.vz * 0.25, 7);
    if (m.actT < sec(0.65)) return;
    [this.ux, this.uz] = ahead(m); this.hit.clear();
    s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage): void {
    const { ux, uz } = this, v = 9.5, x = m.s.x + ux, z = m.s.z + uz;
    const edge = standAt(s.world, x, m.s.y, z, 0.8, 0.2) === null;
    if (m.actT > sec(0.95) || edge) {
      if (edge) { m.vx *= 0.1; m.vz *= 0.1; }
      s.act(m, ACT.RECOVER); this.rest(m, s, 1.9); return;
    }
    if (m.grounded) { m.vx = ux * v; m.vz = uz * v; }
    s.glide(m, [m.s.x + ux * 4, m.s.y, m.s.z + uz * 4], v);
    for (const p of s.squad) {
      if (this.hit.has(p) || flat(m, p) > 0.95 || p.y > m.s.y + 0.8 || p.y < m.s.y - 0.8) continue;
      this.hit.add(p);
      s.hurt(p, 11, { from: [m.s.x - ux, m.s.y, m.s.z - uz], push: 6, up: 3.4, by: m, line: 'сбит котом-батоном' });
    }
  }
  /** Кружится голова: самое время пнуть. */
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > sec(0.75)) s.act(m, ACT.IDLE); }
  /** Свежая выпечка: из кота — две булочки. */
  onDeath(m: MobBody, s: Stage): void {
    for (let i = 0; i < 2; i++) {
      const at = placeNear(s, m, spot(m.s), 0.3, 0.9, 0.5) ?? spot(m.s), b = s.spawn('slop:bun', [at[0], at[1] + 0.3, at[2]], { how: 'none' }).m;
      b.vx = (at[0] - m.s.x) * 5; b.vz = (at[2] - m.s.z) * 5; b.vy = 5;
    }
    s.emote(m, 'split');
  }
}

/** Креветка-проповедник: держится за спинами, лечит паству лучом и пускает медленную благодать, от которой легко уйти. */
export class Shrimp extends Mind {
  private readonly feet = new Strafe(8, 14, 2.4);
  private flock: MobBody | null = null; private healAt = 0; private given = 0;
  private hurtMost(m: MobBody, s: Stage): MobBody | null {
    let best: MobBody | null = null, low = 0.85;
    for (const o of s.mobs) {
      if (o === m || !o.alive || o.def.boss || o.def.key === 'slop:shrimp' || o.s.flags & (MOB.ALLY | MOB.INSIDE) || Math.hypot(o.s.x - m.s.x, o.s.z - m.s.z) > 15) continue;
      const k = o.hp / o.s.maxHp;
      if (k < low && s.world.sees(m.s.x, m.s.y + 1.6, m.s.z, o.s.x, o.s.y + 0.6, o.s.z)) { low = k; best = o; }
    }
    return best;
  }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    if (s.tick >= this.healAt && s.tick % 12 === m.age % 12) {
      this.flock = this.hurtMost(m, s);
      if (this.flock) { this.given = 0; s.act(m, ACT.SPECIAL); this.shout(m, s, 'pray', 0.4); return; }
    }
    const seen = this.feet.step(m, s, foe);
    if (seen && this.cd === 0 && flat(m, foe) < 20) { s.act(m, ACT.WINDUP); this.shout(m, s, 'windup', 0.3); }
  }
  /** Молитва: луч из нимба. Сбить можно крепким попаданием. */
  protected override special(m: MobBody, s: Stage): void {
    const o = this.flock;
    if (!o?.alive || m.actT > sec(1.9) || this.given > 55) { this.flock = null; this.healAt = s.tick + sec(3.2); s.act(m, ACT.RECOVER); return; }
    s.face(m, o.s.x, o.s.z, 6);
    const from = mobPoint(m.s, 0, 2.1, -0.1);
    s.beam(m.id, from, [o.s.x, o.s.y + o.def.height * 0.6, o.s.z], { r: 0.07, dps: 0, look: 'code', warn: m.actT < sec(0.5) });
    if (m.actT < sec(0.5)) return;
    const k = 38 / 60;
    o.hp = Math.min(o.s.maxHp, o.hp + k); this.given += k;
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 6);
    if (m.actT < sec(0.6)) return;
    for (const a of s.hard > 1 ? [-0.3, 0.3] : [0]) {
      const from = mobPoint(m.s, a, 1.7, -0.6), dx = foe.x - from[0], dz = foe.z - from[2], c = Math.cos(a), n = Math.sin(a);
      s.shoot(m, 'orb', from, [from[0] + dx * c - dz * n, foe.y + 1, from[2] + dx * n + dz * c], { dmg: 11, speed: 7.5, home: 0.9, push: 3, also: 'slow' });
    }
    s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage): void { if (m.actT > 16) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.6); this.feet.drop(); } }
}
export const Bun = Bug;
