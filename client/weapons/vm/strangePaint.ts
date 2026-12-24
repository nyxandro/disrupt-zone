/** Нелюдская кожа: обожжённая глина Клода и гладкая шкура кита. */
import * as THREE from 'three';
import { dice, type Paint, type Px } from './paint';
import { foreV, FW, FX0 } from './cloth';
import { planar, TEX, type Digit } from './shape';
import { blot, rgba, tone } from './skinPaint';

/** Глина: суставы — кремовые кольца в канавках, на тыле ладони вдавлена звезда, пальцы в чернилах. */
export function clayPaint(p: Paint, digits: Digit[], clay: string, cream: string, dark: string) {
  const g = p.g, r = dice(77);
  p.field(0, 0, 768, TEX.h, () => (r() - 0.5) * 0.000028); // зерно необожжённой поверхности
  g.save(); g.beginPath(); g.rect(0, 0, 768, TEX.h); g.clip();
  for (let i = 0; i < 900; i++) { g.fillStyle = rgba(r() < 0.5 ? dark : cream, 0.05 + r() * 0.12); const s = 0.6 + r() * 1.7; g.beginPath(); g.ellipse(r() * 768, r() * TEX.h, s, s * 0.8, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * 768, y = r() * TEX.h; blot(g, x, y, 40 + r() * 50, 30 + r() * 50, r() < 0.5 ? tone(clay, 0.8) : tone(clay, 1.14), 0.24); }
  g.restore();
  // Следы лепки: широкие мазки большим пальцем
  for (let i = 0; i < 24; i++) { const [x, y] = planar((r() - 0.5) * 0.07, 0.02 - r() * 0.1), a = 1.2 + (r() - 0.5) * 0.9, l = 14 + r() * 18; p.groove([[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 6, 0.00022, 0.5); }
  for (const d of digits) for (const palm of [false, true]) for (const j of [1, 2]) {
    const t = d.J[j], w = 0.0021; p.onDigit(d, palm, (c) => { const e = d.plan.r * 1.12; c.fillStyle = cream; c.fillRect(-e, t - w, e * 2, w * 2); c.fillStyle = rgba('#5b2c1c', 0.75); for (const s of [-1, 1]) c.fillRect(-e, t + s * w - 0.00025, e * 2, 0.0005); });
    for (const s of [-1, 1]) { const e = d.plan.r * 1.12, a = d.px(t + s * w, -e), b = d.px(t + s * w, e), o = palm ? TEX.palm : 0; p.groove([[a[0] + o, a[1]], [b[0] + o, b[1]]], 1.8, 0.0005, 0); }
    const c = d.px(t, 0); p.roughEllipse(c[0] + (palm ? TEX.palm : 0), c[1], d.plan.thumb ? 7 : 36, d.plan.thumb ? 36 : 7, 0.34);
  }
  // Звезда: двенадцать неровных лучей
  const [cx, cy] = planar(0.001, -0.049); g.save(); g.translate(cx, cy); g.strokeStyle = cream; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.1, l = [52, 40, 47, 36, 50, 42][i % 6]; g.lineWidth = i % 2 ? 8 : 10; g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); p.groove([[cx + Math.cos(a) * 4, cy + Math.sin(a) * 4], [cx + Math.cos(a) * (l + 3), cy + Math.sin(a) * (l + 3)]], 5.5, 0.0011, 0); }
  g.restore();
  // Чернила: всё утро писал извинения от руки
  p.onDigit(digits[0], false, (c) => blot(c, 0.003, digits[0].L - 0.006, 0.006, 0.009, '#27408f', 0.75)); p.onDigit(digits[1], false, (c) => blot(c, -0.005, digits[1].L - 0.014, 0.004, 0.007, '#27408f', 0.6)); p.onDigit(digits[digits.length - 1], true, (c) => blot(c, 0, digits[digits.length - 1].L - 0.012, 0.007, 0.01, '#27408f', 0.7));
  const lines: [number, number][][] = [[[0.034, -0.066], [0.018, -0.06], [0.006, -0.042], [0.005, -0.014]], [[-0.04, -0.064], [-0.018, -0.07], [0.006, -0.077]], [[0.034, -0.068], [0.0, -0.053], [-0.028, -0.036]]];
  for (const l of lines) p.groove(l.map(([y, z]): Px => { const q = planar(y, z); return [q[0] + TEX.palm, q[1]]; }), 2.6, 0.0006, 0.2);
}

/** Кит: синяя спина, светлое брюшко в продольных складках, крапины и пара шрамов от конкурентов. */
export function finPaint(p: Paint, digits: Digit[], blue: string, pale: string) {
  const g = p.g, r = dice(19), deep = tone(blue, 0.74, 1.05), light = tone(blue, 1.32);
  p.r.fill(70);
  // Тыл кисти
  g.save(); g.beginPath(); g.rect(0, 0, TEX.palm, TEX.h); g.clip();
  { const [x, y] = planar(0, -0.03); blot(g, x, y, 150, 330, deep, 0.62); for (let i = 0; i < 70; i++) { const s = 1 + r() ** 3 * 6; g.fillStyle = rgba(light, 0.2 + r() * 0.3); g.beginPath(); g.ellipse(r() * 384, r() * TEX.h, s, s * 0.8, 0, 0, 7); g.fill(); } }
  g.restore();
  // Изнанка: светлое брюшко посреди ладони и на подушечках, края остаются синими — на рёбрах кисти не видно границы раскладок
  const pal = (y: number, z: number): Px => { const q = planar(y, z); return [q[0] + TEX.palm, q[1]]; };
  g.save(); g.beginPath(); g.rect(TEX.palm, 0, TEX.palm, TEX.h); g.clip(); { const [x, y] = pal(0, -0.03); blot(g, x, y, 170, 330, deep, 0.4); }
  g.shadowColor = rgba(light, 0.9); g.shadowBlur = 16; g.fillStyle = pale; g.beginPath();
  const rim: [number, number][] = [[0.0245, 0.05], [0.0225, 0.01], [0.027, -0.03], [0.031, -0.062], [0.03, -0.092], [-0.03, -0.09], [-0.033, -0.06], [-0.031, -0.02], [-0.027, 0.01], [-0.029, 0.05]];
  new THREE.SplineCurve(rim.map(([y, z]) => new THREE.Vector2(...pal(y, z)))).getPoints(60).forEach((v, i) => (i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y))); g.fill(); g.restore();
  for (const d of digits) p.onDigit(d, true, (c) => { c.shadowColor = rgba(light, 0.9); c.shadowBlur = 12; c.fillStyle = pale; c.beginPath(); c.ellipse(0, d.L * 0.62, d.plan.r * 0.7, d.L * (d.plan.thumb ? 0.28 : 0.36), 0, 0, 7); c.fill(); });
  const pleat = (pts: Px[], w: number, d: number) => { p.groove(pts, w, d, 0.2); g.strokeStyle = rgba(tone(blue, 0.95), 0.34); g.lineWidth = w * 0.9; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); };
  for (let i = -3; i <= 3; i++) { const y = i * 0.0082 - 0.001, pts: Px[] = [0.04, 0.015, -0.01, -0.035, -0.06, -0.085].map((z, j) => { const q = planar(y * (z > 0 ? 0.78 : 1) + Math.sin(j + i) * 0.0006, z + Math.abs(i) * 0.002); return [q[0] + TEX.palm, q[1]]; }); pleat(pts, 2.6, 0.0009); }
  for (const d of digits) { const n = d.plan.thumb ? [0] : [-0.45, 0.45]; for (const u of n) if (!d.plan.thumb) pleat([d.L * 0.32, d.L * 0.5, d.L * 0.7, d.L * 0.88].map((t) => { const q = d.px(t, u * d.plan.r); return [q[0] + TEX.palm, q[1]] as Px; }), 2, 0.0006); const [x, y] = d.px(d.L * 0.55, 0); p.bump(x, y, 20, 90, 0.0008, d.plan.thumb ? Math.PI / 2 : 0); }
  // Предплечье: спина u≈0.25, брюхо u≈0.75
  const edge = (y: number, s: number) => { const k = Math.max(0, Math.min(1, (y - 130) / 300)), q = k * k * (3 - 2 * k); return (s > 0 ? 0.605 - 0.01 * q : 0.935 + 0.015 * q) + 0.014 * q * Math.sin(y * 0.021) + 0.008 * Math.sin(y * 0.06 + s); };
  g.save(); g.beginPath(); g.rect(FX0, 0, FW, TEX.h); g.clip(); g.fillStyle = blue; g.fillRect(FX0, 0, FW, TEX.h); const q = g.createLinearGradient(FX0, 0, FX0 + FW * 0.52, 0); q.addColorStop(0, rgba(deep, 0)); q.addColorStop(0.5, rgba(deep, 0.75)); q.addColorStop(1, rgba(deep, 0)); g.fillStyle = q; g.fillRect(FX0, 0, FW * 0.52, TEX.h);
  g.shadowColor = rgba(light, 0.9); g.shadowBlur = 14; g.fillStyle = pale; g.beginPath(); for (let y = 0; y <= TEX.h; y += 8) g.lineTo(FX0 + edge(y, 1) * FW, y); for (let y = TEX.h; y >= 0; y -= 8) g.lineTo(FX0 + edge(y, -1) * FW, y); g.fill(); g.shadowBlur = 0;
  for (let i = 0; i < 110; i++) { const s = 1.2 + r() ** 3 * 9; g.fillStyle = rgba(light, 0.16 + r() * 0.26); g.beginPath(); g.ellipse(FX0 + r() * 0.58 * FW, r() * TEX.h, s, s * 0.85, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { const u = 0.63 + i * 0.036; pleat(Array.from({ length: 12 }, (_, j): Px => [FX0 + (u + 0.004 * Math.sin(j * 0.9 + i)) * FW, foreV(0.05 + j * 0.0255)]), 3.4, 0.0011); }
  // Шрамы от крючков
  for (const [u, z, a, l] of [[0.33, 0.1, 0.5, 46], [0.36, 0.106, 0.42, 34], [0.18, 0.19, -0.7, 60]]) { const x = FX0 + u * FW, y = foreV(z), s: Px[] = [[x - Math.cos(a) * l, y - Math.sin(a) * l], [x, y + 3], [x + Math.cos(a) * l, y + Math.sin(a) * l]]; p.groove(s, 3, 0.0005, 0.4); g.strokeStyle = rgba(pale, 0.75); g.lineWidth = 3.4; g.beginPath(); s.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.stroke(); }
  g.restore();
  // Капли воды прямо в рельефе: кит всегда мокрый
  for (let i = 0; i < 90; i++) { const x = r() < 0.4 ? r() * 384 : FX0 + r() * FW, y = r() * TEX.h, s = 2 + r() * 4.5; p.bump(x, y, s, s * 1.15, s * 0.00013); p.roughEllipse(x, y, s * 1.3, s * 1.4, 0.06); }
}

