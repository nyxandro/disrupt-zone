/** Жёсткие детали Быка по костям: голова в цилиндре, ноги в лакированных туфлях, хвост-график, сердце-калькулятор. Лицо в -Z. */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import type { Bone } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { C, X90, Z90, bulb, hoop, lit, rod, sunburst, tag, turn } from '../props/kit';

export const THIGH = 2.1, SHIN = 1.95, TAILS = 6, TAIL = 0.78;
const M = { f: 'metal' as const }, GL = { f: 'gloss' as const }, IV = '#fff0cf';

/** Голова: центр черепа — корень кости. */
function head(b: Builder) {
  b.puff(2.35, 2.2, 2.1, C.gold, 0, 0, 0, { p: 2.7, seg: 8, ...M }); b.puff(1.9, 1.35, 1.7, C.gold, 0, -0.42, -1.25, { p: 2.7, seg: 7, ...M }); b.puff(1.6, 0.85, 0.7, '#ffd98a', 0, -0.4, -1.95, { p: 2.5, seg: 5, ...M });
  for (const s of [-1, 1]) {
    b.puff(0.36, 0.3, 0.24, C.ink, s * 0.4, -0.3, -2.27, { p: 2.2, seg: 3 }); b.puff(0.66, 0.6, 0.4, IV, s * 0.66, 0.36, -0.92, { p: 2.3, seg: 5, ...GL }); hoop(b, 0.36, 0.07, C.brass, s * 0.66, 0.36, -0.98, { r: [0, s * 0.2, 0] }, 22);
    // Рог: слоновая кость, кольца раундов, остриё-стрелка.
    b.tube([[s * 0.8, 0.8, 0.1], [s * 1.9, 0.95, 0], [s * 2.75, 1.5, -0.25], [s * 2.95, 2.5, -0.5]], 0.33, IV, { seg: 20, rad: 12, ...GL }); b.add(F.form('vc-horntip', () => new THREE.ConeGeometry(0.33, 1.25, 12)), C.gold, s * 2.97, 3.05, -0.62, { r: [-0.2, 0, s * -0.05], ...M }); hoop(b, 0.37, 0.09, C.rose, s * 1.4, 0.88, 0.04, { r: [0, Math.PI / 2, 0.14 * s] }, 18); hoop(b, 0.36, 0.09, C.emer, s * 2.3, 1.16, -0.1, { r: [0, Math.PI / 2, 0.6 * s] }, 18); hoop(b, 0.36, 0.08, C.gold, s * 2.96, 2.45, -0.5, { r: [X90[0] - 0.2, 0, 0] }, 18);
    for (let i = 0; i < 4; i++) b.puff(0.34, 0.42, 0.3, C.brass, s * (0.12 + i * 0.13), 1.0 - i * 0.05, -0.72 + i * 0.14, { p: 2.3, seg: 3, ...M });
  }
  // Цилиндр, кредитка за лентой, сигара.
  b.in(0.35, 1.1, 0.15, [0.1, 0, -0.2], () => { b.cyl(1.15, 1.15, 0.1, C.black, 0, 0.05, 0, { seg: 32, ...GL }); b.cyl(0.78, 0.72, 1.35, C.black, 0, 0.75, 0, { seg: 26, c: 0.04, ...GL }); b.cyl(0.745, 0.735, 0.26, C.rose, 0, 0.26, 0, { seg: 26, c: 0, ...GL }); b.box(0.5, 0.36, 0.05, C.gold, 0.3, 0.5, -0.74, { r: [0, -0.35, 0.25], c: 0.02, ...M }); b.lamp(F.box(0.12, 0.09, 0.02, 0), C.green, 2, 0.2, 0.54, -0.78, { r: [0, -0.35, 0.25] }); });
  b.in(0.62, -0.78, -1.98, [0.15, -0.35, 0], () => { b.cyl(0.11, 0.13, 0.95, '#7a4420', 0, 0, -0.45, { r: X90, seg: 12 }); hoop(b, 0.13, 0.03, C.gold, 0, 0, -0.2, {}, 14); b.lamp(rod(0.115, 0.1, 0.1, 12), '#ff7a2a', 3.4, 0, 0, -0.96, { r: X90 }); });
  for (let i = 0; i < 6; i++) b.box(0.2, 0.24, 0.12, i === 2 ? C.gold : IV, -0.5 + i * 0.2, -0.9, -1.78, { c: 0.04, ...GL });
}
const jaw = (b: Builder) => { b.puff(1.5, 0.5, 1.5, C.brass, 0, -0.1, -0.5, { p: 2.7, seg: 5, ...M }); for (let i = 0; i < 6; i++) b.box(0.18, 0.24, 0.12, i === 4 ? C.gold : IV, -0.45 + i * 0.18, 0.16, -1.02, { c: 0.04, ...GL }); b.puff(0.7, 0.16, 0.9, C.rose, 0, 0.12, -0.5, { p: 2.4, seg: 3, ...GL }); };
const ring = (b: Builder) => { b.add(F.form('vc-nose', () => new THREE.TorusGeometry(0.52, 0.1, 10, 30)), C.steel, 0, -0.42, 0, M); b.in(0, -1.02, -0.06, [0, Math.PI, 0], () => { b.cyl(0.3, 0.3, 0.07, C.gold, 0, 0, 0, { r: X90, seg: 20, ...M }); tag(b, 'badge', 0.5, 0, 0, 0.04); }); };
const ear = (s: number) => (b: Builder) => { b.puff(1.1, 0.5, 0.28, C.gold, s * 0.55, 0, 0, { p: 2.6, seg: 4, ...M }); b.puff(0.8, 0.3, 0.12, C.rose, s * 0.55, 0, -0.1, { p: 2.5, seg: 3, ...GL }); b.box(0.24, 0.34, 0.04, C.white, s * 0.8, -0.32, 0, { c: 0.02 }); };
const pupil = (b: Builder) => { b.lamp(F.puff(0.3, 0.36, 0.12, 2.2, 4), C.red, 3.6, 0, 0, 0); b.lamp(F.puff(0.1, 0.12, 0.1, 2, 2), '#fff6d0', 5, 0.07, 0.08, -0.05); };
const lid = (b: Builder) => b.add(F.form('vc-lid', () => new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)), C.brass, 0, 0, 0, { s: [0.92, 0.86, 0.62], ...M });
const brow = (b: Builder) => b.box(0.95, 0.24, 0.42, C.bronze, 0, 0, 0, { c: 0.08, ...M });
/** Шея — гофра из золотых колец: тянется за головой. */
const neck = (b: Builder) => { for (let i = 0; i < 7; i++) b.add(F.form(`vc-neck${i % 2}`, () => new THREE.TorusGeometry(i % 2 ? 1.18 : 1.02, 0.22, 8, 26)), i % 2 ? C.gold : C.bronze, 0, i / 6, 0, { r: X90, s: [1, 1, 0.55], ...M }); b.cyl(0.95, 1.15, 1, C.bronze, 0, 0.5, 0, { seg: 20, c: 0 }); };
const bow = (b: Builder) => { for (const s of [-1, 1]) { b.puff(1.35, 1.0, 0.5, C.rose, s * 0.78, 0, 0, { p: 2.8, seg: 5, ...GL }); for (let i = 0; i < 5; i++) b.puff(0.15, 0.15, 0.08, C.white, s * (0.45 + (i % 3) * 0.32), 0.22 - Math.floor(i / 3) * 0.42, -0.24, { p: 2, seg: 2, ...GL }); } b.puff(0.46, 0.54, 0.6, C.gold, 0, 0, -0.04, { p: 2.6, seg: 4, ...M }); };
const thigh = (b: Builder) => { b.puff(1.3, THIGH * 1.16, 1.5, C.gold, 0, -THIGH * 0.44, 0, { p: 2.6, seg: 6, ...M }); b.puff(0.95, 0.9, 1.0, C.brass, 0, -THIGH, 0, { p: 2.3, seg: 4, ...M }); hoop(b, 0.52, 0.08, C.rose, 0, -THIGH * 0.98, 0, { r: X90 }, 20); };
/** Голень с белой гетрой и лакированной туфлей: копыто при параде. */
const shin = (b: Builder) => { b.cyl(0.42, 0.34, SHIN * 0.72, C.gold, 0, -SHIN * 0.36, 0, { seg: 16, c: 0.03, ...M }); b.cyl(0.46, 0.56, 0.6, C.white, 0, -SHIN * 0.72, -0.02, { seg: 16, c: 0.05, ...GL }); for (let i = 0; i < 3; i++) b.puff(0.09, 0.09, 0.09, C.ink, 0.48, -SHIN * 0.62 - i * 0.15, -0.14, { p: 2, seg: 2, ...GL }); b.puff(1.24, 0.66, 1.75, C.ink, 0, -SHIN * 0.9, -0.3, { p: 2.9, seg: 6, ...GL }); b.puff(1.18, 0.16, 1.66, '#6a3a24', 0, -SHIN + 0.07, -0.3, { p: 3.4, seg: 4 }); for (const s of [-1, 1]) b.puff(0.2, 0.12, 0.34, C.gold, s * 0.24, -SHIN * 0.8, -0.9, { p: 2.4, seg: 2, ...M }); };
const link = (b: Builder) => { b.cyl(0.13, 0.13, TAIL, C.leaf, 0, 0, TAIL / 2, { r: X90, seg: 10, ...M }); b.puff(0.34, 0.34, 0.34, C.gold, 0, 0, 0, { p: 2, seg: 3, ...M }); };
const tip = (b: Builder) => { link(b); b.add(F.form('vc-tailtip', () => new THREE.ConeGeometry(0.42, 0.9, 4)), C.leaf, 0, 0, TAIL + 0.4, { r: X90, ...M }); };
/** Сердце-калькулятор: две доли сверху, экран «0.00», кнопка «=» западает. */
const heart = (b: Builder) => {
  b.add(F.form('vc-heart', () => { const s = new THREE.Shape(); s.moveTo(0, -1.25); s.bezierCurveTo(-1.9, -0.1, -1.35, 1.25, -0.62, 1.2); s.bezierCurveTo(-0.24, 1.18, 0, 0.92, 0, 0.72); s.bezierCurveTo(0, 0.92, 0.24, 1.18, 0.62, 1.2); s.bezierCurveTo(1.35, 1.25, 1.9, -0.1, 0, -1.25); return new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 12 }).translate(0, 0, -0.275); }), C.rose, 0, 0, 0, GL);
  for (const z of [-1, 1]) b.in(0, 0, z * 0.43, z > 0 ? [0, 0, 0] : [0, Math.PI, 0], () => { b.box(1.2, 0.42, 0.06, C.ink, 0, 0.42, 0, { c: 0.03, ...GL }); b.lamp(F.quad(1.05, 0.3), '#8dffb0', 1.3, 0, 0.42, 0.035); for (const [x, w] of [[-0.3, 0.05], [-0.1, 0.2], [0.14, 0.2], [0.38, 0.2]] as const) if (w > 0.1) { b.box(0.15, 0.2, 0.01, C.ink, x + 0.02, 0.42, 0.045, { c: 0 }); b.lamp(F.quad(0.07, 0.12), '#8dffb0', 1.3, x + 0.02, 0.42, 0.055); } for (let i = 0; i < 9; i++) b.box(0.24, 0.17, 0.08, i === 8 ? C.gold : C.white, -0.32 + (i % 3) * 0.32, 0.06 - Math.floor(i / 3) * 0.23, 0.02, { c: 0.03, ...GL }); });
  bulb(b, '#ff9ab0', 1.6, 0.16, -0.6, 0.85, 0.36); bulb(b, '#ff9ab0', 1.6, 0.16, 0.6, 0.85, -0.36);
};
/** Пружина длиной 1 м вдоль Y и крышка люка. */
const coil = (b: Builder) => b.add(F.form('vc-coil', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.8) * 0.38, i / 40, Math.sin(i * 0.8) * 0.38))), 110, 0.06, 6)), C.steel, 0, 0, 0, M);
const hatch = (b: Builder) => { b.cyl(0.95, 0.95, 0.14, C.gold, 0, 0, 0.9, { seg: 26, ...M }); b.in(0, 0.08, 0.9, [-Math.PI / 2, 0, 0], () => sunburst(b, 8, 0.1, 0.8, Math.PI * 1.75, 0, 0, 0, C.brass, 0.1)); b.cyl(0.08, 0.08, 1.0, C.steel, 0, 0, 0, { r: Z90, seg: 8, ...M }); };
/** Кулон с курсом: болтается на груди. */
const medal = (b: Builder) => { b.cyl(0.05, 0.05, 0.6, C.gold, 0, -0.3, 0, { seg: 6, ...M }); turn(b, [[0.001, -0.08], [0.62, -0.08], [0.7, 0], [0.62, 0.08], [0.001, 0.08]], C.gold, 0, -1.1, 0, { r: X90, seg: 24, ...M }); b.in(0, -1.1, -0.09, [0, Math.PI, 0], () => lit(b, 'c0', 0.86, 0, 0, 0.004)); };

export type BullBone = 'head' | 'jaw' | 'ring' | 'earL' | 'earR' | 'pupL' | 'pupR' | 'lidL' | 'lidR' | 'browL' | 'browR' | 'neck' | 'bow' | 'medal' | 'heart' | 'coil' | 'hatch' | `thigh${0 | 1 | 2 | 3}` | `shin${0 | 1 | 2 | 3}` | `tail${number}`;
interface Def { name: BullBone; up: BullBone | null; at: readonly [number, number, number]; make(b: Builder): void }
export const PLAN: readonly Def[] = [
  { name: 'head', up: null, at: [0, 0, 0], make: head }, { name: 'jaw', up: 'head', at: [0, -0.92, -0.9], make: jaw }, { name: 'ring', up: 'head', at: [0, -0.62, -2.2], make: ring },
  { name: 'earL', up: 'head', at: [-0.95, 0.42, 0.1], make: ear(-1) }, { name: 'earR', up: 'head', at: [0.95, 0.42, 0.1], make: ear(1) }, { name: 'pupL', up: 'head', at: [-0.66, 0.36, -1.14], make: pupil }, { name: 'pupR', up: 'head', at: [0.66, 0.36, -1.14], make: pupil },
  { name: 'lidL', up: 'head', at: [-0.66, 0.36, -0.92], make: lid }, { name: 'lidR', up: 'head', at: [0.66, 0.36, -0.92], make: lid }, { name: 'browL', up: 'head', at: [-0.68, 0.8, -1.02], make: brow }, { name: 'browR', up: 'head', at: [0.68, 0.8, -1.02], make: brow },
  { name: 'neck', up: null, at: [0, 0, 0], make: neck }, { name: 'bow', up: null, at: [0, 0, 0], make: bow }, { name: 'medal', up: null, at: [0, 0, 0], make: medal }, { name: 'heart', up: null, at: [0, 0, 0], make: heart }, { name: 'coil', up: null, at: [0, 0, 0], make: coil }, { name: 'hatch', up: null, at: [0, 0, 0], make: hatch },
  ...([0, 1, 2, 3] as const).flatMap((i): Def[] => [{ name: `thigh${i}`, up: null, at: [0, 0, 0], make: thigh }, { name: `shin${i}`, up: null, at: [0, 0, 0], make: shin }]),
  ...Array.from({ length: TAILS }, (_, i): Def => ({ name: `tail${i}`, up: i ? `tail${i - 1}` : null, at: [0, 0, i * TAIL], make: i === TAILS - 1 ? tip : link })),
];
export function plan(): { bones: Bone[]; names: BullBone[] } { const names = PLAN.map((d) => d.name); return { names, bones: PLAN.map((d) => ({ at: d.at, up: d.up === null ? undefined : names.indexOf(d.up), make: d.make })) }; }
