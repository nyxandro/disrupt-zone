/**
 * Экономные формы: сглаженная фаска из одной грани вместо скруглений в сотни треугольников.
 * Нормали граней точные, поэтому блик переливается через фаску как на настоящей игрушке.
 */
import * as THREE from 'three';

const cache = new Map<string, THREE.BufferGeometry>();
export function form(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) { g = make(); cache.set(key, g); }
  return g;
}
const k = (...a: number[]) => a.map((v) => v.toFixed(3)).join(',');

function build(pos: number[], nor: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

interface Edge { x: number; z: number; nx: number; nz: number }

/** Призма по выпуклому контуру (по часовой, если смотреть сверху) с фаской c; s0/s1 — сужение низа и верха. */
function prism(o: Edge[], h: number, c: number, s0 = 1, s1 = 1): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], N = o.length, y = h / 2;
  const slope = (Math.max(...o.map((e) => Math.abs(e.x))) * (s0 - s1)) / h;
  const l = Math.hypot(1, slope);
  const ring = (s: number, inset: number, yy: number, ny: number) => {
    for (const e of o) {
      pos.push(e.x * s - e.nx * inset, yy, e.z * s - e.nz * inset);
      if (ny) nor.push(0, ny, 0); else nor.push(e.nx / l, slope / l, e.nz / l);
    }
  };
  ring(s1, c, y, 1); ring(s1, 0, y - c, 0); ring(s0, 0, -y + c, 0); ring(s0, c, -y, -1);
  for (let i = 1; i < N - 1; i++) idx.push(0, i, i + 1, 3 * N, 3 * N + i + 1, 3 * N + i);
  for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) {
    const a = r * N + i, b = r * N + ((i + 1) % N);
    idx.push(a, a + N, b, b, a + N, b + N);
  }
  return build(pos, nor, idx);
}

/** Коробка с фаской: 44 треугольника. */
export const box = (w: number, h: number, d: number, c = 0.02) => form(`box${k(w, h, d, c)}`, () => {
  const r = Math.min(c, w * 0.45, h * 0.45, d * 0.45);
  if (r <= 0) return new THREE.BoxGeometry(w, h, d);
  const H = [w / 2, h / 2, d / 2], pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const id = (ax: number, sx: number, sy: number, sz: number) => ax * 8 + (sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0);
  // На каждый угол три вершины: по одной на грань каждой оси.
  for (let ax = 0; ax < 3; ax++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz];
    for (let i = 0; i < 3; i++) { pos.push(s[i]! * (H[i]! - (i === ax ? 0 : r))); nor.push(i === ax ? s[i]! : 0); }
  }
  const P = (i: number) => [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!];
  const tri = (a: number, b: number, c2: number) => {
    const A = P(a), B = P(b), C = P(c2);
    const u = [B[0]! - A[0]!, B[1]! - A[1]!, B[2]! - A[2]!], v = [C[0]! - A[0]!, C[1]! - A[1]!, C[2]! - A[2]!];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const out = n[0]! * (A[0]! + B[0]! + C[0]!) + n[1]! * (A[1]! + B[1]! + C[1]!) + n[2]! * (A[2]! + B[2]! + C[2]!);
    if (out > 0) idx.push(a, b, c2); else idx.push(a, c2, b);
  };
  const quad = (a: number, b: number, c2: number, d2: number) => { tri(a, b, c2); tri(a, c2, d2); };
  const S = [-1, 1];
  for (const s of S) {
    quad(id(0, s, -1, -1), id(0, s, 1, -1), id(0, s, 1, 1), id(0, s, -1, 1));
    quad(id(1, -1, s, -1), id(1, 1, s, -1), id(1, 1, s, 1), id(1, -1, s, 1));
    quad(id(2, -1, -1, s), id(2, 1, -1, s), id(2, 1, 1, s), id(2, -1, 1, s));
  }
  for (const a of S) for (const b of S) {
    quad(id(0, a, b, -1), id(0, a, b, 1), id(1, a, b, 1), id(1, a, b, -1));
    quad(id(0, a, -1, b), id(0, a, 1, b), id(2, a, 1, b), id(2, a, -1, b));
    quad(id(1, -1, a, b), id(1, 1, a, b), id(2, 1, a, b), id(2, -1, a, b));
    for (const c2 of S) tri(id(0, a, b, c2), id(1, a, b, c2), id(2, a, b, c2));
  }
  return build(pos, nor, idx);
});

/** Цилиндр с фаской: 8·seg треугольников. */
export const cyl = (rt: number, rb: number, h: number, seg = 14, c = 0.012) => form(`cyl${k(rt, rb, h, seg, c)}`, () => {
  const R = Math.max(rt, rb), o: Edge[] = [];
  for (let i = 0; i < seg; i++) { const a = -(i / seg) * Math.PI * 2; o.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, nx: Math.cos(a), nz: Math.sin(a) }); }
  return prism(o, h, Math.min(c, h * 0.45, Math.min(rt, rb) * 0.9), rb / R, rt / R);
});

/** Плита со скруглёнными углами радиуса r (столешницы, коврики, таблички). */
export const plate = (w: number, h: number, d: number, r: number, seg = 4, c = 0.012) => form(`plate${k(w, h, d, r, seg, c)}`, () => {
  const o: Edge[] = [], cx = w / 2 - r, cz = d / 2 - r;
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const)
    for (let i = 0; i <= seg; i++) { const a = (a0 + i / seg) * Math.PI / 2, x = Math.cos(a), z = Math.sin(a); o.push({ x: sx * cx + x * r, z: sz * cz + z * r, nx: x, nz: z }); }
  return prism(o.reverse(), h, Math.min(c, h * 0.45));
});

/** Подушка: куб, надутый до суперэллипсоида. p=2 — шар, 4 — подушка, 8 — почти коробка. */
export const puff = (w: number, h: number, d: number, p = 4, seg = 3) => form(`puff${k(w, h, d, p, seg)}`, () => {
  const src = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg), P = src.attributes.position!, N = src.attributes.normal!;
  const H = [w / 2, h / 2, d / 2], v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const c = [P.getX(i), P.getY(i), P.getZ(i)].map((t) => Math.sign(t) * Math.tan(Math.abs(t) * 0.7854));
    const s = c.reduce((a, t) => a + Math.abs(t) ** p, 0) ** (1 / p);
    const u = c.map((t) => t / s);
    P.setXYZ(i, u[0]! * H[0]!, u[1]! * H[1]!, u[2]! * H[2]!);
    v.set(...(u.map((t, j) => (Math.sign(t) * Math.abs(t) ** (p - 1)) / H[j]!) as [number, number, number])).normalize();
    N.setXYZ(i, v.x, v.y, v.z);
  }
  return src;
});

/** Тело вращения по точкам [радиус, высота] снизу вверх. */
export const turn = (pts: readonly (readonly [number, number])[], seg = 16) => form(`turn${seg}|${pts.map((p) => k(...p)).join(';')}`, () =>
  new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg));

/** Трубка через точки: провода, ручки, гнутые ножки. */
export const tube = (pts: readonly (readonly [number, number, number])[], r: number, seg = 12, rad = 6, closed = false) =>
  form(`tube${k(r, seg, rad)}${closed}|${pts.map((p) => k(...p)).join(';')}`, () =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.5), seg, r, rad, closed));

/** Боковой профиль [z, y], вытянутый по X на ширину w. */
export const sideProfile = (pts: readonly (readonly [number, number])[], w: number, bevel = 0.015) =>
  form(`side${k(w, bevel)}|${pts.map((p) => k(...p)).join(';')}`, () => {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const depth = Math.max(0.001, w - bevel * 2);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
    g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2);
    return g;
  });

/** Лист: полоска вдоль +Z, прогнутая вниз (bend) и сложенная по жилке (fold). */
export const leaf = (len: number, w: number, bend = 0.3, fold = 0.25, seg = 5) => form(`leaf${k(len, w, bend, fold, seg)}`, () => {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, ww = w * 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06) ** 0.75), z = Math.sin(t * bend * 2) / Math.max(bend * 2, 1e-3) * len, y = -(1 - Math.cos(t * bend * 2)) / Math.max(bend * 2, 1e-3) * len;
    pos.push(-ww, y + ww * fold, z, 0, y, z, ww, y + ww * fold, z);
    if (i) { const a = i * 3; for (const j of [0, 1]) idx.push(a - 3 + j, a + j, a - 2 + j, a - 2 + j, a + j, a + 1 + j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
});

/** Лист монстеры с вырезами по краям, прогнутый. */
export const monstera = (len: number, bend = 0.5) => form(`mon${k(len, bend)}`, () => {
  const s = new THREE.Shape(), half: [number, number][] = [[0, 0.06], [0.22, 0], [0.42, 0.14], [0.5, 0.36], [0.24, 0.42], [0.49, 0.5], [0.45, 0.66], [0.2, 0.62], [0.38, 0.79], [0.26, 0.9], [0.1, 0.78], [0, 1]];
  half.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  half.slice(1, -1).reverse().forEach(([x, y]) => s.lineTo(-x, y));
  const g = new THREE.ShapeGeometry(s), P = g.attributes.position!;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), t = P.getY(i);
    P.setXYZ(i, x * len, (-bend * t * t + Math.abs(x) * 0.35 - x * x * 0.5) * len, t * len * (1 - bend * 0.25 * t));
  }
  g.computeVertexNormals();
  return g;
});

/** Прямоугольник лицом в +Z. */
export const quad = (w: number, h: number) => form(`quad${k(w, h)}`, () => new THREE.PlaneGeometry(w, h));
