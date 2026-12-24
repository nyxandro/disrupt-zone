/**
 * Поверхности по рядам точек: колпачки клавиш, кромки, ленты, витой провод, капли. Нормали задаёт сама форма,
 * поэтому тонкая фаска сверкает, а вмятина под палец видна даже у клавиши в тридцать точек экрана.
 */
import * as THREE from 'three';
import type { Contour } from './shapes';

/** Точка ряда: место, нормаль и, если нужно, развёртка. */
export type Knot = readonly [number, number, number, number, number, number, number?, number?];

/** Соседние ряды сшиваются лентой; ряд из одной точки — веер. closed — ряд замкнут в кольцо (первая точка в конце не повторяется). */
export function rows(list: readonly (readonly Knot[])[], closed = true): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], base: number[] = [];
  for (const r of list) { base.push(pos.length / 3); for (const k of r) { pos.push(k[0], k[1], k[2]); const l = Math.hypot(k[3], k[4], k[5]) || 1; nor.push(k[3] / l, k[4] / l, k[5] / l); uv.push(k[6] ?? -1, k[7] ?? -1); } }
  // Обход выбирает нормаль: рядам всё равно, в какую сторону их перечислили.
  const tri = (a: number, b: number, c: number) => {
    const q = (i: number, k: number) => pos[i * 3 + k], ax = q(b, 0) - q(a, 0), ay = q(b, 1) - q(a, 1), az = q(b, 2) - q(a, 2), bx = q(c, 0) - q(a, 0), by = q(c, 1) - q(a, 1), bz = q(c, 2) - q(a, 2);
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, s = (k: number) => nor[a * 3 + k] + nor[b * 3 + k] + nor[c * 3 + k];
    if (x * x + y * y + z * z < 1e-22) return;
    x * s(0) + y * s(1) + z * s(2) >= 0 ? idx.push(a, b, c) : idx.push(a, c, b);
  };
  for (let i = 0; i + 1 < list.length; i++) {
    const p = list[i].length, q = list[i + 1].length, a = base[i], b = base[i + 1], n = Math.max(p, q), m = closed ? n : n - 1;
    if (p !== q && p !== 1 && q !== 1) throw new Error(`WEAPON_ROWS_UNEVEN: в соседних рядах ${p} и ${q} точек`);
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % n;
      if (p === 1) tri(a, b + j, b + k); else if (q === 1) tri(a + j, a + k, b); else { tri(a + j, a + k, b + k); tri(a + j, b + k, b + j); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** Контур со скруглёнными углами, сдвинутый внутрь на by (отрицательное — наружу). Точки обязаны нести нормали: roundRect, fillet. */
const inset = (c: Contour, by: number) => c.map((p) => { if (p.length < 4) throw new Error('WEAPON_CONTOUR_BARE: у точки контура нет нормали'); return [p[0] - p[2] * by, p[1] - p[3] * by, p[2], p[3]]; });
/** Снятая алмазом фаска по контуру: узкая плоская полоска под 45° от [край, z−b] к [край−b, z]. inner — фаска выреза. */
export const chamfer = (c: Contour, b: number, z: number, inner = false) => rows([inset(c, 0).map(([x, y, a, q]): Knot => [x, y, z - b, inner ? -a : a, inner ? -q : q, 1]), inset(c, inner ? -b : b).map(([x, y, a, q]): Knot => [x, y, z, inner ? -a : a, inner ? -q : q, 1])]);
/** Стенка по контуру от z0 до z1 без торцов; inner — смотрит внутрь. */
export const band = (c: Contour, z0: number, z1: number, by = 0, inner = false) => rows([z0, z1].map((z) => inset(c, by).map(([x, y, a, q]): Knot => [x, y, z, inner ? -a : a, inner ? -q : q, 0])));

/** Витой провод вдоль −Z: целое число витков, поэтому звенья сходятся встык. */
export function coil(R: number, r: number, len: number, turns: number, seg: number, rad: number): THREE.BufferGeometry {
  const n = turns * seg, list: Knot[][] = [], up = len / (turns * Math.PI * 2);
  for (let i = 0; i <= n; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(R, up), bx = (-s * up) / l, by = (c * up) / l, bz = R / l;
    list.push(Array.from({ length: rad }, (_, j): Knot => { const b = (j / rad) * Math.PI * 2, u = Math.cos(b), v = Math.sin(b), x = c * u + bx * v, y = s * u + by * v, z = bz * v; return [c * R + x * r, s * R + y * r, -up * a + z * r, x, y, z]; }));
  }
  return rows(list);
}

/**
 * Изолента, намотанная внахлёст на пруток вдоль Y: один виток ложится на край другого, ступенька видна на свету.
 * r — радиус прутка, wraps — витков, lap — толщина нахлёста.
 */
export function wrap(r: number, y0: number, y1: number, wraps: number, lap: number, seg: number): THREE.BufferGeometry {
  const n = wraps * seg, step = (y1 - y0) / wraps, low: Knot[] = [], high: Knot[] = [], edge: Knot[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), y = y0 + (i / seg) * step, w = lap * (1 + 0.5 * Math.sin(i * 1.7));
    low.push([c * r, Math.min(y, y1), s * r, c, 0.05, s]); high.push([c * (r + w), Math.min(y + step, y1), s * (r + w), c + Math.sin(i * 2.3) * 0.12, 0.05, s + Math.cos(i * 3.1) * 0.12]);
    edge.push([c * (r + w), Math.min(y + step, y1), s * (r + w), c * 0.4, 1, s * 0.4]);
  }
  const under = low.map((k, i): Knot => [k[0], Math.min(k[1] + step, y1), k[2], edge[i][3], 1, edge[i][5]]);
  return join(rows([low, high], false), rows([edge, under], false));
}
/**
 * Гнутая ручка в плоскости XY: сечение — овал, w — вдоль Z, t — в плоскости изгиба, оба могут меняться по длине 0..1.
 */
export function ear(pts: readonly (readonly [number, number])[], w: (t: number) => number, t: (t: number) => number, seg: number, rad: number): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), list: Knot[][] = [];
  for (let i = 0; i <= seg; i++) {
    const k = i / seg, p = c.getPointAt(k), d = c.getTangentAt(k), nx = -d.y, ny = d.x, a = w(k), b = t(k);
    list.push(Array.from({ length: rad }, (_, j): Knot => { const q = (j / rad) * Math.PI * 2, u = Math.cos(q), v = Math.sin(q); return [p.x + nx * u * b, p.y + ny * u * b, v * a, (nx * u) / b, (ny * u) / b, v / a]; }));
  }
  return rows(list);
}
/**
 * Палец, хвост, щупальце: круглое сечение вдоль кривой в плоскости XZ, конец сведён в точку. at — где по длине 0..1 стоят сечения,
 * R — радиус от доли длины. open — конец срезан.
 */
export function limb(path: THREE.Curve<THREE.Vector3>, R: (t: number) => number, at: readonly number[], sides: number, open = false): THREE.BufferGeometry {
  const L = path.getLength(), list: Knot[][] = at.filter((t) => open || t < 0.9995).map((t) => {
    const p = path.getPointAt(t), d = path.getTangentAt(t), e = 0.002, a = Math.max(0, t - e), b = Math.min(0.9999, t + e), r = R(t), dr = (R(b) - R(a)) / ((b - a) * L);
    return Array.from({ length: sides }, (_, j): Knot => { const q = (j / sides) * Math.PI * 2, u = Math.cos(q), v = Math.sin(q), x = -d.z * u, z = d.x * u; return [p.x + x * r, v * r, p.z + z * r, x - d.x * dr, v, z - d.z * dr]; });
  });
  const p = path.getPointAt(1), d = path.getTangentAt(1); if (!open) list.push([[p.x, 0, p.z, d.x, 0, d.z]]);
  return rows(list);
}
/** Две поверхности одним куском. */
export function join(...list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const g of list) { const at = pos.length / 3, a = (k: string) => g.getAttribute(k).array as Float32Array; pos.push(...a('position')); nor.push(...a('normal')); uv.push(...a('uv')); for (const i of g.index!.array) idx.push(at + i); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
