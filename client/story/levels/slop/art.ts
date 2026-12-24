/** Краски леса и картинки, нарисованные кодом: кожа-кора, вывески с тарабарщиной, капча. */
import * as THREE from 'three';
import type { Region } from '../../../world/props/build';
import { FAT, HAND, block, cat, dot, duck, fill, line, paperMat, picture, robot, rr, text, whole, type G } from '../../../world/props/paint';
import { PICS, type Pic } from '../../../../shared/story/levels/slop/spots';

export const INK = '#2a1040';
export const C = {
  coral: '#ff7a6b', pink: '#ff4fa8', peach: '#ffb27a', mint: '#3fe0b0', teal: '#12b5b0', lime: '#b6f23a', sun: '#ffd23f', orange: '#ff8a2a', violet: '#8a3ff0', plum: '#5a1f8f', sky: '#4fd6ff', cream: '#fff0d8', wood: '#a5573a', blood: '#e0245e',
} as const;
/** Кожа деревьев: низ, середина, верх; ноготь; листва. */
export const TONES = [
  { low: '#8f1f6a', mid: '#ff5f8f', high: '#ffc08a', nail: '#5ff2e0', leaf: ['#19cfc0', '#0fa39c', '#7df0d0'] },
  { low: '#1b5a8a', mid: '#2fcbb4', high: '#d8ff8a', nail: '#ff4fa8', leaf: ['#ff4fa8', '#d02a86', '#ff9fd0'] },
  { low: '#a03a1a', mid: '#ff9a4a', high: '#ffe68a', nail: '#8a3ff0', leaf: ['#9a4bff', '#6a22d0', '#d09aff'] },
  { low: '#3a1a80', mid: '#a45bff', high: '#ffa8e0', nail: '#ffd23f', leaf: ['#ffb02e', '#f07a1a', '#ffe07a'] },
  { low: '#2a6a2a', mid: '#9ae03a', high: '#fff08a', nail: '#ff5a4a', leaf: ['#ff6a5a', '#e03a5a', '#ffb09a'] },
] as const;
export type Tone = (typeof TONES)[number];

/** Кора-кожа: перелив снизу вверх и папиллярные линии, как годовые кольца. */
export function bark(n: number): Region {
  const t = TONES[n % TONES.length];
  return whole(paperMat(picture(`slop-bark${n % TONES.length}`, 128, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, t.low); q.addColorStop(0.32, t.mid); q.addColorStop(0.8, t.high); q.addColorStop(1, t.high); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, i * 8 + Math.sin(x * 0.07 + i * 0.6) * 5 + Math.sin(x * 0.19 + i) * 2); g.strokeStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(60,0,70,.13)'; g.lineWidth = 2.5; g.stroke(); }
  }), 0.55));
}
/** Плавный перелив из трёх красок по высоте детали; stripes — поперечные полоски. */
export function blend(key: string, low: string, mid: string, high: string, stripes = 0): Region {
  return whole(paperMat(picture(`slop-blend-${key}`, 64, 256, (g, w, h) => {
    const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, low); q.addColorStop(0.5, mid); q.addColorStop(1, high); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < stripes; i++) { g.fillStyle = 'rgba(80,20,10,.28)'; g.beginPath(); g.ellipse(w / 2, (i + 0.5) * (h / stripes), w * 0.62, (h / stripes) * 0.2, 0.12, 0, 7); g.fill(); }
  }), 0.5));
}

// ───────────── вывески ─────────────

export interface SignArt { lines: string[]; bg: string; ink: string }
export const SIGNS: readonly SignArt[] = [
  { lines: ['ЛЕС →', '← ТОЖЕ ЛЕСС', 'ВЫХОДД НЕТЪ'], bg: '#ffe9c0', ink: '#a01f6a' },
  { lines: ['КОФЪЕЙНЯ', '«У ЪУРИЯ»', 'латтэ с рукой'], bg: '#b8ffe6', ink: '#14506a' },
  { lines: ['ОСТОРОШНО', 'ВНИС', 'ВЕРХОМ'], bg: '#ffd23f', ink: '#2a1040' },
  { lines: ['НЕ КОРМИТЬ', 'КОТТА ХЛЕБОМ', 'ОН И ЕСТЬ'], bg: '#ffc2dd', ink: '#6a1f8f' },
  { lines: ['УЛ. ОДИНАКОВАЯ', 'дома 5, 5, 5, 5', 'и 5'], bg: '#d8f6a0', ink: '#1f5a3a' },
  { lines: ['РЕКА ПИКСЕЛЬ', 'глубена 256', 'не пить: шум'], bg: '#a8e8ff', ink: '#28308a' },
  { lines: ['АФТОБУС №404', 'не найдден', 'ждите 7 лап'], bg: '#ffdf9a', ink: '#8a2f1f' },
  { lines: ['ТАМ РУКА', 'не здоро-', 'вайтеся!!'], bg: '#ff9a8a', ink: '#40102a' },
];
export const signArt = (n: number): Region => {
  const s = SIGNS[n % SIGNS.length];
  return whole(paperMat(picture(`slop-sign${n % SIGNS.length}`, 512, 384, (g, w, h) => {
    fill(g, s.bg, 0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(90,40,20,.16)'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, i * 46 + Math.sin(x * 0.02 + i) * 9); g.stroke(); }
    rr(g, 16, 16, w - 32, h - 32, 30, undefined, s.ink, 12);
    s.lines.forEach((l, i) => { g.save(); g.translate(w / 2, 86 + i * 106); g.rotate((i - 1) * 0.02 * (n % 2 ? -1 : 1)); g.scale(1, 1 + 0.12 * Math.sin(n + i * 2)); text(g, l, 0, 0, { size: i ? 64 : 84, color: s.ink, max: w - 84, font: i === 2 ? HAND : FAT }); g.restore(); });
  }), 0.8));
};
export const words = (key: string, w: number, h: number, lines: string[], bg: string, ink: string): Region => whole(paperMat(picture(`slop-words-${key}`, w, h, (g, W, H) => { fill(g, bg, 0, 0, W, H); block(g, lines, W * 0.05, H * 0.06, W * 0.9, H * 0.88, { color: ink }); }), 0.7));

/** Шедевры на мольбертах. */
export const easelArt = (n: number): Region => whole(paperMat(picture(`slop-easel${n % 3}`, 384, 512, (g, w, h) => {
  if (n % 3 === 0) {
    // Мона Лиза и её двенадцать пальцев.
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7fa06a'); q.addColorStop(1, '#3a3a2a'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2218'; g.beginPath(); g.ellipse(192, 190, 108, 140, 0, 0, 7); g.fill(); g.fillRect(96, 200, 192, 220); g.fillStyle = '#e8bc88'; g.beginPath(); g.ellipse(192, 180, 70, 92, 0, 0, 7); g.fill(); g.fillRect(160, 250, 64, 60);
    for (const x of [164, 222]) { dot(g, x, 168, 12, '#fff', INK, 3); dot(g, x + 3, 170, 6, INK); } dot(g, 193, 148, 9, '#fff', INK, 3); dot(g, 195, 149, 5, INK);
    line(g, [[166, 222], [192, 230], [222, 218]], '#8a3a2a', 6); g.fillStyle = '#4a2f22'; g.beginPath(); g.ellipse(192, 430, 170, 130, 0, 0, 7); g.fill();
    for (let i = 0; i < 12; i++) { g.save(); g.translate(96 + i * 17, 400 + (i % 3) * 7); g.rotate(-0.4 + i * 0.07); rr(g, -8, -8, 16, 74, 8, '#e8bc88', '#8a5a3a', 3); g.restore(); }
  } else if (n % 3 === 1) {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff9a4a'); q.addColorStop(0.55, '#ff4fa8'); q.addColorStop(1, '#4a1f8f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (const [x, y] of [[120, 190], [270, 150]] as const) { g.fillStyle = '#d99a4a'; g.beginPath(); g.ellipse(x, y, 82, 52, 0.2, 0, 7); g.fill(); g.save(); g.translate(x, y); g.scale(0.52, 0.52); cat('#e8a85a')(g); g.restore(); }
    text(g, 'КОТЫ', 192, 352, { size: 90, color: '#fff', max: 330 }); text(g, 'холст, тесто', 192, 432, { size: 42, color: '#ffe08a', font: HAND });
  } else {
    fill(g, '#fff6e0', 0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) { const k = Math.min(1, y / 13); if (Math.sin(x * 91 + y * 37) * 0.5 + 0.5 < k) fill(g, ['#ff4fa8', '#19cfc0', '#ffd23f', '#8a3ff0', '#b6f23a'][(x * 7 + y * 3) % 5], x * 32, y * 32, 32, 32); }
    g.save(); g.translate(192, 170); g.scale(1.2, 1.2); hand6(g, 6, '#ffb27a'); g.restore();
  }
  g.strokeStyle = '#7a3a1a'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
}), 0.7));

/** Фрески на задней стене храма: их видно с арены. */
export const muralArt = (n: number): Region => whole(paperMat(picture(`slop-mural${n}`, 640, 512, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, n ? '#ffb45a' : '#3a1f80'); q.addColorStop(1, n ? '#ff4fa8' : '#12b5b0'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; line(g, [[w / 2, h * 0.46], [w / 2 + Math.cos(a - 0.05) * 620, h * 0.46 + Math.sin(a - 0.05) * 620], [w / 2 + Math.cos(a + 0.05) * 620, h * 0.46 + Math.sin(a + 0.05) * 620]], 'rgba(0,0,0,0)', 1, true, 'rgba(255,240,170,.22)'); }
  g.save(); g.translate(w / 2, h * 0.44); g.scale(1.85, 1.85);
  if (n) { hand6(g, 6, '#ffcf9a'); dot(g, -16, 34, 12, '#fff', INK, 5); dot(g, 16, 34, 12, '#fff', INK, 5); dot(g, -14, 36, 5, INK); dot(g, 18, 36, 5, INK); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(0, 52, 14, 0.2, 2.94); g.stroke(); }
  else { g.save(); g.scale(0.72, 0.72); g.translate(-66, 0); cat('#f2a65a')(g); g.restore(); g.save(); g.translate(62, 6); g.scale(0.62, 0.62); robot()(g); g.restore(); text(g, '=', 6, 8, { size: 60, color: '#fff' }); }
  g.restore();
  text(g, n ? 'И СОТВОРИЛА СЕТЬ РУКУ' : 'НЕ РОБОТ. ЧЕСТНО', w / 2, h - 74, { size: 50, max: w - 80, color: '#fff' }); text(g, n ? 'и увидела, что многовато' : '(заверено котом)', w / 2, h - 34, { size: 30, max: w - 80, color: '#fff0c0', font: HAND });
  g.strokeStyle = '#ffd23f'; g.lineWidth = 20; g.strokeRect(10, 10, w - 20, h - 20); g.strokeStyle = '#a05a1a'; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h - 48);
}), 0.8));

// ───────────── капча ─────────────

/** Ладонь с n пальцами в кадре ±100. */
export function hand6(g: G, n: number, skin = '#ffb27a'): void {
  g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round';
  for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1; g.save(); g.translate(Math.sin(a) * 34, 22 - Math.cos(a) * 26); g.rotate(a); rr(g, -12, -78 + Math.abs(a) * 16, 24, 84, 12, skin, INK, 7); g.restore(); }
  g.beginPath(); g.ellipse(0, 40, 48, 44, 0, 0, 7); g.fillStyle = skin; g.fill(); g.stroke(); rr(g, -24, 66, 48, 38, 6, '#ff4fa8', INK, 7);
}
const PIC: Record<Pic, (g: G) => void> = {
  light: (g) => { rr(g, -10, 40, 20, 70, 4, '#8a93a8', INK, 6); rr(g, -42, -96, 84, 146, 20, '#3a3d5a', INK, 8); dot(g, 0, -62, 20, '#ff3b47', INK, 5); dot(g, 0, -22, 20, '#ffd23f', INK, 5); dot(g, 0, 18, 20, '#4fe07a', INK, 5); },
  bus: (g) => { rr(g, -96, -58, 192, 104, 18, '#ffb02e', INK, 8); for (let i = 0; i < 4; i++) rr(g, -82 + i * 42, -42, 34, 38, 6, '#a8e8ff', INK, 5); fill(g, '#ff4fa8', -92, 14, 184, 12); for (const x of [-56, 0, 56]) { dot(g, x, 50, 20, INK); dot(g, x, 50, 9, '#c9d2e0'); } },
  cat: (g) => cat('#f2a65a')(g), hand5: (g) => hand6(g, 5), hand6: (g) => hand6(g, 6), duck: (g) => duck(g),
  cone: (g) => { line(g, [[-62, 76], [-18, -84], [18, -84], [62, 76]], INK, 9, true, '#ff7a2a'); line(g, [[-34, -20], [34, -20], [42, 12], [-42, 12]], INK, 5, true, '#fff'); rr(g, -84, 70, 168, 24, 8, '#ff7a2a', INK, 8); },
  shrimp: (g) => { g.lineCap = 'round'; for (const [c, w] of [[INK, 64], ['#ff8a7a', 48]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 6, 52, -2.2, 1.9); g.stroke(); } for (let i = 0; i < 5; i++) { const a = -1.7 + i * 0.75; line(g, [[Math.cos(a) * 32, 6 + Math.sin(a) * 32], [Math.cos(a) * 74, 6 + Math.sin(a) * 74]], 'rgba(120,20,40,.5)', 5); } dot(g, -34, -46, 11, '#fff', INK, 5); dot(g, -36, -46, 5, INK); line(g, [[-50, -56], [-92, -88]], INK, 6); line(g, [[-52, -48], [-98, -60]], INK, 6); },
  robot: (g) => robot()(g), house: (g) => { rr(g, -62, -14, 124, 100, 6, '#ffe0b0', INK, 8); line(g, [[-84, -10], [0, -88], [84, -10]], INK, 9, true, '#ff4fa8'); rr(g, -18, 26, 36, 60, 4, '#8a4a2a', INK, 6); rr(g, 28, 14, 26, 26, 4, '#a8e8ff', INK, 5); },
};
/** Лист картинок капчи: 4×3 клетки по 256. */
export const captchaSheet = (): THREE.CanvasTexture => picture('slop-captcha', 1024, 768, (g, w, h) => {
  fill(g, '#fff', 0, 0, w, h);
  PICS.forEach((p, i) => {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 256, q = g.createLinearGradient(x, y, x, y + 256), sky = [['#aee6ff', '#dff7c8'], ['#ffd6ec', '#fff0c8'], ['#ffe2b0', '#ffc0a0'], ['#c8f6e8', '#e8ffd0'], ['#e0d0ff', '#ffd8f0']][i % 5];
    q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1]); g.fillStyle = q; g.fillRect(x, y, 256, 256);
    g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x + 128, y + 128); PIC[p](g); g.restore();
  });
});
