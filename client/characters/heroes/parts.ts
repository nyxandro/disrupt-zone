/** Мелочи, которые нужны нескольким героям: часы, пуговицы, пряди, молнии, деформация заготовок. */
import * as THREE from 'three';
import type { Body, Look, Side } from '../model/body';
import { chrome, suf } from '../model/body';
import { gBox } from '../../gfx/kit';
import type { Region } from '../model/atlas';
import { patchOn, tape } from '../model/cloth';
import type { Field } from '../model/field';
import { cast } from '../model/field';
import type { AddOptions, Weigh } from '../model/sculpt';
import type { P3 } from '../model/shapes';
import { ball, cyl, patch, ringGeo, tube } from '../model/shapes';

/** Копия заготовки, продавленная функцией по точкам. */
export function warp(g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void): THREE.BufferGeometry {
  const c = g.clone(), p = c.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  c.computeVertexNormals();
  return c;
}

/** Пуговица, заклёпка, шайба лицом к -Z. */
export function disc(b: Body, bone: string, at: P3, r: number, h: number, look: Look, seg = 12): void {
  b.s.add(cyl(1, 1, 1, seg), look, { bone, at, rot: [Math.PI / 2, 0, 0], scale: [r, h, r] });
}
/** Пуговица с бортиком и четырьмя дырками, лицом к -Z. */
export function button(b: Body, o: AddOptions, r: number, look: Look, thread: Look): void {
  const [x, y, z] = o.at ?? [0, 0, 0], put = (dx: number, dy: number, dz: number): AddOptions => ({ ...o, at: [x + dx, y + dy, z + dz] });
  b.s.add(cyl(1, 0.9, 1, 11), look, { ...put(0, 0, 0), rot: [-Math.PI / 2, 0, 0], scale: [r, 0.005, r] });
  b.s.add(ringGeo(0.82, 0.16, 11, 3), look, { ...put(0, 0, -0.0028), scale: [r, r, r * 0.7] });
  for (const a of [Math.PI / 4, -Math.PI / 4]) b.s.add(cyl(1, 1, 1, 4), thread, { ...put(0, 0, -0.0036), rot: [0, 0, a], scale: [r * 0.09, r * 0.62, r * 0.09] });
}

/** Прядь: сплюснутый жгут, к кончику сходит на нет. w — толщина, flat — сплющенность. */
export function lock(pts: readonly P3[], w: number, o: { steps?: number; flat?: number; seg?: number; tip?: number; root?: number } = {}): THREE.BufferGeometry {
  const root = o.root ?? 0.55, tip = o.tip ?? 0.08;
  return tube(pts, (t) => w * (root + (1 - root) * Math.sin(Math.min(1, t * 2.4) * Math.PI / 2)) * (tip + (1 - tip) * (1 - t ** 2.2)), { seg: o.seg ?? 5, steps: o.steps ?? pts.length * 2, flat: o.flat ?? 0.55, caps: 'end' });
}

/** Застёжка-молния: зубчатая дорожка с собачкой. */
export function zipper(b: Body, field: Field, path: readonly P3[], o: Omit<AddOptions, 'bone'> & { bone: string }, teeth: Look = chrome, tapeLook: Look = { color: '#1d1c26', rough: 0.85, kind: 'team' }): void {
  b.s.add(tape(field, path, 0.017, 0.002, { steps: 10, across: 2 }), { ...tapeLook, kind: 'jersey' }, { ...o, placed: true });
  b.s.add(tape(field, path, 0.0062, 0.0042, { steps: 36, across: 2, shape: () => 1 }), teeth, { ...o, placed: true });
}

/** Браслет, ремешок, фенечка: полоса вокруг руки по её настоящей поверхности. at — вниз от плеча. */
export function bracelet(b: Body, side: Side, field: Field, at: number, w: number, t: number, look: Look): void {
  b.s.add(tape(field, b.loop(side, at, 0.05), w, t, { steps: 16, closed: true, across: 2, shape: (s) => 1 - 0.35 * s * s }), look, { bone: `elbow${suf(side)}`, placed: true, weigh: b.weighTop, turn: true });
}
/** Часы: ремешок, корпус, безель, стрелки, головка. */
export function watch(b: Body, side: Side, field: Field, at: number, strap: Look, body: Look, face: Look): void {
  const bone = `elbow${suf(side)}`, h = -at + (b.f.shoulderY - b.f.elbowY), lay = { bone, rot: [0, 0, Math.PI / 2] as P3 }, m = b.s.toBind(`shoulder${suf(side)}`), w = b.s.world(`shoulder${suf(side)}`), v = new THREE.Vector3();
  let r = 0.03; while (r < 0.09 && field(...(v.set(w.x + side * r, w.y - at, 0).applyMatrix4(m).toArray() as unknown as [number, number, number])) < 0) r += 0.001;
  const put = (x: number, y = 0, z = 0): P3 => [side * (r + x), h + y, z];
  bracelet(b, side, field, at, 0.022, 0.0065, strap);
  b.s.add(cyl(1, 1.06, 1, 18), body, { ...lay, at: put(0.004), scale: [0.024, 0.013, 0.024] });
  b.s.add(ringGeo(0.0215, 0.0034, 18, 5), body, { bone, at: put(0.011), rot: [0, Math.PI / 2, 0] });
  b.s.add(cyl(1, 1, 1, 16), face, { ...lay, at: put(0.01), scale: [0.02, 0.003, 0.02] });
  for (const [a, l] of [[0.5, 0.014], [-1.1, 0.01]] as const) b.s.add(cyl(1, 1, 1, 4), body, { bone, at: put(0.012, Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5), rot: [a, 0, 0], scale: [0.0012, l, 0.0012] });
  b.s.add(cyl(1, 1, 1, 8), body, { bone, at: put(0.004, 0, -0.027), rot: [Math.PI / 2, 0, 0], scale: [0.004, 0.006, 0.004] });
}

/** Плоский лист для картинки, лицом к -Z. */
export const flat = (w: number, h: number) => patch(() => 0, 0, 0, w, h, 0, 1, 1);

const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), hit = new THREE.Vector3();
/** Где ткань под точкой (x, y): спереди или сзади. */
export function skinZ(f: Field, x: number, y: number, back = false): number {
  const k = back ? 1 : -1, q = cast(f, p0.set(x, y, 0.45 * k), p1.set(x, y, 0), hit);
  if (!q) throw new Error(`HERO_SURFACE_MISS: под точкой (${x.toFixed(2)}, ${y.toFixed(2)}) нет одежды`);
  return q.z;
}
/** Строчка по краю накладки. */
export const edging = (u: number, v: number, w: number, h: number): number => Math.min(Math.min(u, 1 - u) * w, Math.min(v, 1 - v) * h);
/** Нашитый карман или заплатка. at — середина, dir — куда прижимать. */
export function pocket(b: Body, f: Field, at: P3, dir: P3, w: number, h: number, look: Look, o: { bone?: string; weigh?: Weigh; lift?: number; corner?: number; region?: Region; roll?: number; nx?: number; ny?: number; dome?: number; keep?: boolean; shape?: (x: number, y: number) => readonly [number, number] } = {}): void {
  const l = Math.hypot(...dir), far: P3 = [at[0] - (dir[0] / l) * 0.02, at[1] - (dir[1] / l) * 0.02, at[2] - (dir[2] / l) * 0.02];
  b.s.add(patchOn(f, far, dir, w, h, o.lift ?? 0.004, { corner: o.corner ?? 8, nx: o.nx ?? 5, ny: o.ny ?? 4, shape: o.shape, roll: o.roll, dome: o.dome }), look, { bone: o.bone ?? 'chest', placed: true, weigh: o.weigh ?? b.weighTop, seam: o.region ? undefined : edging, region: o.region, keep: o.keep });
}
/** Задний карман: сидит на ягодице, верх под подолом, низ уголком. */
export function rearPocket(b: Body, side: Side, look: Look): void {
  pocket(b, b.pants, [side * 0.137, 0.762, 0.26], [-side * 0.24, 0, -1], 0.086, 0.092, look, { bone: 'hips', weigh: b.weighPants, corner: 10, lift: 0.0055, nx: 4, shape: (x, y) => [x * (0.95 + y * 0.05), y < -0.5 ? y + 0.24 * Math.abs(x) - 0.1 : y] });
}
/** Картонка, бейдж, бирка: тонкая плита с картинкой. z — в сторону зрителя спереди (-1) или сзади (1). */
export function plaque(b: Body, bone: string, at: P3, w: number, h: number, region: Region, look: Look, o: { face?: -1 | 1; rot?: P3; t?: number; print?: Look } = {}): void {
  const face = o.face ?? -1, rot = o.rot ?? [0, 0, 0], t = o.t ?? 0.003, out = new THREE.Vector3(0, 0, face * (t / 2 + 0.0004)).applyEuler(new THREE.Euler(...rot));
  b.s.add(gBox(w, h, t, 0), look, { bone, at, rot });
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)); if (face > 0) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
  const e = new THREE.Euler().setFromQuaternion(q); b.s.add(flat(w * 0.985, h * 0.985), o.print ?? { color: '#ffffff', rough: 0.55, kind: 'paper' }, { bone, at: [at[0] + out.x, at[1] + out.y, at[2] + out.z], rot: [e.x, e.y, e.z], region });
}
/** Кудряшка-пружинка вдоль dir. */
export function curl(at: P3, dir: P3, len: number, r: number, w: number, turns = 1.6, phase = 0, steps = 8, seg = 5): THREE.BufferGeometry {
  const d = new THREE.Vector3(...dir).normalize(), a = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), c = new THREE.Vector3().crossVectors(d, a), n = Math.max(6, Math.round(turns * 5));
  const pts = Array.from({ length: n + 1 }, (_, i): P3 => { const t = i / n, q = phase + t * turns * Math.PI * 2, k = r * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) * (1 - 0.35 * t); return [at[0] + d.x * len * t + (a.x * Math.cos(q) + c.x * Math.sin(q)) * k, at[1] + d.y * len * t + (a.y * Math.cos(q) + c.y * Math.sin(q)) * k, at[2] + d.z * len * t + (a.z * Math.cos(q) + c.z * Math.sin(q)) * k]; });
  return tube(pts, (t) => w * (1 - 0.55 * t ** 2), { seg, steps, caps: 'end' });
}
/** Выпуклый кружок значка с картинкой, лицом к -Z. */
export function domed(r: number, h: number): THREE.BufferGeometry {
  const rings = 3, seg = 18, pos: number[] = [0, 0, -h], tx: number[] = [0.5, 0.5], ix: number[] = [];
  for (let j = 1; j <= rings; j++) for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, k = j / rings; pos.push(Math.cos(a) * r * k, Math.sin(a) * r * k, -h * Math.sqrt(1 - k * k)); tx.push(0.5 - Math.cos(a) * k * 0.46, 0.5 + Math.sin(a) * k * 0.46); }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; if (j === 0) ix.push(0, 1 + n, 1 + i); else { const a = 1 + (j - 1) * seg, d = 1 + j * seg; ix.push(a + i, d + n, d + i, a + i, a + n, d + n); } }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); out.setIndex(ix); out.computeVertexNormals(); return out;
}

const rolls = new Map<number, THREE.BufferGeometry>();
/** Кудряшка-улитка: шарик, закрученный спиралью; пряди шейдера идут вдоль завитка. dir — в какую сторону крутить. */
export function roll(dir: 1 | -1): THREE.BufferGeometry {
  const was = rolls.get(dir); if (was) return was;
  const g = new THREE.SphereGeometry(1, 9, 6).clone(), p = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv'), fab = new Float32Array(p.count * 4), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const th = Math.acos(THREE.MathUtils.clamp(v.y, -1, 1)), turn = uv.getX(i) * dir, wave = 0.5 + 0.5 * Math.cos((th * 1.05 - turn) * Math.PI * 2);
    v.multiplyScalar(1 - 0.16 * wave * Math.sin(th)); p.setXYZ(i, v.x, v.y, v.z);
    // Метры условные: завиток около семи сантиметров.
    fab.set([(th * 0.036 - turn * 0.036), th * 0.02 + turn * 0.12, 1, 0], i * 4);
  }
  g.computeVertexNormals(); g.setAttribute('fab', new THREE.BufferAttribute(fab, 4)); rolls.set(dir, g); return g;
}
/** Повернуть полюс завитка наружу от головы. */
export function aim(x: number, y: number, z: number, i: number): P3 {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x + 0.25 * Math.sin(i * 2.1) * 0.2, y, z + 0.25 * Math.cos(i * 1.7) * 0.2).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.9)), e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
}
