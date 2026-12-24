/**
 * Части Галлюциногена: вишнёвый корпус в латуни, граммофонный раструб о девяти лепестках, стеклянная кухня и глаз.
 * fp — вид из глаз: там видны затыльник с ампулами, глаз, колба и левый бок.
 */
import * as THREE from 'three';
import { clamp01 } from '../../gfx/kit';
import { fillet, type Forge, FX, GOLD, type Opt, roundRect, STEEL, turned, VOID } from './forge';
import { rivet, screw } from './hardware';
import { ART, PIC } from './halluArt';
import type { Vessel } from './halluBrew';

const BRASS = '#cf9330', CHERRY = '#8c2c1b', COPPER = '#c8693f', GUN = '#4a4654', VIOLET = '#4a1fa0';
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2, TAU = Math.PI * 2;
/** Лакированная вишня, старая латунь, лак раструба. */
const WOOD: Opt = { rough: 0.2, tex: 'brushed', texK: 0.12, wear: 0.25, cell: ART, sub: PIC.wood }, PLAIN: Opt = { rough: 0.24, tex: 'brushed', texK: 0.3, wear: 0.2 };
const BR: Opt = { ...GOLD, rough: 0.3, tex: 'cast', texK: 0.22, wear: 0.7 }, CU: Opt = { rough: 0.26, metal: 1, tex: 'none', wear: 0 };
/** Ось ствола и раструба. */
export const HY = 0.118;
export const MOUTH = -0.6;
/** Глазница. */
export const EYE = { y: 0.196, r: 0.0418 } as const;
/** Большая колба на кронштейне. */
export const FLASK = { x: -0.0335, y: 0.2, z: -0.128, r: 0.031 } as const;

// ───────── Корпус ─────────

const smooth = (t: number) => t * t * (3 - 2 * t), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Сечения корпуса от стрелка вперёд: z, ширина, высота, середина, квадратность. */
const HULL = [[0.08, 0.09, 0.094, 0.1115, 2.7], [0.058, 0.103, 0.103, 0.111, 2.9], [0.0, 0.107, 0.105, 0.1105, 3], [-0.07, 0.104, 0.102, 0.1115, 3], [-0.125, 0.094, 0.092, 0.1145, 2.7], [-0.165, 0.078, 0.076, 0.1175, 2.2]] as const;
function section(z: number) {
  let i = 0; while (i < HULL.length - 2 && z < HULL[i + 1][0]) i++;
  const a = HULL[i], b = HULL[i + 1], k = clamp01((a[0] - z) / (a[0] - b[0])); return [1, 2, 3, 4].map((n) => lerp(a[n], b[n], k));
}
/** Точка на корпусе: угол от +X против часовой, grow — насколько выше поверхности. */
function hull(z: number, a: number, grow: number): number[] {
  const [w, h, y, p] = section(z), e = 2 / p, c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** e * (w / 2 + grow), y + Math.sign(s) * Math.abs(s) ** e * (h / 2 + grow), z];
}
/** Накладка точно по изгибу корпуса: картинка на ней читается с левого бока (или с правого при right). */
function patch(z0: number, z1: number, a0: number, a1: number, grow: number, nz: number, na: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, nz, na), p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv'), A = new THREE.Vector3(), B = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const z = lerp(z0, z1, uv.getX(i)), a = lerp(a0, a1, uv.getY(i)); o.fromArray(hull(z, a, grow)); p.setXYZ(i, o.x, o.y, o.z);
    A.fromArray(hull(z, a + 0.02, grow)).sub(B.fromArray(hull(z, a - 0.02, grow))); B.fromArray(hull(z - 0.004, a, grow)).sub(o.fromArray(hull(z + 0.004, a, grow))); A.cross(B).normalize(); if (A.x * p.getX(i) < 0) A.negate(); n.setXYZ(i, A.x, A.y, A.z);
  }
  // Лицо наружу: у левого и правого бока обход разный
  if ((z1 - z0) * (a1 - a0) > 0) { const q = g.index!; for (let i = 0; i < q.count; i += 3) { const a = q.getX(i); q.setX(i, q.getX(i + 1)); q.setX(i + 1, a); } }
  return g;
}
/** Латунный бурт вокруг корпуса. */
const band = (f: Forge, z: number, w: number, grow: number, seg: number, color = BRASS, o: Opt = BR) => { const s = (q: number, g: number) => { const [ww, h, y, p] = section(q); return { z: q, w: ww + g * 2, h: h + g * 2, y, p }; }; f.loft(seg > 14 && w > 0.01 ? [s(z + w / 2, -0.002), s(z + w / 2, grow * 0.6), s(z + w * 0.3, grow), s(z - w * 0.3, grow), s(z - w / 2, grow * 0.6)] : [s(z + w / 2, -0.001), s(z + w * 0.4, grow), s(z - w * 0.4, grow)], color, 0, 0, 0, o, seg); };

/** Рамка накладки: латунный кант по её краю. */
function piping(f: Forge, z0: number, z1: number, a0: number, a1: number, grow: number, r: number, fp: boolean) {
  const n = 4, q = 0.035, pts: number[][] = [], put = (u: number, v: number) => pts.push(hull(lerp(z0, z1, u), lerp(a0, a1, v), grow));
  for (let i = 0; i <= n; i++) put(q * 0.5 + (i / n) * (1 - q), 0); for (let i = 0; i <= 2; i++) put(1, q + (i / 2) * (1 - q * 2)); for (let i = 0; i <= n; i++) put(1 - q * 0.5 - (i / n) * (1 - q), 1); for (let i = 0; i <= 2; i++) put(0, 1 - q - (i / 2) * (1 - q * 2));
  f.hose(pts, r, BRASS, { ...BR, tex: 'none', rad: fp ? 4 : 3, closed: true }, fp ? 24 : 12);
}

export function receiver(f: Forge, tc: string, fp: boolean) {
  const seg = fp ? 22 : 12;
  f.loft(HULL.map(([z, w, h, y, p]) => ({ z, w, h, y, p })), CHERRY, 0, 0, 0, WOOD, seg);
  band(f, 0.066, 0.0135, 0.0032, seg); band(f, -0.154, 0.017, 0.0034, seg);
  // Цвет команды — эмалевый поясок у переднего бурта
  band(f, -0.1385, 0.0065, 0.0026, seg, tc, { rough: 0.25, metal: 0.1, tex: 'none', glow: 0.15 });
  // Левый бок: латунная доска с гравировкой, в ней эмалевый овал с именем
  const a0 = Math.PI + 0.56, a1 = Math.PI - 0.62, z0 = -0.122, z1 = 0.048;
  f.add(patch(z0, z1, a0, a1, 0.0014, fp ? 8 : 4, fp ? 3 : 2), BRASS, 0, 0, 0, { ...BR, cell: ART, sub: PIC.scroll, glow: FX.engrave + 1.5, ao: 0 }); piping(f, z0, z1, a0, a1, 0.0012, 0.0016, fp);
  f.add(patch(-0.0895, 0.0165, Math.PI + 0.34, Math.PI - 0.4, 0.0026, fp ? 6 : 3, 2), VIOLET, 0, 0, 0, { rough: 0.16, metal: 0.2, tex: 'none', ao: 0 }); piping(f, -0.0895, 0.0165, Math.PI + 0.34, Math.PI - 0.4, 0.003, 0.0016, fp);
  f.add(patch(-0.087, 0.014, Math.PI + 0.33, Math.PI - 0.39, 0.0031, fp ? 6 : 3, 2), VIOLET, 0, 0, 0, { rough: 0.16, metal: 0.2, tex: 'none', ao: 0, cell: ART, sub: PIC.name, clear: true, glow: 0.35 });
  // Правый бок скромнее: бумажная бирка на гвоздиках и окошко гильз
  f.add(patch(0.04, -0.055, 0.02, 0.5, 0.0012, 3, 2), '#f3e4c0', 0, 0, 0, { rough: 0.7, tex: 'none', cell: ART, sub: PIC.label, clear: true, ao: 0 });
  f.at(0.0515, 0.128, -0.09, { ry: RIGHT }, () => { f.prism(roundRect(0.05, 0.026, 0.008, 1), 0.006, BRASS, 0, 0, -0.0005, { ...BR, back: false, holes: [roundRect(0.041, 0.0175, 0.006, 1)] }); f.add(new THREE.PlaneGeometry(0.045, 0.022), '#07050b', 0, 0, -0.0015, VOID); });
  if (fp) for (const [z, a] of [[0.0385, 0.42], [0.0385, -0.38], [-0.112, 0.42], [-0.112, -0.38]]) { const [x, y] = hull(z, Math.PI - a, 0.0016); screw(f, 0.0031, x, y, z, { dir: [-1, a * 0.9, 0], kind: 'slot', seg: 8, h: 0.0015, color: '#e0b25a' }); }
  // Нижняя рама под рукоятью и скобой
  f.slab(fillet([[0.05, 0.068], [0.052, 0.054, 0.006], [0.02, 0.0475, 0.006], [-0.094, 0.0475], [-0.118, 0.0435, 0.01], [-0.16, 0.0435, 0.006], [-0.16, 0.084]], 1), 0.034, fp ? 0.0024 : 0, BRASS, 0, 0, 0, BR);
}

// ───────── Ствол и цевьё ─────────

export function barrel(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 16 : 9;
  f.turned([[0.03, -0.158], [0.03, -0.17], [0.0265, -0.176], [0.0265, -0.392]], GUN, 0, HY, 0, { ...STEEL, rough: 0.34 }, n);
  for (const z of fp ? [-0.2, -0.29, -0.385] : [-0.2, -0.385]) f.turned([[0.0265, z + 0.006], [0.0298, z + 0.0045], [0.0298, z - 0.0045], [0.0265, z - 0.006]], BRASS, 0, HY, 0, BR, n);
  // Трубчатый магазин с накатной пробкой и хомут к стволу
  f.turned([[0.0205, -0.155], [0.0205, -0.1685], [0.0162, -0.172], [0.0162, -0.418], [0.019, -0.42], [0.019, -0.433], [0.0165, -0.4365], [0, -0.4365]], BRASS, 0, 0.0635, 0, { ...BR, rough: 0.26 }, fp ? 13 : 8);
  f.at(0, 0.0905, -0.404, {}, () => f.prism(fillet([[0.0125, -0.03, 0.006], [0.0215, 0.02, 0.01], [-0.0215, 0.02, 0.01], [-0.0125, -0.03, 0.006]], 1), 0.013, COPPER, 0, 0, 0, { ...CU, bevel: fp ? 0.0018 : 0 }));
  if (fp) screw(f, 0.0032, -0.0168, 0.091, -0.404, { ry: LEFT, kind: 'slot', seg: 8, color: '#e0b25a' });
}
/** Цевьё «кукурузой»: вишня с кольцевыми канавками, латунные оковки. Начало — середина цевья. */
export function pump(f: Forge, tc: string, fp: boolean) {
  const ribs = fp ? 6 : 3, L = 0.104, sec: { z: number; w: number; h: number; p: number }[] = [], push = (z: number, r: number) => sec.push({ z, w: r * 2, h: r * 2.06, p: 2.2 });
  for (let i = 0; i < ribs; i++) { const z = L / 2 - (i / ribs) * L, d = L / ribs; push(z, 0.0318); push(z - d * 0.24, 0.0368); push(z - d * 0.76, 0.0368); } push(-L / 2, 0.0318);
  f.loft(sec, CHERRY, 0, 0, 0, { ...WOOD, shade: (p) => clamp01((0.0355 - Math.hypot(p.x, p.y)) / 0.004) * 0.75 }, fp ? 14 : 9);
  for (const s of [-1, 1]) f.turned(s > 0 ? [[0.018, 0.0635], [0.034, 0.0635], [0.0372, 0.061], [0.0372, 0.0535], [0.033, 0.0515]] : [[0.033, -0.0515], [0.0372, -0.0535], [0.0372, -0.061], [0.034, -0.0635], [0.018, -0.0635]], BRASS, 0, 0, 0, BR, fp ? 14 : 9);
  f.turned([[0.0377, 0.0595], [0.0377, 0.0552]], tc, 0, 0, 0, { rough: 0.3, tex: 'none', glow: 0.12 }, fp ? 14 : 9);
}

// ───────── Раструб ─────────

const PETALS = 9;
/** Поверхность раструба: t — от горла к краю, u — поперёк лепестка i; швы между лепестками вжаты, кончики отогнуты. */
function flare(t: number, i: number, u: number, inset: number): number[] {
  const b = Math.sin(Math.PI * u) ** 0.7, k = 0.17 * smooth(clamp01((t - 0.12) / 0.88)), a = ((i + u) / PETALS) * TAU + RIGHT, R = (0.0335 + 0.0925 * t ** 2.3) * (1 + k * (b - 0.62)) - inset;
  return [Math.cos(a) * R, HY + Math.sin(a) * R, -0.402 - 0.196 * Math.sin(t * RIGHT * 0.94) / Math.sin(RIGHT * 0.94) + 0.012 * b * t ** 6];
}
/** Лепестки: у каждого свой край, поэтому шов — настоящий излом, а картинка ложится на каждый целиком. */
function petals(rows: number, cols: number, t0: number, t1: number, inset: number, inside: boolean): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3();
  for (let i = 0; i < PETALS; i++) {
    const at = pos.length / 3;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const t = lerp(t0, t1, r / rows), u = c / cols, p = flare(t, i, u, inset); pos.push(...p); uv.push(1 - t, u);
      const du = Math.min(0.98, u + 0.03), d0 = Math.max(0.02, u - 0.03); A.fromArray(flare(t, i, du, inset)).sub(O.fromArray(flare(t, i, d0, inset))); B.fromArray(flare(Math.min(1, t + 0.02), i, u, inset)).sub(O.fromArray(flare(Math.max(0, t - 0.02), i, u, inset))); A.cross(B).normalize().multiplyScalar(inside ? 1 : -1); nor.push(A.x, A.y, A.z);
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = at + r * (cols + 1) + c, b = a + cols + 1; inside ? idx.push(a, a + 1, b + 1, a, b + 1, b) : idx.push(a, b + 1, a + 1, a, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Где сидит линза в раструбе и её радиус. */
export const LENS = { z: -0.583, r: 0.0775 } as const;
export function horn(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 18 : 10;
  f.turned([[0.0265, -0.386], [0.0355, -0.39], [0.039, -0.394], [0.039, -0.404], [0.0355, -0.408], [0.0355, -0.412]], BRASS, 0, HY, 0, BR, n);
  f.turned([[0.0394, -0.3965], [0.0394, -0.4015]], tc, 0, HY, 0, { rough: 0.3, tex: 'none', glow: 0.2 }, n);
  f.add(petals(fp ? 8 : 4, 4, 0, 1, 0, false), '#fff', 0, 0, 0, { rough: 0.2, metal: 0.35, tex: 'none', cell: ART, sub: PIC.petal, ao: 0 });
  // Изнутри: лаковые отвороты, а за линзой — радужный тоннель, уходящий в горло
  f.add(petals(2, fp ? 3 : 2, 0.72, 1, 0.0022, true), '#fff', 0, 0, 0, { rough: 0.2, metal: 0.35, tex: 'none', cell: ART, sub: PIC.petal, ao: 0 });
  // Угол разматываем от вершины к вершине: иначе на стыке ±180° вся радуга сжималась бы в одну полоску
  let turn = RIGHT; const spin = (p: THREE.Vector3) => { let a = Math.atan2(p.y - HY, p.x); a += Math.round((turn - a) / TAU) * TAU; turn = a; return p.z * 15 + (a * 2) / TAU; };
  f.add(petals(fp ? 4 : 2, fp ? 3 : 2, 0.08, 0.735, 0.003, true), '#fff', 0, 0, 0, { glow: FX.rainbow + 0.7, phase: spin, ao: 0 });
  f.add(new THREE.CircleGeometry(0.036, 10), '#07030d', 0, HY, -0.424, { ry: Math.PI, ...VOID });
  // Латунный кант по краю и усики-швы
  const rim: number[][] = [], e = fp ? 4 : 2; for (let i = 0; i < PETALS; i++) for (let c = 0; c < e; c++) rim.push(flare(1, i, c / e + 0.001, 0.0008));
  f.hose(rim, fp ? 0.0026 : 0.0032, '#e0a93f', { ...BR, tex: 'none', closed: true, rad: fp ? 4 : 3 }, rim.length);
  // Обойма линзы
  f.torus(LENS.r, 0.0028, BRASS, 0, HY, LENS.z, { ...BR, tex: 'none' }, fp ? 20 : 12, 3);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + RIGHT; f.box(0.009, 0.013, 0.004, 0, BRASS, Math.cos(a) * (LENS.r + 0.003), HY + Math.sin(a) * (LENS.r + 0.003), LENS.z, { ...BR, rz: a - RIGHT }); }
}

// ───────── Стекло и трубки ─────────

/** Гнёзда ампул: пять на затыльнике в виде из глаз, на прикладе с двух сторон — у персонажа. */
export function vessels(fp: boolean): Vessel[] {
  const out: Vessel[] = [{ x: FLASK.x, y: FLASK.y, z: FLASK.z, r: FLASK.r - 0.0028, half: FLASK.r - 0.0028, id: 0, ball: true }];
  for (let i = 0; i < 5; i++) {
    const k = Math.abs(i - 2);
    if (fp) out.push({ x: (i - 2) * 0.0166, y: 0.1105 - k * k * 0.0004, z: 0.0905, r: 0.0058, half: [0.0275, 0.0245, 0.0175][k], id: i + 1 });
    else for (const s of [-1, 1]) out.push({ x: s * 0.0305, y: 0.0985 - i * 0.0028, z: 0.128 + i * 0.0185, r: 0.0066, half: 0.021, id: i + 1 });
  }
  return out;
}
/** Стеклянные трубки: из корпуса вокруг ствола в горло раструба. */
export const TUBES = (fp: boolean): number[][][] => (fp ? [0, 1, 2] : [0, 1]).map((k) => { const a0 = [2.45, 0.9, 3.75][k]; return Array.from({ length: 8 }, (_, i) => { const u = i / 7, a = a0 - u * 2.3, r = 0.035 + Math.sin(clamp01(u) * Math.PI) ** 0.6 * 0.0165; return [Math.cos(a) * r, HY + Math.sin(a) * r, -0.15 - u * 0.262]; }); });
/** Змеевик от пробки колбы: петля вверх и вниз, в корпус перед глазом. */
export const COIL = [[FLASK.x, FLASK.y + 0.0615, FLASK.z], [FLASK.x + 0.0005, FLASK.y + 0.0735, FLASK.z - 0.0015], [FLASK.x + 0.0058, FLASK.y + 0.0828, FLASK.z - 0.0075], [FLASK.x + 0.0165, FLASK.y + 0.0855, FLASK.z - 0.0175], [FLASK.x + 0.0295, FLASK.y + 0.077, FLASK.z - 0.0295], [FLASK.x + 0.042, FLASK.y + 0.054, FLASK.z - 0.0435], [0.0185, 0.2, FLASK.z - 0.0555], [0.02, 0.17, FLASK.z - 0.064], [0.019, 0.142, FLASK.z - 0.074]];

/** Радужная жижа внутри трубок. */
export function goo(f: Forge, fp: boolean) {
  TUBES(fp).forEach((p, k) => f.hose(p, fp ? 0.0052 : 0.0068, '#fff', { glow: FX.rainbow + 0.95, phase: (q) => q.z * 3.4 + k * 0.33, rad: fp ? 5 : 4 }, fp ? 15 : 9));
  f.hose(COIL, 0.0032, '#fff', { glow: FX.rainbow + 0.95, phase: (q) => q.y * 5, rad: fp ? 6 : 3 }, fp ? 18 : 12);
}
/** Арматура стекла: кронштейн с кольцом, пробка, хомуты трубок, оправы ампул. */
export function fittings(f: Forge, tc: string, fp: boolean) {
  const { x, y, z, r } = FLASK, n = fp ? 18 : 10;
  f.at(x, y, z, { rx: LEFT }, () => {
    f.torus(r + 0.0006, 0.0022, BRASS, 0, 0, -0.004, { ...BR, tex: 'none' }, n, fp ? 5 : 3);
    f.turned([[0.0132, 0.0425], [0.0143, 0.0415], [0.0143, 0.0385], [0.0132, 0.0375]], BRASS, 0, 0, 0, { ...BR, tex: 'none' }, fp ? 12 : 7);
    f.turned([[0.0024, 0.0585], [0.0094, 0.0585], [0.0088, 0.045]], '#a5713c', 0, 0, 0, { rough: 0.85, tex: 'cast', texK: 2 }, fp ? 11 : 6);
    if (fp) f.turned([[0.005, 0.0645], [0.0062, 0.0625], [0.0062, 0.0585]], BRASS, 0, 0, 0, { ...BR, tex: 'none' }, 8);
  });
  // Кронштейн: стойка от корпуса и три лапки
  f.hose([[-0.012, 0.158, z - 0.004], [-0.018, 0.166, z - 0.002], [x + 0.004, y - r - 0.004, z], [x, y - r * 0.93, z]], 0.0042, BRASS, { ...BR, tex: 'none', rad: fp ? 6 : 4 }, 5);
  for (let i = 0; i < 3; i++) { const a = i * (TAU / 3) + 0.5, q = (e: number) => [x + Math.cos(a) * Math.cos(e) * (r + 0.0014), y - Math.sin(e) * (r + 0.0014), z + Math.sin(a) * Math.cos(e) * (r + 0.0014)]; f.hose([q(RIGHT), q(1.05), q(0.55), q(0.13)], 0.0017, BRASS, { ...BR, tex: 'none', rad: fp ? 4 : 3 }, fp ? 5 : 3); }
  // Хомуты: трубки прижаты к стволу
  for (const t of TUBES(fp)) for (const i of [0, 7]) { const p = t[i], q = t[i ? i - 1 : 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as [number, number, number]; f.at(p[0], p[1], p[2], { dir: d }, () => f.turned([[0.006, 0.0085], [0.0098, 0.007], [0.0098, -0.007]], BRASS, 0, 0, 0, { ...BR, tex: 'none' }, fp ? 9 : 6)); }
  for (const v of vessels(fp).slice(1)) f.at(v.x, v.y, v.z, { rx: LEFT }, () => {
    const h = v.half, q = fp ? 8 : 5;
    if (!fp) { f.turned([[0, h + 0.007], [v.r + 0.002, h + 0.003], [v.r + 0.002, h - 0.001]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, q); f.turned([[v.r + 0.002, -h + 0.001], [v.r + 0.002, -h - 0.003], [0, -h - 0.007]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, q); return; }
    f.turned([[0, h + 0.0085], [0.0042, h + 0.0085], [0.0054, h + 0.0065], [v.r + 0.0022, h + 0.0045], [v.r + 0.0022, h - 0.0012]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, q);
    f.turned([[v.r + 0.0022, -h + 0.0012], [v.r + 0.0022, -h - 0.0045], [0.0046, -h - 0.0068], [0, -h - 0.0068]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, q);
  });
}

// ───────── Затыльник, глазница, приклад ─────────

/** Затыльник в виде из глаз: латунное кольцо, тёмное зеркало за ампулами, медные трубочки к глазу, прибор достоверности. */
export function rear(f: Forge, fp: boolean) {
  if (!fp) return;
  const z = 0.08, sec = (g: number) => { const c: number[][] = []; for (let i = 0; i < 28; i++) { const p = hull(z, (i / 28) * TAU, g); c.push([p[0], p[1]]); } return c; };
  f.prism(sec(0.0035), 0.0125, BRASS, 0, 0, z + 0.0005, { ...BR, bevel: 0.0024, seg: 2, holeBevel: 0, back: false, holes: [sec(-0.0035)], crease: 60, ao: 0 });
  f.prism(sec(-0.003), 0.002, '#1b0f2e', 0, 0, z + 0.0008, { rough: 0.12, metal: 0.5, tex: 'none', back: false, crease: 60, shade: (p) => clamp01((Math.hypot(p.x, p.y - 0.1115) - 0.03) / 0.016) * 0.6 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52, p = hull(z, a, 0.0); rivet(f, 0.0024, p[0], p[1], z + 0.0062, '#f0c874', { rz: a }); }
  // Лестница-держатель ампул
  for (const y of [0.1235, 0.0965]) f.box(0.083, 0.0032, 0.0022, 0.0006, BRASS, 0, y, z + 0.0045, { ...BR, ao: 0 });
  // От каждой ампулы трубочка уходит под глазницу
  vessels(true).slice(1).forEach((v) => { const top = v.y + v.half + 0.0085, k = v.x / 0.0332; f.hose([[v.x, top - 0.002, v.z], [v.x, top + 0.007, v.z], [v.x * 0.9, 0.1625 - Math.abs(k) * 0.004, v.z - 0.012], [v.x * 0.72, 0.166, 0.052]], 0.0017, COPPER, { ...CU, rad: 4 }, 5); });
}
/** Прибор на левой скуле, повёрнут к стрелку. */
export function gauge(f: Forge, fp: boolean) {
  if (!fp) return;
  f.at(-0.0475, 0.1625, 0.056, { rx: -0.22, ry: -0.12 }, () => {
    f.hose([[0.004, -0.016, -0.012], [0.002, -0.009, -0.008], [0, -0.002, -0.004]], 0.0042, BRASS, { ...BR, tex: 'none', rad: 6 }, 3);
    f.turned([[0.0128, 0.0048], [0.0137, 0.006], [0.0152, 0.0058], [0.0162, 0.004], [0.0162, -0.003], [0.0135, -0.0055], [0, -0.0055]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, 22);
    f.turned([[0.0132, 0.0012], [0.0129, 0.005]], '#6b4a16', 0, 0, 0, { ...BR, ao: 0.4 }, 14);
    f.decal(ART, 0.0266, 0.0266, '#f7e9c9', 0, 0, 0.0024, { sub: PIC.dial, tex: 'none', rough: 0.5, ao: 0 });
    f.at(0, 0, 0.0036, { rz: -2.02 }, () => f.prism([[-0.0011, -0.0035], [0.0011, -0.0035], [0.0003, 0.0098], [-0.0003, 0.0098]], 0.0005, '#1b1a2b', 0, 0, 0, { rough: 0.4, tex: 'none', ao: 0, back: false }));
    f.turned([[0, 0.0052], [0.002, 0.0046], [0.0023, 0.003]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, 8);
  });
}
/** Глазница: точёная латунная чаша на кожаной манжете. */
export function socket(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 22 : 12;
  f.at(0, 0, 0, { rx: LEFT }, () => {
    // Манжета-гармошка: глаз сидит на ней, как на шее
    f.turned([[0.047, 0.169], [0.0515, 0.1655], [0.047, 0.162], [0.0515, 0.1585], [0.0465, 0.155]], '#3a1220', 0, 0, 0, { rough: 0.6, tex: 'cast', texK: 1.4, wear: 0.1 }, n);
    f.turned(fp ? [[0.0405, 0.176], [0.0452, 0.1885], [0.0478, 0.189], [0.0492, 0.187], [0.0492, 0.1845], [0.051, 0.1835], [0.051, 0.1735], [0.0488, 0.1705], [0.044, 0.1695]] : [[0.043, 0.178], [0.0465, 0.189], [0.0505, 0.186], [0.0505, 0.1725], [0.044, 0.1695]], BRASS, 0, 0, 0, BR, n);
    if (fp) f.turned([[0.0513, 0.1822], [0.0513, 0.1748]], BRASS, 0, 0, 0, { ...BR, tex: 'knurl', texS: 1.1, texK: 1 }, n);
  });
  if (fp) for (const a of [2.2, 3.6]) f.at(Math.cos(a) * 0.0505, 0.1782, -Math.sin(a) * 0.0505, { ry: a + RIGHT }, () => rivet(f, 0.003, 0, 0, 0.001, '#f0c874'));
}
/** Приклад: английская ложа с латунным затыльником и кожаным патронташем под ампулы. */
export function stock(f: Forge) {
  f.loft([{ z: 0.292, w: 0.04, h: 0.118, y: 0.069, p: 3 }, { z: 0.262, w: 0.043, h: 0.111, y: 0.0735, p: 3 }, { z: 0.21, w: 0.043, h: 0.092, y: 0.083, p: 2.8 }, { z: 0.15, w: 0.04, h: 0.07, y: 0.094, p: 2.6 }, { z: 0.105, w: 0.036, h: 0.052, y: 0.104, p: 2.3 }, { z: 0.078, w: 0.05, h: 0.062, y: 0.108, p: 2.3 }], CHERRY, 0, 0, 0, WOOD, 14);
  f.slab(fillet([[0.288, 0.13, 0.008], [0.299, 0.129, 0.008], [0.3025, 0.07], [0.297, 0.007, 0.008], [0.286, 0.007, 0.006]], 1), 0.0435, 0.002, BRASS, 0, 0, 0, BR);
  // Ремень патронташа: сидит по изгибу ложи
  for (const y of [0.1055, 0.0815]) f.loft([{ z: 0.216, w: 0.0525, h: 0.007, y: y - 0.013 }, { z: 0.117, w: 0.0535, h: 0.007, y }], '#4a2114', 0, 0, 0, { rough: 0.7, tex: 'cast' }, 8);
  f.turned([[0.029, 0.09], [0.033, 0.086], [0.033, 0.078], [0.03, 0.074]], BRASS, 0, 0.108, 0, BR, 10);
}

// ───────── Глаз ─────────

/** Шапочка шара вокруг −Z от угла a0 до a1 с плоской развёрткой картинки: край картинки — на углу edge. */
function cap(R: number, a0: number, a1: number, edge: number, seg: number, rows: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], q = Math.sin(edge);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const a = lerp(a0, a1, j / rows), b = (i / seg) * TAU, x = Math.sin(a) * Math.cos(b), y = Math.sin(a) * Math.sin(b), z = -Math.cos(a); pos.push(x * R, y * R, z * R); nor.push(x, y, z); uv.push(0.5 - (x / q) * 0.5, 0.5 + (y / q) * 0.5); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b + 1, b, a, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
export function eyeball(f: Forge, fp: boolean) {
  const { r } = EYE, n = fp ? 22 : 14;
  f.add(cap(r, 0.4, 1.5, 1.5, n, fp ? 4 : 3), '#fff', 0, 0, 0, { rough: 0.14, tex: 'none', cell: ART, sub: PIC.sclera, ao: 0 });
  f.add(cap(r, 1.5, 2.5, 1.5, n, 2), '#efb8a6', 0, 0, 0, { rough: 0.3, tex: 'none', ao: 0 });
  // Радужка чуть утоплена под роговицей: за счёт этого взгляд «живой»
  f.turned([[Math.sin(0.4) * r, -Math.cos(0.4) * r], [Math.sin(0.37) * r, -Math.cos(0.4) * r + 0.0012]], '#2a1036', 0, 0, 0, { rough: 0.2, tex: 'none', ao: 0.3 }, n);
  const g = new THREE.CircleGeometry(Math.sin(0.4) * r, n); f.add(g, '#fff', 0, 0, -Math.cos(0.4) * r + 0.0006, { ry: Math.PI, rough: 0.22, tex: 'none', cell: ART, sub: PIC.iris, glow: 0.4, ao: 0 });
}
/** Веко: мясистая полусфера со складками и толстым краем; у верхнего — ресницы. Ось подъёма — X, взгляд — −Z. */
export function eyelid(f: Forge, fp: boolean, upper: boolean) {
  const R = EYE.r + (upper ? 0.0026 : 0.0012), n = fp ? 20 : 12, prof: number[][] = [], rows = fp ? (upper ? 9 : 5) : 3;
  for (let i = 0; i <= rows; i++) { const a = (i / rows) * RIGHT, fold = fp && upper ? 0.0009 * Math.sin(a * 13) * smooth(clamp01((a - 0.55) / 0.5)) : 0; prof.push([Math.sin(a) * (R + 0.0008 + fold), Math.cos(a) * (R + 0.0008 + fold)]); }
  const SKIN = new THREE.Color('#d9628f'), DEEP = new THREE.Color('#5b2aa8'), SORE = new THREE.Color('#b8325e');
  f.at(0, 0, 0, { rx: LEFT }, () => {
    f.add(turned(prof, n, 80), '#d9628f', 0, 0, 0, { rough: 0.42, tex: 'grain', texK: 0.7, texS: 0.6, wear: 0, ao: 0, tint: (p, c) => { c.copy(SKIN).lerp(SORE, 0.32 + 0.3 * Math.sin(p.x * 190 + 1.7 * Math.sin(p.z * 140)) * Math.sin(p.z * 170 + p.y * 120)).lerp(DEEP, smooth(clamp01(1 - p.y / 0.03)) * (upper ? 0.95 : 0.6)); } });
    f.torus(R - 0.0002, 0.0021, upper ? '#3d1470' : '#a8406f', 0, 0, 0.0002, { rough: 0.35, ao: 0 }, n, fp ? 4 : 3);
  });
  if (!upper) return;
  // Жилки на затылке века: когда глаз отвернулся, хозяин видит именно его
  if (fp) for (const [a, l] of [[2.5, 1], [3.05, 0.75], [3.5, 1.1], [4.15, 0.8]]) f.hose([0, 1, 2, 3].map((i) => { const e = 1.4 - (i / 3) * 0.85 * l, w = a + Math.sin(i * 2.1 + a * 5) * 0.12 * l, q = R + 0.0004; return [Math.sin(w) * Math.sin(e) * q, Math.cos(e) * q, -Math.cos(w) * Math.sin(e) * q]; }), (t) => 0.0014 * (1 - t * 0.7), '#93306f', { rough: 0.45, tex: 'none', rad: 4, ao: 0 }, 5);
  for (let i = 0, N = fp ? 9 : 5; i < N; i++) { const k = (i / (N - 1)) * 2 - 1, a = k * 1.02, L = 0.0135 + 0.0035 * (1 - k * k), at = (d: number, h: number) => [Math.sin(a * (1 + d * 5)) * (R + 0.0012 + d), h, -Math.cos(a * (1 + d * 5)) * (R + 0.0012 + d)]; f.hose([at(0, 0.0005), at(L * 0.5, -0.0018), at(L, 0.0058)], (t) => 0.0013 * (1 - t * 0.85), '#140a1c', { rough: 0.35, tex: 'none', rad: 3, ao: 0 }, fp ? 4 : 2); }
}
