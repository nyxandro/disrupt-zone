/** Шестипалый на горизонте: пока до него далеко, торчит над лесом и считает пальцы. На шестом конфузится и прячет его. */
import * as THREE from 'three';
import { HAND } from '../../../../../shared/story/levels/slop/mobs';
import { ARENA } from '../../../../../shared/story/levels/slop/spots';
import type { LevelScene, MobFrame } from '../../../contracts';
import { clamp01, damp } from '../../../../gfx/kit';
import { HandView } from './view';

/** Секунд на весь номер. */
const LOOP = 17;
export class Horizon {
  readonly root: THREE.Object3D;
  private readonly hand: HandView; private up = 1; private skip = 0;
  private readonly p = [0, 0, 0, 0, 0, 0, 0, 0];
  private readonly f: MobFrame = { x: ARENA.x, y: ARENA.y, z: ARENA.z, yaw: Math.PI, pitch: 0, speed: 0, hp: 1, act: HAND.REST, actTime: 0, flags: 0, p: this.p as unknown as MobFrame['p'], eye: new THREE.Vector3() };
  constructor(scene: LevelScene) { this.hand = new HandView(scene, true); this.root = this.hand.root; this.root.position.set(ARENA.x, ARENA.y, ARENA.z); this.root.rotation.y = Math.PI; }
  update(dt: number, t: number, eye: THREE.Vector3, here: boolean): void {
    this.up = damp(this.up, here ? 1 : 0, 2.6, dt); this.root.visible = this.up > 0.03; if (!this.root.visible) return;
    // Издалека хватает двадцати поз в секунду.
    this.skip += dt; const d = eye.distanceTo(this.root.position); if (d > 70 && this.skip < 0.05) return; const step = this.skip; this.skip = 0;
    const { f, p } = this, T = t % LOOP, near = clamp01((d - 30) / 60), count = Math.floor((T - 4) / 1.1); f.eye.copy(eye); f.actTime = t;
    // Издалека она ещё огромнее: иначе её заслонил бы храм.
    this.root.scale.setScalar(1 + near * 1.25);
    // Машет, потом загибает пальцы; пять — и вдруг ещё один.
    p[0] = 0.06 + Math.sin(t * 0.8) * 0.05; p[1] = 3.4 + near * 3 - (1 - this.up) * 26; p[2] = 0.08; p[3] = T > 4 && T < 12.4 ? (1 << Math.max(0, Math.min(5, count + 1))) - 1 : 0; p[4] = damp(p[4], T > 9.9 && T < 12 ? 1 : 0, 9, step); p[5] = T < 3.4 ? 0 : Math.sin(t * 0.5) * 0.25; p[6] = T < 3.4 ? Math.sin(t * 5) * 0.3 : damp(p[6], Math.sin(t * 0.9) * 0.07, 4, step); p[7] = 0;
    this.hand.update(step, t, f);
  }
  dispose(): void { this.root.removeFromParent(); this.hand.dispose(); }
}
