/** Кузница червя: лепит его вытянутым вдоль +Z (нос в нуле, спина вверх). Жёсткое держится за одну кость, гибкое — за две соседние. */
import * as THREE from 'three';
import * as F from '../../../../world/props/forms';
import { LENGTH, NECK, SEG, SEGS } from '../../../../../shared/story/levels/cables/worm';
import { BLANK, wormRatio, wormRect, type WormCell } from './art';

type V3 = readonly [number, number, number];
export interface Opt { r?: V3; s?: V3; rough?: number; metal?: number; glow?: number; pic?: WormCell; /** Развёртка 0..1 как есть: картинку выбирает материал. */ live?: boolean }
export const METAL: Opt = { rough: 0.32, metal: 0.55 };

/** Где стоят кости хребта: голова, звенья, хвост. */
export const HEAD_AT = 2, TAIL_AT = LENGTH - 1.9;
export const SPINE: readonly number[] = [HEAD_AT, ...Array.from({ length: SEGS }, (_, i) => NECK + SEG * (i + 0.5)), TAIL_AT];
export interface WormBone { name: string; /** Кость-родитель; -1 — сама стоит на дороге. */ up: number; at: THREE.Matrix4 }

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), R = new THREE.Vector4();

export class WormForge {
  readonly bones: WormBone[] = SPINE.map((d, i) => ({ name: `s${i}`, up: -1, at: new THREE.Matrix4().makeTranslation(0, 0, d) }));
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly uv: number[] = []; private readonly col: number[] = []; private readonly mat: number[] = []; private readonly ice: number[] = []; private readonly bi: number[] = []; private readonly bw: number[] = []; private readonly idx: number[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  /** За какую кость держится то, что лепим сейчас; null — гибкое. */
  private hold: number | null = 0;

  /** Лепить в осях кости. */
  on(bone: number, fn: () => void): void { const keep = this.hold; this.hold = bone; this.stack.push(this.bones[bone].at.clone()); fn(); this.stack.pop(); this.hold = keep; }
  /** Гибкое: координаты вдоль всего тела. */
  flex(fn: () => void): void { const keep = this.hold; this.hold = null; this.stack.push(new THREE.Matrix4()); fn(); this.stack.pop(); this.hold = keep; }
  in(x: number, y: number, z: number, r: V3, fn: () => void, s = 1): void { const m = new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(r[0], r[1], r[2])), S.setScalar(s)); this.stack.push(m.premultiply(this.stack[this.stack.length - 1])); fn(); this.stack.pop(); }
  /** Повернуться вокруг тела: 0 — спина, по часовой, если смотреть в хвост; y — наружу. */
  round(a: number, fn: () => void): void { this.in(0, 0, 0, [0, 0, -a], fn); }
  /** Новая подвижная кость в нынешних осях: дальше лепить через on. */
  bone(name: string, x = 0, y = 0, z = 0, r: V3 = [0, 0, 0]): number { const at = new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(r[0], r[1], r[2])), S.setScalar(1)).premultiply(this.stack[this.stack.length - 1]); if (this.hold === null) throw new Error('WORM_BONE_LOOSE: подвижная деталь должна крепиться к звену'); this.bones.push({ name, up: this.hold, at }); return this.bones.length - 1; }

  add(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, o: Opt = {}): this {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.r?.[0] ?? 0, o.r?.[1] ?? 0, o.r?.[2] ?? 0)), S.set(o.s?.[0] ?? 1, o.s?.[1] ?? 1, o.s?.[2] ?? 1)).premultiply(this.stack[this.stack.length - 1]); N.getNormalMatrix(M); C.set(color);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), base = this.pos.length / 3, cell = o.pic ? wormRect(o.pic, R) : null;
    if ((cell || o.live) && !t) throw new Error('WORM_DETAIL_NO_UV: у детали с картинкой нет развёртки');
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(V.x, V.y, V.z); this.join(V.z); this.ice.push(0, 0, 0); this.mat.push(o.rough ?? 0.55, o.metal ?? 0, o.glow ?? 0);
      V.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(V.x, V.y, V.z); this.col.push(C.r, C.g, C.b);
      if (cell) this.uv.push(cell.x + cell.z * t.getX(i), cell.y + cell.w * t.getY(i)); else if (o.live) this.uv.push(t.getX(i), t.getY(i)); else this.uv.push(BLANK[0], BLANK[1]);
    }
    const flip = M.determinant() < 0, count = g.index ? g.index.count : p.count, at = (i: number) => base + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < count; i += 3) flip ? this.idx.push(at(i), at(i + 2), at(i + 1)) : this.idx.push(at(i), at(i + 1), at(i + 2));
    return this;
  }
  private join(z: number): void {
    if (this.hold !== null) { this.bi.push(this.hold, 0, 0, 0); this.bw.push(1, 0, 0, 0); return; }
    let i = 0; while (i < SPINE.length - 2 && z > SPINE[i + 1]) i++;
    const k = Math.min(1, Math.max(0, (z - SPINE[i]) / (SPINE[i + 1] - SPINE[i])));
    this.bi.push(i, i + 1, 0, 0); this.bw.push(1 - k, k, 0, 0);
  }
  box(w: number, h: number, d: number, c: string, x: number, y: number, z: number, o: Opt & { c?: number } = {}): this { return this.add(F.box(w, h, d, o.c ?? 0.03), c, x, y, z, o); }
  cyl(rt: number, rb: number, h: number, c: string, x: number, y: number, z: number, o: Opt & { seg?: number; c?: number } = {}): this { return this.add(F.cyl(rt, rb, h, o.seg ?? 12, o.c ?? 0.02), c, x, y, z, o); }
  puff(w: number, h: number, d: number, c: string, x: number, y: number, z: number, o: Opt & { p?: number; seg?: number } = {}): this { return this.add(F.puff(w, h, d, o.p ?? 2.6, o.seg ?? 3), c, x, y, z, o); }
  /** Картинка шириной w лицом вверх (наружу от тела), верх картинки — к носу. */
  pic(name: WormCell, w: number, x: number, y: number, z: number, r: V3 = [-Math.PI / 2, 0, 0], o: Opt = {}): this { return this.add(QUAD, '#ffffff', x, y, z, { rough: 0.6, ...o, pic: name, r, s: [w, w * wormRatio(name), 1] }); }
  tube(pts: readonly V3[], r: number, c: string, o: Opt & { seg?: number; rad?: number } = {}): this { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), o.seg ?? 8, r, o.rad ?? 6), c, 0, 0, 0, o); }
  /** Кристалл льда: в тепле спрятан в точке, на морозе вырастает. dir — куда и насколько. */
  crystal(x: number, y: number, z: number, dir: V3, w: number): void {
    const m = this.stack[this.stack.length - 1], o = V.set(x, y, z).applyMatrix4(m).clone(), d = new THREE.Vector3(...dir).transformDirection(m).multiplyScalar(Math.hypot(...dir)), side = new THREE.Vector3(d.z, d.x, d.y).cross(d).normalize(), up = d.clone().cross(side).normalize(), n = 5;
    for (let i = 0; i < n; i++) {
      const pts = [i, i + 1].map((k) => { const a = (k / n) * 6.283; return side.clone().multiplyScalar(Math.cos(a) * w).addScaledVector(up, Math.sin(a) * w); });
      for (const [a, b, c] of [[pts[0], pts[1], pts[1].clone().addScaledVector(d, 0.66)], [pts[0], pts[1].clone().addScaledVector(d, 0.66), pts[0].clone().addScaledVector(d, 0.66)], [pts[0].clone().addScaledVector(d, 0.66), pts[1].clone().addScaledVector(d, 0.66), d.clone()]]) {
        const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), base = this.pos.length / 3;
        for (const q of [a, b, c]) { this.pos.push(o.x, o.y, o.z); this.join(o.z); this.ice.push(q.x, q.y, q.z); this.mat.push(0.08, 0, 0.25); this.nor.push(f.x, f.y, f.z); this.col.push(0.62, 0.86, 1); this.uv.push(BLANK[0], BLANK[1]); }
        this.idx.push(base, base + 1, base + 2);
      }
    }
  }
  bake(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), put = (name: string, a: number[], k: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    put('position', this.pos, 3); put('normal', this.nor, 3); put('uv', this.uv, 2); put('color', this.col, 3); put('aMat', this.mat, 3); put('aIce', this.ice, 3); put('skinWeight', this.bw, 4);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.bi, 4)); g.setIndex(this.idx);
    return g;
  }
  get triangles(): number { return this.idx.length / 3; }
}
const QUAD = new THREE.PlaneGeometry(1, 1);
/** Выпуклое стекло кинескопа лицом вверх. */
export const bulge = F.form('worm-glass', () => { const g = new THREE.PlaneGeometry(1, 1, 5, 4), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2; p.setZ(i, 0.09 * (1 - x * x * 0.8) * (1 - y * y * 0.8)); } g.computeVertexNormals(); return g.rotateX(-Math.PI / 2); });
