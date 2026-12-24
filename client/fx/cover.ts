/** Где большая клякса ляжет на настоящую поверхность: квадрат следа режется по граням блоков мира. */
import type * as THREE from 'three';
import { propDef, type AnyProp, type PropKind } from '../../shared/props';
import { rotateBox, type World } from '../../shared/sim/world';

export interface Rect { u0: number; v0: number; u1: number; v1: number }
/** Кусок кляксы: прямоугольник на поверхности и её место вдоль нормали. */
export interface Patch extends Rect { w: number }
export interface Reach {
  /** На сколько метров за точкой и перед ней ещё искать поверхность: на полу клякса стекает по ступеням и со стола. */
  back: number; front: number;
  /** На каком отступе от поверхности смотрим, нет ли между центром и куском стены: кофе не просачивается в соседнюю комнату. */
  lift: number;
}

interface Slab extends Rect { lo: number; hi: number; wall: boolean; face: boolean }

const EPS = 1e-3;
const MAX_PATCHES = 8;
const MIN_AREA = 0.012;

/** У мебели блок столкновений — коробка вокруг модели: верим только столешницам и высоким плоским бокам. */
const flatProp = (du: number, dv: number, floor: boolean) => (floor ? du * dv > 1.1 && Math.min(du, dv) > 0.6 : du >= 0.7 && dv >= 1);
/** Скруглённые края мебели. */
const INSET = 0.03;

/**
 * Плоское на стенах в столкновениях не участвует, но кофе обязан лечь поверх, а не спрятаться за доской.
 * Число — на сколько лицо модели (client/world/props) отстоит от её спинки.
 */
const BOARDS: Partial<Record<AnyProp, number>> = { poster: 0.015, posterWide: 0.015, whiteboard: 0.026, mirror: 0.031, tv: 0.097 };
const boards = new WeakMap<World, Float64Array>();
function boardsOf(world: World): Float64Array {
  let b = boards.get(world);
  if (!b) {
    b = Float64Array.from(world.map.props.flatMap((p) => {
      const face = BOARDS[p.kind], [w, h] = propDef(p.kind).size;
      if (face === undefined) return [];
      const [x0, z0, x1, z1] = rotateBox([-w / 2, 0, 0, w / 2, h, face], p.rot ?? 0);
      return [p.x + x0, p.y, p.z + z0, p.x + x1, p.y + h, p.z + z1];
    }));
    boards.set(world, b);
  }
  return b;
}

const slabs: Slab[] = [];

/** Оси X, Y, Z — рисунок и нормаль следа, все вдоль осей мира; (cu, cv, cw) — его центр в них. */
export function cover(world: World, X: THREE.Vector3, Y: THREE.Vector3, Z: THREE.Vector3, cu: number, cv: number, cw: number, r: Rect, reach: Reach): Patch[] {
  collect(world, X, Y, Z, r, cw - reach.back, cw + reach.front);
  const us = [r.u0, r.u1], vs = [r.v0, r.v1];
  for (const s of slabs) { us.push(clamp(s.u0, r.u0, r.u1), clamp(s.u1, r.u0, r.u1)); vs.push(clamp(s.v0, r.v0, r.v1), clamp(s.v1, r.v0, r.v1)); }
  const U = uniq(us), V = uniq(vs), nu = U.length - 1, nv = V.length - 1, sight = cw + reach.lift;
  const level = new Float64Array(nu * nv).fill(NaN);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = (U[i] + U[i + 1]) / 2, v = (V[j] + V[j + 1]) / 2;
    let top = -Infinity;
    for (const s of slabs) if (s.face && s.hi > top && s.hi <= cw + reach.front && u > s.u0 && u < s.u1 && v > s.v0 && v < s.v1) top = s.hi;
    if (top < cw - reach.back) continue;
    if (slabs.some((s) => s.wall && ((u > s.u0 && u < s.u1 && v > s.v0 && v < s.v1 && s.lo < top + 0.05 && s.hi > top + 0.05) || (s.lo < sight && s.hi > sight && crosses(s, cu, cv, u, v))))) continue;
    level[j * nu + i] = top;
  }
  return merge(level, U, V, nu, nv);
}

function collect(world: World, X: THREE.Vector3, Y: THREE.Vector3, Z: THREE.Vector3, r: Rect, w0: number, w1: number): void {
  slabs.length = 0;
  const b = world.b, props = world.map.boxes.length, floor = Z.y > 0.5, mid = (w0 + w1) / 2;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [u, v] of [[r.u0, r.v0], [r.u1, r.v1]]) {
    const x = X.x * u + Y.x * v + Z.x * mid, z = X.z * u + Y.z * v + Z.z * mid;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  for (const i of world.near(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1)) {
    if (world.clip[i]) continue;
    const s = slab(b, i * 6, X, Y, Z, w0, w1), prop = i >= props;
    if (prop) {
      if (!flatProp(s.u1 - s.u0, s.v1 - s.v0, floor)) continue;
      s.u0 += INSET; s.u1 -= INSET; s.v0 += INSET; s.v1 -= INSET;
    }
    s.wall = !prop;
    if (overlaps(s, r)) slabs.push(s);
  }
  if (Math.abs(Z.y) > 0.5) return;
  const f = boardsOf(world);
  for (let o = 0; o < f.length; o += 6) { const s = slab(f, o, X, Y, Z, w0, w1); if (s.face && overlaps(s, r)) slabs.push(s); }
}

function slab(b: Float64Array, o: number, X: THREE.Vector3, Y: THREE.Vector3, Z: THREE.Vector3, w0: number, w1: number): Slab {
  const [u0, u1] = span(b, o, X), [v0, v1] = span(b, o, Y), [lo, hi] = span(b, o, Z);
  return { u0, u1, v0, v1, lo, hi, wall: false, face: hi > w0 && hi <= w1 };
}
const overlaps = (s: Rect, r: Rect) => s.u1 > r.u0 && s.u0 < r.u1 && s.v1 > r.v0 && s.v0 < r.v1;

function span(b: Float64Array, o: number, a: THREE.Vector3): [number, number] {
  const i = Math.abs(a.x) > 0.5 ? 0 : Math.abs(a.y) > 0.5 ? 1 : 2, s = a.getComponent(i);
  return s > 0 ? [b[o + i], b[o + i + 3]] : [-b[o + i + 3], -b[o + i]];
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const uniq = (a: number[]) => a.sort((p, q) => p - q).filter((v, i) => i === 0 || v - a[i - 1] > EPS);

/** Перегораживает ли блок отрезок от центра кляксы до куска. */
function crosses(s: Rect, au: number, av: number, bu: number, bv: number): boolean {
  let t0 = 0, t1 = 1;
  for (const [a, d, lo, hi] of [[au, bu - au, s.u0, s.u1], [av, bv - av, s.v0, s.v1]]) {
    if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return false; continue; }
    const p = (lo - a) / d, q = (hi - a) / d;
    t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
  }
  return t1 - t0 > EPS;
}

/** Соседние клетки одного уровня склеиваем в прямоугольники: чаще всего выходит один. */
function merge(level: Float64Array, U: number[], V: number[], nu: number, nv: number): Patch[] {
  const out: Patch[] = [], same = (i: number, j: number, w: number) => Math.abs(level[j * nu + i] - w) < EPS;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const w = level[j * nu + i];
    if (Number.isNaN(w)) continue;
    let e = i + 1, f = j + 1;
    while (e < nu && same(e, j, w)) e++;
    grow: while (f < nv) { for (let q = i; q < e; q++) if (!same(q, f, w)) break grow; f++; }
    for (let y = j; y < f; y++) for (let x = i; x < e; x++) level[y * nu + x] = NaN;
    const p = { u0: U[i], u1: U[e], v0: V[j], v1: V[f], w };
    if (area(p) > MIN_AREA) out.push(p);
  }
  return out.sort((a, b) => area(b) - area(a)).slice(0, MAX_PATCHES);
}
const area = (p: Rect) => (p.u1 - p.u0) * (p.v1 - p.v0);
