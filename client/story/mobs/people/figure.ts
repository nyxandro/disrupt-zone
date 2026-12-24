/** Лепка мобов: приёмы героев, но втрое дешевле по треугольникам — их на экране бывает десяток. */
import * as THREE from 'three';
import { gBox } from '../../../gfx/kit';
import { Atlas, type Region } from './atlas';
import { TEARS, jawSkin, type FaceRest, type FaceSpec } from './face';
import { teethRegion } from './mouth';
import { Sculpt, smooth, type Look, type SkinFn } from './sculpt';
import { HeadShape, ball, bead, cap, loft, tube, type LoftOptions, type P3, type Ring } from './shapes';

/** -1 — левая сторона моба (-X), 1 — правая. */
export type Side = -1 | 1;
export const SIDES: readonly Side[] = [-1, 1];
export const suf = (s: Side) => (s < 0 ? 'L' : 'R');

/** Высоты и вылеты суставов в метрах от пола. */
export interface Frame {
  hips: number; spine: number; chest: number; neck: number; head: number;
  shoulderX: number; shoulderY: number; elbowY: number; handY: number;
  hipX: number; hipY: number; kneeY: number; footY: number;
}

export const cloth = (color: Look['color'], rough = 0.82): Look => ({ color, rough });
export const vinyl = (color: Look['color'], rough = 0.42): Look => ({ color, rough });
export const gold: Look = { color: '#ffc23a', rough: 0.22, metal: 0.85 };
export const chrome: Look = { color: '#c9d2de', rough: 0.25, metal: 0.8 };
export const lit = (color: string, glow = 1.3): Look => ({ color, rough: 0.4, glow });

/** Раскраска кожи: x, y — на лице относительно головы, z — вперёд отрицательный. */
export type FacePaint = (x: number, y: number, z: number, out: THREE.Color) => void;
const tone = new THREE.Color();
export const bump = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));
export const tint = (out: THREE.Color, color: string, k: number) => { if (k > 0.001) out.lerp(tone.set(color), Math.min(1, k)); };

/** Каркас и детали моба. */
export class Person {
  readonly s = new Sculpt();
  readonly atlas = new Atlas();
  constructor(readonly f: Frame) {
    const { s } = this;
    s.bone('hips', null, [0, f.hips, 0]); s.bone('spine', 'hips', [0, f.spine - f.hips, 0]); s.bone('chest', 'spine', [0, f.chest - f.spine, 0]);
    s.bone('neck', 'chest', [0, f.neck - f.chest, 0]); s.bone('head', 'neck', [0, f.head - f.neck, 0]); s.bone('jaw', 'head', [0, 0, 0]);
    for (const side of SIDES) {
      const k = suf(side);
      s.bone(`shoulder${k}`, 'chest', [side * f.shoulderX, f.shoulderY - f.chest, 0]); s.bone(`elbow${k}`, `shoulder${k}`, [0, f.elbowY - f.shoulderY, 0]); s.bone(`hand${k}`, `elbow${k}`, [0, f.handY - f.elbowY, 0]);
      s.bone(`hip${k}`, 'hips', [side * f.hipX, f.hipY - f.hips, 0]); s.bone(`knee${k}`, `hip${k}`, [0, f.kneeY - f.hipY, 0]); s.bone(`foot${k}`, `knee${k}`, [0, f.footY - f.kneeY, 0]);
    }
  }
  /** Туловище гнётся по высоте: таз → поясница → грудь. */
  spineSkin: SkinFn = (p) => {
    const f = this.f;
    return p.y < f.spine ? ['hips', 'spine', smooth(f.hips + 0.01, f.spine + 0.02, p.y)] : ['spine', 'chest', smooth(f.spine + 0.03, f.chest + 0.03, p.y)];
  };
  private armSkin(k: string): SkinFn { const y = this.f.elbowY; return (p) => [`shoulder${k}`, `elbow${k}`, smooth(y + 0.055, y - 0.055, p.y)]; }
  private legSkin(k: string): SkinFn { const y = this.f.kneeY; return (p) => [`hip${k}`, `knee${k}`, smooth(y + 0.075, y - 0.075, p.y)]; }
  /** Срезы торса — в высотах от пола. */
  torso(rings: readonly Ring[], look: Look, o: LoftOptions & { region?: Region; skin?: SkinFn } = {}): this {
    this.s.add(loft(rings.map((r) => ({ ...r, y: r.y - this.f.hips })), { seg: 16, sub: 1, ...o }), look, { bone: 'hips', skin: o.skin ?? this.spineSkin, region: o.region });
    return this;
  }

  /** Трубка-конечность из пар [y, r, сдвиг z]. */
  limb(kind: 'arm' | 'leg', side: Side, list: readonly (readonly [number, number, number?])[], look: Look, o: LoftOptions & { region?: Region } = {}): this {
    const rings = list.map(([y, r, z]) => ({ y, rx: r, zf: r, z: z ?? 0 })), k = suf(side), top = list[0][1] * 0.95;
    this.s.add(loft(rings, { seg: 9, sub: 1, top, bottom: 0, ...o }), look, { bone: `${kind === 'arm' ? 'shoulder' : 'hip'}${k}`, skin: kind === 'arm' ? this.armSkin(k) : this.legSkin(k), region: o.region });
    return this;
  }
  /** Кисть: ладонь, пальцы, большой палец. grip — кулак вокруг оси Z, иначе растопырена. */
  paw(side: Side, look: Look, o: { k?: number; fingers?: 3 | 4; grip?: boolean; nail?: Look; long?: number } = {}): this {
    const bone = `hand${suf(side)}`, k = o.k ?? 1.25, n = o.fingers ?? 3, long = o.long ?? 1, { s } = this;
    s.add(ball(8), look, { bone, at: [side * 0.012 * k, -0.045 * k, 0], scale: [0.036 * k, 0.06 * k, 0.058 * k] });
    const r = (n === 3 ? 0.0225 : 0.018) * k, gap = (n === 3 ? 0.038 : 0.03) * k;
    for (let i = 0; i < n; i++) {
      const u = i - (n - 1) / 2, z = u * gap, pts: P3[] = o.grip
        ? [[side * 0.026 * k, -0.075 * k, z], [side * 0.028 * k, -0.128 * k, z], [-side * 0.012 * k, -0.146 * k, z * 0.95], [-side * 0.034 * k, -0.108 * k, z * 0.9]]
        : [[side * 0.018 * k, -0.08 * k, z], [side * 0.012 * k, -0.13 * k * long, z * 1.25], [-side * 0.012 * k, -0.178 * k * long, z * 1.4]];
      s.add(tube(pts, (t) => r * (1 - t * 0.22), { seg: 5, steps: o.grip ? 4 : 2, caps: 'end' }), look, { bone });
      if (o.nail) s.add(bead(0), o.nail, { bone, at: o.grip ? [-side * 0.045 * k, -0.112 * k, z * 0.9] : [-side * 0.008 * k, -0.186 * k * long, z * 1.42], scale: [0.013 * k, 0.026 * k, 0.014 * k] });
    }
    s.add(tube(o.grip ? [[side * 0.006 * k, -0.03 * k, -0.04 * k], [-side * 0.014 * k, -0.062 * k, -0.07 * k], [-side * 0.036 * k, -0.094 * k, -0.058 * k]] : [[side * 0.004 * k, -0.03 * k, -0.04 * k], [-side * 0.006 * k, -0.07 * k, -0.086 * k], [-side * 0.016 * k, -0.115 * k, -0.105 * k]], 0.021 * k, { seg: 5, steps: 2, caps: 'end' }), look, { bone });
    return this;
  }
  /** Ботинок: подошва и верх. toe — вытянутость носа, heel — каблук. */
  boot(side: Side, upper: Look, sole: Look, o: { k?: number; toe?: number; heel?: number; shaft?: number } = {}): this {
    const bone = `foot${suf(side)}`, k = o.k ?? 1, t = o.toe ?? 1, h = o.heel ?? 0, floor = -this.f.footY, { s } = this, rot: P3 = [0, -side * 0.12, 0], at: P3 = [side * 0.006, floor, 0], y = 0.034 + h;
    s.add(loft([{ y: 0.002, rx: 0.07, zf: 0.17 * t, zb: 0.09, p: 2.5 }, { y: 0.03, rx: 0.074, zf: 0.174 * t, zb: 0.094, p: 2.5 }], { seg: 10, sub: 1, bottom: 0 }), sole, { bone, at, rot, scale: k });
    s.add(loft([
      { y, rx: 0.071, zf: 0.165 * t, zb: 0.09, p: 2.4 }, { y: y + 0.035, rx: 0.069, zf: 0.148 * t, zb: 0.088, p: 2.2 }, { y: y + 0.068, rx: 0.062, zf: 0.09, zb: 0.08 }, { y: y + (o.shaft ?? 0.115), rx: 0.057, zf: 0.056, zb: 0.07 },
    ], { seg: 10, sub: 1, top: 0, bottom: false }), upper, { bone, at, rot, scale: k });
    return this;
  }
  /** Голова: кожа с румянцем и любой дополнительной раскраской; низ ходит за челюстью. */
  skull(shape: HeadShape, o: { skin: string; mouthY: number; blush?: string; blushK?: number; paint?: FacePaint; seg?: number; rough?: number; region?: Region }): this {
    const base = new THREE.Color(o.skin), head = this.s.world('head');
    const color = (p: THREE.Vector3, out: THREE.Color) => {
      const x = p.x - head.x, y = p.y - head.y, z = p.z - head.z;
      out.copy(base);
      tint(out, o.blush ?? '#ff7d6b', (o.blushK ?? 0.42) * THREE.MathUtils.smoothstep(-z, 0.02, 0.12) * bump(Math.abs(x), 0.115, 0.04) * bump(y, 0.085, 0.035));
      o.paint?.(x, y, z, out);
    };
    this.s.add(loft(shape.rings, { seg: o.seg ?? 16, sub: 2, top: 0.006, bottom: 0.012 }), { color, rough: o.rough ?? 0.46 }, { bone: 'head', skin: jawSkin(head.y, o.mouthY), region: o.region });
    return this;
  }
  throat(look: Look, r = 0.07): this {
    this.s.add(loft([{ y: -0.07, rx: r * 1.2, zf: r * 1.1 }, { y: 0, rx: r, zf: r }, { y: 0.1, rx: r, zf: r }], { seg: 9, sub: 1, top: false, bottom: false }), look, { bone: 'neck' });
    return this;
  }
  ears(x: number, y: number, z: number, look: Look, inner: Look, k = 1): this {
    for (const q of SIDES) {
      this.s.add(ball(7), look, { bone: 'head', at: [q * x, y, z], scale: [0.02 * k, 0.046 * k, 0.034 * k], rot: [0, q * 0.35, q * 0.08] });
      this.s.add(bead(0), inner, { bone: 'head', at: [q * (x + 0.012 * k), y, z - 0.008 * k], scale: [0.012 * k, 0.028 * k, 0.018 * k], rot: [0, q * 0.35, q * 0.08] });
    }
    return this;
  }

  /** Глаза, веки, брови, слёзы и язык — с теми же косточками, что у героев, поэтому мимика общая. */
  sculptEyes(f: FaceSpec): FaceRest {
    const { s } = this, e = f.eye, r = e.r, lid: Look = { color: f.lid, rough: 0.45 }, white: Look = { color: f.whites ?? '#ffffff', rough: 0.16 };
    const size = f.irisSize ?? 0.6, iris = this.atlas.add(48, 64, (g, w, h) => {
      // Полюс зрачка вверху холста: чернота, радужка, тёмный ободок.
      const k = f.pupil ?? 0.52, dark = f.dark ?? '#0d0b14', c = g.createLinearGradient(0, h * k, 0, h); c.addColorStop(0, dark); c.addColorStop(0.08, f.iris); c.addColorStop(0.75, f.iris); c.addColorStop(1, f.ring ?? '#1c1622');
      g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = dark; g.fillRect(0, 0, w, h * k);
    });
    const brows: THREE.Vector3[] = [], eyes: THREE.Vector3[] = [];
    for (const side of SIDES) {
      const k = suf(side), x = side * e.x, z = f.shape.front(x, e.y) + e.sink;
      eyes.push(new THREE.Vector3(x, e.y, z));
      s.bone(`sock${k}`, 'head', [x, e.y, z]);
      for (const n of ['lidU', 'lidL', 'pup']) s.bone(`${n}${k}`, `sock${k}`, [0, 0, 0]);
      s.add(cap(12, 1.75), white, { bone: `sock${k}`, rot: [-Math.PI / 2, 0, 0], scale: r });
      s.add(cap(12, size), { color: '#ffffff', rough: 0.85, glow: 0.12 }, { bone: `pup${k}`, rot: [-Math.PI / 2, 0, 0], scale: r * 1.035, region: iris });
      s.add(cap(6, 0.17), { color: '#ffffff', rough: 0.1, glow: 0.8 }, { bone: `pup${k}`, rot: [-Math.PI / 2 + size * 0.42, 0, size * 0.42], scale: r * 1.06 });
      s.add(cap(11, Math.PI / 2), lid, { bone: `lidU${k}`, scale: r * 1.15 });
      s.add(cap(9, Math.PI / 2), lid, { bone: `lidL${k}`, scale: [r * 1.125, -r * 1.125, r * 1.125] });
      const q = r * 1.155, rim: P3[] = []; for (let i = 0; i <= 6; i++) { const a = (i / 6 - 0.5) * 2.9; rim.push([Math.sin(a) * q, 0, -Math.cos(a) * q]); }
      s.add(tube(rim, r * 0.08, { seg: 3, steps: 7, caps: false }), { color: f.lash, rough: 0.5 }, { bone: `lidU${k}` });
      if (f.lashes) for (let i = 0; i < 3; i++) {
        const a = 0.3 + i * 0.38;
        s.add(tube([[side * Math.sin(a) * q, 0, -Math.cos(a) * q], [side * Math.sin(a + 0.12) * q * 1.25, r * 0.14, -Math.cos(a + 0.1) * q * 1.2], [side * Math.sin(a + 0.24) * q * 1.5, r * 0.5, -Math.cos(a + 0.18) * q * 1.28]], (t) => r * 0.1 * (1 - t * 0.8), { seg: 3, steps: 2, caps: false }), { color: f.lash, rough: 0.5 }, { bone: `lidU${k}` });
      }
      s.bone(`cross${k}`, 'head', [x, e.y, z - r * (e.sz ?? 1) * 1.16 - (f.crossLift ?? 0)]);
      for (const a of [-1, 1]) s.add(gBox(r * 1.75, r * 0.36, r * 0.2, 0), { color: f.crossColor ?? '#17131f', rough: 0.4 }, { bone: `cross${k}`, rot: [0, 0, (a * Math.PI) / 4] });
      const { w, h, style } = f.brow, lift = f.brow.lift ?? 0.007, by = e.y + r * (e.sy ?? 1) + f.brow.gap, bz = f.shape.front(x, by) - lift;
      brows.push(new THREE.Vector3(x, by, bz));
      s.bone(`brow${k}`, 'head', [x, by, bz]);
      const arc = style === 'arch' ? 0.34 : style === 'flat' ? 0.1 : 0.2, pts: P3[] = [];
      for (let i = 0; i <= 3; i++) { const u = (i / 3) * 2 - 1; pts.push([(u * w * side) / 2, (1 - u * u) * w * arc * 0.5, f.shape.front(x + (u * w * side) / 2, by) - lift - bz]); }
      s.add(tube(pts, (t) => h * (style === 'arch' ? 1.05 - t * 0.7 : style === 'flat' ? 0.95 - t * 0.35 : 0.75 + 0.5 * Math.sin(t * Math.PI)), { seg: 5, steps: 5, flat: 0.75 }), { color: f.brow.color, rough: 0.75 }, { bone: `brow${k}` });
    }
    for (let i = 0; i < TEARS; i++) { s.bone(`tear${i}`, 'head', [0, e.y, 0]); if (f.tears) s.add(bead(0), { color: '#8fe0ff', rough: 0.05, glow: 0.45 }, { bone: `tear${i}`, scale: [0.014, 0.021, 0.014] }); }
    if (f.tongueOut !== false) {
      const m = f.mouth, y = m.y - m.h * 0.12;
      s.bone('tongue', 'jaw', [m.w * 0.12, y, f.shape.front(m.w * 0.12, y) + 0.012 - (m.lift ?? 0)]);
      s.add(tube([[0, 0, 0.01], [0, -0.004, -0.028], [0.002, -0.03, -0.044], [0.004, -0.07, -0.042]], (t) => m.w * (0.17 + 0.05 * Math.sin(t * 3)), { seg: 6, steps: 4, flat: 0.32, caps: 'end' }), { color: '#ff6f86', rough: 0.25 }, { bone: 'tongue' });
    }
    // Звёздочки оглушения кружат над макушкой.
    s.bone('stars', 'head', [0, 0, 0]);
    for (let i = 0; i < STARS; i++) { s.bone(`star${i}`, 'stars', [0, 0, 0]); s.add(star(), { color: i % 2 ? '#ffffff' : '#ffd23f', rough: 0.3, glow: 0.9 }, { bone: `star${i}`, scale: 0.062 }); }
    return { teeth: teethRegion(this.atlas, f.mouth), brows, eyes };
  }
}
export const STARS = 4;

let starGeo: THREE.BufferGeometry | undefined;
/** Пухлая звезда за 20 треугольников. */
export function star(): THREE.BufferGeometry {
  if (starGeo) return starGeo;
  const rim = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), pos: number[] = [];
  for (let i = 0; i < 10; i++) { const p = rim[i], q = rim[(i + 1) % 10]; pos.push(...p, ...q, 0, 0, 0.34, ...q, ...p, 0, 0, -0.34); }
  starGeo = flat(pos);
  return starGeo;
}
/** Гранёная сетка из троек точек. */
export function flat(pos: number[], uv?: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? new Array<number>((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}
/** Плита из выпуклого многоугольника лицом к -Z. Картинка ложится на лицо по прямоугольнику box = [x0, y0, x1, y1]; изнанка и торцы без картинки. */
export function slabOf(points: readonly (readonly [number, number])[], depth: number, box?: readonly [number, number, number, number]): { front: THREE.BufferGeometry; rest: THREE.BufferGeometry } {
  const f: number[] = [], uv: number[] = [], o: number[] = [], z = depth / 2, n = points.length;
  // Обход против часовой, если смотреть спереди (с -Z).
  let area = 0; for (let i = 0; i < n; i++) { const [ax, ay] = points[i], [bx, by] = points[(i + 1) % n]; area += ax * by - bx * ay; }
  const p = area > 0 ? [...points].reverse() : points;
  for (let i = 1; i < n - 1; i++) {
    for (const [x, y] of [p[0], p[i], p[i + 1]]) { f.push(x, y, -z); if (box) uv.push((box[2] - x) / (box[2] - box[0]), (y - box[1]) / (box[3] - box[1])); }
    for (const [x, y] of [p[0], p[i + 1], p[i]]) o.push(x, y, z);
  }
  for (let i = 0; i < n; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % n]; o.push(ax, ay, -z, ax, ay, z, bx, by, z, ax, ay, -z, bx, by, z, bx, by, -z); }
  return { front: flat(f, box ? uv : undefined), rest: flat(o) };
}
/** Вывернуть наизнанку: нутро раструба, кружки, портфеля. */
export function inside(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const c = g.clone(), i = c.index, n = c.getAttribute('normal');
  if (!i) throw new Error('MOB_INSIDE_UNINDEXED: выворачивать можно только сетку с индексом');
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); }
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
  return c;
}
/** Листок: две стороны, 4 треугольника, картинка читается с обеих. depth раздвигает стороны под толщину плиты. */
export function leaf(w: number, h: number, bend = 0, depth = 0): THREE.BufferGeometry {
  const p = (x: number, y: number, z: number) => [(x * w) / 2, (y * h) / 2, x * y * bend + z], pos: number[] = [], uv: number[] = [];
  for (const k of [1, -1]) for (const [x, y] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) { pos.push(...p(x * k, y, (-k * depth) / 2)); uv.push(x < 0 ? 1 : 0, (y + 1) / 2); }
  return flat(pos, uv);
}
export const rect = (w: number, h: number, x = 0, y = 0): [number, number][] => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
