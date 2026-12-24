/** Раненые: лежат и ждут помощи, встают, умирают, возвращаются. Здесь же — падения в пропасть и гибель всего отряда. */
import { DOWN, PLAYER, sec } from '../../shared/config';
import type { SpawnPoint } from '../../shared/maps/types';
import type { V3 } from '../../shared/protocol';
import { UseState, type Player } from '../../shared/schema';
import { GEAR } from '../../shared/sim/step';
import { CAUSE } from '../../shared/weapons';
import { resetForSpawn } from '../room/body';
import type { Crew, Member, StageHost } from './crew';
import { BLED, DOWNED, FELL, WIPED, line } from './lines';
import type { Machines } from './machines';
import { refill } from './supplies';

const HELP_SEC = 2.5;
const HELP_HP = 40;
/** Вдвоём поднимают быстрее. */
const HELP_PAIR = 1.7;
/** Одиночка без ботов: сколько лежит, прежде чем встать самому, и с каким здоровьем. */
const AUTO_SEC = 4;
const AUTO_HP = 50;
const WIPE_WAIT = sec(3);
const FALL_DAMAGE = 20;
const FALL_SHIELD = sec(1.2);
const UP_SHIELD = sec(1.5);
/** Насколько далеко от края должно быть место, чтобы вернуть туда упавшего. */
const EDGE = 0.75;
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Ключ хода помощи в story.uses: по нему клиент рисует шкалу над раненым. */
export const helpKey = (id: string) => `help:${id}`;

interface Parts {
  machines: Machines;
  /** Где появляются на этом отрезке: у каждого своя точка. */
  point(p: Player): SpawnPoint;
  /** Освободить руки: бросить груз и отпустить рычаг. */
  letGo(p: Player): void;
  jetpacks(): boolean;
}

export class Rescue {
  private wipeAt = 0;
  /** Страховка одиночки на этом отрезке уже потрачена. */
  private insured = false;

  constructor(private readonly h: StageHost, private readonly crew: Crew, private readonly parts: Parts) {}

  /** Весь отряд лежит, и ждать больше нечего: пора начинать отрезок заново. */
  get lost(): boolean { return this.wipeAt > 0 && this.h.tick >= this.wipeAt; }
  newSection() { this.wipeAt = 0; this.insured = false; }

  // ───────────── упал и встал ─────────────

  down(p: Player, by: string, said: string): boolean {
    const m = this.crew.of(p), b = this.h.body(p.id);
    b.hp = 1; p.hp = 1;
    if (m.down) return true;
    m.down = true; m.help = 0; m.downs++;
    p.downT = DOWN.ticks; p.taunt = 0; p.tauntT = 0;
    this.parts.letGo(p);
    const u = new UseState();
    u.live = true;
    this.h.state.story.uses.set(helpKey(p.id), u);
    this.h.fx({ k: 'down', id: p.id, by, line: said || line(DOWNED, p.name) });
    if (this.h.state.players.size === 1 && !this.insured) {
      this.insured = true; m.auto = true;
      this.h.announce('Сработала страховка', 'Полежи и вставай. Второй раз на этом участке не оплатят', 'warn');
    }
    return true;
  }

  private stand(p: Player, m: Member, hp: number, savers: readonly Player[]) {
    this.clean(p, m);
    const b = this.h.body(p.id);
    b.hp = hp; p.hp = hp; p.downT = 0; p.shieldT = Math.max(p.shieldT, UP_SHIELD);
    for (const s of savers) s.score.revived++;
    this.h.fx({ k: 'revived', id: p.id, by: savers[0]?.id ?? '' });
  }
  /** Больше не ранен: встал, умер или ушёл. */
  clean(p: Player, m = this.crew.of(p)) {
    m.down = false; m.auto = false; m.help = 0; m.helpers.length = 0;
    this.h.state.story.uses.delete(helpKey(p.id));
  }

  /** Появиться целым и с полными карманами. */
  appear(p: Player, at: SpawnPoint) {
    const m = this.crew.of(p), b = this.h.body(p.id);
    this.parts.letGo(p); this.clean(p, m);
    if (b.nextHero >= 0) { p.hero = b.nextHero; b.nextHero = -1; }
    resetForSpawn(p, b, at, this.h.rules.spawnShieldTicks, this.h.paused);
    p.clock = this.h.tick;
    if (m.jet || this.parts.jetpacks()) p.gear |= GEAR.JET;
    m.safe = [at.x, at.y, at.z];
    refill(this.h, p);
    this.h.fx({ k: 'spawn', id: p.id, p: [at.x, at.y, at.z], yaw: at.yaw });
  }
  /** Контрольная точка взята: лежащие встают, погибшие возвращаются, у всех всё полное. */
  freshen(p: Player) {
    const m = this.crew.of(p);
    if (!p.alive) { this.appear(p, this.place(p)); return; }
    if (m.down) this.stand(p, m, PLAYER.maxHp, []);
    refill(this.h, p);
  }

  /** Рядом с товарищем, который стоит на ногах; если таких нет — у контрольной точки. */
  place(p: Player): SpawnPoint {
    const mates = this.h.squad.filter((x) => x !== p), mate = mates.find((x) => !x.bot) ?? mates[0];
    if (!mate) return this.parts.point(p);
    const [x, y, z] = this.crew.of(mate).safe, { world } = this.h;
    for (let i = 0; i < 8; i++) {
      const a = mate.yaw + Math.PI + i * Math.PI / 4, px = x - Math.sin(a) * 1.1, pz = z - Math.cos(a) * 1.1;
      if (world.free(px, y + 0.05, pz, PLAYER.height) && this.firm(px, y, pz, 0.3) && this.roomy(p, px, y, pz)) return { x: px, y, z: pz, yaw: mate.yaw };
    }
    // Места, где товарищ стоял, могло уже не стать: остров унесло, плита исчезла. Тогда — к контрольной точке.
    return this.firm(x, y, z, 0.3) ? { x, y, z, yaw: mate.yaw } : this.parts.point(p);
  }

  /** Не стоит ли там уже кто-нибудь другой. */
  roomy(p: Player, x: number, y: number, z: number): boolean {
    for (const o of this.h.state.players.values()) if (o !== p && o.alive && Math.hypot(o.x - x, o.y - y, o.z - z) < 0.8) return false;
    return true;
  }

  // ───────────── пропасть ─────────────

  /** Есть ли пол под всеми четырьмя углами: место не на краю. */
  private firm(x: number, y: number, z: number, edge: number): boolean {
    const { world } = this.h;
    return CORNERS.every(([cx, cz]) => !world.free(x + cx * edge, y - 0.3, z + cz * edge, 0.28, 0.05));
  }
  private remember(p: Player, m: Member) {
    const { world } = this.h, { x, y, z } = p;
    if (!p.grounded || p.ride > 0 || world.standingOn(x, y, z, p.clock) >= 0 || !this.firm(x, y, z, EDGE)) return;
    if (world.pads.some(({ def }) => Math.abs(x - def.x) < def.hx + 0.5 && Math.abs(z - def.z) < def.hz + 0.5 && Math.abs(y - def.y) < 1)) return;
    if (this.parts.machines.risky(x, y, z)) return;
    m.safe = [x, y, z];
  }

  fell(p: Player) {
    const m = this.crew.of(p), { world } = this.h, [x, y, z] = m.safe;
    // Пока падал, на прежнем месте могли закрыться ворота или сломаться пол.
    const at = world.free(x, y + 0.05, z, PLAYER.height) && this.firm(x, y, z, 0.3) ? { x, y, z, yaw: p.yaw } : this.place(p);
    this.put(p, [at.x, at.y, at.z], at.yaw);
    if (m.down || this.h.paused || this.h.state.phase !== 'playing') return;
    m.falls++;
    this.h.combat.damage(p, null, FALL_DAMAGE, CAUSE.FALL, false, [at.x, at.y + 1, at.z], [0, 0, 0], '', line(FELL, p.name));
    p.shieldT = Math.max(p.shieldT, FALL_SHIELD);
  }
  /** Перенести со вспышкой; yaw — куда повернуть взгляд. */
  put(p: Player, at: V3, yaw?: number) {
    p.x = at[0]; p.y = at[1]; p.z = at[2];
    p.vx = p.vy = p.vz = 0; p.ride = 0; p.grounded = false; p.clock = this.h.tick;
    if (yaw !== undefined) this.h.fx({ k: 'spawn', id: p.id, p: at, yaw });
  }

  // ───────────── раз в тик ─────────────

  tick() {
    const { state: { players }, tick } = this.h;
    let hope = false, n = 0;
    for (const p of players.values()) {
      const m = this.crew.of(p);
      n++;
      if (!p.alive) { if (this.h.now() < p.respawnAt) continue; this.appear(p, this.place(p)); }
      else if (m.down) this.nurse(p, m);
      if (p.alive && (!m.down || m.auto)) hope = true;
      if (!m.down && (tick + n * 2) % 6 === 0) this.remember(p, m);
    }
    if (hope) this.wipeAt = 0;
    else if (this.wipeAt === 0) { this.wipeAt = tick + WIPE_WAIT; this.h.announce('Отряд сокращён', line(WIPED), 'lose'); }
  }

  /** Вернуть раненому тик, который отнял у него шаг: ему помогают или идёт кино. */
  hold(p: Player) { p.downT = Math.min(DOWN.ticks, p.downT + 1); }

  private nurse(p: Player, m: Member) {
    const n = m.helpers.length;
    if (m.auto) m.help += 1 / sec(AUTO_SEC);
    // Пока помогают, время не уходит.
    else if (n > 0) { m.help += (n > 1 ? HELP_PAIR : 1) / sec(HELP_SEC); this.hold(p); }
    else m.help = Math.max(0, m.help - 1 / sec(HELP_SEC * 2));
    const u = this.h.state.story.uses.get(helpKey(p.id));
    if (!u) throw new Error(`HELP_STATE_MISSING: у раненого ${p.id} нет шкалы помощи`);
    const k = Math.min(100, Math.round(m.help * 100));
    if (u.k !== k) u.k = k;
    if (u.by !== n) u.by = n;
    if (m.help >= 1) this.stand(p, m, m.auto ? AUTO_HP : HELP_HP, [...m.helpers]);
    else if (p.downT === 0) this.h.combat.kill(p, null, CAUSE.MOB, false, [0, 0, 0], line(BLED, p.name));
  }
}
