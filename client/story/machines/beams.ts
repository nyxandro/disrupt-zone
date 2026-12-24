/** Лучи боссов и турелей. Сервер шлёт их реже, чем рисуются кадры, поэтому концы плавно догоняют последнее известное место. */
import type * as THREE from 'three';
import { TICK_RATE } from '../../../shared/config';
import type { FxEvent } from '../../../shared/protocol';
import { S } from '../../fx/styles';
import { damp } from '../../gfx/kit';
import { K } from './sheets';
import { BLAZE, rnd, v3, type Shop } from './shop';
import { hue } from './theme';

type Event = Extract<FxEvent, { k: 'beam' }>;
const COLORS: Record<string, string> = { laser: '#ff2440', shock: '#35c8ff', fire: '#ff7a1e', ice: '#7fd8ff', water: '#3f9bff', code: '#2dff7a', coins: '#ffc02a', slam: '#ff5a2a', stamp: '#ff2438' };
interface Ray { e: Event; a: THREE.Vector3; b: THREE.Vector3; left: number; k: number; warn: number; /** Нормаль поверхности, в которую упёрся луч; нули — висит в воздухе. */ n: THREE.Vector3 }

export class Beams {
  private readonly rays = new Map<string, Ray>();
  constructor(private readonly s: Shop) {}

  set(e: Event): void {
    const r = this.rays.get(e.id), left = e.life / TICK_RATE;
    if (r) { r.e = e; r.left = left; this.touch(e, r.n); return; }
    const fresh: Ray = { e, a: v3(...e.from), b: v3(...e.to), left, k: 0, warn: e.warn ? 1 : 0, n: v3() };
    this.touch(e, fresh.n); this.rays.set(e.id, fresh);
  }
  /** Куда смотрит пол или стена под концом луча: по ним разбегаются кольца. */
  private touch(e: Event, n: THREE.Vector3): void {
    const [x, y, z] = e.from; D.set(e.to[0] - x, e.to[1] - y, e.to[2] - z); const len = D.length(); n.set(0, 0, 0); if (len < 0.01) return; D.divideScalar(len);
    const h = this.s.world.ray(x, y, z, D.x, D.y, D.z, len + 0.4, true); if (h && h.t > len - 0.6) n.set(h.nx, h.ny, h.nz);
  }
  /** Кольцо вокруг точки удара: по поверхности, а в воздухе — лицом к глазу. */
  private ring(b: THREE.Vector3, n: THREE.Vector3, size: number, c: THREE.Color, bright: number, a: number): void {
    const { light } = this.s; if (n.lengthSq() < 0.5) { light.face(K.ripple, b.x, b.y, b.z, size, size, c, bright, a, 0, 0, 0, 0, 0.3); return; }
    if (Math.abs(n.x) > 0.5) U.set(0, 0, size); else U.set(size, 0, 0);
    V.crossVectors(n, U); light.plane(K.ripple, b, U, V, c, bright, a, 0, 0, 0, 0, 0.06);
  }
  clear(): void { this.rays.clear(); }

  update(dt: number, t: number): void {
    const { light: l, motes: m } = this.s;
    for (const [id, r] of this.rays) {
      const { e, a, b } = r; r.left -= dt;
      r.k = r.left > 0 ? Math.min(1, r.k + dt * 9) : r.k - dt * 7; if (r.k <= 0) { this.rays.delete(id); continue; }
      // Луч, который перескочил далеко, не волочим через полкарты.
      const [fx, fy, fz] = e.from, [tx, ty, tz] = e.to, jump = Math.hypot(tx - b.x, ty - b.y, tz - b.z) > 9;
      if (jump) { a.set(fx, fy, fz); b.set(tx, ty, tz); } else { a.set(damp(a.x, fx, 22, dt), damp(a.y, fy, 22, dt), damp(a.z, fz, 22, dt)); b.set(damp(b.x, tx, 22, dt), damp(b.y, ty, 22, dt), damp(b.z, tz, 22, dt)); }
      r.warn += ((e.warn ? 1 : 0) - r.warn) * Math.min(1, dt * 14);
      const c = hue(COLORS[e.look] ?? COLORS.laser), w = Math.max(0.05, e.r), full = r.k * (1 - r.warn), aim = r.k * r.warn; D.copy(b).sub(a); const len = D.length() || 1; D.divideScalar(len);
      if (aim > 0.02) {
        const beat = 0.65 + 0.35 * Math.sin(t * 22); l.ribbon(K.bar, a, b, 0.4, c, 0.9, 0.3 * aim); l.ribbon(K.bar, a, b, 0.13, c, 1.5, aim * beat, 0.9, 0.1);
        l.glow(b.x, b.y, b.z, 0.5 + 0.12 * Math.sin(t * 18), c, 2, 0.95 * aim, 0.25); const f = (t * 1.6) % 1; this.ring(b, r.n, 1.7 - f * 1.2, c, 1.8, aim * Math.sin(f * Math.PI)); l.glow(a.x, a.y, a.z, 0.7, c, 1.6, 0.6 * aim, 0.2);
      }
      if (full > 0.02) {
        const pulse = 1 + 0.07 * Math.sin(t * 51) + 0.05 * Math.sin(t * 83), soft = e.look === 'fire' || e.look === 'water';
        l.ribbon(K.bar, a, b, w * 6.4 * pulse, c, 1.3, 0.34 * full, 0, 0.3); l.ribbon(K.bar, a, b, w * 3 * pulse * full, c, 2.6, full, 0, 0.04, 0, 0, 0.05); l.ribbon(K.helix, a, b, w * 2.9, c, 2.4, 0.75 * full, 0, 0, 0, 0, 0.1);
        if (e.look === 'shock' || e.look === 'code') l.ribbon(K.bolt, a, b, w * 5 + 0.6, c, 2, 0.9 * full, 3); if (soft) l.ribbon(e.look === 'fire' ? K.flame : K.steam, a, b, w * 5, e.look === 'fire' ? hue('#ffffff') : c, 1, 0.7 * full, 1.6, 0.3);
        l.glow(a.x, a.y, a.z, w * 7 * pulse, c, 2, 0.9 * full, 0.2); l.glow(b.x, b.y, b.z, w * 9 * pulse + 0.7, c, 2, full, 0.35); l.glow(b.x, b.y, b.z, w * 4 + 0.3, hue('#ffffff'), 2, 0.9 * full, 0.45); for (let i = 0; i < 2; i++) { const f = (t * 2.6 + i * 0.5) % 1; this.ring(b, r.n, (w * 7 + 1) * (0.3 + f), c, 1.9, full * (1 - f)); }
        if (b.distanceToSquared(l.eye) > 70 * 70) continue;
        // Искры летят назад вдоль луча, дым — вверх, по самому лучу бегут пылинки.
        m.floor = b.y - 1.2; m.spray(S.sparkFar, 45 * full, dt, b.x - D.x * 0.1, b.y - D.y * 0.1 + 0.05, b.z - D.z * 0.1, -D.x * 4, -D.y * 3 + 2.4, -D.z * 4, 0.06, 3, 0.8); m.floor = -1e6; m.spray(e.look === 'fire' ? BLAZE : S.smoke, 7 * full, dt, b.x, b.y + 0.1, b.z, 0, 1.2, 0, 0.1, 0.5, 0.6, 0.6);
        const f = Math.random() * len; m.spray(S.pixelGlow, 34 * full, dt, a.x + D.x * f, a.y + D.y * f, a.z + D.z * f, D.x * 6, D.y * 6 + rnd(-0.4, 0.6), D.z * 6, w, 0.7, 1.1);
      }
    }
  }
}
const D = v3(), U = v3(), V = v3();
