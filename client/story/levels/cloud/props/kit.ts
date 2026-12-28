/** Общее для предметов облака: краски и повторяющиеся детали — цоколи, золотые кольца, балясины, облачные кроны. */
import * as THREE from 'three';
import type { Builder, PartOptions } from '../../../../world/props/build';
import { bar, raw, rod } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { sheath } from '../../../../world/props/sheath';
import { shape } from '../puffs';

export { bar, raw, rod, sheath };
export const C = {
  marble: '#ecdfdf', shade: '#c9b6cf', vein: '#cdb0c4', gold: '#f2bd5a', goldD: '#c88932', coral: '#ff7d6a', red: '#e0604a', wine: '#a83a4c', teal: '#1d6f9a', sky: '#8fd8ff', plum: '#6a4a9c', lilac: '#b79ae0', navy: '#33407e', deep: '#1f2a5c',
  mint: '#8fe0b8', green: '#4fb890', leaf: '#2f9a78', sun: '#ffd27a', ink: '#2a2350', cloud: '#f0ddd8', blush: '#ffd2c4', wood: '#c98b5c', woodD: '#8f5a3c', steel: '#aab6dc', slate: '#4a4876', slateD: '#2f2d52', volt: '#8fa4ff', aqua: '#7ff0ff',
} as const;
/** Сердцевина мраморных колонн под осыпавшейся облицовкой. */
export const CORE = '#d9ab9c';
export const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const;
export const metal: PartOptions = { f: 'metal' }, gloss: PartOptions = { f: 'gloss' }, soft: PartOptions = { f: 'soft' };
/** Кольцо, лежащее на полу. */
export const hoop = (r: number, t: number, seg = 24) => F.form(`clHoop${r},${t},${seg}`, () => new THREE.TorusGeometry(r, t, 6, seg).rotateX(Math.PI / 2));
/** Кольцо, стоящее лицом в +Z. */
export const halo = (r: number, t: number, seg = 28) => F.form(`clHalo${r},${t},${seg}`, () => new THREE.TorusGeometry(r, t, 7, seg));
export const ball = (r: number, seg = 14) => F.form(`clBall${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))));
export const cone = (r: number, h: number, seg = 14) => F.form(`clCone${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));
/** Пышная шапка из облака размером s. */
export const fluff = (b: Builder, s: number, x: number, y: number, z: number, n = 0, color: string = C.cloud, yaw = 0, sy = 1) => b.add(shape('heap', n % 2, s > 0.9 ? 1 : 2), color, x, y, z, { f: 'soft', r: [0, yaw, 0], s: [s, s * sy, s] });
/** Мраморный цоколь со ступенькой и золотым пояском. */
export function plinth(b: Builder, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  b.box(w, h * 0.24, d, C.shade, x, y + h * 0.12, z, { c: 0.03 }); b.box(w * 0.9, h * 0.6, d * 0.9, C.marble, x, y + h * 0.54, z, { c: 0.03 }); b.box(w, h * 0.16, d, C.marble, x, y + h * 0.92, z, { c: 0.03 }); raw(b, w * 0.93, h * 0.05, d * 0.93, C.gold, x, y + h * 0.815, z, metal);
}
/** Круглый цоколь. */
export function drum(b: Builder, r: number, h: number, x = 0, y = 0, z = 0, c: string = C.marble) { b.cyl(r, r * 1.06, h * 0.2, C.shade, x, y + h * 0.1, z, { seg: 24, c: 0.03 }); b.cyl(r * 0.92, r * 0.94, h * 0.66, c, x, y + h * 0.5, z, { seg: 24 }); b.cyl(r, r, h * 0.16, C.marble, x, y + h * 0.92, z, { seg: 24, c: 0.03 }); b.add(hoop(r * 0.95, 0.025), C.gold, x, y + h * 0.82, z, metal); }
/** Лента огоньков вдоль X. */
export const leds = (b: Builder, n: number, w: number, x: number, y: number, z: number, c: string = C.aqua, k = 2.4) => { for (let i = 0; i < n; i++) b.lamp(F.box(0.05, 0.035, 0.02, 0), c, k, x + ((i + 0.5) / n - 0.5) * w, y, z); };
