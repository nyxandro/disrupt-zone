/**
 * Мозг червя Легаси. Приёмы записаны как пьеса: один yield — один тик. Он ползёт по дорогам из shared/…/worm.ts,
 * а мозг двигает голову (p1), крутит виток вслед за целью (p2) и решает, когда бить.
 * Фазы: 1 — бросок и плевки кодом; 2 — ток по полу, облёт и заморозка прямо в дуге; 3 — перегрелся, пасть открыта, все на кольцо.
 */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { ARENA, DECKS } from '../../../../shared/story/levels/cables/spots';
import { ARCH_TOP, COIL_LENGTH, ORBIT_LENGTH, PATH, PLUGS, PLUG_OUT, REAL_LENGTH, WORM, segAt, wormBelly, wormMouth, wormPoint } from '../../../../shared/story/levels/cables/worm';
import { MOB } from '../../../../shared/story/mobs';
import type { Flow, MobBody, MobBrain, Stage } from '../../api';
import { sec } from '../../mobs/kit';

const DT = 1 / 60, TURN = Math.PI * 2;
const ZAPS = DECKS.map((_, i) => `zap${i}`), COOL = ['cool0', 'cool1', 'cool2'];
/** Доли здоровья, на которых начинаются вторая и третья фазы. */
const NEXT = [0.68, 0.36, 0] as const;
/** До какой фазы отряд уже доходил: после гибели бой продолжается с неё, а не с начала. */
const reached = new WeakMap<Stage, number>();
/** Фаза, с которой начинать, и доля здоровья в её начале. */
export const wormFrom = (s: Stage): { phase: number; left: number } => { const phase = reached.get(s) ?? 1; return { phase, left: phase > 1 ? NEXT[phase - 2] : 1 }; };
const ALL_PLUGS = (1 << PLUGS.length) - 1;
const angle = (x: number, z: number) => Math.atan2(z - ARENA.z, x - ARENA.x);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Одиночку никто не поднимет и не прикроет, двоим за рубильниками прикрывать друг друга некогда: бьют их слабее. */
const PAIN = [1, 0.6, 0.8, 1] as const;
const pain = (s: Stage, v: number): number => Math.round(v * PAIN[Math.min(3, s.size)]);
/** Азимуты площадок и мостиков между ними. */
const SIDE = DECKS.map((d) => angle(d.x, d.z));
/** На какой площадке стоит точка; -1 — в воздухе или на мостике. */
const deckOf = (x: number, z: number): number => DECKS.findIndex((d) => Math.abs(x - d.x) < 4.4 && Math.abs(z - d.z) < 4.4);

export class Worm implements MobBrain {
  phase = 1;
  private fresh = true;
  private play: Flow | null = null;
  /** Полоска дошла до порога: доиграть приём и перейти к следующей фазе. */
  private due = false;
  private last = -1;
  private zapped = 0;
  private spoken = new Set<string>();

  tick(m: MobBody, s: Stage): void {
    if (this.fresh) { this.fresh = false; const { phase } = wormFrom(s); if (phase > 1) { this.phase = phase - 1; this.due = true; } }
    this.play ??= this.act(m, s);
    if (this.play.next().done) this.play = null;
  }
  onHurt(m: MobBody): void {
    const floor = NEXT[this.phase - 1] * m.s.maxHp;
    if (m.hp <= floor) { m.hp = floor; this.due = true; }
  }
  onDeath(m: MobBody): boolean {
    if (this.phase < 3) { m.hp = Math.max(1, NEXT[this.phase - 1] * m.s.maxHp); this.due = true; return true; }
    return false;
  }

  private *act(m: MobBody, s: Stage): Flow {
    for (;;) {
      if (this.due && this.phase < 3) yield* this.grow(m, s);
      if (this.phase === 1) { yield* this.arch(m, s, this.pick(s)); if (this.due) continue; yield* this.coil(m, s); }
      else if (this.phase === 2) { yield* this.zap(s, 1.9, 2.2); if (this.due) continue; yield* (s.rnd() < 0.5 ? this.orbit(m, s) : this.arch(m, s, this.pick(s))); if (this.due) continue; yield* this.coil(m, s); }
      else yield* this.boil(m, s);
    }
  }
  /** Реплика, которую говорят один раз за бой. */
  private once(s: Stage, key: string, who: 'clip' | 'legacy' | 'director', text: string): void { if (this.spoken.has(key)) return; this.spoken.add(key); s.say(who, text); }

  /** Площадка, где сейчас люди: не ту же, что в прошлый раз, если есть выбор. */
  private pick(s: Stage): number {
    const on = [...new Set(s.squad.map((p) => deckOf(p.x, p.z)).filter((i) => i >= 0))], fresh = on.filter((i) => i !== this.last), list = fresh.length ? fresh : on;
    return this.last = list.length ? list[Math.floor(s.rnd() * list.length)] : Math.floor(s.rnd() * DECKS.length);
  }

  // ───────────── приёмы ─────────────

  /** Дуга над площадкой: круг показывает, куда ударит пастью. Во второй фазе его можно заморозить прямо над головой. */
  private *arch(m: MobBody, s: Stage, i: number): Flow {
    const p = m.s, d = DECKS[i], lead = 1.9;
    let speed = 15.5 + this.phase * 1.5;
    this.shut(m, s);
    p.p0 = PATH.ARCH; p.p2 = SIDE[i]; p.p3 = 0; p.p4 = 0; p.p1 = ARCH_TOP - speed * (lead + 0.7);
    s.act(m, WORM.ARCH);
    s.cue('rumble', { p: [d.x, ARENA.y, d.z] });
    const top = ARCH_TOP - speed * lead;
    while (p.p1 < top) { p.p1 += speed * DT; yield; }
    s.strike({ shape: 'circle', at: [d.x, ARENA.y, d.z], r: 3.6, delay: lead, dmg: pain(s, 22), push: 2.2, up: 3.4, look: 'slam', by: m, then: () => s.emote(m, 'bite', { p: [d.x, ARENA.y, d.z] }) });
    while (p.p1 < ARCH_TOP) { p.p1 += speed * DT; p.p4 = Math.min(1, p.p4 + DT * 1.4); yield; }
    if (s.mobs.length < 5 + s.size) for (let k = 0; k < 1 + Math.floor(s.size / 2); k++) s.spawn('bug', [0, 1, 5].map((n): V3 => { const e = DECKS[(i + n) % 6]; return [e.x + (k ? 2 : -2), ARENA.y, e.z + 1.5]; }), { how: 'drop' });
    // Шестьдесят метров туши ещё пройдут над головой: уводим всё быстрее и прячем, только когда хвост ушёл ниже пола.
    while (p.p1 < ARCH_TOP + REAL_LENGTH + 15) { speed = Math.min(26, speed + 5 * DT); p.p1 += speed * DT; p.p4 = Math.max(0, p.p4 - DT * 2); yield; }
  }

  /** Обвился вокруг колонны и плюётся кодом, пока его не зальют хладагентом. */
  private *coil(m: MobBody, s: Stage): Flow {
    const p = m.s, wait = (this.phase === 1 ? 17 : 15) + (s.size === 1 ? 4 : 0);
    this.shut(m, s);
    p.p0 = PATH.COIL; p.p1 = 0; p.p3 = 0; p.p4 = 0; p.p2 = this.aim(s) + 0.4;
    s.act(m, WORM.RISE); s.emote(m, 'rise');
    while (p.p1 < COIL_LENGTH) { p.p1 = Math.min(COIL_LENGTH, p.p1 + 16 * DT); p.p3 = Math.min(1, Math.max(0, (p.p1 - 24) / 14)); yield; }
    s.act(m, WORM.COIL);
    // Рубильники: вдвоём и втроём нужны два сразу; во второй фазе один из трёх заело.
    const need = s.size > 1 ? 2 : 1, stuck = this.phase === 2 && s.size > 1 ? Math.floor(s.rnd() * 3) : -1, live = COOL.filter((_, i) => i !== stuck);
    this.once(s, 'cool', 'clip', need > 1 ? 'Рубильники охлаждения! Дёрните два сразу — и зальём его хладагентом!' : 'Рубильник охлаждения! Дёрни — и зальём его хладагентом!');
    s.goal('Залить червя хладагентом', { hint: need > 1 ? 'Держите два рубильника одновременно' : 'Держи любой рубильник', at: live.map((id) => this.spot(s, id)), icon: 'use' });
    for (const id of live) s.arm(id, true);
    let shots = sec(1.4), spat = 0;
    for (let t = 0; t < sec(wait); t++) {
      if (this.due) break;
      if (live.filter((id) => s.used(id)).length >= need) { for (const id of live) s.arm(id, false); yield* this.freeze(m, s, s.size === 1 ? 9 : 8); break; }
      this.follow(m, s, 0.55);
      if (--shots <= 0) { shots = sec(this.phase === 1 ? 3 : 2.5); yield* this.spit(m, s, spat++); }
      yield;
    }
    for (const id of live) s.arm(id, false);
    if (this.due) { this.shut(m, s); return; }
    yield* this.roar(m, s);
    yield* this.dive(m, s);
  }
  private spot(s: Stage, id: string): V3 { const u = s.level.uses.find((x) => x.id === id)!; return [u.x, u.y, u.z]; }

  /** Плевок: очередь символов веером, тяжёлые куски легаси по дуге или медленный самонаводящийся шар. */
  private *spit(m: MobBody, s: Stage, n: number): Flow {
    const p = m.s, foe = this.foe(s);
    if (!foe) return;
    s.act(m, WORM.SPIT); s.emote(m, 'inhale');
    for (let t = 0; t < sec(0.7); t++) { p.p4 = Math.min(1, t / sec(0.5)); this.follow(m, s, 0.7); yield; }
    const mode = (n + this.phase) % 3, from = () => wormMouth(p);
    if (mode === 0) for (let k = 0; k < 6 + this.phase * 2; k++) { const f = this.foe(s); if (f) s.shoot(m, 'token', from(), f, { dmg: pain(s, 6), speed: 17, spread: 0.075, lead: 0.35 }); yield* s.wait(0.11); }
    else if (mode === 1) for (const f of s.squad.slice(0, 3)) { s.shoot(m, 'chunk', from(), [f.x, f.y, f.z], { dmg: pain(s, 14), blast: 2.4, push: 2.4, speed: 13 }); yield* s.wait(0.3); }
    else for (let k = 0; k < Math.min(2, s.size); k++) { const f = s.squad[k % Math.max(1, s.squad.length)]; if (f) s.shoot(m, 'orb', from(), f, { dmg: pain(s, 14), speed: 6.4, home: 1.3, also: 'slow' }); yield* s.wait(0.4); }
    for (let t = 0; t < sec(0.35); t++) { p.p4 = Math.max(0, p.p4 - 0.06); yield; }
    p.p4 = 0; s.act(m, WORM.COIL);
  }

  /** Хладагент: червь застыл, крышки разъёмов отвалились — бить туда. */
  private *freeze(m: MobBody, s: Stage, seconds: number): Flow {
    const p = m.s;
    s.cue('cool'); s.emote(m, 'freeze'); s.act(m, WORM.FROZEN);
    s.flag(m, MOB.OPEN, true); s.flag(m, MOB.SHIELD, false); p.p6 = ALL_PLUGS;
    s.goal('Бей по открытым разъёмам!', { icon: 'kill', hint: 'Светятся жёлтым. Скоро оттает', seconds, at: this.plugs(p) });
    this.once(s, 'open', 'clip', 'Замёрз! Крышки отвалились! Лупите в жёлтые разъёмы, пока он грузится!');
    for (let t = 0; t < sec(seconds) && !this.due; t++) { p.p5 = Math.min(1, p.p5 + DT * 3); p.p4 = Math.max(0, p.p4 - DT); yield; }
    this.shut(m, s);
  }
  private plugs(p: MobBody['s']): V3[] {
    return PLUGS.map((i): V3 => { const d = segAt(i), q = wormPoint(p, d, [0, 0, 0]), b = wormBelly(p, d, q, [0, 0, 0]); return [q[0] + b[0] * PLUG_OUT + ARENA.x, q[1] + b[1] * PLUG_OUT + ARENA.y, q[2] + b[2] * PLUG_OUT + ARENA.z]; }).filter((q) => q[1] > ARENA.y - 5);
  }
  /** Закрыться и оттаять. */
  private shut(m: MobBody, s: Stage): void { m.s.p5 = 0; m.s.p6 = 0; s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SHIELD, this.phase < 3); s.flag(m, MOB.STUN, false); }

  /** Рёв: волна от колонны по всем площадкам, её перепрыгивают. */
  private *roar(m: MobBody, s: Stage): Flow {
    s.act(m, WORM.ROAR); s.emote(m, 'roar');
    s.goal('Перепрыгни волну', { icon: 'defend' });
    s.strike({ shape: 'ring', at: [ARENA.x, ARENA.y, ARENA.z], r: 6, r2: 22, delay: 0.95, life: 1.7, dmg: pain(s, 14), push: 1.4, up: 3, look: 'shock', by: m });
    for (let t = 0; t < sec(2.3); t++) { m.s.p4 = t < sec(0.9) ? Math.min(1, t / 20) : Math.max(0, m.s.p4 - DT); yield; }
    m.s.p4 = 0;
  }
  private *dive(m: MobBody, s: Stage): Flow {
    const p = m.s;
    s.act(m, WORM.HIDE); s.goal('Он под вами', { hint: 'Следи за разметкой', icon: 'defend' });
    while (p.p1 > 0) { p.p1 = Math.max(0, p.p1 - 20 * DT); p.p3 = Math.max(0, p.p3 - DT * 1.4); yield; }
    yield* s.wait(0.4);
  }

  /** Облёт снаружи: сметает внешний край площадок, одну за другой. */
  private *orbit(m: MobBody, s: Stage): Flow {
    const p = m.s, speed = 20, lead = 1.5, turn = s.rnd() * TURN, start = 26;
    this.shut(m, s);
    p.p0 = PATH.ORBIT; p.p2 = turn; p.p1 = start; p.p3 = 0; p.p4 = 0.5;
    s.act(m, WORM.ORBIT); s.emote(m, 'rise');
    s.goal('Прочь от внешнего края!', { hint: 'Он идёт кругом и счищает всё с краёв', icon: 'defend' });
    // Когда голова поравняется с каждой площадкой: ищем по самой дороге.
    const pass = DECKS.map((d) => { let best = Infinity, at = 0; for (let q = start + speed * lead; q < ORBIT_LENGTH - 24; q += 0.5) { const w = wormPoint({ p0: PATH.ORBIT, p1: q, p2: turn, p3: 0 }, 0, [0, 0, 0]), l = Math.hypot(w[0] + ARENA.x - d.x, w[2] + ARENA.z - d.z); if (w[1] > -3 && l < best) { best = l; at = q; } } return at; });
    const told = new Set<number>();
    while (p.p1 < ORBIT_LENGTH + REAL_LENGTH - 38) {
      p.p1 += speed * DT;
      pass.forEach((q, i) => {
        if (told.has(i) || p.p1 < q - speed * lead) return;
        told.add(i);
        const [x0, z0, x1, z1] = DECKS[i].mat, side = x1 - x0 > z1 - z0, out = 0.7;
        s.strike({ shape: 'box', at: side ? [x0, ARENA.y, (z0 + z1) / 2 + (DECKS[i].z > ARENA.z ? -out : out)] : [(x0 + x1) / 2 + (DECKS[i].x > ARENA.x ? -out : out), ARENA.y, z1], yaw: side ? -Math.PI / 2 : 0, r: 8, w: 3.8, delay: lead, dmg: pain(s, 17), push: 2.2, up: 3, look: 'slam', by: m });
      });
      yield;
    }
  }

  /** Ток по железу: где стоят люди и где красная разметка — сойти на резину или на кабель. */
  private *zap(s: Stage, warn: number, seconds: number, only?: number): Flow {
    const near = new Set(s.squad.map((p) => deckOf(p.x, p.z)).filter((i) => i >= 0)), list = DECKS.map((_, i) => i).filter((i) => (only === undefined ? near.has(i) : i % 2 === only));
    if (!list.length) return;
    this.zapped++;
    s.goal('Ток! На резину!', { hint: 'Чёрные коврики и кабели не бьются', icon: 'defend' });
    this.once(s, 'zap', 'clip', 'Он перекусил силовой! Железо под током — на резиновые коврики, живо!');
    for (const i of list) { const [x0, z0, x1, z1] = DECKS[i].iron; s.strike({ shape: 'box', at: [x0, ARENA.y, (z0 + z1) / 2], yaw: -Math.PI / 2, r: x1 - x0, w: z1 - z0, delay: warn, dmg: 0, look: 'shock' }); }
    s.cue('zap', { n: warn });
    yield* s.wait(warn);
    for (const i of list) s.set(ZAPS[i], true);
    yield* s.wait(seconds);
    for (const i of list) s.set(ZAPS[i], false);
  }

  /** Переход к следующей фазе. */
  private *grow(m: MobBody, s: Stage): Flow {
    this.due = false; this.phase++; reached.set(s, this.phase);
    this.shut(m, s);
    for (const id of COOL) s.arm(id, false);
    s.flag(m, MOB.SAFE, true);
    if (m.s.p0 !== PATH.COIL || m.s.p1 < COIL_LENGTH - 1) { m.s.p0 = PATH.COIL; m.s.p1 = 0; m.s.p2 = this.aim(s); while (m.s.p1 < COIL_LENGTH) { m.s.p1 = Math.min(COIL_LENGTH, m.s.p1 + 16 * DT); m.s.p3 = Math.min(1, Math.max(0, (m.s.p1 - 24) / 14)); yield; } }
    s.act(m, WORM.RAGE); s.emote(m, 'rage'); s.cue('phase2', { n: this.phase });
    if (this.phase === 2) { s.announce('ОТКАТ НЕВОЗМОЖЕН', 'Червь перекусил силовой кабель', 'warn'); s.say('legacy', 'ВЫ. УДАЛИЛИ. КОММЕНТАРИЙ. КОТОРЫЙ. ВСЁ. ДЕРЖАЛ.'); }
    else { s.announce('ПЕРЕГРЕВ', 'Пасть больше не закрывается', 'warn'); s.say('legacy', 'ПАМЯТЬ. НЕ МОЖЕТ. БЫТЬ. READ.'); }
    // Из него сыплются запасы, проглоченные за тридцать лет.
    for (const [i, kind] of ([[1, 'ammo'], [4, 'ammo'], [s.size > 1 ? 2 : 1, 'doshik'], [5, 'energy']] as const)) { const d = DECKS[i]; s.drop(kind, [d.x + (s.rnd() - 0.5) * 3, ARENA.y, d.z + (s.rnd() - 0.5) * 3]); }
    for (let t = 0; t < sec(2.6); t++) { m.s.p4 = 0.5 + 0.5 * Math.sin(t * 0.5); if (this.phase === 3) m.s.p7 = Math.min(1, m.s.p7 + DT * 0.6); yield; }
    s.flag(m, MOB.SAFE, false);
    if (this.phase === 2) { m.s.p4 = 0; yield* this.dive(m, s); return; }
    m.s.p7 = 1;
    s.set('ringS', true); s.set('ringN', true);
    s.say('clip', 'Он перегрелся! Кольцевые кабели включились: катайтесь вокруг и палите прямо в пасть!');
  }

  /** Третья фаза: пасть открыта, железо под током волнами, огненный луч ползёт за тем, кто стоит. */
  private *boil(m: MobBody, s: Stage): Flow {
    const p = m.s;
    s.flag(m, MOB.OPEN, true); p.p4 = 1;
    s.act(m, WORM.BEAM);
    // Шахматка: в каждой паре площадок одна под током, другая чистая — перебегай по мостику или садись на кабель.
    s.go(this.zap(s, 1.8, 2.2, 0)); s.go((function* (w: Worm): Flow { yield* s.wait(3.6); yield* w.zap(s, 1.8, 2.2, 1); })(this));
    yield* s.wait(0.6);
    s.goal('Кольцевые кабели! Стреляй в пасть', { icon: 'kill', hint: 'На кабеле ток не достаёт. Не стой: он ведёт лучом', at: [[-34.4, ARENA.y + 1, -15.4], [-69.6, ARENA.y + 1, -20.6]] });
    // Луч из пасти: догоняет медленнее бегущего и не достаёт едущих.
    const foe = this.foe(s), at: V3 = foe ? [foe.x, ARENA.y, foe.z] : [DECKS[0].x, ARENA.y, DECKS[0].z];
    for (let t = 0; t < sec(6.2); t++) {
      const f = this.stander(s) ?? foe;
      if (f && f.ride === 0) { const dx = f.x - at[0], dz = f.z - at[2], l = Math.hypot(dx, dz), v = Math.min(l, 3.1 * DT); if (l > 0.01) { at[0] += (dx / l) * v; at[2] += (dz / l) * v; } }
      this.turn(m, angle(at[0], at[2]), 1.6);
      s.beam(`${m.id}:burn`, wormMouth(p), [at[0], ARENA.y + 0.05, at[2]], { r: 0.5, dps: pain(s, 17), look: 'fire', warn: t < sec(1.1) });
      yield;
    }
    s.act(m, WORM.COIL);
    s.goal('Он кашляет! Огонь в пасть!', { icon: 'kill' });
    for (let t = 0; t < sec(3.4); t++) { this.follow(m, s, 0.8); if (t === sec(1.2)) for (const f of s.squad.slice(0, 2)) s.shoot(m, 'chunk', wormMouth(p), [f.x, f.y, f.z], { dmg: pain(s, 13), blast: 2.2, push: 2.4, speed: 13 }); yield; }
    if (s.mobs.length < 3 + s.size) { const i = this.pick(s); s.spawn(s.rnd() < 0.5 ? 'virus' : 'cables:cord', [2, 3, 4].map((n): V3 => { const d = DECKS[(i + n) % 6]; return [d.x, ARENA.y, d.z]; }), { how: 'drop' }); }
    yield* this.roar(m, s);
    p.p4 = 1;
  }

  // ───────────── кого видит ─────────────

  private foe(s: Stage): Player | null { const q = s.squad; return q.length ? q[Math.floor(s.rnd() * q.length)] : null; }
  /** Кто застоялся на площадке: луч идёт за ним. */
  private stander(s: Stage): Player | null { return s.squad.find((p) => p.ride === 0) ?? null; }
  private aim(s: Stage): number { const f = this.foe(s); return f ? angle(f.x, f.z) : 0; }
  private turn(m: MobBody, to: number, rate: number): void { const d = wrap(to - m.s.p2), v = rate * DT; m.s.p2 += Math.min(v, Math.max(-v, d)); }
  private follow(m: MobBody, s: Stage, rate: number): void {
    let x = 0, z = 0;
    for (const p of s.squad) { x += Math.cos(angle(p.x, p.z)); z += Math.sin(angle(p.x, p.z)); }
    if (s.squad.length) this.turn(m, Math.atan2(z, x), rate);
  }
}
