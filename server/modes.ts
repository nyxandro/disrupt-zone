import { sec } from '../shared/config';

/** Правила режима. Новый режим — ещё одна запись здесь, движение и оружие о режимах не знают. */
export interface ModeRules {
  id: string;
  name: string;
  /** Лимит очков = столько на каждого бойца большей команды: и дуэль, и 5 на 5 длятся похоже. */
  scorePerPlayer: number;
  roundMs: number;
  respawnMs: number;
  /** Сколько очков команде за убийство. */
  killScore: number;
  spawnShieldTicks: number;
}

export const MODES: Record<string, ModeRules> = {
  deathmatch: {
    id: 'deathmatch', name: 'Командный дедматч',
    scorePerPlayer: 20, roundMs: 10 * 60_000, respawnMs: 3000, killScore: 1, spawnShieldTicks: sec(1.5),
  },
  story: {
    id: 'story', name: 'Прохождение',
    scorePerPlayer: 0, roundMs: 0, respawnMs: 6000, killScore: 0, spawnShieldTicks: sec(2.5),
  },
};
