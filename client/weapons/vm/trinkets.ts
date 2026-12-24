/** Общие детали рук: ногтевые пластины, командная повязка, нашивки, кольца, браслеты. Всё для правой руки, левая — зеркало. */
import * as THREE from 'three';
import { bevelBox, blob, drum, latheZ, ring } from '../models/forge';
import { ArmBuilder, CLOTH, GILT, HARD, SKIN, type Bind, type Look } from './builder';
import type { Paint } from './paint';
import { foreBind, onFore, type Folds } from './cloth';
import { boneOf, TEX, type Digit } from './shape';
import { nailBox, nailPx } from './skinPaint';

const V = new THREE.Vector3(), T = new THREE.Vector3();
/** Свободное место текстуры под циферблаты и нашивки: точки [x, y, ширина, высота]. */
export type Box = readonly [number, number, number, number];
export const CELLS: Record<'a' | 'b' | 'wide' | 'big' | 'low', Box> = { a: [772, 4, 120, 120], b: [900, 4, 120, 120], wide: [772, 132, 248, 120], big: [772, 334, 248, 174], low: [772, 516, 248, 248] };
export const cellUv = (c: Box) => [c[0] / TEX.w, c[1] / TEX.h, (c[0] + c[2]) / TEX.w, (c[1] + c[3]) / TEX.h] as const;
export const drawCell = (p: Paint, c: Box, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { const g = p.g; g.save(); g.beginPath(); g.rect(c[0] - 2, c[1] - 2, c[2] + 4, c[3] + 4); g.clip(); g.translate(c[0], c[1]); draw(g, c[2], c[3]); g.restore(); };
export const FONT = '"Arial Black", "DejaVu Sans", Arial, sans-serif';
export const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string, max?: number) => { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y, max); };

/** Ногти отдельными пластинами: ловят блик и торчат за кончик пальца. long — длина свободного края. */
export function nails(b: ArmBuilder, digits: readonly Digit[], long: number, rough = 1) {
  const from = b.count, tri = b.triangles, claw = long > 0.004, cols = 4;
  for (const d of digits) {
    const { t0, w } = nailBox(d), r = d.plan.r, tip = d.L - r * 0.1 + long, bone = [boneOf(d.index, 2), 1];
    /** Высота пластины: до середины повторяет палец, дальше идёт своей дугой. */
    const lie = (t: number, x: number) => {
      const hold = d.L - r * 1.02, [fw, up] = d.size(Math.min(t, hold)), past = Math.max(0, t - hold), c = Math.min(0.98, Math.abs(x) / fw) ** 1.11;
      return up * (0.2 + 0.8 * Math.sqrt(1 - c * c) ** 0.9) - past * 0.3 - past * past * (claw ? 11 : 17);
    };
    const put = (t: number, x: number, lift: number, side = 1) => {
      d.at(t, x, lie(t, x) + lift, V); const [px, py] = nailPx(d, t, x); T.copy(d.W);
      return b.vertex(V, T, -1, px / TEX.w, py / TEX.h, SKIN, bone, side > 0 ? 1 : 0.7, 1, rough);
    };
    const sheet = (rows: readonly (readonly [number, number])[], under: boolean) => {
      const grid = rows.map(([k, lift]) => Array.from({ length: cols + 1 }, (_, i) => {
        const u = (i / cols) * 2 - 1, t = t0 + (tip - t0) * k, past = claw ? Math.max(0, (t - d.L) / long) : 0, half = w * (1 - 0.6 * past ** 2.2) * (k ? (k < 0.15 ? 0.93 : 1) : 0.76);
        return put(t - (k > 0.98 ? u * u * (claw ? 0.0045 : r * 0.28) : 0) + (k < 0.15 ? u * u * w * 0.42 : 0), u * half, lift - u ** 6 * (under ? 0 : 0.001), under ? -1 : 1);
      }));
      for (let j = 0; j + 1 < grid.length; j++) for (let i = 0; i < cols; i++) { const [a, c, e, f] = [grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]]; under ? b.idx.push(a, c, e, c, f, e) : b.idx.push(a, e, c, c, e, f); }
    };
    sheet(claw ? [[0, -0.0004], [0.05, 0.0008], [0.35, 0.0009], [0.7, 0.0006], [1, 0.0004], [1.003, -0.0005]] : [[0, -0.0004], [0.1, 0.0006], [0.45, 0.0008], [0.78, 0.0007], [1, 0.0005], [1.03, -0.0014]], false);
    if (claw) sheet([[0.5, -0.0002], [0.75, -0.0005], [1.002, -0.0005]], true);
  }
  b.smooth(from, tri);
}

/** Тканая лента: светлая плитка с прошитыми краями, цвет дают вершины. Рисуется в текстуру каждого героя. */
const WEB: Box = [772, 262, 64, 64];
export function webbing(p: Paint) {
  drawCell(p, WEB, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,20,20,.26)'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); g.fillStyle = '#ffffff'; for (let x = 2; x < w; x += 11) { g.fillRect(x, 9, 7, 3); g.fillRect(x, h - 12, 7, 3); } });
  p.field(WEB[0], WEB[1], WEB[2], WEB[3], (x, y) => { const e = Math.min(y, WEB[3] - 1 - y); return e < 5 ? 0.0005 : e >= 8 && e <= 12 ? -0.0003 + ((x - 2) % 11 < 7 && x >= 2 ? 0.0004 : 0) : 0.00016 * Math.sin((x + y) * 0.785) + 0.00012 * Math.sin((x - y) * 0.785); }, 0.92);
}
const TINT = new THREE.Color();
/** Лента вокруг руки: лежит на складках рукава, каждое звено — плитка плетения. */
export function strap(b: ArmBuilder, color: string, z: number, r: number, width: number, flat = 0.9, folds?: Folds, lift = 0.0016, glow = 0) {
  const n = 18, uv = cellUv(WEB), from = b.count, tri = b.triangles, col = TINT.set(color).multiplyScalar(1.45).toArray() as [number, number, number];
  // Поперечный профиль: края подогнуты под ткань
  const prof = [[-0.5, -0.0032], [-0.5, 0.0004], [-0.38, 0.0012], [0.38, 0.0012], [0.5, 0.0004], [0.5, -0.0032]] as const;
  for (let i = 0; i < n; i++) for (const [w, h] of prof) for (const j of [0, 1]) {
    const u = (i + j) / n, a = u * Math.PI * 2, zz = z + w * width, R = r + (folds ? Math.max(-0.0012, folds.at(u, z)) * 0.85 : 0) + lift + h;
    V.set(Math.sin(a) * R * flat, -Math.cos(a) * R, zz); T.set(Math.cos(a) * flat, Math.sin(a), 0).normalize();
    b.vertex(V, T, 1, uv[0] + (uv[2] - uv[0]) * j, uv[1] + (uv[3] - uv[1]) * Math.max(0, Math.min(1, w + 0.5)), CLOTH, foreBind(V), 1, 1, 1, col); b.mat[b.mat.length - 1] = glow;
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const o = from + (i * 6 + k) * 2; b.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  b.smooth(from, tri);
}
/** Свободный конец ленты: вьётся от узла, видна с обеих сторон. */
function tail(b: ArmBuilder, color: string, at: THREE.Vector3, dir: THREE.Vector3, out: THREE.Vector3, len: number, wide: number, curl: number, glow: number) {
  const uv = cellUv(WEB), side = new THREE.Vector3().crossVectors(dir, out).normalize(), P = at.clone(), D = dir.clone().normalize(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), n = 5, col = TINT.set(color).multiplyScalar(1.45).toArray() as [number, number, number], tri = b.triangles, from = b.count;
  for (const back of [0, 1]) {
    P.copy(at); D.copy(dir).normalize();
    for (let i = 0; i <= n; i++) {
      N.crossVectors(side, D).normalize(); const k = i / n, w = wide * (0.62 + 0.38 * Math.min(1, k * 2.4)) * 0.5, slant = i === n ? 0.004 : 0;
      for (const s of [-1, 1]) { V.copy(P).addScaledVector(side, s * w).addScaledVector(D, s * slant).addScaledVector(N, back ? -0.0006 : 0.0006); b.vertex(V, D, 1, uv[0] + (uv[2] - uv[0]) * (i & 1), uv[1] + (uv[3] - uv[1]) * (s > 0 ? 1 : 0), CLOTH, foreBind(V), back ? 0.7 : 1, 1, 1, col); b.mat[b.mat.length - 1] = glow; }
      P.addScaledVector(D, len / n); D.applyQuaternion(Q.setFromAxisAngle(side, curl * (i < 2 ? 1.5 : -0.9)));
    }
  }
  const w = (n + 1) * 2; for (let i = 0; i < n; i++) { const o = from + i * 2, q = o + w; b.idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3, q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  b.smooth(from, tri);
}
/** Командная повязка с узлом: свой цвет всегда на виду. */
export function armband(b: ArmBuilder, color: string, z: number, r: number, flat = 0.9, folds?: Folds) {
  const glow = 0.2; strap(b, color, z, r, 0.026, flat, folds, 0.0018, glow);
  const u = 0.37, a = u * Math.PI * 2, R = r + (folds ? Math.max(0, folds.at(u, z)) : 0) + 0.005, out = new THREE.Vector3(Math.sin(a) * flat, -Math.cos(a), 0).normalize(), at = new THREE.Vector3(Math.sin(a) * R * flat, -Math.cos(a) * R, z), turn = Math.atan2(out.y, out.x), o: Look = { rough: 0.85, glow };
  b.add(blob(0.0115, 0.0135, 0.0175, 0.8, 8), color, at.x, at.y, at.z, foreBind, { ...o, rz: turn });
  const down = new THREE.Vector3(out.y, -out.x, 0);
  tail(b, color, at.clone().addScaledVector(down, 0.004), new THREE.Vector3(0, 0, 1).addScaledVector(down, 0.75).addScaledVector(out, 0.75), out, 0.052, 0.015, 0.2, glow);
  tail(b, color, at.clone().addScaledVector(down, 0.002), new THREE.Vector3(0, 0, 1).addScaledVector(down, 0.1).addScaledVector(out, 0.95), out, 0.042, 0.014, 0.24, glow);
}
/** Обернуть палец: пластырь, край перчатки. Повторяет сечение пальца и гнётся вместе с ним. */
export function wrap(b: ArmBuilder, d: Digit, rows: readonly (readonly [number, number])[], color: string, o: Look = {}) {
  const n = 12, from = b.count, tri = b.triangles, C = new THREE.Vector3(), col = TINT.set(color).toArray() as [number, number, number];
  for (const [t, lift] of rows) for (let k = 0; k < n; k++) { d.ring(t, (k / n) * 12, V); d.at(t, 0, 0, C); T.subVectors(V, C); V.addScaledVector(T.normalize(), lift); b.vertex(V, d.A, 1, 0, 0, HARD, d.chain(t), 1, 1, o.rough ?? 0.8, col); b.mat[b.mat.length - 1] = o.glow ?? 0; }
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < n; k++) { const e = (k + 1) % n, a = from + j * n + k, c = from + j * n + e; b.idx.push(a, a + n, c, c, a + n, c + n); }
  // Наружу ли смотрят грани, проверяем по первой
  const P = (i: number) => new THREE.Vector3(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]), m = from + Math.floor(rows.length / 2 - 0.5) * n, nrm = P(m + n).sub(P(m)).cross(P(m + 1).sub(P(m)));
  if (nrm.dot(P(m).sub(d.at(d.local(P(m))[0], 0, 0, C))) < 0) for (let i = tri * 3; i < b.idx.length; i += 3) { const q = b.idx[i + 1]; b.idx[i + 1] = b.idx[i + 2]; b.idx[i + 2] = q; }
  b.smooth(from, tri);
}
/** Нашивка, облегающая рукав: дуга вокруг угла u. Картинка читается на обеих руках. */
export function patch(b: ArmBuilder, c: Box, u: number, z: number, arc: number, len: number, radius: number | ((z: number) => number), flat = 0.9, look: Look = {}, folds?: Folds, along = true) {
  const uv = cellUv(c), n = 6, m = 3, from = b.count, tri = b.triangles;
  for (let j = 0; j <= m + 2; j++) for (let i = 0; i <= n + 2; i++) {
    const ei = i === 0 || i === n + 2, ej = j === 0 || j === m + 2, x = Math.max(0, Math.min(1, (i - 1) / n)), y = Math.max(0, Math.min(1, (j - 1) / m)), a = (u + (x - 0.5) * arc) * Math.PI * 2, zz = z + (y - 0.5) * len;
    const R = (typeof radius === 'number' ? radius : radius(zz)) + (folds ? Math.max(folds.at(u + (x - 0.5) * arc, zz), -0.0005) : 0) + (ei || ej ? -0.0015 : 0.0021);
    V.set(Math.sin(a) * R * flat, -Math.cos(a) * R, zz); T.set(0, 0, 1);
    // Вдоль руки: «верх» картинки к тылу; на левой руке буквы разворачиваются, чтобы не отражаться
    let p = along ? y : x, q = along ? x : y; if (b.side < 0) p = 1 - p;
    b.vertex(V, T, 1, uv[0] + (uv[2] - uv[0]) * p, uv[1] + (uv[3] - uv[1]) * q, CLOTH, foreBind(V), 1, 1, look.rough ?? 1); b.mat[b.mat.length - 1] = look.glow ?? 0;
  }
  const w = n + 3; for (let j = 0; j < m + 2; j++) for (let i = 0; i < n + 2; i++) { const a = from + j * w + i, d = a + w; b.idx.push(a, a + 1, d, a + 1, d + 1, d); }
  b.smooth(from, tri);
}
/** Кольцо на пальце: i — палец, t — место вдоль. */
export function fingerRing(b: ArmBuilder, d: Digit, t: number, color: string, w = 0.0045, o: Look = GILT): THREE.Matrix4 {
  const base = new THREE.Matrix4().makeBasis(d.W, d.D, d.A.clone().negate()).setPosition(d.at(t, 0, 0)), [a, up, dn] = d.size(t), r = (a + (up + dn) / 2) / 2;
  if (base.determinant() < 0) base.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
  b.add(latheZ([[r * 0.96, w / 2], [r * 1.11, w * 0.42], [r * 1.16, 0], [r * 1.11, -w * 0.42], [r * 0.96, -w / 2]], 12), color, 0, (up - dn) / 2, 0, () => [boneOf(d.index, 0), 1], { ...o, sx: a / r, sy: (up + dn) / 2 / r }, base);
  return base;
}
/** Плоский ободок вокруг запястья: ремешок, резинка, браслет. */
export const wristband = (b: ArmBuilder, color: string, z: number, rx: number, ry: number, w: number, thick: number, o: Look, seg = 16) =>
  b.add(latheZ([[1 - 0.02, w / 2], [1 + thick / ry, w * 0.4], [1 + thick / ry, -w * 0.4], [1 - 0.02, -w / 2]], seg), color, 0, 0, z, foreBind, { ...o, sx: rx, sy: ry });

/** Часы: корпус на тыльной стороне запястья (+X). */
export function watch(b: ArmBuilder, z: number, rx: number, ry: number, o: { band: string; case: string; face: Box; look: Look; round?: boolean; glow: number; links?: boolean }) {
  const F: Bind = onFore, x = rx + 0.0052, Q = Math.PI / 2;
  if (o.links) for (let i = 0; i < 13; i++) { const a = (i + 0.5) / 13 * Math.PI * 2, wide = 0.0205; if (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) < 0.45) continue; b.add(bevelBox(0.0042, 0.0121 * (ry / 0.026), wide, 0.0014), i & 1 ? o.band : o.case, Math.sin(a) * (rx + 0.0016), -Math.cos(a) * (ry + 0.0016), z, F, { ...o.look, rz: Math.atan2(-Math.cos(a) * rx, Math.sin(a) * ry) }); }
  else { wristband(b, o.band, z, rx, ry, 0.021, 0.003, { rough: 0.75 }); for (const s of [-1, 1]) b.add(bevelBox(0.005, 0.004, 0.023, 0.0012), o.band, Math.sin(Math.PI / 2 + s * 1.9) * (rx + 0.003), Math.cos(Math.PI / 2 + s * 1.9) * (ry + 0.003), z, F, { rough: 0.7, rz: s * 0.3 }); }
  if (o.round) { b.add(drum(0.0185, 0.0172, 0.0085, 0.0018, 20), o.case, x, 0, z, F, { ...o.look, ry: Q }); b.add(ring(0.0186, 0.0142, 0.004, 20), o.case, x + 0.0045, 0, z, F, { ...o.look, ry: Q }); b.add(new THREE.CircleGeometry(0.0148, 18), '#ffffff', x + 0.0046, 0, z, F, { cell: cellUv(o.face), ry: Q, rough: 0.12, glow: o.glow }); b.add(drum(0.0028, 0.0024, 0.005, 0.0006, 8), o.case, x, 0.0195, z, F, { ...o.look, rx: Q }); }
  else { b.add(bevelBox(0.0098, 0.031, 0.029, 0.004), o.case, x, 0, z, F, o.look); b.add(new THREE.PlaneGeometry(0.0245, 0.0265), '#ffffff', x + 0.0051, 0, z, F, { cell: cellUv(o.face), ry: Q, rough: 0.12, glow: o.glow }); for (const s of [-1, 1]) b.add(drum(0.0018, 0.0018, 0.003, 0.0004, 6), '#9aa6b8', x, s * 0.0165, z + 0.007, F, { rx: Q, rough: 0.3, metal: 0.8 }); }
}
