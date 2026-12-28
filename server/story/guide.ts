/** Куда идти: метки на экранах людей и подсказки ботам-напарникам. */
import type { V3 } from '../../shared/protocol';
import { Mark } from '../../shared/schema';
import { MOB } from '../../shared/story/mobs';
import type { MobBody, Zone } from './api';
import { held, type Hands, type Spot } from './hands';
import type { BuddyMind, Orders, StoryHost } from './host';

/** Как часто обновляются метки и подсказки, тиков. */
const EVERY = 6;
/** Метка точки не нужна, если рядом уже стоит метка цели. */
const NEAR_GOAL = 3;
/** Враги дальше этого — ботам пора идти к ним самим. */
const HUNT_FROM = 10;

export type Want = () => Orders | null;
interface MarkAt { at: V3; icon: string; text: string }

export class Guide {
  private goals: MarkAt[] = [];
  /** Виды врагов, которых назвала цель. */
  private named: readonly string[] = [];
  private readonly wants: Want[] = [];
  private manual: Orders | null = null;
  private sent = '';

  /** foes: few — недобитые, которых пора показать людям; all — за кем боты идут сами; seen — все, кто на сцене. */
  constructor(private readonly h: StoryHost, private readonly hands: Hands, private readonly buddies: BuddyMind, private readonly foes: { few(): readonly MobBody[]; all(): readonly MobBody[]; seen(): readonly MobBody[] }) {}

  clear() { this.goals = []; this.named = []; this.wants.length = 0; this.manual = null; this.tick(true); }
  goal(at: readonly V3[], icon: string, named: readonly string[]) { this.goals = at.map((p) => ({ at: p, icon, text: '' })); this.named = named; this.tick(true); }

  /** Добавить подсказку; вернёт, как её убрать. Дело сделано — и личная подсказка сценария тоже устарела. */
  want(w: Want): () => void {
    this.wants.push(w);
    return () => { const i = this.wants.indexOf(w); if (i >= 0) { this.wants.splice(i, 1); this.manual = null; } };
  }
  order(o: Orders | null) { this.manual = o; this.tick(true); }

  tick(now = false) {
    if (!now && this.h.tick % EVERY) return;
    this.mark();
    const auto = this.next(), all = this.manual ? { ...auto, ...this.manual } : auto, key = JSON.stringify(all);
    if (key === this.sent) return;
    this.sent = key;
    this.buddies.orders(all);
  }

  // ───────────── боты ─────────────

  private next(): Orders | null {
    const orders = this.wants.map((w) => w()).filter((o) => o !== null);
    // Сначала — точка, которой ещё никто не занят: пока один держит рычаг, второй идёт к следующему.
    const uses = orders.filter((o) => o.use).map((o) => this.fetch(this.hands.spot(o.use!)));
    // Шкалу уже крутят, а свободных рук нет: пусть докрутят, иначе приказ скачет между точками и не сделана ни одна.
    const busy = new Set([...this.hands.spots.values()].flatMap((s) => s.by.map((p) => p.id))), half = uses.find((s) => s.def.kind === 'hold' && s.by.length > 0);
    if (half && this.h.squad.every((p) => busy.has(p.id))) return { use: half.def.id };
    const idle = uses.find((s) => !s.active && s.by.length === 0) ?? [...this.hands.spots.values()].find((s) => s.lure && held(s) && !s.active && s.by.length === 0);
    if (idle) return { use: idle.def.id };
    const go = orders.findLast((o) => !o.use);
    return go ?? (uses.length ? { use: uses[uses.length - 1].def.id } : this.hunt(this.foes.all()));
  }
  /** К гнезду идут с грузом: пока его никто не взял, цель — сам груз. */
  private fetch(s: Spot): Spot {
    if (s.def.kind !== 'socket') return s;
    let loose: Spot | null = null;
    for (const x of this.hands.spots.values()) {
      if (x.carrier) return s;
      if (x.def.kind === 'item' && x.st.live) loose ??= x;
    }
    return loose ?? s;
  }
  /** Идти к ближайшему из врагов, если никого из отряда рядом с ними нет. */
  private hunt(list: readonly MobBody[]): Orders | null {
    let best: MobBody | null = null, bd = Infinity;
    for (const m of list) for (const p of this.h.squad) {
      const d = Math.hypot(m.s.x - p.x, (m.s.y - p.y) * 2, m.s.z - p.z);
      if (d < bd) { bd = d; best = m; }
    }
    return best && bd > HUNT_FROM ? { go: [Math.round(best.s.x), Math.round(best.s.y * 10) / 10, Math.round(best.s.z)] } : null;
  }

  // ───────────── метки ─────────────

  /** Живые того вида, до которого дошла очередь. Переманенный на нашу сторону — уже не цель. */
  private wanted(): readonly MobBody[] {
    if (!this.named.length) return [];
    const here = this.foes.seen().filter((m) => !(m.s.flags & MOB.ALLY)), kind = this.named.find((k) => here.some((m) => m.def.key === k));
    return here.filter((m) => m.def.key === kind);
  }

  private mark() {
    const { marks } = this.h.state.story, want = new Map<string, MarkAt>();
    this.goals.forEach((g, i) => want.set(`goal:${i}`, g));
    // Сценарий ждёт отряд в каком-то месте, а метки не поставил: ставим сами.
    if (!this.goals.length) { const go = this.wants.map((w) => w()?.go).findLast((x) => x); if (go) want.set('reach', { at: go, icon: 'goal', text: '' }); }
    for (const [id, s] of this.hands.spots) {
      if (!s.st.live || s.active || (held(s) && !s.lure)) continue;
      const item = s.def.kind === 'item';
      // Груз, который сдвинули с места, клиент рисует там, где стоит его метка: её не прячем никогда.
      if (!s.moved && this.goals.some((g) => Math.hypot(g.at[0] - s.at[0], g.at[1] - s.at[1], g.at[2] - s.at[2]) < NEAR_GOAL)) continue;
      want.set(`use:${id}`, { at: s.at, icon: item ? 'item' : 'use', text: s.def.prompt });
    }
    for (const m of [...this.wanted(), ...this.foes.few()]) want.set(`kill:${m.id}`, { at: [m.s.x, m.s.y + m.def.top, m.s.z], icon: 'kill', text: '' });
    for (const k of [...marks.keys()]) if (!want.has(k)) marks.delete(k);
    for (const [k, w] of want) {
      const old = marks.get(k), [x, y, z] = w.at;
      if (old) { if (old.x !== x) old.x = x; if (old.y !== y) old.y = y; if (old.z !== z) old.z = z; if (old.icon !== w.icon) old.icon = w.icon; continue; }
      const m = new Mark();
      m.x = x; m.y = y; m.z = z; m.icon = w.icon; m.text = w.text;
      marks.set(k, m);
    }
  }
}

export const zoneCenter = (z: Zone): V3 => ('box' in z ? [(z.box[0] + z.box[3]) / 2, z.box[1], (z.box[2] + z.box[5]) / 2] : z.at);
export function inZone(z: Zone, x: number, y: number, zz: number): boolean {
  if ('box' in z) { const b = z.box; return x >= b[0] && x <= b[3] && y >= b[1] - 0.2 && y <= b[4] && zz >= b[2] && zz <= b[5]; }
  return Math.hypot(x - z.at[0], zz - z.at[2]) <= z.r && Math.abs(y - z.at[1]) < 3;
}
