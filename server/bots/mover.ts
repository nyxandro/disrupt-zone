import { MOVE, PLAYER } from '../../shared/config';
import type { Player } from '../../shared/schema';
import { clamp, wrapAngle } from '../../shared/sim/math';
import { BTN } from '../../shared/sim/step';
import type { World } from '../../shared/sim/world';
import { yawTo } from './aim';
import type { Director } from './director';
import { DROP, JUMP, newPath, WALK, type Nav } from './nav';
import { chance, rint } from './skill';

const LOOKAHEAD = 26;
const EIGHTH = Math.PI / 4;
/** Восемь направлений клавиш против часовой стрелки от «вперёд». */
const KEYS = [
  BTN.FWD, BTN.FWD | BTN.LEFT, BTN.LEFT, BTN.LEFT | BTN.BACK, BTN.BACK, BTN.BACK | BTN.RIGHT, BTN.RIGHT, BTN.FWD | BTN.RIGHT,
];

/** Ноги бота: путь к узлу, срезание углов, прыжки по пути и выбирание из застреваний. */
export class Mover {
  goal = -1;
  /** Желаемое направление движения (единичное) или нули. */
  dx = 0; dz = 0;
  jump = false;
  arrived = false;
  /** Целое стекло поперёк пути: мозг должен его разбить. -1 — нет. */
  glass = -1;
  /** Точка, на которую стоит смотреть на ходу. */
  lookX = 0; lookY = 0; lookZ = 0;
  /** Сколько раз застрял за всё время. */
  stuckTotal = 0;
  /** Застреваний подряд: после третьего мозгу лучше придумать другую цель. */
  stuckRow = 0;

  private readonly nav: Nav;
  private readonly path = newPath();
  private at = 0;
  private dirty = false;
  private nextSearch = 0;
  private lost = 0;
  private avoid = -1;
  private readonly banned = new Set<number>();
  private glassSince = 0;
  private seed = rint(0, 1023);
  private anchorX = 0; private anchorZ = 0; private anchorTick = 0;
  /** Когда ноги шли последний раз. */
  private walked = 0;
  private wriggleUntil = 0; private wriggleX = 0; private wriggleZ = 0;
  private octant = 0;
  /** Сколько тиков давим кнопки почти без движения и сколько ещё держим соседний сектор (знак — сторона). */
  private pinned = 0; private lean = 0;
  private readonly phase: number;

  constructor(private readonly world: World, private readonly dir: Director, phase: number) {
    this.nav = dir.nav;
    this.phase = phase;
  }

  get moving(): boolean { return this.goal >= 0 && !this.arrived; }

  reset(): void {
    this.goal = -1; this.path.n = 0; this.at = 0; this.dirty = false; this.arrived = false; this.glass = -1;
    this.avoid = -1; this.banned.clear(); this.stuckRow = 0; this.anchorTick = 0; this.wriggleUntil = 0; this.lost = 0;
    this.nextSearch = 0; this.glassSince = 0; this.pinned = 0; this.lean = 0;
    this.seed = rint(0, 1023);
  }

  stop(): void { this.goal = -1; this.path.n = 0; this.arrived = false; this.glass = -1; }

  /** Идти к узлу. Небольшое смещение той же цели путь не сбрасывает. */
  go(node: number, tick: number, slack = 0.8): void {
    if (node < 0 || (node === this.goal && (this.path.n > 0 || this.dirty))) return;
    const { x, y, z } = this.nav;
    const near = this.goal >= 0 && !this.arrived && this.path.n > 0
      && Math.hypot(x[node] - x[this.goal], z[node] - z[this.goal]) < slack && Math.abs(y[node] - y[this.goal]) < 0.8;
    if (near) return;
    this.goal = node; this.arrived = false; this.dirty = true;
    if (this.path.n === 0) this.nextSearch = Math.min(this.nextSearch, tick);
  }

  /** Личный вкус к дорогам: перебросить, чтобы следующий путь был другим. */
  reroute(): void { this.seed = rint(0, 1023); if (this.goal >= 0) this.dirty = true; }

  update(self: Player, tick: number): void {
    this.dx = this.dz = 0; this.jump = false; this.glass = -1;
    // Стоял по своей воле, а не упёрся: отсчёт застревания заново.
    if (tick - this.walked > 2) this.anchorTick = 0;
    this.walked = tick;
    if (this.goal < 0) return;
    if (this.dirty && tick >= this.nextSearch && (self.grounded || this.path.n === 0) && this.dir.takeSearch()) this.search(self, tick);
    const p = this.path, nav = this.nav;
    if (p.n === 0) return;
    if (this.at >= p.n) { this.finish(tick); return; }

    // Дошли до текущей точки?
    for (let guard = 0; guard < 3 && this.at < p.n; guard++) {
      const n = p.node[this.at], kind = p.kind[this.at];
      const d = Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z), dy = nav.y[n] - self.y;
      const last = this.at === p.n - 1;
      const ok = kind === JUMP ? d < 0.45 && dy < 0.1 && dy > -1.3
        : kind === DROP ? d < 1 && Math.abs(dy) < 0.7
          : d < (last ? 0.45 : 0.36) && Math.abs(dy) < 1;
      if (!ok) break;
      this.at++;
      this.lost = 0;
      if (this.at < p.n) this.extend(self);
    }
    if (this.at >= p.n) { this.finish(tick); return; }
    if ((tick + this.phase) % 9 === 0 && self.grounded && !this.extend(self) && ++this.lost > 3) { this.dirty = true; this.lost = 0; }

    const n = p.node[this.at], tx = nav.x[n], ty = nav.y[n], tz = nav.z[n];
    let mx = tx - self.x, mz = tz - self.z;
    const d = Math.hypot(mx, mz);
    const gl = p.glass[this.at];
    if (gl >= 0 && !this.world.broken.has(gl)) {
      if (this.glassSince === 0) this.glassSince = tick;
      // Стекло не поддаётся (например, кончились патроны) — считаем его стеной.
      if (tick - this.glassSince > 150) { this.banned.add(gl); this.dirty = true; this.glassSince = 0; }
      this.glass = gl;
      this.anchorTick = tick;
      return;
    }
    this.glassSince = 0;
    if (!self.grounded) {
      // В воздухе целимся в точку, а не давим в её сторону: иначе перелетим через стол.
      const k = Math.min(1, d / 0.9) * MOVE.run / Math.max(d, 1e-3);
      mx = mx * k - self.vx; mz = mz * k - self.vz;
      if (Math.hypot(mx, mz) < 0.7) { mx = mz = 0; }
    } else if (p.kind[this.at] === JUMP && ty - self.y > 0.3 && d < 1.05) this.jump = true;
    const l = Math.hypot(mx, mz);
    if (l > 1e-3) { this.dx = mx / l; this.dz = mz / l; }
    this.unstick(self, tick);

    const ahead = p.node[Math.min(p.n - 1, this.at + 5)];
    const far = Math.hypot(nav.x[ahead] - self.x, nav.z[ahead] - self.z) > 1.2 ? ahead : n;
    this.lookX = nav.x[far]; this.lookY = nav.y[far] + PLAYER.eye - 0.12; this.lookZ = nav.z[far];
  }

  /** Спрятался: точка пройденной дороги, до которой отсюда ещё видно, — край, из-за которого придут. false — дороги не осталось. */
  back(self: Player): boolean {
    const p = this.path, nav = this.nav, eye = self.y + PLAYER.eye;
    let from = -1;
    for (let i = p.n - 1; i >= 0; i -= 2) {
      const n = p.node[i];
      if (!this.world.sees(self.x, eye, self.z, nav.x[n], nav.y[n] + PLAYER.eye, nav.z[n])) break;
      if (Math.hypot(nav.x[n] - self.x, nav.z[n] - self.z) > 1) from = n;
    }
    if (from < 0) return false;
    this.lookX = nav.x[from]; this.lookY = nav.y[from] + PLAYER.eye - 0.12; this.lookZ = nav.z[from];
    return true;
  }

  private finish(tick: number): void {
    if (this.path.complete) { this.arrived = true; this.stuckRow = 0; } else {
      // Путь был неполный: продолжаем с нового места.
      this.dirty = true;
      this.nextSearch = Math.max(this.nextSearch, tick + 5);
      this.path.n = 0;
    }
  }

  private search(self: Player, tick: number): void {
    const { nav } = this;
    // Сперва узел общей сети: тупиковый рядом (узкая планка, крышка шкафа) никуда не ведёт.
    let from = nav.nodeAt(self.x, self.y, self.z, 2);
    if (from < 0) from = nav.nodeAt(self.x, self.y, self.z, 4, false);
    this.nextSearch = tick + 24;
    if (from < 0) { this.goal = -1; this.path.n = 0; this.stuckRow = 3; return; }
    const ok = nav.search(from, this.goal, this.seed, this.avoid, this.world.broken, this.banned, this.path);
    this.dirty = false; this.avoid = -1; this.at = 0; this.lost = 0;
    if (!ok) { this.goal = -1; this.path.n = 0; this.stuckRow = 3; return; }
    this.extend(self);
  }

  /** Срезаем: ищем самую дальнюю точку пути, до которой можно идти по прямой. false — прямой нет даже до ближайшей. */
  private extend(self: Player): boolean {
    const p = this.path, nav = this.nav, probe = nav.probe, broken = this.world.broken;
    if (p.kind[this.at] !== WALK) return true;
    const lim = Math.min(p.n - 1, this.at + LOOKAHEAD);
    let last = this.at;
    while (last < lim && p.kind[last + 1] === WALK && (p.glass[last + 1] < 0 || broken.has(p.glass[last + 1]))) last++;
    for (let k = last; ; k = this.at + ((k - this.at) >> 1)) {
      const n = p.node[k];
      if (probe.trace(self.x, self.y, self.z, nav.x[n], nav.z[n], broken, 0.16) && !probe.fell && Math.abs(probe.endY - nav.y[n]) < 0.3) {
        this.at = k;
        return true;
      }
      if (k === this.at) return false;
    }
  }

  /** Полсекунды давим кнопки, а с места не сдвинулись — прыгаем и ёрзаем, потом меняем дорогу. */
  private unstick(self: Player, tick: number): void {
    if (tick < this.wriggleUntil) { this.dx = this.wriggleX; this.dz = this.wriggleZ; return; }
    if (this.anchorTick === 0 || tick - this.anchorTick > 90 || Math.hypot(self.x - this.anchorX, self.z - this.anchorZ) > 0.6) {
      this.anchorX = self.x; this.anchorZ = self.z; this.anchorTick = tick;
      return;
    }
    if (self.frozen || self.taunt) { this.anchorTick = tick; return; }
    if (tick - this.anchorTick < 34) return;
    this.anchorTick = tick;
    this.stuckTotal++; this.stuckRow++;
    this.jump = true;
    const side = chance(0.5) ? 1 : -1;
    this.wriggleX = -this.dz * side; this.wriggleZ = this.dx * side;
    this.wriggleUntil = tick + rint(10, 20);
    if (this.stuckRow >= 2 && this.at < this.path.n) {
      this.avoid = this.path.node[this.at];
      this.reroute();
      this.nextSearch = Math.min(this.nextSearch, this.wriggleUntil);
    }
  }

  /**
   * Клавиши, которые при таком взгляде двигают ближе всего к направлению. Сторон всего восемь,
   * поэтому бот, занятый врагом, порой упирается в косяк: тогда ненадолго берём соседнюю сторону.
   */
  keys(mx: number, mz: number, yaw: number, speed: number): number {
    if (mx === 0 && mz === 0) { this.pinned = 0; this.lean = 0; return 0; }
    const rel = wrapAngle(yawTo(mx, mz) - yaw);
    // Небольшая вязкость, чтобы клавиши не дребезжали на границе секторов.
    if (Math.abs(wrapAngle(rel - this.octant * EIGHTH)) > EIGHTH * 0.62) this.octant = Math.round(rel / EIGHTH) & 7;
    this.pinned = speed < MOVE.run * 0.26 ? this.pinned + 1 : Math.max(0, this.pinned - 1);
    if (this.pinned > 14) { this.pinned = 0; this.lean = Math.sin(rel - this.octant * EIGHTH) > 0 ? 16 : -16; }
    if (this.lean === 0) return KEYS[this.octant];
    const side = Math.sign(this.lean);
    this.lean -= side;
    return KEYS[(this.octant + side) & 7];
  }
}

/**
 * Взгляд, ближайший к желаемому, при котором направление движения точно совпадает
 * с одной из восьми сторон: бот идёт ровно по пути, а смотрит почти куда хотел.
 */
export function snapYaw(moveYaw: number, lookYaw: number): number {
  const rel = clamp(wrapAngle(lookYaw - moveYaw), -EIGHTH * 2, EIGHTH * 2);
  return wrapAngle(moveYaw + Math.round(rel / EIGHTH) * EIGHTH);
}
