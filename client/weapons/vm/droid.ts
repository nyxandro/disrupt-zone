/** Руки Жопатэ-5: шесть механических пальцев. Белая броня поверх графитовых тяг, шарниры, светодиоды; на запястье экран с его уверенностью. */
import * as THREE from 'three';
import { bevelBox, blob, latheZ, ring } from '../models/forge';
import { ArmBuilder, STEEL, type Bind, type Look } from './builder';
import { dye, foreBind, foreV, FW, FX0, onFore, tube } from './cloth';
import type { Paint, Px } from './paint';
import { BONE, boneOf, type Digit, type HandPlan } from './shape';
import { armband, CELLS, drawCell, label, patch } from './trinkets';

const WHITE = '#dfe5ea', DARK = '#23272f', MID = '#3b424d';
const SHELL: Look = { rough: 0.26 }, CORE: Look = { rough: 0.5, metal: 0.45 }, RUB: Look = { rough: 0.85 };

export const droidHand = (): HandPlan => ({ web: 0.012, thick: 1, bony: 0, wrist: [0.019, 0.025], shape: 'flesh', digits: [
  // Шесть пальцев на каждой: он уверен, что так и надо
  ...[0.0385, 0.0193, 0, -0.0193, -0.0385].map((y, i) => ({ at: [0.002 - Math.abs(i - 2) * 0.0006, y, -0.086 + Math.abs(i - 1.6) * 0.0022] as const, r: 0.0096, len: [[0.039, 0.042, 0.043, 0.04, 0.034][i], [0.026, 0.028, 0.0285, 0.027, 0.023][i], [0.023, 0.024, 0.0245, 0.0235, 0.022][i]] as const, lean: [0.07, 0.03, 0, -0.04, -0.09][i], pose: i })),
  { at: [-0.007, 0.0265, -0.026], r: 0.0112, len: [0.038, 0.031, 0.026], lean: 0, pose: 0, thumb: true }] });

/** Изогнутая пластина брони над фалангой: от угла a0 до a1, края подвёрнуты вниз. Ось −Z — вдоль пальца, +Y — тыл. */
function plate(rx: number, ry: number, z0: number, z1: number, a0: number, a1: number, thick: number, taper = 1, cols = 4): THREE.BufferGeometry {
  const rows = [[z0, -thick], [z0 - 0.0006, 0.0002], [(z0 + z1) / 2, 0.0009], [z1 + 0.0006, 0.0002], [z1, -thick]], pos: number[] = [], idx: number[] = [], n = cols + 3;
  for (const [z, h] of rows) for (let i = 0; i < n; i++) {
    const edge = i === 0 || i === n - 1, k = Math.max(0, Math.min(1, (i - 1) / cols)), a = a0 + (a1 - a0) * k, q = 1 - (1 - taper) * ((z - z0) / (z1 - z0)), H = edge ? -thick : h;
    pos.push(Math.cos(a) * (rx * q + H), Math.sin(a) * (ry * q + H), z);
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, d = a + n; idx.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Гармошка вдоль руки: кольца-складки одним телом вращения. */
const bellows = (out: number, inn: number, z0: number, z1: number, n: number) => latheZ(Array.from({ length: n * 2 + 1 }, (_, i) => [i & 1 ? out : inn, z1 - ((z1 - z0) * i) / (n * 2)]), 11);

export function buildDroid(b: ArmBuilder, digits: readonly Digit[], accent: string, team: string) {
  const H: Bind = () => [BONE.hand, 1];
  for (const d of digits) {
    const r = d.plan.r;
    for (let j = 0; j < 3; j++) {
      const L = d.plan.len[j], bone: Bind = () => [boneOf(d.index, j), 1], m = new THREE.Matrix4().makeBasis(d.W.clone().negate(), d.D, d.A.clone().negate()).setPosition(d.at(d.J[j], 0, 0)), k = 1 - j * 0.07, tip = j === 2;
      // Шарнир поперёк с горящей осью, тяга, броня; на кончике резина и светящийся ободок
      b.add(new THREE.CylinderGeometry(r * 0.8 * k, r * 0.8 * k, r * 1.86 * k, 7), '#8d97a5', 0, 0, 0, bone, { rz: Math.PI / 2, ...STEEL }, m);
      if (j === 1) b.add(new THREE.CylinderGeometry(r * 0.42 * k, r * 0.42 * k, r * 1.98 * k, 6), accent, 0, 0, 0, bone, { rz: Math.PI / 2, glow: 1.5, rough: 0.4 }, m);
      if (!tip) {
        b.add(new THREE.BoxGeometry(r * 1.3 * k, r * 1.36 * k, L * 0.84), DARK, 0, -r * 0.28, -L * 0.5, bone, CORE, m);
        b.add(plate(r * 1.06 * k, r * 0.98 * k, -L * 0.2, -L * 0.8, -Math.PI * 0.04, Math.PI * 1.04, r * 0.32), WHITE, 0, 0, 0, bone, SHELL, m);
      } else {
        b.add(blob(r * 1.66 * k, r * 1.5 * k, L, 0.72, 7), DARK, 0, -r * 0.06, -L * 0.56, bone, RUB, m);
        b.add(plate(r * 0.98 * k, r * 0.92 * k, -L * 0.2, -L * 0.86, Math.PI * 0.1, Math.PI * 0.9, r * 0.3, 0.72), WHITE, 0, 0, 0, bone, SHELL, m);
        b.add(new THREE.TorusGeometry(r * 0.66 * k, r * 0.13, 3, 8), accent, 0, -r * 0.06, -L * 0.93, bone, { glow: 1.6 }, m);
      }
    }
  }
  // Ладонь: графитовая рама, белая спинка с панелями, резина изнутри
  b.add(blob(0.0265, 0.094, 0.088, 0.55, 10), DARK, -0.001, 0, -0.045, H, CORE);
  b.add(blob(0.024, 0.036, 0.046, 0.7, 8), DARK, -0.006, 0.026, -0.034, H, CORE);
  b.add(bevelBox(0.0095, 0.083, 0.04, 0.0042), WHITE, 0.0125, 0, -0.052, H, SHELL);
  b.add(bevelBox(0.0085, 0.06, 0.024, 0.0038), WHITE, 0.0118, 0, -0.0185, H, SHELL);
  b.add(bevelBox(0.004, 0.07, 0.0035, 0.001), accent, 0.0128, 0, -0.0312, H, { glow: 1.7 });
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.0022, 0.0028, 0.002, 6), '#8d97a5', 0.0176, s * 0.0355, -0.041, H, { rz: -Math.PI / 2, ...STEEL });
  b.add(bevelBox(0.007, 0.07, 0.013, 0.003), MID, -0.0125, 0, -0.077, H, RUB); b.add(bevelBox(0.007, 0.03, 0.042, 0.0035), MID, -0.0125, -0.024, -0.041, H, RUB);
  for (const d of digits) if (!d.plan.thumb) b.add(new THREE.CylinderGeometry(0.0058, 0.0062, 0.016, 6), '#8d97a5', d.o.x, d.o.y, d.o.z + 0.0125, H, { rx: Math.PI / 2, ...STEEL });
  // Запястье: шар, гармошка, поршни
  b.add(new THREE.SphereGeometry(0.0178, 10, 6), '#8d97a5', 0, 0, 0.004, foreBind, STEEL);
  b.add(bellows(0.0212, 0.0172, 0.0122, 0.034, 3), DARK, 0, 0, 0, foreBind, RUB);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.6, x = Math.cos(a) * 0.0232, y = Math.sin(a) * 0.0245; b.add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.044, 6), '#aab4c2', x, y, 0.018, foreBind, { rx: Math.PI / 2, ...STEEL }); b.add(new THREE.CylinderGeometry(0.0036, 0.0036, 0.017, 7), MID, x, y, 0.033, onFore, { rx: Math.PI / 2, ...CORE }); }
  // Резиновая воронка от гармошки к колоколу: на согнутом запястье заглядываешь прямо внутрь
  b.add(latheZ([[0.036, 0.0475], [0.0315, 0.0445], [0.0255, 0.0385], [0.018, 0.0325]], 14), DARK, 0, 0, 0, onFore, RUB);
  // Колокол предплечья: раструбом к кисти, изнутри светится
  tube(b, [{ z: 0.062, r: 0.029, v: 0.03, ao: 0.35 }, { z: 0.043, r: 0.0375, v: 0.04, ao: 0.6 }, { z: 0.041, r: 0.0395, v: 0.041 }, { z: 0.0435, r: 0.0415, v: 0.0435 }, { z: 0.056, r: 0.0422 }, { z: 0.09, r: 0.0405 }, { z: 0.15, r: 0.0357 }, { z: 0.215, r: 0.0318 }, { z: 0.219, r: 0.029, ao: 0.6 }], { seg: 18, flat: 0.92 });
  b.add(ring(0.0438, 0.0395, 0.0052, 18), accent, 0, 0, 0.0605, onFore, { sx: 0.92, glow: 1.9 });
  b.add(bellows(0.0275, 0.0225, 0.222, 0.31, 4), MID, 0, 0, 0, foreBind, RUB);
  b.add(new THREE.CylinderGeometry(0.031, 0.031, 0.062, 18), '#8d97a5', 0, 0, 0.33, foreBind, STEEL); b.add(new THREE.CylinderGeometry(0.034, 0.04, 0.2, 18), WHITE, 0, 0, 0.47, () => [BONE.upper, 1], { rx: Math.PI / 2, ...SHELL });
  patch(b, CELLS.wide, 0.44, 0.112, 0.2, 0.056, (z) => 0.0405 - (z - 0.09) * 0.08 + 0.0004, 0.92, { rough: 0.3, glow: 1.25 }); armband(b, team, 0.176, 0.0345, 0.92);
}

export function droidPaint(p: Paint, _digits: Digit[], accent: string) {
  const g = p.g; dye(p, 0, 0.34, WHITE);
  const line = (pts: Px[]) => { p.groove(pts, 2.2, 0.0007, 0); g.strokeStyle = 'rgba(40,52,66,.55)'; g.lineWidth = 2.4; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); };
  const at = (u: number, z: number): Px => [FX0 + u * FW, foreV(z)];
  line([at(0, 0.076), at(1, 0.076)]); line([at(0, 0.196), at(1, 0.196)]);
  for (const u of [0.06, 0.31, 0.6, 0.86]) line([at(u, 0.076), at(u, 0.13), at(u + 0.03, 0.142), at(u + 0.03, 0.196)]);
  // Винты и вентиляция
  for (let i = 0; i < 12; i++) for (const z of [0.07, 0.202]) { const [x, y] = at((i + 0.5) / 12, z); p.bump(x, y, 6, 6, 0.0006); g.fillStyle = '#9aa6b4'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); p.groove([[x - 4, y - 3], [x + 4, y + 3]], 1.3, 0.0008, 0); }
  for (const u of [0.2, 0.76]) for (let i = 0; i < 6; i++) { const a = at(u - 0.05, 0.156 + i * 0.0062), b = at(u + 0.05, 0.156 + i * 0.0062); p.groove([a, b], 4, 0.0018, 0.05); g.strokeStyle = '#1b222b'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  g.save(); g.fillStyle = accent; const [sx, sy] = at(0.31, 0.09); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(sx - 60 + i * 16, sy); g.lineTo(sx - 50 + i * 16, sy); g.lineTo(sx - 58 + i * 16, sy + 26); g.lineTo(sx - 68 + i * 16, sy + 26); g.fill(); } g.restore();
  drawCell(p, CELLS.wide, (c, w, h) => { c.fillStyle = '#06251d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#0d6b52'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); label(c, 'УВЕРЕН', w * 0.36, h * 0.3, 27, '#59ffcf', w * 0.6); label(c, 'НА 99%', w * 0.36, h * 0.62, 34, '#59ffcf', w * 0.62); c.fillStyle = '#0e4a3b'; c.fillRect(20, h - 26, w * 0.62, 9); c.fillStyle = '#59ffcf'; c.fillRect(20, h - 26, w * 0.61, 9); c.lineWidth = 7; c.strokeStyle = '#59ffcf'; c.lineCap = 'round'; const x = w * 0.83, y = h * 0.44; c.beginPath(); c.moveTo(x - 14, y - 18); c.lineTo(x - 14, y - 6); c.moveTo(x + 14, y - 18); c.lineTo(x + 14, y - 6); c.stroke(); c.beginPath(); c.arc(x, y + 4, 19, 0.35, Math.PI - 0.35); c.stroke(); });
}
