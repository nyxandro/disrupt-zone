/**
 * Сборка предмета: детали сразу запекаются в несколько мешей по материалам, геометрия кэшируется
 * по виду и варианту. Все цвета лежат в одной текстуре-палитре, поэтому любые предметы склеиваются
 * в единицы вызовов отрисовки, а вертикальный градиент палитры даёт бесплатное затенение у пола.
 */
import * as THREE from 'three';
import { canvasTexture, glow, mat } from '../../gfx/kit';
import * as F from './forms';

export type Finish = 'plastic' | 'soft' | 'gloss' | 'metal' | 'leaf';
export interface Region { mat: THREE.Material; u0: number; v0: number; u1: number; v1: number }
type R3 = readonly [number, number, number];
export interface PartOptions {
  /** Поворот в радианах. */
  r?: R3;
  /** Масштаб. */
  s?: R3;
  f?: Finish;
  /** Фаска. */
  c?: number;
  seg?: number;
}

/** Цветов хватает на все карты и уровни подряд: палитра одна до конца страницы. Шире 2048 текстуру обещает не каждая видеокарта. */
const COLORS = 2048, SHADES = 32;
let paletteCtx: CanvasRenderingContext2D | undefined;
const palette = canvasTexture(COLORS, SHADES, (g) => { paletteCtx = g; }, true);
palette.generateMipmaps = false;
palette.minFilter = palette.magFilter = THREE.LinearFilter;
palette.anisotropy = 1;

const columns = new Map<string, number>();
const tmpColor = new THREE.Color();
function column(color: string): number {
  let i = columns.get(color);
  if (i === undefined) {
    i = columns.size;
    if (i >= COLORS) throw new Error(`PROP_PALETTE_FULL: в палитре предметов уже ${COLORS} цветов, лишний — ${color}`);
    columns.set(color, i);
    tmpColor.set(color).convertLinearToSRGB();
    for (let y = 0; y < SHADES; y++) {
      const v = 1 - y / (SHADES - 1), k = 0.42 + 0.58 * v, cool = 1 - v;
      const c = (x: number, tint: number) => Math.round(255 * Math.min(1, x * (k + cool * tint)));
      paletteCtx!.fillStyle = `rgb(${c(tmpColor.r, 0)},${c(tmpColor.g, -0.04)},${c(tmpColor.b, 0.16)})`;
      paletteCtx!.fillRect(i, y, 1, 1);
    }
    palette.needsUpdate = true;
  }
  return i;
}

export const FINISH: Record<Finish, THREE.Material> = {
  plastic: mat('#ffffff', { map: palette, rough: 0.5 }),
  soft: mat('#ffffff', { map: palette, rough: 0.92 }),
  gloss: mat('#ffffff', { map: palette, rough: 0.18 }),
  metal: mat('#ffffff', { map: palette, rough: 0.3, metal: 0.62 }),
  leaf: mat('#ffffff', { map: palette, rough: 0.6, side: THREE.DoubleSide }),
};

/**
 * Как деталь ведёт себя при поломке. Без метки роль выбирает разбор (client/world/details.ts) по размеру и месту.
 * door — отлетает на втором этапе вместе с ручками и наклейками, на первом может распахнуться; loose — мелочь, слетает первой;
 * part — отваливается целиком на втором этапе; frame — каркас: колется и держится до конца;
 * glued — держится за соседнюю деталь и падает только вместе с ней.
 */
export type Role = 'door' | 'loose' | 'part' | 'frame' | 'glued';
export interface RoleOptions {
  /** На каком этапе слетает: если не так, как обычно у этой роли. */
  at?: 1 | 2 | 3;
  /** За дверцей настоящее нутро: рисовать под ней полость не нужно. */
  open?: true;
  /** Ящик выезжает вперёд, а не распахивается. */
  slide?: true;
  /** Что нарисовать в полости под дверцей; без указания — по веществу предмета: у мебели полки, у техники платы. */
  inside?: 'shelves' | 'tech' | 'empty';
  /** Каркас живой или цельный: не трескается и не осыпается, слетает только то, что на нём. */
  whole?: true;
}
/** Деталь модели: её отрезок в общем буфере mesh. unit — вместе с кем сделана: у деталей одного вложенного блока номер общий. */
export interface Part { mesh: number; v0: number; verts: number; i0: number; indices: number; unit: number; role: Role | null; o: RoleOptions }
/** Модель вида и варианта: из каких деталей сложена. По ней предмет разбирается на части. */
export interface Model { key: string; baked: Baked[]; parts: Part[] }

interface Bucket { pos: number[]; nor: number[]; uv: number[]; idx: number[]; shadow: boolean }
export interface Baked { geometry: THREE.BufferGeometry; material: THREE.Material; shadow: boolean }

const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), T = new THREE.Vector3();
const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

const NONE: RoleOptions = {};

export class Builder {
  private buckets = new Map<THREE.Material, Bucket>();
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  readonly parts: Part[] = [];
  private units = 0;
  /** Номер нынешнего вложенного блока; 0 — деталь сама по себе. */
  private unit = 0;
  private mark: { role: Role; o: RoleOptions } | null = null;
  /** height — рост предмета, base — яркость у самого пола (1 отключает затенение). */
  constructor(private height: number, private base = 0.45) {}

  /** Вложенная система координат: всё, что добавлено внутри, сдвинуто и повёрнуто. */
  in(x: number, y: number, z: number, r: R3, fn: () => void, s = 1): void {
    const m = new THREE.Matrix4().compose(T.set(x, y, z), Q.setFromEuler(E.set(...r)), S.setScalar(s));
    const outer = this.unit;
    if (!this.mark) this.unit = ++this.units;
    this.stack.push(m.premultiply(this.stack.at(-1)!)); fn(); this.stack.pop();
    this.unit = outer;
  }

  /** Всё, что добавлено внутри, — одна деталь с такой ролью при поломке: b.as('door', () => { … }). */
  as(role: Role, fn: () => void, o: RoleOptions = {}): this {
    const outer = this.unit, mark = this.mark;
    this.unit = ++this.units; this.mark = { role, o };
    fn();
    this.unit = outer; this.mark = mark;
    return this;
  }

  private put(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, o: PartOptions, shadow: boolean, uv: (i: number, y: number, ny: number) => [number, number]): this {
    let b = this.buckets.get(m);
    if (!b) this.buckets.set(m, (b = { pos: [], nor: [], uv: [], idx: [], shadow }));
    M.compose(T.set(x, y, z), Q.setFromEuler(E.set(...(o.r ?? [0, 0, 0]))), S.set(...(o.s ?? [1, 1, 1]))).premultiply(this.stack.at(-1)!);
    NM.getNormalMatrix(M);
    const P = g.attributes.position!, N = g.attributes.normal!, base = b.pos.length / 3, from = b.idx.length;
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i).applyMatrix4(M); b.pos.push(V.x, V.y, V.z); const wy = V.y;
      V.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); b.nor.push(V.x, V.y, V.z);
      b.uv.push(...uv(i, wy, V.y));
    }
    const flip = M.determinant() < 0, I = g.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const a = I ? I.getX(i) : i, c = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2;
      if (flip) b.idx.push(base + a, base + d, base + c); else b.idx.push(base + a, base + c, base + d);
    }
    this.parts.push({ mesh: [...this.buckets.keys()].indexOf(m), v0: base, verts: P.count, i0: from, indices: n, unit: this.unit || ++this.units, role: this.mark?.role ?? null, o: this.mark?.o ?? NONE });
    return this;
  }

  /** Любая форма цветом из палитры. */
  add(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, o: PartOptions = {}): this {
    const u = (column(color) + 0.5) / COLORS, reach = Math.min(0.9, this.height * 0.75);
    return this.put(g, FINISH[o.f ?? 'plastic'], x, y, z, o, true, (_i, wy, ny) => {
      let s = this.base + (1 - this.base) * smooth(wy / reach);
      if (ny < -0.3) s *= 0.55;
      return [u, (0.5 + s * (SHADES - 1)) / SHADES];
    });
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, o: PartOptions = {}) { return this.add(F.box(w, h, d, o.c), color, x, y, z, o); }
  cyl(rt: number, rb: number, h: number, color: string, x: number, y: number, z: number, o: PartOptions = {}) { return this.add(F.cyl(rt, rb, h, o.seg, o.c), color, x, y, z, o); }
  plate(w: number, h: number, d: number, r: number, color: string, x: number, y: number, z: number, o: PartOptions = {}) { return this.add(F.plate(w, h, d, r, o.seg, o.c), color, x, y, z, o); }
  puff(w: number, h: number, d: number, color: string, x: number, y: number, z: number, o: PartOptions & { p?: number } = {}) { return this.add(F.puff(w, h, d, o.p, o.seg), color, x, y, z, o); }
  tube(pts: readonly R3[], r: number, color: string, o: PartOptions & { rad?: number; closed?: boolean } = {}) { return this.add(F.tube(pts, r, o.seg, o.rad, o.closed), color, 0, 0, 0, o); }

  /** Светящаяся деталь. */
  lamp(g: THREE.BufferGeometry, color: string, k: number, x = 0, y = 0, z = 0, o: PartOptions = {}): this {
    return this.put(g, glow(color, k), x, y, z, o, false, () => [0, 0]);
  }
  /** Деталь произвольным материалом: стекло, вода. */
  raw(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, o: PartOptions = {}): this {
    return this.put(g, m, x, y, z, o, false, () => [0, 0]);
  }
  /** Картинка из текстуры на прямоугольнике лицом в +Z. */
  pic(w: number, h: number, reg: Region, x = 0, y = 0, z = 0, o: PartOptions = {}): this {
    return this.art(F.quad(w, h), reg, x, y, z, o);
  }
  /** То же на форме со своей развёрткой 0..1. */
  art(g: THREE.BufferGeometry, reg: Region, x = 0, y = 0, z = 0, o: PartOptions = {}): this {
    const uv = g.attributes.uv!;
    return this.put(g, reg.mat, x, y, z, o, false, (i) => [reg.u0 + (reg.u1 - reg.u0) * uv.getX(i), reg.v0 + (reg.v1 - reg.v0) * uv.getY(i)]);
  }

  bake(): Baked[] {
    return [...this.buckets].map(([material, b]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setIndex(b.idx);
      return { geometry: g, material, shadow: b.shadow };
    });
  }
}

/** Новый Object3D поверх запечённых мешей: геометрия и материалы общие для всех копий. */
export function instantiate(parts: readonly Baked[]): THREE.Group {
  const g = new THREE.Group();
  for (const p of parts) {
    const m = new THREE.Mesh(p.geometry, p.material);
    m.castShadow = p.shadow; m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

const panes = new Map<string, THREE.MeshStandardMaterial>();
/** Стекло и вода. Глубину не пишут: иначе бутыль, нарисованная раньше, прятала бы воду и пузыри внутри себя. */
export function glass(color: string, opacity: number, rough = 0.08): THREE.MeshStandardMaterial {
  const key = `${color}|${opacity}|${rough}`;
  let m = panes.get(key);
  if (!m) { m = mat(color, { opacity, rough }).clone(); m.depthWrite = false; panes.set(key, m); }
  return m;
}

/** Номер варианта из данных карты: любое целое сворачивается в 0..n-1. */
export const pick = (variant: number, n: number) => ((Math.trunc(variant) % n) + n) % n;

/** Повторяемая «случайность» для раскладки мелочи. */
export function seeded(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}

/** Пометка движущейся детали: мир не склеивает такие меши. */
export function dynamic<T extends THREE.Object3D>(o: T): T { o.userData.dynamic = true; return o; }
