/** Кожа: складки на сгибах, костяшки, жилы, линии ладони, подушечки, ногти с лункой. Рисуется в координатах пальцев, метры. */
import * as THREE from 'three';
import { mix } from '../models/forge';
import { Paint, dice, type Px } from './paint';
import { planar, TEX, type Digit } from './shape';

export interface Nails { color: string; bed?: string; long: number; gloss: number; /** Лак вместо живого ногтя; облез местами. */ polish?: boolean; chipped?: boolean }
export interface Flesh {
  skin: string; nails: Nails;
  /** 0 — гладкая рука, 1 — рабочая: сильнее жилы, складки и костяшки. */
  age: number; hair?: string; freckles?: string; seed: number;
}
const T = new THREE.Color();
export const tone = (c: string, k: number, sat = 1) => { T.set(c); const h = { h: 0, s: 0, l: 0 }; T.getHSL(h); T.setHSL(h.h, Math.min(1, h.s * sat), Math.max(0, Math.min(1, h.l * k))); return '#' + T.getHexString(); };
export const rgba = (c: string, a: number) => { T.set(c); return `rgba(${Math.round(T.r ** (1 / 2.2) * 255)},${Math.round(T.g ** (1 / 2.2) * 255)},${Math.round(T.b ** (1 / 2.2) * 255)},${a})`; };
/** Живой цвет кожи под игровой свет: темнее исходного и чуть розовее, иначе руки выгорают в белый. */
export const fleshOf = (c: string, k: number) => mix(tone(c, k, 1.05), '#d06a48', 0.3);
export const warm = (c: string, k: number) => '#' + new THREE.Color(c).lerp(new THREE.Color('#c4452e'), k).getHexString();

/** Мягкое пятно. */
export function blot(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, a: number) {
  g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  q.addColorStop(0, rgba(color, a)); q.addColorStop(0.5, rgba(color, a * 0.55)); q.addColorStop(1, rgba(color, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
}
/** Ноготь: где он лежит на последней фаланге. */
export const nailBox = (d: Digit) => { const r = d.plan.r; return { t0: d.L - r * 1.62, t1: d.L - r * 0.2, w: r * (d.plan.thumb ? 0.74 : 0.66) }; };

export function paintFlesh(p: Paint, digits: Digit[], o: Flesh) {
  const g = p.g, k = TEX.ppm, rnd = dice(o.seed), red = warm(o.skin, 0.42), deep = warm(tone(o.skin, 0.62, 1.2), 0.3), pale = tone(o.skin, 1.09, 0.8);
  const fingers = digits.filter((d) => !d.plan.thumb);
  /** Складка поперёк пальца: дуга от края до края, в цвете и в рельефе сразу. */
  const crease = (d: Digit, palm: boolean, t: number, half: number, bend: number, depth: number, width: number, ink: number) => {
    const pts: Px[] = [], n = 8; for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, q = d.px(t + bend * (1 - u * u) + Math.sin(i * 2.1 + t * 900) * 0.00012, u * half); pts.push([q[0] + (palm ? TEX.palm : 0), q[1]]); }
    p.groove(pts, width, depth, 0.3);
    p.onDigit(d, palm, (c) => { c.strokeStyle = rgba(deep, ink); c.lineWidth = (width * 1.5) / k; c.beginPath(); for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, y = t + bend * (1 - u * u); i ? c.lineTo(u * half, y) : c.moveTo(u * half, y); } c.stroke(); });
  };
  // Поры: еле заметная зернистость, чтобы блик не был пластиковым
  { let q = o.seed * 7919 + 1; p.field(0, 0, TEX.palm * 2, TEX.h, () => { q = (q * 48271) % 2147483647; return (q / 2147483647 - 0.5) * 0.000024 * (1 + o.age * 0.5); }); g.save(); for (let i = 0; i < 260; i++) blot(g, rnd() * 768, rnd() * TEX.h, 8 + rnd() * 26, 8 + rnd() * 26, rnd() < 0.55 ? red : pale, 0.05 + rnd() * 0.07); g.restore(); }
  // Тыл: общий тон, краснота у костяшек, жилы и сухожилия
  g.save(); g.beginPath(); g.rect(0, 0, TEX.palm, TEX.thumbY); g.clip();
  const spot = (y: number, z: number, rx: number, ry: number, c: string, a: number) => { const q = planar(y, z); blot(g, q[0], q[1], rx * k, ry * k, c, a); };
  fingers.forEach((d) => { const [, y, z] = d.plan.at; spot(y, z + 0.001, 0.0105, 0.011, red, 0.34 + o.age * 0.1); spot(y * 0.97, z - 0.002, 0.004, 0.004, pale, 0.4); });
  spot(0, -0.045, 0.034, 0.03, pale, 0.22); spot(-0.03, -0.05, 0.012, 0.04, red, 0.12); spot(0.03, -0.04, 0.016, 0.035, red, 0.14);
  g.restore();
  fingers.forEach((d, i) => { // сухожилие: валик от костяшки к запястью
    const [, y, z] = d.plan.at, h = 0.00055 + o.age * 0.00045;
    const pts = [0.004, -0.012, -0.03, -0.05, -0.066].map((s, j): Px => planar(y * (1 - j * 0.12) + Math.sin(j * 1.3 + i) * 0.0006, z - s)); p.groove(pts, 8, -h, 0.35);
    const c = planar(y, z); p.bump(c[0], c[1], 19, 23, 0.0007 + o.age * 0.0005); p.bump(c[0], c[1] + 2, 9, 11, 0.0004 + o.age * 0.0003);
    for (let j = -1; j <= 1; j++) { const a = planar(y - 0.0052, z + j * 0.0024 + 0.0002), b = planar(y + 0.0052, z + j * 0.0021 - 0.0003); p.groove([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + j * 2.4], b], 1.3, 0.00016 * (0.8 + o.age), 0.4); }
    if (i) { const m = planar((fingers[i - 1].plan.at[1] + y) / 2, z + 0.004); p.bump(m[0], m[1], 9, 22, -0.0007 * (0.7 + o.age)); } // ямки между костяшками
  });
  // Вены: ветвятся, уходят под сухожилия
  const veins: [number, number][][] = [[[0.024, -0.074], [0.019, -0.058], [0.021, -0.042], [0.012, -0.026], [0.009, -0.008], [0.012, 0.012], [0.006, 0.04]], [[0.001, -0.07], [0.004, -0.054], [-0.003, -0.04], [0.002, -0.028], [0.009, -0.012]], [[-0.021, -0.066], [-0.017, -0.05], [-0.02, -0.034], [-0.011, -0.018], [-0.012, 0.004], [-0.006, 0.036]], [[-0.017, -0.05], [-0.009, -0.043], [-0.003, -0.04]]];
  for (const v of veins) {
    const pts = v.map(([y, z]) => planar(y, z)), fine: Px[] = new THREE.SplineCurve(pts.map((q) => new THREE.Vector2(q[0], q[1]))).getPoints(v.length * 3).map((q) => [q.x, q.y]);
    p.groove(fine, 6, -(0.0001 + o.age * 0.00034), 0.16);
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = rgba('#93a5b4', 0.04 + o.age * 0.13); g.shadowColor = rgba('#8299ab', 0.12 + o.age * 0.3); g.shadowBlur = 9; g.lineWidth = 4; g.beginPath(); fine.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); g.restore();
  }
  // Запястье: косточка мизинца и складки
  { const q = planar(-0.0165, 0.018); p.bump(q[0], q[1], 26, 24, 0.0016);  }

  for (const d of digits) {
    const r = d.plan.r, [, j1, j2] = d.J, th = !!d.plan.thumb, big = th ? j2 : j1;
    // Тыл пальца
    p.onDigit(d, false, (c) => { blot(c, 0, big, r * 1.05, r * 1.15, red, 0.36); if (!th) blot(c, 0, j2, r * 0.9, r * 0.8, red, 0.3); blot(c, 0, (big + (th ? 0.02 : j2)) / 2, r * 0.5, r * 1.1, pale, 0.25); blot(c, 0, d.L - r * 0.4, r * 1.3, r * 1.9, red, 0.26); });
    const joint = d.px(big, 0); p.bump(joint[0], joint[1], r * k * 0.55, r * k * 0.6, 0.0004 + o.age * 0.0003, 0);
    for (const [s, w, b] of [[-0.0044, 0.5, 0.0014], [-0.0027, 0.62, 0.001], [-0.001, 0.72, 0.0004], [0.0011, 0.7, -0.0005], [0.0028, 0.6, -0.0011], [0.0045, 0.46, -0.0014]]) crease(d, false, big + s, r * w, b, 0.00012 + o.age * 0.0001, 1.35, 0.16 + o.age * 0.12);
    if (!th) for (const [s, w] of [[-0.0016, 0.55], [0, 0.66], [0.0016, 0.52]]) crease(d, false, j2 + s, r * w, -s * 0.35, 0.00012 + o.age * 0.00006, 1.15, 0.16 + o.age * 0.08);
    // Подушечки: розовее и мягче, на сгибах двойная глубокая складка
    p.onDigit(d, true, (c) => { blot(c, 0, d.L - r * 0.9, r * 1.2, r * 1.5, red, 0.46); blot(c, 0, (j1 + j2) / 2, r, r * 1.1, red, 0.16); blot(c, 0, j1 * 0.72, r, r * 1.1, red, 0.16); });
    crease(d, true, j2 - 0.0006, r * 0.95, 0.0006, 0.00032, 2, 0.24); crease(d, true, j2 + 0.0017, r * 0.7, 0.0005, 0.00014, 1.6, 0.12);
    if (!th) { crease(d, true, j1 - 0.0011, r * 0.98, 0.0005, 0.00034, 2.1, 0.26); crease(d, true, j1 + 0.0015, r * 0.92, 0.0007, 0.00026, 1.9, 0.18); crease(d, true, j1 * 0.5 + 0.0018, r * 0.96, 0.0006, 0.0003, 2.1, 0.22); }
    else crease(d, true, j1 + 0.002, r * 0.9, 0.001, 0.0003, 1.8, 0.26);
    { const q = d.px(d.L - r * 0.95, 0); for (let i = 1; i <= 5; i++) { const pts: Px[] = []; for (let a = 0; a <= 12; a++) { const u = (a / 12) * Math.PI * 1.5 - 0.4; const e = d.px(d.L - r * 0.95 + Math.cos(u) * i * 0.00115, Math.sin(u) * i * 0.00088); pts.push([e[0] + TEX.palm, e[1]]); } p.groove(pts, 0.95, 0.000045, 0.15); } p.bump(q[0] + TEX.palm, q[1], 5, 5, 0.00008); }
    paintNail(p, d, o, red);
  }

  // Ладонь: линии, бугры, розовые подушечки
  const pal = (y: number, z: number): Px => { const q = planar(y, z); return [q[0] + TEX.palm, q[1]]; };
  g.save(); g.beginPath(); g.rect(TEX.palm, 0, TEX.palm, TEX.thumbY); g.clip();
  const ps = (y: number, z: number, rx: number, ry: number, c: string, a: number) => { const q = pal(y, z); blot(g, q[0], q[1], rx * k, ry * k, c, a); };
  ps(0, -0.05, 0.07, 0.08, red, 0.16); fingers.forEach((d) => ps(d.plan.at[1], d.plan.at[2] + 0.002, 0.011, 0.009, red, 0.3)); ps(-0.028, -0.036, 0.013, 0.032, red, 0.28); ps(0.018, -0.03, 0.016, 0.026, red, 0.3); ps(-0.002, -0.05, 0.014, 0.022, pale, 0.4);
  const lines: [number, number, [number, number][]][] = [[0.0004, 2.6, [[0.037, -0.0655], [0.024, -0.062], [0.012, -0.049], [0.006, -0.031], [0.008, -0.01]]], [0.0003, 2.4, [[0.036, -0.0685], [0.02, -0.0645], [0.002, -0.0565], [-0.014, -0.05], [-0.026, -0.043]]], [0.00036, 2.4, [[-0.04, -0.064], [-0.024, -0.0695], [-0.006, -0.0725], [0.005, -0.0785], [0.012, -0.088]]]];
  for (const [depth, w, l] of lines) {
    const fine: Px[] = new THREE.SplineCurve(l.map(([y, z]) => new THREE.Vector2(...pal(y, z)))).getPoints(22).map((q) => [q.x, q.y]);
    p.groove(fine, w, depth, 0.3); g.strokeStyle = rgba(deep, 0.24); g.lineWidth = w * 1.1; g.beginPath(); fine.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke();
  }
  for (const z of [0.002, 0.007]) p.groove([pal(-0.015, z), pal(-0.005, z + 0.0012), pal(0.006, z + 0.001), pal(0.015, z - 0.0005)], 2.4, 0.00018, 0.5);
  g.restore();

  if (o.freckles) for (let i = 0; i < 90; i++) { const [x, y] = planar((rnd() - 0.5) * 0.08, 0.04 - rnd() * 0.12); g.fillStyle = rgba(o.freckles, 0.12 + rnd() * 0.24); g.beginPath(); g.ellipse(x, y, 1 + rnd() * 1.8, 1 + rnd() * 1.6, 0, 0, 7); g.fill(); }
  if (o.hair) { // волоски лежат по косой к мизинцу
    const strand = (x: number, y: number, l: number, turn: number) => { g.strokeStyle = rgba(o.hair!, 0.3 + rnd() * 0.35); g.lineWidth = 0.7 + rnd() * 0.5; const a = turn + (rnd() - 0.5) * 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.4) * l, y + Math.sin(a + 0.4) * l); g.stroke(); };
    for (let i = 0; i < 230; i++) { const u = rnd() + rnd() - 1, z = 0.04 - rnd() * 0.095, q = planar(-0.012 + u * 0.03, z); strand(q[0], q[1], 9 + rnd() * 9, 2.3); }
    for (const d of fingers) for (let i = 0; i < 26; i++) { const q = d.px(d.J[1] * (0.42 + rnd() * 0.42), (rnd() - 0.5) * d.plan.r * 1.1); strand(q[0], q[1], 6 + rnd() * 5, 2.1); }
  }
}

/** Своё место на текстуре у каждой ногтевой пластины: тянется от лунки к краю. */
export const nailPx = (d: Digit, t: number, x: number): Px => [772 + (d.index % 3) * 82 + 41 + x * TEX.ppm, 770 + Math.floor(d.index / 3) * 126 + 12 + (t - nailBox(d).t0) * TEX.ppm];
function paintNail(p: Paint, d: Digit, o: Flesh, red: string) {
  const n = o.nails, { t0, t1, w } = nailBox(d), k = TEX.ppm, r = d.plan.r, bed = n.bed ?? n.color, g = p.g;
  // Ложе и валик вокруг ногтя — на коже
  p.onDigit(d, false, (c) => {
    blot(c, 0, t0, w * 1.5, r * 0.5, red, 0.5); c.fillStyle = rgba(tone(red, 0.86), 0.6); c.beginPath(); c.moveTo(-w, d.L - r * 0.3); c.lineTo(-w, t0 + w * 0.55); c.quadraticCurveTo(-w * 0.9, t0 - w * 0.1, 0, t0 - w * 0.16); c.quadraticCurveTo(w * 0.9, t0 - w * 0.1, w, t0 + w * 0.55); c.lineTo(w, d.L - r * 0.3); c.closePath(); c.fill();
  });
  const at = (t: number, u: number): Px => d.px(t, u);
  p.groove([at(t1, -w), at(t0 + w * 0.6, -w), at(t0 + w * 0.12, -w * 0.72), at(t0 - w * 0.08, 0), at(t0 + w * 0.12, w * 0.72), at(t0 + w * 0.6, w), at(t1, w)], 2, 0.0003, 0.3);
  p.groove([at(t1 - r * 0.3, -w - 0.0011), at(t0 + w * 0.5, -w - 0.0011), at(t0 - 0.0009, -w * 0.7), at(t0 - w * 0.12 - 0.0012, 0), at(t0 - 0.0009, w * 0.7), at(t0 + w * 0.5, w + 0.0011), at(t1 - r * 0.3, w + 0.0011)], 2.8, -0.00032, 0.3);
  // Пластина: лунка, продольный перелив, отросший край или лак
  const [x, y] = nailPx(d, t0, 0), W = w * k + 8, H = (d.L - t0 + n.long) * k + 14, free = (d.L - r * (n.long > 0.004 ? 0.34 : 0.2) - t0) * k;
  g.save(); g.beginPath(); g.rect(x - 40, y - 11, 80, 124); g.clip(); g.translate(x, y);
  const q = g.createLinearGradient(0, 0, 0, free); q.addColorStop(0, bed); q.addColorStop(1, n.color); g.fillStyle = q; g.fillRect(-41, -12, 82, 126);
  if (!n.polish) {
    g.fillStyle = rgba('#fff0e6', 0.42); g.beginPath(); g.ellipse(0, 1, w * k * 0.56, w * k * 0.4, 0, 0, 7); g.fill();
    g.fillStyle = rgba('#fbe9d8', 0.8); g.beginPath(); g.moveTo(-41, free - 2); g.quadraticCurveTo(0, free + 8, 41, free - 2); g.lineTo(41, 120); g.lineTo(-41, 120); g.fill();
  } else if (n.chipped) { const u = d.index * 1.7; g.fillStyle = tone(o.skin, 1.05); g.beginPath(); g.ellipse(Math.sin(u) * W * 0.7, free + 4, W * 0.42, W * 0.34, u, 0, 7); g.fill(); g.beginPath(); g.ellipse(-Math.cos(u) * W * 0.6, W * 0.8, W * 0.2, W * 0.26, u, 0, 7); g.fill(); }
  const sh = g.createLinearGradient(-W, 0, W, 0); for (const [s, a] of [[0, 0.3], [0.22, 0], [0.78, 0], [1, 0.3]]) sh.addColorStop(s, `rgba(70,14,10,${a})`); g.fillStyle = sh; g.fillRect(-41, -12, 82, 126);
  g.fillStyle = rgba(tone(red, 0.7), 0.5); g.fillRect(-41, -12, 82, 8); g.restore();
  for (let i = -2; i <= 2; i++) p.groove([[x + i * w * k * 0.32, y], [x + i * w * k * 0.32, y + H]], 2.6, 0.000014, 0);
  p.field(Math.round(x) - 40, Math.round(y) - 11, 80, 124, null, n.gloss);
}
