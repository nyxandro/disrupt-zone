/**
 * Облицовка колонны: пояса каменных дуг поверх сердцевины. Дуги осыпаются по этапам, а сердцевина стоит до конца:
 * прикрученное укрытие крошится на глазах, но не становится ниже своего блока столкновений.
 */
import * as THREE from 'three';
import type { Builder, PartOptions } from './build';
import * as F from './forms';

export interface Sheath {
  /** Наружный радиус внизу и вверху, толщина дуг, от какой и до какой высоты. */
  r0: number; r1: number; thick: number; y0: number; y1: number;
  /** Поясов по высоте, дуг в поясе, граней на дугу. */
  rows: number; cols: number; seg?: number;
  color: (row: number, col: number) => string; o?: PartOptions;
  /** На каком этапе дуга отваливается; 0 — не отваливается никогда. */
  at: (row: number, col: number) => 0 | 1 | 2 | 3;
  /** Что ещё сидит на дуге и падает с ней: каннелюры. a — углы краёв дуги, y — её низ и верх. */
  on?: (a0: number, a1: number, y0: number, y1: number) => void;
}

/** Рваный шов между поясами: у верхнего и нижнего соседа он один и тот же, поэтому целая колонна выглядит сплошной. */
const seam = (a: number, row: number, h: number) => h * (0.09 * Math.sin(a * 3 + row * 2.1) + 0.05 * Math.sin(a * 8 + row * 5.3));

function arc(s: Sheath, row: number, a0: number, a1: number): THREE.BufferGeometry {
  const { r0, r1, thick, y0, y1, rows, seg = 5 } = s;
  return F.form(`arc${[r0, r1, thick, y0, y1, rows, row, a0, a1, seg].map((v) => v.toFixed(3)).join()}`, () => {
    const tall = y1 - y0, h = tall / rows, pos: number[] = [], nor: number[] = [], idx: number[] = [];
    const edge = (a: number, k: number) => y0 + k * h + (k === 0 || k === rows ? 0 : seam(a, k, h)), radius = (y: number) => r0 + (r1 - r0) * (y - y0) / tall;
    type P = [number, number, number];
    const at = (a: number, y: number, inner: boolean): P => { const r = radius(y) - (inner ? thick : 0); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    const face = (q: readonly P[], n: readonly P[]) => { const i = pos.length / 3; q.forEach((p, k) => { pos.push(...p); nor.push(...n[k % n.length]); }); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const ray = (a: number, k: number): P => [Math.sin(a) * k, 0, Math.cos(a) * k];
    for (let i = 0; i < seg; i++) {
      const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg, la = edge(a, row), lb = edge(b, row), ha = edge(a, row + 1), hb = edge(b, row + 1);
      face([at(a, la, false), at(b, lb, false), at(b, hb, false), at(a, ha, false)], [ray(a, 1), ray(b, 1), ray(b, 1), ray(a, 1)]);
      face([at(b, lb, true), at(a, la, true), at(a, ha, true), at(b, hb, true)], [ray(b, -1), ray(a, -1), ray(a, -1), ray(b, -1)]);
      face([at(a, ha, false), at(b, hb, false), at(b, hb, true), at(a, ha, true)], [[0, 1, 0]]);
      face([at(a, la, true), at(b, lb, true), at(b, lb, false), at(a, la, false)], [[0, -1, 0]]);
    }
    for (const [a, k] of [[a0, -1], [a1, 1]] as const) {
      const n: P = [Math.cos(a) * k, 0, -Math.sin(a) * k], q = [at(a, edge(a, row), k > 0), at(a, edge(a, row), k < 0), at(a, edge(a, row + 1), k < 0), at(a, edge(a, row + 1), k > 0)];
      face([q[1], q[0], q[3], q[2]], [n]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
  });
}

export function sheath(b: Builder, s: Sheath): void {
  const h = (s.y1 - s.y0) / s.rows, step = Math.PI * 2 / s.cols;
  for (let row = 0; row < s.rows; row++) for (let col = 0; col < s.cols; col++) {
    const a0 = (col + (row % 2) * 0.5) * step, at = s.at(row, col);
    const make = () => { b.add(arc(s, row, a0, a0 + step), s.color(row, col), 0, 0, 0, s.o); s.on?.(a0, a0 + step, s.y0 + row * h, s.y0 + (row + 1) * h); };
    if (!at) b.as('frame', make); else if (at === 1) b.as('loose', make); else b.as('part', make, { at });
  }
}
