import * as THREE from 'three';
import type { CreateFx, Fx, Quality } from '../contracts';
import { Blasts } from './blasts';
import { R, many, rnd, type Ctx } from './ctx';
import { Craters } from './craters';
import { Decals } from './decals';
import { aura, burst, explosion, glass, trail } from './events';
import { Flights } from './flights';
import { FlashLights } from './lights';
import { DamageNumbers } from './numbers';
import { Particles } from './particles';
import { hit, impact, muzzle, splash, tracer } from './shots';
import { Streams, type Liquid } from './streams';
import { S } from './styles';

const MAX_PARTICLES = 2600;
const MAX_DECALS = 220;
const AMOUNT: Record<Quality, number> = { low: 0.45, medium: 0.75, high: 1 };
const POOL: Record<Liquid, { id: number; color: THREE.Color; alpha: number; size: number }> = {
  water: { id: 1, color: new THREE.Color('#5ab4e6'), alpha: 0.5, size: 1.9 },
  pee: { id: 2, color: new THREE.Color('#f5b800'), alpha: 0.88, size: 1.3 },
};

export const createFx: CreateFx = (scene, world, quality) => {
  const p = new Particles(MAX_PARTICLES), decals = new Decals(world, MAX_DECALS), blasts = new Blasts(), lights = new FlashLights(), flights = new Flights(), craters = new Craters(world);
  const streams = new Streams(world,
    (kind, x, y, z, nx, ny, nz, vx, vy, vz, body) => {
      const speed = Math.min(1, Math.hypot(vx, vy, vz) / 14);
      if (Math.random() < 0.55 || body) splash(c, kind, x, y, z, nx, ny, nz, 0.75 + speed * 0.5);
      if (body) return;
      const l = POOL[kind];
      decals.pour(l.id, x, y, z, nx, ny, nz, kind === 'water' ? 0.02 : 0.03, l.color, l.alpha, l.size);
    },
    (kind, x, y, z, vx, vy, vz) => {
      if (many(c, 1) === 0) return;
      p.floor = -1e6;
      p.emit(kind === 'water' ? S.waterDrop : S.peeDrop, x, y, z, vx * 0.8 + R(0.7), vy * 0.8 + R(0.7), vz * 0.8 + R(0.7), rnd(0.7, 1.2));
    });
  const c: Ctx = { p, decals, streams, blasts, lights, flights, craters, world, amount: 1, cam: new THREE.Vector3(), rubble: (r) => fx.onRubble?.(r) };
  const group = new THREE.Group();
  group.name = 'fx';
  group.add(craters.mesh, decals.mesh, streams.mesh, blasts.mesh, p.mesh, lights.group);
  scene.add(group);
  const numbers = new DamageNumbers();
  let now = 0, full = 1;

  const fx: Fx = {
    setWorld(w) { fx.clear(); c.world = streams.world = decals.world = craters.world = w; },
    update(dt, t, camera) {
      now = t;
      camera.getWorldPosition(c.cam);
      numbers.update(c, dt); flights.update(dt); streams.update(dt, t); decals.update(dt); craters.update(dt); blasts.update(dt); lights.update(dt); p.update(dt, t);
    },
    muzzle: (w, from, dir, own) => muzzle(c, w, from, dir, own),
    tracer: (w, a, b) => tracer(c, w, a, b),
    impact: (w, pt, n) => impact(c, w, pt, n),
    hit: (w, pt, d, head, killed) => hit(c, w, pt, d, head, killed),
    stream(kind, from, dir, dt) {
      if (kind !== 'water' && kind !== 'pee') throw new Error(`FX_LIQUID_UNKNOWN: неизвестная струя «${String(kind)}»`);
      streams.pour(kind, from, dir, dt);
      if (kind === 'water') for (let i = many(c, dt * 45); i > 0; i--) { p.floor = -1e6; const k = rnd(12, 22); p.emit(S.waterStreak, from.x + dir.x * 0.2, from.y + dir.y * 0.2, from.z + dir.z * 0.2, dir.x * k + R(1.3), dir.y * k + 0.8 + R(1.3), dir.z * k + R(1.3), 0.9); }
      else if (Math.random() < dt * 5 * c.amount) p.emit(S.peeSteam, from.x + dir.x * rnd(0.2, 1.4), from.y + rnd(0, 0.2), from.z + dir.z * rnd(0.2, 1.4), R(0.2), 0.4, R(0.2));
    },
    explosion: (kind, pt, n) => explosion(c, kind, pt, n),
    trail: (kind, v, dt) => trail(c, kind, v, dt),
    glass: (pt, d, size) => glass(c, pt, d, size),
    onRubble: null,
    wipe: (min, max) => decals.erase(min[0], min[1], min[2], max[0], max[1], max[2]),
    mend() { craters.clear(); decals.clear(); },
    aura: (kind, v, dt) => aura(c, kind, v, dt, now),
    burst: (kind, v, color) => burst(c, kind, v, color),
    damageNumber: (pt, dmg, head) => numbers.add(c, pt, dmg, head),
    setQuality(q) {
      const a = AMOUNT[q];
      if (a === undefined) throw new Error(`FX_QUALITY_UNKNOWN: неизвестное качество графики «${String(q)}»`);
      c.amount = full = a; lights.enabled = q !== 'low'; craters.detail = a;
      if (!lights.enabled) lights.clear();
    },
    setLight(on) { c.amount = craters.detail = on ? Math.min(full, AMOUNT.low) : full; },
    clear() { p.clear(); decals.clear(); craters.clear(); streams.clear(); blasts.clear(); lights.clear(); flights.clear(); numbers.clear(); },
  };
  fx.setQuality(quality);
  return fx;
};
