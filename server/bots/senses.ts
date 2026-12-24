import { PLAYER, sec } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { eyeHeight } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import type { Director } from './director';
import { gauss, rint, type Skill } from './skill';

/** Что бот знает об одном враге. Координаты — последние известные, а не настоящие. */
export interface Contact {
  id: string;
  p: Player;
  /** Виден прямо сейчас (последняя проверка луча удалась). */
  seen: boolean;
  /** Когда попал в кадр: от этого тика считается реакция. */
  since: number;
  react: number;
  lastSeen: number;
  /** Последняя весть любого рода: увидел, услышал, получил от него. */
  last: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Что именно видно: голова над перегородкой или всё туловище. */
  head: boolean; chest: boolean;
}

const SCAN = 5;
const SIGHT = 70;
const NEAR = 2.4;
const FORGET = sec(9);

/** Зрение, слух и память. Лучи пускаются раз в несколько тиков, у каждого бота в свой такт. */
export class Senses {
  readonly contacts: Contact[] = [];
  /** Свой, который ближе всех: чтобы не слипаться. */
  ally: Player | null = null;
  allyDist = Infinity;
  private phase: number;

  constructor(private readonly world: World, private readonly dir: Director, private readonly skill: Skill, phase: number) {
    this.phase = phase;
  }

  reset(): void { this.contacts.length = 0; this.ally = null; this.allyDist = Infinity; }

  update(self: Player, yaw: number, focus: Contact | null, tick: number): void {
    const blind = self.blindT > 0;
    const scan = (tick + this.phase) % SCAN === 0;
    if (scan) this.scan(self, yaw, blind, tick);
    else if (focus && focus.seen && !blind && (tick + this.phase) % 2 === 0) this.look(self, yaw, focus.p, tick, focus);
    for (let i = this.contacts.length - 1; i >= 0; i--) {
      const c = this.contacts[i];
      if (blind) c.seen = false;
      const gone = !c.p.alive || tick - c.last > FORGET || (scan && !this.dir.players.includes(c.p));
      if (gone) { this.contacts[i] = this.contacts[this.contacts.length - 1]; this.contacts.pop(); c.seen = false; continue; }
      if (c.seen) {
        c.x = c.p.x; c.y = c.p.y; c.z = c.p.z; c.vx = c.p.vx; c.vy = c.p.vy; c.vz = c.p.vz;
        c.last = c.lastSeen = tick;
      }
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
      const c = this.find(p.id);
      if (c?.seen || p.crouch || !p.grounded) continue;
      const loud = Math.hypot(p.vx, p.vz);
      const d = Math.hypot(p.x - self.x, (p.y - self.y) * 2, p.z - self.z);
      if (loud > 4.5 && d < 9 * this.skill.hearing) this.hear(p, p.x, p.y, p.z, d * 0.12, tick);
    }
    for (const n of this.dir.noises) {
      if (n.team === self.team || n.team < 0 || tick - n.tick > SCAN) continue;
      const d = Math.hypot(n.x - self.x, (n.y - self.y) * 1.6, n.z - self.z);
      if (d > n.reach * this.skill.hearing) continue;
      const p = this.dir.players.find((o) => o.id === n.by);
      if (p?.alive && !this.find(n.by)?.seen) this.hear(p, n.x, n.y, n.z, d * 0.13, tick);
    }
  }

  find(id: string): Contact | null {
    for (const c of this.contacts) if (c.id === id) return c;
    return null;
  }

  /** Враг выдал себя, но его не видно: запоминаем примерное место. */
  hear(p: Player, x: number, y: number, z: number, blur: number, tick: number): Contact {
    let c = this.find(p.id);
    if (!c) c = this.add(p, tick);
    // Свежий взгляд точнее слуха.
    if (tick - c.lastSeen > 45) {
      c.x = x + gauss() * blur; c.y = y; c.z = z + gauss() * blur;
      c.vx = c.vy = c.vz = 0;
    }
    c.last = tick;
    return c;
  }

  private look(self: Player, yaw: number, p: Player, tick: number, known: Contact | null): void {
    const dx = p.x - self.x, dz = p.z - self.z, flat = Math.hypot(dx, dz);
    let chest = false, head = false;
    if (flat < SIGHT) {
      const cos = flat < 0.01 ? 1 : (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / flat;
      const close = flat < NEAR && Math.abs(p.y - self.y) < 2;
      // Кого уже видел, того держит и краем глаза.
      if (close || cos > (known?.seen ? Math.min(this.skill.fov, 0.1) : this.skill.fov)) {
        const ey = self.y + eyeHeight(self), top = p.y + eyeHeight(p);
        head = this.world.sees(self.x, ey, self.z, p.x, top, p.z);
        chest = this.world.sees(self.x, ey, self.z, p.x, p.y + PLAYER.crouchEye * 0.75, p.z);
      }
    }
    if (!head && !chest) { if (known) known.seen = false; return; }
    const c = known ?? this.add(p, tick);
    c.head = head; c.chest = chest;
    if (c.seen) return;
    c.seen = true;
    // Высунулся снова через мгновение — удивляться уже нечему.
    if (tick - c.lastSeen > sec(1.2)) {
      const expected = tick - c.last < sec(3) && c.lastSeen !== c.last ? 0.6 : 1;
      c.since = tick;
      c.react = Math.round(rint(this.skill.reactMin, this.skill.reactMax) * expected * (1 + Math.min(0.5, flat / 80)));
    }
    c.last = c.lastSeen = tick;
  }

  private add(p: Player, tick: number): Contact {
    const c: Contact = { id: p.id, p, seen: false, since: tick, react: this.skill.reactMax, lastSeen: -1e9, last: tick, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, head: false, chest: false };
    this.contacts.push(c);
    return c;
  }
}

/** Прошло ли время реакции: до этого бот врага «ещё не осознал». */
export const ready = (c: Contact, tick: number) => c.seen && tick - c.since >= c.react;
