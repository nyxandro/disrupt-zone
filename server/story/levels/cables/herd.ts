/**
 * Пастух: выводит на свет врагов, до которых не добраться, — дрона под настилом, гадюку, свалившуюся ярусом ниже.
 * Сквозь пол их не видно, спускаться за ними некуда, а волна без них не кончится.
 */
import type { V3 } from '../../../../shared/protocol';
import type { Flow, Stage } from '../../api';

/** Как часто смотреть, с; сколько раз подряд никто его не видит; на сколько метров ниже отряда — уже «свалился». */
const EVERY = 0.25, PATIENCE = 20, BELOW = 5;
/** air — открытое место в воздухе, видное отовсюду, где стоит отряд; floor — куда поднять свалившегося пешего. */
export function* herd(s: Stage, air: V3, floor?: V3): Flow {
  const lost = new Map<string, number>();
  for (;;) {
    yield* s.wait(EVERY);
    if (!s.squad.length) continue;
    const low = Math.min(...s.squad.map((p) => p.y));
    for (const m of s.mobs) {
      const to = m.def.move === 'fly' ? air : m.def.move === 'walk' && m.s.y < low - BELOW ? floor : undefined;
      if (!to || !m.alive || s.squad.some((p) => s.sees(m, p))) { lost.delete(m.id); continue; }
      const n = (lost.get(m.id) ?? 0) + 1;
      if (n < PATIENCE) { lost.set(m.id, n); continue; }
      lost.delete(m.id);
      m.s.x = to[0]; m.s.y = to[1]; m.s.z = to[2]; m.vx = m.vy = m.vz = 0;
    }
  }
}
