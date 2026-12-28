import { sec } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { clamp, wrapAngle } from '../../shared/sim/math';
import { BTN, eyeHeight, getAmmo, getSpare } from '../../shared/sim/step';
import { W, WEAPONS } from '../../shared/weapons';
import { pitchTo, yawTo } from './aim';
import { settled } from './arsenal';
import { safeStep, type Body } from './body';
import type { Leisure } from './leisure';
import type { Contact } from './senses';
import { chance, rint, rnd } from './skill';
import { ARM, nearest, opens, remains, type Victim } from './victims';

/**
 * Как крушит. beat — подбежал и лупит клавиатурой, ходя вокруг; swat — шлёпнул мелочь на бегу (V), не сбавляя шага;
 * shoot — расстрелял; soak — залил технику из кулера; flush — разносит укрытие, за которое нырнул враг.
 */
type How = 'beat' | 'swat' | 'shoot' | 'soak' | 'flush';

/** Мелочь до этой прочности бьётся одним шлепком клавиатуры. */
const TRIFLE = 34;
/** На каком расстоянии впереди присматривает, что шлёпнуть, и насколько в стороне от дороги оно может стоять, м. */
const AHEAD = 3.4, ASIDE = 1.5;
/** Дальше этого за мебелью не бегают и мебель не расстреливают, м. */
const RUN = 9, SHOOT = 13, SOAK = 8;
/** С какой долей патронов к стволу можно начать палить по мебели и на какой пора перестать: остальное — на врагов. */
const PLENTY = 0.6, SPARED = 0.42;
/** Враг слышен ближе этого, м, — не до мебели. */
const UNEASY = 10;
/** Насколько дальше руки может оказаться остаток предмета, чтобы к нему ещё подступить, м. */
const STOOP = 0.6;
/** Разнесена такая доля обстановки — хватит, пусть уборщица догоняет: в пустых комнатах не за чем прятаться. */
const ENOUGH = 0.12;

/** Срывы на обстановке между перестрелками. */
export class Vandal {
  how: How = 'beat';
  private v: Victim | null = null;
  private until = 0;
  /** Когда снова потянет крушить и когда — шлёпнуть что-нибудь по дороге; 0 — ещё не назначено. */
  private next = 0; private nextSwat = 0;
  private gun = W.TOKEN as number;
  /** Точка, в которую целимся, и видно ли её ещё. */
  private x = 0; private y = 0; private z = 0; private clear = true;
  private side = 1; private heavy = false; private shots = 0;
  /** О какой пропаже врага уже решали, стрелять ли по укрытию. */
  private flushed = 0;
  private readonly at = { x: 0, y: 0, z: 0, d: 0 };

  constructor(private readonly b: Body, private readonly leisure: Leisure) {}

  /** Номер предмета, которому сейчас достаётся, или -1. */
  get target(): number { return this.v ? this.v.i : -1; }
  get busy(): boolean { return this.v !== null; }

  reset(): void { this.v = null; this.next = this.nextSwat = this.flushed = 0; }
  drop(): void { this.v = null; }

  // ---- выбор жертвы ----

  /** Тихо, бот гуляет: не сорваться ли на чём-нибудь. true — сорвался. */
  tempt(self: Player, stages: { get(key: string): number | undefined }, t: number): boolean {
    const { b } = this, rest = b.skill.vandal;
    if (this.next === 0) { this.next = t + Math.round(rnd(0.3, 1) * rest); this.nextSwat = t + rint(60, 180); }
    if (!self.grounded || self.swingT > 0 || self.reloadT > 0 || self.tiltT > 0 || b.world.wrecked.size > b.dir.victims.length * ENOUGH) return false;
    if (b.senses.wary) return false;
    for (const c of b.senses.contacts) if (t - c.last < 90 && Math.hypot(c.x - self.x, c.z - self.z) < UNEASY) return false;
    return (t >= this.nextSwat && this.swatNear(self, t)) || (t >= this.next && this.pick(self, stages, t));
  }

  /** Плакат, монитор, лампа впереди у самой дороги: грех не шлёпнуть мимоходом. */
  private swatNear(self: Player, t: number): boolean {
    const { b } = this, eye = self.y + eyeHeight(self), walk = Math.hypot(self.vx, self.vz);
    if (walk < 2) return false;
    for (const v of b.dir.victims) {
      const dx = v.x - self.x, dz = v.z - self.z;
      if (v.hp > TRIFLE || Math.abs(dx) > AHEAD || Math.abs(dz) > AHEAD || Math.abs(v.y - eye) > 1.3 || b.world.wrecked.has(v.i)) continue;
      const along = (dx * self.vx + dz * self.vz) / walk, aside = Math.abs(dx * self.vz - dz * self.vx) / walk;
      // Успеть повернуть голову: то, что уже сбоку, проехали.
      if (along < 0.8 || along > AHEAD || aside > ASIDE || Math.abs(wrapAngle(yawTo(dx, dz) - self.yaw)) > b.skill.turnMax * 0.19) continue;
      if (!opens(b.world, v, self.x, eye, self.z, v.x, remains(b.world, v).y, v.z) || !b.dir.claim(v, self.id, t)) continue;
      this.start(v, 'swat', t + 60);
      this.nextSwat = t + Math.round(rnd(0.3, 1) * b.skill.vandal);
      return true;
    }
    return false;
  }

  private pick(self: Player, stages: { get(key: string): number | undefined }, t: number): boolean {
    const { b } = this, eye = self.y + eyeHeight(self), gun = this.armed(self, PLENTY), nav = b.nav;
    this.next = t + rint(12, 30);
    let best: Victim | null = null, bs = 0, byHand = false;
    for (const v of b.dir.victims) {
      const dx = v.x - self.x, dz = v.z - self.z, d = Math.hypot(dx, dz);
      if (d > SHOOT || Math.abs(v.y - eye) > 4 || b.world.wrecked.has(v.i)) continue;
      const hand = v.node >= 0 && d < RUN && Math.abs(nav.y[v.node] - self.y) < 0.6, shot = gun >= 0 && d > 1.5 && v.hp <= 160;
      if (!hand && !shot) continue;
      // Разворачиваться ради мебели лень, а побитое тянет доломать.
      const back = Math.abs(wrapAngle(yawTo(dx, dz) - self.yaw)) > 1.6, hit = (stages.get(String(v.i)) ?? 0) > 0;
      const s = v.love * (1 - d / SHOOT * 0.7) * (back ? 0.4 : 1) * (hit ? 1.7 : 1) * Math.random();
      if (s > bs) { bs = s; best = v; byHand = hand && (!shot || v.seats > 1 || chance(0.25 + b.who.meleeLove * 0.45)); }
    }
    if (!best || !opens(b.world, best, self.x, eye, self.z, best.x, remains(b.world, best).y, best.z) || !b.dir.claim(best, self.id, t)) return false;
    const d = Math.hypot(best.x - self.x, best.z - self.z);
    if (byHand) {
      this.start(best, 'beat', t + sec(d / 4 + 1.5 + best.hp / 60));
      this.leisure.dropPlans();
      b.mover.stop(); b.mover.stuckRow = 0; b.mover.go(best.node, t);
      return true;
    }
    const wet = best.stuff === 'electronics' && d < SOAK && this.rounds(self, W.COOLER) > PLENTY && chance(0.35);
    this.gun = wet ? W.COOLER : gun;
    this.start(best, wet ? 'soak' : 'shoot', t + sec(wet ? 2.6 : 2));
    return true;
  }

  /** Враг только что нырнул за стол: стол тоже можно сломать. */
  flush(self: Player, c: Contact, t: number): boolean {
    const { b } = this;
    if (c.lastSeen === this.flushed || c.seen || t - c.lastSeen < 24 || t - c.lastSeen > 80) return false;
    this.flushed = c.lastSeen;
    const gun = this.armed(self, SPARED + 0.1);
    if (gun < 0 || !chance(b.skill.flush)) return false;
    const eye = self.y + eyeHeight(self), dx = c.x - self.x, dy = c.y + 0.7 - eye, dz = c.z - self.z, l = Math.hypot(dx, dy, dz);
    if (l < 3 || l > 18) return false;
    const hit = b.world.ray(self.x, eye, self.z, dx / l, dy / l, dz / l, l), i = hit ? b.world.propOf[hit.box] : -1;
    // Укрытие рядом с врагом, а не стол под носом у самого бота.
    const v = hit && l - hit.t < 6 ? b.dir.victims.find((o) => o.i === i) : undefined;
    if (!v) return false;
    this.gun = gun;
    this.start(v, 'flush', t + rint(50, 100));
    this.x = self.x + dx / l * hit!.t; this.y = eye + dy / l * hit!.t; this.z = self.z + dz / l * hit!.t;
    return true;
  }

  private start(v: Victim, how: How, until: number): void {
    this.v = v; this.how = how; this.until = until; this.clear = true;
    this.x = v.x; this.y = remains(this.b.world, v).y; this.z = v.z;
    this.side = chance(0.5) ? 1 : -1; this.heavy = chance(0.5); this.shots = -1;
  }

  /** Сколько осталось к стволу вместе с запасом, 0..1. */
  private rounds(self: Player, w: number): number { const d = WEAPONS[w]; return (getAmmo(self, w) + getSpare(self, w)) / (d.mag * d.mags); }

  /** Ствол, из которого не жалко: что в руках, иначе самый полный. -1 — патроны беречь. Рельсу на мебель не тратят. */
  private armed(self: Player, least: number): number {
    let best = -1, most = least;
    for (const w of [W.TOKEN, W.HALLU, W.DARIOLET]) {
      if (!this.b.world.kit.includes(w) || getAmmo(self, w) < WEAPONS[w].mag * 0.3) continue;
      const r = this.rounds(self, w) + (w === self.weapon ? 0.3 : 0);
      if (this.rounds(self, w) > least && r > most) { most = r; best = w; }
    }
    return best;
  }

  // ---- разгром ----

  /** Один тик разгрома. false — закончил, можно жить дальше. */
  act(self: Player, t: number): boolean {
    const { b, v } = this;
    if (!v) return false;
    if (t >= this.until || b.world.wrecked.has(v.i) || !b.dir.claim(v, self.id, t)) { this.finish(v, t); return false; }
    const go = this.how === 'beat' ? this.beat(self, v, t) : this.how === 'swat' ? this.swat(self, v, t) : this.shoot(self, v, t);
    if (!go) this.finish(v, t);
    return go;
  }

  private finish(v: Victim, t: number): void {
    const { b } = this, broke = b.world.wrecked.has(v.i);
    this.v = null;
    if (this.how === 'beat') b.mover.stop();
    if (this.how === 'swat' || this.how === 'flush') return;
    // Вошёл во вкус — сразу ищет следующее. Над останками крупного кланяются.
    this.next = t + (broke && chance(0.3) ? rint(10, 30) : Math.round(rnd(0.5, 1.5) * b.skill.vandal));
    if (broke && v.hp > TRIFLE && chance(b.who.toxicity * 0.4)) this.leisure.bow(t);
  }

  private look(self: Player, x: number, y: number, z: number): void {
    const { b } = this;
    b.yaw = yawTo(x - self.x, z - self.z); b.pitch = pitchTo(x - self.x, y - self.y - eyeHeight(self), z - self.z); b.calm = 1; b.sigma = 0.02;
    // Предмет стоит, а бот бежит: взгляд должен уходить вместе с ним.
    b.rateYaw = (self.vz * (x - self.x) - self.vx * (z - self.z)) / Math.max(0.6, (x - self.x) ** 2 + (z - self.z) ** 2);
  }

  private beat(self: Player, v: Victim, t: number): boolean {
    const { b, at } = this;
    b.slot = W.KEYBOARD;
    nearest(b.world, v, self.x, self.y + eyeHeight(self), self.z, 0.7, at);
    // Дошёл до места, откуда доставал до целого, а осталась низкая куча: ближе подступает сам, кружа.
    if (at.d > ARM && (b.mover.moving || at.d > ARM + STOOP)) {
      if (b.mover.stuckRow > 1 || !b.mover.moving) return false;
      this.leisure.travel(self, t, null);
      return true;
    }
    this.look(self, at.x, at.y, at.z);
    // Не столбом: ходит вокруг и подпрыгивает.
    const ax = v.x - self.x, az = v.z - self.z, l = Math.max(0.01, Math.hypot(ax, az));
    if ((t + b.phase) % 8 === 0 && (!safeStep(b, self, -az * this.side, ax * this.side, 0.7) || chance(0.12))) this.side = -this.side;
    const pull = clamp((at.d - 1.4) * 1.5, -0.6, 0.8);
    b.moveX = -az / l * this.side + ax / l * pull; b.moveZ = ax / l * this.side + az / l * pull;
    if (self.shots !== this.shots) { this.shots = self.shots; this.heavy = chance(0.45); if (chance(0.2)) b.keys |= BTN.JUMP; }
    if (self.weapon === W.KEYBOARD && self.drawT === 0 && b.aim.off < 0.4 && at.d <= ARM) b.keys |= this.heavy ? BTN.ALT : BTN.FIRE;
    return true;
  }

  private swat(self: Player, v: Victim, t: number): boolean {
    const { b, at } = this;
    // Один шлепок: попал или нет — бежим дальше.
    if (this.shots >= 0 && self.swingT === 0) return false;
    nearest(b.world, v, self.x, self.y + eyeHeight(self), self.z, 0.3, at);
    if (this.shots < 0 && (at.x - self.x) * self.vx + (at.z - self.z) * self.vz < 0) return false;
    this.leisure.travel(self, t, null);
    b.sprint = false;
    this.look(self, at.x, at.y, at.z);
    if (this.shots >= 0 || self.cdT > 0 || at.d > ARM + 0.2 || b.aim.off > Math.max(0.09, v.r * 0.6 / at.d)) return true;
    if (WEAPONS[self.weapon].melee) { if (self.drawT > 0) return true; b.keys |= BTN.FIRE; } else if (self.btn & BTN.MELEE) return true; else b.keys |= BTN.MELEE;
    this.shots = self.shots;
    return true;
  }

  private shoot(self: Player, v: Victim, t: number): boolean {
    const { b, gun } = this, def = WEAPONS[gun], eye = self.y + eyeHeight(self);
    if (getAmmo(self, gun) === 0 || self.reloadT > 0 || this.rounds(self, gun) < SPARED) return false;
    // Верх отлетел, пока стреляли, — опускаем прицел вслед за ним. По укрытию бьют туда, где скрылся враг.
    if (this.how !== 'flush') this.y = remains(b.world, v).y;
    if ((t + b.phase) % 10 === 0) this.clear = opens(b.world, v, self.x, eye, self.z, this.x, this.y, this.z);
    if (!this.clear) return false;
    b.slot = gun;
    const d = Math.max(0.5, Math.hypot(this.x - self.x, this.y - eye, this.z - self.z)), size = v.r / d;
    // В шкаф с трёх метров попадёшь и на бегу; по дальнему и мелкому — встал, дал очередь, побежал дальше.
    const stand = this.how === 'flush' || size < def.spreadMove * 0.75;
    if (!stand) { this.leisure.travel(self, t, null); b.sprint = false; }
    this.look(self, this.x, this.y, this.z);
    if (self.weapon === gun && self.drawT === 0 && b.aim.off < Math.max(0.035, size * 0.8) && (!stand || settled(self, d, v.r))) b.keys |= BTN.FIRE;
    return true;
  }
}
