/** Кисти ар-деко: заливки, веера, лучи, прожилки, золото с бликом. */
import type { G } from '../../../world/skins/paint';
import { fill, rng } from '../../../world/skins/paint';

export const TAU = Math.PI * 2;
export const disc = (g: G, c: string | CanvasGradient, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const ring = (g: G, c: string, x: number, y: number, r: number, w: number, a0 = 0, a1 = 7) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
export const box = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const lin = (g: G, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) q.addColorStop(k, c); return q; };
/** Полированное золото поперёк полосы: тёмный край, вспышка, тёплая тень. */
export const goldV = (g: G, y: number, h: number) => lin(g, 0, y, 0, y + h, [[0, '#8a5a1c'], [0.18, '#ffe9a8'], [0.4, '#f3bf50'], [0.7, '#d1922c'], [1, '#7a4a14']]);
export const goldH = (g: G, x: number, w: number) => lin(g, x, 0, x + w, 0, [[0, '#8a5a1c'], [0.2, '#ffe9a8'], [0.45, '#f3bf50'], [0.75, '#d1922c'], [1, '#7a4a14']]);
export const bandH = (g: G, y: number, h: number, w: number) => { g.fillStyle = goldV(g, y, h); g.fillRect(0, y, w, h); };
export const bandV = (g: G, x: number, w: number, y: number, h: number) => { g.fillStyle = goldH(g, x, w); g.fillRect(x, y, w, h); };
/** Веер-ракушка: главный узор ар-деко. Центр внизу, радиус r, n лепестков. */
export function shell(g: G, x: number, y: number, r: number, n: number, bg: string, gold: string, w: number) {
  g.save(); g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.closePath(); g.fillStyle = bg; g.fill(); g.clip();
  g.strokeStyle = gold; g.lineWidth = w;
  for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  for (const k of [0.2, 0.62, 0.8]) { g.beginPath(); g.arc(x, y, r * k, Math.PI, TAU); g.stroke(); }
  g.restore(); g.strokeStyle = gold; g.lineWidth = w * 1.8; g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.stroke();
}
/** Прожилки мрамора, бесшовно по краям. */
export function veins(g: G, w: number, h: number, n: number, colors: readonly string[], seed: number, thick = 3) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = r() * TAU, c = colors[Math.floor(r() * colors.length)], lw = 0.8 + r() * thick;
    g.globalAlpha = 0.3 + r() * 0.5; g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round';
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const s = rng(i * 53 + seed * 7); let px = x + ox, py = y + oy, q = a; g.beginPath(); g.moveTo(px, py);
      for (let k = 0; k < 11; k++) { q += (s() - 0.5) * 1.25; px += Math.cos(q) * w * 0.05; py += Math.sin(q) * h * 0.05; g.lineTo(px, py); }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
export const seams = (g: G, w: number, h: number, nx: number, ny: number, dark: string, light: string, t = 3) => {
  for (let i = 0; i < nx; i++) { fill(g, dark, (i * w) / nx, 0, t, h); fill(g, light, (i * w) / nx + t, 0, t * 0.6, h); }
  for (let i = 0; i < ny; i++) { fill(g, dark, 0, (i * h) / ny, w, t); fill(g, light, 0, (i * h) / ny + t, w, t * 0.6); }
};
/** Золотая звезда-роза ветров. */
export function star(g: G, x: number, y: number, r: number, n: number, a: string, b: string) {
  for (let i = 0; i < n; i++) for (const [s, c] of [[-1, a], [1, b]] as const) { const p = (i / n) * TAU, q = p + (s * Math.PI) / n; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(p) * r, y - Math.cos(p) * r); g.lineTo(x + Math.sin(q) * r * 0.36, y - Math.cos(q) * r * 0.36); g.fill(); }
}
