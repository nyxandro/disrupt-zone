/**
 * «Глина»: тело описано непрерывным полем (расстояние до поверхности, внутри — минус). Плечо, рукав и бок —
 * одно поле с мягким слиянием, поэтому сетки разных деталей ложатся на общую поверхность без стыка.
 */
import * as THREE from 'three';
import type { P3, Ring } from './shapes';
import { smoothRings } from './shapes';

export type Field = (x: number, y: number, z: number) => number;

/** Мягкое объединение: k — ширина перехода в метрах. */
export const smin = (a: number, b: number, k: number): number => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - (h * h) / (4 * k); };
const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);

export function join(k: number, first: Field, ...rest: Field[]): Field {
  return rest.reduce((f, g) => (x, y, z) => smin(f(x, y, z), g(x, y, z), k), first);
}
/** Вырезать g из f с округлой кромкой. */
export const carve = (f: Field, g: Field, k: number): Field => (x, y, z) => smax(f(x, y, z), -g(x, y, z), k);

/** Эллипсоид; tilt — поворот вокруг X, Y, Z. */
export function blob(at: P3, r: P3, tilt: P3 = [0, 0, 0]): Field {
  const [cx, cy, cz] = at, [rx, ry, rz] = r, plain = tilt[0] === 0 && tilt[1] === 0 && tilt[2] === 0;
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).elements;
  return (x, y, z) => {
    let a = x - cx, b = y - cy, c = z - cz;
    if (!plain) { const u = a, v = b, w = c; a = u * e[0] + v * e[1] + w * e[2]; b = u * e[4] + v * e[5] + w * e[6]; c = u * e[8] + v * e[9] + w * e[10]; }
    a /= rx; b /= ry; c /= rz;
    const k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-6) return -Math.min(rx, ry, rz);
    a /= rx; b /= ry; c /= rz;
    return (k0 * (k0 - 1)) / Math.sqrt(a * a + b * b + c * c);
  };
}
/** Сосиска с разной толщиной концов. */
export function bone(a: P3, b: P3, ra: number, rb = ra): Field {
  const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, l = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l));
    return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
  };
}
/** Цепочка сосисок: палец, складка, жгут. */
export const chain = (pts: readonly P3[], r: (i: number) => number, k = 0.004): Field => join(k, bone(pts[0], pts[1], r(0), r(1)), ...pts.slice(2).map((p, i) => bone(pts[i + 1], p, r(i + 1), r(i + 2))));

/** Срезы таблицей по высоте: и поле, и сетка, и лицо спрашивают одно и то же. */
export class Profile {
  private static readonly N = 256;
  /** По шесть чисел: rx, zf, zb, x, z, p. */
  private readonly t: Float64Array;
  readonly y0: number; readonly y1: number;
  rx = 0; zf = 0; zb = 0; x = 0; z = 0; p = 2;
  constructor(rings: readonly Ring[], sub = 14) {
    const rs = smoothRings(rings[0].y > rings[rings.length - 1].y ? [...rings].reverse() : rings, sub), n = Profile.N;
    this.y0 = rs[0].y; this.y1 = rs[rs.length - 1].y; this.t = new Float64Array((n + 1) * 6);
    for (let s = 0, i = 1; s <= n; s++) {
      const y = this.y0 + ((this.y1 - this.y0) * s) / n;
      while (i < rs.length - 1 && rs[i].y < y) i++;
      const a = rs[i - 1], b = rs[i], w = THREE.MathUtils.clamp((y - a.y) / (b.y - a.y || 1), 0, 1), m = (k: 'rx' | 'zf' | 'zb' | 'x' | 'z' | 'p') => a[k] + (b[k] - a[k]) * w;
      this.t.set([m('rx'), m('zf'), m('zb'), m('x'), m('z'), m('p')], s * 6);
    }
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
    return Math.abs(p - 2) < 0.02 ? Math.sqrt(a * a + b * b) : (a ** p + b ** p) ** (1 / p);
  }
}
/** Поле тела вращения по срезам; mod — множитель радиуса: складки, пряди, рёбра. */
export function column(pr: Profile, mod?: (a: number, y: number) => number): Field {
  return (x, y, z) => {
    pr.at(y);
    const dx = x - pr.x, dz = z - pr.z, q = Math.sqrt(dx * dx + dz * dz), over = y > pr.y1 ? y - pr.y1 : y < pr.y0 ? pr.y0 - y : 0;
    let side: number;
    if (q < 1e-5) side = -Math.min(pr.rx, pr.zf, pr.zb); else { const g = pr.reach(dx, dz) / (mod ? mod(Math.atan2(-dz, dx), y) : 1); side = q * (1 - 1 / Math.max(g, 1e-3)); side = Math.max(side, -Math.min(pr.rx, pr.zf, pr.zb)); }
    if (over === 0) return Math.max(side, Math.max(pr.y0 - y, y - pr.y1));
    return side > 0 ? Math.sqrt(side * side + over * over) : over;
  };
}
/** Поле в чужих осях: m переводит местные координаты в общие (без масштаба). */
export function moved(f: Field, m: THREE.Matrix4): Field {
  const e = m.clone().invert().elements;
  return (x, y, z) => f(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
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
  let t = 0, was = 0, d = 0;
  for (let i = 0; i < 48; i++) {
    d = f(a.x + dx * t, a.y + dy * t, a.z + dz * t);
    if (d < 1e-4) break;
    was = t; t += Math.max(0.0012, d * 0.75);
    if (t > len) return null;
  }
  // Уточняем половинным делением: приближённое поле местами врёт.
  let lo = was, hi = t;
  if (d < 0) for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (f(a.x + dx * m, a.y + dy * m, a.z + dz * m) < 0) hi = m; else lo = m; }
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
    for (let k = 0; k < 4; k++) {
      const side = own ? own(x, y, z) : 1, level = lift - (side < 0 ? Math.min(0.018, -side * 0.42) : 0); d = field(x, y, z) - level;
      if (Math.abs(d) < 1e-4) break;
      const l = Math.max(0.35, slope(field, x, y, z, n)), s = THREE.MathUtils.clamp(d / l, -0.03, 0.03);
      x -= n.x * s; y -= n.y * s; z -= n.z * s * rail;
    }
    slope(field, x, y, z, n);
    p.setXYZ(i, x, y, z); nr.setXYZ(i, n.x, n.y, n.z);
  }
  if (g.index) {
    const ix = g.index, keep: number[] = [];
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (!(hidden[a] && hidden[b] && hidden[c])) keep.push(a, b, c); }
    g.setIndex(keep);
  }
  return g;
}
