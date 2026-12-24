/**
 * Скобяная лавка: готовые узлы, из которых собирается правдоподобное железо.
 * Каждый узел лепится лицом в +Z; место и разворот — последним аргументом (см. Forge.at).
 */
import * as THREE from 'three';
import { Forge, GOLD, STEEL, VOID, circle, fillet, type Contour, type Opt, type Spot } from './forge';

const BLACK = '#0b0c12';

// ───────── Крепёж ─────────

const CROSS = (r: number, w: number): Contour => [[w, -r], [w, -w], [r, -w], [r, w], [w, w], [w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w], [-w, -r]];
export type ScrewKind = 'hex' | 'cross' | 'slot' | 'torx';
/** Винт с настоящим шлицем: головка стоит на плоскости z=0. Шестигранник — 82 треугольника, при seg=8 — 62; издалека берите rivet. */
export function screw(f: Forge, r: number, x: number, y: number, z: number, o: Spot & { kind?: ScrewKind; color?: string; h?: number; seg?: number; mat?: Opt } = {}) {
  const h = o.h ?? r * 0.62, k = o.kind ?? 'hex', turn = o.rz ?? (x * 371 + y * 911 + z * 577);
  const hole = k === 'hex' ? circle(r * 0.52, 6) : k === 'slot' ? [[-r * 0.72, -r * 0.13], [r * 0.72, -r * 0.13], [r * 0.72, r * 0.13], [-r * 0.72, r * 0.13]] : k === 'cross' ? CROSS(r * 0.62, r * 0.15) : Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832, q = i & 1 ? r * 0.36 : r * 0.56; return [Math.cos(a) * q, Math.sin(a) * q]; });
  return f.at(x, y, z, { ...o, rz: turn }, () => {
    f.prism(circle(r, o.seg ?? 12), h, o.color ?? '#aeb6c4', 0, 0, h / 2, { ...STEEL, tex: 'none', holes: [hole], bevel: h * 0.35, holeBevel: 0, back: false, ...o.mat });
    f.add(new THREE.PlaneGeometry(r * 1.3, r * 1.3), BLACK, 0, 0, h * 0.25, VOID);
  });
}
/** Заклёпка или винт издалека: просто купол, 18 треугольников. */
export const rivet = (f: Forge, r: number, x: number, y: number, z: number, color = '#aeb6c4', o: Spot & { mat?: Opt } = {}) => f.at(x, y, z, o, () => { f.turned([[0, r * 0.55], [r * 0.7, r * 0.42], [r, 0]], color, 0, 0, 0, { ...STEEL, tex: 'none', ...o.mat }, 6); });
/** Шестигранная гайка с отверстием. */
export const nut = (f: Forge, r: number, h: number, x: number, y: number, z: number, color = '#aeb6c4', o: Spot = {}) => f.at(x, y, z, o, () => { f.prism(circle(r, 6), h, color, 0, 0, h / 2, { ...STEEL, tex: 'none', holes: [circle(r * 0.56, 10)], bevel: h * 0.14, crease: 20 }); });
/** Барашек: головка с накаткой, проточка под пальцы, углубление в торце. */
export function thumbScrew(f: Forge, r: number, h: number, x: number, y: number, z: number, color = '#c9cfda', o: Spot & { seg?: number } = {}) {
  const n = o.seg ?? 14;
  return f.at(x, y, z, o, () => {
    f.turned([[0, h * 0.88], [r * 0.56, h * 0.88], [r * 0.6, h]], color, 0, 0, 0, { ...STEEL, ao: 0.3 }, n);
    f.turned([[r * 0.6, h], [r * 0.9, h], [r, h * 0.9]], color, 0, 0, 0, STEEL, n);
    f.turned([[r, h * 0.9], [r, h * 0.3]], color, 0, 0, 0, { ...STEEL, tex: 'knurl' }, n);
    f.turned([[r, h * 0.3], [r * 0.62, h * 0.18], [r * 0.62, 0]], color, 0, 0, 0, STEEL, n);
  });
}
/** Витая пружина вдоль Z от нуля до h. */
export const spring = (f: Forge, R: number, r: number, h: number, turns: number, color: string, x: number, y: number, z: number, o: Spot & { mat?: Opt } = {}, seg = 9, rad = 5) => f.at(x, y, z, o, () => {
  const n = Math.round(turns * seg); f.hose(Array.from({ length: n + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R, (i / n) * h]; }), r, color, { ...STEEL, tex: 'none', rad, ...o.mat }, n);
});

// ───────── Воздух и тепло ─────────

export interface FanOpt { r: number; hub: number; n?: number; depth?: number; color?: string; blade?: string; ringed?: boolean; sec?: number; seg?: number; sides?: number }
/** Крыльчатка лицом в +Z: крыловидные лопасти, втулка со ступенькой, обод. Наклейку на втулку кладите сами на z = depth·0.55 + 0.0003. */
export function fan(f: Forge, o: FanOpt) {
  const n = o.n ?? 11, d = o.depth ?? 0.014, c = o.color ?? '#2a2f3c', s = o.sides ?? 20, arc = (6.2832 * o.r) / n, h = d * 0.55;
  f.blades({ n, r0: o.hub * 0.92, r1: o.r * (o.ringed ? 0.985 : 1), chord: [o.hub * 0.66, arc * 0.88], pitch: [0.86, 0.5], sweep: 0.42, camber: 0.13, thick: 0.1, sec: o.sec ?? 4, seg: o.seg ?? 3 }, o.blade ?? c, 0, 0, 0, { rough: 0.3, tex: 'none', wear: 0 });
  f.turned([[o.hub * 0.86, h], [o.hub * 0.86, h - 0.0016]], c, 0, 0, 0, { rough: 0.32, ao: 0.3 }, s);
  f.turned(fillet([[o.hub * 0.86, h - 0.0016], [o.hub, h - 0.0016, 0.0022], [o.hub, -d * 0.5]], 1, false), c, 0, 0, 0, { rough: 0.32, wear: 0.2 }, s); f.add(new THREE.CircleGeometry(o.hub * 0.86, s), c, 0, 0, h, { rough: 0.32 });
  // Обод и донышко втулки нужны, только если вентилятор разглядывают вблизи или вынимают.
  if (o.ringed) { f.add(new THREE.CircleGeometry(o.hub, 8), c, 0, 0, -d * 0.5, { rx: Math.PI, rough: 0.5 }); const t = 0.0016, w = d * 0.32; f.turned([[o.r - t, -w], [o.r - t, w], [o.r, w]], c, 0, 0, 0, { rough: 0.35, wear: 0 }, s + 8); }
}
/**
 * Пакет рёбер радиатора вдоль Z вокруг начала координат. Строится только видимая глубина band у открытых сторон,
 * внутри — чернота, поэтому пятьдесят рёбер стоят около тысячи треугольников.
 */
export function fins(f: Forge, w: number, h: number, len: number, n: number, color: string, o: { band?: number; t?: number; sides?: string; mat?: Opt } = {}) {
  const b = Math.min(o.band ?? 0.016, w * 0.45, h * 0.45), t = o.t ?? 0.0012, sides = o.sides ?? 'lrtb', W = w / 2, H = h / 2, g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const quad = (p: number[][], nx: number, ny: number, nz: number) => { const at = pos.length / 3; for (const q of p) { pos.push(...q); nor.push(nx, ny, nz); } const [a, c, d] = p, k = (c[0] - a[0]) * ((d[1] - a[1]) * nz - (d[2] - a[2]) * ny) + (c[1] - a[1]) * ((d[2] - a[2]) * nx - (d[0] - a[0]) * nz) + (c[2] - a[2]) * ((d[0] - a[0]) * ny - (d[1] - a[1]) * nx); k > 0 ? idx.push(at, at + 1, at + 2, at, at + 2, at + 3) : idx.push(at, at + 2, at + 1, at, at + 3, at + 2); };
  const edge: Record<string, [number[], number[], number, number]> = { l: [[-W, -H], [-W, H], -1, 0], t: [[-W, H], [W, H], 0, 1], r: [[W, H], [W, -H], 1, 0], b: [[W, -H], [-W, -H], 0, -1] };
  const inner = ([x, y]: number[]) => [x - Math.sign(x) * b, y - Math.sign(y) * b];
  for (let i = 0; i < n; i++) {
    const z = n > 1 ? (i / (n - 1) - 0.5) * (len - t) : 0;
    for (const s of sides) { const [p, q, nx, ny] = edge[s], a = inner(p), c = inner(q); quad([[...p, z - t / 2], [...p, z + t / 2], [...q, z + t / 2], [...q, z - t / 2]], nx, ny, 0); for (const e of [1, -1]) quad([[...p, z + (e * t) / 2], [...q, z + (e * t) / 2], [...c, z + (e * t) / 2], [...a, z + (e * t) / 2]], 0, 0, e); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const inv = f.pre ? f.pre.clone().invert() : null, v = new THREE.Vector3();
  f.add(g, color, 0, 0, 0, { rough: 0.34, metal: 0.9, tex: 'brushed', texK: 0.5, wear: 0, shade: (p) => { v.copy(p); if (inv) v.applyMatrix4(inv); const d = Math.min(W - Math.abs(v.x), H - Math.abs(v.y)) / b; return Math.min(1, 0.12 + d * 0.95); }, ...o.mat });
  f.box(w - b * 1.8, h - b * 1.8, len - 0.002, 0, BLACK, 0, 0, 0, VOID);
}
/** Вырезы-щели для prism: n штук w×h с шагом step вдоль X (или вдоль Y), наклон skew сдвигает верх. */
export const slots = (n: number, w: number, h: number, step: number, o: { x?: number; y?: number; skew?: number; vertical?: boolean; r?: number; seg?: number } = {}): Contour[] => Array.from({ length: n }, (_, i) => {
  const k = (i - (n - 1) / 2) * step, x = (o.x ?? 0) + (o.vertical ? 0 : k), y = (o.y ?? 0) + (o.vertical ? k : 0), s = (o.skew ?? 0) / 2, r = o.r ?? Math.min(w, h) * 0.45;
  return fillet([[x + w / 2 - s, y - h / 2, r], [x + w / 2 + s, y + h / 2, r], [x - w / 2 + s, y + h / 2, r], [x - w / 2 - s, y - h / 2, r]], o.seg ?? 1);
});
/** Вырезы-соты для prism в прямоугольнике w×h; keep отбрасывает лишние. Скругление вырезов (holeBevel) — меньше половины gap. */
export function honeycomb(w: number, h: number, r: number, gap: number, keep: (x: number, y: number) => boolean = () => true): Contour[] {
  const sx = r * Math.sqrt(3) + gap, sy = sx * 0.866, out: Contour[] = [], cols = Math.floor(w / sx), rows = Math.floor(h / sy);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j & 1); i++) { const x = (i - (cols - 1) / 2 + (j & 1) * 0.5) * sx, y = (j - (rows - 1) / 2) * sy; if (keep(x, y)) out.push(circle(r, 6, x, y, Math.PI / 6)); }
  return out;
}

// ───────── Разъёмы ─────────

export type PortKind = 'dp' | 'hdmi' | 'usb' | 'usbc' | 'rj45';
/** Контуры гнёзд в миллиметрах, центр в нуле. */
const PORTS: Record<PortKind, { shape: number[][]; tongue: [number, number, number, number]; pins: number; color: string }> = {
  dp: { shape: [[8, -2.4, 0.5], [8, 2.4, 0.5], [-8, 2.4, 0.5], [-8, -0.6, 0.4], [-6.2, -2.4, 0.4]], tongue: [0.5, 0.55, 12.6, 1.1], pins: 10, color: '#15161d' },
  hdmi: { shape: [[4.6, -2.75, 0.8], [7, -1, 0.8], [7, 2.75, 0.5], [-7, 2.75, 0.5], [-7, -1, 0.8], [-4.6, -2.75, 0.8]], tongue: [0, 0.5, 11, 1.2], pins: 10, color: '#15161d' },
  usb: { shape: [[6.6, -2.9, 0.4], [6.6, 2.9, 0.4], [-6.6, 2.9, 0.4], [-6.6, -2.9, 0.4]], tongue: [0, 1.1, 11.4, 1.9], pins: 4, color: '#2f7bff' },
  usbc: { shape: [[4.5, -1.6, 1.59], [4.5, 1.6, 1.59], [-4.5, 1.6, 1.59], [-4.5, -1.6, 1.59]], tongue: [0, 0, 6.6, 0.8], pins: 6, color: '#15161d' },
  rj45: { shape: [[6, -4.4, 0.3], [6, 2.4, 0.3], [3.2, 2.4, 0], [3.2, 4.2, 0.3], [-3.2, 4.2, 0.3], [-3.2, 2.4, 0], [-6, 2.4, 0.3], [-6, -4.4, 0.3]], tongue: [0, -3.4, 9.6, 1.2], pins: 8, color: '#15161d' },
};
/** Контур гнезда, увеличенный на pad (мм) и масштаб s: им же вырезают окно в панели. */
export function portHole(kind: PortKind, s: number, pad = 0, x = 0, y = 0, seg = 1): Contour {
  const P = PORTS[kind].shape, w = Math.max(...P.map((p) => p[0])), h = Math.max(...P.map((p) => Math.abs(p[1]))), m = s * 1e-3;
  return fillet(P.map(([a, b, r]) => [x + a * (1 + pad / w) * m, y + b * (1 + pad / h) * m, seg ? (r + pad * 0.6) * m : 0]), seg);
}
/**
 * Гнездо: стальной кожух с отбортовкой, чёрная глубина, язычок с золотыми контактами. Плоскость панели — z=0,
 * s — во сколько раз крупнее настоящего. Окно в панели режьте через portHole(kind, s, 0.5): кожух его перекроет.
 * lite — для вида издалека.
 */
export function port(f: Forge, kind: PortKind, x: number, y: number, z: number, s = 1, o: Spot & { shell?: string; deep?: number; lip?: number; lite?: boolean } = {}) {
  if (o.lite) return f.at(x, y, z, o, () => { f.prism(portHole(kind, s, 0.85, 0, 0, 0), 0.0024, o.shell ?? '#c3c9d4', 0, 0, 0.0004, { ...STEEL, back: false }); f.prism(portHole(kind, s, -0.1, 0, 0, 0), 0.001, BLACK, 0, 0, 0.0014, { ...VOID, back: false }); f.add(new THREE.PlaneGeometry(0.011 * s, 0.0009 * s), '#ffcf4a', 0, 0.0004 * s, 0.0021, GOLD); });
  const p = PORTS[kind], m = s * 1e-3, deep = (o.deep ?? 7) * m, lip = (o.lip ?? 1) * m, [tx, ty, tw, th] = p.tongue;
  return f.at(x, y, z, o, () => {
    f.prism(portHole(kind, s, 0.85), deep + lip, o.shell ?? '#c3c9d4', 0, 0, (lip - deep) / 2, { ...STEEL, rough: 0.22, tex: 'none', holes: [portHole(kind, s)], bevel: 0.24 * m, back: false, wear: 0.2, shade: depthShade(f, 0.05, deep * 0.6) });
    f.add(new THREE.PlaneGeometry(17.4 * m, (kind === 'rj45' ? 9.4 : 6.6) * m), BLACK, 0, 0, -deep + 0.0002, VOID);
    const len = deep * 0.88, front = -deep + len;
    f.box(tw * m, th * m, len, 0, p.color, tx * m, ty * m, front - len / 2, { rough: 0.4, tex: 'none', wear: 0, ao: 0.12 });
    // Контакты огибают передний край язычка, поэтому горят золотом и сверху, и в лоб.
    const n = p.pins, step = (tw * 0.92) / n, side = ty > 0.8 ? -1 : 1, up = (ty + side * th * 0.5) * m + side * 0.00012, g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], idx: number[] = [], w = step * 0.3 * m;
    for (let i = 0; i < n; i++) {
      const cx = (tx + (i - (n - 1) / 2) * step) * m, at = pos.length / 3, e = front + 0.00012, q = th * m * 0.62 * -side;
      pos.push(cx - w, up, e, cx + w, up, e, cx - w, up, e - len * 0.9, cx + w, up, e - len * 0.9, cx - w, up, e, cx + w, up, e, cx - w, up + q, e, cx + w, up + q, e);
      for (let k = 0; k < 4; k++) nor.push(0, side, 0); for (let k = 0; k < 4; k++) nor.push(0, 0, 1);
      const [a, b, c, d] = [at, at + 1, at + 2, at + 3]; side > 0 ? idx.push(a, b, d, a, d, c, a + 4, c + 4, d + 4, a + 4, d + 4, b + 4) : idx.push(a, d, b, a, c, d, a + 4, d + 4, c + 4, a + 4, b + 4, d + 4);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    f.add(g, '#ffcf4a', 0, 0, 0, { ...GOLD, tex: 'none', ao: 0.04 });
  });
}
/** Темнее вглубь узла: у плоскости z=0 почти светло, на глубине deep — чернота. Звать внутри Forge.at. */
export function depthShade(f: Forge, near: number, deep: number) {
  const inv = f.pre ? f.pre.clone().invert() : new THREE.Matrix4(), v = new THREE.Vector3();
  return (p: THREE.Vector3) => { const t = -v.copy(p).applyMatrix4(inv).z / deep; return Math.max(near, Math.min(1, near + t)); };
}

// ───────── Кабели ─────────

export interface CableOpt { braid?: boolean; seg?: number; rad?: number; pace?: (t: number) => number; mat?: Opt }
/** Провод по точкам: в оплётке (braid) или в гладкой изоляции. Петли и провисание задают сами точки. */
export const cable = (f: Forge, pts: number[][], r: number, color: string, o: CableOpt = {}) => f.hose(pts, r, color, { rough: o.braid === false ? 0.45 : 0.72, tex: o.braid === false ? 'none' : 'braid', rad: o.rad ?? 8, pace: o.pace, ...o.mat }, o.seg ?? 18);
/** Термоусадка или гильза на конце провода: короткая муфта вдоль Z от нуля до len. */
export const sleeve = (f: Forge, r: number, len: number, color: string, x: number, y: number, z: number, o: Spot & { mat?: Opt } = {}, seg = 10) => f.at(x, y, z, o, () => { f.turned(fillet([[r * 0.82, len], [r, len * 0.9, r * 0.2], [r, len * 0.1, r * 0.2], [r * 0.82, 0]], 1, false), color, 0, 0, 0, { rough: 0.5, wear: 0.2, ...o.mat }, seg); });
/** Гребёнка: планка, в которой рядком сидят n проводов радиуса r с шагом step; плоскость — XY, провода идут по Z. */
export const comb = (f: Forge, n: number, step: number, r: number, color: string, x: number, y: number, z: number, o: Spot & { rows?: number; mat?: Opt } = {}) => f.at(x, y, z, o, () => {
  const rows = o.rows ?? 1; f.prism(fillet([[(n * step) / 2 + r * 0.5, (-rows * step) / 2 - r * 0.4, r], [(n * step) / 2 + r * 0.5, (rows * step) / 2 + r * 0.4, r], [(-n * step) / 2 - r * 0.5, (rows * step) / 2 + r * 0.4, r], [(-n * step) / 2 - r * 0.5, (-rows * step) / 2 - r * 0.4, r]], 1), r * 1.1, color, 0, 0, 0, { rough: 0.35, bevel: r * 0.2, ...o.mat });
});
/** Нейлоновая стяжка вокруг пучка: лента с овальным сечением пучка w×h, замок и обрезанный хвост. */
export const zipTie = (f: Forge, w: number, h: number, color: string, x: number, y: number, z: number, o: Spot = {}) => f.at(x, y, z, o, () => {
  const t = 0.0011, b = 0.0042, out = fillet([[w / 2 + t, -h / 2 - t, h * 0.5], [w / 2 + t, h / 2 + t, h * 0.5], [-w / 2 - t, h / 2 + t, h * 0.5], [-w / 2 - t, -h / 2 - t, h * 0.5]], 2), inn = fillet([[w / 2, -h / 2, h * 0.48], [w / 2, h / 2, h * 0.48], [-w / 2, h / 2, h * 0.48], [-w / 2, -h / 2, h * 0.48]], 2);
  f.prism(out, b, color, 0, 0, 0, { holes: [inn], rough: 0.35 }); f.box(0.0068, 0.0046, 0.0062, 0.001, color, w * 0.2, h / 2 + 0.0026, 0, { rough: 0.35 }); f.box(0.0036, 0.011, 0.0011, 0, color, w * 0.2, h / 2 + 0.009, 0, { rough: 0.35, rz: -0.3 });
});
/** Многоконтактный разъём питания: колодка с рядами гнёзд, защёлка с насечкой. Провода входят со стороны +Z в точках plugPins; holes — втулки вокруг них. */
export function powerPlug(f: Forge, w: number, h: number, d: number, color: string, x: number, y: number, z: number, o: Spot & { cols?: number; holes?: boolean; mat?: Opt } = {}) {
  const cols = o.cols ?? 6;
  return f.at(x, y, z, o, () => {
    f.box(w, h, d, 0.0018, color, 0, 0, 0, { rough: 0.42, ...o.mat });
    f.box(w + 0.0024, h + 0.0024, d * 0.24, 0.0012, color, 0, 0, -d * 0.36, { rough: 0.42, ...o.mat });
    if (o.holes) for (const [px, py] of plugPins(w, h, cols)) f.turned([[(w / cols) * 0.3, d / 2 + 0.0002], [(w / cols) * 0.4, d / 2 + 0.0012], [(w / cols) * 0.42, d / 2 - 0.001]], color, px, py, 0, { rough: 0.5, wear: 0 }, 8);
    // Защёлка сверху: язычок на ножке с насечкой под ноготь
    f.box(w * 0.26, 0.0022, d * 0.92, 0.0007, color, 0, h / 2 + 0.0038, d * 0.05, { rough: 0.4 }); f.box(w * 0.2, 0.004, d * 0.2, 0, color, 0, h / 2 + 0.0014, -d * 0.18, { rough: 0.4 });
    for (let i = 0; i < 3; i++) f.box(w * 0.22, 0.001, 0.0012, 0, color, 0, h / 2 + 0.0053, d * (0.42 - i * 0.1), { rough: 0.4 });
  });
}
export const plugPins = (w: number, h: number, cols = 6): [number, number][] => [0, 1].flatMap((r) => Array.from({ length: cols }, (_, i): [number, number] => [((i + 0.5) / cols - 0.5) * w * 0.94, (r - 0.5) * h * 0.46]));

// ───────── Украшения ─────────

/** Лампочка в оправе. */
export const led = (f: Forge, r: number, color: string, x: number, y: number, z: number, o: Spot & { power?: number; bezel?: string } = {}) => f.at(x, y, z, o, () => {
  f.turned([[r * 1.05, r * 0.5], [r * 1.35, r * 0.5], [r * 1.5, r * 0.3], [r * 1.5, 0]], o.bezel ?? '#aeb6c4', 0, 0, 0, STEEL, 12);
  f.turned([[0, r * 0.85], [r * 0.55, r * 0.72], [r * 0.9, r * 0.42], [r * 1.05, r * 0.2]], color, 0, 0, 0, { glow: o.power ?? 1.1, rough: 0.15 }, 12);
});
/** Планка Пикатинни вдоль Z: направляющая с зубьями, верх на y = 0.009. */
export function picatinny(f: Forge, len: number, color: string, x: number, y: number, z: number, o: Spot & { mat?: Opt } = {}) {
  const n = Math.max(2, Math.round(len / 0.0135)), step = len / n;
  return f.at(x, y, z, o, () => {
    f.prism([[-0.0055, 0], [0.0055, 0], [0.0055, 0.0036], [-0.0055, 0.0036]], len, color, 0, 0, 0, { ...STEEL, rough: 0.45, ...o.mat });
    for (let i = 0; i < n; i++) f.prism([[-0.0052, 0.0036], [0.0052, 0.0036], [0.0106, 0.0062], [0.0082, 0.009], [-0.0082, 0.009], [-0.0106, 0.0062]], step * 0.58, color, 0, 0, (i - (n - 1) / 2) * step, { ...STEEL, rough: 0.45, bevel: 0.0005, crease: 10, ...o.mat });
  });
}
/** Ряд золотых контактов на текстолите: край платы лицом в +Z, контакты по обеим сторонам. */
export function edgePins(f: Forge, w: number, h: number, t: number, n: number, x: number, y: number, z: number, o: Spot & { board?: string; notch?: number } = {}) {
  return f.at(x, y, z, o, () => {
    const cut = o.notch, r = 0.0016, c: number[][] = [[-w / 2, 0], [-w / 2, h, r], ...(cut === undefined ? [] : [[cut - 0.0022, h, r * 0.5], [cut - 0.0022, h * 0.3, r * 0.6], [cut + 0.0022, h * 0.3, r * 0.6], [cut + 0.0022, h, r * 0.5]]), [w / 2, h, r], [w / 2, 0]];
    f.prism(fillet(c, 1), t, o.board ?? '#0f4a34', 0, 0, 0, { rough: 0.35, tex: 'none' });
    for (let i = 0; i < n; i++) { const px = ((i + 0.5) / n - 0.5) * w * 0.95; if (cut !== undefined && Math.abs(px - cut) < (w / n) * 0.55 + 0.0022) continue; f.box((w / n) * 0.66, h * 0.72, t + 0.0008, 0, '#ffc93d', px, h * 0.54, 0, { ...GOLD, tex: 'brushed', texK: 0.5, wear: 0 }); }
  });
}
