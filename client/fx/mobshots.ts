/** Хвосты и вспышки снарядов, которыми стреляют мобы и боссы. Ими же искрят и пылят сами модели: разряд — замыкание, обломок — пыль из-под колёс. */
import * as THREE from 'three';
import type { MobShot } from '../../shared/sim/projectile';
import { particleAtlas, type Cell } from './atlas';
import { D, R, WHITE, ground, hemi, many, rnd, type Ctx } from './ctx';
import { F, type Style } from './particles';
import { C, S } from './styles';

type Rgb = readonly [number, number, number];
const MINT: Rgb = [0.25, 1.25, 0.85], PAPER: Rgb = [0.98, 0.95, 0.86], KRAFT: Rgb = [0.62, 0.38, 0.17], BRICK: Rgb = [0.5, 0.42, 0.42];
const LAMP = { cyan: new THREE.Color('#5fe9ff'), warm: new THREE.Color('#ffb066'), violet: new THREE.Color('#b18cff'), mint: new THREE.Color('#6dffd2') };
const tint = (c: Ctx, o: number, k: Rgb) => c.p.tint(o, k[0], k[1], k[2]);

function shout(c: Ctx, cell: Cell, x: number, y: number, z: number, scale: number): void {
  const a = particleAtlas(), o = c.p.emit(S.shout, x, y, z, R(0.4), rnd(0.9, 1.5), R(0.4), scale);
  c.p.data[o + F.CELL] = a.index[cell]; c.p.data[o + F.ASPECT] = a.aspect[a.index[cell]];
}
/** Разлёт во все стороны с подскоком вверх. */
function spray(c: Ctx, s: Style, n: number, speed: number, up: number, x: number, y: number, z: number, scale = 1, color?: Rgb): void {
  for (let i = many(c, n); i > 0; i--) {
    hemi(0, 1, 0, 0, rnd(0.35, 1) * speed);
    const o = c.p.emit(s, x + D.x * 0.02, y + D.y * 0.02, z + D.z * 0.02, D.x, D.y + rnd(0.3, 1) * up, D.z, scale);
    if (color) tint(c, o, color);
  }
}
/** Ветвистая молния из точки. */
function arcs(c: Ctx, n: number, len: number, x: number, y: number, z: number): void {
  for (let i = many(c, n); i > 0; i--) { hemi(0, 1, 0, 0, rnd(0.5, 1) * len); c.p.segment(S.railBolt, x, y, z, x + D.x, y + D.y, z + D.z, 0.35 + len * 0.35); }
}
/** Пол рядом: кольцо по нему и след. */
function floorMark(c: Ctx, x: number, y: number, z: number, ring: number, color: Rgb, mark: 'pixelBurn' | 'hole' | null, size: number): void {
  const f = c.p.floor;
  if (y - f > 1.4) return;
  tint(c, c.p.flat(S.shockFlat, x, f + 0.03, z, 0, 1, 0, ring), color);
  if (mark) c.decals.add(mark, x, f - 0.02, z, 0, 1, 0, size, 16, WHITE);
}

export function mobBlast(c: Ctx, kind: MobShot, x: number, y: number, z: number): void {
  const p = c.p;
  ground(c, x, y, z);
  switch (kind) {
    case 'paper':
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.7), C.red); spray(c, S.confetti, 16, 3.2, 2.6, x, y, z, 1.9, PAPER); spray(c, S.star, 3, 2.4, 2.4, x, y, z); spray(c, S.dust, 4, 1.4, 0.6, x, y, z);
      if (Math.random() < 0.3) shout(c, 'wUvolen', x, y + 0.3, z, 0.8);
      break;
    case 'token':
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.32), MINT); tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 0.8, 0.6), MINT); spray(c, S.bytes, 3, 2.4, 1.6, x, y, z, 0.9); spray(c, S.sparkCyan, 5, 3.6, 1.2, x, y, z);
      break;
    case 'bolt':
      tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 1), C.cyan); tint(c, p.emit(S.ring, x, y, z, 0, 0, 0, 1), C.violet); arcs(c, 5, 0.75, x, y, z); spray(c, S.sparkCyan, 12, 5, 2, x, y, z, 1.2); spray(c, S.steam, 2, 0.6, 0.6, x, y, z);
      c.lights.flash(x, y, z, LAMP.cyan, 18, 0.2, 7);
      break;
    case 'coin':
      tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 1.3, 0.6), C.gold); spray(c, S.coin, 6, 2.6, 3, x, y, z, 1.25); spray(c, S.twinkle, 7, 2.2, 1.4, x, y, z, 1.2); spray(c, S.spark, 6, 3.4, 1.4, x, y, z);
      break;
    case 'bomb':
      tint(c, p.emit(S.glowSlow, x, y, z, 0, 0, 0, 4.2, 0.8), C.orange); p.emit(S.boom, x, y + 0.3, z, 0, 0, 0, 2.6); tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, 4.4, 0.7), C.yellow);
      spray(c, S.fire, 16, 4.6, 2.2, x, y, z, 1.25); spray(c, S.sparkFar, 16, 8, 3.4, x, y, z); spray(c, S.chunk, 16, 5, 4, x, y, z, 2.4, KRAFT); spray(c, S.confetti, 18, 4.4, 4, x, y, z, 1.7, KRAFT);
      for (let i = many(c, 9); i > 0; i--) { hemi(0, 1, 0, 0.6, 1); p.delay(p.emit(S.smoke, x + D.x * 0.7, y + D.y * 0.5, z + D.z * 0.7, D.x * 1.3, rnd(0.6, 1.5), D.z * 1.3, 1.3, 0.8), rnd(0.08, 0.3)); }
      floorMark(c, x, y, z, 5, C.orange, 'pixelBurn', 1.5); shout(c, 'wBah', x, y + 0.9, z, 1.5);
      c.lights.flash(x, y + 0.5, z, LAMP.warm, 70, 0.45, 13);
      break;
    case 'spam':
      tint(c, p.emit(S.ring, x, y, z, 0, 0, 0, 1.6), C.pink); tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 1.8, 0.6), C.pink); spray(c, S.pixel, 22, 4, 2.6, x, y, z, 1.4); spray(c, S.noise, 4, 2, 0.6, x, y, z, 1.5); spray(c, S.emoji, 2, 2, 2.4, x, y, z, 1.1); spray(c, S.shard, 5, 3, 2, x, y, z);
      break;
    case 'orb':
      tint(c, p.emit(S.glowSlow, x, y, z, 0, 0, 0, 2.6, 0.75), C.violet); tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 2.4), C.pink); tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, 2.8, 0.8), C.violet);
      spray(c, S.rainbowPuff, 9, 3, 0.8, x, y, z, 1.5); spray(c, S.pixelGlow, 16, 5, 1.6, x, y, z, 1.5); spray(c, S.twinkle, 9, 3, 1, x, y, z, 1.6); arcs(c, 2, 0.8, x, y, z);
      floorMark(c, x, y, z, 2.6, C.violet, null, 0); c.lights.flash(x, y, z, LAMP.violet, 30, 0.35, 9);
      break;
    case 'chunk':
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 2.4), C.hot); spray(c, S.dust, 18, 4.6, 1.6, x, y, z, 2.8); spray(c, S.chunk, 18, 5, 4.4, x, y, z, 3.4, BRICK); spray(c, S.spark, 12, 6, 3, x, y, z, 1.5); spray(c, S.star, 4, 3.4, 3.6, x, y, z, 1.3);
      for (let i = many(c, 6); i > 0; i--) { hemi(0, 1, 0, 0.3, 1.4); p.delay(p.emit(S.smoke, x + D.x * 0.6, y + 0.2, z + D.z * 0.6, D.x, 0.6, D.z, 1.1, 0.55), rnd(0.02, 0.2)); }
      floorMark(c, x, y, z, 4.4, C.white, 'hole', 1.2);
      break;
    default: { const v: never = kind; throw new Error(`FX_MOB_SHOT_UNKNOWN: нет вспышки для снаряда «${String(v)}»`); }
  }
}

/** Каждый кадр за летящим. dt больше кадра — разовая щепотка: так модели мобов просят искр или пыли. */
export function mobTrail(c: Ctx, kind: MobShot, v: THREE.Vector3, dt: number): void {
  const p = c.p, { x, y, z } = v, few = (rate: number) => many(c, rate * dt), flying = dt < 0.03;
  switch (kind) {
    case 'paper':
      for (let i = few(16); i > 0; i--) tint(c, p.emit(S.confetti, x + R(0.1), y, z + R(0.1), R(0.8), rnd(0, 0.8), R(0.8), 1.6), PAPER);
      break;
    case 'token':
      tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 0.55, 0.42), MINT);
      for (let i = few(26); i > 0; i--) tint(c, p.emit(S.pixelGlow, x + R(0.03), y + R(0.03), z + R(0.03), R(0.4), R(0.4), R(0.4), 0.7), MINT);
      for (let i = few(7); i > 0; i--) p.emit(S.bytes, x, y, z, R(0.5), rnd(0.2, 0.9), R(0.5), 0.55);
      break;
    case 'bolt':
      if (flying) tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 0.95, 0.5), C.cyan); else tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, rnd(0.25, 0.5)), C.cyan);
      arcs(c, 24 * dt, flying ? 0.34 : 0.3, x, y, z);
      for (let i = few(flying ? 34 : 42); i > 0; i--) p.emit(S.sparkCyan, x, y, z, R(2), R(1.6) + (flying ? 0 : 1.2), R(2), 0.8);
      break;
    case 'coin':
      tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 0.6, 0.3), C.gold);
      for (let i = few(26); i > 0; i--) tint(c, p.emit(S.twinkle, x + R(0.1), y + R(0.1), z + R(0.1), R(0.4), rnd(-0.6, 0.3), R(0.4), 0.9), C.gold);
      break;
    case 'bomb':
      for (let i = few(22); i > 0; i--) p.emit(S.spark, x, y + 0.16, z, R(1.1), rnd(0.8, 2), R(1.1), 0.8);
      for (let i = few(12); i > 0; i--) p.emit(S.smoke, x + R(0.05), y + 0.2, z + R(0.05), R(0.2), 0.5, R(0.2), 0.22, 0.5);
      break;
    case 'spam':
      for (let i = few(34); i > 0; i--) p.emit(S.pixelGlow, x + R(0.28), y + R(0.2), z + R(0.28), R(0.3), rnd(-0.6, 0.2), R(0.3), 0.95);
      for (let i = few(5); i > 0; i--) p.emit(S.noise, x + R(0.24), y + R(0.18), z + R(0.24), 0, 0, 0, 0.7);
      break;
    case 'orb':
      tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 2.1, 0.34), C.violet);
      for (let i = few(34); i > 0; i--) p.emit(S.pixelGlow, x + R(0.26), y + R(0.26), z + R(0.26), R(0.5), R(0.5), R(0.5), 1.1);
      for (let i = few(18); i > 0; i--) { hemi(0, 1, 0, 0, 0.5); tint(c, p.emit(S.twinkle, x + D.x, y + D.y, z + D.z, -D.x, -D.y, -D.z, 0.9), Math.random() < 0.5 ? C.pink : C.cyan); }
      break;
    case 'chunk':
      for (let i = few(flying ? 24 : 32); i > 0; i--) tint(c, p.emit(S.dust, x + R(0.14), y + R(0.06), z + R(0.14), R(0.7), rnd(0.1, 0.8), R(0.7), flying ? 1.5 : 1.1, 0.75), C.dust);
      for (let i = few(flying ? 14 : 46); i > 0; i--) p.emit(S.spark, x, y, z, R(2.4), rnd(0.6, 3), R(2.4), 1.1);
      for (let i = few(9); i > 0; i--) tint(c, p.emit(S.chunk, x, y, z, R(1.6), rnd(0.5, 2), R(1.6), 1.2), BRICK);
      break;
    default: { const k: never = kind; throw new Error(`FX_MOB_SHOT_UNKNOWN: нет хвоста для снаряда «${String(k)}»`); }
  }
}
