import * as THREE from 'three';
import { TICK_RATE } from '../../shared/config';
import type { HeroId } from '../../shared/heroes';
import type { V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { World } from '../../shared/sim/world';
import { TAUNTS } from '../../shared/taunts';
import { WEAPONS } from '../../shared/weapons';
import type { TeamId } from '../../shared/config';
import type { AudioEngine, CharacterFrame, CharacterView, CreateCharacter, Fx, Physics } from '../contracts';

export interface Pose { x: number; y: number; z: number; yaw: number; pitch: number }

export const reloadProgress = (weapon: number, reloadT: number) => (reloadT > 0 ? 1 - reloadT / WEAPONS[weapon].reload : -1);
export const drawProgress = (weapon: number, drawT: number) => (drawT > 0 ? 1 - drawT / WEAPONS[weapon].draw : -1);

const blankFrame = (): CharacterFrame => ({
  x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, grounded: true, crouch: false, alive: false, weapon: 0,
  firing: false, peeing: false, zoom: false, reload: -1, draw: -1, taunt: 0, tauntTime: 0,
  pee: 0, wet: 0, tilt: false, blind: false, boost: false, slow: false, shield: false, frozen: false,
});

/** Живой голос → рот: шёпот едва шевелит губами, обычная речь уже распахивает. Шире, чем в жизни, зато смешно. */
const gape = (level: number) => Math.min(1, Math.max(0, (level - 0.25) * 1.9));

/** Игрок глазами остальных: модель, шаги, струи и ауры. Для себя используется на экране смерти и в насмешках. */
export class Avatar {
  view: CharacterView;
  readonly frame = blankFrame();
  readonly hose = new THREE.Vector3();
  readonly dir = new THREE.Vector3();
  readonly top = new THREE.Vector3();
  private stride = 0;
  private wasAlive = false;
  /** Герой хотя бы раз показан живым: до этого у него нет ни позы, ни оружия в руках. */
  ready = false;
  /** Запоминается при попаданиях: с какой силой улетит кукла. */
  impulse: V3 = [0, 0, 0];
  /** Для ников: видна ли голова врага, проверяется не каждый кадр. */
  seen = false;
  seenAt = 0;
  /** Едет по тросу, вися под ним, а не стоя сверху. */
  hangs = false;
  private hero: number;
  private team: number;

  constructor(readonly p: Player, private readonly scene: THREE.Scene, private readonly create: CreateCharacter) {
    this.hero = p.hero; this.team = p.team;
    this.view = create(p.hero as HeroId, p.team as TeamId);
    scene.add(this.view.rig.root);
  }

  /** Сменили героя или команду — модель пересобирается. */
  private refresh(physics: Physics) {
    // Мёртвому модель не меняем: посреди падения встал бы новый целёхонький герой.
    if (!this.p.alive || (this.hero === this.p.hero && this.team === this.p.team)) return;
    physics.release(this.p.id);
    this.scene.remove(this.view.rig.root);
    this.view.dispose();
    this.hero = this.p.hero; this.team = this.p.team;
    this.view = this.create(this.p.hero as HeroId, this.p.team as TeamId);
    this.scene.add(this.view.rig.root);
    this.wasAlive = false; this.ready = false;
  }

  private peekAt = 0;
  private lastPeek = 0;
  /** Героя не видно из-за стен: модель не рисуем вовсе. */
  behind = false;
  private shaded = false;

  /**
   * Что можно не рисовать. Точки берём шире тела, чтобы герой появлялся чуть раньше, чем выйдет из-за угла,
   * а прячем только после полусекунды полной невидимости.
   */
  cull(t: number, eye: THREE.Vector3, world: World, sun: THREE.Vector3) {
    if (t < this.peekAt) return;
    this.peekAt = t + 0.055 + Math.random() * 0.02;
    const f = this.frame, dx = f.x - eye.x, dz = f.z - eye.z, d = Math.hypot(dx, dz) || 1, sx = (-dz / d) * 0.75, sz = (dx / d) * 0.75;
    const see = (k: number, y: number) => world.sees(eye.x, eye.y, eye.z, f.x + sx * k, f.y + y, f.z + sz * k);
    if (d < 3 || see(0, 1.6) || see(0, 0.9) || see(1, 1.3) || see(-1, 1.3) || see(0, 0.25) || see(0, 2.1)) this.lastPeek = t;
    this.behind = f.alive && t - this.lastPeek > 0.5;
    if (this.behind) return;
    const open = (y: number) => underSun(world, f.x, f.y + y, f.z, sun);
    const shaded = f.alive && !open(1.7) && !open(0.3);
    if (shaded !== this.shaded) { this.shaded = shaded; this.view.rig.root.traverse((o) => { if (shaded ? o.castShadow : o.userData.casts) { o.userData.casts = true; o.castShadow = !shaded; } }); }
  }

  update(dt: number, t: number, pose: Pose, visible: boolean, src: Player, fx: Fx, audio: AudioEngine, physics: Physics, own = false) {
    this.refresh(physics);
    const f = this.frame, p = this.p;
    f.x = pose.x; f.y = pose.y; f.z = pose.z; f.yaw = pose.yaw; f.pitch = pose.pitch;
    f.vx = src.vx; f.vy = src.vy; f.vz = src.vz;
    f.grounded = src.grounded; f.crouch = src.crouch; f.alive = p.alive; f.weapon = src.weapon;
    f.firing = src.firing; f.peeing = src.peeing; f.zoom = src.zoom;
    f.reload = reloadProgress(src.weapon, src.reloadT); f.draw = drawProgress(src.weapon, src.drawT);
    f.taunt = src.taunt;
    f.tauntTime = src.taunt ? (TAUNTS[src.taunt - 1].ticks - src.tauntT) / TICK_RATE : 0;
    f.pee = p.pee / 100; f.wet = p.wet / 100;
    f.tilt = src.tiltT > 0; f.blind = p.blindT > 0; f.boost = src.boostT > 0; f.slow = src.slowT > 0; f.shield = p.shieldT > 0; f.frozen = src.frozen;
    // Прохождение: едущий по тросу стоит в стойке или висит, поджав ноги; раненый ползёт на животе с поднятой головой (лежачим его делает story/gear).
    if (src.ride > 0) { f.vx = f.vy = f.vz = 0; f.grounded = !this.hangs; f.crouch = false; }
    else if (p.alive && src.downT > 0) { f.crouch = false; f.pitch = 0.9; f.zoom = false; }

    if (this.wasAlive && !p.alive) physics.ragdoll(p.id, this.view.rig, [f.vx, f.vy, f.vz], this.impulse);
    if (!this.wasAlive && p.alive) { physics.release(p.id); this.view.play({ k: 'spawn' }); this.impulse = [0, 0, 0]; }
    this.wasAlive = p.alive;

    if (p.alive) this.ready = true;
    // Кто был мёртв ещё до нашего прихода, тому не с чего падать: просто прячем до возрождения.
    this.view.rig.root.visible = visible && this.ready && !(this.behind && !own);
    this.view.update(dt, t, f);
    this.view.headTop(this.top);
    if (!p.alive) return;

    const at: V3 = [f.x, f.y, f.z];
    const speed = Math.hypot(f.vx, f.vz);
    if (f.grounded && speed > 1) {
      this.stride += speed * dt;
      if (this.stride > (f.crouch ? 0.65 : 1.05)) {
        this.stride = 0;
        audio.play('step', { at: own ? undefined : at, vol: f.crouch ? 0.12 : own ? 0.25 : 0.55 });
      }
    }
    if (visible) {
      if (f.tilt) fx.aura('tilt', this.top, dt);
      if (f.boost) fx.aura('boost', this.top, dt);
      if (f.blind) fx.aura('blind', this.top, dt);
      if (f.shield) fx.aura('shield', this.top, dt);
      if (f.wet > 0.15) fx.aura('wet', this.top, dt);
      if (f.pee > 0.15) fx.aura('pee', this.top, dt);
    }
    if (f.peeing) {
      if (visible) this.view.hose(this.hose); else this.hose.set(f.x - Math.sin(f.yaw) * 0.25, f.y + (f.crouch ? 0.6 : 0.92), f.z - Math.cos(f.yaw) * 0.25);
      peeDir(f.yaw, f.pitch, this.dir);
      fx.stream('pee', this.hose, this.dir, dt);
      audio.loop('pee', p.id, { at: own ? undefined : at, vol: own ? 0.5 : 0.8 });
    }
  }

  /** Громкость живого голоса, 0..1; звать каждый кадр до update, пока человек говорит. */
  speak(level: number) { this.view.voice(gape(level)); }

  dispose(physics: Physics) {
    physics.release(this.p.id);
    this.scene.remove(this.view.rig.root);
    this.view.dispose();
  }
}

/** Доходит ли до точки солнце. Окна и фонари крыши свет пропускают. */
export function underSun(world: World, x: number, y: number, z: number, sun: THREE.Vector3): boolean {
  for (let i = 0; i < 4; i++) {
    const h = world.ray(x, y, z, sun.x, sun.y, sun.z, 60, true);
    if (!h) return true;
    if (world.map.boxes[h.box]?.mat !== 'window') return false;
    const k = h.t + 0.5;
    x += sun.x * k; y += sun.y * k; z += sun.z * k;
  }
  return false;
}

/** То же направление, по которому сервер считает дугу. */
export function peeDir(yaw: number, pitch: number, out: THREE.Vector3): THREE.Vector3 {
  const p = Math.min(0.9, pitch * 0.8 + 0.25), c = Math.cos(p);
  return out.set(-Math.sin(yaw) * c, Math.sin(p), -Math.cos(yaw) * c);
}
