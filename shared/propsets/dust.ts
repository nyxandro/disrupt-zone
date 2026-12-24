import type { PropDef } from '../props';
import { ghost, onWall, solid } from './helpers';

/** Предметы арены «de_bug2»: песчаный городок, где стартап развернул дата-центр. */
export const DUST_PROPS = {
  // ящики и укрытия
  woodCrate: solid(1.2, 1.2, 1.2),
  woodCrateBig: solid(1.9, 1.9, 1.9),
  dataCrate: solid(1.4, 1.65, 1.1),
  barrelRust: solid(0.62, 0.92, 0.62),
  sandbags: solid(1.7, 0.85, 0.65),
  scaffold: solid(3, 2.7, 1.4, [[-1.5, 2.45, -0.7, 1.5, 2.7, 0.7], [-1.5, 0, -0.7, -1.38, 2.45, -0.58], [1.38, 0, -0.7, 1.5, 2.45, -0.58], [-1.5, 0, 0.58, -1.38, 2.45, 0.7], [1.38, 0, 0.58, 1.5, 2.45, 0.7]]),
  // техника
  oldCar: solid(1.95, 1.45, 4.5, [[-0.97, 0, -2.25, 0.97, 0.85, 2.25], [-0.85, 0.85, -1.2, 0.85, 1.45, 1.1]]),
  cyberPickup: solid(2.1, 1.8, 5.2, [[-1.05, 0, -2.6, 1.05, 1.05, 2.6], [-0.95, 1.05, -1.6, 0.95, 1.8, 0.9]]),
  dieselGen: solid(2.2, 1.5, 1.1),
  solarPanel: solid(2, 1.5, 1.2, [[-1, 0, -0.5, 1, 0.9, 0.5]]),
  satDish: ghost(1.2, 1.4, 1.1),
  // базар
  gpuStall: solid(2.6, 2.6, 1.6, [[-1.3, 0, -0.2, 1.3, 0.95, 0.8], [-1.3, 0, -0.8, -1.2, 2.5, -0.7], [1.2, 0, -0.8, 1.3, 2.5, -0.7]]),
  clayPot: solid(0.62, 0.85, 0.62),
  clayPots: solid(1.3, 0.95, 0.9),
  rugStack: solid(1.5, 0.7, 0.9),
  stoneWell: solid(1.7, 1.1, 1.7),
  camel: solid(1.1, 2.15, 2.5, [[-0.5, 0, -1, 0.5, 1.5, 1]]),
  // зелень и живность
  palm: solid(3.4, 6.2, 3.4, [[-0.2, 0, -0.2, 0.2, 4.5, 0.2]]),
  palmYoung: solid(2, 2.6, 2, [[-0.18, 0, -0.18, 0.18, 1.1, 0.18]]),
  dryBush: ghost(0.8, 0.55, 0.8),
  chicken: ghost(1.6, 0.5, 1.6),
  // отсылки
  bombDeploy: ghost(0.5, 0.28, 0.34),
  siteMark: ghost(3.4, 0.02, 3.4),
  // стены и верёвки
  siteArrow: onWall(1.4, 0.8, 0.03),
  graffiti: onWall(2.6, 1.5, 0.02),
  wantedPoster: onWall(0.9, 1.25, 0.03),
  shutters: onWall(1.2, 1.5, 0.14),
  oldDoor: onWall(1.25, 2.35, 0.12),
  awning: onWall(2.8, 0.9, 1.5),
  wallRug: onWall(1.5, 2.1, 0.06),
  acUnit: onWall(0.95, 0.65, 0.42),
  wallLantern: onWall(0.32, 0.6, 0.4),
  cableBundle: onWall(2.6, 0.5, 0.2),
  laundryLine: ghost(5, 1, 0.2),
} satisfies Record<string, PropDef>;
export type DustPropKind = keyof typeof DUST_PROPS;
