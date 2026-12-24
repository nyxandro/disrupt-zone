import type { RewindView } from '@colyseus/core';
import { CAPTCHA_BLIND, PEE, PLAYER, TICK_MS, TILT_TICKS, sec } from '../../shared/config';
import { killLine, tauntLine } from '../../shared/phrases';
import type { FxEvent, ShotHit, V3 } from '../../shared/protocol';
import type { ArenaState, Player } from '../../shared/schema';
import { lookDir, spreadDir } from '../../shared/sim/math';
import { CAPTCHA_RADIUS, launch, stepProjectile, type Projectile, type ProjectileKind } from '../../shared/sim/projectile';
import { eyeHeight, type SimEvent } from '../../shared/sim/step';
import { rayPlayer, type World } from '../../shared/sim/world';
import { CAUSE, W, WEAPONS, type WeaponDef } from '../../shared/weapons';
import type { ModeRules } from '../modes';
import type { Body } from './body';
import { seenAt, trace } from './trace';

const DT = TICK_MS / 1000;
const CREDIT_TICKS = sec(10);
const ASSIST_TICKS = sec(8);
const TAUNT_HIT_DELAY = sec(0.6);
const CORPSE_TICKS = sec(7);
const MAX_PUDDLES = 24;

/** Свежий труп: над ним можно глумиться, даже когда хозяин уже возродился. */
interface Corpse { id: string; by: string; team: number; x: number; y: number; z: number; until: number; peed: boolean; mocked: boolean }
interface Puddle { x: number; y: number; z: number; r: number; until: number }

/** Что бою нужно от комнаты. */
export interface CombatHost {
  readonly state: ArenaState;
  readonly world: World;
  readonly rules: ModeRules;
  tick: number;
  now(): number;
  body(id: string): Body;
  /** Мир глазами стрелка с поправкой на задержку; null для бота. */
  viewOf(p: Player): RewindView | null;
  fx(e: FxEvent): void;
  onKill(victim: Player, killer: Player | null, weapon: number): void;
  onHurt(victim: Player, by: string): void;
  onSoaked(victim: Player, by: Player): void;
}

/** Превращает события симуляции в урон, снаряды, лужи и позор. */
export class Combat {
  private projectiles: Projectile[] = [];
  private nextId = 1;
  private taunts: { id: string; taunt: number; at: number }[] = [];
  private corpses: Corpse[] = [];
  private puddles: Puddle[] = [];

  constructor(private readonly h: CombatHost) {}

  clear() { this.projectiles = []; this.taunts = []; this.corpses = []; this.puddles = []; }
  /** Снаряды в полёте: их надо показать тому, кто только что вошёл. */
  get flying(): readonly Projectile[] { return this.projectiles; }

  private get live() { return this.h.state.phase === 'playing'; }

  private *foes(p: Player): Iterable<Player> {
    for (const t of this.h.state.players.values()) if (t.alive && t.team !== p.team) yield t;
  }
  private *others(p: Player): Iterable<Player> {
    for (const t of this.h.state.players.values()) if (t.alive && t !== p) yield t;
  }

  handle(p: Player, e: SimEvent) {
    const fx = (x: FxEvent) => this.h.fx(x);
    switch (e.k) {
      case 'fire': p.shieldT = 0; this.fire(p, WEAPONS[e.w], e); break;
      case 'swing': fx({ k: 'swing', id: p.id, w: e.w, heavy: e.heavy }); break;
      case 'meleeHit': p.shieldT = 0; this.melee(p, WEAPONS[e.w], e.heavy, e.yaw, e.pitch); break;
      case 'throw': p.shieldT = 0; fx({ k: 'throw', id: p.id, what: e.what }); this.launch(p, e.what, e.yaw, e.pitch); break;
      case 'peeTick': this.pee(p, e.yaw, e.pitch); break;
      case 'reload': fx({ k: 'reload', id: p.id, w: e.w }); break;
      case 'jump': fx({ k: 'jump', id: p.id }); break;
      case 'land': if (e.speed > 4) fx({ k: 'land', id: p.id, speed: e.speed }); break;
      case 'taunt':
        fx({ k: 'taunt', id: p.id, taunt: e.id, line: tauntLine(p.hero, e.id) });
        this.taunts.push({ id: p.id, taunt: e.id, at: this.h.tick + TAUNT_HIT_DELAY });
        break;
    }
  }

  tick() {
    this.stepProjectiles();
    this.corpses = this.corpses.filter((c) => c.until > this.h.tick);
    this.puddles = this.puddles.filter((c) => c.until > this.h.tick);
    for (let i = this.taunts.length - 1; i >= 0; i--) {
      const t = this.taunts[i];
      if (this.h.tick < t.at) continue;
      this.taunts.splice(i, 1);
      const p = this.h.state.players.get(t.id);
      if (p?.alive && p.taunt === t.taunt) this.mock(p, t.taunt);
    }
  }

  // ───────────── стрельба ─────────────

  private fire(p: Player, w: WeaponDef, e: Extract<SimEvent, { k: 'fire' }>) {
    const ex = p.x, ey = p.y + eyeHeight(p), ez = p.z;
    if (w.kind === 'projectile') {
      this.h.fx({ k: 'shot', id: p.id, w: w.id, hits: [] });
      this.launch(p, 'rocket', e.yaw, e.pitch, spreadDir(e.yaw, e.pitch, e.spread, e.seed, 0));
      return;
    }
    const view = this.h.viewOf(p);
    const stream = w.kind === 'stream';
    // Вода попадает и в своих: урона нет, зато смывает мочу.
    const targets = stream ? [...this.others(p)] : [...this.foes(p)];
    const hits: ShotHit[] = [];
    const total = new Map<Player, { dmg: number; head: boolean; p: V3; d: V3 }>();
    for (let i = 0; i < w.pellets; i++) {
      const d = spreadDir(e.yaw, e.pitch, e.spread, e.seed, i);
      const r = trace(this.h.world, targets, view, ex, ey, ez, d, w.range, w.id === W.RAIL, stream ? 0.22 : 0);
      const dv: V3 = [d.x, d.y, d.z];
      for (const g of r.glass) this.breakGlass(g.i, g.p, dv);
      for (const h of r.players) {
        const at: V3 = [ex + d.x * h.t, ey + d.y * h.t, ez + d.z * h.t];
        hits.push({ p: at, n: [-d.x, -d.y, -d.z], what: 'player', id: h.target.id, head: h.head });
        const fall = w.id === W.HALLU ? Math.max(0.3, 1 - Math.max(0, h.t - 7) / 22) : 1;
        // Пулемёт вдали слабее: на той дистанции хозяйка — рельса.
        const far = w.id === W.TOKEN ? 1 - Math.min(0.3, Math.max(0, h.t - 15) / 50) : 1;
        const dmg = w.damage * (h.head ? w.headMult : 1) * fall * far;
        const sum = total.get(h.target);
        if (sum) { sum.dmg += dmg; sum.head ||= h.head; } else total.set(h.target, { dmg, head: h.head, p: at, d: dv });
      }
      if (stream && r.players.length === 0 && r.normal && r.normal[1] > 0.5) this.puddle(r.end, 0.95, sec(8));
      if (!stream || r.players.length === 0) {
        hits.push({ p: r.end, n: r.normal ?? [0, 1, 0], what: r.normal ? 'world' : 'none' });
      }
    }
    // Струю клиенты рисуют по полю firing; отдельное событие на каждую каплю не нужно.
    if (!stream) this.h.fx({ k: 'shot', id: p.id, w: w.id, hits });
    for (const [t, s] of total) {
      if (stream) this.splash(t, p);
      const push = w.knockback * (w.pellets > 1 ? Math.min(6, s.dmg / 11) : 1);
      if (t.team !== p.team) {
        this.push(t, s.d, push, stream ? 0.02 : 0.12);
        this.damage(t, p, s.dmg, w.id, s.head, s.p, [s.d[0] * push, s.d[1] * push + 1.5, s.d[2] * push]);
      } else this.push(t, s.d, push * 0.4, 0);
    }
  }

  /** Облить водой: скользко, мокро, но чисто. */
  private splash(t: Player, by: Player) {
    const b = this.h.body(t.id);
    b.wet = Math.min(100, b.wet + 9);
    if (t.team !== by.team) t.wetT = Math.max(t.wetT, sec(1.3));
    if (b.pee > 0) {
      b.pee = Math.max(0, b.pee - 7);
      if (b.soaked && b.pee < 6) { b.soaked = false; b.pee = 0; this.h.fx({ k: 'washed', id: t.id }); }
    }
  }

  /** Лужа на полу: кто в неё наступит, поедет. Струя подливает в старую, а не плодит новые. */
  private puddle(p: V3, r: number, ticks: number) {
    for (const c of this.puddles) if (Math.hypot(c.x - p[0], c.z - p[2]) < c.r * 0.6 && Math.abs(c.y - p[1]) < 0.3) { c.until = this.h.tick + ticks; return; }
    if (this.puddles.length >= MAX_PUDDLES) this.puddles.shift();
    this.puddles.push({ x: p[0], y: p[1], z: p[2], r, until: this.h.tick + ticks });
  }

  /** Проверка скользкого пола под ногами, раз в тик на живого. */
  private slip(p: Player) {
    if (!p.grounded || p.frozen) return;
    for (const c of this.puddles) {
      if (Math.abs(c.y - p.y) > 0.25 || Math.hypot(c.x - p.x, c.z - p.z) > c.r) continue;
      if (p.wetT === 0 && Math.hypot(p.vx, p.vz) > 2.5) this.h.fx({ k: 'slip', id: p.id });
      p.wetT = Math.max(p.wetT, 20);
      return;
    }
  }

  // ───────────── моча ─────────────

  /** Струя — короткая навесная дуга из нескольких отрезков. */
  private pee(p: Player, yaw: number, pitch: number) {
    if (this.h.tick % 2) return; // тридцать проверок в секунду достаточно
    const view = this.h.viewOf(p);
    const d = lookDir(yaw, Math.min(0.9, pitch * 0.8 + 0.25));
    let x = p.x - Math.sin(yaw) * 0.25, y = p.y + (p.crouch ? 0.6 : 0.92), z = p.z - Math.cos(yaw) * 0.25;
    const speed = 7.6;
    let vx = d.x * speed + p.vx * 0.5, vy = d.y * speed, vz = d.z * speed + p.vz * 0.5;
    const h = 0.07;
    for (let i = 0; i < 12; i++) {
      const len = Math.hypot(vx, vy, vz) * h;
      const n = { x: (vx * h) / len, y: (vy * h) / len, z: (vz * h) / len };
      const wall = this.h.world.ray(x, y, z, n.x, n.y, n.z, len);
      const max = wall ? wall.t : len;
      let best: Player | null = null, bt = max;
      for (const t of this.others(p)) {
        const s = seenAt(view, t);
        const r = rayPlayer(x, y, z, n.x, n.y, n.z, bt, s.x, s.y, s.z, t.crouch, 0.16);
        if (r) { best = t; bt = r.t; }
      }
      if (best) { this.soak(best, p, [x + n.x * bt, y + n.y * bt, z + n.z * bt]); return; }
      if (wall) {
        const at: V3 = [x + n.x * wall.t, y + n.y * wall.t, z + n.z * wall.t];
        if (wall.ny > 0.5) this.puddle(at, 0.55, sec(6));
        this.peeOnCorpse(p, at);
        return;
      }
      x += vx * h; y += vy * h; z += vz * h; vy -= 15 * h;
    }
  }

  private peeOnCorpse(p: Player, at: V3) {
    for (const c of this.corpses) {
      if (c.peed || c.team === p.team || Math.hypot(c.x - at[0], c.y - at[1], c.z - at[2]) > 1.7) continue;
      c.peed = true; p.peed++;
      this.h.fx({ k: 'desecrate', id: c.id, by: p.id, how: 'pee' });
      return;
    }
  }

  private soak(t: Player, by: Player, at: V3) {
    if (t.shieldT > 0) return;
    const b = this.h.body(t.id), foe = t.team !== by.team;
    b.pee = Math.min(100, b.pee + (foe ? 150 : 70) * DT);
    if (foe && this.live) {
      t.slowT = Math.max(t.slowT, PEE.slowTicks);
      this.damage(t, by, PEE.damagePerSec * DT * 2, CAUSE.PEE, false, at, [0, 1, 0]);
    }
    if (b.pee >= 35 && !b.soaked) {
      b.soaked = true;
      this.h.fx({ k: 'soaked', id: t.id, by: by.id });
      this.h.onSoaked(t, by);
      if (foe && (b.peedUntil.get(by.id) ?? 0) < this.h.tick) { by.peed++; b.peedUntil.set(by.id, this.h.tick + CREDIT_TICKS); }
    }
  }

  // ───────────── ближний бой ─────────────

  private melee(p: Player, w: WeaponDef, heavy: boolean, yaw: number, pitch: number) {
    const m = w.melee;
    if (!m) throw new Error(`WEAPON_NOT_MELEE: ${w.key} не умеет бить вблизи`);
    const view = this.h.viewOf(p);
    const ex = p.x, ey = p.y + eyeHeight(p), ez = p.z;
    const d = lookDir(yaw, pitch), dv: V3 = [d.x, d.y, d.z];
    const found: { t: Player; dist: number; at: V3; head: boolean }[] = [];
    for (const t of this.foes(p)) {
      const s = seenAt(view, t);
      const cy = s.y + (t.crouch ? 0.8 : 1.15);
      const dx = s.x - ex, dy = cy - ey, dz = s.z - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > w.range + 0.45) continue;
      const cos = dist < 0.6 ? 1 : (dx * d.x + dy * d.y + dz * d.z) / dist;
      if (cos < 0.62 || !this.h.world.sees(ex, ey, ez, s.x, cy, s.z)) continue;
      const direct = rayPlayer(ex, ey, ez, d.x, d.y, d.z, w.range + 0.5, s.x, s.y, s.z, t.crouch);
      found.push({ t, dist, head: !!direct?.head, at: [s.x - (dx / dist) * 0.3, cy + (direct?.head ? 0.45 : 0.1), s.z - (dz / dist) * 0.3] });
    }
    found.sort((a, b) => a.dist - b.dist);
    if (!heavy) found.length = Math.min(found.length, 1);
    for (const f of found) {
      // Спиной к клавиатуре лучше не стоять.
      const back = -Math.sin(f.t.yaw) * d.x - Math.cos(f.t.yaw) * d.z > 0.55;
      const dmg = (heavy ? m.heavyDamage : w.damage) * (f.head ? w.headMult : 1) * (back ? 1.4 : 1);
      const k = heavy ? m.heavyKnockback : w.knockback;
      this.h.fx({ k: 'melee', id: p.id, w: w.id, heavy, hit: { p: f.at, n: [-d.x, 0, -d.z], what: 'player', id: f.t.id, head: f.head } });
      this.push(f.t, dv, k, heavy ? 0.45 : 0.25);
      this.damage(f.t, p, dmg, w.id, f.head, f.at, [d.x * k, 3 + k * 0.3, d.z * k]);
    }
    const r = this.h.world.ray(ex, ey, ez, d.x, d.y, d.z, w.range);
    if (r) {
      const at: V3 = [ex + d.x * r.t, ey + d.y * r.t, ez + d.z * r.t];
      const g = this.h.world.glassOf[r.box];
      if (g >= 0) this.breakGlass(g, at, dv);
      if (!found.length) this.h.fx({ k: 'melee', id: p.id, w: w.id, heavy, hit: { p: at, n: [r.nx, r.ny, r.nz], what: g >= 0 ? 'glass' : 'world' } });
    }
  }

  // ───────────── снаряды ─────────────

  private launch(p: Player, kind: ProjectileKind, yaw: number, pitch: number, dir?: { x: number; y: number; z: number }) {
    const pr = launch(kind, p.id, this.nextId++, p.x, p.y + eyeHeight(p), p.z, yaw, pitch, this.h.world, dir);
    this.projectiles.push(pr);
    this.h.fx({ k: 'proj', id: pr.id, kind, owner: p.id, p: [pr.x, pr.y, pr.z], v: [pr.vx, pr.vy, pr.vz] });
  }

  private stepProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const owner = this.h.state.players.get(pr.owner);
      const x = pr.x, y = pr.y, z = pr.z;
      const s = stepProjectile(pr, this.h.world, DT);
      let target: Player | undefined;
      let n: V3 = s.hit ? [s.hit.nx, s.hit.ny, s.hit.nz] : [0, 1, 0];
      if (pr.kind !== 'captcha') {
        const dx = pr.x - x, dy = pr.y - y, dz = pr.z - z, len = Math.hypot(dx, dy, dz);
        if (len > 1e-6) for (const t of this.h.state.players.values()) {
          if (!t.alive || t.id === pr.owner || (owner && t.team === owner.team)) continue;
          const r = rayPlayer(x, y, z, dx / len, dy / len, dz / len, len, t.x, t.y, t.z, t.crouch, 0.12);
          if (r) { target = t; pr.x = x + (dx / len) * r.t; pr.y = y + (dy / len) * r.t; pr.z = z + (dz / len) * r.t; n = [-dx / len, -dy / len, -dz / len]; break; }
        }
      }
      if (!target && !s.hit && !s.expired) continue;
      const box = s.hit ? this.h.world.glassOf[s.hit.box] : -1;
      if (box >= 0 && !target) {
        this.breakGlass(box, [pr.x, pr.y, pr.z], [pr.vx, pr.vy, pr.vz]);
        if (pr.kind === 'mug') continue; // кружка пролетает дальше
      }
      this.projectiles.splice(i, 1);
      this.h.fx({ k: 'projEnd', id: pr.id, kind: pr.kind, p: [pr.x, pr.y, pr.z], n, target: target?.id });
      this.detonate(pr, owner ?? null, target ?? null);
    }
  }

  private detonate(pr: Projectile, owner: Player | null, target: Player | null) {
    const at: V3 = [pr.x, pr.y, pr.z];
    if (pr.kind === 'mug') {
      if (!target || !owner) return;
      const sp = Math.hypot(pr.vx, pr.vz) || 1;
      const d: V3 = [pr.vx / sp, 0.1, pr.vz / sp];
      target.slowT = Math.max(target.slowT, sec(1.1));
      this.push(target, d, 5, 0.3);
      this.damage(target, owner, 38, CAUSE.MUG, false, at, [d[0] * 6, 3, d[2] * 6]);
      return;
    }
    if (pr.kind === 'captcha') {
      for (const t of this.h.state.players.values()) {
        if (!t.alive || t.shieldT > 0 || (owner && t.team === owner.team && t !== owner)) continue;
        const cy = t.y + eyeHeight(t);
        const dist = Math.hypot(t.x - pr.x, cy - pr.y, t.z - pr.z);
        if (dist > CAPTCHA_RADIUS || !this.h.world.sees(pr.x, pr.y + 0.1, pr.z, t.x, cy, t.z)) continue;
        const k = t === owner ? 0.5 : 1 - (dist / CAPTCHA_RADIUS) * 0.5;
        t.blindT = Math.max(t.blindT, Math.round(CAPTCHA_BLIND * k));
        this.h.fx({ k: 'blind', id: t.id, by: pr.owner, seconds: t.blindT * DT });
      }
      return;
    }
    const w = WEAPONS[W.DIFFUSER], splash = w.splash;
    if (!splash) throw new Error('WEAPON_NO_SPLASH: у Диффузора не задан взрыв');
    for (const g of this.h.world.glassBoxes) {
      const o = g * 6, b = this.h.world.b, i = this.h.world.glassOf[g];
      if (this.h.world.broken.has(i)) continue;
      const cx = (b[o] + b[o + 3]) / 2, cy = (b[o + 1] + b[o + 4]) / 2, cz = (b[o + 2] + b[o + 5]) / 2;
      const dx = cx - pr.x, dy = cy - pr.y, dz = cz - pr.z, dist = Math.hypot(dx, dy, dz);
      if (dist < splash.radius * 0.8) this.breakGlass(i, [cx, cy, cz], [dx, dy, dz]);
    }
    for (const t of this.h.state.players.values()) {
      if (!t.alive || (owner && t.team === owner.team && t !== owner)) continue;
      const cy = t.y + 0.9;
      const dx = t.x - pr.x, dy = cy - pr.y, dz = t.z - pr.z, dist = Math.hypot(dx, dy, dz);
      if (dist > splash.radius || (t !== target && !this.h.world.sees(pr.x, pr.y, pr.z, t.x, cy, t.z))) continue;
      const k = 1 - Math.max(0, dist - 0.6) / splash.radius;
      const inv = 1 / Math.max(0.3, dist);
      const d: V3 = [dx * inv, Math.max(0.35, dy * inv), dz * inv];
      this.push(t, d, w.knockback * k, 0.7);
      const dmg = (t === target ? w.damage + splash.damage * 0.5 : splash.damage * k) * (t === owner ? 0.45 : 1);
      this.damage(t, owner, dmg, w.id, false, at, [d[0] * 13 * k, 6 * k + 3, d[2] * 13 * k]);
    }
  }

  // ───────────── насмешки ─────────────

  /** Насмешка бьёт по нервам: живые враги рядом ловят тильт, свежая жертва осмеяна посмертно. */
  private mock(p: Player, taunt: number) {
    const ey = p.y + eyeHeight(p);
    for (const t of this.foes(p)) {
      const dist = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z);
      if (dist > 11 || t.shieldT > 0 || !this.h.world.sees(p.x, ey, p.z, t.x, t.y + eyeHeight(t), t.z)) continue;
      if (this.live) t.tiltT = Math.max(t.tiltT, TILT_TICKS);
      this.h.fx({ k: 'tilt', id: t.id, by: p.id, taunt });
      const b = this.h.body(t.id);
      if ((b.mockedUntil.get(p.id) ?? 0) < this.h.tick && this.live) { p.mocked++; b.mockedUntil.set(p.id, this.h.tick + CREDIT_TICKS); }
    }
    for (const c of this.corpses) {
      if (c.mocked || c.by !== p.id || Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) > 6) continue;
      c.mocked = true; p.mocked++;
      this.h.fx({ k: 'desecrate', id: c.id, by: p.id, how: 'taunt' });
    }
  }

  // ───────────── урон ─────────────

  private push(t: Player, d: V3, k: number, up: number) {
    if (t.shieldT > 0 || t.frozen || !this.live) return;
    t.vx += d[0] * k; t.vz += d[2] * k;
    t.vy += Math.max(0, d[1]) * k * 0.4 + k * up;
    if (k * up > 1) t.grounded = false;
  }

  damage(t: Player, by: Player | null, dmg: number, weapon: number, head: boolean, at: V3, impulse: V3) {
    if (!t.alive || t.shieldT > 0 || !this.live || dmg <= 0) return;
    const b = this.h.body(t.id);
    const before = Math.ceil(b.hp);
    b.hp -= dmg;
    const real = Math.min(dmg, dmg + b.hp);
    if (by && by !== t) {
      // Струи бьют долями единицы: копим точно, показываем округлённо.
      const own = this.h.body(by.id);
      own.dealt += real; by.damage = Math.round(own.dealt);
      const rec = b.hurtBy.get(by.id);
      if (rec) { rec.dmg += dmg; rec.tick = this.h.tick; } else b.hurtBy.set(by.id, { dmg, tick: this.h.tick });
    }
    // Насмешку прерывает боль, но не капли.
    if (dmg > 5 && weapon !== W.COOLER && t.taunt) { t.taunt = 0; t.tauntT = 0; }
    t.hp = Math.max(0, Math.ceil(b.hp));
    const shown = before - t.hp;
    if (shown > 0) {
      this.h.fx({ k: 'hurt', id: t.id, by: by?.id ?? '', dmg: shown, head, w: weapon, p: at });
      if (by) this.h.onHurt(t, by.id);
    }
    if (b.hp <= 0) this.kill(t, by, weapon, head, impulse);
  }

  kill(t: Player, by: Player | null, weapon: number, head: boolean, impulse: V3) {
    const b = this.h.body(t.id);
    const { state } = this.h;
    t.alive = false; t.hp = 0; t.deaths++; t.streak = 0;
    t.respawnAt = this.h.now() + this.h.rules.respawnMs;
    b.hp = 0;
    this.corpses.push({ id: t.id, by: by?.id ?? '', team: t.team, x: t.x, y: t.y, z: t.z, until: this.h.tick + CORPSE_TICKS, peed: false, mocked: false });
    const killer = by && by !== t ? by : null;
    let assist: string | undefined;
    if (killer) {
      killer.kills++; killer.streak = Math.min(255, killer.streak + 1);
      if (killer.team === 0) state.scoreA += this.h.rules.killScore; else state.scoreB += this.h.rules.killScore;
      let best = 25;
      for (const [id, r] of b.hurtBy) {
        if (id === killer.id || r.dmg < best || this.h.tick - r.tick > ASSIST_TICKS) continue;
        if (state.players.has(id)) { best = r.dmg; assist = id; }
      }
      if (assist) state.players.get(assist)!.assists++;
    }
    if (by === t) weapon = CAUSE.SELF;
    const line = killLine((killer ?? t).hero, t.name, killer ? weapon : CAUSE.SELF, head);
    this.h.fx({ k: 'kill', id: t.id, by: killer?.id ?? '', w: weapon, head, assist, streak: killer?.streak ?? 0, impulse, line });
    this.h.onKill(t, killer, weapon);
  }

  breakGlass(i: number, p: V3, d: V3) {
    if (this.h.world.broken.has(i)) return;
    this.h.world.broken.add(i);
    this.h.state.broken.set(String(i), true);
    this.h.fx({ k: 'glass', i, p, d });
  }

  /** Плавные статусы: моча сохнет, вода испаряется. Раз в тик на живого. */
  decay(p: Player) {
    this.slip(p);
    const b = this.h.body(p.id);
    if (b.pee > 0) { b.pee = Math.max(0, b.pee - 5 * DT); if (b.pee < 5) b.soaked = false; }
    if (b.wet > 0) b.wet = Math.max(0, b.wet - 9 * DT);
    const pee = Math.round(b.pee), wet = Math.round(b.wet);
    if (p.pee !== pee) p.pee = pee;
    if (p.wet !== wet) p.wet = wet;
    if (p.shieldT > 0) p.shieldT--;
    if (p.blindT > 0) p.blindT--;
    if (p.y < this.h.world.map.bounds.min[1]) this.kill(p, null, CAUSE.FALL, false, [0, 0, 0]);
  }

  heal(p: Player, hp: number) {
    const b = this.h.body(p.id);
    b.hp = Math.min(PLAYER.maxHp, b.hp + hp);
    p.hp = Math.ceil(b.hp);
  }
}
