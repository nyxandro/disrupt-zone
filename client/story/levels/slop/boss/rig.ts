/**
 * Кости Шестипалого. Позу пальцев и ладони считают формулы из shared/…/slop/hand.ts — те же, по которым сервер ловит пули;
 * сверх них здесь лицо, глаза на ножках и рукав, который тянется из колодца за запястьем.
 */
import * as THREE from 'three';
import { FINGERS, SIXTH } from '../../../../../shared/story/levels/slop/hand';

export const PALM = 0, SLEEVE = 19, SLEEVES = 8;
/** Кость сустава j пальца n. */
export const joint = (n: number, j: number) => 1 + n * 3 + j;
const EXTRA = ['eye', 'lidT', 'lidB', 'brow', 'mouth', 'stalkL', 'stalkR', 'ballL', 'ballR', 'capL', 'capR', 'wires'] as const;
export type Extra = (typeof EXTRA)[number];
export const extra = (n: Extra) => SLEEVE + SLEEVES + EXTRA.indexOf(n);
export const BONES = SLEEVE + SLEEVES + EXTRA.length;

/** Поза, в которой слеплено тело: пальцы чуть согнуты, чтобы кожу тянуло поровну в обе стороны. */
export const REST: readonly [number, number, number] = [0.3, 0.42, 0.3];
/** Рукав в покое: столбик под запястьем; шаг между костями. */
export const SLEEVE_TOP = -1.15, SLEEVE_STEP = 1.3;
/** Где на ладони лицо и на тыльной стороне глаза. */
export const FACE: Record<Extra, readonly [number, number, number]> = {
  eye: [0, 3.35, -0.5], lidT: [0, 3.35, -0.5], lidB: [0, 3.35, -0.5], brow: [0, 4.5, -1.02], mouth: [0, 1.28, -0.98],
  stalkL: [-0.72, 4.35, 0.62], stalkR: [0.92, 4.45, 0.62], ballL: [0, 0, 1.5], ballR: [0, 0, 1.5], capL: [0, 0, 1.5], capR: [0, 0, 1.5], wires: [0, -1.3, 0],
};

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();

/** Основание пальца: место и разворот, без сгибов. */
const rootsOf = (wide: number) => FINGERS.map((f, n) => new THREE.Matrix4().compose(new THREE.Vector3(...f.base), new THREE.Quaternion().setFromAxisAngle(Z, f.splay * (n > 0 && n < SIXTH ? wide : 1)).multiply(new THREE.Quaternion().setFromAxisAngle(Y, f.turn)), one));
/** Лепим с растопыренными пальцами: иначе соседние слипнутся перепонкой. */
const ROOTS = rootsOf(1), WIDE = rootsOf(2.3);

/**
 * Три сустава пальца n в системе ладони, если parent — единичная матрица. out — где лежат матрицы костей.
 * hide 0..1 — насколько втянут лишний палец; pull — во сколько раз его вытянули, сверх единицы.
 */
export function pushFinger(parent: THREE.Matrix4, n: number, b: readonly number[], out: readonly THREE.Matrix4[], hide = 0, pull = 0, roots = ROOTS): void {
  const f = FINGERS[n], len = n === SIXTH ? (1 - 0.65 * hide) * (1 + pull) : 1, fat = n === SIXTH ? 1 - 0.5 * hide - pull * 0.22 : 1;
  m.copy(roots[n]);
  if (hide > 0) { m.elements[12] += 1.5 * hide * 0.8; m.elements[13] += 1.5 * hide * 0.3; }
  const a = out[joint(n, 0)].multiplyMatrices(parent, m);
  a.multiply(m.compose(v.set(0, 0, 0), q.setFromAxisAngle(X, -b[0]), one));
  for (let j = 1; j < 3; j++) out[joint(n, j)].copy(out[joint(n, j - 1)]).multiply(m.compose(v.set(0, f.len[j - 1] * len, 0), q.setFromAxisAngle(X, -b[j]), one));
  if (hide > 0 || pull !== 0) for (let j = 0; j < 3; j++) out[joint(n, j)].scale(v.set(fat, len, fat));
}

/** Исходные места всех костей. */
export function restPose(): THREE.Matrix4[] {
  const out = Array.from({ length: BONES }, () => new THREE.Matrix4()), id = new THREE.Matrix4();
  for (let n = 0; n < FINGERS.length; n++) pushFinger(id, n, REST, out, 0, 0, WIDE);
  for (let i = 0; i < SLEEVES; i++) out[SLEEVE + i].makeTranslation(0, SLEEVE_TOP - (SLEEVES - 1 - i) * SLEEVE_STEP, 0);
  for (const k of EXTRA) { const p = FACE[k], base = k === 'ballL' || k === 'capL' ? FACE.stalkL : k === 'ballR' || k === 'capR' ? FACE.stalkR : null; out[extra(k)].makeTranslation(p[0] + (base?.[0] ?? 0), p[1] + (base?.[1] ?? 0), p[2] + (base?.[2] ?? 0)); }
  return out;
}

const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), out3 = new THREE.Vector3();
const bezier = (t: number, o: THREE.Vector3) => { const k = 1 - t; return o.set(0, 0, 0).addScaledVector(p0, k * k * k).addScaledVector(p1, 3 * k * k * t).addScaledVector(p2, 3 * k * t * t).addScaledVector(p3, t * t * t); };
/** Рукав: кривая из глубины колодца к запястью. well — колодец в системе моба, drop — насколько рукав уже сполз вниз. */
export function pushSleeve(palm: THREE.Matrix4, well: THREE.Vector3, drop: number, sway: number, out: readonly THREE.Matrix4[]): void {
  const e = palm.elements;
  p3.set(0, SLEEVE_TOP, 0).applyMatrix4(palm); up.set(e[4], e[5], e[6]).normalize(); side.set(e[0], e[1], e[2]).normalize();
  p0.set(well.x, -8.6, well.z);
  if (drop > 0) p3.lerp(v.set(well.x, -3 - drop * 9, well.z), Math.min(1, drop * 1.6)), up.lerp(Y, Math.min(1, drop * 2)).normalize(), p0.y -= drop * 8;
  const d = p0.distanceTo(p3);
  p1.copy(p0).addScaledVector(Y, d * 0.42); p1.x += Math.sin(sway) * d * 0.05; p1.z += Math.cos(sway * 0.8) * d * 0.04;
  p2.copy(p3).addScaledVector(up, -d * 0.34);
  for (let i = 0; i < SLEEVES; i++) {
    const t = i / (SLEEVES - 1);
    bezier(t, a); bezier(Math.min(1, t + 0.02), b).sub(bezier(Math.max(0, t - 0.02), out3)).normalize();
    // Ось X рукава держим ближе к оси ладони, чтобы ткань не перекручивало.
    out3.crossVectors(side, b); if (out3.lengthSq() < 1e-3) out3.set(0, 0, 1); out3.normalize(); v.crossVectors(b, out3).normalize();
    const len = d / (SLEEVE_STEP * (SLEEVES - 1)) * 1.04;
    out[SLEEVE + i].makeBasis(v, b.multiplyScalar(len), out3).setPosition(a);
  }
}

/** Ладонь: крен, наклон, поворот вокруг своей оси и подъём запястья. */
export function setPalm(o: THREE.Matrix4, tilt: number, lift: number, turn: number, roll: number, squash: number): void {
  q.setFromAxisAngle(Z, roll).multiply(q2.setFromAxisAngle(X, -tilt)).multiply(q2.setFromAxisAngle(Y, turn));
  o.compose(v.set(0, lift, 0), q, a.set(1 + squash * 0.35, 1 + squash * 0.35, 1 - squash));
}
