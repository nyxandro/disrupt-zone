/**
 * Пастух: выводит на свет врагов, до которых не добраться, — дрона под настилом, гадюку, оставшуюся ярусом ниже.
 * Сквозь пол их не видно, спускаться за ними некуда, а волна без них не кончится.
 */
import type { V3 } from '../../../../shared/protocol';
import type { Flow, Stage } from '../../api';

/** Как часто смотреть, с; сколько раз подряд никто его не видит; на сколько метров ниже отряда — уже «свалился». */
const EVERY = 0.25, PATIENCE = 20, BELOW = 5;
/** Ярус боя: y — высота пола; air — открытое место в воздухе, видное отовсюду, где стоит отряд; floor — где на этом ярусе вылезать пешему. */
export interface Tier { y: number; air: V3; floor?: readonly V3[] }
/** Ярусов может быть несколько: отряд сдуло потоком наверх — враг выходит там, где отряд теперь, а не там, где его ждали. */
export function* herd(s: Stage, ...tiers: readonly [Tier, ...Tier[]]): Flow {
  const lost = new Map<string, number>();
  for (;;) {
    yield* s.wait(EVERY);
    if (!s.squad.length) continue;
    const low = Math.min(...s.squad.map((p) => p.y)), tier = tiers.reduce((a, b) => (Math.abs(b.y - low) < Math.abs(a.y - low) ? b : a));
    for (const m of s.mobs) {
      const to = m.def.move === 'fly' ? tier.air : m.def.move === 'walk' && m.s.y < low - BELOW ? tier.floor : undefined;
      if (!to || !m.alive || s.squad.some((p) => s.sees(m, p))) { lost.delete(m.id); continue; }
      const n = (lost.get(m.id) ?? 0) + 1;
      if (n < PATIENCE) { lost.set(m.id, n); continue; }
      lost.delete(m.id);
      s.bring(m, to);
    }
  }
}
