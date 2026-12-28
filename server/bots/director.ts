import type { Player } from '../../shared/schema';
import type { World } from '../../shared/sim/world';
import { WEAPONS } from '../../shared/weapons';
import { navFor, type Nav } from './nav';
import type { BotContext } from './types';
import { Veil } from './veil';
import { victimsOf, type Victim } from './victims';

/** Звук боя, который бот может услышать. */
export interface Noise { x: number; y: number; z: number; team: number; by: string; tick: number; reach: number }
const NOISES = 24;
/** На сколько тиков предмет занят: ломающий продлевает заявку сам, а от убитого она остывает. */
const CLAIM = 12;

interface Track { shots: number; alive: boolean; taunt: number; seenTick: number }

/**
 * Общее для всех ботов одной комнаты: список игроков, звуки боя, посещённые места
 * и очередь на тяжёлые вычисления. Обновляется один раз за тик, первым же ботом.
 */
export class Director {
  readonly nav: Nav;
  readonly veil: Veil;
  readonly players: Player[] = [];
  readonly noises: Noise[] = Array.from({ length: NOISES }, () => ({ x: 0, y: 0, z: 0, team: -1, by: '', tick: -1e9, reach: 0 }));
  /** Место последней стычки. */
  readonly battle = { x: 0, y: 0, z: 0, tick: -1e9 };
  /** Когда команда последний раз заглядывала в точку интереса. */
  readonly visited: readonly [Float64Array, Float64Array];
  /** Что на карте можно разнести. */
  readonly victims: readonly Victim[];

  private tick = -1;
  private noiseAt = 0;
  private searches = 0;
  private nextPhase = 0;
  private readonly tracks = new Map<string, Track>();
  /** Кто какой предмет сейчас ломает. */
  private readonly claims = new Map<string, { i: number; until: number }>();

  constructor(world: World) {
    this.nav = navFor(world); this.veil = new Veil(world); this.victims = victimsOf(world, this.nav);
    this.visited = [new Float64Array(this.nav.spots.length).fill(-1e6), new Float64Array(this.nav.spots.length).fill(-1e6)];
  }

  /** Сдвиг расписания, чтобы боты думали вразнобой. */
  phase(): number { return this.nextPhase++; }

  begin(ctx: BotContext): void {
    if (ctx.tick === this.tick) return;
    // Счётчик тиков пошёл назад — комната начала бой заново.
    if (ctx.tick < this.tick) this.forget();
    this.tick = ctx.tick;
    this.searches = 1;
    const list = this.players;
    list.length = 0;
    ctx.state.players.forEach((p) => { list.push(p); });
    for (const p of list) {
      let tr = this.tracks.get(p.id);
      if (!tr) { tr = { shots: p.shots, alive: p.alive, taunt: p.taunt, seenTick: ctx.tick }; this.tracks.set(p.id, tr); }
      tr.seenTick = ctx.tick;
      if (p.shots !== tr.shots) {
        tr.shots = p.shots;
        // Пальбу по мебели слышно так же, но стычка — это не она: иначе все сбегались бы к расстрелянному принтеру, а не в бой.
        this.noise(p, WEAPONS[p.weapon].melee ? 9 : p.weapon === 4 ? 14 : 34, (this.claims.get(p.id)?.until ?? 0) <= ctx.tick);
      }
      if (p.taunt !== tr.taunt) { tr.taunt = p.taunt; if (p.taunt) this.noise(p, 15, false); }
      if (p.alive !== tr.alive) {
        tr.alive = p.alive;
        if (!p.alive) this.mark(p);
      }
    }
    if (ctx.tick % 600 === 0) for (const [id, tr] of this.tracks) if (tr.seenTick !== ctx.tick) this.tracks.delete(id);
  }

  /** Поиск пути дорогой: не больше одного на тик на всю комнату. */
  takeSearch(): boolean {
    if (this.searches <= 0) return false;
    this.searches--;
    return true;
  }

  /** Занять предмет на ближайшие тики. false — его уже ломают, и лишние руки там ни к чему. */
  claim(v: Victim, id: string, tick: number): boolean {
    let others = 0;
    for (const [who, c] of this.claims) if (who !== id && c.i === v.i && c.until > tick) others++;
    if (others >= v.seats) return false;
    const own = this.claims.get(id);
    if (own) { own.i = v.i; own.until = tick + CLAIM; } else this.claims.set(id, { i: v.i, until: tick + CLAIM });
    return true;
  }

  private noise(p: Player, reach: number, fight: boolean): void {
    let n: Noise | undefined;
    // Очередь из пулемёта — один звук, а не двенадцать в секунду.
    for (const o of this.noises) if (o.by === p.id && this.tick - o.tick < 40) { n = o; break; }
    if (!n) { n = this.noises[this.noiseAt]; this.noiseAt = (this.noiseAt + 1) % NOISES; }
    n.x = p.x; n.y = p.y; n.z = p.z; n.team = p.team; n.by = p.id; n.tick = this.tick; n.reach = reach;
    if (fight) this.mark(p);
  }

  private mark(p: Player): void {
    this.battle.x = p.x; this.battle.y = p.y; this.battle.z = p.z; this.battle.tick = this.tick;
  }

  private forget(): void {
    for (const n of this.noises) n.tick = -1e9;
    this.battle.tick = -1e9;
    this.visited[0].fill(-1e6); this.visited[1].fill(-1e6);
    this.tracks.clear(); this.claims.clear();
  }
}

const directors = new WeakMap<World, Director>();
export function directorFor(world: World): Director {
  let d = directors.get(world);
  if (!d) { d = new Director(world); directors.set(world, d); }
  return d;
}
