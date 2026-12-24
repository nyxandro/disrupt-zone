/** Общее для предметов шахты: краски, старые мониторы, патч-корды. */
import * as THREE from 'three';
import type { Builder, PartOptions } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import { screenArt, tag, tagArt } from '../art';

export type R3 = readonly [number, number, number];
export const C = {
  ink: '#10143a', deep: '#1b2150', frame: '#3a4590', blue: '#5564b8', steel: '#a9b8ee', chrome: '#dbe4ff', white: '#eef3ff',
  beige: '#e6d5a8', beigeDark: '#b79f6c', tan: '#8f7a4c', cream: '#fff0c8', petrol: '#0f5f7a', yellow: '#ffc928', red: '#e0283c', card: '#d29a5e', cardDark: '#a06f3c',
  bone: '#f3ead2', rubber: '#23263c', ice: '#cfefff', gold: '#ffc65a', green: '#2f9a5c', wood: '#a8703a',
  cyan: '#22e2f5', pink: '#ff3fa0', lime: '#8dff4a', amber: '#ffb04a', alarm: '#ff3a48', cold: '#bfeaff',
} as const;
export const NEON = [C.cyan, C.pink, C.lime, C.amber] as const;
/** Изоляция патч-кордов: сочная, но не светится. */
export const CORDS = ['#1fb6d0', '#e0408a', '#63c43a', '#f08a2a', '#7a5cf0', '#f3f7ff'] as const;
export const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const, LEFT = [0, -Math.PI / 2, 0] as const, RIGHT = [0, Math.PI / 2, 0] as const;

export const raw = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, o: PartOptions = {}) => b.box(w, h, d, c, x, y, z, { ...o, c: 0 });
export const led = (b: Builder, c: string, x: number, y: number, z: number, s = 0.028, k = 3.4) => b.lamp(F.box(s, s, 0.014, 0), c, k, x, y, z);
/** Выпуклое стекло кинескопа, развёртка 0..1. */
const bulge = (w: number, h: number, z: number) => F.form(`crt-glass${w},${h},${z}`, () => {
  const g = new THREE.PlaneGeometry(w, h, 6, 5), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = (p.getX(i) / w) * 2, y = (p.getY(i) / h) * 2; p.setZ(i, z * (1 - x * x * 0.8) * (1 - y * y * 0.8)); }
  g.computeVertexNormals(); return g;
});
const louver = () => tagArt('louverOld');
/** Пузатый монитор лицом в +Z; начало — середина дна. w — ширина корпуса. */
export function crt(b: Builder, w: number, screen: string, x: number, y: number, z: number, r: R3 = [0, 0, 0], body: string = C.beige): void {
  const h = w * 0.82, d = w * 0.34;
  b.in(x, y, z, r, () => {
    b.box(w * 0.5, w * 0.06, w * 0.46, C.beigeDark, 0, w * 0.03, -d * 0.4, { c: 0.01 }); b.cyl(w * 0.14, w * 0.18, w * 0.05, body, 0, w * 0.08, -d * 0.4, { seg: 10 });
    const y0 = w * 0.1 + h / 2;
    b.box(w, h, d, body, 0, y0, 0, { c: w * 0.045 }); b.box(w * 0.84, h * 0.78, d * 0.9, C.beigeDark, 0, y0 + h * 0.02, -d * 0.85, { c: w * 0.06 }); b.box(w * 0.6, h * 0.56, d * 0.8, body, 0, y0 + h * 0.02, -d * 1.5, { c: w * 0.05 });
    b.box(w * 0.86, h * 0.76, 0.02, C.ink, 0, y0 + h * 0.055, d / 2 - 0.004, { c: 0.008 }); b.art(bulge(w * 0.78, h * 0.67, w * 0.045), screenArt(screen), 0, y0 + h * 0.055, d / 2 + 0.008);
    for (let i = 0; i < 4; i++) b.cyl(w * 0.02, w * 0.02, 0.02, C.tan, w * (0.1 + i * 0.07), y0 - h * 0.425, d / 2 + 0.006, { r: X90, seg: 7, c: 0 }); led(b, C.lime, -w * 0.38, y0 - h * 0.425, d / 2 + 0.006, w * 0.035);
    b.pic(w * 0.5, h * 0.3, louver(), 0, y0 + h * 0.37, -d * 0.9, { r: UP });
  });
}
/** Системный блок лёжа: дисководы, кнопка «турбо», решётка. */
export function desktop(b: Builder, w: number, h: number, d: number, x: number, y: number, z: number, r: R3 = [0, 0, 0], body: string = C.beige): void {
  b.in(x, y + h / 2, z, r, () => {
    b.box(w, h, d, body, 0, 0, 0, { c: 0.02 }); const f = d / 2;
    b.box(w * 0.36, h * 0.72, 0.02, C.cream, w * 0.26, 0, f, { c: 0.006 }); for (const q of [-1, 1]) { raw(b, w * 0.26, h * 0.09, 0.012, C.ink, w * 0.26, q * h * 0.18, f + 0.011); raw(b, w * 0.05, h * 0.09, 0.03, C.tan, w * 0.37, q * h * 0.18 - h * 0.1, f + 0.012); }
    for (let i = 0; i < 6; i++) raw(b, w * 0.012, h * 0.56, 0.012, C.tan, -w * 0.42 + i * w * 0.035, 0, f + 0.002); b.box(w * 0.05, h * 0.3, 0.03, C.red, -w * 0.08, -h * 0.1, f + 0.01, { c: 0.006 }); led(b, C.lime, w * 0.0, h * 0.2, f + 0.008, 0.02); led(b, C.amber, w * 0.0, -h * 0.05, f + 0.008, 0.02);
    b.pic(d * 0.7, h * 0.5, louver(), w / 2 + 0.003, 0, 0, { r: RIGHT }); b.pic(d * 0.7, h * 0.5, louver(), -w / 2 - 0.003, 0, 0, { r: LEFT });
  });
}
/** Клавиатура лицом вверх; начало — середина, угол r. */
export function keyboard(b: Builder, w: number, x: number, y: number, z: number, r: R3 = [0, 0, 0]): void {
  b.in(x, y, z, r, () => { b.box(w, 0.035, w * 0.36, C.beigeDark, 0, 0.018, 0, { c: 0.008 }); b.pic(w * 0.96, w * 0.32, tagArt('keys'), 0, 0.0365, 0, { r: UP }); });
}
/** Обмякший провод с вилкой на конце. */
export function cord(b: Builder, pts: readonly R3[], color: string, r = 0.02, plug?: string): void {
  b.tube(pts, r, color, { seg: Math.max(6, pts.length * 3), rad: 5 });
  if (!plug) return; const [x, y, z] = pts[pts.length - 1]!, p = pts[pts.length - 2]!, yaw = Math.atan2(x - p[0], z - p[2]); b.box(r * 3.4, r * 2.8, r * 5.4, plug, x, y, z, { r: [0, yaw, 0], c: 0.006 });
}
export const ring = (R: number, r: number, seg = 20, rad = 6) => F.form(`cab-ring${R},${r},${seg},${rad}`, () => new THREE.TorusGeometry(R, r, rad, seg));
/** Свечка-таблетка. */
export function candle(b: Builder, x: number, y: number, z: number, h: number): void { b.cyl(0.034, 0.038, h, C.cream, x, y + h / 2, z, { seg: 8, c: 0.006 }); b.lamp(F.puff(0.026, 0.06, 0.026, 2.2, 2), '#ffb23a', 5, x, y + h + 0.03, z); }
export { tag };
