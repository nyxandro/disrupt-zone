import type * as THREE from 'three';
import type { SurfaceMat } from '../../../shared/maps/types';
import type { Crumb } from './crumbs';

/** Отделки, которых нет среди материалов карты: например, верх стены или изнанка потолка. */
export type ExtraSkin = 'factoryRoof' | 'steelTop' | 'dustRoof' | 'stoneTop';

export interface Skin {
  /** Сколько метров накрывает один повтор рисунка. */
  u: number; v: number;
  rough: number; metal?: number;
  /** Матовая: дешёвый материал без блика. */
  flat?: boolean;
  /** Чем крошится под пулями и что под ним (skins/crumbs.ts). */
  crumb: Crumb;
  map(): THREE.Texture;
  glowMap?(): THREE.Texture; glow?: number;
}
/** Чем покрыты верх и низ блока, если не тем же, чем бока. */
export type Sides = Partial<Record<SurfaceMat, { top?: SurfaceMat | ExtraSkin; bottom?: SurfaceMat | ExtraSkin }>>;
