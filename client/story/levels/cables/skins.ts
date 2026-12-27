/**
 * Покрытия шахты: стойки с огоньками, фальшпол, решётка, воздуховод, лёд, утеплитель и панели старой ЭВМ.
 * Огоньки мигают прямо в шейдере: у каждой клетки рисунка свой ритм, поэтому башни живут без единого лишнего вызова.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../../gfx/kit';
import { skinMaterial } from '../../../world/surfaces';
import { blotches, fill, grain, rng, type G } from '../../../world/skins/paint';
import type { Skin } from '../../../world/skins/types';
import { cloth, electro, ice as frozen, metal } from '../../../world/skins/crumbs';

const NEON = ['#22e2f5', '#8dff4a', '#ff3fa0', '#22e2f5', '#ffb04a', '#8dff4a'] as const;
const MONO = 'Consolas, Menlo, "DejaVu Sans Mono", monospace';
const grad = (g: G, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) q.addColorStop(k, c); return q; };
const led = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

// ───────────────────────── Стойки ─────────────────────────
/** Лист 2,4×4,8 м: три стойки в ряд, два яруса. Один и тот же чертёж рисует цвет и свечение. */
const RW = 1024, RH = 2048, BAY = RW / 3;
function racks(glow: boolean) {
  return canvasTexture(RW, RH, (g, w, h) => {
    const r = rng(77);
    fill(g, glow ? '#000' : '#1b2150', 0, 0, w, h);
    for (let tier = 0; tier < 2; tier++) for (let bay = 0; bay < 3; bay++) {
      const x0 = bay * BAY, y0 = tier * (h / 2), H = h / 2;
      if (!glow) {
        fill(g, '#2b3470', x0 + 6, y0 + 8, BAY - 12, H - 16); fill(g, '#0d1130', x0 + 26, y0 + 34, BAY - 52, H - 68);
        g.fillStyle = grad(g, x0 + 6, 0, x0 + 26, 0, [[0, '#4a58a8'], [1, '#232b60']]); g.fillRect(x0 + 6, y0 + 8, 18, H - 16);
        g.fillStyle = grad(g, x0 + BAY - 24, 0, x0 + BAY - 6, 0, [[0, '#39448c'], [1, '#161b44']]); g.fillRect(x0 + BAY - 24, y0 + 8, 18, H - 16);
        for (let i = 0; i < 24; i++) { fill(g, '#0a0d26', x0 + 11, y0 + 44 + i * 40, 7, 9); fill(g, '#0a0d26', x0 + BAY - 18, y0 + 44 + i * 40, 7, 9); }
      }
      // Неоновая жила по косяку стойки: у каждого пролёта свой цвет.
      const line = NEON[(bay + tier * 2) % 6]; if (bay !== 1) { fill(g, line, x0 + 1, y0 + 8, 4, H - 16); if (glow) { g.fillStyle = grad(g, x0 - 2, 0, x0 + 34, 0, [[0, line], [1, 'rgba(0,0,0,0)']]); g.globalAlpha = 0.28; g.fillRect(x0 + 1, y0 + 8, 34, H - 16); g.globalAlpha = 1; } }
      let y = y0 + 40; const X = x0 + 32, W = BAY - 64;
      while (y < y0 + H - 60) {
        const kind = r(), u = kind > 0.86 ? 3 : kind > 0.5 ? 2 : 1, uh = u * 30; if (y + uh > y0 + H - 38) break;
        if (!glow) { g.fillStyle = grad(g, 0, y, 0, y + uh, [[0, '#4652a0'], [0.12, '#303a7a'], [1, '#1c2352']]); g.fillRect(X, y + 1, W, uh - 3); fill(g, 'rgba(255,255,255,.16)', X, y + 1, W, 2); fill(g, '#070a1e', X, y + uh - 3, W, 3); fill(g, '#8d9bd6', X + 5, y + 5, 5, uh - 12); fill(g, '#8d9bd6', X + W - 10, y + 5, 5, uh - 12); }
        const c = NEON[Math.floor(r() * 6)];
        if (kind > 0.9) {
          // Коммутатор: ряды гнёзд и косы патч-кордов.
          for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) { const px = X + 22 + i * ((W - 44) / 12), py = y + 12 + j * 34; if (!glow) fill(g, '#05071a', px, py, 14, 16); if (r() > 0.35) led(g, px + 3, py - 4, 2.4, r() > 0.3 ? '#8dff4a' : '#ffb04a'); if (!glow && r() > 0.4) { g.strokeStyle = NEON[Math.floor(r() * 6)]; g.lineWidth = 5; g.beginPath(); g.moveTo(px + 7, py + 10); g.bezierCurveTo(px + (r() - 0.5) * 60, py + 70 + r() * 80, px + (r() - 0.5) * 120, py + 60 + r() * 90, X + r() * W, y + uh + 30 + r() * 60); g.stroke(); } }
        } else if (kind > 0.62) {
          // Диски: лотки с огоньком у каждого.
          const n = 8; for (let i = 0; i < n; i++) { const px = X + 16 + i * ((W - 32) / n), pw = (W - 32) / n - 4; if (!glow) { fill(g, '#141a45', px, y + 7, pw, uh - 15); fill(g, '#5866b4', px + 2, y + 9, pw - 4, 4); } led(g, px + pw / 2, y + uh - 13, 3, r() > 0.16 ? c : '#ff3a48'); }
        } else if (kind > 0.5) {
          // Экранчик с нагрузкой. Слов на стойках нет: на двух гранях из четырёх рисунок ложится зеркально.
          fill(g, glow ? '#0a4f60' : '#0a2c3a', X + 20, y + 8, W * 0.52, uh - 18); for (let i = 0; i < 15; i++) { const v = (uh - 30) * (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + y))); fill(g, i > 11 ? '#ff5a48' : '#7df6ff', X + 27 + i * (W * 0.52 - 12) / 15, y + uh - 15 - v, W * 0.52 / 15 - 4, v); }
          for (let i = 0; i < 4; i++) led(g, X + W * 0.68 + i * 18, y + uh / 2, 4, NEON[(i + bay) % 6]);
        } else {
          if (!glow) for (let i = 0; i < 14; i++) fill(g, '#0a0e2a', X + 18 + i * 11, y + 7, 5, uh - 15);
          for (let i = 0; i < 3; i++) if (r() > 0.25) led(g, X + W - 26 - i * 13, y + uh / 2 - 1, 3.4, i ? c : '#8dff4a');
        }
        y += uh;
      }
    }
    if (!glow) { blotches(g, w, h, 26, ['rgba(150,190,255,.07)', 'rgba(6,4,30,.2)'], 80, 260, 9); grain(g, w, h, 8); }
  });
}

// ───────────────────────── Полы ─────────────────────────
/** Фальшпол: плитки 60 см со светящимися швами, часть плиток — с дырками, часть — рифлёные. У каждого яруса свой тон. */
interface Tone { slab: readonly [string, string, string]; deep: string; base: string; seam: readonly [string, string]; line: string; edge: string }
const TONE: Record<'cyan' | 'plum' | 'coal', Tone> = {
  cyan: { slab: ['#4d5a96', '#434f8a', '#5563a2'], deep: '#2c3769', base: '#0e1336', seam: ['#127f96', '#0f5f86'], line: '#1b8fb0', edge: 'rgba(190,212,255,.34)' },
  plum: { slab: ['#6a4a94', '#5c3f86', '#7552a2'], deep: '#3b2866', base: '#170b34', seam: ['#a02a7c', '#6a2a98'], line: '#c23f98', edge: 'rgba(255,205,250,.32)' },
  coal: { slab: ['#3c4262', '#343957', '#454c70'], deep: '#23273f', base: '#0b0d1e', seam: ['#a85a14', '#7a4212'], line: '#d08030', edge: 'rgba(220,226,255,.28)' },
};
const FLOOR = 1024;
function floorTiles(glow: boolean, tone: Tone) {
  return canvasTexture(FLOOR, FLOOR, (g, w) => {
    const c = w / 4, r = rng(12); fill(g, glow ? '#000' : tone.base, 0, 0, w, w);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const k = r(), px = x * c + 6, py = y * c + 6, s = c - 12;
      if (glow) continue;
      g.fillStyle = grad(g, px, py, px + s, py + s, [[0, tone.slab[Math.floor(k * 3)]!], [1, tone.deep]]); g.beginPath(); g.roundRect(px, py, s, s, 10); g.fill();
      g.strokeStyle = tone.edge; g.lineWidth = 2.5; g.beginPath(); g.moveTo(px + 4, py + s - 4); g.lineTo(px + 4, py + 4); g.lineTo(px + s - 4, py + 4); g.stroke();
      if (k > 0.8) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) led(g, px + 32 + i * 24, py + 32 + j * 24, 6.5, tone.base);
      else { if (k < 0.2) for (let j = 0; j < 7; j++) { fill(g, 'rgba(0,0,20,.28)', px + 26, py + 34 + j * 27, s - 52, 7); fill(g, tone.edge, px + 26, py + 41 + j * 27, s - 52, 2); } for (const [a, b] of [[16, 16], [s - 16, 16], [16, s - 16], [s - 16, s - 16]]) { led(g, px + a, py + b, 5, tone.base); led(g, px + a - 1, py + b - 1.4, 2, '#a9b8ee'); } }
    }
    for (let i = 0; i < 4; i++) for (const v of [0, 1]) { const col = tone.seam[(i + v) % 2]!; fill(g, glow ? col : tone.line, v ? i * c - 2 : 0, v ? 0 : i * c - 2, v ? 4 : w, v ? w : 4); }
    if (!glow) { blotches(g, w, w, 26, ['rgba(160,200,255,.08)', 'rgba(255,60,170,.05)', 'rgba(5,4,30,.2)'], 70, 230, 5); g.strokeStyle = 'rgba(200,220,255,.13)'; for (let i = 0; i < 40; i++) { g.lineWidth = 1 + r() * 1.4; const x = r() * w * 0.9, y = r() * w * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 150, y + (r() - 0.5) * 150); g.stroke(); } grain(g, w, w, 9); }
  });
}
/** Решётчатый настил: сквозь ячейки просвечивает бездна. */
function grating(glow: boolean) {
  return canvasTexture(512, 512, (g, w) => {
    const n = 8, c = w / n; fill(g, glow ? '#000' : '#7784c4', 0, 0, w, w);
    for (let y = 0; y < n * 2; y++) for (let x = 0; x < n; x++) { const px = x * c + 6, py = (y * c) / 2 + 4; g.fillStyle = grad(g, 0, py, 0, py + c / 2 - 8, glow ? [[0, '#03182a'], [1, '#0b3f5e']] : [[0, '#080b22'], [1, '#17305a']]); g.beginPath(); g.roundRect(px, py, c - 12, c / 2 - 8, 6); g.fill(); if (!glow) fill(g, 'rgba(226,238,255,.6)', px + 3, py + c / 2 - 8, c - 18, 2); }
    if (!glow) { blotches(g, w, w, 9, ['rgba(255,90,190,.08)', 'rgba(8,6,36,.2)'], 60, 150, 4); grain(g, w, w, 8); }
  });
}
/** Рифлёная плита со стрелками: пусковые места. */
const plate = () => canvasTexture(512, 512, (g, w) => {
  fill(g, '#3d4884', 0, 0, w, w); blotches(g, w, w, 14, ['rgba(180,200,255,.1)', 'rgba(8,6,40,.18)'], 60, 170, 8); const c = w / 8;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (const [col, d] of [['rgba(6,8,34,.6)', 3], ['rgba(170,190,250,.75)', 0]] as const) { g.save(); g.translate((x + 0.5) * c + d, (y + 0.5) * c + d); g.rotate((x + y) % 2 ? 0.785 : -0.785); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, c * 0.34, c * 0.085, 0, 0, 7); g.fill(); g.restore(); }
  grain(g, w, w, 9);
});
/** Диэлектрический коврик: пупырышки, жёлтая кайма, светящийся лаймом рисунок. Здесь током не бьёт. */
function rubber(glow: boolean) {
  return canvasTexture(512, 512, (g, w) => {
    fill(g, glow ? '#000' : '#23263c', 0, 0, w, w); const c = w / 16;
    if (!glow) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { led(g, (x + 0.5) * c + 2, (y + 0.5) * c + 3, c * 0.3, '#0c0e1c'); led(g, (x + 0.5) * c, (y + 0.5) * c, c * 0.28, '#434868'); led(g, (x + 0.5) * c - 2, (y + 0.5) * c - 3, c * 0.1, '#7c84ac'); }
    g.strokeStyle = glow ? '#4c9a1c' : '#9dff57'; g.lineWidth = 9; g.beginPath(); g.moveTo(w * 0.62, w * 0.14); g.lineTo(w * 0.36, w * 0.54); g.lineTo(w * 0.52, w * 0.54); g.lineTo(w * 0.4, w * 0.86); g.lineTo(w * 0.68, w * 0.44); g.lineTo(w * 0.51, w * 0.44); g.closePath(); g.stroke(); g.lineWidth = 16; g.beginPath(); g.moveTo(w * 0.16, w * 0.16); g.lineTo(w * 0.86, w * 0.86); g.stroke();
    if (!glow) grain(g, w, w, 14);
  });
}
/** Кромка: пурпурно-чёрная зебра со светом. */
const stripes = (glow: boolean) => canvasTexture(256, 256, (g, w) => { fill(g, glow ? '#000' : '#1a1c3e', 0, 0, w, w); const p = w / 2; g.fillStyle = glow ? '#c0206f' : '#ff57ad'; for (let i = -3; i < 5; i++) { g.beginPath(); g.moveTo(i * p, w); g.lineTo(i * p + p / 2, w); g.lineTo(i * p + p / 2 + w, 0); g.lineTo(i * p + w, 0); g.fill(); } if (!glow) grain(g, w, w, 10); });

// ───────────────────────── Стены ─────────────────────────
/** Панели стен: щитки, дорожки платы, вентиляционные прорези. Повтор — 3,6 м, низ листа — пол. */
function panels(glow: boolean) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(31), c = w / 3; fill(g, glow ? '#000' : '#151a44', 0, 0, w, h);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      const px = x * c + 6, py = y * c + 6, s = c - 12, k = (x * 2 + y) % 4;
      if (!glow) { g.fillStyle = grad(g, 0, py, 0, py + s, [[0, k === 1 ? '#5a49a4' : '#45519a'], [1, k === 1 ? '#352a70' : '#2a3370']]); g.beginPath(); g.roundRect(px, py, s, s, 18); g.fill(); g.strokeStyle = 'rgba(176,200,255,.3)'; g.lineWidth = 3; g.stroke(); for (const [a, b] of [[20, 20], [s - 20, 20], [20, s - 20], [s - 20, s - 20]]) { led(g, px + a, py + b, 8, '#12163a'); led(g, px + a, py + b, 4, '#8d9bd6'); } }
      if (k === 0) { if (!glow) for (let i = 0; i < 9; i++) fill(g, '#0b0f2c', px + 50, py + 60 + i * 25, s - 100, 12); }
      else if (k === 2 || k === 3) { const col = NEON[(x + y * 2) % 6]; g.strokeStyle = glow ? col : col; g.globalAlpha = glow ? 0.62 : 0.85; g.lineWidth = 6; for (let i = 0; i < 4; i++) { const yy = py + 60 + i * 56, a = px + 46, m = px + s * (0.35 + r() * 0.3), b = px + s - 46, d = (r() > 0.5 ? 1 : -1) * 28; g.beginPath(); g.moveTo(a, yy); g.lineTo(m, yy); g.lineTo(m + 28, yy + d); g.lineTo(b, yy + d); g.stroke(); led(g, a, yy, 9, col); led(g, b, yy + d, 9, col); } g.globalAlpha = 1; }
    }
    // Светящаяся линия на высоте глаз ведёт вдоль стены.
    const L = h - 1.35 * (h / 3.6); fill(g, glow ? '#0f8fa4' : '#7df6ff', 0, L, w, 12); if (!glow) { fill(g, 'rgba(0,0,20,.45)', 0, L + 12, w, 5); blotches(g, w, h, 20, ['rgba(130,180,255,.07)', 'rgba(6,4,30,.16)'], 90, 260, 6); grain(g, w, h, 8); }
  });
}
/** Балки: тёмный металл со скошенными краями и заклёпками. */
const beam = () => canvasTexture(256, 512, (g, w, h) => { g.fillStyle = grad(g, 0, 0, w, 0, [[0, '#6a79c8'], [0.12, '#46529c'], [0.5, '#39448a'], [0.88, '#2b3472'], [1, '#1c2354']]); g.fillRect(0, 0, w, h); for (let y = 32; y < h; y += 64) for (const x of [28, w - 28]) { led(g, x + 2, y + 3, 11, 'rgba(6,8,34,.6)'); led(g, x, y, 10, '#8d9bd6'); led(g, x - 3, y - 3, 4, '#dfe7ff'); } for (let y = 0; y < h; y += 128) { fill(g, 'rgba(6,8,34,.55)', 0, y, w, 3); fill(g, 'rgba(200,214,255,.3)', 0, y + 3, w, 2); } grain(g, w, h, 10); });
/** Оцинкованный короб: рёбра, швы, стрелки потока. */
const duct = () => canvasTexture(512, 512, (g, w, h) => {
  fill(g, '#93a3c8', 0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = grad(g, x, 0, x + 64, 0, [[0, 'rgba(255,255,255,.4)'], [0.12, 'rgba(30,40,90,.34)'], [0.3, 'rgba(255,255,255,0)'], [0.92, 'rgba(255,255,255,.12)'], [1, 'rgba(20,26,70,.4)']]); g.fillRect(x, 0, 64, h); }
  blotches(g, w, h, 18, ['rgba(255,255,255,.12)', 'rgba(30,36,90,.16)', 'rgba(255,140,60,.08)'], 50, 160, 13); fill(g, 'rgba(20,24,70,.6)', 0, 0, w, 5); fill(g, 'rgba(255,255,255,.35)', 0, 5, w, 3);
  for (let x = 32; x < w; x += 64) { led(g, x, 22, 6, '#5a688f'); led(g, x - 1, 20, 3, '#eef3ff'); } grain(g, w, h, 12);
});
/** Лёд на полу: трещины, иней по краям плит, вмёрзшая мышь. */
const ice = () => canvasTexture(1024, 1024, (g, w) => {
  const c = w / 2, r = rng(44); fill(g, '#9fd2ee', 0, 0, w, w); blotches(g, w, w, 46, ['rgba(255,255,255,.28)', 'rgba(60,130,200,.16)', 'rgba(120,230,255,.18)'], 60, 240, 21);
  g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = 60 + r() * (w - 120), y = 60 + r() * (w - 120), a = r() * 6.28; for (const [col, lw] of [['rgba(40,100,170,.35)', 5], ['rgba(255,255,255,.75)', 2]] as const) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); let X = x, Y = y, A = a; for (let k = 0; k < 5; k++) { X = Math.min(w - 8, Math.max(8, X + Math.cos(A) * 34)); Y = Math.min(w - 8, Math.max(8, Y + Math.sin(A) * 34)); A += ((i * 7 + k * 13) % 10) / 6 - 0.8; g.lineTo(X, Y); } g.stroke(); } x = a; }
  for (let i = 0; i < 2; i++) for (const v of [0, 1]) { fill(g, 'rgba(30,80,150,.5)', v ? i * c : 0, v ? 0 : i * c, v ? 4 : w, v ? w : 4); g.fillStyle = v ? grad(g, i * c, 0, i * c + 60, 0, [[0, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]) : grad(g, 0, i * c, 0, i * c + 60, [[0, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(v ? i * c + 4 : 0, v ? 0 : i * c + 4, v ? 60 : w, v ? w : 60); }
  g.save(); g.translate(740, 300); g.rotate(0.6); g.globalAlpha = 0.42; g.fillStyle = '#31557f'; g.beginPath(); g.ellipse(0, 0, 34, 54, 0, 0, 7); g.fill(); g.strokeStyle = '#31557f'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, -54); g.bezierCurveTo(-60, -120, 60, -150, 10, -210); g.stroke(); fill(g, '#bfe6fa', -1.5, -50, 3, 40); g.restore();
  grain(g, w, w, 7);
});
/** Утеплённые стены холодного зала: стёганые щиты, иней снизу, полоса холодного света. */
function frost(glow: boolean) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const n = 4, c = w / n; fill(g, glow ? '#000' : '#7fa6cc', 0, 0, w, h);
    if (!glow) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const px = x * c + 5, py = y * c + 5, s = c - 10; g.fillStyle = grad(g, px, py, px + s, py + s, [[0, '#eef8ff'], [0.5, '#c4def4'], [1, '#94bbde']]); g.beginPath(); g.roundRect(px, py, s, s, 34); g.fill(); led(g, px + s / 2, py + s / 2, 13, '#6f9cc6'); led(g, px + s / 2 - 2, py + s / 2 - 3, 7, '#f6fcff'); }
      blotches(g, w, h, 22, ['rgba(255,255,255,.25)', 'rgba(40,90,160,.1)'], 70, 220, 17); g.fillStyle = grad(g, 0, h * 0.72, 0, h, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.92)']]); g.fillRect(0, h * 0.72, w, h * 0.28);
      const r = rng(5); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 260; i++) { const x = r() * w, y = h - r() ** 2 * h * 0.4, l = 6 + r() * 22; g.save(); g.translate(x, y); g.rotate(r() * 6.28); for (let k = 0; k < 3; k++) { g.rotate(1.047); g.fillRect(-l / 2, -1, l, 2); } g.restore(); }
    }
    const L = h - 2.1 * (h / 3.6); fill(g, glow ? '#3fd0f0' : '#eaffff', 0, L, w, 14); if (!glow) grain(g, w, h, 6);
  });
}
/** Старая ЭВМ: кремовые шкафы, ряды лампочек, катушки, тумблеры. Повтор 3×6 м. */
function core(glow: boolean) {
  return canvasTexture(1024, 2048, (g, w, h) => {
    const r = rng(1987); fill(g, glow ? '#000' : '#e6d5a8', 0, 0, w, h);
    if (!glow) { blotches(g, w, h, 40, ['rgba(255,255,255,.16)', 'rgba(140,90,30,.12)', 'rgba(90,70,110,.08)'], 90, 300, 3); for (const x of [0, w / 2]) { fill(g, '#8f7a4c', x, 0, 8, h); fill(g, '#fff3cc', x + 8, 0, 4, h); } for (let y = 0; y < h; y += h / 4) { fill(g, '#8f7a4c', 0, y, w, 8); fill(g, '#fff3cc', 0, y + 8, w, 4); } }
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 2; cx++) {
      const X = cx * (w / 2) + 34, Y = cy * (h / 4) + 38, W = w / 2 - 68, k = (cx + cy * 3) % 4;
      if (k === 0) { if (!glow) { g.fillStyle = '#4b4236'; g.beginPath(); g.roundRect(X, Y, W, 250, 20); g.fill(); } for (let j = 0; j < 7; j++) for (let i = 0; i < 13; i++) if (r() > 0.3) led(g, X + 32 + i * 31, Y + 34 + j * 31, 9, r() > 0.55 ? '#ffb04a' : r() > 0.4 ? '#ff5a3a' : '#8dff4a'); if (!glow) for (let i = 0; i < 11; i++) { fill(g, '#5d5140', X + 14 + i * 38, Y + 300, 24, 60); fill(g, i % 3 ? '#f6f0dc' : '#d8483c', X + 18 + i * 38, Y + (i % 2 ? 304 : 330), 16, 26); } }
      else if (k === 1) { if (!glow) { g.fillStyle = '#3f4a58'; g.beginPath(); g.roundRect(X, Y, W, 400, 20); g.fill(); for (const q of [0.28, 0.72]) { led(g, X + W * q, Y + 150, 92, '#1c222b'); led(g, X + W * q, Y + 150, 82, '#8a5a2c'); led(g, X + W * q, Y + 150, 34, '#dfe7ff'); for (let a = 0; a < 3; a++) led(g, X + W * q + Math.cos(a * 2.09) * 58, Y + 150 + Math.sin(a * 2.09) * 58, 15, '#3f4a58'); } fill(g, '#8a5a2c', X + W * 0.28, Y + 250, W * 0.44, 7); } fill(g, glow ? '#a33' : '#ff5a3a', X + 30, Y + 330, 60, 24); fill(g, glow ? '#3a7a1a' : '#8dff4a', X + 110, Y + 330, 60, 24); }
      else if (k === 2) { if (!glow) for (let i = 0; i < 12; i++) fill(g, '#6f5f3c', X + 10, Y + 10 + i * 24, W - 20, 11); fill(g, glow ? '#1c5a12' : '#0c2a0c', X, Y + 316, W, 96); for (let i = 0; i < 9; i++) fill(g, '#7cff5b', X + 20 + (i % 3) * 14, Y + 326 + i * 9, 60 + ((i * 83) % 200), 5); }
      else { if (!glow) { g.fillStyle = '#d2bf8c'; g.beginPath(); g.roundRect(X, Y, W, 410, 20); g.fill(); g.strokeStyle = '#8f7a4c'; g.lineWidth = 5; g.stroke(); const m = X + W / 2; for (const [r2, c] of [[128, '#6b2f1c'], [114, '#fff3cc'], [18, '#c3202e']] as const) led(g, m, Y + 170, r2, c); g.strokeStyle = '#4b4236'; g.lineWidth = 6; for (let i = 0; i < 13; i++) { const a = -3.6 + i * 0.342; g.beginPath(); g.moveTo(m + Math.cos(a) * 92, Y + 170 + Math.sin(a) * 92); g.lineTo(m + Math.cos(a) * 110, Y + 170 + Math.sin(a) * 110); g.stroke(); } g.strokeStyle = '#c3202e'; g.lineWidth = 11; g.beginPath(); g.moveTo(m, Y + 170); g.lineTo(m, Y + 82); g.stroke(); } led(g, X + 60, Y + 360, 14, '#ff3a48'); led(g, X + W - 60, Y + 360, 14, '#ff3a48'); }
    }
    if (!glow) grain(g, w, h, 11);
  });
}

export const CABLES_SKINS: Record<string, Skin> = {
  floor: { crumb: metal(['#2b3470', '#3a4590', '#22e2f5']), u: 2.4, v: 2.4, rough: 0.3, metal: 0.15, glow: 1.5, map: () => floorTiles(false, TONE.cyan), glowMap: () => floorTiles(true, TONE.cyan) },
  plum: { crumb: metal(['#4a2c6e', '#6a4496']), u: 2.4, v: 2.4, rough: 0.3, metal: 0.15, glow: 1.5, map: () => floorTiles(false, TONE.plum), glowMap: () => floorTiles(true, TONE.plum) },
  coal: { crumb: metal(['#1b2044', '#2b3264']), u: 2.4, v: 2.4, rough: 0.34, metal: 0.2, glow: 1.6, map: () => floorTiles(false, TONE.coal), glowMap: () => floorTiles(true, TONE.coal) },
  grate: { crumb: metal(['#5564b8', '#8fa0e8']), u: 1, v: 1, rough: 0.42, metal: 0.35, glow: 1.1, map: () => grating(false), glowMap: () => grating(true) },
  rack: { crumb: electro(['#2b3470', '#22e2f5', '#8dff4a']), u: 2.4, v: 4.8, rough: 0.5, metal: 0.2, glow: 2.6, map: () => racks(false), glowMap: () => racks(true) },
  panel: { crumb: electro(['#39448a', '#22e2f5', '#ff3fa0']), u: 3.6, v: 3.6, rough: 0.46, metal: 0.15, glow: 1.5, map: () => panels(false), glowMap: () => panels(true) },
  beam: { crumb: metal(['#46529c', '#6a79c8']), u: 0.5, v: 1, rough: 0.4, metal: 0.4, map: beam },
  trim: { crumb: metal(['#1a1c3e', '#ff3fa0']), u: 0.7, v: 0.7, rough: 0.5, glow: 1.5, map: () => stripes(false), glowMap: () => stripes(true) },
  duct: { crumb: metal(['#8f9ed8', '#c4d0f8']), u: 1.6, v: 1.6, rough: 0.34, metal: 0.55, map: duct },
  plate: { crumb: metal(['#4a568f', '#7a88c8']), u: 1.2, v: 1.2, rough: 0.36, metal: 0.4, map: plate },
  rubber: { crumb: cloth(['#23263c', '#3a4064'], ['#15172a', '#6a74a0']), u: 1.2, v: 1.2, rough: 0.92, flat: true, glow: 1.6, map: () => rubber(false), glowMap: () => rubber(true) },
  ice: { crumb: frozen(), u: 4, v: 4, rough: 0.08, metal: 0.05, map: ice },
  frost: { crumb: frozen(['#e6f4ff', '#bfe4ff', '#ffffff'], { extra: 'snow' }), u: 3.6, v: 3.6, rough: 0.6, glow: 1.5, map: () => frost(false), glowMap: () => frost(true) },
  core: { crumb: electro(['#4a4270', '#ffb04a', '#e6d5a8']), u: 3, v: 6, rough: 0.52, glow: 2.2, map: () => core(false), glowMap: () => core(true) },
};

const clock = { value: 0 };
export const tickSkins = (t: number): void => { clock.value = t; };
/** Сколько клеток с огоньком в листе по ширине и высоте. */
const BLINK = { rack: [36, 68, 0.55], core: [26, 58, 0.5], floor: [4, 4, 0.12], plum: [4, 4, 0.12], coal: [4, 4, 0.12] } as const;
const patched = new WeakSet<THREE.Material>();
/** Научить огоньки мигать. Звать до первого показа: шейдер собирается один раз. */
export function wakeSkins(): void {
  for (const [name, [nx, ny, depth]] of Object.entries(BLINK)) {
    const m = skinMaterial(`cables:${name}`);
    if (patched.has(m)) continue;
    patched.add(m);
    m.onBeforeCompile = (s) => {
      s.uniforms.uBlink = clock;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBlink;\nfloat hb(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 q = floor(vEmissiveMapUv * vec2(${nx.toFixed(1)}, ${ny.toFixed(1)})); float a = hb(q), b = hb(q + 7.3), on = step(${(1 - depth).toFixed(2)}, a);
            float beat = step(.34, fract(uBlink * (.35 + b * 2.4) + a * 17.)); totalEmissiveRadiance *= mix(1., .16 + .98 * beat, on); }`);
    };
    m.customProgramCacheKey = () => `cables-${name}`;
  }
}
