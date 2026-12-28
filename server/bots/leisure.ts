import { PEE, PLAYER, sec } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { clamp, wrapAngle } from '../../shared/sim/math';
import { BTN, eyeHeight } from '../../shared/sim/step';
import { TAUNTS } from '../../shared/taunts';
import { pitchTo, yawTo } from './aim';
import type { Body } from './body';
import type { Spot } from './nav';
import type { Contact } from './senses';
import { chance, rint, rnd } from './skill';

type Prank = 'teabag' | 'pee' | 'taunt';
const EIGHTH = Math.PI / 4;
/** Как быстро вертит головой на ходу и когда идёт по следу, рад/с: вне боя все одинаково спокойны. */
const STROLL = 2.9, ALERT = 3.7;

/** Всё, что бот делает между перестрелками: ходит, глазеет, танцует, метит фикусы и глумится над трупами. */
export class Leisure {
  /** Точка, к которой идём гулять, и что там делать. */
  private spot: Spot | null = null;
  private spotIndex = -1;
  private lingerUntil = 0;
  private lingerFun: Spot['fun'] = 'look';
  private danced = false;

  private prank: Prank | null = null;
  private prankUntil = 0;
  private prankFrom = 0;
  private corpseX = 0; private corpseY = 0; private corpseZ = 0;

  private glance = 0; private glanceUntil = 0; private nextGlance = 0;
  private lookYaw = 0; private lookPitch = 0; private lookUntil = 0;
  private bowUntil = 0; private nextBow = 0;
  /** Сторона взгляда на ходу, восьмушками от направления шага. */
  private side = 0;
  private walked = 0;
  /** Открыто ли глазам место, где бот представляет врага, и когда проверить снова. */
  private open = false; private peekAt = 0;
  /** Бежать с клавиатурой наперевес: так быстрее. */
  rush = false;

  constructor(private readonly b: Body) {}

  reset(): void { this.spot = null; this.lingerUntil = 0; this.prank = null; this.bowUntil = this.nextBow = 0; this.glanceUntil = this.nextGlance = this.lookUntil = this.peekAt = 0; this.side = 0; this.open = false; this.rush = false; }

  get gloating(): boolean { return this.prank !== null; }
  get lingering(): boolean { return this.lingerUntil > 0; }
  dropPlans(): void { this.spot = null; this.lingerUntil = 0; this.prank = null; }

  // ---- прогулка ----

  /** Куда пойти: к недавней стычке, к своим или туда, где давно не были. */
  choose(self: Player, t: number): void {
    const b = this.b, nav = b.nav, dir = b.dir;
    this.lingerUntil = 0; this.spot = null; this.spotIndex = -1;
    this.rush = chance(0.4 * b.who.meleeLove);
    b.mover.reroute();
    const fight = dir.battle, age = t - fight.tick;
    if (age < sec(9) && Math.hypot(fight.x - self.x, fight.z - self.z) > 6 && chance(0.35 + b.who.aggression * 0.35)) {
      const n = nav.nodeAt(fight.x + rnd(-3, 3), fight.y, fight.z + rnd(-3, 3), 6);
      if (n >= 0) { b.mover.go(n, t); return; }
    }
    if (b.senses.ally && b.senses.allyDist > 6 && chance(0.12)) {
      const a = b.senses.ally, n = nav.nodeAt(a.x, a.y, a.z, 5);
      if (n >= 0) { b.mover.go(n, t); return; }
    }
    const seen = dir.visited[self.team as 0 | 1], far = nav.span * 1.08;
    // Изредка нарочно идём туда, где давно никого не было: иначе дальние комнаты пустуют весь бой.
    const explore = chance(0.2);
    let bs = -Infinity;
    for (let i = 0; i < nav.spots.length; i++) {
      const n = nav.spots[i].node, d = Math.hypot(nav.x[n] - self.x, nav.y[n] - self.y, nav.z[n] - self.z);
      if (d < 4) continue;
      // Антресоль красивее и выгоднее пола, туда зовём чаще.
      const s = Math.min(1, (t - seen[i]) / sec(explore ? 150 : 40)) * (explore ? 5 : 1.4) - d / far + Math.random() * 1.1 + (nav.spots[i].fun === 'look' ? 0 : b.who.toxicity * 0.2)
        + (nav.y[n] - self.y > 2 ? 0.5 : 0);
      if (s > bs) { bs = s; this.spotIndex = i; }
    }
    if (this.spotIndex < 0) return;
    this.spot = nav.spots[this.spotIndex];
    seen[this.spotIndex] = t;
    b.mover.go(this.spot.node, t);
  }

  /** Дошли: иногда задержаться и сделать глупость. true — стоим здесь. */
  arrive(self: Player, t: number, calm: boolean): boolean {
    const s = this.spot;
    if (!s || !calm) return false;
    const fun = s.fun === 'pee' && self.bladder < PEE.max * 0.5 ? 'look' : s.fun;
    const p = fun === 'look' ? 0.28 : fun === 'pee' ? this.b.who.peeLove * 0.6 : this.b.who.toxicity * 0.55;
    if (!chance(p)) return false;
    this.lingerFun = fun; this.danced = false; this.lookUntil = 0;
    this.lingerUntil = t + (fun === 'pee' ? rint(70, 150) : fun === 'dance' ? sec(4.2) : rint(35, 100));
    return true;
  }

  linger(self: Player, t: number): void {
    const b = this.b, s = this.spot;
    if (!s || t >= this.lingerUntil) { this.lingerUntil = 0; this.spot = null; return; }
    if (this.lingerFun === 'look') { this.gaze(t, b.aim.yaw); return; }
    this.face(self, s.lookX, s.lookY, s.lookZ, 0.6);
    if (b.aim.off > 0.25) return;
    if (this.lingerFun === 'pee') { b.keys |= BTN.PEE; return; }
    if (!this.danced && this.still(self)) { this.danced = true; b.taunt = this.anyTaunt(); }
    else if (this.danced && !self.taunt && this.lingerUntil - t < sec(3.6)) this.lingerUntil = t;
  }

  /** Стоит и вертит головой; around — направление, вокруг которого смотрит. */
  gaze(t: number, around: number): void {
    if (t >= this.lookUntil) {
      this.lookUntil = t + rint(24, 70);
      this.lookYaw = wrapAngle(around + rnd(-1.5, 1.5)); this.lookPitch = rnd(-0.25, 0.2);
    }
    this.b.yaw = this.lookYaw; this.b.pitch = this.lookPitch; this.b.calm = 0.4;
  }

  /** Взгляд на ходу: вперёд по пути, но с проверкой боковых проёмов и подозрительных мест. */
  travel(self: Player, t: number, suspect: Contact | null): void {
    const b = this.b, m = b.mover;
    m.update(self, t);
    b.moveX = m.dx; b.moveZ = m.dz;
    if (m.jump) b.keys |= BTN.JUMP;
    b.sprint = true;
    b.calm = Math.min(0.9, STROLL / b.skill.turnMax);
    // Заминка на полшага между дорогами — ещё не повод озираться.
    if (m.dx === 0 && m.dz === 0) { if (m.glass < 0 && self.grounded && t - this.walked > 18) this.gaze(t, b.aim.yaw); return; }
    this.walked = t;
    const ahead = yawTo(m.lookX - self.x, m.lookZ - self.z), move = yawTo(m.dx, m.dz);
    let want = ahead;
    b.pitch = Math.max(-0.45, Math.min(0.45, pitchTo(m.lookX - self.x, m.lookY - self.y - eyeHeight(self), m.lookZ - self.z)));
    if (suspect && Math.hypot(suspect.x - self.x, suspect.z - self.z) < 16) {
      b.calm = Math.min(0.9, ALERT / b.skill.turnMax);
      // Стены не просвечивают: пока то место закрыто, взгляд там, куда ведёт дорога, — в проёме или на краю угла.
      if (this.exposed(self, suspect, t)) want = yawTo(suspect.x - self.x, suspect.z - self.z);
    } else {
      if (t >= this.nextGlance) {
        this.nextGlance = t + rint(150, 340);
        this.glanceUntil = t + rint(22, 46);
        this.glance = (chance(0.5) ? 1 : -1) * rnd(0.7, 1.4);
      }
      if (t < this.glanceUntil) want = wrapAngle(ahead + this.glance);
    }
    b.yaw = self.grounded ? this.along(move, want) : want;
    this.greet(t);
  }

  /** Открыто ли глазам место, где бот представляет врага: самого врага там может и не быть. */
  exposed(self: Player, c: Contact, t: number): boolean {
    if (t >= this.peekAt) { this.peekAt = t + 9; this.open = (c.clear && t - c.heardAt < sec(1.5)) || this.b.world.sees(self.x, self.y + eyeHeight(self), self.z, c.x, c.y + 1.2, c.z); }
    return this.open;
  }

  /**
   * Взгляд, ближайший к желаемому, при котором одна из восьми сторон точно совпадает с шагом: бот идёт ровно по пути,
   * а смотрит почти куда хотел. Сторону держит с запасом, иначе на границе двух сторон голова дёргалась бы туда-сюда.
   */
  private along(move: number, want: number): number {
    const rel = clamp(wrapAngle(want - move), -EIGHTH * 2, EIGHTH * 2);
    if (this.side === 0 ? Math.abs(rel) > EIGHTH * 0.95 : Math.abs(rel) < EIGHTH * 0.4 || Math.abs(rel - this.side * EIGHTH) > EIGHTH * 0.7) this.side = Math.round(rel / EIGHTH);
    return wrapAngle(move + this.side * EIGHTH);
  }

  /** Поприседать на ходу. */
  bow(t: number): void { this.bowUntil = t + 9 * rint(4, 8); }

  /** Встретил своего — поприседали. */
  private greet(t: number): void {
    const b = this.b;
    if (t < this.bowUntil) { if (Math.floor((this.bowUntil - t) / 9) % 2 === 0) b.keys |= BTN.CROUCH; return; }
    if (t < this.nextBow || b.senses.allyDist > 2.6) return;
    this.nextBow = t + rint(sec(8), sec(20));
    if (chance(b.who.toxicity * 0.4)) this.bow(t);
  }

  // ---- глумление ----

  /** Убил: решить, как отметить. */
  victory(self: Player, corpse: Contact, t: number): boolean {
    const b = this.b, d = Math.hypot(corpse.p.x - self.x, corpse.p.z - self.z);
    if (!chance(0.35 + b.who.toxicity * 0.6)) return false;
    this.corpseX = corpse.p.x; this.corpseY = corpse.p.y; this.corpseZ = corpse.p.z;
    const near = d < 13 && Math.abs(corpse.p.y - self.y) < 3.4;
    this.prank = near && chance(0.72) ? (self.bladder > 30 && chance(b.who.peeLove * 0.5) ? 'pee' : chance(0.55) ? 'teabag' : 'taunt') : 'taunt';
    this.prankFrom = 0;
    this.prankUntil = t + sec(6.5);
    this.lingerUntil = 0; this.spot = null;
    // Издалека хватит и насмешки с места, ближе — надо подойти к телу.
    if (near && (this.prank !== 'taunt' || d > 4)) {
      const n = b.nav.nodeAt(this.corpseX, this.corpseY, this.corpseZ, 5);
      if (n >= 0) { b.mover.stop(); b.mover.go(n, t); return true; }
    }
    b.mover.stop();
    this.prank = 'taunt';
    return true;
  }

  gloat(self: Player, t: number): void {
    const b = this.b;
    if (t >= this.prankUntil) { this.prank = null; return; }
    const d = Math.hypot(this.corpseX - self.x, this.corpseZ - self.z);
    const reach = this.prank === 'teabag' ? 0.75 : 2.4;
    if (this.prankFrom === 0 && b.mover.moving && d > reach) { this.travel(self, t, null); this.prankUntil = Math.max(this.prankUntil, t + 60); if (b.mover.stuckRow > 2) this.prank = null; return; }
    if (this.prankFrom === 0) {
      if (d > 5 && this.prank !== 'taunt') { this.prank = 'taunt'; }
      this.prankFrom = t;
      this.prankUntil = t + (this.prank === 'teabag' ? 8 * rint(8, 15) : this.prank === 'pee' ? rint(70, 130) : sec(4.4));
      b.mover.stop();
    }
    if (d > 0.5) this.face(self, this.corpseX, this.corpseY + 0.25, this.corpseZ, 0.8);
    else { b.yaw = b.aim.yaw; b.pitch = -0.95; b.calm = 0.8; }
    switch (this.prank) {
      case 'teabag': if (Math.floor((t - this.prankFrom) / 8) % 2 === 0) b.keys |= BTN.CROUCH; break;
      case 'pee': if (b.aim.off < 0.3) b.keys |= BTN.PEE; break;
      case 'taunt':
        if (self.taunt) return;
        if (t - this.prankFrom > sec(1.2)) this.prank = null;
        else if (b.aim.off < 0.35 && this.still(self)) b.taunt = this.anyTaunt();
        return;
    }
    if (t >= this.prankUntil - 1 && this.prank === 'teabag' && chance(0.35)) {
      this.prank = 'taunt'; this.prankFrom = t; this.prankUntil = t + sec(4.4);
    }
  }

  /** Конец раунда: победители пляшут, проигравшие изучают ковёр. */
  party(self: Player, won: boolean, t: number): void {
    const b = this.b;
    if (won) {
      this.gaze(t, b.aim.yaw);
      if (!self.taunt && this.still(self) && chance(0.03)) b.taunt = this.anyTaunt();
      else if (!self.taunt && chance(0.01)) b.keys |= BTN.JUMP;
    } else {
      b.yaw = b.aim.yaw + Math.sin(t * 0.03 + b.phase) * 0.12; b.pitch = -0.9; b.calm = 0.3;
      if (Math.floor(t / 90 + b.phase) % 3 === 0) b.keys |= BTN.CROUCH;
    }
  }

  anyTaunt(): number { return TAUNTS[rint(0, TAUNTS.length - 1)].id; }

  still(self: Player): boolean { return self.grounded && !self.frozen && Math.hypot(self.vx, self.vz) < 1.5; }

  private face(self: Player, x: number, y: number, z: number, calm: number): void {
    const b = this.b;
    b.yaw = yawTo(x - self.x, z - self.z);
    b.pitch = pitchTo(x - self.x, y - self.y - (self.crouch ? PLAYER.crouchEye : PLAYER.eye), z - self.z);
    b.calm = calm;
  }
}
