/** Рисование на холсте: подгонка текста под рамку при любом наборе шрифтов и маленькие картинки. */
import { canvasTexture, mat } from '../../gfx/kit';
import type { Region } from './build';
import * as THREE from 'three';

export type G = CanvasRenderingContext2D;
export const FAT = '"Arial Black", "Segoe UI Black", Impact, "Ubuntu Sans", "DejaVu Sans", Arial, sans-serif';
export const SANS = '"Segoe UI", "Helvetica Neue", "Ubuntu Sans", "DejaVu Sans", Arial, sans-serif';
export const MONO = 'Consolas, Menlo, "Ubuntu Sans Mono", "DejaVu Sans Mono", monospace';
export const HAND = '"Segoe Print", "Comic Sans MS", "Marker Felt", "Chalkboard SE", Ubuntu, "DejaVu Sans", cursive';

export interface TextOptions {
  size: number; color?: string; font?: string; weight?: number; align?: 'left' | 'center' | 'right';
  max?: number; stroke?: string; strokeW?: number; lead?: number; italic?: boolean;
}
const setFont = (g: G, o: TextOptions, size: number) => { g.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 900} ${size}px ${o.font ?? FAT}`; };

/** Строка с центром по вертикали в y; если шире max — кегль уменьшается. Возвращает итоговый кегль. */
export function text(g: G, s: string, x: number, y: number, o: TextOptions): number {
  let size = o.size;
  setFont(g, o, size);
  // Запасные шрифты бывают тоньше Arial Black: плакатному начертанию добавляем обводку своим же цветом.
  const fat = !o.stroke && (o.weight ?? 900) >= 900 && (o.font ?? FAT) === FAT ? 0.035 : 0;
  if (o.max) { const w = g.measureText(s).width + (o.strokeW ?? 0) + size * fat; if (w > o.max) { size *= o.max / w; setFont(g, o, size); } }
  g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.strokeW ?? 6; g.strokeText(s, x, y); }
  g.fillStyle = o.color ?? '#fff'; g.fillText(s, x, y);
  if (fat) { g.lineJoin = 'round'; g.strokeStyle = g.fillStyle; g.lineWidth = size * fat; g.strokeText(s, x, y); }
  return size;
}

/** Несколько строк одним кеглем, целиком внутри рамки. */
export function block(g: G, lines: string[], x: number, y: number, w: number, h: number, o: Partial<TextOptions> = {}): number {
  const lead = o.lead ?? 1.12, opt = { ...o, size: Math.min(o.size ?? 1000, h / (lines.length * lead)) };
  setFont(g, opt, opt.size);
  const widest = Math.max(...lines.map((l) => g.measureText(l).width)) + (o.strokeW ?? 0);
  if (widest > w) opt.size *= w / widest;
  const step = opt.size * lead, top = y + h / 2 - (step * (lines.length - 1)) / 2, al = o.align ?? 'center';
  lines.forEach((l, i) => text(g, l, al === 'left' ? x : al === 'right' ? x + w : x + w / 2, top + i * step, opt));
  return opt.size;
}

export function rr(g: G, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, lw = 4) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
export const fill = (g: G, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export function dot(g: G, x: number, y: number, r: number, c: string, stroke?: string, lw = 4) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = c; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
export function line(g: G, pts: readonly (readonly [number, number])[], c: string, w: number, close = false, fillC?: string) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath();
  if (fillC) { g.fillStyle = fillC; g.fill(); }
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = w; if (w) g.stroke();
}
/** Рисунок в своей системе координат: центр (0,0), радиус около 100. */
export function icon(g: G, x: number, y: number, r: number, draw: (g: G) => void, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(r / 100, r / 100); draw(g); g.restore();
}
export function rays(g: G, x: number, y: number, n: number, a: string, b: string, w: number, h: number) {
  fill(g, a, 0, 0, w, h); g.fillStyle = b;
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, d = Math.PI / n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * 1500, y + Math.sin(t) * 1500); g.lineTo(x + Math.cos(t + d) * 1500, y + Math.sin(t + d) * 1500); g.fill(); }
}

const INK = '#1b1a2b';
export type Mood = 'ok' | 'evil' | 'sad' | 'dead' | 'love' | 'shh';
export const robot = (body = '#e9eef2', eye = '#22d3ee', mood: Mood = 'ok') => (g: G) => {
  line(g, [[0, -70], [0, -98]], INK, 9); dot(g, 0, -100, 12, '#ff3b47', INK, 7);
  rr(g, -100, -22, 22, 48, 8, '#9aa6b8', INK, 7); rr(g, 78, -22, 22, 48, 8, '#9aa6b8', INK, 7);
  rr(g, -82, -72, 164, 150, 34, body, INK, 9); rr(g, -62, -46, 124, 78, 22, INK);
  for (const s of [-1, 1]) {
    if (mood === 'dead') { line(g, [[s * 30 - 13, -20], [s * 30 + 13, 6]], eye, 9); line(g, [[s * 30 + 13, -20], [s * 30 - 13, 6]], eye, 9); }
    else if (mood === 'love') icon(g, s * 30, -8, 20, heart(eye, eye));
    else {
      dot(g, s * 30, -7, 15, eye); dot(g, s * 30 - 5, -12, 5, '#fff');
      if (mood === 'evil') line(g, [[s * 50, -40], [s * 12, -22]], INK, 14);
      if (mood === 'sad') line(g, [[s * 50, -20], [s * 14, -36]], INK, 14);
    }
  }
  g.beginPath(); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round';
  if (mood === 'sad' || mood === 'dead') g.arc(0, 74, 22, Math.PI * 1.2, Math.PI * 1.8);
  else if (mood === 'shh') g.arc(0, 54, 7, 0, 7);
  else g.arc(0, 40, 24, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
};
export const heart = (c = '#ff3b47', edge = INK) => (g: G) => {
  g.beginPath(); g.moveTo(0, 90); g.bezierCurveTo(-150, -10, -80, -120, 0, -45); g.bezierCurveTo(80, -120, 150, -10, 0, 90);
  g.fillStyle = c; g.fill(); g.strokeStyle = edge; g.lineWidth = 9; g.stroke();
};
export const flame = (a = '#ff6b35', b = '#ffd23f') => (g: G) => {
  for (const [c, k] of [[a, 1], [b, 0.58]] as const) {
    g.save(); g.translate(0, 90 * (1 - k)); g.scale(k, k);
    g.beginPath(); g.moveTo(0, 95); g.bezierCurveTo(-95, 95, -85, 5, -45, -25); g.bezierCurveTo(-48, 10, -20, 10, -20, -10); g.bezierCurveTo(-30, -60, 5, -80, 10, -105); g.bezierCurveTo(25, -60, 85, -20, 70, 40); g.bezierCurveTo(65, 80, 35, 95, 0, 95);
    g.fillStyle = c; g.fill(); if (k === 1) { g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); } g.restore();
  }
};
export const mug = (c = '#ff6b35') => (g: G) => {
  g.strokeStyle = INK; g.lineWidth = 26; g.beginPath(); g.arc(62, 20, 32, -1.6, 1.6); g.stroke();
  g.strokeStyle = c; g.lineWidth = 10; g.stroke();
  rr(g, -70, -40, 130, 125, 20, c, INK, 9); rr(g, -58, -40, 106, 20, 8, '#5a3018');
  for (const x of [-35, -5, 25]) { g.beginPath(); g.moveTo(x, -55); g.bezierCurveTo(x - 18, -70, x + 18, -82, x, -100); g.strokeStyle = '#fff'; g.lineWidth = 8; g.stroke(); }
};
export const cat = (c = '#f2a65a', mood: 'ok' | 'hang' = 'ok') => (g: G) => {
  line(g, [[-62, -30], [-66, -92], [-20, -62]], INK, 8, true, c); line(g, [[62, -30], [66, -92], [20, -62]], INK, 8, true, c);
  g.beginPath(); g.ellipse(0, 0, 78, 66, 0, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
  for (const s of [-1, 1]) {
    if (mood === 'hang') { dot(g, s * 30, -12, 20, '#fff', INK, 6); dot(g, s * 30, -8, 8, INK); }
    else { dot(g, s * 30, -8, 11, INK); dot(g, s * 30 - 4, -12, 4, '#fff'); }
    for (const y of [16, 28]) line(g, [[s * 44, y], [s * 98, y - 8 + (y - 16)]], INK, 5);
  }
  line(g, [[-8, 12], [8, 12], [0, 21]], INK, 4, true, '#ff4fa3');
  g.beginPath(); g.lineWidth = 6; g.strokeStyle = INK;
  if (mood === 'hang') g.arc(0, 40, 9, 0, 7); else { g.arc(-10, 26, 10, 0, 3.1); g.moveTo(20, 26); g.arc(10, 26, 10, 0, 3.1); }
  g.stroke();
};
export const duck = (g: G) => {
  g.beginPath(); g.ellipse(8, 40, 82, 50, 0, 0, 7); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
  line(g, [[-88, -28], [-50, -42], [-50, -14]], INK, 8, true, '#ff6b35'); dot(g, -18, -35, 50, '#ffd23f', INK, 9);
  g.fillStyle = '#ffd23f'; g.fillRect(-40, -5, 60, 40); dot(g, -30, -45, 9, INK);
  g.beginPath(); g.ellipse(30, 40, 34, 20, -0.3, 0, 7); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
};
export const bug = (g: G) => {
  for (const s of [-1, 1]) for (const y of [-25, 15, 50]) line(g, [[s * 40, y], [s * 78, y - 12], [s * 92, y + 14]], INK, 9);
  dot(g, 0, -62, 30, INK); for (const s of [-1, 1]) line(g, [[s * 12, -85], [s * 32, -106]], INK, 7);
  g.beginPath(); g.ellipse(0, 18, 56, 72, 0, 0, 7); g.fillStyle = '#ff3b47'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
  line(g, [[0, -52], [0, 88]], INK, 8); for (const [x, y] of [[-28, -8], [28, -8], [-26, 40], [26, 40]] as const) dot(g, x, y, 12, INK);
  for (const s of [-1, 1]) dot(g, s * 11, -66, 8, '#fff');
};
export const server = (c = '#3a3d4d') => (g: G) => {
  for (const y of [-80, -25, 30]) { rr(g, -85, y, 170, 48, 10, c, INK, 9); dot(g, -58, y + 24, 9, '#ff3b47'); dot(g, -32, y + 24, 9, '#7cff5b'); rr(g, 0, y + 17, 66, 14, 6, '#9aa6b8'); }
};
export const skull = (g: G) => {
  dot(g, 0, -20, 74, '#fff', INK, 9); rr(g, -40, 28, 80, 52, 12, '#fff', INK, 9); fill(g, '#fff', -34, 20, 68, 24);
  for (const s of [-1, 1]) dot(g, s * 30, -14, 20, INK); line(g, [[0, 10], [-9, 26], [9, 26]], INK, 2, true, INK);
  for (const x of [-16, 0, 16]) line(g, [[x, 52], [x, 74]], INK, 6);
};
export const poop = (g: G) => {
  g.fillStyle = '#8a5a34'; g.strokeStyle = INK; g.lineWidth = 9;
  for (const [y, w, h] of [[58, 88, 34], [14, 64, 32], [-28, 40, 30], [-66, 16, 22]] as const) { g.beginPath(); g.ellipse(0, y, w, h, 0, 0, 7); g.stroke(); g.fill(); }
  for (const s of [-1, 1]) { dot(g, s * 26, 6, 17, '#fff'); dot(g, s * 24, 9, 8, INK); }
  g.beginPath(); g.arc(0, 38, 26, 0.2, 2.94); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
};
/** Кулак с поднятым указательным пальцем, остриём вверх. */
export const finger = (skin = '#f0c8a4', sleeve = '#ff3b47') => (g: G) => {
  rr(g, -46, 62, 92, 60, 8, sleeve, INK, 9);
  rr(g, -20, -110, 36, 120, 18, skin, INK, 9); rr(g, -52, -20, 104, 88, 26, skin, INK, 9); fill(g, skin, -15, -24, 26, 26);
  for (const x of [12, 34]) line(g, [[x, -8], [x, 24]], INK, 6); line(g, [[-50, 26], [-8, 14], [-8, 34]], INK, 7);
};

// ───────────── Материалы картинок ─────────────

/** Бумага и пластик: освещается сценой. */
export const paperMat = (t: THREE.Texture, rough = 0.6) => mat('#ffffff', { map: t, rough });

const lit = new Map<string, THREE.MeshStandardMaterial>();
/** Экран: картинка светится сама. Почти чёрный «металл» не ловит блики, иначе лампы затягивают экран серой плёнкой. */
export function screenMat(t: THREE.Texture, k = 1): THREE.MeshStandardMaterial {
  const key = `${t.uuid}|${k}`;
  let m = lit.get(key);
  if (!m) {
    m = mat('#050609', { rough: 0.5, metal: 1 }).clone();
    m.emissive.set('#ffffff'); m.emissiveMap = t; m.emissiveIntensity = k;
    lit.set(key, m);
  }
  return m;
}

export const whole = (m: THREE.Material): Region => ({ mat: m, u0: 0, v0: 0, u1: 1, v1: 1 });

const pictures = new Map<string, THREE.CanvasTexture>();
export function picture(key: string, w: number, h: number, draw: (g: G, w: number, h: number) => void, read = false): THREE.CanvasTexture {
  let t = pictures.get(key);
  if (!t) { t = canvasTexture(w, h, draw, read); pictures.set(key, t); }
  return t;
}

// ───────────── Общие анимации текстур ─────────────

/**
 * Экраны, бегущие строки и огоньки шевелятся сдвигом общей текстуры, а не отдельными мешами: геометрия остаётся
 * неподвижной и склеивается. Тикает одна общая функция, сколько бы предметов её ни вызвало за кадр.
 */
const tickers: ((t: number) => void)[] = [];
let lastTick = -1;
export const onTick = (fn: (t: number) => void) => { tickers.push(fn); };
export function tickShared(_dt: number, t: number): void {
  if (t === lastTick) return;
  lastTick = t;
  for (const f of tickers) f(t);
}
