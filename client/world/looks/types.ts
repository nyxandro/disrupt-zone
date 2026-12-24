import type * as THREE from 'three';
import type { LoopId } from '../../contracts';

export interface Decor { /** Склеивается вместе с предметами. */ statics: THREE.Object3D; /** Рисуется как есть. */ extra: THREE.Object3D[]; /** Живые украшения карты, раз в кадр. */ update?(dt: number, t: number, camera: THREE.Camera): void }

/** Характер места: всё, чем одна арена отличается от другой, кроме планировки и предметов. */
export interface MapLook {
  /** Откуда светит солнце (единичный вектор от арены к солнцу). В помещении без окон это «свет из фонарей крыши». */
  sunDir: THREE.Vector3;
  sun: { color: string; intensity: number };
  hemi: { sky: string; ground: string; intensity: number };
  background: string;
  /** Сила отражений от environment(). */
  envIntensity: number;
  /**
   * Запечённый рассеянный свет. sky — цвет неба и окон (может быть ярче единицы), base — цвет отражённого света;
   * openSky — вклад луча, улетевшего в открытое небо (0..1): для улицы около единицы, для закрытого здания немного.
   */
  bake: { sky: THREE.Color; base: THREE.Color; openSky: number; min: number; open: number };
  /** Небо и всё, что видно за пределами арены. */
  sky(): THREE.Object3D;
  /** Карта отражений для материалов: равнопромежуточная развёртка, яркости выше единицы допустимы. */
  environment(): THREE.DataTexture;
  /** Лучи из окон на солнечной стороне и пылинки вокруг камеры; null — не нужны. */
  air: { shafts: string | null; dust: string | null };
  /** Линии, по которым карта режется на куски для отсечения невидимого. */
  cuts: { x: readonly number[]; z: readonly number[] };
  /** Украшения, привязанные к планировке. */
  decor?(): Decor;
  /** Дальше этого живые детали предметов не рисуются и не двигаются, м. */
  liveRange: number;
  /** Шаг сетки запечённого света, м: на большой карте крупнее, иначе полы и стены рассыпаются на сотни тысяч треугольников. */
  bakeStep: number;
  /** Фоновый гул места. */
  ambience: LoopId;
}
