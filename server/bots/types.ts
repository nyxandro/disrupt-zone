import type { ArenaState, Player } from '../../shared/schema';
import type { Cmd } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';

/** 0 — стажёр, 1 — мидл, 2 — сеньор. */
export type BotLevel = 0 | 1 | 2;

export interface BotContext {
  state: ArenaState;
  world: World;
  tick: number;
}

/** Мозг одного бота. Возвращает такой же ввод, какой прислал бы человек: никаких поблажек в физике. */
export interface BotBrain {
  think(self: Player, ctx: BotContext): Cmd;
  /** Бот получил урон: повод обернуться. */
  onHurt(by: string, tick: number): void;
  onSpawn(self: Player): void;
}
export type CreateBotBrain = (id: string, level: BotLevel, world: World) => BotBrain;
