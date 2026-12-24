/** Общее для мозгов мобов: такт «замах — удар — отдых», поиск места, точки на теле. */
import { sec } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { ACT } from '../../../shared/story/common';
import { MOB } from '../../../shared/story/mobs';
import type { World } from '../../../shared/sim/world';
import type { MobBody, MobBrain, Stage } from '../api';
import { floorAt } from '../mobmove';
import { chest as chestY } from '../shots';

export { chestY, sec };
export const spot = (p: { x: number; y: number; z: number }): V3 => [p.x, p.y, p.z];
export const flat = (m: MobBody, p: { x: number; z: number }): number => Math.hypot(p.x - m.s.x, p.z - m.s.z);
/** Куда повёрнут моб: единичный вектор по полу. */
export const ahead = (m: MobBody): [number, number] => [-Math.sin(m.s.yaw), -Math.cos(m.s.yaw)];
/** Угол между лицом моба и точкой, рад, 0..π. */
export function offFace(m: MobBody, x: number, z: number): number {
  const [fx, fz] = ahead(m), dx = x - m.s.x, dz = z - m.s.z, d = Math.hypot(dx, dz) || 1;
  return Math.acos(Math.min(1, Math.max(-1, (dx * fx + dz * fz) / d)));
}
const ENOUGH = [1.35, 1, 0.8] as const;

/**
 * Основа мозга. Наследник описывает roam() — что делает между ударами — и хвосты act: замах, удар, отдых.
 * Замах всегда виден: сбить его или отскочить должно быть можно.
 */
export abstract class Mind implements MobBrain {
  /** Тиков до следующего удара. */
  protected cd = 0;
  /** Личные мерки 0..1: одинаковые мобы не должны ходить строем. */
  protected k = 0.5; protected side = 1;
  private known = false;
  private boredAt = 0;

  tick(m: MobBody, s: Stage): void {
    if (!this.known) { this.known = true; this.k = s.rnd(); this.side = s.rnd() < 0.5 ? -1 : 1; this.cd = sec(0.3 + s.rnd() * 0.9); }
    if (this.cd > 0) this.cd--;
    const { foe } = m;
    if (!foe) { this.alone(m, s); return; }
    switch (m.s.act) {
      case ACT.WINDUP: this.windup(m, s, foe); return;
      case ACT.ATTACK: this.attack(m, s, foe); return;
      case ACT.SPECIAL: this.special(m, s, foe); return;
      case ACT.RECOVER: this.recover(m, s, foe); return;
      case ACT.STUN: case ACT.SPAWN: s.act(m, ACT.IDLE); return;
      default: this.roam(m, s, foe);
    }
    // Мозг мог уже замахнуться: шаг показываем, только если он просто ходит.
    if (m.s.act !== ACT.IDLE && m.s.act !== ACT.MOVE) return;
    const v = Math.hypot(m.vx, m.vz), want = v > (m.s.act === ACT.MOVE ? 0.35 : 0.8) ? ACT.MOVE : ACT.IDLE;
    if (want !== m.s.act) s.act(m, want);
  }

  protected abstract roam(m: MobBody, s: Stage, foe: Player): void;
  protected windup(m: MobBody, s: Stage, _foe: Player): void { s.act(m, ACT.IDLE); }
  protected attack(m: MobBody, s: Stage, _foe: Player): void { s.act(m, ACT.IDLE); }
  protected special(m: MobBody, s: Stage, _foe: Player): void { s.act(m, ACT.IDLE); }
  protected recover(m: MobBody, s: Stage, _foe: Player): void { if (m.actT > 30) s.act(m, ACT.IDLE); }

  /** Бить некого: все лежат. Самое время поржать. */
  private alone(m: MobBody, s: Stage): void {
    if (m.s.act !== ACT.IDLE) s.act(m, ACT.IDLE);
    if (s.tick < this.boredAt) return;
    if (this.boredAt) s.emote(m, 'laugh');
    this.boredAt = s.tick + sec(1.5 + s.rnd() * 3);
  }
  /** Отдых между ударами: зависит от сложности и ярости. */
  protected rest(m: MobBody, s: Stage, seconds: number): void { this.cd = sec(seconds * ENOUGH[s.hard] * (0.8 + s.rnd() * 0.4) * (m.s.flags & MOB.RAGE ? 0.65 : 1)); }
  protected shout(m: MobBody, s: Stage, what: string, chance = 0.25): void {
    const lines = m.def.lines?.attack;
    s.emote(m, what, lines && s.rnd() < chance ? { line: lines[Math.floor(s.rnd() * lines.length)] } : undefined);
  }
}

/** Сколько мобов этих видов прямо сейчас замахиваются на цель: толпа бьёт по очереди. */
export function busy(s: Stage, foe: Player, kinds: readonly string[]): number {
  let n = 0;
  for (const o of s.mobs) if (o.foe === foe && (o.s.act === ACT.WINDUP || o.s.act === ACT.ATTACK) && kinds.includes(o.def.key)) n++;
  return n;
}

/** Можно ли здесь стоять: есть пол и помещается тело. Возвращает высоту пола или null. */
export function standAt(w: World, x: number, y: number, z: number, height: number, half = 0.4): number | null {
  const f = floorAt(w, x, y, z, 1.6);
  return f === -Infinity || !w.free(x, f + 0.02, z, Math.min(height, 1.8), half) ? null : f;
}
/** Место рядом с точкой, где можно встать и откуда туда видно. */
export function placeNear(s: Stage, m: MobBody, at: V3, r0: number, r1: number, height = m.def.height): V3 | null {
  for (let i = 0; i < 6; i++) {
    const a = s.rnd() * Math.PI * 2, r = r0 + s.rnd() * (r1 - r0), x = at[0] + Math.sin(a) * r, z = at[2] + Math.cos(a) * r, y = standAt(s.world, x, at[1], z, height);
    if (y !== null && s.world.sees(at[0], at[1] + 0.9, at[2], x, y + 0.9, z)) return [x, y, z];
  }
  return null;
}
/** Место для стрельбы: недалеко отсюда, до цели от min до max и её оттуда видно. */
export function vantage(s: Stage, m: MobBody, foe: Player, min: number, max: number, walk: number): V3 | null {
  let best: V3 | null = null, bs = -Infinity;
  for (let i = 0; i < 6; i++) {
    const a = s.rnd() * Math.PI * 2, r = 1.5 + s.rnd() * walk, x = m.s.x + Math.sin(a) * r, z = m.s.z + Math.cos(a) * r, d = Math.hypot(foe.x - x, foe.z - z);
    if (d < min * 0.7 || d > max * 1.3) continue;
    const y = standAt(s.world, x, m.s.y, z, m.def.height);
    if (y === null || !s.world.sees(x, y + m.def.height * 0.8, z, foe.x, chestY(foe) + 0.2, foe.z)) continue;
    const score = -Math.abs(d - (min + max) / 2) + s.rnd() * 3;
    if (score > bs) { bs = score; best = [x, y, z]; }
  }
  return best;
}

/** Держаться на дистанции стрельбы: сблизиться, если не видно, иначе ходить с места на место. */
export class Strafe {
  private to: V3 | null = null;
  private until = 0;
  constructor(private readonly min: number, private readonly max: number, private readonly every: number) {}
  /** true — цель видна. */
  step(m: MobBody, s: Stage, foe: Player, speed = m.def.speed): boolean {
    const seen = s.sees(m, foe), d = flat(m, foe);
    if (!seen || d > this.max * 1.4) { this.to = null; s.walk(m, spot(foe), speed); return seen; }
    if (!this.to || s.tick >= this.until || d < this.min * 0.6) {
      if (s.tick >= this.until || !this.to) { this.to = vantage(s, m, foe, this.min, this.max, 5); this.until = s.tick + sec(this.every * (0.7 + s.rnd() * 0.6)); }
    }
    if (this.to) { if (s.walk(m, this.to, speed)) this.to = [m.s.x, m.s.y, m.s.z]; }
    else if (d < this.min) this.back(m, s, foe, speed);
    s.face(m, foe.x, foe.z, 6);
    return true;
  }
  /** Пятиться от цели, но не в пропасть. */
  private back(m: MobBody, s: Stage, foe: Player, speed: number): void {
    const d = flat(m, foe) || 1, x = m.s.x + ((m.s.x - foe.x) / d) * 1.5, z = m.s.z + ((m.s.z - foe.z) / d) * 1.5;
    if (standAt(s.world, x, m.s.y, z, m.def.height, 0.3) !== null) s.glide(m, [x, m.s.y, z], speed);
  }
  drop(): void { this.to = null; this.until = 0; }
}
