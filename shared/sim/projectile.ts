import { sec } from '../config';
import { lookDir } from './math';
import type { World } from './world';

/** Первые три бросают игроки, остальными стреляют мобы и боссы. */
export type ProjectileKind = 'rocket' | 'mug' | 'captcha' | MobShot;
/** paper — папка с отказом, token — очередь чат-бота, bolt — разряд, coin — монета, bomb — посылка дрона, spam — рекламное окно, orb — медленный шар, chunk — тяжёлый обломок. */
export type MobShot = 'paper' | 'token' | 'bolt' | 'coin' | 'bomb' | 'spam' | 'orb' | 'chunk';

export const PROJECTILES: Record<ProjectileKind, { speed: number; up: number; gravity: number; bounce: number; life: number; radius: number }> = {
  rocket: { speed: 30, up: 0, gravity: 0, bounce: 0, life: sec(5), radius: 0.12 },
  mug: { speed: 19, up: 2.2, gravity: 15, bounce: 0, life: sec(4), radius: 0.1 },
  captcha: { speed: 16, up: 2.6, gravity: 15, bounce: 0.45, life: sec(1.35), radius: 0.12 },
  paper: { speed: 15, up: 0.6, gravity: 3, bounce: 0, life: sec(4), radius: 0.14 },
  token: { speed: 24, up: 0, gravity: 0, bounce: 0, life: sec(3), radius: 0.08 },
  bolt: { speed: 34, up: 0, gravity: 0, bounce: 0, life: sec(3), radius: 0.1 },
  coin: { speed: 20, up: 1.2, gravity: 8, bounce: 0, life: sec(4), radius: 0.16 },
  bomb: { speed: 9, up: 1, gravity: 14, bounce: 0.3, life: sec(1.6), radius: 0.2 },
  spam: { speed: 11, up: 0, gravity: 0, bounce: 0, life: sec(5), radius: 0.3 },
  orb: { speed: 7, up: 0, gravity: 0, bounce: 0, life: sec(8), radius: 0.4 },
  chunk: { speed: 17, up: 5, gravity: 14, bounce: 0, life: sec(6), radius: 0.5 },
};
export const CAPTCHA_RADIUS = 7.5;

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  owner: string;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Прожито тиков. */
  age: number;
}

/** Точка вылета: чуть впереди глаз, но не за стеной. */
export function launch(kind: ProjectileKind, owner: string, id: number, ex: number, ey: number, ez: number, yaw: number, pitch: number, world: World, dir?: { x: number; y: number; z: number }): Projectile {
  const d = dir ?? lookDir(yaw, pitch);
  const def = PROJECTILES[kind];
  const wall = world.ray(ex, ey, ez, d.x, d.y, d.z, 0.7);
  const off = wall ? Math.max(0, wall.t - 0.12) : 0.6;
  return {
    id, kind, owner, age: 0,
    x: ex + d.x * off, y: ey + d.y * off - 0.06, z: ez + d.z * off,
    vx: d.x * def.speed, vy: d.y * def.speed + def.up, vz: d.z * def.speed,
  };
}

export interface ProjectileStep { hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number; box: number } | null; expired: boolean }

/** Один тик полёта. Отскакивающие снаряды сами меняют скорость; остальные сообщают о попадании. */
export function stepProjectile(p: Projectile, world: World, dt: number): ProjectileStep {
  const def = PROJECTILES[p.kind];
  p.age++;
  p.vy -= def.gravity * dt;
  const sp = Math.hypot(p.vx, p.vy, p.vz);
  const dist = sp * dt;
  if (dist > 1e-6) {
    const dx = p.vx / sp, dy = p.vy / sp, dz = p.vz / sp;
    const h = world.ray(p.x, p.y, p.z, dx, dy, dz, dist + def.radius);
    if (h) {
      const t = Math.max(0, h.t - def.radius);
      p.x += dx * t; p.y += dy * t; p.z += dz * t;
      if (def.bounce === 0) return { hit: { x: p.x, y: p.y, z: p.z, nx: h.nx, ny: h.ny, nz: h.nz, box: h.box }, expired: false };
      const vn = p.vx * h.nx + p.vy * h.ny + p.vz * h.nz;
      p.vx = (p.vx - 2 * vn * h.nx) * (h.nx ? def.bounce : 0.8);
      p.vy = (p.vy - 2 * vn * h.ny) * (h.ny ? def.bounce : 0.8);
      p.vz = (p.vz - 2 * vn * h.nz) * (h.nz ? def.bounce : 0.8);
      if (h.ny > 0 && Math.abs(p.vy) < 1.2) p.vy = 0;
    } else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  }
  return { hit: null, expired: p.age >= def.life };
}
