import type { PropDef } from '../props';

/** Обычный предмет: габарит и, если нужно, точные блоки столкновений. */
export const solid = (w: number, h: number, d: number, boxes?: PropDef['boxes']): PropDef => ({ size: [w, h, d], solid: true, boxes });
/** Сквозь него ходят и стреляют: мелочь, подвесное, живность. */
export const ghost = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false });
/** Настенное: спинка на плоскости z=0, лицо в +Z. */
export const onWall = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false, wall: true });
