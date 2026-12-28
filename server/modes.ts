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
  /** Сколько все боты комнаты молчат в чате после реплики любого из них. */
  botHushMs: number;
  /** Сколько обойм сверх той, что в стволе, можно носить с собой; стартовый запас влезает всегда. */
  spareMags: number;
  /** Сколько обойм к каждому стволу даёт ящик с токенами. */
  boxMags: number;
}

export const MODES: Record<string, ModeRules> = {
  deathmatch: {
    id: 'deathmatch', name: 'Командный дедматч',
    scorePerPlayer: 20, roundMs: 14 * 60_000, respawnMs: 7000, killScore: 1, spawnShieldTicks: sec(1.5), botHushMs: 20_000,
    // Ящик возвращает ровно то, с чем появляются.
    spareMags: 0, boxMags: Infinity,
  },
  story: {
    id: 'story', name: 'Прохождение',
    scorePerPlayer: 0, roundMs: 0, respawnMs: 8000, killScore: 0, spawnShieldTicks: sec(2.5), botHushMs: 30_000,
    spareMags: 4, boxMags: 2,
  },
};
