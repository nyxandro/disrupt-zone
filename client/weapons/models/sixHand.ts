/**
 * Снаряд Диффузора: недорисованная пятерня о шести пальцах — четыре обычных и два больших. Летит ладонью вперёд (−Z) и хватает.
 * Запястье рассыпается на пиксели, лишний палец так и не досчитался. Краски те же, что у руки на дуле Диффузора, кожа чуть темнее: её жарит солнце.
 */
import * as THREE from 'three';
import { text } from './atlas';
import { deskForged, deskPart, dress, ink, inkRect } from './deskArt';
import { forged, type Forge, FX, loft, uber } from './forge';
import { type Knot, limb, rows } from './rings';

const SKIN = '#dc8c68', FLUSH = new THREE.Color('#c65a4e'), TIP = new THREE.Color('#f0a48c'), CREASE = new THREE.Color('#8c3b38'), INKS = ['#19b7d6', '#ff3d97', '#ffc400'] as const;
const NAILS = ['#19b7d6', '#ff3d97', '#ffc400', '#15161f', '#62d63a', '#ff3d97'];
const BRACELET = ink('six/band', 1376, 491, 2.2, 304, 18, (g, w, h) => {
  g.fillStyle = '#eef0ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#19b7d6'; g.fillRect(0, 0, w, 2.4); g.fillRect(0, h - 2.4, w, 2.4);
  text(g, 'рука, 5 пальцев, реализм, 8k · seed 42 · шаг 19/20 · шедевр ·', w / 2, h / 2 + 0.5, 9, '#20222b', w - 4, 700);
});
const PALM = ink('six/palm', 1560, 908, 1.08, 100, 100, (g) => {
  g.strokeStyle = 'rgba(140,56,46,.6)'; g.lineCap = 'round';
  for (const [a, b, c, d, e, f, w] of [[12, 40, 44, 52, 74, 18, 2.6], [90, 46, 60, 34, 22, 62, 2.2], [88, 50, 52, 52, 60, 94, 2.8], [44, 70, 46, 58, 42, 44, 1.2], [20, 72, 30, 70, 38, 78, 1]]) { g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); }
});

const bead = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));
/** Палец из точки [x, y] на краю ладони: идёт наружу под углом a и загибается вперёд. cut — где палец обрывается недорисованным. */
function finger(f: Forge, x: number, y: number, a: number, len: number, R: number, nail: string, cut = 1) {
  f.at(x, y, 0, { rz: a }, () => {
    const all = [[-0.026, 0, 0.012], [-0.004, 0, 0.006], [0.018, 0, -0.002], [0.043, 0, -0.022], [0.056, 0, -0.05], [0.0545, 0, -0.083]].map(([p, , z]) => [p * len, 0, z * len]), path = new THREE.CatmullRomCurve3(all.map((p) => new THREE.Vector3(p[0], 0, p[2])), false, 'centripetal'), n = cut < 1 ? 11 : 18;
    // Валик у каждого сустава, перетяжки между ними, круглая подушечка на конце
    const J = [0.42, 0.7], tip = 0.925, rad = (t: number) => { const b = R * (1.06 - 0.24 * t + 0.1 * bead(t, J[0], 0.07) + 0.085 * bead(t, J[1], 0.06) - 0.05 * bead(t, 0.56, 0.06) + 0.06 * bead(t, 0.86, 0.09)); return t < tip ? b : b * Math.sqrt(Math.max(0.0004, 1 - ((t - tip) / (1 - tip)) ** 2)); };
    const inv = f.pre!.clone().invert(), v = new THREE.Vector3(), probe = Array.from({ length: 41 }, (_, i) => path.getPointAt(i / 40));
    const cuts = Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return cut < 1 ? q * cut : q < 0.66 ? (q / 0.66) * tip : tip + (1 - tip) * Math.sin(((q - 0.66) / 0.34) * 1.5708); });
    f.add(limb(path, rad, cuts, 10, cut < 1), SKIN, 0, 0, 0, { rough: 0.44, tex: 'grain', texK: 0.45, texS: 0.45, wear: 0, tint: (p, c) => {
      v.copy(p).applyMatrix4(inv); let t = 0, best = 9; probe.forEach((q, i) => { const d = q.distanceToSquared(v); if (d < best) { best = d; t = i / 40; } });
      const back = Math.min(1, Math.max(0, (v.x - probe[Math.round(t * 40)].x + v.z * 0.2) * 90 + 0.5));
      c.lerp(TIP, Math.min(1, Math.max(0, (t - 0.76) * 3.4))).lerp(FLUSH, 0.45 * (bead(t, J[0] + 0.02, 0.06) + bead(t, J[1] + 0.02, 0.05)) * back).lerp(CREASE, 0.55 * (bead(t, J[0], 0.014) + bead(t, J[1], 0.013)));
    } });
    if (cut < 1) { // Дальше нейросеть не успела: кубики вместо фаланги
      const s = R * 0.92, e = path.getPointAt(cut), d = path.getTangentAt(cut), up = new THREE.Vector3(d.z, 0, -d.x); let n = 0;
      for (let k = 0; k < 4; k++) for (const i of [-1, 1]) for (const j of [-1, 1]) { n++; if (k > 1 && (n * 7) % 5 < k - 1) continue; const g = s * (1 - k * 0.07), o = 0.5 + k * 0.045, q = s * (0.25 + k * 1.1), hot = (n * 5 + k) % 7; f.box(g, g, g, 0.0007, k === 3 && i > 0 ? nail : hot === 0 ? INKS[n % 3] : hot === 3 ? '#d17f63' : SKIN, e.x + d.x * q + up.x * i * s * o, j * s * o, e.z + d.z * q + up.z * i * s * o, { rough: 0.45, tex: 'none', ao: 0.05 * k, glow: hot === 0 ? 0.3 : 0 }); }
      return;
    }
    // Ноготь с лаком: у каждого свой цвет картриджа
    const at = path.getPointAt(0.885), d = path.getTangentAt(0.885), out = Math.atan2(d.x, -d.z), r = R * 0.72;
    f.at(at.x + Math.cos(out) * r, 0, at.z + Math.sin(out) * r, { ry: -out }, () => {
      const g = new THREE.SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, 1.42); g.rotateZ(-Math.PI / 2);
      f.add(g, nail, -0.0008, 0, 0, { sx: 0.0042, sy: R * 0.62, sz: 0.0102 * len, rough: 0.2, tex: 'none', wear: 0, glow: 0.12, ao: 0 });
      f.add(g.clone(), '#f7c9b4', -0.0012, 0, 0.0014, { sx: 0.004, sy: R * 0.7, sz: 0.0112 * len, rough: 0.4, tex: 'none', wear: 0, ao: 0.1 });
    });
  });
}

function palm(f: Forge) {
  const o = { rough: 0.46, tex: 'grain', texK: 0.5, texS: 0.5, wear: 0 } as const;
  // Запястье, пясть, край ладони и впадина посередине — одной оболочкой
  const g = loft([{ z: 0.112, w: 0.05, h: 0.041, p: 2.2 }, { z: 0.084, w: 0.05, h: 0.041, p: 2.2 }, { z: 0.06, w: 0.058, h: 0.047, p: 2.3 }, { z: 0.038, w: 0.082, h: 0.066, p: 2.5, y: 0.003 }, { z: 0.018, w: 0.106, h: 0.09, p: 2.7, y: 0.006 }, { z: 0, w: 0.113, h: 0.1, p: 2.8, y: 0.008 }, { z: -0.013, w: 0.104, h: 0.092, p: 2.7, y: 0.008 }, { z: -0.0185, w: 0.084, h: 0.074, p: 2.5, y: 0.007 }, { z: -0.0165, w: 0.062, h: 0.054, p: 2.3, y: 0.005 }, { z: -0.0128, w: 0.034, h: 0.03, p: 2, y: 0.004 }, { z: -0.0118, w: 0.008, h: 0.007, p: 2, y: 0.004 }], 26), t = g.getAttribute('uv') as THREE.BufferAttribute, v = g.getAttribute('position'), [u0, v0, u1, v1] = inkRect(PALM), in01 = (k: number) => Math.min(0.98, Math.max(0.02, k));
  // Линии ладони ложатся прямо на неё: спереди — рисунок, сзади — его пустой край
  for (let i = 0; i < t.count; i++) t.setXY(i, u0 + (u1 - u0) * (v.getZ(i) > 0.004 ? 0.02 : in01(0.5 - v.getX(i) / 0.098)), v0 + (v1 - v0) * in01(0.5 + (v.getY(i) - 0.006) / 0.098));
  f.add(g, SKIN, 0, 0, 0, { ...o, rawUv: true, tint: (p, c) => { if (p.z > 0.09) c.lerp(FLUSH, (p.z - 0.09) * 14); if (p.z < -0.008) c.lerp(FLUSH, 0.22 * Math.min(1, Math.hypot(p.x, p.y) / 0.04)); } });
  // Мясистые подушечки у больших пальцев
  for (const s of [-1, 1]) f.add(new THREE.SphereGeometry(1, 16, 10), SKIN, s * 0.027, -0.014, -0.004, { ...o, sx: 0.0205, sy: 0.027, sz: 0.0165, rz: s * 0.5, tint: (_p, c) => { c.lerp(FLUSH, 0.12); } });
  // Сухожилия на тыльной стороне
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.0235; f.hose([[x * 0.45, 0.012, 0.062], [x * 0.75, 0.034, 0.034], [x, 0.047, 0.012]], (t) => 0.0036 * Math.sin(Math.PI * (0.12 + t * 0.8)), SKIN, { ...o, rad: 6 }, 7); }
  // Больничный браслет с запросом
  f.at(0, 0, 0.076, {}, () => f.add(dress(rows([0.0065, -0.0065].map((z, j) => Array.from({ length: 25 }, (_, i): Knot => { const a = -(i / 24) * Math.PI * 2 + 1.2, c = Math.cos(a), s = Math.sin(a); return [c * 0.0268, s * 0.0222, z, c, s, 0, i / 24, j ? 0 : 1]; })), false), BRACELET), '#eef0ec', 0, 0, 0, { rough: 0.5, tex: 'none', rawUv: true, ao: 0 }));
}
/** Обрыв запястья: внутри — радуга скрытого пространства, края отваливаются кубиками. */
function stump(f: Forge) {
  f.add(new THREE.CircleGeometry(0.0225, 20), '#fff', 0, 0, 0.1123, { sy: 0.82, glow: FX.rainbow + 0.9, phase: (p) => Math.hypot(p.x, p.y) * 26 });
  const G = 0.0092;
  for (let k = 0; k < 5; k++) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const r = Math.hypot(i * 1.0, j * 1.2), q = Math.abs(Math.sin(i * 12.9 + j * 78.2 + k * 37.7) * 4375.5) % 1; if (r > 2.9 - k * 0.12 || r < (k < 2 ? 1.7 : 0.6) || q > 0.72 - k * 0.13) continue;
    const s = G * (0.98 - k * 0.1), hot = q < 0.12 + k * 0.02; f.box(s, s, s, 0.0007, hot ? INKS[(i + j + k + 9) % 3] : q < 0.4 ? '#d88a6b' : SKIN, i * G, j * G, 0.1085 + k * G * 1.15, { rough: 0.45, tex: 'none', glow: hot ? 0.45 : 0, ao: 0 });
  }
}

const hand = () => deskForged('fly/hand', (f) => {
  palm(f); stump(f);
  const up = Math.PI / 2;
  ([[-0.0385, 0.043, up + 0.34, 0.92, 0.0128], [-0.013, 0.05, up + 0.1, 1.08, 0.0134], [0.013, 0.05, up - 0.1, 1.12, 0.0134], [0.0385, 0.043, up - 0.34, 0.98, 0.013]] as const).forEach(([x, y, a, l, r], i) => finger(f, x, y, a, l, r, NAILS[i]));
  finger(f, 0.044, -0.012, -0.32, 0.9, 0.0152, NAILS[4]); finger(f, -0.044, -0.012, Math.PI + 0.32, 0.9, 0.0152, NAILS[5], 0.6);
});

const PIXELS = 30, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
/** Рука в облаке недосчитанных пикселей. */
export function buildSixHand(): { object: THREE.Group; update(dt: number, t: number): void } {
  const object = new THREE.Group(), body = deskPart(hand());
  const cloud = new THREE.InstancedMesh(forged('fly/pixel', (f) => { f.box(1, 1, 1, 0.08, '#ffffff', 0, 0, 0, { glow: 0.32, rough: 0.5, tex: 'none' }); }), uber(), PIXELS), col = new THREE.Color(), cols = [...INKS, SKIN, '#7b3ff2', INKS[1], SKIN];
  for (let i = 0; i < PIXELS; i++) cloud.setColorAt(i, col.set(cols[i % cols.length]));
  cloud.frustumCulled = false; cloud.castShadow = false; object.add(body, cloud);
  const update = (_dt: number, t: number) => {
    body.rotation.z = t * 7;
    // Кубики сидят в сетке и перескакивают рывками, как недосчитанное изображение.
    const beat = Math.floor(t * 18);
    for (let i = 0; i < PIXELS; i++) {
      const a = i * 2.399 + (beat % 40) * 0.31 * (i & 1 ? 1 : -1), k = i / PIXELS, back = 0.03 + k * 0.25, r = 0.028 + ((i * 7 + beat) % 5) * 0.011 * (1.5 - k), g = 0.0135, z = (0.007 + ((i * 5 + beat) % 4) * 0.0032) * (1.2 - k * 0.6);
      m.compose(p.set(Math.round((Math.cos(a) * r) / g) * g, Math.round((Math.sin(a) * r) / g) * g, Math.round(back / g) * g + (k < 0.3 ? 0.03 : 0)), q.identity(), s.setScalar(z)); cloud.setMatrixAt(i, m);
    }
    cloud.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return { object, update };
}
