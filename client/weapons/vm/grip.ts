/**
 * Хват: пальцы смыкаются вокруг настоящей формы предмета, пока не коснутся её. Считается один раз на пару
 * «герой × предмет», поэтому тонкие пальцы Снежаны и плавники кита облегают одну и ту же рукоять по-своему,
 * а перерисованная модель оружия не требует новых чисел.
 */
import * as THREE from 'three';
import type { HandRig } from './hands';
import type { Fit, Grab } from './anim';
import { setDeg } from './anim';
import { POSES, THUMB, type Pose } from './poses';

const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4();

/** Сторона кубика сетки, м. */
const CELL = 0.01;
/** Насколько косточки живой модели уводят вершину от места покоя, м. */
const SWAY = 0.05;

/** Треугольники предмета рядом с кистью, в её системе координат. */
export class Solid {
  readonly t: Float32Array; readonly n: number;
  /** ball — где вообще бывают пальцы: середина ладони и вылет. */
  private constructor(t: Float32Array, private ball: readonly [number, number, number, number]) { this.t = t; this.n = t.length / 9; }
  /** Только то, что палец встретит на своём пути: полоса шириной half вокруг плоскости сгиба. */
  strip(o: THREE.Vector3, axis: THREE.Vector3, half: number): Solid {
    const t = this.t, out: number[] = [], k = o.dot(axis);
    for (let i = 0; i < t.length; i += 9) {
      const a = t[i] * axis.x + t[i + 1] * axis.y + t[i + 2] * axis.z - k, b = t[i + 3] * axis.x + t[i + 4] * axis.y + t[i + 5] * axis.z - k, c = t[i + 6] * axis.x + t[i + 7] * axis.y + t[i + 8] * axis.z - k;
      if (Math.min(a, b, c) < half && Math.max(a, b, c) > -half) for (let j = 0; j < 9; j++) out.push(t[i + j]);
    }
    return new Solid(Float32Array.from(out), this.ball);
  }
  static of(root: THREE.Object3D, hand: THREE.Matrix4, center: THREE.Vector3, reach = 0.115): Solid {
    root.updateMatrixWorld(true); I.copy(root.matrixWorld).invert().premultiply(M.copy(hand).invert());
    const out: number[] = [], m = new THREE.Matrix4();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || o.userData.soft) return;
      const g = mesh.geometry, p = g.getAttribute('position'), idx = g.index, n = idx ? idx.count : p.count; m.multiplyMatrices(I, mesh.matrixWorld);
      const e = m.elements, pos = new Float32Array(p.count * 3), skin = (o as THREE.SkinnedMesh).isSkinnedMesh ? (o as THREE.SkinnedMesh) : null;
      const put = (i: number, x: number, y: number, z: number) => { pos[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
      for (let i = 0, k = 0; i < p.count; i++, k += 3) {
        put(k, p.getX(i), p.getY(i), p.getZ(i));
        // Живая модель: место вершины — с учётом косточек; далёкие не двигаем, это долго, а до пальцев им не достать
        if (skin && Math.abs(pos[k] - center.x) < reach + SWAY && Math.abs(pos[k + 1] - center.y) < reach + SWAY && Math.abs(pos[k + 2] - center.z) < reach + SWAY) { skin.getVertexPosition(i, V); put(k, V.x, V.y, V.z); }
      }
      for (let i = 0; i < n; i += 3) {
        const a = (idx ? idx.getX(i) : i) * 3, b = (idx ? idx.getX(i + 1) : i + 1) * 3, c = (idx ? idx.getX(i + 2) : i + 2) * 3; let far = false;
        for (let k = 0; k < 3; k++) { const q = k === 0 ? center.x : k === 1 ? center.y : center.z; if (Math.min(pos[a + k], pos[b + k], pos[c + k]) > q + reach || Math.max(pos[a + k], pos[b + k], pos[c + k]) < q - reach) { far = true; break; } }
        if (!far) out.push(pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2], pos[c], pos[c + 1], pos[c + 2]);
      }
    });
    return new Solid(Float32Array.from(out), [center.x, center.y, center.z, reach + 0.02]);
  }
  private grid: { lo: number[]; n: number[]; head: Int32Array; list: Int32Array; seen: Int32Array; turn: number } | null = null;
  /** Кубики по сантиметру со списками треугольников: точка сверяется только с соседями, а не со всем стволом. */
  private cells() {
    if (this.grid) return this.grid; const t = this.t, b = this.ball, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < t.length; i++) { const a = i % 3; if (t[i] < lo[a]) lo[a] = t[i]; if (t[i] > hi[a]) hi[a] = t[i]; }
    // Длинный ствол целиком не нужен: что торчит за вылет пальцев, приписано крайним кубикам
    for (let a = 0; a < 3; a++) { lo[a] = Math.max(lo[a], b[a] - b[3]); hi[a] = Math.max(lo[a], Math.min(hi[a], b[a] + b[3])); }
    const n = lo.map((v, a) => Math.floor((hi[a] - v) / CELL) + 1), head = new Int32Array(n[0] * n[1] * n[2] + 1), span = [0, 0, 0, 0, 0, 0]; let list = new Int32Array(0);
    const box = (i: number) => { for (let a = 0; a < 3; a++) { const p = t[i + a], q = t[i + a + 3], r = t[i + a + 6]; span[a] = Math.max(0, Math.min(n[a] - 1, ((Math.min(p, q, r) - lo[a]) / CELL) | 0)); span[a + 3] = Math.max(0, Math.min(n[a] - 1, ((Math.max(p, q, r) - lo[a]) / CELL) | 0)); } };
    for (const fill of [false, true]) {
      for (let i = 0, j = 0; i < t.length; i += 9, j++) { box(i); for (let z = span[2]; z <= span[5]; z++) for (let y = span[1]; y <= span[4]; y++) for (let x = span[0]; x <= span[3]; x++) { const c = (z * n[1] + y) * n[0] + x; if (fill) list[--head[c]] = j; else head[c]++; } }
      if (!fill) { let sum = 0; for (let c = 0; c < head.length; c++) head[c] = sum += head[c]; list = new Int32Array(sum); }
    }
    return this.grid = { lo, n, head, list, seen: new Int32Array(this.n), turn: 0 };
  }
  /** Квадрат расстояния до треугольника, который начинается с места i. */
  private square(i: number, px: number, py: number, pz: number): number {
    const t = this.t, ax = t[i], ay = t[i + 1], az = t[i + 2], abx = t[i + 3] - ax, aby = t[i + 4] - ay, abz = t[i + 5] - az, acx = t[i + 6] - ax, acy = t[i + 7] - ay, acz = t[i + 8] - az;
    const apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    const bb = abx * abx + aby * aby + abz * abz, cc = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz, det = bb * cc - bc * bc;
    const v = det > 1e-18 ? (cc * d1 - bc * d2) / det : -1, w = det > 1e-18 ? (bb * d2 - bc * d1) / det : -1;
    if (v >= 0 && w >= 0 && v + w <= 1) return (apx - abx * v - acx * w) ** 2 + (apy - aby * v - acy * w) ** 2 + (apz - abz * v - acz * w) ** 2;
    // Ближайшая точка на одном из рёбер
    const k1 = Math.max(0, Math.min(1, d1 / (bb || 1))), k2 = Math.max(0, Math.min(1, d2 / (cc || 1))), ex = acx - abx, ey = acy - aby, ez = acz - abz, bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, k3 = Math.max(0, Math.min(1, (bpx * ex + bpy * ey + bpz * ez) / (ex * ex + ey * ey + ez * ez || 1)));
    return Math.min((apx - abx * k1) ** 2 + (apy - aby * k1) ** 2 + (apz - abz * k1) ** 2, (apx - acx * k2) ** 2 + (apy - acy * k2) ** 2 + (apz - acz * k2) ** 2, (bpx - ex * k3) ** 2 + (bpy - ey * k3) ** 2 + (bpz - ez * k3) ** 2);
  }
  /** Расстояние от точки до поверхности; дальше cap не ищем. */
  dist(p: THREE.Vector3, cap: number): number {
    if (!this.n) return cap;
    const g = this.cells(), { lo, n, head, list, seen } = g, turn = ++g.turn, qx = (p.x - lo[0]) / CELL, qy = (p.y - lo[1]) / CELL, qz = (p.z - lo[2]) / CELL, cx = Math.floor(qx), cy = Math.floor(qy), cz = Math.floor(qz);
    const wall = Math.min(qx - cx, cx + 1 - qx, qy - cy, cy + 1 - qy, qz - cz, cz + 1 - qz); let best = cap * cap, edge = cap;
    // Слоями наружу, пока следующий слой ещё может оказаться ближе найденного
    for (let r = 0; r === 0 || (wall + r - 1) * CELL < edge; r++) for (let z = Math.max(0, cz - r); z <= Math.min(n[2] - 1, cz + r); z++) for (let y = Math.max(0, cy - r); y <= Math.min(n[1] - 1, cy + r); y++) {
      const skin = z === cz - r || z === cz + r || y === cy - r || y === cy + r ? 1 : Math.max(1, r * 2);
      for (let x = cx - r; x <= cx + r; x += skin) {
        if (x < 0 || x >= n[0]) continue;
        const c = (z * n[1] + y) * n[0] + x;
        for (let k = head[c]; k < head[c + 1]; k++) { const j = list[k]; if (seen[j] === turn) continue; seen[j] = turn; const q = this.square(j * 9, p.x, p.y, p.z); if (q < best) { best = q; edge = Math.sqrt(q); } }
      }
    }
    return edge;
  }
  /** Насколько далеко вдоль оси X до предмета от плоскости ладони; Infinity — мимо. */
  ray(y: number, z: number, from: number, dir: number): number {
    const t = this.t; let best = Infinity;
    for (let i = 0; i < t.length; i += 9) {
      const y0 = t[i + 1] - y, z0 = t[i + 2] - z, y1 = t[i + 4] - y, z1 = t[i + 5] - z, y2 = t[i + 7] - y, z2 = t[i + 8] - z, a = y1 * z2 - y2 * z1, b = y2 * z0 - y0 * z2, c = y0 * z1 - y1 * z0;
      if ((a < 0 || b < 0 || c < 0) && (a > 0 || b > 0 || c > 0)) continue; const d = a + b + c; if (Math.abs(d) < 1e-14) continue;
      const h = ((a * t[i] + b * t[i + 3] + c * t[i + 6]) / d - from) * dir; if (h > 0 && h < best) best = h;
    }
    return best;
  }
}

const gapToBone = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z))); return Math.hypot(p.x - a.x - x * k, p.y - a.y - y * k, p.z - a.z - z * k); };
/** Прямая кинематика пальца: начала и повороты трёх фаланг. */
class Chain {
  readonly o = [0, 1, 2, 3].map(() => new THREE.Vector3()); readonly q = [0, 1, 2].map(() => new THREE.Quaternion()); private j = new THREE.Quaternion();
  constructor(readonly rig: HandRig, readonly i: number) {}
  solve(P: Pose, stiff: number) {
    const d = this.rig.digits[this.i]; this.o[0].copy(this.rig.origin[this.i]);
    for (let k = 0; k < 3; k++) { this.rig.joint(this.i, k, P, stiff, this.j); if (k) this.q[k].multiplyQuaternions(this.q[k - 1], this.j); else this.q[0].copy(this.j); this.o[k + 1].set(0, 0, -d.plan.len[k]).applyQuaternion(this.q[k]).add(this.o[k]); }
  }
  /** Точка на фаланге: along — доля длины, up — сдвиг к тылу. */
  at(k: number, along: number, up: number, out: THREE.Vector3) { return out.set(0, up, -this.rig.digits[this.i].plan.len[k] * along).applyQuaternion(this.q[k]).add(this.o[k]); }
}

export interface GripSpec {
  /** Поза до касания; какие пальцы не трогать: они уже на своих местах. */
  from: Pose; keep?: readonly number[];
  /** Куда ложится подушечка указательного (спуск), в системе предмета. */
  trigger?: THREE.Vector3;
  /** Прижать ладонь к предмету: насколько можно сдвинуть, м. */
  seat?: number;
  /** Куда ложится подушечка большого: [поперёк, вдоль] от центра хвата на дальней стороне предмета. */
  thumb?: readonly [number, number];
  /** Насколько подушечки продавливаются. */
  soft?: number;
  /** Как далеко вокруг ладони искать предмет, м. */
  reach?: number;
}
export interface Grip { pose: Pose; /** Сдвиг кисти к предмету вдоль её оси X. */ shift: number }

/** place — где кисть относительно предмета (центр хвата и поворот уже учтены). */
export function fitGrip(rig: HandRig, stiff: number, root: THREE.Object3D, place: THREE.Matrix4, center: THREE.Vector3, spec: GripSpec): Grip {
  const s = rig.side, all = Solid.of(root, place, center, spec.reach), P = spec.from.slice(), soft = spec.soft ?? 0.0016;
  let shift = 0;
  if (spec.seat && all.n) {
    const T = rig.plan.thick, front = rig.digits[0].o.z; let gap = Infinity;
    for (const y of [-0.026, -0.013, 0, 0.012]) for (const z of [0.86, 0.72, 0.56]) { const skin = 0.0155 * T - (z < 0.6 ? 0.002 : 0); gap = Math.min(gap, all.ray(y, front * z, 0.02 * s, -s) - 0.02 - skin); }
    if (gap < Infinity) shift = Math.max(-spec.seat, Math.min(spec.seat, gap + 0.0012));
    for (let i = 0; i < all.t.length; i += 3) all.t[i] += shift * s;
  }
  const toHand = (p: THREE.Vector3) => p.applyMatrix4(M.copy(place).invert()).add(A.set(shift * s, 0, 0));
  const chains: Chain[] = [];
  rig.digits.forEach((d, i) => {
    if (spec.keep?.includes(i) || !all.n) return;
    const c = new Chain(rig, i), th = !!d.plan.thumb, base = th ? THUMB + 2 : d.plan.pose * 4, lenOf = d.plan.len;
    c.solve(P, stiff); chains.push(c);
    if (!th && i === 0 && spec.trigger) { reachFor(c, P, stiff, toHand(spec.trigger.clone()), null, all, soft, []); return; }
    if (th && spec.thumb) { // дальняя сторона предмета: луч оттуда, откуда ложится палец
      const y = center.y + spec.thumb[0], z = center.z + spec.thumb[1], from = center.x - 0.09 * s, h = all.ray(y, z, from, s);
      if (h < 0.09) { reachFor(c, P, stiff, new THREE.Vector3(from + h * s, y, z), new THREE.Vector3(-s, 0, 0), all, soft, chains.slice(0, -1)); return; }
    }
    const solid = th ? all : all.strip(c.o[0], V.set(1, 0, 0).applyQuaternion(c.q[0]), d.plan.r * 0.5);
    if (!solid.n) return;
    /** Самый тесный зазор фаланг начиная с from: меньше нуля — вошли в предмет. */
    const clear = (from: number, root = false) => { c.solve(P, stiff); let m = 1; const near = (k: number, u: number, r: number) => { m = Math.min(m, solid.dist(c.at(k, u, 0, V), Math.min(0.05, m + r)) - r); }; if (root) for (const u of [0.02, 0.18]) near(0, u, d.plan.r * 0.72); for (let k = from; k < 3; k++) for (const u of k === 2 ? [0.3, 0.72] : [0.35, 0.7, 1]) { const [w, , pad] = d.size(d.J[k] + lenOf[k] * u); near(k, u, Math.min(w, pad) * 0.96 - soft); } return m; };
    // Начинаем там, где палец ещё свободен: раскрытым, а если впереди что-то мешает — уже поджатым
    let free = -1; const start = [P[base], P[base + 1], P[base + 2]];
    for (const [a, b] of [[0, 0], [0.25, 0.6], [0.05, 1], [0.5, 0.9], [-0.35, 0.2], [-0.2, 1.3], [-0.6, 0]]) { const v = P.slice(base, base + 3); P[base] = start[0] + a; P[base + 1] = start[1] + b; P[base + 2] = start[2] + b * 0.5; const g = Math.min(0.002, clear(th ? 1 : 0, !th)); if (g > free) free = g; else P.set(v, base); if (free >= 0.002) break; }
    const max = th ? [0.75, 1.0, 1.2] : [1.5, 1.75, 1.2];
    for (let k = 0; k < 3; k++) {
      let arm = 0; for (let j = k; j < 3; j++) arm += lenOf[j];
      for (let step = 0; step < 14; step++) { // безопасный шаг: зазор, делённый на плечо
        const gap = clear(k); if (gap < 0.0004) break; const da = Math.max(0.012, Math.min(0.35, gap / arm)); P[base + k] = Math.min(max[k], P[base + k] + da);
        if (!th && k === 0) P[base + 1] = Math.min(max[1], P[base + 1] + da * 0.25);
        if (P[base + k] >= max[k]) break;
      }
    }
  });
  return { pose: P, shift };
}

/**
 * Хват предмета рукой: где кисть в предмете, где предмет в кисти и как согнуты пальцы. Место кисти — центр хвата at.
 * anchor — если предмет целиком больше детали, за которую держатся: где эта деталь в нём.
 */
export function grabFit(rig: HandRig, stiff: number, o: THREE.Object3D | null, g: Grab, at: THREE.Vector3, anchor?: THREE.Matrix4): Fit {
  const s = rig.side, q = setDeg(new THREE.Quaternion(), ...g.r), p = new THREE.Vector3(...(g.p ?? [0, 0, 0])), palm = new THREE.Vector3(at.x * s, at.y, at.z), from = POSES[g.f];
  if (g.pinch) { // сводим подушечки на предмете
    const tip = (i: number) => { const c = new Chain(rig, i), d = rig.digits[i]; c.solve(from, stiff); return c.at(2, 0.6, -d.size(d.J[2] + d.plan.len[2] * 0.6)[2], new THREE.Vector3()); };
    const mid = tip(0).add(tip(1)).multiplyScalar(0.5).add(tip(rig.digits.length - 1)).multiplyScalar(0.5).sub(palm); p.sub(mid.applyQuaternion(q));
  }
  if (g.tip) { const c = new Chain(rig, 0); c.solve(from, stiff); p.sub(c.at(2, 1, 0, new THREE.Vector3()).sub(palm).applyQuaternion(q)); }
  const place = new THREE.Matrix4().compose(p.clone().sub(palm.clone().applyQuaternion(q)), q, new THREE.Vector3(1, 1, 1)); if (anchor) place.premultiply(anchor);
  const f = g.tip || !o ? { pose: from, shift: 0 } : fitGrip(rig, stiff, o, place, palm, { from, seat: g.pinch ? 0 : 0.03, thumb: g.thumb, reach: 0.14 });
  p.add(new THREE.Vector3(-f.shift * s, 0, 0).applyQuaternion(q));
  const oq = q.clone().invert(); return { pose: f.pose, p, q, op: p.clone().negate().applyQuaternion(oq), oq };
}

/**
 * Палец тянется подушечкой в заданную точку, а телом обходит предмет: указательный — к спуску, большой — на дальнюю щёку.
 * face — куда смотрит поверхность в этой точке: ноготь должен смотреть туда же.
 */
function reachFor(c: Chain, P: Pose, stiff: number, goal: THREE.Vector3, face: THREE.Vector3 | null, solid: Solid, soft: number, others: readonly Chain[]) {
  const d = c.rig.digits[c.i], th = !!d.plan.thumb, o = th ? THUMB : 0, n = th ? 5 : 4, lo = th ? [-0.2, -0.9, -0.3, 0, 0] : [0, 0, 0, -4], hi = th ? [1.7, 1.2, 0.7, 0.9, 1.1] : [1.5, 1.6, 1.0, 4], span = th ? [1, 1, 0.8, 0.8, 0.8] : [1, 1, 1, 5];
  const rest = th ? [0.9, 0.2, 0.1, 0.3, 0.35] : [0.5, 0.8, 0.4, P[3]];
  const near = solid.strip(c.o[0], V.subVectors(goal, c.o[0]).cross(A.set(0, th ? 1 : 0, th ? 0 : 1)).normalize(), d.plan.r * (th ? 4.5 : 1.1));
  const cost = (v: number[]) => {
    for (let k = 0; k < n; k++) P[o + k] = v[k]; c.solve(P, stiff);
    const u = 0.6, pad = d.size(d.J[2] + d.plan.len[2] * u)[2] - soft * 0.6; let e = c.at(2, u, -pad, A).distanceTo(goal) * 60;
    if (face) e += (1 - B.set(0, 1, 0).applyQuaternion(c.q[2]).dot(face)) * 0.12;
    if (e > 2.2) return e + 5;
    for (const [k, q] of [[0, th ? 0.72 : 0.55], [0, 1], [1, 0.5], [1, 1], [2, 0.3], [2, 0.75]] as const) { if (!th && k === 2 && q > 0.5) continue; const [w, , dn] = d.size(d.J[k] + d.plan.len[k] * q), r = Math.min(w, dn) - soft, g = near.dist(c.at(k, q, 0, B), r) - r; if (g < 0) e -= g * (th ? 90 : 48);
      if (k) for (const f of others) for (let j = 1; j < 3; j++) { const fr = f.rig.digits[f.i].plan.r * 0.88, t = gapToBone(B, f.o[j], f.o[j + 1]) - fr - r; if (t < 0) e -= t * 60; } }
    for (let k = 0; k < n; k++) e += 0.03 * ((v[k] - rest[k]) / span[k]) ** 2;
    return th ? e : e + 0.04 * (v[2] - v[1] * 0.45) ** 2;
  };
  let score = Infinity; const v = rest.slice();
  const seeds = th ? [0.6, 1, 1.4].flatMap((a) => [-0.4, 0.1, 0.6].flatMap((b) => [0.2, 0.6].map((k) => [a, b, 0.1, k, k]))) : [0.1, 0.4, 0.7, 1].flatMap((a) => [0.3, 0.7, 1.1, 1.4].map((b) => [a, b, b * 0.45, 0]));
  for (const q of seeds) { const e = cost(q); if (e < score) { score = e; v.splice(0, n, ...q); } }
  let step = 0.2; while (step > 0.012) { let moved = false; for (let k = 0; k < n; k++) for (const s of [1, -1]) { const old = v[k]; v[k] = Math.max(lo[k], Math.min(hi[k], old + s * step * span[k])); const e = cost(v); if (e < score - 1e-5) { score = e; moved = true; } else v[k] = old; } if (!moved) step *= 0.55; }
  cost(v);
}
