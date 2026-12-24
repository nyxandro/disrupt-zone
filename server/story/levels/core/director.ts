/**
 * Мозг ДИРЕКТОРА.EXE. Экран-лицо почти не чувствует пуль, пока он не завис, и подвесить его можно каждый раз по-новому:
 *   фаза 1, рабочий стол — выделяет файлы вместе с людьми и жмёт Delete; виснет от длинного промпта с двух терминалов (и ненадолго от капчи);
 *   фаза 2, плагиат — вокруг головы висят процессы прошлых боссов, он бьёт их приёмами; сняли все три задачи — синий экран;
 *   фаза 3, клавиатура — смахнул отряд со стола; Ctrl и Z вместе отменяют всё, что он натворил, и роняют его лицом в клавиши.
 * Здоровье кончилось — выключает компьютер. Последнее Ctrl+Z надо удержать, пока идёт завершение работы.
 */
import { HARD_HP } from '../../mobsys';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { clamp } from '../../../../shared/sim/math';
import { DIR, HEAD, PROCS } from '../../../../shared/story/levels/core/director';
import { DESK, HOLES, KEYS, TILES, Y, keyAt } from '../../../../shared/story/levels/core/layout';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import { CAUSE } from '../../../../shared/weapons';
import type { Flow, MobBody, MobBrain, Stage, StrikeOpt } from '../../api';
import { sec } from '../../mobs/kit';
import { SIGNAL } from '../../mobs/signals';
import { first, pick, save, saved } from './kit';

type Phase = 1 | 2 | 3 | 4;
type Move = (m: MobBody, s: Stage) => Flow;
interface Arena { x0: number; x1: number; z0: number; z1: number; y: number }
const TOP: Arena = { ...DESK, y: Y.desk }, LOW: Arena = { ...KEYS, y: Y.keys };
/** Сколько секунд висит: от промпта, от капчи, от снятых задач, от Ctrl+Z. */
const HANG = 10, NAP = 5, CRASH = 11, UNDONE = 11;
/** Прочность окна процесса в долях здоровья. */
const PROC = 0.026;
const PAUSE = [2, 1.5, 1.05] as const;
const CAPTCHA_REST = 24;
/** Здоровье директора в долях описанного под отряд в 1, 2 и 3 человека: кто-то вышел посреди боя — он худеет вместе с отрядом. */
const BULK = [0, 0.7, 1.6, 2.45] as const;
/** Доля урона для одиночки. */
const SOFT = 0.72;
/** Секунд на завершение работы. */
export const SHUT_SEC = 30;
/** Кого он пародирует: по окну на бит p7. Наборы сменяются после каждого сбоя. */
const CAST: readonly (readonly (readonly [who: number, move: number])[])[] = [[[0, DIR.STAMP], [3, DIR.CLOCK], [2, DIR.FINGERS]], [[4, DIR.COINS], [1, DIR.TYPE], [0, DIR.STAMP]]];
const JOKES: Record<number, string> = { [DIR.STAMP]: 'Отказ. Отказ. И вам отказ.', [DIR.CLOCK]: 'Сроки вышли. Из себя.', [DIR.FINGERS]: 'Считаем пальцы. Опять шесть. Прекрасно.', [DIR.COINS]: 'Инвестирую в вас. С размаху.', [DIR.TYPE]: 'Пишу приказ. Стойте на строчке.' };

const minds = new WeakMap<MobBody, Director>();
export const mindOf = (m: MobBody): Director | undefined => minds.get(m);

export class Director implements MobBrain {
  phase: Phase = 1;
  started = false; done = false;
  /** Начал драться; фаза уже та, с которой продолжают. */
  begun = false;
  /** Отряд уже на клавиатуре. */
  landed = false;
  /** Сколько раз нажали Ctrl+Z. */
  undos = 0;
  /** Секунд до выключения. */
  left = SHUT_SEC;
  private flow: Flow | null = null;
  private cut: '' | 'hang' | 'nap' | 'crash' | 'undo' | 'phase' = '';
  private readonly procs = [0, 0, 0]; private cast = 0;
  private head: readonly [number, number, number] = [0, 10, 2]; private pace = 0.03; private follow = true;
  private grip: V3 | null = null; private side = 0; private quick = 0.12;
  private readonly gone = new Map<string, number>();
  private marks: { cancel(): void }[] = [];
  private napAt = -9999; private last: Move | null = null;
  private crowd = 0; private openTill = 0;

  tick(m: MobBody, s: Stage): void {
    if (!this.flow) { minds.set(m, this); s.flag(m, MOB.SAFE, true); s.flag(m, MOB.SHIELD, true); m.s.p0 = 0; m.s.p1 = 6; m.s.p2 = 1; this.flow = this.life(m, s); }
    this.weigh(m, s);
    this.flow.next();
    // Голова плывёт за жертвой, рука — за делом.
    const a = this.arena, f = m.foe, sway = this.follow && f ? clamp(f.x * 0.45, -7, 7) : 0, t = m.age / 60;
    m.s.p0 += (this.head[0] - sway - m.s.p0) * this.pace; m.s.p1 += (this.head[1] + Math.sin(t * 1.3) * 0.35 - m.s.p1) * this.pace; m.s.p2 += (this.head[2] - m.s.p2) * this.pace;
    if (this.grip) { const [x, y, z] = this.local(m, this.grip); m.s.p3 += (x - m.s.p3) * this.quick; m.s.p4 += (y - m.s.p4) * this.quick; m.s.p5 += (z - m.s.p5) * this.quick; }
    m.s.p6 = this.grip ? this.side : 0;
    for (const [id, at] of this.gone) if (s.tick > at) this.restore(m, s, id, a);
  }
  /** Подогнать здоровье под отряд, не меняя того, сколько уже сбито. */
  private weigh(m: MobBody, s: Stage): void {
    const n = clamp(s.size, 1, 3);
    if (n === this.crowd) return;
    const full = m.def.hp * HARD_HP[s.hard] * BULK[n], k = full / m.s.maxHp;
    m.s.maxHp = Math.round(full); m.hp = Math.max(1, m.hp * k); this.crowd = n;
    for (let i = 0; i < 3; i++) this.procs[i] *= k;
  }
  /** Сколько секунд он ещё провисит. */
  openFor(s: Stage): number { return Math.max(1, Math.round((this.openTill - s.tick) / 60)); }
  private get arena(): Arena { return this.phase >= 3 ? LOW : TOP; }
  private local(m: MobBody, w: V3): V3 { return [m.s.x - w[0], w[1] - m.s.y, w[2] - m.s.z]; }
  /** Вести руку к точке мира; side — какая: 1 правая, -1 левая. */
  private reach(m: MobBody, to: V3, side: number, quick = 0.12): void {
    if (!this.grip) { m.s.p3 = side * 9; m.s.p4 = m.s.p1 - 3; m.s.p5 = m.s.p2 - 2; }
    this.grip = to; this.side = side; this.quick = quick;
  }
  private free(): void { this.grip = null; }

  // ───────────── что его берёт ─────────────

  onHurt(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; weapon: number; part?: string }): void {
    if (hit.part === SIGNAL.TAUNT) { s.emote(m, 'offended'); return; }
    if (hit.part === SIGNAL.SHORT) {
      if (hit.weapon === CAUSE.CAPTCHA && this.phase < 3 && !this.open(m) && s.tick > this.napAt) { this.napAt = s.tick + sec(CAPTCHA_REST); this.cut ||= 'nap'; }
      return;
    }
    if (hit.part?.startsWith('proc') && this.phase === 2 && !this.open(m)) {
      const n = Number(hit.part.slice(4));
      if (this.procs[n] > 0 && (this.procs[n] -= hit.dmg) <= 0) {
        m.s.p7 = Math.round(m.s.p7) & ~(1 << n);
        const [x, y] = PROCS[n];
        s.emote(m, 'proc', { p: mobPoint(m.s, m.s.p0 + x, m.s.p1 + y, -m.s.p2 - 0.6) });
        s.progress(3 - this.procs.filter((v) => v > 0).length);
        if (this.procs.every((v) => v <= 0)) this.cut ||= 'crash';
      }
    }
    const floor = this.phase === 1 ? 2 / 3 : this.phase === 2 ? 1 / 3 : 0;
    if (this.phase < 3 && m.hp <= floor * m.s.maxHp) { m.hp = Math.max(1, floor * m.s.maxHp); this.cut = 'phase'; }
  }
  onDeath(m: MobBody): boolean { if (this.done) return false; if (this.phase === 3) this.cut = 'phase'; m.hp = 1; return true; }
  private open(m: MobBody): boolean { return (m.s.flags & MOB.OPEN) !== 0; }
  /** Оба терминала вставили промпт. */
  choke(): void { if (this.phase === 1) this.cut ||= 'hang'; }
  /** Ctrl и Z нажаты вместе. */
  undo(): void { if (this.phase === 3) this.cut ||= 'undo'; }

  // ───────────── жизнь ─────────────

  private *life(m: MobBody, s: Stage): Flow {
    s.act(m, DIR.BOOT);
    this.head = HEAD.desk; this.pace = 0.022;
    while (!this.started) yield;
    this.pace = 0.05;
    s.flag(m, MOB.SAFE, false); s.act(m, DIR.IDLE);
    this.begun = true;
    // Погибший отряд продолжает с той фазы, до которой дошёл, а не бьёт его с полного здоровья.
    const from = saved(s, 'boss');
    if (from > 1) { this.phase = (Math.min(from, 3) - 1) as Phase; m.hp = Math.max(1, m.s.maxHp * (3 - this.phase) / 3); yield* this.next(m, s); if (from > 3) yield* this.next(m, s); }
    while (this.phase < 4) {
      if (this.phase === 2 && this.procs.every((v) => v <= 0)) this.summon(m, s);
      const list = this.deck();
      let move = pick(s, list);
      if (move === this.last && list.length > 1) move = list[(list.indexOf(move) + 1) % list.length];
      this.last = move;
      yield* this.play(m, s, move);
      const why = this.cut; this.cut = '';
      if (why === 'phase') yield* this.next(m, s);
      else if (why) { yield* this.exposed(m, s, why); if ((this.cut as string) === 'phase') { this.cut = ''; yield* this.next(m, s); } this.cut = ''; }
      else yield* this.hold(1.1 * PAUSE[s.hard] * (this.phase === 3 ? 0.85 : 1) * (s.size > 1 ? 1 : 1.5), true);
    }
  }
  private deck(): readonly Move[] {
    if (this.phase === 1) return [this.select, this.fist, this.errors, this.select, this.underline];
    if (this.phase === 2) return CAST[this.cast].filter((_, i) => this.procs[i] > 0).map(([, act]) => this.copy(act));
    return [this.type, this.wipe, this.fist, this.underline, this.errors, this.type];
  }
  private readonly copies = new Map<number, Move>();
  private copy(act: number): Move {
    let f = this.copies.get(act);
    if (!f) this.copies.set(act, f = act === DIR.STAMP ? this.stamp : act === DIR.CLOCK ? this.clock : act === DIR.FINGERS ? this.fingers : act === DIR.COINS ? this.coins : this.type);
    return f;
  }
  /** Приём с уборкой за собой: оборвали — рука опускается, разметка гаснет. */
  private *play(m: MobBody, s: Stage, move: Move): Flow {
    const f = move.call(this, m, s);
    this.marks = [];
    try { while (!this.cut && !f.next().done) yield; } finally { f.return(); if (this.cut) for (const x of this.marks) x.cancel(); this.free(); this.follow = true; if (m.s.act !== DIR.IDLE) s.act(m, DIR.IDLE); }
  }
  /** Пауза; soft — её обрывает любое событие. */
  private *hold(seconds: number, soft = false): Flow { for (let n = sec(seconds); n > 0 && !(soft && this.cut); n--) yield; }
  private hit(s: Stage, m: MobBody, o: StrikeOpt): void { this.marks.push(s.strike({ by: m, ...o, dmg: o.dmg * (s.size > 1 ? 1 : SOFT) })); }
  private aim(s: Stage, m: MobBody, lead: number): V3 | null {
    const p = m.foe ?? (s.squad.length ? pick(s, s.squad) : null), a = this.arena;
    return p ? [clamp(p.x + p.vx * lead, a.x0 + 1, a.x1 - 1), a.y, clamp(p.z + p.vz * lead, a.z0 + 1, a.z1 - 1)] : null;
  }

  // ───────────── рабочий стол ─────────────

  /** Выделил рамкой файл — и Delete. Под файлом бездна. */
  private *select(m: MobBody, s: Stage): Flow {
    const p = this.aim(s, m, 0.2);
    if (!p) { yield* this.hold(0.4); return; }
    const near = TILES.filter((t) => !this.gone.has(t.id)).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, s.size > 1 ? 2 : 1);
    if (!near.length) return;
    s.act(m, DIR.SELECT);
    if (s.rnd() < 0.5) s.say('director', pick(s, ['Выделить. Удалить. Не жалеть.', 'Этот файл не используется. Как и вы.', 'Очистка диска. Освобождаю ставки.']));
    for (const [i, t] of near.entries()) {
      const zs: V3 = [t.x0, Y.desk + 0.6, t.z0], ze: V3 = [t.x1, Y.desk + 0.6, t.z1];
      this.reach(m, zs, i % 2 ? -1 : 1, 0.16); yield* this.hold(0.45);
      this.hit(s, m, { shape: 'box', at: [(t.x0 + t.x1) / 2, Y.desk + 0.03, t.z1], yaw: 0, r: t.z1 - t.z0, w: t.x1 - t.x0, delay: 1.55, dmg: 6, up: 2, look: 'code', then: () => this.erase(m, s, t.id, [(t.x0 + t.x1) / 2, Y.desk, (t.z0 + t.z1) / 2], 10) });
      s.emote(m, 'frame', { p: zs });
      this.reach(m, ze, i % 2 ? -1 : 1, 0.08); yield* this.hold(0.75);
    }
    yield* this.hold(1.3);
  }
  private erase(m: MobBody, s: Stage, id: string, at: V3, seconds: number): void { s.set(id, true); this.gone.set(id, s.tick + sec(seconds)); s.emote(m, 'delete', { p: at }); }
  private restore(m: MobBody, s: Stage, id: string, a: Arena): void {
    // Пока в дыре кто-то барахтается, крышку не закрываем.
    const t = TILES.find((x) => x.id === id), h = HOLES.find((x) => x.id === id), c = t ? [(t.x0 + t.x1) / 2, 0, (t.z0 + t.z1) / 2] : keyAt(h!.row, h!.col);
    if (s.squad.some((p) => Math.abs(p.x - c[0]) < 3.4 && Math.abs(p.z - c[2]) < 2.8 && p.y < a.y - 0.05)) return;
    this.gone.delete(id); s.set(id, false); s.emote(m, 'restore', { p: [c[0], a.y, c[2]] });
  }
  private restoreAll(m: MobBody, s: Stage): void { for (const id of [...this.gone.keys()]) { this.gone.delete(id); s.set(id, false); } s.emote(m, 'restore', { p: [0, this.arena.y, (this.arena.z0 + this.arena.z1) / 2] }); }

  /** Указующим перстом в стол; со второй фазы от удара бежит волна. */
  private *fist(m: MobBody, s: Stage): Flow {
    s.act(m, DIR.FIST);
    for (let i = 0; i < (this.phase > 1 ? 2 : 1 + (s.hard > 1 ? 1 : 0)); i++) {
      const p = this.aim(s, m, 0.4);
      if (!p) break;
      const side = p[0] > 0 ? -1 : 1, y = p[1], wave = this.phase > 1 && i > 0;
      this.reach(m, [p[0], y + 7, p[2] - 3], side, 0.13);
      s.emote(m, 'windup', { p });
      this.hit(s, m, { shape: 'circle', at: [p[0], y + 0.03, p[2]], r: 3.4, delay: 1.25, dmg: 20, push: 8, up: 5, look: 'slam', then: () => { s.emote(m, 'slam', { p }); if (wave) this.hit(s, m, { shape: 'ring', at: [p[0], y + 0.03, p[2]], r: 3, r2: 15, delay: 0.05, life: 1.45, dmg: 10, push: 3, up: 4, look: 'shock' }); } });
      yield* this.hold(1);
      this.reach(m, [p[0], y + 1.5, p[2]], side, 0.38);
      yield* this.hold(0.95);
    }
    yield* this.hold(0.3);
  }

  /** Окна с ошибками падают на головы. */
  private *errors(m: MobBody, s: Stage): Flow {
    const a = this.arena, n = 2 + s.size + this.phase + s.hard;
    s.act(m, DIR.ERRORS);
    s.emote(m, 'errors');
    yield* this.hold(0.6);
    for (let i = 0; i < n && s.squad.length; i++) {
      const p = s.squad[i % s.squad.length], off = i % 3 === 2 ? 2.6 : 0.5, q = s.rnd() * 6.28, at: V3 = [clamp(p.x + p.vx * 0.5 + Math.sin(q) * off, a.x0 + 0.8, a.x1 - 0.8), a.y + 0.03, clamp(p.z + p.vz * 0.5 + Math.cos(q) * off, a.z0 + 0.8, a.z1 - 0.8)];
      this.hit(s, m, { shape: 'circle', at, r: 1.8, delay: 1.35, dmg: 13, push: 4, up: 4, look: 'code' });
      s.emote(m, 'window', { p: at });
      yield* this.hold(0.36);
    }
    yield* this.hold(1.2);
  }

  /** Подчёркивает красным: линия едет по полу, её перепрыгивают. */
  private *underline(m: MobBody, s: Stage): Flow {
    const a = this.arena, back = s.rnd() < 0.5, runs = this.phase === 3 ? 2 : 1;
    s.act(m, DIR.UNDERLINE);
    s.say('director', pick(s, ['В слове «сотрудник» ошибка. Подчёркиваю.', 'Исправьте себя. Красным.', 'Орфография. Пунктуация. Увольнение.']));
    for (let r = 0; r < runs; r++) {
      const from = back !== (r === 1) ? a.z0 + 0.4 : a.z1 - 0.4, to = back !== (r === 1) ? a.z1 - 0.4 : a.z0 + 0.4, v = 8.4 + s.hard, n = sec(Math.abs(to - from) / v);
      const beam = (z: number, warn: boolean) => s.beam(`${m.id}:line`, [a.x0 - 0.5, a.y + 0.3, z], [a.x1 + 0.5, a.y + 0.3, z], { r: 0.13, dps: 150 * (s.size > 1 ? 1 : SOFT), look: 'laser', warn });
      this.reach(m, [a.x1, a.y + 1.6, from], -1, 0.2);
      for (let i = 0; i < sec(r ? 0.6 : 1); i++) { beam(from, true); yield; }
      for (let i = 0; i <= n; i++) { const z = from + (to - from) * (i / n); this.grip = [a.x1, a.y + 1.2, z]; beam(z, false); yield; }
    }
    yield* this.hold(0.5);
  }

  // ───────────── плагиат ─────────────

  private summon(m: MobBody, s: Stage): void {
    this.cast = (this.cast + 1) % CAST.length;
    this.procs.fill(PROC * m.s.maxHp); m.s.p7 = 7;
    s.emote(m, 'procs'); s.cue('cast', { s: CAST[this.cast].map(([who]) => who).join(',') });
  }
  get running(): number { return this.procs.filter((v) => v > 0).length; }
  /** Генеральная Эйчарица: печать «ОТКАЗ» каждому лично. */
  private *stamp(m: MobBody, s: Stage): Flow {
    s.act(m, DIR.STAMP); this.joke(s, DIR.STAMP);
    for (let i = 0; i < 1 + s.size && s.squad.length; i++) {
      const p = s.squad[i % s.squad.length], a = this.arena, at: V3 = [clamp(p.x + p.vx * 0.45, a.x0 + 1, a.x1 - 1), a.y + 0.03, clamp(p.z + p.vz * 0.45, a.z0 + 1, a.z1 - 1)];
      this.reach(m, [at[0], at[1] + 5.5, at[2] - 1.5], i % 2 ? -1 : 1, 0.2);
      this.hit(s, m, { shape: 'circle', at, r: 2.6, delay: 1.2, dmg: 15, push: 6, up: 4.5, look: 'stamp', then: () => s.emote(m, 'stamped', { p: at }) });
      yield* this.hold(0.5); this.grip = [at[0], at[1] + 1.6, at[2]]; this.quick = 0.3; yield* this.hold(0.3);
    }
    yield* this.hold(1);
  }
  /** Дедлайн: стрелки метут стол от середины — длинная по ногам, короткая по головам. */
  private *clock(m: MobBody, s: Stage): Flow {
    const a = this.arena, cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2, f = m.foe, from = f ? Math.atan2(f.x - cx, f.z - cz) - 1.3 : 0, n = sec(4.4), dir = s.rnd() < 0.5 ? 1 : -1;
    s.act(m, DIR.CLOCK); this.joke(s, DIR.CLOCK);
    for (let i = -sec(1.1); i < n; i++) {
      const k = Math.max(0, i) / n, q = from * 1 + dir * k * Math.PI * 1.35;
      for (const [id, da, h, len] of [['long', 0, 0.3, 19], ['short', Math.PI, 1.52, 15]] as const) s.beam(`${m.id}:${id}`, [cx, a.y + h, cz], [cx + Math.sin(q + da) * len, a.y + h, cz + Math.cos(q + da) * len], { r: 0.13, dps: 120 * (s.size > 1 ? 1 : SOFT), look: 'laser', warn: i < 0 });
      yield;
    }
    yield* this.hold(0.6);
  }
  /** Шестипалый: шлепок и веер из шести пальцев. */
  private *fingers(m: MobBody, s: Stage): Flow {
    const p = this.aim(s, m, 0.3), a = this.arena;
    if (!p) return;
    s.act(m, DIR.FINGERS); this.joke(s, DIR.FINGERS);
    const x = clamp(p[0], a.x0 + 5, a.x1 - 5);
    this.reach(m, [x, a.y + 8, a.z0 + 1], x > 0 ? -1 : 1, 0.12);
    for (let i = 0; i < 6; i++) this.hit(s, m, { shape: 'box', at: [x + (i - 2.5) * 1.1, a.y + 0.03, a.z0], yaw: Math.PI - (i - 2.5) * 0.2, r: 20, w: 1.5, delay: 1.5 + i * 0.09, dmg: 15, push: 5, up: 5, look: 'slam' });
    yield* this.hold(1.3); this.reach(m, [x, a.y + 1.2, a.z0 + 3], x > 0 ? -1 : 1, 0.4); yield* this.hold(0.2); s.emote(m, 'slam', { p: [x, a.y, a.z0 + 4] });
    yield* this.hold(1.5);
  }
  /** Бык-Пузырь: залп монетами. */
  private *coins(m: MobBody, s: Stage): Flow {
    s.act(m, DIR.COINS); this.joke(s, DIR.COINS);
    yield* this.hold(0.8);
    const n = 6 + s.size * 4;
    for (let i = 0; i < n && s.squad.length; i++) {
      const p = s.squad[i % s.squad.length];
      s.shoot(m, 'coin', mobPoint(m.s, m.s.p0 + Math.sin(i * 2.1) * 2.6, m.s.p1 - 2.6, -m.s.p2 - 1.8), p, { dmg: 6, speed: 19, spread: 0.06, lead: 0.55, push: 2 });
      yield* this.hold(0.15);
    }
    yield* this.hold(0.8);
  }
  private joke(s: Stage, act: number): void { if (s.rnd() < 0.7) s.say('director', JOKES[act]); }

  // ───────────── клавиатура ─────────────

  /** Печатает приказ: пальцы бьют по клавишам в ряд, строчка бежит через весь стол. */
  private *type(m: MobBody, s: Stage): Flow {
    const p = this.aim(s, m, 0.2), a = this.arena;
    if (!p) return;
    s.act(m, DIR.TYPE); if (this.phase === 2) this.joke(s, DIR.TYPE); else if (s.rnd() < 0.5) s.say('director', pick(s, ['«Приказываю…» Дальше сами поймёте.', 'Набираю ваши имена. По одному. С нажимом.', 'Десятипальцевый метод. Пальцев больше, чем вас.']));
    const dir = p[0] > 0 ? -1 : 1, x0 = dir > 0 ? a.x0 + 2 : a.x1 - 2, step = (a.x1 - a.x0 - 4) / 8, rows = this.phase === 3 && s.hard > 0 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      const z = clamp(p[2] + r * 5.4 * (p[2] > (a.z0 + a.z1) / 2 ? -1 : 1), a.z0 + 1.9, a.z1 - 1.9);
      for (let i = 0; i <= 8; i++) {
        const at: V3 = [x0 + dir * step * i, a.y + 0.03, z];
        this.hit(s, m, { shape: 'circle', at, r: 2.1, delay: 1.15, dmg: 14, push: 5, up: 5, look: 'slam', then: () => s.emote(m, 'key', { p: at }) });
        this.reach(m, [at[0] - dir * step * 3, a.y + 2.4, z], i % 2 ? 1 : -1, 0.3);
        yield* this.hold(0.21);
      }
      yield* this.hold(0.5);
    }
    yield* this.hold(1.1);
  }
  /** Стирает клавиши: до Ctrl+Z на их месте дыры. */
  private *wipe(m: MobBody, s: Stage): Flow {
    const p = this.aim(s, m, 0.2), list = HOLES.filter((h) => !this.gone.has(h.id)).map((h) => ({ h, at: keyAt(h.row, h.col) }));
    if (!p || !list.length) { yield* this.fist(m, s); return; }
    list.sort((q, w) => Math.hypot(q.at[0] - p[0], q.at[2] - p[2]) - Math.hypot(w.at[0] - p[0], w.at[2] - p[2]));
    s.act(m, DIR.WIPE); s.say('director', pick(s, ['Эти буквы вам не понадобятся.', 'Backspace. Backspace. Backspace.']));
    for (const { h, at } of list.slice(0, 2 + s.hard)) {
      this.reach(m, [at[0], at[1] + 4, at[2]], at[0] > 0 ? -1 : 1, 0.2);
      this.hit(s, m, { shape: 'box', at: [at[0], at[1] + 0.03, at[2] + 1.75], yaw: 0, r: 3.5, w: 3.5, delay: 1.5, dmg: 8, up: 2, look: 'code', then: () => this.erase(m, s, h.id, at, 40) });
      yield* this.hold(0.4);
    }
    yield* this.hold(1.7);
  }

  // ───────────── завис ─────────────

  private *exposed(m: MobBody, s: Stage, why: 'hang' | 'nap' | 'crash' | 'undo'): Flow {
    const act = why === 'crash' ? DIR.CRASH : why === 'undo' ? DIR.UNDONE : DIR.HANG, time = why === 'hang' ? HANG : why === 'nap' ? NAP : why === 'crash' ? CRASH : UNDONE;
    this.head = this.phase === 3 ? HEAD.undone : HEAD.hang; this.pace = 0.075; this.follow = false;
    if (why === 'undo') { this.undos++; this.restoreAll(m, s); s.emote(m, 'undo'); s.cue('undo', { n: this.undos }); }
    s.act(m, act); s.emote(m, why);
    s.flag(m, MOB.SHIELD, false); s.flag(m, MOB.OPEN, true);
    const say = { hang: 'Думаю… думаю… думаю… Вы ещё здесь?', nap: 'Я не робот. Я не робот. Где светофоры?!', crash: 'Неустранимая… ошибка… Это не я. Это обновление.', undo: this.undos === 1 ? 'Верните! Это было моё лучшее решение!' : 'Кто дал вам Z?! Я её ВЫЛОМАЛ!' }[why];
    s.say('director', say);
    s.announce({ hang: 'ОН ЗАВИС', nap: 'КАПЧА!', crash: 'СИНИЙ ЭКРАН', undo: 'CTRL+Z' }[why], 'Бейте прямо в экран', 'streak');
    yield* this.hold(time);
    // Перешёл в другую фазу под огнём — закроется уже там.
    s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SHIELD, true);
    s.emote(m, 'wake'); s.act(m, DIR.ROAR);
    this.head = this.phase === 3 ? HEAD.keys : HEAD.desk; this.pace = 0.05; this.follow = true;
    yield* this.hold(this.cut === 'phase' ? 0 : 0.9);
    if (this.cut !== 'phase') s.act(m, DIR.IDLE);
  }

  // ───────────── фазы ─────────────

  private *next(m: MobBody, s: Stage): Flow {
    this.phase = (this.phase + 1) as Phase; save(s, 'boss', this.phase);
    this.free();
    s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SHIELD, true); s.flag(m, MOB.SAFE, true);
    this.procs.fill(0); m.s.p7 = 0;
    if (this.phase === 2) {
      this.head = HEAD.desk; this.pace = 0.05;
      s.act(m, DIR.ROAR); s.emote(m, 'roar');
      s.say('director', 'Своих идей нет. Зато есть чужие. Запускаю всех прошлых начальников.');
      yield* this.hold(2.2);
      s.flag(m, MOB.SAFE, false); s.act(m, DIR.IDLE);
      return;
    }
    if (this.phase === 3) {
      s.act(m, DIR.SWIPE); s.emote(m, 'sweep');
      s.say('director', 'Очистить рабочий стол.');
      this.head = HEAD.desk; this.reach(m, [DESK.x1 + 6, Y.desk + 3, -88], -1, 0.1);
      s.go(this.sweep(m, s));
      while (!this.landed) yield;
      this.head = HEAD.keys; this.pace = 0.05; this.free();
      yield* this.hold(1.4);
      s.flag(m, MOB.SAFE, false); s.act(m, DIR.IDLE);
      return;
    }
    yield* this.shutdown(m, s);
  }
  /** Смахнул отряд со стола на клавиатуру: пролёт, пока все летят. */
  private *sweep(m: MobBody, s: Stage): Flow {
    yield* s.wait(1.1);
    s.cue('sweep');
    if (first(s, 'sweep')) yield* s.cinema({ from: [-15, Y.desk + 9, -70], to: [-9, Y.desk + 5, -75], look: [3, Y.desk + 4.5, -104], seconds: 4.2, title: 'ОЧИСТИТЬ СТОЛ', sub: 'Вы уверены? Он — да' });
    this.restoreAll(m, s);
    const spots = [keyAt(3, 5), keyAt(3, 3), keyAt(3, 7)];
    s.everyone.forEach((p, i) => { const [x, , z] = spots[i % spots.length]; s.place(p, [x, Y.keys + 5.5, z], 0); });
    this.landed = true;
  }

  /** Завершение работы: ранить его уже нечем, спасает только последнее Ctrl+Z. */
  private *shutdown(m: MobBody, s: Stage): Flow {
    this.restoreAll(m, s);
    this.head = HEAD.shut; this.pace = 0.06; this.follow = false;
    s.act(m, DIR.SHUT); s.emote(m, 'shut'); s.cue('shut', { n: SHUT_SEC });
    s.say('director', 'Завершаю работу. Все несохранённые сотрудники будут потеряны.');
    for (;;) {
      for (let k = sec(SHUT_SEC); k > 0; k--) {
        this.left = k / 60;
        if (this.done) return;
        // Отбивается из последних сил, но уже не глядя.
        if (k % sec(3.4) === 0 && s.squad.length) { const p = pick(s, s.squad), at: V3 = [p.x, Y.keys + 0.03, p.z]; s.strike({ by: m, shape: 'circle', at, r: 1.9, delay: 1.4, dmg: 14, push: 4, up: 4, look: 'code' }); s.emote(m, 'window', { p: at }); }
        yield;
      }
      const c: V3 = [0, Y.keys + 0.03, (KEYS.z0 + KEYS.z1) / 2];
      s.strike({ by: m, shape: 'ring', at: c, r: 1, r2: 24, delay: 0.6, life: 2, dmg: 30, up: 6, look: 'code' });
      s.say('clip', 'Он отложил выключение из-за обновлений! Ещё попытка: Ctrl и Z, вместе!');
      s.cue('shut', { n: SHUT_SEC });
      yield* this.hold(2.6);
    }
  }
}
const dist = (t: { x0: number; x1: number; z0: number; z1: number }, p: V3): number => Math.hypot((t.x0 + t.x1) / 2 - p[0], (t.z0 + t.z1) / 2 - p[2]);
