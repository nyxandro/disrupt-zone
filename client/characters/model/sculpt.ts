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
}
export interface BoneDef { name: string; parent: string | null; at: THREE.Vector3; world: THREE.Vector3; turn: THREE.Quaternion; bind: THREE.Matrix4 }
/** Косточка-посредник: не в сцене, считается из настоящих суставов перед самым кадром. */
export interface HelperDef { name: string; joint: string; parent: string; mode: 'part' | 'bend' | 'swing' | 'twist'; k: number; bind: THREE.Matrix4 }

interface Piece { g: THREE.BufferGeometry; look: Look; o: AddOptions; m: THREE.Matrix4; glass: boolean }
interface Solid { f: Field; box: THREE.Box3 }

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

  build(glass = false): THREE.BufferGeometry | null {
    const list = this.pieces.filter((p) => p.glass === glass);
    if (!list.length) return null;
    let nv = 0, ni = 0;
    for (const { g } of list) { const c = g.getAttribute('position').count; nv += c; ni += g.index ? g.index.count : c; }
    const a = Object.fromEntries(ATTRS.map(([n, k]) => [n, n === 'skinIndex' ? new Uint16Array(nv * k) : new Float32Array(nv * k)])) as Record<(typeof ATTRS)[number][0], Float32Array>;
    const idx = new Uint32Array(ni), v = new THREE.Vector3(), n = new THREE.Vector3(), r = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3();
    const unbind = new Map<string, THREE.Matrix4>(), back = (name: string) => { let m = unbind.get(name); if (!m) { const h = this.helpers.find((x) => x.name === name); m = this.toBind(h ? h.joint : name).invert(); unbind.set(name, m); } return m; };
    const pins = new Uint8Array(nv); let bv = 0, bi = 0;
    for (const { g, look, o, m } of list) {
      const p = g.getAttribute('position'), pn = g.getAttribute('normal'), pu = g.getAttribute('uv'), pf = g.getAttribute('fab'), pa = g.getAttribute('fan'), hold = g.getAttribute('pin'), count = p.count;
      nm.getNormalMatrix(m);
      const flat = typeof look.color === 'string' ? c.set(look.color).clone() : null, kind = look.kind ?? 'plain', [W, H] = pf ? [1, 1] : metric(g, m, kind, o.turn ?? false);
      const surf = [look.rough ?? 0.5, look.metal ?? 0, look.glow ?? 0, KIND[kind]];
      for (let i = 0; i < count; i++) {
        const k = bv + i; if (hold) pins[k] = hold.getX(i);
        v.fromBufferAttribute(p, i).applyMatrix4(m); v.toArray(a.position, k * 3);
        n.fromBufferAttribute(pn, i).applyMatrix3(nm).normalize().toArray(a.normal, k * 3);
        a.surf.set(surf, k * 4); a.aux[k * 2] = this.shade(v, n) * (o.shade ?? 1); a.aux[k * 2 + 1] = pa ? pa.getX(i) : 0;
        const w: Weights = o.weigh ? o.weigh(v) : o.skin ? pair(o.skin(r.copy(v).applyMatrix4(back(o.bone)))) : [o.bone, 1];
        r.set(0, 0, 0); let sum = 0;
        while (w.length > 8) { let low = 1; for (let j = 3; j < w.length; j += 2) if (w[j] < w[low]) low = j; w.splice(low - 1, 2); }
        for (let j = 1; j < w.length; j += 2) sum += w[j] as number;
        for (let j = 0; j < w.length; j += 2) { const name = w[j] as string, q = (w[j + 1] as number) / sum; a.skinIndex[k * 4 + j / 2] = this.index(name); a.skinWeight[k * 4 + j / 2] = q; if (q > 0) r.addScaledVector(t.copy(v).applyMatrix4(back(name)), q); }
        r.toArray(a.rest, k * 3);
        if (flat) flat.toArray(a.color, k * 3); else { (look.color as (p: THREE.Vector3, out: THREE.Color) => void)(r, c); c.toArray(a.color, k * 3); }
        const uu = pu ? pu.getX(i) : 0, vv = pu ? pu.getY(i) : 0;
        if (pf) a.fab.set([pf.getX(i), pf.getY(i), pf.getZ(i), pf.getW(i)], k * 4);
        else a.fab.set([o.turn ? vv * H : uu * W, o.turn ? uu * W : vv * H, o.seam ? o.seam(uu, vv, W, H) : 1, look.crumple ?? 0], k * 4);
        const at = g.getAttribute('print');
        if (at) a.uv.set([at.getX(i), at.getY(i)], k * 2);
        else if (o.region) { const q = o.region; a.uv.set([q.u0 + (q.u1 - q.u0) * uu, q.v0 + (q.v1 - q.v0) * vv], k * 2); } else a.uv.set(WHITE, k * 2);
      }
      const flip = m.determinant() < 0, ic = g.index ? g.index.count : count;
      for (let i = 0; i < ic; i += 3) {
        const x = g.index ? g.index.getX(i) : i, y = g.index ? g.index.getX(i + 1) : i + 1, z = g.index ? g.index.getX(i + 2) : i + 2;
        idx[bi + i] = bv + x; idx[bi + i + 1] = bv + (flip ? z : y); idx[bi + i + 2] = bv + (flip ? y : z);
      }
      bv += count; bi += ic;
    }
    const out = new THREE.BufferGeometry();
    for (const [name, k] of ATTRS) out.setAttribute(name, new THREE.BufferAttribute(a[name], k));
    out.setIndex(new THREE.BufferAttribute(idx, 1)); if (!glass) this.pins = pins;
    return out;
  }

  /** Насколько точку теснят соседние объёмы: 0 — открыта, 1 — в глубокой щели. */
  private shade(p: THREE.Vector3, n: THREE.Vector3): number {
    let k = 0;
    for (const [h, w] of SHADE_STEPS) {
      const x = p.x + n.x * h, y = p.y + n.y * h, z = p.z + n.z * h; let d: number = h;
      for (const s of this.solids) { const b = s.box; if (x < b.min.x - h || x > b.max.x + h || y < b.min.y - h || y > b.max.y + h || z < b.min.z - h || z > b.max.z + h) continue; d = Math.min(d, s.f(x, y, z)); }
      k += (1 - Math.max(-0.2, d) / h) * w;
    }
    return Math.min(0.92, Math.max(0, k));
  }
}
const SHADE_STEPS = [[0.012, 0.3], [0.035, 0.36], [0.09, 0.42]] as const;
const pair = ([a, b, w]: readonly [string, string, number]): Weights => (w <= 0 ? [a, 1] : w >= 1 ? [b, 1] : [a, 1 - w, b, w]);

/** Размер развёртки детали в метрах: по нему фактура не растягивается. */
function metric(g: THREE.BufferGeometry, m: THREE.Matrix4, kind: Kind, turn: boolean): [number, number] {
  const p = g.getAttribute('position'), uv = g.getAttribute('uv'), n = g.index ? g.index.count : p.count;
  if (!uv) return [0.1, 0.1];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = v[1], e2 = v[2], q = new THREE.Vector3();
  let W = 0, H = 0, A = 0;
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => (g.index ? g.index.getX(i + j) : i + j));
    [a, b, c].forEach((k, j) => v[j].fromBufferAttribute(p, k).applyMatrix4(m)); e1.sub(v[0]); e2.sub(v[0]);
    const u1 = uv.getX(b) - uv.getX(a), v1 = uv.getY(b) - uv.getY(a), u2 = uv.getX(c) - uv.getX(a), v2 = uv.getY(c) - uv.getY(a), det = u1 * v2 - u2 * v1, area = q.crossVectors(e1, e2).length();
    if (Math.abs(det) < 1e-9 || area < 1e-10) continue;
    W += (q.copy(e1).multiplyScalar(v2).addScaledVector(e2, -v1).length() / Math.abs(det)) * area; H += (q.copy(e2).multiplyScalar(u1).addScaledVector(e1, -u2).length() / Math.abs(det)) * area; A += area;
  }
  if (A === 0) return [0.1, 0.1];
  W /= A; H /= A;
  const s = PERIOD[kind];
  if (s) { if (turn) H = Math.max(1, Math.round(H / s)) * s; else W = Math.max(1, Math.round(W / s)) * s; }
  return [W, H];
}

export const JOINTS: readonly JointName[] = [
  'hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'handL', 'shoulderR', 'elbowR', 'handR',
  'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR',
];
