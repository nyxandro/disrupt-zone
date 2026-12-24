import type * as THREE from 'three';
import type { Builder } from './build';

export interface PropSpec {
  variants: number;
  /** Яркость у пола: 1 — без затенения снизу (настенное и мелочь на столах). */
  base?: number;
  /** Предмет показывает картинку с общей анимацией текстуры. */
  shared?: boolean;
  make(b: Builder, variant: number): void;
  /** Свои движущиеся меши копии: добавляются в group, возвращается покадровое обновление. */
  live?(group: THREE.Group, variant: number, seed: number): (dt: number, t: number) => void;
}
