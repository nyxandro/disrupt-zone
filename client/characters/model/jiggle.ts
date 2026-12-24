/**
 * Вторичное движение: кончик детали живёт в мире отдельной точкой на пружине и догоняет своё место.
 * Работает от любого движения тела — бега, прыжка, танца, — не зная о нём.
 */
import * as THREE from 'three';

export interface JiggleSpec {
  bone: string;
  /** Куда от сустава смотрит кончик в покое; длина задаёт рычаг. */
  tip: readonly [number, number, number];
  stiffness?: number; damping?: number;
  /** Насколько тянет вниз (м/с² поверх покоя) и предел отклонения в радианах. */
  gravity?: number; limit?: number;
}

const target = new THREE.Vector3(), pivot = new THREE.Vector3(), local = new THREE.Vector3(), inv = new THREE.Quaternion(), pq = new THREE.Quaternion(), ps = new THREE.Vector3();
const q = new THREE.Quaternion(), IDENTITY = new THREE.Quaternion();

/** Доля трения о воздух, а не о тело. */
const WIND = 0.3;

export class Jiggle {
  private readonly pos = new THREE.Vector3();
  private readonly vel = new THREE.Vector3();
  private readonly was = new THREE.Vector3();
  private readonly rest: THREE.Vector3;
  private readonly dir: THREE.Vector3;
  private readonly len: number;
  private ready = false;
  constructor(private readonly node: THREE.Object3D, private readonly s: JiggleSpec) {
    this.rest = new THREE.Vector3(...s.tip);
    this.len = this.rest.length();
    if (this.len === 0) throw new Error(`HERO_JIGGLE_EMPTY: у пружинки «${s.bone}» нулевая длина`);
    this.dir = this.rest.clone().normalize();
  }
  update(dt: number): void {
    const parent = this.node.parent;
    if (!parent || dt <= 0) return;
    parent.matrixWorld.decompose(pivot, pq, ps);
    pivot.copy(this.node.position).applyMatrix4(parent.matrixWorld);
    target.copy(this.rest).applyQuaternion(pq).multiplyScalar(ps.x).add(pivot);
    // Возрождение и телепорт: не тянуть хвост через всю карту.
    if (!this.ready || this.pos.distanceToSquared(target) > 1) { this.pos.copy(target); this.was.copy(target); this.vel.set(0, 0, 0); this.ready = true; return; }
    const k = this.s.stiffness ?? 140, d = this.s.damping ?? 9, g = this.s.gravity ?? 0;
    const steps = Math.min(8, Math.max(1, Math.ceil(dt / 0.012))), h = Math.min(dt, 0.1) / steps;
    // Трение почти целиком о само тело: на ровном бегу деталь болтается, а встречный ветер лишь слегка её относит.
    const w = (1 - WIND) / dt, ax = (target.x - this.was.x) * w, ay = (target.y - this.was.y) * w, az = (target.z - this.was.z) * w;
    for (let i = 1; i <= steps; i++) {
      const q = i / steps;
      this.vel.x += ((this.was.x + (target.x - this.was.x) * q - this.pos.x) * k - (this.vel.x - ax) * d) * h;
      this.vel.y += ((this.was.y + (target.y - this.was.y) * q - this.pos.y) * k - (this.vel.y - ay) * d - g) * h;
      this.vel.z += ((this.was.z + (target.z - this.was.z) * q - this.pos.z) * k - (this.vel.z - az) * d) * h;
      this.pos.addScaledVector(this.vel, h);
    }
    this.was.copy(target);
    inv.copy(pq).invert();
    local.copy(this.pos).sub(pivot).applyQuaternion(inv).normalize();
    q.setFromUnitVectors(this.dir, local);
    const limit = this.s.limit ?? 0.9, angle = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
    this.node.quaternion.copy(IDENTITY).slerp(q, angle > limit ? limit / angle : 1);
  }
}
