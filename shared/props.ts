import type { LevelKey } from './maps/types';
import { DUST_PROPS } from './propsets/dust';
import { FACTORY_PROPS } from './propsets/factory';

/**
 * Каталог предметов обстановки: габариты и столкновения.
 * Начало координат предмета — центр по X/Z, низ по Y. Лицевая сторона смотрит в +Z.
 * Настенные предметы: спинка на плоскости z=0, сам предмет выступает в +Z.
 * size = [ширина X, высота Y, глубина Z] в метрах; визуал обязан уложиться в эти габариты.
 * solid: false — сквозь предмет можно ходить и стрелять (мелочь на столах, настенное).
 */
export interface PropDef {
  size: readonly [number, number, number];
  solid: boolean;
  wall?: boolean;
  /** Точные блоки столкновений [minX,minY,minZ,maxX,maxY,maxZ]; без них берётся весь габарит. */
  boxes?: readonly (readonly [number, number, number, number, number, number])[];
}

const p = (w: number, h: number, d: number, solid = true, boxes?: PropDef['boxes']): PropDef => ({ size: [w, h, d], solid, boxes });
const wall = (w: number, h: number, d: number): PropDef => ({ size: [w, h, d], solid: false, wall: true });

export const PROPS = {
  ...FACTORY_PROPS,
  ...DUST_PROPS,
  // рабочие места
  desk: p(1.6, 0.75, 0.8),
  bossDesk: p(2.6, 0.8, 1.1),
  chair: p(0.6, 1.1, 0.6, true, [[-0.25, 0, -0.25, 0.25, 0.5, 0.25]]),
  gamerChair: p(0.7, 1.35, 0.7, true, [[-0.3, 0, -0.3, 0.3, 0.55, 0.3]]),
  monitor: p(0.7, 0.55, 0.22, false),
  monitorDual: p(1.3, 0.6, 0.3, false),
  laptopOpen: p(0.38, 0.28, 0.3, false),
  deskClutter: p(0.7, 0.25, 0.4, false),
  paperStack: p(0.32, 0.18, 0.24, false),
  rubberDuck: p(0.16, 0.17, 0.18, false),
  partition: p(1.6, 1.35, 0.08),
  // кухня
  waterCooler: p(0.42, 1.35, 0.42),
  coffeeMachine: p(0.5, 0.55, 0.5, true),
  counter: p(2, 0.92, 0.65),
  fridge: p(0.85, 1.95, 0.8),
  microwave: p(0.55, 0.32, 0.4, false),
  kitchenTable: p(1.4, 0.76, 1.4),
  barStool: p(0.42, 0.78, 0.42, false),
  vending: p(1.05, 1.95, 0.85),
  // отдых
  sofa: p(2.1, 0.85, 0.95, true, [[-1.05, 0, -0.475, 1.05, 0.45, 0.475], [-1.05, 0.45, -0.475, 1.05, 0.85, -0.2]]),
  beanbag: p(0.95, 0.65, 0.95, true, [[-0.4, 0, -0.4, 0.4, 0.45, 0.4]]),
  arcade: p(0.8, 1.85, 0.85),
  pingpong: p(2.74, 0.9, 1.52, true, [[-1.37, 0, -0.76, 1.37, 0.76, 0.76]]),
  aquarium: p(1.5, 1.4, 0.55),
  // переговорки
  meetingTable: p(3.8, 0.76, 1.5),
  whiteboard: wall(2.2, 1.25, 0.09),
  tv: wall(1.9, 1.1, 0.1),
  // серверная
  serverRack: p(0.75, 2.15, 1),
  cableMess: p(1.2, 0.12, 1.2, false),
  // туалет
  toilet: p(0.5, 0.85, 0.72, true, [[-0.22, 0, -0.36, 0.22, 0.45, 0.36]]),
  urinal: { size: [0.42, 0.75, 0.36], solid: false, wall: true } as PropDef,
  sink: p(0.65, 0.92, 0.5),
  mirror: wall(1.3, 0.95, 0.05),
  // прочее
  plant: p(0.55, 1.35, 0.55, true, [[-0.2, 0, -0.2, 0.2, 0.55, 0.2]]),
  bigPlant: p(0.95, 2.2, 0.95, true, [[-0.25, 0, -0.25, 0.25, 0.7, 0.25]]),
  shelf: p(1.3, 2.05, 0.42),
  printer: p(0.72, 1.12, 0.7),
  boxStack: p(0.95, 1.05, 0.95),
  trashBin: p(0.36, 0.52, 0.36, false),
  receptionDesk: p(3.2, 1.12, 0.85),
  goldenRobot: p(1.1, 2.6, 1.1),
  floorLamp: p(0.45, 1.75, 0.45, false),
  ceilingLamp: p(1.5, 0.12, 0.35, false),
  poster: wall(1, 1.4, 0.03),
  posterWide: wall(2, 1.1, 0.03),
  neonSign: wall(2.6, 0.8, 0.12),
  clock: wall(0.5, 0.5, 0.07),
  extinguisher: wall(0.25, 0.62, 0.24),
  ledTicker: wall(4, 0.45, 0.1),
} satisfies Record<string, PropDef>;

export type PropKind = keyof typeof PROPS;
/** Предмет уровня прохождения: «уровень:имя». Габариты лежат в shared/story/levels/<уровень>/props.ts. */
export type LevelProp = `${LevelKey}:${string}`;
export type AnyProp = PropKind | LevelProp;
const levelProps = new Map<string, PropDef>();
export function registerProps(level: LevelKey, defs: Record<string, PropDef>): void {
  for (const [k, d] of Object.entries(defs)) levelProps.set(`${level}:${k}`, d);
}
export function propDef(kind: AnyProp): PropDef {
  const d = Object.hasOwn(PROPS, kind) ? PROPS[kind as PropKind] : levelProps.get(kind);
  if (!d) throw new Error(`PROP_KIND_UNKNOWN: у предмета «${kind}» нет габаритов`);
  return d;
}
export const PROP_KINDS = Object.keys(PROPS) as PropKind[];
