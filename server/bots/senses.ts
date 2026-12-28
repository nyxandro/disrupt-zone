import { CAPTCHA_DIM, PLAYER, sec } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { clamp } from '../../shared/sim/math';
import { eyeHeight } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import { yawTo } from './aim';
import type { Director } from './director';
import { gauss, rint, type BotSkill } from './skill';

/** Что бот знает об одном враге. Координаты — последние известные, а не настоящие. */
export interface Contact {
  id: string;
  p: Player;
  /** Виден прямо сейчас, и бот его уже разглядел. */
  seen: boolean;
  /** Когда разглядел: от этого тика считается реакция, а после неё — пристрелка. */
  since: number;
  react: number;
  lastSeen: number;
  /** Последняя весть любого рода: увидел, услышал, получил от него. */
  last: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Что именно видно: голова над перегородкой или всё туловище. */
  head: boolean; chest: boolean;
  /** Насколько ошибается, представляя, где невидимый враг: угол и доля дистанции. Когда слух уточнял последний раз. */
  offA: number; offD: number; heardAt: number;
  /** Звук дошёл напрямую, стены между ними не было: можно сразу повернуться на него. */
  clear: boolean;
}

/** Силуэт в кадре, который бот ещё не разглядел: до этого для остального мозга врага нет. */
interface Glimpse {
  p: Player;
  /** Разглядел на столько, 0..1, и сколько прибавляет за тик. */
  done: number; rate: number;
  inView: boolean;
  /** Доля обычного времени реакции: недавно потерянного узнают быстрее. */
  fresh: number;
  head: boolean; chest: boolean;
}

const SCAN = 5;
const SIGHT = 70;
const NEAR = 2.4;
const FORGET = sec(9);
/** Пропал не дольше этого — моргнул, а не пропал. Кого не видел AGAIN, того встречает как впервые. */
const BLINK = sec(0.25), AGAIN = sec(1.2);
/** Столько тиков бот ещё держит прицел там, где враг скрылся, и верит глазам больше, чем ушам. */
const TRUST = 45;
/** Сколько забывает несостоявшийся взгляд за тик. */
const FADE = 1 / sec(0.6);
/** Человек видит чужих на 50 мс в прошлом, а бот — в настоящем: без этой надбавки бот отвечал бы раньше, чем его увидят. */
const SHOWN = 3;

/** Зрение, слух и память. Лучи пускаются раз в несколько тиков, у каждого бота в свой такт. */
export class Senses {
  readonly contacts: Contact[] = [];
  /** Свой, который ближе всех: чтобы не слипаться. */
  ally: Player | null = null;
  allyDist = Infinity;
  /** Кого разглядел в этот тик; null — никого нового. */
  spotted: Contact | null = null;
  private readonly glimpses: Glimpse[] = [];
  private phase: number;
  private readonly edge: number;

  constructor(private readonly world: World, private readonly dir: Director, private readonly skill: BotSkill, phase: number) {
    this.phase = phase;
    this.edge = Math.acos(skill.fov);
  }

  /** В кадре мелькает кто-то чужой, хотя бот его ещё не разглядел. */
  get wary(): boolean { return this.glimpses.some((g) => g.inView); }

  reset(): void { this.contacts.length = 0; this.glimpses.length = 0; this.ally = null; this.allyDist = Infinity; this.spotted = null; }

  update(self: Player, yaw: number, focus: Contact | null, tick: number): void {
    const blind = self.blindT > CAPTCHA_DIM;
    const scan = (tick + this.phase) % SCAN === 0;
    this.spotted = null;
    if (scan) this.scan(self, yaw, blind, tick);
    else if (focus && focus.seen && !blind && (tick + this.phase) % 2 === 0) this.look(self, yaw, focus.p, tick, focus);
    this.study(blind, tick);
    for (let i = this.contacts.length - 1; i >= 0; i--) {
      const c = this.contacts[i];
      if (blind) c.seen = false;
      const gone = !c.p.alive || tick - c.last > FORGET || (scan && !this.dir.players.includes(c.p));
      if (gone) { this.contacts[i] = this.contacts[this.contacts.length - 1]; this.contacts.pop(); c.seen = false; continue; }
      if (!c.seen) continue;
      c.last = c.lastSeen = tick;
      // Пока соображает, помнит врага там, где тот был раньше: прицел пойдёт за ним, только когда бот опомнится.
      if (ready(c, tick)) { c.x = c.p.x; c.y = c.p.y; c.z = c.p.z; c.vx = c.p.vx; c.vy = c.p.vy; c.vz = c.p.vz; }
    }
  }

  private scan(self: Player, yaw: number, blind: boolean, tick: number): void {
    this.ally = null; this.allyDist = Infinity;
    for (const p of this.dir.players) {
      if (!p.alive || p.id === self.id) continue;
      if (p.team === self.team) {
        const d = Math.hypot(p.x - self.x, p.y - self.y, p.z - self.z);
        if (d < this.allyDist) { this.allyDist = d; this.ally = p; }
        continue;
      }
      if (!blind) this.look(self, yaw, p, tick, this.find(p.id));
      // Топот бегущего слышно и за углом.
      if (p.crouch || !p.grounded) continue;
      const loud = Math.hypot(p.vx, p.vz);
      const d = Math.hypot(p.x - self.x, (p.y - self.y) * 2, p.z - self.z);
      if (loud > 4.5 && d < 9 * this.skill.hearing) this.hear(self, p, p.x, p.y, p.z, tick);
    }
    for (const n of this.dir.noises) {
      if (n.team === self.team || n.team < 0 || tick - n.tick > SCAN) continue;
      const d = Math.hypot(n.x - self.x, (n.y - self.y) * 1.6, n.z - self.z);
      if (d > n.reach * this.skill.hearing) continue;
      const p = this.dir.players.find((o) => o.id === n.by);
      if (p?.alive) this.hear(self, p, n.x, n.y, n.z, tick);
    }
  }

  find(id: string): Contact | null {
    for (const c of this.contacts) if (c.id === id) return c;
    return null;
  }

  /** Враг выдал себя, но его не видно. Бот понимает, в какой он стороне и далеко ли, а точного места не знает. */
  hear(self: Player, p: Player, x: number, y: number, z: number, tick: number): Contact {
    const c = this.find(p.id) ?? this.add(p, tick), k = this.skill;
    c.last = tick;
    if (c.seen || tick - c.lastSeen <= TRUST || tick - c.heardAt < k.refresh) return c;
    c.heardAt = tick;
    // Новая ошибка похожа на прежнюю: догадка плавает, а не скачет, и взгляд за ней не дёргается.
    c.offA = c.offA * 0.6 + gauss() * 0.8 * k.blur; c.offD = c.offD * 0.6 + gauss() * 0.8 * 0.2;
    const a = yawTo(x - self.x, z - self.z) + clamp(c.offA, -2 * k.blur, 2 * k.blur), d = Math.hypot(x - self.x, z - self.z) * (1 + clamp(c.offD, -0.35, 0.35));
    c.x = self.x - Math.sin(a) * d; c.y = y; c.z = self.z - Math.cos(a) * d;
    c.vx = c.vy = c.vz = 0;
    c.clear = this.world.sees(self.x, self.y + eyeHeight(self), self.z, x, y + 1.2, z);
    return c;
  }

  private look(self: Player, yaw: number, p: Player, tick: number, known: Contact | null): void {
    const dx = p.x - self.x, dz = p.z - self.z, flat = Math.hypot(dx, dz);
    let chest = false, head = false, cos = 1;
    const ey = self.y + eyeHeight(self), top = p.y + eyeHeight(p), mid = p.y + PLAYER.crouchEye * 0.75;
    if (flat < SIGHT) {
      if (flat > 0.01) cos = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / flat;
      const close = flat < NEAR && Math.abs(p.y - self.y) < 2;
      // Кого уже видел, того держит и краем глаза.
      if (close || cos > (known?.seen ? Math.min(this.skill.fov, 0.1) : this.skill.fov)) {
        head = this.world.sees(self.x, ey, self.z, p.x, top, p.z);
        chest = this.world.sees(self.x, ey, self.z, p.x, mid, p.z);
      }
    }
    let g = this.glimpses.find((o) => o.p === p);
    if (!head && !chest) {
      // Мелькнул и скрылся раньше, чем бот опомнился: где именно скрылся, он всё же видел.
      if (known?.seen && !ready(known, tick)) { known.x = p.x; known.y = p.y; known.z = p.z; known.vx = p.vx; known.vy = p.vy; known.vz = p.vz; }
      if (known) known.seen = false;
      if (g) g.inView = false;
      return;
    }
    if (known && (known.seen || tick - known.lastSeen <= BLINK)) { known.seen = true; known.head = head; known.chest = chest; return; }
    if (!g) { g = { p, done: 0, rate: 0, inView: true, fresh: 1, head, chest }; this.glimpses.push(g); }
    g.inView = true; g.head = head; g.chest = chest;
    g.fresh = known ? 0.65 + 0.35 * clamp((tick - known.lastSeen - BLINK) / (AGAIN - BLINK), 0, 1) : 1;
    // Чем дальше от середины взгляда, чем мельче и неподвижнее силуэт, тем дольше он сливается с обстановкой.
    let slow = g.fresh * (1 + 2 * clamp((Math.acos(clamp(cos, -1, 1)) - 0.2) / (this.edge - 0.2), 0, 1)) * (1 + clamp((flat - 10) / 30, 0, 1));
    if (!chest) slow *= 1.6;
    if (p.crouch) slow *= 1.4;
    if ((!head || this.dir.veil.hides(self.x, ey, self.z, p.x, top, p.z)) && (!chest || this.dir.veil.hides(self.x, ey, self.z, p.x, mid, p.z))) slow *= 2.5;
    if (Math.hypot(p.vx, p.vz) > 3) slow /= 1.2;
    if (known && known.last > known.lastSeen && tick - known.last < sec(1.5)) slow /= 1.4;
    if (flat < 3) slow /= 2;
    g.rate = 1 / (this.skill.notice * slow);
  }

  /** Разглядывает то, что попало в кадр. */
  private study(blind: boolean, tick: number): void {
    for (let i = this.glimpses.length - 1; i >= 0; i--) {
      const g = this.glimpses[i];
      g.done += g.inView && !blind ? g.rate : -FADE;
      if (g.done > 0 && g.done < 1 && g.p.alive && !blind) continue;
      if (g.done >= 1 && g.p.alive) this.notice(g, tick);
      this.glimpses[i] = this.glimpses[this.glimpses.length - 1]; this.glimpses.pop();
    }
  }

  private notice(g: Glimpse, tick: number): void {
    const { p } = g, known = this.find(p.id), k = this.skill;
    // Ждал его здесь — сообразит быстрее, но ненамного.
    const primed = known && known.last > known.lastSeen && tick - known.last < sec(3) ? 0.8 : 1;
    const c = known ?? this.add(p, tick);
    c.seen = true; c.head = g.head; c.chest = g.chest;
    c.since = tick;
    c.react = Math.round(rint(k.reactMin, k.reactMax) * g.fresh * primed) + (p.bot ? 0 : SHOWN);
    c.last = c.lastSeen = tick; c.clear = false;
    this.spotted = c;
  }

  private add(p: Player, tick: number): Contact {
    const c: Contact = {
      id: p.id, p, seen: false, since: tick, react: this.skill.reactMax, lastSeen: -1e9, last: tick,
      x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, head: false, chest: false,
      offA: gauss() * this.skill.blur, offD: gauss() * 0.2, heardAt: -1e9, clear: false,
    };
    this.contacts.push(c);
    return c;
  }
}

/** Прошло ли время реакции: до этого бот врага «ещё не осознал». */
export const ready = (c: Contact, tick: number) => c.seen && tick - c.since >= c.react;
