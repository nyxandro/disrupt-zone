/** Кит задолго до боя: сперва вдалеке, потом брюхом над самым узлом, перед ареной — за островами. */
import * as THREE from 'three';
import { WH } from '../../../../../shared/story/levels/cloud/whale';
import type { LevelScene, MobFrame } from '../../../contracts';
import type { V3 } from '../../../../../shared/protocol';
import { WhaleView } from './view';

/** Проходы: ключи пути и сколько секунд на всё. */
const PASS: Record<number, { pts: readonly V3[]; time: number }> = {
  1: { pts: [[92, -50, 6], [72, 10, 22], [30, 37, 30], [-12, 41, 32], [-56, 30, 40], [-100, -50, 52]], time: 16 },
  2: { pts: [[30, -50, 150], [22, 14, 110], [12, 33, 66], [5, 35, 26], [2, 46, -20], [-4, 66, -80]], time: 13 },
  3: { pts: [[-92, -50, -130], [-56, 8, -142], [-18, 19, -148], [18, 20, -148], [58, 8, -140], [94, -50, -126]], time: 12 },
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
