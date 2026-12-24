/** Червь, что мелькает по дороге: то же тело, только ползёт по дуге шахты и уходит в туман. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { BULK, REAL_LENGTH } from '../../../../../shared/story/levels/cables/worm';
import type { LevelScene } from '../../../contracts';
import { EYES, JAWS, WormBody, type WormPath } from '../worm/body';
import { lookWith } from '../worm/skin';

type P = readonly [number, number, number];
/** Где и как быстро проползает: 0 — вступление, 1 — под тросами каньона, 2 — под мостом к холоду, 3 — над последним тросом. */
const RUNS: readonly { pts: readonly P[]; speed: number; roar: number; /** С какого метра начинать, чтобы успеть к отряду. */ from: number }[] = [
  { pts: [[-22, -44, -40], [-27, -16, -34], [-32, 6, -27], [-42, 19, -20], [-56, 22, -9], [-70, 14, -5], [-82, -6, -10], [-92, -34, -20], [-96, -66, -26]], speed: 17, roar: 0.44, from: 24 },
  { pts: [[-37, -56, -10], [-36.5, -30, 8], [-36.4, -10, 21], [-35, -0.6, 30], [-27, 0.4, 34], [-17, -7, 34.4], [-8, -24, 34], [-2, -50, 34], [2, -84, 34]], speed: 19, roar: 0.5, from: 12 },
  { pts: [[4, -50, 6], [18, -24, 4], [33, 2, 1.6], [47, 15.5, 1.2], [58, 13, 1.2], [68, 7, 0.8], [80, -8, 0], [90, -36, -2], [94, -70, -4]], speed: 15, roar: 0.4, from: 34 },
  { pts: [[-8, -56, -50], [-9.4, -20, -45], [-11.4, 9, -38], [-14, 24.6, -24], [-16, 23, -12], [-18, 4, -3], [-20, -28, 2], [-21, -66, 4]], speed: 20, roar: 0.42, from: 48 },
];
class Crawl implements WormPath {
  readonly length: number; way = 0;
  private readonly xs: Float32Array;
  constructor(pts: readonly P[]) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = Math.ceil(c.getLength()), v = new THREE.Vector3(); c.arcLengthDivisions = n * 3; c.updateArcLengths(); this.length = n; this.xs = new Float32Array((n + 1) * 3); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, v); this.xs.set([v.x, v.y, v.z], i * 3); } }
  point(d: number, out: V3): V3 {
    const at = this.way - d * BULK, i = Math.min(this.length - 1, Math.max(0, Math.floor(at))), k = at - i;
    for (let j = 0; j < 3; j++) out[j] = this.xs[i * 3 + j] + (this.xs[i * 3 + 3 + j] - this.xs[i * 3 + j]) * k;
    const w = Math.sin(this.way * 0.35 - d * 0.6) * 0.16; out[0] += w; out[2] -= w; return out;
  }
  belly(d: number, _at: V3, out: V3): V3 {
    this.point(d - 1, A); this.point(d + 1, B); this.point(d - 7, C); this.point(d + 7, D);
    // Брюхо — внутрь дуги: туда, куда тело вот-вот согнётся.
    const l = Math.hypot(C[0] - D[0], C[2] - D[2]) || 1, x = (C[0] - D[0]) / l, z = (C[2] - D[2]) / l, h = (A[0] - B[0]) * x + (A[2] - B[2]) * z, y = A[1] - B[1], n = Math.hypot(h, y) || 1;
    out[0] = (y / n) * x; out[1] = -h / n; out[2] = (y / n) * z; return out;
  }
}
const A: V3 = [0, 0, 0], B: V3 = [0, 0, 0], C: V3 = [0, 0, 0], D: V3 = [0, 0, 0];

export class Ghost {
  private body: WormBody | null = null; private run: Crawl | null = null; private speed = 0; private roarAt = 0; private roared = false;
  constructor(private readonly s: LevelScene) {}
  /** Проползти по дороге n; -1 — убрать: начинается настоящий бой. */
  show(n: number): void {
    if (n < 0) { this.hide(); return; }
    const r = RUNS[n]; if (!r) throw new Error(`CABLES_GHOST_UNKNOWN: дороги червя №${n} нет`);
    if (!this.body) { this.body = new WormBody(); this.body.mesh.castShadow = false; lookWith(this.body.u, 'mad'); } this.s.scene.add(this.body.root);
    this.run = new Crawl(r.pts); this.run.way = r.from; this.speed = r.speed; this.roarAt = r.roar * this.run.length; this.roared = false;
    this.s.audio.play('charge', { at: this.run.point(-20, [0, 0, 0]), pitch: 0.5 });
  }
  private hide(): void { if (this.body) this.body.root.removeFromParent(); this.run = null; }
  update(dt: number, t: number): void {
    const { run, body } = this; if (!run || !body) return;
    run.way += dt * this.speed; if (run.way > run.length + REAL_LENGTH * 0.6) { this.hide(); return; }
    body.u.uTime.value = t % 900; body.lay(run, (_i, d) => 1 + Math.sin(t * 4 - d * 0.7) * 0.03);
    const gape = 0.25 + Math.max(0, 1 - Math.abs(run.way - this.roarAt) / 14) * 0.75; for (let i = 0; i < JAWS; i++) body.turn(`jaw${i}`, -0.42 + gape * 1.3 + Math.sin(t * 3 + i) * 0.05, 0, 0); body.turn('ringA', 0, 0, t * 3); body.turn('ringB', 0, 0, -t * 4); for (let i = 0; i < EYES; i++) body.turn(`eye${i}`, Math.sin(t * 2 + i) * 0.15, Math.sin(t * 1.4 + i * 2) * 0.3, 0);
    if (!this.roared && run.way > this.roarAt) { this.roared = true; const p = run.point(0, [0, 0, 0]); this.s.audio.play('bossRoar', { at: p, vol: 0.8, pitch: 0.8 }); this.s.shake(p, 0.8); }
  }
  dispose(): void { this.hide(); this.body?.dispose(); this.body = null; }
}
