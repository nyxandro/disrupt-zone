import { breakable, type Stuff } from '../../shared/breakables';
import { PLAYER } from '../../shared/config';
import type { MapDef, PropPlacement } from '../../shared/maps/types';
import { propDef, type AnyProp } from '../../shared/props';
import { rotateBox, World } from '../../shared/sim/world';
import type { Nav } from './nav';

/** Предмет обстановки глазами бота, которому захотелось что-нибудь сломать. */
export interface Victim {
  /** Номер в map.props. */
  i: number;
  hp: number;
  stuff: Stuff;
  /** Куда целиться: середина того, во что попадает пуля. */
  x: number; y: number; z: number;
  /** Полуразмеры прицельного блока. */
  hx: number; hy: number; hz: number;
  /** Насколько мала цель: по ней решаем, попадём ли на ходу. */
  r: number;
  /** Насколько смешно это ломать. */
  love: number;
  /** Сколько ботов может месить это разом: принтер по традиции бьют вдвоём. */
  seats: number;
  /** Узел сети, с которого до предмета достаёт клавиатура; -1 — не достать. */
  node: number;
}

/** Что офисный человек давно мечтал разнести. Остальное — единица. */
const LOVE: Partial<Record<AnyProp, number>> = {
  printer: 5, coffeeMachine: 4, vending: 4, timeClock: 4, kpiBoard: 4, turnstile: 3, monitor: 2.5, monitorDual: 2.5, laptopOpen: 2, tv: 2, whiteboard: 2, clock: 2,
  crateMetal: 2.5, palletBoxes: 2.5, barrelGroup: 3, barrel: 2.5, boxStack: 2, deliveryBot: 2.5, agentWorker: 2, factoryPoster: 2, bossHologram: 3, powerCabinet: 1.5,
  woodCrate: 2.5, woodCrateBig: 2.5, dataCrate: 2.5, barrelRust: 2.5, clayPots: 3, clayPot: 3, gpuStall: 3, wantedPoster: 2, dieselGen: 2,
  poster: 1.6, posterWide: 1.6, arcade: 1.6, goldenRobot: 2, toilet: 1.8,
};
/** «МЫ — СЕМЬЯ!» — широкий плакат с этим номером картинки (client/world/props/posters.ts). */
const FAMILY = 0;
const loveOf = (p: PropPlacement) => (p.kind === 'posterWide' && p.variant === FAMILY ? 6 : LOVE[p.kind] ?? 1);

/** Ближе этого к глазам должен быть край предмета, чтобы клавиатура (2,3 м) достала наверняка. */
export const ARM = 1.9;

const cache = new WeakMap<MapDef, readonly Victim[]>();
/** Всё, что на карте разваливается до конца. Раскладка одна на все комнаты с этой картой. */
export function victimsOf(world: World, nav: Nav): readonly Victim[] {
  let list = cache.get(world.map);
  // Осматриваем целую карту: в эту могли въехать посреди боя, когда половина уже просела.
  if (!list) cache.set(world.map, (list = survey(new World(world.map), nav)));
  return list;
}

function survey(world: World, nav: Nav): Victim[] {
  const { map } = world, out: Victim[] = [];
  for (const [i, p] of map.props.entries()) {
    const b = breakable(p.kind);
    if (!b || b.proof || b.stays) continue;
    const d = propDef(p.kind), [w, h, dz] = d.size;
    let x = p.x, y = p.y + h / 2, z = p.z, hx = w / 2, hy = h / 2, hz = dz / 2;
    if (d.solid) {
      const l = d.boxes?.[0] ?? [-w / 2, 0, -dz / 2, w / 2, h, dz / 2], r = rotateBox(l, p.rot ?? 0);
      x += (r[0] + r[2]) / 2; z += (r[1] + r[3]) / 2; y = p.y + (l[1] + l[4]) / 2;
      hx = (r[2] - r[0]) / 2; hy = (l[4] - l[1]) / 2; hz = (r[3] - r[1]) / 2;
    } else {
      const a = (p.rot ?? 0) * Math.PI / 2 + (p.yaw ?? 0);
      // Настенное висит спинкой на плоскости: его середина вынесена вперёд.
      if (d.wall) { x += Math.sin(a) * dz / 2; z += Math.cos(a) * dz / 2; }
      if (Math.abs(Math.sin(a)) > 0.7) [hx, hz] = [hz, hx];
    }
    // Подставка под дошираком сама не разваливается (server/room/breakables.ts): зря не долбим.
    if (map.pickups.some((k) => Math.abs(k.y - p.y - h) < 0.15 && Math.abs(k.x - p.x) < Math.max(w, dz) / 2 && Math.abs(k.z - p.z) < Math.max(w, dz) / 2)) continue;
    const v: Victim = { i, hp: b.hp, stuff: b.stuff, x, y, z, hx, hy, hz, r: Math.min(Math.max(hx, hz), hy), love: loveOf(p), seats: p.kind === 'printer' ? 2 : 1, node: -1 };
    v.node = foothold(world, nav, v);
    out.push(v);
  }
  return out;
}

/** Середина и полувысота того, что от предмета ещё стоит: у побитого верх опустился, и прежняя середина висит в пустоте над обломками. */
export function remains(world: World, v: Victim): { y: number; hy: number } {
  const low = v.y - v.hy, top = Math.min(v.y + v.hy, world.topOf(v.i) ?? Infinity);
  return { y: (low + top) / 2, hy: (top - low) / 2 };
}
/** Ближайшая к глазам точка предмета; k — какую долю предмета считать целью, от середины: по самой кромке легко промазать. */
export function nearest(world: World, v: Victim, x: number, y: number, z: number, k: number, out: { x: number; y: number; z: number; d: number }): void {
  const left = remains(world, v);
  const c = (a: number, m: number, h: number) => Math.max(m - h * k, Math.min(m + h * k, a));
  out.x = c(x, v.x, v.hx); out.y = c(y, left.y, left.hy); out.z = c(z, v.z, v.hz);
  out.d = Math.hypot(out.x - x, out.y - y, out.z - z);
}

const near = { x: 0, y: 0, z: 0, d: 0 };
/** Откуда бить клавиатурой: с пола, вплотную, ничего не загораживает. */
function foothold(world: World, nav: Nav, v: Victim): number {
  let best = -1, bd = ARM - 0.15;
  const reach = Math.max(v.hx, v.hz) + ARM;
  for (let n = 0; n < nav.count; n++) {
    if (!nav.ground[n] || !nav.main[n] || Math.abs(nav.x[n] - v.x) > reach || Math.abs(nav.z[n] - v.z) > reach) continue;
    const eye = nav.y[n] + PLAYER.eye;
    if (Math.abs(eye - v.y) > v.hy + ARM) continue;
    nearest(world, v, nav.x[n], eye, nav.z[n], 0.7, near);
    if (near.d < bd && opens(world, v, nav.x[n], eye, nav.z[n], near.x, near.y, near.z)) { bd = near.d; best = n; }
  }
  return best;
}

/** Долетит ли пуля от глаз до этой точки предмета: по дороге ни стены, ни стекла, ни чужой мебели. */
export function opens(world: World, v: Victim, ex: number, ey: number, ez: number, x: number, y: number, z: number): boolean {
  const dx = x - ex, dy = y - ey, dz = z - ez, l = Math.hypot(dx, dy, dz);
  if (l < 0.05) return true;
  const hit = world.ray(ex, ey, ez, dx / l, dy / l, dz / l, l - 0.02);
  return !hit || world.propOf[hit.box] === v.i;
}
