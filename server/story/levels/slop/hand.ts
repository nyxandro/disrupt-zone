/**
 * Шестипалый. Уязвим только шестой палец, а его рука прячет, пока не собьётся со счёта.
 * Фаза 1 — торчит из колодца: кольца на пальцах загораются по очереди, прострелил все пять — сам полез пересчитывать.
 * Фаза 2 — просит «дай пять»: ладонь ложится, грибы закидывают на неё, там её щекочут.
 * Фаза 3 — вырвалась и бегает на пальцах: считать кольца на ходу или заманить прыжок на гриб.
 * Здоровья ноль — падает и держится за жизнь лишним пальцем: его отрывают руками.
 */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { clamp, wrapAngle } from '../../../../shared/sim/math';
import { GAIT, SIZE } from '../../../../shared/story/levels/slop/hand';
import { HAND } from '../../../../shared/story/levels/slop/mobs';
import { ARENA, H, HOPS, LAST, PALM, RIP } from '../../../../shared/story/levels/slop/spots';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import type { MobBody, MobBrain, Stage, StrikeOpt } from '../../api';
import { standAt } from '../../mobs/kit';
import { SIGNAL } from '../../mobs/signals';

/** UP — высота запястья в покое, в мерке руки (см. SIZE). */
const Y = H.arena, UP = 2.7, ALL = 31;
/** Доли здоровья, на которых рука меняет повадки. */
const STEPS = [2 / 3, 1 / 3, 0] as const;
/** Сколько урона держит одно кольцо и сколько секунд открыт шестой палец. */
const RING_HP = 62, OPEN_SEC = 8.5;
/** Поправка к здоровью по размеру отряда: одиночке отвлечь руку некому, а трое снимают быстрее, чем прибавляет движок. */
const CREW = [0.74, 0.95, 1.05] as const;
/** Одиночке между ударами — лишние полсекунды: отдышаться и перезарядиться за него некому. */
const ALONE_SEC = 0.5;
const breath = (s: Stage) => (s.size === 1 ? ALONE_SEC : 0);
const COUNT = ['Раз!', 'Два!', 'Три!', 'Четыре!', 'Пять!'] as const;
const OOPS = ['Шесть?! Кто шесть? Где шесть?!', 'Пять! То есть… погодите-ка…', 'Один палец лишний. Это ракурс. ЭТО РАКУРС!'] as const;
const REST_SEC = [1.7, 1.25, 0.95] as const;
type Move = 'slam' | 'poke' | 'sweep' | 'snap' | 'rude' | 'draw' | 'pinch';
const DECK: readonly (readonly Move[])[] = [['slam', 'poke', 'slam', 'sweep', 'snap', 'rude'], ['slam', 'snap', 'draw', 'pinch', 'sweep', 'poke', 'rude']];
interface Pose { p0?: number; p1?: number; p2?: number; p4?: number; p5?: number; p6?: number }

const fwd = (yaw: number): [number, number] => [-Math.sin(yaw), -Math.cos(yaw)];
const yawAt = (m: MobBody, x: number, z: number) => Math.atan2(-(x - m.s.x), -(z - m.s.z));
/** Точка на кольце арены в эту сторону от колодца. */
const onRing = (x: number, z: number, r: number): [number, number] => { const dx = x - ARENA.x, dz = z - ARENA.z, d = Math.hypot(dx, dz) || 1; return [ARENA.x + (dx / d) * r, ARENA.z + (dz / d) * r]; };

export class HandBrain implements MobBrain {
  private phase = 0;
  private ring = 1; private ringHp = 0; private ringAt = 0;
  private last: Move = 'rude'; private moves = 0; private oops = 0;
  private marks: { cancel(): void }[] = [];
  private n = 0; private goal: V3 = [0, 0, 0]; private from: V3 = [0, 0, 0];
  private leaps = 0; private stepAt = 0; private counted = 0;

  // ───────────── кадр ─────────────

  tick(m: MobBody, s: Stage): void {
    if (this.phase === 0) {
      this.phase = 1; m.hp = m.s.hp = m.s.maxHp = Math.round(m.s.maxHp * CREW[clamp(s.size, 1, 3) - 1]);
      s.flag(m, MOB.SAFE, true); m.s.p1 = UP; m.s.p4 = 0; s.act(m, HAND.RISE); return;
    }
    const { act } = m.s;
    if (act !== HAND.PALM && s.tick % 10 === 0) this.fling(s);
    switch (act) {
      case HAND.RISE: if (m.actT > sec(1.2)) { s.flag(m, MOB.SAFE, false); this.count(m, s); this.rest(m, s); } return;
      case HAND.SLAM: this.slam(m, s); return;
      case HAND.SWEEP: this.sweep(m, s); return;
      case HAND.SNAP: this.snap(m, s); return;
      case HAND.POKE: this.poke(m, s); return;
      case HAND.PINCH: this.pinch(m, s); return;
      case HAND.RUDE: this.rude(m, s); return;
      case HAND.DRAW: this.draw(m, s); return;
      case HAND.COUNTED: case HAND.TICKLED: case HAND.STUCK: this.exposed(m, s); return;
      case HAND.PALM: this.palm(m, s); return;
      case HAND.FIST: this.pose(m, { p0: -0.15, p1: UP + 0.6, p2: 1, p4: 0, p5: 0, p6: 0 }, 0.12); this.home(m, s, 5); if (m.actT > sec(1.5)) this.rest(m, s); return;
      case HAND.TEAR: this.pose(m, { p0: 1.3, p1: 4.3, p2: 0, p4: 0, p5: 0 }, 0.1); if (m.actT > sec(0.9)) { s.flag(m, MOB.SAFE, false); this.count(m, s); this.walkOn(m, s); } return;
      case HAND.WALK: this.walk(m, s); return;
      case HAND.LEAP: this.leap(m, s); return;
      case HAND.FALLEN: this.fallen(m, s); return;
      default: this.idle(m, s);
    }
  }
  /** Плавно к позе: k — доля остатка за тик. */
  private pose(m: MobBody, to: Pose, k: number): void {
    for (const key in to) { const p = key as keyof Pose, d = to[p]! - m.s[p]; m.s[p] = Math.abs(d) < 0.002 ? to[p]! : m.s[p] + d * k; }
  }
  private home(m: MobBody, s: Stage, speed: number): boolean { return s.glide(m, [ARENA.x, Y, ARENA.z], speed); }
  private mark(s: Stage, m: MobBody, o: StrikeOpt): void { this.marks.push(s.strike({ by: m, ...o })); if (this.marks.length > 12) this.marks.shift(); }
  private hush(): void { for (const x of this.marks) x.cancel(); this.marks = []; }

  // ───────────── счёт по кольцам ─────────────

  /** Зажечь первое кольцо. */
  private count(m: MobBody, s: Stage): void {
    this.ring = 1; this.ringHp = this.need(s); m.s.p3 = 0; m.s.p7 = (this.phase === 3 ? GAIT : 0) + 1;
    this.tell(s);
  }
  private need(s: Stage): number { return RING_HP * [0.75, 1, 1.3][s.hard] * (1 + 0.6 * (s.size - 1)); }
  private tell(s: Stage): void {
    if (this.phase === 3) s.goal('Считайте ему пальцы на бегу', { need: 5, have: this.ring - 1, hint: 'Или заманите прыжок на гриб: он бьёт туда, где вы стояли', icon: 'kill', at: HOPS.map((h): V3 => [h.x, Y + 1, h.z]) });
    else s.goal('Заставьте его пересчитать пальцы', { need: 5, have: this.ring - 1, hint: 'Стреляйте в горящее кольцо, по порядку: раз, два, три, четыре, пять', icon: 'kill' });
  }

  onHurt(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; part?: string }): void {
    if (hit.part === SIGNAL.TAUNT || hit.part === SIGNAL.SHORT) return;
    const { act } = m.s;
    if (this.phase >= 1 && this.phase <= 3 && m.hp <= m.s.maxHp * STEPS[this.phase - 1] && this.phase < 3) { this.next(m, s); return; }
    const lit = m.s.p7 % GAIT;
    if (!lit || hit.part !== `ring${lit}` || m.s.flags & MOB.OPEN) return;
    this.ringHp -= hit.dmg;
    if (this.ringHp > 0 || s.tick - this.ringAt < sec(0.55)) return;
    this.ringAt = s.tick;
    m.s.p3 |= 1 << (lit - 1);
    s.emote(m, 'count', { line: COUNT[lit - 1] });
    this.ring = lit + 1; this.ringHp = this.need(s);
    s.progress(lit);
    if (lit < 5) { m.s.p7 += 1; return; }
    // Насчитал пять, а остался ещё один.
    m.s.p7 -= 5;
    this.hush();
    s.say('hand', OOPS[this.oops++ % OOPS.length]);
    if (act !== HAND.LEAP) this.open(m, s, HAND.COUNTED); else this.counted = 1;
  }

  /** Шестой палец наружу. */
  private open(m: MobBody, s: Stage, how: number): void {
    s.act(m, how); s.flag(m, MOB.OPEN, true); m.s.p7 = this.phase === 3 ? (how === HAND.STUCK ? 0 : GAIT) : 0; m.s.p3 = ALL;
    s.emote(m, 'sixth');
    s.goal('Бейте шестой палец!', { hint: 'Сейчас он его спрячет', icon: 'kill', seconds: OPEN_SEC });
  }
  private exposed(m: MobBody, s: Stage): void {
    const { act } = m.s, wob = Math.sin(m.actT * 0.35) * 0.07;
    if (act === HAND.STUCK) this.pose(m, { p0: 1.62 + wob, p1: 2.1, p2: 0.25 + wob * 2, p4: 1, p5: Math.PI, p6: wob }, 0.14);
    else if (this.phase === 3) { this.pose(m, { p0: 1.15, p1: 4.4 + wob * 3, p4: 1, p5: 0 }, 0.14); m.s.p6 += 0.02; }
    // Присел от растерянности: шестой палец опускается туда, где его видно не задирая головы.
    else { this.home(m, s, 6); this.pose(m, { p0: act === HAND.TICKLED ? 0.25 + wob * 3 : -0.1 + wob, p1: UP - 0.5, p2: 0.15, p4: 1, p5: 0, p6: wob * 2 }, 0.14); this.watch(m, s, 1.2); }
    if (m.actT < sec(OPEN_SEC)) return;
    s.flag(m, MOB.OPEN, false); m.s.p3 = 0;
    s.emote(m, 'hide');
    if (this.phase === 3) { m.s.p5 = 0; this.count(m, s); this.walkOn(m, s); return; }
    if (this.phase === 1) this.count(m, s); else s.goal('Продержитесь: сейчас попросит «дай пять»', { hint: 'Грибы проснутся, когда ладонь ляжет', icon: 'defend' });
    s.act(m, HAND.FIST);
  }

  // ───────────── между ударами ─────────────

  private rest(m: MobBody, s: Stage): void { s.act(m, HAND.REST); }
  private watch(m: MobBody, s: Stage, rate: number): void { if (m.foe) s.face(m, m.foe.x, m.foe.z, rate); }
  private idle(m: MobBody, s: Stage): void {
    if (this.phase === 3) { this.walkOn(m, s); return; }
    const t = m.age / 60;
    this.home(m, s, 5); this.watch(m, s, 1.6);
    this.pose(m, { p0: 0.12 + Math.sin(t * 1.3) * 0.1, p1: UP + Math.sin(t * 1.9) * 0.25, p2: 0.12 + Math.sin(t * 0.9) * 0.08, p4: 0, p5: Math.sin(t * 0.7) * 0.3, p6: Math.sin(t * 1.1) * 0.12 }, 0.08);
    if (m.actT < sec(REST_SEC[s.hard] + breath(s)) || !m.foe) return;
    if (this.phase === 2 && this.moves >= 2) { this.moves = 0; this.offer(m, s); return; }
    const deck = DECK[this.phase - 1].filter((x) => x !== this.last && !(x === 'draw' && s.mobs.length > 2 + s.size));
    const pick = this.last = deck[Math.floor(s.rnd() * deck.length)];
    this.moves++; this.n = 0; this.marks = [];
    s.act(m, { slam: HAND.SLAM, poke: HAND.POKE, sweep: HAND.SWEEP, snap: HAND.SNAP, rude: HAND.RUDE, draw: HAND.DRAW, pinch: HAND.PINCH }[pick]);
  }

  // ───────────── удары из колодца ─────────────

  /** Замахивается, помечает круг и шлёпает ладонью. Полежит — успеешь прострелить кольцо. */
  private slam(m: MobBody, s: Stage): void {
    const t = m.actT, hit = sec(1.4);
    if (t === 1 && m.foe) {
      const f = m.foe, [x, z] = onRing(f.x + f.vx * 0.3, f.z + f.vz * 0.3, clamp(Math.hypot(f.x - ARENA.x, f.z - ARENA.z), 9, 15.5));
      this.goal = [x, Y, z]; s.emote(m, 'windup');
      this.mark(s, m, { shape: 'circle', at: [x, Y + 0.03, z], r: 5, delay: 1.4, dmg: 24, push: 9, up: 5.5, look: 'slam', then: () => { s.emote(m, 'slam', { p: [x, Y, z] }); if (this.phase > 1) this.mark(s, m, { shape: 'ring', at: [x, Y + 0.03, z], r: 4.6, r2: 14, delay: 0.05, life: 1.1, dmg: 10, push: 4, up: 4, look: 'shock' }); } });
    }
    const yaw = Math.atan2(-(this.goal[0] - ARENA.x), -(this.goal[2] - ARENA.z)), [fx, fz] = fwd(yaw), far = Math.hypot(this.goal[0] - ARENA.x, this.goal[2] - ARENA.z) - 4.4 * SIZE;
    s.face(m, m.s.x + fx * 9, m.s.z + fz * 9, 6);
    if (t < hit - 9) { this.pose(m, { p0: -0.42, p1: UP + 1.6, p2: 0.05, p5: 0, p6: 0 }, 0.1); return; }
    s.glide(m, [ARENA.x + fx * far, Y, ARENA.z + fz * far], 60);
    this.pose(m, { p0: 1.5, p1: 1.25, p2: 0, p5: 0, p6: 0 }, 0.42);
    if (t > hit + sec(1.15 - s.hard * 0.2)) this.rest(m, s);
  }

  /** Ложится на ребро и метёт по кругу: у внешнего края не достанет, ближе — прыгать. */
  private sweep(m: MobBody, s: Stage): void {
    const t = m.actT, start = sec(1.05), len = sec(1.1);
    if (t === 1 && m.foe) {
      this.n = s.rnd() < 0.5 ? 1 : -1; this.goal = [yawAt(m, m.foe.x, m.foe.z), 0, 0]; s.emote(m, 'windup');
      for (let i = 0; i < 4; i++) this.mark(s, m, { shape: 'cone', at: [ARENA.x, Y + 0.03, ARENA.z], yaw: this.goal[0] + this.n * (i - 1.5) * 0.72, r: 14.8, w: 0.76, delay: 1.05 + i * 0.28, dmg: 17, push: 7, up: 5, look: 'slam' });
      if (s.rnd() < 0.5) s.say('hand', 'Смахну со стола!');
    }
    const k = clamp((t - start) / len, 0, 1), yaw = this.goal[0] + this.n * (-1.45 + 2.9 * k);
    const [fx, fz] = fwd(yaw);
    s.face(m, m.s.x + fx * 9, m.s.z + fz * 9, t < start ? 4 : 9);
    s.glide(m, [ARENA.x + fx * 0.5, Y, ARENA.z + fz * 0.5], 8);
    this.pose(m, { p0: 1.42, p1: t < start - 8 ? 3.4 : 2.3, p2: 0.12, p5: this.n * 1.25, p6: 0 }, 0.16);
    if (t > start + len + sec(0.5)) this.rest(m, s);
  }

  /** Щелчок: волна по полу, перепрыгнуть. Во второй фазе две подряд. */
  private snap(m: MobBody, s: Stage): void {
    const t = m.actT, twice = this.phase > 1;
    if (t === 1) {
      s.emote(m, 'rub');
      for (let i = 0; i < (twice ? 2 : 1); i++) this.mark(s, m, { shape: 'ring', at: [ARENA.x, Y + 0.03, ARENA.z], r: 6.6, r2: 19.4, delay: 1 + i * 0.8, life: 1.55, dmg: 14, push: 3, up: 4.5, look: i ? 'code' : 'shock', then: () => s.emote(m, 'snap') });
    }
    this.home(m, s, 6); this.watch(m, s, 1);
    this.pose(m, t < sec(1) ? { p0: -0.05, p1: UP + 1.2, p2: 0.5, p5: 0.5, p6: 0 } : { p0: 0.2, p1: UP - 0.4, p2: 0.15, p5: -0.3, p6: 0 }, 0.13);
    if (t > sec(twice ? 2.7 : 1.9)) this.rest(m, s);
  }

  /** Тычет указательным под ноги каждому по очереди. */
  private poke(m: MobBody, s: Stage): void {
    const t = m.actT, gap = sec(0.62), n = 3 + (this.phase > 1 ? 1 : 0), first = sec(0.45);
    if (t === 1) s.emote(m, 'windup');
    const i = Math.floor((t - first) / gap);
    if (t >= first && i < n && (t - first) % gap === 0 && s.squad.length) {
      const p = s.squad[(i + this.moves) % s.squad.length], [x, z] = onRing(p.x + p.vx * 0.35, p.z + p.vz * 0.35, clamp(Math.hypot(p.x - ARENA.x, p.z - ARENA.z), 7.5, 18));
      this.goal = [x, Y, z];
      this.mark(s, m, { shape: 'circle', at: [x, Y + 0.03, z], r: 1.9, delay: 0.8, dmg: 15, push: 5, up: 5, look: 'slam', then: () => s.emote(m, 'poke', { p: [x, Y, z] }) });
    }
    const yaw = Math.atan2(-(this.goal[0] - ARENA.x), -(this.goal[2] - ARENA.z)), [fx, fz] = fwd(yaw), d = Math.hypot(this.goal[0] - ARENA.x, this.goal[2] - ARENA.z);
    if (i >= 0) { s.face(m, m.s.x + fx * 9, m.s.z + fz * 9, 7); const far = Math.max(-4.5, d - 8.6 * SIZE); s.glide(m, [ARENA.x + fx * far, Y, ARENA.z + fz * far], 14); }
    const down = i >= 1 && (t - first) % gap > gap - 22 + sec(0.18);
    this.pose(m, { p0: down ? 1.35 : 0.95, p1: down ? 1.9 : UP + 0.9, p2: 0.72, p5: 0, p6: 0 }, 0.22);
    if (t > first + gap * n + sec(1)) this.rest(m, s);
  }

  /** Щепотью за шиворот — и вверх. */
  private pinch(m: MobBody, s: Stage): void {
    const t = m.actT, hit = sec(1.1);
    if (t === 1 && m.foe) {
      const f = m.foe, [x, z] = onRing(f.x + f.vx * 0.4, f.z + f.vz * 0.4, clamp(Math.hypot(f.x - ARENA.x, f.z - ARENA.z), 8, 17));
      this.goal = [x, Y, z]; s.emote(m, 'windup');
      this.mark(s, m, { shape: 'circle', at: [x, Y + 0.03, z], r: 2.4, delay: 1.1, dmg: 12, push: 0.5, up: 13, look: 'shock', then: () => s.emote(m, 'pinch', { p: [x, Y + 1, z] }) });
    }
    const [fx, fz] = fwd(Math.atan2(-(this.goal[0] - ARENA.x), -(this.goal[2] - ARENA.z))), far = Math.max(-4.5, Math.hypot(this.goal[0] - ARENA.x, this.goal[2] - ARENA.z) - 7.4 * SIZE);
    s.face(m, m.s.x + fx * 9, m.s.z + fz * 9, 6);
    const go = t > hit - 14 && t < hit + 14;
    if (t < hit + 14) s.glide(m, [ARENA.x + fx * far, Y, ARENA.z + fz * far], 12);
    this.pose(m, go ? { p0: 1.25, p1: 2.6, p2: 0.55, p5: 0, p6: 0 } : { p0: t < hit ? 0.7 : -0.2, p1: UP + (t < hit ? 1 : 2.2), p2: 0.35, p5: 0, p6: 0 }, go ? 0.3 : 0.12);
    if (t > hit + sec(1)) this.rest(m, s);
  }

  /** Показывает неприличное. Кто засмотрелся — того трясёт. */
  private rude(m: MobBody, s: Stage): void {
    const t = m.actT;
    if (t === 1) { s.emote(m, 'rude'); s.say('hand', 'А вот этот — средний. Познакомьтесь.'); }
    this.home(m, s, 6); this.watch(m, s, 2);
    this.pose(m, { p0: -0.1, p1: UP + 1.4, p2: 1, p5: Math.PI, p6: Math.sin(t * 0.2) * 0.1 }, 0.14);
    const n = 4 + this.phase + s.hard, i = t - sec(0.9);
    if (i >= 0 && i % 11 === 0 && i / 11 < n && s.squad.length) {
      const p = s.squad[(i / 11) % s.squad.length], a = (i / 11 - (n - 1) / 2) * 0.35, from = mobPoint(m.s, Math.sin(a) * 3, 16.5, -1.5);
      s.shoot(m, 'orb', from, [p.x + Math.sin(a) * 5, p.y + 1.2, p.z + Math.cos(a) * 2], { dmg: 9, speed: 9, home: 0.75, push: 3, also: 'tilt' });
    }
    if (t > sec(0.9) + n * 11 + sec(0.8)) this.rest(m, s);
  }

  /** Рисует в воздухе помощников. Получаются с ошибками, но кусаются. */
  private draw(m: MobBody, s: Stage): void {
    const t = m.actT;
    if (t === 1) { s.emote(m, 'draw'); s.say('hand', 'Сейчас дорисую вам друзей. Лап — на глаз.'); }
    this.home(m, s, 5); this.watch(m, s, 1.4);
    this.pose(m, { p0: 0.75 + Math.sin(t * 0.12) * 0.25, p1: UP + 0.8, p2: 0.75, p5: Math.cos(t * 0.12) * 0.5, p6: 0 }, 0.18);
    const n = 1 + s.size, i = t - sec(0.8);
    if (i >= 0 && i % 26 === 0 && i / 26 < n) {
      const a = m.s.yaw + (i / 26 - (n - 1) / 2) * 0.9, [fx, fz] = fwd(a);
      // Вокруг колодца стоят камни: рисуем там, где есть место, ближе или дальше.
      const r = [9.4, 8.6, 12.4].find((d) => standAt(s.world, ARENA.x + fx * d, Y, ARENA.z + fz * d, 2, 0.5) !== null) ?? 9.4, at: V3 = [ARENA.x + fx * r, Y, ARENA.z + fz * r];
      s.spawn(i === 0 && s.size > 1 ? 'slop:shrimp' : 'slop:cat', at);
    }
    if (t > sec(0.8) + n * 26 + sec(0.3)) this.rest(m, s);
  }

  // ───────────── «дай пять» ─────────────

  private offer(m: MobBody, s: Stage): void {
    s.act(m, HAND.PALM); s.emote(m, 'offer');
    s.say('hand', this.oops++ % 2 ? 'Дай пять! Честно, без подвоха!' : 'Ну дай пять! Что вы как эти… с пятью!');
  }
  private palm(m: MobBody, s: Stage): void {
    const t = m.actT, wait = sec(17);
    // Ладонью вверх, серединой — над колодцем.
    const yaw = Math.PI, [fx, fz] = fwd(yaw), wob = Math.sin(t * 0.09) * 0.04;
    s.face(m, m.s.x + fx * 9, m.s.z + fz * 9, 4);
    s.glide(m, [ARENA.x - fx * 2.7 * SIZE, Y, ARENA.z - fz * 2.7 * SIZE], 9);
    this.pose(m, { p0: Math.PI / 2, p1: PALM.y / SIZE - 1.12, p2: 0.12 + wob, p4: 0, p5: Math.PI, p6: 0 }, 0.1);
    const top = Y + PALM.y, onPalm = s.squad.filter((p) => Math.hypot(p.x - ARENA.x, p.z - ARENA.z) < 4.8 && p.y > top - 1 && p.y < top + 3);
    if (t === sec(1.6)) {
      for (const h of HOPS) s.set(h.id, true);
      s.reset('tickle'); s.arm('tickle', true);
      s.goal('Запрыгните на ладонь и пощекочите', { hint: 'Грибы закинут наверх. На ладони держите E', at: [...HOPS.map((h): V3 => [h.x, Y, h.z]), [ARENA.x, top + 1, ARENA.z]], icon: 'use', seconds: (wait - t) / 60 });
    }
    if (t === sec(1.6) + 1) s.guide({ use: 'tickle' });
    // Пока ладонь лежит, скучать не даёт.
    if (t === sec(4) && s.mobs.length < 2 + s.size) s.spawn('slop:cat', [ARENA.x + 10, Y, ARENA.z - 6]);
    const done = t > sec(1.6) && s.used('tickle');
    if (!done && t < wait) return;
    this.fold(s);
    // Стряхивает всех, кто наверху: от щекотки — смеясь, от обиды — кулаком.
    if (!done) for (const p of onPalm) s.hurt(p, 16, { by: m, line: 'пожал не ту руку' });
    this.fling(s);
    if (done) { s.say('hand', 'Ха-ха-ха! Хватит! Там же… там же ШЕСТОЙ!'); this.open(m, s, HAND.TICKLED); return; }
    s.say('hand', 'Не дали пять? Дам я!');
    s.goal('Продержитесь: он попросит ещё раз', { hint: 'Когда ладонь ляжет — на гриб и щекотать', icon: 'defend' });
    s.act(m, HAND.FIST);
  }

  /** Грибы засыпают, щекотать больше нечего. */
  private fold(s: Stage): void { s.arm('tickle', false); s.guide(null); for (const h of HOPS) s.set(h.id, false); }
  /** Ладонь убирают: кто стоял на ней, летит за бортик. */
  private fling(s: Stage): void {
    const top = Y + PALM.y;
    for (const p of s.squad) {
      if (Math.hypot(p.x - ARENA.x, p.z - ARENA.z) > PALM.half * 1.5 || p.y < top - 0.4 || p.y > top + 1.5 || !p.grounded) continue;
      const a = Math.atan2(p.x - ARENA.x, p.z - ARENA.z) || s.rnd() * 6;
      p.vx = p.vz = 0; s.shove(p, [Math.sin(a) * 8.8, 8.4, Math.cos(a) * 8.8]);
    }
  }

  // ───────────── бегом на пальцах ─────────────

  private walkOn(m: MobBody, s: Stage): void { s.act(m, HAND.WALK); this.stepAt = 0; }
  private walk(m: MobBody, s: Stage): void {
    const t = m.actT, f = m.foe;
    this.pose(m, { p0: 1.3, p1: 4.3, p2: 0, p4: 0, p5: 0 }, 0.12);
    if (!f) return;
    // Идёт по кольцу: середина ладони — на радиусе, где стоят люди.
    const [gx, gz] = onRing(f.x, f.z, 12.6), yaw = yawAt(m, gx, gz), d = Math.hypot(gx - m.s.x, gz - m.s.z), v = 3.1 + s.hard * 0.4;
    s.face(m, gx, gz, 1.9);
    const [fx, fz] = fwd(m.s.yaw), off = Math.abs(wrapAngle(yaw - m.s.yaw)), go = d > 6.2 * SIZE && off < 0.9 ? v : 0;
    if (go) {
      const [nx, nz] = onRing(m.s.x + fx * 2, m.s.z + fz * 2, clamp(Math.hypot(m.s.x + fx * 2 - ARENA.x, m.s.z + fz * 2 - ARENA.z), 9.5, 14.5));
      s.glide(m, [nx, Y, nz], v);
    }
    m.s.p6 = (m.s.p6 + (go ? 0.17 : 0.09)) % (Math.PI * 200);
    // Пальцы — как каблуки: под каждый шаг лучше не попадать.
    if (t > this.stepAt) {
      this.stepAt = t + 27; this.n++;
      const side = (this.n % 2 ? 1.4 : -1.4) * SIZE, at = mobPoint(m.s, side, 0.03, -(6.2 + (this.n % 3) * 0.8) * SIZE);
      if (Math.hypot(at[0] - ARENA.x, at[2] - ARENA.z) < 19) this.mark(s, m, { shape: 'circle', at, r: 1.75, delay: 0.55, dmg: 8, push: 5, up: 3.5, look: 'slam', then: () => s.emote(m, 'step', { p: at }) });
    }
    if (t < sec(5.2 - s.hard * 0.6 + breath(s))) return;
    // Прыжок: туда, где цель стоит сейчас.
    this.leaps++; this.counted = 0;
    const [tx, tz] = onRing(f.x, f.z, clamp(Math.hypot(f.x - ARENA.x, f.z - ARENA.z), 10.5, 14.5));
    this.goal = [tx, Y, tz];
    s.act(m, HAND.LEAP); s.emote(m, 'crouch');
    if (this.leaps % 3 === 1) s.say('hand', 'Ловлю! Стойте где стояли!');
    this.mark(s, m, { shape: 'circle', at: [tx, Y + 0.03, tz], r: 5, delay: 1.95, dmg: 26, push: 10, up: 6, look: 'slam', then: () => {
      s.emote(m, 'slam', { p: [tx, Y, tz] });
      this.mark(s, m, { shape: 'ring', at: [tx, Y + 0.03, tz], r: 5, r2: 14, delay: 0.05, life: 1, dmg: 10, push: 4, up: 4, look: 'shock' });
    } });
  }
  private leap(m: MobBody, s: Stage): void {
    const t = m.actT, up = sec(1.1), down = sec(1.95), [gx, , gz] = this.goal;
    if (t < up) { s.face(m, gx, gz, 5); this.pose(m, { p0: 1.45, p1: 2.7, p2: 0 }, 0.13); this.from = [m.s.x, Y, m.s.z]; return; }
    const [fx, fz] = fwd(m.s.yaw), k = clamp((t - up) / (down - up), 0, 1), bx = gx - fx * 4.2 * SIZE, bz = gz - fz * 4.2 * SIZE;
    m.s.x = this.from[0] + (bx - this.from[0]) * k; m.s.z = this.from[2] + (bz - this.from[2]) * k;
    m.s.p1 = k < 1 ? 2.8 + 26 * k * (1 - k) + 1.4 * k : m.s.p1;
    if (t < down + 2) return;
    const trap = HOPS.find((h) => Math.hypot(h.x - gx, h.z - gz) < 4);
    if (trap || this.counted) {
      s.cue('boing', { p: [gx, Y, gz] });
      if (trap) { s.say('hand', 'Кто поставил гриб?! Переверните меня! ПЕРЕВЕРНИТЕ!'); s.announce('НА ЛОПАТКАХ', 'Гриб своё дело знает', 'win'); }
      this.open(m, s, trap ? HAND.STUCK : HAND.COUNTED); return;
    }
    this.pose(m, { p0: 1.4, p1: 2.6 }, 0.2);
    if (t > down + sec(0.9)) this.walkOn(m, s);
  }

  // ───────────── переходы и конец ─────────────

  private next(m: MobBody, s: Stage): void {
    m.hp = Math.max(m.hp, m.s.maxHp * STEPS[this.phase - 1]);
    if (m.s.act === HAND.PALM) this.fold(s);
    this.phase++; this.hush(); this.moves = 1;
    s.flag(m, MOB.OPEN, false); m.s.p3 = 0; m.s.p7 = 0;
    this.shake(s, m);
    if (this.phase === 2) {
      s.say('hand', 'Так. Давайте по-хорошему. Дай пять?');
      s.goal('Продержитесь: сейчас попросит «дай пять»', { hint: 'Грибы проснутся, когда ладонь ляжет', icon: 'defend' });
      s.act(m, HAND.FIST); return;
    }
    s.flag(m, MOB.SAFE, true); s.act(m, HAND.TEAR); s.emote(m, 'tear');
    s.go(s.cinema({ from: [ARENA.x + 12, Y + 3, ARENA.z + 13], to: [ARENA.x + 15, Y + 6.5, ARENA.z + 8], look: [ARENA.x, Y + 8, ARENA.z], seconds: 3.4, title: 'ПОШЁЛ ПО РУКАМ', sub: 'Предплечье уволено по собственному желанию' }));
    s.say('hand', 'Рука руку моет! А вторую — уволили!');
    // Из оторванного рукава высыпается заначка: перед последней фазой всем пора поесть.
    for (const [kind, a] of [['shawarma', 0.3], ['doshik', 2.4], ['ammo', 4.5]] as const) s.drop(kind, [ARENA.x + Math.sin(a) * 12.2, Y, ARENA.z + Math.cos(a) * 12.2]);
    s.go((function* () { yield* s.wait(4); s.say('clip', 'Из рукава посыпалась заначка. Поешьте: дальше он бегает.'); })());
  }
  /** Толчок всем при смене фазы: дыхание и место для манёвра. */
  private shake(s: Stage, m: MobBody): void { for (const p of s.squad) { const a = Math.atan2(p.x - m.s.x, p.z - m.s.z); if (p.grounded) s.shove(p, [Math.sin(a) * 2.5, 3.6, Math.cos(a) * 2.5]); } s.emote(m, 'roar'); }

  onDeath(m: MobBody, s: Stage): boolean | void {
    if (this.phase < 3) { this.next(m, s); return true; }
    if (m.s.act === HAND.FALLEN) return s.used('rip') ? undefined : true;
    this.hush();
    m.hp = 1; m.s.p7 = 0; m.s.p3 = 0;
    s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SAFE, true);
    for (const x of s.mobs) if (x !== m) s.flag(x, MOB.STUN, true);
    this.from = [m.s.x, Y, m.s.z];
    s.act(m, HAND.FALLEN); s.emote(m, 'fall');
    s.say('hand', 'Ладно… Их шесть… Только никому… не показывайте…');
    s.goal('Оторвите лишний палец', { hint: 'Держите E все вместе. Он крепкий', at: [RIP.x, Y + 1.4, RIP.z], icon: 'use' });
    return true;
  }
  private fallen(m: MobBody, s: Stage): void {
    const t = m.actT, k = clamp(t / sec(1.1), 0, 1);
    m.s.x = this.from[0] + (LAST.x - this.from[0]) * k; m.s.z = this.from[2] + (LAST.z - this.from[2]) * k;
    m.s.yaw = wrapAngle(m.s.yaw + wrapAngle(LAST.yaw - m.s.yaw) * 0.12);
    this.pose(m, { p0: 1.52, p1: 1.25 + (k < 1 ? 20 * k * (1 - k) : 0), p2: 0.18, p4: 1, p5: 0, p6: 0 }, k < 1 ? 0.35 : 0.12);
    if (t === sec(1.1)) { s.emote(m, 'slam', { p: [LAST.x - 4, Y, LAST.z] }); s.go(s.use('rip')); }
  }
}
