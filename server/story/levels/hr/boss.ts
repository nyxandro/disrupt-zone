/**
 * Мозг Генеральной Эйчарицы. Круг боя: улыбка (щит) → звонят телефоны → дозвонились — болтает и открыта → злится.
 * Фаза 1 — сидит за столом, 2 — встаёт, 3 — переворачивает стол, выходит в зал, улыбка треснула, пол рушится.
 */
import { sec } from '../../../../shared/config';
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import { BOSS, BOSS_Z } from '../../../../shared/story/levels/hr/mobs';
import { DESK, OFFICE, SEAT_X, SLABS } from '../../../../shared/story/levels/hr/plan';
import type { Flow, MobBody, MobBrain, MobRef, Stage } from '../../api';
import { SIGNAL } from '../../mobs/signals';

const FLOOR = OFFICE.y + 0.02, MID = OFFICE.cz;
export const SEAT: V3 = [SEAT_X, OFFICE.y, MID];
/** Лицом на запад, к двери. */
export const FACING = Math.PI / 2;
/** Высота столешницы над полом в метрах позы. */
const TABLE = (DESK.y - OFFICE.y) / BOSS_Z;
/** Насколько опущен таз сидя и стоя у стола; где стоит в третьей фазе и во второй: встав, подступает к столу. */
const SIT = -1.75, STAND = -0.25, FRONT_X = 45, STAND_X = 52;
const PHONES = ['e_phone0', 'e_phone1', 'e_phone2'] as const;
/** Сколько улыбается между звонками, сколько болтает и сколько держать трубки вместе. */
const SMILE = [0, 9, 8, 7.5] as const, CHAT = [0, 9.5, 9, 7.5] as const, LINK = 1;
/** Доли здоровья, на которых начинаются вторая и третья фазы. */
const STEP2 = 0.68, STEP3 = 0.36;
const REST: V3 = [2.3, 4.5, -3.3], REST_UP: V3 = [2.7, 4.6, -2.6];
type Move = 'stamp' | 'lanes' | 'folders' | 'heel' | 'summon' | 'storm' | 'slam';
const CALLS = [
  'Алло? Кто?! Какие ещё отзывы на Хабре?!', 'Нет, мама, я не ем нормально! Я увольняю!', 'Служба поддержки кого? Меня?!', 'Как это «моя позиция закрыта»?!',
  'Алло, трудовая инспекция? Вы ошиблись этажом!', 'Прошла ли я испытательный срок?! Я тут с 2011-го!', 'Какой ещё кредит на улыбку?', 'Кто нарисовал мне усы на портрете?!',
];
const HUNG = ['Кто дал им мой номер?!', 'Запишите: всем строгий выговор!', 'Так. На чём мы остановились. На вас!', 'Улыбаемся! УЛЫБАЕМСЯ!'];

export class BossBrain implements MobBrain {
  phase: 1 | 2 | 3 = 1;
  /** Началась ли драка: до этого слушает сценарий. */
  awake = false;
  private mode: 'smile' | 'ring' | 'chat' | 'turn' = 'smile';
  private until = 0; private cd = 0; private linked = 0; private calls = 0; private taunted = 0; private last: Move | '' = '';
  private lines: readonly string[] = [];
  /** Когда в последний раз держали каждую трубку. */
  private readonly heard = new Map<string, number>();
  private move: Move | '' = ''; private step = 0; private mark: V3 = [0, 0, 0];
  private hand: V3 = [...REST]; private speed = 4;
  private lean = 0.1; private hips = SIT; private sway = 0; private left: readonly [number, number] = [-2.4, -3.2];
  private crew: MobRef[] = []; private crewAt = 0; private slabs = 0; private slabAt = 0;

  private static readonly alive = new WeakMap<MobBody, BossBrain>();
  /** Мозг этого тела: сценарий ведёт через него знакомство. */
  static of(m: MobBody): BossBrain { const b = BossBrain.alive.get(m); if (!b) throw new Error('HR_BOSS_ASLEEP: у Эйчарицы ещё не включился мозг'); return b; }
  static knows(m: MobBody): boolean { return BossBrain.alive.has(m); }
  /** Поза до первого кадра: сидит. */
  private pose(m: MobBody): void { m.s.p0 = this.hips; m.s.p1 = this.lean; m.s.p2 = 0; m.s.p3 = this.hand[0]; m.s.p4 = this.hand[1]; m.s.p5 = this.hand[2]; m.s.p6 = this.left[0]; m.s.p7 = this.left[1]; }

  begin(m: MobBody, s: Stage): void {
    this.awake = true; s.flag(m, MOB.SAFE, false); s.flag(m, MOB.SHIELD, true);
    this.until = s.tick + sec(6); this.cd = sec(1.2); s.act(m, BOSS.IDLE);
  }

  tick(m: MobBody, s: Stage): void {
    if (!BossBrain.alive.has(m)) { BossBrain.alive.set(m, this); this.pose(m); }
    this.follow(m);
    if (!this.awake) return;
    if (this.mode === 'turn') return;
    const k = m.hp / m.s.maxHp;
    if (this.phase === 1 && k < STEP2) { this.shift(m, s, 2); return; }
    if (this.phase === 2 && k < STEP3) { this.shift(m, s, 3); return; }
    this.phones(m, s);
    this.crumble(s);
    if (this.mode === 'chat') { this.chat(m, s); return; }
    this.stand(m, s);
    if (this.move) { this[this.move](m, s); return; }
    if (this.cd-- > 0 || !s.squad.length) return;
    this.choose(m, s);
  }

  onHurt(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; part?: string }): void {
    // Осмеяли — улыбка на миг слетает. Не чаще раза в двадцать секунд.
    if (hit.part !== SIGNAL.TAUNT || !this.awake || this.mode !== 'smile' || this.phase === 3 || s.tick < this.taunted) return;
    this.taunted = s.tick + sec(20);
    this.drop(m, s); s.act(m, BOSS.OFFENDED); this.cd = sec(3.4);
    s.flag(m, MOB.SHIELD, false); s.emote(m, 'offended', { line: 'Это неконструктивная обратная связь!' });
    s.go(this.sulk(m, s));
  }
  private *sulk(m: MobBody, s: Stage) { yield* s.wait(3.2); if (m.alive && this.mode === 'smile' && this.phase < 3) { s.flag(m, MOB.SHIELD, true); s.act(m, BOSS.IDLE); } }

  // ───────────── тело ─────────────

  private follow(m: MobBody): void {
    const p = m.s, ease = (v: number, to: number, rate: number) => { const d = (to - v) * Math.min(1, rate / 60); return Math.abs(d) < 1e-4 ? to : v + d; };
    p.p0 = ease(p.p0, this.hips, 3.2); p.p1 = ease(p.p1, this.lean, 4.5); p.p2 = ease(p.p2, this.sway, 2.6);
    p.p3 = ease(p.p3, this.hand[0], this.speed); p.p4 = ease(p.p4, this.hand[1], this.speed); p.p5 = ease(p.p5, this.hand[2], this.speed);
    p.p6 = ease(p.p6, this.left[0], 5); p.p7 = ease(p.p7, this.left[1], 5);
  }
  private reach(to: V3, speed: number): void { this.hand = to; this.speed = speed; }
  /** Спокойная стойка: следит за ближайшим, печать наготове. */
  private stand(m: MobBody, s: Stage): void {
    const foe = s.nearest(m.s.x, m.s.y, m.s.z), t = s.tick / 60;
    if (foe) {
      const want = Math.atan2(-(foe.x - m.s.x), -(foe.z - m.s.z)), off = Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(want - FACING), Math.cos(want - FACING)))), aim = FACING + off * (this.phase === 1 ? 0.5 : 1);
      s.face(m, m.s.x - Math.sin(aim) * 5, m.s.z - Math.cos(aim) * 5, 0.9);
    }
    if (this.move) return;
    this.hips = this.phase === 1 ? SIT : STAND; this.lean = (this.phase === 1 ? 0.1 : 0.2) + Math.sin(t * 0.9) * 0.04; this.sway = Math.sin(t * 0.6) * (this.phase === 1 ? 0.35 : 0.8);
    this.reach(this.phase === 1 ? REST : REST_UP, 4); this.left = this.phase === 1 ? [-2.4, -3.2] : [-2.6, -2.4];
  }

  // ───────────── приёмы ─────────────

  private choose(m: MobBody, s: Stage): void {
    const can: Move[] = this.phase === 1 ? ['stamp', 'stamp', 'folders', 'heel', 'lanes'] : this.phase === 2 ? ['stamp', 'lanes', 'folders', 'heel', 'heel'] : ['stamp', 'slam', 'slam', 'heel', 'storm', 'folders'];
    this.crew = this.crew.filter((x) => x.alive);
    if (this.crew.length === 0 && s.tick > this.crewAt && this.mode === 'smile') can.push('summon', 'summon', 'summon');
    const near = s.squad.some((p) => Math.hypot(p.x - m.s.x, p.z - m.s.z) < 21), pool = can.filter((x) => x !== this.last && (x !== 'slam' || near));
    this.move = this.last = pool[Math.floor(s.rnd() * pool.length)]; this.step = 0;
    s.act(m, { stamp: BOSS.STAMP, lanes: BOSS.SWEEP, folders: BOSS.FOLDERS, heel: BOSS.HEEL, summon: BOSS.SUMMON, storm: BOSS.STORM, slam: BOSS.STAMP }[this.move]);
    s.emote(m, this.move);
  }
  private rest(m: MobBody, s: Stage, seconds: number): void {
    const calm = this.mode === 'ring' ? 1.35 : 1;
    this.move = ''; this.cd = sec(seconds * calm * ([1.35, 1, 0.9] as const)[s.hard] * ([0, 1.3, 1.2, 1.35] as const)[this.phase]); s.act(m, this.mode === 'ring' ? BOSS.RING : BOSS.IDLE);
  }
  private drop(m: MobBody, s: Stage): void { this.move = ''; s.emote(m, 'stop'); }
  private quote(m: MobBody, s: Stage, chance: number, what: string): void { const l = m.def.lines!.attack!; if (s.rnd() < chance) s.emote(m, what, { line: l[Math.floor(s.rnd() * l.length)] }); }
  private spot(p: Player, lead: number): V3 { return [Math.min(OFFICE.x1 - 2, Math.max(OFFICE.x0 + 1.5, p.x + p.vx * lead)), FLOOR, Math.min(OFFICE.z1 - 1.5, Math.max(OFFICE.z0 + 1.5, p.z + p.vz * lead))]; }
  /** Печать с потолка: круг на полу и громадный штамп сверху. */
  private echo(m: MobBody, s: Stage, at: V3, r: number, delay: number, dmg: number): void {
    s.emote(m, 'echo', { p: at });
    s.strike({ shape: 'circle', at, r, delay, dmg, push: 5, up: 5, look: 'stamp', by: m });
  }

  /** Шлёп по столу — и такая же печать падает на каждого. */
  private stamp(m: MobBody, s: Stage): void {
    const every = this.phase === 1 ? 62 : 50, n = 2 + (this.phase > 1 ? 1 : 0) + (s.hard > 1 ? 1 : 0), t = m.actT - this.step * every, y = this.phase === 1 ? TABLE + 0.95 : this.phase === 2 ? 4.9 : 2.2;
    this.lean = this.phase === 1 ? 0.28 : 0.42; this.sway = 0.5;
    if (t < 22) this.reach([2.9, y + 4.6, -2.4], 9); else this.reach([1.6, y, this.phase === 3 ? -4.6 : -4], 26);
    if (t === 1) { this.quote(m, s, 0.35, 'say'); for (const [i, p] of s.squad.entries()) this.echo(m, s, this.spot(p, this.step % 2 ? 0.55 : 0.1 * i), 2.7, 1.05, 14); }
    if (t === 28) s.emote(m, 'thump');
    if (t < every) return;
    if (++this.step >= n) this.rest(m, s, 1.7);
  }
  /** Сметает со стола две полосы бумаг из трёх: уходить вбок. */
  private lanes(m: MobBody, s: Stage): void {
    const t = m.actT, x0 = this.phase === 3 ? m.s.x - 3 : DESK.x0 - 0.8, wide = 7.4;
    this.lean = 0.5;
    if (t === 1) {
      this.step = Math.floor(s.rnd() * 3); const free = s.rnd() < 0.5 ? this.step : 1;
      for (let i = 0; i < 3; i++) if (i !== free) { const at: V3 = [x0, FLOOR, MID + (i - 1) * wide]; s.emote(m, 'lane', { p: at }); s.strike({ shape: 'box', at, yaw: FACING, r: x0 - OFFICE.x0 - 1.2, w: wide - 0.6, delay: 1.4, dmg: 14, push: 9, up: 4, look: 'stamp', by: m }); }
    }
    this.left = t < 60 ? [-6, -2.6] : [5.4, -4.6]; this.sway = t < 60 ? -1.2 : 1.2; this.reach([3.6, 6, -2], 5);
    if (t > 110) this.rest(m, s, 1.9);
  }
  /** Веер папок: стоять между ними. */
  private folders(m: MobBody, s: Stage): void {
    const first = 38, every = 34, n = 2 + (this.phase > 1 ? 1 : 0), t = m.actT, k = Math.floor((t - first) / every);
    this.lean = 0.3; const wind = (t - first) - k * every;
    if (t < first || wind > 14) this.reach([4, 8.2, 0.4], 8); else this.reach([1.4, 7, -4.4], 22);
    if (t >= first && wind === 0 && k < n) {
      const foe = s.squad[k % Math.max(1, s.squad.length)], from = mobPoint(m.s, 1.8 * BOSS_Z, 7 * BOSS_Z, -4.2 * BOSS_Z);
      if (foe) {
        const base = Math.atan2(foe.x - from[0], foe.z - from[2]), d = Math.max(8, Math.hypot(foe.x - from[0], foe.z - from[2])), half = this.phase === 1 ? 3 : 4;
        for (let i = -half; i <= half; i++) { const a = base + (i + (k % 2 ? 0.5 : 0)) * 0.15; s.shoot(m, 'paper', from, [from[0] + Math.sin(a) * d, foe.y + 1.1, from[2] + Math.cos(a) * d], { dmg: 6, speed: 16, push: 2, also: 'slow' }); }
      }
    }
    if (k >= n) this.rest(m, s, 1.6);
  }
  /** Каблук: волна по полу. Перепрыгнуть или встать за колонну. */
  private heel(m: MobBody, s: Stage): void {
    const n = this.phase === 1 ? 1 : 2, every = 78, t = m.actT - this.step * every;
    this.lean = 0.16; this.hips = (this.phase === 1 ? SIT : STAND) + (t > 20 && t < 48 ? 0.5 : -0.1); this.reach([3.4, 6.4, -1.2], 6);
    if (t === 1) s.strike({ shape: 'ring', at: [this.phase === 3 ? m.s.x - 2 : DESK.x0 - 1, FLOOR, MID], r: 1.5, r2: 40, delay: 0.85, life: 3.4, dmg: 11, push: 4, up: 5, look: 'shock', by: m, then: () => s.emote(m, 'stomp') });
    if (t < every) return;
    if (++this.step >= n) this.rest(m, s, 2);
  }
  private summon(m: MobBody, s: Stage): void {
    this.lean = 0.05; this.left = [-3.4, -5]; this.reach([4.2, 9, -1], 6);
    if (m.actT === 1) s.emote(m, 'say', { line: 'На собеседование! Следующие!' });
    if (m.actT === 48) {
      const doors: V3[] = [[15, OFFICE.y, -8], [15, OFFICE.y, 30], [43.6, OFFICE.y, -9.4], [43.6, OFFICE.y, 31.4]], n = s.size, kinds = this.phase === 1 ? ['intern', 'intern', 'hr', 'intern'] : this.phase === 2 ? ['hr', 'hr:stamper', 'intern', 'hr:stamper', 'intern'] : ['hr:stamper', 'intern', 'hr:stamper', 'intern'];
      kinds.slice(0, 1 + n + (s.hard > 1 ? 1 : 0)).forEach((k, i) => this.crew.push(s.spawn(k, doors[(i + this.calls) % 4], { how: 'poof' })));
      this.crewAt = s.tick + sec(26);
    }
    if (m.actT > 80) this.rest(m, s, 1.2);
  }
  /** Дорожка печатей бежит за каждым. */
  private storm(m: MobBody, s: Stage): void {
    const t = m.actT, every = 15, n = 7;
    this.lean = 0.25; this.reach(t % 30 < 15 ? [3, 7.4, -2] : [2, 3.4, -4.6], 16);
    if (t === 1) s.emote(m, 'say', { line: 'Отказ! Отказ! ОТКАЗ!' });
    if (t % every === 0 && this.step < n) { const p = s.squad[this.step % Math.max(1, s.squad.length)]; this.step++; if (p) this.echo(m, s, this.spot(p, (this.step % 3) * 0.35), 2.3, 1, 11); }
    if (t > every * n + 40) this.rest(m, s, 2);
  }
  /** Бьёт печатью по полу сама: третья фаза, вблизи. */
  private slam(m: MobBody, s: Stage): void {
    const t = m.actT, foe = s.nearest(m.s.x, m.s.y, m.s.z);
    if (t === 1 && foe) {
      const d = Math.min(16, Math.max(7, Math.hypot(foe.x - m.s.x, foe.z - m.s.z))), a = Math.atan2(foe.x - m.s.x, foe.z - m.s.z);
      this.mark = [m.s.x + Math.sin(a) * d, FLOOR, m.s.z + Math.cos(a) * d];
      s.strike({ shape: 'circle', at: this.mark, r: 4.8, delay: 1.1, dmg: 16, push: 7, up: 6, look: 'stamp', by: m, then: () => { s.emote(m, 'thump', { p: this.mark }); s.strike({ shape: 'ring', at: this.mark, r: 4.6, r2: 17, delay: 0, life: 1.4, dmg: 8, push: 4, up: 4.5, look: 'shock', by: m }); } });
    }
    const dx = this.mark[0] - m.s.x, dz = this.mark[2] - m.s.z, c = Math.cos(m.s.yaw), q = Math.sin(m.s.yaw), lx = (dx * c - dz * q) / BOSS_Z, lz = (dx * q + dz * c) / BOSS_Z;
    if (t < 40) { this.lean = 0; this.hips = STAND + 0.3; this.reach([lx * 0.4 + 1.6, 10.4, -1.4], 9); } else { this.lean = 0.85; this.hips = -1.7; this.reach([lx, 1.7, Math.max(-8.4, lz)], 30); }
    if (t > 96) this.rest(m, s, 1.7);
  }

  // ───────────── телефоны ─────────────

  private phones(m: MobBody, s: Stage): void {
    if (this.mode === 'smile' && s.tick >= this.until && !this.move) {
      // Двоим и троим — две трубки разом, одиночке хватит одной.
      const from = this.calls % 3; this.lines = s.size > 1 ? [PHONES[from], PHONES[(from + 1) % 3]] : [PHONES[from]];
      for (const id of this.lines) s.arm(id, true);
      this.mode = 'ring'; this.linked = 0; this.heard.clear(); this.until = s.tick + sec(26);
      s.act(m, BOSS.RING); s.cue('ring', { n: 1 }); this.cd = Math.max(this.cd, sec(1.6));
      s.goal(this.lines.length > 1 ? 'Возьмите две трубки одновременно' : 'Позвони Генеральной', { hint: 'Держи E у звонящего телефона', at: this.lines.map((id) => s.level.uses.find((u) => u.id === id)!).map((u): V3 => [u.x, u.y + 1, u.z]), icon: 'use' });
      if (this.calls === 0) s.say('clip', this.lines.length > 1 ? 'Телефоны! Звоните ей с двух сразу: одну линию она сбрасывает.' : 'Телефон! Подержи трубку — она не может не ответить.');
      return;
    }
    if (this.mode !== 'ring') return;
    // Держащего трубку могут сбить с ног: полторы секунды линия ждёт его обратно.
    for (const id of this.lines) if (s.used(id)) this.heard.set(id, s.tick);
    this.linked = this.lines.every((id) => s.tick - (this.heard.get(id) ?? -999) < sec(1.5)) ? this.linked + 1 : 0;
    if (this.linked >= sec(LINK)) { this.answer(m, s); return; }
    if (s.tick < this.until || this.move) return;
    this.hush(s); this.mode = 'smile'; this.until = s.tick + sec(4); this.calls++;
    s.goal('Продержись до следующего звонка', { icon: 'defend' }); s.act(m, BOSS.IDLE);
    s.emote(m, 'say', { line: 'Абонент не отвечает. Какая жалость!' });
  }
  private hush(s: Stage): void { for (const id of this.lines) s.arm(id, false); this.lines = []; s.cue('ring', { n: 0 }); }
  private answer(m: MobBody, s: Stage): void {
    this.hush(s); this.drop(m, s); this.mode = 'chat'; this.until = s.tick + sec(CHAT[this.phase] * (s.size === 1 ? 1.25 : 1)); this.calls++;
    s.flag(m, MOB.SHIELD, false); s.flag(m, MOB.OPEN, true); s.act(m, BOSS.PHONE);
    s.emote(m, 'answer', { line: CALLS[(this.calls - 1) % CALLS.length] });
    s.goal('Бей, пока болтает!', { hint: 'Больнее всего — в трубку у уха', icon: 'kill' });
  }
  private chat(m: MobBody, s: Stage): void {
    const t = s.tick / 60; this.lean = 0.12 + Math.sin(t * 2.1) * 0.05; this.sway = Math.sin(t * 1.3) * 0.7; this.hips = this.phase === 1 ? SIT : STAND; this.reach([3.6 + Math.sin(t * 3) * 0.5, 6.4 + Math.sin(t * 5) * 0.6, -2.4], 5); this.left = [-1.6, -0.9];
    if (m.actT === sec(4.5)) s.emote(m, 'say', { line: CALLS[(this.calls + 3) % CALLS.length] });
    if (s.tick < this.until) return;
    s.flag(m, MOB.OPEN, false); if (this.phase < 3) s.flag(m, MOB.SHIELD, true);
    this.mode = 'smile'; this.until = s.tick + sec(SMILE[this.phase]); this.cd = sec(1.6);
    s.act(m, BOSS.ANGRY); s.emote(m, 'hang', { line: HUNG[this.calls % HUNG.length] });
    // После каждого разговора с её стола сваливается перекус.
    s.drop('doshik', [24, OFFICE.y + 1, this.calls % 2 ? 2 : 20]);
    s.goal('Увернись и жди звонка', { hint: this.phase === 3 ? 'Улыбка треснула: теперь пули берут её всегда' : 'Улыбку пули не берут. Осмей её вблизи (T) — сорвётся', icon: 'defend' });
    s.strike({ shape: 'ring', at: [this.phase === 3 ? m.s.x - 2 : DESK.x0 - 1, FLOOR, MID], r: 1.5, r2: 40, delay: 1.1, life: 3.4, dmg: 9, push: 4, up: 5, look: 'shock', by: m });
  }

  // ───────────── фазы ─────────────

  private shift(m: MobBody, s: Stage, to: 2 | 3): void {
    this.phase = to; this.mode = 'turn'; this.hush(s); this.drop(m, s); this.crewAt = 0;
    s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SHIELD, false); s.flag(m, MOB.SAFE, true);
    s.act(m, to === 2 ? BOSS.STAND : BOSS.FLIP);
    s.go(to === 2 ? this.rise(m, s) : this.flip(m, s));
  }
  /** Пролёт камеры, во время которого она живёт: мозги на это время замирают, поэтому позу ведём отсюда. */
  *film(m: MobBody, s: Stage, o: Parameters<Stage['cinema']>[0], beat: (tick: number) => void): Flow {
    const c = s.cinema(o);
    for (let n = 0; !c.next().done; n++) { beat(n); this.follow(m); yield; }
  }
  private *rise(m: MobBody, s: Stage): Flow {
    s.say('hr', 'Так. Значит, по-хорошему вы не увольняетесь.');
    this.left = [-3, -3]; this.reach([3, 4.6, -3], 5);
    yield* this.film(m, s, { from: [22, 16.8, 2], to: [27, 18.4, 6], look: [52, 28.5, 11], seconds: 4.4, title: 'ВТОРОЙ ЭТАП', sub: 'Стресс-интервью' }, (n) => {
      if (n === 20) { this.lean = 0.6; s.cue('chair', { n: 1 }); }
      if (n > 40) { this.hips = STAND; s.glide(m, [STAND_X, OFFICE.y, MID], 1.6); } if (n === 90) { this.lean = 0.15; this.reach([4, 9.4, -2], 7); s.emote(m, 'yell'); }
    });
    this.settle(m, s, 5);
  }
  private *flip(m: MobBody, s: Stage): Flow {
    s.say('hr', 'Кем вы видите себя через пять минут?! ПОД СТОЛОМ!'); this.lean = 0.75; this.hips = -1.2; this.left = [-3.2, -3]; this.reach([3.2, 3.3, -3], 8);
    yield* this.film(m, s, { from: [24, 17.6, 0], to: [18, 21, 3], look: [49, 26.5, 11], seconds: 4.6, title: 'ФИНАЛЬНЫЙ ЭТАП', sub: 'Переговоры перевернулись' }, (n) => {
      if (n < 78) { this.sway = n % 12 < 6 ? 0.35 : -0.35; return; }
      if (n === 78) { s.set('desk', true); s.emote(m, 'flip'); this.lean = -0.3; this.hips = STAND; this.sway = 0; this.reach([4, 10.4, -2], 16); this.left = [-4.4, -3.6]; }
      if (n === 150) { s.emote(m, 'crash'); this.lean = 0.2; }
    });
    // Выходит в зал: стола больше нет.
    s.act(m, BOSS.IDLE);
    while (!s.glide(m, [FRONT_X, OFFICE.y, MID], 3)) yield;
    s.flag(m, MOB.RAGE, true); this.settle(m, s, 4.5); this.slabAt = s.tick + sec(5);
    s.say('clip', 'Улыбка треснула! Теперь её берут любые пули. И смотрите под ноги: паркет был в кредит.');
  }
  private settle(m: MobBody, s: Stage, calm: number): void {
    // Скрепыч подкидывает еды: дальше будет больнее.
    for (const [i, kind] of (['shawarma', 'ammo', 'doshik'] as const).entries()) s.drop(kind, [20.5, OFFICE.y + 1, 5 + i * 6]);
    this.mode = 'smile'; this.until = s.tick + sec(calm); this.cd = sec(0.8); s.flag(m, MOB.SAFE, false); if (this.phase < 3) s.flag(m, MOB.SHIELD, true);
    s.act(m, BOSS.IDLE); s.goal('Увернись и жди звонка', { icon: 'defend' });
  }
  /** Третья фаза: плиты пола проваливаются одна за другой. */
  private crumble(s: Stage): void {
    if (this.phase < 3 || this.slabs >= SLABS.length || s.tick < this.slabAt) return;
    const i = [2, 1, 3, 0][this.slabs++], id = `e_slab${i}`, [x, z] = SLABS[i];
    this.slabAt = s.tick + sec(11);
    s.strike({ shape: 'box', at: [x + 3.4, FLOOR, z], yaw: FACING, r: 6.8, w: 6.8, delay: 2.2, dmg: 0, look: 'charge' });
    s.cue('crack', { p: [x, OFFICE.y, z], n: i });
    s.go((function* () { yield* s.wait(0.4); yield* s.move(id, 1); yield* s.wait(1.5); s.cue('fall', { p: [x, OFFICE.y, z], n: i }); yield* s.move(id, 2); })());
  }
}
