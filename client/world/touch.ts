/**
 * Что мир знает о точке, в которую попали: чем там покрыта стена, как она освещена, какая деталь мебели под пулей.
 * Эффекты спрашивают по игровому миру (World) и не знают, как он нарисован.
 */
import type * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import type { Touched } from './breakage';

export interface Touch {
  /** Запечённый свет на грани: выбоина обязана быть освещена так же, как стена вокруг. */
  light(x: number, y: number, z: number, nx: number, ny: number, nz: number, out: THREE.Color): THREE.Color;
  /** Деталь предмета под точкой; null — предмет целиком живой, разглядывать нечего. */
  prop(i: number, x: number, y: number, z: number): Touched | null;
}
const known = new WeakMap<World, Touch>();
export const setTouch = (w: World, t: Touch): void => { known.set(w, t); };
/** null — этот мир никто не рисует. */
export const touchOf = (w: World): Touch | null => known.get(w) ?? null;
