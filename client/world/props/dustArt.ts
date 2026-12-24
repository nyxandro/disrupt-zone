/** Краска, доски и таблички песчаного города: картинки рисуются по одной и только те, что встретились на карте. */
import * as THREE from 'three';
import { seeded, type Builder, type PartOptions, type Region } from './build';
import * as F from './forms';
import { FAT, block, fill, line, mix, paperMat, picture, whole, type G } from './dustPaint';

export type Tone = 'fresh' | 'worn' | 'dark' | 'grey' | 'teal' | 'green' | 'red' | 'sand';
/** Светлая доска, тёмная доска, щель. */
export const TONES: Record<Tone, readonly [string, string, string]> = {
  fresh: ['#eab36b', '#d39449', '#8a5424'], worn: ['#cf9450', '#b2763a', '#6d4119'], dark: ['#a66c3a', '#87532a', '#4a2b12'], grey: ['#c4b08e', '#a48d69', '#6a573c'],
  teal: ['#3fb4c4', '#2a94a8', '#15586b'], green: ['#6fae5e', '#549145', '#2c5a2a'], red: ['#d4604a', '#b54734', '#6b2015'], sand: ['#efd5a0', '#dcbb7e', '#a37f48'],
};

/** Доски с волокнами, сучками и гвоздями по краям; vertical — стоймя. */
export function planks(g: G, x: number, y: number, w: number, h: number, n: number, tone: Tone, seed: number, o: { vertical?: boolean; nails?: boolean; gap?: number } = {}): void {
  const rnd = seeded(seed * 7 + 3), [a, b, dark] = TONES[tone], gap = o.gap ?? 5;
  g.save(); g.translate(x, y);
  if (o.vertical) { g.transform(0, 1, 1, 0, 0, 0); [w, h] = [h, w]; }
  g.beginPath(); g.rect(0, 0, w, h); g.clip();
  fill(g, dark, 0, 0, w, h);
  const s = h / n;
  for (let i = 0; i < n; i++) {
    const y0 = i * s + gap / 2, hh = s - gap;
    fill(g, mix(a, b, rnd()), 0, y0, w, hh);
    fill(g, 'rgba(255,240,205,.34)', 0, y0, w, Math.max(2, hh * 0.07)); fill(g, 'rgba(60,30,8,.22)', 0, y0 + hh * 0.9, w, hh * 0.1);
    for (let k = 0; k < 4; k++) {
      const yy = y0 + hh * (0.2 + 0.18 * k + rnd() * 0.06), amp = hh * 0.05, x0 = rnd() * w * 0.5, len = w * (0.3 + rnd() * 0.6);
      g.beginPath(); g.moveTo(x0, yy); for (let q = 1; q <= 8; q++) g.lineTo(x0 + (len * q) / 8, yy + Math.sin(q * 1.3 + k + i) * amp);
      g.strokeStyle = dark; g.globalAlpha = 0.3; g.lineWidth = Math.max(1.5, hh * 0.045); g.stroke(); g.globalAlpha = 1;
    }
    if (rnd() > 0.55) { const kx = w * (0.15 + rnd() * 0.7), ky = y0 + hh * 0.5; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(kx, ky, hh * 0.2, hh * 0.13, 0, 0, 7); g.fillStyle = dark; g.fill(); g.globalAlpha = 0.35; g.beginPath(); g.ellipse(kx, ky, hh * 0.36, hh * 0.24, 0, 0, 7); g.lineWidth = 2; g.strokeStyle = dark; g.stroke(); g.globalAlpha = 1; }
    if (o.nails !== false) for (const nx of [w * 0.045, w * 0.955]) for (const ny of [0.28, 0.72]) nail(g, nx, y0 + hh * ny, Math.max(2.5, hh * 0.055));
  }
  g.restore();
}
function nail(g: G, x: number, y: number, r: number) {
  g.beginPath(); g.arc(x, y + r * 0.4, r * 1.25, 0, 7); g.fillStyle = 'rgba(40,18,4,.5)'; g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#5b5148'; g.fill(); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.4, 0, 7); g.fillStyle = '#d8cdbd'; g.fill();
}

const timberArt = (tone: Tone): Region => whole(paperMat(picture(`dust-timber-${tone}`, 512, 64, (g, w, h) => {
  const [a, b, dark] = TONES[tone], rnd = seeded(tone.length * 31 + 5);
  fill(g, mix(a, b, 0.25), 0, 0, w, h);
  for (let i = 0; i < 9; i++) { g.beginPath(); const y = 6 + i * 6.2; g.moveTo(0, y); for (let q = 1; q <= 16; q++) g.lineTo(q * 32, y + Math.sin(q * 0.9 + i * 2.1) * 2.4); g.globalAlpha = 0.16 + rnd() * 0.18; g.strokeStyle = dark; g.lineWidth = 2; g.stroke(); }
  g.globalAlpha = 1;
  // Кромки достаются фаскам: светлая полоса читается как стёртый угол.
  for (const y of [0, h - 7]) fill(g, mix(a, '#ffffff', 0.1), 0, y, w, 7);
  for (const x of [0, w - 8]) fill(g, 'rgba(50,24,6,.3)', x, 0, 8, h);
  for (const x of [22, w - 22]) for (const y of [21, 43]) nail(g, x, y, 4.5);
}), 0.78));

/** Брус вдоль X со снятыми рёбрами: на каждой широкой грани одна и та же полоса дерева с гвоздями. */
const timberForm = (l: number, h: number, d: number, c: number, ends: boolean) => F.form(`timber${[l, h, d, c].map((v) => v.toFixed(3))}${ends}`, () => {
  const H = h / 2, D = d / 2, k = Math.min(c, H * 0.8, D * 0.8), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const ring: [number, number][] = [[H - k, D], [H, D - k], [H, -D + k], [H - k, -D], [-H + k, -D], [-H, -D + k], [-H, D - k], [-H + k, D]];
  for (let i = 0; i < 8; i++) {
    const [y0, z0] = ring[i]!, [y1, z1] = ring[(i + 1) % 8]!, ny = -(z1 - z0), nz = y1 - y0, q = Math.hypot(ny, nz), wide = i % 2 === 1, base = pos.length / 3;
    const v0 = wide ? 0.11 : 0.01, v1 = wide ? 0.89 : 0.09;
    for (const [x, u] of [[-l / 2, 0.002], [l / 2, 0.998]] as const) { pos.push(x, y0, z0, x, y1, z1); nor.push(0, ny / q, nz / q, 0, ny / q, nz / q); uv.push(u, v0, u, v1); }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  if (ends) for (const s of [-1, 1]) {
    const base = pos.length / 3;
    for (const [y, z] of ring) { pos.push((s * l) / 2, y, z); nor.push(s, 0, 0); uv.push(0.5 + z * 0.1, 0.5 + (y / h) * 0.7); }
    for (let i = 1; i < 7; i++) if (s > 0) idx.push(base, base + i + 1, base + i); else idx.push(base, base + i, base + i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // Обход контура зависит от выбора осей: сверяем первую грань с её нормалью и при нужде переворачиваем всё.
  const P = g.attributes.position!, A = new THREE.Vector3().fromBufferAttribute(P, idx[0]!), B = new THREE.Vector3().fromBufferAttribute(P, idx[1]!), C = new THREE.Vector3().fromBufferAttribute(P, idx[2]!);
  if (B.sub(A).cross(C.sub(A)).dot(new THREE.Vector3(nor[0], nor[1], nor[2])) < 0) for (let i = 0; i < 48; i += 3) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; }
  g.setIndex(idx);
  return g;
});
export interface TimberOptions extends PartOptions { ends?: boolean }
/** Брус длиной l вдоль X. */
export const timber = (b: Builder, tone: Tone, l: number, h: number, d: number, x: number, y: number, z: number, o: TimberOptions = {}) =>
  b.art(timberForm(l, h, d, o.c ?? 0.014, o.ends ?? true), timberArt(tone), x, y, z, o);
/** Стойка: тот же брус, поставленный вертикально. */
export const post = (b: Builder, tone: Tone, h: number, w: number, d: number, x: number, y: number, z: number, o: TimberOptions = {}) =>
  timber(b, tone, h, w, d, x, y, z, { ...o, r: [0, 0, Math.PI / 2] });

/** Щит из досок как картинка. */
export const boardsArt = (tone: Tone, n: number, seed: number, w = 256, h = 256, vertical = false): Region =>
  whole(paperMat(picture(`dust-boards-${tone}-${n}-${seed}-${w}x${h}-${vertical}`, w, h, (g) => planks(g, 0, 0, w, h, n, tone, seed, { vertical })), 0.8));

/** Трафарет: буквы с перемычками, краска местами стёрлась до дерева. */
export function stencil(g: G, lines: string[], x: number, y: number, w: number, h: number, color = '#3a2010', wear = 1): void {
  const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
  const s = c.getContext('2d');
  if (!s) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для трафарета');
  block(s, lines, 0, 0, w, h, { color, font: FAT });
  s.globalCompositeOperation = 'destination-out';
  const rnd = seeded(lines.join('').length * 13 + Math.round(w));
  for (let i = 0; i < 46 * wear; i++) { s.globalAlpha = 0.35 + rnd() * 0.4; s.fillRect(rnd() * w, rnd() * h, 8 + rnd() * 34, 1.5 + rnd() * 1.6); }
  g.globalAlpha = 0.93; g.drawImage(c, x, y); g.globalAlpha = 1;
}

/** Табличка: фон, кант, крупные строки. */
export const plaque = (key: string, w: number, h: number, bg: string, lines: string[], ink: string, edge?: string, extra?: (g: G) => void): Region => whole(paperMat(picture(`dust-plaque-${key}`, w, h, (g) => {
  fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, h - 12); }
  block(g, lines, 16, 10, w - 32, h - 20, { color: ink }); extra?.(g);
}), 0.62));

/** Значок «верх»: две стрелки и черта. */
export const upArrows = (c: string) => (g: G) => {
  for (const x of [-42, 42]) { line(g, [[x, 60], [x, -20]], c, 22); line(g, [[x - 34, -18], [x + 34, -18], [x, -84]], c, 4, true, c); }
  line(g, [[-90, 86], [90, 86]], c, 18);
};
/** Микросхема с ножками: главный узор базара. */
export const chip = (body: string, leg: string, eye = leg) => (g: G) => {
  for (let i = -2; i <= 2; i++) { line(g, [[-92, i * 27], [92, i * 27]], leg, 11); line(g, [[i * 27, -92], [i * 27, 92]], leg, 11); }
  g.beginPath(); g.roundRect(-70, -70, 140, 140, 12); g.fillStyle = body; g.fill();
  g.beginPath(); g.roundRect(-38, -38, 76, 76, 8); g.fillStyle = eye; g.fill(); g.beginPath(); g.arc(-52, -52, 7, 0, 7); g.fill();
};
