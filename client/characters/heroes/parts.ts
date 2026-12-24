/** Мелочи, которые нужны нескольким героям: уши, носы, шея, карандаши, деформация заготовок. */
import * as THREE from 'three';
import type { Region } from '../model/atlas';
import type { Body, Side } from '../model/body';
import { SIDES, vinyl } from '../model/body';
import { jawSkin } from '../model/face';
import type { Look } from '../model/sculpt';
import type { HeadShape, LoftOptions, P3 } from '../model/shapes';
import { ball, cyl, loft, ringGeo } from '../model/shapes';

/** Копия заготовки, продавленная функцией по точкам. */
export function warp(g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void): THREE.BufferGeometry {
  const c = g.clone(), p = c.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  c.computeVertexNormals();
  return c;
}

/** Голова человека: кожа с румянцем и, если нужно, щетиной; низ лица ходит за челюстью. */
export function skull(b: Body, shape: HeadShape, o: { skin: string; blush?: string; stubble?: { color: string; top: number; k: number }; mouthY: number; loft?: LoftOptions; region?: Region }): void {
  const base = new THREE.Color(o.skin), blush = new THREE.Color(o.blush ?? '#ff7d6b'), beard = new THREE.Color(o.stubble?.color ?? o.skin), head = b.s.world('head');
  const paint = (p: THREE.Vector3, out: THREE.Color) => {
    const x = Math.abs(p.x), y = p.y - head.y, front = THREE.MathUtils.smoothstep(-p.z, 0.02, 0.12);
    out.copy(base);
    out.lerp(blush, 0.42 * front * Math.exp(-(((x - 0.115) / 0.04) ** 2) - ((y - 0.085) / 0.035) ** 2));
    if (o.stubble) out.lerp(beard, o.stubble.k * THREE.MathUtils.smoothstep(-y, -o.stubble.top - 0.03, -o.stubble.top + 0.02) * THREE.MathUtils.smoothstep(-p.z, -0.06, 0.04));
  };
  b.s.add(loft(shape.rings, { seg: 24, sub: 2, top: 0.006, bottom: 0.012, ...o.loft }), { color: paint, rough: 0.46 }, { bone: 'head', skin: jawSkin(head.y, o.mouthY), region: o.region });
}

export function neck(b: Body, look: Look, r = 0.07): void {
  b.s.add(loft([{ y: -0.07, rx: r * 1.25, zf: r * 1.15 }, { y: -0.01, rx: r, zf: r }, { y: 0.1, rx: r, zf: r }], { seg: 12, sub: 1, top: false, bottom: false }), look, { bone: 'neck' });
}

export function ears(b: Body, x: number, y: number, z: number, look: Look, k = 1, inner = '#d98a72'): void {
  for (const s of SIDES) {
    b.s.add(ball(8), look, { bone: 'head', at: [s * x, y, z], scale: [0.02 * k, 0.046 * k, 0.034 * k], rot: [0, s * 0.35, s * 0.08] });
    b.s.add(ball(6), vinyl(inner), { bone: 'head', at: [s * (x + 0.011 * k), y, z - 0.006 * k], scale: [0.013 * k, 0.028 * k, 0.02 * k], rot: [0, s * 0.35, s * 0.08] });
  }
}

/** Нос с крыльями: торчит от кожи на shape.front. */
export function nose(b: Body, shape: HeadShape, y: number, o: { w: number; h: number; d: number; look: Look; wings?: boolean; droop?: number }): void {
  const z = shape.front(0, y);
  b.s.add(ball(11), o.look, { bone: 'head', at: [0, y, z - o.d * 0.45], scale: [o.w, o.h, o.d], rot: [o.droop ?? 0.25, 0, 0] });
  if (o.wings) for (const s of SIDES) b.s.add(ball(8), o.look, { bone: 'head', at: [s * o.w * 0.72, y - o.h * 0.42, z - o.d * 0.16], scale: [o.w * 0.55, o.h * 0.45, o.d * 0.6] });
}

/** Пуговица, заклёпка, шайба лицом к -Z. */
export function disc(b: Body, bone: string, at: P3, r: number, h: number, look: Look, seg = 12): void {
  b.s.add(cyl(1, 1, 1, seg), look, { bone, at, rot: [Math.PI / 2, 0, 0], scale: [r, h, r] });
}

/** Часы на запястье. */
export function watch(b: Body, side: Side, look: Look, face: Look): void {
  const bone = `hand${side < 0 ? 'L' : 'R'}`;
  b.s.add(ringGeo(0.06, 0.011, 14, 5), look, { bone, at: [0, 0.035, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.6] });
  b.s.add(cyl(1, 1, 1, 12), look, { bone, at: [side * 0.063, 0.035, 0], rot: [0, 0, Math.PI / 2], scale: [0.03, 0.018, 0.03] });
  b.s.add(cyl(1, 1, 1, 12), face, { bone, at: [side * 0.073, 0.035, 0], rot: [0, 0, Math.PI / 2], scale: [0.023, 0.004, 0.023] });
}
