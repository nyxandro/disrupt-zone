import type { Player } from '../../shared/schema';
import type { World } from '../../shared/sim/world';
import type { Aim } from './aim';
import type { Director } from './director';
import type { Mover } from './mover';
import type { Nav } from './nav';
import type { Senses } from './senses';
import type { BotSkill, Persona } from './skill';

/** Тело бота: органы чувств, ноги, руки и заказ на текущий тик, который складывают разные части мозга. */
export interface Body {
  readonly skill: BotSkill;
  readonly who: Persona;
  readonly world: World;
  readonly dir: Director;
  readonly nav: Nav;
  readonly senses: Senses;
  readonly mover: Mover;
  readonly aim: Aim;
  /** Сдвиг расписания этого бота. */
  readonly phase: number;

  /** Кнопки помимо направления движения. */
  keys: number;
  slot: number;
  taunt: number;
  /** Желаемое направление по полу; длина не важна. */
  moveX: number; moveZ: number;
  sprint: boolean;
  /** Куда смотреть, с какой угловой скоростью уходит цель и насколько спокойно доворачивать (1 — как в бою). */
  yaw: number; pitch: number; rateYaw: number; calm: number;
  /** Разброс прицела на этот тик, рад. */
  sigma: number;
}

/** Можно ли шагнуть в эту сторону и не упереться и не свалиться. */
export function safeStep(b: Body, self: Player, dx: number, dz: number, len: number): boolean {
  const l = Math.hypot(dx, dz);
  if (l < 1e-3) return true;
  const probe = b.nav.probe;
  return probe.trace(self.x, self.y, self.z, self.x + dx / l * len, self.z + dz / l * len, b.world.broken, 0.2) && !probe.fell;
}
