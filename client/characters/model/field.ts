/**
 * «Глина»: тело описано непрерывным полем (расстояние до поверхности, внутри — минус). Плечо, рукав и бок —
 * одно поле с мягким слиянием, поэтому сетки разных деталей ложатся на общую поверхность без стыка.
 */
import * as THREE from 'three';
import type { P3, Ring } from './shapes';
import { smoothRings } from './shapes';

/** Шар, вне которого объём не ближе k·(расстояние до центра) − r: по нему слияние пропускает далёкие объёмы. */
interface Ball { x: number; y: number; z: number; k: number; r: number }
export type Field = ((x: number, y: number, z: number) => number) & { ball?: Ball };
const within = (f: Field, ball: Ball | undefined): Field => { if (ball) f.ball = ball; return f; };
/** Общий шар нескольких объёмов; spare — насколько слияние раздувает поверхность. */
function enclose(list: readonly Field[], spare: number): Ball | undefined {
  const c = new THREE.Vector3(); let k = 1, r = 0;
  for (const { ball } of list) { if (!ball) return undefined; c.x += ball.x / list.length; c.y += ball.y / list.length; c.z += ball.z / list.length; k = Math.min(k, ball.k); }
  for (const { ball } of list) if (ball) r = Math.max(r, ball.r + k * Math.hypot(ball.x - c.x, ball.y - c.y, ball.z - c.z));
  return { x: c.x, y: c.y, z: c.z, k, r: r + spare };
}

/** Мягкое объединение: k — ширина перехода в метрах. */
export const smin = (a: number, b: number, k: number): number => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - (h * h) / (4 * k); };

/** Слить объёмы по очереди; k = 0 — просто объединение. */
export function join(k: number, first: Field, ...rest: Field[]): Field {
  const n = rest.length, c = new Float64Array(n * 5);
  rest.forEach(({ ball: b }, i) => c.set(b ? [b.x, b.y, b.z, b.k * b.k, b.r + k] : [0, 0, 0, 0, Infinity], i * 5));
  return within((x, y, z) => {
    let d = first(x, y, z);
    for (let i = 0, o = 0; i < n; i++, o += 5) {
      // Объём дальше ширины перехода ничего не меняет.
      const far = d + c[o + 4], u = x - c[o], v = y - c[o + 1], w = z - c[o + 2]; if (far <= 0 || (u * u + v * v + w * w) * c[o + 3] >= far * far) continue;
      const e = rest[i](x, y, z), h = k - Math.abs(d - e); if (e < d) d = e; if (h > 0) d -= (h * h) / (4 * k);
    }
    return d;
  }, enclose([first, ...rest], (k * n) / 4));
}
/** Вырезать g из f с округлой кромкой. */
export function carve(f: Field, g: Field, k: number): Field {
  const b = g.ball ?? { x: 0, y: 0, z: 0, k: 0, r: Infinity }, k2 = b.k * b.k;
  return within((x, y, z) => {
    const d = f(x, y, z), far = k - d + b.r, u = x - b.x, v = y - b.y, w = z - b.z; if (far <= 0 || (u * u + v * v + w * w) * k2 >= far * far) return d;
    return -smin(-d, g(x, y, z), k);
  }, f.ball);
}

/** Эллипсоид; tilt — поворот вокруг X, Y, Z. */
export function blob(at: P3, r: P3, tilt: P3 = [0, 0, 0]): Field {
  const [cx, cy, cz] = at, [rx, ry, rz] = r, plain = tilt[0] === 0 && tilt[1] === 0 && tilt[2] === 0;
  // Приближённое расстояние до вытянутого эллипсоида местами занижено не более чем в k раз.
  const low = Math.min(rx, ry, rz), top = Math.max(rx, ry, rz), ball: Ball = { x: cx, y: cy, z: cz, k: (2 * top * low) / (top * top + low * low), r: top };
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).elements, [e0, e1, e2, , e4, e5, e6, , e8, e9, e10] = e, ix = 1 / rx, iy = 1 / ry, iz = 1 / rz;
  return within((x, y, z) => {
    let a = x - cx, b = y - cy, c = z - cz;
    if (!plain) { const u = a, v = b, w = c; a = u * e0 + v * e1 + w * e2; b = u * e4 + v * e5 + w * e6; c = u * e8 + v * e9 + w * e10; }
    a *= ix; b *= iy; c *= iz;
    const k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-6) return -low;
    a *= ix; b *= iy; c *= iz;
    return (k0 * (k0 - 1)) / Math.sqrt(a * a + b * b + c * c);
  }, ball);
}
/** Сосиска с разной толщиной концов. */
export function bone(a: P3, b: P3, ra: number, rb = ra): Field {
  const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, l = dx * dx + dy * dy + dz * dz, dr = rb - ra;
  return within((x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l)), u = px - dx * t, v = py - dy * t, w = pz - dz * t;
    return Math.sqrt(u * u + v * v + w * w) - (ra + dr * t);
  }, { x: ax + dx / 2, y: ay + dy / 2, z: az + dz / 2, k: 1, r: Math.sqrt(l) / 2 + Math.max(ra, rb) });
}
/** Цепочка сосисок: палец, складка, жгут. */
export const chain = (pts: readonly P3[], r: (i: number) => number, k = 0.004): Field => join(k, bone(pts[0], pts[1], r(0), r(1)), ...pts.slice(2).map((p, i) => bone(pts[i + 1], p, r(i + 1), r(i + 2))));

/** Срезы таблицей по высоте: и поле, и сетка, и лицо спрашивают одно и то же. */
export class Profile {
  private static readonly N = 256;
  /** По шесть чисел: rx, zf, zb, x, z, p. */
  private readonly t: Float64Array;
  readonly y0: number; readonly y1: number;
  /** Самая дальняя от оси точка: дальше неё тела нет. */
  readonly girth: number;
  rx = 0; zf = 0; zb = 0; x = 0; z = 0; p = 2;
  constructor(rings: readonly Ring[], sub = 14) {
    const rs = smoothRings(rings[0].y > rings[rings.length - 1].y ? [...rings].reverse() : rings, sub), n = Profile.N;
    this.y0 = rs[0].y; this.y1 = rs[rs.length - 1].y; this.t = new Float64Array((n + 1) * 6);
    for (let s = 0, i = 1; s <= n; s++) {
      const y = this.y0 + ((this.y1 - this.y0) * s) / n;
      while (i < rs.length - 1 && rs[i].y < y) i++;
      const a = rs[i - 1], b = rs[i], w = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1))), { t } = this, o = s * 6;
      t[o] = a.rx + (b.rx - a.rx) * w; t[o + 1] = a.zf + (b.zf - a.zf) * w; t[o + 2] = a.zb + (b.zb - a.zb) * w; t[o + 3] = a.x + (b.x - a.x) * w; t[o + 4] = a.z + (b.z - a.z) * w; t[o + 5] = a.p + (b.p - a.p) * w;
    }
    let far = 0; for (const r of rs) far = Math.max(far, Math.hypot(Math.abs(r.x) + r.rx, Math.abs(r.z) + Math.max(r.zf, r.zb))); this.girth = far;
  }
  at(y: number): this {
    const s = Math.min(Profile.N - 1e-4, Math.max(0, ((y - this.y0) / (this.y1 - this.y0)) * Profile.N)), i = Math.floor(s), f = s - i, o = i * 6, { t } = this;
    this.rx = t[o] + (t[o + 6] - t[o]) * f; this.zf = t[o + 1] + (t[o + 7] - t[o + 1]) * f; this.zb = t[o + 2] + (t[o + 8] - t[o + 2]) * f;
    this.x = t[o + 3] + (t[o + 9] - t[o + 3]) * f; this.z = t[o + 4] + (t[o + 10] - t[o + 4]) * f; this.p = t[o + 5] + (t[o + 11] - t[o + 5]) * f;
    return this;
  }
  /** Во сколько раз точка (dx, dz) дальше края среза. */
  reach(dx: number, dz: number): number {
    const a = Math.abs(dx) / this.rx, b = Math.abs(dz) / (dz < 0 ? this.zf : this.zb), p = this.p;
    if (Math.abs(p - 2) < 0.02) return Math.sqrt(a * a + b * b);
    const m = Math.max(a, b), k = Math.min(a, b) / m; return k < 0.02 || m === 0 ? m : m * (1 + k ** p) ** (1 / p);
  }
}
/** Поле тела вращения по срезам; mod — множитель радиуса: складки, пряди, рёбра. */
export function column(pr: Profile, mod?: (a: number, y: number) => number): Field {
  return within((x, y, z) => {
    pr.at(y);
    const dx = x - pr.x, dz = z - pr.z, q = Math.sqrt(dx * dx + dz * dz), over = y > pr.y1 ? y - pr.y1 : y < pr.y0 ? pr.y0 - y : 0;
    let side: number;
    if (q < 1e-5) side = -Math.min(pr.rx, pr.zf, pr.zb); else { const g = pr.reach(dx, dz) / (mod ? mod(Math.atan2(-dz, dx), y) : 1); side = q * (1 - 1 / Math.max(g, 1e-3)); side = Math.max(side, -Math.min(pr.rx, pr.zf, pr.zb)); }
    if (over === 0) return Math.max(side, Math.max(pr.y0 - y, y - pr.y1));
    return side > 0 ? Math.sqrt(side * side + over * over) : over;
  }, { x: 0, y: (pr.y0 + pr.y1) / 2, z: 0, k: 1, r: Math.hypot((pr.y1 - pr.y0) / 2, pr.girth * (mod ? 1.3 : 1)) });
}
/** Поле в чужих осях: m переводит местные координаты в общие (без масштаба). */
export function moved(f: Field, m: THREE.Matrix4): Field {
  const [a, b, c, , d, e, g, , h, i, j, , p, q, r] = m.clone().invert().elements;
  return within((x, y, z) => f(a * x + d * y + h * z + p, b * x + e * y + i * z + q, c * x + g * y + j * z + r), shifted(f.ball, m));
}

/** Помнит последнюю точку: принадлежность и поверхность спрашивают одни и те же объёмы подряд в одном месте. */
export function memo(f: Field): Field {
  let a = NaN, b = NaN, c = NaN, d = 0;
  return within((x, y, z) => { if (x === a && y === b && z === c) return d; a = x; b = y; c = z; return (d = f(x, y, z)); }, f.ball);
}
/** Шар объёма после переноса матрицей m с масштабом k. */
export function shifted(ball: Ball | undefined, m: THREE.Matrix4, k = 1): Ball | undefined {
  if (!ball) return undefined;
  const v = new THREE.Vector3(ball.x, ball.y, ball.z).applyMatrix4(m); return { x: v.x, y: v.y, z: v.z, k: ball.k, r: ball.r * k };
}

const H = 0.0016;
/** Направление наружу и крутизна поля в точке. Возвращает крутизну. */
export function slope(f: Field, x: number, y: number, z: number, n: THREE.Vector3, h = H): number {
  // Четыре замера по вершинам тетраэдра вместо шести по осям.
  const a = f(x + h, y - h, z - h), b = f(x - h, y - h, z + h), c = f(x - h, y + h, z - h), d = f(x + h, y + h, z + h);
  n.set(a - b - c + d, -a - b + c + d, -a + b - c + d).divideScalar(4 * h);
  const l = n.length();
  if (l > 1e-6) n.divideScalar(l);
  return l;
}

/** Идём от a к b и останавливаемся на поверхности; null — промах. */
export function cast(f: Field, a: THREE.Vector3, b: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 | null {
  const len = a.distanceTo(b), dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, dz = (b.z - a.z) / len;
  let t = 0, was = 0, d = 0, up = 0;
  for (let i = 0; i < 48; i++) {
    d = f(a.x + dx * t, a.y + dy * t, a.z + dz * t);
    if (d < 1e-4) break;
    was = t; up = d; t += Math.max(0.0012, d * 0.85);
    if (t > len) return null;
  }
  // Проскочили поверхность: возвращаемся по хорде, она сходится втрое быстрее деления пополам.
  let lo = was, hi = t;
  if (d < 0 && up > 0) for (let i = 0; i < 8 && hi - lo > 2e-5; i++) { const m = lo + (hi - lo) * Math.min(0.95, Math.max(0.05, up / (up - d))), e = f(a.x + dx * m, a.y + dy * m, a.z + dz * m); if (e < 0) { hi = m; d = e; if (e > -2e-5) break; } else { lo = m; up = e; } }
  return out.set(a.x + dx * hi, a.y + dy * hi, a.z + dz * hi);
}

export interface Settle {
  field: Field;
  /** Больше нуля — своя территория детали; за границей она ныряет под соседку. */
  own?: Field;
  /** Подъём над поверхностью: число или функция от uv (кромки кармана опускаются). */
  lift?: number | ((u: number, v: number) => number);
  /** Глубже этого вершины считаются спрятанными и не трогаются. */
  deep?: number;
  /** Насколько далеко точка может выйти наружу из-под соседнего объёма. */
  reach?: number;
  /** Насколько заходить на чужую территорию, прежде чем остановиться. */
  edge?: number;
}
/** Кладёт готовую сетку на поверхность поля, берёт с него нормали и выбрасывает спрятанные треугольники. */
export function settle(g: THREE.BufferGeometry, o: Settle): THREE.BufferGeometry {
  const p = g.getAttribute('position') as THREE.BufferAttribute, nr = g.getAttribute('normal') as THREE.BufferAttribute, uv = g.getAttribute('uv'), n = new THREE.Vector3(), hidden = new Uint8Array(p.count), { field, own } = o, deep = o.deep ?? 0.07, edge = o.edge ?? -0.045;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = field(x, y, z);
    // Точки бокового шва не сходят со своей плоскости, иначе перёд и спинка разъедутся.
    const rail = nr.getZ(i) === 0 ? 0 : 1;
    const lift = typeof o.lift === 'function' ? o.lift(uv.getX(i), uv.getY(i)) : o.lift ?? 0;
    if (o.reach && d < -0.0005) {
      // Соседний объём накрыл точку: идём наружу по нормали, пока не выйдем на общую поверхность или к чужой границе.
      const a = nr.getX(i), b = nr.getY(i), c = nr.getZ(i); let t = 0;
      while (d < 0 && t < o.reach) { const q = Math.min(0.012, Math.max(0.002, -d * 0.8)); if (own && own(x, y, z) < edge) break; t += q; x += a * q; y += b * q; z += c * q; d = field(x, y, z); }
      if (d < -0.004) {
        // Дальше чужая территория: ныряем под соседку вплотную к её поверхности, чтобы на стыке не было щели.
        for (let k = 0; k < 3; k++) { const l = Math.max(0.35, slope(field, x, y, z, n)), s = THREE.MathUtils.clamp((field(x, y, z) + 0.013) / l, -0.014, 0.014); x -= n.x * s; y -= n.y * s; z -= n.z * s * rail; }
        hidden[i] = 1; p.setXYZ(i, x, y, z); nr.setXYZ(i, n.x, n.y, n.z); continue;
      }
    } else if (own && own(x, y, z) < -0.036 && d < -0.004 || d < -deep) { hidden[i] = 1; continue; }
    let shift = 1, l = 1;
    for (let k = 0; k < 4; k++) {
      const side = own ? own(x, y, z) : 1, level = lift - (side < 0 ? Math.min(0.018, -side * 0.42) : 0); d = field(x, y, z) - level;
      if (Math.abs(d) < 1e-4) break;
      // Сдвиг на десятую миллиметра уклон не меняет: заново его не меряем.
      if (shift > 1.5e-4) { l = Math.max(0.35, slope(field, x, y, z, n)); shift = 0; }
      const s = THREE.MathUtils.clamp(d / l, -0.03, 0.03); shift += Math.abs(s);
      x -= n.x * s; y -= n.y * s; z -= n.z * s * rail;
    }
    if (shift > 1.5e-4) slope(field, x, y, z, n);
    p.setXYZ(i, x, y, z); nr.setXYZ(i, n.x, n.y, n.z);
  }
  if (g.index) {
    const ix = g.index, keep: number[] = [];
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (!(hidden[a] && hidden[b] && hidden[c])) keep.push(a, b, c); }
    g.setIndex(keep);
  }
  return g;
}
