import type { AnyProp } from '../props';
import type { Machines } from '../sim/machines';

/** Материалы статичной геометрии; внешний вид задаёт client/world. */
export type SurfaceMat =
  | 'wall' | 'wallAccent' | 'wallDark' | 'brick' | 'concrete' | 'wood' | 'metal' | 'trim'
  | 'carpet' | 'carpetAccent' | 'parquet' | 'tile' | 'tileDark' | 'serverFloor' | 'ceiling'
  | 'glass' | 'window' | 'clip'
  | FactoryMat | DustMat | LevelMat;
/** Материал уровня прохождения: «уровень:имя». Вид регистрирует сам уровень (client/story/levels). */
export type LevelMat = `${LevelKey}:${string}`;
export type LevelKey = 'hr' | 'cables' | 'slop' | 'train' | 'vc' | 'cloud' | 'core';
/** Завод: полы, мостки, профлист, разметка. */
export type FactoryMat = 'epoxy' | 'epoxyLane' | 'grate' | 'corrugated' | 'corrugatedDark' | 'hazard' | 'steelBeam' | 'beltRubber' | 'factoryCeil' | 'cleanWhite';
/** Песчаный город: земля, камень, штукатурка, дерево. */
export type DustMat = 'sandGround' | 'cobble' | 'sandstone' | 'sandPlaster' | 'sandDark' | 'oldWood' | 'blueDoor' | 'stoneTrim' | 'tunnelStone';

/** Осевой блок. 'glass' разбивается, 'window' — небьющееся внешнее окно, 'clip' невидим, но не пускает игроков (пули пролетают). */
export interface MapBox {
  min: readonly [number, number, number];
  max: readonly [number, number, number];
  mat: SurfaceMat;
}

export interface PropPlacement {
  kind: AnyProp;
  x: number; y: number; z: number;
  /** Четверти оборота против часовой стрелки вокруг Y: 0 — лицом в +Z, 1 — в +X, 2 — в -Z, 3 — в -X. */
  rot?: 0 | 1 | 2 | 3;
  /** Дополнительный поворот в радианах, только для предметов с solid: false и вида «сдвинутый стул». */
  yaw?: number;
  /** Вариант внешнего вида: картинка на экране, текст плаката, цвет. */
  variant?: number;
}

/** ammo — коробка токенов: патроны ко всему; jet — джетпак. Обе встречаются только в прохождении. */
export type PickupKind = 'doshik' | 'shawarma' | 'energy' | 'coffee' | 'ammo' | 'jet';
export interface PickupSpot { kind: PickupKind; x: number; y: number; z: number }
export interface SpawnPoint { x: number; y: number; z: number; yaw: number }
export interface MapLight { x: number; y: number; z: number; color: string; intensity: number; distance: number }

export interface MapDef extends Machines {
  id: string;
  name: string;
  desc: string;
  /** Границы игрового объёма: упавший ниже min.y погибает. */
  bounds: { min: readonly [number, number, number]; max: readonly [number, number, number] };
  boxes: MapBox[];
  props: PropPlacement[];
  /** По 8 точек на команду; в дедматче при возрождении берётся самая безопасная из всех. */
  spawns: readonly [SpawnPoint[], SpawnPoint[]];
  pickups: PickupSpot[];
  lights: MapLight[];
  /** Облёт камеры в меню: точки, через которые она медленно пролетает. */
  menuPath: readonly (readonly [number, number, number])[];
}
