/** Общий атлас наклеек, надписей и экранов оружия: одна текстура на всё, рисуется кодом при первом обращении. */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';

const WIDTH = 1024;
const PAD = 4;
type G = CanvasRenderingContext2D;
type Draw = (g: G, w: number, h: number) => void;
const FONT = '"Arial Black", "DejaVu Sans", Arial, sans-serif';

function text(g: G, s: string, x: number, y: number, px: number, color: string, max?: number, weight = 900) {
  g.font = `${weight} ${px}px ${FONT}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(s, x, y, max);
}
function rr(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}

/** Подписи клавиш: пять рядов по четырнадцать, левый верхний — Esc. */
export const KEYS = [
  ['Esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
  ['Tab', 'Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ', '\\'],
  ['Cps', 'Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э', '↵', '↵'],
  ['⇧', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', '.', '↑', 'Del', 'End'],
  ['Ctl', 'AI', 'Alt', 'C', 'V', '', '', '', 'C', 'V', '←', '↓', '→', '?'],
] as const;

const captcha = (pics: string[], title: string): Draw => (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3d7bff'; g.fillRect(6, 6, w - 12, 26);
  text(g, title, w / 2, 20, 14, '#fff', w - 18);
  const s = (w - 12 - 8) / 3, y0 = 36, sh = (h - y0 - 6 - 8) / 3;
  pics.forEach((e, i) => {
    const x = 6 + (i % 3) * (s + 4), y = y0 + Math.floor(i / 3) * (sh + 4);
    const day = ['#a8d8ff', '#c9e6b0', '#ffd9a0', '#d8c8ff'][(i * 7 + pics.length) % 4];
    g.fillStyle = day; g.fillRect(x, y, s, sh); g.fillStyle = '#7d8598'; g.fillRect(x, y + sh * 0.72, s, sh * 0.28);
    drawPic(g, e, x, y, s, sh);
  });
};
/** Картинки капчи рисуем сами: шрифта с эмодзи на машине может не быть. */
function drawPic(g: G, kind: string, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2, cy = y + h / 2;
  if (kind === 'light') {
    rr(g, cx - w * 0.16, y + h * 0.1, w * 0.32, h * 0.72, 4, '#22242e');
    ['#ff3b47', '#ffd23f', '#3ddc5b'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(cx, y + h * (0.24 + i * 0.22), h * 0.085, 0, 7); g.fill(); });
  } else if (kind === 'bus') {
    rr(g, x + w * 0.1, y + h * 0.28, w * 0.8, h * 0.44, 5, '#ffb020'); g.fillStyle = '#26303f';
    for (let i = 0; i < 3; i++) g.fillRect(x + w * (0.17 + i * 0.24), y + h * 0.35, w * 0.17, h * 0.15);
    for (const k of [0.28, 0.72]) { g.beginPath(); g.arc(x + w * k, y + h * 0.74, h * 0.09, 0, 7); g.fill(); }
  } else if (kind === 'hydrant') {
    g.fillStyle = '#e2362f'; g.beginPath(); g.arc(cx, y + h * 0.3, w * 0.16, Math.PI, 0); g.fill();
    g.fillRect(cx - w * 0.14, y + h * 0.3, w * 0.28, h * 0.46); g.fillRect(cx - w * 0.28, y + h * 0.42, w * 0.56, h * 0.14); g.fillRect(cx - w * 0.2, y + h * 0.74, w * 0.4, h * 0.09);
  } else if (kind === 'zebra') {
    g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(x + w * (0.08 + i * 0.23), y + h * 0.5, w * 0.14, h * 0.42);
  } else if (kind === 'robot') {
    rr(g, cx - w * 0.28, cy - h * 0.26, w * 0.56, h * 0.5, 6, '#e9eef2'); g.fillStyle = '#10a37f';
    for (const k of [-0.13, 0.13]) { g.beginPath(); g.arc(cx + w * k, cy - h * 0.04, w * 0.07, 0, 7); g.fill(); }
    g.fillRect(cx - w * 0.14, cy + h * 0.1, w * 0.28, h * 0.05); g.fillRect(cx - 1.5, cy - h * 0.42, 3, h * 0.16);
  } else if (kind === 'cat') {
    g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(cx, cy + h * 0.05, w * 0.27, 0, 7); g.fill();
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx + k * w * 0.26, cy - h * 0.34); g.lineTo(cx + k * w * 0.05, cy - h * 0.18); g.lineTo(cx + k * w * 0.27, cy); g.fill(); }
    g.fillStyle = '#22242e'; for (const k of [-0.1, 0.1]) { g.beginPath(); g.arc(cx + w * k, cy, w * 0.04, 0, 7); g.fill(); }
    g.fillRect(cx - w * 0.03, cy + h * 0.09, w * 0.06, h * 0.04);
  } else throw new Error(`WEAPON_PIC_UNKNOWN: нет рисунка капчи «${kind}»`);
}

const CELLS = {
  /** Прозрачное место: детали без картинки. */
  blank: { w: 48, h: 48, draw: () => {} },
  keys: { w: 616, h: 220, draw: (g, w, h) => {
    const cw = w / 14, ch = h / 5;
    KEYS.forEach((row, r) => row.forEach((k, c) => { if (k) text(g, k, (c + 0.5) * cw, (r + 0.52) * ch, k.length > 1 ? 17 : 29, '#fff', cw - 8); }));
  } },
  coin: { w: 96, h: 96, draw: (g, w, h) => {
    g.fillStyle = '#ffc21f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff2a8'; g.lineWidth = 7; g.beginPath(); g.arc(48, 48, 37, 0, 7); g.stroke();
    g.fillStyle = '#7a3b00'; g.fillRect(26, 26, 44, 12); g.fillRect(41, 26, 14, 46); g.fillStyle = '#fff2a8'; g.fillRect(30, 50, 36, 6);
  } },
  tokenLogo: { w: 300, h: 60, draw: (g, w, h) => { text(g, 'ТОКЕНОМЁТ', w / 2, h * 0.42, 40, '#1b1a2b', w - 8); text(g, '₽0.03 / 1K · бюджет не резиновый', w / 2, h * 0.86, 13, '#c2410c', w - 8); } },
  pay: { w: 120, h: 60, draw: (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 8, '#ffd23f'); text(g, 'ВСТАВЬ', w / 2, h * 0.32, 20, '#1b1a2b'); text(g, 'ТОКЕН ▼', w / 2, h * 0.7, 20, '#c2410c'); } },
  hallu: { w: 260, h: 84, draw: (g, w, h) => { g.lineJoin = 'round'; g.font = `900 66px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#1b1a2b'; g.lineWidth = 12; g.strokeText('9000', w / 2, h * 0.54, w - 14); text(g, '9000', w / 2, h * 0.54, 66, '#7cff5b', w - 14); } },
  trust: { w: 200, h: 60, draw: (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 10, '#fff3df'); text(g, '100% ФАКТЫ*', w / 2, h * 0.38, 22, '#ff3b47', w - 12); text(g, '* источник: я придумал', w / 2, h * 0.76, 12, '#1b1a2b', w - 12); } },
  rtx: { w: 340, h: 66, draw: (g, w, h) => text(g, 'RTX 9090', w / 2, h / 2 + 2, 62, '#ffffff', w - 8) },
  back: { w: 340, h: 130, draw: (g, w, h) => {
    text(g, 'ГЕФОРС', w / 2, 34, 48, '#aeb6c8', w - 12); text(g, '48 КИЛОВАТТ СЧАСТЬЯ', w / 2, 74, 22, '#76e600', w - 12);
    text(g, 'не для майнинга (для майнинга)', w / 2, 100, 14, '#7b8296', w - 12); g.fillStyle = '#76e600'; for (let i = 0; i < 9; i++) g.fillRect(16 + i * 36, h - 12, 24, 5);
  } },
  hot: { w: 76, h: 76, draw: (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(38, 4); g.lineTo(74, 70); g.lineTo(2, 70); g.fill(); g.strokeStyle = '#1b1a2b'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1b1a2b'; g.fillRect(34, 26, 8, 24); g.fillRect(34, 55, 8, 8); } },
  psu: { w: 150, h: 100, draw: (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 6, '#ffd23f'); text(g, 'БП 2400W', w / 2, 24, 24, '#1b1a2b', w - 14); text(g, '80+ ФОЛЬГА', w / 2, 50, 17, '#1b1a2b', w - 14); text(g, 'не лизать', w / 2, 74, 18, '#ff3b47', w - 14); } },
  diffLogo: { w: 300, h: 60, draw: (g, w, h) => { text(g, 'ДИФФУЗОР', w / 2, h * 0.42, 42, '#1b1a2b', w - 8); ['#22d3ee', '#ff4fa3', '#ffd23f', '#1b1a2b'].forEach((c, i) => { g.fillStyle = c; g.fillRect(30 + i * 62, h - 11, 54, 7); }); } },
  jam: { w: 200, h: 60, draw: (g, w, h) => { text(g, 'ЗАМЯТИЕ', w / 2, h * 0.3, 24, '#ffffff', w - 8); text(g, 'ОДНОГО ПАЛЬЦА', w / 2, h * 0.72, 20, '#ffffff', w - 8); } },
  sheet: { w: 130, h: 160, draw: (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); drawPic(g, 'cat', 14, 8, 102, 92); g.fillStyle = '#8b90a3'; for (let i = 0; i < 5; i++) g.fillRect(14, 108 + i * 9, i === 4 ? 50 : 102, 4); } },
  water: { w: 260, h: 110, draw: (g, w, h) => { rr(g, 0, 0, w, h, 8, '#1f6fe0'); text(g, 'ВОДА', w / 2, 36, 46, '#fff', w - 14); text(g, 'ДЛЯ ТЕХНИЧЕСКИХ НУЖД', w / 2, 70, 17, '#ffd23f', w - 16); text(g, 'и моральной поддержки', w / 2, 92, 14, '#bfe6ff', w - 16); } },
  dial: { w: 96, h: 96, draw: (g) => {
    g.fillStyle = '#fbfaf5'; g.beginPath(); g.arc(48, 48, 47, 0, 7); g.fill(); g.lineWidth = 9;
    [['#ff3b47', 0.75, 1.15], ['#ffd23f', 1.15, 1.7], ['#3ddc5b', 1.7, 2.25]].forEach(([c, a, b]) => { g.strokeStyle = c as string; g.beginPath(); g.arc(48, 48, 36, (a as number) * Math.PI, (b as number) * Math.PI); g.stroke(); });
    text(g, 'Н₂О', 48, 70, 15, '#1b1a2b');
  } },
  digits: { w: 330, h: 48, draw: (g, w, h) => { for (let i = 0; i < 10; i++) text(g, String(i), (i + 0.5) * 30, h / 2 + 2, 42, '#fff', 27); g.fillStyle = '#fff'; g.fillRect(306, 21, 18, 7); } },
  mug: { w: 330, h: 110, draw: (g, w, h) => {
    text(g, 'ЛУЧШИЙ', w * 0.27, h * 0.32, 34, '#ff3b47', w * 0.46); text(g, 'СОТРУДНИК', w * 0.27, h * 0.68, 28, '#1b1a2b', w * 0.46);
    text(g, 'уволен', w * 0.76, h * 0.36, 26, '#7b3ff2', w * 0.42); text(g, '01.04', w * 0.76, h * 0.68, 24, '#1b1a2b', w * 0.42);
  } },
  capA: { w: 150, h: 168, draw: captcha(['light', 'bus', 'cat', 'zebra', 'light', 'hydrant', 'robot', 'light', 'bus'], 'ГДЕ СВЕТОФОРЫ?') },
  capB: { w: 150, h: 168, draw: captcha(['cat', 'cat', 'robot', 'cat', 'robot', 'cat', 'hydrant', 'cat', 'cat'], 'НАЙДИ РОБОТА') },
  capC: { w: 150, h: 150, draw: (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); rr(g, 14, 38, 34, 34, 5, '#dfe5f2'); g.strokeStyle = '#8b90a3'; g.lineWidth = 4; g.strokeRect(16, 40, 30, 30);
    g.strokeStyle = '#1fb45a'; g.lineWidth = 8; g.beginPath(); g.moveTo(20, 54); g.lineTo(30, 66); g.lineTo(50, 34); g.stroke();
    text(g, 'Я НЕ', 98, 44, 26, '#1b1a2b'); text(g, 'РОБОТ', 98, 72, 24, '#1b1a2b', 84); text(g, 'честно-честно', w / 2, 116, 16, '#7b8296', w - 16);
  } },
  deer: { w: 240, h: 60, draw: (g, w, h) => {
    g.fillStyle = '#d8c08a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f6b46';
    for (let i = 0; i < 24; i++) { g.fillRect(i * 10, 0, 5, 5); g.fillRect(i * 10 + 5, h - 5, 5, 5); }
    g.fillStyle = '#a5282f';
    for (let k = 0; k < 4; k++) { const x = 14 + k * 60; g.fillRect(x + 4, 26, 24, 10); g.fillRect(x + 4, 36, 4, 12); g.fillRect(x + 24, 36, 4, 12); g.fillRect(x + 24, 18, 6, 10); g.fillRect(x + 28, 16, 10, 7); g.fillRect(x + 26, 8, 3, 8); g.fillRect(x + 33, 8, 3, 8); g.fillRect(x + 22, 8, 6, 3); }
  } },
  watch: { w: 72, h: 72, draw: (g) => { rr(g, 0, 0, 72, 72, 14, '#0c0f1a'); text(g, '18:01', 36, 26, 21, '#22d3ee'); text(g, 'ОВЕРТАЙМ', 36, 50, 11, '#ff6b35', 62); } },
  kbBack: { w: 330, h: 110, draw: (g, w, h) => {
    text(g, 'НЕ БИТЬ ПО ЛИЦУ', w / 2, 26, 30, '#ffd23f', w - 12); text(g, '(гарантия не распространяется)', w / 2, 52, 15, '#aeb6c8', w - 12);
    text(g, 'SWITCHES: BLUE · НЕРВЫ: НЕТ', w / 2, 76, 15, '#7b8296', w - 12); g.fillStyle = '#aeb6c8'; for (let i = 0; i < 60; i++) g.fillRect(45 + i * 4, h - 18, (i * 5) % 3 + 1, 13);
  } },
} satisfies Record<string, { w: number; h: number; draw: Draw }>;
export type Cell = keyof typeof CELLS;

/** Раскладка полками: высокие вперёд. Место каждой картинки известно до рисования. */
const { slots, HEIGHT } = (() => {
  const out = {} as Record<Cell, [number, number]>;
  let x = 0, y = 0, shelf = 0;
  for (const k of (Object.keys(CELLS) as Cell[]).sort((a, b) => CELLS[b].h - CELLS[a].h)) {
    const c = CELLS[k];
    if (x + c.w + PAD * 2 > WIDTH) { x = 0; y += shelf; shelf = 0; }
    out[k] = [x + PAD, y + PAD];
    x += c.w + PAD * 2; shelf = Math.max(shelf, c.h + PAD * 2);
  }
  return { slots: out, HEIGHT: y + shelf };
})();

/** [u0, v0, u1, v1]: v снизу вверх, как в текстуре. */
export function cellRect(k: Cell): [number, number, number, number] {
  const [x, y] = slots[k], c = CELLS[k];
  return [x / WIDTH, 1 - (y + c.h) / HEIGHT, (x + c.w) / WIDTH, 1 - y / HEIGHT];
}
/** Часть картинки: столбец и ряд сетки cols×rows, ряд 0 — верхний. */
export function subRect(k: Cell, col: number, row: number, cols: number, rows: number): [number, number, number, number] {
  const [u0, v0, u1, v1] = cellRect(k), du = (u1 - u0) / cols, dv = (v1 - v0) / rows;
  return [u0 + du * col, v1 - dv * (row + 1), u0 + du * (col + 1), v1 - dv * row];
}
const blankRect = cellRect('blank');
export const BLANK_UV = [(blankRect[0] + blankRect[2]) / 2, (blankRect[1] + blankRect[3]) / 2] as const;

let tex: THREE.CanvasTexture | undefined;
export function atlasTexture(): THREE.CanvasTexture {
  if (!tex) {
    tex = canvasTexture(WIDTH, HEIGHT, (g) => {
      for (const k of Object.keys(CELLS) as Cell[]) {
        const c = CELLS[k], [x, y] = slots[k];
        g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); (c.draw as Draw)(g, c.w, c.h); g.restore();
      }
    });
    // Прозрачные края наклеек без тёмной каймы: шейдер складывает уже умноженный цвет.
    tex.premultiplyAlpha = true;
    tex.anisotropy = 8;
  }
  return tex;
}
