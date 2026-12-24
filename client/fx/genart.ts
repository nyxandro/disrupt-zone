import { INK, TAU, blobPath, hand, inked, radial, seeded, starPath, type G } from './draw';

/**
 * «Сгенерированный взрыв»: картинка, которая проступает из шума. Как и положено нейросети —
 * красиво, уверенно и с лишними пальцами.
 */
export function drawGenArt(g: G, w: number, h: number): void {
  const r = seeded(2024), cx = w / 2, cy = h / 2;
  // Лучи и языки пламени
  starPath(g, cx, cy, 15, w * 0.485, w * 0.34, 0.1, r); inked(g, '#ff3b47', 10);
  starPath(g, cx, cy, 13, w * 0.42, w * 0.3, 0.3, r); g.fillStyle = '#ff8a1c'; g.fill();
  // Кучевой взрыв из клубов
  const lobe = (n: number, d: number, k: number, c: string, line: number) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + d; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.95, k * (0.85 + r() * 0.3), 0, TAU); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } }
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + d; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.95, k * 0.95, 0, TAU); g.fillStyle = c; g.fill(); }
  };
  lobe(9, 118, 52, '#ffb52e', 10);
  lobe(7, 74, 56, '#ffe15a', 0);
  radial(g, cx, cy, 150, [[0, '#fffbe0'], [0.55, 'rgba(255,246,190,.9)'], [1, 'rgba(255,240,160,0)']]);
  // Из взрыва машут руки. Пальцы модель не считала.
  const wave = (x: number, y: number, rot: number, k: number, fingers: number, skin: string) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
    g.beginPath(); g.roundRect(-17, 20, 34, 96, 14); inked(g, skin, 11); hand(g, 0, 0, 38, fingers, skin, 6);
    g.restore();
  };
  wave(cx - 150, cy - 88, -0.75, 1, 7, '#ffc9a3');
  wave(cx + 152, cy - 74, 0.8, 1, 6, '#ffb08a');
  wave(cx + 10, cy - 178, 0.06, 0.72, 9, '#ffd2ea');
  // Довольная физиономия с тремя глазами
  for (const [x, y, k] of [[cx - 52, cy - 14, 31], [cx + 50, cy - 18, 34], [cx + 2, cy - 62, 21]]) {
    g.beginPath(); g.arc(x, y, k, 0, TAU); inked(g, '#ffffff', 9);
    radial(g, x + 5, y + 4, k * 0.5, [[0, INK], [0.95, INK], [1, 'rgba(0,0,0,0)']]);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 1, y - 2, k * 0.16, 0, TAU); g.fill();
  }
  g.beginPath(); g.moveTo(cx - 82, cy + 34); g.quadraticCurveTo(cx, cy + 58, cx + 84, cy + 28); g.bezierCurveTo(cx + 72, cy + 128, cx - 68, cy + 130, cx - 82, cy + 34); g.closePath(); inked(g, '#8c1230', 10);
  g.save(); g.clip(); g.fillStyle = '#ffffff';
  // Зубов тоже чуть больше, чем нужно
  for (let i = 0; i < 13; i++) { g.beginPath(); g.roundRect(cx - 86 + i * 13.4, cy + 30, 11.5, 25 + (i % 3) * 5, 4); g.fill(); }
  blobPath(g, cx + 8, cy + 122, 40, 8, 0.2, r); g.fillStyle = '#ff6f91'; g.fill();
  g.restore();
}
