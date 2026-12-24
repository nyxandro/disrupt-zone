/** Припасы: подборы карты и добытое с мобов, патроны, джетпаки. */
import { JET, PICKUP_PLACES, sec } from '../../shared/config';
import type { PickupKind } from '../../shared/maps/types';
import type { V3 } from '../../shared/protocol';
import { Pickup, type Player } from '../../shared/schema';
import { GEAR, getSpare } from '../../shared/sim/step';
import { W, WEAPONS } from '../../shared/weapons';
import { eat, touches } from '../room/pickups';
import type { Crew } from './crew';
import type { StoryHost } from './host';

/** Через сколько припас карты появляется снова. Дольше, чем в дедматче: еду здесь ещё надо заслужить. */
const RESPAWN: Record<PickupKind, number> = { doshik: sec(40), shawarma: sec(90), energy: sec(60), coffee: sec(45), ammo: sec(35), jet: sec(4) };
/** Добытое с мобов лежит недолго и не копится сверх меры. */
const LOOT_LIFE = sec(45);
/** Сколько добычи лежит разом: дальше новая ложится вместо самой старой. */
const LOOT_PLACES = 24;
/** Отработавшее место добычи прячем под карту, когда у клиента доиграет подбор: иначе на полу останется пустой круг. */
const HIDE_AFTER = sec(1);
const HIDDEN = -1000;
/** Пол настолько ниже отряда — уже не пол, а дно: за добычей туда не полезут. */
const DEEP = 5;
/** Запас прохождения, обойм сверх той, что в стволе; коробка даёт нашедшему две, товарищам по одной. */
const SPARE_MAGS = 4;
const BOX_MAGS = 2;
const SHARED_MAGS = 1;
const GUNS = [W.TOKEN, W.HALLU, W.RAIL, W.DIFFUSER] as const;

export class Supplies {
  /** Тик, когда припас карты вернётся; добыча — когда пропадёт, а уже забранная — когда спрячется. */
  private readonly at: number[] = [];
  /** Сколько первых мест занимают припасы карты; дальше — добыча, её места используются снова. */
  private readonly fixed: number;
  private readonly loot: number;

  constructor(private readonly h: StoryHost, private readonly crew: Crew) {
    for (const s of h.level.map.pickups) this.add(s.kind, s.x, s.y, s.z);
    this.fixed = this.at.length;
    this.loot = Math.min(LOOT_PLACES, PICKUP_PLACES - this.fixed);
    if (this.loot < 2) throw new Error(`PICKUPS_TOO_MANY: на уровне «${h.level.key}» ${this.fixed} припасов, а мест вместе с добычей всего ${PICKUP_PLACES}`);
  }
  private add(kind: PickupKind, x: number, y: number, z: number): number {
    const k = new Pickup();
    k.kind = kind; k.x = x; k.y = y; k.z = z; k.active = true;
    this.h.state.pickups.push(k);
    return this.at.push(0) - 1;
  }

  drop(kind: PickupKind, at: V3): void {
    const { world, state, tick, squad } = this.h, list = state.pickups;
    // Моб мог погибнуть в воздухе или над пропастью: припас ложится на пол, а если пола нет — к ногам ближайшего из отряда.
    const floor = world.ray(at[0], at[1] + 0.4, at[2], 0, -1, 0, 40);
    let [x, y, z] = [at[0], floor ? at[1] + 0.4 - floor.t : -Infinity, at[2]];
    if (y < Math.max(world.map.bounds.min[1], Math.min(...squad.map((p) => p.y)) - DEEP)) {
      const near = squad.toSorted((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      if (!near) return;
      [x, y, z] = this.crew.of(near).safe;
    }
    let i = -1;
    for (let k = this.fixed; k < this.at.length; k++) if (!list[k].active) { i = k; break; }
    if (i < 0 && this.at.length - this.fixed >= this.loot) { i = this.fixed; for (let k = i; k < this.at.length; k++) if (this.at[k] < this.at[i]) i = k; }
    if (i < 0) i = this.add(kind, x, y, z);
    else { const p = list[i]; p.kind = kind; p.x = x; p.y = y; p.z = z; p.active = true; }
    this.at[i] = tick + LOOT_LIFE;
    this.h.fx({ k: 'pickupUp', i });
  }

  tick(): void {
    const { state: { pickups }, tick, squad } = this.h;
    for (let i = 0; i < this.at.length; i++) {
      const k = pickups[i], own = i < this.fixed;
      if (!k.active) {
        if (tick < this.at[i]) continue;
        if (own) { k.active = true; this.h.fx({ k: 'pickupUp', i }); } else if (k.y !== HIDDEN) k.y = HIDDEN;
        continue;
      }
      if (!own && tick >= this.at[i]) { k.active = false; this.at[i] = tick + HIDE_AFTER; continue; }
      const kind = k.kind as PickupKind;
      for (const p of squad) {
        if (!touches(p, k) || !this.take(p, kind)) continue;
        k.active = false;
        this.at[i] = tick + (own ? RESPAWN[kind] : HIDE_AFTER);
        this.h.fx({ k: 'pickup', id: p.id, i, kind });
        break;
      }
    }
  }
  private take(p: Player, kind: PickupKind): boolean {
    if (kind === 'jet') {
      if (p.gear & GEAR.JET) return false;
      this.crew.of(p).jet = true; p.gear |= GEAR.JET; p.fuel = JET.fuel;
      return true;
    }
    if (kind !== 'ammo') return eat(this.h.combat, p, kind);
    if (!load(p, BOX_MAGS)) return false;
    for (const mate of this.h.squad) if (mate !== p) load(mate, SHARED_MAGS);
    return true;
  }

  /** Всё на местах, добычи нет: отрезок начинается заново. */
  reset(): void {
    const { pickups } = this.h.state;
    for (let i = 0; i < this.at.length; i++) { pickups[i].active = i < this.fixed; if (i >= this.fixed) pickups[i].y = HIDDEN; this.at[i] = 0; }
  }
}

/** Добавить обойм ко всем стволам, у кулера — долить бак. false — и так под завязку. */
function load(p: Player, mags: number): boolean {
  const before = p.spare, water = p.ammo4;
  p.spare = GUNS.reduce<number>((sum, w) => sum + Math.min(SPARE_MAGS * WEAPONS[w].mag, getSpare(p, w) + mags * WEAPONS[w].mag) * 256 ** w, 0);
  p.ammo4 = Math.min(WEAPONS[W.COOLER].mag, water + (WEAPONS[W.COOLER].mag * mags) / BOX_MAGS);
  return p.spare !== before || p.ammo4 !== water;
}

/** Что выпадет с моба: чаще то, чего отряду сейчас не хватает. hp — прочность моба, rnd — 0..1. */
export function lootFor(squad: readonly Player[], hp: number, rnd: number): PickupKind {
  const n = squad.length || 1;
  const hurt = squad.reduce((s, p) => s + 1 - p.hp / 100, 0) / n;
  const dry = 1 - squad.reduce((s, p) => s + GUNS.reduce<number>((t, w) => t + getSpare(p, w) / (SPARE_MAGS * WEAPONS[w].mag), 0) / GUNS.length, 0) / n;
  const bag: [PickupKind, number][] = [['ammo', 0.25 + dry * 2], [hp >= 300 ? 'shawarma' : 'doshik', 0.15 + hurt * 2], ['coffee', 0.15], ['energy', 0.15]];
  let at = rnd * bag.reduce((s, [, w]) => s + w, 0);
  for (const [kind, w] of bag) if ((at -= w) <= 0) return kind;
  return 'ammo';
}

/** Здоровье и патроны до полного. */
export function refill(h: StoryHost, p: Player): void {
  h.combat.heal(p, 100);
  p.ammo0 = WEAPONS[0].mag; p.ammo1 = WEAPONS[1].mag; p.ammo2 = WEAPONS[2].mag; p.ammo3 = WEAPONS[3].mag; p.ammo4 = WEAPONS[4].mag;
  p.reloadT = 0;
  load(p, SPARE_MAGS);
}
