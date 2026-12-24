/** Рисунки разлитого кофе. Цвета вшиты: тёмный край, карамельная пенка и блик одной краской не получить. */
import { TAU, blobPath, seeded, type G, type Sprite } from './draw';

const RIM = '#32150a', BODY = '#6c3d1e', DEEP = '#4f2a13', CREMA = '#b87439', SHINE = '#f6dcb8';

/** Вытянутый язык от центра с круглой каплей на конце. */
function tongue(g: G, a: number, from: number, to: number, neck: number, tip: number): void {
  g.save(); g.rotate(a);
  g.beginPath(); g.moveTo(from, -neck * 2.6);
  g.quadraticCurveTo(from + (to - from) * 0.35, -neck, to, -neck * 0.8); g.lineTo(to, neck * 0.8);
  g.quadraticCurveTo(from + (to - from) * 0.35, neck, from, neck * 2.6); g.closePath();
  g.moveTo(to + tip, 0); g.arc(to, 0, tip, 0, TAU);
  g.restore();
}

/** Клякса во весь квадрат n×n: тело, языки, капли-спутники. */
export function coffeeSplat(g: G, n: number, seed: number): void {
  const k = n / 512, r = seeded(seed);
  g.translate(n / 2, n / 2); g.scale(k, k);
  const count = 18, rays = Array.from({ length: count }, (_, i) => {
    const long = r() < 0.5;
    return { a: (i / count) * TAU + (r() - 0.5) * 0.42, to: long ? 184 + r() * 42 : 118 + r() * 48, neck: 4 + r() * 9, tip: long ? 6 + r() * 9 : 9 + r() * 15 };
  });
  const dots = Array.from({ length: 52 }, () => {
    const ray = rays[(r() * rays.length) | 0], near = r() < 0.6, d = near ? ray.to + 24 + r() * 26 : 150 + r() * 96;
    return { a: near ? ray.a + (r() - 0.5) * 0.09 : r() * TAU, d: Math.min(246, d), w: 2.5 + r() * r() * 12, long: 1 + r() * 0.9 };
  });
  const body = () => blobPath(g, 0, 0, 160, 15, 0.32, seeded(seed + 5));
  // Один и тот же контур дважды: толстой тёмной обводкой и поверх неё цветом — получается ободок подсохшего кофе.
  for (const [line, fill] of [[15, RIM], [0, BODY]] as const) {
    g.fillStyle = g.strokeStyle = fill; g.lineWidth = line; g.lineJoin = 'round';
    const ink = () => { if (line) g.stroke(); g.fill(); };
    for (const y of rays) { tongue(g, y.a, 84, y.to, y.neck, y.tip); ink(); }
    body(); ink();
    g.lineWidth = line * 0.5;
    for (const d of dots) { g.beginPath(); g.ellipse(Math.cos(d.a) * d.d, Math.sin(d.a) * d.d, Math.min(d.w * d.long, 250 - d.d), d.w, d.a, 0, TAU); ink(); }
  }
  g.save(); body(); g.clip();
  g.filter = `blur(${10 * k}px)`; g.lineWidth = 24; g.globalAlpha = 0.7; g.strokeStyle = DEEP; body(); g.stroke();
  g.filter = `blur(${4 * k}px)`; g.lineCap = 'round'; g.strokeStyle = CREMA;
  // Разводы пенки закручены, будто кофе ещё крутится в кружке
  for (let i = 0; i < 3; i++) { const a = r() * TAU; g.globalAlpha = 0.75; g.lineWidth = 9 + r() * 9; g.beginPath(); for (let j = 0; j <= 16; j++) { const q = a + j * 0.16, d = 34 + i * 26 + j * 1.6; g.lineTo(Math.cos(q) * d, Math.sin(q) * d * 0.9); } g.stroke(); }
  g.filter = 'none'; g.restore();
  g.globalAlpha = 0.85; g.fillStyle = SHINE;
  for (const [x, y, w, h, a] of [[-58, -68, 32, 9, -0.75], [-88, -24, 11, 6, -1.3], [44, -82, 13, 5, 0.45]] as const) { g.beginPath(); g.ellipse(x, y, w, h, a, 0, TAU); g.fill(); }
  g.fillStyle = CREMA;
  for (const y of rays) if (y.tip > 11) { g.beginPath(); g.arc(Math.cos(y.a) * y.to - y.tip * 0.3, Math.sin(y.a) * y.to - y.tip * 0.35, y.tip * 0.28, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}

/** Подтёки: растут сверху вниз, верхний край прячется под кляксой. */
export const coffeeRuns: Sprite = [256, 256, (g, _w, h) => {
  const r = seeded(23), runs = [18, 50, 84, 112, 147, 178, 214, 240].map((x, i) => ({ x, len: h * (0.36 + r() * 0.58) - (i % 2 ? 0 : 36), k: 4 + r() * 5 }));
  for (const [line, fill] of [[7, RIM], [0, BODY]] as const) {
    g.fillStyle = g.strokeStyle = fill; g.lineWidth = line; g.lineJoin = 'round';
    for (const { x, len, k } of runs) {
      const y = Math.min(h - k * 2 - 6, len);
      g.beginPath(); g.moveTo(x - k * 1.5, -10); g.quadraticCurveTo(x - k * 0.5, y * 0.4, x - k * 0.75, y);
      g.bezierCurveTo(x - k * 1.7, y + k * 1.9, x + k * 1.7, y + k * 1.9, x + k * 0.75, y); g.quadraticCurveTo(x + k * 0.5, y * 0.4, x + k * 1.5, -10);
      if (line) g.stroke();
      g.fill();
    }
  }
  g.fillStyle = CREMA;
  for (const { x, len, k } of runs) { g.beginPath(); g.ellipse(x - k * 0.4, Math.min(h - k * 2 - 6, len) + k * 0.2, k * 0.28, k * 0.5, 0, 0, TAU); g.fill(); }
}];

/** Летящий комок кофе: неровный, с бликом. */
export const coffeeGlob = (seed: number): Sprite => [128, 128, (g) => {
  const path = () => blobPath(g, 64, 64, 50, 7, 0.38, seeded(seed)), r = seeded(seed + 9);
  g.fillStyle = g.strokeStyle = RIM; g.lineWidth = 9; path(); g.stroke(); g.fillStyle = BODY; g.fill();
  g.save(); path(); g.clip(); g.fillStyle = CREMA; g.globalAlpha = 0.8; g.filter = 'blur(4px)'; g.beginPath(); g.ellipse(52, 50, 24, 17, -0.6, 0, TAU); g.fill(); g.restore();
  g.fillStyle = SHINE; g.beginPath(); g.ellipse(48, 42, 11, 5, -0.7, 0, TAU); g.fill();
  g.fillStyle = BODY; for (let i = 0; i < 3; i++) { const a = r() * TAU; g.beginPath(); g.arc(64 + Math.cos(a) * 55, 64 + Math.sin(a) * 55, 3 + r() * 3, 0, TAU); g.fill(); }
}];

/** Струйка всплеска: толстая голова справа (туда летит), хвост рвётся на капли. */
export const coffeeJet: Sprite = [256, 64, (g, _w, h) => {
  const y = h / 2;
  for (const [line, fill] of [[8, RIM], [0, BODY]] as const) {
    g.fillStyle = g.strokeStyle = fill; g.lineWidth = line; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(74, y - 2); g.bezierCurveTo(120, y - 14, 160, y - 5, 200, y - 20); g.bezierCurveTo(256, y - 30, 256, y + 30, 200, y + 20); g.bezierCurveTo(165, y + 6, 120, y + 9, 74, y + 2); g.closePath();
    if (line) g.stroke(); g.fill();
    for (const [x, k] of [[58, 5.5], [38, 4], [20, 3]] as const) { g.beginPath(); g.ellipse(x, y + (x % 7) - 3, k * 1.7, k, 0, 0, TAU); if (line) g.stroke(); g.fill(); }
  }
  g.fillStyle = CREMA; g.beginPath(); g.ellipse(196, y - 6, 26, 5, -0.12, 0, TAU); g.fill();
  g.fillStyle = SHINE; g.beginPath(); g.ellipse(214, y - 9, 10, 3.4, 0.1, 0, TAU); g.fill();
}];
