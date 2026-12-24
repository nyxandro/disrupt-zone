/**
 * Чем отряд управляет механизмами: кнопки, рычаги, плиты, грузы и гнёзда. Здесь же — руки помощи раненым.
 * Правило одиночки: когда рычагов и плит включено больше, чем людей в отряде (или человек один, а остальные
 * отошли от компьютера), точка держится сама ещё несколько секунд после того, как её отпустили. Поэтому задание
 * на троих проходимо и одному.
 */
import { SQUAD_SIZE, TICK_RATE, sec } from '../../shared/config';
import type { V3 } from '../../shared/protocol';
import { UseState, type Player } from '../../shared/schema';
import { BTN, GEAR } from '../../shared/sim/step';
import type { UseSpot } from '../../shared/story/types';
import type { Crew, Member } from './crew';
import type { StoryHost } from './host';
import { helpKey } from './rescue';

/** С какого расстояния достают до точки, если уровень не сказал иначе; у плиты — половина стороны. */
const REACH = 2.2;
const PLATE = 0.9;
const HELP_REACH = 2;
/** Насколько быстрее держать вдвоём и втроём. */
const TOGETHER = [0, 1, 1.8, 2.4] as const;
/** Шкала откатывается медленнее, чем растёт: отпустил на секунду — не всё пропало. */
const ROLLBACK = 0.6;
const LATCH_SEC = 6;
const FADE = sec(1);
/** Кто столько не нажимал ничего, на рычаги не помощник: задание должно быть по силам остальным. */
const AWAY = sec(45);

export interface Spot {
  readonly def: UseSpot; readonly st: UseState;
  armed: boolean;
  /** Звать ли к ней людей и ботов. */
  lure: boolean;
  /** Рычаг или плита, которых use() уже дождался: погаснут, если сценарий о них больше не спрашивает. asked — когда спросил. */
  fade: boolean; asked: number;
  /** Шкала hold, 0..1. */
  progress: number;
  /** Рычаг держат, на плите стоят — или их ещё держит защёлка. */
  active: boolean;
  /** Тиков до щелчка и сколько их было. */
  latch: number; latchOf: number;
  /** Кто держит прямо сейчас. */
  readonly by: Player[];
  /** Где точка сейчас: груз переезжает. */
  at: V3; moved: boolean;
  /** Груз лежит на площадке: её номер и сдвиг от её начала. */
  mover: number; off: V3;
  /** У кого груз в руках; груз уже в гнезде. */
  carrier: string; spent: boolean;
}
export type HandSnap = ReadonlyMap<string, { done: boolean; at: V3; moved: boolean; spent: boolean }>;

export class Hands {
  readonly spots = new Map<string, Spot>();

  constructor(private readonly h: StoryHost, private readonly crew: Crew) {
    for (const def of h.level.uses) {
      if (this.spots.has(def.id)) throw new Error(`USE_TWICE: две точки «${def.id}» на уровне «${h.level.key}»`);
      if (def.kind === 'hold' && !def.seconds) throw new Error(`USE_NO_SECONDS: у точки «${def.id}» не сказано, сколько секунд её держать`);
      const st = new UseState();
      h.state.story.uses.set(def.id, st);
      this.spots.set(def.id, { def, st, armed: false, lure: false, fade: false, asked: 0, progress: 0, active: false, latch: 0, latchOf: 0, by: [], at: [def.x, def.y, def.z], moved: false, mover: -1, off: [0, 0, 0], carrier: '', spent: false });
    }
  }

  spot(id: string): Spot {
    const s = this.spots.get(id);
    if (!s) throw new Error(`USE_UNKNOWN: точки «${id}» на уровне «${this.h.level.key}» нет, есть: ${[...this.spots.keys()].join(', ')}`);
    return s;
  }

  // ───────────── для сценария ─────────────

  arm(id: string, on: boolean) {
    const s = this.spot(id);
    s.fade = false;
    if (s.armed === on) return;
    s.armed = on; s.progress = 0; s.latch = 0;
    this.live(s);
    if (on) return;
    if (held(s)) s.st.done = false;
    s.lure = s.active = false; s.by.length = 0; s.st.k = 0; s.st.by = s.carrier ? 1 : 0;
  }
  lure(id: string, on: boolean) { this.spot(id).lure = on; }
  /** use() дождался: звать к точке больше незачем. */
  served(id: string) { const s = this.spot(id); s.lure = false; s.fade = held(s); s.asked = this.h.tick; }
  /** Вопрос сценария: пока он следит за рычагом, рычаг живёт. */
  ask(id: string): boolean { this.spot(id).asked = this.h.tick; return this.used(id); }
  used(id: string): boolean {
    const s = this.spot(id);
    return held(s) ? s.active : s.def.kind === 'item' ? s.carrier !== '' || s.spent : s.st.done;
  }
  reset(id: string) {
    const s = this.spot(id);
    if (s.carrier) { const p = this.h.state.players.get(s.carrier); if (p) this.free(p, this.crew.of(p)); }
    s.carrier = ''; s.spent = false; s.at = [s.def.x, s.def.y, s.def.z]; s.moved = false; s.mover = -1;
    s.progress = 0; s.active = false; s.latch = 0; s.st.done = false; s.st.k = 0; s.st.by = 0;
    this.live(s);
  }
  private live(s: Spot) { s.st.live = s.armed && (held(s) || !s.st.done); }

  // ───────────── начало отрезка ─────────────

  /** Погасить всё, что осталось от прошлого отрезка, и запомнить. base — где на повторе будет ждать груз, который сейчас в руках. */
  settle(base: V3): HandSnap {
    const out = new Map<string, { done: boolean; at: V3; moved: boolean; spent: boolean }>();
    for (const [id, s] of this.spots) {
      this.arm(id, false);
      out.set(id, { done: s.st.done && !s.carrier, at: s.carrier ? base : [...s.at], moved: s.moved || s.carrier !== '', spent: s.spent });
    }
    return out;
  }
  load(snap: HandSnap) {
    for (const [id, was] of snap) {
      this.arm(id, false); this.reset(id);
      const s = this.spot(id);
      s.st.done = was.done; s.spent = was.spent; s.at = [...was.at]; s.moved = was.moved;
    }
  }

  // ───────────── руки ─────────────

  /** Отпустить всё: ранен, погиб или ушёл. Груз остаётся лежать. */
  letGo(p: Player) {
    const m = this.crew.of(p);
    m.busy = ''; m.charge = false; m.press = false;
    if (m.cargo) this.putDown(p, m);
  }
  private free(p: Player, m: Member) { m.cargo = ''; p.gear &= ~GEAR.CARRY; }
  private putDown(p: Player, m: Member) {
    const s = this.spot(m.cargo), { world } = this.h;
    this.free(p, m);
    s.carrier = ''; s.st.done = false; s.st.by = 0; s.moved = true; s.mover = -1;
    const floor = world.ray(p.x, p.y + 0.5, p.z, 0, -1, 0, 5);
    s.at = floor ? [p.x, p.y + 0.5 - floor.t, p.z] : [...m.safe];
    if (floor) {
      // Уронили на ходящую площадку — груз едет с ней.
      s.mover = world.standingOn(s.at[0], s.at[1], s.at[2], world.clock);
      if (s.mover >= 0) { const o = world.movers[s.mover].pos(world.clock, [0, 0, 0]); s.off = [s.at[0] - o[0], s.at[1] - o[1], s.at[2] - o[2]]; }
    }
    this.live(s);
  }

  tick() {
    const { players } = this.h.state;
    for (const s of this.spots.values()) {
      s.by.length = 0;
      if (s.mover >= 0 && !s.carrier) { const { world } = this.h, o = world.movers[s.mover].pos(world.clock, [0, 0, 0]); s.at = [o[0] + s.off[0], o[1] + s.off[1], o[2] + s.off[2]]; }
    }
    for (const p of players.values()) this.crew.of(p).helpers.length = 0;
    for (const p of players.values()) if (p.alive) this.hand(p, this.crew.of(p));
    const latch = this.grace();
    for (const [id, s] of this.spots) {
      if (s.fade && this.h.tick - s.asked > FADE) this.arm(id, false);
      if (s.armed) this.turn(s, latch);
    }
  }

  private hand(p: Player, m: Member) {
    const fresh = m.press;
    if (fresh) m.charge = true;
    m.press = false;
    if (!fresh && !(p.btn & BTN.USE)) { m.busy = ''; m.charge = false; return; }
    if (m.busy && this.grip(p, m)) return;
    m.busy = '';
    const t = this.pick(p, m);
    if (!t) { if (fresh && m.cargo) { m.charge = false; this.putDown(p, m); } return; }
    if (typeof t === 'string') { m.busy = t; this.grip(p, m); this.fx(t, p, 'press'); return; }
    const { kind, id } = t.def;
    if (kind === 'hold' || kind === 'lever') { m.busy = id; t.by.push(p); this.fx(id, p, 'press'); return; }
    if (!m.charge) return;
    m.charge = false; m.uses++;
    this.fx(id, p, 'press');
    if (kind === 'item') {
      t.carrier = p.id; t.mover = -1; m.cargo = id; p.gear |= GEAR.CARRY;
      t.st.by = 1;
    }
    this.finish(t, p);
  }
  /** Держит ли всё ещё то, за что взялся. */
  private grip(p: Player, m: Member): boolean {
    const s = this.spots.get(m.busy);
    if (s) { if (!s.armed || !s.st.live || !reaches(p, s)) return false; s.by.push(p); return true; }
    const mate = [...this.h.state.players.values()].find((x) => helpKey(x.id) === m.busy);
    if (!mate || m.down || !this.crew.of(mate).down || !near(p, mate)) return false;
    this.crew.of(mate).helpers.push(p);
    return true;
  }
  /** До чего дотянется: раненый товарищ важнее точек. Лёжа рычаг держать можно, а помогать и носить — нет. */
  private pick(p: Player, m: Member): Spot | string | null {
    let best: Spot | string | null = null, bd = Infinity;
    if (!m.down) for (const mate of this.h.state.players.values()) {
      const t = this.crew.of(mate), d = Math.hypot(mate.x - p.x, mate.z - p.z);
      if (mate !== p && mate.alive && t.down && !t.auto && near(p, mate) && d < bd) { best = helpKey(mate.id); bd = d; }
    }
    if (best || m.cargo) return best;
    for (const s of this.spots.values()) {
      const { kind } = s.def, d = Math.hypot(s.at[0] - p.x, s.at[2] - p.z);
      if (!s.st.live || kind === 'plate' || kind === 'socket' || (kind === 'item' && m.down) || !reaches(p, s) || d >= bd) continue;
      best = s; bd = d;
    }
    return best;
  }

  // ───────────── точки ─────────────

  /** Сколько тиков точка держится сама, когда отпустили. */
  private grace(): number {
    let need = 0;
    for (const s of this.spots.values()) if (s.armed && held(s)) need++;
    let able = 0;
    for (const p of this.h.state.players.values()) if (p.bot || this.h.tick - this.crew.of(p).seen < AWAY) able++;
    return able <= 1 || need > able ? sec(LATCH_SEC * Math.max(1, need - able)) : 0;
  }

  private turn(s: Spot, latch: number) {
    const { def, st, by } = s, { players } = this.h.state;
    switch (def.kind) {
      case 'hold': {
        if (st.done) return;
        const step = 1 / (def.seconds! * TICK_RATE), was = st.by;
        if (by.length) s.progress += step * TOGETHER[Math.min(SQUAD_SIZE, by.length)];
        else if (s.progress > 0) { if (was) this.fx(def.id, null, 'fail'); s.progress = Math.max(0, s.progress - step * ROLLBACK); }
        if (s.progress >= 1) { for (const p of by) this.crew.of(p).uses++; this.finish(s, by[0]); return; }
        show(st, s.progress * 100, by.length);
        return;
      }
      case 'plate':
        for (const p of players.values()) {
          const r = def.reach ?? PLATE;
          if (p.alive && p.grounded && Math.abs(p.x - s.at[0]) < r && Math.abs(p.z - s.at[2]) < r && Math.abs(p.y - s.at[1]) < 0.6) by.push(p);
        }
      // дальше плита работает как рычаг
      case 'lever': {
        if (by.length) { s.latch = s.latchOf = latch; if (!s.active) { s.active = true; for (const p of by) this.crew.of(p).uses++; this.fx(def.id, by[0], 'done'); } }
        else if (s.active && --s.latch < 0) { s.active = false; this.fx(def.id, null, 'fail'); }
        if (st.done !== s.active) st.done = s.active;
        show(st, by.length ? 100 : s.active ? (s.latch / s.latchOf) * 100 : 0, by.length);
        return;
      }
      case 'socket':
        for (const p of players.values()) {
          const m = this.crew.of(p);
          if (st.done || !p.alive || !m.cargo || !reaches(p, s)) continue;
          const cargo = this.spot(m.cargo);
          this.free(p, m);
          cargo.carrier = ''; cargo.spent = true; cargo.st.by = 0; m.uses++;
          this.finish(s, p);
        }
        return;
    }
  }
  private finish(s: Spot, p: Player) {
    s.st.done = true; s.st.live = false;
    show(s.st, 100, s.st.by);
    this.fx(s.def.id, p, 'done');
  }
  private fx(id: string, p: Player | null, what: 'press' | 'done' | 'fail') { this.h.fx({ k: 'use', id, who: p?.id ?? '', what }); }
}

export const held = (s: Spot) => s.def.kind === 'lever' || s.def.kind === 'plate';
const show = (st: UseState, k: number, by: number) => { const r = Math.round(k); if (st.k !== r) st.k = r; if (st.by !== by) st.by = by; };
/** Точка может стоять на полу и висеть на стене, поэтому по высоте достают с запасом. */
const reaches = (p: Player, s: Spot) => Math.hypot(p.x - s.at[0], p.z - s.at[2]) <= (s.def.reach ?? REACH) && s.at[1] - p.y > -1.3 && s.at[1] - p.y < 2.4;
const near = (p: Player, mate: Player) => Math.hypot(p.x - mate.x, p.z - mate.z) <= HELP_REACH && Math.abs(p.y - mate.y) < 1.5;
