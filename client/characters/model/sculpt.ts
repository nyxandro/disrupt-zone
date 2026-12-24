/**
 * Лепка героя: детали складываются в одну сетку, привязанную к суставам весами.
 * Сетка хранится в «позе манекена» (руки в стороны, ноги врозь): так у подмышек и паха есть место под складку,
 * а исходная стойка с опущенными руками получается уже костями.
 */
import * as THREE from 'three';
import type { JointName } from '../../contracts';
import type { Region } from './atlas';
import { WHITE } from './atlas';
import type { Kind } from './fabric';
import { KIND, PERIOD } from './fabric';
import type { Field } from './field';
import type { P3 } from './shapes';

export interface Look {
  /** Цвет или функция от точки (в осях фигурки) — для румянца, щетины, переходов. */
  color: string | ((p: THREE.Vector3, out: THREE.Color) => void);
  rough?: number; metal?: number; glow?: number;
  /** Фактура материала и сила случайных складок. */
  kind?: Kind; crumple?: number;
}
/** Куда привязана вершина: сустав a, сустав b и доля b. Точка — в исходной стойке. */
export type SkinFn = (p: THREE.Vector3) => readonly [string, string, number];
/** То же для ткани на стыке нескольких суставов: сколько угодно пар «сустав — вес», точка — в позе манекена. */
export type Weights = (string | number)[];
export type Weigh = (p: THREE.Vector3) => Weights;
export interface AddOptions {
  bone: string; at?: P3; rot?: P3; scale?: number | P3; region?: Region;
  skin?: SkinFn; weigh?: Weigh;
  /** Заготовка уже лежит в позе манекена, двигать её не надо. */
  placed?: boolean;
  /** Расстояние до шва по развёртке, в метрах: по нему шейдер рисует канавку и строчку. */
  seam?: (u: number, v: number, w: number, h: number) => number;
  /** Повернуть фактуру поперёк. */
  turn?: boolean;
  /** Доля угловой тени: веки и глаза в глазнице темнить нельзя. */
  shade?: number;
  /** Не прореживать: тонкая накладка на сгибе, иначе ткань под ней вылезет наружу. */
  keep?: boolean;
}
export interface BoneDef { name: string; parent: string | null; at: THREE.Vector3; world: THREE.Vector3; turn: THREE.Quaternion; bind: THREE.Matrix4 }
/** Косточка-посредник: не в сцене, считается из настоящих суставов перед самым кадром. */
export interface HelperDef { name: string; joint: string; parent: string; mode: 'part' | 'bend' | 'swing' | 'twist'; k: number; bind: THREE.Matrix4 }

interface Piece { g: THREE.BufferGeometry; look: Look; o: AddOptions; m: THREE.Matrix4; glass: boolean }
interface Solid { f: Field; box: THREE.Box3 }
interface Joint { i: number; e: ArrayLike<number> }

export const smooth = (a: number, b: number, v: number) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const ATTRS = [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['surf', 4], ['fab', 4], ['aux', 2], ['rest', 3], ['skinIndex', 4], ['skinWeight', 4]] as const;

/** Обычным мешам (рот, экран) нужны те же поля, что и лепке, иначе шейдер прочтёт мусор. */
export function dress(g: THREE.BufferGeometry, surf: (i: number) => readonly [number, number, number, Kind]): THREE.BufferGeometry {
  const n = g.getAttribute('position').count, s = new Float32Array(n * 4), f = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const [a, b, c, k] = surf(i); s.set([a, b, c, KIND[k]], i * 4); f[i * 4 + 2] = 1; }
  g.setAttribute('surf', new THREE.BufferAttribute(s, 4)); g.setAttribute('fab', new THREE.BufferAttribute(f, 4));
  g.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('rest', g.getAttribute('position'));
  return g;
}

export class Sculpt {
  readonly bones: BoneDef[] = [];
  readonly helpers: HelperDef[] = [];
  private readonly byName = new Map<string, number>();
  private readonly aides = new Map<string, number>();
  private readonly pieces: Piece[] = [];
  private readonly solids: Solid[] = [];
  private readonly joints = new Map<string, Joint>();
  /** Какие вершины собранной сетки нельзя трогать при прореживании. */
  pins = new Uint8Array(0);

  /** Новая косточка: at — смещение от родителя, turn — поворот в позе манекена. */
  bone(name: string, parent: string | null, at: P3, turn = new THREE.Quaternion()): string {
    if (this.byName.has(name)) throw new Error(`HERO_BONE_DUPLICATE: косточка «${name}» уже есть`);
    const v = new THREE.Vector3(...at), up = parent === null ? null : this.def(parent);
    const bind = new THREE.Matrix4().compose(v, turn, new THREE.Vector3(1, 1, 1)); if (up) bind.premultiply(up.bind);
    this.byName.set(name, this.bones.length);
    this.bones.push({ name, parent, at: v, world: up ? up.world.clone().add(v) : v.clone(), turn, bind });
    return name;
  }
  /** Посредники получают номера после всех косточек, поэтому ищутся отдельно. */
  helper(name: string, joint: string, mode: HelperDef['mode'], k = 0.5): void {
    const j = this.def(joint); if (!j.parent) throw new Error(`HERO_HELPER_ROOT: у сустава «${joint}» нет родителя`);
    this.aides.set(name, this.helpers.length); this.helpers.push({ name, joint, parent: j.parent, mode, k, bind: j.bind });
  }
  private def(name: string): BoneDef { const i = this.byName.get(name); if (i === undefined) throw new Error(`HERO_BONE_UNKNOWN: нет косточки «${name}»`); return this.bones[i]; }
  index(name: string): number {
    const i = this.byName.get(name); if (i !== undefined) return i;
    const h = this.aides.get(name); if (h === undefined) throw new Error(`HERO_BONE_UNKNOWN: нет косточки «${name}»`);
    return this.bones.length + h;
  }
  world(name: string): THREE.Vector3 { return this.def(name).world; }
  /** Из исходной стойки в позу манекена вместе с суставом. */
  toBind(name: string): THREE.Matrix4 { const d = this.def(name); return d.bind.clone().multiply(new THREE.Matrix4().makeTranslation(-d.world.x, -d.world.y, -d.world.z)); }
  /** Объём, который отбрасывает угловую тень на соседей. Поле — в позе манекена. */
  solid(f: Field, box: THREE.Box3): void { this.solids.push({ f, box }); }

  /** Деталь в осях своего сустава. Отрицательный масштаб зеркалит. */
  add(g: THREE.BufferGeometry, look: Look, o: AddOptions): this { this.pieces.push({ g, look, o, m: this.place(o), glass: false }); return this; }
  /** Прозрачная деталь: metal у неё — плотность стекла. */
  glass(g: THREE.BufferGeometry, look: Look, o: AddOptions): this { this.pieces.push({ g, look, o, m: this.place(o), glass: true }); return this; }
  private place(o: AddOptions): THREE.Matrix4 {
    if (o.placed) return new THREE.Matrix4();
    const s = o.scale ?? 1, [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s, q = new THREE.Quaternion();
    if (o.rot) q.setFromEuler(new THREE.Euler(...o.rot));
    return new THREE.Matrix4().compose(new THREE.Vector3(...(o.at ?? [0, 0, 0])), q, new THREE.Vector3(sx, sy, sz)).premultiply(this.def(o.bone).bind);
  }

  /** Косточка для привязки: её номер и матрица из позы манекена в исходную стойку. */
  private joint(name: string): Joint {
    let j = this.joints.get(name);
    if (!j) { const h = this.helpers.find((x) => x.name === name); j = { i: this.index(name), e: this.toBind(h ? h.joint : name).invert().elements }; this.joints.set(name, j); }
    return j;
  }

  /** Склеить детали. Угловую тень отдельно считает occlude. */
  build(glass = false): THREE.BufferGeometry | null {
    const list = this.pieces.filter((p) => p.glass === glass);
    if (!list.length) return null;
    let nv = 0, ni = 0;
    for (const { g } of list) { const c = g.getAttribute('position').count; nv += c; ni += g.index ? g.index.count : c; }
    const out = new THREE.BufferGeometry(), make = (name: (typeof ATTRS)[number][0]) => { const k = ATTRS.find((x) => x[0] === name)![1], a = name === 'skinIndex' ? new Uint16Array(nv * k) : new Float32Array(nv * k); out.setAttribute(name, new THREE.BufferAttribute(a, k)); return a; };
    const [pos, nor, uv, col, surf, fab, aux, rest, ski, skw] = ATTRS.map(([n]) => make(n)), idx = new Uint32Array(ni), pins = new Uint8Array(nv), v = new THREE.Vector3(), r = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3(), one = new THREE.Matrix4();
    let bv = 0, bi = 0;
    for (const { g, look, o, m } of list) {
      const arr = (n: string) => g.getAttribute(n)?.array as ArrayLike<number> | undefined, P = arr('position')!, N = arr('normal')!, U = arr('uv'), F = arr('fab'), A = arr('fan'), hold = arr('pin'), print = arr('print'), ix = g.index?.array, count = P.length / 3, ic = ix ? ix.length : count;
      const e = m.elements, q = nm.getNormalMatrix(m).elements, home = this.joint(o.bone), rigid = !o.weigh && !o.skin, h = rigid ? one.fromArray(home.e).multiply(m).elements : home.e, flip = m.determinant() < 0;
      const paint = typeof look.color === 'string' ? null : look.color, kind = look.kind ?? 'plain', num = KIND[kind], rough = look.rough ?? 0.5, metal = look.metal ?? 0, glow = look.glow ?? 0, shade = o.shade ?? 1, crumple = look.crumple ?? 0; if (!paint) c.set(look.color as string);
      for (let i = 0; i < ic; i += 3) { const x = ix ? ix[i] : i, y = ix ? ix[i + 1] : i + 1, z = ix ? ix[i + 2] : i + 2; idx[bi + i] = bv + x; idx[bi + i + 1] = bv + (flip ? z : y); idx[bi + i + 2] = bv + (flip ? y : z); }
      for (let i = 0, k = bv * 3; i < count * 3; i += 3, k += 3) {
        const x = P[i], y = P[i + 1], z = P[i + 2], a = N[i], b = N[i + 1], d = N[i + 2], nx = q[0] * a + q[3] * b + q[6] * d, ny = q[1] * a + q[4] * b + q[7] * d, nz = q[2] * a + q[5] * b + q[8] * d, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
        if (rigid) { rest[k] = h[0] * x + h[4] * y + h[8] * z + h[12]; rest[k + 1] = h[1] * x + h[5] * y + h[9] * z + h[13]; rest[k + 2] = h[2] * x + h[6] * y + h[10] * z + h[14]; }
      }
      const [W, H] = F ? ONE : metric(pos, idx, bi, ic, bv, U, kind, o.turn ?? false), reg = o.region;
      for (let i = 0; i < count; i++) {
        const k = bv + i, k2 = k * 2, k3 = k * 3, k4 = k * 4; if (hold) pins[k] = hold[i]; else if (o.keep) pins[k] = 1;
        surf[k4] = rough; surf[k4 + 1] = metal; surf[k4 + 2] = glow; surf[k4 + 3] = num; aux[k2] = shade; aux[k2 + 1] = A ? A[i] : 0;
        if (rigid) { ski[k4] = home.i; skw[k4] = 1; if (paint) r.fromArray(rest, k3); } else {
          v.fromArray(pos, k3); const w = o.weigh ? o.weigh(v) : pair(o.skin!(at(home.e, v, r))); let sum = 0, x = 0, y = 0, z = 0;
          while (w.length > 8) { let low = 1; for (let j = 3; j < w.length; j += 2) if (w[j] < w[low]) low = j; w.splice(low - 1, 2); }
          for (let j = 1; j < w.length; j += 2) sum += w[j] as number;
          for (let j = 0, t = k4; j < w.length; j += 2, t++) { const b = this.joint(w[j] as string), p = (w[j + 1] as number) / sum; ski[t] = b.i; skw[t] = p; if (p > 0) { at(b.e, v, r); x += r.x * p; y += r.y * p; z += r.z * p; } }
          rest[k3] = x; rest[k3 + 1] = y; rest[k3 + 2] = z; r.set(x, y, z);
        }
        if (paint) paint(r, c); col[k3] = c.r; col[k3 + 1] = c.g; col[k3 + 2] = c.b;
        const uu = U ? U[i * 2] : 0, vv = U ? U[i * 2 + 1] : 0;
        if (F) { fab[k4] = F[i * 4]; fab[k4 + 1] = F[i * 4 + 1]; fab[k4 + 2] = F[i * 4 + 2]; fab[k4 + 3] = F[i * 4 + 3]; }
        else { fab[k4] = o.turn ? vv * H : uu * W; fab[k4 + 1] = o.turn ? uu * W : vv * H; fab[k4 + 2] = o.seam ? o.seam(uu, vv, W, H) : 1; fab[k4 + 3] = crumple; }
        if (print) { uv[k2] = print[i * 2]; uv[k2 + 1] = print[i * 2 + 1]; } else if (reg) { uv[k2] = reg.u0 + (reg.u1 - reg.u0) * uu; uv[k2 + 1] = reg.v0 + (reg.v1 - reg.v0) * vv; } else { uv[k2] = WHITE[0]; uv[k2 + 1] = WHITE[1]; }
      }
      bv += count; bi += ic;
    }
    out.setIndex(new THREE.BufferAttribute(idx, 1)); if (!glass) this.pins = pins;
    return out;
  }

  /** Угловая тень: насколько каждую точку теснят соседние объёмы (0 — открыта, 1 — в глубокой щели). */
  occlude(g: THREE.BufferGeometry): THREE.BufferGeometry {
    const p = g.getAttribute('position').array, n = g.getAttribute('normal').array, aux = g.getAttribute('aux').array as Float32Array, list = this.solids, m = list.length, c = new Float64Array(m * 11);
    list.forEach(({ f: { ball: b }, box }, i) => c.set([box.min.x, box.max.x, box.min.y, box.max.y, box.min.z, box.max.z, ...(b ? [b.x, b.y, b.z, b.k * b.k, b.r] : [0, 0, 0, 0, Infinity])], i * 11));
    const used = new Uint8Array(p.length / 3), ix = g.index?.array; if (ix) for (let i = 0; i < ix.length; i++) used[ix[i]] = 1;
    for (let i = 0, k = 0; i < p.length; i += 3, k += 2) {
      let sum = 0; if (aux[k] === 0 || !used[k / 2]) continue;
      for (const [h, w] of SHADE_STEPS) {
        const x = p[i] + n[i] * h, y = p[i + 1] + n[i + 1] * h, z = p[i + 2] + n[i + 2] * h; let d: number = h;
        for (let j = 0, o = 0; j < m; j++, o += 11) {
          if (x < c[o] - h || x > c[o + 1] + h || y < c[o + 2] - h || y > c[o + 3] + h || z < c[o + 4] - h || z > c[o + 5] + h) continue;
          const far = d + c[o + 10], a = x - c[o + 6], b = y - c[o + 7], e = z - c[o + 8]; if (far <= 0 || (a * a + b * b + e * e) * c[o + 9] >= far * far) continue;
          const q = list[j].f(x, y, z); if (q < d) d = q;
        }
        if (h === 0.09 && d > 0.089) break;
        sum += (1 - Math.max(-0.2, d) / h) * w;
      }
      aux[k] *= Math.min(0.92, Math.max(0, sum));
    }
    return g;
  }
}
const ONE = [1, 1] as const;
/** Точка p под матрицей e (жёсткой, без перспективы). */
const at = (e: ArrayLike<number>, p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 => { const { x, y, z } = p; return out.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); };
/** Замеры тени: расстояние от поверхности и доля. От дальнего к ближнему: если на девяти сантиметрах пусто, вблизи и подавно. */
const SHADE_STEPS = [[0.09, 0.42], [0.035, 0.36], [0.012, 0.3]] as const;
const pair = ([a, b, w]: readonly [string, string, number]): Weights => (w <= 0 ? [a, 1] : w >= 1 ? [b, 1] : [a, 1 - w, b, w]);

/** Размер развёртки детали в метрах: по нему фактура не растягивается. pos и idx — общая сетка, деталь начинается с bi и bv. */
function metric(pos: ArrayLike<number>, idx: ArrayLike<number>, bi: number, ic: number, bv: number, uv: ArrayLike<number> | undefined, kind: Kind, turn: boolean): readonly [number, number] {
  if (!uv) return [0.1, 0.1];
  let W = 0, H = 0, A = 0;
  for (let i = bi; i < bi + ic; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2], ua = (a - bv) * 2, ub = (b - bv) * 2, uc = (c - bv) * 2, u1 = uv[ub] - uv[ua], v1 = uv[ub + 1] - uv[ua + 1], u2 = uv[uc] - uv[ua], v2 = uv[uc + 1] - uv[ua + 1], det = Math.abs(u1 * v2 - u2 * v1); if (det < 1e-9) continue;
    const x = pos[a * 3], y = pos[a * 3 + 1], z = pos[a * 3 + 2], ax = pos[b * 3] - x, ay = pos[b * 3 + 1] - y, az = pos[b * 3 + 2] - z, bx = pos[c * 3] - x, by = pos[c * 3 + 1] - y, bz = pos[c * 3 + 2] - z, area = len(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); if (area < 1e-10) continue;
    W += (len(ax * v2 - bx * v1, ay * v2 - by * v1, az * v2 - bz * v1) / det) * area; H += (len(bx * u1 - ax * u2, by * u1 - ay * u2, bz * u1 - az * u2) / det) * area; A += area;
  }
  if (A === 0) return [0.1, 0.1];
  W /= A; H /= A;
  const s = PERIOD[kind];
  if (s) { if (turn) H = Math.max(1, Math.round(H / s)) * s; else W = Math.max(1, Math.round(W / s)) * s; }
  return [W, H];
}
const len = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);

export const JOINTS: readonly JointName[] = [
  'hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'handL', 'shoulderR', 'elbowR', 'handR',
  'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR',
];
