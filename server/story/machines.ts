/** Механизмы карты со стороны сервера: переключить, отправить площадку, ударить ловушкой, вернуть всё к началу отрезка. */
import { PLAYER, sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import { MoverMove, type Player } from '../../shared/schema';
import { hazardAt, type HazardState, type Mover } from '../../shared/sim/machines';
import type { StoryHost } from './host';

/** Площадка трогается чуть позже приказа: за это время о нём узнают все клиенты, и у них она не прыгнет вдогонку. */
const START_LAG = 14;
/** Ловушка бьёт одного и того же не чаще. */
const TRAP_GAP = sec(0.6);

/** Что было включено и где стояли площадки в начале отрезка. */
export interface MachineSnap { on: ReadonlyMap<string, boolean>; movers: ReadonlyMap<string, number> }

export class Machines {
  /** Что включают словом set: id → включено ли в исходном положении. */
  private readonly known = new Map<string, boolean>();
  private readonly movers = new Map<string, Mover>();
  private readonly hitAt = new Map<string, number>();
  private readonly trap: HazardState = { phase: 'off', k: 0, pos: [0, 0, 0] };

  constructor(private readonly h: StoryHost, private readonly struck: (p: Player, dmg: number, push: V3 | null) => void) {
    const { map, movers } = h.world;
    for (const g of map.gates ?? []) this.known.set(g.id, false);
    for (const d of [...(map.rails ?? []), ...(map.pads ?? []), ...(map.flows ?? []), ...(map.hazards ?? [])]) this.known.set(d.id, !d.off);
    for (const m of movers) this.movers.set(m.def.id, m);
  }

  set(id: string, on: boolean, quiet = false): void {
    const { world, state } = this.h, first = this.known.get(id);
    if (first === undefined) throw new Error(`MACHINE_UNKNOWN: механизма «${id}» на карте «${world.map.id}» нет, есть: ${[...this.known.keys()].join(', ')}`);
    if ((world.switched.get(id) ?? first) === on) return;
    world.setSwitch(id, on);
    state.story.on.set(id, on);
    if (!quiet) this.h.fx({ k: 'switch', id, on });
  }

  // ───────────── площадки ─────────────

  private mover(id: string): Mover {
    const m = this.movers.get(id);
    if (!m) throw new Error(`MOVER_UNKNOWN: площадки «${id}» на карте «${this.h.world.map.id}» нет, есть: ${[...this.movers.keys()].join(', ')}`);
    return m;
  }
  /** Отправить к точке пути; вернёт тик прибытия. */
  send(id: string, to: number): number {
    const m = this.mover(id), goal = m.path.at[to];
    if (m.def.mode !== 'call') throw new Error(`MOVER_NOT_CALL: площадка «${id}» ходит сама, отправить её нельзя`);
    if (goal === undefined) throw new Error(`MOVER_STOP_UNKNOWN: у площадки «${id}» нет точки пути ${to}, есть 0..${m.path.at.length - 1}`);
    if (m.run.to !== goal) {
      const p = this.at(id);
      this.run(m, m.path.nearest(p[0], p[1], p[2]), goal, this.h.tick + START_LAG);
    }
    return m.run.at + m.ticks(m.run.from, m.run.to);
  }
  private run(m: Mover, from: number, to: number, at: number) {
    m.run = { from, to, at };
    const { movers } = this.h.state.story, old = movers.get(m.def.id);
    if (old) { old.from = from; old.to = to; old.at = at; return; }
    const v = new MoverMove();
    v.from = from; v.to = to; v.at = at;
    movers.set(m.def.id, v);
  }
  at(id: string): V3 { return this.mover(id).pos(this.h.world.clock, [0, 0, 0]); }

  // ───────────── начало отрезка ─────────────

  /** Дошли сами: включить то, что по описанию отрезка уже включено, остальное не трогать. */
  enter(on: Readonly<Record<string, boolean>>, movers: Readonly<Record<string, number>>) {
    for (const [id, v] of Object.entries(on)) this.set(id, v);
    for (const [id, to] of Object.entries(movers)) this.send(id, to);
  }
  snap(): MachineSnap {
    return { on: new Map(this.h.world.switched), movers: new Map([...this.movers].filter(([, m]) => m.def.mode === 'call').map(([id, m]) => [id, m.run.to])) };
  }
  /** Вернуть всё, как было в начале отрезка: площадки уже стоят на местах. */
  load(s: MachineSnap) {
    const { world, state } = this.h;
    for (const [id, first] of this.known) this.set(id, s.on.get(id) ?? first, true);
    for (const [id, d] of s.movers) { const m = this.mover(id); if (m.run.to !== d || m.run.from !== d) this.run(m, d, d, this.h.tick); }
    this.hitAt.clear();
    // Блоки площадок переставляются только при смене тика: заставляем пересчитать этот же.
    if (state.story.movers.size) { world.clock = -1; world.setClock(this.h.tick); }
  }

  // ───────────── ловушки ─────────────

  tick() {
    const { world, squad, tick } = this.h, { trap } = this;
    for (const { def, path } of world.hazards) {
      if (!world.works(def) || hazardAt(def, path, tick, trap).phase !== 'on') continue;
      const [x, y, z] = trap.pos, b = def.box;
      for (const p of squad) {
        if (p.x + PLAYER.half < x + b[0] || p.x - PLAYER.half > x + b[3] || p.z + PLAYER.half < z + b[2] || p.z - PLAYER.half > z + b[5]) continue;
        if (p.y + (p.crouch ? PLAYER.crouchHeight : PLAYER.height) < y + b[1] || p.y > y + b[4]) continue;
        if (tick < (this.hitAt.get(p.id) ?? 0)) continue;
        this.hitAt.set(p.id, tick + TRAP_GAP);
        this.struck(p, def.dmg, def.push ? [def.push[0], def.push[1], def.push[2]] : null);
      }
    }
  }
  /** Задевает ли точку пола какая-нибудь ловушка, хотя бы иногда: туда нельзя возвращать упавших. */
  risky(x: number, y: number, z: number): boolean {
    return this.h.world.hazards.some(({ def, path }) => {
      const b = def.box, lo = path?.min ?? [0, 0, 0], hi = path?.max ?? [0, 0, 0];
      return x > def.at[0] + lo[0] + b[0] - 0.5 && x < def.at[0] + hi[0] + b[3] + 0.5 && y + PLAYER.height > def.at[1] + lo[1] + b[1] && y < def.at[1] + hi[1] + b[4]
        && z > def.at[2] + lo[2] + b[2] - 0.5 && z < def.at[2] + hi[2] + b[5] + 0.5;
    });
  }
}
