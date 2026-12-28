/**
 * Покрытия песчаного города. Кладка и брусчатка нарисованы рядами: шейдер dustShader сдвигает каждый ряд на своё расстояние,
 * поэтому один холст 4×4 м не повторяется на стене. Высота ряда обязана совпадать с DUST_ROWS.
 */
import type * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import { earth, plaster as stucco, stone as rock, wood } from './crumbs';
import type { DustMat } from '../../../shared/maps/types';
import { blotches, fill, grain, rng, type G } from './paint';
import type { ExtraSkin, Sides, Skin } from './types';

export type DustSkin = DustMat | Extract<ExtraSkin, 'dustRoof' | 'stoneTop'>;
/** Сколько рядов кладки на одном холсте; у остальных материалов рядов нет. */
export const DUST_ROWS: Partial<Record<DustSkin, number>> = { sandstone: 8, sandDark: 10, tunnelStone: 9, cobble: 16 };

const S = 1024;
type R = () => number;
const pick = <T>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length)];
const surface = (draw: (g: G, w: number) => void) => (): THREE.Texture => canvasTexture(S, S, (g, w) => draw(g, w));
/** Рисунок, выходящий за край, повторяется с другой стороны холста. */
const wrap = (g: G, x: number, y: number, rad: number, draw: () => void) => {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    if (x + ox + rad < 0 || x + ox - rad > S || y + oy + rad < 0 || y + oy - rad > S) continue;
    g.save(); g.translate(x + ox, y + oy); draw(); g.restore();
  }
};
function crack(g: G, r: R, x: number, y: number, len: number, a: number, color: string, w: number, light: string) {
  const pts: [number, number][] = [[0, 0]]; let px = 0, py = 0, d = a;
  for (let i = 0; i < len / 18; i++) { d += (r() - 0.5) * 1.3; d += (a - d) * 0.3; px += Math.cos(d) * 18; py += Math.sin(d) * 18; pts.push([px, py]); }
  wrap(g, x, y, len + 20, () => {
    for (const [c, lw, o] of [[light, w * 0.8, 1.6], [color, w, 0]] as const) {
      g.strokeStyle = c; g.lineJoin = g.lineCap = 'round';
      // К концу трещина сходит на нет.
      for (let i = 1; i < pts.length; i++) { g.lineWidth = lw * (1 - (i / pts.length) * 0.7); g.beginPath(); g.moveTo(pts[i - 1][0] + o, pts[i - 1][1] + o); g.lineTo(pts[i][0] + o, pts[i][1] + o); g.stroke(); }
    }
  });
}
function pebbles(g: G, r: R, count: number, min: number, max: number, tones: readonly string[]) {
  for (let i = 0; i < count; i++) {
    const x = r() * S, y = r() * S, a = min + r() ** 2.4 * (max - min), b = a * (0.6 + r() * 0.35), rot = r() * 3, c = pick(r, tones);
    wrap(g, x, y, a + 8, () => {
      g.rotate(rot); g.fillStyle = 'rgba(84,48,22,.42)'; g.beginPath(); g.ellipse(a * 0.16, a * 0.2, a * 1.06, b * 1.08, 0, 0, 7); g.fill();
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.fill();
      if (a > 4) { g.fillStyle = 'rgba(255,246,220,.45)'; g.beginPath(); g.ellipse(-a * 0.25, -b * 0.3, a * 0.45, b * 0.3, -0.3, 0, 7); g.fill(); }
    });
  }
}

interface Masonry { rows: number; seed: number; tones: readonly string[]; mortar: string; gap: number; round: number; min: number; max: number; wear: number; hi: string; lo: string }
/** Кладка: в каждом ряду блоки разной длины, у каждого свой тон, скруглённые края и сколы. */
function masonry(g: G, o: Masonry) {
  const h = S / o.rows; fill(g, o.mortar, 0, 0, S, S);
  for (let row = 0; row < o.rows; row++) {
    const r = rng(o.seed + row * 977); r(); r();
    const cuts: number[] = []; let x = 0;
    while (x < S - o.min) { const w = o.min + r() * (o.max - o.min); cuts.push(S - x - w < o.min ? S - x : w); x += cuts[cuts.length - 1]; }
    x = r() * S;
    for (const w of cuts) {
      const t = pick(r, o.tones), seed = r() * 1e6, gx = o.gap * (0.7 + r() * 0.6), dy = r() * o.gap * 0.6, bw = w - gx, bh = h - o.gap - dy, y = row * h + o.gap / 2 + dy / 2, bx = x % S;
      for (const ox of [-S, 0]) {
        if (bx + ox + w < 0) continue;
        const q = rng(seed); q();
        g.save(); g.translate(bx + ox + gx / 2, y);
        g.fillStyle = 'rgba(66,36,16,.34)'; g.beginPath(); g.roundRect(-1, 3, bw + 3, bh + 2, o.round); g.fill();
        g.beginPath(); g.roundRect(0, 0, bw, bh, o.round); g.fillStyle = t; g.fill(); g.clip();
        const v = g.createLinearGradient(0, 0, 0, bh); v.addColorStop(0, o.hi); v.addColorStop(0.35, 'rgba(255,255,255,0)'); v.addColorStop(0.7, 'rgba(0,0,0,0)'); v.addColorStop(1, o.lo); g.fillStyle = v; g.fillRect(0, 0, bw, bh);
        fill(g, 'rgba(255,240,205,.30)', 0, 0, bw, 3.5); fill(g, 'rgba(255,240,205,.16)', 0, 0, 3, bh); fill(g, 'rgba(70,38,16,.22)', bw - 3, 0, 3, bh); fill(g, 'rgba(70,38,16,.26)', 0, bh - 4, bw, 4);
        // Следы резца и выбоины.
        for (let i = 0; i < w / 14; i++) { const px = q() * bw, py = q() * bh, l = 4 + q() * 12; g.strokeStyle = q() > 0.5 ? 'rgba(255,238,200,.20)' : 'rgba(90,50,20,.17)'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + l * 0.8, py + l * 0.5); g.stroke(); }
        for (let i = 0; i < 3; i++) if (q() < o.wear) { g.fillStyle = 'rgba(80,44,18,.24)'; const px = q() * bw, py = q() * bh, a = 4 + q() * 9; g.beginPath(); g.ellipse(px, py, a, a * 0.7, q() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,205,.28)'; g.beginPath(); g.ellipse(px + 1.5, py + a * 0.5, a * 0.8, 2, 0, 0, 7); g.fill(); }
        g.restore();
        // Отбитый угол: многоугольник цвета шва с светлой кромкой скола.
        if (q() < o.wear) {
          const cx = q() > 0.5 ? bx + ox + gx / 2 : bx + ox + gx / 2 + bw, s = cx > bx + ox + w / 2 ? -1 : 1, top = q() > 0.45, cy = top ? y : y + bh, d = top ? 1 : -1, a = 12 + q() * 26, b = 10 + q() * 24;
          g.beginPath(); g.moveTo(cx - s * 2, cy - d * 2); g.lineTo(cx + s * a, cy - d * 2); g.lineTo(cx + s * a * 0.55, cy + d * b * 0.4); g.lineTo(cx + s * a * 0.35, cy + d * b * 0.75); g.lineTo(cx - s * 2, cy + d * b); g.closePath();
          g.fillStyle = o.mortar; g.fill(); g.strokeStyle = 'rgba(255,240,205,.34)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx + s * a, cy); g.lineTo(cx + s * a * 0.55, cy + d * b * 0.4); g.lineTo(cx + s * a * 0.35, cy + d * b * 0.75); g.lineTo(cx, cy + d * b); g.stroke();
        }
      }
      x += w;
    }
  }
}

function sand(g: G) {
  const r = rng(41); fill(g, '#c99c60', 0, 0, S, S);
  blotches(g, S, S, 46, ['rgba(236,197,134,.34)', 'rgba(176,122,66,.24)', 'rgba(226,178,110,.3)'], 60, 230, 5);
  // Рябь от ветра: короткие дуги светлой и тёмной стороной.
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, l = 26 + r() * 60, b = 3 + r() * 7;
    wrap(g, x, y, l + 12, () => { g.lineCap = 'round'; for (const [c, o] of [['rgba(133,86,41,.17)', 2.5], ['rgba(255,230,176,.26)', -1.5]] as const) { g.strokeStyle = c; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-l / 2, o); g.quadraticCurveTo(0, b + o, l / 2, o); g.stroke(); } });
  }
  pebbles(g, r, 420, 1.6, 4, ['#a87a48', '#e9c994', '#8f6238', '#c79c66']);
  pebbles(g, r, 64, 5, 17, ['#c9a273', '#b58a5a', '#dcbb8a', '#a67f58', '#9d8b78']);
  grain(g, S, S, 26);
}
function cobble(g: G) {
  const n = 16, c = S / n; fill(g, '#93703f', 0, 0, S, S); blotches(g, S, S, 20, ['rgba(200,155,95,.3)', 'rgba(70,40,20,.2)'], 40, 120, 8);
  const tones = ['#ab875a', '#a07d52', '#b6946a', '#98754c', '#a68662', '#b08b58', '#9d8468'];
  for (let y = 0; y < n; y++) {
    const r = rng(300 + y * 71); r(); r(); let x = r() * c; const end = x + S;
    while (x < end - 4) {
      let w = c * (0.95 + r() * 0.75); if (end - x - w < c * 0.7) w = end - x;
      const t = pick(r, tones), k = r();
      for (const ox of [-S, 0]) {
        const px = x + ox + 4, py = y * c + 4 + k * 2, pw = w - 8, ph = c - 9 - k * 2; if (px > S || px + pw < 0) continue;
        g.fillStyle = 'rgba(64,38,18,.4)'; g.beginPath(); g.roundRect(px, py + 3, pw + 2, ph + 2, 17); g.fill();
        g.fillStyle = t; g.beginPath(); g.roundRect(px, py, pw, ph, 16); g.fill();
        const q = g.createRadialGradient(px + pw * 0.4, py + ph * 0.34, 2, px + pw * 0.45, py + ph * 0.45, pw * 0.7); q.addColorStop(0, 'rgba(255,232,190,.26)'); q.addColorStop(0.55, 'rgba(255,232,190,.06)'); q.addColorStop(1, 'rgba(60,32,12,.2)'); g.fillStyle = q; g.beginPath(); g.roundRect(px, py, pw, ph, 16); g.fill();
      }
      x += w;
    }
  }
  grain(g, S, S, 18);
}
function plaster(g: G) {
  const r = rng(77); fill(g, '#d9ae74', 0, 0, S, S);
  blotches(g, S, S, 40, ['rgba(250,216,160,.36)', 'rgba(196,142,82,.2)', 'rgba(240,196,132,.3)'], 70, 260, 9);
  // Мазки кельмы.
  for (let i = 0; i < 240; i++) { const x = r() * S, y = r() * S, a = 34 + r() * 70, t = r() * 6.3; wrap(g, x, y, a + 8, () => { g.strokeStyle = r() > 0.5 ? 'rgba(255,232,186,.17)' : 'rgba(150,98,48,.10)'; g.lineWidth = 5 + r() * 9; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, a, t, t + 0.9); g.stroke(); }); }
  for (let i = 0; i < 9; i++) crack(g, r, r() * S, r() * S, 90 + r() * 190, 1.2 + r() * 0.9, 'rgba(108,64,28,.62)', 3.6, 'rgba(255,236,196,.5)');
  for (let i = 0; i < 16; i++) crack(g, r, r() * S, r() * S, 40 + r() * 60, r() * 6.3, 'rgba(118,72,34,.42)', 2.2, 'rgba(255,236,196,.3)');
  pebbles(g, r, 60, 2, 5, ['rgba(140,92,46,.5)', 'rgba(255,234,190,.6)']);
  grain(g, S, S, 14);
}
/** Доски поперёк или вдоль: щели, волокна, сучки, шляпки гвоздей. */
function boards(g: G, n: number, tones: readonly string[], gapC: string, seed: number, nails: number) {
  const c = S / n;
  for (let i = 0; i < n; i++) {
    const r = rng(seed + i * 313); r(); r(); fill(g, pick(r, tones), i * c, 0, c, S);
    g.save(); g.beginPath(); g.rect(i * c, 0, c, S); g.clip();
    for (let k = 0; k < 11; k++) { const x = i * c + r() * c, a = 2 + r() * 6, p = Math.floor(1 + r() * 2.9); g.strokeStyle = r() > 0.4 ? 'rgba(60,32,14,.26)' : 'rgba(255,224,176,.22)'; g.lineWidth = 1.6 + r() * 3; g.beginPath(); for (let y = 0; y <= S; y += 32) g.lineTo(x + Math.sin((y / S) * Math.PI * 2 * p + k) * a, y); g.stroke(); }
    for (let k = 0; k < 2; k++) { const x = i * c + c * (0.25 + r() * 0.5), y = 60 + r() * (S - 120); for (const [q, col] of [[15, 'rgba(66,34,14,.34)'], [9, 'rgba(48,24,10,.55)']] as const) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, q * 0.7, q, 0, 0, 7); g.fill(); } }
    g.restore();
    fill(g, gapC, i * c - 4, 0, 8, S); fill(g, 'rgba(255,226,180,.34)', i * c + 4, 0, 4, S); fill(g, 'rgba(50,26,10,.25)', i * c + c - 9, 0, 5, S);
    for (let k = 0; k < nails; k++) for (const nx of [0.22, 0.78]) { const x = i * c + c * nx, y = ((k + 0.5) / nails) * S + (r() - 0.5) * 14; g.fillStyle = 'rgba(40,22,12,.75)'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = 'rgba(214,190,160,.7)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.6, 0, 7); g.fill(); }
  }
  fill(g, gapC, S - 4, 0, 4, S);
}
function blueDoor(g: G) {
  boards(g, 6, ['#4ba3c2', '#429abb', '#58adc8', '#479fc0'], 'rgba(9,44,66,.9)', 610, 4);
  const r = rng(88);
  // Облупилась до дерева: пятно, светлая кромка краски над ним.
  for (let i = 0; i < 46; i++) {
    const x = r() * S, y = r() ** 0.7 * S, a = 7 + r() ** 3 * 52, seed = r() * 1e5;
    const blob = (k: number) => { const q = rng(seed); g.beginPath(); for (let j = 0; j < 13; j++) { const t = (j / 13) * 6.283, d = a * k * (0.62 + q() * 0.6); g.lineTo(Math.cos(t) * d * 0.62, Math.sin(t) * d * 1.35); } g.closePath(); };
    wrap(g, x, y, a * 2.2, () => { g.fillStyle = 'rgba(150,220,236,.75)'; blob(1.16); g.fill(); g.fillStyle = '#a8763f'; blob(1); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(70,38,14,.4)'; g.fillRect(-a * 2, -a * 2, a * 4, a * 0.9); g.restore(); });
  }
  blotches(g, S, S, 22, ['rgba(190,235,240,.16)', 'rgba(6,34,60,.18)'], 60, 200, 12); grain(g, S, S, 14);
}
/** Резная решётка из ромбов: бордюры бывают любой высоты и на любой отметке, поэтому рисунок без верха и низа. */
function trim(g: G) {
  const n = 4, c = S / n; fill(g, '#d2a86c', 0, 0, S, S); blotches(g, S, S, 24, ['rgba(255,232,186,.28)', 'rgba(150,100,52,.22)'], 40, 160, 6);
  g.lineJoin = 'round';
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) for (const [ox, oy] of [[0, 0], [0.5, 0.5]] as const) {
    const px = (x + ox) * c, py = (y + oy) * c, rhomb = (k: number, dy = 0) => { g.beginPath(); g.moveTo(px - c * k, py + dy); g.lineTo(px, py - c * k + dy); g.lineTo(px + c * k, py + dy); g.lineTo(px, py + c * k + dy); g.closePath(); };
    g.fillStyle = 'rgba(104,62,28,.36)'; rhomb(0.39); g.fill(); g.fillStyle = '#c0945c'; rhomb(0.37, 4); g.fill();
    g.fillStyle = 'rgba(104,62,28,.3)'; rhomb(0.22, 4); g.fill(); g.fillStyle = '#e0b87e'; rhomb(0.21); g.fill(); g.fillStyle = 'rgba(255,240,205,.4)'; rhomb(0.1, -8); g.fill();
  }
  grain(g, S, S, 16);
}
function roof(g: G) {
  const r = rng(19); fill(g, '#c99f68', 0, 0, S, S); blotches(g, S, S, 50, ['rgba(240,205,150,.3)', 'rgba(140,92,48,.22)'], 50, 220, 14);
  pebbles(g, r, 260, 2, 7, ['#a87c4c', '#e2c08c', '#8e683f']);
  for (let i = 0; i < 9; i++) crack(g, r, r() * S, r() * S, 120 + r() * 160, r() * 6.3, 'rgba(100,60,28,.5)', 3.4, 'rgba(255,236,196,.35)');
  grain(g, S, S, 24);
}

const stone = (o: Masonry, amount = 18) => surface((g) => { masonry(g, o); blotches(g, S, S, 22, ['rgba(255,226,170,.12)', 'rgba(90,50,24,.10)'], 60, 200, o.seed); grain(g, S, S, amount); });
const HI = 'rgba(255,236,196,.28)', LO = 'rgba(104,58,24,.26)';

export const DUST_SKINS: Record<DustSkin, Skin> = {
  sandGround: { crumb: earth(['#c99c60', '#d8b279', '#a87a48'], ['#a87a48', '#7d5630']), u: 4, v: 4, rough: 1, flat: true, map: surface(sand) },
  cobble: { crumb: rock(['#ab875a', '#b6946a', '#98754c'], ['#93703f', '#6b4c2c']), u: 4, v: 4, rough: 1, flat: true, map: surface(cobble) },
  sandstone: { crumb: rock(['#d6aa6e', '#e2bf8e', '#bd9b78'], ['#e8cf9e', '#a67a47']), u: 4, v: 4, rough: 1, flat: true, map: stone({ rows: 8, seed: 21, tones: ['#d6aa6e', '#c99c62', '#deb884', '#c39a6c', '#d6ae7e', '#cda47a', '#e2bf8e', '#bd9b78', '#d9a878'], mortar: '#a67a47', gap: 8, round: 13, min: 170, max: 330, wear: 0.3, hi: HI, lo: LO }) },
  sandPlaster: { crumb: stucco(['#d9ae74', '#f0c488', '#b98a54'], '#b0683c'), u: 4, v: 4, rough: 1, flat: true, map: surface(plaster) },
  sandDark: { crumb: rock(['#a88058', '#b38d64', '#906e4e'], ['#c79f74', '#6b4c34']), u: 3, v: 3, rough: 1, flat: true, map: stone({ rows: 10, seed: 57, tones: ['#a88058', '#9b7650', '#b38d64', '#906e4e', '#a98766'], mortar: '#6b4c34', gap: 8, round: 12, min: 120, max: 260, wear: 0.38, hi: 'rgba(255,226,180,.24)', lo: 'rgba(40,20,10,.3)' }) },
  oldWood: { crumb: wood(['#b08050', '#bd8d5a', '#987049'], 0.2, '#dcb27a'), u: 1.2, v: 1.2, rough: 1, flat: true, map: surface((g) => { boards(g, 6, ['#b08050', '#a27347', '#bd8d5a', '#987049', '#ad8557'], 'rgba(52,30,16,.92)', 210, 3); blotches(g, S, S, 16, ['rgba(255,226,180,.14)', 'rgba(50,24,10,.16)'], 60, 180, 4); grain(g, S, S, 16); }) },
  blueDoor: { crumb: wood(['#4ba3c2', '#58adc8', '#a8763f'], 0.25, '#c99860'), u: 1.5, v: 2.6, rough: 1, flat: true, map: surface(blueDoor) },
  stoneTrim: { crumb: rock(['#d2a86c', '#e0b87e'], ['#e8cf9e', '#a67a47']), u: 1, v: 1, rough: 1, flat: true, map: surface(trim) },
  tunnelStone: { crumb: rock(['#8f8a90', '#9c969a', '#787380'], ['#b3aeb4', '#5b5560']), u: 4, v: 4, rough: 1, flat: true, map: stone({ rows: 9, seed: 93, tones: ['#8f8a90', '#827d86', '#9c969a', '#787380', '#8d8884', '#978d84'], mortar: '#5b5560', gap: 7, round: 14, min: 150, max: 330, wear: 0.34, hi: 'rgba(240,244,255,.18)', lo: 'rgba(26,20,40,.28)' }) },
  dustRoof: { crumb: earth(['#c99f68', '#e2c08c'], ['#a87c4c', '#7a5230']), u: 4, v: 4, rough: 1, flat: true, map: surface(roof) },
  stoneTop: { crumb: rock(['#d8b27c', '#dfbd8a'], ['#e8cf9e', '#a07444']), u: 2, v: 2, rough: 1, flat: true, map: surface((g) => { masonry(g, { rows: 4, seed: 5, tones: ['#d8b27c', '#cda56e', '#dfbd8a', '#d2ab78'], mortar: '#a07444', gap: 8, round: 14, min: 300, max: 420, wear: 0.3, hi: 'rgba(255,240,205,.12)', lo: 'rgba(104,58,24,.10)' }); grain(g, S, S, 20); }) },
};
export const DUST_SIDES: Sides = { sandstone: { top: 'stoneTop' }, sandPlaster: { top: 'dustRoof' }, sandDark: { top: 'stoneTop' }, stoneTrim: { top: 'stoneTop' } };
