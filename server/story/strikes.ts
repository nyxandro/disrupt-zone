/** Удары мобов по площади и лучи: предупреждение, сам удар, кого задело. */
import { PLAYER, sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import { rayPlayer } from '../../shared/sim/world';
import type { StrikeOpt } from './api';
import type { Harm } from './harm';
import { DT, Unit } from './mobmove';

/** Полутолщина бегущей волны, м. */
const WAVE = 0.4;
/** Луч рассылаем не чаще: 12 раз в секунду. Живёт он чуть дольше, чтобы не мигал между рассылками. */
const BEAM_EVERY = 5, BEAM_LIFE = 9;
/** Урон луча копится и приходит порциями: иначе экран дёргался бы шестьдесят раз в секунду. */
const BEAM_CHUNK = 0.12;

class Strike {
  over = false;
  readonly hit = new Set<Player>();
  constructor(private readonly k: Harm, readonly id: number, readonly o: StrikeOpt, readonly at: V3, readonly fire: number, readonly life: number) {}
  cancel(): void {
    if (this.over) return;
    this.over = true;
    this.k.host.fx({ k: 'strikeEnd', id: this.id });
  }
}
interface Beam { from: V3; to: V3; r: number; dps: number; look: string; warn: boolean; seen: number; sent: number; burn: Map<Player, number> }

export class Strikes {
  private list: Strike[] = [];
  private readonly beams = new Map<string, Beam>();
  private nextId = 1;
  constructor(private readonly k: Harm) {}

  clear(): void { for (const s of this.list) s.cancel(); this.list = []; this.beams.clear(); }

  forget(p: Player): void { for (const s of this.list) s.hit.delete(p); for (const b of this.beams.values()) b.burn.delete(p); }

  strike(o: StrikeOpt): { readonly over: boolean; cancel(): void } {
    const { host } = this.k, delay = sec(o.delay), ring = o.shape === 'ring';
    if (ring && (o.r2 === undefined || !o.life)) throw new Error(`STRIKE_RING_BAD: волне «${o.look}» нужны r2 и life`);
    if ((o.shape === 'box' || o.shape === 'cone') && o.w === undefined) throw new Error(`STRIKE_WIDTH_MISSING: удару «${o.look}» нужна ширина w`);
    const life = ring ? sec(o.life!) : 0, at: V3 = [o.at[0], o.at[1], o.at[2]];
    const s = new Strike(this.k, this.nextId++, o, at, host.tick + delay, life);
    this.list.push(s);
    host.fx({ k: 'strike', id: s.id, shape: o.shape, p: at, yaw: o.yaw ?? 0, r: o.r, r2: o.r2 ?? 0, w: o.w ?? 0, delay, life, look: o.look });
    return s;
  }
  /** Хозяина удара убили или вырубили: незаконченный замах пропадает. */
  drop(u: Unit): void { for (const s of this.list) if (s.o.by === u && this.k.host.tick < s.fire) s.cancel(); }

  beam(id: string, from: V3, to: V3, o: { r: number; dps: number; look: string; warn?: boolean }): void {
    const { host } = this.k, warn = !!o.warn;
    let b = this.beams.get(id);
    if (!b) this.beams.set(id, b = { from, to, r: o.r, dps: o.dps, look: o.look, warn, seen: 0, sent: -99, burn: new Map() });
    const flip = b.warn !== warn || b.look !== o.look;
    b.from = from; b.to = to; b.r = o.r; b.dps = o.dps; b.look = o.look; b.warn = warn; b.seen = host.tick;
    if (!flip && host.tick - b.sent < BEAM_EVERY) return;
    b.sent = host.tick;
    host.fx({ k: 'beam', id, from: [...from], to: [...to], r: o.r, life: BEAM_LIFE, warn, look: o.look });
  }

  tick(): void {
    const { tick } = this.k.host;
    for (let i = 0; i < this.list.length; i++) {
      const s = this.list[i];
      if (s.over || tick < s.fire) continue;
      if (tick === s.fire) s.o.then?.();
      this.land(s, tick - s.fire);
      if (tick >= s.fire + s.life) s.over = true;
    }
    if (this.list.some((s) => s.over)) this.list = this.list.filter((s) => !s.over);
    for (const [id, b] of this.beams) this.burn(id, b, tick);
  }

  private land(s: Strike, age: number): void {
    const { o, at } = s, { host } = this.k;
    if (o.dmg <= 0 && !o.push && !o.up) return;
    if (host.paused) return;
    const yaw = o.yaw ?? 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const front = o.shape === 'ring' ? o.r + (o.r2! - o.r) * Math.min(1, age / Math.max(1, s.life)) : 0;
    for (const p of this.k.squad) {
      if (s.hit.has(p)) continue;
      const dx = p.x - at[0], dy = p.y - at[1], dz = p.z - at[2], d = Math.hypot(dx, dz), ahead = dx * fx + dz * fz;
      let out: V3 = d > 0.05 ? [dx / d, 0, dz / d] : [fx, 0, fz];
      if (o.shape === 'ring') {
        // Волна бежит по полу: перепрыгнул или стоишь за колонной — цел.
        if (!p.grounded || dy < -0.7 || dy > 0.9 || Math.abs(d - front) > WAVE + PLAYER.half * 0.5) continue;
        if (!host.world.sees(at[0], at[1] + 0.6, at[2], p.x, p.y + 0.6, p.z)) continue;
      } else {
        if (dy < -1.6 || dy > 2.6) continue;
        if (o.shape === 'circle') { if (d > o.r + PLAYER.half * 0.5) continue; }
        else if (o.shape === 'box') {
          if (ahead < -PLAYER.half || ahead > o.r + PLAYER.half || Math.abs(dx * fz - dz * fx) > o.w! / 2 + PLAYER.half * 0.6) continue;
          out = [fx, 0, fz];
        } else if (d > o.r + PLAYER.half * 0.5 || (d > 0.7 && ahead / d < Math.cos(o.w! / 2))) continue;
      }
      s.hit.add(p);
      const push = o.push ?? 0;
      this.k.hurt(p, o.dmg, [p.x, p.y + 0.6, p.z], [out[0] * push, o.up ?? push * 0.3, out[2] * push], (o.by as Unit | undefined) ?? null);
    }
  }

  private burn(id: string, b: Beam, tick: number): void {
    // Сценарий мог позвать луч и после нашего хода: тогда его отметка на тик старше.
    const { host } = this.k, on = tick - b.seen <= 1;
    if (on && !b.warn && b.dps > 0 && !host.paused) {
      const dx = b.to[0] - b.from[0], dy = b.to[1] - b.from[1], dz = b.to[2] - b.from[2], len = Math.hypot(dx, dy, dz);
      if (len > 1e-3) for (const p of this.k.squad) {
        if (rayPlayer(b.from[0], b.from[1], b.from[2], dx / len, dy / len, dz / len, len, p.x, p.y, p.z, p.crouch, b.r)) b.burn.set(p, (b.burn.get(p) ?? 0) + b.dps * DT);
        else if (b.burn.has(p)) this.scorch(id, b, p);
      }
    }
    for (const [p, sum] of b.burn) if (sum >= b.dps * BEAM_CHUNK || !on) this.scorch(id, b, p);
    if (!on) this.beams.delete(id);
  }
  private scorch(id: string, b: Beam, p: Player): void {
    const sum = b.burn.get(p)!;
    b.burn.delete(p);
    if (!this.k.squad.includes(p)) return;
    const dx = p.x - b.from[0], dz = p.z - b.from[2], d = Math.hypot(dx, dz) || 1;
    this.k.hurt(p, sum, [p.x, p.y + 1, p.z], [(dx / d) * 0.4, 0, (dz / d) * 0.4], this.k.unit(id.split(':')[0]) ?? null);
  }
}
