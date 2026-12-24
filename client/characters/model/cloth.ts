/** Кройка: сетки рукавов и боков, канты с толщиной, накладки и лямки, которые ложатся на готовую поверхность. */
import * as THREE from 'three';
import type { Region } from './atlas';
import type { Kind } from './fabric';
import { PERIOD } from './fabric';
import type { Field } from './field';
import { Profile, cast, settle, slope } from './field';
import type { P3 } from './shapes';
import { grid } from './shapes';

export const TAU = Math.PI * 2;
/** Квадрат скругления: радиус среза в направлении a. */
const rim = (pr: Profile, a: number): readonly [number, number] => { const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** pr.p + Math.abs(s) ** pr.p) ** (-1 / pr.p); return [c * k * pr.rx, -s * k * (s >= 0 ? pr.zf : pr.zb)]; };
export const around = (pr: Profile, y: number): number => { pr.at(y); const m = (pr.zf + pr.zb) / 2; return Math.PI * (pr.rx + m) * (1 + (pr.p - 2) * 0.06); };
/** Высоты рядов: редкие опоры с дробностью между ними — гуще там, где гнётся. */
export const rows = (...marks: readonly (readonly [number, number])[]): number[] => marks.flatMap(([y, n], i) => (i === marks.length - 1 ? [y] : Array.from({ length: n }, (_, k) => y + ((marks[i + 1][0] - y) * k) / n)));

export interface PanelOptions {
  /** Начало и конец по углу (0 — правый бок, четверть круга — перед). */
  from?: number; to?: number; seg: number;
  kind?: Kind;
  /** Ноль развёртки: угол и высота. У рукава это сгиб локтя. */
  zeroA?: number; zeroY?: number;
  seam?: (u: number, y: number, w: number) => number;
  crumple?: (a: number, y: number) => number;
  fan?: number;
  /** Наружу — строго поперёк оси: у рук и ног, чтобы ряды не сползали вдоль. */
  radial?: boolean;
  mod?: (a: number, y: number) => number;
  print?: (x: number, y: number, z: number, u: number, v: number) => readonly [number, number];
}
/** Полотнище по срезам: сетка с метрами вдоль ткани, швами и складками в атрибутах. */
export function panel(pr: Profile, ys: readonly number[], o: PanelOptions): THREE.BufferGeometry {
  const a0 = o.from ?? 0, a1 = o.to ?? a0 + TAU, cols = o.seg + 1, up = ys[0] < ys[ys.length - 1] ? ys : [...ys].reverse(), n = cols * up.length;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), fab = new Float32Array(n * 4), fan = new Float32Array(n), prn = o.print ? new Float32Array(n * 2) : null;
  let W = (up.reduce((s, y) => s + around(pr, y), 0) / up.length) * Math.abs(a1 - a0) / TAU; const step = o.kind && PERIOD[o.kind]; if (step) W = Math.max(1, Math.round(W / step)) * step;
  up.forEach((y, j) => {
    for (let i = 0; i < cols; i++) {
      const u = i / o.seg, a = a0 + (a1 - a0) * u, at = j * cols + i; pr.at(y);
      const k = o.mod ? o.mod(a, y) : 1, [x, z] = rim(pr, a), px = pr.x + x * k, pz = pr.z + z * k;
      pos.set([px, y, pz], at * 3); uv.set([u, (y - up[0]) / (up[up.length - 1] - up[0])], at * 2);
      const zero = o.zeroA === undefined ? 0 : (o.zeroA - a0) / (a1 - a0);
      fab.set([(u - zero) * W, y - (o.zeroY ?? 0), o.seam ? o.seam(u, y, W) : 1, o.crumple ? o.crumple(a, y) : 0], at * 4); fan[at] = o.fan ?? 0;
      if (prn && o.print) prn.set(o.print(px, y, pz, u, uv[at * 2 + 1]), at * 2);
    }
  });
  const whole = Math.abs(Math.abs(a1 - a0) - TAU) < 1e-6, g = grid(pos, uv, cols, up.length, whole), nr = g.getAttribute('normal') as THREE.BufferAttribute;
  // Перёд и спинка идут наружу вдоль общего бокового шва, иначе на плече между ними откроется щель.
  if (!whole) for (let j = 0; j < up.length; j++) for (const i of [0, cols - 1]) { const lo = Math.max(0, j - 1) * cols + i, hi = Math.min(up.length - 1, j + 1) * cols + i, dx = pos[hi * 3] - pos[lo * 3], dy = pos[hi * 3 + 1] - pos[lo * 3 + 1], l = Math.hypot(dx, dy) * Math.sign(pos[lo * 3]); nr.setXYZ(j * cols + i, dy / l, -dx / l, 0); }
  if (o.radial) for (let i = 0; i < n; i++) { const x = nr.getX(i), z = nr.getZ(i), l = Math.hypot(x, z) || 1; nr.setXYZ(i, x / l, 0, z / l); }
  // Край полотнища сшит с соседним: при прореживании его вершины остаются на месте, иначе шов разойдётся.
  if (!whole) { const pin = new Uint8Array(n); for (let j = 0; j < up.length; j++) pin[j * cols] = pin[j * cols + cols - 1] = 1; g.setAttribute('pin', new THREE.BufferAttribute(pin, 1)); }
  g.setAttribute('fab', new THREE.BufferAttribute(fab, 4)); g.setAttribute('fan', new THREE.BufferAttribute(fan, 1));
  if (prn) g.setAttribute('print', new THREE.BufferAttribute(prn, 2));
  return g;
}
/** Рисунок окном на груди (или спине): за краями окна — ровный цвет ткани, поэтому кромка картинки не видна. */
export const windowPrint = (r: Region, cx: number, cy: number, w: number, h: number, back = false) => (x: number, y: number): readonly [number, number] => {
  const u = THREE.MathUtils.clamp((back ? x - cx : cx - x) / w + 0.5, 0, 1), v = THREE.MathUtils.clamp((y - cy) / h + 0.5, 0, 1);
  return [r.u0 + (r.u1 - r.u0) * u, r.v0 + (r.v1 - r.v0) * v];
};
export const wrapPrint = (r: Region) => (_x: number, _y: number, _z: number, u: number, v: number): readonly [number, number] => [r.u0 + (r.u1 - r.u0) * u, r.v0 + (r.v1 - r.v0) * v];

/** Кант вокруг среза: section — ломаная [наружу, вверх] сверху вниз, с подвёрнутым внутрь краем. Так у рукава появляется толщина. */
export function hem(pr: Profile, y: number, section: readonly (readonly [number, number])[], seg: number, o: { from?: number; to?: number; mod?: (a: number) => number; wave?: (a: number, y: number) => number } = {}): THREE.BufferGeometry {
  const list = [...section].reverse(), cols = seg + 1, pos = new Float32Array(list.length * cols * 3), uv = new Float32Array(list.length * cols * 2), a0 = o.from ?? 0, a1 = o.to ?? a0 + TAU;
  const len = [0]; for (let i = 1; i < list.length; i++) len.push(len[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
  list.forEach(([out, dy], j) => {
    for (let i = 0; i < cols; i++) {
      const a = a0 + ((a1 - a0) * i) / seg, at = j * cols + i; pr.at(y + dy);
      const [x, z] = rim(pr, a), l = Math.hypot(x, z), k = (o.wave ? o.wave(a, y + dy) : 1) + (out * (o.mod ? o.mod(a) : 1)) / l;
      pos.set([pr.x + x * k, y + dy, pr.z + z * k], at * 3); uv.set([i / seg, len[j] / len[len.length - 1]], at * 2);
    }
  });
  return grid(pos, uv, cols, list.length, Math.abs(Math.abs(a1 - a0) - TAU) < 1e-6);
}
/** Сечение мягкого подгиба: t — толщина валика, h — высота, внутрь уходит на 2 см. */
export const fold = (h: number, t = 0.005, deep = 0.02): [number, number][] => [[-0.003, h / 2 + 0.002], [t * 0.85, h / 2 - 0.002], [t, -h / 4], [t * 0.6, -h / 2 + 0.0005], [-t * 0.9, -h / 2], [-t * 1.9, -h / 2 + deep]];

const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3(), hit = new THREE.Vector3();

/** Лямка, шов, лампас, резинка: полоса вдоль пути, прижатая к поверхности. Края уходят в ткань — видна толщина. */
export function tape(field: Field, path: readonly P3[], width: number | ((t: number) => number), lift: number, o: { steps?: number; closed?: boolean; across?: number; shape?: (s: number) => number; ends?: boolean } = {}): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), o.closed ?? false), n0 = o.steps ?? path.length * 3, across = o.across ?? 4, cols = across + 3, cut = !o.closed && o.ends !== false;
  // Торцы — те же крайние ряды, но утопленные: край отрезан прямо, а не «ласточкиным хвостом».
  const steps = n0 + (cut ? 2 : 0), pos = new Float32Array((steps + 1) * cols * 3), uv = new Float32Array((steps + 1) * cols * 2);
  for (let j = 0; j <= steps; j++) {
    const k = cut ? Math.min(1, Math.max(0, (j - 1) / n0)) : j / steps; curve.getPointAt(o.closed ? k % 1 : k, a); curve.getTangentAt(o.closed ? k % 1 : k, t); slope(field, a.x, a.y, a.z, n);
    side.crossVectors(t, n).normalize(); const w = (typeof width === 'number' ? width : width(k)) / 2;
    for (let i = 0; i < cols; i++) {
      // Крайние столбцы — боковая грань: та же кромка, но утопленная.
      const s = i === 0 ? -1 : i === cols - 1 ? 1 : ((i - 1) / across) * 2 - 1, at = j * cols + i;
      pos.set([a.x + side.x * s * w, a.y + side.y * s * w, a.z + side.z * s * w], at * 3); uv.set([(s + 1) / 2, k], at * 2);
    }
  }
  const g = grid(pos, uv, cols, steps + 1, false), p = g.getAttribute('position'), edge = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) edge[i] = i % cols === 0 || i % cols === cols - 1 || (cut && (i < cols || i >= p.count - cols)) ? 1 : 0;
  return press(g, field, (i, u) => (edge[i] ? -0.003 : lift * (o.shape ? o.shape(u * 2 - 1) : 1)));
}

/**
 * Накладка: карман, нашивка, заплатка. at — точка перед тканью, dir — куда вдавливать, w×h — размер;
 * corner — «квадратность» контура (2 — овал, 5 — скруглённый прямоугольник), shape сдвигает точки контура.
 */
export function patchOn(field: Field, at: P3, dir: P3, w: number, h: number, lift: number, o: { nx?: number; ny?: number; corner?: number; roll?: number; shape?: (x: number, y: number) => readonly [number, number]; dome?: number } = {}): THREE.BufferGeometry {
  const nx = o.nx ?? 6, ny = o.ny ?? 5, cols = nx + 3, rs = ny + 3, pos = new Float32Array(cols * rs * 3), uv = new Float32Array(cols * rs * 2), q = o.corner ?? 6;
  const d = new THREE.Vector3(...dir).normalize(), right = new THREE.Vector3(0, 1, 0).cross(d).negate(), up = new THREE.Vector3(); if (right.lengthSq() < 0.01) right.set(-1, 0, 0); right.normalize(); up.crossVectors(right, d).normalize();
  if (o.roll) { right.applyAxisAngle(d, o.roll); up.applyAxisAngle(d, o.roll); }
  const from = new THREE.Vector3(), to = new THREE.Vector3(), c = new THREE.Vector3(...at);
  for (let j = 0; j < rs; j++) for (let i = 0; i < cols; i++) {
    let x = i === 0 ? -1 : i === cols - 1 ? 1 : ((i - 1) / nx) * 2 - 1, y = j === 0 ? -1 : j === rs - 1 ? 1 : ((j - 1) / ny) * 2 - 1; const k = j * cols + i, m = Math.max(Math.abs(x), Math.abs(y));
    uv.set([(x + 1) / 2, (y + 1) / 2], k * 2);
    // Квадратная сетка стягивается в скруглённый контур.
    if (m > 0) { const l = (Math.abs(x / m) ** q + Math.abs(y / m) ** q) ** (1 / q); x /= l; y /= l; }
    if (o.shape) [x, y] = o.shape(x, y);
    from.copy(c).addScaledVector(right, (x * w) / 2).addScaledVector(up, (y * h) / 2); to.copy(from).addScaledVector(d, 0.3); from.addScaledVector(d, -0.12);
    (cast(field, from, to, hit) ?? hit.copy(to)).toArray(pos, k * 3);
  }
  // right смотрит вправо от зрителя: порядок обхода даёт лицо наружу.
  const g = grid(pos, uv, cols, rs, false), edge = (i: number) => { const x = i % cols, y = (i - x) / cols; return x === 0 || y === 0 || x === cols - 1 || y === rs - 1; };
  return press(g, field, (i, u, v) => (edge(i) ? -0.002 : lift + (o.dome ?? 0) * (1 - (u * 2 - 1) ** 2) * (1 - (v * 2 - 1) ** 2)));
}

/** Прижать к поверхности с заданным подъёмом; нормали берутся с самой накладки, чтобы кромка читалась. */
function press(g: THREE.BufferGeometry, field: Field, lift: (i: number, u: number, v: number) => number): THREE.BufferGeometry {
  const p = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    b.fromBufferAttribute(p, i); const l = lift(i, uv.getX(i), uv.getY(i));
    for (let k = 0; k < 4; k++) { const m = Math.max(0.35, slope(field, b.x, b.y, b.z, n)), d = THREE.MathUtils.clamp((field(b.x, b.y, b.z) - l) / m, -0.03, 0.03); b.addScaledVector(n, -d); if (Math.abs(d) < 3e-5) break; }
    p.setXYZ(i, b.x, b.y, b.z);
  }
  g.computeVertexNormals();
  return g;
}
export { settle };
