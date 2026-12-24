/**
 * Краска на стенах и земле: прозрачные картинки поверх камня. Прозрачное мир не сводит в общий лист,
 * поэтому надписи сразу лежат страницами по шесть — на карту уходит столько вызовов, сколько страниц в деле.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import { pick, seeded, type Region } from './build';
import { FAT, HAND, SANS, bug, dot, duck, flame, icon, line, robot, skull, text, type G } from './dustPaint';

const W = 512, H = 300, INK = '#1d1a26';
type Draw = (g: G) => void;

/** Краска: дышащая тенью стены, без блика. Глубину не пишет и чуть выдвинута, чтобы не мерцать со стеной. */
const paintMat = (map: THREE.Texture, opacity = 0.96) => {
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, opacity, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return m;
};

interface Spray { fill: string; top?: string; edge?: string; size?: number; tilt?: number; font?: string; drips?: boolean; seed?: number }
/** Строка баллончиком: облако мимо букв, толстый контур, заливка с переходом, подтёки. */
function spray(g: G, s: string, x: number, y: number, max: number, o: Spray): void {
  const size = o.size ?? 90, font = o.font ?? FAT, edge = o.edge ?? INK; let k = size;
  g.save(); g.translate(x, y); g.rotate(o.tilt ?? 0); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${k}px ${font}`; const w = g.measureText(s).width + k * 0.2; if (w > max) { k *= max / w; g.font = `900 ${k}px ${font}`; }
  const width = g.measureText(s).width;
  g.globalAlpha = 0.5; g.shadowColor = o.fill; g.shadowBlur = k * 0.3; g.strokeStyle = o.fill; g.lineWidth = k * 0.16; g.strokeText(s, 0, 0); g.shadowBlur = 0; g.globalAlpha = 1;
  if (o.drips !== false) {
    const rnd = seeded((o.seed ?? s.length) * 11 + 3);
    for (let i = 0; i < Math.max(3, Math.round(width / 70)); i++) { const dx = (rnd() - 0.5) * width * 0.9, l = k * (0.45 + rnd() * 0.45); line(g, [[dx, k * 0.1], [dx, l]], o.fill, k * 0.06); dot(g, dx, l, k * 0.048, o.fill); }
  }
  g.strokeStyle = edge; g.lineWidth = k * 0.17; g.strokeText(s, 0, k * 0.02);
  if (o.top) { const l = g.createLinearGradient(0, -k * 0.45, 0, k * 0.45); l.addColorStop(0, o.top); l.addColorStop(1, o.fill); g.fillStyle = l; } else g.fillStyle = o.fill;
  g.fillText(s, 0, 0); g.strokeStyle = g.fillStyle; g.lineWidth = k * 0.025; g.strokeText(s, 0, 0);
  g.restore();
}
/** Простая надпись одной краской, без контура: торопился. */
const quick = (g: G, s: string, x: number, y: number, max: number, size: number, c: string, tilt = 0) => { g.save(); g.translate(x, y); g.rotate(tilt); g.shadowColor = c; g.shadowBlur = 9; text(g, s, 0, 0, { size, max, color: c, font: HAND, weight: 900, stroke: c, strokeW: size * 0.05 }); g.restore(); };
const arrow = (g: G, x0: number, y0: number, x1: number, y1: number, c: string, w = 16) => { const a = Math.atan2(y1 - y0, x1 - x0), h = w * 2.4; for (const [k, col] of [[w * 0.7, INK], [0, c]] as const) { line(g, [[x0, y0], [x1, y1]], col, w + k); line(g, [[x1 - Math.cos(a - 0.65) * h, y1 - Math.sin(a - 0.65) * h], [x1, y1], [x1 - Math.cos(a + 0.65) * h, y1 - Math.sin(a + 0.65) * h]], col, w + k); } };
/** Белый силуэт под рисунком, чтобы картинка читалась на песочной стене. */
const halo = (g: G, x: number, y: number, r: number, c = 'rgba(255,248,230,.9)') => { g.save(); g.shadowColor = c; g.shadowBlur = 18; dot(g, x, y, r, c); g.restore(); };
const hen: Draw = (g) => {
  g.beginPath(); g.ellipse(4, 14, 66, 50, 0, 0, 7); g.fillStyle = '#fff8e8'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); line(g, [[60, 0], [96, -34], [90, 20]], INK, 8, true, '#fff8e8');
  dot(g, -50, -38, 31, '#fff8e8', INK, 9); line(g, [[-78, -42], [-106, -30], [-78, -24]], INK, 7, true, '#ffb02e'); for (const x of [-62, -48, -34]) dot(g, x, -74, 11, '#e2382c', INK, 5); dot(g, -56, -42, 6, INK);
  for (const x of [-10, 24]) line(g, [[x, 62], [x, 94], [x - 14, 98]], INK, 8); g.beginPath(); g.ellipse(14, 14, 32, 20, 0.3, 0, 7); g.lineWidth = 7; g.stroke();
};

const GRAFFITI: Draw[] = [
  // 0
  (g) => { spray(g, 'RUSH B', 232, 104, 440, { fill: '#ff3b2f', top: '#ffb02e', size: 150, tilt: -0.05 }); arrow(g, 412, 212, 494, 186, '#ffd23f', 18); spray(g, 'НЕ ДУМАЙ', 206, 228, 370, { fill: '#ffffff', size: 82, tilt: -0.03, drips: false }); },
  // 1
  (g) => { spray(g, 'ЭКО-РАУНД', 256, 82, 490, { fill: '#2fae4e', top: '#b8f06a', size: 100 }); spray(g, 'ТОКЕНОВ НЕТ', 256, 184, 470, { fill: '#ffd23f', size: 74, tilt: 0.02 }); quick(g, 'играем с дошиком', 256, 262, 420, 42, '#1f49b8', -0.02); },
  // 2
  (g) => { spray(g, 'НАШ В МИДУ', 256, 74, 480, { fill: '#2f8fe0', top: '#8fe3ff', size: 90, tilt: -0.02 }); spray(g, 'УПАЛ', 330, 196, 320, { fill: '#ff3b2f', size: 120, tilt: 0.09 }); halo(g, 92, 206, 60); icon(g, 92, 206, 62, robot('#e9eef2', '#ff3b2f', 'dead'), -1.35); },
  // 3
  (g) => { spray(g, 'КТО КЕМПЕРИТ,', 256, 74, 486, { fill: '#ff4fa3', top: '#ffc0e0', size: 84 }); spray(g, 'ТОТ ТИМЛИД', 256, 176, 470, { fill: '#7b3ff2', top: '#c9a0ff', size: 92, tilt: -0.03 }); quick(g, '(сидит на созвоне)', 262, 262, 400, 38, '#ffe9b8'); },
  // 4
  (g) => { quick(g, 'ТУТ БЫЛ', 176, 66, 320, 74, INK, -0.04); spray(g, '1.6', 268, 180, 420, { fill: '#ff7a1f', top: '#ffe066', size: 190, tilt: -0.03, drips: false }); quick(g, 'и он был лучше', 360, 274, 270, 32, '#b3241c', 0.0); },
  // 5
  (g) => { spray(g, 'ДЕФ СО СТАРТА', 256, 88, 490, { fill: '#1f8fd0', top: '#7ff0ff', size: 96, tilt: -0.025 }); spray(g, 'РЕФАКТОР ПОТОМ', 256, 200, 480, { fill: '#ff8a1f', size: 76, tilt: 0.02 }); },
  // 6
  (g) => { spray(g, 'КЛАТЧ 1 НА 5', 256, 72, 488, { fill: '#ffd23f', top: '#fff6b0', size: 92, drips: false }); quick(g, 'ПРОТИВ ТЕХДОЛГА', 256, 146, 450, 54, INK); halo(g, 66, 232, 44); icon(g, 66, 230, 48, robot('#9be4ff', '#fff')); for (let i = 0; i < 5; i++) icon(g, 200 + i * 66, 236, 34, bug, (i - 2) * 0.15); },
  // 7
  (g) => { spray(g, 'ГОУ ГОУ ГОУ!', 256, 98, 492, { fill: '#2fae4e', top: '#e6ff6a', size: 110, tilt: -0.05 }); quick(g, '…В ОТПУСК', 300, 216, 380, 70, '#b3241c', -0.03); icon(g, 66, 226, 44, duck); },
  // 8
  (g) => { for (const [x, y, r] of [[90, 210, 62], [160, 236, 56], [250, 226, 66], [345, 238, 58], [424, 214, 62]] as const) { g.save(); g.globalAlpha = 0.8; g.shadowColor = '#c9d2dc'; g.shadowBlur = 26; dot(g, x, y, r, '#d9e0e8'); g.restore(); } spray(g, 'БЕЗ ДЫМОВ', 256, 84, 480, { fill: '#5b6f8c', top: '#e9f2ff', size: 104, drips: false }); spray(g, 'В ПРОД НЕ ХОДИ', 256, 210, 440, { fill: '#ff3b2f', size: 66, drips: false }); },
  // 9
  (g) => { spray(g, 'ФЛЕШКА', 200, 78, 370, { fill: '#ffe95c', top: '#ffffff', size: 104, tilt: -0.03 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; line(g, [[438 + Math.cos(a) * 34, 78 + Math.sin(a) * 34], [438 + Math.cos(a) * 64, 78 + Math.sin(a) * 64]], '#ffb02e', 11); } dot(g, 438, 78, 28, '#fff', INK, 7); spray(g, 'В СВОИХ', 256, 184, 420, { fill: '#ff3b2f', size: 92 }); quick(g, '— это тимбилдинг', 270, 268, 430, 42, INK); },
  // 10
  (g) => { spray(g, 'ПОТРАЧЕНО', 256, 92, 490, { fill: '#c4241c', top: '#ff7a5c', size: 108, tilt: -0.03 }); quick(g, '16 000 токенов', 256, 190, 440, 62, '#1f49b8'); quick(g, 'на «привет, как дела»', 256, 258, 440, 40, '#ffe9b8'); },
  // 11
  (g) => { spray(g, 'ДВЕРИ МИДА', 256, 70, 480, { fill: '#2a94a8', top: '#9ff0ff', size: 90, drips: false }); quick(g, 'СТУЧИ ТРИ РАЗА,', 256, 148, 440, 52, INK); spray(g, 'ОТВЕТЯТ РЕЛЬСОЙ', 256, 226, 480, { fill: '#ff3b2f', size: 68, tilt: 0.02 }); },
  // 12
  (g) => { spray(g, 'ПОСЛЕДНИЙ ЖИВОЙ', 256, 66, 490, { fill: '#ffffff', size: 74, drips: false }); quick(g, 'мы в тебя верим', 230, 140, 400, 56, '#1f6b34'); spray(g, '(нет)', 370, 224, 250, { fill: '#ff3b2f', size: 100, tilt: -0.1 }); halo(g, 100, 226, 50); icon(g, 100, 226, 54, skull); },
  // 13
  (g) => { spray(g, 'ДЕФУЗ', 256, 80, 420, { fill: '#2f8fe0', top: '#a8ecff', size: 124, drips: false }); quick(g, '=', 256, 158, 80, 70, INK); spray(g, 'git revert', 256, 226, 470, { fill: '#ff8a1f', top: '#ffe066', size: 104, tilt: 0.02 }); },
  // 14
  (g) => { halo(g, 104, 170, 84); icon(g, 104, 168, 92, hen); spray(g, 'КУРИЦ', 346, 62, 300, { fill: '#ffd23f', size: 88, drips: false }); spray(g, 'НЕ ТРОГАТЬ', 354, 146, 300, { fill: '#ff3b2f', size: 80, drips: false }); quick(g, 'они на созвоне', 354, 232, 290, 46, INK, -0.03); },
  // 15
  (g) => { spray(g, 'ПИНГ 200', 256, 88, 480, { fill: '#ff3b2f', top: '#ff9a5c', size: 122, tilt: 0.03 }); quick(g, 'это не лаги,', 256, 186, 400, 58, INK); quick(g, 'это стиль игры', 256, 252, 440, 58, '#6a2fd0'); },
  // 16
  (g) => { spray(g, 'НА ДЛИНЕ ДВОЕ', 256, 84, 490, { fill: '#ff8a1f', top: '#ffe066', size: 88 }); spray(g, 'В ГОЛОВЕ НИКОГО', 256, 196, 490, { fill: '#7b3ff2', top: '#d0b0ff', size: 80, tilt: -0.02 }); },
  // 17
  (g) => { spray(g, 'de_bug2', 262, 96, 470, { fill: '#ffb02e', top: '#fff2a0', size: 128, tilt: -0.03 }); icon(g, 70, 224, 50, bug, -0.5); icon(g, 446, 226, 46, flame()); quick(g, 'карта огонь,', 256, 204, 290, 48, '#b3241c'); quick(g, 'сервер тоже', 256, 256, 280, 46, INK); },
];
export const GRAFFITI_COUNT = GRAFFITI.length;
const PER_PAGE = 6, PAGE = 1024;
const pages = new Map<number, THREE.Material>();
export function graffitiArt(variant: number): Region {
  const i = pick(variant, GRAFFITI.length), page = Math.floor(i / PER_PAGE), n = i % PER_PAGE, col = n % 2, row = Math.floor(n / 2);
  let m = pages.get(page);
  if (!m) {
    m = paintMat(canvasTexture(PAGE, PAGE, (g) => { for (let k = 0; k < PER_PAGE; k++) { const d = GRAFFITI[page * PER_PAGE + k]; if (!d) break; g.save(); g.translate((k % 2) * W, Math.floor(k / 2) * (H + 8)); g.beginPath(); g.rect(2, 2, W - 4, H - 4); g.clip(); d(g); g.restore(); } }));
    pages.set(page, m);
  }
  const x = col * W, y = row * (H + 8);
  return { mat: m, u0: (x + 2) / PAGE, u1: (x + W - 2) / PAGE, v0: 1 - (y + H - 2) / PAGE, v1: 1 - (y + 2) / PAGE };
}

// ───────────── Точки на земле ─────────────

let marks: THREE.Material | undefined;
/** Точка: круг и буква, краска затёрта ногами. 0 — «A», 1 — «Б». */
export function markArt(variant: number): Region {
  marks ??= paintMat(canvasTexture(1024, 512, (g) => {
    for (const [i, s] of ['A', 'Б'].entries()) {
      const c = ['#e8361f', '#e8361f'][i]!; g.save(); g.translate(i * 512, 0); g.beginPath(); g.rect(2, 2, 508, 508); g.clip();
      g.beginPath(); g.arc(256, 256, 226, 0, 7); g.strokeStyle = '#fff6e2'; g.lineWidth = 40; g.stroke(); g.strokeStyle = c; g.lineWidth = 24; g.stroke();
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; line(g, [[256 + Math.cos(a) * 176, 256 + Math.sin(a) * 176], [256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214]], c, 22); }
      text(g, s, 256, 236, { size: 290, max: 300, color: c, stroke: '#fff6e2', strokeW: 30 }); text(g, ['ДЕПЛОИТЬ СЮДА', 'И СЮДА ТОЖЕ'][i]!, 256, 392, { size: 40, max: 268, color: '#fff6e2', stroke: c, strokeW: 12, font: SANS, weight: 900 });
      // Песок и подошвы: стираем полосами
      g.globalCompositeOperation = 'destination-out'; const rnd = seeded(i + 41); for (let k = 0; k < 90; k++) { g.globalAlpha = 0.25 + rnd() * 0.5; g.save(); g.translate(rnd() * 512, rnd() * 512); g.rotate(rnd() * 3); g.fillRect(-24 * rnd() - 6, -2, 20 + rnd() * 46, 2 + rnd() * 5); g.restore(); } for (let k = 0; k < 26; k++) { g.globalAlpha = 0.3; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 10 + rnd() * 26, 6 + rnd() * 12, rnd() * 3, 0, 7); g.fill(); }
      g.restore();
    }
  }), 0.9);
  const i = pick(variant, 2); return { mat: marks, u0: i / 2 + 0.002, u1: i / 2 + 0.498, v0: 0.004, v1: 0.996 };
}

