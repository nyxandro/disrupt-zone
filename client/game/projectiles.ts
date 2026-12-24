import * as THREE from 'three';
import { TICK_MS } from '../../shared/config';
import type { FxEvent } from '../../shared/protocol';
import { PROJECTILES, launch, stepProjectile, type Projectile, type ProjectileKind } from '../../shared/sim/projectile';
import type { World } from '../../shared/sim/world';
import type { BuildProjectileModel, Fx } from '../contracts';

interface Flying {
  p: Projectile; model: ReturnType<BuildProjectileModel>;
  /** Наш бросок, который сервер ещё не подтвердил. */
  ghost: boolean; born: number; stopped: boolean;
}

/** Летят носом вперёд; остальное кувыркается. */
const POINTED: ReadonlySet<ProjectileKind> = new Set(['rocket', 'token', 'bolt', 'spam', 'orb']);

/** Полёт снарядов. Свои видны в момент броска, сервер потом лишь подтверждает их. */
export class Projectiles {
  private readonly list = new Map<number, Flying>();
  private readonly pool = new Map<ProjectileKind, Flying['model'][]>();
  private ghostId = -1;
  private acc = 0;
  private readonly tmp = new THREE.Vector3();
  /** Когда сервер в последний раз убрал снаряд тихо. */
  hushedAt = -1;

  constructor(private readonly scene: THREE.Scene, private readonly world: World, private readonly fx: Fx, private readonly build: BuildProjectileModel) {}

  throwOwn(kind: ProjectileKind, owner: string, x: number, eye: number, z: number, yaw: number, pitch: number, t: number, dir?: { x: number; y: number; z: number }) {
    const p = launch(kind, owner, this.ghostId--, x, eye, z, yaw, pitch, this.world, dir);
    this.add(p, true, t);
  }

  onSpawn(e: Extract<FxEvent, { k: 'proj' }>, mine: boolean, t: number) {
    if (mine) for (const [id, f] of this.list) {
      if (!f.ghost || f.p.kind !== e.kind) continue;
      this.list.delete(id);
      f.ghost = false; f.p.id = e.id;
      this.list.set(e.id, f);
      return;
    }
    this.add({ id: e.id, kind: e.kind, owner: e.owner, age: 0, x: e.p[0], y: e.p[1], z: e.p[2], vx: e.v[0], vy: e.v[1], vz: e.v[2] }, false, t);
  }

  onEnd(id: number) { const f = this.list.get(id); if (f) this.remove(id, f); }

  update(dt: number, t: number) {
    this.acc = Math.min(this.acc + dt, 0.1);
    const step = TICK_MS / 1000;
    while (this.acc >= step) {
      this.acc -= step;
      for (const f of this.list.values()) {
        if (f.stopped) continue;
        const s = stepProjectile(f.p, this.world, step);
        if (s.hit || s.expired) { f.stopped = true; f.model.object.visible = f.p.kind === 'captcha'; }
      }
    }
    for (const [id, f] of this.list) {
      if (t - f.born > (f.ghost ? 1.2 : 9)) { this.remove(id, f); continue; }
      if (f.stopped) continue;
      const o = f.model.object, k = this.acc;
      o.position.set(f.p.x + f.p.vx * k, f.p.y + f.p.vy * k, f.p.z + f.p.vz * k);
      if (POINTED.has(f.p.kind)) o.lookAt(this.tmp.set(o.position.x - f.p.vx, o.position.y - f.p.vy, o.position.z - f.p.vz));
      else { o.rotation.x += dt * 9; o.rotation.z += dt * 6; }
      f.model.update?.(dt, t);
      this.fx.trail(f.p.kind, o.position, dt);
    }
  }

  clear() { for (const [id, f] of this.list) this.remove(id, f); }

  private add(p: Projectile, ghost: boolean, t: number) {
    if (!PROJECTILES[p.kind]) throw new Error(`PROJECTILE_UNKNOWN: ${p.kind}`);
    const model = this.pool.get(p.kind)?.pop() ?? this.build(p.kind);
    model.object.visible = true;
    model.object.position.set(p.x, p.y, p.z);
    this.scene.add(model.object);
    this.list.set(p.id, { p, model, ghost, born: t, stopped: false });
  }

  private remove(id: number, f: Flying) {
    this.scene.remove(f.model.object);
    const pool = this.pool.get(f.p.kind);
    if (pool) pool.push(f.model); else this.pool.set(f.p.kind, [f.model]);
    this.list.delete(id);
  }
}
