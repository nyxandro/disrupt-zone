/**
 * Холст руки: цвет рисуется обычным 2D-холстом, рельеф — высотами в метрах, из которых получаются уклоны для света.
 * Рельеф, цвет и тени в складках ложатся в одни и те же точки, поэтому складка и темнее, и глубже одновременно.
 */
import * as THREE from 'three';
import { SLOPE } from './armMat';
import { TEX, type Digit } from './shape';

const W = TEX.w, H = TEX.h;
export type Px = readonly [number, number];

export class Paint {
  readonly g: CanvasRenderingContext2D;
  readonly h = new Float32Array(W * H);
  /** Шероховатость 0..255. */
  readonly r = new Uint8Array(W * H);
  private canvas: HTMLCanvasElement; private near = new Float32Array(0); private along = new Float32Array(0);
  constructor(base: string, rough: number) {
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H;
    const g = this.canvas.getContext('2d', { willReadFrequently: false }); if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для рук');
    this.g = g; g.fillStyle = base; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    this.r.fill(Math.round(rough * 255));
  }

  /** Рисовать в координатах пальца, метры: x — поперёк, y — вдоль. */
  onDigit(d: Digit, palm: boolean, draw: (g: CanvasRenderingContext2D) => void) {
    const g = this.g, off = palm ? TEX.palm : 0, k = TEX.ppm, [ox, oy] = d.px(0, 0), [wx, wy] = d.px(0, 1), [tx, ty] = d.px(1, 0);
    g.save(); g.beginPath();
    if (d.plan.thumb) g.rect(off, TEX.thumbY, TEX.palm, H - TEX.thumbY); else g.rect(off, 0, TEX.palm, TEX.thumbY);
    g.clip(); g.transform(wx - ox, wy - oy, tx - ox, ty - oy, ox + off, oy); g.lineWidth = 1 / k; draw(g); g.restore();
  }

  /** Борозда (глубина > 0) или валик (< 0) вдоль ломаной; ширина — в точках, концы сходят на нет. */
  groove(pts: readonly Px[], width: number, depth: number, taper = 0.25) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, total = 0; const len = [0];
    pts.forEach(([x, y], i) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); if (i) len.push(total += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1])); });
    const m = width * 2.6, mm = m * m, ax = Math.max(0, Math.floor(x0 - m)), ay = Math.max(0, Math.floor(y0 - m)), bx = Math.min(W - 1, Math.ceil(x1 + m)), by = Math.min(H - 1, Math.ceil(y1 + m)), w = bx - ax + 1, n = w * (by - ay + 1);
    if (w <= 0 || n <= 0) return;
    if (this.near.length < n) { this.near = new Float32Array(n); this.along = new Float32Array(n); }
    const near = this.near, along = this.along; near.fill(mm, 0, n);
    // Каждый отрезок обходит только свою окрестность: длинная кривая не платит за пустой прямоугольник вокруг себя
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1], [qx, qy] = pts[i], dx = qx - px, dy = qy - py, l = dx * dx + dy * dy || 1, root = Math.sqrt(l);
      for (let y = Math.max(ay, Math.floor(Math.min(py, qy) - m)); y <= Math.min(by, Math.max(py, qy) + m); y++) for (let x = Math.max(ax, Math.floor(Math.min(px, qx) - m)), o = (y - ay) * w + x - ax; x <= Math.min(bx, Math.max(px, qx) + m); x++, o++) {
        let k = ((x - px) * dx + (y - py) * dy) / l; k = k < 0 ? 0 : k > 1 ? 1 : k; const ex = x - px - dx * k, ey = y - py - dy * k, d = ex * ex + ey * ey;
        if (d < near[o]) { near[o] = d; along[o] = (len[i - 1] + root * k) / (total || 1); }
      }
    }
    const soft = -1 / (width * width);
    for (let y = ay, o = 0; y <= by; y++) for (let x = ax, i = y * W + ax; x <= bx; x++, i++, o++) if (near[o] < mm) { const at = along[o], e = taper > 0 ? Math.min(1, at / taper, (1 - at) / taper) : 1; this.h[i] -= depth * e * (2 - e) * Math.exp(near[o] * soft); }
  }
  /** Холмик (высота > 0) или ямка: эллипс с поворотом. */
  bump(cx: number, cy: number, rx: number, ry: number, height: number, turn = 0) {
    const m = Math.max(rx, ry) * 2.2, c = Math.cos(turn), s = Math.sin(turn);
    for (let y = Math.max(0, Math.floor(cy - m)); y <= Math.min(H - 1, cy + m); y++) for (let x = Math.max(0, Math.floor(cx - m)); x <= Math.min(W - 1, cx + m); x++) {
      const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, q = u * u + v * v; if (q < 5) this.h[y * W + x] += height * Math.exp(-q);
    }
  }
  /** Пройти прямоугольник поточечно: f возвращает добавку высоты; rough — новая шероховатость всего куска. */
  field(x0: number, y0: number, w: number, h: number, f: ((x: number, y: number) => number) | null, rough?: number) {
    for (let y = Math.max(0, -y0); y < h && y0 + y < H; y++) { const i = (y0 + y) * W + x0; if (f) for (let x = 0; x < w; x++) this.h[i + x] += f(x, y); if (rough !== undefined) this.r.fill(rough * 255, i, i + w); }
  }
  roughEllipse(cx: number, cy: number, rx: number, ry: number, v: number, turn = 0) {
    const m = Math.max(rx, ry), c = Math.cos(turn), s = Math.sin(turn);
    for (let y = Math.max(0, Math.floor(cy - m)); y <= Math.min(H - 1, cy + m); y++) for (let x = Math.max(0, Math.floor(cx - m)); x <= Math.min(W - 1, cx + m); x++) { const dx = x - cx, dy = y - cy; if (Math.abs((dx * c + dy * s) / rx) ** 3 + Math.abs((-dx * s + dy * c) / ry) ** 3 < 1) this.r[y * W + x] = v * 255; }
  }

  bake(): { tint: THREE.Texture; relief: THREE.Texture; dispose(): void } {
    const tint = new THREE.CanvasTexture(this.canvas); tint.colorSpace = THREE.SRGBColorSpace;
    // Один проход по двум миллионам точек: крайние четыре точки берут соседей с зажатым шагом, середина — без проверок
    const out = new Uint8Array(W * H * 4), h = this.h, rough = this.r, k = (TEX.ppm / 2 / SLOPE) * 127;
    const run = (y: number, x0: number, x1: number, l: number, r: number, l4: number, r4: number) => {
      const up = y ? -W : 0, dn = y < H - 1 ? W : 0, up4 = y > 3 ? -W * 4 : 0, dn4 = y < H - 4 ? W * 4 : 0;
      for (let i = y * W + x0, end = y * W + x1, o = i * 4; i < end; i++, o += 4) {
        const dx = (h[i + r] - h[i + l]) * k, dy = (h[i + dn] - h[i + up]) * k, a = 255 - ((h[i + r4] + h[i + l4] + h[i + dn4] + h[i + up4]) * 0.25 - h[i]) * 9e5;
        out[o] = dx > 127 ? 255 : dx < -127 ? 1 : 128 + dx; out[o + 1] = dy > 127 ? 255 : dy < -127 ? 1 : 128 + dy; out[o + 2] = rough[i]; out[o + 3] = a > 255 ? 255 : a < 104 ? 104 : a;
      }
    };
    for (let y = 0; y < H; y++) {
      run(y, 0, 1, 0, 1, 0, 4); run(y, 1, 4, -1, 1, 0, 4); run(y, 4, W - 4, -1, 1, -4, 4); run(y, W - 4, W - 1, -1, 1, -4, 0); run(y, W - 1, W, -1, 0, -4, 0);
    }
    const relief = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
    for (const t of [tint, relief] as THREE.Texture[]) { t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; }
    return { tint, relief, dispose() { tint.dispose(); relief.dispose(); } };
  }
}
/** Повторяемый случай: руки одного героя одинаковы в каждом бою. */
export const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
