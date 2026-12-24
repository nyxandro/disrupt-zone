/** Картинки технических мобов и снарядов: экраны-лица, таблички, наклейки, фактуры. Одна текстура на всех, рисуется при первом обращении. */
import * as THREE from 'three';
import { FONT, INK, TAU, packAtlas, seeded, type AtlasOut, type G, type Sprite } from '../../../fx/draw';

const MONO = '"Consolas", "DejaVu Sans Mono", "Courier New", monospace';

function text(g: G, s: string, x: number, y: number, px: number, color: string, max?: number, font = FONT, weight = 900): void {
  g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(s, x, y, max);
}
function rr(g: G, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function line(g: G, pts: readonly (readonly [number, number])[], w: number, color: string): void {
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = color; g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
}

// ───────── Лицо тупой нейронки, 256×192 ─────────
const FW = 256, FH = 192, MINT = '#6dffd2';
/** Лиц много, поэтому в атласе они чуть меньше, чем нарисованы. */
const shrink = (draw: (g: G) => void): Sprite => [208, 156, (g) => { g.scale(208 / FW, 156 / FH); draw(g); }];
/** Строки развёртки и лёгкая виньетка: видно, что это экран, а не наклейка. */
function screen(g: G, a: string, b: string): void {
  const l = g.createRadialGradient(FW / 2, FH * 0.42, 10, FW / 2, FH / 2, FW * 0.62); l.addColorStop(0, a); l.addColorStop(1, b);
  g.fillStyle = l; g.fillRect(0, 0, FW, FH);
}
function lines(g: G): void { g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < FH; y += 6) g.fillRect(0, y, FW, 2); }
type Eyes = 'open' | 'blink' | 'smug' | 'hurt' | 'rage' | 'heart' | 'dead' | 'trip';
type Mouth = 'smile' | 'talk' | 'smirk' | 'wave' | 'teeth' | 'flat';
function face(eyes: Eyes, mouth: Mouth, c = MINT, a = '#12475a', b = '#071823'): Sprite {
  return shrink((g) => {
    screen(g, a, b);
    g.shadowColor = c; g.shadowBlur = 14;
    for (const s of [-1, 1]) {
      const x = 128 + s * 56, y = 72;
      g.fillStyle = c;
      if (eyes === 'open') { g.beginPath(); g.ellipse(x, y, 21, 29, 0, 0, TAU); g.fill(); g.save(); g.shadowBlur = 0; g.fillStyle = b; g.beginPath(); g.arc(x + 3, y + 5, 11, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 8, y - 3, 5, 0, TAU); g.fill(); g.restore(); }
      if (eyes === 'blink') line(g, [[x - 20, y + 4], [x, y + 9], [x + 20, y + 4]], 11, c);
      if (eyes === 'smug') { g.save(); g.beginPath(); g.rect(x - 30, y - 6, 60, 40); g.clip(); g.beginPath(); g.ellipse(x, y, 23, 27, 0, 0, TAU); g.fill(); g.restore(); g.save(); g.shadowBlur = 0; g.fillStyle = b; g.beginPath(); g.arc(x + 8, y + 7, 9, 0, TAU); g.fill(); g.restore(); line(g, [[x - 26, y - 14 - (s > 0 ? 12 : 0)], [x + 26, y - 16 - (s > 0 ? 18 : 0)]], 10, c); }
      if (eyes === 'hurt') line(g, [[x - s * 20, y - 20], [x + s * 16, y], [x - s * 20, y + 20]], 12, c);
      if (eyes === 'rage') { g.beginPath(); g.moveTo(x - s * 30, y - 2 + 14); g.lineTo(x + s * 30, y - 26); g.lineTo(x + s * 26, y + 20); g.quadraticCurveTo(x, y + 36, x - s * 28, y + 14); g.fill(); }
      if (eyes === 'heart') { g.beginPath(); g.moveTo(x, y + 28); g.bezierCurveTo(x - 46, y - 6, x - 22, y - 36, x, y - 12); g.bezierCurveTo(x + 22, y - 36, x + 46, y - 6, x, y + 28); g.fill(); }
      if (eyes === 'trip') { g.save(); g.lineWidth = 7; g.lineCap = 'round'; const h = ['#ff4fa3', '#ffd23f', '#7cff5b', '#22d3ee']; for (let q = 0; q < 4; q++) { g.strokeStyle = h[(q + (s > 0 ? 2 : 0)) % 4]; g.shadowColor = h[(q + (s > 0 ? 2 : 0)) % 4]; g.beginPath(); for (let i = 0; i <= 12; i++) { const w = (q * 12 + i) * 0.27, r = (q * 12 + i) * 0.64; g.lineTo(x + Math.cos(w * s) * r, y + Math.sin(w * s) * r); } g.stroke(); } g.restore(); }
      if (eyes === 'dead') { line(g, [[x - 17, y - 17], [x + 17, y + 17]], 12, c); line(g, [[x + 17, y - 17], [x - 17, y + 17]], 12, c); }
    }
    const y = 136;
    if (mouth === 'smile') { g.beginPath(); g.moveTo(74, y - 12); g.quadraticCurveTo(128, y + 52, 182, y - 12); g.quadraticCurveTo(128, y + 8, 74, y - 12); g.fillStyle = c; g.fill(); g.lineWidth = 8; g.strokeStyle = c; g.lineJoin = 'round'; g.stroke(); }
    if (mouth === 'talk') { g.beginPath(); g.moveTo(84, y - 14); g.quadraticCurveTo(128, y - 4, 172, y - 14); g.quadraticCurveTo(166, y + 36, 128, y + 38); g.quadraticCurveTo(90, y + 36, 84, y - 14); g.fillStyle = c; g.fill(); g.shadowBlur = 0; g.fillStyle = '#ff5c8a'; g.beginPath(); g.ellipse(128, y + 26, 22, 10, 0, 0, TAU); g.fill(); }
    if (mouth === 'smirk') { g.beginPath(); g.moveTo(92, y + 6); g.quadraticCurveTo(140, y + 30, 182, y - 20); g.lineWidth = 12; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); }
    if (mouth === 'wave') { g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(78 + i * 4.2, y + 6 + Math.sin(i * 1.05) * 9); g.lineWidth = 10; g.strokeStyle = c; g.stroke(); }
    if (mouth === 'teeth') { rr(g, 74, y - 14, 108, 38, 12, c); g.shadowBlur = 0; g.fillStyle = b; g.fillRect(74, y + 3, 108, 4); for (let i = 1; i < 6; i++) g.fillRect(72 + i * 18, y - 14, 4, 38); }
    if (mouth === 'flat') line(g, [[96, y + 6], [160, y + 6]], 10, c);
    g.shadowBlur = 0;
    lines(g);
  });
}
/** Кружок загрузки: восемь положений, крутится сменой кадров. */
const SPIN = ['Думаю…', 'Думаю…', 'Уточняю…', 'Уточняю…', 'Сочиняю…', 'Сочиняю…', 'Почти…', 'Почти…'];
const spin = (k: number): Sprite => shrink((g) => {
  screen(g, '#12475a', '#071823');
  g.shadowColor = MINT; g.shadowBlur = 12;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - Math.PI / 2, d = (k - i + 8) % 8;
    g.globalAlpha = Math.max(0.14, 1 - d * 0.15); g.fillStyle = MINT; g.beginPath(); g.arc(128 + Math.cos(a) * 44, 76 + Math.sin(a) * 44, 13 - d * 0.8, 0, TAU); g.fill();
  }
  g.globalAlpha = 1; text(g, SPIN[k], 128, 162, 27, MINT, 220);
  g.shadowBlur = 0; lines(g);
});

// ───────── Табло турникета, 192×112 ─────────
const TW = 192, TH = 112;
const panel = (bg: string, icon: (g: G) => void, t: string, color: string): Sprite => [TW, TH, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, TW, TH); g.shadowColor = color; g.shadowBlur = 8; icon(g); text(g, t, TW / 2, 92, 23, color, TW - 16); g.shadowBlur = 0;
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < TH; y += 5) g.fillRect(0, y, TW, 1.6);
}];
const cross = (c: string) => (g: G) => { line(g, [[72, 18], [120, 66]], 15, c); line(g, [[120, 18], [72, 66]], 15, c); };
const arrow = (c: string) => (g: G) => { line(g, [[54, 42], [132, 42]], 15, c); line(g, [[104, 16], [134, 42], [104, 68]], 15, c); };
const skull = (g: G, x: number, y: number, r: number, c: string, hole: string) => {
  g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.beginPath(); g.roundRect(x - r * 0.55, y + r * 0.5, r * 1.1, r * 0.8, r * 0.2); g.fill();
  g.fillStyle = hole; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.42, y + r * 0.1, r * 0.27, r * 0.32, 0, 0, TAU); g.fill(); }
  g.fillRect(x - r * 0.24, y + r * 0.85, r * 0.12, r * 0.45); g.fillRect(x + r * 0.12, y + r * 0.85, r * 0.12, r * 0.45);
};

// ───────── Таблички багов, 192×112 ─────────
export const TICKETS = ['BUG-404', 'JIRA-1337', 'БАГ №13', 'НЕ БАГ, А ФИЧА', 'WONTFIX', 'BUG-NaN', 'ГОРИТ!!!', 'BUG-2007', 'НЕ ВОСПРО-ИЗВОДИТСЯ'] as const;
const ticket = (i: number): Sprite => [TW, TH, (g) => {
  const hot = i % 3, head = ['#ff3b47', '#ff8a1c', '#3d7bff'][hot];
  g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, TW, TH); g.fillStyle = head; g.fillRect(0, 0, TW, 32);
  text(g, ['БЛОКЕР', 'СРОЧНО', 'БЭКЛОГ'][hot], TW / 2, 18, 20, '#ffffff', TW - 20);
  const s = TICKETS[i], cut = s.indexOf(' ', 6) > 0 && s.length > 11 ? s.lastIndexOf(' ', 9) : s.includes('-И') ? s.indexOf('-И') : -1;
  if (cut < 0) text(g, s, TW / 2, 74, 42, INK, TW - 14);
  else { text(g, s.slice(0, cut + (s[cut] === '-' ? 1 : 0)), TW / 2, 56, 29, INK, TW - 14); text(g, s.slice(cut + 1), TW / 2, 88, 29, INK, TW - 14); }
  g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(3, 3, TW - 6, TH - 6);
}];

// ───────── Реклама, 288×208 ─────────
const AW = 288, AH = 208;
const ad = (title: string, bar: string, body: (g: G) => void): Sprite => [AW, AH, (g) => {
  g.fillStyle = '#fdfdff'; g.fillRect(0, 0, AW, AH);
  body(g);
  g.fillStyle = bar; g.fillRect(0, 0, AW, 36);
  g.font = `900 19px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(title, 12, 20, AW - 66);
  rr(g, AW - 40, 5, 32, 26, 5, '#ff3b47'); line(g, [[AW - 31, 11], [AW - 17, 25]], 5, '#ffffff'); line(g, [[AW - 17, 11], [AW - 31, 25]], 5, '#ffffff');
  g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(4, 4, AW - 8, AH - 8);
}];
const rays = (g: G, a: string, b: string) => {
  g.fillStyle = a; g.fillRect(0, 0, AW, AH); g.fillStyle = b;
  for (let i = 0; i < 12; i++) { const k = (i / 12) * TAU; g.beginPath(); g.moveTo(144, 118); g.lineTo(144 + Math.cos(k) * 260, 118 + Math.sin(k) * 260); g.lineTo(144 + Math.cos(k + 0.26) * 260, 118 + Math.sin(k + 0.26) * 260); g.fill(); }
};
const button = (g: G, x: number, y: number, w: number, t: string, c: string) => { rr(g, x + 3, y + 5, w, 40, 12, INK); rr(g, x, y, w, 40, 12, c); text(g, t, x + w / 2, y + 21, 22, '#ffffff', w - 14); };
const bold = (g: G, t: string, x: number, y: number, px: number, fill: string, max: number) => {
  g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.24; g.strokeStyle = INK; g.strokeText(t, x, y, max); g.fillStyle = fill; g.fillText(t, x, y, max);
};

// ───────── Фактуры: тёмные полупрозрачные штрихи поверх цвета детали ─────────
const grain = (seed: number): Sprite => [256, 96, (g, w, h) => {
  const r = seeded(seed);
  for (let i = 0; i < 26; i++) {
    const y = r() * h, a = 2 + r() * 5, f = 0.008 + r() * 0.02, p = r() * 9;
    g.lineWidth = 0.8 + r() * 2.4; g.strokeStyle = `rgba(58,26,8,${0.12 + r() * 0.34})`; g.beginPath();
    for (let x = -4; x <= w + 4; x += 8) g.lineTo(x, y + Math.sin(x * f + p) * a); g.stroke();
  }
  for (let i = 0; i < 2; i++) { const x = 30 + r() * (w - 60), y = 18 + r() * (h - 36); for (let k = 3; k > 0; k--) { g.beginPath(); g.ellipse(x, y, k * 5.5, k * 3.2, 0.1, 0, TAU); g.fillStyle = `rgba(48,20,6,${0.2 + (3 - k) * 0.16})`; g.fill(); } }
  const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, 'rgba(40,16,4,.6)'); e.addColorStop(0.07, 'rgba(40,16,4,0)'); e.addColorStop(0.9, 'rgba(40,16,4,0)'); e.addColorStop(1, 'rgba(40,16,4,.7)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
}];
/** Стенка ящика: четыре доски со щелями и гвоздями. */
const planks = (seed: number): Sprite => [256, 192, (g, w, h) => {
  const r = seeded(seed), n = 4, ph = h / n;
  for (let i = 0; i < n; i++) {
    const y0 = i * ph; g.fillStyle = `rgba(60,26,6,${r() * 0.2})`; g.fillRect(0, y0, w, ph);
    g.save(); g.beginPath(); g.rect(0, y0, w, ph); g.clip();
    for (let k = 0; k < 13; k++) { const y = y0 + r() * ph, a = 1 + r() * 4, f = 0.01 + r() * 0.02, p = r() * 9; g.lineWidth = 0.8 + r() * 2; g.strokeStyle = `rgba(58,26,8,${0.12 + r() * 0.3})`; g.beginPath(); for (let x = -4; x <= w + 4; x += 8) g.lineTo(x, y + Math.sin(x * f + p) * a); g.stroke(); }
    if (r() < 0.6) { const x = 40 + r() * 170, y = y0 + ph / 2; for (let k = 3; k > 0; k--) { g.beginPath(); g.ellipse(x, y, k * 5, k * 3, 0, 0, TAU); g.fillStyle = `rgba(48,20,6,${0.2 + (3 - k) * 0.15})`; g.fill(); } }
    g.restore();
    g.fillStyle = 'rgba(28,10,2,.85)'; g.fillRect(0, y0 + ph - 3, w, 3.4); g.fillStyle = 'rgba(28,10,2,.3)'; g.fillRect(0, y0 + ph - 8, w, 5);
    for (const x of [16, w - 16]) for (const y of [y0 + 13, y0 + ph - 15]) { g.fillStyle = 'rgba(24,18,24,.9)'; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); }
  }
}];
const scuffs = (seed: number, color: string): Sprite => [128, 128, (g, w, h) => {
  const r = seeded(seed);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${color},${0.05 + r() * 0.22})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 7, 1 + r() * 4, r() * 3, 0, TAU); g.fill(); }
}];
const stencil = (t: string, sub: string, c: string): Sprite => [256, 128, (g, w, h) => {
  text(g, t, w / 2, sub ? h * 0.4 : h * 0.52, sub ? 62 : 76, c, w - 14); if (sub) text(g, sub, w / 2, h * 0.8, 27, c, w - 14);
  // Трафарет: поперечные перемычки и потёртости.
  const r = seeded(t.length * 7 + 3); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 5; i++) g.fillRect(24 + i * 48 + r() * 12, 0, 3.5, h);
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.5; g.beginPath(); g.arc(r() * w, r() * h, r() * 2.6, 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}];

const SPRITES = {
  smile: face('open', 'smile'), blink: face('blink', 'smile'), talk: face('open', 'talk'), smug: face('smug', 'smirk'), smugTalk: face('smug', 'talk'),
  hurt: face('hurt', 'wave', '#ffe066'), rage: face('rage', 'teeth', '#ff5a4d', '#5a1620', '#1e060c'), ally: face('heart', 'smile', '#a6ff6b', '#1f5a2c', '#08200f'), oops: face('blink', 'flat'),
  /** Уверенно несёт чушь: сейчас выстрелит мимо. */
  trip: face('trip', 'talk', '#ff9adf', '#4a1a66', '#160722'),
  gone: face('dead', 'wave', '#c9d2e0', '#2b2f3d', '#0d0f16'),
  spin0: spin(0), spin1: spin(1), spin2: spin(2), spin3: spin(3), spin4: spin(4), spin5: spin(5), spin6: spin(6), spin7: spin(7),
  bsod: shrink((g) => {
    g.fillStyle = '#1557d6'; g.fillRect(0, 0, FW, FH); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    g.font = `700 76px ${MONO}`; g.fillText(':(', 20, 48); g.font = `700 19px ${MONO}`;
    ['Нейронка упёрлась', 'и думает о жизни.', 'КОД: НУ_ТАКОЕ'].forEach((s, i) => g.fillText(s, 20, 108 + i * 24, FW - 100)); rr(g, 186, 24, 52, 52, 2, '#ffffff');
    const r = seeded(4); g.fillStyle = '#1557d6'; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (r() < 0.5) g.fillRect(189 + x * 6.6, 27 + y * 6.6, 6.6, 6.6);
    lines(g);
  }),
  tStop: panel('#2a0710', cross('#ff4a55'), 'НЕТ ПРОХОДА', '#ff7f86'),
  tScan: panel('#0a1c33', (g) => { g.strokeStyle = '#6fd6ff'; g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(84, 44, 13 + i * 13, -0.85, 0.85); g.stroke(); } rr(g, 48, 26, 34, 36, 5, '#6fd6ff'); }, 'ПРИЛОЖИ ЛИЦО', '#a6e6ff'),
  tFire: panel('#ff2438', (g) => { g.fillStyle = '#fff1b8'; g.beginPath(); g.moveTo(106, 6); g.lineTo(66, 46); g.lineTo(92, 46); g.lineTo(82, 78); g.lineTo(128, 34); g.lineTo(100, 34); g.fill(); }, 'ШТРАФ!', '#fff6d8'),
  tGo: panel('#072a14', arrow('#66ff7a'), 'СВОИ, ПРОХОДИ', '#a4ffb0'),
  tErr: panel('#1557d6', (g) => text(g, ':(', 96, 40, 58, '#ffffff', 90, MONO), 'ПЕРЕРЫВ 15 МИН', '#ffffff'),
  ...Object.fromEntries(TICKETS.map((_, i) => [`bug${i}`, ticket(i)])) as Record<`bug${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`, Sprite>,
  // ── посылки и бумаги ──
  fragile: [256, 160, (g, w, h) => {
    rr(g, 4, 4, w - 8, h - 8, 8, '#e8283a'); g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.beginPath(); g.roundRect(13, 13, w - 26, h - 26, 5); g.stroke();
    text(g, 'ХРУПКОЕ', w / 2, 56, 46, '#ffffff', w - 44); text(g, 'кидать только вниз', w / 2, 92, 20, '#ffe3a8', w - 40);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round'; line(g, [[60, 140], [60, 114], [50, 122]], 5, '#ffffff'); line(g, [[60, 114], [70, 122]], 5, '#ffffff'); line(g, [[196, 114], [196, 140], [186, 132]], 5, '#ffffff'); line(g, [[196, 140], [206, 132]], 5, '#ffffff'); text(g, 'ВЕРХ/НИЗ', w / 2, 126, 20, '#ffffff', 100);
  }],
  address: [192, 128, (g, w, h) => {
    rr(g, 2, 2, w - 4, h - 4, 5, '#fffdf6'); g.textAlign = 'left'; g.fillStyle = INK; g.font = `900 17px ${FONT}`; g.fillText('ГигаЧё Доставка', 12, 22, w - 24);
    g.font = `700 13px ${FONT}`; ['Кому: кому попадём', 'Куда: по голове', 'Опись: бух'].forEach((s, i) => g.fillText(s, 12, 44 + i * 17, w - 24));
    const r = seeded(9); for (let x = 12; x < w - 14;) { const b = 1 + Math.floor(r() * 4); g.fillRect(x, 92, b, 26); x += b + 1 + r() * 4; }
  }],
  folder: [256, 184, (g, w) => {
    text(g, 'ЛИЧНОЕ ДЕЛО', w / 2, 30, 25, '#5a3513', w - 40); g.fillStyle = 'rgba(90,53,19,.55)'; for (const y of [54, 70]) g.fillRect(34, y, w - 68, 4);
    g.save(); g.translate(w / 2, 122); g.rotate(-0.16); g.lineWidth = 9; g.strokeStyle = '#e3122c'; g.beginPath(); g.roundRect(-104, -34, 208, 68, 10); g.stroke(); text(g, 'ОТКАЗ', 0, 3, 54, '#e3122c', 188); g.restore();
  }],
  sheet: [128, 160, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); text(g, 'РЕЗЮМЕ', w / 2, 20, 20, INK, w - 16); rr(g, 12, 38, 34, 40, 3, '#b9c6dd'); g.fillStyle = '#8b93a8'; for (let i = 0; i < 4; i++) g.fillRect(54, 40 + i * 11, 60, 4); for (let i = 0; i < 6; i++) g.fillRect(12, 90 + i * 11, i % 3 === 2 ? 60 : 104, 4);
  }],
  // ── реклама ──
  ad0: ad('ВЫ НАШ 1000000-й ТРУП!', '#7b3ff2', (g) => { rays(g, '#ffd23f', '#ffb01c'); bold(g, 'ВЫ ВЫИГРАЛИ', 144, 74, 36, '#ff3b47', 260); bold(g, 'АЙФОН*', 144, 114, 38, '#ffffff', 240); button(g, 54, 138, 180, 'ЗАБРАТЬ', '#10a37f'); text(g, '* чехол от айфона', 144, 192, 12, INK); }),
  ad1: ad('Горячие тимлиды рядом', '#ff4fa3', (g) => { g.fillStyle = '#ffd9ec'; g.fillRect(0, 0, AW, AH); for (const [x, c, h] of [[76, '#ffc9a3', '#5b3a2a'], [212, '#f0b38c', '#d8dce6']] as const) { g.fillStyle = h; g.beginPath(); g.arc(x, 88, 37, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, 94, 30, 0, TAU); g.fill(); line(g, [[x - 14, 92], [x - 4, 92]], 6, INK); line(g, [[x + 4, 92], [x + 14, 92]], 6, INK); g.beginPath(); g.arc(x, 102, 11, 0.2, 2.9); g.lineWidth = 5; g.stroke(); } bold(g, '♥', 144, 90, 46, '#ff3b47', 60); button(g, 34, 142, 220, 'НАЧАТЬ СОЗВОН', '#ff4fa3'); }),
  ad2: ad('КАЗИНО · БОНУС · КРЕДИТ', '#e8283a', (g) => { rays(g, '#ff5d73', '#e8283a'); for (let i = 0; i < 3; i++) { rr(g, 40 + i * 72, 52, 64, 66, 8, INK); rr(g, 44 + i * 72, 56, 56, 58, 6, '#ffffff'); text(g, '7', 72 + i * 72, 88, 50, '#e8283a'); } button(g, 54, 136, 180, 'КРУТИ!', '#ffb01c'); }),
  ad3: ad('ВНИМАНИЕ, ВИРУС!', '#3d7bff', (g) => { g.fillStyle = '#e6ecfa'; g.fillRect(0, 0, AW, AH); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(66, 58); g.lineTo(112, 134); g.lineTo(20, 134); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); text(g, '!', 66, 110, 46, INK); text(g, 'НАЙДЕНО', 196, 66, 25, INK, 150); text(g, '9000', 196, 98, 42, '#e8283a', 150); text(g, 'вирусов и носок', 196, 128, 16, INK, 150); button(g, 48, 148, 192, 'ВЫЛЕЧИТЬ ЗА ₽', '#3d7bff'); }),
  // ── прочее ──
  rub: [128, 128, (g) => { const l = g.createRadialGradient(46, 40, 6, 64, 64, 66); l.addColorStop(0, '#fff6b8'); l.addColorStop(0.5, '#ffc928'); l.addColorStop(1, '#f09000'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); g.lineWidth = 6; g.strokeStyle = '#b86a00'; g.beginPath(); g.arc(64, 64, 48, 0, TAU); g.stroke(); text(g, '₽', 67, 71, 76, '#8a4700'); text(g, '₽', 63, 67, 76, '#fff3b0'); }],
  chip: [96, 96, (g) => { g.fillStyle = '#0b3b33'; g.fillRect(0, 0, 96, 96); g.lineWidth = 7; g.strokeStyle = '#7dffe0'; g.beginPath(); g.arc(48, 48, 37, 0, TAU); g.stroke(); text(g, '</>', 48, 50, 34, '#eafffa', 62, MONO); }],
  chest: [224, 128, (g, w) => { text(g, 'ЧатГоПоТа', w / 2, 34, 36, '#0d7f64', w - 10); text(g, 'v0.3 · почти умная', w / 2, 66, 18, '#5c6980', w - 16); rr(g, 34, 86, w - 68, 30, 15, '#0d7f64'); text(g, 'НЕ ДОВЕРЯТЬ', w / 2, 102, 17, '#ffffff', w - 90); }],
  gate: [256, 80, (g, w, h) => { rr(g, 2, 2, w - 4, h - 4, 10, '#1b2a6b'); text(g, 'ВЫХОДА НЕТ', w / 2, 32, 34, '#ffffff', w - 20); text(g, 'и премии тоже', w / 2, 62, 18, '#ffd23f', w - 20); }],
  hazard: [192, 48, (g, w, h) => { g.fillStyle = '#ffc91f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a2b'; for (let x = -h; x < w; x += 38) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + 19, 0); g.lineTo(x + 19, h); g.fill(); } }],
  cap: [160, 80, (g, w) => { text(g, 'ГигаЧё', w / 2, 30, 34, '#ffffff', w - 10); text(g, 'ЕДА И БЕДА', w / 2, 60, 18, '#ffe066', w - 10); }],
  setup: stencil('setup.exe', 'не вирус, честно', '#3a1406'), gift: stencil('ПОДАРОК', 'от IT-отдела', '#8c1220'), free: stencil('БЕСПЛАТНО', '', '#12325e'), up: stencil('ВЕРХ', 'где-то там', '#3a1406'),
  skull: [128, 128, (g) => skull(g, 64, 50, 36, 'rgba(30,10,4,.85)', 'rgba(0,0,0,0)')],
  wheel: [128, 128, (g) => { for (let i = 0; i < 6; i++) { const y = 10 + i * 21; g.fillStyle = `rgba(52,22,6,${i % 2 ? 0.16 : 0.05})`; g.fillRect(0, y - 10, 128, 21); g.fillStyle = 'rgba(40,16,4,.65)'; g.fillRect(0, y + 9, 128, 2.5); } g.lineWidth = 7; g.strokeStyle = 'rgba(40,16,4,.6)'; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke(); }],
  card: [160, 160, (g, w, h) => { const r = seeded(21); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(96,54,20,${0.03 + r() * 0.07})`; g.fillRect(0, i * 6.4, w, 2.4); } const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(70,36,10,.45)'); e.addColorStop(0.05, 'rgba(70,36,10,0)'); e.addColorStop(0.95, 'rgba(70,36,10,0)'); e.addColorStop(1, 'rgba(70,36,10,.45)'); g.fillStyle = e; g.fillRect(0, 0, w, h); }],
  board: [160, 160, (g, w, h) => {
    g.fillStyle = '#0e6b46'; g.fillRect(0, 0, w, h); const r = seeded(31); g.strokeStyle = '#7fe0a0'; g.lineWidth = 2.4;
    for (let i = 0; i < 22; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (r() < 0.5) x += (r() - 0.5) * 80; else y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fillStyle = '#ffd23f'; g.fill(); }
    for (const [x, y, s] of [[24, 30, 40], [92, 20, 34], [70, 92, 52], [18, 104, 26]]) { g.fillStyle = '#16181f'; g.fillRect(x, y, s, s); g.fillStyle = '#c9d2e0'; for (let k = 3; k < s; k += 7) { g.fillRect(x + k, y - 4, 3, 4); g.fillRect(x + k, y + s, 3, 4); } }
  }],
  vents: [96, 96, (g, w) => { g.fillStyle = 'rgba(12,14,26,.85)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.roundRect(8, 8 + i * 15, w - 16, 7, 3.5); g.fill(); } }],
  grainA: grain(5), grainB: grain(44), planksA: planks(12), planksB: planks(77), scuff: scuffs(8, '10,12,28'),
} satisfies Record<string, Sprite>;
export type TechCell = keyof typeof SPRITES;

const SIZE = 1664;
/** Пустое место атласа: сюда смотрят детали без картинки. Полки начинаются сверху слева, угол снизу справа остаётся прозрачным. */
export const BLANK = [1 - 8 / SIZE, 8 / SIZE] as const;

let atlas: (AtlasOut<TechCell> & { texture: THREE.CanvasTexture }) | null = null;
export function techAtlas() {
  if (!atlas) {
    const a = packAtlas(SIZE, SPRITES);
    const texture = new THREE.CanvasTexture(a.canvas);
    // Как в атласе частиц: умноженная альфа без перевода цвета, шейдер разворачивает её сам — без каймы у прозрачных краёв.
    texture.colorSpace = THREE.NoColorSpace; texture.premultiplyAlpha = true; texture.anisotropy = 8;
    atlas = { ...a, texture };
  }
  return atlas;
}
/** u, v нижнего левого угла, ширина и высота картинки в долях текстуры. */
export function techRect(cell: TechCell, out = new THREE.Vector4()): THREE.Vector4 {
  const a = techAtlas(), i = a.index[cell];
  if (i === undefined) throw new Error(`MOB_PICTURE_UNKNOWN: в атласе мобов нет картинки «${cell}»`);
  return out.fromArray(a.rects, i * 4);
}
