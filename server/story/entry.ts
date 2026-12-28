/**
 * Откуда враги выходят на сцену. Правило одно на все уровни: сначала видно и слышно место выхода, потом оттуда вылезает враг,
 * потом осматривается и только тогда бьёт. Кто ещё внутри, тот для сценария уже жив, но его не видно и не ранить, а напарники о нём не знают (бит INSIDE).
 */
import { PLAYER, sec } from '../../shared/config';
import type { EntryHow, V3 } from '../../shared/protocol';
import { ACT } from '../../shared/story/common';
import { MOB, type MobDef } from '../../shared/story/mobs';
import type { World } from '../../shared/sim/world';
import type { Nav } from '../bots/nav';
import { STEP } from './buddy/links';
import type { StoryHost } from './host';
import { floorAt, type Motion, type Unit } from './mobmove';

/** Сколько тиков открывается выход: обычному врагу, тяжёлому и там, где тесно. */
export const WARN = sec(1.2), WARN_HEAVY = sec(2), WARN_TIGHT = sec(1.8);
const HEAVY_HP = 300;
/** Отвернулись, пока выход открывался, — гремит крышкой и ждёт взгляда, но не дольше этого; проверяет каждые BEAT тиков. */
const HOLD = sec(2), BEAT = 6;
/** Вылезает — уже можно стрелять; осматривается — ещё не бьёт. */
const CLIMB = sec(0.6), LOOK = sec(0.6);
/** Падать с потолка дольше незачем; приземлился — встаёт на ноги. */
const FALL_MAX = sec(3), STAND = sec(0.3);
/** Ближе NEAR к игроку выход не открываем, а за спиной — ближе BEHIND. Уровень с тесными вагонами снижает NEAR сам (LevelScript.near). */
export const NEAR = 7;
const BEHIND = 12;
/** Косинус угла от взгляда: сперва ищем место прямо перед глазами, потом хотя бы не за спиной. За время предупреждения игрок успевает повернуться, поэтому с запасом. */
const AHEAD = 0.5, ASIDE = 0.12;
/** Ближе этого не вылезаем, даже когда надоело ждать. */
const FACE = 4;
/** Насколько от указанного сценарием места можно отойти, если само оно под носом у игроков или у них за спиной, м. */
const SPREAD = 6;
/** На сколько двигаем люк, чтобы под ним был ровный пол, м: по возрастанию. */
const SHIFTS = [0.35, 0.7, 1.05, 1.4] as const;
/** Предложили столько мест и больше — соседних не ищем: выбор и так есть, а поиск не бесплатный. */
const PLENTY = 12;
/** Ближе друг к другу два выхода не открываем, м. */
const APART = 1.9;
/** Дальше стены от точки быть не может: тогда это не дверь. */
const DOOR_FAR = 4;
const FROM_SKY = 12;
/** Столько ровного пола вокруг нужно падающему с потолка, даже самому узкому: иначе он приземлится на край и свалится. */
const LANDING = 0.5;

export interface Place { at: V3; /** Тиков предупреждения. */ warn: number; /** Выйдет, даже если на него не смотрят. */ close?: boolean }
export interface Choice {
  /** С какой точки начать: чтобы шли по очереди. */
  turn: number;
  /** Подходящего места нет: good — вернуть null и подождать, far — взять самое дальнее, лишь бы не под носом. Без него — самое дальнее, какое есть. */
  only?: 'good' | 'far';
  /** Вплотную и за спиной — так и задумано сценарием. */
  close?: boolean;
  /** Место тесное и выбирать не из чего: годится и ближе NEAR, но не ближе этого, взгляда не ждём. По умолчанию — как на всём уровне. */
  near?: number;
}
/** Место на выбор; from — точка сценария, рядом с которой его нашли, null — это она и есть. */
interface Option { p: V3; from: V3 | null }
/** Выход, через который он сейчас идёт. */
export interface Gate { how: EntryHow; stage: 'warn' | 'fall' | 'climb' | 'look'; left: number; at: V3; to: V3; yaw: number; r: number; /** Сколько ещё тиков согласен ждать, пока на выход посмотрят. */ hold: number }

/** Соседние места точек зависят только от карты: считаются один раз на все комнаты уровня. Мест гибели бесконечно много, поэтому запас не вечный. */
const spreads = new WeakMap<Nav, Map<string, readonly V3[]>>(), KNOWN_MAX = 600;
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)] as const);
const AIR = Array.from({ length: 12 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + (i > 5 ? 0.5 : 0), r = i > 5 ? 6 : 3.5; return [Math.sin(a) * r, Math.cos(a) * r] as const; });

export class Exits {
  /** Ближе этого к игроку выход открывается, только если дальше некуда; задаёт уровень. */
  near = NEAR;

  constructor(private readonly h: StoryHost, private readonly units: () => readonly Unit[], private readonly motion: Motion) {}

  /** Каким способом он выйдет: летающему люк не нужен, а тот, кто стоит на месте, из двери не выйдет. */
  static how(def: MobDef, how: EntryHow = 'hatch'): EntryHow { return def.move === 'fly' ? 'ring' : def.move === 'still' && how === 'door' ? 'hatch' : how; }

  // ───────────── где ─────────────

  /** Место выхода: из точек сценария по очереди, а если все под носом или за спиной — поблизости от них. */
  choose(def: MobDef, how: EntryHow, points: readonly V3[], o: Choice): Place | null {
    const warn = def.hp >= HEAVY_HP ? WARN_HEAVY : WARN, tight = Math.max(warn, WARN_TIGHT), n = points.length, own = Array.from({ length: n }, (_, i): Option => ({ p: points[(o.turn + i) % n], from: null }));
    if (o.close) return { at: this.settle(def, how, own[0].p) ?? own[0].p, warn, close: true };
    const close = o.near !== undefined;
    // Соседние места считаем, только когда свои не подошли.
    let more: Option[] | null = null;
    const near = () => (more ??= how === 'door' || n >= PLENTY ? [] : own.flatMap(({ p }) => this.nearby(def, how, p).map((q): Option => ({ p: q, from: p }))));
    const low = o.near ?? this.near;
    // hang — ровного пола нет нигде: берём точку самого сценария, пусть и на краю.
    for (const hang of [false, true]) for (const gap of low < NEAR ? [NEAR, low] : [NEAR]) for (const side of [AHEAD, ASIDE]) {
      const find = (list: readonly Option[], shared: boolean): Place | null => {
        for (const q of list) {
          if (!this.fits(q.p, gap, side) || (!shared && this.taken(q.p)) || !this.roomy(def, how, q)) continue;
          const at = this.settle(def, how, q.p) ?? (hang ? q.p : null);
          if (at && (at === q.p || this.fits(at, gap, side))) return { at, warn: gap < NEAR ? tight : warn, close };
        }
        return null;
      };
      const r = hang ? find(own, true) : find(own, false) ?? find(near(), false) ?? find(own, true);
      if (r) return r;
    }
    if (o.only === 'good') return null;
    const face = Math.min(FACE, low), far = (list: readonly Option[]) => list.map((q) => ({ q, d: this.gap(q.p) + (this.taken(q.p) ? 0 : 2) })).sort((a, b) => b.d - a.d);
    let at: V3 | null = null, spare: V3 | null = null;
    // Подвинутая на ровный пол точка могла приехать к игроку вплотную: ищем дальше, а её держим про запас.
    for (const { q } of far([...own, ...near()])) {
      if (spare && this.gap(q.p) + SHIFTS[SHIFTS.length - 1] + 0.1 < face) continue;
      const p = this.roomy(def, how, q) ? this.settle(def, how, q.p) : null;
      if (!p) continue;
      spare ??= p;
      if (this.gap(p) >= face) { at = p; break; }
    }
    at ??= spare;
    if (!at || this.gap(at) < face) { const { p } = far(own)[0].q; if (!at || this.gap(p) >= face) at = this.settle(def, how, p) ?? p; }
    return o.only === 'far' && this.gap(at) < face ? null : { at, warn: tight, close };
  }

  /** До ближайшего из живых, хоть бы и лежачего. */
  private gap(p: V3): number {
    let d = 99;
    for (const q of this.h.state.players.values()) if (q.alive) d = Math.min(d, Math.hypot(q.x - p[0], q.y - p[1], q.z - p[2]));
    return d;
  }
  private fits(p: V3, near: number, side: number): boolean {
    for (const q of this.h.state.players.values()) {
      if (!q.alive) continue;
      if (Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z) < near + 0.1) return false;
      if (q.downT === 0 && unseen(q, p, side)) return false;
    }
    return true;
  }
  private taken(p: V3): boolean {
    return this.units().some((u) => u.alive && u.gate && u.gate.stage !== 'look' && Math.hypot(u.gate.to[0] - p[0], u.gate.to[2] - p[2]) < APART && Math.abs(u.gate.to[1] - p[1]) < 2);
  }

  /** Другие места рядом с точкой: на том же полу, откуда до неё дойти по прямой, и не на механизме. Ближние — первыми. */
  private nearby(def: MobDef, how: EntryHow, p: V3): readonly V3[] {
    if (how === 'ring') return AIR.map(([x, z]): V3 => [p[0] + x, p[1], p[2] + z]);
    const { nav } = this.h, key = p.join(), out: V3[] = [];
    let known = spreads.get(nav);
    if (!known || known.size > KNOWN_MAX) spreads.set(nav, known = new Map());
    const old = known.get(key);
    if (old) return old;
    // Через клетку: метровой сетки для люка хватает, а дорогу до места проверим, только если оно подойдёт (roomy).
    const cx = Math.floor((p[0] - nav.x0) / STEP), cz = Math.floor((p[2] - nav.z0) / STEP), far = Math.ceil(SPREAD / STEP);
    for (let iz = Math.max(0, cz - far); iz <= Math.min(nav.nz - 1, cz + far); iz += 2) for (let ix = Math.max(0, cx - far); ix <= Math.min(nav.nx - 1, cx + far); ix += 2) {
      const c = iz * nav.nx + ix;
      for (let i = nav.cellStart[c]; i < nav.cellStart[c + 1]; i++) {
        const x = nav.x[i], y = nav.y[i], z = nav.z[i], d = Math.hypot(x - p[0], z - p[2]);
        if (d >= 1 && d <= SPREAD && Math.abs(y - p[1]) <= 0.7 && !this.works(x, y, z)) out.push([x, y, z]);
      }
    }
    out.sort((a, b) => Math.hypot(a[0] - p[0], a[2] - p[2]) - Math.hypot(b[0] - p[0], b[2] - p[2]));
    known.set(key, out);
    return out;
  }
  /** Дойти ли от соседнего места до точки сценария по прямой, помещается ли он там и видно ли оно: ворота и мебель меняются по ходу боя. */
  private roomy(def: MobDef, how: EntryHow, { p: q, from: p }: Option): boolean {
    if (!p) return true;
    const { world, nav: { probe } } = this.h, h = def.height;
    if (how === 'ring') return world.free(q[0], q[1] - 0.3, q[2], h + 0.6, 0.7) && world.sees(p[0], p[1] + h / 2, p[2], q[0], q[1] + h / 2, q[2]);
    return world.free(q[0], q[1] + 0.05, q[2], Math.min(h, PLAYER.height), PLAYER.half) && world.sees(p[0], p[1] + 0.9, p[2], q[0], q[1] + 0.9, q[2])
      && probe.trace(p[0], p[1], p[2], q[0], q[2], null, 0.3) && probe.glass < 0 && !probe.fell && Math.abs(probe.endY - q[1]) < 0.3;
  }
  /** Здесь работает механизм: ловушка, лента, катапульта, кнопка. Люку тут не место. */
  private works(x: number, y: number, z: number): boolean {
    const { world, level } = this.h, within = (a: readonly number[], b: readonly number[], pad: number) => x > a[0] - pad && x < b[0] + pad && z > a[2] - pad && z < b[2] + pad && y > a[1] - 1 && y < b[1] + 1;
    return world.hazards.some(({ def }) => { const { at, box: b } = def; return within([at[0] + b[0], at[1] + b[1], at[2] + b[2]], [at[0] + b[3], at[1] + b[4], at[2] + b[5]], 0.6); })
      || world.flows.some((f) => within(f.min, f.max, 0.5)) || world.pads.some(({ def: d }) => within([d.x - d.hx, d.y, d.z - d.hz], [d.x + d.hx, d.y, d.z + d.hz], 0.7))
      || level.uses.some((u) => Math.hypot(u.x - x, u.z - z) < 1.3 && Math.abs(u.y - y) < 3);
  }

  /** Подвинуть люк или место приземления так, чтобы под ним был ровный пол целиком, а не край и не стол. null — рядом такого нет. */
  private settle(def: MobDef, how: EntryHow, p: V3): V3 | null {
    if (how !== 'hatch' && how !== 'drop') return p;
    const { world } = this.h, r = how === 'hatch' ? radius(def, how) : Math.max(LANDING, def.half), lies = (x: number, y: number, z: number) => flat(world, x, y, z, r) && world.free(x, y + 0.05, z, Math.min(def.height, PLAYER.height), PLAYER.half);
    if (lies(p[0], p[1], p[2])) return p;
    for (const d of SHIFTS) for (const [sx, sz] of AROUND) {
      const x = p[0] + sx * d, z = p[2] + sz * d, y = floorAt(world, x, p[1], z, 0.9);
      if (y !== -Infinity && Math.abs(y - p[1]) < 0.5 && lies(x, y, z) && world.sees(p[0], p[1] + 0.9, p[2], x, y + 0.9, z)) return [x, y, z];
    }
    return null;
  }

  /** Ровный кусок стены, в который врежем дверь: сперва за спиной у выходящего, если сценарий сказал, куда он смотрит, иначе ближайший. */
  private wall(def: MobDef, [x, y, z]: V3, yaw: number | undefined): { x: number; z: number; yaw: number } | null {
    const { world } = this.h, half = radius(def, 'door'), high = Math.max(2, def.height * 0.9);
    let best: { x: number; z: number; yaw: number } | null = null, bd = Infinity;
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const, back = yaw === undefined ? null : [Math.sin(yaw), Math.cos(yaw)];
    for (const [dx, dz] of dirs) {
      const mine = back && back[0] * dx + back[1] * dz > 0.7;
      for (const s of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
        const px = x + dz * s, pz = z - dx * s, hit = world.ray(px, y + 1, pz, dx, 0, dz, DOOR_FAR);
        if (!hit || hit.nx * dx + hit.nz * dz > -0.9) continue;
        // Стена должна быть ровной на всю дверь: угол, окно и колонна не годятся.
        if ([-1, 0, 1].some((k) => [0.25, high * 0.55, high].some((up) => { const q = world.ray(px + dz * k * half, y + up, pz - dx * k * half, dx, 0, dz, DOOR_FAR + 1, true); return !q || Math.abs(q.t - hit.t) > 0.2; }))) continue;
        const far = hit.t + Math.abs(s) * 0.5 - (mine ? 20 : 0);
        if (far < bd) { bd = far; best = { x: px + dx * hit.t, z: pz + dz * hit.t, yaw: Math.atan2(dx, dz) }; }
      }
    }
    return best;
  }

  // ───────────── как ─────────────

  /** Открыть выход: дальше он откроется, выпустит и отпустит сам. */
  open(u: Unit, how: EntryHow, place: Place, yaw?: number): void {
    const { s, def } = u, { h } = this, to: V3 = [...place.at];
    let at: V3 = to, face = s.yaw, roof: number | null = null;
    if (how === 'door') {
      const w = this.wall(def, to, yaw);
      if (w) { at = [w.x, to[1], w.z]; face = w.yaw; } else { console.warn(`ENTRY_NO_WALL: «${def.key}» должен выйти из двери у (${to.map((v) => v.toFixed(1)).join(', ')}), но ровной стены рядом нет — выйдет из люка`); how = 'hatch'; }
    }
    const r = radius(def, how);
    [s.x, s.y, s.z] = at;
    if (how === 'drop') {
      const floor = floorAt(h.world, to[0], to[1], to[2], 3), up = h.world.ray(to[0], to[1] + 0.5, to[2], 0, 1, 0, 14);
      if (floor !== -Infinity) at = [to[0], floor, to[2]];
      roof = up ? to[1] + 0.5 + up.t : null;
      s.y = to[1] + (up ? Math.max(0, up.t + 0.4 - def.height) : FROM_SKY);
    } else if (how === 'ring') at = [to[0], to[1] + def.height / 2, to[2]];
    s.yaw = face;
    u.gate = { how, stage: 'warn', left: place.warn, at, to, yaw: face, r, hold: place.close ? 0 : HOLD };
    u.vx = u.vy = u.vz = 0; u.grounded = false; u.legs = null;
    u.set(MOB.SAFE | MOB.INSIDE, true); s.act = ACT.IDLE;
    h.fx({ k: 'entry', id: s.id, how, p: at, yaw: face, r, ticks: place.warn, roof });
  }

  /** Раз в тик, пока он не освоится на сцене. true — мозгу думать рано. */
  tick(u: Unit): boolean {
    const g = u.gate!, { s, def } = u;
    g.left--;
    if (g.stage === 'fall' && (u.grounded || g.left <= 0)) { this.h.fx({ k: 'mobDo', id: u.id, what: 'land', p: [s.x, s.y, s.z] }); g.stage = 'climb'; g.left = STAND; }
    if (g.stage === 'climb') {
      const f = 1 - Math.max(0, g.left) / CLIMB, fx = -Math.sin(g.yaw), fz = -Math.cos(g.yaw);
      if (g.how === 'door') { const k = def.half + 0.1; s.x = g.at[0] + fx * k + (g.to[0] - g.at[0] - fx * k) * f; s.z = g.at[2] + fz * k + (g.to[2] - g.at[2] - fz * k) * f; }
      else if (g.how === 'ring') this.motion.glide(u, [g.to[0] + fx * 1.4, g.to[1], g.to[2] + fz * 1.4], 2.6);
    } else if (g.stage === 'look' && u.foe) this.motion.face(u, u.foe.x, u.foe.z, 5);
    if (g.left > 0) return true;
    switch (g.stage) {
      case 'warn':
        if (g.hold > 0 && this.h.squad.some((p) => unseen(p, g.at, 0))) { g.hold -= BEAT; g.left = BEAT; return true; }
        this.out(u, g); return true;
      case 'climb': g.stage = 'look'; g.left = LOOK; s.act = ACT.IDLE; s.actAt = this.h.tick; u.held = 0; return true;
      default: u.gate = null; return false;
    }
  }
  /** Крышка откинулась: теперь его видно и можно ранить. */
  private out(u: Unit, g: Gate): void {
    const { s } = u, { h } = this;
    g.stage = g.how === 'drop' ? 'fall' : 'climb'; g.left = g.how === 'drop' ? FALL_MAX : CLIMB;
    u.set(MOB.SAFE | MOB.INSIDE, false); u.age = 0; u.held = 0;
    if (g.how !== 'door' && u.foe) s.yaw = Math.atan2(-(u.foe.x - s.x), -(u.foe.z - s.z));
    if (g.how === 'hatch') { const y = floorAt(h.world, s.x, s.y, s.z, 0.5); if (y !== -Infinity) s.y = y; }
    s.act = g.how === 'door' ? ACT.MOVE : ACT.SPAWN; s.actAt = h.tick;
    h.fx({ k: 'mobSpawn', id: s.id, how: g.how });
    if (g.how === 'hatch' || g.how === 'door') this.toss(u, g);
  }

  /** Кто встал на закрытый люк или в дверь, того подбрасывает в сторону: без урона и туда, где есть пол. */
  private toss(u: Unit, g: Gate): void {
    const { world } = this.h, door = g.how === 'door';
    for (const p of this.h.squad) {
      const dx = p.x - g.at[0], dz = p.z - g.at[2], d = Math.hypot(dx, dz);
      if (d > g.r + PLAYER.half || Math.abs(p.y - g.at[1]) > 0.7 || p.ride || p.frozen) continue;
      const base = door ? Math.atan2(-Math.sin(g.yaw), -Math.cos(g.yaw)) : d > 0.1 ? Math.atan2(dx, dz) : this.h.rnd() * Math.PI * 2;
      const a = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI].map((k) => base + k).find((k) => { const x = p.x + Math.sin(k) * 2.6, z = p.z + Math.cos(k) * 2.6; return floorAt(world, x, p.y, z, 1.4) !== -Infinity && world.sees(p.x, p.y + 0.9, p.z, x, p.y + 0.9, z); });
      if (a !== undefined) { p.vx = Math.sin(a) * 5; p.vz = Math.cos(a) * 5; }
      p.vy = Math.max(p.vy, 5.4); p.grounded = false;
      this.h.fx({ k: 'mobDo', id: u.id, what: 'toss', p: [p.x, p.y, p.z] });
    }
  }
}

/** Место у него за спиной и близко: side — косинус угла от взгляда, дальше которого «за спиной». */
function unseen(q: { x: number; y: number; z: number; yaw: number }, p: V3, side: number): boolean {
  const dx = p[0] - q.x, dz = p[2] - q.z, d = Math.hypot(dx, dz);
  return Math.hypot(d, p[1] - q.y) < BEHIND && dx * -Math.sin(q.yaw) + dz * -Math.cos(q.yaw) < side * d;
}
function radius(def: MobDef, how: EntryHow): number { return how === 'door' ? Math.min(1.1, Math.max(0.6, def.half + 0.25)) : how === 'ring' ? Math.max(0.8, def.half + 0.45) : Math.min(1.3, Math.max(0.72, def.half + 0.34)); }
/** Ровный ли пол под всем кругом. */
function flat(world: World, x: number, y: number, z: number, r: number): boolean {
  const f = floorAt(world, x, y, z, 0.6);
  return Math.abs(f - y) < 0.12 && AROUND.every(([sx, sz]) => Math.abs(floorAt(world, x + sx * r * 0.95, y, z + sz * r * 0.95, 0.6) - f) < 0.05);
}
