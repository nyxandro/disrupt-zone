/** Взрывы, хвосты снарядов, стекло, ауры и всплески. */
import * as THREE from 'three';
import { CAPTCHA_RADIUS, type ProjectileKind } from '../../shared/sim/projectile';
import { W, WEAPONS } from '../../shared/weapons';
import type { V3 } from '../../shared/protocol';
import type { Fx } from '../contracts';
import { particleAtlas, type Cell } from './atlas';
import { matterAt } from './chips';
import { mugBlast } from './coffee';
import { D, R, WHITE, ground, hemi, many, rnd, type Ctx } from './ctx';
import { mobBlast, mobTrail } from './mobshots';
import { F, type Style } from './particles';
import { chipOff } from './shots';
import { C, S } from './styles';

type AuraKind = Parameters<Fx['aura']>[0];
type BurstKind = Parameters<Fx['burst']>[0];
const BLAST = WEAPONS[W.DIFFUSER].splash!.radius;
const PINK = new THREE.Color('#ff9ad6'), BLUE = new THREE.Color('#6aa5ff'), WARM = new THREE.Color('#ffb066'), tmp = new THREE.Color();
const tint = (c: Ctx, o: number, k: readonly [number, number, number]) => c.p.tint(o, k[0], k[1], k[2]);
const never = (code: string, what: string, v: never): never => { throw new Error(`${code}: ${what} «${String(v)}»`); };

function named(c: Ctx, s: Style, cell: Cell, x: number, y: number, z: number, vx: number, vy: number, vz: number, scale = 1): void {
  const a = particleAtlas(), o = c.p.emit(s, x, y, z, vx, vy, vz, scale);
  c.p.data[o + F.CELL] = a.index[cell]; c.p.data[o + F.ASPECT] = a.aspect[a.index[cell]];
}

export function explosion(c: Ctx, kind: ProjectileKind, pt: V3, nn: V3): void {
  if (kind === 'mug') return mugBlast(c, pt, nn);
  const p = c.p, [nx, ny, nz] = nn;
  // Центр чуть отрываем от стены: иначе половина взрыва утонет в ней.
  const x = pt[0] + nx * 0.25, y = pt[1] + ny * 0.25, z = pt[2] + nz * 0.25;
  const floor = ground(c, x, y, z);
  const fly = (s: Style, count: number, along: number, side: number, up = 0, scale = 1) => { for (let i = many(c, count); i > 0; i--) { hemi(nx, ny, nz, rnd(0.2, 1) * along, rnd(0.35, 1) * side); p.emit(s, x + D.x * 0.03, y + D.y * 0.03, z + D.z * 0.03, D.x, D.y + rnd(0.3, 1) * up, D.z, scale); } };
  switch (kind) {
    case 'rocket': {
      // Картинка не должна уходить под пол: на низком взрыве приподнимаем её целиком.
      c.blasts.add(x + nx * 0.5, Math.max(y + ny * 0.5, floor + BLAST * 0.42), z + nz * 0.5, BLAST * 1.05);
      tint(c, p.emit(S.glowSlow, x, y, z, 0, 0, 0, 5, 0.75), C.pink); tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 4.5), C.hot);
      tint(c, p.flat(S.shockFlat, x, y, z, nx, ny, nz, BLAST * 1.7), C.cyan); tint(c, p.delay(p.flat(S.shockFlat, x, y, z, nx, ny, nz, BLAST * 1.2), 0.07), C.pink);
      if (ny < 0.5 && y - floor < 2.5) tint(c, p.flat(S.shockFlat, x, floor + 0.02, z, 0, 1, 0, BLAST * 1.5), C.violet);
      tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, BLAST * 1.3, 0.6), C.white);
      fly(S.fire, 20, 3, 7, 1, 1.7); fly(S.noise, 7, 3, 6, 1, 2.2);
      fly(S.pixel, 46, 4, 8, 5, 1.2); fly(S.pixelGlow, 22, 4, 9, 2, 1.4); fly(S.spark, 14, 6, 9, 3, 1.8);
      fly(S.finger, 7, 3, 4.5, 6.5); fly(S.hand, 2.4, 2, 2.6, 5);
      for (let i = many(c, 13); i > 0; i--) { hemi(nx, ny, nz, 0.8, 1.2); p.delay(p.emit(S.smoke, x + D.x, y + D.y, z + D.z, D.x * 1.6, D.y + rnd(0.6, 1.6), D.z * 1.6, 1.7, 0.85), rnd(0.12, 0.45)); }
      // Снаряд останавливается чуть раньше стены: ожог кладём на саму поверхность, иначе он сожмётся до пятнышка.
      const near = c.world.ray(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, -nx, -ny, -nz, 0.4), gap = near ? near.t - 0.02 : 0;
      // Взрыв сразу выламывает большой скол, ожог ложится поверх.
      crush(c, pt[0] - nx * gap, pt[1] - ny * gap, pt[2] - nz * gap, nx, ny, nz, 170, 5, 0.85);
      c.decals.add('pixelBurn', pt[0] - nx * gap, pt[1] - ny * gap, pt[2] - nz * gap, nx, ny, nz, BLAST * 0.62, 26, WHITE);
      c.lights.flash(x + nx, y + ny + 0.4, z + nz, PINK, 90, 0.55, 16);
      break;
    }
    case 'captcha': {
      const r2 = CAPTCHA_RADIUS * 2;
      tint(c, p.emit(S.glowSlow, x, y, z, 0, 0, 0, 5.5, 0.45), C.blue); tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 6), C.blue);
      for (let i = 0; i < 3; i++) tint(c, p.delay(p.flat(S.shockFlat, x, Math.max(floor + 0.05, y - 0.2), z, 0, 1, 0, r2 * (1 - i * 0.22)), i * 0.08), i % 2 ? C.white : C.blue);
      tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, 5, 0.7), C.blue);
      // Квадраты разлетаются ровной сеткой, как положено капче
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = 0; k < 3; k++) p.emit(S.tile, x, y, z, i * 5 + R(0.6), (k - 0.3) * 3.4 + R(0.5), j * 5 + R(0.6), 1.6);
      fly(S.check, 11, 3, 6, 2.6, 1.15); fly(S.sparkCyan, 14, 4, 8, 2, 1.5); fly(S.pixelGlow, 14, 3, 7, 2);
      named(c, S.shout, 'wRobot', x, y + 0.6, z, 0, 1, 0, 1.7);
      c.lights.flash(x, y + 0.5, z, BLUE, 80, 0.5, 15);
      break;
    }
    default: mobBlast(c, kind, x, y, z); if (kind === 'bomb' || kind === 'chunk') crush(c, pt[0], pt[1], pt[2], nx, ny, nz, 140, 4, 0.5);
  }
}

/** Взрыв у стены: сколько урона ей достаётся и какой не меньше радиус скола. */
export function crush(c: Ctx, x: number, y: number, z: number, nx: number, ny: number, nz: number, dmg: number, power: number, least: number): void {
  const wall = c.world.ray(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06, -nx, -ny, -nz, 0.3);
  if (wall && Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)) > 0.9) chipOff(c, matterAt(c.world, wall.box, x, y, z, nx, ny, nz), x, y, z, nx, ny, nz, dmg, power, least);
}

export function trail(c: Ctx, kind: ProjectileKind, v: THREE.Vector3, dt: number): void {
  const p = c.p;
  p.floor = -1e6;
  switch (kind) {
    case 'rocket':
      tint(c, p.emit(S.glow, v.x, v.y, v.z, 0, 0, 0, 0.75, 0.45), C.pink);
      for (let i = many(c, dt * 85); i > 0; i--) p.emit(S.pixelGlow, v.x + R(0.09), v.y + R(0.09), v.z + R(0.09), R(0.7), R(0.7), R(0.7), 1.2);
      for (let i = many(c, dt * 42); i > 0; i--) p.emit(S.noise, v.x + R(0.05), v.y + R(0.05), v.z + R(0.05), R(0.3), R(0.3), R(0.3), 0.85);
      for (let i = many(c, dt * 36); i > 0; i--) p.emit(S.rainbowPuff, v.x, v.y, v.z, R(0.4), R(0.4), R(0.4), 0.85, 0.75);
      break;
    case 'mug':
      for (let i = many(c, dt * 38); i > 0; i--) p.emit(S.coffeeDrop, v.x + R(0.04), v.y + 0.04, v.z + R(0.04), R(0.8), rnd(0.2, 1.4), R(0.8), 0.8);
      if (Math.random() < dt * 14 * c.amount) p.emit(S.steam, v.x, v.y, v.z, R(0.2), 0.4, R(0.2), 0.8);
      break;
    case 'captcha':
      for (let i = many(c, dt * 34); i > 0; i--) p.emit(S.tile, v.x + R(0.05), v.y + R(0.05), v.z + R(0.05), R(0.5), R(0.5), R(0.5), 0.5);
      if (Math.random() < dt * 9) tint(c, p.emit(S.ring, v.x, v.y, v.z, 0, 0, 0, 0.8), C.blue);
      break;
    default: mobTrail(c, kind, v, dt);
  }
}

export function glass(c: Ctx, pt: V3, dv: V3, size: [number, number, number]): void {
  const p = c.p, b = c.world.b;
  let x0 = pt[0] - size[0] / 2, y0 = pt[1] - size[1] / 2, z0 = pt[2] - size[2] / 2, x1 = pt[0] + size[0] / 2, y1 = pt[1] + size[1] / 2, z1 = pt[2] + size[2] / 2;
  // Точка удара обычно не в середине стекла: берём настоящие границы того стекла, в которое попали.
  for (const i of c.world.glassBoxes) {
    const o = i * 6, e = 0.15;
    if (pt[0] < b[o] - e || pt[0] > b[o + 3] + e || pt[1] < b[o + 1] - e || pt[1] > b[o + 4] + e || pt[2] < b[o + 2] - e || pt[2] > b[o + 5] + e) continue;
    x0 = b[o]; y0 = b[o + 1]; z0 = b[o + 2]; x1 = b[o + 3]; y1 = b[o + 4]; z1 = b[o + 5];
    break;
  }
  c.decals.erase(x0 - 0.05, y0 - 0.05, z0 - 0.05, x1 + 0.05, y1 + 0.05, z1 + 0.05);
  ground(c, pt[0], pt[1], pt[2]);
  const l = Math.hypot(dv[0], dv[1], dv[2]) || 1, dx = dv[0] / l, dy = dv[1] / l, dz = dv[2] / l;
  const area = Math.max(x1 - x0, z1 - z0) * (y1 - y0);
  for (let i = many(c, Math.min(90, 26 + area * 14)); i > 0; i--) {
    const x = rnd(x0, x1), y = rnd(y0, y1), z = rnd(z0, z1), near = 1 / (0.35 + Math.hypot(x - pt[0], y - pt[1], z - pt[2])), k = rnd(0.4, 1.4) * (0.6 + near * 2);
    p.delay(p.emit(S.shard, x, y, z, dx * k + R(0.7), dy * k + R(0.7) + 0.3, dz * k + R(0.7), rnd(0.6, 1.7)), 0.04 / near * 0.5);
  }
  for (let i = many(c, 14); i > 0; i--) p.emit(S.twinkle, rnd(x0, x1), rnd(y0, y1), rnd(z0, z1), dx + R(), rnd(-1, 0.6), dz + R(), 1.4);
  for (let i = many(c, 5); i > 0; i--) p.emit(S.dust, rnd(x0, x1), rnd(y0, y1), rnd(z0, z1), dx * 0.6, 0, dz * 0.6, 1.6, 0.5);
  tint(c, p.emit(S.flare, pt[0], pt[1], pt[2], 0, 0, 0, 1.2), C.white);
}

const mid = new THREE.Vector3();
/** Точка top — макушка героя; туловище ищем под ней. */
export function aura(c: Ctx, kind: AuraKind, top: THREE.Vector3, dt: number, t: number): void {
  const onHead = kind === 'tilt' || kind === 'blind', v = mid.copy(top);
  v.y -= onHead ? 0.2 : 0.85;
  const p = c.p, chance = (rate: number) => Math.random() < rate * dt * Math.max(0.5, c.amount);
  p.floor = -1e6;
  switch (kind) {
    case 'tilt':
      // Пар из ушей двумя струями и пламя на макушке
      for (const s of SIDES) if (chance(26)) p.emit(S.tiltSteam, v.x + s * 0.18, v.y + 0.02, v.z, s * rnd(2, 3.4), rnd(0.4, 1), R(0.5));
      if (chance(30)) p.emit(S.tiltFlame, v.x + R(0.13), v.y + 0.2, v.z + R(0.13), R(0.2), rnd(0.5, 1.1), R(0.2));
      if (chance(2.6)) p.emit(S.anger, v.x + R(0.32), v.y + 0.34, v.z + R(0.3), 0, 0.4, 0);
      break;
    case 'wet':
      if (chance(24)) { ringAt(0.33); p.emit(S.waterDrop, v.x + D.x, v.y + R(0.6), v.z + D.z, D.x, 0.2, D.z, 1.3); }
      if (chance(3)) { ringAt(0.32); p.emit(S.twinkle, v.x + D.x, v.y + R(0.6), v.z + D.z, 0, 0, 0, 0.8); }
      break;
    case 'pee':
      if (chance(22)) { ringAt(0.33); p.emit(S.peeDrop, v.x + D.x, v.y + R(0.6), v.z + D.z, D.x, 0.2, D.z, 1.9); }
      if (chance(5)) { ringAt(0.36); p.emit(S.stink, v.x + D.x, v.y + rnd(0.1, 0.7), v.z + D.z, 0, 0.5, 0, 1.4); }
      if (chance(8)) { const a = Math.random() * 6.28, y = v.y + rnd(0.2, 0.9); p.emit(S.fly, v.x + Math.cos(a) * 0.5, y, v.z + Math.sin(a) * 0.5, -Math.sin(a) * 1.8, R(0.6), Math.cos(a) * 1.8); }
      break;
    case 'boost':
      if (chance(44)) { ringAt(0.4); p.emit(S.boostLine, v.x + D.x, v.y + rnd(-0.8, 0.5), v.z + D.z, 0, rnd(2.4, 4.6), 0, 1.3); }
      if (chance(18)) { ringAt(0.45); p.emit(S.boostSpark, v.x + D.x, v.y + R(0.8), v.z + D.z, D.x, 0.8, D.z, 1.4); }
      break;
    case 'blind': {
      // Квадратики капчи хороводом вокруг головы
      if (chance(20)) { const a = t * 5 + (Math.random() < 0.5 ? 0 : Math.PI); p.emit(S.tile, v.x + Math.cos(a) * 0.36, v.y + 0.12, v.z + Math.sin(a) * 0.36, -Math.sin(a) * 1.4, 0.1, Math.cos(a) * 1.4, 0.55); }
      if (chance(1.6)) p.emit(S.check, v.x + R(0.3), v.y + 0.3, v.z + R(0.3), R(0.3), 1, R(0.3), 0.7);
      break;
    }
    case 'shield':
      if (chance(40)) { const a = Math.random() * 6.28, y = R(0.8), r = 0.6; p.flat(S.shieldHex, v.x + Math.cos(a) * r, v.y + y, v.z + Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), rnd(0.8, 1.3)); }
      break;
    default: never('FX_AURA_UNKNOWN', 'неизвестная аура', kind);
  }
}
const SIDES = [-1, 1];
/** Точка вокруг тела, а не внутри него: иначе капли не видны под одеждой. */
function ringAt(r: number): void { const a = Math.random() * 6.28; D.set(Math.cos(a) * r, 0, Math.sin(a) * r); }

export function burst(c: Ctx, kind: BurstKind, v: THREE.Vector3, color?: string): void {
  const p = c.p, { x, z } = v, floor = ground(c, x, v.y + 0.3, z);
  // Возрождение и приземление рисуются от пола, а точку могут дать на уровне груди.
  const y = (kind === 'spawn' || kind === 'land') && floor > -1e5 ? floor - 0.02 : v.y;
  const k = color ? tmp.set(color) : null;
  const paint = (o: number, d: readonly [number, number, number], gain = 1.8) => (k ? p.tint(o, k.r * gain, k.g * gain, k.b * gain) : tint(c, o, d));
  switch (kind) {
    case 'spawn':
      paint(p.segment(S.spawnBeam, x, y - 0.1, z, x, y + 3.4, z), C.cyan); paint(p.segment(S.spawnBeam, x, y - 0.1, z, x, y + 2.6, z, 0.45), C.white, 3);
      for (let i = 0; i < 4; i++) paint(p.delay(p.flat(S.ringFlat, x, y + 0.05 + i * 0.5, z, 0, 1, 0, 2.6 - i * 0.35), i * 0.06), C.cyan);
      for (let i = many(c, 34); i > 0; i--) { const a = Math.random() * 6.28, r = rnd(0.25, 0.6); paint(p.delay(p.emit(S.risePixel, x + Math.cos(a) * r, y + rnd(0, 1.2), z + Math.sin(a) * r, -Math.sin(a) * 1.2, rnd(1.2, 3.8), Math.cos(a) * 1.2, 1.3), rnd(0, 0.25)), C.cyan); }
      c.lights.flash(x, y + 1, z, k ?? BLUE, 24, 0.4, 7);
      break;
    case 'pickup':
      paint(p.emit(S.flare, x, y, z, 0, 0, 0, 1.6), C.yellow); paint(p.emit(S.ring, x, y, z, 0, 0, 0, 1.6), C.yellow); paint(p.flat(S.ringFlat, x, y, z, 0, 1, 0, 2), C.lime);
      for (let i = many(c, 14); i > 0; i--) { const a = Math.random() * 6.28; paint(p.emit(S.twinkle, x, y, z, Math.cos(a) * rnd(1, 2.6), rnd(0.8, 3), Math.sin(a) * rnd(1, 2.6), 1.2), C.yellow); }
      for (let i = many(c, 5); i > 0; i--) p.emit(S.star, x, y, z, R(1.6), rnd(1.6, 3.4), R(1.6), 0.9);
      c.lights.flash(x, y + 0.3, z, k ?? WARM, 10, 0.25, 5);
      break;
    case 'confetti':
      for (let i = many(c, 90); i > 0; i--) p.emit(S.confetti, x + R(0.3), y, z + R(0.3), R(4.6), rnd(3, 9.5), R(4.6));
      for (let i = many(c, 9); i > 0; i--) p.emit(S.star, x, y, z, R(3), rnd(2.4, 5.4), R(3), 1.1);
      tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 2.4), C.yellow);
      break;
    case 'soaked':
      p.emit(S.peeCrown, x, y, z, 0, 0, 0, 5); p.emit(S.peeCrown, x, y, z, 0, 0.5, 0, 3.2);
      for (let i = many(c, 34); i > 0; i--) { const a = Math.random() * 6.28, s = rnd(1, 3.6); p.emit(i % 3 ? S.peeDrop : S.peeStreak, x + Math.cos(a) * 0.2, y + R(0.4), z + Math.sin(a) * 0.2, Math.cos(a) * s, rnd(0.8, 3.8), Math.sin(a) * s, 1.9); }
      for (let i = many(c, 5); i > 0; i--) p.emit(S.stink, x + R(0.3), y + R(0.4), z + R(0.3), R(0.3), 0.6, R(0.3), 1.2);
      named(c, S.shout, 'wPsss', x, y + 0.7, z, R(0.3), 1.2, R(0.3), 1.2);
      if (floor > -1e5) c.decals.pour(2, x, floor - 0.02, z, 0, 1, 0, 0.9, tmp.set('#ffcf0a'), 0.82, 1.2);
      break;
    case 'keys':
      for (let i = many(c, 15); i > 0; i--) p.emit(S.key, x, y, z, R(2.8), rnd(1.6, 4.4), R(2.8), 1.1);
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.6), C.cyan);
      break;
    case 'land':
      paint(p.flat(S.ringFlat, x, y + 0.04, z, 0, 1, 0, 1.5, 0.35), C.white, 0.6);
      for (let i = many(c, 11); i > 0; i--) { const a = Math.random() * 6.28, s = rnd(1.4, 2.8); p.emit(S.dust, x + Math.cos(a) * 0.22, y + 0.06, z + Math.sin(a) * 0.22, Math.cos(a) * s, rnd(0.1, 0.6), Math.sin(a) * s, 0.9); }
      break;
    default: never('FX_BURST_UNKNOWN', 'неизвестный всплеск', kind);
  }
}
