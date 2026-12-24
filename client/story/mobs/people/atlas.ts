/** Один холст на вид моба: принты, бейджи, зубы. Незакрашенные детали берут точку белого поля и красятся вершинами. */
import * as THREE from 'three';

export interface Region { u0: number; v0: number; u1: number; v1: number }
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

const SIZE = 1024, PAD = 8, STEP = 8;
export const WHITE: readonly [number, number] = [8 / SIZE, 1 - 8 / SIZE];

export class Atlas {
  private readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  /** Докуда сверху занят каждый столбец шириной STEP: рисунки разной высоты встают без дыр. Угол оставлен белым. */
  private readonly sky: number[] = Array.from({ length: SIZE / STEP }, (_, i) => (i < 3 ? 24 : PAD));
  constructor() {
    this.canvas.width = this.canvas.height = SIZE;
    const g = this.canvas.getContext('2d');
    if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для раскраски моба');
    this.g = g;
    g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE);
  }
  add(w: number, h: number, draw: Draw): Region {
    const { g, sky } = this, n = Math.ceil((w + PAD) / STEP);
    let x = 0, y = Infinity;
    for (let i = 1; i + n <= sky.length; i++) { const top = Math.max(...sky.slice(i, i + n)); if (top < y) { y = top; x = i * STEP; } }
    if (y + h > SIZE) throw new Error(`MOB_ATLAS_OVERFLOW: рисунок ${w}×${h} не поместился на холст моба`);
    sky.fill(y + h + PAD, x / STEP, x / STEP + n);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
    // Края растягиваются в поля: вдали уменьшенная картинка не ловит белый фон.
    const c = this.canvas, m = PAD / 2;
    g.drawImage(c, x, y, w, 1, x, y - m, w, m); g.drawImage(c, x, y + h - 1, w, 1, x, y + h, w, m);
    g.drawImage(c, x, y, 1, h, x - m, y, m, h); g.drawImage(c, x + w - 1, y, 1, h, x + w, y, m, h);
    // Полпикселя внутрь, чтобы на краю не подтекал сосед.
    return { u0: (x + 0.5) / SIZE, u1: (x + w - 0.5) / SIZE, v0: 1 - (y + h - 0.5) / SIZE, v1: 1 - (y + 0.5) / SIZE };
  }
  texture(): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(this.canvas);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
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
