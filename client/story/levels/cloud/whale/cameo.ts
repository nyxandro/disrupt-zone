/** Кит задолго до боя: проплывает поодаль и под островами, пока до него никому нет дела. */
import * as THREE from 'three';
import { WH } from '../../../../../shared/story/levels/cloud/whale';
import type { LevelScene, MobFrame } from '../../../contracts';
import type { V3 } from '../../../../../shared/protocol';
import { WhaleView } from './view';

/** Проходы: ключи пути и сколько секунд на всё. */
const PASS: Record<number, { pts: readonly V3[]; time: number }> = {
  1: { pts: [[78, -24, 6], [60, 6, 22], [22, 17, 14], [-24, 16, 20], [-64, 4, 34], [-84, -26, 44]], time: 16 },
  2: { pts: [[-70, -30, 60], [-46, -8, 52], [-12, 0, 44], [26, -1, 40], [56, 8, 26], [84, 24, 0]], time: 14 },
  3: { pts: [[-60, -26, -96], [-40, 14, -100], [-14, 25, -112], [16, 26, -116], [44, 14, -106], [66, -28, -96]], time: 11 },
};
export class Cameo {
  private readonly view: WhaleView; private k = -1; private n = 1;
  private readonly p = new THREE.Vector3(); private readonly q = new THREE.Vector3(); private readonly curves = new Map<number, THREE.CatmullRomCurve3>();
  private readonly f: MobFrame;
  constructor(private readonly s: LevelScene) {
    this.view = new WhaleView(s, true); this.view.root.visible = false; s.scene.add(this.view.root);
    this.f = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 8, hp: 1, act: WH.CRUISE, actTime: 0, flags: 0, p: [0, 0, 0, 0, 0, 0, 1, 0], eye: new THREE.Vector3() };
    for (const [n, d] of Object.entries(PASS)) this.curves.set(Number(n), new THREE.CatmullRomCurve3(d.pts.map((v) => new THREE.Vector3(...v))));
  }
  show(n: number): void { if (!PASS[n]) throw new Error(`CLOUD_CAMEO_UNKNOWN: прохода кита №${n} нет`); this.n = n; this.k = 0; }
  update(dt: number, t: number, eye: THREE.Vector3): void {
    const { root } = this.view; root.visible = this.k >= 0; if (this.k < 0) return;
    this.k += dt / PASS[this.n].time; if (this.k >= 1) { this.k = -1; root.visible = false; return; }
    const c = this.curves.get(this.n)!, f = this.f; c.getPointAt(this.k, this.p); c.getTangentAt(this.k, this.q); f.x = this.p.x; f.y = this.p.y; f.z = this.p.z; f.yaw = Math.atan2(-this.q.x, -this.q.z); f.pitch = Math.asin(Math.max(-1, Math.min(1, this.q.y))) * 0.8; f.actTime += dt; f.eye.copy(eye);
    root.position.copy(this.p); root.rotation.y = f.yaw; this.view.update(dt, t, f);
    if (this.k > 0.3 && this.k - dt / PASS[this.n].time <= 0.3) this.s.audio.play('bossRoar', { at: [f.x, f.y + 6, f.z], vol: 0.6, pitch: 0.6 });
  }
  dispose(): void { this.view.root.removeFromParent(); this.view.dispose(); }
}
