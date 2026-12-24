/**
 * Сборщик меша руки. Всё строится для ПРАВОЙ руки (тыл ладони +X, большой палец +Y, пальцы −Z), левая — зеркало.
 * В вершине лежит всё нужное шейдеру: цвет, свойства, место в текстуре руки, касательная и кости.
 */
import * as THREE from 'three';

/** Кости и их веса: [кость, вес, кость, вес, …], не больше четырёх пар. */
export type Bind = (p: THREE.Vector3) => readonly number[];
/** Из чего сделана деталь: твёрдое красится вершинами, кожа и ткань — текстурой руки. */
export const HARD = 0, SKIN = 1, CLOTH = 2;

export interface Look {
  rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number;
  rough?: number; metal?: number; glow?: number; ao?: number;
  /** Прямоугольник текстуры руки [u0, v0, u1, v1], v сверху вниз: наклейка на UV детали. */
  cell?: readonly [number, number, number, number];
  kind?: number;
}
export const STEEL: Look = { rough: 0.3, metal: 0.85 }, GILT: Look = { rough: 0.24, metal: 0.8, glow: 0.12 };

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color();

export class ArmBuilder {
  pos: number[] = []; nor: number[] = []; tan: number[] = []; uv: number[] = [];
  col: number[] = []; mat: number[] = []; surf: number[] = [];
  si: number[] = []; sw: number[] = []; idx: number[] = [];
  constructor(readonly side: 1 | -1) {}

  /** Начать с готовой сетки. */
  copy(o: ArmBuilder) { for (const k of ['pos', 'nor', 'tan', 'uv', 'col', 'mat', 'surf', 'si', 'sw', 'idx'] as const) this[k] = o[k].slice(); }

  get count() { return this.pos.length / 3; }
  get triangles() { return this.idx.length / 3; }

  bones(b: readonly number[]) {
    let sum = 0;
    for (let i = 1; i < b.length; i += 2) sum += b[i];
    for (let i = 0; i < 4; i++) { const on = i * 2 < b.length; this.si.push(on ? b[i * 2] : 0); this.sw.push(on ? b[i * 2 + 1] / sum : 0); }
  }

  /** Готовая геометрия на место: a — опорная матрица (например, кости), внутри неё — сдвиг и поворот. */
  add(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, bind: Bind, o: Look = {}, base?: THREE.Matrix4): this {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    if (base) M.premultiply(base);
    N.getNormalMatrix(M); C.set(color);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), from = this.count, c = o.cell;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(V.x, V.y, V.z); this.bones(bind(V));
      V.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(V.x, V.y, V.z);
      // У деталей без рельефа касательная нужна лишь для порядка: лишь бы не вдоль нормали.
      Math.abs(V.y) < 0.9 ? this.tan.push(0, 1, 0, 1) : this.tan.push(0, 0, -1, 1);
      if (c && t) { const u = this.side < 0 ? 1 - t.getX(i) : t.getX(i); this.uv.push(c[0] + (c[2] - c[0]) * u, c[3] + (c[1] - c[3]) * t.getY(i)); } else this.uv.push(0, 0);
      this.col.push(C.r, C.g, C.b); this.mat.push(o.rough ?? 0.5, o.metal ?? 0, o.glow ?? 0);
      this.surf.push(c ? o.kind ?? CLOTH : HARD, o.ao ?? 1, 1);
    }
    const count = g.index ? g.index.count : p.count, at = (i: number) => from + (g.index ? g.index.getX(i) : i), flip = M.determinant() < 0;
    for (let i = 0; i < count; i += 3) flip ? this.idx.push(at(i), at(i + 2), at(i + 1)) : this.idx.push(at(i), at(i + 1), at(i + 2));
    return this;
  }

  /** Вершина органической поверхности; нормаль посчитает smooth(). */
  vertex(p: THREE.Vector3, t: THREE.Vector3, tw: number, u: number, v: number, kind: number, bones: readonly number[], ao = 1, side = 1, rough = 1, color?: readonly [number, number, number]): number {
    this.pos.push(p.x, p.y, p.z); this.nor.push(0, 0, 0); this.tan.push(t.x, t.y, t.z, tw); this.uv.push(u, v);
    if (color) this.col.push(...color); else this.col.push(1, 1, 1);
    this.mat.push(rough, 0, 0); this.surf.push(kind, ao, side); this.bones(bones);
    return this.count - 1;
  }

  /**
   * Нормали по соседним граням с весом угла. Вершины, лежащие в одной точке (швы раскладки), получают общую нормаль —
   * поэтому стыка не видно.
   */
  smooth(from: number, tri: number) {
    // Место вершины одним числом: 17 + 17 + 18 бит, шаг 5 микрон; рука целиком влезает в ±0.32 м поперёк и ±0.65 м вдоль
    const key = (i: number) => ((Math.round(this.pos[i * 3] * 2e5) + 65536) * 131072 + Math.round(this.pos[i * 3 + 1] * 2e5) + 65536) * 262144 + Math.round(this.pos[i * 3 + 2] * 2e5) + 131072;
    const acc = new Map<number, THREE.Vector3>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3(), n = new THREE.Vector3();
    const get = (o: THREE.Vector3, i: number) => o.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
    for (let i = tri * 3; i < this.idx.length; i += 3) {
      const t = [this.idx[i], this.idx[i + 1], this.idx[i + 2]];
      for (let k = 0; k < 3; k++) {
        get(a, t[k]); get(b, t[(k + 1) % 3]); get(c, t[(k + 2) % 3]);
        e.subVectors(b, a); f.subVectors(c, a); n.crossVectors(e, f);
        if (n.lengthSq() < 1e-20) continue;
        n.normalize().multiplyScalar(e.angleTo(f));
        const h = key(t[k]), v = acc.get(h); v ? v.add(n) : acc.set(h, n.clone());
      }
    }
    for (let i = from; i < this.count; i++) {
      const v = acc.get(key(i)); if (!v) continue;
      n.copy(v).normalize(); this.nor[i * 3] = n.x; this.nor[i * 3 + 1] = n.y; this.nor[i * 3 + 2] = n.z;
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), s = this.side;
    if (s < 0) {
      for (const a of [this.pos, this.nor]) for (let i = 0; i < a.length; i += 3) a[i] = -a[i];
      for (let i = 0; i < this.tan.length; i += 4) { this.tan[i] = -this.tan[i]; this.tan[i + 3] = -this.tan[i + 3]; }
      for (let i = 0; i < this.idx.length; i += 3) { const t = this.idx[i + 1]; this.idx[i + 1] = this.idx[i + 2]; this.idx[i + 2] = t; }
    }
    const f = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('aTan', f(this.tan, 4));
    g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aMat', f(this.mat, 3)); g.setAttribute('aSurf', f(this.surf, 3));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}
