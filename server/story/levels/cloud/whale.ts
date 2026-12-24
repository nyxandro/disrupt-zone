/**
 * Мозг кита. Фаза 1 — облетает арену, сыплет монетами, поливает фонтаном и втягивает воздух; отстреливают три двигателя.
 * Фаза 2 — сносит западный остров и хромает: два гарпуна подтаскивают его к стоянке, отряд садится на спину и открывает три клапана.
 * Фаза 3 — горит, сносит восточный остров, пикирует; любой гарпун дёргает его к стоянке, и на десять секунд открыт глаз.
 */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { isleOf, type Isle } from '../../../../shared/story/levels/cloud/isles';
import { ABOVE, ARENA, BIG, DECK, DOCK, HARPOONS, VALVES } from '../../../../shared/story/levels/cloud/spots';
import { BLOWHOLE, ENGINES, MOUTH, WH, posed } from '../../../../shared/story/levels/cloud/whale';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import type { Flow, MobBody, MobBrain, Stage } from '../../api';
import { sec } from '../../mobs/kit';
import { box, useAll } from './kit';

type Phase = 1 | 2 | 3 | 4;
/** Высота брюха в облёте; глубина, где его уже не видно под облаками; край дуги облёта, рад. */
const CRUISE = 20.5, UNDER = -48, EDGE = 1.72;
/** Насколько выше идёт над серединой дуги, м. */
const OVER = 9;
const PASS_V = [7.4, 8.2, 9] as const;
const EYE_TIME = 9.5;
/** Где хромает перед гарпунами: поперёк, подальше от северных островов. */
const LIMP: V3 = [0, 13, -144];
/** Морда между северными островами: отсюда он смотрит в глаза и втягивает воздух. */
const FACE: V3 = [0, 20, -138.5];
/** Насколько задирает нос, чтобы видна была вся пасть, рад. */
const SNOUT = 0.2;
const smooth = (k: number) => k * k * (3 - 2 * k);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const minds = new WeakMap<MobBody, Whale>();
export const mindOf = (m: MobBody): Whale | undefined => minds.get(m);
/** Всё, что над палубой и вокруг неё: закрывать заслон можно, только когда там никого. */
const ABOARD = box(ABOVE.x0 - 0.6, 26.4, ABOVE.z0 - 0.6, ABOVE.x1 + 0.6, 36, ABOVE.z1 + 0.6), DECKED = box(DECK.x0 - 0.4, DECK.y - 0.4, DOCK.z - DECK.half - 0.4, DECK.x1 + 0.4, DECK.y + 3.4, DOCK.z + DECK.half + 0.4);

export class Whale implements MobBrain {
  phase: Phase = 1;
  /** Всплыл и ждёт знака; сценарий дал знак. */
  here = false; started = false;
  /** Для подсказок: что сейчас просят сделать. */
  ask: 'engines' | 'gulp' | 'harpoon' | 'valves' | 'jump' | 'dodge' | 'eye' | 'safe' = 'safe';
  opened = 0;
  private flow: Flow | null = null;
  private cut = false;
  private readonly engine = [1, 1, 1];
  private dir: 1 | -1 = 1; private pass = 0;

  tick(m: MobBody, s: Stage): void {
    if (!this.flow) { minds.set(m, this); s.flag(m, MOB.SAFE, true); m.s.p6 = 1; this.flow = this.life(m, s); }
    m.vx = m.vy = m.vz = 0;
    this.flow.next();
  }

  // ───────────── что его берёт ─────────────

  private floor(): number { return this.phase === 1 ? 2 / 3 : this.phase === 2 ? 1 / 3 : 0; }
  onHurt(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; weapon: number; part?: string }): void {
    const max = m.s.maxHp;
    if (this.phase === 1 && hit.part?.startsWith('engine')) {
      const n = Number(hit.part.slice(6));
      if (this.engine[n] <= 0) return;
      this.engine[n] -= hit.dmg / (max / 9);
      if (this.engine[n] <= 0) {
        m.s.p2 = Math.round(m.s.p2) | (1 << n);
        s.emote(m, 'engine', { p: this.local(m, ...ENGINES[n]), line: n === 2 ? 'Мой хвостовой! Он был в рассрочку!' : 'Двигатель?! Это отдельной строкой в счёте!' });
        const dead = this.engine.filter((v) => v <= 0).length;
        m.hp = Math.min(m.hp, max * (1 - dead / 9));
        s.announce(dead < 3 ? `Двигатель сбит: ${dead} из 3` : 'Все двигатели сбиты', dead < 3 ? 'Кит кренится' : 'Кит теряет высоту', 'streak');
        if (dead === 3) this.cut = true;
      }
    }
    const f = this.floor() * max;
    if (this.phase < 3 && m.hp <= f) { m.hp = Math.max(1, f); if (this.phase === 1) this.cut = true; }
  }
  onDeath(m: MobBody): boolean {
    if (this.phase < 3) { m.hp = Math.max(1, this.floor() * m.s.maxHp); if (this.phase === 1) this.cut = true; return true; }
    this.phase = 4;
    return false;
  }

  // ───────────── движение ─────────────

  private *hold(seconds: number): Flow { for (let n = sec(seconds); n > 0; n--) yield; }
  /** Поставить кита; скорость считаем сами: по ней целятся боты. */
  private put(m: MobBody, x: number, y: number, z: number, yaw: number, pitch = 0): void {
    const { s } = m;
    m.vx = (x - s.x) * 60; m.vy = (y - s.y) * 60; m.vz = (z - s.z) * 60;
    s.x = x; s.y = y; s.z = z; s.yaw = yaw; s.pitch = pitch;
  }
  /** Плавно перелететь в точку и повернуться. */
  private *ease(m: MobBody, to: V3, yaw: number, seconds: number, each?: (k: number) => void): Flow {
    const { x, y, z, yaw: y0, pitch } = m.s, turn = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));
    for (let i = 1, n = sec(seconds); i <= n; i++) { const k = smooth(i / n); this.put(m, x + (to[0] - x) * k, y + (to[1] - y) * k, z + (to[2] - z) * k, y0 + turn * k, pitch * (1 - k)); each?.(i / n); yield; }
    m.s.yaw = yaw;
  }
  /** Из-под облаков в точку: носом вверх, с брызгами. */
  private *rise(m: MobBody, s: Stage, to: V3, yaw: number, seconds: number): Flow {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    s.act(m, WH.RISE); s.emote(m, 'breach');
    for (let i = 0, n = sec(seconds); i <= n; i++) { const k = i / n, e = 1 - (1 - k) ** 2.2, b = (1 - e) * 22; this.put(m, to[0] - fx * b, UNDER + (to[1] - UNDER) * e, to[2] - fz * b, yaw, 0.75 * (1 - e)); yield; }
  }
  /** back — уйти задом, той же дорогой, какой всплыл: впереди арена, сквозь неё нырять нельзя. */
  private *dive(m: MobBody, s: Stage, back = false): Flow {
    const { x, y, z, yaw } = m.s, go = back ? -18 : 30, tilt = back ? 0.7 : -0.85, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    s.act(m, WH.DIVE); s.emote(m, 'plunge');
    for (let i = 0, n = sec(2.4); i <= n; i++) { const k = i / n; this.put(m, x + fx * go * k, y + (UNDER - y) * k * k, z + fz * go * k, yaw, tilt * Math.min(1, k * 1.6)); m.s.p1 *= 0.96; yield; }
    m.s.p0 = m.s.p4 = m.s.p5 = 0;
  }
  /** Дуга облёта: по краям широкая и низкая, мимо здания, а на севере он проплывает вплотную, брюхом над самыми гарпунами. */
  private path(a: number): V3 {
    const side = Math.sin(a) ** 2, r = ARENA.near + (ARENA.r - ARENA.near) * Math.min(1, side * 1.15);
    return [ARENA.x + Math.sin(a) * r, CRUISE + OVER * (1 - side) + Math.sin(a * 2.3 + this.pass) * 1.3, ARENA.z - Math.cos(a) * r];
  }
  private orbit(a: number, dir: number): { at: V3; yaw: number } {
    const p = this.path(a), q = this.path(a + 0.01 * dir);
    return { at: p, yaw: Math.atan2(p[0] - q[0], p[2] - q[2]) };
  }
  private local(m: MobBody, x: number, y: number, z: number): V3 { const o = posed(m.s, x, y, z, { x: 0, y: 0, z: 0 }); return mobPoint(m.s, o.x, o.y, o.z); }

  // ───────────── приёмы ─────────────

  /** Залп монет с борта, обращённого к арене. */
  private *coins(m: MobBody, s: Stage, side: number): Flow {
    s.act(m, WH.COINS); s.emote(m, 'load', { line: 'С вас причитается!' });
    yield* this.hold(0.75);
    const n = 5 + s.size * 2 + this.phase;
    for (let i = 0; i < n; i++) {
      const p = s.squad.length ? s.squad[i % s.squad.length] : null;
      if (p) { const from = this.local(m, side * 4.4, 6.2, -5 + (i % 4) * 2.4); s.shoot(m, 'coin', from, p, { dmg: 10, speed: 21, lead: 0.55, spread: 0.055, push: 2 }); s.emote(m, 'spit', { p: from }); }
      yield* this.hold(0.16);
    }
    yield* this.hold(0.3);
  }
  /** Фонтан из дыхала: струя перечёркивает арену поперёк. */
  private *jet(m: MobBody, s: Stage): Flow {
    s.act(m, WH.JET); s.emote(m, 'gush');
    const c = this.crowd(s), a = s.rnd() * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a), warn = sec(1.1), run = sec(2.7);
    for (let i = 0; i <= warn + run; i++) {
      const k = clamp((i - warn) / run, 0, 1), d = -9 + 18 * k, at: V3 = [c[0] + ux * d, c[1] + 0.2, c[2] + uz * d];
      m.s.p4 = Math.min(1, i / warn);
      s.beam(`${m.id}:jet`, this.local(m, BLOWHOLE[0], BLOWHOLE[1] + 0.8, BLOWHOLE[2]), at, { r: 0.75, dps: 90, look: 'water', warn: i < warn });
      yield;
    }
    for (let i = 20; i >= 0; i--) { m.s.p4 = i / 20; yield; }
  }
  private crowd(s: Stage): V3 {
    const { squad } = s, n = squad.length;
    if (!n) return [ARENA.x, ARENA.y, ARENA.z];
    const p = squad[Math.floor(s.rnd() * n)];
    return [p.x, p.y, p.z];
  }
  /** Втягивает воздух вместе с людьми. Глотка открыта: самое время накормить её свинцом. */
  private *gulp(m: MobBody, s: Stage, seconds: number): Flow {
    s.act(m, WH.GULP); s.emote(m, 'gulp', { line: 'Включаю автосписание!' });
    this.ask = 'gulp';
    for (let i = 0, n = sec(1.3); i < n; i++) { m.s.p0 = i / n; m.s.pitch = SNOUT * smooth(i / n); yield; }
    m.s.p0 = 1; s.set('gulp', true);
    const bitten = new Map<Player, number>();
    for (let i = 0, n = sec(seconds); i < n && !this.cut; i++) {
      const [x, y, z] = this.local(m, MOUTH[0], MOUTH[1], MOUTH[2]);
      for (const p of s.squad) {
        if (Math.hypot(p.x - x, (p.y + 0.9 - y) * 0.8, p.z - z) > 5 || s.tick < (bitten.get(p) ?? 0)) continue;
        bitten.set(p, s.tick + 60);
        s.hurt(p, 24, { by: m }); s.emote(m, 'bite', { p: [x, y, z] });
        p.vx = (ARENA.x - x) * 0.12; p.vy = 13; p.vz = 13; p.grounded = false;
      }
      yield;
    }
    s.set('gulp', false);
    for (let i = 24; i >= 0; i--) { m.s.p0 = i / 24; m.s.pitch = SNOUT * (i / 24); yield; }
  }

  // ───────────── жизнь ─────────────

  private *life(m: MobBody, s: Stage): Flow {
    this.put(m, 0, UNDER, -160, Math.PI);
    yield* this.rise(m, s, FACE, Math.PI, 3.2);
    s.act(m, WH.ROAR); m.s.p0 = 0.9; m.s.pitch = SNOUT; this.here = true;
    while (!this.started) yield;
    m.s.p0 = m.s.pitch = 0;
    s.flag(m, MOB.SAFE, false);
    yield* this.guarded(m, s, this.first(m, s));
    yield* this.second(m, s);
    yield* this.third(m, s);
  }
  /** Пока не выполнен срыв фазы. */
  private *guarded(m: MobBody, s: Stage, f: Flow): Flow {
    try { while (!this.cut && !f.next().done) yield; } finally { f.return(); s.set('gulp', false); }
    this.cut = false; m.s.p0 = m.s.p4 = 0;
  }

  private *first(m: MobBody, s: Stage): Flow {
    this.ask = 'engines';
    yield* this.dive(m, s, true);
    for (;; this.pass++) {
      if (this.pass % 3 === 2) {
        yield* this.hold(0.6);
        yield* this.rise(m, s, FACE, Math.PI, 2);
        yield* this.gulp(m, s, 4.6);
        this.ask = 'engines';
        yield* this.hold(0.4);
        yield* this.dive(m, s, true);
        continue;
      }
      yield* this.round(m, s, this.dir, (n) => (n === 1 ? this.jet(m, s) : this.coins(m, s, this.dir)));
      this.dir = this.dir > 0 ? -1 : 1;
    }
  }
  /** Облёт от края до края; act зовётся трижды по дороге. */
  private *round(m: MobBody, s: Stage, dir: 1 | -1, act: (n: number) => Flow): Flow {
    const start = this.orbit(-EDGE * dir, dir);
    yield* this.hold(0.5);
    yield* this.rise(m, s, start.at, start.yaw, 2);
    s.act(m, WH.CRUISE);
    let a = -EDGE * dir, done = 0, job: Flow | null = null;
    const w = PASS_V[s.hard] / 32 / 60 * dir;
    while (a * dir < EDGE) {
      a += w;
      const o = this.orbit(a, dir), dead = Math.round(m.s.p2);
      // Без бокового двигателя валится на этот борт.
      m.s.p1 += (((dead & 1 ? 0.16 : 0) - (dead & 2 ? 0.16 : 0)) - m.s.p1) * 0.03;
      this.put(m, o.at[0], o.at[1], o.at[2], o.yaw);
      if (!job && done < 3 && a * dir > [-1.2, -0.25, 0.75][done]) job = act(done++);
      if (job && job.next().done) { job = null; s.act(m, WH.CRUISE); }
      yield;
    }
    job?.return(); m.s.p4 = 0;
    yield* this.dive(m, s);
  }

  /** Хвостом по острову: сначала тень и круг, потом острова нет. */
  private *smash(m: MobBody, s: Stage, id: 'a1' | 'a2'): Flow {
    const i = isleOf(id), k = id === 'a1' ? -1 : 1;
    yield* this.hold(0.4);
    yield* this.rise(m, s, [i.x + k * 13.6 * BIG, i.y - 7 * BIG, i.z], -k * Math.PI / 2, 2.2);
    s.act(m, WH.SLAM); s.emote(m, 'tail', { line: id === 'a1' ? 'Этот остров вы не оплатили!' : 'И этот — по тому же тарифу!' });
    s.strike({ shape: 'circle', at: [i.x, i.y + 0.02, i.z], r: i.rx, delay: 2.2, dmg: 26, push: 10, up: 9, look: 'slam', by: m });
    for (let n = 0; n < sec(1.9); n++) { m.s.p5 = smooth(n / sec(1.9)); yield; }
    for (let n = 1; n <= 12; n++) { m.s.p5 = 1 - 2 * (n / 12); yield; }
    s.set(`isle:${id}`, true); s.go(this.net(s, i)); s.cue('smash', { p: [i.x, i.y, i.z] }); s.emote(m, 'smash', { p: [i.x, i.y, i.z] });
    yield* this.hold(0.9);
    for (let n = 30; n >= 0; n--) { m.s.p5 = -n / 30; yield; }
    yield* this.dive(m, s);
  }
  /** Кто полетел вниз вместе с островом, возвращается на арену: его последнего твёрдого места больше нет. */
  private *net(s: Stage, i: Isle): Flow {
    for (let n = sec(4); n > 0; n--) {
      for (const p of s.everyone) if (p.y < i.y - 9 && Math.abs(p.x - i.x) < i.rx + 2 && Math.abs(p.z - i.z) < i.rz + 2) { s.place(p, [Math.sign(i.x) * 5.4, ARENA.y, -99.6], Math.sign(i.x) * Math.PI / 2); s.hurt(p, 14); }
      yield;
    }
  }
  /** Хромает поперёк, огрызается монетами и ждёт, пока его подцепят. need — сколько гарпунов нужно. */
  private *hook(m: MobBody, s: Stage, need: 1 | 2): Flow {
    const ids = HARPOONS.map((h) => h.id);
    this.ask = 'harpoon';
    yield* this.rise(m, s, LIMP, DOCK.yaw, 2.4);
    for (const id of ids) s.reset(id);
    const aims = useAll(s, ids, (n) => { s.emote(m, 'hook', { p: [HARPOONS[n].x, 27.4, HARPOONS[n].z] }); s.cue('hook', { n }); }, need);
    let job: Flow | null = null, rest = sec(2);
    s.act(m, WH.HURT);
    try {
      for (let t = 0; !aims.next().done; t++) {
        this.put(m, LIMP[0] + Math.sin(t / 95) * 6, LIMP[1] + Math.sin(t / 50) * 1.2, LIMP[2], DOCK.yaw); m.s.p1 = Math.sin(t / 70) * 0.12;
        if (!job && --rest <= 0) job = this.coins(m, s, -1);
        if (job?.next().done) { job = null; rest = sec(4.2); s.act(m, WH.HURT); }
        yield;
      }
    } finally { aims.return(); }
  }

  private *second(m: MobBody, s: Stage): Flow {
    this.phase = 2; this.ask = 'safe';
    s.flag(m, MOB.SAFE, true);
    s.act(m, WH.HURT); s.emote(m, 'roar', { line: 'Вы мне… всю… аналитику… сбили!' });
    s.say('bill', 'Перехожу на резервные мощности! За ваш счёт!');
    yield* this.hold(0.8);
    yield* this.dive(m, s, Math.abs(Math.cos(m.s.yaw) + 1) < 0.1);
    yield* this.smash(m, s, 'a1');
    s.say('clip', 'Летит на честном слове! Гарпуны на двух северных островах: наведите оба, и мы притянем его к стоянке.');
    yield* this.hook(m, s, 2);
    yield* this.moor(m, s, DOCK.y, 3.2);
    // Причален: палуба открыта. Самого кита сейчас не ранить: дело в клапанах.
    s.set('deck', true); s.cue('dock');
    this.ask = 'valves'; this.opened = 0;
    s.say('clip', 'Попался! Садитесь ему на спину и крутите клапаны. Да, на спину. Да, киту. Я сам в шоке.');
    for (const v of VALVES) s.reset(v.id);
    const turns = useAll(s, VALVES.map((v) => v.id), (n, left) => {
      this.opened++;
      m.s.p3 = Math.round(m.s.p3) | (1 << n); m.hp = Math.max(m.s.maxHp * (2 / 3 - this.opened / 9), 1);
      s.emote(m, 'vent', { p: [VALVES[n].x, DECK.y + 1.4, DOCK.z], line: ['Это был мой воздух! Платный!', 'Сдуваюсь… в пределах сметы…', 'Газ! Пустили! На ветер!'][this.opened - 1] });
      s.announce(`Клапан открыт: ${this.opened} из 3`, left ? 'Держитесь на палубе' : undefined, 'streak');
    });
    let buck = sec(9), vents = false;
    while (!turns.next().done) {
      m.s.p6 += (1 - this.opened * 0.27 - m.s.p6) * 0.02;
      const aboard = s.inside(DECKED).length;
      if (aboard && !vents) { vents = true; s.set('vent0', true); s.set('vent1', true); }
      if (aboard && --buck <= 0) { buck = sec(8.5); s.act(m, WH.BUCK); s.emote(m, 'buck'); s.strike({ shape: 'ring', at: [(DECK.x0 + DECK.x1) / 2, DECK.y + 0.02, DOCK.z], r: 0.8, r2: 14.5, delay: 1.2, life: 1.5, dmg: 13, up: 5, push: 3, look: 'shock', by: m }); }
      if (m.s.act === WH.BUCK && m.actT > sec(1.6)) s.act(m, WH.MOORED);
      yield;
    }
    s.set('vent0', false); s.set('vent1', false);
    yield* this.burst(m, s);
  }
  /** Подтянуть к стоянке. */
  private *moor(m: MobBody, s: Stage, y: number, seconds: number): Flow {
    s.act(m, WH.STUN); s.emote(m, 'yank', { line: 'Верните! Это несанкционированная буксировка!' });
    yield* this.ease(m, [DOCK.x, y, DOCK.z], DOCK.yaw, seconds, () => { m.s.p1 *= 0.97; });
    m.s.p1 = 0;
    s.act(m, WH.MOORED);
  }
  /** Бак рвётся: у отряда пять секунд, чтобы убраться с палубы. */
  private *burst(m: MobBody, s: Stage): Flow {
    this.ask = 'jump';
    s.flag(m, MOB.SAFE, true);
    s.act(m, WH.ROAR); s.emote(m, 'leak', { line: 'Ой. Сейчас… ба…' });
    s.say('clip', 'Бак сейчас рванёт! Все с кита! Бегом! Ну, лётом!');
    s.guide({ go: [-12.6, 26, -115.4] });
    s.strike({ shape: 'box', at: [DECK.x0 - 0.5, DECK.y + 0.02, DOCK.z], yaw: -Math.PI / 2, r: DECK.x1 - DECK.x0 + 1, w: DECK.half * 2 + 0.6, delay: 5.4, dmg: 26, push: 4, up: 12, look: 'fire', by: m });
    for (let i = 0, n = sec(5.4); i < n; i++) { m.s.p6 += (0.12 - m.s.p6) * 0.01; m.s.p7 = i / n; yield; }
    s.emote(m, 'burst', { p: [0, DECK.y + 5, DOCK.z] });
    yield* this.hold(0.5);
    for (const [n, p] of s.inside(ABOARD).entries()) s.place(p, [-1.5 + n * 1.5, 27, -106.6], Math.PI);
    s.guide(null);
    yield* this.hold(0.2);
    s.set('deck', false); s.cue('undock');
    for (const v of VALVES) s.reset(v.id);
    m.s.p3 = 0; m.s.p6 = 0; m.s.p7 = 1;
    yield* this.dive(m, s);
  }

  private *third(m: MobBody, s: Stage): Flow {
    this.phase = 3; this.ask = 'safe';
    m.hp = Math.min(m.hp, m.s.maxHp / 3);
    yield* this.smash(m, s, 'a2');
    s.say('bill', 'Раз денег нет — спишу вас самих! Целиком!');
    s.flag(m, MOB.SAFE, false);
    for (let n = 0; ; n++) {
      this.ask = 'dodge';
      yield* this.swoop(m, s, n % 2 ? -1 : 1);
      if (s.hard > 1 || n > 0) yield* this.swoop(m, s, n % 2 ? 1 : -1);
      if (n % 2) { yield* this.rise(m, s, FACE, Math.PI, 2); yield* this.gulp(m, s, 4); yield* this.dive(m, s, true); }
      yield* this.hook(m, s, 1);
      yield* this.moor(m, s, 20, 2.2);
      yield* this.eye(m, s);
      yield* this.dive(m, s);
    }
  }
  /** Пикирует наискось через арену, за ним по полу бежит огонь. */
  private *swoop(m: MobBody, s: Stage, side: 1 | -1): Flow {
    const L = 90, yaw = Math.atan2(-side, -1), v = 18.5, y = 36, c = this.crowd(s), ox = clamp((c[0] - ARENA.x - (c[2] - ARENA.z) * side) * 0.5, -5, 5);
    const at = (d: number): V3 => [ARENA.x + ox + side * d * Math.SQRT1_2, y + (d < 0 ? 0.0021 : 0.0034) * d * d, ARENA.z - ox * side + d * Math.SQRT1_2];
    const [x0, , z0] = at(-L);
    this.put(m, x0, UNDER, z0, yaw);
    s.act(m, WH.SWOOP); s.emote(m, 'swoop', { line: 'СПИСЫВАЮ!' });
    let lit = false;
    for (let d = -L; d < L; d += v / 60) {
      const p = at(d), up = clamp((d + L) / 32, 0, 1), q = at(d + 1);
      this.put(m, p[0], UNDER + (p[1] - UNDER) * smooth(up), p[2], yaw, up < 1 ? 0.8 * (1 - up) : Math.atan2(q[1] - p[1], 1)); m.s.p1 = Math.sin(d * 0.05) * 0.1;
      // Огонь стелется ровно под брюхом: к подлёту разметка уже видна полторы секунды.
      if (!lit && d > -20 - v * 1.7) {
        lit = true;
        for (let n = 0; n < 5; n++) { const e = -20 + n * 8, g = at(e); s.strike({ shape: 'box', at: [g[0], 27.02, g[2]], yaw: Math.atan2(-side, -1), r: 8, w: 6.4, delay: (e + 4 - d) / v, dmg: 21, push: 7, up: 6, look: 'fire', by: m }); }
      }
      yield;
    }
    yield* this.dive(m, s);
  }
  /** Висит на гарпуне боком к арене: броневеко распахнуто. */
  private *eye(m: MobBody, s: Stage): Flow {
    s.act(m, WH.STUN); s.flag(m, MOB.OPEN, true); this.ask = 'eye';
    s.announce('Глаз открыт!', 'Бейте прямо в зрачок', 'streak'); s.emote(m, 'dazed', { line: 'Кто выключил свет?..' });
    yield* this.hold(EYE_TIME);
    s.flag(m, MOB.OPEN, false); this.ask = 'dodge';
    s.act(m, WH.ROAR); s.emote(m, 'free', { line: 'Гарпун оприходован! Продолжаем!' }); s.cue('undock');
    s.strike({ shape: 'ring', at: [0, 27.02, -101], r: 1, r2: 19, delay: 1.1, life: 1.7, dmg: 15, up: 5, push: 3, look: 'shock', by: m });
    yield* this.hold(1.4);
  }
}
