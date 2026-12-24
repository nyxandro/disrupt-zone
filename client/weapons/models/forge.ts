/**
 * Кузница: собирает много мелких деталей в один меш с общим материалом.
 * Цвет, шероховатость, металл, свечение, фактура и затенение лежат в вершинах, картинки — в общем атласе,
 * поэтому целое оружие рисуется за несколько вызовов. Формы — в shapes.ts, материал — в uber.ts,
 * фактуры — в detail.ts, готовые узлы (винты, разъёмы, вентиляторы, кабели) — в hardware.ts.
 */
import * as THREE from 'three';
import { cellRect, subRect, BLANK_UV, type Cell } from './atlas';
import { TEX, type Tex } from './detail';
import { occlusion } from './shade';
import { bevelBox, blades, drum, hose, latheZ, loft, prism, ring, roundRect, slab, torus, turned, type BladeOpt, type Contour, type HoseOpt, type PrismOpt, type Section } from './shapes';
import { CLEAR, FX, uber } from './uber';

export { FX, lensGlass, ownUber, setForgeTime, uber, type UberMaterial, type UberUniforms } from './uber';
export { bevelBox, blades, blob, bundle, circle, drum, fillet, gear, hose, latheZ, loft, prism, ring, roundRect, slab, torus, turned } from './shapes';
export type { BladeOpt, Contour, HoseOpt, PrismOpt, Section } from './shapes';
export type { Tex } from './detail';

export interface Opt {
  rx?: number; ry?: number; rz?: number;
  sx?: number; sy?: number; sz?: number;
  rough?: number; metal?: number; glow?: number;
  /** Картинка из атласа, натянутая на UV детали. */
  cell?: Cell;
  /** Прозрачные места картинки не рисовать вовсе; у decal включено. */
  clear?: boolean;
  /** Кусок картинки: столбец, ряд (сверху), столбцов, рядов. */
  sub?: readonly [number, number, number, number];
  /** Фактура поверхности; по умолчанию металл шлифован, остальное — литой пластик, светящееся гладко. */
  tex?: Tex;
  /** Сила фактуры и крупность её рисунка: 1 — обычные. */
  texK?: number; texS?: number;
  /** Потёртость кромок 0..1; по умолчанию лёгкая. У проводов, шаров и прутков её нет. */
  wear?: number;
  /** Затенение 0..1 вместо посчитанного при сборке: для деталей, которые утоплены в другом меше. */
  ao?: number;
  /** Затенение по месту вершины, если нужен свой переход света в глубину. */
  shade?: (p: THREE.Vector3) => number;
  /** Поправка цвета по месту вершины: копоть, цвета побежалости, переход краски. */
  tint?: (p: THREE.Vector3, c: THREE.Color) => void;
  /** Сегменты скругления у box: 1 — дёшево, 2–3 — для крупного у самого глаза. */
  seg?: number;
  /** Фаза радуги по месту вершины. */
  phase?: (p: THREE.Vector3) => number;
  /** UV детали уже указывают в атлас; отрицательные — «без картинки». */
  rawUv?: boolean;
  /** Привязка к костям: две кости и доля второй. Точка — в позе привязки. */
  skin?: (p: THREE.Vector3) => readonly [number, number, number];
}

/** Место узла: углы или направление лица, масштаб, зеркало по X. */
export interface Spot { rx?: number; ry?: number; rz?: number; dir?: readonly [number, number, number]; s?: number; flip?: boolean }
const FACE = new THREE.Vector3(0, 0, 1);
const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const L = [0, 0, 0], AXES = [[0, 1, 2], [1, 0, 2], [2, 0, 1]] as const;
/** Самая длинная сторона детали — первой: вдоль неё идёт шлифовка. */
function longest(g: THREE.BufferGeometry, o: Opt) {
  g.computeBoundingBox(); const b = g.boundingBox!, x = (b.max.x - b.min.x) * Math.abs(o.sx ?? 1), y = (b.max.y - b.min.y) * Math.abs(o.sy ?? 1), z = (b.max.z - b.min.z) * Math.abs(o.sz ?? 1);
  return z >= x && z >= y ? AXES[2] : y > x ? AXES[1] : AXES[0];
}
const P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), CT = new THREE.Color();

export const METAL: Opt = { rough: 0.28, metal: 0.85 };
export const GOLD: Opt = { rough: 0.22, metal: 0.9 };
export const RUBBER: Opt = { rough: 0.85 };
/** Готовые поверхности для новых моделей. */
export const STEEL: Opt = { rough: 0.3, metal: 0.95, tex: 'brushed' };
export const COPPER: Opt = { rough: 0.24, metal: 1, tex: 'brushed', texK: 0.6 };
/** Анодированный или крашеный металл. */
export const ANOD: Opt = { rough: 0.42, metal: 0.6, tex: 'cast', texK: 0.4, wear: 0.6 };
export const CARBON: Opt = { rough: 0.3, metal: 0.35, tex: 'carbon' };
/** Мягкая накладка на рукоять. */
export const SOFT: Opt = { rough: 0.78, tex: 'stipple', wear: 0.12 };
/** Дно щелей и отверстий: чернота, которую не берёт блик. */
export const VOID: Opt = { rough: 1, tex: 'none', ao: 1 };

export class Forge {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = [];
  private col: number[] = []; private mat: number[] = []; private idx: number[] = [];
  private surf: number[] = []; private loc: number[] = [];
  private si: number[] = []; private sw: number[] = [];
  /** Дополнительное преобразование поверх места детали: так детали пальцев кладутся в систему их кости. */
  pre: THREE.Matrix4 | null = null;

  add(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, o: Opt = {}): this {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    if (this.pre) M.premultiply(this.pre);
    N.getNormalMatrix(M);
    C.set(color);
    const p = g.getAttribute('position'), nn = g.getAttribute('normal'), t = g.getAttribute('uv');
    const base = this.pos.length / 3;
    const rect = o.cell ? (o.sub ? subRect(o.cell, ...o.sub) : cellRect(o.cell)) : null;
    const rough = o.rough ?? 0.5, metal = o.metal ?? 0, glow = o.glow ?? 0;
    const tex = TEX[o.tex ?? (o.skin || (glow > 0 && glow < FX.engrave) ? 'none' : metal >= 0.5 ? 'brushed' : 'grain')];
    const power = tex.k * (o.texK ?? 1), wear = o.wear ?? 0.45, shade = o.ao ?? -1;
    // Фактура ложится по самой детали: у точёных и гнутых — по развёртке, у остальных — вдоль длинной стороны.
    const layer = tex.layer + (o.clear ? CLEAR : 0), loc = tex.layer ? g.getAttribute('loc') : undefined, per = (o.texS ?? 1) * tex.tile, axis = g.userData.axis as number;
    const wrap = loc ? Math.max(1, Math.round(((g.userData.around as number) * Math.abs(o.sx ?? 1)) / per)) / (g.userData.around as number) : 0, k0 = loc && axis === 0 ? wrap : 1 / per, k1 = loc && axis === 1 ? wrap : 1 / per;
    const order = tex.layer && !loc ? longest(g, o) : AXES[0];
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M);
      this.pos.push(V.x, V.y, V.z);
      if (loc) this.loc.push(loc.getX(i) * k0, loc.getY(i) * k1, 0);
      else { L[0] = p.getX(i) * (o.sx ?? 1); L[1] = p.getY(i) * (o.sy ?? 1); L[2] = p.getZ(i) * (o.sz ?? 1); this.loc.push(L[order[0]] / per, L[order[1]] / per, L[order[2]] / per); }
      this.surf.push(layer, power, wear, o.shade ? o.shade(V) : shade);
      if (o.skin) { const [a, b, w] = o.skin(V); this.si.push(a, b, 0, 0); this.sw.push(1 - w, w, 0, 0); }
      this.mat.push(o.phase ? o.phase(V) : rough, metal, glow);
      V.fromBufferAttribute(nn, i).applyMatrix3(N).normalize();
      this.nor.push(V.x, V.y, V.z);
      if (o.rawUv && t && t.getX(i) >= 0) this.uv.push(t.getX(i), t.getY(i));
      else if (rect && t) this.uv.push(rect[0] + (rect[2] - rect[0]) * t.getX(i), rect[1] + (rect[3] - rect[1]) * t.getY(i));
      else this.uv.push(BLANK_UV[0], BLANK_UV[1]);
      if (o.tint) { V.fromArray(this.pos, this.pos.length - 3); o.tint(V, CT.copy(C)); this.col.push(CT.r, CT.g, CT.b); } else this.col.push(C.r, C.g, C.b);
    }
    const flip = M.determinant() < 0;
    const n = g.index ? g.index.count : p.count;
    const at = (i: number) => base + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < n; i += 3) flip ? this.idx.push(at(i), at(i + 2), at(i + 1)) : this.idx.push(at(i), at(i + 1), at(i + 2));
    return this;
  }
  /**
   * Узел целиком: всё, что сделано внутри make, лепится у начала координат и встаёт на место с поворотом и масштабом.
   * dir — куда развернуть ось +Z узла (вместо углов). Можно вкладывать.
   */
  at(x: number, y: number, z: number, o: Spot, make: (f: this) => void): this {
    const was = this.pre, q = new THREE.Quaternion(), s = o.s ?? 1;
    if (o.dir) q.setFromUnitVectors(FACE, new THREE.Vector3(...o.dir).normalize()); else q.setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    if (o.dir && o.rz) q.multiply(new THREE.Quaternion().setFromAxisAngle(FACE, o.rz));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(o.flip ? -s : s, s, s));
    this.pre = was ? was.clone().multiply(m) : m;
    try { make(this); } finally { this.pre = was; }
    return this;
  }
  box(w: number, h: number, d: number, r: number, color: string, x = 0, y = 0, z = 0, o?: Opt) { return this.add(bevelBox(w, h, d, r, o?.seg), color, x, y, z, o); }
  /** Диск или труба вдоль Z с мягкими кромками. */
  drum(r: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 16, bevel = Math.min(r, h) * 0.18) { return this.add(drum(r, r, h, bevel, seg), color, x, y, z, o); }
  /** Простой цилиндр вдоль Z без фаски: для мелочи и стволов. */
  rod(r: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 7) { return this.add(new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2), color, x, y, z, { wear: 0, ...o }); }
  cone(r0: number, r1: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 14, bevel = Math.min(r0, r1, h) * 0.15) { return this.add(drum(r0, r1, h, bevel, seg), color, x, y, z, o); }
  /** Кольцо вокруг оси Z с овальным сечением. */
  ring(ro: number, ri: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 20, sides = 6) { return this.add(ring(ro, ri, h, seg, sides), color, x, y, z, { wear: 0.15, ...o }); }
  ball(r: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 10) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), color, x, y, z, { wear: 0, ...o }); }
  tube(pts: number[][], r: number, color: string, o?: Opt, seg = 14, rad = 6, closed = false) { return this.add(hose(pts, r, { seg, rad, closed }), color, 0, 0, 0, { wear: 0, ...o }); }
  /** Тело вращения вокруг Z: пары [радиус, z] от заднего конца к переднему. Профиль сглажен целиком; точёные детали с рёбрами — turned. */
  lathe(profile: number[][], color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 16) { return this.add(latheZ(profile, seg), color, x, y, z, o); }
  /** Плоская фигура в плоскости YZ, выдавленная по X: приклады, скобы, плавники. Точки [z, y]. */
  slab(pts: number[][], depth: number, bevel: number, color: string, x = 0, y = 0, z = 0, o?: Opt & { holes?: number[][][] }) { return this.add(slab(pts, depth, bevel, o?.seg, o?.holes), color, x, y, z, o); }
  /**
   * Картинка из атласа; без поворота смотрит в +Z. Прозрачные места не рисуются, под ними видна сама деталь;
   * under — её цвет: он нужен полупрозрачным краям букв и гравировке. clear: false — залить фон цветом under.
   */
  decal(cell: Cell, w: number, h: number, under: string, x: number, y: number, z: number, o: Opt = {}) { return this.add(new THREE.PlaneGeometry(w, h), under, x, y, z, { clear: true, ...o, cell }); }

  // ── Чистовая работа ──
  /** Пластина по контуру в плоскости XY, толщина по Z: вырезы, скруглённые кромки. Контур — fillet, roundRect, circle, gear. */
  prism(contour: Contour, depth: number, color: string, x = 0, y = 0, z = 0, o: Opt & PrismOpt = {}) { return this.add(prism(contour, depth, o), color, x, y, z, o); }
  /** Плашка со скруглёнными углами: w×h в плоскости XY, толщина d. */
  plate(w: number, h: number, d: number, corner: number, color: string, x = 0, y = 0, z = 0, o: Opt & PrismOpt & { round?: number } = {}) { return this.add(prism(roundRect(w, h, corner, o.round ?? 3), d, { bevel: Math.min(d * 0.3, 0.0015), ...o }), color, x, y, z, o); }
  /** Точёная деталь вокруг Z: резкие рёбра остаются резкими. Профиль [радиус, z] от +Z к −Z. */
  turned(profile: number[][], color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 24) { return this.add(turned(profile, seg), color, x, y, z, o); }
  /** Круглый бублик: ободки, уплотнители, подсветка. */
  torus(R: number, r: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 32, sides = 8) { return this.add(torus(R, r, seg, sides), color, x, y, z, { wear: 0, ...o }); }
  /** Шланг, провод, трубка: r — радиус или функция от доли длины. */
  hose(pts: number[][], r: number | ((t: number) => number), color: string, o: Opt & Omit<HoseOpt, 'seg'> = {}, seg = 20) { return this.add(hose(pts, r, { ...o, seg }), color, 0, 0, 0, { wear: 0, ...o }); }
  /** Литая форма через сечения вдоль Z. */
  loft(sec: Section[], color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 16) { return this.add(loft(sec, seg), color, x, y, z, o); }
  /** Лопасти вокруг Z. */
  blades(b: BladeOpt, color: string, x = 0, y = 0, z = 0, o?: Opt) { return this.add(blades(b), color, x, y, z, o); }
  /**
   * Стык панелей: тонкая тёмная канавка с настоящими стенками света. Ломаная из точек на плоской поверхности,
   * up — её нормаль, w — ширина. Лежит на 0.2 мм выше поверхности.
   */
  groove(pts: number[][], up: readonly [number, number, number], w: number, color: string, o: Opt = {}) {
    const g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], idx: number[] = [], [ux, uy, uz] = up, lift = 0.0002;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], s = [d[1] * uz - d[2] * uy, d[2] * ux - d[0] * uz, d[0] * uy - d[1] * ux], at = pos.length / 3;
      // Левая половина смотрит вправо, правая — влево: свет сам рисует канавку.
      for (const side of [-1, 1]) for (const p of [a, b]) for (const e of [side, 0]) { for (let k = 0; k < 3; k++) { pos.push(p[k] + s[k] * e * w * 0.5 + up[k] * lift); nor.push(up[k] * 0.6 - s[k] * side * 0.8); } }
      idx.push(at, at + 1, at + 3, at, at + 3, at + 2, at + 4, at + 6, at + 7, at + 4, at + 7, at + 5);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return this.add(g, color, 0, 0, 0, { tex: 'none', ao: 0.8, rough: 0.7, ...o });
  }

  get triangles() { return this.idx.length / 3; }

  /** Рука сужается к локтю сильнее, чем в жизни: у самого глаза предплечье иначе кажется бревном. */
  private slim() {
    for (let i = 0; i < this.si.length; i += 4) {
      if (this.si[i] > 1) continue;
      const p = (i / 4) * 3, k = 1 - 0.24 * Math.min(1, Math.max(0, (this.pos[p + 2] - 0.04) / 0.2));
      this.pos[p] *= k; this.pos[p + 1] *= k;
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 3));
    // Гнутым рукам затенение не считаем: в позе привязки пальцы лежат не там, где окажутся.
    if (this.si.length) { for (let i = 3; i < this.surf.length; i += 4) this.surf[i] = Math.max(0, this.surf[i]); }
    else { const r = occlusion(this.pos, this.nor, this.idx, this.surf); this.idx = r.seen; for (let i = 0; i < r.shade.length; i++) this.surf[i * 4 + 3] = r.shade[i]; }
    g.setAttribute('aSurf', new THREE.Float32BufferAttribute(this.surf, 4));
    g.setAttribute('aLoc', new THREE.Float32BufferAttribute(this.loc, 3));
    if (this.si.length) {
      this.slim();
      if (this.si.length / 4 !== this.pos.length / 3) throw new Error('WEAPON_SKIN_PARTIAL: часть деталей не привязана к костям');
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    }
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const cache = new Map<string, THREE.BufferGeometry>();
/** Геометрия строится один раз на вид детали и команду и живёт до конца игры. */
export function forged(key: string, make: (f: Forge) => void): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) { const f = new Forge(); make(f); g = f.build(); cache.set(key, g); }
  return g;
}

/** Меш из кузницы. Общая геометрия и общий материал: при dispose оружия их не трогаем. */
export function part(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, m: THREE.Material = uber()): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
export function anchor(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Object3D {
  const o = new THREE.Object3D();
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  return o;
}

export const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
