/** Вспышки у дула, трассеры и попадания: у каждого оружия свой характер. */
import * as THREE from 'three';
import { CAUSE, W, WEAPONS } from '../../shared/weapons';
import type { V3 } from '../../shared/protocol';
import { particleAtlas, type Cell } from './atlas';
import { D, R, WHITE, ground, hemi, many, rnd, type Ctx } from './ctx';
import { colorOf, crumble, markOf, matterAt, type Matter } from './chips';
import type { DecalCell } from './decals';
import { banHit, banKill, shoeImpact, shoeMuzzle, shoeTracer } from './horseshoe';
import { F, type Style } from './particles';
import { C, RAINBOW, S } from './styles';

const CYAN = new THREE.Color('#5fe9ff'), PINK = new THREE.Color('#ff7ac8'), GOLD = new THREE.Color('#ffd98a'), VIOLET = new THREE.Color('#b18cff');
const unknown = (what: string, w: number): never => { throw new Error(`FX_WEAPON_UNKNOWN: ${what} — неизвестный номер оружия или причины ${w}`); };
const right = new THREE.Vector3(), q = new THREE.Vector3();

/** Выкрик конкретным рисунком из атласа. */
function shout(c: Ctx, cell: Cell, x: number, y: number, z: number, scale = 1, s: Style = S.shout): void {
  const a = particleAtlas(), o = c.p.emit(s, x, y, z, R(0.5), rnd(0.9, 1.6), R(0.5), scale);
  c.p.data[o + F.CELL] = a.index[cell]; c.p.data[o + F.ASPECT] = a.aspect[a.index[cell]];
}
const tint = (c: Ctx, o: number, k: readonly [number, number, number]) => c.p.tint(o, k[0], k[1], k[2]);

export function muzzle(c: Ctx, weapon: number, f: THREE.Vector3, d: THREE.Vector3, own: boolean): void {
  const p = c.p, k = own ? 0.5 : 1;
  right.set(-d.z, 0, d.x);
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0); else right.normalize();
  const x = f.x + d.x * 0.06, y = f.y + d.y * 0.06, z = f.z + d.z * 0.06;
  switch (weapon) {
    case W.TOKEN: {
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.34 * k), C.cyan); tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.18 * k), C.hot);
      tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 0.9 * k, 0.5), C.cyan);
      // Вместо гильз — сдача монетками
      ground(c, f.x, f.y, f.z);
      if (Math.random() < 0.75 * c.amount + 0.2) p.emit(S.coin, f.x - d.x * 0.22, f.y - d.y * 0.22 + 0.03, f.z - d.z * 0.22, right.x * rnd(1.4, 2.4) + R(0.4), rnd(1.8, 3), right.z * rnd(1.4, 2.4) + R(0.4), own ? 0.55 : 1);
      if (Math.random() < 0.35) p.emit(S.bytes, x, y, z, d.x * 3 + R(), d.y * 3 + R(), d.z * 3 + R(), 0.6 * k);
      c.lights.flash(x, y, z, CYAN, own ? 5 : 8, 0.09, 7);
      break;
    }
    case W.HALLU: {
      for (let i = 0; i < 3; i++) tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, (0.75 - i * 0.2) * k), RAINBOW[i * 2 % 5]);
      for (let i = many(c, 6); i > 0; i--) p.emit(S.rainbowPuff, x, y, z, d.x * rnd(1, 5) + R(1.1), d.y * rnd(1, 5) + R(1.1), d.z * rnd(1, 5) + R(1.1), 0.9 * k);
      for (let i = many(c, own ? 9 : 12); i > 0; i--) p.emit(S.bubble, x + d.x * 0.2, y + d.y * 0.2, z + d.z * 0.2, d.x * rnd(2, 11) + R(1.8), d.y * rnd(2, 11) + R(1.6), d.z * rnd(2, 11) + R(1.8), own ? 0.7 : 1);
      if (Math.random() < 0.6) p.emit(S.bred, x + d.x * 0.9 + R(0.2), y + 0.22, z + d.z * 0.9 + R(0.2), d.x * 3 + R(0.6), 1.2, d.z * 3 + R(0.6), own ? 0.75 : 1.2);
      c.lights.flash(x, y, z, PINK, own ? 10 : 16, 0.16, 8);
      break;
    }
    case W.RAIL: {
      tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, own ? 0.42 : 1.3), C.cyan); tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, own ? 0.22 : 0.7), C.hot);
      tint(c, p.emit(S.glowSlow, x, y, z, 0, 0, 0, own ? 0.25 : 0.8, 0.6), C.violet);
      for (let i = 0; i < 3; i++) tint(c, p.delay(p.flat(S.ringFlat, x + d.x * i * 0.22, y + d.y * i * 0.22, z + d.z * i * 0.22, d.x, d.y, d.z, (1.2 - i * 0.3) * k), i * 0.03), C.cyan);
      for (let i = many(c, 9); i > 0; i--) p.delay(p.emit(S.steam, x - d.x * rnd(0, 0.5), y - d.y * rnd(0, 0.5), z - d.z * rnd(0, 0.5), R(0.5), rnd(0.2, 0.9), R(0.5), own ? 0.32 : 1, own ? 0.7 : 1), rnd(0, 0.35));
      for (let i = many(c, 10); i > 0; i--) p.emit(S.sparkCyan, x, y, z, d.x * rnd(2, 9) + R(3), d.y * rnd(2, 9) + R(3), d.z * rnd(2, 9) + R(3), k);
      c.lights.flash(x, y, z, CYAN, own ? 22 : 34, 0.28, 13);
      break;
    }
    case W.DIFFUSER: {
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.8 * k), C.pink); tint(c, p.emit(S.glow, x, y, z, 0, 0, 0, 1.4 * k, 0.6), C.violet);
      for (let i = 0; i < 3; i++) p.emit(S.noise, x + R(0.08), y + R(0.08), z + R(0.08), d.x * 2, d.y * 2, d.z * 2, 1.1 * k);
      for (let i = many(c, 14); i > 0; i--) p.emit(S.pixelGlow, x, y, z, d.x * rnd(2, 8) + R(2.4), d.y * rnd(2, 8) + R(2.4), d.z * rnd(2, 8) + R(2.4), k);
      // Реактивный выхлоп назад, как у базуки
      for (let i = many(c, 6); i > 0; i--) p.emit(S.smoke, f.x - d.x * 1.1, f.y - d.y * 1.1, f.z - d.z * 1.1, -d.x * rnd(1, 4) + R(0.5), -d.y * 3 + R(0.4), -d.z * rnd(1, 4) + R(0.5), 0.42, 0.8);
      c.lights.flash(x, y, z, PINK, own ? 12 : 20, 0.2, 9);
      break;
    }
    case W.COOLER:
      if (Math.random() < 0.5) p.emit(S.mist, x, y, z, d.x * 2 + R(0.6), d.y * 2 + R(0.6), d.z * 2 + R(0.6), 0.5 * k);
      p.emit(S.waterStreak, x, y, z, d.x * 5 + R(1.6), d.y * 5 + R(1.6) + 0.6, d.z * 5 + R(1.6), 0.7 * k);
      break;
    case W.KEYBOARD: break;
    case W.DARIOLET: shoeMuzzle(c, x, y, z, d, right, own); break;
    default: unknown('вспышка', weapon);
  }
}

/** Летящая полоска: сама гаснет в точке попадания. */
function streak(c: Ctx, s: Style, a: THREE.Vector3, len: number, speed: number, scale = 1): number {
  const o = c.p.emit(s, a.x + q.x * 0.3, a.y + q.y * 0.3, a.z + q.z * 0.3, q.x * speed, q.y * speed, q.z * speed, scale);
  const d = c.p.data;
  d[o + F.LIFE] = Math.max(0.02, len / speed);
  d[o + F.STRETCH] = Math.min(s.stretch, len / speed);
  d[o + F.DRAG] = 0;
  return o;
}

export function tracer(c: Ctx, weapon: number, a: THREE.Vector3, b: THREE.Vector3): void {
  const p = c.p;
  q.subVectors(b, a);
  const len = q.length();
  if (len < 0.05) return;
  q.divideScalar(len);
  switch (weapon) {
    case W.TOKEN: {
      p.segment(S.trailLine, a.x, a.y, a.z, b.x, b.y, b.z);
      streak(c, S.tracer, a, len, 130);
      if (len > 1.5) { const o = streak(c, S.coinFast, a, len, 62); p.data[o + F.BOUNCE] = 0; }
      break;
    }
    case W.HALLU: {
      streak(c, S.halluStreak, a, len, 75);
      for (let i = many(c, Math.min(3, len * 0.3)); i > 0; i--) { const t = rnd(0.1, 0.9) * len; p.delay(p.emit(S.bubble, a.x + q.x * t, a.y + q.y * t, a.z + q.z * t, q.x * 2 + R(0.7), q.y * 2 + R(0.7), q.z * 2 + R(0.7), 0.8), t / 75); }
      break;
    }
    case W.RAIL: rail(c, a, b, len); break;
    case W.DARIOLET: shoeTracer(c, a, b, q, len); break;
    case W.DIFFUSER: case W.COOLER: case W.KEYBOARD: break;
    default: unknown('трассер', weapon);
  }
}

function rail(c: Ctx, a: THREE.Vector3, b: THREE.Vector3, len: number): void {
  const p = c.p;
  p.segment(S.railGlow, a.x, a.y, a.z, b.x, b.y, b.z);
  p.segment(S.railCore, a.x, a.y, a.z, b.x, b.y, b.z);
  // Молнии ломаные: кусками, иначе на длинном луче рисунок растянется в прямую
  const part = 3.2, n = Math.min(10, Math.ceil(len / part));
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
    const t0 = (i / n) * len, t1 = ((i + 1) / n) * len;
    p.delay(p.segment(S.railBolt, a.x + q.x * t0, a.y + q.y * t0, a.z + q.z * t0, a.x + q.x * t1, a.y + q.y * t1, a.z + q.z * t1), j * 0.06);
  }
  const rings = Math.min(Math.round(34 * c.amount), Math.floor(len / 0.8)), step = len / (rings + 1);
  for (let i = 1; i <= rings; i++) { const t = i * step; p.delay(p.flat(S.railRing, a.x + q.x * t, a.y + q.y * t, a.z + q.z * t, q.x, q.y, q.z, 0.8 + 0.35 * Math.sin(i * 1.3)), t * 0.004); }
  // Воздух вдоль луча кипит
  for (let i = many(c, Math.min(26, len * 1.3)); i > 0; i--) { const t = Math.random() * len; p.delay(p.emit(S.steam, a.x + q.x * t + R(0.1), a.y + q.y * t, a.z + q.z * t + R(0.1), R(0.25), rnd(0.2, 0.7), R(0.25), 0.9), rnd(0.1, 0.4)); }
  for (let i = many(c, Math.min(14, len)); i > 0; i--) { const t = Math.random() * len; p.emit(S.twinkle, a.x + q.x * t, a.y + q.y * t, a.z + q.z * t, R(1.4), R(1.4), R(1.4), 0.8); }
}

/** Подкова летит заметно глазу: след и искры ждут, пока она долетит. Остальное оружие бьёт сразу. */
export function impact(c: Ctx, weapon: number, pt: V3, nn: V3): void { c.flights.land(pt, weapon === W.DARIOLET, () => mark(c, weapon, pt, nn)); }
export function hit(c: Ctx, weapon: number, pt: V3, dv: V3, head: boolean, killed: boolean): void { c.flights.land(pt, weapon === W.DARIOLET, () => strike(c, weapon, pt, dv, head, killed)); }

function mark(c: Ctx, weapon: number, pt: V3, nn: V3): void {
  const [x, y, z] = pt, [nx, ny, nz] = nn, p = c.p;
  const ex = x + nx * 0.03, ey = y + ny * 0.03, ez = z + nz * 0.03;
  const wall = c.world.ray(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06, -nx, -ny, -nz, 0.2), what = wall ? matterAt(c.world, wall.box, x, y, z, nx, ny, nz) : null;
  const axis = Math.abs(nx) > 0.5 ? 0 : Math.abs(ny) > 0.5 ? 1 : 2, onGlass = what?.bits === 'glass' && c.world.propOf[wall!.box] < 0;
  ground(c, ex, ey, ez);
  const fly = (s: Style, count: number, along: number, side: number, scale = 1) => { for (let i = many(c, count); i > 0; i--) { hemi(nx, ny, nz, rnd(0.3, 1) * along, rnd(0.2, 1) * side); p.emit(s, ex, ey, ez, D.x, D.y, D.z, scale); } };
  /** След оружия. В готовой выбоине его нет: рисунок завис бы над дырой. */
  const print = (cell: DecalCell, size: number, life: number, color = WHITE) => { if (!what?.solid || (!onGlass && c.craters.covers(x, y, z, axis))) return; c.decals.add(onGlass ? 'crackBig' : cell, x, y, z, nx, ny, nz, onGlass ? Math.min(0.5, size * 1.3) : size, life, onGlass ? WHITE : color, cell === 'pWood' && axis !== 1 ? R(0.12) : undefined); };
  /** Крошка своего материала и урон стене. power — сколько пуль стоит этот удар. */
  const chip = (dmg: number, power: number, least = 0) => { if (what) chipOff(c, what, x, y, z, nx, ny, nz, dmg, power, least); };
  switch (weapon) {
    case W.TOKEN:
      if (what) print(markOf(what), rnd(0.12, 0.17), 14, colorOf(what));
      tint(c, p.emit(S.glow, ex, ey, ez, 0, 0, 0, 0.4, 0.7), C.cyan);
      fly(S.spark, 1.5, 3.5, 2.5); fly(S.coin, 0.4, 2.6, 1.4); chip(WEAPONS[W.TOKEN].damage, 1);
      break;
    case W.HALLU:
      if (Math.random() < 0.4) print('rainbow', rnd(0.16, 0.32), 14); else if (what) print(markOf(what), rnd(0.1, 0.14), 14, colorOf(what));
      chip(WEAPONS[W.HALLU].damage, 0.45);
      fly(S.rainbowPuff, 1.5, 1, 0.8, 0.8); fly(S.bubble, 1, 1.6, 0.8);
      if (Math.random() < 0.16) p.emit(S.emoji, ex, ey, ez, nx * 2 + R(0.8), 1.8, nz * 2 + R(0.8));
      if (Math.random() < 0.05) p.emit(S.bred, ex + nx * 0.3, ey + 0.1, ez + nz * 0.3, nx, 0.9, nz);
      break;
    case W.RAIL:
      print('railBurn', 0.62, 20);
      tint(c, p.emit(S.flare, ex, ey, ez, 0, 0, 0, 1.6), C.cyan); tint(c, p.emit(S.glowSlow, ex, ey, ez, 0, 0, 0, 1.1), C.orange);
      for (let i = 0; i < 3; i++) tint(c, p.delay(p.flat(S.ringFlat, ex, ey, ez, nx, ny, nz, 1.8 + i * 0.8), i * 0.06), i % 2 ? C.violet : C.cyan);
      fly(S.sparkCyan, 14, 6, 5, 1.4); fly(S.spark, 6, 5, 4, 1.4); fly(S.steam, 7, 1.1, 0.6, 1.5); chip(WEAPONS[W.RAIL].damage, 3.4);
      c.lights.flash(ex + nx * 0.3, ey + ny * 0.3, ez + nz * 0.3, CYAN, 26, 0.3, 9);
      break;
    case W.DIFFUSER: fly(S.pixel, 8, 3, 2.5); break;
    case W.COOLER: splash(c, 'water', x, y, z, nx, ny, nz, 1); break;
    case CAUSE.PEE: splash(c, 'pee', x, y, z, nx, ny, nz, 1); break;
    case W.KEYBOARD:
      print('dentKeys', 0.34, 16);
      tint(c, p.emit(S.bang, ex, ey, ez, 0, 0, 0, 0.5), C.cyan);
      fly(S.key, 5, 2.8, 2); chip(WEAPONS[W.KEYBOARD].damage, 2.2);
      if (Math.random() < 0.5) shout(c, 'wKlac', ex + nx * 0.15, ey + 0.2, ez + nz * 0.15, 0.85);
      break;
    // Сперва выбоина, потом клеймо: подкова отпечаталась уже на сколотом.
    case W.DARIOLET: chip(WEAPONS[W.DARIOLET].damage, 2.6); shoeImpact(c, x, y, z, nx, ny, nz, !what?.solid ? 'none' : onGlass ? 'glass' : 'wall'); break;
    case CAUSE.MUG: case CAUSE.CAPTCHA: case CAUSE.FALL: case CAUSE.SELF: chip(0, 1.4); break;
    default: unknown('попадание в стену', weapon);
  }
}

/** Удар по поверхности: крошка, урон стене, а на каждой новой ступени выбоины — настоящие куски и грохот. least — наименьший радиус скола. */
export function chipOff(c: Ctx, what: Matter, x: number, y: number, z: number, nx: number, ny: number, nz: number, dmg: number, power: number, least = 0): void {
  const ex = x + nx * 0.03, ey = y + ny * 0.03, ez = z + nz * 0.03, axis = Math.abs(nx) > 0.5 ? 0 : Math.abs(ny) > 0.5 ? 1 : 2, k = what.crumb;
  crumble(c, what, ex, ey, ez, nx, ny, nz, power);
  if (!k || k.bare || !dmg) return;
  const { step } = c.craters.hit(x, y, z, axis, nx + ny + nz > 0 ? 1 : -1, k, dmg, least), heavy = power > 2;
  if (step > 1) { crumble(c, what, ex, ey, ez, nx, ny, nz, step * 2); c.decals.erase(x - 0.2 * step, y - 0.2 * step, z - 0.2 * step, x + 0.2 * step, y + 0.2 * step, z + 0.2 * step, 'pock'); }
  if (step > 1 || heavy) c.rubble({ bits: what.bits, extra: what.extra, colors: k.colors, p: [ex, ey, ez], n: [nx, ny, nz], power: least ? 3 : step > 1 ? (step as 2 | 3) : 1, chunks: c.amount > 0.5 });
}

/** Всплеск жидкости: брызги венчиком и капли. k — сила. */
export function splash(c: Ctx, kind: 'water' | 'pee', x: number, y: number, z: number, nx: number, ny: number, nz: number, k: number): void {
  const p = c.p, w = kind === 'water';
  const ex = x + nx * 0.03, ey = y + ny * 0.03, ez = z + nz * 0.03;
  if (Math.random() < 0.75) p.emit(w ? S.waterCrown : S.peeCrown, ex, ey, ez, nx * 0.4, ny * 0.4, nz * 0.4, k);
  const f = p.floor; p.floor = -1e6;
  for (let i = many(c, (w ? 1.7 : 1.1) * k); i > 0; i--) { hemi(nx, ny, nz, rnd(0.6, 2.4), rnd(0.6, w ? 2.6 : 1.5)); p.emit(w ? S.waterStreak : S.peeStreak, ex, ey, ez, D.x, D.y, D.z); }
  for (let i = many(c, (w ? 0.9 : 0.8) * k); i > 0; i--) { hemi(nx, ny, nz, rnd(0.8, 2.2), rnd(0.4, 1.6)); p.emit(w ? S.waterDrop : S.peeDrop, ex, ey, ez, D.x, D.y + 0.4, D.z); }
  if (Math.random() < (w ? 0.12 : 0.1) * c.amount) p.emit(w ? S.mist : S.peeSteam, ex, ey, ez, nx * 0.5 + R(0.3), 0.3, nz * 0.5 + R(0.3));
  p.floor = f;
}

function strike(c: Ctx, weapon: number, pt: V3, dv: V3, head: boolean, killed: boolean): void {
  const [x, y, z] = pt, p = c.p;
  // Брызги обязаны лететь в сторону зрителя, что бы ни передали — направление выстрела или нормаль к телу.
  const side = dv[0] * (c.cam.x - x) + dv[1] * (c.cam.y - y) + dv[2] * (c.cam.z - z) > 0 ? -1 : 1, dl = (Math.hypot(dv[0], dv[1], dv[2]) || 1) * side;
  const dx = dv[0] / dl, dy = dv[1] / dl, dz = dv[2] / dl;
  ground(c, x, y, z);
  // Летит преимущественно обратно на стрелявшего и вверх: так видно и ему, и со стороны.
  const out = (s: Style, count: number, speed: number, up = 1.6, scale = 1) => { for (let i = many(c, count); i > 0; i--) { hemi(-dx, -dy, -dz, rnd(0.1, 0.8) * speed, rnd(0.4, 1) * speed); p.emit(s, x, y, z, D.x, D.y + rnd(0.4, 1) * up, D.z, scale); } };
  switch (weapon) {
    case W.TOKEN: tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.34), C.gold); out(S.bytes, 3, 2.6); out(S.coin, 1.6, 2.4, 2.4, 0.9); out(S.spark, 3, 3.5); break;
    case W.HALLU: out(S.bubble, 3, 2.2, 1, 1.2); out(S.emoji, 0.35, 2, 2.6); out(S.rainbowPuff, 1.5, 1.4, 0.6); if (Math.random() < 0.06) out(S.bred, 1.3, 0.8, 1.2); break;
    case W.RAIL:
      tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 1.9), C.cyan); tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, 1.6, 0.8), C.violet);
      for (let i = 0; i < 4; i++) p.segment(S.railBolt, x, y, z, x + R(0.9), y + R(0.9), z + R(0.9), 0.7);
      out(S.sparkCyan, 16, 6, 2, 1.4); out(S.star, 4, 3, 3); out(S.bytes, 6, 4, 2, 1.3); out(S.steam, 6, 1, 0.8, 1.6);
      c.lights.flash(x, y, z, CYAN, 26, 0.3, 9); break;
    case W.DIFFUSER: out(S.pixel, 14, 5, 3); out(S.star, 3, 3, 3); out(S.finger, 1.5, 3, 4); break;
    case W.COOLER: c.streams.block('water', x, y, z); splash(c, 'water', x, y, z, -dx, -dy + 0.3, -dz, 1.6); break;
    case CAUSE.PEE: c.streams.block('pee', x, y, z); splash(c, 'pee', x, y, z, -dx, -dy + 0.3, -dz, 1.5); break;
    case W.KEYBOARD:
      tint(c, p.emit(S.bang, x, y, z, 0, 0, 0, 0.75), C.hot); tint(c, p.emit(S.ring, x, y, z, 0, 0, 0, 1.4), C.cyan);
      out(S.key, 7, 3.4, 3); out(S.star, 5, 3, 2.4); out(S.spark, 5, 4); shout(c, 'wKlac', x - dx * 0.25, y + 0.28, z - dz * 0.25); break;
    case W.DARIOLET: banHit(c, x, y, z, dx, dy, dz, head, killed); break;
    case CAUSE.MUG: out(S.coffeeDrop, 12, 3.6, 2); p.emit(S.coffeeSplash, x, y, z); out(S.star, 5, 3, 3); shout(c, 'wBul', x - dx * 0.25, y + 0.28, z - dz * 0.25); break;
    case CAUSE.CAPTCHA: out(S.check, 3, 2.4, 2); out(S.tile, 6, 3); break;
    case CAUSE.FALL: case CAUSE.SELF: out(S.star, 6, 3, 3); out(S.dust, 6, 2, 1); break;
    default: unknown('попадание в игрока', weapon);
  }
  if (head) {
    tint(c, p.emit(S.flare, x, y, z, 0, 0, 0, 1.1), C.red); tint(c, p.emit(S.ring, x, y, z, 0, 0, 0, 1.2), C.yellow);
    out(S.star, 4, 2.6, 3);
    if (weapon !== W.COOLER && weapon !== W.DARIOLET) shout(c, 'wHead', x + R(0.1), y + 0.72, z + R(0.1), killed ? 1.25 : 0.95);
  }
  if (killed) {
    p.emit(S.skull, x, y + 0.3, z, 0, 0.7, 0); tint(c, p.emit(S.shock, x, y, z, 0, 0, 0, 2.4), C.orange);
    out(S.star, 9, 4.4, 4, 1.2); out(S.bytes, 12, 4.5, 3, 1.4); out(S.dust, 7, 2.4, 1.2, 1.6); out(S.confetti, 14, 4, 4);
    if (weapon === W.DARIOLET) banKill(c, x, y, z); else if (!head) shout(c, 'wUvolen', x, y + 0.95, z, 1.15);
    c.lights.flash(x, y, z, weapon === W.HALLU ? VIOLET : GOLD, 18, 0.25, 7);
  }
}
