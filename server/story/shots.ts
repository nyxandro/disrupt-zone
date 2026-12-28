/** Снаряды мобов: полёт, доворот на цель, попадания и взрывы. */
import { PLAYER, sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { PROJECTILES, stepProjectile, type MobShot, type Projectile } from '../../shared/sim/projectile';
import { rayPlayer } from '../../shared/sim/world';
import { MOB } from '../../shared/story/mobs';
import { CAUSE } from '../../shared/weapons';
import type { MobHit } from '../room/host';
import type { MobBody, ShotOpt } from './api';
import type { Harm } from './harm';
import { DT, Unit } from './mobmove';

/** Номера снарядов игроков растут с единицы: свои держим далеко от них, у клиента список общий. */
const FIRST_ID = 1_000_000;
/** Раз во столько тиков самонаводящийся снаряд меняет курс. Между поворотами летит прямо, как его и рисует клиент. */
const TURN_EVERY = 12;
/** После стольких тиков наведение устаёт: от снаряда можно убежать. */
const HOME_TICKS = sec(4.5);
/** Точка глубоко под миром: конец отрезка полёта, которого не должно быть ни видно, ни слышно. */
const NOWHERE = -1000;

interface Shot { p: Projectile; by: Unit | null; o: ShotOpt; ally: boolean; target: Player | null }

export class Shots {
  private list: Shot[] = [];
  private nextId = FIRST_ID;
  constructor(private readonly k: Harm) {}

  /** Что сейчас в полёте: показать только что вошедшему. */
  get flying(): readonly Projectile[] { return this.list.map((x) => x.p); }

  clear(): void { for (const s of this.list) this.hush(s.p); this.list = []; }

  /** Игрок ушёл: снаряды, которые за ним гнались, летят дальше прямо. */
  forget(p: Player): void { for (const s of this.list) if (s.target === p) s.target = null; }

  shoot(m: MobBody | null, kind: MobShot, from: V3, at: V3 | Player, o: ShotOpt): void {
    const def = PROJECTILES[kind];
    if (!def) throw new Error(`MOB_SHOT_UNKNOWN: снаряда «${kind}» нет`);
    const speed = o.speed ?? def.speed, by = m as Unit | null, target = Array.isArray(at) ? null : at;
    let x: number, y: number, z: number;
    if (target) {
      x = target.x; y = chest(target); z = target.z;
      const lead = o.lead ?? 0;
      if (lead > 0) { const t = Math.hypot(x - from[0], y - from[1], z - from[2]) / speed; x += target.vx * t * lead; z += target.vz * t * lead; }
    } else [x, y, z] = at as V3;
    let vx = x - from[0], vy = y - from[1], vz = z - from[2];
    if (def.gravity > 0) {
      // Дуга, которая приходит точно в цель; прямо под собой — просто роняем.
      const flat = Math.hypot(vx, vz);
      if (flat < 0.6) { vx = vz = 0; vy = Math.min(0, Math.sign(vy)); }
      else { const t = Math.max(0.12, flat / speed); vx /= t; vz /= t; vy = vy / t + (def.gravity * t) / 2; }
    } else { const l = Math.hypot(vx, vy, vz) || 1; vx *= speed / l; vy *= speed / l; vz *= speed / l; }
    if (o.spread) {
      const { host } = this.k, a = host.rnd() * Math.PI * 2, q = Math.sqrt(host.rnd()) * o.spread * Math.hypot(vx, vy, vz), f = Math.hypot(vx, vz) || 1;
      const side = Math.cos(a) * q, sx = vz / f, sz = -vx / f;
      vx += sx * side; vy += Math.sin(a) * q; vz += sz * side;
    }
    const p: Projectile = { id: this.nextId++, kind, owner: by?.id ?? '', x: from[0], y: from[1], z: from[2], vx, vy, vz, age: 0 };
    this.list.push({ p, by, o, ally: !!by?.has(MOB.ALLY), target: o.home ? target ?? this.closest(p) : null });
    this.show(p);
  }

  tick(): void {
    const { host } = this.k, { world } = host;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i], p = s.p, x = p.x, y = p.y, z = p.z;
      if (s.target && p.age > 0 && p.age % TURN_EVERY === 0) this.steer(s);
      const st = stepProjectile(p, world, DT);
      const dx = p.x - x, dy = p.y - y, dz = p.z - z, len = Math.hypot(dx, dy, dz);
      let hit: Player | null = null, mob: MobHit | null = null, best = len;
      if (len > 1e-6 && !host.paused) {
        const ux = dx / len, uy = dy / len, uz = dz / len;
        if (s.ally) { mob = this.k.foeRay(x, y, z, ux, uy, uz, len, 0.2); if (mob) best = mob.t; }
        else for (const t of this.k.squad) {
          const r = rayPlayer(x, y, z, ux, uy, uz, best, t.x, t.y, t.z, t.crouch, Math.min(0.28, PROJECTILES[p.kind].radius));
          if (r) { hit = t; best = r.t; }
        }
        if (hit || mob) { p.x = x + ux * best; p.y = y + uy * best; p.z = z + uz * best; }
      }
      if (!hit && !mob && !st.hit && !st.expired) continue;
      const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, dir: V3 = [p.vx / sp, p.vy / sp, p.vz / sp];
      if (st.hit && !hit && !mob) {
        const g = world.glassOf[st.hit.box];
        if (g >= 0) host.combat.breakGlass(g, [p.x, p.y, p.z], [p.vx, p.vy, p.vz]);
        else if (!s.o.blast) host.props.shot(p.x - dir[0] * 0.3, p.y - dir[1] * 0.3, p.z - dir[2] * 0.3, dir[0], dir[1], dir[2], 0.7, st.hit.box, s.o.dmg);
      }
      this.list.splice(i, 1);
      const n: V3 = st.hit && !hit && !mob ? [st.hit.nx, st.hit.ny, st.hit.nz] : hit || mob ? [-dir[0], -dir[1], -dir[2]] : [0, 1, 0];
      host.fx({ k: 'projEnd', id: p.id, kind: p.kind, p: [p.x, p.y, p.z], n, target: hit?.id ?? mob?.id });
      if (mob) host.mobs!.damage(mob.id, s.by?.allyBy ?? null, s.o.dmg, CAUSE.MOB, { crit: mob.crit, part: mob.part, at: [p.x, p.y, p.z], dir, push: s.o.push ?? 1 });
      if (hit) this.wound(s, hit, 1, dir);
      if (s.o.blast) this.blast(s, hit, s.o.blast);
    }
  }

  private wound(s: Shot, t: Player, k: number, dir: V3): void {
    const at: V3 = [s.p.x, s.p.y, s.p.z], push = (s.o.push ?? 1.5) * k, flat = Math.hypot(dir[0], dir[2]) || 1;
    this.k.hurt(t, s.o.dmg * k, at, [(dir[0] / flat) * push, push * 0.35, (dir[2] / flat) * push], s.by);
    if (s.o.also) this.k.also(t, s.o.also, s.p.owner);
  }

  private blast(s: Shot, direct: Player | null, r: number): void {
    const { p } = s, { host } = this.k;
    host.props.blast(p.x, p.y, p.z, r, s.o.dmg * 1.4);
    for (const t of this.k.squad) {
      if (t === direct) continue;
      const cy = chest(t), dx = t.x - p.x, dy = cy - p.y, dz = t.z - p.z, d = Math.hypot(dx, dy, dz) - PLAYER.half;
      if (d > r || !host.world.sees(p.x, p.y + 0.15, p.z, t.x, cy, t.z)) continue;
      const f = Math.max(d, 0.3), dir: V3 = [dx / f, 0.4, dz / f];
      this.wound(s, t, 1 - 0.6 * Math.max(0, d / r), dir);
    }
    // Взрыв не разбирает, кто свой: посылку дрона можно выманить на его же стажёров.
    this.k.splash(p.x, p.y, p.z, r, s.o.dmg, s.by);
  }

  /** Довернуть: старый отрезок полёта тихо гаснет под картой, новый начинается ровно там же. Клиенту ничего знать не нужно. */
  private steer(s: Shot): void {
    const { p, o } = s, t = s.target!;
    if (!this.k.squad.includes(t) || p.age > HOME_TICKS) { s.target = null; return; }
    const sp = Math.hypot(p.vx, p.vy, p.vz), dx = t.x - p.x, dy = chest(t) - p.y, dz = t.z - p.z, d = Math.hypot(dx, dy, dz);
    if (d < 0.5 || sp < 1e-3) return;
    const ax = p.vx / sp, ay = p.vy / sp, az = p.vz / sp, bx = dx / d, by = dy / d, bz = dz / d;
    const angle = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by + az * bz)));
    if (angle < 0.035) return;
    // Проскочил мимо — второго захода не будет.
    if (angle > 1.9) { s.target = null; return; }
    const w = Math.min(1, (o.home! * TURN_EVERY * DT) / angle);
    const x = ax + (bx - ax) * w, y = ay + (by - ay) * w, z = az + (bz - az) * w, l = Math.hypot(x, y, z) || 1;
    this.hush(p);
    p.id = this.nextId++; p.vx = (x / l) * sp; p.vy = (y / l) * sp; p.vz = (z / l) * sp;
    this.show(p);
  }

  private show(p: Projectile): void { this.k.host.fx({ k: 'proj', id: p.id, kind: p.kind, owner: p.owner, p: [p.x, p.y, p.z], v: [p.vx, p.vy, p.vz] }); }
  /** Нулевая нормаль — знак «без вспышки и звука». */
  private hush(p: Projectile): void { this.k.host.fx({ k: 'projEnd', id: p.id, kind: p.kind, p: [p.x, NOWHERE, p.z], n: [0, 0, 0] }); }

  private closest(p: Projectile): Player | null {
    let best: Player | null = null, bd = Infinity;
    for (const t of this.k.squad) { const d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z); if (d < bd) { bd = d; best = t; } }
    return best;
  }
}

/** Высота груди: туда целятся и по ней судят, задело ли взрывом. */
export const chest = (p: Player): number => p.y + (p.crouch ? 0.7 : 1.1);
