/** Мозги стражи ядра: курсор пикирует, окно давит кнопкой, откатчик поднимает павших. */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import type { MobBody, MobRef, Stage } from '../../api';
import { ahead, busy, chestY, flat, Mind, sec, spot, standAt, Strafe } from '../../mobs/kit';

/** Курсор: кружит над головой, замирает остриём к цели и кликает по прямой. */
export class Cursor extends Mind {
  private angle = -1; private dive: V3 = [0, 0, 0]; private hit = false; private lost = 0;
  private hover(s: Stage, x: number, y: number, z: number): number { const roof = s.world.ray(x, y + 1.9, z, 0, 1, 0, 5); return y + 1.9 + Math.min(1.7, (roof ? roof.t : 5) - 0.9); }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    this.lost = s.sees(m, foe) ? 0 : this.lost + 1;
    if (this.lost > 60) { s.walk(m, spot(foe), m.def.speed); return; }
    if (this.angle < 0) this.angle = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + Math.PI * 2;
    this.angle += this.side * 0.013 * (0.8 + this.k * 0.5);
    const r = 5.2 + this.k * 2;
    s.glide(m, [foe.x + Math.sin(this.angle) * r, this.hover(s, m.s.x, foe.y, m.s.z) + Math.sin(s.tick * 0.05 + this.k * 9) * 0.25, foe.z + Math.cos(this.angle) * r], m.def.speed);
    s.face(m, foe.x, foe.z, 6); this.nose(m, foe.x, chestY(foe), foe.z);
    if (Math.hypot(m.vx, m.vz) < 0.5 && (s.tick + m.age) % 40 === 0) this.side = -this.side;
    if (this.cd === 0 && flat(m, foe) < 10 && !this.lost && busy(s, foe, ['core:cursor']) < 2) s.act(m, ACT.WINDUP);
  }
  /** Остриё смотрит на точку. */
  private nose(m: MobBody, x: number, y: number, z: number): void { const want = Math.atan2(y - (m.s.y + 0.5), Math.hypot(x - m.s.x, z - m.s.z)); m.s.pitch += Math.max(-0.12, Math.min(0.12, want - m.s.pitch)); }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT === 1) { this.shout(m, s, 'aim', 0.2); this.hit = false; }
    // Первые две трети замаха ещё ведёт цель, потом замирает: тут и отскакивают.
    if (m.actT < sec(0.5)) { s.face(m, foe.x, foe.z, 9); this.nose(m, foe.x, foe.y + 0.7, foe.z); const [fx, fz] = ahead(m); this.dive = [m.s.x + fx * (flat(m, foe) + 2.4), foe.y + 0.35, m.s.z + fz * (flat(m, foe) + 2.4)]; }
    const [fx, fz] = ahead(m);
    s.glide(m, [m.s.x - fx * 0.4, m.s.y + 0.1, m.s.z - fz * 0.4], 0.8);
    if (m.actT >= sec(0.78)) { s.act(m, ACT.ATTACK); s.emote(m, 'dive'); }
  }
  protected override attack(m: MobBody, s: Stage): void {
    const there = s.glide(m, this.dive, 15);
    if (!this.hit && s.swipe(m, { reach: 1.05, arc: 6.3, dmg: 13, push: 5, up: 3 })) { this.hit = true; s.emote(m, 'click', { p: [m.s.x, m.s.y + 0.4, m.s.z] }); }
    if (there || m.actT > sec(0.95) || (m.actT > 8 && Math.hypot(m.vx, m.vy, m.vz) < 2)) { if (!this.hit) s.emote(m, 'click', { p: [m.s.x, m.s.y, m.s.z] }); s.act(m, ACT.RECOVER); this.rest(m, s, 2.6); }
  }
  protected override recover(m: MobBody, s: Stage, foe: Player): void {
    s.glide(m, [m.s.x, this.hover(s, m.s.x, foe.y, m.s.z), m.s.z], 2.4); m.s.pitch *= 0.93;
    if (m.actT > sec(0.8)) { s.act(m, ACT.IDLE); this.angle = -1; }
  }
}

/** Окно ошибки: идёт вплотную и давит кнопкой «ОК», издали кидается восклицательными знаками. Закрылось — шлёт отчёт. */
export class ErrorWindow extends Mind {
  private far = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const d = flat(m, foe), high = Math.abs(foe.y - m.s.y);
    s.walk(m, spot(foe), m.def.speed * (d < 4 ? 1.25 : 1)); if (d < 9) s.face(m, foe.x, foe.z, 5);
    if (this.cd > 0) return;
    if (d < 1.9 && high < 1.2 && busy(s, foe, ['core:window', 'intern']) < 2) { s.act(m, ACT.WINDUP); return; }
    if (d > 4.5 && d < 18 && s.sees(m, foe) && ++this.far > 40) { this.far = 0; s.act(m, ACT.SPECIAL); }
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    if (m.actT === 1) this.shout(m, s, 'windup', 0.25);
    if (m.actT < sec(0.35)) s.face(m, foe.x, foe.z, 5);
    if (m.actT >= sec(0.6)) s.act(m, ACT.ATTACK);
  }
  protected override attack(m: MobBody, s: Stage): void {
    if (m.actT === 1) { s.emote(m, 'slam'); s.swipe(m, { reach: 2.2, arc: 1.9, dmg: 15, push: 8, up: 3.5 }); }
    if (m.actT > 16) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.7); }
  }
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 5);
    if (m.actT === 1) this.shout(m, s, 'cast', 0.2);
    if (m.actT === sec(0.65)) s.shoot(m, 'spam', mobPoint(m.s, 0, 1.2, -0.5), foe, { dmg: 9, speed: 12, lead: 0.4, push: 4 });
    if (m.actT > sec(1.1)) { s.act(m, ACT.IDLE); this.rest(m, s, 1.8); }
  }
  /** «Отправить отчёт?» — хлопок на месте гибели, от него успевают отойти. */
  onDeath(m: MobBody, s: Stage): void { s.strike({ shape: 'circle', at: [m.s.x, m.s.y + 0.03, m.s.z], r: 2.1, delay: 1, dmg: 13, push: 6, up: 5, look: 'code' }); }
}

/** Сколько секунд помнит павших, как далеко до них дотягивается и сколько раз может отменить одну смерть. */
const MEMORY = 11, REACH = 16;
interface Fallen { kind: string; at: V3; tick: number }
export class Undoer extends Mind {
  private readonly feet = new Strafe(8, 14, 2.4);
  private readonly live = new Map<MobBody, V3>();
  private fallen: Fallen[] = [];
  private target: Fallen | null = null;
  /** Кого поднимает прямо сейчас: люк уже открывается. */
  private rising: MobRef | null = null;
  private watch(m: MobBody, s: Stage): void {
    for (const [o, at] of this.live) if (!o.alive) { this.live.delete(o); if (!raised.has(o)) this.fallen.push({ kind: o.def.key, at, tick: s.tick }); }
    for (const o of s.mobs) if (o !== m && !(o.s.flags & MOB.INSIDE) && !o.def.boss && o.def.key !== 'core:undo' && o.def.hp < 300 && o.def.key !== 'virusling') this.live.set(o, [o.s.x, o.s.y, o.s.z]);
    this.fallen = this.fallen.filter((f) => s.tick - f.tick < sec(MEMORY) && Math.hypot(f.at[0] - m.s.x, f.at[2] - m.s.z) < REACH && standAt(s.world, f.at[0], f.at[1], f.at[2], 1.8) !== null);
  }
  override tick(m: MobBody, s: Stage): void { if (s.tick % 6 === 0) this.watch(m, s); super.tick(m, s); }
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const seen = this.feet.step(m, s, foe);
    if (this.cd > 0) return;
    if (this.fallen.length) { this.target = this.fallen.shift()!; s.act(m, ACT.SPECIAL); return; }
    if (seen && flat(m, foe) < 20) s.act(m, ACT.WINDUP);
  }
  /** Отмена смерти: полторы секунды крутит стрелку назад, а рядом с павшим уже гремит люк. Сбили уроном или убили — люк закрывается пустым. */
  protected override special(m: MobBody, s: Stage): void {
    const f = this.target;
    if (!f) { s.act(m, ACT.IDLE); return; }
    s.face(m, f.at[0], f.at[2], 6);
    if (m.actT === 1) { this.shout(m, s, 'undo', 0.8); s.emote(m, 'mark', { p: f.at }); }
    if (m.actT === sec(0.5)) { const { m: q } = (this.rising = s.spawn(f.kind, f.at)); q.hp *= 0.6; raised.add(q); this.live.set(q, f.at); }
    if (m.actT < sec(1.7)) return;
    s.emote(m, 'undone', { p: f.at });
    this.target = this.rising = null; s.act(m, ACT.RECOVER); this.rest(m, s, 3.6);
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 6);
    if (m.actT === 1) this.shout(m, s, 'cast', 0.12);
    if (m.actT < sec(0.6)) return;
    s.shoot(m, 'orb', mobPoint(m.s, 0.5, 1.5, -0.4), foe, { dmg: 11, speed: 8.5, home: 0.7, push: 3, also: 'slow' });
    s.act(m, ACT.RECOVER); this.rest(m, s, 2.8);
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 26) { s.act(m, ACT.IDLE); this.feet.drop(); } }
  /** Крепко приложили — отмена отменяется. */
  onDeath(_m: MobBody, s: Stage): void { this.shut(s); }
  private shut(s: Stage): void { if (this.rising) { this.live.delete(this.rising.m); s.recall(this.rising.m); } this.target = this.rising = null; }
  onHurt(m: MobBody, s: Stage, hit: { dmg: number }): void { if (m.s.act === ACT.SPECIAL && hit.dmg > 30) { this.shut(s); s.emote(m, 'flinch'); s.act(m, ACT.RECOVER); this.rest(m, s, 1.6); } }
}
/** Кого уже поднимали: второй раз смерть не отменяется. */
const raised = new WeakSet<MobBody>();
