/** Еда, питьё и патроны: одинаковы в дедматче и в прохождении. */
import { PEE, sec } from '../../shared/config';
import type { PickupKind } from '../../shared/maps/types';
import type { Pickup, Player } from '../../shared/schema';
import { getSpare, setSpare } from '../../shared/sim/step';
import { W, WEAPONS } from '../../shared/weapons';
import type { ModeRules } from '../modes';
import type { Combat } from './combat';

export const touches = (p: Player, k: Pickup) => Math.abs(p.x - k.x) <= 0.95 && Math.abs(p.z - k.z) <= 0.95 && Math.abs(p.y - k.y) <= 1.3;

/** Стволы, к которым носят запасные обоймы. */
export const GUNS = [W.TOKEN, W.HALLU, W.RAIL, W.DIFFUSER, W.DARIOLET] as const;
/** Предел запаса в этом режиме, патронов. */
export const most = (rules: ModeRules, w: number) => Math.max(rules.spareMags, WEAPONS[w].mags - 1) * WEAPONS[w].mag;

/**
 * Пополнить запас из ящика с токенами: патроны ко всем стволам и вода в кулер. То, что уже в стволе, не трогает.
 * mags — сколько обойм досталось: товарищу нашедшего меньше, чем полный ящик. false — и так под завязку.
 */
export function load(p: Player, rules: ModeRules, mags = rules.boxMags): boolean {
  const before = p.spare, water = p.ammo4, tank = WEAPONS[W.COOLER].mag;
  for (const w of GUNS) setSpare(p, w, Math.min(most(rules, w), getSpare(p, w) + mags * WEAPONS[w].mag));
  p.ammo4 = Math.min(tank, water + (mags === rules.boxMags ? tank : tank * mags / rules.boxMags));
  return p.spare !== before || p.ammo4 !== water;
}

/** Съесть или забрать. false — сейчас не нужно, пусть лежит. Джетпак раздаёт прохождение само. */
export function eat(combat: Combat, p: Player, kind: PickupKind, rules: ModeRules): boolean {
  switch (kind) {
    case 'doshik': if (p.hp >= 100) return false; combat.heal(p, 35); return true;
    case 'shawarma': if (p.hp >= 100) return false; combat.heal(p, 100); return true;
    case 'energy': if (p.boostT > 60) return false; p.boostT = sec(8); p.tiltT = 0; return true;
    case 'coffee': if (p.bladder > PEE.max - 20 && p.hp >= 100) return false; p.bladder = PEE.max; combat.heal(p, 15); p.mugT = 0; return true;
    case 'ammo': return load(p, rules);
    case 'jet': return false;
  }
}
