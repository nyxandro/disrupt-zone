import type { PropDef } from '../props';
import { ghost, onWall, solid } from './helpers';

/** Предметы арены «Dark Factory»: завод, где смену держат агенты. */
export const FACTORY_PROPS = {
  // линия
  conveyor: solid(3, 0.9, 1.2),
  conveyorEnd: solid(1.2, 0.9, 1.2),
  roboArm: solid(1.7, 2.7, 1.7, [[-0.5, 0, -0.5, 0.5, 1.15, 0.5]]),
  // Между станиной и верхней плитой видно насквозь, значит, и пуля проходит.
  press: solid(2.4, 3.2, 2, [[-1.2, 0, -1, 1.2, 0.82, 1], [-1.2, 2.3, -1, 1.2, 3.2, 1], [-0.32, 0.82, -0.32, 0.32, 2.3, 0.32], [-1.2, 0.82, -1, -0.9, 2.3, 1], [0.9, 0.82, -1, 1.2, 2.3, 1]]),
  cncMachine: solid(2.3, 2.15, 1.6),
  scanGate: solid(1.6, 2.4, 0.5, [[-0.8, 0, -0.25, -0.6, 2.4, 0.25], [0.6, 0, -0.25, 0.8, 2.4, 0.25], [-0.6, 2.1, -0.25, 0.6, 2.4, 0.25]]),
  // агенты и роботы
  agentWorker: solid(0.7, 1.75, 0.7, [[-0.25, 0, -0.25, 0.25, 1.7, 0.25]]),
  chargePod: solid(1.1, 2.35, 1),
  deliveryBot: solid(0.8, 0.75, 1),
  drone: ghost(0.9, 0.35, 0.9),
  bossHologram: ghost(1.4, 2.6, 1.4),
  // склад
  rackTall: solid(2.8, 4.2, 1.1),
  palletBoxes: solid(1.3, 1.5, 1.3),
  palletLow: solid(1.3, 0.75, 1.3),
  containerBlue: solid(6, 2.6, 2.4),
  forklift: solid(1.3, 2.2, 2.5, [[-0.65, 0, -1.1, 0.65, 1.25, 0.8], [-0.55, 1.25, -0.6, 0.55, 2.2, 0.4]]),
  barrel: solid(0.62, 0.92, 0.62),
  barrelGroup: solid(1.35, 0.92, 1.35),
  crateMetal: solid(1.2, 1.2, 1.2),
  cableReel: solid(1.25, 1.25, 0.75),
  // инженерия
  tank: solid(2.2, 3.4, 2.2),
  pipeRun: solid(3, 0.8, 0.8),
  ventUnit: solid(1.8, 1.4, 1.2),
  generator: solid(2.4, 1.6, 1.2),
  controlDesk: solid(2.4, 1.15, 1),
  powerCabinet: solid(1, 2.1, 0.5),
  turnstile: solid(1.7, 1.05, 0.9),
  highbayLamp: ghost(0.7, 0.55, 0.7),
  craneHook: ghost(0.6, 2.2, 0.5),
  // стены
  bigFan: onWall(2.2, 2.2, 0.5),
  warningBeacon: onWall(0.3, 0.42, 0.3),
  factorySign: onWall(2.6, 1.2, 0.08),
  factoryPoster: onWall(1, 1.4, 0.03),
  kpiBoard: onWall(5.4, 2.5, 0.18),
  timeClock: onWall(0.7, 1, 0.16),
  pipesWall: onWall(2.4, 2.2, 0.35),
} satisfies Record<string, PropDef>;
export type FactoryPropKind = keyof typeof FACTORY_PROPS;
