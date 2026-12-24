/** Камера прохождения: езда по тросам, полёты, лёжа у пола, глазами товарища и пролёты по сценарию. */
import * as THREE from 'three';
import { MOVE } from '../../shared/config';
import type { StoryEvent, V3 } from '../../shared/protocol';
import { BTN, jetting, type SimPlayer } from '../../shared/sim/step';
import { Spring, clamp01, damp } from '../gfx/kit';
import type { Arena } from '../game/arena';
import type { Avatar } from '../game/players';

/** Въезд в пролёт и возврат к игроку, с; угол обзора в пролёте. */
const FADE_IN = 0.55, FADE_OUT = 0.9, FILM_FOV = 58;
/** Сколько смотрим на собственное тело, прежде чем перейти к товарищу, с. */
const MOURN = 1.9;
const MATE_BACK = 3.3, MATE_UP = 0.75;

/** Время — настоящее, а не по кадрам: на слабом компьютере пролёт не должен затягиваться дольше серверного. */
interface Film { from: V3; to: V3; look: V3; start: number; dur: number }
/** Что прохождение добавляет к взгляду из глаз. */
export interface Tweak { /** Насколько ниже глаза, м. */ drop: number; roll: number; fov: number }

const smooth = (k: number) => k * k * (3 - 2 * k);
const v = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();

export class StoryCamera {
  readonly tweak: Tweak = { drop: 0, roll: 0, fov: 0 };
  private film: Film | null = null;
  /** 0 — глаза игрока, 1 — камера сценария. */
  private weight = 0;
  private readonly at = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  // Езда.
  private heading = 0;
  private lean = 0;
  private wasRiding = false;
  private readonly punch = new Spring(0, 60, 9);
  // Глазами товарища.
  private deadFor = 0;
  private mate: Avatar | null = null;
  private mateYaw = 0;
  private mateK = 0;
  private readonly mateAt = new THREE.Vector3();
  private clicked = false;

  constructor(private readonly a: Arena) {}

  /** Идёт пролёт: управление молчит, руки спрятаны. */
  get playing(): boolean { return this.film !== null; }
  /** Камера не в глазах: своего героя пора показать. */
  get outside(): boolean { return this.weight > 0.12 || this.mateK > 0; }

  play(e: Extract<StoryEvent, { k: 'cinema' }>): void {
    this.film = { from: e.from, to: e.to, look: e.look, start: performance.now(), dur: Math.max(0.5, e.seconds) };
    this.a.parts.input.still = true;
    this.a.parts.ui.cinema({ title: e.title, sub: e.sub });
  }
  /** Подбросило: обзор распахивается. */
  launch(): void { this.punch.kick(150); }

  /** Поправки к взгляду из глаз; зовётся до расчёта камеры. */
  feel(dt: number, s: SimPlayer, t: number): Tweak {
    const { tweak } = this, speed = Math.hypot(s.vx, s.vy, s.vz), riding = s.ride > 0, down = s.alive && s.downT > 0;
    let roll = 0, fov = 0, drop = 0;
    if (riding) {
      const h = Math.atan2(-s.vx, -s.vz);
      if (!this.wasRiding) this.heading = h;
      // Трос — ломаная: направление догоняем плавно, а в поворот ложимся тем сильнее, чем больше отстали.
      const turn = Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading));
      this.heading += turn * (1 - Math.exp(-3.5 * dt));
      this.lean = damp(this.lean, Math.max(-0.34, Math.min(0.34, turn * 1.1)), 8, dt);
      // Крен виден целиком, когда смотришь вперёд, и переворачивается, когда едешь спиной.
      roll = this.lean * Math.cos(this.a.parts.input.yaw - h) + Math.sin(t * 2.3) * 0.012;
      fov = 5 + Math.min(12, speed * 0.7);
    } else {
      this.lean = damp(this.lean, 0, 6, dt); roll = this.lean;
      if (!s.grounded && speed > 9) fov = Math.min(12, (speed - 9) * 1.1);
      if (jetting(s)) fov += 4;
    }
    this.wasRiding = riding;
    if (down) { drop = 0.66; roll = 0.24 + Math.sin(t * 1.3) * 0.03; fov = -6; }
    this.punch.update(0, dt);
    tweak.drop = damp(tweak.drop, drop, down ? 6 : 9, dt);
    tweak.roll = damp(tweak.roll, roll, 7, dt);
    tweak.fov = damp(tweak.fov, fov, 5, dt);
    return tweak;
  }

  /** Последнее слово: камера уже стоит в глазах (или за спиной), здесь её уводит сценарий. */
  apply(dt: number, cam: THREE.PerspectiveCamera): void {
    cam.fov += this.punch.x;
    this.spectate(dt, cam);
    const { film } = this;
    if (film) {
      const t = (performance.now() - film.start) / 1000, k = smooth(clamp01(t / film.dur));
      this.at.set(film.from[0] + (film.to[0] - film.from[0]) * k, film.from[1] + (film.to[1] - film.from[1]) * k, film.from[2] + (film.to[2] - film.from[2]) * k);
      this.turn.setFromRotationMatrix(m.lookAt(this.at, look.set(...film.look), up));
      this.weight = Math.min(1, this.weight + dt / FADE_IN);
      if (t >= film.dur) this.stop();
    } else this.weight = Math.max(0, this.weight - dt / FADE_OUT);
    if (this.weight > 0) {
      const k = smooth(this.weight);
      cam.position.lerp(this.at, k); cam.quaternion.slerp(this.turn, k);
      cam.fov += (FILM_FOV - cam.fov) * k;
    }
    cam.updateProjectionMatrix();
  }

  private stop(): void {
    this.film = null;
    this.a.parts.input.still = false;
    this.a.parts.ui.cinema(null);
  }

  /** Погибший ждёт возрождения и смотрит из-за плеча товарища; щелчок — к следующему. */
  private spectate(dt: number, cam: THREE.PerspectiveCamera): void {
    const { a } = this, s = a.session.sim;
    if (s.alive) { this.deadFor = 0; this.mateK = 0; this.mate = null; return; }
    this.deadFor += dt;
    if (this.deadFor < MOURN) return;
    const mates = [...a.avatars.values()].filter((x) => x.p !== a.session.self && x.p.alive && x.ready);
    const fire = a.parts.input.holds(BTN.FIRE), next = fire && !this.clicked;
    this.clicked = fire;
    if (!this.mate || !mates.includes(this.mate) || next) {
      const i = this.mate ? mates.indexOf(this.mate) : -1;
      this.mate = mates[(i + 1) % Math.max(1, mates.length)] ?? null;
      if (this.mate) this.mateYaw = this.mate.frame.yaw;
    }
    if (!this.mate) { this.mateK = 0; return; }
    const f = this.mate.frame, { world } = a.parts;
    this.mateYaw += Math.atan2(Math.sin(f.yaw - this.mateYaw), Math.cos(f.yaw - this.mateYaw)) * Math.min(1, dt * 5);
    look.set(f.x, f.y + (f.crouch ? 0.9 : 1.45), f.z);
    v.set(Math.sin(this.mateYaw) * MATE_BACK, MATE_UP, Math.cos(this.mateYaw) * MATE_BACK);
    const len = v.length(); v.divideScalar(len);
    const wall = world.ray(look.x, look.y, look.z, v.x, v.y, v.z, len + 0.25);
    v.multiplyScalar(wall ? Math.max(0.3, wall.t - 0.25) : len).add(look);
    if (this.mateK === 0) this.mateAt.copy(cam.position);
    this.mateAt.lerp(v, 1 - Math.exp(-dt * 9));
    this.mateK = Math.min(1, this.mateK + dt / 0.6);
    look.y += 0.15;
    q.setFromRotationMatrix(m.lookAt(this.mateAt, look, up));
    cam.position.copy(this.mateAt); cam.quaternion.slerp(q, smooth(this.mateK));
  }

  /** Отрезок начинается заново: никаких пролётов. */
  reset(): void { if (this.film) this.stop(); this.punch.x = this.punch.v = 0; }
  dispose(): void { this.reset(); this.a.parts.input.still = false; }
}
/** Свист в ушах: 0 — стоим, 1 — летим во весь опор. */
export const rush = (s: SimPlayer) => clamp01((Math.hypot(s.vx, s.vy, s.vz) - MOVE.sprint * 1.3) / 12);
