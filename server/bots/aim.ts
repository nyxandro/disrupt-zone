import { TICK_RATE } from '../../shared/config';
import { clamp, wrapAngle } from '../../shared/sim/math';
import { PROJECTILES, type ProjectileKind } from '../../shared/sim/projectile';
import type { World } from '../../shared/sim/world';
import { gauss, rint, type Skill } from './skill';

const DT = 1 / TICK_RATE;

/** Руки бота: взгляд поворачивается с конечной скоростью и разгоном, а прицел гуляет вокруг цели. */
export class Aim {
  yaw = 0;
  pitch = 0;
  /** Насколько взгляд ещё не довёрнут до желаемого, рад. */
  off = Math.PI;
  private vYaw = 0;
  private vPitch = 0;
  private errX = 0; private errY = 0;
  private wantX = 0; private wantY = 0;
  private errUntil = 0;

  reset(yaw: number): void {
    this.yaw = yaw; this.pitch = 0; this.vYaw = this.vPitch = 0; this.errX = this.errY = 0; this.errUntil = 0; this.off = Math.PI;
  }

  /** Дрожь прицела с отклонением sigma: каждые полсекунды уплывает в новую сторону. */
  sway(sigma: number, tick: number): void {
    if (tick >= this.errUntil) {
      this.errUntil = tick + rint(12, 30);
      this.wantX = gauss(); this.wantY = gauss() * 0.7;
    }
    this.errX += (this.wantX * sigma - this.errX) * 0.13;
    this.errY += (this.wantY * sigma - this.errY) * 0.13;
  }

  /** Плавный доворот к направлению; rate — угловая скорость цели, которую бот старается подхватить. */
  turn(yaw: number, pitch: number, k: Skill, rateYaw: number, ratePitch: number, calm: number): void {
    const dy = wrapAngle(yaw + this.errX - this.yaw), dp = pitch + this.errY - this.pitch;
    this.off = Math.hypot(dy * Math.cos(this.pitch), dp);
    const max = k.turnMax * calm, acc = k.turnAccel * calm * DT, gain = k.gain * (calm < 1 ? 0.75 : 1);
    this.vYaw += clamp(clamp(dy * gain + rateYaw * k.follow, -max, max) - this.vYaw, -acc, acc);
    this.vPitch += clamp(clamp(dp * gain + ratePitch * k.follow, -max, max) - this.vPitch, -acc, acc);
    this.yaw = wrapAngle(this.yaw + this.vYaw * DT);
    this.pitch = clamp(this.pitch + this.vPitch * DT, -1.5, 1.5);
  }

  /** Резкий рывок взгляда для слепого и испуганного бота. */
  flick(yaw: number, pitch: number): void { this.vYaw += yaw; this.vPitch += pitch; }
}

export const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);
export const pitchTo = (dx: number, dy: number, dz: number) => Math.atan2(dy, Math.hypot(dx, dz));

/**
 * Угол броска, чтобы снаряд пришёл в точку на расстоянии d и высоте dy от глаз.
 * NaN — не добросить. Берём пологую дугу.
 */
export function throwPitch(kind: ProjectileKind, d: number, dy: number): number {
  const p = PROJECTILES[kind];
  let lo = -1.2, hi = 0.75;
  const height = (a: number) => {
    const t = Math.max(0, d - 0.6) / (Math.cos(a) * p.speed);
    return (Math.sin(a) * p.speed + p.up) * t - p.gravity * t * t / 2;
  };
  if (height(hi) < dy || height(lo) > dy) return NaN;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (height(m) < dy) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export const flightTime = (kind: ProjectileKind, d: number, pitch: number) => d / (PROJECTILES[kind].speed * Math.max(0.2, Math.cos(pitch)));

/**
 * Струя бьёт из-под пояса короткой дугой, а не из глаз, и сервер сам её задирает.
 * Возвращает наклон взгляда, при котором она придёт на высоту dy от ног врага стоящего в d метрах.
 */
export function peePitch(d: number, dy: number): number {
  const speed = 7.6, from = 0.92, gravity = 15;
  let lo = -0.7, hi = 0.75;
  for (let i = 0; i < 12; i++) {
    const a = (lo + hi) / 2, t = Math.max(0, d - 0.25) / (Math.cos(a) * speed);
    if (from + Math.sin(a) * speed * t - gravity * t * t / 2 < dy) lo = a; else hi = a;
  }
  return ((lo + hi) / 2 - 0.25) / 0.8;
}

/** Не ударится ли брошенное в потолок или стену раньше, чем долетит (последний метр не проверяем). */
export function arcClear(world: World, kind: ProjectileKind, ex: number, ey: number, ez: number, yaw: number, pitch: number, d: number): boolean {
  const p = PROJECTILES[kind];
  const vh = Math.cos(pitch) * p.speed, vy = Math.sin(pitch) * p.speed + p.up;
  const total = Math.max(0.05, (d - 1) / vh), n = 4;
  let px = ex, py = ey, pz = ez;
  for (let i = 1; i <= n; i++) {
    const t = total * i / n;
    const x = ex - Math.sin(yaw) * vh * t, z = ez - Math.cos(yaw) * vh * t, y = ey + vy * t - p.gravity * t * t / 2;
    const dx = x - px, dy = y - py, dz = z - pz, l = Math.hypot(dx, dy, dz);
    if (l > 1e-3 && world.ray(px, py, pz, dx / l, dy / l, dz / l, l)) return false;
    px = x; py = y; pz = z;
  }
  return true;
}
