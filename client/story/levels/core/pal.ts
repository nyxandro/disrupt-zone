/** Краски ядра и общие приёмы. Мир чёрно-белый; красное — директор и опасность; цветное — только краденые воспоминания. */
import * as THREE from 'three';
import { Builder, instantiate, type Region } from '../../../world/props/build';
import { FAT, HAND, MONO, SANS, block, fill, paperMat, picture, rr, text, whole, type G } from '../../../world/props/paint';

export const P = {
  ink: '#0d0e14', coal: '#191b24', slate: '#2b2e3b', steel: '#6d7284', ash: '#a4a9b8', pale: '#ced2dd', white: '#f3f5fa', red: '#ff2138', blood: '#a50f24', wine: '#4d0914',
  // воспоминания
  pink: '#ff8fbe', rose: '#ff5f9e', mint: '#8fe8cf', cream: '#fff0dc', gold: '#f2b84b', aqua: '#22e2f5', navy: '#1f2f7c', lime: '#a9e23a', violet: '#8a3ff0', coral: '#ff7a5b', magenta: '#ff4fc0', wood: '#a5573a', brick: '#c23a44', ice: '#cfe2ff', night: '#2b3168', sun: '#ffc928', marble: '#fff6ea', sky: '#8fc4ff',
} as const;
export const LIT = { red: 3.2, white: 2.4 } as const;

/** Бумажная картинка: освещается сценой, рисуется один раз на ключ. Светящиеся экраны — в screens.ts, одним листом. */
export const paper = (key: string, w: number, h: number, draw: (g: G, w: number, h: number) => void, rough = 0.7): Region => whole(paperMat(picture(`core-${key}`, w, h, draw), rough));
export { FAT, HAND, MONO, SANS, block, fill, rr, text };
export type { G };

/** Собрать модель сразу в группу: для декораций и своих механизмов. */
export function build(height: number, base: number, make: (b: Builder) => void): THREE.Group { const b = new Builder(height, base); make(b); return instantiate(b.bake()); }
export const seeded = (seed: number) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };

/** Одно время на все шейдеры уровня: ставит живость. */
export const TIME = { value: 0 };
export const HASH = /* glsl */`
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/** Знак 4×6 точек: из далека неотличим от буквы. */
float glyph(vec2 cell, vec2 f, float seed){ vec2 q = floor(f * vec2(5., 7.)); if (q.x > 3. || q.y > 5. || q.x < 0. || q.y < 0.) return 0.; q.x = abs(q.x - 1.5) > 1. && h21(cell + 9.7) > .5 ? 3. - q.x : q.x; return step(.48, h21(q + cell * 7.13 + seed)); }
/** Водопад символов: p.x — столбцы, p.y — строки вниз. */
vec2 rain(vec2 p, float t, float dense){ vec2 c = floor(p); float s = h11(c.x * 1.7 + 3.), v = 3. + s * 9., len = 9. + h11(c.x + 41.) * 22., y = mod(c.y + t * v + s * 190., len * dense), k = 1. - y / len; float g = glyph(c, fract(p), floor(t * (1. + s * 3.) + h21(c) * 9.)); return vec2(g * max(0., k) * max(0., k), g * step(y, 1.)); }
`;

/** Рамка окна операционной системы: заголовок, крестик, поле. Основа для ошибок, табличек и воспоминаний. */
export function windowArt(g: G, w: number, h: number, title: string, o: { bar?: string; body?: string; ink?: string } = {}): { x: number; y: number; w: number; h: number } {
  const bar = Math.round(Math.min(h * 0.17, w * 0.12));
  fill(g, '#050609', 0, 0, w, h); rr(g, 4, 4, w - 8, h - 8, 10, o.body ?? '#e8eaf1'); fill(g, o.bar ?? '#15161e', 4, 4, w - 8, bar);
  text(g, title, bar * 0.4, bar * 0.54, { size: bar * 0.56, color: o.ink ?? '#fff', align: 'left', font: SANS, weight: 800, max: w - bar * 3.6 });
  for (let i = 0; i < 3; i++) { const x = w - 4 - bar * (3 - i) * 0.98; if (i === 2) fill(g, P.red, x, 4, bar * 0.98, bar); g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, bar * 0.08); const cx = x + bar * 0.49, cy = 4 + bar / 2, r = bar * 0.18; g.beginPath(); if (i === 0) { g.moveTo(cx - r, cy + r); g.lineTo(cx + r, cy + r); } else if (i === 1) g.rect(cx - r, cy - r, r * 2, r * 2); else { g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r); g.moveTo(cx + r, cy - r); g.lineTo(cx - r, cy + r); } g.stroke(); }
  return { x: 12, y: bar + 10, w: w - 24, h: h - bar - 22 };
}
/** Знак беды: красный кружок с крестом или жёсткий треугольник. */
export function badge(g: G, x: number, y: number, r: number, kind: 'x' | '!' | '?'): void {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  if (kind === '!') { g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 1.02, r * 0.82); g.lineTo(-r * 1.02, r * 0.82); g.closePath(); g.fillStyle = '#0d0e14'; g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = P.red; g.stroke(); text(g, '!', 0, r * 0.26, { size: r * 1.05, color: '#fff' }); }
  else { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = kind === 'x' ? P.red : '#15161e'; g.fill(); if (kind === '?') text(g, '?', 0, r * 0.06, { size: r * 1.35, color: '#fff' }); else { g.strokeStyle = '#fff'; g.lineWidth = r * 0.26; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * 0.4, -r * 0.4); g.lineTo(r * 0.4, r * 0.4); g.moveTo(r * 0.4, -r * 0.4); g.lineTo(-r * 0.4, r * 0.4); g.stroke(); } }
  g.restore();
}
export function button(g: G, x: number, y: number, w: number, h: number, s: string, hot = false): void { rr(g, x, y, w, h, h * 0.18, hot ? P.red : '#fbfcff', hot ? '#7a0a1a' : '#15161e', Math.max(3, h * 0.07)); text(g, s, x + w / 2, y + h * 0.54, { size: h * 0.5, color: hot ? '#fff' : '#15161e', max: w * 0.86 }); }
