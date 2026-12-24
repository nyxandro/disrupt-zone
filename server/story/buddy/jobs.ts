/** Кто за что берётся: рычаги, плиты, кнопки, грузы и раненые. Каждой точке — свой напарник, люди выбирают первыми. */
import { REACH, sec } from '../../../shared/config';
import type { V3 } from '../../../shared/protocol';
import type { Player } from '../../../shared/schema';
import { BTN, GEAR } from '../../../shared/sim/step';
import type { UseSpot } from '../../../shared/story/types';
import type { Orders, StoryHost } from '../host';
import type { Atlas } from './atlas';

export interface Job { readonly spot: UseSpot; readonly at: V3; /** Плиту и рычаг не отпускают. */ readonly held: boolean }
/** Сколько даём людям, прежде чем нажать самим: это их приключение. */
const GRACE = { button: sec(5), hold: sec(3), item: sec(8), socket: sec(8), lever: 0, plate: 0 } as const;

export class Jobs {
  /** Кто при деле: id бота → точка. */
  readonly of = new Map<string, Job>();
  /** Кто поднимает раненого: id раненого → id бота. */
  readonly medic = new Map<string, string>();
  private readonly liveAt = new Map<string, number>();
  private readonly stands = new Map<string, V3>();
  /** Кто от какой точки отступился, потому что дороги нет, и до какого тика: «бот|точка». */
  private readonly declined = new Map<string, number>();
  private goSince = 0;

  constructor(private readonly h: StoryHost, private readonly atlas: () => Atlas) {}

  clear(): void { this.of.clear(); this.medic.clear(); this.liveAt.clear(); this.declined.clear(); }
  /** Не дойти: пусть берётся другой, а этот не стоит столбом. */
  decline(id: string, spot: UseSpot, until: number): void { this.declined.set(`${id}|${spot.id}`, until); this.of.delete(id); }

  /** Пара раз в секунду: раздать всё заново, не дёргая тех, кто уже взялся. */
  assign(bots: readonly Player[], humans: readonly Player[], o: Orders | null): void {
    const { tick, level, state: { players, story } } = this.h;
    const down = [...players.values()].filter((p) => p.alive && p.downT > 0), free = new Set(bots);
    this.nurse(down, bots);
    for (const id of this.medic.values()) for (const b of bots) if (b.id === id) free.delete(b);
    this.goSince = o?.go && !o.use ? this.goSince || tick : 0;

    const old = new Map(this.of), want: { spot: UseSpot; at: V3; rank: number }[] = [];
    this.of.clear();
    let carriers = 0, heavy: { spot: UseSpot; at: V3 } | undefined;
    for (const p of players.values()) if (p.gear & GEAR.CARRY) carriers++;
    for (const spot of level.uses) {
      const st = story.uses.get(spot.id);
      if (!st?.live) { this.liveAt.delete(spot.id); continue; }
      if (!this.liveAt.has(spot.id)) this.liveAt.set(spot.id, tick);
      const at = this.where(spot), held = isHeld(spot), ordered = o?.use === spot.id;
      if (spot.kind === 'socket') {
        // К гнезду идёт только тот, у кого груз.
        const b = near([...free].filter((p) => p.gear & GEAR.CARRY), at);
        if (b) { this.of.set(b.id, { spot, at, held }); free.delete(b); }
        continue;
      }
      if (spot.kind === 'item' && carriers > 0 && !ordered) continue;
      // Шкалу, которую бот уже крутит, не отнимаем, даже если приказ перешёл к соседней: там справится свободный.
      const mine = spot.kind === 'hold' && st.by > 0 ? bots.find((b) => old.get(b.id)?.spot === spot && dist(b, at) < 3) : undefined;
      if (mine && free.has(mine)) { this.of.set(mine.id, { spot, at, held }); free.delete(mine); heavy = { spot, at }; continue; }
      if (!held && !ordered && o) continue;
      if (humans.length && tick - this.liveAt.get(spot.id)! < GRACE[spot.kind] && humans.some((p) => dist(p, at) < 30)) continue;
      // Человек у рычага — его и рычаг. Но держать должен именно он: иначе бот отпустит собственную ручку, как только кто-то подойдёт поболтать.
      const r = spot.reach ?? (spot.kind === 'plate' ? REACH.plate : REACH.use), ours = bots.filter((b) => old.get(b.id)?.spot === spot && (b.btn & BTN.USE) !== 0 && dist(b, at) < r).length;
      if (humans.some((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < r && Math.abs(p.y - spot.y) < 2.4 && (spot.kind === 'plate' || st.by > ours)) && spot.kind !== 'hold') continue;
      want.push({ spot, at, rank: ordered ? 0 : held ? 1 : 2 });
    }
    // Несущий груз не жмёт ничего: нажмёт — уронит.
    for (const b of free) if (b.gear & GEAR.CARRY) free.delete(b);
    want.sort((a, b) => a.rank - b.rank);
    for (const w of want) {
      let b: Player | null = null;
      for (const p of free) if (old.get(p.id)?.spot === w.spot) b = p;
      b ??= near([...free].filter((p) => tick >= (this.declined.get(`${p.id}|${w.spot.id}`) ?? 0)), w.at);
      if (!b) continue;
      free.delete(b);
      this.of.set(b.id, { spot: w.spot, at: w.at, held: isHeld(w.spot) });
    }
    // Держать вдвоём быстрее.
    heavy ??= want.find((w) => w.spot.kind === 'hold');
    if (heavy && !o?.go) for (const b of free) if (dist(b, heavy.at) < 25) this.of.set(b.id, { spot: heavy.spot, at: heavy.at, held: false });
    // Все при рычагах, а идти некому: одного отпускаем, защёлка подержит за него.
    if (!humans.length && o?.go && !free.size && tick - this.goSince > 30) {
      const go = o.go, busy = bots.filter((b) => this.of.get(b.id)?.held), b = near(busy, go);
      if (b) this.of.delete(b.id);
    }
  }

  private nurse(down: readonly Player[], bots: readonly Player[]): void {
    for (const id of [...this.medic.keys()]) if (!down.some((p) => p.id === id)) this.medic.delete(id);
    const taken = new Set(this.medic.values());
    // Людей поднимаем раньше своих.
    for (const p of [...down].sort((a, b) => Number(a.bot) - Number(b.bot) || a.downT - b.downT)) {
      const now = this.medic.get(p.id);
      if (now && bots.some((b) => b.id === now)) continue;
      const b = near(bots.filter((x) => !taken.has(x.id)), [p.x, p.y, p.z]);
      if (!b) { this.medic.delete(p.id); continue; }
      this.medic.set(p.id, b.id); taken.add(b.id);
    }
  }

  /** Где точка сейчас и откуда до неё дотянуться. */
  private where(spot: UseSpot): V3 {
    if (spot.kind === 'item') {
      // Уроненный груз лежит там, где стоит его метка.
      const m = this.h.state.story.marks.get(`use:${spot.id}`);
      return m ? [m.x, m.y, m.z] : [spot.x, spot.y, spot.z];
    }
    let at = this.stands.get(spot.id);
    if (!at) this.stands.set(spot.id, at = spot.kind === 'plate' ? [spot.x, spot.y, spot.z] : this.stand(spot));
    return at;
  }
  private stand(spot: UseSpot): V3 {
    const { nav, rim } = this.atlas(), { world } = this.h, r = Math.max(0.6, (spot.reach ?? REACH.use) - 0.6), a = (spot.rot ?? 0) * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a);
    let best: V3 = [spot.x, spot.y, spot.z], bs = Infinity;
    for (const y of [spot.y, spot.y - 1.2, spot.y - 2.2]) for (const n of this.atlas().around(spot.x, y, spot.z, r, [])) {
      const x = nav.x[n], ny = nav.y[n], z = nav.z[n], front = (x - spot.x) * fx + (z - spot.z) * fz;
      if (spot.y - ny <= -1.2 || spot.y - ny >= 2.3 || rim[n] === 2) continue;
      const eye = ny + 1.4, sx = spot.x + fx * 0.25, sz = spot.z + fz * 0.25, clear = world.sees(x, eye, z, sx, Math.max(spot.y + 0.4, ny + 0.4), sz);
      const s = Math.abs(Math.hypot(x - spot.x, z - spot.z) - Math.min(1, r)) + (front < 0 ? 1.5 : 0) + (clear ? 0 : 3);
      if (s < bs) { bs = s; best = [x, ny, z]; }
    }
    return best;
  }
}

export const isHeld = (s: UseSpot) => s.kind === 'lever' || s.kind === 'plate';
const dist = (p: Player, at: V3) => Math.hypot(p.x - at[0], (p.y - at[1]) * 2, p.z - at[2]);
function near(list: readonly Player[], at: V3): Player | null {
  let best: Player | null = null, bd = Infinity;
  for (const p of list) { const d = dist(p, at); if (d < bd) { bd = d; best = p; } }
  return best;
}
