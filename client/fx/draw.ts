/** Рисовальные приёмы, общие для атласов частиц и следов. Всё в «наклеечном» стиле: плотный цвет и тёмный контур. */
export type G = CanvasRenderingContext2D;
export const INK = '#1b1a2b';
export const FONT = '"Arial Black", "Segoe UI Black", "Roboto Black", Impact, sans-serif';
export const TAU = Math.PI * 2;

/** Повторяемая случайность: атлас каждый раз получается одинаковым. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function radial(g: G, x: number, y: number, r: number, stops: readonly (readonly [number, string])[]): void {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [k, c] of stops) gr.addColorStop(k, c);
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}

export function starPath(g: G, x: number, y: number, n: number, r0: number, r1: number, rot = -Math.PI / 2, jitter?: () => number): void {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = (i % 2 ? r1 : r0) * (jitter ? 0.75 + jitter() * 0.35 : 1);
    const a = rot + (i * Math.PI) / n;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

/** Заливка с чернильным контуром: контур рисуется под заливкой, чтобы форма не худела. */
export function inked(g: G, fill: string | CanvasGradient, line = 8, ink: string = INK): void {
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = line; g.strokeStyle = ink; g.stroke();
  g.fillStyle = fill; g.fill();
}

/** Неровная клякса: гладкая замкнутая кривая вокруг центра. */
export function blobPath(g: G, x: number, y: number, r: number, bumps: number, wobble: number, rnd: () => number): void {
  const px: number[] = [], py: number[] = [];
  for (let i = 0; i < bumps; i++) {
    const a = (i / bumps) * TAU, k = r * (1 - wobble + rnd() * wobble);
    px.push(x + Math.cos(a) * k); py.push(y + Math.sin(a) * k);
  }
  g.beginPath();
  for (let i = 0; i < bumps; i++) {
    const j = (i + 1) % bumps;
    const mx = (px[i] + px[j]) / 2, my = (py[i] + py[j]) / 2;
    if (i === 0) g.moveTo((px[bumps - 1] + px[0]) / 2, (py[bumps - 1] + py[0]) / 2);
    g.quadraticCurveTo(px[i], py[i], mx, my);
  }
  g.closePath();
}

/** Комиксная надпись, вписанная в прямоугольник. */
export function word(g: G, w: number, h: number, text: string, fill: string, tilt = 0, ink: string = INK): void {
  g.save();
  g.translate(w / 2, h / 2); g.rotate(tilt);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let size = h * 0.7;
  g.font = `900 ${size}px ${FONT}`;
  size *= Math.min(1, (w * 0.88) / g.measureText(text).width);
  g.font = `900 ${size}px ${FONT}`;
  g.lineWidth = size * 0.3; g.strokeStyle = ink; g.strokeText(text, 0, size * 0.04);
  g.lineWidth = size * 0.12; g.strokeStyle = '#ffffff'; g.strokeText(text, 0, size * 0.04);
  g.fillStyle = fill; g.fillText(text, 0, size * 0.04);
  g.restore();
}

/** Мультяшная ладонь: пальцев столько, сколько нагенерировалось. */
export function hand(g: G, x: number, y: number, r: number, fingers: number, skin: string, line: number): void {
  const spread = Math.min(2.7, 0.42 * fingers);
  const finger = (i: number) => {
    const a = -Math.PI / 2 - spread / 2 + (spread * i) / (fingers - 1);
    const len = r * (1.75 + 0.35 * Math.sin(i * 2.1 + 0.6));
    g.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
  };
  g.lineCap = 'round';
  for (const [lw, c] of [[r * 0.42 + line * 2, INK], [r * 0.42, skin]] as const) {
    g.beginPath();
    for (let i = 0; i < fingers; i++) finger(i);
    g.lineWidth = lw; g.strokeStyle = c; g.stroke();
    g.beginPath(); g.ellipse(x, y, r * 0.86 + (c === INK ? line : 0), r * 0.8 + (c === INK ? line : 0), 0, 0, TAU);
    g.fillStyle = c; g.fill();
  }
  g.strokeStyle = 'rgba(120,50,30,.55)'; g.lineWidth = line * 0.7;
  g.beginPath(); g.arc(x - r * 0.1, y + r * 0.2, r * 0.45, -2.6, -0.7); g.stroke();
}

/** Сборщик атласа: раскладывает рисунки полками и помнит, где что лежит. */
export interface AtlasOut<K extends string> {
  canvas: HTMLCanvasElement;
  /** u, v левого нижнего угла и размер в долях текстуры. */
  rects: Float32Array;
  index: Record<K, number>;
  aspect: Float32Array;
}
export type Sprite = readonly [w: number, h: number, draw: (g: G, w: number, h: number) => void];

export function packAtlas<K extends string>(size: number, sprites: Record<K, Sprite>): AtlasOut<K> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для атласа эффектов');
  const names = Object.keys(sprites) as K[];
  const order = [...names].sort((a, b) => sprites[b][1] - sprites[a][1]);
  const rects = new Float32Array(names.length * 4), aspect = new Float32Array(names.length);
  const index = {} as Record<K, number>;
  names.forEach((n, i) => { index[n] = i; });
  const pad = 6;
  let x = pad, y = pad, row = 0;
  for (const n of order) {
    const [w, h, draw] = sprites[n];
    if (x + w + pad > size) { x = pad; y += row + pad * 2; row = 0; }
    if (y + h + pad > size) throw new Error(`FX_ATLAS_OVERFLOW: рисунок «${n}» не поместился в атлас ${size}×${size}`);
    row = Math.max(row, h);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.translate(x, y);
    draw(g, w, h);
    g.restore();
    const i = index[n];
    rects.set([x / size, 1 - (y + h) / size, w / size, h / size], i * 4);
    aspect[i] = w / h;
    x += w + pad * 2;
  }
  return { canvas, rects, index, aspect };
}
