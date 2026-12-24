/** Инструменты для украшений завода: сборка сотен брусьев и прямоугольников в одну сетку, поиск стен и свободных кромок по блокам карты. */
import * as THREE from 'three';
import type { MapBox } from '../../shared/maps/types';

export type P3 = readonly [number, number, number];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

/** Копилка простых тел одного материала: на выходе одна сетка вместо сотен. */
export class Pile {
  private pos: number[] = []; private nor: number[] = []; private idx: number[] = [];
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private n = new THREE.Vector3();

  add(g: THREE.BufferGeometry, m: THREE.Matrix4) {
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), ix = g.index, o = this.pos.length / 3;
    if (!ix) throw new Error('FACTORY_DECOR_NO_INDEX: копилка принимает только геометрию с индексом');
    for (let i = 0; i < P.count; i++) { this.v.fromBufferAttribute(P, i).applyMatrix4(m); this.n.fromBufferAttribute(N, i).transformDirection(m); this.pos.push(this.v.x, this.v.y, this.v.z); this.nor.push(this.n.x, this.n.y, this.n.z); }
    for (let i = 0; i < ix.count; i++) this.idx.push(o + ix.getX(i));
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    this.add(UNIT, this.m.makeScale(x1 - x0, y1 - y0, z1 - z0).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  }
  /** Брус между двумя точками. */
  beam(a: P3, b: P3, w: number, h = w) { this.span(UNIT_X, X, a, b, h, w); }
  /** Труба между двумя точками. */
  pipe(a: P3, b: P3, r: number) { this.span(TUBE, Y, a, b, r, r); }
  private span(g: THREE.BufferGeometry, axis: THREE.Vector3, a: P3, b: P3, s1: number, s2: number) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.q.setFromUnitVectors(axis, d.divideScalar(len));
    this.add(g, this.m.compose(mid, this.q, axis === X ? new THREE.Vector3(len, s1, s2) : new THREE.Vector3(s1, len, s2)));
  }
  build(material: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setIndex(this.idx);
    // Развёртка нужна только для склейки с остальной обстановкой: картинок на этих телах нет.
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    const m = new THREE.Mesh(g, material); m.castShadow = false; return m;
  }
}
const UNIT = new THREE.BoxGeometry(1, 1, 1), UNIT_X = UNIT, TUBE = new THREE.CylinderGeometry(1, 1, 1, 12, 1, false);

/** Прямоугольники одной сеткой. Каждому можно дать клетку листа, цвет и отсчёт вдоль линии. */
export class Quads {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private run: number[] = []; private idx: number[] = [];
  get count() { return this.idx.length / 6; }
  /** c — середина, r и u — полуоси вправо и вверх; uv — [u0, v0, u1, v1]; run — отсчёт на левом и правом краю. */
  add(c: P3, r: P3, u: P3, uv: readonly [number, number, number, number] = [0, 0, 1, 1], color?: THREE.Color, run: readonly [number, number] = [0, 0]) {
    const o = this.pos.length / 3, n = new THREE.Vector3(...r).cross(new THREE.Vector3(...u)).normalize();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      for (let k = 0; k < 3; k++) this.pos.push(c[k] + r[k] * a + u[k] * b);
      this.nor.push(n.x, n.y, n.z); this.uv.push(a < 0 ? uv[0] : uv[2], b < 0 ? uv[1] : uv[3]); this.run.push(a < 0 ? run[0] : run[1]);
      if (color) this.col.push(color.r, color.g, color.b); else this.col.push(1, 1, 1);
    }
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('tint', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('run', new THREE.Float32BufferAttribute(this.run, 1)); g.setIndex(this.idx);
    g.computeBoundingSphere(); return g;
  }
}

export interface Edge { /** Вдоль какой оси идёт кромка. */ along: 'x' | 'z'; at: number; from: number; to: number; /** Низ настила. */ y: number; /** Наружу. */ out: 1 | -1 }

const span = (b: MapBox, k: number) => b.max[k] - b.min[k];
/** Открытые кромки настила: стороны, к которым не примыкает ни стена, ни соседний кусок. Тонкие стойки перил не в счёт. */
export function openEdges(decks: readonly MapBox[], all: readonly MapBox[]): Edge[] {
  const edges: Edge[] = [];
  for (const d of decks) for (const axis of [0, 2]) for (const out of [1, -1] as const) {
    const side = axis === 0 ? 2 : 0, p = out > 0 ? d.max[axis] : d.min[axis], y = (d.min[1] + d.max[1]) / 2;
    let free: [number, number][] = [[d.min[side], d.max[side]]];
    for (const b of all) {
      if (b === d || b.mat === 'clip' || b.min[1] > y || b.max[1] < y || (span(b, 0) < 0.12 && span(b, 2) < 0.12)) continue;
      if (out > 0 ? b.min[axis] > p + 0.05 || b.max[axis] < p + 0.05 : b.max[axis] < p - 0.05 || b.min[axis] > p - 0.05) continue;
      free = free.flatMap(([s, e]): [number, number][] => { const a = b.min[side], c = b.max[side]; if (c <= s || a >= e) return [[s, e]]; const r: [number, number][] = []; if (a > s) r.push([s, a]); if (c < e) r.push([c, e]); return r; });
    }
    for (const [from, to] of free) if (to - from > 0.3) edges.push({ along: axis === 0 ? 'z' : 'x', at: p, from, to, y: d.min[1], out });
  }
  return edges;
}

export interface Step { box: MapBox; axis: 0 | 2; /** Куда ведёт вниз. */ down: 1 | -1 }
/** Ступени лестниц: узкие плиты, у которых с одной стороны есть такая же, но на ступень ниже или выше. */
export function stairSteps(all: readonly MapBox[]): Step[] {
  const narrow = (b: MapBox, k: 0 | 2) => span(b, k) > 0.28 && span(b, k) < 0.42 && span(b, k === 0 ? 2 : 0) > 0.9 && (b.mat === 'grate' || b.mat === 'steelBeam');
  const steps: Step[] = [];
  for (const axis of [0, 2] as const) {
    const side = axis === 0 ? 2 : 0, list = all.filter((b) => narrow(b, axis));
    for (const b of list) for (const s of [1, -1] as const) {
      const p = s > 0 ? b.max[axis] : b.min[axis], next = list.find((c) => c !== b && Math.abs((s > 0 ? c.min[axis] : c.max[axis]) - p) < 0.01 && Math.abs(c.min[side] - b.min[side]) < 0.01);
      if (!next) continue;
      const rise = b.max[1] - next.max[1];
      if (rise > 0.2 && rise < 0.35) { steps.push({ box: b, axis, down: s }); break; }
      // У нижней ступени соседка только сверху: спуск — в противоположную сторону.
      if (rise < -0.2 && rise > -0.35 && !list.some((c) => c !== b && Math.abs((s > 0 ? c.max[axis] : c.min[axis]) - (s > 0 ? b.min[axis] : b.max[axis])) < 0.01 && Math.abs(c.min[side] - b.min[side]) < 0.01)) { steps.push({ box: b, axis, down: -s as 1 | -1 }); break; }
    }
  }
  return steps;
}
