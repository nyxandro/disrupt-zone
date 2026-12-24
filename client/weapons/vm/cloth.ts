/**
 * Рукава и голые предплечья: труба вдоль руки. Складки заданы списком и лепят сразу и сетку, и рельеф,
 * вязка и нити добавляются поверх в каждой точке текстуры. Угол u: 0 — снизу, 0.25 — тыл, 0.5 — сторона большого пальца.
 */
import * as THREE from 'three';
import { ArmBuilder, CLOTH, HARD, SKIN } from './builder';
import { Paint, dice } from './paint';
import { BONE, curve, TEX } from './shape';
import { rgba } from './skinPaint';

export const FX0 = 1024, FW = 1024;
/** Место на текстуре: угол и метры от запястья. За локтем раскладка идёт зеркально, поэтому стыка нет. */
export const foreV = (z: number) => 8 + (z < 0.335 ? z : 0.67 - z) * 2960;
export const forePx = (u: number, z: number): [number, number] => [FX0 + u * FW, foreV(z)];
const ELBOW = 0.33;

export const foreBind = (p: THREE.Vector3): number[] => {
  const s = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const w = 1 - s(-0.01, 0.03, p.z), e = s(ELBOW - 0.055, ELBOW + 0.055, p.z);
  return w > 0.004 ? [BONE.fore, 1 - w, BONE.wrist, w] : e < 0.004 ? [BONE.fore, 1] : e < 0.5 ? [BONE.fore, 1 - e * 2, BONE.elbow, e * 2] : [BONE.elbow, 2 - e * 2, BONE.upper, e * 2 - 1];
};
/** Деталь на предплечье без изгиба: часы, повязка, наклейка. */
export const onFore = () => [BONE.fore, 1];

// ───────── Складки ─────────
interface Wrinkle { u: number; z: number; turn: number; len: number; w: number; h: number; arch: number }
export class Folds {
  private n = 256; private f = new Float32Array(256 * 256); readonly list: Wrinkle[] = [];
  /** soft — ширина складок; amp — высота, м; tight — сколько мелких поперечных сборок у манжеты. */
  constructor(seed: number, o: { amp: number; soft: number; count: number; cuff: number; gather?: number; /** Где ткань лежит гладко под нашивкой: угол, место и полуоси. */ calm?: readonly [number, number, number, number] }) {
    const r = dice(seed), N = this.n, R = 0.046;
    for (let i = 0; i < o.count; i++) {
      const k = i / o.count, near = k < 0.5; // половина складок собрана у манжеты, остальные стекают к локтю по косой
      const z = near ? o.cuff + 0.012 + (k * 2) * 0.075 + r() * 0.012 : 0.13 + (k - 0.5) * 0.36 + r() * 0.03;
      this.list.push({ u: r(), z, turn: (r() - 0.5) * (near ? 0.55 : 1.3), len: (near ? 0.075 : 0.06) * (0.6 + r() * 0.7), w: o.soft * (0.75 + r() * 0.6), h: o.amp * (near ? 1 : 0.8) * (0.6 + r() * 0.6), arch: (r() - 0.5) * 9 });
    }
    const f = this.f, SPAN = 0.34;
    // Каждая складка обходит только своё место: гребень с крутым нижним скатом и ложбина под ним
    for (const w of this.list) {
      const c = Math.cos(w.turn), s = Math.sin(w.turn), m = w.len + 0.03;
      for (let y = Math.max(0, Math.ceil(((w.z - m) / SPAN) * (N - 1))), y1 = Math.min(N - 1, ((w.z + m) / SPAN) * (N - 1)); y <= y1; y++) {
        const dz = (y / (N - 1)) * SPAN - w.z;
        for (let x = 0; x < N; x++) {
          let du = x / N - w.u; du -= Math.round(du); const dx = du * R * 6.283, along = dx * c + dz * s, e = 1 - (along / w.len) ** 2; if (e <= 0) continue;
          const q = (-dx * s + dz * c - w.arch * along * along) / w.w; if (q > 4 || q < -5.6) continue;
          f[y * N + x] += w.h * e * e * (Math.exp(-q * q * (q < 0 ? 2.2 : 0.9)) - 0.55 * Math.exp(-((q + 1.7) ** 2)));
        }
      }
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, z = (y / (N - 1)) * SPAN; let h = f[y * N + x];
      if (o.gather) { const k = Math.exp(-(((z - o.cuff - 0.004) / 0.02) ** 2) * (z < o.cuff ? 9 : 1)); h += k * o.gather * (Math.sin(u * 6.283 * 17 + Math.sin(u * 25) * 1.4) + 0.5 * Math.sin(u * 6.283 * 29 + 1)); }
      h += o.amp * 0.35 * Math.sin(u * 6.283 * 2 + z * 40 + seed) * Math.sin(z * 55 + u * 6.283);
      if (o.calm) { const [cu, cz, ru, rz] = o.calm, q = Math.max(Math.abs(u - cu) / ru, Math.abs(z - cz) / rz); h *= Math.max(0.12, Math.min(1, (q - 0.8) / 0.5)); }
      f[y * N + x] = h;
    }
  }
  at(u: number, z: number) {
    const N = this.n, x = (((u % 1) + 1) % 1) * N, y = Math.max(0, Math.min(N - 1.001, ((z < 0.335 ? z : 0.67 - z) / 0.34) * (N - 1))), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i1 = (i + 1) % N, f = this.f;
    return (f[j * N + (i % N)] * (1 - a) + f[j * N + i1] * a) * (1 - b) + (f[(j + 1) * N + (i % N)] * (1 - a) + f[(j + 1) * N + i1] * a) * b;
  }
  /** Сглаженный рельеф для текстуры: сразу строка точек. */
  paint(p: Paint, z0: number, z1: number, shade: number, dark = '#1a1020') {
    const y0 = Math.round(foreV(z0)), y1 = rim(z1), w = FW, img = document.createElement('canvas'); img.width = 256; img.height = 256;
    const g = img.getContext('2d')!, d = g.createImageData(256, 256), c = new THREE.Color(dark).convertLinearToSRGB(), top = 1 / (shade * 0.0028);
    for (let i = 0; i < 65536; i++) { const h = this.f[i], k = h * top; d.data[i * 4] = k > 0 ? 255 : c.r * 255; d.data[i * 4 + 1] = k > 0 ? 250 : c.g * 255; d.data[i * 4 + 2] = k > 0 ? 240 : c.b * 255; d.data[i * 4 + 3] = Math.min(110, Math.abs(k) * (k > 0 ? 26 : 95)); }
    g.putImageData(d, 0, 0); p.g.save(); p.g.beginPath(); p.g.rect(FX0, y0, w, y1 - y0); p.g.clip(); p.g.drawImage(img, FX0, foreV(0), w, 0.34 * 2960); p.g.restore();
    // Растягиваем сетку складок по строкам: четыре точки текстуры на клетку
    const row = new Float32Array(257), n = this.n, f = this.f;
    for (let y = y0; y < Math.min(y1, TEX.h); y++) {
      const v = Math.max(0, Math.min(n - 1.001, ((y - 8) / 2960 / 0.34) * (n - 1))), j = Math.floor(v), b = v - j; for (let i = 0; i <= n; i++) { const k = i % n; row[i] = f[j * n + k] * (1 - b) + f[(j + 1) * n + k] * b; }
      for (let i = 0, o = y * TEX.w + FX0; i < n; i++) { const a = row[i], d = (row[i + 1] - a) / 4; p.h[o++] += a; p.h[o++] += a + d; p.h[o++] += a + d * 2; p.h[o++] += a + d * 3; }
    }
  }
}

// ───────── Нити ─────────
export type Weave = (x: number, y: number) => number;
const tile = (w: number, h: number, f: (x: number, y: number) => number): Weave => { const t = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = f(x + 0.5, y + 0.5); return (x, y) => t[(y % h) * w + (x % w)]; };
/** Петля лицевой глади: 16×12 точек, две наклонные дольки «галочкой». */
export const STITCH = { w: 16, h: 12 } as const;
export const knit = (deep: number): Weave => tile(STITCH.w, STITCH.h, (x, y) => {
  let m = 0;
  for (const s of [0, 1]) for (const o of [-12, 0, 12]) { const lx = s ? 16 - x : x, dx = lx - 4.1, dy = y - 6 - o, c = 0.86, n = 0.5, a = (dx * n + dy * c) / 7.4, b = (dx * c - dy * n) / 3.7, q = a * a + b * b; if (q < 1) m = Math.max(m, Math.sqrt(1 - q)); }
  return deep * m;
});
export const rib = (period: number, deep: number): Weave => tile(period, 4, (x, y) => { const s = Math.abs(Math.sin((x / period) * Math.PI)); return deep * (s ** 0.55 + 0.12 * Math.sin((y / 4) * 6.283) * s); });
export const twill = (deep: number): Weave => tile(8, 8, (x, y) => deep * (0.5 + 0.5 * Math.sin(((x + y) / 4) * 6.283)));
export const poplin = (deep: number): Weave => tile(4, 4, (x, y) => deep * Math.sin((x / 4) * 6.283) * Math.sin((y / 4) * 6.283));
export const fleece = (deep: number, seed = 3): Weave => { const r = dice(seed); return tile(128, 128, () => deep * (r() + r() - 1)); };

/** Нижний край куска; кусок до локтя тянется до самого края холста: наискось видеокарта подглядывает и туда. */
const rim = (z: number) => (z >= 0.335 ? TEX.h : Math.round(foreV(z)));
export function weave(p: Paint, z0: number, z1: number, w: Weave, rough: number) {
  const y0 = Math.round(foreV(z0)), y1 = rim(z1); p.field(FX0, y0, FW, y1 - y0, (x, y) => w(x, y0 + y), rough);
}
/** Залить кусок рукава; крайние куски — до самого края холста, чтобы вдали не проступал чужой цвет. */
export function dye(p: Paint, z0: number, z1: number, color: string) { const a = z0 <= 0 ? 0 : foreV(z0), b = rim(z1); p.g.fillStyle = color; p.g.fillRect(FX0 - 1, a, FW + 1, b - a); }
/** Строчка: утопленный шов и стежки поперёк рукава. */
export function stitches(p: Paint, z: number, color: string, dash = 9, gap = 5, deep = 0.00035) {
  const y = foreV(z), g = p.g; p.field(FX0, Math.round(y) - 4, FW, 9, (_x, j) => -deep * Math.exp(-(((j - 4) / 2.2) ** 2)));
  g.save(); g.strokeStyle = color; g.lineWidth = 2.4; g.setLineDash([dash, gap]); g.beginPath(); g.moveTo(FX0, y); g.lineTo(FX0 + FW, y); g.stroke(); g.restore();
  p.field(FX0, Math.round(y) - 2, FW, 5, (x, j) => ((x % (dash + gap)) < dash ? deep * 1.2 * Math.exp(-(((j - 2) / 1.5) ** 2)) : 0));
}
/** Продольный шов по нижней стороне и на выбранном угле. */
export function seam(p: Paint, u: number, z0: number, z1: number, color: string) {
  const [x, a] = forePx(u, z0), b = foreV(z1); p.groove([[x, a], [x, b]], 2, 0.0005, 0);
  const g = p.g; g.save(); g.strokeStyle = rgba(color, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke(); g.restore();
}

// ───────── Сетка ─────────
export interface Row { z: number; r: number; /** Где брать картинку, если не на своём месте: изнанка манжеты. */ v?: number; ao?: number; fold?: number }
/** Труба по строкам от запястья к плечу. flat — толщина к ширине. */
export function tube(b: ArmBuilder, rows: readonly Row[], o: { seg?: number; flat?: number; folds?: Folds; /** Свой цвет вместо картинки. */ tint?: readonly [number, number, number]; off?: readonly [number, number] } = {}) {
  const n = o.seg ?? 18, from = b.count, tri = b.triangles, P = new THREE.Vector3(), T = new THREE.Vector3(), flat = o.flat ?? 0.9, [ox, oy] = o.off ?? [0, 0];
  for (const r of rows) for (let i = 0; i <= n; i++) {
    const u = i / n, a = u * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a), h = o.folds && r.fold !== 0 ? o.folds.at(u, r.z) * (r.fold ?? 1) : 0, R = r.r + h;
    P.set(s * R * flat + ox, c * R + oy, r.z); T.set(-c * flat, s, 0).normalize();
    b.vertex(P, T, 1, (FX0 + u * FW) / TEX.w, foreV(r.v ?? r.z) / TEX.h, o.tint ? HARD : CLOTH, foreBind(P), r.ao ?? 1, 1, o.tint ? 0.85 : 1, o.tint);
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = from + j * (n + 1) + i, d = a + n + 1; b.idx.push(a, a + 1, d, a + 1, d + 1, d); }
  b.smooth(from, tri);
}

/** Голое предплечье: подхватывает последнее кольцо кисти и тянется до рукава футболки. */
export function bareFore(b: ArmBuilder, ring: { from: number; n: number; z: number; v0: number; tri0: number }, half: (z: number) => readonly [number, number], end: number, chart: { u0: number; u1: number } = { u0: 0, u1: 1 }, zs: readonly number[] = [0.075, 0.11, 0.15, 0.19, 0.235, 0.28, 0.31, 0.335, 0.365, 0.41]) {
  const pts = Array.from({ length: ring.n }, (_, i) => new THREE.Vector3(b.pos[(ring.from + i) * 3], b.pos[(ring.from + i) * 3 + 1], b.pos[(ring.from + i) * 3 + 2]));
  const [hx, hy] = half(ring.z), ang = pts.map((q) => { const a = Math.atan2(q.x / hx, -q.y / hy) / (Math.PI * 2); return { a: a < 0 ? a + 1 : a, q }; }).sort((x, y) => x.a - y.a);
  const list = [...ang, { a: ang[0].a + 1, q: ang[0].q }], n = list.length, from = b.count, P = new THREE.Vector3(), T = new THREE.Vector3();
  for (const z of [ring.z, ...zs.filter((v) => v > ring.z + 0.008 && v < end), end]) for (const e of list) {
    const a = e.a * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a), [x, y] = half(z);
    if (z === ring.z) P.copy(e.q); else P.set(s * x, c * y, z);
    T.set(-c * x, s * y, 0).normalize();
    b.vertex(P, T, 1, (FX0 + (chart.u0 + (chart.u1 - chart.u0) * e.a) * FW) / TEX.w, foreV(z) / TEX.h, SKIN, foreBind(P), 1, 1);
  }
  const rows = (b.count - from) / n;
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < n; i++) { const a = from + j * n + i, d = a + n; b.idx.push(a, a + 1, d, a + 1, d + 1, d); }
  b.smooth(ring.v0, ring.tri0); // вместе с кистью: на запястье не остаётся шва
}
export const profile = (x: readonly (readonly [number, number])[], y: readonly (readonly [number, number])[]) => { const a = curve(x), c = curve(y); return (z: number) => [a(z), c(z)] as const; };
