/**
 * Мозг Быка-Пузыря. Круг боя: охотится (разгоны, волны, рога) → идёт жрать монеты → надувается и летает, неуязвимый для пуль →
 * три гарпуна «Реальность» протыкают → мечется шариком, падает сдутый, наружу выскакивает сердце-калькулятор → встаёт злее прежнего.
 * Заманить его разгоном в колонну — тоже способ добраться до сердца. Каждый раз пузырь больше.
 */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { MOB } from '../../../../shared/story/mobs';
import { BULL, BULL_SIZE as K } from '../../../../shared/story/levels/vc/mobs';
import { HARPOONS, HEAPS, PILLAR, PILLARS, PIT } from '../../../../shared/story/levels/vc/layout';
import type { Flow, MobBody, MobBrain, MobRef, Stage } from '../../api';
import { SIGNAL } from '../../mobs/signals';

const FLOOR = PIT.y + 0.02, { cx: CX, cz: CZ } = PIT;
/** Где можно топтаться туше: дальше стены и столы. */
const ROOM = { x0: 47, x1: 80.4, z0: -1, z1: 36.8 } as const;
export const LAIR: V3 = [70, PIT.y, 13];
type Mode = 'hunt' | 'feed' | 'bubble' | 'pop' | 'down' | 'turn';
type Move = 'charge' | 'stomp' | 'horn' | 'spit' | 'candles' | 'slam' | 'rain';
/** Доли здоровья: ниже первой — вторая фаза, ниже второй — третья. Проскочить их, ни разу не лопнув пузырь, нельзя. */
const STEP = [0, 0.68, 0.36] as const;
/** Сколько приёмов до обеда, секунд с сердцем наружу, секунд держит канат. */
const HUNT = [0, 3, 4, 4] as const, HEART = [0, 9.5, 9, 8.5] as const, ROPE = [0, 46, 32, 28] as const;
const HOOKS = HARPOONS.map((h) => h.id);
/** Сколько тиков целиться. */
const LOAD = sec(2.4);
/** Столько тиков без рук заряд ещё держится: сбило волной — успеешь вернуться, а не начинать сначала. */
const GRACE = sec(2.5);
const GOALS = {
  hunt: ['Замани быка в колонну', 'Встань за колонну, когда он роет копытом: врежется — вылезет сердце'],
  feed: ['Не дай ему нажраться', 'Бей по голове, пока жуёт: подавится — надуется позже'],
  bubble: ['Проткни пузырь: три гарпуна', 'Держи E у гарпуна, пока не выстрелит. Канаты рвутся: бейте с разных сторон'],
  down: ['Бей по сердцу!', 'Калькулятор торчит из спины. Он считает, но неправильно'],
} as const;

export class Bull implements MobBrain {
  phase: 1 | 2 | 3 = 1;
  awake = false;
  private mode: Mode = 'hunt'; private move: Move | '' = ''; private last: Move | '' = '';
  private step = 0; private cd = 0; private moves = 0; private until = 0; private rounds = 0;
  private yaw = 0; private run = 0; private gone = 0; private combo = 0; private wall: number | null = null;
  private readonly hit = new Set<Player>();
  private heap = 0; private bit = 0; private mark: V3 = [0, 0, 0];
  private hype = 0; private flat = 0; private high = 0; private lean = 0; private nod = 0; private rate = 2;
  /** До какого тика держит каждый канат и сколько тиков уже целятся из каждого гарпуна. */
  private readonly ropes = new Map<string, number>(); private readonly loads = new Map<string, number>(); private readonly touched = new Map<string, number>();
  private readonly fallen = new Set<number>();
  private crew: MobRef[] = []; private mocked = 0;
  /** Ниже этого здоровья за один раз с открытым сердцем не опустить: дальше он вскакивает. */
  private cap = 0;

  private static readonly alive = new WeakMap<MobBody, Bull>();
  static of(m: MobBody): Bull { const b = Bull.alive.get(m); if (!b) throw new Error('VC_BULL_ASLEEP: у Быка ещё не включился мозг'); return b; }
  static knows(m: MobBody): boolean { return Bull.alive.has(m); }

  begin(m: MobBody, s: Stage): void { this.awake = true; s.flag(m, MOB.SAFE, false); this.enter(m, s, 'hunt'); this.cd = sec(1.4); }

  tick(m: MobBody, s: Stage): void {
    Bull.alive.set(m, this);
    this.pose(m);
    if (!this.awake || this.mode === 'turn') return;
    if (this.guard(m, s)) return;
    this.hold(s);
    this[this.mode](m, s);
  }

  // ───────────── тело ─────────────

  private pose(m: MobBody): void {
    const p = m.s, to = (v: number, w: number, r: number) => { const d = (w - v) * Math.min(1, r / 60); return Math.abs(d) < 5e-4 ? w : v + d; };
    p.p0 = to(p.p0, this.hype, this.rate); p.p4 = to(p.p4, this.flat, 4.5); p.p3 = to(p.p3, this.lean, 6); p.p2 = to(p.p2, this.nod, 7);
    const y = PIT.y + this.high;
    if (this.mode !== 'pop') p.y = to(p.y, y, this.move === 'slam' ? 15 : 3.2);
  }
  /** Туша не проходит сквозь целые колонны и стены: выталкивает наружу. */
  private clamp(m: MobBody, s: Stage): void {
    const p = m.s, r = (2 + m.s.p0 * 2.6) * K;
    PILLARS.forEach(([x, z], i) => {
      if (this.fallen.has(i) || s.world.switched.get(`e_pillar${i}`)) return;
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, min = r + PILLAR + 0.4;
      if (d < min) { p.x += (dx / d) * Math.min(0.2, min - d); p.z += (dz / d) * Math.min(0.2, min - d); }
    });
    p.x = Math.min(ROOM.x1, Math.max(ROOM.x0, p.x)); p.z = Math.min(ROOM.z1, Math.max(ROOM.z0, p.z));
  }
  private look(m: MobBody, s: Stage, foe: Player | null, body: number): void {
    if (!foe) return;
    s.face(m, foe.x, foe.z, body);
    const want = Math.atan2(-(foe.x - m.s.x), -(foe.z - m.s.z)) - m.s.yaw, off = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(want), Math.cos(want))));
    m.s.p1 += (off - m.s.p1) * 0.08;
  }
  /** Урон приёма: одиночке, которого некому поднять, достаётся меньше; на верхней сложности мобы и так бьют больнее, а туша огромная. */
  private pain(s: Stage, dmg: number): number { return dmg * (s.size === 1 ? ([0.68, 0.64, 0.5] as const)[s.hard] : s.hard > 1 ? 0.82 : 1); }
  private quote(m: MobBody, s: Stage, chance: number, what: string): void { const l = m.def.lines!.attack!; if (s.rnd() < chance) s.emote(m, what, { line: l[Math.floor(s.rnd() * l.length)] }); }

  // ───────────── режимы ─────────────

  private enter(m: MobBody, s: Stage, mode: Mode): void {
    this.mode = mode; this.move = ''; this.step = 0; this.moves = 0; this.combo = 0; this.lean = 0; this.nod = 0;
    if (mode in GOALS) { const [text, hint] = GOALS[mode as keyof typeof GOALS]; s.goal(text, { hint, icon: mode === 'bubble' ? 'use' : 'kill', ...(mode === 'bubble' ? { at: HARPOONS.map((h): V3 => [h.x, PIT.y + 1.4, h.z]), need: 3, have: 0 } : {}) }); }
    if (mode === 'hunt') { this.hype = this.phase === 3 ? 0.22 : 0; this.flat = 0; this.high = 0; s.act(m, BULL.IDLE); this.cd = sec(0.9); }
    if (mode === 'feed') { this.heap = this.farHeap(m); this.bit = m.hp; s.act(m, BULL.IDLE); if (this.rounds === 0) s.say('clip', 'Он идёт жрать монеты! Наестся — надуется. Бейте по голове, пусть подавится!'); }
    if (mode === 'bubble') {
      this.rounds++; m.s.p6 = this.rounds; this.ropes.clear(); m.s.p5 = 0; s.flag(m, MOB.SHIELD, true);
      this.loads.clear(); this.touched.clear(); for (const id of HOOKS) s.arm(id, true);
      s.say('clip', this.rounds === 1 ? 'Пузырь пули не берут: он верит в рост! Гарпуны «Реальность» по краям. Нужны все три разом.' : ['Опять надулся! Гарпуны!', 'Ещё больше! Реальностью его, реальностью!'][this.rounds % 2]);
      if (this.phase > 1 || (s.hard > 1 && s.size > 1)) this.call(m, s);
    }
  }
  /** Дальняя от отряда куча: чтобы было кому добежать и помешать. */
  private farHeap(m: MobBody): number {
    let best = 0, bd = Infinity;
    HEAPS.forEach(([x, z], i) => { const d = Math.hypot(x - m.s.x, z - m.s.z) + (i === this.heap && this.rounds ? 30 : 0); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  private call(m: MobBody, s: Stage): void {
    this.crew = this.crew.filter((x) => x.alive);
    const n = Math.min(3, s.size) + (this.phase > 2 ? 1 : 0) - this.crew.length, doors: V3[] = [[47, PIT.y, -4], [47, PIT.y, 39], [82, PIT.y, -4], [82, PIT.y, 39]];
    for (let i = 0; i < n; i++) this.crew.push(s.spawn(i % 3 === 1 && this.phase > 2 ? 'vc:bandit' : i % 2 ? 'intern' : 'vc:shark', doors[(i + this.rounds) % 4], { how: 'poof' }));
    s.emote(m, 'say', { line: 'Инвесторы! Докупаем!' });
  }

  private hunt(m: MobBody, s: Stage): void {
    if (this.move) { this[this.move](m, s); this.clamp(m, s); return; }
    const foe = s.nearest(m.s.x, m.s.y, m.s.z);
    this.look(m, s, foe, 1.6);
    if (foe && Math.hypot(foe.x - m.s.x, foe.z - m.s.z) > 16) { const d = Math.hypot(foe.x - m.s.x, foe.z - m.s.z); s.glide(m, [m.s.x + ((foe.x - m.s.x) / d) * 3, m.s.y, m.s.z + ((foe.z - m.s.z) / d) * 3], 3); this.clamp(m, s); }
    if (this.cd-- > 0 || !s.squad.length) return;
    if (this.moves >= HUNT[this.phase] || m.hp <= this.floor(m) + 1) { this.enter(m, s, 'feed'); return; }
    // Отсидеться на балконе не выйдет: туда сыплется прибыль.
    if (this.last !== 'rain' && s.squad.some((p) => p.y > PIT.y + 6)) { if (s.rnd() < 0.5) s.emote(m, 'say', { line: 'Балкон — для акционеров!' }); this.start(m, s, 'rain'); return; }
    const near = foe && Math.hypot(foe.x - m.s.x, foe.z - m.s.z) < 12, can: Move[] = ['charge', 'charge', 'stomp', 'spit'];
    if (near) can.push('horn', 'horn'); if (this.phase > 1) can.push('candles'); if (this.phase > 2) can.push('charge', 'candles');
    const pool = can.filter((x) => x !== this.last || x === 'charge');
    this.start(m, s, pool[Math.floor(s.rnd() * pool.length)]);
  }
  private start(m: MobBody, s: Stage, move: Move): void {
    this.move = this.last = move; this.step = 0; this.moves++;
    s.act(m, { charge: BULL.AIM, stomp: BULL.STOMP, horn: BULL.HORN, spit: BULL.SPIT, candles: BULL.ROAR, slam: BULL.SLAM, rain: BULL.SPIT }[move]);
  }
  private rest(m: MobBody, s: Stage, seconds: number): void { this.move = ''; this.lean = 0; this.nod = 0; this.cd = sec(seconds * ([1.4, 1, 0.8] as const)[s.hard] * ([0, 1.1, 1, 0.85] as const)[this.phase]); s.act(m, this.mode === 'bubble' ? BULL.FLOAT : BULL.IDLE); }

  /** Разгон: полоса на полу, секунда на раздумья — и поезд. Колонна на пути останавливает его лучше всего. */
  private charge(m: MobBody, s: Stage): void {
    if (m.s.act === BULL.AIM) {
      const t = m.actT;
      if (t === 1) {
        const foe = s.squad[Math.floor(s.rnd() * s.squad.length)] ?? m.foe;
        if (!foe) { this.rest(m, s, 0.5); return; }
        this.yaw = Math.atan2(-(foe.x + foe.vx * 0.35 - m.s.x), -(foe.z + foe.vz * 0.35 - m.s.z)); this.aim(m, s);
        s.strike({ shape: 'box', at: [m.s.x, FLOOR, m.s.z], yaw: this.yaw, r: this.run + 5, w: 6.4, delay: this.combo ? 0.95 : 1.25, dmg: 0, look: 'charge', by: m });
        this.quote(m, s, 0.3, 'say'); s.emote(m, 'paw');
      }
      s.face(m, m.s.x - Math.sin(this.yaw) * 9, m.s.z - Math.cos(this.yaw) * 9, 5); m.s.p1 *= 0.9; this.nod = -0.7; this.lean = 0.12;
      if (t < sec(this.combo ? 0.95 : 1.25)) return;
      this.gone = 0; this.hit.clear(); s.act(m, BULL.CHARGE); s.emote(m, 'charge');
      return;
    }
    if (m.s.act === BULL.CHARGE) {
      const ux = -Math.sin(this.yaw), uz = -Math.cos(this.yaw), v = Math.min(this.phase === 3 ? 21 : 18, 6 + m.actT * 0.75);
      s.glide(m, [m.s.x + ux * 5, m.s.y, m.s.z + uz * 5], v); this.gone += v / 60; this.nod = -0.5; this.lean = 0.16;
      this.trample(m, s, ux, uz);
      if (this.gone < this.run) return;
      if (this.wall !== null) { this.crash(m, s, this.wall); return; }
      s.emote(m, 'skid'); this.lean = -0.12;
      if (this.phase > 1 && this.combo < (this.phase === 3 ? 2 : 1)) { this.combo++; s.act(m, BULL.AIM); return; }
      this.combo = 0; this.rest(m, s, 1.7);
    }
  }
  /** Сколько бежать и не стоит ли на пути колонна. */
  private aim(m: MobBody, s: Stage): void {
    const ux = -Math.sin(this.yaw), uz = -Math.cos(this.yaw), wall = (p: number, d: number, lo: number, hi: number) => (Math.abs(d) < 1e-6 ? Infinity : ((d > 0 ? hi : lo) - p) / d);
    this.run = Math.max(2, Math.min(34, wall(m.s.x, ux, ROOM.x0, ROOM.x1), wall(m.s.z, uz, ROOM.z0, ROOM.z1))); this.wall = null;
    PILLARS.forEach(([x, z], i) => {
      if (s.world.switched.get(`e_pillar${i}`)) return;
      const dx = x - m.s.x, dz = z - m.s.z, along = dx * ux + dz * uz, off = Math.abs(dx * uz - dz * ux), stop = along - PILLAR - 3.2 * K;
      if (along > 4 && off < PILLAR + 2.2 && stop < this.run) { this.run = Math.max(0.5, stop); this.wall = i; }
    });
  }
  private trample(m: MobBody, s: Stage, ux: number, uz: number): void {
    for (const p of s.squad) {
      const dx = p.x - m.s.x, dz = p.z - m.s.z, along = dx * ux + dz * uz, off = dx * uz - dz * ux;
      if (this.hit.has(p) || along < -3 || along > 7 || Math.abs(off) > 3.2 || p.y > m.s.y + 7) continue;
      this.hit.add(p); s.hurt(p, this.pain(s, 24), { from: [m.s.x, m.s.y, m.s.z], push: 12, up: 7.5, by: m });
    }
    for (const o of s.mobs) {
      if (o === m || o.def.boss || !o.grounded || Math.hypot(o.s.x - m.s.x - ux * 3, o.s.z - m.s.z - uz * 3) > 4) continue;
      const w = (o.s.x - m.s.x) * uz - (o.s.z - m.s.z) * ux > 0 ? 1 : -1; o.hp = Math.max(1, o.hp - 60); s.flag(o, MOB.STUN, true); o.vx = ux * 9 + uz * w * 6; o.vz = uz * 9 - ux * w * 6; o.vy = 8; o.grounded = false;
    }
  }
  /** Поддержка не выдержала: колонна в пыль, у быка из спины выскочило сердце. */
  private crash(m: MobBody, s: Stage, i: number): void {
    const [x, z] = PILLARS[i];
    this.fallen.add(i); s.set(`e_pillar${i}`, true); s.cue('pillar', { n: i, p: [x, PIT.y, z] }); s.emote(m, 'crash', { p: [x, PIT.y + 3, z] });
    s.strike({ shape: 'ring', at: [x, FLOOR, z], r: 2, r2: 13, delay: 0, life: 1.1, dmg: this.pain(s, 8), push: 3, up: 4, look: 'shock', by: m });
    s.announce('ПРОБИТ УРОВЕНЬ ПОДДЕРЖКИ', 'Сердце наружу — бей!', 'streak');
    this.move = ''; this.mode = 'down'; this.combo = 0; this.lean = 0; this.nod = -0.9; this.until = s.tick + sec(5);
    this.cap = m.hp - m.s.maxHp * 0.14; s.flag(m, MOB.OPEN, true); s.act(m, BULL.CRASH);
  }
  private stomp(m: MobBody, s: Stage): void {
    const every = 74, n = this.phase === 1 ? 1 : 2, t = m.actT - this.step * every;
    this.lean = t < 40 ? -0.42 : 0.1;
    if (t === 1) s.strike({ shape: 'ring', at: [m.s.x, FLOOR, m.s.z], r: 2.6, r2: 30, delay: 0.8, life: 2.6, dmg: this.pain(s, 14), push: 5, up: 5, look: 'coins', by: m, then: () => s.emote(m, 'stomp') });
    if (t < every) return;
    if (++this.step >= n) this.rest(m, s, 1.3);
  }
  private horn(m: MobBody, s: Stage): void {
    const foe = m.foe, t = m.actT;
    if (t < 12) this.look(m, s, foe, 3);
    if (t === 12) s.strike({ shape: 'cone', at: [m.s.x, FLOOR, m.s.z], yaw: m.s.yaw, r: 11.5, w: 1.6, delay: 0.85, dmg: this.pain(s, 21), push: 10, up: 7, look: 'slam', by: m, then: () => s.emote(m, 'horn') });
    this.nod = t < 58 ? -0.9 : 0.8;
    if (t > 86) this.rest(m, s, 1.2);
  }
  /** Очередь монет веером: между ними можно встать. */
  private spit(m: MobBody, s: Stage): void {
    const foe = m.foe, first = 34, every = 24, n = 3 + (this.phase > 1 ? 1 : 0), k = Math.floor((m.actT - first) / every);
    this.look(m, s, foe, 1.8); this.nod = m.actT < first ? 0.6 : -0.1;
    if (m.actT >= first && (m.actT - first) % every === 0 && k < n && foe) {
      const from: V3 = [m.s.x - Math.sin(m.s.yaw + m.s.p1) * 5.6 * K, m.s.y + 6.2 * K, m.s.z - Math.cos(m.s.yaw + m.s.p1) * 5.6 * K], base = Math.atan2(foe.x - from[0], foe.z - from[2]), d = Math.max(6, Math.hypot(foe.x - from[0], foe.z - from[2]));
      for (let i = -3; i <= 3; i++) { const a = base + (i + (k % 2 ? 0.5 : 0)) * 0.13; s.shoot(m, 'coin', from, [from[0] + Math.sin(a) * d, foe.y + 1, from[2] + Math.cos(a) * d], { dmg: this.pain(s, 7), speed: 21, push: 2 }); }
      s.emote(m, 'spit');
    }
    if (k > n) this.rest(m, s, 1.2);
  }
  /** Свечи графика: полосы вырастают из пола через одну, потом меняются. */
  private candles(m: MobBody, s: Stage): void {
    const t = m.actT, wide = 6;
    this.nod = 0.8;
    if (t === 1) s.emote(m, 'roar', { line: 'Волатильность!' });
    for (const [n, at] of [[0, 22], [1, 112]] as const) if (t === at) for (let i = n; i < 7; i += 2) s.strike({ shape: 'box', at: [44 + (i + 0.5) * wide, FLOOR, 42.6], yaw: 0, r: 49, w: wide - 0.9, delay: 1.35, dmg: this.pain(s, 17), push: 0, up: 8, look: i % 4 < 2 ? 'code' : 'fire', by: m });
    if (t > 205) this.rest(m, s, 1);
  }

  // ───────────── обед и пузырь ─────────────

  private feed(m: MobBody, s: Stage): void {
    const [x, z] = HEAPS[this.heap], dx = x - m.s.x, dz = z - m.s.z, d = Math.hypot(dx, dz);
    if (m.s.act === BULL.SWELL) {
      this.nod = 0.7;
      if (m.actT > sec(1.9)) { this.enter(m, s, 'bubble'); this.high = 3; s.act(m, BULL.FLOAT); this.cd = sec(1.8); }
      return;
    }
    if (m.s.act !== BULL.EAT) {
      s.face(m, x, z, 3); m.s.p1 *= 0.92;
      if (d > 5 * K) { s.glide(m, [m.s.x + (dx / d) * 3, m.s.y, m.s.z + (dz / d) * 3], 7.5); this.clamp(m, s); if (m.actT < sec(6)) return; }
      s.act(m, BULL.EAT); this.bit = m.hp; s.cue('eat', { n: this.heap });
      return;
    }
    s.face(m, x, z, 4); this.nod = -1.5; this.hype = 0.1 + Math.min(0.25, m.actT / 600);
    if (m.actT % 34 === 0) s.emote(m, 'munch', { p: [x, PIT.y + 0.6, z] });
    // Подавился: надуется позже, а пока кашляет монетами с открытым сердцем.
    if (this.bit - m.hp > m.s.maxHp * 0.05 && m.hp > this.floor(m) + 1 && this.step === 0) {
      this.step = 1; s.announce('ПОДАВИЛСЯ', 'Прибыль встала поперёк горла', 'streak'); s.emote(m, 'choke', { line: 'Кхе! Это были… расходы!' });
      this.mode = 'down'; this.until = s.tick + sec(3.4); this.nod = -0.4; this.hype = 0; this.cap = m.hp - m.s.maxHp * 0.1; s.flag(m, MOB.OPEN, true); s.act(m, BULL.CRASH); return;
    }
    if (m.actT < sec(3.2)) return;
    this.hype = 1 + (this.rounds > 0 ? Math.min(0.3, this.rounds * 0.12) : 0); this.rate = 2.4; s.act(m, BULL.SWELL); s.emote(m, 'swell', { line: ['РАСТУ!', 'Ещё больше!', 'К ЛУНЕ-Е-Е!'][this.rounds % 3] });
    s.flag(m, MOB.SHIELD, true); s.cue('eaten', { n: this.heap });
  }

  /** Летает над ямой: рушится, плюётся, сыплет. Канаты тянут вниз и тормозят. */
  private bubble(m: MobBody, s: Stage): void {
    const held = this.ropes.size;
    if (held >= 3) { this.burst(m, s); return; }
    if (this.move) { this[this.move](m, s); this.clamp(m, s); return; }
    this.high = 3.4 - held * 0.9 + Math.sin(s.tick / 38) * 0.6;
    const t = s.tick / 60, foe = s.nearest(m.s.x, m.s.y, m.s.z);
    s.glide(m, [CX + Math.sin(t * 0.42) * 8.5, m.s.y, CZ + Math.cos(t * 0.55) * 8.5], 4.4 - held); this.clamp(m, s); this.look(m, s, foe, 1.1);
    if (this.cd-- > 0 || !s.squad.length) return;
    const pool = (['slam', 'slam', 'rain', 'spit'] as const).filter((x) => x !== this.last);
    this.start(m, s, pool[Math.floor(s.rnd() * pool.length)]);
  }
  /** Поднимается над жертвой и рушится всем капиталом. */
  private slam(m: MobBody, s: Stage): void {
    const t = m.actT, up = sec(1.8);
    if (t === 1) {
      const foe = s.squad[Math.floor(s.rnd() * s.squad.length)] ?? null;
      this.mark = foe ? [Math.min(ROOM.x1, Math.max(ROOM.x0, foe.x + foe.vx * 0.3)), FLOOR, Math.min(ROOM.z1, Math.max(ROOM.z0, foe.z + foe.vz * 0.3))] : [CX, FLOOR, CZ];
      s.strike({ shape: 'circle', at: this.mark, r: 7, delay: 1.8, dmg: this.pain(s, 24), push: 9, up: 7, look: 'slam', by: m, then: () => { s.emote(m, 'slam', { p: this.mark }); s.strike({ shape: 'ring', at: this.mark, r: 6.4, r2: 20, delay: 0, life: 1.6, dmg: this.pain(s, 11), push: 4, up: 5, look: 'shock', by: m }); } });
      s.emote(m, 'rise');
    }
    if (t < up - 14) { this.high = 9; s.glide(m, [this.mark[0], m.s.y, this.mark[2]], 13); return; }
    if (t < up + 16) { this.high = -0.4; m.s.x += (this.mark[0] - m.s.x) * 0.2; m.s.z += (this.mark[2] - m.s.z) * 0.2; return; }
    this.high = 4;
    if (t > up + 60) this.rest(m, s, 1.9);
  }
  private rain(m: MobBody, s: Stage): void {
    const t = m.actT, every = 30, n = this.mode === 'bubble' ? 4 : 3;
    this.nod = 0.6; if (this.mode === 'bubble') this.high = 5;
    if (t === 1) s.emote(m, 'rain');
    if (t % every === 10 && this.step < n) { this.step++; for (const p of s.squad) for (const k of [0.1, 0.8]) s.strike({ shape: 'circle', at: [p.x + p.vx * k + (s.rnd() - 0.5) * 2, p.y + 0.02, p.z + p.vz * k + (s.rnd() - 0.5) * 2], r: 1.9, delay: 1.1, dmg: this.pain(s, 12), push: 3, up: 3.5, look: 'coins', by: m }); }
    if (t > every * n + 30) this.rest(m, s, 1.6);
  }
  /** Гарпуны: дожали — канат держит сколько-то секунд, потом рвётся. */
  private hold(s: Stage): void {
    if (this.mode !== 'bubble') return;
    const life = (s.size === 1 ? 50 : ROPE[this.phase]) * ([1.3, 1, 0.95] as const)[s.hard];
    for (const id of HOOKS) {
      const till = this.ropes.get(id);
      if (till === undefined) {
        const held = s.used(id); if (held) this.touched.set(id, s.tick);
        const k = Math.max(0, (this.loads.get(id) ?? 0) + (held ? 1 : s.tick - (this.touched.get(id) ?? 0) < GRACE ? 0 : -0.4)), n = HOOKS.indexOf(id);
        if (k > 0 && Math.floor(k / 12) !== Math.floor((this.loads.get(id) ?? 0) / 12)) s.cue('crank', { n: 10 + n, s: Math.min(1, k / LOAD).toFixed(2) });
        this.loads.set(id, k);
        if (k >= LOAD) { this.ropes.set(id, s.tick + sec(life)); this.loads.set(id, 0); s.arm(id, false); s.cue('rope', { n, s: '1' }); }
        continue;
      }
      if (s.tick > till && this.ropes.size < 3) { this.ropes.delete(id); s.arm(id, true); s.cue('rope', { n: HOOKS.indexOf(id), s: '0' }); s.say('clip', 'Канат лопнул! Он опять поверил в себя. Заряжайте заново!'); }
    }
    s.progress(this.ropes.size);
    const bits = HOOKS.reduce((b, id, i) => b | (this.ropes.has(id) ? 1 << i : 0), 0), m = s.mobs.find((x) => x.def.key === 'vc:bull');
    if (m && m.s.p5 !== bits) { m.s.p5 = bits; if (bits) s.emote(m, 'hooked'); }
  }
  /** Проткнули: свистит, мечется и падает. */
  private burst(m: MobBody, s: Stage): void {
    this.mode = 'pop'; this.move = ''; s.act(m, BULL.POP); s.emote(m, 'pop', { line: 'Это ко… ррек… ци-и-и-ия-а-а!' });
    for (const id of HOOKS) s.arm(id, false);
    m.s.p5 = 0; s.flag(m, MOB.SHIELD, false); s.flag(m, MOB.SAFE, true); this.hype = 0; this.rate = 1.1; this.flat = 0.4; this.yaw = s.rnd() * 6;
    s.goal('ПУЗЫРЬ ЛОПНУЛ', { hint: 'Ловите момент: сейчас упадёт', icon: 'kill' }); s.cue('popped', { p: [m.s.x, m.s.y + 6, m.s.z] });
  }
  private pop(m: MobBody, s: Stage): void {
    const t = m.actT / 60, T = 2.9;
    // Полёт сдувающегося шарика: петли сужаются к середине ямы.
    if (t < T) { const k = t / T, a = this.yaw + t * 6.4, r = 11 * (1 - k * 0.75), x = CX + Math.sin(a) * r, z = CZ + Math.cos(a * 1.23) * r, y = PIT.y + 4.5 + Math.sin(t * 9) * 3 * (1 - k) - k * 3.6; s.glide(m, [x, y, z], 24); m.s.yaw = Math.atan2(Math.sin(m.s.yaw + 0.21), Math.cos(m.s.yaw + 0.21)); return; }
    if (!s.glide(m, [m.s.x, PIT.y, m.s.z], 16)) return;
    s.flag(m, MOB.SAFE, false); s.flag(m, MOB.OPEN, true); this.flat = 1; this.hype = 0; this.high = 0; this.rate = 4;
    s.act(m, BULL.DOWN); s.emote(m, 'fall', { p: [m.s.x, PIT.y, m.s.z] });
    s.strike({ shape: 'ring', at: [m.s.x, FLOOR, m.s.z], r: 4, r2: 16, delay: 0, life: 1.2, dmg: this.pain(s, 6), push: 3, up: 4, look: 'coins', by: m });
    this.mode = 'down'; this.cap = m.hp - m.s.maxHp * 0.3; this.until = s.tick + sec(HEART[this.phase] * (s.size === 1 ? 1.2 : 1));
    const [text, hint] = GOALS.down; s.goal(text, { hint, icon: 'kill' });
    // Из лопнувшего сыплется всё, что он сожрал: перевести дух и перезарядиться.
    for (const [i, kind] of (['doshik', 'ammo', 'shawarma'] as const).entries()) if (i < 2 || s.size === 1) s.drop(kind, [m.s.x + Math.sin(i * 2.1) * 9, PIT.y + 1, m.s.z + Math.cos(i * 2.1) * 9]);
  }
  private down(m: MobBody, s: Stage): void {
    if (m.hp < this.cap) m.hp = this.cap;
    if (s.tick < this.until && m.hp > Math.max(this.cap, this.floor(m)) + 0.5) return;
    s.flag(m, MOB.OPEN, false); this.flat = 0; this.nod = 0;
    if (m.s.act !== BULL.RISE) { s.act(m, BULL.RISE); s.emote(m, 'rise', { line: ['Это была коррекция!', 'Рынок отскочил!', 'Покупаем на дне!'][this.rounds % 3] }); this.until = s.tick + sec(1.5); return; }
    s.strike({ shape: 'ring', at: [m.s.x, FLOOR, m.s.z], r: 2.6, r2: 20, delay: 0.2, life: 2, dmg: this.pain(s, 10), push: 6, up: 5, look: 'shock', by: m });
    this.enter(m, s, 'hunt');
  }

  // ───────────── фазы ─────────────

  /** Ниже этого здоровье не опустится, пока пузырь этой фазы не лопнули. */
  private floor(m: MobBody): number { return this.phase < 3 && this.rounds < this.phase ? m.s.maxHp * STEP[this.phase as 1 | 2] : this.phase === 3 && this.rounds < 3 ? m.s.maxHp * 0.12 : 0; }
  private guard(m: MobBody, s: Stage): boolean {
    const low = this.floor(m);
    if (m.hp < low) m.hp = low;
    if (this.mode === 'bubble' || this.mode === 'pop' || this.phase === 3 || (this.mode === 'down' && s.tick < this.until)) return false;
    if (m.hp / m.s.maxHp >= STEP[this.phase] || this.rounds < this.phase || this.move === 'charge') return false;
    this.phase = (this.phase + 1) as 2 | 3; this.mode = 'turn'; this.move = ''; this.combo = 0;
    s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SAFE, true); s.act(m, BULL.ROAR);
    s.go(this.shift(m, s));
    return true;
  }
  /** Пролёт камеры, во время которого он живёт: мозги на это время замирают, поэтому позу ведём отсюда. */
  *film(m: MobBody, s: Stage, o: Parameters<Stage['cinema']>[0], beat: (tick: number) => void): Flow {
    const c = s.cinema(o);
    for (let n = 0; !c.next().done; n++) { beat(n); this.pose(m); yield; }
  }
  private *shift(m: MobBody, s: Stage): Flow {
    const last = this.phase === 3, { x, z } = m.s, a = Math.atan2(CX - x, CZ - z);
    this.flat = 0; this.high = 0; this.hype = last ? 0.22 : 0; this.nod = 0.9;
    s.say('bull', last ? 'ЭТО. ДРУГОЕ. Это суперцикл! Я НЕ МОГУ УПАСТЬ!' : 'Медведи?! В моём загоне?! Поднять уровни поддержки!');
    yield* this.film(m, s, { from: [x + Math.sin(a + 0.5) * 23, PIT.y + 4, z + Math.cos(a + 0.5) * 23], to: [x + Math.sin(a) * 18, PIT.y + 2, z + Math.cos(a) * 18], look: [x, PIT.y + 9.4, z], seconds: 4.2, title: last ? 'СУПЕРЦИКЛ' : 'РЫНОК РАСТЁТ', sub: last ? 'Осторожно: сейчас лопнет' : 'Капитализация выше крыши' }, (n) => {
      if (n === 40) { s.act(m, BULL.ROAR); s.emote(m, 'roar'); }
      if (n === 90) for (let i = 0; i < PILLARS.length; i++) { this.fallen.delete(i); s.set(`e_pillar${i}`, false); s.cue('support', { n: i }); }
    });
    // Колонны поднялись из пола: кто стоял на их месте, тот рядом.
    for (const p of s.squad) for (const [px, pz] of PILLARS) if (Math.abs(p.x - px) < PILLAR + 0.4 && Math.abs(p.z - pz) < PILLAR + 0.4) s.place(p, [px, PIT.y, pz + PILLAR + 1]);
    for (const [i, kind] of (['shawarma', 'ammo', 'doshik'] as const).entries()) s.drop(kind, [CX - 3 + i * 3, PIT.y + 1, CZ]);
    s.flag(m, MOB.SAFE, false); s.flag(m, MOB.RAGE, last); this.enter(m, s, 'hunt'); this.cd = sec(0.7); this.call(m, s);
  }
  onHurt(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; part?: string }): void {
    if (hit.part !== SIGNAL.TAUNT || !this.awake || s.tick < this.mocked) return;
    // Осмеяли — забывает всё и несётся на насмешника: лучший способ подвести его к колонне.
    this.mocked = s.tick + sec(9); s.emote(m, 'offended', { line: 'Ты сказал «ПУЗЫРЬ»?!' });
    if (this.mode !== 'hunt' || !hit.by || (this.move && this.move !== 'spit')) return;
    this.start(m, s, 'charge'); this.combo = 0;
  }
  onDeath(m: MobBody, s: Stage): boolean {
    if (this.over) return false;
    if (this.mode === 'turn') return true;
    m.hp = 1; this.mode = 'turn'; this.move = ''; s.flag(m, MOB.SAFE, true); s.flag(m, MOB.OPEN, false); s.flag(m, MOB.RAGE, false); s.act(m, BULL.BURST);
    this.flat = 0; this.nod = 0.8; this.high = 2.2; this.rate = 0.75; this.hype = 1.7; this.dying = true;
    return true;
  }
  /** Последнее надувание началось: сценарий ставит точку сам. */
  dying = false;
  /** Сценарий разрешил лопнуть насовсем. */
  over = false;
}
