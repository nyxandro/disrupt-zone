/** Один холст на героя: принты, вязка, лампасы. Незакрашенные детали берут точку белого поля и красятся вершинами. */
import * as THREE from 'three';

export interface Region { u0: number; v0: number; u1: number; v1: number }
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

const SIZE = 1024, PAD = 8;
export const WHITE: readonly [number, number] = [8 / SIZE, 1 - 8 / SIZE];

export class Atlas {
  private readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  /** Свободные прямоугольники [x, y, ширина, высота]; угол с белой точкой занят сразу. */
  private free: [number, number, number, number][] = [[PAD, PAD, SIZE - PAD, SIZE - PAD]];
  private readonly used: [number, number, number, number][] = [];
  constructor() {
    this.canvas.width = this.canvas.height = SIZE;
    const g = this.canvas.getContext('2d');
    if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для раскраски героя');
    this.g = g;
    g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE); this.occupy(0, 0, 20, 20);
  }
  add(w: number, h: number, draw: Draw): Region {
    // Берём щель, где рисунок сидит теснее всего.
    let best: [number, number, number, number] | null = null, waste = Infinity;
    for (const r of this.free) { const dx = r[2] - w - PAD, dy = r[3] - h - PAD; if (dx < 0 || dy < 0) continue; const k = Math.min(dx, dy) * 1000 + Math.max(dx, dy); if (k < waste) { waste = k; best = r; } }
    if (!best) throw new Error(`ATLAS_OVERFLOW: рисунок ${w}×${h} не поместился в развёртку героя`);
    const { g } = this, [x, y] = best;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
    this.used.push([x, y, w, h]);
    this.occupy(x, y, w + PAD, h + PAD);
    // Полпикселя внутрь, чтобы на краю не подтекал сосед.
    return { u0: (x + 0.5) / SIZE, u1: (x + w - 0.5) / SIZE, v0: 1 - (y + h - 0.5) / SIZE, v1: 1 - (y + 0.5) / SIZE };
  }
  private occupy(x: number, y: number, w: number, h: number): void {
    const cut: typeof this.free = [];
    for (const [a, b, c, d] of this.free) {
      if (x >= a + c || x + w <= a || y >= b + d || y + h <= b) { cut.push([a, b, c, d]); continue; }
      if (x > a) cut.push([a, b, x - a, d]); if (x + w < a + c) cut.push([x + w, b, a + c - x - w, d]);
      if (y > b) cut.push([a, b, c, y - b]); if (y + h < b + d) cut.push([a, y + h, c, b + d - y - h]);
    }
    this.free = cut.filter((r, i) => !cut.some((q, j) => i !== j && q[0] <= r[0] && q[1] <= r[1] && q[0] + q[2] >= r[0] + r[2] && q[1] + q[3] >= r[1] + r[3] && (j < i || q.some((v, k) => v !== r[k]))));
  }
  texture(): THREE.CanvasTexture {
    // Края растягиваются в поля: вдали уменьшенная картинка не ловит белый фон. Берём их с одного снимка холста: рисовать холст сам в себя — каждый раз его копировать.
    const c = document.createElement('canvas'), { g } = this, m = PAD / 2; c.width = c.height = SIZE; const s = c.getContext('2d'); if (!s) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для раскраски героя'); s.drawImage(this.canvas, 0, 0);
    for (const [x, y, w, h] of this.used) {
      g.drawImage(c, x, y, w, 1, x, y - m, w, m); g.drawImage(c, x, y + h - 1, w, 1, x, y + h, w, m);
      g.drawImage(c, x, y, 1, h, x - m, y, m, h); g.drawImage(c, x + w - 1, y, 1, h, x + w, y, m, h);
    }
    const t = new THREE.CanvasTexture(this.canvas);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
}

export const FONT = '"Arial Black", "Roboto Black", "DejaVu Sans", Arial, sans-serif';
/** Надпись по центру, ужимается под ширину. */
export function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, maxW: number, stroke?: string): void {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = size * 0.18; g.lineJoin = 'round'; g.strokeStyle = stroke; g.strokeText(text, x, y, maxW); }
  g.fillStyle = color; g.fillText(text, x, y, maxW);
}
