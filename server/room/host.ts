/** Что бою нужно от комнаты. Дематч и прохождение дают разные ответы, сам бой о них не знает. */
import type { RewindView } from '@colyseus/core';
import type { FxEvent, V3 } from '../../shared/protocol';
import type { ArenaState, Player } from '../../shared/schema';
import type { World } from '../../shared/sim/world';
import type { ModeRules } from '../modes';
import type { Body } from './body';

export interface CombatHost {
  readonly state: ArenaState;
  readonly world: World;
  readonly rules: ModeRules;
  tick: number;
  /** Мобы и боссы; в дедматче их нет. */
  readonly mobs: MobTargets | null;
  /** Разрушаемая обстановка. */
  readonly props: PropDamage;
  now(): number;
  body(id: string): Body;
  /** Мир глазами стрелка с поправкой на задержку; null для бота. */
  viewOf(p: Player): RewindView | null;
  fx(e: FxEvent): void;
  onKill(victim: Player, killer: Player | null, weapon: number): void;
  onHurt(victim: Player, by: string): void;
  onSoaked(victim: Player, by: Player): void;
  /** Здоровье кончилось. true — комната сама решила, что будет (в прохождении раненый лежит и ждёт помощи). */
  onDown(victim: Player, by: string, weapon: number, line: string): boolean;
  /** Упал за край мира. true — комната вернула его на место сама. */
  onFell(p: Player): boolean;
}

export interface MobHit { id: string; t: number; crit: boolean; /** Номер зоны попадания из описания моба. */ part: number }

export interface MobTargets {
  /** Кого задевает луч, от ближнего к дальнему, каждый моб не больше раза. Направление единичное. */
  ray(view: RewindView | null, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, fat: number): MobHit[];
  /** Мобы, чья поверхность ближе r. at — ближайшая к центру точка их тела. */
  near(x: number, y: number, z: number, r: number): { id: string; dist: number; at: V3; part: number }[];
  /** dir — куда толкает, единичный; push — сила толчка, м/с. */
  damage(id: string, by: Player | null, dmg: number, weapon: number, hit: { crit: boolean; part: number; at: V3; dir: V3; push: number }): void;
  /** Облили: вода и моча замыкают электронику. k — доля секунды под струёй. */
  soak(id: string, by: Player, what: 'pee' | 'water', k: number, at: V3): void;
  /** Капча: нейросети зависают. */
  blind(id: string, by: Player | null, seconds: number): void;
  /** Насмешка: мобы бросаются на насмешника. */
  taunt(id: string, by: Player): void;
}

export interface PropDamage {
  /** Луч выстрела прошёл отсюда до t = max: мелочь на столах бьётся, не останавливая пулю. Блок box — во что упёрся, или -1. */
  shot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, box: number, dmg: number): void;
  blast(x: number, y: number, z: number, r: number, dmg: number): void;
}
