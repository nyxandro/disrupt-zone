/** Общая жизнь технических мобов: появление, вздрагивание, оглушение, мокрота, гибель. Свои позы каждый рисует в pose и fall. */
import * as THREE from 'three';
import { MOB } from '../../../../shared/story/mobs';
import { ACT } from '../../../../shared/story/common';
import type { V3 } from '../../../../shared/protocol';
import type { LevelScene, MobFrame, MobView } from '../../contracts';
import { Spring, clamp01, damp, ease } from '../../../gfx/kit';
import { Rig, type RigGeo } from './rig';
import { setTechTime } from './skin';

const RED = '#ff2f40', GREEN = '#5dff6b';
const P = new THREE.Vector3();
const AWAY = 1e9;

export interface TechOptions {
  /** Радиус вокруг живого моба, за который не вылетит ни одна деталь: по нему решается, рисовать ли. */
  reach: number;
  /** Кубиков на метр при сборке и рассыпании. */
  block: number;
  /** Цвет огонька, когда моб сам по себе. */
  accent: string;
  /** Как сильно его качает от попаданий. */
  light: number;
}

export abstract class TechMob<B extends string> implements MobView {
  readonly root = new THREE.Group();
  protected readonly rig: Rig<B>;
  protected readonly b: Rig<B>['b'];
  /** Секунд с появления; много — значит, появился до нас. */
  protected born = AWAY;
  /** Секунд с гибели; -1 — жив. */
  protected dead = -1;
  protected deadFor = 0;
  protected act = -1;
  /** Секунд с начала действия; между снимками сервера идёт ровно. */
  protected at = 0;
  /** Плавные доли: оглушён, злится, свой, движется. */
  protected stun = 0; protected rage = 0; protected ally = 0; protected go = 0;
  /** Ржёт над лежащими: 0..1. */
  protected laugh = 0;
  /** Свои оси моба: вправо, вверх, вперёд, м/с. */
  protected vx = 0; protected vy = 0; protected vz = 0;
  /** Пройдено метров: по нему крутятся колёса и лапки. */
  protected way = 0;
  /** Попадание: наклоны, просадка и секунды с последнего удара. */
  protected readonly tiltX = new Spring(0, 150, 10); protected readonly tiltZ = new Spring(0, 150, 10);
  protected hurtAgo = AWAY;
  protected readonly seed: number;
  private readonly last = new THREE.Vector3(); private seen = false; private fun = 0;
  private readonly calm = new THREE.Color(); private readonly tone = new THREE.Color();
  private static count = 0;

  constructor(protected readonly scene: LevelScene, geo: RigGeo, protected readonly o: TechOptions) {
    this.seed = TechMob.count++;
    this.rig = new Rig<B>(geo, o.reach);
    this.b = this.rig.b;
    this.root.add(this.rig.mesh);
    this.rig.mat.u.uBlock.value = o.block;
    this.calm.set(o.accent); this.rig.mat.u.uAccent.value.copy(this.calm);
  }

  /** Поза на кадр: кости уже в исходном положении. */
  protected abstract pose(dt: number, t: number, f: MobFrame): void;
  /** Кадр гибели: k — доля прожитого ею времени. */
  protected abstract fall(dt: number, t: number, k: number): void;
  /** Начало гибели; вернуть её длину в секундах. Удар — в осях моба. */
  protected abstract drop(ix: number, iy: number, iz: number): number;
  /** Разовое действие со своим именем. */
  protected emote(_what: string, _p?: V3): void {}

  update(dt: number, t: number, f: MobFrame): void {
    setTechTime(t);
    const u = this.rig.mat.u;
    if (this.dead >= 0) {
      this.dead += dt;
      const k = clamp01(this.dead / this.deadFor);
      this.fall(dt, t, k);
      // Последняя четверть гибели — рассыпается на пиксели.
      u.uGone.value = clamp01((k - 0.74) / 0.24);
      if (u.uGone.value > 0.5) this.rig.mesh.castShadow = false;
      return;
    }
    this.follow(dt, f);
    this.rig.reset();
    this.pose(dt, t, f);
    if (this.born < 0.7) { const k = this.born / 0.6; u.uGone.value = 1 - clamp01(k); } else u.uGone.value = 0;
    this.tone.copy(this.calm);
    if (this.rage > 0.01) this.tone.lerp(P2.set(RED), this.rage);
    if (this.ally > 0.01) this.tone.lerp(P2.set(GREEN), this.ally);
    // У зависшего огонёк мигает, как у зависшего роутера.
    if (this.stun > 0.3) this.tone.multiplyScalar(Math.sin(t * 23 + this.seed) > 0.2 ? 1 : 0.12);
    u.uAccent.value.copy(this.tone);
  }

  private follow(dt: number, f: MobFrame): void {
    this.born += dt; this.hurtAgo += dt;
    if (f.act !== this.act) { this.act = f.act; this.at = f.actTime; if (f.act === ACT.SPAWN) this.born = Math.max(0, f.actTime); }
    else this.at = Math.abs(this.at + dt - f.actTime) > 0.12 ? f.actTime : this.at + dt;
    const on = (bit: number) => (f.flags & bit ? 1 : 0), u = this.rig.mat.u;
    this.stun = damp(this.stun, f.act === ACT.STUN || on(MOB.STUN) ? 1 : 0, 10, dt);
    this.rage = damp(this.rage, on(MOB.RAGE), 6, dt); this.ally = damp(this.ally, on(MOB.ALLY), 6, dt);
    u.uWet.value = damp(u.uWet.value, on(MOB.WET), 5, dt); u.uPee.value = damp(u.uPee.value, on(MOB.SOAKED), 5, dt); u.uFire.value = damp(u.uFire.value, on(MOB.FIRE), 5, dt);
    // Скорость в своих осях: по ней наклоны и направление шагов.
    if (this.seen && dt > 1e-4) {
      const dx = (f.x - this.last.x) / dt, dy = (f.y - this.last.y) / dt, dz = (f.z - this.last.z) / dt, c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      // Перенос к другой точке — не движение.
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 60) { this.vx = damp(this.vx, dx * c - dz * s, 14, dt); this.vy = damp(this.vy, dy, 22, dt); this.vz = damp(this.vz, -(dx * s + dz * c), 14, dt); }
    }
    this.seen = true; this.last.set(f.x, f.y, f.z);
    this.fun -= dt; this.laugh = damp(this.laugh, this.fun > 0 ? 1 : 0, 12, dt);
    this.go = damp(this.go, f.speed > 0.25 ? 1 : 0, 9, dt);
    this.way += f.speed * dt * (this.vz < -0.4 ? -1 : 1);
    this.tiltX.update(0, dt); this.tiltZ.update(0, dt);
  }

  play(what: string, p?: V3): void {
    if (what === 'spawn') { if (this.born > 1) this.born = 0; return; }
    if (what === 'laugh') this.fun = 1.5;
    if (what === 'short') { for (let i = 0; i < 7; i++) this.fizz(this.rig.list[(Math.random() * this.rig.list.length) | 0], 0.12, 99, 1); }
    if (what === 'hurt' || what === 'crit' || what === 'flinch' || what === 'offended') {
      this.hurtAgo = 0;
      const k = this.o.light * (what === 'hurt' ? 1 : 1.7);
      let side = (Math.random() - 0.5) * 2, back = 1;
      if (p) { const l = this.root.worldToLocal(P.set(p[0], p[1], p[2])), h = Math.hypot(l.x, l.z) || 1; side = l.x / h; back = -l.z / h; }
      this.tiltX.kick(back * 5 * k); this.tiltZ.kick(side * 5 * k);
      return;
    }
    this.emote(what, p);
  }
  flash(k: number): void { this.rig.mat.u.uFlash.value = k * 0.6; }

  die(impulse: V3): number {
    const c = Math.cos(this.root.rotation.y), s = Math.sin(this.root.rotation.y);
    this.dead = 0;
    // Обломки и падающие дроны улетают далеко от корня: границы для отсечения раздвигаем.
    this.rig.mesh.boundingSphere!.radius = 16;
    this.deadFor = this.drop(impulse[0] * c - impulse[2] * s, impulse[1], impulse[0] * s + impulse[2] * c);
    return this.deadFor;
  }
  dispose(): void { this.rig.dispose(); }

  /** Точка кости в мире. Общая переменная: читать сразу. */
  protected where(bone: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Vector3 { bone.updateWorldMatrix(true, false); return P.set(x, y, z).applyMatrix4(bone.matrixWorld); }
  /** Короткое замыкание: искры в случайной точке рядом с костью. */
  protected fizz(bone: THREE.Object3D, spread: number, rate: number, dt: number): void {
    if (Math.random() > rate * dt) return;
    const r = () => (Math.random() * 2 - 1) * spread;
    this.scene.fx.trail('bolt', this.where(bone, r(), r(), r()), 0.12);
  }
  /** Уровень пола под мобом в его осях: ноль, если он на нём стоит. */
  protected ground(): number { return 0.4 - this.floorUnder(this.where(this.root, 0, 0.4, 0), 8); }
  /** Гайки и мелочь, которые подхватит настоящая физика. */
  protected junk(kind: 'bolt' | 'token' | 'key' | 'paper', from: THREE.Object3D, n: number, up = 3): void { const p = this.where(from); this.scene.physics.debris(kind, [p.x, p.y, p.z], [0, up, 0], n); }
  /** Сколько метров до пола под точкой; пола рядом нет — вернёт max. */
  protected floorUnder(p: THREE.Vector3, max: number): number { const h = this.scene.world.ray(p.x, p.y, p.z, 0, -1, 0, max); return h ? h.t : max; }
  /** Появление: 0 → 1 с перелётом. */
  protected get rise(): number { return this.born > 0.75 ? 1 : ease.back(clamp01(this.born / 0.55)); }
  /** Взгляд на нашего игрока в осях моба: повороты вбок и вверх, ограниченные пределом. */
  protected look(f: MobFrame, height: number, limit: number): { yaw: number; pitch: number } {
    const dx = f.eye.x - f.x, dy = f.eye.y - f.y - height, dz = f.eye.z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
    const yaw = Math.atan2(-lx, -lz), k = Math.abs(yaw) > 1.7 ? 0 : 1;
    LOOK.yaw = Math.max(-limit, Math.min(limit, yaw)) * k; LOOK.pitch = Math.max(-limit, Math.min(limit, Math.atan2(dy, Math.hypot(lx, lz)))) * k;
    return LOOK;
  }
}
const LOOK = { yaw: 0, pitch: 0 }, P2 = new THREE.Color();
