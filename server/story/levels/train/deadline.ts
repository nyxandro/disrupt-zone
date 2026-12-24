/**
 * Мозг Дедлайна. Едет по соседнему пути, метёт крыши стрелками, сыплет сроками, бьёт кулаком. Циферблат закрыт стеклом: открыть его можно
 * двумя способами — отстрелить клапаны, когда он набирает пар, или зарядить пушку «фичей». Фазы: 1 — клапаны, 2 — пушка (запасную платформу
 * отгрызает), 3 — и то и другое, корма арены горит. Кончилось здоровье — разгоняется на таран: спасает только переведённая стрелка.
 */
import type { V3 } from '../../../../shared/protocol';
import type { Player } from '../../../../shared/schema';
import { CARS, HALF_A, BX, RAILTOP } from '../../../../shared/story/levels/train/layout';
import { BIG, DL, HAND_AT, HAND_HIGH, HAND_LOW, HAND_R, HAND_REACH, VALVES } from '../../../../shared/story/levels/train/deadline';
import { MOB, mobPoint } from '../../../../shared/story/mobs';
import { CAUSE, W } from '../../../../shared/weapons';
import type { Flow, MobBody, MobBrain, Stage } from '../../api';
import { sec } from '../../mobs/kit';
import { SIGNAL } from '../../mobs/signals';
import { fling, light } from './knock';

const MID = (CARS.aft[1] + CARS.fore[0]) / 2, Z0 = CARS.fore[0], Z1 = CARS.aft[1];
/** Прочность клапана в долях здоровья и сколько секунд на все. */
const VALVE_HP = 0.021, VALVE_TIME = 11;
/** Не успели — в следующий раз клапаны слабее во столько раз: в первой фазе другого хода нет, застрять на ней нельзя. */
const LOOSE = 0.6;
const OPEN_TIME = 9, OPEN_ALONE = 12, FINAL_TIME = 26;
/** Сколько секунд держать обе стрелки разом и где на пути они бьют Дедлайну под колёса. */
const RAILS_TIME = 2, SWITCH_Z = Z1 - 4;
/** Честный срок на циферблате: истёк — бьёт по всем и переносит. */
const TERM = 170, MORE = 60;
const AGAIN = ['Опять вы? Продолжим с того же места. Спринт не закрыт.', 'Перенос не согласован. Продолжаем!', 'Я подождал. Больше не буду.', 'Вернулись? А циферблат мне так и не починили!'] as const;
const EASE = [1.2, 1, 0.85] as const;
type Phase = 1 | 2 | 3 | 4;

/** Докуда отряд уже добрался: после гибели бой продолжается с этой фазы и с этого здоровья. hp — доля; на «Сеньоре» он успевает подлататься. */
const HEAL = 0.06;
const reached = new WeakMap<Stage, { phase: Phase; hp: number }>();
export const resumed = (s: Stage): boolean => reached.has(s);
const minds = new WeakMap<MobBody, Deadline>();
export const mindOf = (m: MobBody): Deadline | undefined => minds.get(m);

export class Deadline implements MobBrain {
  phase: Phase = 1;
  /** Стрелку перевели: можно умирать. */
  done = false;
  private flow: Flow | null = null;
  /** Прервать приём: сломали клапаны, выстрелила пушка или кончилась фаза. */
  private cut: '' | 'broken' | 'phase' = '';
  private readonly valve = [0, 0, 0];
  private term = 0; private look = true;
  /** Сколько раз подряд не успели сбить клапаны. */
  private misses = 0;
  /** Когда снова можно пошутить про своих. */
  private friendlyAt = 0;
  /** Доехал до арены; started — сценарий дал знак начинать. */
  here = false; started = false;

  tick(m: MobBody, s: Stage): void {
    if (!this.flow) { minds.set(m, this); s.flag(m, MOB.SHIELD, true); s.flag(m, MOB.SAFE, true); this.flow = this.life(m, s); }
    this.flow.next();
    // Голова следит за жертвой, циферблат честно тикает.
    const f = m.foe, want = f && this.look ? Math.max(-0.95, Math.min(0.95, Math.atan2(-(f.z - m.s.z), Math.max(2, f.x - m.s.x)))) : m.s.act === DL.FINAL ? 1.3 : 0;
    m.s.p0 += (want - m.s.p0) * 0.06;
    if (this.started && this.phase < 4) { const left = Math.max(0, (this.term - s.tick) / 60); if (s.tick % 6 === 0) m.s.p5 = Math.ceil(left); }
  }

  // ───────────── что его берёт ─────────────

  onHurt(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; weapon: number; part?: string }): void {
    if (hit.part?.startsWith('valve') && m.s.act === DL.PRESSURE) {
      const n = Number(hit.part.slice(5));
      if (this.valve[n] <= 0) return;
      this.valve[n] -= hit.dmg;
      if (this.valve[n] > 0) return;
      m.s.p7 = Math.round(m.s.p7) & ~(1 << n);
      const [x, y, z] = VALVES[n];
      s.emote(m, 'pop', { p: mobPoint(m.s, x * BIG, y * BIG, z * BIG) });
      if (this.valve.every((v) => v <= 0)) this.cut = 'broken';
    }
    // Вода и моча в топку: пар падает, срок на клапаны продлевается.
    if (hit.part === SIGNAL.SHORT && m.s.act === DL.PRESSURE && (hit.weapon === W.COOLER || hit.weapon === CAUSE.PEE)) m.s.p6 = Math.max(0, m.s.p6 - 0.4);
    const floor = this.phase === 1 ? 2 / 3 : this.phase === 2 ? 1 / 3 : 0;
    if (this.phase < 3 && m.hp <= floor * m.s.maxHp) { m.hp = Math.max(1, floor * m.s.maxHp); this.cut = 'phase'; }
  }
  onDeath(): boolean {
    if (this.done) return false;
    if (this.phase < 4) this.cut = 'phase';
    return true;
  }
  /** Пушка попала: стекло вдребезги. */
  struck(): void { if (this.phase < 4) this.cut = 'broken'; }

  // ───────────── жизнь ─────────────

  private *life(m: MobBody, s: Stage): Flow {
    s.act(m, DL.ARRIVE);
    yield* this.go(m, s, MID, 17);
    s.act(m, DL.ROAR); m.s.p5 = TERM; this.here = true;
    while (!this.started) yield;
    this.term = s.tick + sec(TERM);
    const back = reached.get(s);
    if (back) {
      this.phase = back.phase; m.hp = Math.min((4 - back.phase) / 3, back.hp + (s.hard === 2 ? HEAL : 0)) * m.s.maxHp;
      if (back.phase >= 2) s.set('spare', true);
      if (back.phase === 3) { s.set('burnA', true); s.set('burnB', true); s.cue('burn'); }
      s.say('deadline', AGAIN[Math.floor(s.rnd() * AGAIN.length)]);
    }
    s.flag(m, MOB.SAFE, false); s.act(m, DL.IDLE);
    for (let n = 0; ; n++) {
      const list = this.plan(n);
      for (const step of list) {
        yield* this.play(m, s, step);
        if (this.cut) break;
      }
      const why = this.cut; this.cut = '';
      if (why === 'broken') { yield* this.broken(m, s); if ((this.cut as string) === 'phase') { this.cut = ''; yield* this.next(m, s); } }
      else if (why === 'phase') yield* this.next(m, s);
      if (this.phase === 4) return;
      if (s.tick > this.term) yield* this.overdue(m, s);
    }
  }
  private plan(n: number): ((m: MobBody, s: Stage) => Flow)[] {
    const high = this.sweep([1, 0]), low = this.sweep([0, 1]), both = this.sweep([1, 1]), { slam, rain, pressure, shots } = this;
    const own = <T extends (m: MobBody, s: Stage) => Flow>(f: T) => f.bind(this);
    if (this.phase === 1) return n % 2 ? [low, own(slam), own(pressure)] : [high, own(rain), own(pressure)];
    if (this.phase === 2) return n % 2 ? [both, own(rain), own(slam)] : [own(shots), low, own(slam), high];
    return n % 2 ? [both, own(slam), own(slam), own(pressure)] : [own(rain), both, own(shots), own(pressure)];
  }
  /** Приём с уборкой за собой: оборвали — стрелки складываются, клапаны прячутся. */
  private *play(m: MobBody, s: Stage, step: (m: MobBody, s: Stage) => Flow): Flow {
    const f = step(m, s);
    try { while (!this.cut && !f.next().done) yield; } finally { f.return(); m.s.p2 = m.s.p3 = 0; m.s.p7 = 0; if (m.s.act !== DL.IDLE) s.act(m, DL.IDLE); }
  }
  private *hold(seconds: number): Flow { for (let n = sec(seconds); n > 0; n--) yield; }
  /** Одиночке передышки длиннее: ему и фичи носить, и уворачиваться самому. */
  private pause(s: Stage): number { return EASE[s.hard] * (this.phase === 3 ? 0.75 : 1) * (s.size === 1 ? 2.2 : 1); }

  /** Ехать к точке пути. */
  private *go(m: MobBody, s: Stage, z: number, v: number): Flow { while (!s.glide(m, [BX, RAILTOP, z], v)) yield; }
  /** Середина отряда вдоль поезда. */
  private crowd(s: Stage): number { const { squad } = s; return squad.length ? squad.reduce((n, p) => n + p.z, 0) / squad.length : MID; }

  /** Стрелки поперёк крыш: верхняя — присесть, нижняя — перепрыгнуть. Едет вдоль всей арены. */
  private sweep = ([high, low]: readonly [number, number]) => function* (this: Deadline, m: MobBody, s: Stage): Flow {
    const dir = this.crowd(s) < MID ? -1 : 1, from = MID + dir * 23.5, to = MID - dir * 23.5, v = this.phase === 3 ? 9 : this.phase === 2 ? 8 : 7;
    yield* this.go(m, s, from, 17);
    s.act(m, DL.SWEEP); this.look = false;
    const blade = (warn: boolean) => {
      for (const [n, on, y] of [[0, high, HAND_HIGH], [1, low, HAND_LOW]] as const) if (on) {
        const z = m.s.z + HAND_AT[n];
        s.beam(`${m.id}:hand${n}`, [BX + 5, y, z], [BX + HAND_REACH, y, z], { r: HAND_R, dps: 230, look: n ? 'laser' : 'shock', warn });
        // Стажёров никто не предупреждал: стрелка сносит и своих.
        if (!warn) for (const q of s.mobs) if (light(q) && q.grounded && Math.abs(q.s.z - z) < q.def.half + 0.2 && q.s.y < y && q.s.y + q.def.height > y) this.friendly(s, q, [6.5, 5, -dir * v]);
      }
    };
    for (let k = 0; k < sec(0.95); k++) { const e = Math.min(1, k / 36); m.s.p2 = e * high; m.s.p3 = e * low; blade(true); yield; }
    while (!s.glide(m, [BX, RAILTOP, to], v)) { blade(false); yield; }
    this.look = true;
    for (let k = 20; k >= 0; k--) { m.s.p2 = (k / 20) * high; m.s.p3 = (k / 20) * low; yield; }
    s.act(m, DL.IDLE);
    yield* this.hold(0.5 * this.pause(s));
  }.bind(this);

  /** Досталось своему. Извиняться не будет. */
  private friendly(s: Stage, q: MobBody, v: V3): void {
    fling(s, q, v);
    if (s.tick < this.friendlyAt) return;
    this.friendlyAt = s.tick + sec(45);
    s.say('deadline', ['Стажёр не считается! Он не в штате!', 'Своих не бросаем! Своих — сбрасываем!', 'Минус одна ставка. Экономия!'][Math.floor(s.rnd() * 3)]);
  }

  /** Кулак-шестерня поперёк настила; со второй фазы от удара бежит волна. */
  private *slam(m: MobBody, s: Stage): Flow {
    const foe = m.foe ?? s.nearest(0, 0, MID);
    if (!foe) { yield* this.hold(0.5); return; }
    const z = Math.max(Z0 + 1.5, Math.min(Z1 - 1.5, foe.z + foe.vz * 0.4));
    while (Math.abs(z - m.s.z) > 4 && !s.glide(m, [BX, RAILTOP, z], 13)) yield;
    m.s.p4 = z - m.s.z;
    s.act(m, DL.SLAM);
    const wave = this.phase > 1;
    s.strike({ shape: 'box', at: [-HALF_A - 0.4, 0.02, z], yaw: -Math.PI / 2, r: 9.8, w: 3.3, delay: 1.15, dmg: 27, push: 6, up: 5, look: 'slam', by: m,
      then: () => {
        for (const q of s.mobs) if (light(q) && Math.abs(q.s.z - z) < 1.8) this.friendly(s, q, [7.5, 6, 0]);
        if (wave) s.strike({ shape: 'ring', at: [-1, 0.02, z], r: 1.8, r2: 14, delay: 0, life: 1.4, dmg: 13, up: 4, look: 'shock', by: m });
      } });
    yield* this.hold(2.3);
    s.act(m, DL.IDLE);
    yield* this.hold(0.45 * this.pause(s));
  }

  /** Сроки с неба: под каждым ногами своя цифра. */
  private *rain(m: MobBody, s: Stage): Flow {
    s.act(m, DL.RAIN);
    yield* this.hold(0.5);
    const n = 3 + s.size * 2 + this.phase;
    for (let i = 0; i < n; i++) {
      const p = s.squad.length ? s.squad[i % s.squad.length] : null;
      if (p) {
        const off = i % 3 === 2 ? 2.4 : 0.4, a = s.rnd() * 6.28, x = Math.max(-HALF_A + 0.8, Math.min(HALF_A - 0.8, p.x + p.vx * 0.5 + Math.sin(a) * off)), z = Math.max(Z0 + 0.8, Math.min(Z1 - 0.8, p.z + p.vz * 0.5 + Math.cos(a) * off)), at: V3 = [x, 0.02, z];
        s.strike({ shape: 'circle', at, r: 1.75, delay: 1.3, dmg: 17, push: 4, up: 4, look: 'code', by: m });
        s.emote(m, 'digit', { p: at });
      }
      yield* this.hold(0.3);
    }
    yield* this.hold(1);
    s.act(m, DL.IDLE);
    yield* this.hold(0.4 * this.pause(s));
  }

  /** Угли из трубы: дугой по отряду. */
  private *shots(m: MobBody, s: Stage): Flow {
    s.act(m, DL.SHOT);
    yield* this.hold(0.7);
    for (let i = 0; i < 3 + s.size; i++) {
      const p = s.squad.length ? s.squad[i % s.squad.length] : null;
      if (p) { s.shoot(m, 'chunk', mobPoint(m.s, 0, 12.2 * BIG, -0.7 * BIG), p, { dmg: 13, blast: 1.7, speed: 13, lead: 0.7, spread: 0.05, push: 4 }); s.emote(m, 'cough'); }
      yield* this.hold(0.38);
    }
    s.act(m, DL.IDLE);
    yield* this.hold(0.6 * this.pause(s));
  }

  /** Набирает пар: три клапана наружу. Не сбили — выхлоп через всю арену. */
  private *pressure(m: MobBody, s: Stage): Flow {
    yield* this.go(m, s, Math.max(Z0 + 7, Math.min(Z1 - 9, this.crowd(s))), 11);
    this.valve.fill(VALVE_HP * LOOSE ** this.misses * m.s.maxHp);
    s.act(m, DL.PRESSURE); m.s.p7 = 7; m.s.p6 = 0;
    s.emote(m, 'steam', { line: 'Сейчас ка-а-ак сорвёт!' });
    while (m.s.p6 < 1) { m.s.p6 = Math.min(1, m.s.p6 + 1 / sec(VALVE_TIME * EASE[s.hard])); yield; }
    m.s.p7 = 0;
    if (++this.misses === 1) s.say('clip', 'Клапаны расшатались. В следующий раз отлетят легче — бейте в красные колёса.');
    s.act(m, DL.BLAST); s.emote(m, 'blast');
    s.strike({ shape: 'ring', at: [-HALF_A - 1, 0.02, m.s.z], r: 0.5, r2: 17, delay: 0.7, life: 1.5, dmg: 20, up: 5, push: 5, look: 'fire', by: m });
    yield* this.hold(2.4);
    m.s.p6 = 0; s.act(m, DL.IDLE);
  }

  /** Стекло разбито: лежит подбородком на борту, циферблат нараспашку. */
  private *broken(m: MobBody, s: Stage): Flow {
    m.s.p6 = 0; m.s.p7 = 0; this.look = false;
    const z = Math.max(Z0 + 5, Math.min(Z1 - 8, m.s.z));
    s.act(m, DL.BROKEN); this.misses = 0; s.emote(m, 'crack', { line: 'Моё стекло! Оно в лизинге!' });
    s.flag(m, MOB.SHIELD, false); s.flag(m, MOB.OPEN, true);
    s.announce('Стекло разбито!', 'Бейте прямо в циферблат', 'streak');
    for (let k = 0, n = sec(s.size === 1 ? OPEN_ALONE : OPEN_TIME); k < n && this.cut !== 'phase'; k++) { s.glide(m, [BX, RAILTOP, z], 8); m.s.p1 = Math.min(1, m.s.p1 + 1 / 32); yield; }
    if (this.cut === 'broken') this.cut = '';
    if (!this.cut) reached.set(s, { phase: this.phase, hp: m.hp / m.s.maxHp });
    s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SHIELD, true); s.act(m, DL.ROAR); s.emote(m, 'mend');
    this.look = true;
    for (let k = 32; k >= 0; k--) { m.s.p1 = Math.min(m.s.p1, k / 32); yield; }
    yield* this.hold(0.6);
    s.act(m, DL.IDLE);
  }

  /** Срок на циферблате истёк. */
  private *overdue(m: MobBody, s: Stage): Flow {
    s.act(m, DL.ROAR); s.say('deadline', 'ПРОСРОЧЕНО! Всем переработка!');
    s.emote(m, 'bell');
    s.strike({ shape: 'ring', at: [0, 0.02, MID], r: 1, r2: 21, delay: 1.4, life: 1.6, dmg: 26, up: 5, look: 'code', by: m });
    s.strike({ shape: 'ring', at: [0, 0.02, MID], r: 1, r2: 21, delay: 2.4, life: 1.6, dmg: 26, up: 5, look: 'code', by: m });
    yield* this.hold(4);
    this.term = s.tick + sec(MORE);
    s.say('clip', 'Дедлайн перенесли на минуту. Как всегда.');
    s.act(m, DL.IDLE);
  }

  // ───────────── фазы ─────────────

  private *next(m: MobBody, s: Stage): Flow {
    this.phase = (this.phase + 1) as Phase;
    if (this.phase < 4) reached.set(s, { phase: this.phase, hp: m.hp / m.s.maxHp });
    s.flag(m, MOB.SAFE, true); s.flag(m, MOB.OPEN, false); s.flag(m, MOB.SHIELD, true);
    m.s.p1 = m.s.p2 = m.s.p3 = m.s.p6 = m.s.p7 = 0;
    if (this.phase === 2) {
      s.act(m, DL.RAM); s.say('deadline', 'Мне нужны ресурсы! Начну с вагонов.');
      s.emote(m, 'roar');
      yield* this.go(m, s, CARS.spare[1] - 5, 15);
      s.emote(m, 'bite', { p: [0, 0, (CARS.spare[0] + CARS.spare[1]) / 2] });
      yield* this.hold(0.9);
      s.set('spare', true); s.cue('bite');
      yield* this.hold(1.4);
      yield* this.go(m, s, MID, 15);
      s.announce('Дедлайн сдвинулся', 'Клапаны он спрятал. Заряжайте пушку фичами', 'warn');
      s.act(m, DL.IDLE);
    } else if (this.phase === 3) {
      s.act(m, DL.ROAR); s.say('deadline', 'Горят сроки! Горит квартал! ВСЁ ГОРИТ!');
      s.emote(m, 'roar');
      s.strike({ shape: 'box', at: [0, 0.02, Z1], yaw: 0, r: 7, w: 9, delay: 1.7, dmg: 20, push: 9, up: 4, look: 'fire', by: m });
      yield* this.hold(1.8);
      s.set('burnA', true); s.set('burnB', true); s.cue('burn');
      s.announce('Горят все сроки', 'Клапаны или пушка: что успеете первым. На корму не ходите', 'warn');
      yield* this.hold(0.8);
      s.act(m, DL.IDLE);
    } else { yield* this.final(m, s); return; }
    s.flag(m, MOB.SAFE, false);
  }

  /** На разгоне из трубы летят угли: держать рычаг спокойно не дадут. */
  private spark(m: MobBody, s: Stage): void {
    const p = s.squad.length ? s.squad[Math.floor(s.rnd() * s.squad.length)] : null;
    if (!p) return;
    const at: V3 = [Math.max(-HALF_A + 0.8, Math.min(HALF_A - 0.8, p.x + (s.rnd() - 0.5) * 2.4)), 0.02, Math.max(Z0 + 0.8, Math.min(Z1 - 0.8, p.z + (s.rnd() - 0.5) * 2.4))];
    s.strike({ shape: 'circle', at, r: 1.5, delay: 1.4, dmg: 12, push: 2, up: 3, look: 'code', by: m }); s.emote(m, 'digit', { p: at });
  }

  /** Последний разгон: неуязвим, пока не переведут стрелку. */
  private *final(m: MobBody, s: Stage): Flow {
    s.act(m, DL.FINAL); this.look = false;
    s.say('deadline', 'Раз так — ТАРАН! До конца года успею!');
    s.arm('railL', true); s.arm('railR', true);
    for (let both = 0; ;) {
      yield* this.go(m, s, Z1 + 22, 16);
      s.goal('Переведите стрелку, пока не протаранил', { hint: 'Два рычага на носу поезда. Держать оба сразу, пока не щёлкнет', seconds: FINAL_TIME, icon: 'use' });
      s.emote(m, 'charge');
      for (let k = 0, n = sec(FINAL_TIME); k < n; k++) {
        m.s.p6 = k / n; m.s.p5 = Math.ceil((n - k) / 60);
        // Чем ближе срок, тем быстрее догоняет: растёт на глазах.
        s.glide(m, [BX, RAILTOP, Z1 + 22 - (k / n) ** 1.6 * 38], 7);
        if (k % 170 === 60) this.spark(m, s);
        both = s.used('railL') && s.used('railR') ? both + 1 : Math.max(0, both - 2);
        if (both >= sec(RAILS_TIME)) {
          s.arm('railL', false); s.arm('railR', false); s.goal('', {});
          s.say('deadline', 'Я уже подъезжа… стоп. Почему Я ПОВОРАЧИВАЮ?!');
          // Влетает на стрелку с разгона: прощание снимают у нас под носом, а не за полкилометра.
          yield* this.go(m, s, Math.min(SWITCH_Z, m.s.z - 4), 26);
          this.done = true;
          return;
        }
        yield;
      }
      s.strike({ shape: 'box', at: [-HALF_A - 0.3, 0.02, MID], yaw: -Math.PI / 2, r: 5.4, w: 39, delay: 1, dmg: 32, push: 8, up: 5, look: 'fire', by: m });
      yield* this.go(m, s, Z0 - 6, 30);
      s.say('clip', 'Мимо! Он разворачивается. Скорее к рычагам!');
      yield* this.hold(1.5);
    }
  }
}
