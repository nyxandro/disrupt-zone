/** Мозги обитателей казино: венчурная акула и однорукий бандит. */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { ACT } from '../../../../shared/story/common';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import { REEL } from '../../../../shared/story/levels/vc/mobs';
import type { MobBody, Stage } from '../../api';
import { busy, chestY, flat, Mind, sec, spot, standAt, Strafe } from '../../mobs/kit';
import { SIGNAL } from '../../mobs/signals';

const G = 17, UP = 7.6, BITE = 17;
/** Акула: на суше кидается визитками, потом ныряет в мрамор и выпрыгивает под ногами. Плавник на виду: меткий выстрел или взрыв выбрасывает её на берег. */
export class Shark extends Mind {
  private readonly feet = new Strafe(5, 10, 2);
  /** До какого тика рано нырять. */
  private dry = 0; private cards = 0; private to: V3 = [0, 0, 0];
  private depth(m: MobBody, want: number, rate: number): void { const d = want - m.s.p0; if (Math.abs(d) > 1e-3) m.s.p0 = Math.abs(d) < rate ? want : m.s.p0 + Math.sign(d) * rate; }

  protected roam(m: MobBody, s: Stage, foe: Player): void {
    this.depth(m, 0, 0.08);
    const d = flat(m, foe), level = Math.abs(foe.y - m.s.y) < 1.3;
    if (this.dry === 0) this.dry = s.tick + sec(0.4 + this.k * 1.4);
    if (this.cd === 0 && d < 1.9 && level) { this.cards = -1; s.act(m, ACT.WINDUP); this.shout(m, s, 'bite', 0.2); return; }
    if (s.tick >= this.dry && level && d > 3 && m.grounded) { s.act(m, ACT.SPECIAL); this.shout(m, s, 'dive', 0.3); return; }
    const seen = this.feet.step(m, s, foe);
    if (seen && this.cd === 0 && d < 17) { this.cards = 0; s.act(m, ACT.WINDUP); this.shout(m, s, 'deal', 0.2); }
  }
  /** Замах: веер визиток либо укус в упор. */
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    this.depth(m, 0, 0.08); s.face(m, foe.x, foe.z, 6);
    if (this.cards < 0) { if (m.actT < sec(0.42)) return; s.swipe(m, { reach: 1.7, arc: 1.8, dmg: 12, push: 3 }); s.act(m, ACT.RECOVER); this.rest(m, s, 1.3); return; }
    if (m.actT < sec(0.45) + this.cards * 9) return;
    if (this.cards >= 3) { s.act(m, ACT.RECOVER); this.rest(m, s, 1.7); return; }
    const from = mobPoint(m.s, 0.45, 1.35, -0.5), a = (this.cards - 1) * 0.11, dx = foe.x + foe.vx * 0.25 - from[0], dz = foe.z + foe.vz * 0.25 - from[2], c = Math.cos(a), q = Math.sin(a);
    this.cards++; s.emote(m, 'throw');
    s.shoot(m, 'paper', from, [from[0] + dx * c - dz * q, chestY(foe), from[2] + dx * q + dz * c], { dmg: 7, speed: 19, push: 1.5 });
  }
  /** Под полом: плавник режет мрамор кругами, всё уже и уже. */
  protected override special(m: MobBody, s: Stage, foe: Player): void {
    this.depth(m, 1, 0.055);
    if (m.actT < sec(0.35)) return;
    const d = flat(m, foe), t = m.actT / 60, turn = Math.atan2(m.s.x - foe.x, m.s.z - foe.z) + this.side * 0.75, r = Math.max(1.4, 5.2 - t * 1.7), at: V3 = [foe.x + Math.sin(turn) * r, foe.y, foe.z + Math.cos(turn) * r];
    s.walk(m, d < 6.5 && standAt(s.world, at[0], foe.y, at[2], 0.6) !== null ? at : spot(foe), 6);
    if (t > 7.5 || (t > 5 && Math.abs(foe.y - m.s.y) > 1.4)) { this.beach(m, s, 1.2); return; }
    if (t < 1.5 || d > 3.4 || Math.abs(foe.y - m.s.y) > 1 || !m.grounded || busy(s, foe, ['vc:shark']) > 1) return;
    const T = (2 * UP) / G, wait = 0.42;
    this.to = [foe.x + foe.vx * 0.3, m.s.y + 0.02, foe.z + foe.vz * 0.3];
    s.strike({ shape: 'circle', at: this.to, r: 1.75, delay: wait + T * 0.45, dmg: BITE, push: 3.5, up: 6, look: 'water', by: m });
    s.act(m, ACT.ATTACK); s.emote(m, 'jaws', { p: this.to });
  }
  /** Выпрыгивает торпедой сквозь отмеченное место. */
  protected override attack(m: MobBody, s: Stage): void {
    const wait = sec(0.42), T = (2 * UP) / G;
    if (m.actT < wait) { s.face(m, this.to[0], this.to[2], 8); return; }
    if (m.actT === wait) { m.vx = (this.to[0] - m.s.x) / (T * 0.45); m.vz = (this.to[2] - m.s.z) / (T * 0.45); m.vy = UP; m.grounded = false; s.emote(m, 'leap'); }
    this.depth(m, 0, 0.12);
    if (!m.grounded && m.actT < wait + 90) return;
    s.emote(m, 'land'); this.beach(m, s, 0.9);
  }
  private beach(m: MobBody, s: Stage, rest: number): void { s.act(m, ACT.RECOVER); this.rest(m, s, rest); this.dry = s.tick + sec(4.6 + this.k * 2); this.feet.drop(); }
  protected override recover(m: MobBody, s: Stage): void { this.depth(m, 0, 0.12); if (m.actT > 38) s.act(m, ACT.IDLE); }
  onHurt(m: MobBody, s: Stage, hit: { dmg: number; part?: string }): void {
    if (m.s.act !== ACT.SPECIAL) return;
    // Осмеяли — вынырнула ругаться; попали в плавник крепко — выбросило на берег.
    if (hit.part === SIGNAL.TAUNT) { this.beach(m, s, 1.6); return; }
    if (hit.part === 'fin' && hit.dmg >= 30) { this.beach(m, s, 1.5); m.vy = 5; m.grounded = false; m.s.p0 = 0.4; s.emote(m, 'fished'); s.flag(m, MOB.STUN, true); }
  }
}

/** Бандит: дёргает сам себя за рычаг, барабаны честно показывают, что сейчас будет. */
export class Bandit extends Mind {
  private readonly feet = new Strafe(6, 11, 2.6);
  private shots = 0;
  protected roam(m: MobBody, s: Stage, foe: Player): void {
    const seen = this.feet.step(m, s, foe), d = flat(m, foe);
    if (this.cd > 0) return;
    if (d < 2.6 && Math.abs(foe.y - m.s.y) < 1.4) { s.act(m, ACT.SPECIAL); return; }
    if (seen && d < 21) { m.s.p0 = REEL.SPIN; s.act(m, ACT.WINDUP); this.shout(m, s, 'pull', 0.35); }
  }
  /** Подошли вплотную — подпрыгивает и плюхается всем весом. */
  protected override special(m: MobBody, s: Stage): void {
    if (m.actT === 1) s.strike({ shape: 'circle', at: [m.s.x, m.s.y + 0.02, m.s.z], r: 2.7, delay: 0.7, dmg: 14, push: 6, up: 4, look: 'stamp', by: m });
    if (m.actT === sec(0.25) && m.grounded) { m.vy = 4.2; m.grounded = false; }
    if (m.actT < sec(0.78)) return;
    s.emote(m, 'stomp'); s.act(m, ACT.RECOVER); this.rest(m, s, 1.5);
  }
  protected override windup(m: MobBody, s: Stage, foe: Player): void {
    s.face(m, foe.x, foe.z, 5);
    if (m.actT < sec(1.05)) return;
    const q = s.rnd();
    m.s.p0 = q < 0.42 ? REEL.COINS : q < 0.72 ? REEL.BOMB : q < 0.85 ? REEL.CHERRY : REEL.POOP; this.shots = 0;
    s.act(m, ACT.ATTACK); s.emote(m, 'result', m.s.p0 === REEL.POOP ? { line: 'Ноль! Как и выручка!' } : {});
  }
  protected override attack(m: MobBody, s: Stage, foe: Player): void {
    const t = m.actT - sec(0.4);
    if (m.s.p0 !== REEL.POOP) s.face(m, foe.x, foe.z, 3.5);
    if (t < 0) return;
    switch (m.s.p0) {
      case REEL.COINS: {
        if (t < this.shots * 16) return;
        if (this.shots >= 3) break;
        const from = mobPoint(m.s, 0, 0.55, -0.6), base = Math.atan2(foe.x - from[0], foe.z - from[2]), d = Math.max(4, Math.hypot(foe.x - from[0], foe.z - from[2])), odd = this.shots++ % 2 ? 0.5 : 0;
        for (let i = 0; i < 4; i++) { const a = base + (i - 1.5 + odd) * 0.15; s.shoot(m, 'coin', from, [from[0] + Math.sin(a) * d, chestY(foe), from[2] + Math.cos(a) * d], { dmg: 6, push: 1.5 }); }
        s.emote(m, 'coins'); return;
      }
      case REEL.BOMB: {
        if (t < this.shots * 26) return;
        if (this.shots >= 2) break;
        this.shots++; s.emote(m, 'bomb');
        s.shoot(m, 'bomb', mobPoint(m.s, 0, 2, -0.2), [foe.x + foe.vx * 0.4, foe.y + 0.2, foe.z + foe.vz * 0.4], { dmg: 18, blast: 2.6, push: 5 }); return;
      }
      case REEL.CHERRY: if (t < 4) m.hp = Math.min(m.s.maxHp, m.hp + m.s.maxHp * 0.07); if (t < sec(0.7)) return; break;
      // Проигрался: стоит, искрит и моргает.
      default: if (t === 0) { s.flag(m, MOB.STUN, true); return; } break;
    }
    s.act(m, ACT.RECOVER); this.rest(m, s, 1.7); this.feet.drop();
  }
  protected override recover(m: MobBody, s: Stage): void { if (m.actT > 30) { m.s.p0 = REEL.SPIN; s.act(m, ACT.IDLE); } }
}
