/** Тяжёлые и начальство: троянский конь, топ-менеджер, токсичный начальник. */
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { ACT } from '../../../shared/story/common';
import { MOB, mobPoint } from '../../../shared/story/mobs';
import type { MobBody, MobRef, Stage } from '../api';
import { ahead, chestY, flat, Mind, offFace, placeNear, sec, spot, Strafe } from './kit';
import { SIGNAL } from './signals';

/** Конь: целится полосой на полу, разгоняется и сносит всех. Не успел свернуть — впечатался в стену и поплыл. */
export class Trojan extends Mind {
  private yaw = 0; private run = 0; private gone = 0;
  private readonly hit = new Set<Player>();
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe);
    if (this.cd === 0) {
      if (d < 3 && Math.abs(foe.y - m.s.y) < 1.5) { s.act(m, ACT.WINDUP); return; }
      if (d < 17 && Math.abs(foe.y - m.s.y) < 1.2 && offFace(m, foe.x, foe.z) < 0.3 && s.sees(m, foe)) { this.aim(m, s, foe); return; }
    }
    if (d > 3.2 || !s.sees(m, foe)) s.walk(m, spot(foe));
    if (d < 10) s.face(m, foe.x, foe.z, 2.6);
  }
  private aim(m: MobBody, s: Stage, foe: Player): void {
    this.yaw = Math.atan2(-(foe.x + foe.vx * 0.5 - m.s.x), -(foe.z + foe.vz * 0.5 - m.s.z));
    const ux = -Math.sin(this.yaw), uz = -Math.cos(this.yaw), wall = s.world.ray(m.s.x, m.s.y + 0.9, m.s.z, ux, 0, uz, 18);
    this.run = wall ? wall.t : 18; this.gone = 0; this.hit.clear();
    s.strike({ shape: 'box', at: [m.s.x, m.s.y + 0.02, m.s.z], yaw: this.yaw, r: this.run, w: 2.4, delay: 0.95, dmg: 0, look: 'charge', by: m });
    s.emote(m, 'rear'); s.act(m, ACT.SPECIAL);
  }
  /** Роет копытом: полоса уже на полу. */
  protected override special(m: MobBody, s: Stage): void {
    s.face(m, m.s.x - Math.sin(this.yaw) * 5, m.s.z - Math.cos(this.yaw) * 5, 7);
    if (m.actT >= sec(0.95)) s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage): void {
    const ux = -Math.sin(this.yaw), uz = -Math.cos(this.yaw), v = Math.min(14, 5 + m.actT * 0.7);
    s.face(m, m.s.x + ux * 5, m.s.z + uz * 5, 9);
    if (m.grounded) { m.vx = ux * v; m.vz = uz * v; }
    s.glide(m, [m.s.x + ux * 6, m.s.y, m.s.z + uz * 6], v);
    this.gone += Math.hypot(m.vx, m.vz) / 60;
    for (const p of s.squad) {
      const dx = p.x - m.s.x, dz = p.z - m.s.z, along = dx * ux + dz * uz, off = dx * uz - dz * ux;
      if (this.hit.has(p) || along < -0.6 || along > 1.7 || Math.abs(off) > 1.2 || p.y > m.s.y + 2.3 || p.y < m.s.y - 1) continue;
      this.hit.add(p);
      s.hurt(p, 26, { from: spot(m.s), push: 9, up: 5, by: m });
    }
    // Своих тоже не жалеет: расшвыривает.
    for (const o of s.mobs) {
      if (o === m || o.def.boss || o.def.half > 0.6 || !o.grounded || Math.hypot(o.s.x - m.s.x - ux, o.s.z - m.s.z - uz) > 1.2) continue;
      const w = (o.s.x - m.s.x) * uz - (o.s.z - m.s.z) * ux > 0 ? 1 : -1;
      o.vx = ux * 4 + uz * w * 5; o.vz = uz * 4 - ux * w * 5; o.vy = 5; o.grounded = false;
    }
    const wall = s.world.ray(m.s.x, m.s.y + 0.9, m.s.z, ux, 0, uz, 1.5 + v / 60);
    if (wall) {
      m.vx = -ux * 3; m.vz = -uz * 3; m.vy = 2.5;
      s.emote(m, 'crash', { p: [m.s.x + ux * wall.t, m.s.y + 1, m.s.z + uz * wall.t] });
      s.strike({ shape: 'circle', at: [m.s.x + ux, m.s.y + 0.02, m.s.z + uz], r: 2.2, delay: 0, dmg: 10, push: 4, up: 3, look: 'stamp', by: m });
      this.rest(m, s, 1.5); s.act(m, ACT.RECOVER);
      s.flag(m, MOB.STUN, true); // дальше срок ведёт движок
      return;
    }
    if (this.gone > this.run + 1.5 || m.actT > sec(2)) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.2); }
  }
  protected override windup(m: MobBody, s: Stage): void {
    if (m.actT === 1) s.strike({ shape: 'circle', at: [m.s.x, m.s.y + 0.02, m.s.z], r: 2.9, delay: 0.65, dmg: 16, push: 5, up: 4.5, look: 'stamp', by: m });
    if (m.actT < sec(0.65)) return;
    s.emote(m, 'stomp'); s.act(m, ACT.RECOVER); this.rest(m, s, 1.4);
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 40) s.act(m, ACT.IDLE); }
  /** Внутри, как водится, были баги. */
  onDeath(m: MobBody, s: Stage): void {
    const n = 4 + s.hard;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.k, b = s.spawn('bug', [m.s.x + Math.sin(a) * 0.1, m.s.y + 0.9, m.s.z + Math.cos(a) * 0.1], { how: 'none' }).m;
      b.vx = Math.sin(a) * 4; b.vz = Math.cos(a) * 4; b.vy = 4.5;
    }
    s.emote(m, 'split');
  }
}

/** Начальник: прячется за чужими спинами и орёт, от крика свои звереют. Остался один — огрызается срочными задачами. */
export class Chief extends Mind {
  private readonly feet = new Strafe(8, 15, 2.2);
  private goal: V3 | null = null; private shots = 0;
  private pack: { m: MobBody; until: number }[] = [];
  override tick(m: MobBody, s: Stage): void {
    if (this.pack.length) this.pack = this.pack.filter((x) => { if (x.m.alive && s.tick < x.until) return true; if (x.m.alive) s.flag(x.m, MOB.RAGE, false); return false; });
    super.tick(m, s);
  }
  onDeath(_m: MobBody, s: Stage): void { for (const x of this.pack) if (x.m.alive) s.flag(x.m, MOB.RAGE, false); this.pack = []; }
  private crew(m: MobBody, s: Stage, r: number): MobBody[] {
    return s.mobs.filter((o) => o !== m && o.alive && o.def.key !== 'chief' && !o.def.boss && o.def.move === 'walk' && !(o.s.flags & (MOB.ALLY | MOB.INSIDE)) && Math.hypot(o.s.x - m.s.x, o.s.z - m.s.z) < r);
  }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe);
    if (this.cd === 0) {
      const crew = this.crew(m, s, 12).length;
      if (d < 3.2 && Math.abs(foe.y - m.s.y) < 1.5) { s.act(m, ACT.WINDUP); return; }
      if (crew > 0 && this.pack.length < crew) { s.act(m, ACT.SPECIAL); this.shout(m, s, 'yell', 1); return; }
      if (s.sees(m, foe) && d < 20) { this.shots = 0; s.act(m, ACT.ATTACK); this.shout(m, s, 'throw', 0.4); return; }
    }
    if (!this.goal || (s.tick + m.age) % 30 === 0) this.goal = this.behind(m, s, foe);
    if (!this.goal) { this.feet.step(m, s, foe); return; }
    if (s.walk(m, this.goal) || d < 14) s.face(m, foe.x, foe.z, 5);
  }
  /** За спинами: по ту сторону своих от цели. */
  private behind(m: MobBody, s: Stage, foe: Player): V3 | null {
    const crew = this.crew(m, s, 25);
    if (!crew.length) return null;
    let x = 0, z = 0;
    for (const o of crew) { x += o.s.x; z += o.s.z; }
    x /= crew.length; z /= crew.length;
    const d = Math.hypot(x - foe.x, z - foe.z) || 1, k = Math.max(3.5, 9 - d);
    return [x + ((x - foe.x) / d) * k, m.s.y, z + ((z - foe.z) / d) * k];
  }
  /** Набирает воздух, краснеет — и орёт. Сбить крик можно хорошей оплеухой. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 5);
    if (m.actT < sec(0.7)) return;
    for (const o of this.crew(m, s, 13)) {
      if (o.s.flags & MOB.RAGE) continue;
      s.flag(o, MOB.RAGE, true); this.pack.push({ m: o, until: s.tick + sec(8) });
    }
    s.emote(m, 'roar'); s.act(m, ACT.RECOVER); this.rest(m, s, 5.5);
  }
  /** Подошли вплотную: крик в лицо расталкивает. */
  protected override windup(m: MobBody, s: Stage): void {
    if (m.actT === 1) { this.shout(m, s, 'windup', 0.6); s.strike({ shape: 'circle', at: [m.s.x, m.s.y + 0.02, m.s.z], r: 3.4, delay: 0.5, dmg: 8, push: 8.5, up: 3.2, look: 'shout', by: m }); }
    if (m.actT < sec(0.5)) return;
    s.emote(m, 'roar'); s.act(m, ACT.RECOVER); this.rest(m, s, 1.6);
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 6);
    if (m.actT < sec(0.45) + this.shots * 10) return;
    if (this.shots >= 3) { s.act(m, ACT.RECOVER); this.rest(m, s, 2.2); return; }
    this.shots++;
    s.shoot(m, 'paper', mobPoint(m.s, 0.4, 1.5, -0.4), foe, { dmg: 7, spread: 0.07, lead: 0.4, push: 1.5, also: 'tilt' });
  }
}

/** Топ-менеджер: деньги с неба, веер монет, волна от ноги, свита по щелчку. */
export class Top extends Mind {
  private readonly feet = new Strafe(6, 11, 2.6);
  private move: 'rain' | 'fan' | 'snap' | 'wave' = 'fan';
  private shots = 0; private last = '';
  private suite: MobRef[] = []; private snapAt = 0;
  onHurt(m: MobBody, s: Stage, hit: { part?: string }): void {
    // Осмеяли — бросает дела и топает ногой, как только сможет.
    if (hit.part === SIGNAL.TAUNT) { this.cd = Math.min(this.cd, 20); if (m.s.act === ACT.IDLE || m.s.act === ACT.MOVE) s.face(m, m.foe!.x, m.foe!.z, 9); }
  }
  /** Свита без начальника теряется: стоит и не понимает, чью волю исполнять. */
  onDeath(_m: MobBody, s: Stage): void { for (const x of this.suite) if (x.alive) s.flag(x.m, MOB.STUN, true); }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const seen = this.feet.step(m, s, foe), d = flat(m, foe);
    if (this.cd > 0) return;
    this.suite = this.suite.filter((x) => x.alive);
    const can: Top['move'][] = [];
    if (d < 6) can.push('wave', 'wave');
    if (seen && d < 24) can.push('fan', 'rain');
    if (s.tick >= this.snapAt && this.suite.length < 2) can.push('snap', 'snap');
    const list = can.filter((x) => x !== this.last), pool = list.length ? list : can;
    if (!pool.length) { this.cd = 20; return; }
    this.move = pool[Math.floor(s.rnd() * pool.length)]; this.last = this.move; this.shots = 0;
    s.act(m, this.move === 'fan' ? ACT.WINDUP : ACT.SPECIAL);
    this.shout(m, s, this.move, 0.5);
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void { s.face(m, foe.x, foe.z, 5); if (m.actT >= sec(0.55)) s.act(m, ACT.ATTACK); }
  /** Веер монет: стоять между лучами. */
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 3);
    if (m.actT < this.shots * 20) return;
    if (this.shots >= 2 + (s.hard > 1 ? 1 : 0)) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.5); return; }
    const from = mobPoint(m.s, 0.5, 1.9, -0.6), base = Math.atan2(foe.x - from[0], foe.z - from[2]), d = Math.max(3, Math.hypot(foe.x - from[0], foe.z - from[2])), odd = this.shots % 2 ? 0.5 : 0;
    this.shots++;
    for (let i = 0; i < 5; i++) { const a = base + (i - 2 + odd) * 0.17; s.shoot(m, 'coin', from, [from[0] + Math.sin(a) * d, chestY(foe), from[2] + Math.cos(a) * d], { dmg: 7, push: 2 }); }
  }
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 4);
    if (this.move === 'rain') { this.rain(m, s); return; }
    if (this.move === 'wave') {
      if (m.actT === 1) { const [x, z] = ahead(m); s.strike({ shape: 'ring', at: [m.s.x + x * 0.4, m.s.y + 0.02, m.s.z + z * 0.4], r: 0.8, r2: 10, delay: 0.7, life: 1.15, dmg: 13, push: 4, up: 4.5, look: 'coins', by: m, then: () => s.emote(m, 'stomp') }); }
      if (m.actT >= sec(0.75)) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.8); }
      return;
    }
    if (m.actT < sec(0.6)) return;
    s.emote(m, 'snap');
    for (let i = 0; i < 2 + (s.hard > 0 ? 1 : 0); i++) { const at = placeNear(s, m, spot(m.s), 2, 4.5, 1.8); if (at) this.suite.push(s.spawn('intern', at, { how: 'drop', foe })); }
    this.snapAt = s.tick + sec(13);
    s.act(m, ACT.RECOVER); this.rest(m, s, 1.6);
  }
  /** Дождь из мешков: круги ложатся под ноги каждому, последний — на ход вперёд. */
  private rain(m: MobBody, s: Stage): void {
    if (m.actT < sec(0.35) + this.shots * 14) return;
    if (this.shots >= 5) { s.act(m, ACT.RECOVER); this.rest(m, s, 2); return; }
    const p = s.squad[(this.shots + Math.floor(this.k * 3)) % s.squad.length], lead = this.shots % 2 ? 0.75 : 0.1;
    this.shots++;
    if (p) s.strike({ shape: 'circle', at: [p.x + p.vx * lead, p.y + 0.02, p.z + p.vz * lead], r: 1.7, delay: 0.95, dmg: 13, push: 3, up: 3.5, look: 'coins', by: m });
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 34) { s.act(m, ACT.IDLE); this.feet.drop(); } }
}
