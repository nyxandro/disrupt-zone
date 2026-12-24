/** Краски и приёмы лепки Генеральной: общее для мундира, головы и кистей. */
import * as THREE from 'three';
import { BOSS_K } from '../../../../../shared/story/levels/hr/mobs';
import { clamp01 } from '../../../../gfx/kit';
import type { Look } from '../../../mobs/people/sculpt';
import { grid, type HeadShape } from '../../../mobs/people/shapes';

export const SUIT = '#ff4f92', SUIT_DARK = '#c92d6e', PIPING = '#ffc65a', SKIN = '#ffd0ac', LIPS = '#ff1f62';
/** Пятна, сияние, разлёт бумаг и мелочь на столе подобраны для роста 15 м; дальше растут вместе с ней. */
export const GROWN = BOSS_K / 7.5;
export type P2 = readonly [number, number];

/** Лоскут по поверхности: углы снизу слева, снизу справа, сверху слева, сверху справа — как видит зритель спереди. */
export function patch(on: HeadShape, c: readonly [P2, P2, P2, P2], lift: number, nx = 5, ny = 5): THREE.BufferGeometry {
  const cols = nx + 1, rows = ny + 1, pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = i / nx, v = j / ny, m = (k: 0 | 1) => (c[0][k] * (1 - u) + c[1][k] * u) * (1 - v) + (c[2][k] * (1 - u) + c[3][k] * u) * v, x = m(0), y = m(1), o = j * cols + i;
    pos.set([x, y, on.front(x, y) - lift], o * 3); uv.set([u, v], o * 2);
  }
  return grid(pos, uv, cols, rows, false);
}
/** Краска с тенью: k(точка) умножает цвет — складки и места, куда свет не заходит. */
export function dye(hex: string, k: (p: THREE.Vector3) => number, rough = 0.62): Look {
  const base = new THREE.Color(hex); return { color: (p, out) => { out.copy(base).multiplyScalar(k(p)); }, rough };
}
/** 0 до a, 1 после b, плавно между. */
export const seg = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
