/** Еда и питьё: одинаковы в дедматче и в прохождении. */
import { PEE, sec } from '../../shared/config';
import type { PickupKind } from '../../shared/maps/types';
import type { Pickup, Player } from '../../shared/schema';
import type { Combat } from './combat';

export const touches = (p: Player, k: Pickup) => Math.abs(p.x - k.x) <= 0.95 && Math.abs(p.z - k.z) <= 0.95 && Math.abs(p.y - k.y) <= 1.3;

/** Съесть. false — сейчас не нужно, пусть лежит. Патроны и джетпак раздаёт прохождение само. */
export function eat(combat: Combat, p: Player, kind: PickupKind): boolean {
  switch (kind) {
    case 'doshik': if (p.hp >= 100) return false; combat.heal(p, 35); return true;
    case 'shawarma': if (p.hp >= 100) return false; combat.heal(p, 100); return true;
    case 'energy': if (p.boostT > 60) return false; p.boostT = sec(8); p.tiltT = 0; return true;
    case 'coffee': if (p.bladder > PEE.max - 20 && p.hp >= 100) return false; p.bladder = PEE.max; combat.heal(p, 15); p.mugT = 0; return true;
    case 'ammo': case 'jet': return false;
  }
}
