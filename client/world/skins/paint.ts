/** Общие приёмы рисования покрытий. */
import type * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import type { Crumb } from './crumbs';
import type { Skin } from './types';

export type G = CanvasRenderingContext2D;
/** Повторяемая случайность: рисунок одинаков при каждой загрузке. */
export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const fill = (g: G, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

const NOISE = 256;
let noise: HTMLCanvasElement | undefined;
/** Зерно поверх рисунка: без него большие плоскости выглядят пластиком. Плитка крапа одна на всех: попиксельный проход по каждой текстуре дорог. */
export function grain(g: G, w: number, h: number, amount: number) {
  if (!noise) {
    const c = (noise = document.createElement('canvas')); c.width = c.height = NOISE;
    const n = c.getContext('2d'); if (!n) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для текстуры');
    const d = n.createImageData(NOISE, NOISE), r = rng(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() * 2 - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.abs(v) * 255; }
    n.putImageData(d, 0, 0);
  }
  g.save(); g.globalAlpha = amount / 255;
  for (let y = 0; y < h; y += NOISE) for (let x = 0; x < w; x += NOISE) g.drawImage(noise, x, y);
  g.restore();
}
/** Мягкие пятна: потёртости и разводы, бесшовно по краям. */
export function blotches(g: G, w: number, h: number, count: number, colors: string[], rMin: number, rMax: number, seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin), c = colors[Math.floor(r() * colors.length)];
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (x + ox + rad < 0 || x + ox - rad > w || y + oy + rad < 0 || y + oy - rad > h) continue;
      const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = q; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
}

/** Ровный цвет с зерном. */
export const plainSkin = (color: string, crumb: Crumb, scale = 2, rough = 0.9): Skin => ({ u: scale, v: scale, rough, flat: true, crumb, map: (): THREE.Texture => canvasTexture(256, 256, (g, w, h) => { fill(g, color, 0, 0, w, h); blotches(g, w, h, 8, ['rgba(255,255,255,.08)', 'rgba(20,10,40,.08)'], 40, 120); grain(g, w, h, 10); }) });
