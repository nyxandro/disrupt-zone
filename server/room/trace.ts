import type { RewindView } from '@colyseus/core';
import { rayPlayer, type World } from '../../shared/sim/world';
import type { Player } from '../../shared/schema';
import type { V3 } from '../../shared/protocol';
import type { MobHit, MobTargets } from './host';

export interface Seen { x: number; y: number; z: number }
const POS = ['x', 'y', 'z'] as const;
const scratch: Seen = { x: 0, y: 0, z: 0 };

/** Где стрелок видел цель. Для бота (view = null) берётся настоящее положение. */
export function seenAt(view: RewindView | null, target: Player): Seen {
  if (view) return view.read(target, POS, scratch);
  scratch.x = target.x; scratch.y = target.y; scratch.z = target.z;
  return scratch;
}

export interface TraceHit { target: Player; t: number; head: boolean }
export interface TraceResult {
  players: TraceHit[];
  mobs: MobHit[];
  /** Разбитые по пути стёкла. */
  glass: { i: number; p: V3 }[];
  end: V3;
  normal: V3 | null;
  t: number;
  /** Блок мира, о который остановилась пуля, или -1. */
  box: number;
}

/**
 * Прямой выстрел: пробивает стёкла, останавливается о стену,
 * попадает в первого игрока или моба (или во всех на линии, если pierce).
 */
export function trace(world: World, targets: Iterable<Player>, foes: MobTargets | null, view: RewindView | null,
  ox: number, oy: number, oz: number, d: { x: number; y: number; z: number }, range: number, pierce: boolean, fat: number): TraceResult {
  const wall = world.ray(ox, oy, oz, d.x, d.y, d.z, range, true);
  let end = wall ? wall.t : range;
  const players: TraceHit[] = [];
  for (const target of targets) {
    const s = seenAt(view, target);
    const h = rayPlayer(ox, oy, oz, d.x, d.y, d.z, end, s.x, s.y, s.z, target.crouch, fat);
    if (h) players.push({ target, t: h.t, head: h.head });
  }
  players.sort((a, b) => a.t - b.t);
  const mobs = foes ? foes.ray(view, ox, oy, oz, d.x, d.y, d.z, end, fat) : [];
  if (!pierce && players.length + mobs.length > 0) {
    if (mobs.length && (!players.length || mobs[0].t < players[0].t)) { mobs.length = 1; players.length = 0; end = mobs[0].t; }
    else { players.length = 1; mobs.length = 0; end = players[0].t; }
  }

  const glass: { i: number; p: V3 }[] = [];
  for (let from = 0, guard = 0; guard < 8; guard++) {
    const g = world.ray(ox + d.x * from, oy + d.y * from, oz + d.z * from, d.x, d.y, d.z, end - from);
    if (!g || world.glassOf[g.box] < 0) break;
    const t = from + g.t;
    glass.push({ i: world.glassOf[g.box], p: [ox + d.x * t, oy + d.y * t, oz + d.z * t] });
    from = t + 0.12;
    if (from >= end) break;
  }
  const hitWall = wall && end === wall.t;
  return { players, mobs, glass, t: end, box: hitWall ? wall.box : -1, end: [ox + d.x * end, oy + d.y * end, oz + d.z * end], normal: hitWall ? [wall.nx, wall.ny, wall.nz] : null };
}
